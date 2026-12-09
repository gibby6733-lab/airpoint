'use strict';
// Studio Lab UI. Everything here is plain code; the only AI call is the explicit "Analyze Video Quality with Claude" button.
let stTab = 'edit', stProject = null, stVersion = null;
const ST_TABS = [['edit', 'Edit'], ['workspace', 'Files'], ['quality', 'Quality'], ['edits', 'Versions'], ['ab', 'A/B tests'], ['check', 'Checklist'], ['library', 'Saved work']];
const RATINGS = ['Sharpness', 'Lighting', 'Shadows', 'Color grading', 'Motion smoothness', 'Animation consistency', 'Background quality', 'Character detail', 'Texture quality', 'Visual clarity', 'Compression / export'];
const CHANGE_TAGS = ['Opening hook', 'Pacing', 'Scene transitions', 'Camera angles', 'Zoom effects', 'Text placement', 'Caption style', 'Sound effects', 'Background music', 'Voice / narration', 'Color grading', 'Scene composition', 'Animation timing', 'Lighting / rendering'];
const vurl = v => (v.file_name ? '/media/' + encodeURIComponent(v.file_name) : null);
const player = v => (vurl(v) ? h('video', { src: vurl(v), controls: true, preload: 'metadata', playsinline: true }) : v.source_link ? h('div', { class: 'note' }, 'Linked source (not playable here): ', h('a', { href: v.source_link, target: '_blank', rel: 'noopener' }, v.source_link)) : h('div', { class: 'note' }, 'No file attached.'));
const techRows = t => (t ? h('table', {}, [['Resolution', `${t.width}×${t.height}`], ['FPS', t.fps], ['Duration', t.duration_s?.toFixed(1) + 's'], ['Codec', t.codec], ['Bitrate', t.bitrate_kbps != null ? t.bitrate_kbps + ' kbps' : '—'], ['Size', t.size_mb + ' MB'], ['Audio', t.has_audio ? t.audio_codec : 'none'], ['Loudness', t.loudness_lufs != null ? t.loudness_lufs + ' LUFS' : '—'], ['True peak', t.true_peak_dbfs != null ? t.true_peak_dbfs + ' dBFS' : '—']].map(([k, x]) => h('tr', {}, h('th', {}, k), h('td', {}, String(x ?? '—'))))) : h('div', { class: 'note' }, 'No technical data (no file).'));
const checksList = t => (t?.checks || []).map(c => h('div', { class: c.ok ? 'ok' : 'warn' }, (c.ok ? '✓ ' : '! ') + c.msg));

SUB.studio = async () => {
  const projects = await api('/studio/projects');
  if (!stProject || !projects.find(p => p.id === stProject)) stProject = projects[0]?.id ?? null;
  const proj = projects.find(p => p.id === stProject);
  if (proj && !proj.versions.find(v => v.id === stVersion)) stVersion = proj.versions[0]?.id ?? null;
  const ver = proj?.versions.find(v => v.id === stVersion);
  const body = await ({ edit: editorTab, workspace: wsTab, quality: qualityTab, edits: editsTab, ab: abTab, check: checkTab, library: libTab }[stTab])(projects, proj, ver);
  const picker = h('div', { class: 'row' }, h('select', { class: 'inline', onchange: e => { stProject = +e.target.value; stVersion = null; render(); } }, !projects.length && h('option', {}, 'No projects'), projects.map(p => h('option', { value: p.id, selected: p.id === stProject }, p.name))),
    proj && h('select', { class: 'inline', onchange: e => { stVersion = +e.target.value; render(); } }, proj.versions.map(v => h('option', { value: v.id, selected: v.id === stVersion }, `${v.approved ? '✔ ' : ''}${v.label} [${v.kind}]`))),
    h('button', { class: 'btn', onclick: newProject }, '+ Project'));
  return h('div', {}, h('div', { class: 'row sb' }, h('div', { class: 'note' }, 'Try versions of a video, compare them, and approve the best. Originals are never changed. No AI unless you press a ✦ button.'), picker),
    h('div', { class: 'tabs' }, ST_TABS.map(([k, l]) => h('button', { class: k === stTab ? 'on' : '', onclick: () => { stTab = k; render(); } }, l))), body);
};
function newProject() { modal([h('h2', {}, 'New project'), field('Name', inp('np_name')), field('Notes', h('textarea', { id: 'np_notes' })), h('div', { class: 'row' }, h('button', { class: 'btn pri', onclick: async () => { const r = await api('/studio/projects', 'POST', { name: $('#np_name').value, notes: $('#np_notes').value }).catch(e => toast(e.message, true)); if (r) { stProject = r.id; stVersion = null; closeModal(); render(); } } }, 'Create'), h('button', { class: 'btn', onclick: closeModal }, 'Cancel'))]); }

