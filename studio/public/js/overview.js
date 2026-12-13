import { S, ACT, api, esc, icon, ago, clock, pct, statusChip, roleIcon, ROLE_COLORS, roleName } from './core.js';
import { logo, reel } from './icons.js';
export async function load() {}
const ring = (v) => { const r = 30, c = 2 * Math.PI * r; return `<svg class="ring" viewBox="0 0 72 72"><circle class="bg" cx="36" cy="36" r="${r}"/><circle class="fg" cx="36" cy="36" r="${r}" transform="rotate(-90 36 36)" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - v)}"/></svg>`; };
function area(data) {
  const w = 600, h = 140, mx = Math.max(3, ...data.map((d) => d.done)); const pts = data.map((d, i) => [20 + i * ((w - 40) / (data.length - 1)), h - 14 - (d.done / mx) * (h - 34)]);
  const path = pts.map((p, i) => { if (!i) return `M${p[0]},${p[1]}`; const q = pts[i - 1], cx = (q[0] + p[0]) / 2; return `C${cx},${q[1]} ${cx},${p[1]} ${p[0]},${p[1]}`; }).join(' ');
  const mi = data.reduce((a, d, i) => (d.done > data[a].done ? i : a), 0);
  return `<svg class="chart" viewBox="0 0 ${w} ${h + 22}"><defs><linearGradient id="ar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8b5cf6" stop-opacity=".5"/><stop offset="1" stop-color="#8b5cf6" stop-opacity="0"/></linearGradient></defs>
  <path d="${path} L${pts[pts.length - 1][0]},${h} L${pts[0][0]},${h}Z" fill="url(#ar)"/><path d="${path}" fill="none" stroke="#a78bfa" stroke-width="3" style="filter:drop-shadow(0 0 6px #8b5cf6)"/>
  ${data.some((d) => d.done) ? `<circle cx="${pts[mi][0]}" cy="${pts[mi][1]}" r="5" fill="#fff" stroke="#8b5cf6" stroke-width="3"/><text x="${pts[mi][0]}" y="${pts[mi][1] - 12}" text-anchor="middle" fill="#fff" font-size="13" font-weight="700">${data[mi].done}</text>` : '<text x="300" y="70" text-anchor="middle" fill="#6a6388" font-size="13">No completed tasks yet</text>'}
  ${data.map((d, i) => `<text x="${pts[i][0]}" y="${h + 16}" text-anchor="middle" fill="#8d86ad" font-size="12">${d.label}</text>`).join('')}</svg>`;
}
export function view() {
  const o = S.data.overview; if (!o) return '<div class="empty">Loading…</div>'; const st = o.stats;
  const p = o.active[0];
  const eta = (r) => { if (r.status !== 'running' || !r.started_at || r.progress < 0.05) return ''; const el = (Date.now() - r.started_at) / 1000, left = el / r.progress - el; return left < 90 ? `~${Math.max(1, Math.round(left))} sec left` : `~${Math.round(left / 60)} min left`; };
  return `
  <section class="hero"><div class="logo">${logo(92)}</div><div><h1>AI Animation Studio</h1><p>Create, produce and render stunning animations with AI agents.</p></div><div class="reel">${reel()}</div><div class="cta"><button class="btn pri" data-act="newProject">${icon('plus')} New Project</button></div></section>
  <div class="grid g4" style="margin-bottom:14px">
    <div class="card stat"><div class="ic">${icon('clap')}</div><div><b>${st.activeProjects}</b><span>Active Projects</span></div><div class="d" style="color:var(--mut)">${st.totalProjects} total</div></div>
    <div class="card stat"><div class="ic">${icon('bot')}</div><div><b>${st.runningAgents}</b><span>Running Agents</span></div><div class="d" style="color:var(--mut)">of 7</div></div>
    <div class="card stat"><div class="ic g">${icon('check')}</div><div><b>${st.completed}</b><span>Completed Animations</span></div><div class="d" style="color:var(--mut)">${st.scenesPassed} scenes passed QC</div></div>
    <div class="card stat">${ring(st.progress)}<div><b>${pct(st.progress)}</b><span>Production Progress</span></div></div>
  </div>
  <div class="ov-grid">
    <div class="card"><h3>Active Projects <span class="more" data-act="go" data-page="projects">View All ${icon('arrow')}</span></h3>
      ${p ? `<div class="pimg">${p.thumb ? `<img src="${p.thumb}">` : `<div class="mut" style="font-size:20px;font-weight:700;padding:20px;text-align:center">${esc(p.name)}</div>`}<span class="chip badge">${icon('clap')} ${esc(p.status === 'running' ? 'In Production' : p.status.replace(/_/g, ' '))}</span></div>
      <div class="row" style="margin-top:14px;align-items:flex-end"><div style="flex:1;min-width:0"><b style="font-size:20px">${esc(p.name)}</b><div class="mut" style="margin:2px 0 12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(((o.live.find((l) => l.projectId === p.id) || {}).text) || 'Waiting for agents…')}</div>
      <div class="row"><div class="bar" style="flex:1"><i style="width:${p.progress * 100}%"></i></div><b>${pct(p.progress)}</b></div>
      <div class="row" style="margin-top:12px"><div class="avs">${(p.activeAgents.length ? p.activeAgents : []).map((r) => `<i style="background:${ROLE_COLORS[r]}">${icon(roleIcon(r))}</i>`).join('')}</div><span class="mut">${p.activeAgents.length} agent${p.activeAgents.length === 1 ? '' : 's'} active</span></div></div>
      <div class="play" data-act="go" data-page="workspace" data-pid="${p.id}">${icon('play')}</div></div>`
      : `<div class="empty">${icon('clap')}<div>No active projects.</div><button class="btn pri" style="margin-top:12px" data-act="newProject">${icon('plus')} Create your first project</button></div>`}</div>
    <div class="card"><h3>Live Agent Activity <span class="chip green" style="margin-left:auto;cursor:pointer" data-act="go" data-page="agents"><i class="dot" style="width:6px;height:6px"></i> Live ${icon('arrow')}</span></h3>
      <div class="tl">${o.live.length ? o.live.slice(0, 5).map((a) => `<div class="it"><div class="aic" style="--c:${a.color}">${icon(roleIcon(a.role))}</div><div class="t"><b>${esc(a.name)}</b><span>${esc(a.text)}</span></div><small>${ago(a.ts)}</small></div>`).join('') : `<div class="empty">${icon('bot')}<div>No agent activity yet. Start a project and the agents will appear here.</div></div>`}</div></div>
    <div class="card"><h3>Rendering Queue <span class="more" data-act="go" data-page="rendering">View All ${icon('arrow')}</span></h3>
      ${o.queue.length ? o.queue.slice(0, 4).map((r) => `<div class="q"><div class="th">${r.poster ? `<img src="${r.poster}">` : icon('film')}</div><div class="i"><b>${esc(r.kind === 'final' ? 'Final cut' : r.scene_id)} · ${esc(r.projectName || '')}</b>
        ${r.status === 'running' ? `<div class="row"><div class="bar thin" style="flex:1"><i style="width:${r.progress * 100}%"></i></div><span class="sm">${pct(r.progress)}</span></div><div class="mut sm" style="margin-top:4px">${eta(r)}</div>` : `<span class="mut sm">${r.status === 'queued' ? 'Waiting…' : r.status === 'done' ? 'Completed ' + ago(r.finished_at) : 'Failed'}</span>`}</div>${r.status === 'queued' ? `<span class="mut">${icon('clock')}</span>` : ''}</div>`).join('') : `<div class="empty">${icon('render')}<div>Render queue is empty.</div></div>`}</div>
  </div>
  <div class="ov-grid2">
    <div class="card"><h3>Recent Activity <span class="more" data-act="go" data-page="agents">View All ${icon('arrow')}</span></h3>${o.events.length ? o.events.slice(0, 6).map((e) => `<div class="ra"><i class="dot ${e.type === 'error' ? 'err' : ''}" style="color:${e.type === 'error' ? '' : ROLE_COLORS[e.agent] || 'var(--green)'}"></i><time>${clock(e.ts)}</time><span class="tx"><b style="color:${ROLE_COLORS[e.agent] || '#a78bfa'};font-weight:550">${esc(roleName(e.agent))}</b> ${esc(e.text)}</span></div>`).join('') : '<div class="empty">Nothing yet.</div>'}</div>
    <div class="card"><h3>Quality Control Alerts <span class="more" data-act="go" data-page="qc">View All ${icon('arrow')}</span></h3>
      ${o.qc.length ? `<div class="qcalert">${o.qc[0].poster ? `<div class="bgimg" style="background-image:url(${o.qc[0].poster})"></div>` : ''}<span style="color:#ff6b86">${icon('alert')}</span><div style="max-width:60%"><b style="font-size:16px">${o.qc.reduce((a, q) => a + q.issues.length, 0)} issue${o.qc.reduce((a, q) => a + q.issues.length, 0) === 1 ? '' : 's'} found</b><div style="color:#ffd0d9;margin-top:3px">${esc(o.qc[0].scene_id)}: ${esc(o.qc[0].issues[0] ? o.qc[0].issues[0].message : '')}</div></div><button class="btn pri sm" style="position:absolute;right:14px;bottom:14px" data-act="go" data-page="qc" data-pid="${o.qc[0].project_id}">View Fix</button></div>`
      : `<div class="qcalert" style="border-color:rgba(52,211,153,.4);background:linear-gradient(90deg,rgba(52,211,153,.12),transparent)"><span style="color:var(--green)">${icon('shield')}</span><div><b style="font-size:16px">No open quality issues</b><div class="mut">Every inspected scene is passing.</div></div></div>`}
      <div class="okline">${icon('check')}<span>${st.scenesPassed} scene${st.scenesPassed === 1 ? '' : 's'} passed inspection</span></div></div>
    <div class="card"><h3>Production Overview</h3>${area(o.chart)}<div class="mut sm" style="text-align:center">Agent tasks completed per day</div></div>
  </div>`;
}
