// Environment detail kit for the film-set interiors: trim, doors, windows with an exterior view, curtains, switches/outlets, rugs,
// leafy plants, natural book rows and table settings. Everything uses a LOCAL seeded rng (the town's shared rng is never touched),
// shares geometry/materials, and is placed on purpose (on floors, shelves, walls) – nothing is scattered at random.
import * as THREE from 'three';
import { rng, M, box, put, shade } from './town_kit.js';

const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const _cache = {};
const once = (k, f) => _cache[k] || (_cache[k] = f());

// ---- exterior view seen through a window: sky gradient, soft clouds, far hills, rooftops and tree balls (one texture per theme, reused) ----
export function exteriorTex(themeKey = 'maple', night = false) {
  return once('ext' + themeKey + night, () => {
    const c = cv(512, 384), g = c.getContext('2d'), R = rng(themeKey.length * 31 + (night ? 5 : 1));
    const top = night ? '#141a4a' : '#79b8ef', bot = night ? '#2c3a78' : '#dff1ff';
    const gr = g.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, top); gr.addColorStop(.7, bot); g.fillStyle = gr; g.fillRect(0, 0, 512, 384);
    if (night) { g.fillStyle = '#fff'; for (let i = 0; i < 40; i++) g.fillRect(R() * 512, R() * 200, 2, 2); }
    else { g.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 5; i++) { const x = R() * 512, y = 40 + R() * 120; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(x + k * 26, y + (k % 2) * 6, 34, 13, 0, 0, 7); g.fill(); } } }
    g.fillStyle = night ? '#1d2b55' : (themeKey === 'autumn' ? '#c79a62' : '#9cc58e'); g.beginPath(); g.moveTo(0, 270); for (let x = 0; x <= 512; x += 32) g.lineTo(x, 235 + Math.sin(x * .02 + 1) * 22); g.lineTo(512, 384); g.lineTo(0, 384); g.fill();
    const roofs = night ? ['#2a2f55', '#352f55'] : ['#c46a4a', '#7a8aa8', '#a8644a', '#8a6a5a'], walls = night ? ['#3a4270', '#463f70'] : ['#f3e3c3', '#e8d0d0', '#d6e4ee', '#efe6a8'];
    for (let x = -20, i = 0; x < 512; x += 70 + R() * 30, i++) { const w = 60 + R() * 30, h = 50 + R() * 60; g.fillStyle = walls[i % walls.length]; g.fillRect(x, 330 - h, w, h + 54); g.fillStyle = roofs[i % roofs.length]; g.beginPath(); g.moveTo(x - 4, 330 - h); g.lineTo(x + w / 2, 330 - h - 26); g.lineTo(x + w + 4, 330 - h); g.fill(); g.fillStyle = night ? '#ffd27a' : '#7fa3c4'; for (let k = 0; k < 2; k++) g.fillRect(x + 10 + k * 26, 345 - h, 12, 14); }
    for (let x = 10; x < 512; x += 46 + R() * 26) { g.fillStyle = night ? '#1f4a35' : (themeKey === 'autumn' ? (R() > .5 ? '#c8641c' : '#d99a2a') : '#4f9a4a'); g.beginPath(); g.arc(x, 352, 20 + R() * 8, 0, 7); g.fill(); }
    g.fillStyle = night ? '#242a45' : '#9aa0a8'; g.fillRect(0, 366, 512, 18);
    return tex(c);
  });
}
const reflectTex = () => once('refl', () => { const c = cv(128, 128), g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 128, 128); gr.addColorStop(0, 'rgba(255,255,255,.0)'); gr.addColorStop(.35, 'rgba(255,255,255,.55)'); gr.addColorStop(.42, 'rgba(255,255,255,.0)'); gr.addColorStop(.6, 'rgba(255,255,255,.0)'); gr.addColorStop(.68, 'rgba(255,255,255,.35)'); gr.addColorStop(.74, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return tex(c); });

