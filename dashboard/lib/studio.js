// Studio Lab: media workspace, deterministic quality checks (ffprobe/ffmpeg), exports, experiments. No AI except the
// explicit "Analyze Video Quality with Claude" button, which calls extractFrames() then claude.js from server.js.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawn, execFile } = require('node:child_process');
const { db, all, get, run } = require('./db');
const { DATA } = require('./crypto');
const stats = require('./stats');

const MEDIA = path.join(DATA, 'media'), EXPORTS = path.join(DATA, 'exports'), FRAMES = path.join(DATA, 'frames');
for (const d of [MEDIA, EXPORTS, FRAMES]) fs.mkdirSync(d, { recursive: true });
const OK_EXT = new Set(['.mp4', '.mov', '.webm', '.mkv', '.m4v']);
const KNOWN_UNSUPPORTED = { '.avi': 'AVI is not supported for preview/export here; convert to MP4 first.', '.wmv': 'WMV is not supported; convert to MP4.', '.flv': 'FLV is not supported; convert to MP4.', '.mpg': 'MPEG-1/2 is not supported; convert to MP4.', '.gif': 'GIF is not a video format here.' };

db.exec(`
CREATE TABLE IF NOT EXISTS projects(id INTEGER PRIMARY KEY, name TEXT NOT NULL, notes TEXT DEFAULT '', created_at TEXT DEFAULT (datetime('now')), duplicated_from INTEGER);
CREATE TABLE IF NOT EXISTS versions(id INTEGER PRIMARY KEY, project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  label TEXT NOT NULL, kind TEXT DEFAULT 'experimental', file_name TEXT, source_link TEXT DEFAULT '', video_id INTEGER REFERENCES videos(id) ON DELETE SET NULL,
  changes TEXT DEFAULT '', settings TEXT DEFAULT '{}', notes TEXT DEFAULT '', quality_notes TEXT DEFAULT '', approved INTEGER DEFAULT 0, favorite INTEGER DEFAULT 0,
  tech TEXT, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS checklist(version_id INTEGER, item TEXT, checked INTEGER DEFAULT 0, PRIMARY KEY(version_id,item));
CREATE TABLE IF NOT EXISTS experiments(id INTEGER PRIMARY KEY, name TEXT NOT NULL, project_id INTEGER REFERENCES projects(id) ON DELETE SET NULL, hypothesis TEXT DEFAULT '',
  changed TEXT DEFAULT '', tested_at TEXT, selected_version_id INTEGER, conclusion TEXT DEFAULT '', created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS experiment_versions(experiment_id INTEGER, version_id INTEGER, PRIMARY KEY(experiment_id,version_id));
CREATE TABLE IF NOT EXISTS exports(id INTEGER PRIMARY KEY, version_id INTEGER, out_name TEXT, settings TEXT, status TEXT, progress REAL DEFAULT 0, error TEXT, new_version_id INTEGER, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS edit_ops(id INTEGER PRIMARY KEY, version_id INTEGER NOT NULL REFERENCES versions(id) ON DELETE CASCADE, kind TEXT NOT NULL, start_s REAL, end_s REAL, params TEXT DEFAULT '{}', created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS comparisons(id INTEGER PRIMARY KEY, a INTEGER, b INTEGER, ssim REAL, psnr REAL, note TEXT, created_at TEXT DEFAULT (datetime('now')));
`);
const CHECKLIST = ['Is the animation complete?', 'Are all scenes finished?', 'Are backgrounds fully rendered?', 'Are characters visually consistent?', 'Are there any missing objects?', 'Are there NO visual glitches?', 'Are transitions smooth?', 'Is the camera movement natural?', 'Is the audio clear?', 'Are captions readable?', 'Is the opening hook strong?', 'Is the video correctly formatted for YouTube Shorts?', 'Is the final export clean?'];

const sh = (cmd, args, opt = {}) => new Promise((ok, no) => execFile(cmd, args, { maxBuffer: 64e6, ...opt }, (e, so, se) => (e ? no(Object.assign(e, { stderr: se })) : ok({ so, se }))));
const filePath = name => path.join(MEDIA, path.basename(name));

