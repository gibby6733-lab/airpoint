// Render a 16:9 long video. Usage: LONGFORM=1 node render_long.cjs <n> <voicedir> <outdir> [--draft] [--from s --to s]
process.env.LONGFORM = '1';
const path = require('path'), fs = require('fs');
const { spawn, execFileSync } = require('child_process');
const C = require('../shorts/engine/core.cjs');
const { W, H, g, clamp, ease } = C;
const SCENES = require('./longscenes.cjs');
const STORIES = JSON.parse(fs.readFileSync(path.join(__dirname, 'stories.json'), 'utf8'));
const n = +process.argv[2], VD = path.resolve(process.argv[3]), OUT = path.resolve(process.argv[4]);
const DRAFT = process.argv.includes('--draft'); const FPS = DRAFT ? 10 : 30;
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? +process.argv[i + 1] : undefined; };
fs.mkdirSync(OUT, { recursive: true });
const S = STORIES.find(s => s.n === n), scene = SCENES[n];
const NN = String(n).padStart(2, '0');
const TM = JSON.parse(fs.readFileSync(`${VD}/voice${NN}_timing.json`, 'utf8'));
const SENT = TM.sentences, TOTAL = TM.total + 2.5;
const WORDS = [];
SENT.forEach((s, si) => { const ws = s.text.split(/\s+/); const wt = ws.map(w => w.length + 2); const tot = wt.reduce((a, b) => a + b, 0); let t = s.start; const dur = (s.end - s.start); ws.forEach((w, i) => { const d = dur * wt[i] / tot; WORDS.push({ w, start: t, end: t + d, si }); t += d; }); });
const CHUNKS = []; { let cur = []; WORDS.forEach((w, i) => { cur.push(w); const nx = WORDS[i + 1]; if (cur.length >= 5 || /[.,?!]$/.test(w.w) || !nx || nx.si !== w.si) { CHUNKS.push(cur); cur = []; } }); }
const shots = scene.shots.map((s, i) => ({ ...s, start: i === 0 ? 0 : SENT[Math.min(s.at, SENT.length - 1)].start - 0.1 }));
shots.forEach((s, i) => s.end = i + 1 < shots.length ? shots[i + 1].start : TOTAL);
const CH = TM.chapters.map((c, i) => ({ ...c, end: SENT[c.first].start }));
const qIdx = SENT.findIndex(s => /\?$/.test(s.text) && s.chapter === CH.length - 1 && /Would you/.test(s.text));
const FACTS = (scene.facts || []).map(([si, text]) => ({ text, start: SENT[si].start, end: Math.max(SENT[si].end, SENT[si].start + 7) }));

function caption(T) {
  const ch = CHUNKS.find(c => T >= c[0].start - 0.02 && T < c[c.length - 1].end + 0.15); if (!ch) return;
  g.save(); g.translate(W / 2, 960); g.font = '64px "Archivo Black"'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const words = ch.map(w => w.w.toUpperCase()); const ws = words.map(w => g.measureText(w + ' ').width); const tot = ws.reduce((a, b) => a + b, 0) - g.measureText(' ').width;
  const sc = tot > 1700 ? 1700 / tot : 1; g.scale(sc, sc); let x = -tot / 2;
  words.forEach((w, i) => { const on = T >= ch[i].start && T < ch[i].end + 0.05; g.lineWidth = 14; g.strokeStyle = '#000'; g.strokeText(w, x, 0); g.fillStyle = on ? '#ffd23f' : '#fff'; g.fillText(w, x, 0); x += ws[i]; });
  g.restore();
}
function chapterCard(T) {
  for (let i = 0; i < CH.length; i++) { const c = CH[i]; if (i === 0) continue; if (T < c.start || T > c.end) continue;
    const a = clamp((T - c.start) / 0.35) * clamp((c.end - T) / 0.35); g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect(0, 0, W, H);
    g.globalAlpha = a; C.textBox(`CHAPTER ${i + 1}`, W / 2, 440, 60, '#ffd23f', '#000', 0, 'Archivo Black'); C.textBox(c.title.toUpperCase(), W / 2, 560, 140, '#fff', '#000', 0, 'Anton'); g.globalAlpha = 1; }
}
function titleCard(T) { const a = clamp(1 - (T - 4.2) / 0.5); if (a <= 0) return; g.globalAlpha = a; g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, 60, W, 220); C.textBox(S.title.toUpperCase(), W / 2, 170, 70, '#fff', '#000', 10, 'Anton', 'center', 1700); g.globalAlpha = 1; }
function factCard(T) {
  const f = FACTS.find(f => T >= f.start && T < f.end + 0.4); if (!f) return;
  const a = clamp((T - f.start) / 0.3) * clamp((f.end + 0.4 - T) / 0.4); const x = 60 - (1 - ease(clamp((T - f.start) / 0.35))) * 80;
  g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(0,0,0,0.78)'; g.beginPath(); g.roundRect(x, 60, 620, 300, 24); g.fill();
  g.fillStyle = '#e02424'; g.beginPath(); g.roundRect(x + 24, 84, 250, 64, 14); g.fill(); g.fillStyle = '#fff'; g.font = '40px "Archivo Black"'; g.textBaseline = 'middle'; g.fillText('REAL FACT', x + 44, 117);
  C.textBox(f.text, x + 310, 250, 38, '#fff', '#000', 0, 'Archivo Black', 'center', 560); g.restore();
}
function endCard(T) { if (qIdx < 0) return; const st = SENT[qIdx].start; const a = clamp((T - st) / 0.4); if (a <= 0) return; g.globalAlpha = a; g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, 0, W, H); C.textBox(SENT[qIdx].text.toUpperCase(), W / 2, 380, 84, '#ffd23f', '#000', 16, 'Archivo Black', 'center', 1600); C.textBox('YOUR MOVE STUDIO', W / 2, 640, 60, '#fff', '#000', 10, 'Anton'); g.fillStyle = '#e02424'; g.beginPath(); g.roundRect(W / 2 - 200, 700, 400, 90, 20); g.fill(); C.textBox('SUBSCRIBE', W / 2, 745, 54, '#fff', '#000', 0, 'Archivo Black'); g.globalAlpha = 1; }

