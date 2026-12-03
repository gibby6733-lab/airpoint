// Proof of concept: 2D characters (our engine, thick features) inside a 3D hallway with heavy camera moves.
// Usage: node poc.cjs <three_build_dir> <out.mp4> [seconds]
const path = require('path'), fs = require('fs'), http = require('http');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const E = path.join(__dirname, '..', 'engine');
const C = require(path.join(E, 'core.cjs'));
const SK = '/root/.claude/skills/directing-stickman-videos';
const { createCanvas } = require(SK + '/node_modules/@napi-rs/canvas');
const THREE_DIR = process.argv[2], OUT = process.argv[3], DUR = +(process.argv[4] || 6), FPS = 30;

// ---- 2D characters with thick features: chunky limbs, heavy ink, no 2D floor shadow (the 3D set casts it)
C.STYLE.ink = 11; C.STYLE.shadows = false;
const SW = 600, SH = 1200, sprite = createCanvas(SW, SH), sg = sprite.getContext('2d');
function drawSprite(draw) { const g = C.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, C.W, C.H); draw(); sg.clearRect(0, 0, SW, SH); sg.drawImage(C.canvas, 240, 700, SW, SH, 0, 0, SW, SH); return 'data:image/png;base64,' + sprite.toBuffer('image/png').toString('base64'); }
const bang = (T, i) => () => { const a = Math.sin(T * 9 + i * 1.7); return { armL: [-0.15 + a * 0.35, -0.1 + a * 0.4], armR: [0.1 - a * 0.35, 0.15 - a * 0.3], legL: [1.75, 1.65], legR: [1.4, 1.5] }; };
const CHARS = [{ name: 'linda', x: -0.55, z: -6.0 }, ...[0, 1, 2, 3].map(i => ({ name: 'z' + i, x: 1.45 - (i % 2) * 0.35, z: -8.5 - i * 0.42 }))];
function sprites(T) {
  const out = {};
  out.linda = drawSprite(() => C.fig({ x: 540, y: 1850, s: 2.6, lw: 15, kind: 'adult', pose: 'hold', dress: '#f49ab8', face: 'smug', talk: T > 0.4 && T < 3.7 ? 'AEOMEA'[Math.floor(T * 9) % 6] : false, shoes: '#f4c2d4', shadow: false,
    hair: (hx, hy, hr) => { C.g.fillStyle = '#8a5a2a'; C.g.beginPath(); C.g.ellipse(hx, hy - hr * 0.25, hr * 1.25, hr * 1.05, 0, 0, 7); C.g.fill(); },
    extra: (hd, s2, hip, arms, sc) => { for (let i = -2; i <= 2; i++) { const cx = hd[0] + i * 17 * sc, cy = hd[1] - 42 * sc + Math.abs(i) * 6 * sc; C.g.fillStyle = ['#ff6fa0', '#6fc8ff', '#ffd23f'][(i + 3) % 3]; C.g.strokeStyle = '#111'; C.g.lineWidth = 3 * sc; C.g.beginPath(); C.g.roundRect(cx - 7 * sc, cy - 11 * sc, 14 * sc, 22 * sc, 5 * sc); C.g.fill(); C.g.stroke(); } },
    held: (p, sc) => { C.rect(p[0] - 22 * sc, p[1] - 70 * sc, 50 * sc, 66 * sc, '#ffffff'); C.rect(p[0] - 22 * sc, p[1] - 70 * sc, 50 * sc, 14 * sc, '#d0487a'); } }));
  for (let i = 0; i < 4; i++) out['z' + i] = drawSprite(() => C.fig({ x: 540, y: 1850, s: 2.6, lw: 15, kind: 'zombie', pose: bang(T, i), face: 'zombie', look: [1, 0], lean: 10, shadow: false }));
  return out;
}
// ---- camera: crane down, push in on Linda, orbit, whip-pan to the zombies at 3B
const K = [
  { t: 0.0, pos: [0, 2.75, 1.6], look: [0, 1.1, -8], fov: 56 },
  { t: 1.4, pos: [0.25, 1.7, -1.2], look: [-0.45, 1.2, -6], fov: 50 },
  { t: 3.1, pos: [0.85, 1.45, -3.7], look: [-0.55, 1.3, -6], fov: 40 },
  { t: 4.5, pos: [-1.35, 1.5, -4.5], look: [-0.4, 1.25, -6.6], fov: 44 },
  { t: 5.05, pos: [-1.05, 1.5, -6.2], look: [1.6, 1.3, -9.0], fov: 40 },
  { t: 6.0, pos: [-0.55, 1.42, -7.1], look: [1.55, 1.25, -9.3], fov: 34 },
];
const sm = x => x * x * (3 - 2 * x), lerp = (a, b, k) => a + (b - a) * k, lv = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
function cam(T) { let i = 0; while (i < K.length - 2 && T > K[i + 1].t) i++; const a = K[i], b = K[i + 1]; const k = sm(Math.min(1, Math.max(0, (T - a.t) / (b.t - a.t)))); const n = [Math.sin(T * 2.1) * 0.012 + Math.sin(T * 5.3) * 0.005, Math.cos(T * 1.7) * 0.01, 0];
  return { pos: lv(a.pos, b.pos, k).map((v, j) => v + n[j]), look: lv(a.look, b.look, k), fov: lerp(a.fov, b.fov, k), roll: Math.sin(T * 0.8) * 0.012 }; }

(async () => {
  const page_html = fs.readFileSync(path.join(__dirname, 'page.html'));
  const srv = http.createServer((q, r) => { if (q.url.startsWith('/three/')) { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(fs.readFileSync(path.join(THREE_DIR, path.basename(q.url)))); } r.writeHead(200, { 'content-type': 'text/html' }); r.end(page_html); }).listen(0);
  const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('console', m => { if (m.type() === 'error') console.error('page:', m.text()); });
  await page.goto(`http://127.0.0.1:${port}/`); await page.waitForFunction(() => window.setup);
  await page.evaluate(c => window.setup(c), { chars: CHARS.map(c => ({ name: c.name, x: c.x, z: c.z, h: 2.0 })) });
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
  const canvas = await page.$('canvas'); const t0 = Date.now(); const N = Math.round(DUR * FPS);
  for (let f = 0; f < N; f++) {
    const T = f / FPS; C.setTime(T);
    await page.evaluate(([t, c, s]) => window.frame(t, c, s), [T, cam(T), sprites(T)]);
    const jpg = await canvas.screenshot({ type: 'jpeg', quality: 94 });
    if (!ff.stdin.write(jpg)) await new Promise(r => ff.stdin.once('drain', r));
    if (f % 30 === 0) console.log(`frame ${f}/${N}  ${((Date.now() - t0) / (f + 1)).toFixed(0)} ms/frame`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close(); srv.close();
  console.log('done', OUT, ((Date.now() - t0) / 1000).toFixed(0) + 's');
})();
