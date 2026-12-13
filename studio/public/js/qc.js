import { S, ACT, api, esc, icon, toast, ago, pct, statusChip, lineChart } from './core.js';
import { refresh } from './app.js';
import { projSelect } from './agents.js';
const NAMES = { missing_parts: 'Body parts', rig: 'Rig', hairstyle: 'Hairstyle', appearance: 'Appearance', floating: 'Floating objects', clipping: 'Clipping', camera: 'Camera', unfinished: 'Completeness', background: 'Background', lighting: 'Lighting', artifacts: 'Render artifacts', transitions: 'Transitions', glitches: 'Animation glitches' };
export async function load() { const d = S.pid ? await api('/projects/' + S.pid) : null; S.data.pd = d; S.data.qcs = S.pid ? await api('/qc?project=' + S.pid) : []; }
export function view() {
  const d = S.data.pd; if (!d) return `<div class="sec-h"><h1>Quality Control</h1></div><div class="card"><div class="empty">${icon('qc')}<div>No project yet.</div></div></div>`;
  const reports = S.data.qcs; const latest = {}; reports.forEach((r) => { if (!latest[r.scene_id] || r.created_at > latest[r.scene_id].created_at) latest[r.scene_id] = r; });
  const sc = d.scenes, passed = sc.filter((s) => s.status === 'passed').length, failing = sc.filter((s) => s.status === 'failed_qc').length, repairs = reports.filter((r) => r.round > 1).length;
  const tot = reports.reduce((a, r) => a + r.issues.filter((i) => i.severity === 'error').length, 0);
  return `<div class="acc-head">${projSelect()}<span class="mut">Automated inspection of real specs + measured frame data</span></div>
  <div class="grid g4" style="margin-bottom:16px">
   <div class="card stat"><div class="ic">${icon('eye')}</div><div><b>${sc.length}</b><span>Scenes inspected</span></div></div>
   <div class="card stat"><div class="ic g">${icon('check')}</div><div><b>${passed}</b><span>Passed QC</span></div></div>
   <div class="card stat"><div class="ic" style="color:var(--red);background:rgba(244,63,94,.1);border-color:rgba(244,63,94,.3)">${icon('alert')}</div><div><b>${failing}</b><span>Failing</span></div></div>
   <div class="card stat"><div class="ic">${icon('tool')}</div><div><b>${repairs}</b><span>Repair rounds · ${tot} errors found</span></div></div></div>
  <div class="col">${sc.map((s) => card(s, latest[s.id])).join('') || `<div class="card"><div class="empty">${icon('qc')}<div>No scenes to inspect yet. QC runs as scenes are completed.</div></div></div>`}</div>
  <div class="card" style="margin-top:16px"><h3>${icon('clock')} Completed quality tests</h3>${reports.length ? `<table class="tbl"><tr><th>When</th><th>Scene</th><th>Round</th><th>Result</th><th>Errors</th><th>Warnings</th><th>Frames</th></tr>${reports.slice(0, 30).map((r) => `<tr><td>${ago(r.created_at)}</td><td>${esc(r.scene_id)}</td><td>${r.round}</td><td>${statusChip(r.status === 'pass' ? 'passed' : 'failed_qc')}</td><td>${r.issues.filter((i) => i.severity === 'error').length}</td><td>${r.issues.filter((i) => i.severity === 'warn').length}</td><td>${(r.stats || {}).frames || '—'}</td></tr>`).join('')}</table>` : '<div class="mut">No tests run yet.</div>'}</div>`;
}
function card(s, r) {
  const q = s.qc; const checks = (r && r.checks) || (q && q.checks) || []; const issues = r ? r.issues : q ? q.issues : [];
  const spikes = issues.filter((i) => i.check === 'glitches' && i.severity === 'error');
  const rounds = s.qcRounds;
  return `<div class="card"><div class="qcc"><div><div class="th">${s.poster ? `<img src="${s.poster}">` : ''}</div><div class="row" style="margin-top:10px">${statusChip(s.status)}<span class="mut sm">${esc(s.id)} · ${s.duration || '?'}s</span></div>
    <div class="col" style="gap:6px;margin-top:12px"><button class="btn sm" data-act="qcNow" data-id="${s.id}">${icon('shield')} Run QC now</button><button class="btn sm pri" data-act="sceneInspectQ" data-id="${s.id}">${icon('tool')} QC &amp; auto-repair</button></div></div>
    <div style="min-width:0"><div class="row"><b style="font-size:17px">${esc(s.title || s.id)}</b><div style="flex:1"></div>${r ? `<span class="mut sm">round ${r.round} · ${ago(r.created_at)}</span>` : ''}</div>
    ${checks.length ? `<div class="checks">${checks.map((c) => `<div class="ck ${c.passed ? '' : 'bad'}" title="${c.errors} errors, ${c.warnings} warnings"><i></i>${NAMES[c.name] || c.name}${c.errors ? ` <b style="margin-left:auto">${c.errors}</b>` : ''}</div>`).join('')}</div>` : `<div class="mut sm" style="margin:10px 0">${s.status === 'qc_pending' ? 'Rendered — waiting for inspection.' : s.status === 'rendering' ? 'Rendering…' : 'Not inspected yet.'}</div>`}
    ${issues.length ? `<div>${issues.slice(0, 8).map((i) => `<div class="iss ${i.severity}"><b>${esc(NAMES[i.check] || i.check)}</b>${i.time != null ? ` <span class="mut">@${i.time}s</span>` : ''} — ${esc(i.message)}${i.hint ? `<em>Fix: ${esc(i.hint)}</em>` : ''}</div>`).join('')}${issues.length > 8 ? `<div class="mut sm">+${issues.length - 8} more</div>` : ''}</div>` : r ? `<div class="okline" style="margin:4px 0">${icon('check')} No issues detected in the current version</div>` : ''}
    ${r && r.lum && r.lum.length > 1 ? `<div class="grid g2" style="margin-top:10px"><div><div class="mut sm">Frame luminance (${r.lum.length} frames measured)</div>${lineChart(r.lum, 300, 46)}</div><div><div class="mut sm">Frame-to-frame change (fades excluded)${spikes.length ? ` · <span style="color:var(--red)">${spikes.length} glitch${spikes.length > 1 ? 'es' : ''}</span>` : ' · <span style="color:var(--green)">smooth</span>'}</div>${lineChart(r.diff, 300, 46, spikes.length ? '#f43f5e' : '#34d399')}</div></div>` : ''}
    ${rounds.length ? `<div class="row" style="margin-top:10px;flex-wrap:wrap"><span class="mut sm">Repair history:</span>${rounds.map((x) => `<span class="chip ${x.status === 'pass' ? 'green' : 'red'}">R${x.round} ${x.status}</span>`).join('<span class="mut">→</span>')}</div>` : ''}</div></div></div>`;
}
ACT.qcNow = async (el) => { const r = await api(`/projects/${S.pid}/scenes/${el.dataset.id}/qc`, { method: 'POST', body: {} }); toast(r.passed ? 'QC passed' : `QC failed: ${r.issues.filter((i) => i.severity === 'error').length} errors`, !r.passed); refresh(); };
ACT.sceneInspectQ = async (el) => { await api(`/projects/${S.pid}/scenes/${el.dataset.id}/inspect`, { method: 'POST', body: {} }); toast('QC agent assigned — it will inspect and repair'); refresh(); };