const F0 = arg('--from') !== undefined ? Math.floor(arg('--from') * FPS) : 0, F1 = arg('--to') !== undefined ? Math.ceil(arg('--to') * FPS) : Math.ceil(TOTAL * FPS);
const vid = `${OUT}/long${NN}_video.mp4`;
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', DRAFT ? '28' : '20', '-preset', DRAFT ? 'veryfast' : 'medium', vid], { stdio: ['pipe', 'inherit', 'inherit'] });
(async () => {
  for (let f = F0; f < F1; f++) {
    const T = f / FPS; C.setTime(T);
    const s = shots.find(x => T >= x.start && T < x.end) || shots[shots.length - 1];
    const lt = clamp((T - s.start) / Math.max(0.01, s.end - s.start));
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    g.save(); const cam = s.cam || [1, 1.06]; const since = T - s.start; const punch = 1 + 0.05 * Math.pow(Math.max(0, 1 - since / 0.28), 2);
    const z = (cam[0] + (cam[1] - cam[0]) * ease(lt)) * punch * 1.03; const cx = s.cx || W / 2, cy = s.cy || H / 2;
    let shx = 0, shy = 0; if (s.shake) { shx = (Math.random() - 0.5) * s.shake * 2; shy = (Math.random() - 0.5) * s.shake * 2; }
    const dx = Math.sin(T * 0.63) * 12 + Math.sin(T * 1.7) * 3, dy = Math.cos(T * 0.81) * 8, rot = Math.sin(T * 0.47) * 0.006;
    g.translate(cx + shx + dx, cy + shy + dy); g.rotate(rot); g.scale(z, z); g.translate(-cx, -cy);
    try { s.draw(lt, T, {}, s); } catch (e) { console.error('shot', s.at, e.message); }
    g.restore(); g.setTransform(1, 0, 0, 1, 0, 0);
    if (since < 0.07 && s.hit) C.flash(0.3);
    C.dust(T, 0.18, 40); C.vignette(0.5, 600); C.grain(0.025);
    titleCard(T); factCard(T); if (T < (SENT[qIdx] || { start: 1e9 }).start) caption(T); chapterCard(T); endCard(T);
    const buf = Buffer.from(g.getImageData(0, 0, W, H).data.buffer);
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  if (DRAFT || arg('--from') !== undefined) { console.log('video only', vid); return; }
  const SFX = require('../shorts/engine/sfx.cjs');
  const ev = [];
  shots.forEach((s, i) => { if (i > 0) ev.push({ name: 'swish', t: Math.max(0, s.start - 0.12), vol: 0.8 }); if (s.hit) ev.push({ name: 'sub', t: s.start, vol: 1 }); (s.sfx || []).forEach(e => { const [nm, off = 0, v = 1] = Array.isArray(e) ? e : [e]; ev.push({ name: nm, t: s.start + off, vol: v }); }); });
  CH.forEach((c, i) => { if (i > 0) ev.push({ name: 'boom', t: c.start + 0.2, vol: 0.7 }); });
  (scene.sfx || []).forEach(([nm, si, off = 0, v = 1]) => ev.push({ name: nm, t: SENT[si].start + off, vol: v }));
  const mixed = `${OUT}/long${NN}_audio.wav`;
  SFX.mix({ narration: `${VD}/voice${NN}.wav`, lead: 0, total: TOTAL, bed: scene.bed, events: ev, out: mixed });
  const final = `${OUT}/long${NN}-${S.slug}.mp4`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', vid, '-i', mixed, '-c:v', 'copy', '-af', 'alimiter=limit=0.84', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', final]);
  fs.unlinkSync(vid); fs.unlinkSync(mixed);
  const ts = s => { const ms = Math.round(s * 1000); const p = (x, l = 2) => String(x).padStart(l, '0'); return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`; };
  fs.writeFileSync(final.replace('.mp4', '.srt'), SENT.map((s, i) => `${i + 1}\n${ts(s.start)} --> ${ts(s.end)}\n${s.text}\n`).join('\n'));
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  fs.writeFileSync(`${OUT}/long${NN}_chapters.txt`, CH.map((c, i) => `${mmss(i === 0 ? 0 : c.start)} ${c.title}`).join('\n') + '\n');
  console.log('rendered', path.basename(final), TOTAL.toFixed(1) + 's');
})();
