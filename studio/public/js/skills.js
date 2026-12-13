import { S, ACT, api, esc, icon, toast, modal, closeModal, ago, bytes, ROLE_COLORS, roleName, fileInput, b64 } from './core.js';
import { refresh } from './app.js';
const ROLES = ['director', 'script', 'character', 'animation', 'environment', 'qc', 'editor'];
export async function load() { S.data.skills = await api('/skills'); }
export function view() {
  const sk = S.data.skills || [];
  return `<div class="sec-h"><h1>Skill Library</h1><span class="mut">${sk.length} skill${sk.length === 1 ? '' : 's'}</span><div class="sp"></div><button class="btn" data-act="pickFolder">${icon('folder')} Upload folder</button><button class="btn pri" data-act="pickFiles">${icon('upload')} Upload skill files</button></div>
  <div class="drop" id="drop">${icon('upload')}<h3>Drag &amp; drop a skill here</h3><div class="mut">A skill is a <b>SKILL.md</b> plus optional instruction files (.md .txt .json .yaml .csv) and reference assets (images, audio, pdf).<br>Drop a folder, or select several files. Uploaded instructions are injected into every assigned agent's prompt, and its settings (fps, resolution, limits) drive the engine and QC.</div></div>
  <div class="grid g3" style="margin-top:18px">${sk.map(cardv).join('') || ''}</div>
  ${sk.length ? '' : `<div class="empty" style="margin-top:12px">No skills yet. Upload your first SKILL.md.</div>`}`;
}
function cardv(s) {
  const p = s.parsed || {}; const cfg = Object.entries(p.config || {});
  const projs = (S.data.projectList || []);
  return `<div class="card skill" style="${s.active ? '' : 'opacity:.7'}"><div class="tt"><div class="ic">${icon('skill')}</div><div style="flex:1;min-width:0"><b style="font-size:16px">${esc(s.name)}</b><div class="mut sm">v${s.version} · ${s.files.length} file${s.files.length === 1 ? '' : 's'} · updated ${ago(s.updated_at)}</div></div>
    <button class="sw ${s.active ? 'on' : ''}" data-act="skillToggle" data-id="${s.id}" title="${s.active ? 'Active' : 'Inactive'}"></button></div>
    <p>${esc(s.description || 'No description.')}</p>
    ${cfg.length ? `<div class="pills">${cfg.map(([k, v]) => `<span class="chip">${esc(k)}: ${esc(v)}</span>`).join('')}</div>` : ''}
    <div><div class="mut sm" style="margin-bottom:6px">Assigned agents</div><div class="pills">${ROLES.map((r) => `<button class="pill ${s.agents.includes(r) ? 'on' : ''}" style="--c:${ROLE_COLORS[r]}" data-act="skillAgent" data-id="${s.id}" data-r="${r}">${roleName(r).replace(' Agent', '')}</button>`).join('')}</div></div>
    <div class="row sm mut"><span>${(p.rules || []).length} binding rules</span><span>·</span><span>${(p.sections || []).length} sections</span>${(p.skipped || []).length ? `<span class="chip amber">${p.skipped.length} unsupported skipped</span>` : ''}</div>
    <div class="row" style="flex-wrap:wrap"><button class="btn sm" data-act="skillView" data-id="${s.id}">${icon('eye')} Instructions</button><button class="btn sm" data-act="skillReplace" data-id="${s.id}">${icon('upload')} Replace</button>
      ${projs.length ? `<select class="in" style="width:auto;padding:6px 8px;font-size:12px" data-act="skillAssignSel" data-id="${s.id}" onchange="this.dispatchEvent(new CustomEvent('assign',{bubbles:true}))"><option value="">Assign to project…</option>${projs.map((p) => `<option value="${p.id}">${esc(p.name)}${p.skill_ids.includes(s.id) ? ' ✓' : ''}</option>`).join('')}</select>` : ''}
      <button class="btn sm danger" data-act="skillDel" data-id="${s.id}">${icon('trash')}</button></div></div>`;
}
document.addEventListener('assign', async (e) => { const sel = e.target; if (!sel.value) return; const p = S.data.projectList.find((x) => x.id === sel.value); const ids = new Set(p.skill_ids); ids.add(sel.dataset.id); await api('/projects/' + p.id, { method: 'PATCH', body: { skill_ids: [...ids] } }); toast(`Skill assigned to "${p.name}" — new agent turns will follow it`); refresh(); });
export function after() {
  const d = document.getElementById('drop'); if (!d) return;
  ['dragenter', 'dragover'].forEach((ev) => d.addEventListener(ev, (e) => { e.preventDefault(); d.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((ev) => d.addEventListener(ev, (e) => { e.preventDefault(); d.classList.remove('over'); }));
  d.addEventListener('drop', async (e) => { const files = await collect(e.dataTransfer); if (files.length) upload(files); });
}
async function collect(dt) {
  const out = [];
  const walk = async (entry, prefix) => {
    if (entry.isFile) { const f = await new Promise((r) => entry.file(r)); out.push({ file: f, path: prefix + f.name }); }
    else if (entry.isDirectory) { const rd = entry.createReader(); let all = []; for (;;) { const b = await new Promise((r) => rd.readEntries(r)); if (!b.length) break; all = all.concat(b); } for (const c of all) await walk(c, prefix + entry.name + '/'); }
  };
  const items = [...(dt.items || [])].map((i) => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean);
  if (items.length) for (const e of items) await walk(e, ''); else [...dt.files].forEach((f) => out.push({ file: f, path: f.name }));
  return out;
}
async function upload(items, replace) {
  toast(`Uploading ${items.length} file${items.length === 1 ? '' : 's'}…`);
  const files = await Promise.all(items.map(async (i) => ({ path: i.path, b64: await b64(i.file) })));
  const s = await api('/skills', { method: 'POST', body: { files, replace } });
  toast(`${replace ? 'Replaced' : 'Added'} skill "${s.name}" (v${s.version}) — ${Object.keys(s.parsed.config || {}).length} engine settings, ${s.parsed.rules.length} rules parsed`); refresh();
}
ACT.pickFiles = async () => { const fs = await fileInput('', true); if (fs.length) await upload(fs.map((f) => ({ file: f, path: f.name }))); };
ACT.pickFolder = async () => { const fs = await fileInput('', true, true); if (fs.length) await upload(fs.map((f) => ({ file: f, path: f.webkitRelativePath || f.name }))); };
ACT.skillReplace = async (el) => { const fs = await fileInput('', true); if (fs.length) await upload(fs.map((f) => ({ file: f, path: f.name })), el.dataset.id); };
ACT.skillToggle = async (el) => { const s = S.data.skills.find((x) => x.id === el.dataset.id); await api('/skills/' + s.id, { method: 'PATCH', body: { active: !s.active } }); refresh(); };
ACT.skillAgent = async (el) => { const s = S.data.skills.find((x) => x.id === el.dataset.id); const set = new Set(s.agents); set.has(el.dataset.r) ? set.delete(el.dataset.r) : set.add(el.dataset.r); await api('/skills/' + s.id, { method: 'PATCH', body: { agents: [...set] } }); refresh(); };
ACT.skillDel = async (el) => { if (!confirm('Delete this skill? Projects using it will no longer receive its instructions.')) return; await api('/skills/' + el.dataset.id, { method: 'DELETE' }); refresh(); };
ACT.skillView = async (el) => {
  const s = await api('/skills/' + el.dataset.id); const p = s.parsed;
  modal(`<h2>${icon('skill')} ${esc(s.name)} <span class="chip">v${s.version}</span><button class="btn sm x" data-act="closeModal">${icon('x')}</button></h2>
  <div class="tabs" id="sk-tabs"><a class="on" data-act="skTab" data-t="rules">Rules &amp; settings</a><a data-act="skTab" data-t="sections">Sections</a><a data-act="skTab" data-t="files">Files</a></div>
  <div id="sk-body" style="margin-top:14px">${skBody(s, 'rules')}</div>`, true); window.__sk = s;
};
function skBody(s, t) {
  const p = s.parsed;
  if (t === 'rules') return `<div class="mut sm" style="margin-bottom:8px">Engine settings extracted from front-matter (applied to projects and QC):</div><div class="pills" style="margin-bottom:14px">${Object.entries(p.config || {}).map(([k, v]) => `<span class="chip">${esc(k)}: ${esc(v)}</span>`).join('') || '<span class="mut sm">none</span>'}</div>
    <div class="mut sm" style="margin-bottom:8px">Binding rules detected (MUST / NEVER / ALWAYS):</div>${(p.rules || []).map((r) => `<div class="iss warn" style="border-color:var(--p);background:rgba(139,92,246,.08)">${esc(r)}</div>`).join('') || '<div class="mut sm">none detected</div>'}`;
  if (t === 'sections') return (p.sections || []).map((x) => `<div class="task"><b>${'#'.repeat(x.level)} ${esc(x.heading)}</b><div class="mut sm" style="margin-top:4px;white-space:pre-wrap">${esc(x.preview)}${x.chars > 400 ? '…' : ''}</div></div>`).join('');
  return `<div class="col" style="gap:6px">${s.files.map((f) => `<div class="task"><div class="row"><span>${icon('file')}</span><b>${esc(f.path)}</b><span class="mut sm">${bytes(f.size)} · ${f.kind}</span><div style="flex:1"></div>${f.kind === 'text' ? `<button class="btn sm" data-act="skFile" data-p="${esc(f.path)}">View</button>` : f.kind === 'asset' ? '<span class="chip gray">asset</span>' : ''}</div><div id="skf-${esc(f.path).replace(/\W/g, '_')}"></div></div>`).join('')}</div>`;
}
ACT.skTab = (el) => { document.querySelectorAll('#sk-tabs a').forEach((a) => a.classList.toggle('on', a === el)); document.getElementById('sk-body').innerHTML = skBody(window.__sk, el.dataset.t); };
ACT.skFile = async (el) => { const t = await (await fetch(`/api/skills/${window.__sk.id}/file?path=${encodeURIComponent(el.dataset.p)}`)).text(); document.getElementById('skf-' + el.dataset.p.replace(/\W/g, '_')).innerHTML = `<pre class="code" style="margin-top:8px">${esc(t)}</pre>`; };
