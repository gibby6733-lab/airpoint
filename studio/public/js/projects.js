import { S, ACT, api, esc, icon, toast, modal, closeModal, ago, pct, statusChip, roleIcon, ROLE_COLORS, fileInput } from './core.js';
import { go, refresh } from './app.js';
export async function load() { S.data.skills = await api('/skills'); }
let refs = [];
export function view() {
  const list = S.data.projectList || [];
  return `<div class="sec-h"><h1>Projects</h1><div class="sp"></div><button class="btn pri" data-act="newProject">${icon('plus')} New Project</button></div>
  ${list.length ? `<div class="grid g3">${list.map(card).join('')}</div>` : `<div class="card"><div class="empty">${icon('folder')}<div>No projects yet. Upload a skill, then create a project and watch the agents build it.</div><button class="btn pri" style="margin-top:14px" data-act="newProject">${icon('plus')} New Project</button></div></div>`}`;
}
function card(p) {
  const sk = p.skill_ids.map((id) => (S.data.skills || []).find((s) => s.id === id)).filter(Boolean);
  return `<div class="card col" style="gap:12px">
    <div class="pimg" style="cursor:pointer" data-act="go" data-page="workspace" data-pid="${p.id}">${p.thumb ? `<img src="${p.thumb}">` : `<div class="mut">${icon('film')}</div>`}<span class="badge">${statusChip(p.status)}</span></div>
    <div><b style="font-size:17px">${esc(p.name)}</b><div class="mut sm" style="margin-top:3px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(p.brief)}</div></div>
    <div class="row"><div class="bar" style="flex:1"><i style="width:${p.progress * 100}%"></i></div><b>${pct(p.progress)}</b></div>
    <div class="row sm mut"><span>${p.scenesPassed}/${p.scenes} scenes QC-passed</span><span>·</span><span>${p.tasks.done || 0}/${p.tasks.total || 0} tasks</span><span>·</span><span>${p.settings.width}×${p.settings.height}@${p.settings.fps}</span></div>
    <div class="pills">${sk.map((s) => `<span class="chip">${icon('skill')} ${esc(s.name)}</span>`).join('') || '<span class="chip gray">no skills assigned</span>'}</div>
    ${p.error ? `<div class="iss">${esc(p.error)}</div>` : ''}
    <div class="row" style="flex-wrap:wrap">
      ${p.status === 'draft' ? `<button class="btn pri sm" data-act="startProject" data-id="${p.id}">${icon('play')} Start production</button>` : ''}
      ${p.status === 'running' ? `<button class="btn sm" data-act="projectCtl" data-id="${p.id}" data-a="pause">${icon('pause')} Pause</button>` : ''}
      ${['paused', 'stopped', 'stalled'].includes(p.status) ? `<button class="btn pri sm" data-act="projectCtl" data-id="${p.id}" data-a="resume">${icon('play')} Resume</button>` : ''}
      ${p.status === 'awaiting_approval' ? `<button class="btn pri sm" data-act="approve" data-id="${p.id}">${icon('check')} Approve &amp; export</button>` : ''}
      <button class="btn sm" data-act="go" data-page="agents" data-pid="${p.id}">${icon('agents')} Agents</button>
      <button class="btn sm" data-act="go" data-page="workspace" data-pid="${p.id}">${icon('workspace')} Workspace</button>
      <button class="btn sm danger" data-act="delProject" data-id="${p.id}" title="Delete project">${icon('trash')}</button></div></div>`;
}
ACT.newProject = async () => {
  refs = []; const skills = S.data.skills || await api('/skills'); const d = (await api('/settings')).defaults;
  modal(`<h2>${icon('clap')} New animation project <button class="btn sm x" data-act="closeModal">${icon('x')}</button></h2>
  <div class="col">
    <div><label class="f">Project name</label><input class="in" id="np-name" placeholder="e.g. The Lost Kite"></div>
    <div><label class="f">Animation idea, script or brief</label><textarea class="in" id="np-brief" style="min-height:130px" placeholder="Describe the story, characters, mood… or paste a script."></textarea></div>
    <div><label class="f">Reference materials (text / markdown / json)</label><div class="row"><button class="btn sm" data-act="addRefs">${icon('upload')} Add files</button><span class="mut sm" id="np-refs">none</span></div></div>
    <div><label class="f">Skills to apply</label>${skills.length ? `<div class="col" style="gap:6px">${skills.map((s) => `<label class="row" style="cursor:pointer"><input type="checkbox" class="np-skill" value="${s.id}" ${s.active ? 'checked' : ''}> <b>${esc(s.name)}</b> <span class="mut sm">v${s.version}${s.active ? '' : ' · inactive'}</span></label>`).join('')}</div>` : `<div class="mut sm">No skills uploaded yet — agents will use defaults. <a data-act="go" data-page="skills">Open Skill Library</a></div>`}</div>
    <div class="grid g4"><div><label class="f">Width</label><input class="in" id="np-w" type="number" value="" placeholder="${d.width}"></div><div><label class="f">Height</label><input class="in" id="np-h" type="number" placeholder="${d.height}"></div><div><label class="f">FPS</label><input class="in" id="np-fps" type="number" placeholder="${d.fps}"></div><div><label class="f">Scenes · sec</label><div class="row"><input class="in" id="np-sc" type="number" placeholder="${d.target_scenes}"><input class="in" id="np-sec" type="number" placeholder="${d.scene_seconds}"></div></div></div>
    <div class="mut sm">Blank values use skill settings, then studio defaults.</div>
  </div><div class="foot"><button class="btn" data-act="closeModal">Cancel</button><button class="btn" data-act="createProject" data-start="0">Create draft</button><button class="btn pri" data-act="createProject" data-start="1">${icon('play')} Create &amp; start</button></div>`);
};
ACT.addRefs = async () => { const fs = await fileInput('.md,.txt,.json,.csv,.yaml,.yml', true); refs = await Promise.all(fs.map(async (f) => ({ name: f.name, text: await f.text() }))); document.getElementById('np-refs').textContent = refs.map((r) => r.name).join(', ') || 'none'; };
ACT.createProject = async (el) => {
  const v = (id) => document.getElementById(id).value;
  const body = { name: v('np-name'), brief: v('np-brief'), references: refs, skill_ids: [...document.querySelectorAll('.np-skill:checked')].map((x) => x.value), settings: { width: v('np-w'), height: v('np-h'), fps: v('np-fps'), target_scenes: v('np-sc'), scene_seconds: v('np-sec') } };
  const p = await api('/projects', { method: 'POST', body }); closeModal(); S.pid = p.id; localStorage.setItem('pid', p.id);
  if (el.dataset.start === '1') { await api(`/projects/${p.id}/start`, { method: 'POST', body: {} }); toast('Production started — agents are working'); go('agents', p.id); } else { toast('Project created'); refresh(); }
};
ACT.startProject = async (el) => { await api(`/projects/${el.dataset.id}/start`, { method: 'POST', body: {} }); toast('Production started'); go('agents', el.dataset.id); };
ACT.projectCtl = async (el) => { await api(`/projects/${el.dataset.id}/control`, { method: 'POST', body: { action: el.dataset.a } }); refresh(); };
ACT.approve = async (el) => { const r = await api(`/projects/${el.dataset.id}/approve`, { method: 'POST', body: {} }); toast('Approved — exported ' + r.mp4); go('rendering'); };
ACT.delProject = async (el) => { if (!confirm('Delete this project and all of its files, versions and renders?')) return; await api('/projects/' + el.dataset.id, { method: 'DELETE' }); refresh(); };
