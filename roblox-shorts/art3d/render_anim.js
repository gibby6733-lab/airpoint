// PAGE=town_anim.html QS='theme=maple&seed=7&dur=12' node render_anim.js ... renders the town flythrough instead of the Rey motion test
// node render_anim.js <outDir> <w> <h> <fps> [workers] [startFrame] [endFrame]
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const [outDir, W = 720, H = 1280, FPS = 30, WORKERS = 4, S = 0, E = -1] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const types = { '.js': 'text/javascript', '.html': 'text/html' };
const server = http.createServer((q, r) => { const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(__dirname) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const url = `http://localhost:${server.address().port}/${process.env.PAGE || 'anim.html'}?w=${W}&h=${H}&fps=${FPS}${process.env.QS ? '&' + process.env.QS : ''}`;
  const first = await b.newPage(); first.on('pageerror', (e) => console.log('[error]', e.message)); await first.goto(url); await first.waitForFunction('window.__ready', null, { timeout: 60000 });
  const total = await first.evaluate('window.TOTAL_FRAMES'); const end = +E < 0 ? total : Math.min(+E, total); console.log('frames', total, 'rendering', S, '->', end);
  const pages = [first]; for (let k = 1; k < +WORKERS; k++) { const p = await b.newPage(); p.on('pageerror', (e) => console.log('[error]', e.message)); await p.goto(url); await p.waitForFunction('window.__ready'); pages.push(p); }
  let next = +S, done = 0; const t0 = Date.now();
  await Promise.all(pages.map(async (p) => { while (true) { const i = next++; if (i >= end) return;
    const d = await p.evaluate((n) => window.renderFrame(n), i); fs.writeFileSync(path.join(outDir, `f_${String(i).padStart(5, '0')}.jpg`), Buffer.from(d.split(',')[1], 'base64'));
    if (++done % 30 === 0) console.log(`${done}/${end - +S} frames, ${((Date.now() - t0) / 1000).toFixed(0)}s`); } }));
  await b.close(); server.close(); console.log('done in', ((Date.now() - t0) / 1000).toFixed(0), 's');
});