// ---- 1. Video Workspace ----
async function wsTab(projects, proj, ver) {
  if (!proj) return h('div', { class: 'banner info' }, 'Create a project to start. A project holds one video idea and all its versions (original, experiments, exports).');
  const prog = h('div', { class: 'note' });
  const up = h('input', { type: 'file', accept: '.mp4,.mov,.webm,.mkv,.m4v,video/*', onchange: async e => { const f = e.target.files[0]; if (!f) return; prog.textContent = `Uploading ${f.name}…`; const xhr = new XMLHttpRequest(); xhr.open('POST', `/api/studio/upload?project=${proj.id}&name=${encodeURIComponent(f.name)}&label=${encodeURIComponent($('#up_label').value || '')}`); xhr.setRequestHeader('x-requested-with', 'dashboard'); xhr.upload.onprogress = ev => { prog.textContent = `Uploading… ${Math.round((ev.loaded / ev.total) * 100)}%`; }; xhr.onload = () => { const r = JSON.parse(xhr.responseText || '{}'); if (r.ok) { toast('Uploaded and analyzed'); stVersion = r.id; render(); } else { prog.textContent = ''; toast(r.error || 'Upload failed', true); } }; xhr.onerror = () => toast('Upload failed', true); xhr.send(f); } });
  return h('div', {},
    h('div', { class: 'grid2' }, h('div', { class: 'panel' }, h('h2', {}, 'Add video'), h('div', { class: 'note' }, 'Supported: MP4, MOV, WebM, MKV, M4V. Others (AVI, WMV, FLV…) are rejected with an explanation.'), field('Version label (optional)', inp('up_label', '', 'text', 'e.g. A – original')), field('Upload file', up), prog, h('h3', {}, 'Or add a source link'), field('Label', inp('lk_label')), field('URL', inp('lk_url')), h('button', { class: 'btn', onclick: async () => { await api('/studio/versions', 'POST', { project_id: proj.id, label: $('#lk_label').value || 'Linked source', source_link: $('#lk_url').value }); render(); } }, 'Add link'), h('h3', {}, 'Import an existing Short'), h('select', { id: 'imp' }, h('option', { value: '' }, '— pick from Video Library —'), (await api('/videos')).filter(v => v.video_url || v.source_link).map(v => h('option', { value: v.id }, v.title))), h('button', { class: 'btn', onclick: async () => { const id = +$('#imp').value; if (!id) return; const v = (await api('/videos')).find(x => x.id === id); await api('/studio/versions', 'POST', { project_id: proj.id, label: v.title, kind: 'original', source_link: v.source_link || v.video_url, video_id: id }); render(); } }, 'Import link')),
      h('div', { class: 'panel' }, h('h2', {}, proj.name), field('Project notes', h('textarea', { id: 'pn', value: proj.notes, onchange: e => api('/studio/projects/' + proj.id, 'PUT', { notes: e.target.value }).then(() => toast('Saved')) })), h('div', { class: 'row' }, h('button', { class: 'btn', onclick: async () => { const r = await api(`/studio/projects/${proj.id}/duplicate`, 'POST', {}); stProject = r.id; render(); } }, 'Duplicate project'), h('button', { class: 'btn dng', onclick: async () => { if (await confirmDlg('Remove project record?', 'Records are removed; media files stay on disk.', 'Remove')) { await api('/studio/projects/' + proj.id, 'DELETE'); stProject = null; render(); } } }, 'Remove')))),
    h('h2', { style: 'margin-top:16px' }, 'Versions'), h('div', { class: 'vgrid' }, proj.versions.map(v => versionCard(v))),
    proj.versions.length >= 2 && compareBox(proj));
}
function versionCard(v) {
  return h('div', { class: 'panel' }, player(v), h('div', { class: 'row sb', style: 'margin-top:8px' }, h('b', {}, v.label), h('span', { class: 'pill' + (v.approved ? ' s-Published' : '') }, v.approved ? 'APPROVED' : v.kind)), v.tech && h('div', { class: 'note' }, `${v.tech.width}×${v.tech.height} · ${v.tech.fps}fps · ${v.tech.duration_s?.toFixed(1)}s · ${v.tech.size_mb}MB`),
    field('Changes made in this version', h('textarea', { style: 'min-height:56px', value: v.changes, onchange: e => api('/studio/versions/' + v.id, 'PUT', { changes: e.target.value }) })), field('Production notes', h('textarea', { style: 'min-height:56px', value: v.notes, onchange: e => api('/studio/versions/' + v.id, 'PUT', { notes: e.target.value }) })),
    h('div', { class: 'row', style: 'margin-top:8px' }, h('button', { class: 'btn sm', onclick: () => { stVersion = v.id; stTab = 'check'; render(); } }, 'Checklist / approve'), h('button', { class: 'btn sm', onclick: () => { stVersion = v.id; stTab = 'quality'; render(); } }, 'Quality'), h('button', { class: 'btn sm dng', onclick: async () => { if (await confirmDlg('Remove version record?', 'The media file stays on disk; only the record is removed.', 'Remove')) { await api('/studio/versions/' + v.id, 'DELETE'); render(); } } }, '✕')));
}
function compareBox(proj) {
  const opts = () => proj.versions.map(v => h('option', { value: v.id }, v.label)), A = h('select', { id: 'cA' }, opts()), B = h('select', { id: 'cB' }, opts()); B.selectedIndex = 1; const out = h('div'), pa = h('div'), pb = h('div');
  const showP = () => { const a = proj.versions.find(v => v.id === +A.value), b = proj.versions.find(v => v.id === +B.value); pa.replaceChildren(h('b', {}, 'A: ' + a.label), player(a), techRows(a.tech)); pb.replaceChildren(h('b', {}, 'B: ' + b.label), player(b), techRows(b.tech)); };
  A.onchange = B.onchange = showP; setTimeout(showP);
  return h('div', { class: 'panel', style: 'margin-top:16px' }, h('h2', {}, 'Compare versions side by side'), h('div', { class: 'row' }, A, B, h('button', { class: 'btn pri', onclick: async () => { out.textContent = 'Computing SSIM/PSNR with ffmpeg…'; const r = await api('/studio/compare', 'POST', { a: +A.value, b: +B.value }); out.replaceChildren(r.error ? h('div', { class: 'bad' }, r.error) : h('div', {}, h('div', { class: 'cards' }, card('SSIM (B vs A)', r.ssim ?? '—', '1.0 = identical'), card('PSNR dB', r.psnr ?? '—'), card('Size B/A', r.size_ratio + '×'), card('Bitrate Δ', r.bitrate_delta_kbps + ' kbps')), h('div', { class: 'note' }, r.note, ' These measure signal difference, not whether B looks better — judge that by eye and with the ratings.'))); } }, 'Measure difference')), h('div', { class: 'grid2', style: 'margin-top:10px' }, pa, pb), out);
}

