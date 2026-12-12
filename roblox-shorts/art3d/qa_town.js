// node qa_town.js [seeds=1,2,3] [themes=maple]  -> prints a per-town report, exits 1 on any problem
const http = require('http'), fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const [seeds = '1,2,3', themes = 'maple'] = process.argv.slice(2); const types = { '.js': 'text/javascript', '.html': 'text/html' };
const srv = http.createServer((q, r) => { const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(__dirname) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage();
  p.on('console', (m) => { if (m.text().startsWith('hit')) console.log(m.text()); }); p.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await p.goto(`http://localhost:${srv.address().port}/town_qa.html?seeds=${seeds}&themes=${themes}`, { waitUntil: 'commit' }); await p.waitForFunction('window.__done', null, { timeout: 600000 });
  const res = await p.evaluate('window.__qa'); let bad = 0;
  for (const r of res) { console.log(`${r.theme} seed ${r.seed}: ${r.buildings} buildings, ${r.meshes} meshes (${r.frozenMeshes} frozen), ${r.tris} tris, build ${r.buildMs} ms, ${r.cars} cars, ${r.peds} peds (${r.crossers} crossers: ${r.crossings} crossings, ${r.visits} door visits in 150 s) -> ${r.problems.length ? r.problems.length + ' PROBLEMS' : 'ok'}`); for (const m of [...new Set(r.problems)].slice(0, 12)) console.log('   -', m); bad += r.problems.length; }
  await b.close(); srv.close(); process.exit(bad ? 1 : 0); });
