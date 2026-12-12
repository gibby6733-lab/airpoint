// Procedural Roblox-style town generator. Every episode picks a theme + seed => a different-looking town on the same street plan.
// Scale: a character is ~5 units tall. Street runs along X, buildings face the street. North side = -z, south side = +z.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export const THEMES = {
  maple: { name: 'Maple Crossing', sky: ['#4ea4ee', '#d4ebff'], fog: '#d4e9fa', fogN: 90, fogF: 260, sun: ['#fff1dc', 2.6], sunPos: [40, 70, 60], hemi: ['#e2eeff', '#e8d8c4', 1.0],
    bld: ['#f4c7a1', '#a8d4f0', '#f2a6a6', '#c3e2b0', '#f6e08f', '#c9b5ea', '#fbf6ea'], roof: ['#a0503c', '#6b4a8a', '#3e6a8a', '#8a3c3c'], trim: '#ffffff', door: ['#8a5a3a', '#3e6a8a', '#b2453e', '#2f7a5a'],
    grass: '#6dbf5a', ground: '#6dbf5a', road: '#5b606a', walk: '#d9dde2', tree: ['#4fa65c', '#5cb868', '#7acb6d'], flowers: ['#ff7a9c', '#ffd23f', '#ffffff', '#c58bff'], cars: ['#d94f4f', '#3f7ad9', '#f2c230', '#ffffff', '#3aa66a'], windows: 0, glass: '#bfe6ff', hills: '#7fc27a' },
  seaside: { name: 'Pastel Bay', sky: ['#2fb4ee', '#eafaff'], fog: '#dff4ff', fogN: 100, fogF: 280, sun: ['#fffaf0', 2.8], sunPos: [-30, 80, 55], hemi: ['#e6f6ff', '#f6e9cf', 1.05],
    bld: ['#ffd6df', '#d2f3ea', '#fff0c0', '#d3e3ff', '#ffe0c4', '#f6d7ff'], roof: ['#35b3ad', '#ff8a7a', '#4a7ad0', '#ffb347'], trim: '#ffffff', door: ['#35b3ad', '#ff8a7a', '#4a7ad0'],
    grass: '#8fd47a', ground: '#f1dfae', road: '#6a7079', walk: '#f3efe6', tree: ['#58c47a', '#7ad68a'], flowers: ['#ff8fb1', '#ffffff', '#ffe066'], cars: ['#ff8a7a', '#4ac7d9', '#ffe066', '#ffffff'], windows: 0, glass: '#c6efff', hills: '#8fd9c4', water: '#35b8e8' },
  autumn: { name: 'Amber Hollow', sky: ['#f08c5a', '#ffe6c2'], fog: '#ffd8ae', fogN: 70, fogF: 230, sun: ['#ffc98f', 2.3], sunPos: [-70, 36, 50], hemi: ['#ffe6cc', '#c9a27a', .95],
    bld: ['#d9a56f', '#b9573f', '#e8c98a', '#8f6a4d', '#c97b4a', '#a66f55'], roof: ['#5a3a2a', '#7a2f2f', '#3f4a3a'], trim: '#f6ead6', door: ['#3f4a3a', '#7a2f2f', '#2f4f6a'],
    grass: '#a9a24a', ground: '#a9a24a', road: '#55535a', walk: '#cfc4b0', tree: ['#e0702a', '#d9a21f', '#b8421f', '#c9812a'], flowers: ['#ff8a2a', '#ffd23f', '#a62f1f'], cars: ['#8a3c2f', '#2f4f6a', '#d9a21f', '#e8e0d0'], windows: .25, glass: '#ffe2a8', hills: '#c98f4a' },
  night: { name: 'Neon Hollow', sky: ['#070b26', '#2b3a80'], fog: '#18214f', fogN: 50, fogF: 200, sun: ['#8fa6ff', .75], sunPos: [-40, 80, 50], hemi: ['#5c6cc8', '#1d2250', .55],
    bld: ['#4a5a9a', '#7a4a8a', '#3a7a8a', '#8a5a6a', '#5a6a8a', '#6a4a7a'], roof: ['#2a2f5a', '#3a2a5a', '#1f4a5a'], trim: '#c9d4ff', door: ['#ff4fa3', '#35e0ff', '#ffd23f'],
    grass: '#2c5a48', ground: '#2c5a48', road: '#2a2e45', walk: '#6a7090', tree: ['#2f7a5a', '#3a8f6a'], flowers: ['#ff4fa3', '#35e0ff', '#ffd23f'], cars: ['#ff4fa3', '#35e0ff', '#ffd23f', '#c9d4ff'], windows: 1.6, glass: '#ffd98a', hills: '#26356e', night: true },
};