// ---- 2. Quality Lab ----
async function qualityTab(projects, proj, ver) {
  if (!ver) return h('div', { class: 'note' }, 'Upload a version first (Video Workspace).');
  const ratings = ver.settings.ratings || {}, exps = await api('/studio/exports'), mine = exps.filter(e => e.version_id === ver.id);
  const out = h('div');
  const saveRatings = () => { const r = {}; RATINGS.forEach((k, i) => { r[k] = +$('#rt' + i).value; }); return api('/studio/versions/' + ver.id, 'PUT', { settings: { ...ver.settings, ratings: r } }).then(() => toast('Ratings saved')); };
  const exp = h('div', { class: 'panel' }, h('h2', {}, 'Export (creates a NEW file; original untouched)'), h('div', { class: 'note' }, '9:16, 1080×1920. Video is scaled to fit and padded if the source isn’t 9:16.'), h('div', { class: 'grid2' }, field('Frame rate', sel('ex_fps', ['30', '60', '24'], '30')), field('Preset (speed vs size)', sel('ex_pre', ['medium', 'slow', 'fast'], 'medium')), field('Quality CRF (lower = better, 14–32)', inp('ex_crf', '20', 'number')), field('…or fixed bitrate kbps (overrides CRF)', inp('ex_br', '', 'number', 'e.g. 12000'))), h('button', { class: 'btn pri', disabled: !ver.file_name, onclick: async () => { try { const r = await api(`/studio/versions/${ver.id}/export`, 'POST', { fps: $('#ex_fps').value, preset: $('#ex_pre').value, crf: $('#ex_crf').value, bitrate_kbps: $('#ex_br').value }); toast('Export started'); poll(); } catch (e) { toast(e.message, true); } } }, 'Start export'), h('div', { id: 'exlist', style: 'margin-top:10px' }));
  const poll = async () => { const el = $('#exlist'); if (!el) return; const l = (await api('/studio/exports')).filter(e => e.version_id === ver.id); el.replaceChildren(...l.map(e => h('div', {}, `${e.out_name} ${JSON.stringify(JSON.parse(e.settings))} — `, e.status === 'running' ? h('span', {}, h('div', { class: 'bar' }, h('i', { style: `width:${Math.round(e.progress * 100)}%` })), Math.round(e.progress * 100) + '%') : e.status === 'done' ? h('span', { class: 'ok' }, 'done — new version created') : h('span', { class: 'bad' }, 'failed: ' + e.error)))); if (l.some(e => e.status === 'running')) setTimeout(poll, 1500); else if (l.length && l[0].status === 'done' && !el.dataset.r) { el.dataset.r = 1; } };
  setTimeout(poll);
  const exports = proj.versions.filter(v => v.kind === 'export' && v.tech);
  return h('div', {}, h('div', { class: 'grid2' }, h('div', { class: 'panel' }, h('h2', {}, ver.label), player(ver), h('h3', {}, 'Measured technical data'), techRows(ver.tech), h('h3', {}, 'Deterministic checks'), checksList(ver.tech), h('p'), h('button', { class: 'btn sm', disabled: !ver.file_name, onclick: async () => { await api(`/studio/versions/${ver.id}/reprobe`, 'POST', {}); render(); } }, 'Re-measure')),
    h('div', { class: 'panel' }, h('h2', {}, 'Your visual ratings (1–5)'), h('div', { class: 'note' }, 'Subjective — judge by eye. Not measured, not AI.'), RATINGS.map((k, i) => h('div', { class: 'row sb' }, h('span', {}, k), h('select', { id: 'rt' + i, class: 'inline' }, ['—', 1, 2, 3, 4, 5].map(n => h('option', { value: n === '—' ? 0 : n, selected: (ratings[k] || 0) === (n === '—' ? 0 : n) }, n))))), h('p'), h('button', { class: 'btn', onclick: saveRatings }, 'Save ratings'), h('h3', {}, 'AI review (manual)'), h('div', { class: 'note' }, 'Sends 6 sampled frames + measured metadata to Claude — one call per press. It cannot see motion or hear audio.'), h('p'), ver.file_name ? aiBtn('analyze-quality', 'Analyze Video Quality with Claude', () => ({ version_id: ver.id, frames: 6 }), r => { out.replaceChildren(h('h2', {}, 'Claude quality review (saved to version + Reports)'), h('pre', { class: 'rep' }, r.text)); }) : h('div', { class: 'note' }, 'Needs an uploaded file.'))),
    out, exp,
    exports.length > 0 && h('div', { class: 'panel', style: 'margin-top:14px' }, h('h2', {}, 'Export comparison'), h('div', { class: 'note' }, 'Measured sizes/bitrates of your exports. Use “Compare versions” in Video Workspace for SSIM/PSNR against the source.'), h('table', {}, h('tr', {}, ['Export', 'FPS', 'Bitrate', 'Size', 'Loudness', ''].map(x => h('th', {}, x))), [ver, ...exports].map(v => h('tr', {}, h('td', {}, v.label), h('td', {}, v.tech.fps), h('td', {}, v.tech.bitrate_kbps + ' kbps'), h('td', {}, v.tech.size_mb + ' MB'), h('td', {}, v.tech.loudness_lufs ?? '—'), h('td', {}, v.kind === 'export' ? h('button', { class: 'btn sm', onclick: () => { stVersion = v.id; render(); } }, 'Preview') : 'source'))))));
}

