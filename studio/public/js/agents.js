import { S, ACT, api, esc, icon, toast, ago, clock, pct, statusChip, roleIcon, ROLE_COLORS, roleName, $ } from './core.js';
import { go, refresh } from './app.js';
export async function load() { S.data.pd = S.pid ? await api('/projects/' + S.pid) : null; }
export const projSelect = () => `<div class="proj-sel">${icon('folder')}<select data-act-change="pick" id="psel" onchange="localStorage.setItem('pid',this.value);location.reload()">${(S.data.projectList || []).map((p) => `<option value="${p.id}" ${p.id === S.pid ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></div>`;
const stLabel = { working: 'Working', waiting: 'Waiting', paused: 'Paused', stopped: 'Stopped', idle: 'Idle', done: 'Completed', error: 'Error' };
function agentCard(a, dir) {
  const ctl = a.status === 'paused' || a.status === 'stopped' ? `<button data-act="agCtl" data-r="${a.role}" data-a="resume" title="Resume">${icon('play')}</button>` : `<button data-act="agCtl" data-r="${a.role}" data-a="pause" title="Pause">${icon('pause')}</button>`;
  return `<div class="ag ${dir ? 'dir' : ''} ${S.panel && S.panel.role === a.role ? 'sel' : ''}" id="ag-${a.role}" style="--c:${a.color}" data-act="openAgent" data-r="${a.role}">
    <div class="hd"><div class="av">${icon(a.icon)}</div><div class="nm"><b>${esc(a.name)}</b><span class="st ${a.status}"><i></i>${stLabel[a.status] || a.status}</span></div></div>
    <div class="cur">${esc(a.current || (a.upcoming[0] ? 'Next: ' + a.upcoming[0].title : a.counts.done ? 'All assigned tasks complete' : 'No tasks assigned yet'))}</div>
    <div class="act" title="Current activity">${a.status === 'working' || a.status === 'paused' ? '▸ ' + esc(a.activity || '…') : a.activity ? '▹ ' + esc(a.activity) : ' '}</div>
    <div class="row"><div class="bar thin" style="flex:1"><i style="width:${a.progress * 100}%"></i></div><span class="sm b">${pct(a.progress)}</span></div>
    <div class="meta"><span class="chip gray" style="padding:0 7px;font-size:11px" title="model">${esc(a.model)}</span><span title="completed tasks">${icon('check')} ${a.counts.done}</span><span title="queued">${icon('clock')} ${a.counts.queued}</span><span title="files modified">${icon('file')} ${a.files.length}</span>${a.counts.failed ? `<span style="color:var(--red)" title="failed/blocked">${icon('alert')} ${a.counts.failed}</span>` : ''}</div>
    <div class="ctl" onclick="event.stopPropagation()">${ctl}<button data-act="agCtl" data-r="${a.role}" data-a="restart" title="Restart current task">${icon('restart')}</button><button data-act="agCtl" data-r="${a.role}" data-a="stop" title="Stop">${icon('stop')}</button></div>
    <div class="send" onclick="event.stopPropagation()"><input data-keep="msg-${a.role}" data-enter="agSend" data-r="${a.role}" placeholder="Message this agent…"><button data-act="agSend" data-r="${a.role}">${icon('send')}</button></div></div>`;
}
export function view() {
  const d = S.data.pd; if (!d) return `<div class="sec-h"><h1>Agent Control Center</h1></div><div class="card"><div class="empty">${icon('agents')}<div>Create a project to see its agents at work.</div><button class="btn pri" style="margin-top:12px" data-act="newProject">${icon('plus')} New Project</button></div></div>`;
  const p = d.project, ag = d.agents, dir = ag.find((a) => a.role === 'director'), others = ag.filter((a) => a.role !== 'director');
  const running = ag.filter((a) => a.status === 'working').length;
  return `<div class="acc-head">${projSelect()}${statusChip(p.status)}<span class="mut">${ag.length} agents · ${running} working · ${d.tasks.filter((t) => t.status === 'done').length}/${d.tasks.length} tasks · ${d.cost.calls} model calls${d.cost.usd ? ' · $' + d.cost.usd.toFixed(2) : ''}</span><div style="flex:1"></div>
    ${p.status === 'draft' ? `<button class="btn pri" data-act="startProject" data-id="${p.id}">${icon('play')} Start production</button>` : ''}
    ${p.status === 'running' ? `<button class="btn" data-act="projectCtl" data-id="${p.id}" data-a="pause">${icon('pause')} Pause all</button><button class="btn danger" data-act="projectCtl" data-id="${p.id}" data-a="stop">${icon('stop')} Stop all</button>` : ''}
    ${['paused', 'stopped', 'stalled'].includes(p.status) ? `<button class="btn pri" data-act="projectCtl" data-id="${p.id}" data-a="resume">${icon('play')} Resume all</button>` : ''}
    ${p.status === 'awaiting_approval' ? `<button class="btn pri" data-act="approve" data-id="${p.id}">${icon('check')} Approve &amp; export</button>` : ''}</div>
  ${p.error ? `<div class="banner" style="margin:0 0 12px">${icon('alert')}<div>${esc(p.error)}</div></div>` : ''}
  <div class="card" style="padding:22px 18px 18px;overflow:hidden"><div class="stage" id="stage"><svg class="wires" id="wires"></svg><div class="dir-row">${agentCard(dir, true)}</div><div class="agents">${others.map((a) => agentCard(a)).join('')}</div></div></div>
  <div class="lower"><div class="card"><h3>${icon('flow')} Dependencies &amp; Flow <span class="mut sm" style="margin-left:auto;font-weight:400">tasks created by the Director and agents · arrows = depends on</span></h3><div class="dag" data-scroll="dag">${dag(d.tasks)}</div></div>
    <div class="card"><h3>Live Activity <span class="chip green" style="margin-left:auto"><i class="dot" style="width:6px;height:6px"></i> Live</span></h3><div class="feed" data-scroll="feed">${d.events.slice(0, 60).map((e) => `<div class="e ${e.type}" style="--c:${ROLE_COLORS[e.agent] || '#8b5cf6'}"><i class="d"></i><div class="t"><b style="color:${ROLE_COLORS[e.agent] || '#a78bfa'};font-weight:600">${esc(roleName(e.agent))}</b> ${esc(e.text)}</div><time>${clock(e.ts)}</time></div>`).join('') || '<div class="empty">No activity yet.</div>'}</div></div></div>`;
}
function dag(tasks) {
  if (!tasks.length) return '<div class="empty">No tasks yet — the Director will create the plan when production starts.</div>';
  const byId = Object.fromEntries(tasks.map((t) => [t.id, t])); const depth = {};
  const dp = (t) => (depth[t.id] != null ? depth[t.id] : (depth[t.id] = t.depends_on.length ? 1 + Math.max(...t.depends_on.map((i) => (byId[i] ? dp(byId[i]) : -1))) : 0));
  tasks.forEach(dp); const cols = {}; tasks.forEach((t) => (cols[depth[t.id]] = cols[depth[t.id]] || []).push(t));
  const W = 190, H = 34, gx = 46, gy = 10, pos = {}; let maxRows = 0;
  Object.entries(cols).forEach(([c, ts]) => { ts.forEach((t, i) => (pos[t.id] = { x: 8 + c * (W + gx), y: 8 + i * (H + gy) })); maxRows = Math.max(maxRows, ts.length); });
  const w = 16 + (Object.keys(cols).length) * (W + gx), h = 16 + maxRows * (H + gy);
  const col = { done: '#34d399', running: '#34d399', queued: '#8d86ad', failed: '#f43f5e', blocked: '#f43f5e', cancelled: '#6a6388' };
  const edges = tasks.flatMap((t) => t.depends_on.filter((i) => pos[i]).map((i) => { const a = pos[i], b = pos[t.id], x1 = a.x + W, y1 = a.y + H / 2, x2 = b.x, y2 = b.y + H / 2, mx = (x1 + x2) / 2; return `<path d="M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}" fill="none" stroke="${ROLE_COLORS[t.agent]}" stroke-opacity=".55" stroke-width="1.6" ${t.status === 'running' ? 'stroke-dasharray="5 5"' : ''}/>`; }));
  return `<svg width="${w}" height="${h}">${edges.join('')}${tasks.map((t) => { const p = pos[t.id], c = ROLE_COLORS[t.agent]; return `<g transform="translate(${p.x},${p.y})" style="cursor:pointer" data-act="openAgent" data-r="${t.agent}"><rect width="${W}" height="${H}" rx="9" fill="#0e0a1d" stroke="${c}" stroke-opacity="${t.status === 'running' ? 1 : .55}" ${t.status === 'running' ? 'style="filter:drop-shadow(0 0 6px ' + c + ')"' : ''}/><circle cx="12" cy="${H / 2}" r="4.5" fill="${col[t.status] || '#888'}"/><text x="24" y="${H / 2 + 4}">${esc(t.title.length > 26 ? t.title.slice(0, 25) + '…' : t.title)}</text></g>`; }).join('')}</svg>`;
}
export function after() {
  const st = document.getElementById('stage'), svg = document.getElementById('wires'), d = S.data.pd; if (!st || !svg || !d) return;
  const sr = st.getBoundingClientRect(); const dir = document.getElementById('ag-director'); if (!dir) return; const dr = dir.getBoundingClientRect();
  svg.setAttribute('viewBox', `0 0 ${sr.width} ${sr.height}`);
  const x1 = dr.left + dr.width / 2 - sr.left, y1 = dr.bottom - sr.top;
  svg.innerHTML = d.agents.filter((a) => a.role !== 'director').map((a) => { const el = document.getElementById('ag-' + a.role); if (!el) return ''; const r = el.getBoundingClientRect(), x2 = r.left + r.width / 2 - sr.left, y2 = r.top - sr.top, my = (y1 + y2) / 2; return `<path class="wire ${a.status === 'working' ? 'live' : ''}" style="--c:${a.color}" d="M${x1},${y1} C${x1},${my} ${x2},${my} ${x2},${y2}"/>`; }).join('');
}
window.addEventListener('resize', () => after());
ACT.agCtl = async (el) => { await api(`/projects/${S.pid}/agents/${el.dataset.r}/control`, { method: 'POST', body: { action: el.dataset.a } }); toast(`${roleName(el.dataset.r)}: ${el.dataset.a}`); refresh(); };
ACT.agSend = async (el) => { const inp = el.tagName === 'INPUT' ? el : el.parentElement.querySelector('input'); const text = inp.value.trim(); if (!text) return; await api(`/projects/${S.pid}/agents/${el.dataset.r}/message`, { method: 'POST', body: { text } }); inp.value = ''; toast('Message queued — the agent reads it on its next step'); refresh(); };
/* ---------- detail panel ---------- */
ACT.openAgent = async (el) => { S.panel = { role: el.dataset.r, tab: (S.panel && S.panel.tab) || 'chat' }; $('#panel').classList.add('open'); await panelRefresh(); refresh(); };
ACT.panelTab = async (el) => { S.panel.tab = el.dataset.t; await panelRefresh(); };
export async function panelRefresh() {
  if (!S.panel || !S.pid) return; const d = await api(`/projects/${S.pid}/agents/${S.panel.role}`); const t = S.panel.tab; const c = d.color;
  const body = {
    chat: `<div class="chat" data-scroll="chat">${d.messages.map((m) => `<div class="m ${m.from_agent === 'user' ? 'me' : ''}"><small>${esc(roleName(m.from_agent))} → ${esc(roleName(m.to_agent))} · ${ago(m.ts)}</small>${esc(m.text)}</div>`).join('') || '<div class="mut sm" style="margin-bottom:12px">No messages yet. Agents message each other when they delegate or need help; you can message this agent below.</div>'}</div>
      <div class="row" style="margin-top:10px"><input class="in" data-keep="pmsg" data-enter="panelSend" placeholder="Ask ${esc(d.name)} to continue, modify or clarify…"><button class="btn pri" data-act="panelSend">${icon('send')}</button></div>
      <h4 class="mut" style="margin:18px 0 8px">Recent activity</h4>${d.events.slice(0, 12).map((e) => `<div class="ra"><time>${clock(e.ts)}</time><span class="tx" style="white-space:normal">${esc(e.text)}</span></div>`).join('')}`,
    instructions: `<div class="kv"><span>Model</span><b>${esc(d.model)}</b><span>Can write</span><span>${d.write.map((w) => `<span class="chip">${esc(w)}</span>`).join(' ')}</span><span>Skills</span><span>${d.skills.map((s) => `<span class="chip ${s.active ? 'green' : 'gray'}">${esc(s.name)}</span>`).join(' ') || '<span class="mut">none assigned</span>'}</span></div>
      <h4 class="mut" style="margin:16px 0 6px">Role instructions</h4><pre class="code">${esc(d.duty)}</pre><h4 class="mut" style="margin:16px 0 6px">Tools</h4><pre class="code">${esc(d.tools)}</pre>`,
    tasks: d.tasks.length ? [...d.tasks].reverse().map((x) => `<div class="task"><div class="row">${statusChip(x.status)}<b style="flex:1">${esc(x.title)}</b></div><small>${x.turns || 0} turns · ${x.finished_at ? 'finished ' + ago(x.finished_at) : x.started_at ? 'started ' + ago(x.started_at) : 'queued'}${x.created_by ? ' · from ' + esc(roleName(x.created_by)) : ''}</small>${x.status === 'running' ? `<div class="bar thin" style="margin-top:6px"><i style="width:${x.progress * 100}%"></i></div>` : ''}${x.result ? `<div class="sm" style="margin-top:6px;color:#cfc8f1">${esc(x.result)}</div>` : ''}${x.error ? `<div class="iss" style="margin-top:6px">${esc(x.error)}</div>` : ''}</div>`).join('') : '<div class="empty">No tasks assigned.</div>',
    files: d.files.length ? d.files.map((f) => `<div class="task"><div class="row">${icon('file')}<b style="flex:1">${esc(f.path)}</b><span class="chip">v${f.version}</span></div><small>${ago(f.ts)}</small></div>`).join('') : '<div class="empty">This agent has not created or modified any files yet.</div>',
    errors: d.errors.length ? d.errors.map((e) => `<div class="iss"><b>${ago(e.ts)}</b> ${esc(e.text)}</div>`).join('') : '<div class="empty">No errors.</div>',
  }[t];
  $('#panel').innerHTML = `<div class="ph" style="--c:${c}"><div class="aic" style="--c:${c}">${icon(d.icon)}</div><div style="flex:1"><b style="font-size:18px">${esc(d.name)}</b><div><span class="st ${d.status}"><i></i>${stLabel[d.status]}</span> <span class="mut sm">· ${esc(d.model)}</span></div></div><button class="iconbtn" data-act="closePanel">${icon('x')}</button></div>
  <div class="ph" style="padding-top:12px">${d.status === 'paused' || d.status === 'stopped' ? `<button class="btn sm" data-act="agCtl" data-r="${d.role}" data-a="resume">${icon('play')} Resume</button>` : `<button class="btn sm" data-act="agCtl" data-r="${d.role}" data-a="pause">${icon('pause')} Pause</button>`}<button class="btn sm" data-act="agCtl" data-r="${d.role}" data-a="restart">${icon('restart')} Restart</button><button class="btn sm danger" data-act="agCtl" data-r="${d.role}" data-a="stop">${icon('stop')} Stop</button></div>
  <div class="tabs" style="margin:12px 18px 0">${[['chat', 'Chat'], ['instructions', 'Instructions'], ['tasks', `Tasks (${d.counts.total})`], ['files', `Files (${d.files.length})`], ['errors', `Errors (${d.errors.length})`]].map(([k, l]) => `<a class="${k === t ? 'on' : ''}" data-act="panelTab" data-t="${k}">${l}</a>`).join('')}</div>
  <div class="pb">${d.current ? `<div class="card" style="padding:12px;margin-bottom:12px"><div class="mut sm">Current task</div><b>${esc(d.current)}</b><div class="bar thin" style="margin:8px 0 4px"><i style="width:${d.progress * 100}%"></i></div><div class="mut sm">${esc(d.activity || '')}</div></div>` : ''}${body}</div>`;
  const keep = $('#panel [data-keep="pmsg"]'); if (keep && window.__pmsg) keep.value = window.__pmsg; if (keep) keep.oninput = () => (window.__pmsg = keep.value);
}
ACT.panelSend = async (el) => { const inp = $('#panel [data-keep="pmsg"]'); const text = inp.value.trim(); if (!text) return; await api(`/projects/${S.pid}/agents/${S.panel.role}/message`, { method: 'POST', body: { text } }); inp.value = ''; window.__pmsg = ''; toast('Sent'); panelRefresh(); };
