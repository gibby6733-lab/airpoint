// node check_cam.js — replays style_preview without rendering and prints framing-guard stats
const http = require('http'), fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const types = { '.js': 'text/javascript', '.html': 'text/html' };
const server = http.createServer((q, r) => { const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage(); p.on('pageerror', (e) => console.log('[error]', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log('[console]', m.text()); });
  await p.goto(`http://localhost:${server.address().port}/style_preview.html?w=270&h=480`); await p.waitForFunction('window.__ready', null, { timeout: 90000 });
  const log = await p.evaluate('window.checkAll()'); const shots = await p.evaluate('window.SHOTS'); let bad = 0; require('fs').writeFileSync(process.env.SHOTS_OUT || '/tmp/shots.json', JSON.stringify(shots));
  for (const s of shots) { const L = log.filter((x) => x.shot === s.id), adj = L.filter((x) => x.adj > 0), fovMax = Math.max(...L.map((x) => x.fovAdd)), mx = Math.max(...L.map((x) => x.mx)), my = Math.max(...L.map((x) => x.my));
    const viol = L.filter((x) => x.mx > .93 || x.my > .81).length; bad += viol; console.log(s.id.padEnd(7), 'frames', String(L.length).padStart(3), 'guard-widened', String(adj.length).padStart(3), 'maxFovx', fovMax.toFixed(2), 'maxNdc', mx.toFixed(2), my.toFixed(2), viol ? 'VIOLATIONS ' + viol : 'ok'); }
  console.log(bad ? 'FAIL ' + bad : 'ALL FRAMES OK'); await b.close(); server.close(); });