// ---- 3. Editing Experiments ----
async function editsTab(projects, proj) {
  if (!proj) return h('div', { class: 'note' }, 'Create a project first.');
  const vs = proj.versions;
  return h('div', {}, h('div', { class: 'banner info' }, 'Create several versions (A, B, C…) in Video Workspace — upload each render — then tag what changed in each and compare. Favorite = your pick.'),
    h('div', { class: 'vgrid' }, vs.map((v, i) => { const tags = v.settings.change_tags || []; return h('div', { class: 'panel' }, player(v), h('div', { class: 'row sb', style: 'margin-top:8px' }, h('b', {}, `Version ${String.fromCharCode(65 + i)} — ${v.label}`), h('button', { class: 'btn sm', onclick: async () => { await api('/studio/versions/' + v.id, 'PUT', { favorite: v.favorite ? 0 : 1 }); render(); } }, v.favorite ? '★ favorite' : '☆')), h('h3', {}, 'What changed'), h('div', { class: 'chk' }, CHANGE_TAGS.map(t => h('label', {}, h('input', { type: 'checkbox', checked: tags.includes(t), onchange: async e => { const n = e.target.checked ? [...tags, t] : tags.filter(x => x !== t); v.settings.change_tags = n; await api('/studio/versions/' + v.id, 'PUT', { settings: v.settings }); } }), t))), field('Notes on this version', h('textarea', { style: 'min-height:56px', value: v.quality_notes && v.quality_notes.length < 400 ? v.quality_notes : v.notes, onchange: e => api('/studio/versions/' + v.id, 'PUT', { notes: e.target.value }) }))); })),
    vs.length >= 2 && h('div', { class: 'panel', style: 'margin-top:14px' }, h('h2', {}, 'Technical difference table'), h('table', {}, h('tr', {}, h('th', {}, 'Version'), ['Resolution', 'FPS', 'Duration', 'Bitrate', 'Loudness', 'Changes'].map(x => h('th', {}, x))), vs.map(v => h('tr', {}, h('td', {}, v.label), h('td', {}, v.tech ? `${v.tech.width}×${v.tech.height}` : '—'), h('td', {}, v.tech?.fps ?? '—'), h('td', {}, v.tech ? v.tech.duration_s.toFixed(1) + 's' : '—'), h('td', {}, v.tech?.bitrate_kbps ?? '—'), h('td', {}, v.tech?.loudness_lufs ?? '—'), h('td', {}, (v.settings.change_tags || []).join(', ') || '—'))))));
}

// ---- 4. A/B Testing ----
async function abTab(projects, proj) {
  const [exps, vids] = await Promise.all([api('/studio/experiments'), api('/videos')]);
  const detail = h('div');
  const showExp = async e => {
    const r = await api('/studio/experiments/' + e.id), allV = projects.flatMap(p => p.versions);
    detail.replaceChildren(h('div', { class: 'panel', style: 'margin-top:14px' }, h('h2', {}, r.experiment.name), h('div', { class: 'note' }, 'Hypothesis: ' + (r.experiment.hypothesis || '—') + ' · Changed: ' + (r.experiment.changed || '—')),
      h('table', {}, h('tr', {}, ['Version', 'Linked published video', 'Views', 'Views @7d', 'Views @24h', 'Engagement', 'Retention'].map(x => h('th', {}, x))), r.rows.map(row => { const v = allV.find(x => x.id === row.version_id); return h('tr', {}, h('td', {}, row.label, r.leader === row.version_id && ' 🔎 ahead'), h('td', {}, h('select', { class: 'inline', onchange: async ev => { await api('/studio/versions/' + row.version_id, 'PUT', { video_id: ev.target.value }); showExp(e); } }, h('option', { value: '' }, '— not published —'), vids.map(x => h('option', { value: x.id, selected: x.id === row.video_id }, x.title)))), h('td', { class: 'num' }, val(row.views)), h('td', { class: 'num' }, val(row.views_7d)), h('td', { class: 'num' }, val(row.views_24h)), h('td', { class: 'num' }, val(row.engagement, x => pct(x, 2))), h('td', { class: 'num' }, val(row.retention, x => x.toFixed(0) + '%'))); })),
      h('div', { class: 'banner info' }, r.verdict), h('div', { class: 'note' }, r.caution),
      field('Selected version (your decision)', h('select', { onchange: ev => api('/studio/experiments/' + e.id, 'PUT', { selected_version_id: +ev.target.value || null }).then(() => toast('Saved')) }, h('option', { value: '' }, '—'), r.rows.map(x => h('option', { value: x.version_id, selected: x.version_id === r.experiment.selected_version_id }, x.label)))), field('Notes and conclusions', h('textarea', { value: r.experiment.conclusion, onchange: ev => api('/studio/experiments/' + e.id, 'PUT', { conclusion: ev.target.value }).then(() => toast('Saved')) }))));
  };
  const allV = projects.flatMap(p => p.versions.map(v => ({ ...v, pname: p.name })));
  return h('div', {}, h('div', { class: 'banner info' }, 'A winner is only suggested when ≥2 versions are published, each has a 7-day snapshot with ≥300 views, and one leads by ≥25%. Even then it is an association from one video per version, not proof.'),
    h('div', { class: 'grid2' }, h('div', { class: 'panel' }, h('h2', {}, 'New experiment'), field('Name', inp('ex_n')), field('Hypothesis', h('textarea', { id: 'ex_h', style: 'min-height:56px' })), field('What was changed', inp('ex_c')), field('Testing date', inp('ex_d', new Date().toISOString().slice(0, 10), 'date')), field('Versions included (hold Ctrl/Cmd to multi-select)', h('select', { id: 'ex_v', multiple: true, style: 'min-height:110px' }, allV.map(v => h('option', { value: v.id }, `${v.pname} → ${v.label}`)))), h('p'), h('button', { class: 'btn pri', onclick: async () => { try { await api('/studio/experiments', 'POST', { name: $('#ex_n').value, project_id: proj?.id, hypothesis: $('#ex_h').value, changed: $('#ex_c').value, tested_at: $('#ex_d').value, version_ids: [...$('#ex_v').selectedOptions].map(o => +o.value) }); render(); } catch (e) { toast(e.message, true); } } }, 'Create experiment')),
      h('div', { class: 'panel' }, h('h2', {}, 'Experiments'), exps.length ? exps.map(e => h('p', {}, h('a', { href: '#', onclick: ev => { ev.preventDefault(); showExp(e); } }, e.name), h('span', { class: 'note' }, ` · ${e.version_ids.length} versions · ${e.tested_at || ''}`))) : h('div', { class: 'note' }, 'None yet.'))), detail);
}

