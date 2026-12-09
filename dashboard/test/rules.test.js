const test = require('node:test'), assert = require('node:assert');
const os = require('node:os'), fs = require('node:fs'), path = require('node:path');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dash-')); process.env.DASH_DATA = dir; process.env.DASH_DB = path.join(dir, 't.sqlite');
const { server } = require('../server'); const { run, get, setSetting } = require('../lib/db'); const stats = require('../lib/stats'); const { addSnapshot } = require('../lib/sync');
let base, cookie = '';
const call = async (p, method = 'GET', body, headers = {}) => { const r = await fetch(base + p, { method, headers: { 'x-requested-with': 'dashboard', 'content-type': 'application/json', cookie, ...headers }, body: body ? JSON.stringify(body) : undefined }); const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0]; return { status: r.status, json: await r.json().catch(() => ({})) }; };
test.before(async () => { await new Promise(ok => server.listen(0, '127.0.0.1', ok)); base = 'http://127.0.0.1:' + server.address().port; await call('/api/setup', 'POST', { username: 'u', password: 'longenoughpass' }); });
test.after(() => server.close());

test('every Claude route refuses without confirm AND matching click header; no usage row is created', async () => {
  for (const b of ['generate-script', 'analyze-performance', 'analyze-winners', 'generate-strategy', 'polish-post', 'analyze-quality']) {
    assert.equal((await call('/api/claude/' + b, 'POST', {})).status, 400);
    assert.equal((await call('/api/claude/' + b, 'POST', { confirm: true })).status, 400);
    assert.equal((await call('/api/claude/' + b, 'POST', { confirm: true }, { 'x-manual-click': 'other' })).status, 400);
  }
  assert.equal(get('SELECT COUNT(*) c FROM claude_usage').c, 0);
});
test('with a confirmed click but no key, nothing is sent and the dashboard still works', async () => {
  assert.equal((await call('/api/claude/analyze-performance', 'POST', { confirm: true }, { 'x-manual-click': 'analyze-performance' })).status, 400);
  assert.equal((await call('/api/overview?range=all')).status, 200);
});
test('publish requires confirm:true', async () => { assert.equal((await call('/api/publish', 'POST', { video_id: 1 })).status, 400); });
test('API requires login and the anti-CSRF header', async () => {
  assert.equal((await fetch(base + '/api/overview')).status, 401);
  assert.equal((await fetch(base + '/api/videos', { method: 'POST', headers: { cookie }, body: '{}' })).status, 403);
});
test('secrets are never returned by /api/settings', async () => {
  await call('/api/settings', 'PUT', { claude_api_key: 'sk-ant-SECRET123', buffer_token: 'tok-SECRET' });
  const raw = JSON.stringify((await call('/api/settings')).json); assert.ok(!raw.includes('SECRET')); assert.ok(raw.includes('set'));
  assert.ok(!fs.readFileSync(process.env.DASH_DB).includes('SECRET123'), 'stored encrypted');
});
test('snapshots are append-only and milestones use the real closest snapshot', () => {
  const pub = new Date(Date.now() - 10 * 86400000).toISOString().slice(0, 19).replace('T', ' ');
  const id = Number(run('INSERT INTO videos(title,status,published_at) VALUES(?,?,?)', 'T', 'Published', pub).lastInsertRowid);
  const t = h => new Date(Date.parse(pub.replace(' ', 'T') + 'Z') + h * 3600000).toISOString().slice(0, 19);
  for (const [h, v] of [[25, 100], [170, 400], [1000, 900]]) run('INSERT INTO snapshots(video_id,taken_at,source,views) VALUES(?,?,?,?)', id, t(h), 'manual', v);
  const m = stats.milestones(get('SELECT * FROM videos WHERE id=?', id));
  assert.equal(m['24h'].views, 100); assert.equal(m['7d'].views, 400); assert.equal(m['48h'], null, 'no snapshot near 48h → unavailable, not invented'); assert.equal(m['30d'], null);
  assert.equal(get('SELECT COUNT(*) c FROM snapshots WHERE video_id=?', id).c, 3);
});
test('patterns refuse to call tiny or one-video-driven groups repeatable', () => {
  for (let i = 0; i < 6; i++) { const pub = new Date(Date.now() - (5 + i) * 86400000).toISOString().slice(0, 19).replace('T', ' '); const id = Number(run('INSERT INTO videos(title,status,published_at,category) VALUES(?,?,?,?)', 'v' + i, 'Published', pub, i < 3 ? 'A' : 'B').lastInsertRowid); addSnapshot(id, 'manual', { views: i === 0 ? 5000 : 50, likes: 2 }); }
  const p = stats.patterns(); const a = p.dims.category.find(g => g.group === 'A');
  assert.equal(a.reliability, 'driven by one video');
});
test('studio rejects unsupported formats and missing data is labelled, not faked', async () => {
  const pid = (await call('/api/studio/projects', 'POST', { name: 'p' })).json.id;
  const r = await fetch(`${base}/api/studio/upload?project=${pid}&name=x.avi`, { method: 'POST', headers: { 'x-requested-with': 'dashboard', cookie }, body: 'abc' });
  assert.equal((await r.json()).ok, false);
  const ex = (await call('/api/studio/experiments', 'POST', { name: 'e' })).json.id;
  assert.match((await call('/api/studio/experiments/' + ex)).json.verdict, /Not enough comparable data/);
});
test('edit plan: cuts remove time, speed shortens it, impossible edits are refused', () => {
  const studio = require('../lib/studio'); const tech = { duration_s: 30, width: 1080, height: 1920, has_audio: true };
  const p = studio.buildEditPlan(tech, [{ kind: 'cut', start_s: 2, end_s: 5, params: {} }, { kind: 'speed', start_s: 10, end_s: 14, params: { factor: 2 } }], { font: null });
  assert.ok(Math.abs(p.outDur - (30 - 3 - 2)) < 0.01, 'cut 3s + 4s at 2x saves 2s');
  assert.throws(() => studio.buildEditPlan(tech, [{ kind: 'cut', start_s: 0, end_s: 30, params: {} }], {}), /nothing would be left/);
  assert.throws(() => studio.validateOp('speed', { start_s: 1, end_s: 2, params: { factor: 5 } }), /0.5/);
  assert.throws(() => studio.validateOp('zoom', { start_s: 3, end_s: 2, params: { scale: 1.5 } }), /end after start/);
});
