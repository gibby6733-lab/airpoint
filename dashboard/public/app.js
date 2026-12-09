'use strict';
// ---------- helpers ----------
const $ = (s, r = document) => r.querySelector(s);
function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value') e.value = v; else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(9)) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c));
  return e;
}
async function api(path, method = 'GET', body, headers = {}) {
  const r = await fetch('/api' + path, { method, headers: { 'x-requested-with': 'dashboard', ...(body ? { 'content-type': 'application/json' } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && path !== '/login') { location.reload(); }
  if (!r.ok) throw new Error(j.error || 'HTTP ' + r.status);
  return j;
}
function toast(msg, bad) { const t = h('div', { class: 't' + (bad ? ' bad' : '') }, msg); $('#toast').append(t); setTimeout(() => t.remove(), bad ? 9000 : 3500); }
const n0 = x => (x == null ? '—' : Math.round(x).toLocaleString());
const pct = (x, d = 1) => (x == null ? '—' : (x * 100).toFixed(d) + '%');
const dt = s => (s ? s.slice(0, 16).replace('T', ' ') : '—');
const unavailable = h('span', { class: 'note', title: 'This metric is not provided by the connected source' }, 'unavailable');
const val = (x, f = n0) => (x == null ? unavailable.cloneNode(true) : f(x));
function modal(content) { const m = $('#modal'); m.replaceChildren(h('div', { class: 'dlg', onclick: e => e.stopPropagation() }, content)); m.onclick = closeModal; }
function closeModal() { $('#modal').replaceChildren(); }
function confirmDlg(title, text, okLabel) { return new Promise(ok => { modal([h('h2', {}, title), h('p', {}, text), h('div', { class: 'row' }, h('button', { class: 'btn pri', onclick: () => { closeModal(); ok(true); } }, okLabel || 'Confirm'), h('button', { class: 'btn', onclick: () => { closeModal(); ok(false); } }, 'Cancel'))]); }); }
const card = (k, v, s) => h('div', { class: 'card' }, h('div', { class: 'k' }, k), h('div', { class: 'v' }, v), s && h('div', { class: 's' }, s));
const field = (label, input) => h('div', {}, h('label', {}, label), input);
const inp = (id, v = '', type = 'text', ph = '') => h('input', { id, type, value: v, placeholder: ph });
const sel = (id, opts, v) => { const s = h('select', { id }, opts.map(o => h('option', { value: Array.isArray(o) ? o[0] : o }, Array.isArray(o) ? o[1] : o))); s.value = v ?? (Array.isArray(opts[0]) ? opts[0][0] : opts[0]); return s; };
const STATUSES = ['Idea', 'Script Needed', 'In Production', 'Editing', 'Ready to Publish', 'Scheduled', 'Published', 'Analyzing'];
const spill = s => h('span', { class: 'pill s-' + (s || '').split(' ')[0] }, s);

// ---------- AI button (manual-only) ----------
async function claudeButton(button, label, body, onResult) {
  const ok = await confirmDlg('Run Claude?', `"${label}" will make ONE call to the Claude API and use credits. It only runs because you pressed this button.`, 'Yes, run it once');
  if (!ok) return;
  toast('Calling Claude…');
  try { const r = await api('/claude/' + button, 'POST', { ...body, confirm: true }, { 'x-manual-click': button }); toast(`Done — ${r.usage.inT} in / ${r.usage.outT} out tokens (≈$${r.usage.cost.toFixed(4)})`); onResult(r); }
  catch (e) { toast(e.message, true); }
}
const aiBtn = (button, label, bodyFn, onResult) => h('button', { class: 'btn ai', onclick: () => { let b; try { b = bodyFn(); } catch (e) { if (e) throw e; return; } claudeButton(button, label, b, onResult); } }, '✦ ' + label);

// ---------- charts (plain SVG) ----------
function lineChart(data, key, { w = 560, hgt = 180, fmt = n0, label = '' } = {}) {
  const pts = data.filter(d => d[key] != null); if (pts.length < 2) return h('div', { class: 'note' }, label + ': needs at least 2 data points.');
  const xs = pts.map(d => Date.parse(d.date || d.taken_at)), ys = pts.map(d => d[key]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y1 = Math.max(...ys) * 1.1 || 1, P = 34;
  const X = x => P + ((x - x0) / (x1 - x0 || 1)) * (w - P - 8), Y = y => hgt - 20 - (y / y1) * (hgt - 30);
  const path = pts.map((d, i) => `${i ? 'L' : 'M'}${X(xs[i]).toFixed(1)},${Y(ys[i]).toFixed(1)}`).join('');
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', `0 0 ${w} ${hgt}`); s.style.width = '100%';
  s.innerHTML = `<path class="ln" d="${path}" fill="none" stroke-width="2"/>${pts.map((d, i) => `<circle cx="${X(xs[i])}" cy="${Y(ys[i])}" r="3" class="pt"><title>${(d.date || d.taken_at).slice(0, 10)}: ${fmt(ys[i])}</title></circle>`).join('')}<text x="2" y="12">${fmt(y1)}</text><text x="2" y="${hgt - 22}">0</text><text x="${P}" y="${hgt - 4}">${new Date(x0).toISOString().slice(5, 10)}</text><text x="${w - 40}" y="${hgt - 4}">${new Date(x1).toISOString().slice(5, 10)}</text>`;
  return h('div', {}, h('h3', {}, label), s);
}
function barChart(rows, { w = 560, hgt = 180, label = '', val: vk = 'avg_views' } = {}) {
  if (!rows?.length) return h('div', {}, h('h3', {}, label), h('div', { class: 'note' }, 'Not enough data yet.'));
  const max = Math.max(...rows.map(r => r[vk])) || 1, bw = (w - 20) / rows.length;
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', `0 0 ${w} ${hgt}`); s.style.width = '100%';
  s.innerHTML = rows.map((r, i) => { const bh = (r[vk] / max) * (hgt - 44); return `<rect x="${10 + i * bw + 3}" y="${hgt - 24 - bh}" width="${bw - 6}" height="${bh}" rx="3" class="bx"><title>${r.label}: ${n0(r[vk])} (n=${r.n})</title></rect><text x="${10 + i * bw + bw / 2}" y="${hgt - 10}" text-anchor="middle">${r.label}</text><text x="${10 + i * bw + bw / 2}" y="${hgt - 28 - bh}" text-anchor="middle">${n0(r[vk])}·n${r.n}</text>`; }).join('');
  return h('div', {}, h('h3', {}, label), s);
}

// ---------- shell / routing ----------
const NAV = [['home', '🏠  Home'], ['videos', '🎬  Videos'], ['publish', '🚀  Publish'], ['insights', '📈  Insights'], ['create', '✏️  Create'], ['settings', '⚙️  Settings']];
const VIEWS = {}, SUB = {};
let current = 'home';
function go(v) { current = v; location.hash = v; render(); }
async function render() {
  const main = $('main'); if (!main) return;
  document.querySelectorAll('nav button[data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === current));
  main.replaceChildren(h('div', { class: 'note' }, 'Loading…'));
  try { main.replaceChildren(await VIEWS[current]()); } catch (e) { main.replaceChildren(h('div', { class: 'banner' }, 'Error: ' + e.message)); }
}
function setTheme(t) { if (t) document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme; try { localStorage.setItem('theme', t); } catch {} }
try { const t = localStorage.getItem('theme'); document.documentElement.dataset.theme = t === null ? 'redwhite' : t; if (t === '') delete document.documentElement.dataset.theme; } catch { document.documentElement.dataset.theme = 'redwhite'; }
async function boot() {
  const st = await fetch('/api/state').then(r => r.json());
  if (!st.authed) return authScreen(st.users === 0);
  $('#app').replaceChildren(h('div', { class: 'shell' }, h('nav', {}, h('div', { class: 'brand' }, 'Shorts ', h('b', {}, 'Command Center')), NAV.map(([k, l], i) => [h('button', { 'data-v': k, onclick: () => go(k) }, l)]), h('div', { class: 'sep' }), h('div', { class: 'note', style: 'padding:4px 12px' }, 'Look: ', h('select', { class: 'inline', onchange: e => setTheme(e.target.value) }, [['redwhite', 'White & red'], ['', 'Violet (dark)'], ['clean', 'Clean light'], ['ocean', 'Ocean'], ['forest', 'Forest'], ['warm', 'Warm light']].map(([v, l]) => h('option', { value: v, selected: v === (document.documentElement.dataset.theme || '') }, l)))), h('button', { onclick: async () => { await api('/logout', 'POST', {}); location.reload(); } }, 'Log out')), h('main')));
  current = VIEWS[location.hash.slice(1)] ? location.hash.slice(1) : 'home'; render();
}
function authScreen(first) {
  const f = h('form', { class: 'dlg', style: 'margin:12vh auto', onsubmit: async e => { e.preventDefault(); try { await api(first ? '/setup' : '/login', 'POST', { username: $('#u').value, password: $('#p').value }); location.reload(); } catch (x) { toast(x.message, true); } } },
    h('h1', {}, 'Shorts Command Center'), h('p', { class: 'note' }, first ? 'First run: create your login (password 10+ characters).' : 'Log in'), field('Username', inp('u')), field('Password', inp('p', '', 'password')), h('p'), h('button', { class: 'btn pri' }, first ? 'Create account' : 'Log in'));
  $('#app').replaceChildren(f);
}


// ---------- simple page groups (each = a title, one-line purpose, and a few tabs) ----------
const tabState = {};
function group(key, title, purpose, tabs) {
  return async () => {
    const cur = tabState[key] && tabs.find(t => t[0] === tabState[key]) ? tabState[key] : tabs[0][0];
    const body = await SUB[cur]();
    return h('div', { class: 'sub' }, h('h1', {}, title), h('div', { class: 'note', style: 'margin-bottom:6px' }, purpose),
      tabs.length > 1 && h('div', { class: 'tabs' }, tabs.map(([k, l]) => h('button', { class: k === cur ? 'on' : '', onclick: () => { tabState[key] = k; render(); } }, l))), body);
  };
}
VIEWS.home = group('home', 'Home', 'Your channel at a glance.', [['overview', 'Overview']]);
VIEWS.videos = group('videos', 'Videos', 'Every Short you’ve planned, made or posted.', [['library', 'List'], ['calendar', 'Calendar']]);
VIEWS.insights = group('insights', 'Insights', 'What’s working, and what to make next.', [['winning', 'Winners & ideas'], ['analytics', 'Charts & patterns'], ['reports', 'AI reports']]);
VIEWS.create = group('create', 'Create', 'Write scripts and polish videos before you publish.', [['scripts', 'Write a script'], ['studio', 'Studio Lab']]);

// ---------- Overview ----------
let ovRange = '30d', ovCustom = {};
SUB.overview = async () => {
  const q = `range=${ovRange}` + (ovRange === 'custom' ? `&from=${ovCustom.from || ''}&to=${ovCustom.to || ''}` : '');
  const [o, c, set] = await Promise.all([api('/overview?' + q), api('/charts?' + q), api('/settings')]);
  const S = set.settings, needsSetup = !S.buffer_token && !S.youtube_api_key;
  const rng = h('select', { class: 'inline', onchange: e => { ovRange = e.target.value; render(); } }, [['7d', 'Last 7 days'], ['30d', 'Last 30 days'], ['90d', 'Last 90 days'], ['all', 'All time'], ['custom', 'Pick dates…']].map(([v, l]) => h('option', { value: v, selected: v === ovRange }, l)));
  const step = (done, text, btn) => h('div', { class: 'row', style: 'padding:6px 0' }, h('span', { class: done ? 'ok' : 'note' }, done ? '✓' : '○'), h('span', { class: 'grow' }, text), !done && btn);
  return h('div', {},
    needsSetup && h('div', { class: 'panel', style: 'margin-bottom:14px' }, h('h2', {}, 'Get started'), step(false, '1. Connect Buffer or YouTube so your numbers load', h('button', { class: 'btn pri sm', onclick: () => go('settings') }, 'Open Settings')), step(o.published > 0, '2. Press “Refresh data” to pull your videos', null), step(false, '3. Look at Insights to see what’s working', h('button', { class: 'btn sm', onclick: () => go('insights') }, 'Insights'))),
    h('div', { class: 'row sb' }, h('div', { class: 'row' }, rng, ovRange === 'custom' && [h('input', { type: 'date', class: 'inline', value: ovCustom.from || '', onchange: e => { ovCustom.from = e.target.value; render(); } }), h('input', { type: 'date', class: 'inline', value: ovCustom.to || '', onchange: e => { ovCustom.to = e.target.value; render(); } })]), h('div', { class: 'row' }, h('span', { class: 'note' }, 'Last updated: ' + (o.sync.buffer_ok || o.sync.youtube_ok || 'never')), h('button', { class: 'btn pri', onclick: async e => { e.target.disabled = true; e.target.textContent = 'Refreshing…'; const r = await api('/sync/all', 'POST', {}); for (const k of ['buffer', 'youtube']) toast(`${k}: ${r[k].ok ? 'updated ' + r[k].count : r[k].error}`, !r[k].ok); render(); } }, 'Refresh data'))),
    h('div', { class: 'cards' }, card('Videos posted', o.published), card('Scheduled', o.scheduled), card('Views', n0(o.views)), card('Likes', n0(o.likes)), card('Avg views per video', n0(o.avg_views)), card('Engagement', pct(o.engagement_rate, 1), 'likes + comments ÷ views')),
    h('div', { class: 'grid2' },
      h('div', { class: 'panel' }, lineChart(c.timeline, 'views', { label: 'Views by post date' })),
      h('div', { class: 'panel' }, h('h2', {}, 'Worth a look'), o.best ? h('p', {}, '🏆 Top: ', h('b', {}, o.best.title), ` (${n0(o.best.views)} views)`) : h('div', { class: 'note' }, 'No numbers yet.'), o.alerts.slice(0, 3).map(a => h('p', {}, a.type === 'below' ? '⚠ ' : '⬆ ', h('b', {}, a.title), ' — ', a.text)), o.alerts.length > 3 && h('a', { href: '#', onclick: e => { e.preventDefault(); go('insights'); } }, 'See all in Insights'), h('div', { class: 'note', style: 'margin-top:8px' }, 'Everything on this page is calculated from your saved data — no AI is used.'))));
};
function syncBar(s) {
  const bar = h('div', { class: 'panel row sb', style: 'margin:12px 0' }, h('div', { class: 'note' }, `Buffer last OK sync: ${s.buffer_ok || 'never'} · YouTube last OK sync: ${s.youtube_ok || 'never'}`, s.buffer && !s.buffer.ok ? h('span', { class: 'bad' }, ' · Buffer: ' + s.buffer.message) : '', s.youtube && !s.youtube.ok ? h('span', { class: 'bad' }, ' · YouTube: ' + s.youtube.message) : ''),
    h('button', { class: 'btn pri', onclick: async e => { e.target.disabled = true; e.target.textContent = 'Syncing…'; const r = await api('/sync/all', 'POST', {}); for (const k of ['buffer', 'youtube']) toast(`${k}: ${r[k].ok ? 'synced ' + r[k].count + ' (' + (r[k].analytics || 'ok') + ')' : r[k].error}`, !r[k].ok); render(); } }, 'Sync Now'));
  return bar;
}

// ---------- Video Library ----------
let libFilter = '', libSearch = '', libSel = new Set();
SUB.library = async () => {
  const vids = await api('/videos');
  const rows = vids.filter(v => (!libFilter || v.status === libFilter) && (!libSearch || (v.title + v.hashtags + v.category).toLowerCase().includes(libSearch.toLowerCase())));
  return h('div', {}, h('div', { class: 'row sb' }, h('h1', {}, 'Video Library'), h('div', { class: 'row' }, h('input', { class: 'inline', placeholder: 'Search…', value: libSearch, oninput: e => { libSearch = e.target.value; clearTimeout(window._t); window._t = setTimeout(render, 300); } }), h('select', { class: 'inline', onchange: e => { libFilter = e.target.value; render(); } }, h('option', { value: '' }, 'All statuses'), STATUSES.map(s => h('option', { value: s, selected: s === libFilter }, s))), h('button', { class: 'btn', disabled: libSel.size < 2, onclick: () => showCompare([...libSel]) }, `Compare (${libSel.size})`), h('button', { class: 'btn pri', onclick: () => editVideo() }, '+ Add video'))),
    h('div', { class: 'panel', style: 'margin-top:12px;overflow:auto' }, h('table', {}, h('thead', {}, h('tr', {}, ['', '', 'Title', 'Status', 'Published', 'Views', 'Likes', 'Comments', ''].map(x => h('th', {}, x)))),
      h('tbody', {}, rows.map(v => h('tr', {}, h('td', {}, h('input', { type: 'checkbox', checked: libSel.has(v.id), onchange: e => { e.target.checked ? libSel.add(v.id) : libSel.delete(v.id); render(); } })), h('td', {}, v.thumbnail ? h('img', { class: 'thumb', src: v.thumbnail, loading: 'lazy' }) : ''),
        h('td', {}, h('a', { href: '#', onclick: e => { e.preventDefault(); editVideo(v); } }, v.title), h('div', { class: 'note' }, [v.category, v.length_sec ? Math.round(v.length_sec) + 's' : ''].filter(Boolean).join(' · '))),
        h('td', {}, h('select', { class: 'inline', onchange: async e => { await api('/videos/' + v.id, 'PUT', { status: e.target.value }); toast('Status updated'); } }, STATUSES.map(s => h('option', { selected: s === v.status }, s)))), h('td', {}, dt(v.published_at || v.publish_at)), h('td', { class: 'num' }, val(v.metrics?.views)), h('td', { class: 'num' }, val(v.metrics?.likes)), h('td', { class: 'num' }, val(v.metrics?.comments)),
        h('td', {}, h('button', { class: 'btn sm', title: 'Favorite', onclick: async () => { await api('/videos/' + v.id, 'PUT', { favorite: v.favorite ? 0 : 1 }); render(); } }, v.favorite ? '★' : '☆'), ' ', h('button', { class: 'btn sm dng', onclick: async () => { if (await confirmDlg('Delete video?', `"${v.title}" and its stored snapshots will be removed from the dashboard.`, 'Delete')) { await api('/videos/' + v.id, 'DELETE'); render(); } } }, '✕')))))),
      !rows.length && h('div', { class: 'note', style: 'padding:12px' }, 'No videos match.')),
    h('div', { class: 'note' }, 'Publishing history: ', h('a', { href: '#', onclick: e => { e.preventDefault(); showHistory(); } }, 'view everything that has gone out')));
};
async function showHistory() { const hist = await api('/history'); modal([h('h2', {}, 'Publishing history'), h('table', {}, hist.published.map(p => h('tr', {}, h('td', {}, dt(p.published_at)), h('td', {}, p.video_url ? h('a', { href: p.video_url, target: '_blank', rel: 'noopener' }, p.title) : p.title)))), h('h3', {}, 'Send-to-Buffer attempts'), hist.attempts.length ? h('table', {}, hist.attempts.map(a => h('tr', {}, h('td', {}, a.ts), h('td', { class: a.ok ? 'ok' : 'bad' }, a.ok ? 'OK' : 'FAILED'), h('td', {}, a.message)))) : h('div', { class: 'note' }, 'None yet.')]); }
function editVideo(v = {}) {
  const f = (k, label, t = 'text') => field(label, k === 'description' || k === 'script' || k === 'notes' ? h('textarea', { id: 'f_' + k, value: v[k] || '' }) : inp('f_' + k, v[k] ?? '', t));
  modal([h('h2', {}, v.id ? 'Edit video' : 'Add video'), h('div', { class: 'grid2' }, h('div', {}, f('title', 'Title'), field('Status', sel('f_status', STATUSES, v.status || 'Idea')), f('video_url', 'Video URL (published)'), f('source_link', 'Video file / source link'), f('thumbnail', 'Thumbnail URL'), f('platform', 'Platform'), f('length_sec', 'Length (seconds)', 'number'), f('publish_at', 'Scheduled for (YYYY-MM-DD HH:MM)'), f('published_at', 'Published at (YYYY-MM-DD HH:MM, UTC)')),
    h('div', {}, f('category', 'Category / topic'), f('hook', 'Opening hook (first line)'), f('animation_style', 'Animation style'), f('story_format', 'Story format'), f('hashtags', 'Hashtags'), f('description', 'Description'), f('script', 'Script'), f('notes', 'Notes'))),
  v.id && h('p', { class: 'note' }, 'Add a manual metrics snapshot: ', inp('s_views', '', 'number', 'views'), inp('s_likes', '', 'number', 'likes')),
  h('div', { class: 'row' }, h('button', { class: 'btn pri', onclick: async () => { const b = {}; for (const k of ['title', 'video_url', 'source_link', 'thumbnail', 'platform', 'length_sec', 'publish_at', 'published_at', 'category', 'hook', 'animation_style', 'story_format', 'hashtags', 'description', 'script', 'notes']) b[k] = $('#f_' + k).value; b.status = $('#f_status').value; try { if (v.id) { await api('/videos/' + v.id, 'PUT', b); if ($('#s_views').value) await api('/snapshots', 'POST', { video_id: v.id, views: +$('#s_views').value, likes: $('#s_likes').value ? +$('#s_likes').value : null }); } else await api('/videos', 'POST', b); closeModal(); render(); } catch (e) { toast(e.message, true); } } }, 'Save'), h('button', { class: 'btn', onclick: closeModal }, 'Cancel'))]);
}
async function showCompare(ids) {
  const rows = await api('/compare?ids=' + ids.join(','));
  const T = (l, f) => h('tr', {}, h('th', {}, l), rows.map(r => h('td', {}, f(r))));
  modal([h('h2', {}, 'Side-by-side comparison'), h('table', {}, h('tr', {}, h('th'), rows.map(r => h('th', {}, r.title))), T('Views', r => val(r.views)), T('Likes', r => val(r.likes)), T('Comments', r => val(r.comments)), T('Shares', r => val(r.shares)), T('Engagement', r => val(r.engagement, x => pct(x, 2))), T('Avg view duration (s)', r => val(r.avg_view_duration, x => x.toFixed(1))), T('Retention %', r => val(r.retention, x => x.toFixed(0) + '%')), T('Subscribers gained', r => val(r.subs_gained)), T('Length (s)', r => val(r.length_sec, x => x.toFixed(0))),
    ...['24h', '48h', '7d', '30d'].map(k => T('Views @' + k, r => r.milestones[k] ? `${n0(r.milestones[k].views)} (snapshot at ${r.milestones[k].actual_age_h}h)` : h('span', { class: 'note' }, 'no snapshot near this age')))),
  h('div', { class: 'grid2' }, rows.map(r => lineChart(r.growth.map(g => ({ ...g, date: g.taken_at })), 'views', { label: 'Growth: ' + r.title.slice(0, 30), w: 340, hgt: 150 }))), h('button', { class: 'btn', onclick: closeModal }, 'Close')]);
}

// ---------- Calendar ----------
let calMonth = new Date(); calMonth.setDate(1);
SUB.calendar = async () => {
  const vids = await api('/videos'), y = calMonth.getFullYear(), mo = calMonth.getMonth(), first = new Date(y, mo, 1), days = new Date(y, mo + 1, 0).getDate();
  const bucket = v => v.status === 'Published' || v.published_at ? 'Published' : v.status === 'Scheduled' ? 'Scheduled' : v.status === 'Ready to Publish' ? 'Ready' : 'Draft';
  const byDay = {}; for (const v of vids) { const d = (v.published_at || v.publish_at || '').slice(0, 10); if (d) (byDay[d] ||= []).push(v); }
  const cells = []; for (let i = 0; i < (first.getDay() + 6) % 7; i++) cells.push(h('div'));
  for (let d = 1; d <= days; d++) {
    const key = `${y}-${String(mo + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push(h('div', { class: 'd', ondragover: e => { e.preventDefault(); e.currentTarget.classList.add('over'); }, ondragleave: e => e.currentTarget.classList.remove('over'), ondrop: async e => { e.preventDefault(); const v = vids.find(x => x.id === +e.dataTransfer.getData('id')); if (!v || v.published_at) return toast('Published videos cannot be rescheduled.', true); await api('/videos/' + v.id, 'PUT', { publish_at: key + ' ' + ((v.publish_at || '').slice(11, 16) || '18:00') }); toast(v.buffer_post_id ? 'Date changed in the dashboard only — Buffer rescheduling is not wired (API capability unverified). Update it in Buffer too.' : 'Rescheduled in dashboard'); render(); } },
      h('div', {}, d), (byDay[key] || []).map(v => h('span', { class: 'e st-' + bucket(v), draggable: !v.published_at, ondragstart: e => e.dataTransfer.setData('id', v.id), onclick: () => showVideo(v), title: v.title }, v.title))));
  }
  return h('div', {}, h('div', { class: 'row sb' }, h('h1', {}, 'Content Calendar'), h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => { calMonth.setMonth(mo - 1); render(); } }, '◀'), h('b', {}, first.toLocaleString('en', { month: 'long', year: 'numeric' })), h('button', { class: 'btn', onclick: () => { calMonth.setMonth(mo + 1); render(); } }, '▶'))),
    h('div', { class: 'note' }, 'Colors: gray draft · amber ready · purple scheduled · green published. Drag a scheduled/draft entry to move its date (dashboard only).'), h('div', { class: 'cal', style: 'margin-top:10px' }, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => h('div', { class: 'h' }, d)), cells));
};
function showVideo(v) { modal([h('h2', {}, v.title), spill(v.status), h('p', {}, 'Date: ', dt(v.published_at || v.publish_at)), h('div', { class: 'cards' }, card('Views', val(v.metrics?.views)), card('Likes', val(v.metrics?.likes)), card('Comments', val(v.metrics?.comments)), card('Retention', val(v.metrics?.avg_view_pct, x => x.toFixed(0) + '%'))), v.video_url && h('p', {}, h('a', { href: v.video_url, target: '_blank', rel: 'noopener' }, 'Open video')), h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => { closeModal(); editVideo(v); } }, 'Edit'), h('button', { class: 'btn', onclick: closeModal }, 'Close'))]); }

// ---------- Publishing Center ----------
VIEWS.publish = async () => {
  const [vids, set] = await Promise.all([api('/videos'), api('/settings')]);
  const cand = vids.filter(v => ['Ready to Publish', 'Scheduled', 'Editing', 'In Production'].includes(v.status) && !v.published_at);
  const pv = h('div', { class: 'panel' });
  const result = h('div');
  const fill = () => { const v = vids.find(x => x.id === +$('#pv').value); if (!v) return; $('#pt').value = v.title; $('#pd').value = v.description; $('#ph').value = v.hashtags; preview(); };
  const preview = () => pv.replaceChildren(h('h2', {}, 'Preview'), h('b', {}, $('#pt')?.value || ''), h('p', { style: 'white-space:pre-wrap' }, ($('#pd')?.value || '') + '\n' + ($('#ph')?.value || '')), h('div', { class: 'note' }, 'YouTube Short · ' + ($('#pwhen')?.value || 'no time chosen')));
  const when = h('input', { id: 'pwhen', type: 'datetime-local', oninput: preview });
  const root = h('div', {}, h('h1', {}, 'Publishing Center'), h('div', { class: 'banner info' }, 'Nothing is sent without you pressing the button and confirming. Buffer posting is ', h('b', {}, 'unverified'), ' against Buffer’s live API from this build — every attempt is logged and errors are shown verbatim. ', !set.settings.buffer_youtube_channel_id && h('b', {}, 'Buffer YouTube channel ID is not set (Settings).')),
    h('div', { class: 'grid2' }, h('div', { class: 'panel' }, field('Video', h('select', { id: 'pv', onchange: fill }, h('option', { value: '' }, '— select —'), cand.map(v => h('option', { value: v.id }, `${v.title} (${v.status})`)))), field('Platform', sel('pplat', ['YouTube Shorts (via Buffer)'])), field('Title', h('input', { id: 'pt', oninput: preview })), field('Description', h('textarea', { id: 'pd', oninput: preview })), field('Hashtags', h('input', { id: 'ph', oninput: preview })), field('Publish date & time (your browser time zone)', when), h('p'), h('div', { class: 'row' }, h('button', { class: 'btn ai', onclick: () => claudeButton('polish-post', 'Polish title/description with Claude', { title: $('#pt').value, description: $('#pd').value, hashtags: $('#ph').value }, r => { result.replaceChildren(h('h3', {}, 'Claude suggestion (copy what you want)'), h('pre', { class: 'rep' }, r.text)); }) }, '✦ Polish with Claude (optional)'), h('button', { class: 'btn pri', onclick: async () => { const id = +$('#pv').value; if (!id || !$('#pwhen').value) return toast('Pick a video and a time.', true); const due = new Date($('#pwhen').value).toISOString(); if (!(await confirmDlg('Send to Buffer?', `Schedule "${$('#pt').value}" for ${new Date(due).toLocaleString()}? This creates a real scheduled post in Buffer.`, 'Publish / Schedule'))) return; const r = await api('/publish', 'POST', { video_id: id, title: $('#pt').value, description: $('#pd').value, hashtags: $('#ph').value, dueAt: due, confirm: true }); result.replaceChildren(h('div', { class: 'banner ' + (r.ok ? 'info' : '') }, r.ok ? 'Sent to Buffer. Post id: ' + r.post_id : 'FAILED: ' + r.error)); } }, 'Publish / Schedule Through Buffer'))), pv), result);
  preview(); return root;
};

// ---------- Analytics ----------
let rkMetric = 'views', rkWin = 'all';
SUB.analytics = async () => {
  const [c, p, rk] = await Promise.all([api('/charts?range=all'), api('/patterns'), api(`/rankings?metric=${rkMetric}&window=${rkWin}`)]);
  const metrics = [['views', 'Most views'], ['engagement', 'Engagement rate'], ['likes', 'Likes'], ['comments', 'Comments'], ['shares', 'Shares'], ['sub_conversion', 'Subscriber conversion'], ['avg_view_duration', 'Avg view duration'], ['retention', 'Retention %'], ['fastest_growing', 'Fastest growing']];
  return h('div', {}, h('h1', {}, 'Analytics'), h('div', { class: 'note' }, 'Charts and patterns are computed in code. Age differences are handled by using views-per-day for videos ≥3 days old.'),
    h('div', { class: 'grid2', style: 'margin-top:12px' }, h('div', { class: 'panel' }, lineChart(c.timeline, 'views', { label: 'Views over time' })), h('div', { class: 'panel' }, lineChart(c.timeline, 'likes', { label: 'Likes over time' })), h('div', { class: 'panel' }, lineChart(c.timeline, 'eng', { label: 'Engagement over time', fmt: x => (x * 100).toFixed(1) + '%' })), h('div', { class: 'panel' }, lineChart(c.subscribers.map(s => ({ date: s.taken_at, subscribers: s.subscribers })), 'subscribers', { label: 'Subscriber growth' })),
      h('div', { class: 'panel' }, barChart(c.by_day, { label: 'Avg views by publishing day' })), h('div', { class: 'panel' }, barChart(c.by_hour, { label: 'Avg views by publishing hour (' + 'your timezone setting)' })), h('div', { class: 'panel' }, barChart(c.by_category, { label: 'Performance by category' })), h('div', { class: 'panel' }, barChart(c.by_length, { label: 'Performance by video length' }))),
    h('div', { class: 'note' }, c.note),
    h('div', { class: 'panel', style: 'margin-top:14px' }, h('h2', {}, 'Rankings'), h('div', { class: 'row' }, h('select', { class: 'inline', onchange: e => { rkMetric = e.target.value; render(); } }, metrics.map(([v, l]) => h('option', { value: v, selected: v === rkMetric }, l))), h('select', { class: 'inline', onchange: e => { rkWin = e.target.value; render(); } }, [['24h', 'Last 24 hours'], ['7d', 'Last 7 days'], ['30d', 'Last 30 days'], ['90d', 'Last 90 days'], ['all', 'All time']].map(([v, l]) => h('option', { value: v, selected: v === rkWin }, l)))), rk.note && h('div', { class: 'note' }, rk.note),
      h('table', {}, h('tr', {}, ['#', 'Video', 'Value', 'Views', 'Age (d)'].map(x => h('th', {}, x))), rk.rows.slice(0, 25).map(r => h('tr', {}, h('td', {}, r.rank ?? '—'), h('td', {}, r.title), h('td', { class: 'num' }, r.available ? (['engagement', 'sub_conversion'].includes(rkMetric) ? pct(r.value, 2) : n0(r.value)) : h('span', { class: 'note' }, 'unavailable')), h('td', { class: 'num' }, n0(r.views)), h('td', { class: 'num' }, r.age_days ?? '—'))))),
    patternsPanel(p));
};
function patternsPanel(p) {
  const labels = { category: 'Topic / category', animation_style: 'Animation style', story_format: 'Story format', length: 'Video length', hook_type: 'Hook type (title/hook text)', publishing_day: 'Publishing day', publishing_hour: 'Publishing hour' };
  return h('div', { class: 'panel', style: 'margin-top:14px' }, h('h2', {}, 'Winning patterns'), h('div', { class: 'banner info' }, p.caution), h('div', { class: 'note' }, p.basis),
    Object.keys(p.dims).length ? Object.entries(p.dims).map(([d, g]) => [h('h3', {}, labels[d] || d), h('table', {}, h('tr', {}, ['Group', 'n', 'Median views/day', 'Lift vs channel', 'Median engagement', 'Retention', 'Reliability'].map(x => h('th', {}, x))), g.map(r => h('tr', {}, h('td', {}, r.group), h('td', {}, r.n), h('td', { class: 'num' }, n0(r.median_vpd)), h('td', { class: 'num' }, r.lift ? r.lift.toFixed(2) + '×' : '—'), h('td', { class: 'num' }, val(r.median_engagement, x => pct(x, 2))), h('td', { class: 'num' }, val(r.median_retention, x => x.toFixed(0) + '%')), h('td', { class: r.reliability === 'repeatable' ? 'ok' : 'warn' }, r.reliability))))]) : h('div', { class: 'note' }, 'No groups yet — tag videos with category/style/format in Video Library and sync metrics. Hook type, length, day and hour work automatically.'));
}

// ---------- Winning Videos ----------
SUB.winning = async () => {
  const [w, a, s] = await Promise.all([api('/winners'), api('/alerts'), api('/strategy')]);
  const out = h('div');
  const sec = (title, arr) => arr.length ? [h('h3', {}, title), h('ul', {}, arr.map(x => h('li', {}, x.label || x.base, x.lift ? ` — ${x.lift}× channel median (n=${x.n}${x.why ? ', ' + x.why : ''})` : x.change ? ` — ${x.change}× newer vs older (n=${x.n})` : x.idea ? ' — ' + x.idea : '')))] : [];
  return h('div', {}, h('h1', {}, 'Winning Videos'), h('div', { class: 'banner info' }, w.note),
    h('div', { class: 'row' }, aiBtn('analyze-winners', 'Analyze My Winning Videos with Claude', () => ({}), r => out.replaceChildren(h('h2', {}, 'Saved to Reports'), h('pre', { class: 'rep' }, r.text))), aiBtn('generate-strategy', 'Generate Content Strategy with Claude', () => ({}), r => out.replaceChildren(h('h2', {}, 'Saved to Reports'), h('pre', { class: 'rep' }, r.text)))), out,
    h('div', { class: 'grid2', style: 'margin-top:14px' }, h('div', { class: 'panel' }, h('h2', {}, 'Performance alerts'), a.alerts.length ? a.alerts.map(x => h('p', {}, h('span', { class: 'pill' }, x.type.replace(/_/g, ' ')), ' ', h('b', {}, x.title), ' — ', x.text)) : h('div', { class: 'note' }, a.note || 'None right now.')),
      h('div', { class: 'panel' }, h('h2', {}, 'What should I make next? (rule-based)'), sec('Formats that consistently work', s.ideas.works), sec('Categories improving', s.ideas.improving), sec('Worth testing (small sample)', s.ideas.test), sec('Underperforming formats', s.ideas.weak), sec('Variations of your winners', s.ideas.variations), !Object.values(s.ideas).some(x => x.length) && h('div', { class: 'note' }, 'Not enough tagged, aged data yet.'), h('div', { class: 'note' }, s.note))),
    h('div', { class: 'panel', style: 'margin-top:14px' }, h('h2', {}, 'Winning video library'), w.winners.length ? h('div', {}, w.winners.map(x => h('div', { class: 'row', style: 'padding:10px 0;border-bottom:1px solid var(--line);align-items:flex-start' }, x.thumbnail ? h('img', { class: 'thumb', src: x.thumbnail }) : '', h('div', { class: 'grow' }, h('b', {}, x.title), ' ', x.url && h('a', { href: x.url, target: '_blank', rel: 'noopener' }, 'open'), h('div', { class: 'note' }, `${n0(x.views)} views · ${n0(x.likes)} likes · ${n0(x.comments)} comments · ${x.length_sec ? Math.round(x.length_sec) + 's' : ''}`), h('div', {}, 'Why a winner: ', x.why.join('; ')), x.hook && h('div', { class: 'note' }, 'Hook: ' + x.hook), x.similar.length ? h('div', { class: 'note' }, 'Similar: ' + x.similar.map(y => y.title).join(' · ')) : '', h('textarea', { style: 'min-height:44px', placeholder: 'Notes…', onchange: e => api('/videos/' + x.id, 'PUT', { notes: e.target.value }).then(() => toast('Note saved')) }, x.notes || '')), h('button', { class: 'btn sm', onclick: async () => { await api('/videos/' + x.id, 'PUT', { favorite: x.favorite ? 0 : 1 }); render(); } }, x.favorite ? '★' : '☆')))) : h('div', { class: 'note' }, 'No winners yet.')));
};

// ---------- Script Generator ----------
SUB.scripts = async () => {
  const [scripts, vids] = await Promise.all([api('/scripts'), api('/videos')]);
  const out = h('div'); let currentId = null;
  const show = (id, text, vid) => { currentId = id; out.replaceChildren(h('h2', {}, 'Script (editable)'), h('textarea', { id: 'sbody', style: 'min-height:360px', value: text }), h('div', { class: 'row' }, h('button', { class: 'btn', onclick: async () => { await api('/scripts/' + id, 'PUT', { body: $('#sbody').value, approved: 0 }); toast('Saved'); } }, 'Save edits'), h('button', { class: 'btn pri', onclick: async () => { await api('/scripts/' + id, 'PUT', { body: $('#sbody').value, approved: 1, video_id: +$('#slink').value || vid || null }); toast('Approved' + ($('#slink').value ? ' and attached to the video' : '')); render(); } }, 'Approve'), field('Attach to video on approve (optional)', h('select', { id: 'slink' }, h('option', { value: '' }, '— none —'), vids.map(v => h('option', { value: v.id }, v.title)))))); };
  return h('div', {}, h('h1', {}, 'Script Generator'), h('div', { class: 'banner info' }, 'Nothing is generated until you press the button. Each press = one Claude call, logged in Settings → Usage.'),
    h('div', { class: 'grid2' }, h('div', { class: 'panel' }, field('Video concept', h('textarea', { id: 'sc', placeholder: 'e.g. The janitor who died with $8 million' })), field('Notes (tone, length, constraints)', inp('sn', '', 'text', '30 seconds, dry humor')), field('Improve an existing script (optional, paste)', h('textarea', { id: 'se' })), h('p'), aiBtn('generate-script', 'Generate Script with Claude', () => { if (!$('#sc').value.trim()) { toast('Enter a concept first', true); throw 0; } return { concept: $('#sc').value, notes: $('#sn').value, existing: $('#se').value }; }, r => show(r.script_id, r.text))), h('div', { class: 'panel' }, h('h2', {}, 'Saved scripts'), scripts.length ? scripts.map(s => h('p', {}, h('a', { href: '#', onclick: e => { e.preventDefault(); show(s.id, s.body); } }, (s.concept || '').slice(0, 60)), ' ', s.approved ? h('span', { class: 'pill s-Published' }, 'approved') : '', h('span', { class: 'note' }, ' ' + s.created_at))) : h('div', { class: 'note' }, 'None yet.'))), out);
};
// ---------- Reports ----------
SUB.reports = async () => {
  const reps = await api('/reports'), out = h('div');
  return h('div', {}, h('h1', {}, 'Reports'), h('div', { class: 'note' }, 'Every Claude analysis is saved here with its date. Nothing re-runs automatically.'), h('div', { class: 'row', style: 'margin:12px 0' }, aiBtn('analyze-performance', 'Analyze Performance with Claude', () => ({}), r => { render(); }), ), h('div', { class: 'grid2' }, h('div', { class: 'panel' }, reps.length ? reps.map(r => h('p', {}, h('span', { class: 'pill' }, r.kind), ' ', h('a', { href: '#', onclick: e => { e.preventDefault(); out.replaceChildren(h('h2', {}, r.title), h('div', { class: 'note' }, r.model + ' · ' + r.created_at), h('pre', { class: 'rep' }, r.body), h('button', { class: 'btn dng sm', onclick: async () => { if (await confirmDlg('Delete report?', r.title, 'Delete')) { await api('/reports/' + r.id, 'DELETE'); render(); } } }, 'Delete report')); } }, r.title))) : h('div', { class: 'note' }, 'No reports yet.')), h('div', { class: 'panel' }, out)));
};

// ---------- Settings ----------
VIEWS.settings = async () => {
  const [{ settings: S, db_path }, u, sy] = await Promise.all([api('/settings'), api('/usage'), api('/sync/status')]);
  const g = (k, d = '') => S[k] ?? d;
  const sec = (title, ...kids) => h('div', { class: 'panel' }, h('h2', {}, title), kids);
  const fi = (k, label, t = 'text', ph = '') => field(label, inp('s_' + k, g(k), t, ph));
  const keys = ['buffer_token', 'buffer_org_id', 'buffer_youtube_channel_id', 'buffer_endpoint', 'youtube_api_key', 'youtube_channel_id', 'youtube_client_id', 'youtube_client_secret', 'youtube_refresh_token', 'claude_api_key', 'claude_model', 'claude_max_tokens', 'claude_price_in', 'claude_price_out', 'timezone'];
  return h('div', {}, h('h1', {}, 'Settings'), h('div', { class: 'grid2' },
    sec('Buffer', h('div', { class: 'banner' }, 'Status: UNVERIFIED. Buffer’s API docs could not be read when this was built, so the GraphQL request shapes are modeled on Buffer’s MCP connector. Use Test connection; real errors from Buffer are shown, and nothing is faked.'), fi('buffer_token', 'API key (stored encrypted)', 'password'), fi('buffer_org_id', 'Organization ID'), fi('buffer_youtube_channel_id', 'YouTube channel ID in Buffer'), fi('buffer_endpoint', 'API endpoint', 'text', 'https://api.buffer.com'), h('button', { class: 'btn', onclick: async () => { await save(keys); const r = await api('/test/buffer', 'POST', {}); toast(r.ok ? 'Buffer reachable: ' + r.reached : 'Buffer: ' + r.error, !r.ok); } }, 'Save & test connection')),
    sec('YouTube', h('div', { class: 'note' }, 'Data API (API key + channel ID): views, likes, comments, length, subscribers. Analytics API (OAuth refresh token + client id/secret): retention, avg view duration, shares, subscribers gained. Without OAuth those metrics show “unavailable”.'), fi('youtube_api_key', 'Data API key', 'password'), fi('youtube_channel_id', 'Channel ID (UC…)'), fi('youtube_client_id', 'OAuth client ID (for Analytics)'), fi('youtube_client_secret', 'OAuth client secret', 'password'), fi('youtube_refresh_token', 'OAuth refresh token', 'password'), h('button', { class: 'btn', onclick: async () => { await save(keys); toast('Saved'); } }, 'Save')),
    sec('Claude', h('div', { class: 'note' }, 'Used only by buttons you press. The dashboard works fully without it.'), fi('claude_api_key', 'API key (stored encrypted)', 'password'), fi('claude_model', 'Model', 'text', 'claude-sonnet-5-5'), fi('claude_max_tokens', 'Max output tokens per call', 'number', '2500'), fi('claude_price_in', 'Est. $ per million input tokens', 'number', '3'), fi('claude_price_out', 'Est. $ per million output tokens', 'number', '15'), h('button', { class: 'btn', onclick: async () => { await save(keys); toast('Saved'); } }, 'Save')),
    sec('Sync & database', fi('timezone', 'Time zone for day/hour analytics', 'text', 'America/New_York'), h('p', { class: 'note' }, 'Sync runs only when you press Sync Now (or if you run it from cron yourself). Snapshots are append-only, never overwritten.'), h('p', {}, 'Database: ', h('code', {}, db_path), ' (SQLite, WAL). Back up the data/ folder.'), h('h3', {}, 'Recent syncs'), sy.log.slice(0, 6).map(l => h('div', { class: l.ok ? 'note' : 'bad note' }, `${l.ts} ${l.source}: ${l.message}`)), h('button', { class: 'btn', onclick: async () => { await save(keys); toast('Saved'); } }, 'Save'))),
    h('div', { class: 'panel', style: 'margin-top:14px' }, h('h2', {}, 'Claude usage tracker'), h('div', { class: 'cards' }, card('Calls', u.calls), card('Input tokens', n0(u.input_tokens)), card('Output tokens', n0(u.output_tokens)), card('Est. cost', '$' + u.est_cost.toFixed(4), 'estimate from your price settings')), h('h3', {}, 'By button'), h('table', {}, u.by_button.map(b => h('tr', {}, h('td', {}, b.trigger_button), h('td', {}, b.calls + ' calls'), h('td', {}, n0(b.input_tokens) + ' in / ' + n0(b.output_tokens) + ' out'), h('td', {}, '$' + (b.est_cost || 0).toFixed(4))))), h('h3', {}, 'History'), h('table', {}, u.history.slice(0, 40).map(x => h('tr', {}, h('td', {}, x.ts), h('td', {}, x.trigger_button), h('td', {}, x.model), h('td', {}, `${x.input_tokens}/${x.output_tokens}`), h('td', { class: x.ok ? 'ok' : 'bad' }, x.ok ? 'ok' : x.error))))));
  async function save(ks) { const b = {}; for (const k of ks) { const el = $('#s_' + k); if (el && el.value !== '') b[k] = el.value; } await api('/settings', 'PUT', b); }
};