// ---- 5. Quality Checklist ----
async function checkTab(projects, proj, ver) {
  if (!ver) return h('div', { class: 'note' }, 'Select a version.');
  const [items, v] = await Promise.all([api('/studio/checklist-items'), api('/studio/versions/' + ver.id)]);
  const done = items.filter(i => v.checklist[i]).length;
  return h('div', { class: 'grid2' }, h('div', { class: 'panel' }, h('h2', {}, `Checklist — ${ver.label}`), h('div', { class: 'bar' }, h('i', { style: `width:${(done / items.length) * 100}%` })), h('div', { class: 'note' }, `${done}/${items.length} approved by you`), h('div', { class: 'chk' }, items.map(i => h('label', {}, h('input', { type: 'checkbox', checked: !!v.checklist[i], onchange: async e => { await api(`/studio/versions/${ver.id}/checklist`, 'PUT', { item: i, checked: e.target.checked }); render(); } }), i))),
    h('div', { class: 'row' }, h('button', { class: 'btn pri', disabled: ver.approved, onclick: async () => { try { await api('/studio/versions/' + ver.id, 'PUT', { approved: 1 }); toast('Approved for publishing'); render(); } catch (e) { toast(e.message, true); } } }, ver.approved ? 'Approved ✔' : 'Approve version'), ver.approved && h('button', { class: 'btn', onclick: async () => { await api('/studio/versions/' + ver.id, 'PUT', { approved: 0 }); render(); } }, 'Revoke approval'))),
    h('div', { class: 'panel' }, player(ver), h('h3', {}, 'Automatic technical checks (measured)'), checksList(ver.tech), h('div', { class: 'note' }, 'These are measurements, not judgments. Items like “characters consistent” or “hook strong” are yours to decide.')));
}

// ---- 6. Experiment Library ----
let libQ = '';
async function libTab(projects) {
  const exps = await api('/studio/experiments'), q = libQ.toLowerCase();
  const fp = projects.filter(p => !q || (p.name + p.notes + p.versions.map(v => v.label + v.changes).join(' ')).toLowerCase().includes(q));
  return h('div', {}, h('div', { class: 'row' }, h('input', { placeholder: 'Search projects, versions, changes…', value: libQ, oninput: e => { libQ = e.target.value; clearTimeout(window._t2); window._t2 = setTimeout(render, 300); } })),
    h('div', { class: 'grid2', style: 'margin-top:12px' }, fp.map(p => { const ap = p.versions.find(v => v.approved), orig = p.versions.find(v => v.kind === 'original'); return h('div', { class: 'panel' }, h('h2', {}, p.name), h('div', { class: 'note' }, `${p.versions.length} versions · created ${p.created_at}`), ap ? h('div', {}, h('span', { class: 'pill s-Published' }, 'approved: ' + ap.label), h('div', { class: 'note' }, JSON.stringify(ap.settings.ratings || {}))) : h('div', { class: 'note' }, 'No approved version yet.'), h('div', { class: 'grid2' }, orig && h('div', {}, h('b', {}, 'Before: ' + orig.label), player(orig)), ap && ap !== orig && h('div', {}, h('b', {}, 'After: ' + ap.label), player(ap))), h('div', { class: 'row', style: 'margin-top:8px' }, h('button', { class: 'btn sm', onclick: () => { stProject = p.id; stTab = 'workspace'; render(); } }, 'Open'), h('button', { class: 'btn sm', onclick: async () => { await api(`/studio/projects/${p.id}/duplicate`, 'POST', {}); toast('Duplicated (settings reused, files shared read-only)'); render(); } }, 'Duplicate & reuse settings'))); }), !fp.length && h('div', { class: 'note' }, 'Nothing matches.')),
    h('h2', { style: 'margin-top:16px' }, 'Experiments'), h('div', { class: 'panel' }, h('table', {}, exps.filter(e => !q || (e.name + e.hypothesis + e.changed + e.conclusion).toLowerCase().includes(q)).map(e => h('tr', {}, h('td', {}, e.name), h('td', {}, e.changed || '—'), h('td', {}, e.tested_at || ''), h('td', {}, e.conclusion ? e.conclusion.slice(0, 80) : ''), h('td', {}, h('button', { class: 'btn sm', onclick: async () => { await api(`/studio/experiments/${e.id}/duplicate`, 'POST', {}); render(); } }, 'Duplicate'))))), !exps.length && h('div', { class: 'note' }, 'No experiments saved yet.')));
}

