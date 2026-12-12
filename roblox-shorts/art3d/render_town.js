// node render_town.js <theme> <view> <out.png> [w] [h]
const http = require('http'), fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const [theme = 'maple', view = 'street', out = 'town.png', W = 1280, H = 720, seed = 7, extra = ''] = process.argv.slice(2);
const types = { '.js': 'text/javascript', '.html': 'text/html' };
const srv = http.createServer((q, r) => { const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(__dirname) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage({ viewport: { width: +W, height: +H } });
  p.on('pageerror', (e) => console.log('[error]', e.message)); p.on('console', (m) => { const t = m.text(); if (m.type() === 'error' || t.startsWith("build") || t.startsWith("hero")) console.log('[console]', t); });
  await p.goto(`http://localhost:${srv.address().port}/${process.env.PAGE || 'town.html'}?theme=${theme}&view=${view}&w=${W}&h=${H}&seed=${seed}${extra}`); await p.waitForFunction('window.__done', null, { timeout: 120000 });
  await p.locator('#out').screenshot({ path: out }); console.log('wrote', out); await b.close(); srv.close(); });