// subtle wood grain: low-contrast streaks that follow the long axis; used only for furniture tops (no bump, no heavy noise)
export function woodGrain(base, seed = 1) {
  return once('wg' + base + seed, () => {
    const c = cv(256, 256), g = c.getContext('2d'), R = rng(seed * 13 + 7); g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 38; i++) { const y = R() * 256, a = 0.035 + R() * .05; g.strokeStyle = R() > .5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a * .8})`; g.lineWidth = .6 + R() * 1.4; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 256; x += 32) g.lineTo(x, y + Math.sin(x * .03 + i) * 2.2 + (R() - .5) * .6); g.stroke(); }
    const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return new THREE.MeshStandardMaterial({ map: t, roughness: .6 });
  });
}

// ---- trim ----
export function trim(g, { W, H, D }, c = '#f7f2e8') {
  const hd = D / 2, hw = W / 2;
  box(g, W, .35, .55, c, 0, 1.55, -hd + .3, {}, .02); for (const s of [-1, 1]) box(g, .55, .35, D, c, s * (hw - .28), 1.55, 0, {}, .02); // baseboard cap rail
  box(g, W, .9, .6, c, 0, H - .5, -hd + .32, {}, .03); box(g, W, .35, .9, c, 0, H - 1.05, -hd + .45, {}, .02); // crown (two steps)
  for (const s of [-1, 1]) { box(g, .6, .9, D, c, s * (hw - .3), H - .5, 0, {}, .03); box(g, .9, .35, D, c, s * (hw - .45), H - 1.05, 0, {}, .02); }
  for (const s of [-1, 1]) box(g, .7, H, .7, shade(c, .97), s * (hw - .35), H / 2, -hd + .35, {}, .02); // corner posts so the wall joints read clean
}

// ---- windows: backdrop, glass sheen, deeper frame, sill, lock, optional curtains / blinds ----
export function dressWindow(g, win, { themeKey, night, style = 'curtain', color = '#d94f4f', trimC = '#fbf8f0' }) {
  const { x, y, w, h, z } = win;
  const ext = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: exteriorTex(themeKey, night) })); ext.position.set(x, y, z + .43); g.add(ext);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: reflectTex(), transparent: true, opacity: night ? .25 : .5, depthWrite: false })); sh.position.set(x, y, z + .62); g.add(sh);
  box(g, w + 1.4, .5, .5, trimC, x, y + h / 2 + .45, z + .3, {}, .03); box(g, w + 2.2, .5, 1.7, trimC, x, y - h / 2 - .55, z + .95, {}, .05); box(g, w + 1.6, .3, .35, shade(trimC, .92), x, y - h / 2 - .88, z + .5, {}, .02); // header, sill, apron
  box(g, .45, .6, .5, '#b8b8b8', x, y, z + .85, {}, .1); // sash lock on the centre rail
  put(g, new THREE.CylinderGeometry(.12, .12, .5, 8), M('#9a9a9a', { metalness: .6, roughness: .4 }), x, y - h / 2 + .3, z + .9).rotation.x = Math.PI / 2;
  if (style === 'curtain') {
    const rodY = y + h / 2 + 1.3; put(g, new THREE.CylinderGeometry(.1, .1, w + 5.2, 8), M('#3a2a20'), x, rodY, z + 1.2).rotation.z = Math.PI / 2;
    for (const s of (x < -1 ? [-1] : x > 1 ? [1] : [-1, 1])) { put(g, new THREE.SphereGeometry(.28, 10, 8), M('#3a2a20'), x + s * (w / 2 + 2.6), rodY, z + 1.2);
      const cx = x + s * (w / 2 + .7), ch = h + 2.2, cy = rodY - ch / 2 - .1;
      for (let k = 0; k < 4; k++) box(g, .95, ch, .28 + (k % 2) * .16, shade(color, .92 + (k % 2) * .12), cx - s * (k - 1.5) * .8 + (s > 0 ? -.6 : .6) * 0, cy, z + 1.2 + (k % 2) * .08, { roughness: 1 }, .12);
      box(g, 3.9, .3, .45, shade(color, .75), cx, y - 1.0, z + 1.35, {}, .05); } // tie-back band
  } else if (style === 'blinds') {
    for (let k = 0; k < 6; k++) box(g, w - .2, .32, .22, '#efe9da', x, y + h / 2 - .5 - k * .46, z + .75, {}, .03); box(g, w + .3, .4, .5, '#d9d0bc', x, y + h / 2 - .1, z + .8, {}, .04);
  }
}

// ---- side-wall door with frame, panels, lever handle, hinges, kick plate ----
export function doorOnLeftWall(g, { W }, z, { door = '#8a5a3a', trimC = '#f7f2e8' } = {}) {
  const hw = W / 2, x = -hw + .45, dw = 4.6, dh = 8.6, G = new THREE.Group(); G.position.set(x, 0, z); g.add(G);
  for (const s of [-1, 1]) box(G, .5, dh + .4, .6, trimC, 0, (dh + .4) / 2, s * (dw / 2 + .3), {}, .03); box(G, .5, .6, dw + 1.6, trimC, 0, dh + .3, 0, {}, .03);
  box(G, .3, dh, dw, door, .1, dh / 2, 0, {}, .03);
  for (const py of [dh * .27, dh * .73]) box(G, .15, dh * .32, dw - 1.2, shade(door, 1.12), .28, py, 0, {}, .02);
  const mt = M('#c8c8c8', { metalness: .7, roughness: .35 }); for (const hy of [1.3, dh / 2, dh - 1.3]) put(G, new THREE.CylinderGeometry(.14, .14, .7, 8), mt, .22, hy, -dw / 2 + .06);
  put(G, new THREE.CylinderGeometry(.22, .22, .15, 12), mt, .3, 4.1, dw / 2 - .7).rotation.z = Math.PI / 2; const lv = put(G, new THREE.CylinderGeometry(.09, .09, 1.3, 8), mt, .55, 4.1, dw / 2 - 1.3); lv.rotation.x = Math.PI / 2;
  box(G, .12, 1.1, dw - .4, '#b8a070', .27, .7, 0, { metalness: .5, roughness: .4 }, .02);
}

// ---- wall plates ----
export function switchPlate(g, x, y, z, rot = 0) { const G = new THREE.Group(); G.position.set(x, y, z); G.rotation.y = rot; g.add(G); box(G, .7, 1.1, .1, '#f4f1ea', 0, 0, 0, {}, .02); box(G, .22, .45, .12, '#d9d4c6', 0, .1, .04, {}, .02); return G; }
export function outlet(g, x, y, z, rot = 0) { const G = new THREE.Group(); G.position.set(x, y, z); G.rotation.y = rot; g.add(G); box(G, .7, 1.1, .1, '#f4f1ea', 0, 0, 0, {}, .02); for (const s of [-1, 1]) { box(G, .35, .3, .06, '#cfcabd', 0, s * .26, .07, {}, .02); } return G; }

// ---- rugs with border and fringe (flat, sits on the floor) ----
export function rug(g, x, z, w, d, c1, c2, rot = 0) {
  const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = rot; g.add(G); const m = { roughness: 1 };
  box(G, w, .08, d, c2, 0, .06, 0, m, .02); box(G, w - 1.4, .1, d - 1.4, c1, 0, .09, 0, m, .02); box(G, w - 2.8, .11, d - 2.8, shade(c2, 1.12), 0, .1, 0, m, .02);
  for (let i = 0; i < Math.floor(w / .7); i++) for (const s of [-1, 1]) box(G, .16, .05, .7, '#efe6d0', -w / 2 + .5 + i * .7, .05, s * (d / 2 + .3), m, .01);
  return G;
}

// ---- leafy potted plant: tapered pot, rim, soil, individual leaves on a few stems ----
let _leaf, _pot;
export function leafPlant(g, x, z, s = 1, seed = 1, tall = false) {
  const R = rng(seed * 97 + 3); _leaf = _leaf || new THREE.SphereGeometry(1, 8, 6); _pot = _pot || new THREE.CylinderGeometry(.85, .62, 1.5, 14);
  const G = new THREE.Group(); G.position.set(x, 0, z); G.scale.setScalar(s); g.add(G);
  put(G, _pot, M('#b5651d', { roughness: .8 }), 0, .75, 0); put(G, new THREE.CylinderGeometry(.95, .95, .22, 14), M('#a45a1a'), 0, 1.5, 0); put(G, new THREE.CylinderGeometry(.78, .78, .1, 14), M('#3a2a1c'), 0, 1.52, 0);
  put(G, new THREE.CylinderGeometry(1.05, 1.05, .12, 14), M('#d8cdb0'), 0, .06, 0); // saucer
  const n = tall ? 16 : 13, cols = ['#2f8a44', '#3f9a4a', '#52b05c', '#2a7a3a'];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + R() * .5, up = .35 + R() * (tall ? 1.7 : 1.0), out = .25 + R() * .9, L = .75 + R() * .5;
    const lf = put(G, _leaf, M(cols[i % 4]), Math.cos(a) * out * (.4 + up * .35), 1.7 + up * 1.15, Math.sin(a) * out * (.4 + up * .35)); lf.scale.set(.2, L * .22, L); lf.rotation.set(0, -a + Math.PI / 2, 0); lf.rotateX(-(.5 + R() * .6)); lf.castShadow = false;
    if (i % 3 === 0) put(G, new THREE.CylinderGeometry(.04, .04, up * 1.2, 5), M('#2a6a30'), Math.cos(a) * out * .15, 1.55 + up * .55, Math.sin(a) * out * .15).castShadow = false; }
  return G;
}

// ---- natural book row: varied thickness/height, a leaning book, bookends; sits on board top `y` ----
export function bookRow(g, x, y, z, width, seed, pal = ['#b8483a', '#3f6fa5', '#d8a93a', '#4f8f5a', '#8a5a9a', '#e9e0cc', '#c97a3a']) {
  const R = rng(seed * 53 + 11); let cx = x - width / 2 + .3, i = 0;
  while (cx < x + width / 2 - 1.2) { const th = .32 + R() * .38, h = 1.3 + R() * .8, lean = (i === 3 && R() > .2) ? .22 : 0; const b = box(g, th, h, .9, pal[(R() * pal.length) | 0], cx + th / 2, y + h / 2, z, {}, .03); if (lean) { b.rotation.z = -lean; b.position.x += h * lean * .5; cx += h * lean; } cx += th + (R() > .85 ? .25 : .02); i++; }
  box(g, .22, 1.4, .8, '#4a3a2c', cx + .2, y + .7, z, {}, .02);
}
export function shelfNatural(g, x, y, z, w, rows, c = '#8a5a3a', seed = 1) {
  const R = rng(seed * 31 + 5); box(g, w, rows * 2.6 + .4, 1.4, c, x, y + (rows * 2.6 + .4) / 2, z, {}, .05);
  box(g, w + .3, .3, 1.55, shade(c, 1.1), x, y + rows * 2.6 + .55, z, {}, .02); // top cap
  for (let r = 0; r < rows; r++) { const by = y + .5 + r * 2.6; box(g, w - .5, .2, 1.3, shade(c, 1.15), x, by, z + .1, {}, .02);
    if (r % 3 === 1) { const k = R(); if (k < .5) { leafPlant(g, x + w / 2 - 1.8, z + .1, .38, seed + r); bookRow(g, x - .8, by + .1, z + .1, w - 4.4, seed * 7 + r); } else { put(g, new THREE.CylinderGeometry(.5, .4, 1, 10), M('#e9e0cc'), x - w / 2 + 1.2, by + .7, z + .1); bookRow(g, x + .6, by + .1, z + .1, w - 2.6, seed * 7 + r); } }
    else bookRow(g, x, by + .1, z + .1, w - .8, seed * 7 + r); }
}

// ---- table settings: cup+saucer, napkin box, small vase – placed exactly on the table top (top y given) ----
export function tableSetting(g, x, z, topY, seed = 1, vase = false) {
  const R = rng(seed * 19 + 1); put(g, new THREE.CylinderGeometry(.62, .55, .1, 14), M('#f6f1e6'), x - .5, topY + .05, z + .2);
  put(g, new THREE.CylinderGeometry(.34, .26, .42, 12), M(R() > .5 ? '#d94f4f' : '#4a7fb5'), x - .5, topY + .3, z + .2); box(g, .55, .6, .35, '#cbbf9f', x + .9, topY + .3, z - .2, {}, .05);
  if (vase) { put(g, new THREE.CylinderGeometry(.25, .3, .8, 10), M('#eaf3f6'), x + .3, topY + .4, z + .6); for (let k = 0; k < 3; k++) put(g, new THREE.SphereGeometry(.22, 8, 6), M(['#f4a6b6', '#ffd24a', '#fff'][k]), x + .3 + (k - 1) * .22, topY + 1.0 + (k % 2) * .15, z + .6); }
}

// ---- top-level: dress one interior. `ctx` carries the geometry already built so detail lands on real surfaces ----
export function dressInterior(kind, g, ctx) {
  const { W, H, D, themeKey, night, WIN, wall } = ctx, hd = D / 2, hw = W / 2, R = rng(kind.length * 101 + 7);
  const trimC = kind === 'classroom' ? '#f1ead6' : '#f7f2e8';
  trim(g, ctx, trimC);
  const winStyle = kind === 'classroom' ? 'blinds' : (kind === 'hospital' ? 'blinds' : 'curtain'), curtC = { cafe: '#c65a4a', bakery: '#f2a7b8', living: '#6a8fb5' }[kind] || '#c65a4a';
  for (const win of WIN) dressWindow(g, win, { themeKey, night, style: winStyle, color: curtC, trimC: '#fbf8f0' });
  // side-wall door on the left wall, clear of every character mark and of the wall poster
  if (kind !== 'living') { doorOnLeftWall(g, ctx, kind === 'classroom' ? 6 : 10, { door: { cafe: '#6b3f23', classroom: '#9b6a3a', bakery: '#c28a5a', hospital: '#b8d4dc' }[kind] || '#8a5a3a', trimC }); switchPlate(g, -hw + .08, 5, kind === 'classroom' ? 1.6 : 3.6, Math.PI / 2); outlet(g, -hw + .08, 2.7, kind === 'classroom' ? 11 : 15.2, Math.PI / 2); }
  for (const ox of kind === 'cafe' ? [-24, 8] : kind === 'classroom' ? [-24, 20] : [-20, 22]) outlet(g, ox, 2.7, -hd + .06, 0);
  if (kind === 'cafe') {
    rug(g, -8, -hd + 10.4, 20, 3.4, '#7a2f2a', '#d9c49a'); // runner in front of the counter (stools stand beside it, not on it)
    for (const [x, z] of [[-14, 6], [0, 6], [14, 6], [-8, 16], [8, 16]]) tableSetting(g, x, z, 3.2, x + z, Math.abs(x) % 2 < 1);
    put(g, new THREE.SphereGeometry(1.05, 16, 10, 0, 7, 0, Math.PI / 2), M('#e8f4f6', { transparent: true, opacity: .5, roughness: .15 }), -1.2, 4.6, -hd + 5.6); put(g, new THREE.CylinderGeometry(1.05, 1.15, .5, 16), M('#f6f1e6'), -1.2, 4.2, -hd + 5.6); put(g, new THREE.CylinderGeometry(.6, .6, .5, 12), M('#e9a8b8'), -1.2, 4.55, -hd + 5.6); // cake dome
    box(g, 1.5, 1.7, 1.2, '#2a2a2e', 1.6, 4.8, -hd + 5.4, {}, .05); box(g, 1.1, .5, .1, '#8fe08f', 1.6, 5.4, -hd + 4.7, { emissive: '#4fb04f', emissiveIntensity: .4 }, .02); // till
    leafPlant(g, -hw + 3, 18, 1.1, 5, true);
  } else if (kind === 'classroom') {
    rug(g, -4, -hd + 12.5, 11, 6, '#3a78c2', '#e8dcc0'); // reading rug at the teacher's desk
    for (let i = 0; i < 3; i++) box(g, .9, .6, .7, ['#d94f4f', '#4a7fb5', '#e0a82e'][i], -6.6 + i * 1.1, 3.4 + (i === 1 ? 0 : 0), -hd + 8, {}, .04); // books on teacher desk
    put(g, new THREE.CylinderGeometry(.45, .4, .9, 10), M('#c65a4a'), -1.2, 3.5, -hd + 7.6); for (let k = 0; k < 4; k++) put(g, new THREE.CylinderGeometry(.05, .05, 1.2, 5), M(['#f6e27a', '#d94f4f', '#4a7fb5', '#5a9a5a'][k]), -1.35 + k * .1, 4.2, -hd + 7.6); // pencil cup
    box(g, 22, .5, .9, '#c9b48a', -8, 4.3, -hd + .85, {}, .03); for (let k = 0; k < 3; k++) box(g, .9 + k * .2, .22, .35, ['#f6f6f0', '#e8dcc0', '#fff'][k], -14 + k * 2.2, 4.66, -hd + .95, {}, .02); // chalk tray + chalk/eraser
    leafPlant(g, 21.5, -hd + 3.5, 1.2, 9, true); box(g, 1.7, 2.2, 1.7, '#58606a', -hw + 3, 1.1, -hd + 4, {}, .06); box(g, 1.5, .2, 1.5, '#3a3f46', -hw + 3, 2.3, -hd + 4, {}, .02); // bin by the corner
    box(g, .35, .7, 4.6, '#8a5a3a', -hw + .2, 6.5, 16.4, {}, .03); for (let k = 0; k < 3; k++) box(g, .7, .3, .3, '#777', -hw + .65, 6.5, 15.0 + k * 1.4, {}, .05); // coat rail with hooks beside the door
    for (const lx of [-10, 10]) { box(g, 7, .35, 1.9, '#f4f4f0', lx, H - .6, 6, { emissive: '#fffbe8', emissiveIntensity: .55 }, .03).castShadow = false; box(g, 7.4, .25, 2.2, '#cfcfc8', lx, H - .3, 6, {}, .02); } // fluorescent ceiling panels
  }
}
export function dressBookshelf(...a) { return shelfNatural(...a); }
