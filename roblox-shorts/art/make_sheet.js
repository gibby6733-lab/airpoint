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
  { name: 'Rey', role: 'MAIN CHARACTER', hero: true, note: 'messy dark hair + fringe · black glasses · white earbuds · grey tee · dark jeans · smiling', f: () => {
    let s = body({ torso: '#d9d9d9', sleeve: '#d9d9d9', legUpper: '#3b3b3e', shoe: '#1d1d1d' });
    s += `<path d="M82 124 Q78 160 96 190" stroke="#fff" stroke-width="2" fill="none"/>`; // earbud wire down chest
    s += rect(88, 132, 28, 8, '#1a1a1a', 1) + `<rect x="91" y="135" width="22" height="2" fill="#777"/>`; // chest label
    s += `<path d="M71 74 L69 56 Q74 44 88 46 L94 38 L101 47 L110 38 L114 48 Q128 46 131 58 L129 76 L126 70 L122 86 L116 76 L110 90 L102 78 L96 88 L90 77 L82 90 L78 76 L74 84z" fill="#2a2220" stroke="#0004" stroke-width="2" stroke-linejoin="round"/>`; // messy hair with jagged fringe
    s += `<circle cx="89" cy="93" r="3.2" fill="#222"/><circle cx="111" cy="93" r="3.2" fill="#222"/>`;
    s += `<rect x="77" y="86" width="19" height="14" rx="2" fill="none" stroke="#111" stroke-width="3"/><rect x="104" y="86" width="19" height="14" rx="2" fill="none" stroke="#111" stroke-width="3"/><path d="M96 91 h8" stroke="#111" stroke-width="3"/>`;
    s += `<path d="M88 106 Q100 118 112 106" stroke="#222" stroke-width="3" fill="none" stroke-linecap="round"/>`; // SMILE
    s += `<circle cx="125" cy="100" r="3" fill="#fff" stroke="#bbb"/>`; // earbud
    return s; } },
  { name: 'Rich Kid', role: 'Civilian · show-off', note: 'sunglasses · gold chain · designer jacket', f: () => {
    let s = body({ torso: '#1c1c1c', sleeve: '#1c1c1c', legUpper: '#e8e2d0', shoe: '#d4af37' });
    s += `<path d="M82 120 Q100 150 118 120" stroke="#f2c200" stroke-width="4" fill="none"/>`;
    s += rect(75, 52, 50, 24, '#c9a15b', 8) + rect(76, 86, 48, 12, '#111', 4) + `<path d="M90 108 Q100 114 110 108" stroke="#222" stroke-width="3" fill="none"/>`;
    return s; } },
  { name: 'Town Cop', role: 'Civilian · officer', note: 'navy uniform · badge · cap', f: () => {
    let s = body({ torso: '#1f3b73', sleeve: '#1f3b73', legUpper: '#16284d', shoe: '#111' });
    s += `<polygon points="112,134 118,142 112,150 106,142" fill="#f2c200"/>`;
    s += rect(72, 48, 56, 16, '#16284d', 4) + rect(66, 62, 68, 7, '#0e1a33', 3);
    s += face(100, 92, { mouth: `<path d="M92 108 h16" stroke="#222" stroke-width="3" stroke-linecap="round"/>` });
    return s; } },
  { name: 'Barista', role: 'Civilian · cafe', note: 'apron · headband · name tag', f: () => {
    let s = body({ torso: '#8b5a2b', sleeve: '#f1e9dc', legUpper: '#444', shoe: '#222', th: 72 });
    s += rect(80, 126, 40, 62, '#2f6f4f', 5) + rect(88, 136, 24, 9, '#fff', 2);
    s += rect(73, 52, 54, 24, '#6b3a1e', 8) + rect(73, 64, 54, 6, '#e85d75', 2);
    s += face(100, 92);
    return s; } },
  { name: 'Grandma', role: 'Civilian · town elder', note: 'lilac cardigan · white bun · cane', f: () => {
    let s = body({ torso: '#b69be0', sleeve: '#b69be0', legUpper: '#5a5a66', shoe: '#444', th: 68, lh: 56 });
    s += rect(76, 52, 48, 24, '#f0f0f0', 8) + `<circle cx="100" cy="46" r="11" fill="#f0f0f0"/>`;
    s += face(100, 92) + `<circle cx="89" cy="93" r="8" fill="none" stroke="#777" stroke-width="2"/><circle cx="111" cy="93" r="8" fill="none" stroke="#777" stroke-width="2"/>`;
    s += `<path d="M160 168 v66 q0 8 -8 8" stroke="#8b5a2b" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    return s; } },
  { name: 'Delivery Driver', role: 'Civilian · chaos', note: 'brown uniform · cap · parcel', f: () => {
    let s = body({ torso: '#6b4423', sleeve: '#6b4423', legUpper: '#4a3a2a', shoe: '#222' });
    s += rect(72, 50, 56, 16, '#6b4423', 4) + rect(66, 62, 68, 7, '#4b2f17', 3);
    s += face(100, 92);
    s += rect(60, 150, 46, 36, '#c9a46a', 3) + `<path d="M83 150 v36 M60 166 h46" stroke="#9c7a45" stroke-width="3"/>`;
    return s; } },
];
const cards = chars.map(c => `<div class="card ${c.hero?'hero':''}"><svg viewBox="0 0 200 260" width="250" height="325">${c.f()}</svg>
  <h3>${c.name}</h3><b>${c.role}</b><p>${c.note}</p></div>`).join('');
const html = `<body style="margin:0;background:linear-gradient(#a8d8ff,#e6f4ff);font-family:system-ui">
<style>.row{display:flex;flex-wrap:wrap;justify-content:center;gap:16px;padding:24px}.hero{outline:4px solid #e8742c}.card{background:#fff;border-radius:14px;padding:12px;width:262px;text-align:center;box-shadow:0 3px 10px #0002}
h3{margin:4px 0 0;font-size:20px}b{color:#c0561a;font-size:13px}p{margin:6px 0 0;color:#555;font-size:13px}h1{text-align:center;margin:22px 0 0}</style>
<h1>Roblox Shorts — Rey + Town Civilians</h1><div style="text-align:center;color:#666">Concept lineup from data/characters.json · blocky stand-ins, not final rigs</div><div class="row">${cards}</div></body>`;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1000, height: 880 }, deviceScaleFactor: 2 });
  await p.setContent(html); await p.screenshot({ path: __dirname + '/character-lineup.png', fullPage: true }); await b.close();
})();
