import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { all, get, run, now, uid, J, setting, setSetting, DATA, ROOT, projectDir } from './lib/db.mjs';
import { sseHandler, emit, changed, recentEvents } from './lib/events.mjs';
import { saveSkill, listSkills, getSkill, updateSkillMeta, deleteSkill, skillFile, skillConfig } from './lib/skills.mjs';
import { listFiles, readFile, writeFile, history, restore } from './lib/files.mjs';
import { providerStatus } from './lib/llm.mjs';
import { bufferStatus, bufferEnv, sendToBuffer, bufferPosts } from './lib/buffer.mjs';
import { renderHealth, startRenderWorker, enqueueRender } from './lib/render.mjs';
import { startScheduler, startProject, agentControl, projectControl, agentsSnapshot, createTask, ROLES, ROLE_IDS, setProjectStatus } from './lib/agents.mjs';
import { sceneIds, sceneStatus, resolveScene, projectRow, projectSettings } from './lib/scene.mjs';
import { runQC } from './lib/qcrun.mjs';

const PUB = path.join(ROOT, 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.cjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.zip': 'application/zip', '.ico': 'image/x-icon' };

const send = (res, code, body, headers = {}) => { const s = typeof body === 'string' ? body : JSON.stringify(body); res.writeHead(code, { 'content-type': typeof body === 'string' ? 'text/plain' : 'application/json', 'cache-control': 'no-store', ...headers }); res.end(s); };
const readBody = (req, limit = 80 * 1024 * 1024) => new Promise((resolve, reject) => { const ch = []; let n = 0; req.on('data', (d) => { n += d.length; if (n > limit) { reject(new Error('request too large')); req.destroy(); } else ch.push(d); }); req.on('end', () => { try { resolve(ch.length ? JSON.parse(Buffer.concat(ch).toString('utf8')) : {}); } catch { reject(new Error('invalid JSON body')); } }); });

function projectProgress(p) {
  if (p.status === 'completed') return 1; if (p.status === 'awaiting_approval') return 0.98;
  const t = get("SELECT count(*) n, sum(status='done') d FROM tasks WHERE project_id=?", p.id); if (!t.n) return 0;
  return Math.min(0.95, (t.d || 0) / t.n);
}
function projectCard(p) {
  const pr = { ...p, skill_ids: J(p.skill_ids, []), settings: J(p.settings, {}) };
  const scenes = sceneIds(p.id); const passed = scenes.filter((s) => sceneStatus(p.id, s).status === 'passed').length;
  const thumb = get("SELECT poster, project_id FROM renders WHERE project_id=? AND status='done' AND poster IS NOT NULL ORDER BY created_at DESC LIMIT 1", p.id);
  const ag = agentsSnapshot(p.id);
  return { ...pr, progress: projectProgress(p), scenes: scenes.length, scenesPassed: passed, thumb: thumb ? `/media/${p.id}/${thumb.poster}` : null, activeAgents: ag.filter((a) => a.status === 'working').map((a) => a.role), tasks: get("SELECT count(*) total, sum(status='done') done, sum(status='failed') failed FROM tasks WHERE project_id=?", p.id) };
}
function renderView(r) { return { ...r, analysis: undefined, url: r.output ? `/media/${r.project_id}/${r.output}` : null, poster: r.poster ? `/media/${r.project_id}/${r.poster}` : null, projectName: (get('SELECT name FROM projects WHERE id=?', r.project_id) || {}).name }; }

function sceneViews(pid) {
  return sceneIds(pid).map((id) => {
    const st = sceneStatus(pid, id); const rs = resolveScene(pid, id); const reports = all('SELECT id,round,status,created_at FROM qc_reports WHERE project_id=? AND scene_id=? ORDER BY created_at', pid, id);
    const lastQC = st.qc ? { id: st.qc.id, status: st.qc.status, round: st.qc.round, ...J(st.qc.issues, {}), checks: J(st.qc.checks, []) } : null;
    return { id, title: rs.scene && rs.scene.title, duration: rs.scene && rs.scene.duration, order: rs.scene && rs.scene.order, environment: rs.scene && rs.scene.environment, characters: rs.scene ? (rs.scene.characters || []).map((c) => c.ref) : [], status: st.status, missing: st.missing || [], renderError: st.renderError, video: st.render && st.render.output ? `/media/${pid}/${st.render.output}` : null, poster: st.render && st.render.poster ? `/media/${pid}/${st.render.poster}` : null, renderProgress: st.render ? st.render.progress : 0, qc: lastQC, qcRounds: reports, hash: st.hash };
  });
}

const routes = [];
const R = (method, re, fn) => routes.push({ method, re: new RegExp('^' + re + '$'), fn });

R('GET', '/api/health', async () => ({ provider: providerStatus(), render: renderHealth(), node: process.version, buffer: bufferEnv(), dataDir: DATA, roles: ROLE_IDS.map((r) => ({ id: r, name: ROLES[r].name, color: ROLES[r].color, model: setting('models', {})[r] || ROLES[r].model })) }));
R('GET', '/api/settings', async () => ({ provider: setting('provider', 'auto'), models: setting('models', {}), concurrency: setting('concurrency', {}), max_llm_calls: setting('max_llm_calls', 400), max_parallel_llm: setting('max_parallel_llm', 4), defaults: setting('defaults', { width: 960, height: 540, fps: 15, target_scenes: 3, scene_seconds: 5 }), roles: ROLE_IDS.map((r) => ({ id: r, name: ROLES[r].name, model: ROLES[r].model, concurrency: ROLES[r].concurrency })) }));
R('PUT', '/api/settings', async (q, b) => { for (const k of ['provider', 'models', 'concurrency', 'max_llm_calls', 'max_parallel_llm', 'defaults']) if (b[k] !== undefined) setSetting(k, b[k]); changed('settings'); return { ok: true }; });

/* ---------- skills ---------- */
R('GET', '/api/skills', async () => listSkills());
R('GET', '/api/skills/([\\w-]+)', async (q, b, m) => getSkill(m[1]) || 404);
R('POST', '/api/skills', async (q, b) => { const files = (b.files || []).map((f) => ({ path: f.path, buf: Buffer.from(f.b64 || '', 'base64') })); return saveSkill(files, b.replace || null); });
R('PATCH', '/api/skills/([\\w-]+)', async (q, b, m) => updateSkillMeta(m[1], b));
R('DELETE', '/api/skills/([\\w-]+)', async (q, b, m) => { deleteSkill(m[1]); return { ok: true }; });

/* ---------- projects ---------- */
R('GET', '/api/projects', async () => all('SELECT * FROM projects ORDER BY created_at DESC').map(projectCard));
R('POST', '/api/projects', async (q, b) => {
  if (!b.name || !String(b.name).trim()) throw new Error('Project name is required.');
  if (!b.brief || String(b.brief).trim().length < 10) throw new Error('Please provide an animation idea / script / brief (at least a sentence).');
  const skill_ids = (b.skill_ids || []).filter((id) => getSkill(id));
  const defaults = setting('defaults', { width: 960, height: 540, fps: 15, target_scenes: 3, scene_seconds: 5 });
  const cfg = skillConfig(skill_ids); const o = b.settings || {};
  const settings = { ...defaults, ...(cfg.width ? { width: cfg.width, height: cfg.height } : {}), ...(cfg.fps ? { fps: cfg.fps } : {}), ...Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v != null)) };
  for (const k of ['width', 'height', 'fps', 'target_scenes', 'scene_seconds']) settings[k] = Number(settings[k]);
  settings.width = Math.min(1920, Math.max(320, settings.width)); settings.height = Math.min(1080, Math.max(180, settings.height)); settings.fps = Math.min(30, Math.max(6, settings.fps)); settings.target_scenes = Math.min(8, Math.max(1, settings.target_scenes)); settings.scene_seconds = Math.min(15, Math.max(2, settings.scene_seconds));
  const id = uid('proj'); const t = now();
  run('INSERT INTO projects(id,name,brief,status,skill_ids,settings,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)', id, String(b.name).trim().slice(0, 80), String(b.brief), 'draft', JSON.stringify(skill_ids), JSON.stringify(settings), t, t);
  writeFile(id, 'brief.md', `# ${b.name}\n\n${b.brief}\n`, 'user', 'project brief');
  for (const r of b.references || []) if (r.name && typeof r.text === 'string') writeFile(id, 'references/' + String(r.name).replace(/[^\w.\- ]/g, '_').slice(0, 60), r.text.slice(0, 100000), 'user', 'reference material');
  emit(id, 'user', 'milestone', `Project "${b.name}" created`); changed('projects', id);
  return projectCard(get('SELECT * FROM projects WHERE id=?', id));
});
R('GET', '/api/projects/([\\w-]+)', async (q, b, m) => {
  const p = get('SELECT * FROM projects WHERE id=?', m[1]); if (!p) return 404; const pid = p.id;
  return { project: projectCard(p), agents: agentsSnapshot(pid), tasks: all('SELECT * FROM tasks WHERE project_id=? ORDER BY created_at', pid).map((t) => ({ ...t, depends_on: J(t.depends_on, []) })), scenes: sceneViews(pid), files: listFiles(pid), renders: all('SELECT * FROM renders WHERE project_id=? ORDER BY created_at DESC LIMIT 60', pid).map(renderView), events: recentEvents(pid, 200).filter((e) => e.type !== 'llm'), messages: all('SELECT * FROM messages WHERE project_id=? ORDER BY id DESC LIMIT 120', pid).reverse(), buffer: bufferPosts(pid), exports: all('SELECT * FROM exports WHERE project_id=? ORDER BY created_at DESC', pid).map((e) => ({ ...e, url: `/media/${pid}/exports/${e.path}` })), cost: all("SELECT data FROM events WHERE project_id=? AND type='llm'", pid).reduce((a, r) => { const d = J(r.data, {}); return { calls: a.calls + 1, usd: a.usd + (d.cost || 0) }; }, { calls: 0, usd: 0 }) };
});
R('DELETE', '/api/projects/([\\w-]+)', async (q, b, m) => { projectControl(m[1], 'stop'); for (const t of ['tasks', 'messages', 'events', 'file_versions', 'renders', 'qc_reports', 'exports', 'agent_state']) run(`DELETE FROM ${t} WHERE project_id=?`, m[1]); run('DELETE FROM projects WHERE id=?', m[1]); fs.rmSync(projectDir(m[1]), { recursive: true, force: true }); changed('projects'); return { ok: true }; });
R('PATCH', '/api/projects/([\\w-]+)', async (q, b, m) => { if (b.skill_ids) run('UPDATE projects SET skill_ids=? WHERE id=?', JSON.stringify(b.skill_ids.filter((id) => getSkill(id))), m[1]); if (b.brief) run('UPDATE projects SET brief=? WHERE id=?', b.brief, m[1]); changed('projects', m[1]); return projectCard(get('SELECT * FROM projects WHERE id=?', m[1])); });
R('POST', '/api/projects/([\\w-]+)/start', async (q, b, m) => { startProject(m[1]); return { ok: true }; });
R('POST', '/api/projects/([\\w-]+)/control', async (q, b, m) => { projectControl(m[1], b.action); return { ok: true }; });
R('POST', '/api/projects/([\\w-]+)/agents/(\\w+)/control', async (q, b, m) => { agentControl(m[1], m[2], b.action); return { ok: true }; });
R('POST', '/api/projects/([\\w-]+)/agents/(\\w+)/message', async (q, b, m) => { if (!ROLES[m[2]]) throw new Error('unknown agent'); run('INSERT INTO messages(project_id,from_agent,to_agent,text,ts) VALUES(?,?,?,?,?)', m[1], 'user', m[2], String(b.text).slice(0, 2000), now()); emit(m[1], 'user', 'message', `→ ${m[2]}: ${String(b.text).slice(0, 160)}`); changed('messages', m[1]); return { ok: true, note: 'Delivered; the agent reads it at its next step.' }; });
R('GET', '/api/projects/([\\w-]+)/agents/(\\w+)', async (q, b, m) => {
  const pid = m[1], role = m[2]; const snap = agentsSnapshot(pid).find((a) => a.role === role); if (!snap) return 404;
  return { ...snap, tasks: all('SELECT * FROM tasks WHERE project_id=? AND agent=? ORDER BY created_at', pid, role), messages: all('SELECT * FROM messages WHERE project_id=? AND (from_agent=? OR to_agent=?) ORDER BY id DESC LIMIT 80', pid, role, role).reverse(), events: all('SELECT * FROM events WHERE project_id=? AND agent=? AND type!=? ORDER BY id DESC LIMIT 120', pid, role, 'llm').map((e) => ({ ...e, data: J(e.data) })), errors: all("SELECT * FROM events WHERE project_id=? AND agent=? AND type='error' ORDER BY id DESC LIMIT 30", pid, role), skills: (J(get('SELECT skill_ids FROM projects WHERE id=?', pid).skill_ids, [])).map(getSkill).filter((s) => s && s.agents.includes(role)).map((s) => ({ id: s.id, name: s.name, active: s.active })) };
});
/* files */
R('GET', '/api/projects/([\\w-]+)/file', async (q, b, m) => { const f = readFile(m[1], q.get('path'), q.get('version') ? Number(q.get('version')) : undefined); return f || 404; });
R('GET', '/api/projects/([\\w-]+)/history', async (q, b, m) => history(m[1], q.get('path')));
R('PUT', '/api/projects/([\\w-]+)/file', async (q, b, m) => writeFile(m[1], b.path, b.content, 'user', b.note || 'edited by user'));
R('POST', '/api/projects/([\\w-]+)/restore', async (q, b, m) => restore(m[1], b.path, b.version, 'user'));
/* scenes */
R('POST', '/api/projects/([\\w-]+)/scenes/([\\w-]+)/render', async (q, b, m) => enqueueRender(m[1], m[2], 'user'));
R('POST', '/api/projects/([\\w-]+)/scenes/([\\w-]+)/qc', async (q, b, m) => runQC(m[1], m[2], 'user'));
R('POST', '/api/projects/([\\w-]+)/scenes/([\\w-]+)/change', async (q, b, m) => {
  const [pid, sid] = [m[1], m[2]]; if (!b.request || String(b.request).trim().length < 4) throw new Error('Describe the change you want.');
  const f = readFile(pid, `scenes/${sid}.json`); if (!f) throw new Error('scene does not exist');
  emit(pid, 'user', 'milestone', `Snapshot before change: scenes/${sid}.json v${f.version} preserved. Change requested: ${String(b.request).slice(0, 140)}`, { scene: sid, version: f.version });
  const p = projectRow(pid); if (['awaiting_approval', 'completed', 'stalled', 'stopped', 'paused'].includes(p.status)) { ROLE_IDS.forEach((r) => agentControl(pid, r, 'resume')); setProjectStatus(pid, 'running'); }
  const t = createTask({ pid, agent: 'director', created_by: 'user', title: `Change request for ${sid}`, description: `The user asks for a change to ONLY scene "${sid}" (current spec: scenes/${sid}.json v${f.version}, previous versions are preserved automatically).\nREQUEST: ${b.request}\nPlan the MINIMAL work: create a task for the right agent (usually animation; environment/character only if the request needs it) to revise the existing files (it must read them first and change only what is needed), then a QC task for ${sid} that depends on it, then ONE editor task (depends on the QC task) to re-assemble the final video. Do not touch other scenes.` });
  return { ok: true, task: t.id };
});

