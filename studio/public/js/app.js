import { S, ACT, $, api, esc, toast, icon, modal, closeModal, ago, clock, pct, statusChip, roleIcon, ROLE_COLORS, roleName, fileInput, b64 } from './core.js';
import { logo, reel } from './icons.js';
import * as overview from './overview.js';
import * as projects from './projects.js';
import * as agents from './agents.js';
import * as workspace from './workspace.js';
import * as skills from './skills.js';
import * as qc from './qc.js';
import * as rendering from './rendering.js';
import * as settings from './settings.js';

const PAGES = {
  overview: { label: 'Overview', icon: 'home', mod: overview },
  projects: { label: 'Projects', icon: 'folder', mod: projects },
  agents: { label: 'Agent Control Center', icon: 'agents', mod: agents },
  workspace: { label: 'Animation Workspace', icon: 'workspace', mod: workspace },
  skills: { label: 'Skill Library', icon: 'skill', mod: skills },
  qc: { label: 'Quality Control', icon: 'qc', mod: qc },
  rendering: { label: 'Rendering Center', icon: 'render', mod: rendering },
  settings: { label: 'Settings', icon: 'settings', mod: settings },
};
const hashPage = () => { const p = (location.hash.replace(/^#\/?/, '') || 'overview').split('?')[0]; return PAGES[p] ? p : 'overview'; };

export function go(page, pid) { if (pid) { S.pid = pid; localStorage.setItem('pid', pid); } location.hash = '#/' + page; }
ACT.go = (el) => go(el.dataset.page, el.dataset.pid);
ACT.closePanel = () => { S.panel = null; $('#panel').classList.remove('open'); };
ACT.closeModal = closeModal;

function shell() {
  const h = S.data.health || {}; const prov = h.provider || {};
  $('#side').innerHTML = `<div class="brand">${logo(40)}<b>AI Animation<br>Studio</b></div>
  <nav class="nav">${Object.entries(PAGES).map(([k, p]) => `<a data-act="go" data-page="${k}" class="${S.page === k ? 'on' : ''}">${icon(p.icon)}<span>${p.label}</span></a>`).join('')}</nav><div class="grow"></div>
  <div class="plan"><div class="crown">${icon('bot')}</div><b>${prov.resolved ? 'Models connected' : 'Models offline'}</b><small>${prov.resolved ? `Agents run on <b>${esc(prov.resolved)}</b>` : 'Connect a provider so agents can run'}</small><button class="btn pri sm" style="width:100%;justify-content:center" data-act="go" data-page="settings">${prov.resolved ? 'Provider settings' : 'Connect'}</button></div>
  <div class="me"><div class="av">S</div><div><b>Studio</b><small><i class="dot ${h.render && h.render.ffmpeg ? '' : 'err'}"></i> ${h.render && h.render.ffmpeg && h.render.chromium ? 'Local engine online' : 'Engine issue'}</small></div></div>`;
  const notif = (S.data.overview ? S.data.overview.qc.length : 0);
  $('#top').innerHTML = `<div class="search"><input id="gs" placeholder="Search projects, agents, or skills…" autocomplete="off">${icon('search')}<kbd>⌘ K</kbd><div class="res" id="gres"></div></div><div class="sp"></div>
  <button class="iconbtn" data-act="go" data-page="qc" title="QC alerts">${icon('bell')}${notif ? `<span class="b">${notif}</span>` : ''}</button><div class="avatar">S</div>`;
  $('#gs').oninput = globalSearch; $('#gs').onblur = () => setTimeout(() => $('#gres') && $('#gres').classList.remove('show'), 200);
  const b = $('#banner'); const probs = [];
  if (prov.problem) probs.push(prov.problem); if (h.render) probs.push(...h.render.problems);
  b.innerHTML = probs.length ? `<div class="banner">${icon('alert')}<div><b>Integration unavailable</b> — ${esc(probs.join(' · '))}</div></div>` : '';
}
async function globalSearch() {
  const q = $('#gs').value.trim().toLowerCase(), box = $('#gres'); if (!q) return box.classList.remove('show');
  const [pr, sk] = [await api('/projects'), await api('/skills')]; const out = [];
  pr.filter((p) => p.name.toLowerCase().includes(q)).forEach((p) => out.push(['folder', p.name, 'project', `data-act="go" data-page="workspace" data-pid="${p.id}"`]));
  ['director', 'script', 'character', 'animation', 'environment', 'qc', 'editor'].filter((r) => roleName(r).toLowerCase().includes(q) || r.includes(q)).forEach((r) => out.push([roleIcon(r), roleName(r), 'agent', `data-act="go" data-page="agents"`]));
  sk.filter((s) => s.name.toLowerCase().includes(q)).forEach((s) => out.push(['skill', s.name, 'skill', `data-act="go" data-page="skills"`]));
  box.innerHTML = out.length ? out.slice(0, 12).map((o) => `<a ${o[3]}>${icon(o[0])}${esc(o[1])}<small>${o[2]}</small></a>`).join('') : '<div class="empty">No matches</div>'; box.classList.add('show');
}
document.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); $('#gs').focus(); } if (e.key === 'Escape') { closeModal(); ACT.closePanel(); } });
document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-act]'); if (!el) return; const fn = ACT[el.dataset.act]; if (!fn) return;
  if (el.tagName === 'A' || el.tagName === 'BUTTON') e.preventDefault();
  try { await fn(el, e); } catch (err) { toast(err.message || String(err), true); }
});
document.addEventListener('keydown', async (e) => { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.enter) { const fn = ACT[e.target.dataset.enter]; if (fn) { try { await fn(e.target, e); } catch (err) { toast(err.message, true); } } } });

