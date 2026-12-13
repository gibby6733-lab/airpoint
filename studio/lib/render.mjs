// Rendering pipeline: scene spec -> frames drawn by the engine in headless Chromium -> H.264 MP4 via ffmpeg.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { all, get, run, now, uid, J, projectDir, ROOT } from './db.mjs';
import { emit, changed } from './events.mjs';
import { resolveScene, projectSettings, sceneIds, sceneStatus } from './scene.mjs';
const require = createRequire(import.meta.url);

export function renderHealth() {
  const out = { ffmpeg: false, chromium: false, problems: [] };
  try { const r = require('node:child_process').spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' }); out.ffmpeg = r.status === 0; } catch {}
  if (!out.ffmpeg) out.problems.push('ffmpeg not found on PATH — MP4 encoding is unavailable. Install ffmpeg.');
  try { require('playwright'); out.chromium = true; } catch { out.problems.push('Playwright is not installed — run `npm install` in studio/ and `npx playwright install chromium`.'); }
  return out;
}

let browser = null;
async function getBrowser() {
  if (browser && browser.isConnected()) return browser;
  const { chromium } = require('playwright');
  try { browser = await chromium.launch({ args: ['--no-sandbox'] }); }
  catch (e) { throw new Error('Could not launch Chromium for rendering: ' + e.message.split('\n')[0] + ' — run `npx playwright install chromium`.'); }
  return browser;
}

function ffmpeg(args) {
  return new Promise((resolve, reject) => {
    const p = spawn('ffmpeg', ['-y', '-loglevel', 'error', ...args]); let err = '';
    p.stderr.on('data', (d) => (err += d)); p.on('error', (e) => reject(new Error('ffmpeg failed to start: ' + e.message)));
    p.on('close', (c) => (c === 0 ? resolve() : reject(new Error('ffmpeg exited ' + c + ': ' + err.slice(-300)))));
  });
}

export function enqueueRender(pid, sceneId, by = 'system') {
  const rs = resolveScene(pid, sceneId);
  if (!rs.scene) throw new Error(`Scene "${sceneId}" does not exist (scenes/${sceneId}.json).`);
  if (rs.missing.length) throw new Error(`Cannot render "${sceneId}": missing ${rs.missing.join(', ')}`);
  const st = projectSettings(pid);
  const frames = Math.max(1, Math.round(rs.scene.duration * st.fps));
  const id = uid('rnd');
  run('INSERT INTO renders(id,project_id,scene_id,spec_hash,kind,status,width,height,fps,frames,requested_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)', id, pid, sceneId, rs.hash, 'scene', 'queued', st.width, st.height, st.fps, frames, by, now());
  emit(pid, by, 'render', `queued render of ${sceneId} (${frames} frames, ${st.width}×${st.height}@${st.fps})`, { render: id });
  changed('renders', pid);
  return get('SELECT * FROM renders WHERE id=?', id);
}
export async function waitRender(id, signal) {
  for (;;) {
    const r = get('SELECT * FROM renders WHERE id=?', id);
    if (!r || r.status === 'done' || r.status === 'failed') return r;
    if (signal && signal.aborted) throw new Error('aborted');
    await new Promise((res) => setTimeout(res, 400));
  }
}

let busy = false;
export function startRenderWorker() {
  run("UPDATE renders SET status='queued' WHERE status='running'");
  setInterval(async () => {
    if (busy) return; const r = get("SELECT * FROM renders WHERE status='queued' AND kind='scene' ORDER BY created_at LIMIT 1"); if (!r) return;
    busy = true; try { await doRender(r); } catch (e) {
      run("UPDATE renders SET status='failed', error=?, finished_at=? WHERE id=?", String(e.message || e).slice(0, 500), now(), r.id);
      emit(r.project_id, 'renderer', 'error', `render of ${r.scene_id} failed: ${e.message}`, { render: r.id }); changed('renders', r.project_id);
    } finally { busy = false; }
  }, 500);
}

async function doRender(r) {
  const pid = r.project_id; const rs = resolveScene(pid, r.scene_id);
  if (!rs.scene || rs.missing.length) throw new Error('scene inputs changed/missing: ' + rs.missing.join(', '));
  run("UPDATE renders SET status='running', started_at=?, spec_hash=? WHERE id=?", now(), rs.hash, r.id);
  emit(pid, 'renderer', 'render', `rendering ${r.scene_id}`, { render: r.id }); changed('renders', pid);
  const dir = path.join(projectDir(pid), 'renders'); fs.mkdirSync(dir, { recursive: true });
  const fdir = path.join(dir, r.id + '_frames'); fs.mkdirSync(fdir, { recursive: true });
  const W = r.width, H = r.height, fps = r.fps; const frames = Math.max(1, Math.round(rs.scene.duration * fps));
  const b = await getBrowser(); const page = await b.newPage({ viewport: { width: W, height: H } });
  const analysis = []; const warnings = new Set(); let posterIdx = Math.floor(frames / 2);
  try {
    await page.setContent(`<body style="margin:0"><canvas id="c" width="${W}" height="${H}"></canvas></body>`);
    await page.addScriptTag({ path: path.join(ROOT, 'public/engine/engine.cjs') });
    await page.evaluate(() => { window.__prev = null; });
    for (let i = 0; i < frames; i++) {
      const t = i / fps;
      const res = await page.evaluate(({ scene, sheets, t, W, H }) => {
        const c = document.getElementById('c'), ctx = c.getContext('2d', { willReadFrequently: true });
        const rf = StageEngine.renderFrame(ctx, W, H, scene, sheets, t);
        const a = StageEngine.analyzeCanvas(c, window.__prev); window.__prev = a.gray;
        return { lum: a.lum, std: a.std, diff: a.diff, warnings: rf.warnings, jpeg: c.toDataURL('image/jpeg', 0.92).split(',')[1] };
      }, { scene: rs.scene, sheets: rs.sheets, t, W, H });
      fs.writeFileSync(path.join(fdir, `f_${String(i).padStart(5, '0')}.jpg`), Buffer.from(res.jpeg, 'base64'));
      analysis.push({ lum: +res.lum.toFixed(4), std: +res.std.toFixed(4), diff: +res.diff.toFixed(4) }); res.warnings.forEach((w) => warnings.add(w));
      if (i % 4 === 0 || i === frames - 1) { run('UPDATE renders SET done_frames=?, progress=? WHERE id=?', i + 1, (i + 1) / frames * 0.9, r.id); changed('renders', pid); }
    }
  } finally { await page.close().catch(() => {}); }
  const out = path.join(dir, r.id + '.mp4');
  await ffmpeg(['-framerate', String(fps), '-i', path.join(fdir, 'f_%05d.jpg'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-movflags', '+faststart', out]);
  const poster = path.join(dir, r.id + '.jpg'); fs.copyFileSync(path.join(fdir, `f_${String(posterIdx).padStart(5, '0')}.jpg`), poster);
  fs.rmSync(fdir, { recursive: true, force: true });
  run("UPDATE renders SET status='done', progress=1, done_frames=?, output=?, poster=?, analysis=?, finished_at=? WHERE id=?", frames, path.basename(out), path.basename(poster), JSON.stringify({ frames: analysis, warnings: [...warnings] }), now(), r.id);
  emit(pid, 'renderer', 'render', `finished render of ${r.scene_id} (${frames} frames)`, { render: r.id }); changed('renders', pid);
}

/** Concatenate the QC-passed renders of every scene, in order, into the final MP4. Refuses if any scene has not passed QC. */
export async function assembleFinal(pid, by = 'editor') {
  const ids = sceneIds(pid); if (!ids.length) throw new Error('No scenes exist yet.');
  const blockers = []; const parts = [];
  for (const id of ids) { const s = sceneStatus(pid, id); if (s.status !== 'passed') blockers.push(`${id}: ${s.status}`); else parts.push(s.render); }
  if (blockers.length) throw new Error('Cannot assemble final video — scenes not QC-passed: ' + blockers.join('; '));
  const st = projectSettings(pid); const dir = path.join(projectDir(pid), 'renders'); const id = uid('fin');
  const list = path.join(dir, id + '_list.txt'); fs.writeFileSync(list, parts.map((p) => `file '${path.join(dir, p.output)}'`).join('\n'));
  const out = path.join(dir, id + '.mp4');
  run('INSERT INTO renders(id,project_id,scene_id,kind,status,width,height,fps,frames,requested_by,created_at,started_at,progress) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)', id, pid, null, 'final', 'running', st.width, st.height, st.fps, parts.reduce((n, p) => n + p.frames, 0), by, now(), now(), 0.1);
  emit(pid, by, 'render', `assembling final video from ${parts.length} scenes`, { render: id }); changed('renders', pid);
  try {
    await ffmpeg(['-f', 'concat', '-safe', '0', '-i', list, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-movflags', '+faststart', out]);
    await ffmpeg(['-ss', '0.3', '-i', out, '-frames:v', '1', path.join(dir, id + '.jpg')]).catch(() => {});
  } catch (e) { run("UPDATE renders SET status='failed', error=?, finished_at=? WHERE id=?", e.message, now(), id); throw e; }
  fs.rmSync(list, { force: true });
  run("UPDATE renders SET status='done', progress=1, done_frames=frames, output=?, poster=?, finished_at=? WHERE id=?", path.basename(out), id + '.jpg', now(), id);
  run("UPDATE projects SET final_render_id=?, status='awaiting_approval', updated_at=? WHERE id=?", id, now(), pid);
  emit(pid, by, 'milestone', 'Final video assembled — awaiting your approval', { render: id }); changed('projects', pid); changed('renders', pid);
  return get('SELECT * FROM renders WHERE id=?', id);
}