// ---- deterministic technical probe ----
async function probe(file) {
  const { so } = await sh('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', file]);
  const j = JSON.parse(so), v = j.streams.find(s => s.codec_type === 'video'), a = j.streams.find(s => s.codec_type === 'audio');
  if (!v) throw new Error('No video stream found in this file.');
  const [n, d] = (v.avg_frame_rate || '0/1').split('/').map(Number);
  const fps = d ? +(n / d).toFixed(2) : null, dur = +j.format.duration || null;
  const t = { width: v.width, height: v.height, fps, duration_s: dur, codec: v.codec_name, bitrate_kbps: j.format.bit_rate ? Math.round(j.format.bit_rate / 1000) : null, size_mb: +(j.format.size / 1048576).toFixed(2), has_audio: !!a, audio_codec: a?.codec_name || null, pix_fmt: v.pix_fmt, rotation: v.side_data_list?.find(x => x.rotation)?.rotation || 0 };
  // loudness (EBU R128) – deterministic
  if (a) { try { const { se } = await sh('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-vn', '-af', 'ebur128=peak=true', '-f', 'null', '-']); const I = /I:\s+(-?[\d.]+) LUFS/g, all_ = [...se.matchAll(I)]; t.loudness_lufs = all_.length ? +all_[all_.length - 1][1] : null; const tp = /Peak:\s+(-?[\d.]+) dBFS/g, pk = [...se.matchAll(tp)]; t.true_peak_dbfs = pk.length ? +pk[pk.length - 1][1] : null; } catch { /* leave unset */ } }
  // black-frame / freeze detection (deterministic glitch hints)
  try { const { se } = await sh('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-vf', 'blackdetect=d=0.2:pix_th=0.05,freezedetect=n=-60dB:d=1', '-an', '-f', 'null', '-']); t.black_segments = (se.match(/black_start/g) || []).length; t.freeze_segments = (se.match(/freeze_start/g) || []).length; } catch { /* leave unset */ }
  t.checks = techChecks(t); return t;
}
function techChecks(t) {
  const c = [], add = (id, ok, msg) => c.push({ id, ok, msg });
  const w = t.rotation % 180 ? t.height : t.width, h = t.rotation % 180 ? t.width : t.height;
  add('aspect', Math.abs(w / h - 9 / 16) < 0.01, `Aspect ${w}×${h} ${Math.abs(w / h - 9 / 16) < 0.01 ? 'is' : 'is NOT'} 9:16`);
  add('res', w >= 1080 && h >= 1920, `Resolution ${w}×${h} (target 1080×1920)`);
  add('len', t.duration_s != null && t.duration_s <= 180, `Duration ${t.duration_s?.toFixed(1)}s (Shorts max 180s)`);
  add('fps', t.fps >= 24, `Frame rate ${t.fps} fps`);
  add('audio', t.has_audio, t.has_audio ? 'Has audio track' : 'No audio track');
  if (t.loudness_lufs != null) add('loud', t.loudness_lufs >= -16 && t.loudness_lufs <= -12, `Loudness ${t.loudness_lufs} LUFS (target ≈ −14)`);
  if (t.true_peak_dbfs != null) add('peak', t.true_peak_dbfs <= -1, `True peak ${t.true_peak_dbfs} dBFS (should be ≤ −1)`);
  if (t.black_segments != null) add('black', t.black_segments === 0, `${t.black_segments} black segment(s) ≥0.2s`);
  if (t.freeze_segments != null) add('freeze', t.freeze_segments === 0, `${t.freeze_segments} frozen segment(s) ≥1s`);
  return c;
}

