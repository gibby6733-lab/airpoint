// Renders art/character-lineup.png from a simple blocky SVG lineup (concept art, not final rigs).
const { chromium } = require('playwright');
const skin = '#f2c9a0';
const rect = (x, y, w, h, f, r = 4, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="#0003" stroke-width="2" ${extra}/>`;
const face = (cx, cy, o = {}) => `
  <circle cx="${cx - 11}" cy="${cy}" r="${o.eye || 3.2}" fill="#222"/>${o.oneLens ? '' : `<circle cx="${cx + 11}" cy="${cy}" r="${o.eye || 3.2}" fill="#222"/>`}
  ${o.mouth || `<path d="M${cx - 9} ${cy + 12} Q${cx} ${cy + 20} ${cx + 9} ${cy + 12}" stroke="#222" stroke-width="2.5" fill="none" stroke-linecap="round"/>`}`;
// generic body: opts {torso, arms, legUpper, legLower, shoe, w (torso width), h (height scale), armW}
function body(o) {
  const tw = o.tw || 64, cx = 100, th = o.th || 72, ty = 118, ah = o.ah || 66, aw = o.aw || 18, lh = o.lh || 62, lw = o.lw || 29;
  const armTop = ty, legTop = ty + th;
  let s = '';
  s += rect(cx - tw / 2 - aw - 2, armTop, aw, ah, o.sleeve || o.torso);
  s += rect(cx + tw / 2 + 2, armTop, aw, ah, o.sleeve || o.torso);
  s += rect(cx - tw / 2 - aw - 2, armTop + ah - 14, aw, 14, skin);
  s += rect(cx + tw / 2 + 2, armTop + ah - 14, aw, 14, skin);
  s += rect(cx - lw - 1, legTop, lw, lh, o.legUpper);
  s += rect(cx + 1, legTop, lw, lh, o.legUpper);
  if (o.legLower) {
    s += rect(cx - lw - 1, legTop + lh * .55, lw, lh * .3, o.legLower, 2);
    s += rect(cx + 1, legTop + lh * .55, lw, lh * .3, o.legLower2 || o.legLower, 2);
  }
  s += rect(cx - lw - 3, legTop + lh - 10, lw + 4, 12, o.shoe || '#eee', 3);
  s += rect(cx - 1, legTop + lh - 10, lw + 4, 12, o.shoe2 || o.shoe || '#eee', 3);
  s += rect(cx - tw / 2, ty, tw, th, o.torso, 6);
  s += rect(cx - 25, 70, 50, 52, skin, 10); // head overlay set per char later
  return s;
}
const chars = [
  { name: 'Kai', role: 'Underdog lead', note: 'orange hoodie · patched elbow · cracked sneakers', f: () => {
    let s = body({ torso: '#e8742c', legUpper: '#8a8f98', shoe: '#f4f4f4' });
    s += rect(75, 52, 50, 28, '#4a3022', 8) + [78, 90, 102, 114].map((x, i) => `<path d="M${x} 54 l${i % 2 ? 6 : -4} -12 l8 12z" fill="#4a3022"/>`).join('');
    s += face(100, 90) + [[93, 100], [100, 102], [107, 100], [96, 104], [104, 105]].map(([x, y]) => `<circle cx="${x}" cy="${y - 4}" r="1.1" fill="#b5703c"/>`).join('');
    s += `<rect x="97" y="106" width="3" height="4" fill="#fff"/>`; // gap tooth
    s += rect(51, 160, 12, 12, '#b85a1c', 2) + `<path d="M76 218 l8 6 l-4 -1 l6 6" stroke="#999" stroke-width="2" fill="none"/>`; // elbow patch + cracked sneaker mark
    return s; } },
  { name: 'Valentina Vaughn', role: 'Rich queen bee', note: 'gold crown · fur jacket · three gem pets', f: () => {
    let s = body({ torso: '#fafafa', sleeve: '#fafafa', tw: 76, legUpper: '#e9a7c4', shoe: '#d4af37', tw2: 0 });
    s += rect(66, 112, 68, 12, '#fff', 6, 'stroke="#ccc"') ; // fur trim
    s += rect(124, 72, 14, 84, '#e8e6d9', 7); // ponytail (side)
    s += rect(75, 52, 50, 28, '#e8e6d9', 8);
    s += rect(80, 55, 40, 9, '#ff8fc0', 3); // visor in hair
    s += `<path d="M80 52 l5 -16 l8 10 l7 -14 l7 14 l8 -10 l5 16z" fill="#f2c200" stroke="#a88400" stroke-width="2"/>`;
    s += face(100, 92, { mouth: `<path d="M91 102 Q100 108 110 100" stroke="#c43" stroke-width="3" fill="none" stroke-linecap="round"/>` });
    s += [[28, 100, '#4fd8ff'], [166, 80, '#ff5fa0'], [172, 150, '#9a6bff']].map(([x, y, c]) => `<polygon points="${x},${y - 12} ${x + 10},${y} ${x},${y + 12} ${x - 10},${y}" fill="${c}" stroke="#fff" stroke-width="2"/>`).join('');
    return s; } },
  { name: 'Tank', role: 'Bully with a secret', note: 'backwards red cap · torn varsity jacket · untied lace', f: () => {
    let s = body({ torso: '#2d3a8c', sleeve: '#2d3a8c', tw: 84, aw: 24, legUpper: '#444', shoe: '#222', lw: 32 });
    s += `<path d="M70 160 l8 10 l-6 4 l10 8" stroke="#fff" stroke-width="2" fill="none"/><rect x="58" y="120" width="84" height="6" fill="#e8d9a8"/>`; // jacket stripe + tear
    s += rect(75, 52, 50, 24, '#d33', 6) + rect(68, 70, 64, 8, '#a11', 3); // cap backwards
    s += face(100, 92, { mouth: `<path d="M91 108 Q100 100 109 108" stroke="#222" stroke-width="3" fill="none" stroke-linecap="round"/>` });
    s += `<path d="M86 82 l12 5 M114 82 l-12 5" stroke="#222" stroke-width="3"/>`;
    s += `<path d="M130 232 q14 4 12 18" stroke="#fff" stroke-width="3" fill="none"/>`; // untied lace
    return s; } },
  { name: 'Mia', role: 'Loyal best friend / gossip hub', note: 'teal headphones · star backpack · twin buns · odd socks', f: () => {
    let s = '';
    s += rect(126, 114, 36, 60, '#ff8ab0', 6) + `<polygon points="152,132 155,141 165,141 157,147 160,157 152,151 144,157 147,147 139,141 149,141" fill="#ffe066"/>`; // backpack
    s += body({ torso: '#f4f4f4', legUpper: '#3a4a7a', legLower: '#ffcc33', legLower2: '#5ad', shoe: '#fff' });
    s += rect(72, 52, 56, 26, '#2b1d14', 8) + `<circle cx="76" cy="48" r="10" fill="#2b1d14"/><circle cx="124" cy="48" r="10" fill="#2b1d14"/>`;
    s += face(100, 92) + `<path d="M74 78 q26 -26 52 0" stroke="#17b3b0" stroke-width="7" fill="none"/>` + rect(66, 78, 10, 22, '#17b3b0', 4) + rect(124, 78, 10, 22, '#17b3b0', 4);
    s += `<ellipse cx="100" cy="108" rx="5" ry="3.5" fill="#a33"/>`; // talking
    return s; } },
  { name: 'Bobo', role: 'Chaos agent', note: 'traffic cone hat · inside-out hoodie · one giant lens · rubber chicken', f: () => {
    let s = body({ torso: '#53b95b', legUpper: '#444', shoe: '#f9d849', tw: 76, th: 60, ah: 56, lh: 46, lw: 30 });
    s += `<path d="M64 124 v50 M136 124 v50 M100 118 v8" stroke="#2a7a31" stroke-width="2" stroke-dasharray="4 3"/>`; // exposed seams
    s += `<polygon points="100,22 78,76 122,76" fill="#ff7a1a" stroke="#0003" stroke-width="2"/><rect x="88" y="46" width="24" height="7" fill="#fff"/><rect x="82" y="62" width="36" height="8" fill="#fff"/>`;
    s += face(100, 92, { oneLens: true, mouth: `<rect x="92" y="106" width="16" height="4" rx="2" fill="#222"/>` });
    s += `<circle cx="111" cy="90" r="15" fill="#111" opacity=".85" stroke="#999" stroke-width="3"/><circle cx="89" cy="90" r="3.2" fill="#222"/>`;
    s += `<ellipse cx="60" cy="170" rx="15" ry="12" fill="#ffe14a" stroke="#0003"/><polygon points="46,170 36,164 38,176" fill="#ff9d1a"/><circle cx="56" cy="166" r="2" fill="#222"/>`;
    return s; } },
  { name: 'Ms. Pennywhistle', role: 'Deadpan teacher', note: 'purple cardigan · chain glasses · pencil in bun · okayest-teacher mug', f: () => {
    let s = body({ torso: '#7b4fb0', sleeve: '#7b4fb0', legUpper: '#3b3b46', shoe: '#222', tw: 58, th: 82, lh: 70, aw: 16 });
    s += rect(86, 118, 28, 82, '#f6f0e6', 4) + rect(70, 150, 10, 10, '#e8c34f', 5); // blouse + button
    s += rect(76, 52, 48, 26, '#aaa', 8) + `<circle cx="100" cy="46" r="12" fill="#aaa"/><line x1="98" y1="44" x2="122" y2="26" stroke="#e8b53a" stroke-width="4"/>`;
    s += face(100, 92, { mouth: `<path d="M92 108 h16" stroke="#222" stroke-width="3" stroke-linecap="round"/>` });
    s += `<circle cx="89" cy="92" r="9" fill="none" stroke="#222" stroke-width="2.5"/><circle cx="111" cy="92" r="9" fill="none" stroke="#222" stroke-width="2.5"/><path d="M80 92 q-14 40 -4 60 M120 92 q14 40 4 60" stroke="#b8860b" stroke-width="1.5" fill="none"/>`;
    s += `<path d="M90 82 l16 -2" stroke="#222" stroke-width="3"/>`; // one raised eyebrow
    s += rect(138, 168, 18, 20, '#fff', 3) + `<text x="147" y="182" font-size="6" text-anchor="middle" fill="#333">OKAY</text>`;
    return s; } },
];
const cards = chars.map(c => `<div class="card"><svg viewBox="0 0 200 260" width="250" height="325">${c.f()}</svg>
  <h3>${c.name}</h3><b>${c.role}</b><p>${c.note}</p></div>`).join('');
const html = `<body style="margin:0;background:linear-gradient(#a8d8ff,#e6f4ff);font-family:system-ui">
<style>.row{display:flex;flex-wrap:wrap;justify-content:center;gap:16px;padding:24px}.card{background:#fff;border-radius:14px;padding:12px;width:262px;text-align:center;box-shadow:0 3px 10px #0002}
h3{margin:4px 0 0;font-size:20px}b{color:#c0561a;font-size:13px}p{margin:6px 0 0;color:#555;font-size:13px}h1{text-align:center;margin:22px 0 0}</style>
<h1>Roblox Shorts — Recurring Cast v1</h1><div style="text-align:center;color:#666">Concept lineup rendered from data/characters.json · blocky stand-ins, not final rigs</div><div class="row">${cards}</div></body>`;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1000, height: 880 }, deviceScaleFactor: 2 });
  await p.setContent(html); await p.screenshot({ path: __dirname + '/character-lineup.png', fullPage: true }); await b.close();
})();