// ================= Editing Room =================
let erTime = 0, erCutStart = null, erOpen = null, erSub = 'edit';
const TOOLS = [
  ['cut', '✂️', 'Cut out a section', 'Remove part of the video'],
  ['speed', '⏩', 'Change speed', 'Speed up or slow down a part'],
  ['zoom', '🔍', 'Zoom in', 'Push in on the action'],
  ['color', '🎨', 'Color grade', 'Brightness, contrast, color'],
  ['text', '🔤', 'Add text', 'Headline or caption on screen'],
  ['sharpen', '✨', 'Sharpen', 'Crisper detail'],
  ['audio', '🔊', 'Sound', 'Volume and loudness'],
  ['fade', '🌗', 'Fade', 'Fade in / out'],
];
const OP_LABEL = { cut: 'Cut', speed: 'Speed', zoom: 'Zoom', color: 'Color', text: 'Text', sharpen: 'Sharpen', audio: 'Sound', fade: 'Fade' };
const fmtT = t => { t = Math.max(0, t || 0); return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(Math.floor(t % 60)).padStart(2, '0'); };

function uploadFile(f, projectId, label, onProgress, done) {
  const xhr = new XMLHttpRequest(); xhr.open('POST', `/api/studio/upload?project=${projectId}&name=${encodeURIComponent(f.name)}&label=${encodeURIComponent(label || '')}`);
  xhr.setRequestHeader('x-requested-with', 'dashboard'); xhr.upload.onprogress = ev => onProgress(Math.round((ev.loaded / ev.total) * 100));
  xhr.onload = () => { const r = JSON.parse(xhr.responseText || '{}'); r.ok ? done(r) : toast(r.error || 'Upload failed', true); onProgress(null); }; xhr.onerror = () => { toast('Upload failed', true); onProgress(null); }; xhr.send(f);
}

