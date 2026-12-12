// Shared helpers for the town generator: seeded rng, cached materials/geometry, procedural textures.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const shade = (hex, f) => { const c = new THREE.Color(hex); c.multiplyScalar(f); return '#' + c.getHexString(); };

const mats = new Map();
export const M = (c, o = {}) => { const k = c + JSON.stringify(o); if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .85, metalness: 0 }, o))); return mats.get(k); };
export const unique = (o) => new THREE.MeshStandardMaterial(o);   // for textured one-offs (signs)

const gcache = new Map();
export function RB(w, h, d, r = .2) {
  const k = [w, h, d, r].map((v) => +v.toFixed(3)).join(); let g = gcache.get(k);
  if (!g) { g = (Math.min(w, h, d) < 1.4 || r < .07) ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 2, Math.min(r, Math.min(w, h, d) / 2 - .01)); gcache.set(k, g); }
  return g;
}
export const put = (parent, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
export const box = (p, w, h, d, c, x, y, z, o, r = .2) => put(p, RB(w, h, d, r), typeof c === 'string' ? M(c, o) : c, x, y, z);
// box whose UVs are scaled so a texture tiles every `k` world units
export function uvBox(p, w, h, d, mat, x, y, z, r = .3, k = 10) {
  const g = new THREE.BufferGeometry().copy(RB(w, h, d, r)); const uv = g.attributes.uv, su = Math.max(w, d) / k, sv = h / k;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return put(p, g, mat, x, y, z);
}
// flat horizontal plane with N x M texture tiles
export function planeT(p, w, d, mat, x, y, z, tu, tv) {
  const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * tu, uv.getY(i) * tv);
  const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.receiveShadow = true; p.add(m); return m;
}