const mats = new Map();
const M = (c, o = {}) => { const k = c + JSON.stringify(o); if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .85, metalness: 0 }, o))); return mats.get(k); };
const geos = new Map();
const RB = (w, h, d, r = .25) => { const k = [w, h, d, r].join(); if (!geos.has(k)) geos.set(k, new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - .01, h / 2 - .01, d / 2 - .01))); return geos.get(k); };
const put = (parent, geo, mat, x, y, z, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (shadow) { m.castShadow = true; m.receiveShadow = true; } parent.add(m); return m; };
const box = (p, w, h, d, c, x, y, z, o, r = .2) => put(p, RB(w, h, d, r), typeof c === 'string' ? M(c, o) : c, x, y, z);

function textTex(text, bg, fg, w = 512, h = 128, font = 'bold 70px Arial Rounded MT Bold, Arial') {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function stripeTex(c1, c2, n = 8) { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? c2 : c1; g.fillRect(i * 256 / n, 0, 256 / n, 64); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function glowTex() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,235,170,1)'); gr.addColorStop(.35, 'rgba(255,215,120,.45)'); gr.addColorStop(1, 'rgba(255,200,100,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); }

export function buildTown(themeKey = 'maple', seed = 7) {
  const T = THEMES[themeKey], R = rng(seed), pick = (a) => a[Math.floor(R() * a.length)];
  const root = new THREE.Group(); root.name = 'town:' + T.name; const night = !!T.night;
  const glass = M(T.glass, { roughness: .2, emissive: T.glass, emissiveIntensity: T.windows });
  const trimM = M(T.trim, { roughness: .7 });
  const halo = glowTex();

  // ---------- ground, street, sidewalks ----------
  const gnd = new THREE.Mesh(new THREE.PlaneGeometry(900, 520), M(T.ground, { roughness: 1 })); gnd.rotation.x = -Math.PI / 2; gnd.position.set(0, -.05, -170); gnd.receiveShadow = true; root.add(gnd);
  const grassFront = new THREE.Mesh(new THREE.PlaneGeometry(900, 200), M(T.grass, { roughness: 1 })); grassFront.rotation.x = -Math.PI / 2; grassFront.position.set(0, -.04, 130); grassFront.receiveShadow = true; root.add(grassFront);
  if (T.water) { const w = new THREE.Mesh(new THREE.PlaneGeometry(900, 300), M(T.water, { roughness: .15, metalness: .1 })); w.rotation.x = -Math.PI / 2; w.position.set(0, -.02, -200); root.add(w); }
  const ROAD = 15, WALK = 5, LEN = 240;
  box(root, LEN, .3, ROAD, T.road, 0, .1, 0, { roughness: .95 }, .05).receiveShadow = true;
  const cross = box(root, ROAD, .31, 300, T.road, 22, .11, 0, { roughness: .95 }, .05);
  for (const s of [-1, 1]) { // sidewalks (broken by the cross street), curbs
    const z = s * (ROAD / 2 + WALK / 2); for (const [x0, x1] of [[-LEN / 2, 22 - ROAD / 2], [22 + ROAD / 2, LEN / 2]]) box(root, x1 - x0, .5, WALK, T.walk, (x0 + x1) / 2, .2, z, { roughness: .9 }, .08);
  }
  for (let x = -LEN / 2 + 4; x < LEN / 2; x += 9) { if (Math.abs(x - 22) < 11) continue; box(root, 4.5, .05, .5, '#f2d35b', x, .27, 0, {}, .02); } // centre dashes
  for (let i = -3; i <= 3; i++) box(root, 5, .05, 1.2, '#ffffff', -26, .27, i * 2.1, {}, .02); // zebra crossing

  // ---------- building kit ----------
  const FLOOR = 7;
  function windows(g, w, floors, y0, d, skipCenter, rows = [0]) {
    const n = Math.max(2, Math.floor(w / 6)), gap = w / n;
    for (let f = y0; f < floors; f++) for (let i = 0; i < n; i++) {
      const x = -w / 2 + gap / 2 + i * gap; if (skipCenter && f === 0 && Math.abs(x) < 4) continue;
      const y = f * FLOOR + 4.3;
      box(g, 3.5, 4.2, .35, trimM, x, y, .0, {}, .08); box(g, 2.8, 3.5, .38, glass, x, y, .05, {}, .05); box(g, .22, 3.5, .4, trimM, x, y, .08, {}, .03); box(g, 2.8, .22, .4, trimM, x, y, .08, {}, .03);
      box(g, 3.9, .35, .8, trimM, x, y - 2.3, .15, {}, .08); // sill
    }
  }
  function door(g, x, color, h = 5.2) { box(g, 3.4, h + .5, .4, trimM, x, (h + .5) / 2, .02, {}, .08); box(g, 2.7, h, .5, color, x, h / 2, .08, {}, .1); put(g, new THREE.SphereGeometry(.18, 8, 8), M('#f2d35b', { metalness: .6, roughness: .3 }), x + .9, 2.6, .4); }
  function gable(g, w, d, y, rh, color) {
    const s = new THREE.Shape(); s.moveTo(-w / 2 - .8, 0); s.lineTo(w / 2 + .8, 0); s.lineTo(0, rh); s.closePath();
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: d + 1.6, bevelEnabled: false }), M(color, { roughness: .8 })); m.position.set(0, y, -d - .8 + .8); m.castShadow = m.receiveShadow = true; g.add(m);
    const e = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .3, bevelEnabled: false }), trimM); e.scale.set(.78, .76, 1); e.position.set(0, y + .2, .75); g.add(e);
  }
  function hip(g, w, d, y, rh, color) { const m = new THREE.Mesh(new THREE.ConeGeometry(.7071, 1, 4), M(color, { roughness: .8 })); m.rotation.y = Math.PI / 4; m.scale.set(w + 2, rh, d + 2); m.position.set(0, y + rh / 2, -d / 2); m.castShadow = true; g.add(m); }
  function flat(g, w, d, y, color) { box(g, w + .6, 1.1, d + .6, color, 0, y + .55, -d / 2, {}, .15); box(g, 3, 1.8, 2.2, '#9aa3ad', -w / 4, y + 1.9, -d / 2); }
  function awning(g, w, y, c1, c2) { const a = put(g, new THREE.BoxGeometry(w, .4, 3.2), M('#ffffff', { map: stripeTex(c1, c2, Math.max(4, Math.round(w / 2.2))), roughness: .9 }), 0, y, 1.6); a.rotation.x = .28; }
  function sign(g, text, bg, fg, w, y) { const m = put(g, new THREE.BoxGeometry(w, w / 4, .4), M('#ffffff', { map: textTex(text, bg, fg), roughness: .6, emissive: night ? '#ffffff' : '#000', emissiveMap: night ? textTex(text, bg, fg) : null, emissiveIntensity: night ? .9 : 0 }), 0, y, .5); return m; }

  function house(w, depth, floors) {
    const g = new THREE.Group(), c = pick(T.bld), h = floors * FLOOR; box(g, w, h, depth, c, 0, h / 2, -depth / 2, { roughness: .9 }, .35);
    windows(g, w, floors, 0, depth, true); door(g, 0, pick(T.door));
    box(g, 7, .6, 3.2, '#cfcfcf', 0, .3, 1.9, {}, .15); // porch step
    gable(g, w, depth, h, 5 + R() * 2.5, pick(T.roof)); box(g, 1.6, 4.5, 1.6, '#a85a45', w / 4, h + 5.5, -depth / 2, {}, .1);
    if (R() > .45) { for (const s of [-1, 1]) box(g, 1.2, 6, 1.2, trimM, s * 3.3, 3, 2.9, {}, .15); box(g, 8.4, .8, 3.8, T.trim, 0, 6.2, 1.9, {}, .15); } // porch columns + roof
    return g;
  }
  function shop(w, depth, floors, name, bg, fg) {
    const g = new THREE.Group(), c = pick(T.bld), h = floors * FLOOR; box(g, w, h, depth, c, 0, h / 2, -depth / 2, { roughness: .9 }, .3);
    windows(g, w, floors, 1, depth, false); box(g, w - 2, 5.2, .4, glass, -1.5, 3.2, .1, {}, .08); box(g, w - 1.4, .5, .5, trimM, -1.5, .6, .12, {}, .1); box(g, w - 1.4, .5, .5, trimM, -1.5, 5.9, .12, {}, .1);
    door(g, w / 2 - 3, pick(T.door)); awning(g, w - 2, 6.7, bg, fg); sign(g, name, bg, fg, Math.min(w - 4, 13), FLOOR + 1.2 - .2 + 1.0);
    flat(g, w, depth, h, T.trim); return g;
  }
  function cafe(w, depth) { const g = shop(w, depth, 2, 'CAFE', '#7a4a2f', '#fff1d6');
    for (let i = 0; i < 2; i++) { const x = -w / 2 + 6 + i * 8; const t = new THREE.Group(); t.position.set(x, 0, 6.5); put(t, new THREE.CylinderGeometry(1.2, 1.2, .25, 20), M('#f2f2f2'), 0, 2.6, 0); put(t, new THREE.CylinderGeometry(.18, .18, 2.5, 8), M('#444'), 0, 1.3, 0);
      for (const s of [-1, 1]) box(t, 1.4, .3, 1.4, T.door[0], s * 2.1, 1.6, 0, {}, .1);
      put(t, new THREE.CylinderGeometry(.08, .08, 6, 8), M('#cccccc'), 0, 3, 0); const u = put(t, new THREE.ConeGeometry(3, 1.1, 12), M(pick(['#ff6b6b', '#ffd23f', '#4ecdc4'])), 0, 6.2, 0); g.add(t); } return g; }
  function school(w, depth) {
    const g = new THREE.Group(), h = FLOOR * 2; box(g, w, h, depth, T.bld[0], 0, h / 2, -depth / 2, { roughness: .9 }, .35);
    windows(g, w, 2, 0, depth, true); for (const s of [-1, 1]) box(g, 3, 6, .4, glass, s * 6, 3.5, .05);
    door(g, 0, '#b2453e', 6); for (let i = 0; i < 3; i++) box(g, 12 - i * 1.5, .6, 3 - i * .7, '#cfcfcf', 0, .3 + i * .55, 1.8 + i * -.0 + 1.2 - i * .4, {}, .1);
    const tw = new THREE.Group(); tw.position.set(0, h, -depth / 2); box(tw, 8, 9, 8, T.bld[0], 0, 4.5, 0, {}, .3); const ck = put(tw, new THREE.CylinderGeometry(2.6, 2.6, .5, 32), M('#ffffff'), 0, 6.3, 4.1); ck.rotation.x = Math.PI / 2;
    box(tw, .25, 2, .2, '#222', 0, 6.7, 4.45, {}, .05); box(tw, 1.4, .25, .2, '#222', .5, 6.3, 4.45, {}, .05); gable(tw, 8, 8, 9, 5, pick(T.roof)); g.add(tw);
    flat(g, w, depth, h, '#e8e4dc'); sign(g, 'TOWN SCHOOL', '#2f4f9a', '#ffffff', 14, 10.2 + 1.5).position.y = 12.6;
    const pole = put(g, new THREE.CylinderGeometry(.14, .14, 12, 8), M('#bbb'), w / 2 + 3, 6, 5); const flag = box(g, 3.6, 2.2, .1, '#d94f4f', w / 2 + 4.9, 10.8, 5, {}, .03); return g; }
  function mansion(w, depth) {
    const g = new THREE.Group(), h = FLOOR * 3; box(g, w, h, depth, '#f3ead8', 0, h / 2, -depth / 2, { roughness: .8 }, .35); windows(g, w, 3, 0, depth, true);
    for (let i = -2; i <= 2; i++) put(g, new THREE.CylinderGeometry(.9, 1, 14, 16), M('#ffffff'), i * 3.4, 7, 4.2); box(g, 18, 1.4, 6, '#ffffff', 0, 14.7, 3.2, {}, .2); gable(g, 18, 6, 15.4, 3.5, '#ffffff');
    door(g, 0, '#2a2a2a', 6.5); hip(g, w, depth, h, 9, pick(T.roof)); for (const s of [-1, 1]) { const t = new THREE.Group(); t.position.set(s * (w / 2 - 3), h, -depth / 2); put(t, new THREE.CylinderGeometry(2.4, 2.4, 6, 20), M('#f3ead8'), 0, 3, 0); put(t, new THREE.ConeGeometry(3.1, 5, 20), M('#8a3c3c'), 0, 8.5, 0); g.add(t); }
    box(g, 6, .7, 3, '#f2d35b', 0, 17.5, 3.9, { metalness: .5 }, .2); sign(g, 'ESTATE', '#1d1d24', '#f2d35b', 8, 16.3).position.set(0, 21, 3.7); return g; }

  // ---------- lots along the street ----------
  const place = (g, x, side, setback = 0) => { g.position.set(x, 0, side * (ROAD / 2 + WALK + setback)); if (side > 0) g.rotation.y = Math.PI; root.add(g); };
  const SHOPS = [['BAKERY', '#ffcf6b', '#7a3b1f'], ['BOOKS', '#3f6ad9', '#ffffff'], ['PIZZA', '#d94f4f', '#fff6d6'], ['TOYS', '#8a5bd9', '#ffe066'], ['MARKET', '#2f9a5a', '#ffffff'], ['ARCADE', '#1f1f33', '#35e0ff'], ['FLOWERS', '#ff8fb1', '#ffffff'], ['PETS', '#35b8e8', '#ffffff']];
  const plan = { '-1': [[-LEN / 2 + 8, 14, ['house', 'shop', 'cafe', 'shop', 'house', 'shop']], [31, LEN / 2, ['school', 'house', 'shop', 'house']]],
                 '1': [[-LEN / 2 + 8, 14, ['shop', 'house', 'park', 'shop', 'house']], [31, LEN / 2, ['mansion', 'house', 'shop', 'house']]] };
  const parks = []; let si = Math.floor(R() * SHOPS.length);
  for (const side of [-1, 1]) for (const [x0, x1, kinds] of plan[side]) {
    let x = x0;
    for (const k of kinds) {
      let w = 14 + Math.floor(R() * 7); if (k === 'park') w = 46; if (k === 'school') w = 40; if (k === 'mansion') w = 36;
      if (x + w > x1 + 1) break;
      if (k === 'park') parks.push({ x: x + w / 2, side });
      else { let g; if (k === 'school') g = school(w, 22); else if (k === 'mansion') g = mansion(w, 24); else if (k === 'house') g = house(w, 18, 2); else if (k === 'cafe') g = cafe(w + 2, 18); else { const t = SHOPS[si++ % SHOPS.length]; g = shop(w, 18, 2, t[0], t[1], t[2]); } place(g, x + w / 2, side, k === 'mansion' ? 4 : 0); }
      x += w + 1.5;
    }
  }
  for (const sz of [-1, 1]) for (let k = 0; k < 3; k++) for (const sx of [-1, 1]) { const g = house(15 + Math.floor(R() * 4), 16, 2); g.rotation.y = sx < 0 ? Math.PI / 2 : -Math.PI / 2; g.position.set(22 + sx * (ROAD / 2 + 5), 0, sz * (38 + k * 22)); root.add(g); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let k = 0; k < 4; k++) { const z = sz * (30 + k * 22); box(root, 5, .5, 22, T.walk, 22 + sx * (ROAD / 2 + 2.5), .2, z, { roughness: .9 }, .08); }
  // cross-street corner gaps are left open by construction (buildings skip x in [14.5,29.5])
  // ---------- street furniture ----------
  const lamp = (x, z, rotY) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; put(g, new THREE.CylinderGeometry(.14, .22, 11, 10), M('#2b2f3a'), 0, 5.5, 0); box(g, .22, .22, 3, '#2b2f3a', 0, 11, 1.4, {}, .08);
    const bulb = put(g, new THREE.SphereGeometry(.5, 14, 12), M('#fff4c8', { emissive: '#ffdf8a', emissiveIntensity: night ? 3 : .6 }), 0, 10.5, 2.8, false); if (night) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .55 })); sp.scale.set(7, 7, 1); sp.position.set(0, 10.5, 2.8); g.add(sp); } root.add(g); };
  const tree = (x, z, s = 1) => { const g = new THREE.Group(); g.position.set(x, 0, z); put(g, new THREE.CylinderGeometry(.45 * s, .65 * s, 5 * s, 8), M('#7a5330'), 0, 2.5 * s, 0); const c = pick(T.tree);
    [[0, 7.5, 0, 3.8], [-1.9, 6, .5, 2.8], [2, 6.3, -.4, 3], [.3, 9.4, .2, 2.5]].forEach(([a, b, d, r]) => put(g, new THREE.IcosahedronGeometry(r * s, 1), M(c, { roughness: .9, flatShading: true }), a * s, b * s, d * s)); root.add(g); };
  const bench = (x, z, rot) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; box(g, 5, .4, 1.5, '#8a5a3a', 0, 1.6, 0, {}, .1); box(g, 5, 1.6, .3, '#8a5a3a', 0, 2.6, -.7, {}, .1); for (const s of [-1, 1]) box(g, .3, 1.6, 1.3, '#333', s * 2.2, .8, 0, {}, .05); root.add(g); };
  const hydrant = (x, z) => { const g = new THREE.Group(); g.position.set(x, .4, z); put(g, new THREE.CylinderGeometry(.55, .65, 2, 12), M('#d94f4f'), 0, 1, 0); put(g, new THREE.SphereGeometry(.6, 12, 8), M('#d94f4f'), 0, 2.1, 0); box(g, 1.7, .4, .4, '#d94f4f', 0, 1.3, 0, {}, .1); root.add(g); };
  const car = (x, z, rot, c) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; box(g, 9, 2, 4.2, c, 0, 1.9, 0, { roughness: .4 }, .6); box(g, 4.6, 1.7, 3.8, c, -.4, 3.6, 0, { roughness: .4 }, .6); box(g, 4.7, 1.1, 3.9, M('#4d6882', { roughness: .15 }), -.4, 3.7, 0, {}, .4);
    for (const sx of [-2.8, 2.8]) for (const sz of [-2.1, 2.1]) { const w = put(g, new THREE.CylinderGeometry(1, 1, .8, 16), M('#1b1b1f'), sx, 1, sz); w.rotation.x = Math.PI / 2; } for (const s of [-1, 1]) box(g, .3, .6, .9, '#fff3b0', 4.55, 2.2, s * 1.3, { emissive: '#fff3b0', emissiveIntensity: night ? 2 : .3 }, .1); root.add(g); };
  for (let x = -110; x <= 110; x += 24) { if (Math.abs(x - 22) < 14) continue; lamp(x, ROAD / 2 + 1.2, Math.PI); lamp(x + 12, -ROAD / 2 - 1.2, 0); }
  for (let x = -104; x <= 104; x += 30) { if (Math.abs(x - 22) < 16) continue; tree(x + 6, ROAD / 2 + 3.4, .75); tree(x + 18, -ROAD / 2 - 3.4, .75); }
  for (let x = -98; x <= 98; x += 41) { if (Math.abs(x - 22) < 14) continue; hydrant(x, ROAD / 2 + 4); }
  let cx = -96; const parkedX = []; for (let i = 0; i < 7; i++) { cx += 22 + R() * 18; if (Math.abs(cx - 22) < 16) continue; car(cx, R() > .5 ? ROAD / 2 - 2.6 : -ROAD / 2 + 2.6, R() > .5 ? 0 : Math.PI, pick(T.cars)); }
  // parks
  for (const p of parks) {
    const z = p.side * (ROAD / 2 + WALK + 13), g = new THREE.Group(); g.position.set(p.x, 0, z); root.add(g);
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(46, 26), M(T.grass, { roughness: 1 })); pad.rotation.x = -Math.PI / 2; pad.position.y = .03; pad.receiveShadow = true; g.add(pad);
    box(g, 46, .5, 3, '#e3d8c0', 0, .3, p.side * -11, {}, .1); box(g, 3, .5, 26, '#e3d8c0', 0, .3, 0, {}, .1);                          // paths
    const f = new THREE.Group(); put(f, new THREE.CylinderGeometry(5, 5.4, 1.2, 28), M('#cfd6de'), 0, .6, 0); put(f, new THREE.CylinderGeometry(4.2, 4.2, 1.1, 28), M('#4cc3f0', { roughness: .1, emissive: '#2a8fc0', emissiveIntensity: night ? .6 : .1 }), 0, .85, 0);
    put(f, new THREE.CylinderGeometry(.6, .9, 4, 12), M('#cfd6de'), 0, 2.5, 0); put(f, new THREE.SphereGeometry(1.4, 14, 10), M('#cfd6de'), 0, 4.8, 0); put(f, new THREE.SphereGeometry(1, 12, 8), M('#9ee4ff', { transparent: true, opacity: .7 }), 0, 6.4, 0); g.add(f);
    [[-17, 6], [17, 6], [-18, -7], [18, -7], [-8, 9], [9, -9]].forEach(([a, b], i) => tree(g.position.x + a, z + b * 1.0, 1 + (i % 3) * .12));
    for (const [a, b, r] of [[-8, 0, 0], [8, 0, Math.PI], [0, 8, p.side > 0 ? 0 : Math.PI]]) { const bz = b; bench(p.x + a, z + bz, r + (b ? 0 : Math.PI / 2)); }
    for (let i = 0; i < 26; i++) { const a = (R() - .5) * 40, b = (R() - .5) * 22; if (Math.abs(a) < 7 || Math.abs(b) < 2) continue; put(root, new THREE.SphereGeometry(.45, 8, 6), M(pick(T.flowers)), p.x + a, .45, z + b, false); }
    // playground swing
    const sw = new THREE.Group(); sw.position.set(p.x - 14, 0, z - p.side * 5); for (const s of [-1, 1]) { const l = put(sw, new THREE.CylinderGeometry(.25, .25, 8, 8), M('#e05a4a'), s * 4, 4, 0); l.rotation.z = -s * .0; } put(sw, new THREE.CylinderGeometry(.25, .25, 8.5, 8), M('#e05a4a'), 0, 8, 0).rotation.z = Math.PI / 2;
    for (const s of [-1.5, 1.5]) { put(sw, new THREE.CylinderGeometry(.05, .05, 5, 4), M('#444'), s, 5.4, 0); box(sw, 1.6, .3, .9, '#ffd23f', s, 2.8, 0, {}, .1); } root.add(sw);
  }
  // town welcome arch over the road
  { const g = new THREE.Group(); g.position.set(-84, 0, 0); for (const s of [-1, 1]) box(g, 2, 16, 2, '#cfd6de', s * 10, 8, 0, {}, .3); box(g, 24, 4.5, 2.2, '#ffffff', 0, 16.2, 0, {}, .5);
    const sg = put(g, new THREE.BoxGeometry(20, 3.2, .3), M('#fff', { map: textTex('WELCOME TO ' + T.name.toUpperCase(), '#1f6a46', '#fff6d6', 1024, 128, 'bold 62px Arial'), emissive: night ? '#fff' : '#000', emissiveIntensity: night ? .4 : 0 }), 0, 16.2, 1.2); root.add(g); }
  // ---------- backdrop ----------
  for (let i = 0; i < 9; i++) { const h = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), M(T.hills, { roughness: 1 })); const s = 55 + R() * 55; h.scale.set(s * 1.7, s * .55, s); h.position.set(-210 + i * 52 + R() * 20, -s * .12, -260 - R() * 40); root.add(h); }
  for (let i = 0; i < 70; i++) { const x = -160 + R() * 320, z = -38 - R() * 90; if (T.water && z < -80) continue; tree(x, z, .9 + R() * .7); }
  if (night) { const pts = []; for (let i = 0; i < 500; i++) { const a = R() * Math.PI * 2, e = .15 + R() * 1.2; pts.push(Math.cos(a) * 400, 60 + Math.sin(e) * 300, -250 - R() * 50); } const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); root.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffffff', size: 2.4, fog: false }))); const moon = new THREE.Mesh(new THREE.SphereGeometry(14, 24, 16), new THREE.MeshBasicMaterial({ color: '#f4f1d8', fog: false })); moon.position.set(-120, 150, -280); root.add(moon); }
  else for (let i = 0; i < 8; i++) { const c = new THREE.Group(); const n = 4 + Math.floor(R() * 3); for (let k = 0; k < n; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false, transparent: true, opacity: .95 })); const r = 9 + R() * 7; s.scale.set(r * 1.3, r * .75, r * .8); s.position.set(k * 13 - n * 6, (k % 2) * 3, 0); c.add(s); } c.position.set(-200 + i * 62 + R() * 30, 85 + R() * 40, -250); root.add(c); }

  // sky + light
  const sk = document.createElement('canvas'); sk.width = 4; sk.height = 256; const sg = sk.getContext('2d'); const gr = sg.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, T.sky[0]); gr.addColorStop(1, T.sky[1]); sg.fillStyle = gr; sg.fillRect(0, 0, 4, 256); const skyTex = new THREE.CanvasTexture(sk); skyTex.colorSpace = THREE.SRGBColorSpace;
  const sun = new THREE.DirectionalLight(T.sun[0], T.sun[1]); sun.position.set(...T.sunPos); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -110, right: 110, top: 60, bottom: -60, near: 5, far: 260 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .08; sun.shadow.radius = 3; root.add(sun);
  root.add(new THREE.HemisphereLight(T.hemi[0], T.hemi[1], T.hemi[2]));
  return { root, theme: T, background: skyTex, fog: new THREE.Fog(T.fog, T.fogN, T.fogF), sun, ROAD, WALK };
}
