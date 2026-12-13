// node audit_ep4.js — runs the automated character/scene audit on every frame of story_ep4 (no rendering). FPS=30 node audit_ep4.js
const http = require('http'), fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const types = { '.js': 'text/javascript', '.html': 'text/html' };
const server = http.createServer((q, r) => { const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage(); p.on('pageerror', (e) => console.log('[error]', e.message));
  await p.goto(`http://localhost:${server.address().port}/story_ep4.html?w=270&h=480&fps=${process.env.FPS || 24}`); await p.waitForFunction('window.__ready', null, { timeout: 90000 });
  const total = await p.evaluate('window.TOTAL_FRAMES'); const all = [];
  for (let i = 0; i < total; i++) all.push(...await p.evaluate((n) => window.auditFrame(n), i));
  fs.writeFileSync(process.env.AUDIT_OUT || '/tmp/audit.json', JSON.stringify(all)); const by = {}; for (const x of all) { const k = x.test + ' ' + x.id + ' ' + x.msg.replace(/[-\d.]+/g, '#'); (by[k] ||= []).push(x.i); }
  console.log('frames audited', total, 'issues', all.length); for (const [k, v] of Object.entries(by)) console.log(k.padEnd(60), 'x' + v.length, 'frames', v[0] + '-' + v[v.length - 1]); await b.close(); server.close(); });
