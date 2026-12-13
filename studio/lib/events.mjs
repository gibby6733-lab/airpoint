import { run, all, now, J } from './db.mjs';

const clients = new Set();
export function sseHandler(req, res) {
  res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive', 'x-accel-buffering': 'no' });
  res.write('retry: 2000\n\n');
  const c = { res }; clients.add(c);
  const hb = setInterval(() => res.write(': hb\n\n'), 15000);
  req.on('close', () => { clearInterval(hb); clients.delete(c); });
}
export function broadcast(obj) { const s = `data: ${JSON.stringify(obj)}\n\n`; for (const c of clients) { try { c.res.write(s); } catch {} } }

/** Persist + stream an activity event. */
export function emit(project_id, agent, type, text, data = null) {
  const ts = now();
  const r = run('INSERT INTO events(project_id,agent,type,text,data,ts) VALUES(?,?,?,?,?,?)', project_id, agent, type, String(text).slice(0, 600), data ? JSON.stringify(data) : null, ts);
  broadcast({ k: 'event', id: Number(r.lastInsertRowid), project_id, agent, type, text: String(text).slice(0, 600), data, ts });
}
export function changed(scope, project_id) { broadcast({ k: 'change', scope, project_id }); }
export function recentEvents(project_id, limit = 150) {
  const rows = project_id ? all('SELECT * FROM events WHERE project_id=? ORDER BY id DESC LIMIT ?', project_id, limit) : all('SELECT * FROM events ORDER BY id DESC LIMIT ?', limit);
  return rows.map((r) => ({ ...r, data: J(r.data) }));
}