// ---------- textures ----------
// Every surface texture is drawn twice: colour + a height map (used as a bump map) so bricks, mortar, pavers, shingles and
// planks catch the sun like the engine-lit surfaces in a platform recording.
const tcache = new Map();
function ctex(key, size, draw) {
  if (tcache.has(key)) return tcache.get(key);
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = size; return c; }, cc = mk(), hc = mk();
  draw(cc.getContext('2d'), size, hc.getContext('2d'));
  const wrap = (t, srgb) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const out = { map: wrap(new THREE.CanvasTexture(cc), true), bump: wrap(new THREE.CanvasTexture(hc), false) }; tcache.set(key, out); return out;
}
const texMat = (key, t, o = {}) => { if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial(Object.assign({ color: '#ffffff', map: t.map, bumpMap: t.bump, bumpScale: 1.6, roughness: .9 }, o))); return mats.get(key); };
const grain = (g, s, r, n, a = .06, sz = 3) => { for (let i = 0; i < n; i++) { g.fillStyle = r() > .5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a * 1.2})`; const z = 1 + r() * sz; g.fillRect(r() * s, r() * s, z, z); } };
export function wallMat(kind, color) {
  const key = 'wall:' + kind + color; if (mats.has(key)) return mats.get(key); const r = rng(color.length * 977 + kind.length * 131 + color.charCodeAt(2));
  const t = ctex(key, 512, (g, s, h) => {
    g.fillStyle = color; g.fillRect(0, 0, s, s); h.fillStyle = '#808080'; h.fillRect(0, 0, s, s);
    if (kind === 'brick') { // 8 courses x 4.5 bricks per tile: mortar recessed, each brick with its own tone and a soft bevel
      const bw = 112, bh = 32; g.fillStyle = shade(color, 1.28); g.fillRect(0, 0, s, s); h.fillStyle = '#202020'; h.fillRect(0, 0, s, s);
      for (let y = 0; y < s / bh; y++) for (let x = -1; x < s / bw + 1; x++) { const bx = x * bw + (y % 2) * (bw / 2), by = y * bh, tone = .8 + r() * .3; g.fillStyle = shade(color, tone); g.fillRect(bx + 3, by + 3, bw - 6, bh - 6); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(bx + 3, by + 3, bw - 6, 3); g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(bx + 3, by + bh - 6, bw - 6, 3); const hv = 175 + r() * 50; h.fillStyle = `rgb(${hv},${hv},${hv})`; h.fillRect(bx + 3, by + 3, bw - 6, bh - 6); }
      grain(g, s, r, 3500, .05, 3); }
    else if (kind === 'stone') { // cut-stone courses (town hall / library / school)
      const rows = [64, 96, 64, 80, 64, 96, 48], tones = [.92, 1, 1.06, .96]; let y = 0; g.fillStyle = shade(color, .7); g.fillRect(0, 0, s, s); h.fillStyle = '#1c1c1c'; h.fillRect(0, 0, s, s);
      for (let k = 0; y < s; k++) { const rh = rows[k % rows.length]; let x = -(r() * 100) | 0; while (x < s) { const bw = 90 + (r() * 90 | 0); g.fillStyle = shade(color, tones[(r() * 4) | 0] * (.94 + r() * .1)); g.fillRect(x + 2, y + 2, bw - 4, rh - 4); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x + 2, y + 2, bw - 4, 3); const hv = 170 + r() * 60; h.fillStyle = `rgb(${hv},${hv},${hv})`; h.fillRect(x + 3, y + 3, bw - 6, rh - 6); x += bw; } y += rh; }
      grain(g, s, r, 4500, .07, 4); }
    else if (kind === 'siding') { const ph = 42; for (let y = 0; y * ph < s; y++) { g.fillStyle = shade(color, .96 + (y % 2) * .04); g.fillRect(0, y * ph, s, ph); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, y * ph + ph - 5, s, 5); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(0, y * ph, s, 3); const gr = h.createLinearGradient(0, y * ph, 0, y * ph + ph); gr.addColorStop(0, '#d0d0d0'); gr.addColorStop(.85, '#a0a0a0'); gr.addColorStop(1, '#202020'); h.fillStyle = gr; h.fillRect(0, y * ph, s, ph); } grain(g, s, r, 1200, .04, 2); }
    else { // stucco / plaster: fine mottling + trowel marks
      grain(g, s, r, 5000, .06, 5); for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(${r() > .5 ? '255,255,255' : '0,0,0'},.04)`; g.lineWidth = 6 + r() * 10; g.beginPath(); const x = r() * s, y = r() * s; g.moveTo(x, y); g.quadraticCurveTo(x + 60, y + r() * 40 - 20, x + 140, y + r() * 30 - 15); g.stroke(); }
      for (let i = 0; i < 6000; i++) { const hv = 100 + r() * 60; h.fillStyle = `rgb(${hv},${hv},${hv})`; h.fillRect(r() * s, r() * s, 2 + r() * 3, 2 + r() * 3); } }
  });
  return texMat(key, t, { bumpScale: kind === 'brick' || kind === 'stone' ? 2.4 : 1.4 });
}
export function roofMat(color) {
  const key = 'roof:' + color; if (mats.has(key)) return mats.get(key); const r = rng(color.charCodeAt(3) * 31);
  const t = ctex(key, 512, (g, s, h) => { g.fillStyle = shade(color, .62); g.fillRect(0, 0, s, s); h.fillStyle = '#181818'; h.fillRect(0, 0, s, s); const rh = 48, bw = 96;
    for (let y = 0; y * rh < s + rh; y++) for (let x = -1; x < s / bw + 1; x++) { const bx = x * bw + (y % 2) * bw / 2, by = y * rh, tone = .86 + r() * .28; g.fillStyle = shade(color, tone); g.beginPath(); g.roundRect(bx + 3, by + 3, bw - 6, rh + 6, 8); g.fill(); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(bx + 6, by + 4, bw - 12, 3); const gr = h.createLinearGradient(0, by, 0, by + rh + 6); gr.addColorStop(0, '#f0f0f0'); gr.addColorStop(1, '#303030'); h.fillStyle = gr; h.fillRect(bx + 3, by + 3, bw - 6, rh); }
    grain(g, s, r, 1500, .05, 3); });
  return texMat(key, t, { roughness: .78, bumpScale: 2.2 });
}
export function groundMat(kind, color, repeatU = 1) {
  const key = 'g:' + kind + color; if (mats.has(key)) return mats.get(key); const r = rng(kind.length * 17);
  const t = ctex(key, 512, (g, s, h) => {
    g.fillStyle = color; g.fillRect(0, 0, s, s); h.fillStyle = '#808080'; h.fillRect(0, 0, s, s);
    if (kind === 'asphalt') { grain(g, s, r, 9000, .05, 3); for (let i = 0; i < 4000; i++) { const hv = 90 + r() * 90; h.fillStyle = `rgb(${hv},${hv},${hv})`; h.fillRect(r() * s, r() * s, 1 + r() * 3, 1 + r() * 3); } g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.beginPath(); let x = r() * s, y = r() * s; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += r() * 50 - 25; y += r() * 50 - 5; g.lineTo(x, y); } g.stroke(); } }
    else if (kind === 'walk') { // staggered pavers, each its own tone, joints recessed
      const pw = 128, ph = 64; g.fillStyle = shade(color, .62); g.fillRect(0, 0, s, s); h.fillStyle = '#101010'; h.fillRect(0, 0, s, s);
      for (let y = 0; y < s / ph; y++) for (let x = -1; x < s / pw + 1; x++) { const bx = x * pw + (y % 2) * pw / 2, by = y * ph, tone = .88 + r() * .2, warm = r() > .5; g.fillStyle = shade(color, tone); g.fillRect(bx + 3, by + 3, pw - 6, ph - 6); g.fillStyle = warm ? 'rgba(255,214,170,.10)' : 'rgba(170,200,255,.10)'; g.fillRect(bx + 3, by + 3, pw - 6, ph - 6); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(bx + 3, by + 3, pw - 6, 2); const hv = 170 + r() * 50; h.fillStyle = `rgb(${hv},${hv},${hv})`; h.fillRect(bx + 3, by + 3, pw - 6, ph - 6); }
      grain(g, s, r, 3000, .05, 3); }
    else if (kind === 'grass') { for (let i = 0; i < 9000; i++) { const x = r() * s, y = r() * s, l = 5 + r() * 9; g.strokeStyle = r() > .5 ? 'rgba(255,255,255,.10)' : 'rgba(0,50,0,.14)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 4 - 2, y - l); g.stroke(); const hv = 110 + r() * 100; h.fillStyle = `rgb(${hv},${hv},${hv})`; h.fillRect(x, y - l, 2, l); } for (let i = 0; i < 18; i++) { g.fillStyle = 'rgba(255,255,255,.04)'; g.beginPath(); g.arc(r() * s, r() * s, 20 + r() * 40, 0, 7); g.fill(); } }
    else if (kind === 'plank') { for (let y = 0; y < 8; y++) { g.fillStyle = shade(color, .88 + r() * .24); g.fillRect(0, y * 64, s, 60); for (let k = 0; k < 14; k++) { g.strokeStyle = 'rgba(0,0,0,.07)'; g.lineWidth = 1.5; g.beginPath(); const yy = y * 64 + 4 + r() * 52; g.moveTo(0, yy); g.bezierCurveTo(s * .3, yy + r() * 6 - 3, s * .6, yy + r() * 6 - 3, s, yy); g.stroke(); } h.fillStyle = `rgb(${150 + r() * 40},${150 + r() * 40},${150 + r() * 40})`; h.fillRect(0, y * 64, s, 60); } }
    else if (kind === 'lot') { grain(g, s, r, 4500, .05, 3); g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 3; g.strokeRect(0, 0, s, s); for (let i = 0; i < 2500; i++) { const hv = 100 + r() * 80; h.fillStyle = `rgb(${hv},${hv},${hv})`; h.fillRect(r() * s, r() * s, 2, 2); } }
  });
  return texMat(key, t, { roughness: kind === 'asphalt' ? .95 : 1, bumpScale: kind === 'walk' ? 2.6 : kind === 'grass' ? .9 : 1.2 });
}
export function textTex(text, bg, fg, w = 512, h = 128, font = 'bold 70px Arial', border = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  if (border) { g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16); } g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function stripeTex(c1, c2, n = 8) { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? c2 : c1; g.fillRect(i * 256 / n, 0, 256 / n, 64); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
export function glowTex() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,235,170,1)'); gr.addColorStop(.35, 'rgba(255,215,120,.45)'); gr.addColorStop(1, 'rgba(255,200,100,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); }
