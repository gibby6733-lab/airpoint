// node render_list.js <outDir> <w> <h> <fps> <frames.json> ; env PAGE, QS. Renders only the listed frame numbers (inspection sheets).
const http = require('http'), fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const [outDir, W = 540, H = 960, FPS = 60, listFile] = process.argv.slice(2); fs.mkdirSync(outDir, { recursive: true });
const frames = JSON.parse(fs.readFileSync(listFile)); const types = { '.js': 'text/javascript', '.html': 'text/html' };
const server = http.createServer((q, r) => { const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(__dirname) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage(); p.on('pageerror', (e) => console.log('[error]', e.message));
  await p.goto(`http://localhost:${server.address().port}/${process.env.PAGE || 'story_ep4.html'}?w=${W}&h=${H}&fps=${FPS}${process.env.QS ? '&' + process.env.QS : ''}`); await p.waitForFunction('window.__ready', null, { timeout: 120000 });
  for (const i of frames) { const d = await p.evaluate((n) => window.renderFrame(n), i); fs.writeFileSync(path.join(outDir, `f_${String(i).padStart(5, '0')}.jpg`), Buffer.from(d.split(',')[1], 'base64')); }
  await b.close(); server.close(); console.log('done', frames.length);
});