// ---- upload (raw body stream; never overwrites; originals made read-only) ----
async function saveUpload(req, name, projectId, label) {
  const ext = path.extname(name || '').toLowerCase();
  if (KNOWN_UNSUPPORTED[ext]) return { ok: false, error: KNOWN_UNSUPPORTED[ext] };
  if (!OK_EXT.has(ext)) return { ok: false, error: `Unsupported format "${ext || 'unknown'}". Supported: ${[...OK_EXT].join(', ')}` };
  const fname = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`, fp = filePath(fname);
  await new Promise((ok, no) => { const w = fs.createWriteStream(fp, { flags: 'wx', mode: 0o444 }); req.pipe(w); w.on('finish', ok); w.on('error', no); req.on('error', no); });
  try { const tech = await probe(fp); const kind = get('SELECT COUNT(*) c FROM versions WHERE project_id=?', projectId).c === 0 ? 'original' : 'experimental';
    const r = run('INSERT INTO versions(project_id,label,kind,file_name,tech) VALUES(?,?,?,?,?)', projectId, label || path.basename(name, ext), kind, fname, JSON.stringify(tech)); return { ok: true, id: Number(r.lastInsertRowid), tech }; }
  catch (e) { fs.unlinkSync(fp); return { ok: false, error: 'File could not be read as video: ' + (e.stderr?.split('\n').slice(-3).join(' ') || e.message) }; }
}
function streamMedia(req, res, fname) {
  const fp = filePath(fname); if (!fs.existsSync(fp)) { res.writeHead(404); return res.end(); }
  const size = fs.statSync(fp).size, type = { '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm', '.mkv': 'video/x-matroska' }[path.extname(fp)] || 'application/octet-stream';
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
  if (m) { const s = m[1] ? +m[1] : 0, e = m[2] ? +m[2] : size - 1; res.writeHead(206, { 'content-type': type, 'accept-ranges': 'bytes', 'content-range': `bytes ${s}-${e}/${size}`, 'content-length': e - s + 1 }); fs.createReadStream(fp, { start: s, end: e }).pipe(res); }
  else { res.writeHead(200, { 'content-type': type, 'accept-ranges': 'bytes', 'content-length': size }); fs.createReadStream(fp).pipe(res); }
}

// ---- export (ffmpeg transcode into a NEW file + NEW version; original untouched) ----
const jobs = new Map();
function startExport(versionId, o) {
  const v = get('SELECT * FROM versions WHERE id=?', versionId); if (!v?.file_name) throw new Error('This version has no uploaded file to export.');
  const fps = [24, 30, 60].includes(+o.fps) ? +o.fps : 30, crf = Math.min(Math.max(+o.crf || 20, 14), 32), br = o.bitrate_kbps ? Math.max(1000, Math.min(+o.bitrate_kbps, 40000)) : null;
  const out = `export-${v.id}-${Date.now()}.mp4`, outp = path.join(EXPORTS, out);
  const eid = Number(run('INSERT INTO exports(version_id,out_name,settings,status) VALUES(?,?,?,?)', v.id, out, JSON.stringify({ fps, crf, bitrate_kbps: br, w: 1080, h: 1920 }), 'running').lastInsertRowid);
  const dur = JSON.parse(v.tech || '{}').duration_s || 1;
  const args = ['-y', '-hide_banner', '-loglevel', 'error', '-progress', 'pipe:1', '-i', filePath(v.file_name), '-vf', 'scale=1080:1920:force_original_aspect_ratio=decrease:flags=lanczos,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:black,setsar=1', '-r', String(fps), '-c:v', 'libx264', '-preset', o.preset || 'medium', '-pix_fmt', 'yuv420p', ...(br ? ['-b:v', br + 'k', '-maxrate', br * 1.5 + 'k', '-bufsize', br * 2 + 'k'] : ['-crf', String(crf)]), '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', outp];
  const p = spawn('ffmpeg', args); let err = '';
  p.stdout.on('data', d => { const m = /out_time_ms=(\d+)/.exec(String(d)); if (m) run('UPDATE exports SET progress=? WHERE id=?', Math.min(0.99, +m[1] / 1e6 / dur), eid); });
  p.stderr.on('data', d => { err += d; });
  p.on('close', async code => {
    if (code !== 0) return run("UPDATE exports SET status='failed', error=? WHERE id=?", err.slice(-400), eid);
    try { const tech = await probe(outp); fs.copyFileSync(outp, filePath(out)); fs.chmodSync(filePath(out), 0o444);
      const nv = Number(run('INSERT INTO versions(project_id,label,kind,file_name,changes,settings,tech) VALUES(?,?,?,?,?,?,?)', v.project_id, `${v.label} · export ${fps}fps ${br ? br + 'k' : 'crf' + crf}`, 'export', out, `Exported from "${v.label}"`, JSON.stringify({ fps, crf, bitrate_kbps: br }), JSON.stringify(tech)).lastInsertRowid);
      run("UPDATE exports SET status='done', progress=1, new_version_id=? WHERE id=?", nv, eid);
    } catch (e) { run("UPDATE exports SET status='failed', error=? WHERE id=?", String(e.message), eid); }
  });
  jobs.set(eid, p); return eid;
}

// ---- deterministic comparison (SSIM/PSNR of B against A, B scaled to A) ----
async function compareVersions(a, b) {
  const A = get('SELECT * FROM versions WHERE id=?', a), B = get('SELECT * FROM versions WHERE id=?', b);
  if (!A?.file_name || !B?.file_name) throw new Error('Both versions need an uploaded file.');
  const ta = JSON.parse(A.tech), tb = JSON.parse(B.tech);
  const { se } = await sh('ffmpeg', ['-hide_banner', '-nostats', '-i', filePath(A.file_name), '-i', filePath(B.file_name), '-lavfi', `[0:v]split[a1][a2];[1:v]scale=${ta.width}:${ta.height}:flags=bicubic,split[b1][b2];[a1][b1]ssim;[a2][b2]psnr`, '-f', 'null', '-'], { timeout: 300000 }).catch(e => ({ se: e.stderr || '' }));
  const ssim = /SSIM.*All:([\d.]+)/.exec(se)?.[1], psnr = /PSNR.*average:([\d.inf]+)/.exec(se)?.[1];
  const sameLen = Math.abs((ta.duration_s || 0) - (tb.duration_s || 0)) < 0.1;
  const note = sameLen ? 'Frame-aligned comparison of B against A (B scaled to A). SSIM 1.0 = identical.' : 'Durations differ, so frame alignment is not guaranteed — treat SSIM/PSNR as indicative only.';
  const id = Number(run('INSERT INTO comparisons(a,b,ssim,psnr,note) VALUES(?,?,?,?,?)', a, b, ssim ? +ssim : null, psnr && psnr !== 'inf' ? +psnr : null, note).lastInsertRowid);
  return { id, a: { label: A.label, tech: ta }, b: { label: B.label, tech: tb }, ssim: ssim ? +ssim : null, psnr: psnr && psnr !== 'inf' ? +psnr : null, note, size_ratio: +(tb.size_mb / ta.size_mb).toFixed(2), bitrate_delta_kbps: (tb.bitrate_kbps ?? 0) - (ta.bitrate_kbps ?? 0) };
}

// ---- frames for the Claude button (called only after explicit confirm) ----
async function extractFrames(versionId, n = 6) {
  const v = get('SELECT * FROM versions WHERE id=?', versionId); if (!v?.file_name) throw new Error('This version has no uploaded file.');
  const t = JSON.parse(v.tech || '{}'), dur = t.duration_s || 10, out = [];
  for (let i = 0; i < n; i++) {
    const at = Math.max(0, Math.min(dur - 0.1, (dur * (i + 0.5)) / n)), fp = path.join(FRAMES, `${v.id}-${i}.jpg`);
    await sh('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(at), '-i', filePath(v.file_name), '-frames:v', '1', '-vf', 'scale=540:-2', '-q:v', '4', fp]);
    out.push({ at: +at.toFixed(1), b64: fs.readFileSync(fp).toString('base64') });
  }
  return out;
}

// ---- A/B evidence (honest) ----
function abResults(expId) {
  const e = get('SELECT * FROM experiments WHERE id=?', expId); if (!e) return null;
  const vs = all('SELECT v.* FROM versions v JOIN experiment_versions ev ON ev.version_id=v.id WHERE ev.experiment_id=?', expId);
  const rows = vs.map(v => {
    const vid = v.video_id && get('SELECT * FROM videos WHERE id=?', v.video_id); if (!vid) return { version_id: v.id, label: v.label, published: false };
    const m = stats.latestMetrics(vid.id), ms = vid.published_at ? stats.milestones(vid) : {};
    return { version_id: v.id, label: v.label, published: !!vid.published_at, video_id: vid.id, title: vid.title, published_at: vid.published_at, views: m?.views ?? null, likes: m?.likes ?? null, engagement: stats.engagement(m), retention: m?.avg_view_pct ?? null, views_7d: ms['7d']?.views ?? null, views_24h: ms['24h']?.views ?? null };
  });
  const pub = rows.filter(r => r.published), ready = pub.length >= 2 && pub.every(r => r.views_7d != null && r.views_7d >= 300);
  let verdict = 'Not enough comparable data: ', leader = null;
  if (pub.length < 2) verdict += 'fewer than 2 versions have been published and linked.';
  else if (!pub.every(r => r.views_7d != null)) verdict += 'every version needs a 7-day snapshot so they are compared at the same age.';
  else if (!ready) verdict += 'every version needs ≥300 views at 7 days.';
  else {
    const s = [...pub].sort((a, b) => b.views_7d - a.views_7d); leader = s[0];
    verdict = s[0].views_7d >= 1.25 * s[1].views_7d ? `"${s[0].label}" is ahead at 7 days (${s[0].views_7d} vs ${s[1].views_7d}). Associated with the change — not proof: each version is a single video, and topic/timing differ.` : 'Versions are within 25% of each other at 7 days — no meaningful difference detected.';
  }
  return { experiment: e, rows, verdict, leader: leader?.version_id ?? null, caution: 'One published video per version cannot establish a winner on its own. Repeat the change on several videos before treating it as a rule.' };
}

// ================= Editing Room: edit list -> ffmpeg =================
const OP_KINDS = ['cut', 'speed', 'zoom', 'color', 'text', 'sharpen', 'audio', 'fade'];
function fontFile() {
  const c = process.platform === 'win32' ? ['C:/Windows/Fonts/arialbd.ttf', 'C:/Windows/Fonts/arial.ttf'] : process.platform === 'darwin' ? ['/System/Library/Fonts/Supplemental/Arial Bold.ttf', '/Library/Fonts/Arial Bold.ttf'] : ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/TTF/DejaVuSans-Bold.ttf'];
  return c.find(f => fs.existsSync(f)) || null;
}
const fesc = p => p.replace(/\\/g, '/').replace(/:/g, '\\:');
const R = x => (+x).toFixed(3);
function validateOp(kind, o) {
  if (!OP_KINDS.includes(kind)) throw new Error('unknown edit type');
  const p = o.params || {}, s = o.start_s == null ? null : +o.start_s, e = o.end_s == null ? null : +o.end_s;
  if (['cut', 'speed', 'zoom', 'text'].includes(kind) && !(s >= 0 && e > s)) throw new Error('This edit needs a start and an end (end after start).');
  if (kind === 'speed' && !(p.factor >= 0.5 && p.factor <= 2)) throw new Error('Speed must be between 0.5× and 2×.');
  if (kind === 'zoom' && !(p.scale >= 1.05 && p.scale <= 3)) throw new Error('Zoom must be between 1.05× and 3×.');
  if (kind === 'text' && !String(p.text || '').trim()) throw new Error('Enter the text to show.');
  return { start_s: s, end_s: e, params: JSON.stringify(p) };
}
// Pure function: edit list + source facts -> ffmpeg args (testable without running ffmpeg).
function buildEditPlan(tech, ops, files = {}) {
  const dur = tech.duration_s, W = tech.width, H = tech.height, hasA = !!tech.has_audio, texts = [];
  const rng = o => (o.start_s != null && o.end_s != null ? `:enable='between(t,${R(o.start_s)},${R(o.end_s)})'` : '');
  const pre = []; let cur = 'v0'; let n = 0; const chain = []; // chain of filter statements
  const step = (flt, label) => { const nxt = label || `v${++n}`; chain.push(`[${cur}]${flt}[${nxt}]`); cur = nxt; };
  chain.push('[0:v]null[v0]');
  for (const o of ops) {
    const p = typeof o.params === 'string' ? JSON.parse(o.params || '{}') : o.params || {};
    if (o.kind === 'color') step(`eq=brightness=${p.brightness ?? 0}:contrast=${p.contrast ?? 1}:saturation=${p.saturation ?? 1}:gamma=${p.gamma ?? 1}${rng(o)}`);
    if (o.kind === 'sharpen') step(`unsharp=5:5:${p.amount ?? 1}:5:5:0${rng(o)}`);
    if (o.kind === 'text') {
      const ff = files.font; if (!ff) throw new Error('No usable font found for text overlays on this computer.');
      const tf = `text${texts.length}.txt`; texts.push({ name: tf, text: String(p.text) });
      const y = { top: 'h*0.12', middle: '(h-text_h)/2', bottom: 'h*0.78' }[p.pos] || 'h*0.78';
      step(`drawtext=fontfile='${fesc(ff)}':textfile=${tf}:fontsize=${Math.round((p.size || 6) * H / 100)}:fontcolor=white:borderw=${Math.max(3, Math.round(H / 400))}:bordercolor=black:x=(w-text_w)/2:y=${y}${rng(o)}`);
    }
    if (o.kind === 'zoom') {
      const z = +p.scale, fx = p.fx ?? 0.5, fy = p.fy ?? 0.5, a = `zA${n}`, b = `zB${n}`, zz = `zZ${n}`, nxt = `v${++n}`;
      chain.push(`[${cur}]split[${a}][${b}]`, `[${b}]scale=iw*${z}:ih*${z},crop=${W}:${H}:(iw-${W})*${fx}:(ih-${H})*${fy}[${zz}]`, `[${a}][${zz}]overlay=0:0:enable='between(t,${R(o.start_s)},${R(o.end_s)})'[${nxt}]`);
      cur = nxt;
    }
  }
  // segments (cuts remove, speed changes tempo)
  const cuts = ops.filter(o => o.kind === 'cut'), speeds = ops.filter(o => o.kind === 'speed');
  const pts = new Set([0, dur]); [...cuts, ...speeds].forEach(o => { pts.add(Math.max(0, Math.min(dur, o.start_s))); pts.add(Math.max(0, Math.min(dur, o.end_s))); });
  const P = [...pts].sort((a, b) => a - b), segs = [];
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i], b = P[i + 1]; if (b - a < 0.04) continue; const mid = (a + b) / 2;
    if (cuts.some(c => mid >= c.start_s && mid <= c.end_s)) continue;
    const sp = [...speeds].reverse().find(sx => mid >= sx.start_s && mid <= sx.end_s); const f = sp ? (typeof sp.params === 'string' ? JSON.parse(sp.params) : sp.params).factor : 1;
    segs.push({ a, b, f });
  }
  if (!segs.length) throw new Error('Everything is cut — nothing would be left.');
  const outDur = segs.reduce((s, g) => s + (g.b - g.a) / g.f, 0);
  if (segs.length > 1) { chain.push(`[${cur}]split=${segs.length}${segs.map((_, i) => `[c${i}]`).join('')}`); if (hasA) chain.push(`[0:a]asplit=${segs.length}${segs.map((_, i) => `[d${i}]`).join('')}`); }
  segs.forEach((g, i) => { const vin = segs.length > 1 ? `c${i}` : cur, ain = hasA ? (segs.length > 1 ? `d${i}` : '0:a') : ''; chain.push(`[${vin}]trim=${R(g.a)}:${R(g.b)},setpts=(PTS-STARTPTS)/${g.f}[sv${i}]`); if (hasA) chain.push(`[${ain}]atrim=${R(g.a)}:${R(g.b)},asetpts=PTS-STARTPTS${g.f !== 1 ? `,atempo=${g.f}` : ''}[sa${i}]`); });
  chain.push(`${segs.map((_, i) => `[sv${i}]${hasA ? `[sa${i}]` : ''}`).join('')}concat=n=${segs.length}:v=1:a=${hasA ? 1 : 0}[cv]${hasA ? '[ca]' : ''}`);
  const fade = ops.find(o => o.kind === 'fade'), fp = fade && (typeof fade.params === 'string' ? JSON.parse(fade.params) : fade.params);
  let vf = '[cv]null[ov]'; if (fp) { const parts = []; if (fp.in > 0) parts.push(`fade=t=in:st=0:d=${fp.in}`); if (fp.out > 0) parts.push(`fade=t=out:st=${R(Math.max(0, outDur - fp.out))}:d=${fp.out}`); if (parts.length) vf = `[cv]${parts.join(',')}[ov]`; }
  chain.push(vf);
  if (hasA) {
    const au = ops.find(o => o.kind === 'audio'), ap = au && (typeof au.params === 'string' ? JSON.parse(au.params) : au.params), af = [];
    if (ap?.volume_db) af.push(`volume=${ap.volume_db}dB`); if (ap?.loudnorm) af.push('loudnorm=I=-14:TP=-1.5:LRA=11');
    if (fp?.in > 0) af.push(`afade=t=in:st=0:d=${fp.in}`); if (fp?.out > 0) af.push(`afade=t=out:st=${R(Math.max(0, outDur - fp.out))}:d=${fp.out}`);
    chain.push(`[ca]${af.length ? af.join(',') : 'anull'}[oa]`);
  }
  return { filter: chain.join(';'), texts, outDur, hasA, segments: segs };
}
const jobDir = id => { const d = path.join(DATA, 'jobs', String(id)); fs.mkdirSync(d, { recursive: true }); return d; };
function startEditRender(versionId) {
  const v = get('SELECT * FROM versions WHERE id=?', versionId); if (!v?.file_name) throw new Error('Upload a video file first.');
  const ops = all('SELECT * FROM edit_ops WHERE version_id=? ORDER BY id', versionId); if (!ops.length) throw new Error('Add at least one edit first.');
  const tech = JSON.parse(v.tech), plan = buildEditPlan(tech, ops, { font: fontFile() });
  const out = `edit-${v.id}-${Date.now()}.mp4`;
  const eid = Number(run('INSERT INTO exports(version_id,out_name,settings,status) VALUES(?,?,?,?)', v.id, out, JSON.stringify({ kind: 'edits', count: ops.length }), 'running').lastInsertRowid);
  const dir = jobDir(eid); plan.texts.forEach(t => fs.writeFileSync(path.join(dir, t.name), t.text));
  const outp = path.join(EXPORTS, out);
  const args = ['-y', '-hide_banner', '-loglevel', 'error', '-progress', 'pipe:1', '-i', filePath(v.file_name), '-filter_complex', plan.filter, '-map', '[ov]', ...(plan.hasA ? ['-map', '[oa]'] : []), '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', ...(plan.hasA ? ['-c:a', 'aac', '-b:a', '192k'] : []), '-movflags', '+faststart', outp];
  const p = spawn('ffmpeg', args, { cwd: dir }); let err = '';
  p.stdout.on('data', d => { const m = /out_time_ms=(\d+)/.exec(String(d)); if (m) run('UPDATE exports SET progress=? WHERE id=?', Math.min(0.99, +m[1] / 1e6 / plan.outDur), eid); });
  p.stderr.on('data', d => { err += d; });
  p.on('close', async code => {
    if (code !== 0) return run("UPDATE exports SET status='failed', error=? WHERE id=?", err.slice(-500), eid);
    try { const t2 = await probe(outp); fs.copyFileSync(outp, filePath(out)); fs.chmodSync(filePath(out), 0o444);
      const desc = ops.map(o => o.kind).join(', ');
      const nv = Number(run('INSERT INTO versions(project_id,label,kind,file_name,changes,settings,tech) VALUES(?,?,?,?,?,?,?)', v.project_id, `${v.label} · edited`, 'experimental', out, `Edits applied to "${v.label}": ${desc}`, JSON.stringify({ change_tags: [...new Set(ops.map(o => ({ cut: 'Pacing', speed: 'Pacing', zoom: 'Zoom effects', color: 'Color grading', text: 'Caption style', sharpen: 'Lighting / rendering', audio: 'Sound effects', fade: 'Scene transitions' }[o.kind])))] }), JSON.stringify(t2)).lastInsertRowid);
      run("UPDATE exports SET status='done', progress=1, new_version_id=? WHERE id=?", nv, eid);
    } catch (e) { run("UPDATE exports SET status='failed', error=? WHERE id=?", String(e.message), eid); }
  });
  return eid;
}
// Thumbnail strip (one jpg, N tiles) for the timeline
async function stripFor(versionId, n = 14) {
  const v = get('SELECT * FROM versions WHERE id=?', versionId); if (!v?.file_name) return null;
  const f = path.join(FRAMES, `strip-${v.id}-${n}.jpg`); if (fs.existsSync(f)) return f;
  const dur = JSON.parse(v.tech || '{}').duration_s || 10;
  await sh('ffmpeg', ['-y', '-loglevel', 'error', '-i', filePath(v.file_name), '-vf', `fps=${n / dur},scale=-2:64,tile=${n}x1`, '-frames:v', '1', '-q:v', '5', f]);
  return f;
}

module.exports = { OP_KINDS, validateOp, buildEditPlan, startEditRender, stripFor, fontFile, CHECKLIST, OK_EXT, saveUpload, streamMedia, probe, startExport, compareVersions, extractFrames, abResults, filePath, jobs, techChecks };
