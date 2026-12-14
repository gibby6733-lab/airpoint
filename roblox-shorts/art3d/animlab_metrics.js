// node animlab_metrics.js out.json [fps]  -> runs the lab's frame-by-frame inspection (foot slide, floating, pops, clipping) for every clip, original vs repaired
const http = require('http'), fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const [outFile, FPS = 60] = process.argv.slice(2);
const types = { '.js': 'text/javascript', '.html': 'text/html' };
const server = http.createServer((q, r) => { const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(__dirname) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage(); p.on('pageerror', (e) => console.log('[error]', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log('[console]', m.text()); });
  await p.goto(`http://localhost:${server.address().port}/animlab.html?clip=idle`); await p.waitForFunction('window.__ready', null, { timeout: 60000 });
  const res = await p.evaluate((f) => window.measureAll(f), +FPS); fs.writeFileSync(outFile, JSON.stringify(res, null, 1)); await b.close(); server.close();
  for (const r of res) console.log(r.id.padEnd(11), 'v' + r.ver, 'slide max', String(r.slide.max).padStart(6), 'bad', String(r.slide.badFrames).padStart(4), '| float', String(r.floating.max).padStart(6), 'bad', String(r.floating.badFrames).padStart(4), '| pen', r.penetration.min, '| pops', r.pops.count, '| entry', r.entryPop, '| jit', r.jitter, '| clip', JSON.stringify(Object.keys(r.clipping)));
});