async function editorTab(projects, proj, ver) {
  if (!proj) return h('div', { class: 'banner info' }, 'Create a project first (+ Project, top right).');
  const ops = ver?.file_name ? await api(`/studio/versions/${ver.id}/ops`) : [];
  const dur = ver?.tech?.duration_s || 0;
  const root = h('div', { class: 'er' });
  const prog = h('div', { class: 'note' });

  // ---- left: upload + tools ----
  const drop = h('label', { class: 'er-drop' }, h('div', { class: 'er-ic' }, '⬆'), h('b', {}, 'Upload video to edit'), h('span', { class: 'note' }, 'MP4, MOV, WebM, MKV'), prog,
    h('input', { type: 'file', accept: '.mp4,.mov,.webm,.mkv,.m4v,video/*', style: 'display:none', onchange: e => { const f = e.target.files[0]; if (!f) return; prog.textContent = 'Uploading…'; uploadFile(f, proj.id, '', p => { prog.textContent = p == null ? '' : `Uploading… ${p}%`; }, r => { stVersion = r.id; erTime = 0; toast('Uploaded'); render(); }); } }));
  const toolForm = kind => {
    const t0 = Math.round(erTime * 10) / 10, t1 = Math.min(dur, Math.round((t0 + 2) * 10) / 10), whole = h('input', { type: 'checkbox', id: 'f_whole', checked: ['color', 'sharpen'].includes(kind) });
    const num = (id, label, v, min, max, step) => h('div', {}, h('label', {}, label, h('b', { id: id + '_v', style: 'float:right;color:var(--text)' }, v)), h('input', { type: 'range', id, min, max, step, value: v, oninput: e => { $('#' + id + '_v').textContent = e.target.value; } }));
    const range = [field('From (s)', inp('f_s', t0, 'number')), field('To (s)', inp('f_e', t1, 'number'))];
    const body = { cut: [...range, h('div', { class: 'note' }, 'This section is removed from the final video.')], speed: [...range, num('f_factor', 'Speed ×', 1.5, 0.5, 2, 0.1)], zoom: [...range, num('f_scale', 'Zoom ×', 1.3, 1.1, 2.5, 0.05), num('f_fx', 'Focus left–right %', 50, 0, 100, 1), num('f_fy', 'Focus up–down %', 40, 0, 100, 1)],
      color: [num('f_b', 'Brightness', 0, -0.3, 0.3, 0.01), num('f_c', 'Contrast', 1.1, 0.7, 1.5, 0.01), num('f_sa', 'Saturation', 1.15, 0, 2, 0.01), num('f_g', 'Gamma', 1, 0.7, 1.5, 0.01), h('label', { class: 'chk' }, whole, ' Whole video'), h('div', { id: 'f_rng' }, ...range)], text: [field('Text', inp('f_text', '', 'text', 'e.g. $8 MILLION')), field('Position', sel('f_pos', ['top', 'middle', 'bottom'], 'bottom')), num('f_size', 'Size', 6, 3, 12, 0.5), ...range],
      sharpen: [num('f_amt', 'Amount', 1, 0.3, 2, 0.1)], audio: [num('f_vol', 'Volume change (dB)', 0, -12, 12, 1), h('label', { class: 'chk' }, h('input', { type: 'checkbox', id: 'f_ln', checked: true }), ' Normalize loudness to −14 LUFS')], fade: [num('f_in', 'Fade in (s)', 0.3, 0, 2, 0.1), num('f_out', 'Fade out (s)', 0.5, 0, 2, 0.1)] }[kind];
    const get = id => $('#' + id)?.value;
    return h('div', { class: 'er-form' }, ...body, h('div', { class: 'row', style: 'margin-top:8px' }, h('button', { class: 'btn pri sm', onclick: async () => {
      const b = { kind }; if (['cut', 'speed', 'zoom', 'text'].includes(kind) || (['color'].includes(kind) && !$('#f_whole').checked)) { b.start_s = +get('f_s'); b.end_s = +get('f_e'); }
      b.params = { cut: {}, speed: { factor: +get('f_factor') }, zoom: { scale: +get('f_scale'), fx: get('f_fx') / 100, fy: get('f_fy') / 100 }, color: { brightness: +get('f_b'), contrast: +get('f_c'), saturation: +get('f_sa'), gamma: +get('f_g') }, text: { text: get('f_text'), pos: get('f_pos'), size: +get('f_size') }, sharpen: { amount: +get('f_amt') }, audio: { volume_db: +get('f_vol'), loudnorm: $('#f_ln')?.checked }, fade: { in: +get('f_in'), out: +get('f_out') } }[kind];
      try { await api(`/studio/versions/${ver.id}/ops`, 'POST', b); erOpen = null; render(); } catch (e) { toast(e.message, true); } } }, 'Add edit'), h('button', { class: 'btn sm', onclick: () => { erOpen = null; render(); } }, 'Close')));
  };
  const left = h('div', { class: 'er-left' }, h('div', { class: 'er-brand' }, h('b', {}, 'EDITING'), h('b', {}, 'ROOM')), drop,
    ver?.file_name ? TOOLS.map(([k, ic, t, d]) => h('div', {}, h('div', { class: 'er-tool' + (erOpen === k ? ' on' : ''), onclick: () => { erOpen = erOpen === k ? null : k; render(); } }, h('span', { class: 'er-ic' }, ic), h('div', { class: 'grow' }, h('b', {}, t), h('div', { class: 'note' }, d)), h('span', {}, erOpen === k ? '⌄' : '›')), erOpen === k && toolForm(k)))
      : h('div', { class: 'note', style: 'padding:10px' }, 'Upload a video (or pick one under "My videos") to start editing.'));

  // ---- center: preview ----
  const vFinal = ver?.file_name ? h('video', { src: vurl(ver), preload: 'auto', playsinline: true }) : null, vIn = ver?.file_name ? h('video', { src: vurl(ver), muted: true, preload: 'auto', playsinline: true }) : null;
  const overlay = h('div', { class: 'er-text' }), frameF = h('div', { class: 'er-frame' }, vFinal, overlay, h('span', { class: 'er-tag' }, 'FINAL')), frameI = h('div', { class: 'er-frame' }, vIn, h('span', { class: 'er-tag' }, 'INPUT'));
  const apply = () => {
    if (!vFinal) return; const t = vFinal.currentTime; erTime = t;
    let filt = [], tr = '', origin = '50% 50%', rate = 1, txt = null;
    for (const o of ops) { const on = o.start_s == null || (t >= o.start_s && t <= o.end_s), p = o.params;
      if (!on) continue;
      if (o.kind === 'color') filt.push(`brightness(${1 + (p.brightness ?? 0)}) contrast(${p.contrast ?? 1}) saturate(${p.saturation ?? 1})`);
      if (o.kind === 'zoom') { tr = `scale(${p.scale})`; origin = `${(p.fx ?? 0.5) * 100}% ${(p.fy ?? 0.5) * 100}%`; }
      if (o.kind === 'speed') rate = p.factor;
      if (o.kind === 'text') txt = o;
      if (o.kind === 'cut' && !vFinal.paused) { vFinal.currentTime = o.end_s + 0.01; }
    }
    vFinal.style.filter = filt.join(' '); vFinal.style.transform = tr; vFinal.style.transformOrigin = origin; if (vFinal.playbackRate !== rate) vFinal.playbackRate = rate;
    if (txt) { overlay.textContent = txt.params.text; overlay.style.display = 'block'; overlay.style.top = { top: '12%', middle: '45%', bottom: '78%' }[txt.params.pos] || '78%'; overlay.style.fontSize = `calc(var(--erh) * ${(txt.params.size || 6) / 100})`; } else overlay.style.display = 'none';
    if (vIn && Math.abs(vIn.currentTime - t) > 0.25) vIn.currentTime = t;
    ph.style.left = (dur ? (t / dur) * 100 : 0) + '%'; clock.textContent = `${fmtT(t)} / ${fmtT(dur)}`;
  };
  // ---- bottom: transport + timeline ----
  const clock = h('span', { class: 'note' }, `${fmtT(0)} / ${fmtT(dur)}`), ph = h('div', { class: 'er-ph' }, h('span', {}));
  const play = h('button', { class: 'er-ctl', onclick: () => { if (!vFinal) return; if (vFinal.paused) { vFinal.play(); vIn.play(); play.textContent = '❚❚'; } else { vFinal.pause(); vIn.pause(); play.textContent = '▶'; } } }, '▶');
  const cutBtn = h('button', { class: 'er-cut', onclick: async () => { if (!ver?.file_name) return; if (erCutStart == null) { erCutStart = Math.round(erTime * 10) / 10; cutBtn.textContent = `✂ Cut to here (from ${fmtT(erCutStart)})`; toast('Move the playhead to where the cut should end, then press again.'); } else { const a = erCutStart, b = Math.round(erTime * 10) / 10; erCutStart = null; if (b <= a) return toast('End must be after start.', true); await api(`/studio/versions/${ver.id}/ops`, 'POST', { kind: 'cut', start_s: a, end_s: b, params: {} }); render(); } } }, erCutStart == null ? '✂ Cut here' : `✂ Cut to here (from ${fmtT(erCutStart)})`);
  const kinds = [...new Set(ops.map(o => o.kind))], lanes = ['cut', 'speed', 'zoom', 'text', 'color', 'sharpen', 'audio', 'fade'].filter(k => kinds.includes(k));
  const bar = o => { const a = o.start_s ?? 0, b = o.end_s ?? dur; return h('div', { class: 'er-bar k-' + o.kind, style: `left:${(a / dur) * 100}%;width:${((b - a) / dur) * 100}%`, title: 'Click to remove', onclick: async e => { e.stopPropagation(); if (await confirmDlg('Remove this edit?', `${OP_LABEL[o.kind]}${o.start_s != null ? ` ${fmtT(o.start_s)}–${fmtT(o.end_s)}` : ' (whole video)'}`, 'Remove')) { await api('/studio/ops/' + o.id, 'DELETE'); render(); } } }, OP_LABEL[o.kind] + (o.kind === 'text' ? ': ' + o.params.text : '')); };
  const tl = h('div', { class: 'er-tl', onclick: e => { if (!vFinal) return; const r = e.currentTarget.getBoundingClientRect(); const t = ((e.clientX - r.left) / r.width) * dur; vFinal.currentTime = Math.max(0, Math.min(dur, t)); apply(); } },
    h('div', { class: 'er-ruler' }, ...Array.from({ length: Math.floor(dur / 5) + 1 }, (_, i) => h('span', { style: `left:${((i * 5) / dur) * 100}%` }, fmtT(i * 5)))),
    h('div', { class: 'er-strip', style: ver?.file_name ? `background-image:url(/api/studio/versions/${ver.id}/strip)` : '' }), ...lanes.map(k => h('div', { class: 'er-lane' }, ops.filter(o => o.kind === k).map(bar))), ph);
  if (vFinal) { vFinal.addEventListener('timeupdate', apply); vFinal.addEventListener('seeked', apply); vFinal.addEventListener('ended', () => { play.textContent = '▶'; }); vFinal.addEventListener('loadedmetadata', () => { vFinal.currentTime = Math.min(erTime, dur - 0.1); apply(); }); const loop = () => { if (!document.body.contains(vFinal)) return; if (!vFinal.paused) apply(); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }

  // ---- top bar ----
  const exp = h('div', { id: 'er_prog', class: 'note' });
  const poll = async () => { const el = $('#er_prog'); if (!el || !ver) return; const l = (await api('/studio/exports')).filter(e => e.version_id === ver.id && JSON.parse(e.settings).kind === 'edits'); const e0 = l[0]; if (!e0) return; if (e0.status === 'running') { el.textContent = `Rendering… ${Math.round(e0.progress * 100)}%`; setTimeout(poll, 1200); } else if (e0.status === 'done' && !e0._seen) { el.textContent = ''; } else if (e0.status === 'failed') { el.textContent = 'Render failed: ' + e0.error; el.className = 'bad'; } };
  const hist = h('div', { class: 'er-pop', style: 'display:none' }, ops.length ? ops.map(o => h('div', { class: 'row sb' }, h('span', {}, `${OP_LABEL[o.kind]}${o.start_s != null ? ` ${fmtT(o.start_s)}–${fmtT(o.end_s)}` : ''}`), h('button', { class: 'btn sm', onclick: async () => { await api('/studio/ops/' + o.id, 'DELETE'); render(); } }, '✕'))) : h('div', { class: 'note' }, 'No edits yet'));
  const top = h('div', { class: 'row sb er-top' }, h('div', { class: 'er-tabs' }, [['edit', 'Edit'], ['videos', 'My videos'], ['how', 'How it works']].map(([k, l]) => h('button', { class: k === erSub ? 'on' : '', onclick: () => { erSub = k; render(); } }, l))),
    h('div', { class: 'row', style: 'position:relative' }, exp, h('button', { class: 'er-pill', onclick: () => { hist.style.display = hist.style.display === 'none' ? 'block' : 'none'; } }, `🕘 ${ops.length} edit${ops.length === 1 ? '' : 's'} ▾`), hist,
      h('button', { class: 'er-export', disabled: !ops.length, title: ops.length ? 'Render these edits into a NEW version (original untouched)' : 'Add an edit first', onclick: async () => { try { await api(`/studio/versions/${ver.id}/render-edits`, 'POST', {}); toast('Rendering a new version — original stays untouched.'); poll(); } catch (e) { toast(e.message, true); } } }, '⬇ Export')));

  let center;
  if (erSub === 'videos') center = h('div', { class: 'vgrid' }, proj.versions.map(v => h('div', { class: 'er-vcard', onclick: () => { stVersion = v.id; erSub = 'edit'; erTime = 0; render(); } }, v.file_name ? h('video', { src: vurl(v), muted: true, preload: 'metadata' }) : h('div', { class: 'note' }, 'link only'), h('b', {}, v.label), h('div', { class: 'note' }, v.kind + (v.tech ? ` · ${v.tech.duration_s.toFixed(0)}s` : '')))));
  else if (erSub === 'how') center = h('div', { class: 'er-how' }, h('h2', {}, 'How the editing room works'), h('ol', {}, h('li', {}, 'Upload a video (or pick one in “My videos”).'), h('li', {}, 'Pick a tool on the left and add edits. Each shows on the timeline.'), h('li', {}, 'The preview applies them live (an approximation). Press ▶ to watch.'), h('li', {}, '“Cut here”: press once to mark the start, move the playhead, press again to remove that section.'), h('li', {}, 'Press Export. A NEW version is rendered with ffmpeg — your original is never changed.')), h('div', { class: 'banner info' }, 'These are real, deterministic edits (cut, speed, zoom, color, text, sharpen, sound, fade). AI scene-changing tools such as swapping people, relighting or changing the camera angle are not part of this editor.'));
  else center = ver?.file_name ? h('div', {}, h('div', { class: 'er-stage' }, frameI, frameF), h('div', { class: 'er-bar2' }, play, clock, h('div', { class: 'grow' }), cutBtn, h('div', { class: 'grow' }), h('span', { class: 'note' }, 'Preview is approximate; Export renders the real result.')), tl, ops.length ? '' : h('div', { class: 'note', style: 'text-align:center;margin-top:10px' }, 'Pick a tool on the left to add your first edit.'))
    : h('div', { class: 'er-empty' }, h('div', { class: 'note' }, 'No video selected. Upload one on the left.'));
  root.append(left, h('div', { class: 'er-main' }, top, center));
  setTimeout(() => { const fr = $('.er-frame'); if (fr) root.style.setProperty('--erh', fr.clientHeight + 'px'); poll(); }, 50);
  return root;
}
