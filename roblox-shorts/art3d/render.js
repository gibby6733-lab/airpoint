// node render.js [turnaround|expressions] [out.png]
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const mode = process.argv[2] || 'turnaround', outPath = path.resolve(process.argv[3] || `../art/rey-${mode}.png`);
const types = { '.js': 'text/javascript', '.html': 'text/html', '.mjs': 'text/javascript' };
const server = http.createServer((q, r) => {
  const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0].replace(/^\/$/, '/sheet.html')));
  if (!f.startsWith(__dirname) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 800 } });
  p.on('console', (m) => console.log('[page]', m.text())); p.on('pageerror', (e) => console.log('[error]', e.message));
  await p.goto(`http://localhost:${server.address().port}/sheet.html?mode=${mode}`);
  await p.waitForFunction('window.__done === true', null, { timeout: 120000 });
  await p.locator('#out').screenshot({ path: outPath, omitBackground: false });
  await b.close(); server.close(); console.log('wrote', outPath);
});