/* ---------- rendering with focus/media preservation ---------- */
function patch(root, html) {
  const keep = {}; root.querySelectorAll('[data-persist]').forEach((n) => (keep[n.dataset.persist] = n));
  const f = document.activeElement; const fk = f && f.dataset && f.dataset.keep; const fv = fk ? { v: f.value, s: f.selectionStart, e: f.selectionEnd } : null;
  const scrolls = [...root.querySelectorAll('[data-scroll]')].map((n) => [n.dataset.scroll, n.scrollTop, n.scrollLeft]); const top = root.scrollTop;
  const draft = {}; root.querySelectorAll('[data-keep]').forEach((n) => { if (n !== f && n.value) draft[n.dataset.keep] = n.value; });
  root.innerHTML = html;
  root.querySelectorAll('[data-persist]').forEach((n) => { const o = keep[n.dataset.persist]; if (o && o.dataset.sig === n.dataset.sig) n.replaceWith(o); });
  root.querySelectorAll('[data-keep]').forEach((n) => { if (draft[n.dataset.keep] && !n.value) n.value = draft[n.dataset.keep]; });
  scrolls.forEach(([k, t, l]) => { const n = root.querySelector(`[data-scroll="${k}"]`); if (n) { n.scrollTop = t; n.scrollLeft = l; } }); root.scrollTop = top;
  if (fk) { const n = root.querySelector(`[data-keep="${fk}"]`); if (n) { n.focus(); n.value = fv.v; try { n.setSelectionRange(fv.s, fv.e); } catch {} } }
}
let busy = false, again = false;
export async function refresh(full) {
  if (busy) { again = true; return; } busy = true;
  try {
    S.page = hashPage(); const mod = PAGES[S.page].mod;
    if (full || !S.data.health) S.data.health = await api('/health');
    try { S.data.overview = await api('/overview'); } catch {}
    S.data.projectList = await api('/projects');
    if (!S.pid || !S.data.projectList.find((p) => p.id === S.pid)) { S.pid = S.data.projectList[0] ? S.data.projectList[0].id : null; if (S.pid) localStorage.setItem('pid', S.pid); }
    await mod.load();
    shell(); patch($('#page'), mod.view()); if (mod.after) mod.after();
    if (S.panel && agents.panelRefresh) await agents.panelRefresh();
  } catch (e) { $('#page').innerHTML = `<div class="empty">${icon('alert')}<div>${esc(e.message)}</div></div>`; console.error(e); }
  busy = false; if (again) { again = false; setTimeout(refresh, 300); }
}
ACT.refresh = () => refresh(true);
window.addEventListener('hashchange', () => { ACT.closePanel(); refresh(); });
let tmr; function soon() { clearTimeout(tmr); tmr = setTimeout(refresh, 450); }
const es = new EventSource('/api/stream'); es.onmessage = (m) => { const d = JSON.parse(m.data); if (d.k === 'event') (window.__feed || []).forEach((f) => f(d)); soon(); };
setInterval(() => { if (!document.hidden) refresh(); }, 6000);
refresh(true);