R('GET', '/api/projects/([\\w-]+)/assets', async (q, b, m) => {
  const pid = m[1]; const rd = (pre) => listFiles(pid, pre).map((f) => J(readFile(pid, f.path).content, null)).filter(Boolean);
  return { characters: rd('characters/'), environments: rd('environments/') };
});
R('GET', '/api/projects/([\\w-]+)/scenes/([\\w-]+)/resolved', async (q, b, m) => { const r = resolveScene(m[1], m[2]); return r.scene ? { scene: r.scene, sheets: r.sheets, missing: r.missing, hash: r.hash } : 404; });
R('POST', '/api/projects/([\\w-]+)/scenes/([\\w-]+)/inspect', async (q, b, m) => {
  const [pid, sid] = [m[1], m[2]]; if (!readFile(pid, `scenes/${sid}.json`)) throw new Error('scene does not exist');
  const p = projectRow(pid); if (['awaiting_approval', 'completed', 'stalled', 'stopped', 'paused', 'draft'].includes(p.status)) { if (p.status === 'draft') throw new Error('Start the project first.'); ROLE_IDS.forEach((r) => agentControl(pid, r, 'resume')); setProjectStatus(pid, 'running'); }
  const t = createTask({ pid, agent: 'qc', created_by: 'user', title: `QC & repair ${sid}`, description: `Inspect scene "${sid}" now: render_scene, run_qc, and repair any failures (patch characters/environments/scenes files minimally), re-render and re-test until run_qc passes or you run out of rounds. Previous versions of every file are preserved automatically.` });
  return { ok: true, task: t.id };
});
/* renders / qc / export */
R('GET', '/api/renders', async (q) => { const pid = q.get('project'); return all(pid ? 'SELECT * FROM renders WHERE project_id=? ORDER BY created_at DESC LIMIT 100' : 'SELECT * FROM renders ORDER BY created_at DESC LIMIT 100', ...(pid ? [pid] : [])).map(renderView); });
R('GET', '/api/qc', async (q) => {
  const pid = q.get('project'); const rows = all(pid ? 'SELECT * FROM qc_reports WHERE project_id=? ORDER BY created_at DESC LIMIT 80' : 'SELECT * FROM qc_reports ORDER BY created_at DESC LIMIT 80', ...(pid ? [pid] : []));
  return rows.map((r) => { const rd = get('SELECT poster,analysis,project_id FROM renders WHERE id=?', r.render_id) || {}; const an = J(rd.analysis, {}); return { ...r, ...J(r.issues, {}), issues: (J(r.issues, {}).issues) || [], checks: J(r.checks, []), poster: rd.poster ? `/media/${r.project_id}/${rd.poster}` : null, lum: (an.frames || []).map((f) => f.lum), diff: (an.frames || []).map((f) => f.diff), projectName: (get('SELECT name FROM projects WHERE id=?', r.project_id) || {}).name }; });
});
R('GET', '/api/buffer/status', async () => bufferStatus());
R('GET', '/api/projects/([\\w-]+)/buffer', async (q, b, m) => bufferPosts(m[1]));
R('POST', '/api/projects/([\\w-]+)/buffer', async (q, b, m) => {
  const pid = m[1], p = projectRow(pid); if (p.status !== 'completed') throw new Error('Approve and export the project first (status: ' + p.status + ').');
  const mp4 = get("SELECT path FROM exports WHERE project_id=? AND kind='mp4' ORDER BY created_at DESC", pid); if (!mp4) throw new Error('No exported MP4 found.');
  const r = await sendToBuffer({ projectId: pid, channelId: b.channelId, channelName: b.channelName, text: b.text, mp4: mp4.path });
  emit(pid, 'user', 'milestone', 'Queued final video to Buffer (' + (b.channelName || b.channelId) + ')'); changed('projects', pid); return r;
});
R('POST', '/api/projects/([\\w-]+)/approve', async (q, b, m) => {
  const pid = m[1], p = projectRow(pid); if (p.status !== 'awaiting_approval') throw new Error('Project is not awaiting approval (status: ' + p.status + ').');
  const fin = get('SELECT * FROM renders WHERE id=?', p.final_render_id); const dirx = path.join(projectDir(pid), 'exports'); fs.mkdirSync(dirx, { recursive: true });
  const slug = p.name.replace(/[^\w]+/g, '_').slice(0, 40) + '_' + new Date().toISOString().slice(0, 10); const t = now();
  const mp4 = `${slug}_${t}.mp4`; fs.copyFileSync(path.join(projectDir(pid), 'renders', fin.output), path.join(dirx, mp4));
  const stage = path.join(dirx, `stage_${t}`, slug); fs.mkdirSync(stage, { recursive: true });
  for (const f of listFiles(pid)) { const dest = path.join(stage, f.path); fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.writeFileSync(dest, readFile(pid, f.path).content); }
  fs.writeFileSync(path.join(stage, 'README.txt'), `Editable project files for "${p.name}".\nScenes: scenes/*.json — render with the AI Animation Studio engine (public/engine/engine.cjs).\nFinal video: final.mp4\nSkills used: ${p.skill_ids ? J(p.skill_ids, []).map((i) => (getSkill(i) || {}).name).join(', ') : ''}\n`); fs.copyFileSync(path.join(dirx, mp4), path.join(stage, 'final.mp4'));
  const zip = `${slug}_project_${t}.zip`; execFileSync('zip', ['-qr', path.join(dirx, zip), slug], { cwd: path.join(dirx, `stage_${t}`) }); fs.rmSync(path.join(dirx, `stage_${t}`), { recursive: true, force: true });
  for (const [k, f] of [['mp4', mp4], ['project', zip]]) run('INSERT INTO exports(id,project_id,kind,path,size,created_at) VALUES(?,?,?,?,?,?)', uid('exp'), pid, k, f, fs.statSync(path.join(dirx, f)).size, t);
  run("UPDATE projects SET status='completed', updated_at=? WHERE id=?", now(), pid); emit(pid, 'user', 'milestone', 'Final approved — MP4 and editable project exported'); changed('projects', pid); return { ok: true, mp4, zip };
});
R('GET', '/api/overview', async () => {
  const projects = all('SELECT * FROM projects ORDER BY updated_at DESC').map(projectCard);
  const active = projects.filter((p) => ['running', 'awaiting_approval', 'paused', 'stalled'].includes(p.status));
  const agentsRunning = projects.filter((p) => p.status === 'running').flatMap((p) => agentsSnapshot(p.id).filter((a) => a.status === 'working').map((a) => ({ ...a, project: p.name, projectId: p.id })));
  const live = []; for (const p of projects.slice(0, 5)) for (const a of agentsSnapshot(p.id)) if (a.activity) live.push({ project: p.name, projectId: p.id, role: a.role, name: a.name, color: a.color, text: a.activity, ts: a.activityTs, status: a.status });
  const qc = all("SELECT * FROM qc_reports WHERE status='fail' ORDER BY created_at DESC LIMIT 30").filter((r) => { const latest = get('SELECT id FROM qc_reports WHERE project_id=? AND scene_id=? ORDER BY created_at DESC LIMIT 1', r.project_id, r.scene_id); return latest && latest.id === r.id; }).map((r) => ({ ...r, issues: (J(r.issues, {}).issues || []).filter((i) => i.severity === 'error'), projectName: (get('SELECT name FROM projects WHERE id=?', r.project_id) || {}).name, poster: (() => { const rd = get('SELECT poster FROM renders WHERE id=?', r.render_id); return rd && rd.poster ? `/media/${r.project_id}/${rd.poster}` : null; })() }));
  const days = []; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - i); const from = d.getTime(); days.push({ label: d.toLocaleDateString('en', { weekday: 'short' }), done: get("SELECT count(*) c FROM tasks WHERE status='done' AND finished_at>=? AND finished_at<?", from, from + 864e5).c }); }
  return { stats: { activeProjects: active.length, totalProjects: projects.length, runningAgents: agentsRunning.length, completed: projects.filter((p) => p.status === 'completed').length, scenesPassed: projects.reduce((a, p) => a + p.scenesPassed, 0), progress: active.length ? active.reduce((a, p) => a + p.progress, 0) / active.length : 0 }, active, agentsRunning, live: live.sort((a, b) => b.ts - a.ts).slice(0, 8), queue: all("SELECT * FROM renders WHERE status IN ('queued','running') ORDER BY created_at LIMIT 6").concat(all("SELECT * FROM renders WHERE status IN ('done','failed') ORDER BY finished_at DESC LIMIT 3")).map(renderView), events: recentEvents(null, 40).filter((e) => !['llm', 'thought', 'tool'].includes(e.type)).slice(0, 8), qc, chart: days, health: { provider: providerStatus(), render: renderHealth() } };
});
R('GET', '/api/events', async (q) => recentEvents(q.get('project') || null, 120).filter((e) => e.type !== 'llm'));

