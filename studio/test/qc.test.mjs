// Pipeline test using hand-authored FIXTURES (not agent output): proves rendering works and each QC check really fires.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
process.env.STUDIO_DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-test-'));
const { run, now } = await import('../lib/db.mjs');
const { writeFile } = await import('../lib/files.mjs');
const { enqueueRender, waitRender, startRenderWorker } = await import('../lib/render.mjs');
const { runQC } = await import('../lib/qcrun.mjs');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const pid = 'p_test'; run("INSERT INTO projects(id,name,brief,status,skill_ids,settings,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)", pid, 't', '', 'running', '[]', JSON.stringify({ width: 640, height: 360, fps: 12 }), now(), now());
const sheet = { id: 'mia', name: 'Mia', skin: '#e0ac69', hair: { style: 'ponytail', color: '#5a2d0c' }, outfit: { top: '#a855f7', bottom: '#1f2937', shoes: '#111111' }, height: 180, parts: ['head', 'torso', 'armL', 'armR', 'legL', 'legR'], rig: { joints: ['neck', 'shoulderL', 'shoulderR', 'hipL', 'hipR'] } };
writeFile(pid, 'characters/mia.json', sheet, 'test');
writeFile(pid, 'environments/yard.json', { id: 'yard', background: { sky: ['#9ad1ff', '#e6f4ff'], ground: { y: 700, color: '#5b8c4a' }, layers: [{ type: 'hill', x: 400, y: 700, w: 900, h: 200, color: '#6fa05b' }] }, lighting: { ambient: 1 }, props: [{ id: 'bench1', type: 'bench', x: 1100, y: 740, w: 200, h: 80, color: '#8b5a2b' }] }, 'test');
const good = { id: 'good', title: 'Good', duration: 2, environment: 'yard', transition: { in: 'fade', out: 'fade' }, camera: [{ t: 0, x: 800, y: 450, zoom: 1 }], dialogue: [{ t: 0.5, dur: 1, speaker: 'mia', text: 'Hello!' }], characters: [{ id: 'mia', ref: 'mia', x: 300, y: 740, clips: [{ start: 0, end: 1, action: 'walk', to: [600, 740] }, { start: 1, end: 2, action: 'wave' }] }] };
const variants = {
  good,
  noarm: { ...good, id: 'noarm', characters: [{ ...good.characters[0], omit: ['armR'] }] },
  hair: { ...good, id: 'hair', characters: [{ ...good.characters[0], appearance: { hair: { style: 'spiky' } } }] },
  float: { ...good, id: 'float', characters: [{ ...good.characters[0], y: 500, clips: [{ start: 0, end: 2, action: 'idle' }] }] },
  clip: { ...good, id: 'clip', characters: [{ ...good.characters[0], x: 1100, y: 740, clips: [{ start: 0, end: 2, action: 'idle' }] }] },
  nocam: { ...good, id: 'nocam', camera: [{ t: 0, x: 100, y: 450, zoom: 3 }], characters: [{ ...good.characters[0], x: 1300, clips: [{ start: 0, end: 2, action: 'idle' }] }] },
  dark: { ...good, id: 'dark', lighting: { ambient: 0.1 } },
  tele: { ...good, id: 'tele', characters: [{ ...good.characters[0], clips: [{ start: 0, end: 1, action: 'idle', to: [300, 740] }, { start: 1, end: 2, action: 'idle', from: [900, 740], to: [900, 740] }] }] },
  unfinished: { ...good, id: 'unfinished', dialogue: [{ t: 1.8, dur: 2, speaker: 'mia', text: 'long' }], characters: [{ ...good.characters[0], clips: [] }] },
  badtr: { ...good, id: 'badtr', transition: { in: 'wipe' } },
};
for (const [k, v] of Object.entries(variants)) writeFile(pid, `scenes/${k}.json`, v, 'test');
startRenderWorker();
const expect = { good: null, noarm: 'missing_parts', hair: 'hairstyle', float: 'floating', clip: 'clipping', nocam: 'camera', dark: 'lighting', tele: 'glitches', unfinished: 'unfinished', badtr: 'transitions' };
for (const [k, want] of Object.entries(expect)) {
  const r = await waitRender(enqueueRender(pid, k, 'test').id);
  ok(r.status === 'done' && fs.existsSync(path.join(process.env.STUDIO_DATA, 'projects', pid, 'renders', r.output)), `${k}: rendered real MP4 (${r.frames} frames)`);
  const q = runQC(pid, k, 'test');
  if (!want) ok(q.passed, `${k}: passes QC` + (q.passed ? '' : ' — ' + JSON.stringify(q.issues.filter((i) => i.severity === 'error'))));
  else ok(!q.passed && q.issues.some((i) => i.check === want && i.severity === 'error'), `${k}: QC catches "${want}" → ${q.issues.filter((i) => i.check === want).map((i) => i.message)[0] || 'NOT DETECTED'}`);
}
console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED'); console.log('data dir:', process.env.STUDIO_DATA); process.exit(fails ? 1 : 0);
