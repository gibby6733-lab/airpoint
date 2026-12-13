import { S, ACT, api, esc, icon, toast, ago, pct, bytes, statusChip } from './core.js';
import { refresh } from './app.js';
export async function load() { S.data.renders = await api('/renders'); S.data.pd = S.pid ? await api('/projects/' + S.pid) : null; S.data.buf = (S.data.pd && S.data.pd.project.status === 'completed') ? await api('/buffer/status').catch((e) => ({ error: e.message, channels: [] })) : null; S.data.allProj = S.data.projectList; }
export function view() {
  const rs = S.data.renders || []; const active = rs.filter((r) => ['queued', 'running'].includes(r.status)); const done = rs.filter((r) => r.status === 'done' && r.url); const fail = rs.filter((r) => r.status === 'failed');
  const exps = []; for (const p of S.data.projectList || []) {} const d = S.data.pd;
  return `<div class="sec-h"><h1>Rendering Center</h1><span class="mut">Headless Chromium frames → H.264 MP4 via ffmpeg</span></div>
  <div class="grid" style="grid-template-columns:1.3fr 1fr;margin-bottom:16px">
   <div class="card"><h3>${icon('render')} Rendering queue <span class="chip ${active.length ? 'green' : 'gray'}" style="margin-left:auto">${active.length} active</span></h3>
    ${active.length ? `<table class="tbl"><tr><th>Job</th><th>Project</th><th>Resolution</th><th>Frames</th><th style="width:26%">Progress</th><th></th></tr>${active.map((r) => `<tr><td><b>${esc(r.kind === 'final' ? 'Final cut' : r.scene_id)}</b><div class="mut sm">by ${esc(r.requested_by)}</div></td><td>${esc(r.projectName)}</td><td class="tag">${r.width}×${r.height} @ ${r.fps}</td><td class="tag">${r.done_frames}/${r.frames}</td><td><div class="row"><div class="bar thin" style="flex:1"><i style="width:${r.progress * 100}%"></i></div><span class="sm">${pct(r.progress)}</span></div></td><td>${statusChip(r.status)}</td></tr>`).join('')}</table>` : `<div class="empty">${icon('render')}<div>No active render jobs.</div></div>`}
    ${fail.length ? `<h4 class="mut" style="margin:14px 0 6px">Failed</h4>${fail.slice(0, 4).map((r) => `<div class="iss"><b>${esc(r.scene_id || 'final')}</b> ${esc(r.error)}</div>`).join('')}` : ''}</div>
   <div class="card"><h3>${icon('dl')} Export history</h3>${d && d.exports.length ? d.exports.map((e) => `<div class="row" style="padding:9px 0;border-top:1px solid var(--line2)"><span>${icon(e.kind === 'mp4' ? 'film' : 'folder')}</span><div style="flex:1;min-width:0"><b class="sm" style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(e.path)}</b><span class="mut sm">${e.kind === 'mp4' ? 'Final MP4' : 'Editable project files (.zip)'} · ${bytes(e.size)} · ${ago(e.created_at)}</span></div><a class="btn sm" href="${e.url}" download>${icon('dl')} Download</a></div>`).join('') : `<div class="empty">${icon('dl')}<div>Nothing exported yet.${d && d.project.status === 'awaiting_approval' ? '' : ' Exports are created when you approve a finished video.'}</div></div>`}
    ${d && d.project.status === 'awaiting_approval' ? `<button class="btn pri" style="width:100%;justify-content:center;margin-top:12px" data-act="approve" data-id="${d.project.id}">${icon('check')} Approve final &amp; export MP4 + project files</button>` : ''}</div></div>
  ${bufferCard(d)}
  <div class="card"><h3>${icon('film')} Completed videos <span class="mut sm" style="margin-left:auto;font-weight:400">${done.length}</span></h3>
   <div class="grid g3">${done.slice(0, 18).map((r) => `<div class="vcard"><video data-persist="v-${r.id}" data-sig="${r.id}" src="${r.url}" poster="${r.poster || ''}" controls preload="none"></video><div class="row" style="margin-top:8px"><b>${esc(r.kind === 'final' ? 'Final cut' : r.scene_id)}</b>${r.kind === 'final' ? '<span class="chip blue">final</span>' : ''}<div style="flex:1"></div><span class="mut sm">${esc(r.projectName)}</span></div><div class="mut sm tag">${r.width}×${r.height} @ ${r.fps}fps · ${r.frames} frames · ${ago(r.finished_at)}</div></div>`).join('') || `<div class="empty" style="grid-column:1/-1">${icon('film')}<div>Finished renders appear here.</div></div>`}</div></div>`;
}

function bufferCard(d) {
  if (!d || d.project.status !== 'completed') return '';
  const b = S.data.buf || { channels: [] }, posts = d.buffer || [];
  const ready = b.tokenSet && b.publicUrlSet && b.channels.length;
  return `<div class="card" style="margin-bottom:16px"><h3>${icon('zap')} Publish to Buffer <span class="chip gray" style="margin-left:auto">untested against live Buffer</span></h3>
   ${b.error ? `<div class="iss"><b>Buffer unavailable</b> ${esc(b.error)}</div>` : ''}
   ${b.tokenSet && !b.publicUrlSet ? `<div class="iss"><b>STUDIO_PUBLIC_URL not set</b> Buffer downloads the video from a public URL, so the studio must be reachable from the internet.</div>` : ''}
   ${ready ? `<div class="grid g2"><div><label class="f">Channel</label><select class="in" id="bf-ch">${b.channels.map((c) => `<option value="${esc(c.id)}" data-n="${esc(c.name)}">${esc(c.name)} · ${esc(c.service)}</option>`).join('')}</select></div>
     <div><label class="f">Caption</label><input class="in" id="bf-tx" value="${esc(d.project.name)}"></div></div>
     <button class="btn pri" style="margin-top:12px" data-act="sendBuffer" data-id="${d.project.id}">${icon('zap')} Queue final MP4 in Buffer</button>` : ''}
   ${posts.length ? `<h4 class="mut" style="margin:14px 0 6px">Sent</h4>${posts.map((x) => `<div class="row sm" style="padding:6px 0"><i class="dot ${x.status === 'queued' ? '' : 'err'}"></i><b>${esc(x.channel || x.channel_id)}</b><span class="mut">${esc(x.status)}${x.error ? ' — ' + esc(x.error) : ''} · ${ago(x.created_at)}</span></div>`).join('')}` : ''}</div>`;
}
ACT.sendBuffer = async (el) => {
  const sel = document.getElementById('bf-ch'); if (!sel) return;
  try { await api('/projects/' + el.dataset.id + '/buffer', { method: 'POST', body: { channelId: sel.value, channelName: sel.selectedOptions[0].dataset.n, text: document.getElementById('bf-tx').value } }); toast('Queued in Buffer'); refresh(); } catch (e) { toast(e.message, true); refresh(); }
};