/* ---------- http ---------- */
function serveFile(req, res, file) {
  if (!file.startsWith(DATA) && !file.startsWith(PUB)) return send(res, 403, 'forbidden');
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return send(res, 404, 'not found');
  const st = fs.statSync(file), type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream'; const range = req.headers.range;
  if (range) { const m = /bytes=(\d*)-(\d*)/.exec(range); const s = m[1] ? Number(m[1]) : 0, e = m[2] ? Number(m[2]) : st.size - 1; res.writeHead(206, { 'content-type': type, 'content-range': `bytes ${s}-${e}/${st.size}`, 'accept-ranges': 'bytes', 'content-length': e - s + 1 }); fs.createReadStream(file, { start: s, end: e }).pipe(res); }
  else { res.writeHead(200, { 'content-type': type, 'content-length': st.size, 'accept-ranges': 'bytes', 'cache-control': file.startsWith(PUB) ? 'no-cache' : 'public, max-age=3600' }); fs.createReadStream(file).pipe(res); }
}
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x'); const p = decodeURIComponent(url.pathname);
  try {
    if (p === '/api/stream') return sseHandler(req, res);
    if (p.startsWith('/api/skills/') && p.endsWith('/file')) { const f = skillFile(p.split('/')[3], url.searchParams.get('path') || ''); return f ? serveFile(req, res, f.startsWith(DATA) ? f : f) : send(res, 404, 'not found'); }
    if (p.startsWith('/api/')) {
      for (const r of routes) { if (r.method !== req.method) continue; const m = r.re.exec(p); if (!m) continue; const body = ['POST', 'PUT', 'PATCH'].includes(req.method) ? await readBody(req) : {}; const out = await r.fn(url.searchParams, body, m); if (out === 404) return send(res, 404, { error: 'not found' }); return send(res, 200, out); }
      return send(res, 404, { error: 'unknown endpoint' });
    }
    if (p.startsWith('/media/')) { const [, , pid, ...rest] = p.split('/'); const sub = rest.join('/'); const base = sub.startsWith('exports/') ? path.join(projectDir(pid), sub) : path.join(projectDir(pid), 'renders', sub); return serveFile(req, res, path.normalize(base)); }
    let f = path.normalize(path.join(PUB, p === '/' ? 'index.html' : p)); if (!f.startsWith(PUB)) return send(res, 403, 'forbidden'); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(PUB, 'index.html');
    serveFile(req, res, f);
  } catch (e) { send(res, 400, { error: e.message || String(e) }); }
});
const PORT = Number(process.env.PORT || 4100), HOST = process.env.HOST || '127.0.0.1';
startRenderWorker(); startScheduler();
server.listen(PORT, HOST, () => console.log(`AI Animation Studio running at http://${HOST}:${PORT}  (data: ${DATA})`));
