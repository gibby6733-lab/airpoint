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
const tcache = new Map();
function ctex(key, size, draw, repeat) {
  if (tcache.has(key)) return tcache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size); const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) t.repeat.set(repeat, repeat); tcache.set(key, t); return t;
}
const texMat = (key, tex, o = {}) => { if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial(Object.assign({ color: '#ffffff', map: tex, roughness: .9 }, o))); return mats.get(key); };
export function wallMat(kind, color) {
  const key = 'wall:' + kind + color; if (mats.has(key)) return mats.get(key); const r = rng(color.length * 977 + kind.length * 131 + color.charCodeAt(2));
  const t = ctex(key, 256, (g, s) => {
    g.fillStyle = color; g.fillRect(0, 0, s, s);
    if (kind === 'brick') { g.fillStyle = shade(color, .62); for (let y = 0; y < 16; y++) for (let x = -1; x < 4; x++) { const bx = x * 64 + (y % 2) * 32, by = y * 16; g.fillStyle = shade(color, .86 + r() * .26); g.fillRect(bx + 2, by + 2, 60, 12); } g.strokeStyle = 'rgba(255,248,235,.55)'; g.lineWidth = 2.5; for (let y = 0; y <= 16; y++) { g.beginPath(); g.moveTo(0, y * 16); g.lineTo(s, y * 16); g.stroke(); } for (let y = 0; y < 16; y++) for (let x = 0; x < 5; x++) { g.beginPath(); g.moveTo(x * 64 + (y % 2) * 32, y * 16); g.lineTo(x * 64 + (y % 2) * 32, y * 16 + 16); g.stroke(); } }
    else if (kind === 'siding') { for (let y = 0; y < 8; y++) { g.fillStyle = shade(color, .97 + (y % 2) * .03); g.fillRect(0, y * 32, s, 32); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, y * 32 + 28, s, 4); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, y * 32, s, 2); } }
    else { for (let i = 0; i < 1400; i++) { g.fillStyle = r() > .5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.06)'; const z = 2 + r() * 5; g.fillRect(r() * s, r() * s, z, z); } }
  });
  return texMat(key, t);
}
export function roofMat(color) {
  const key = 'roof:' + color; if (mats.has(key)) return mats.get(key); const r = rng(color.charCodeAt(3) * 31);
  const t = ctex(key, 256, (g, s) => { g.fillStyle = shade(color, .7); g.fillRect(0, 0, s, s); for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { const bx = x * 64 + (y % 2) * 32, by = y * 32; g.fillStyle = shade(color, .88 + r() * .24); g.beginPath(); g.moveTo(bx + 1, by); g.lineTo(bx + 63, by); g.lineTo(bx + 63, by + 22); g.quadraticCurveTo(bx + 32, by + 38, bx + 1, by + 22); g.fill(); } }, 1 / 8);
  return texMat(key, t, { roughness: .8 });
}
export function groundMat(kind, color, repeatU = 1) {
  const key = 'g:' + kind + color; if (mats.has(key)) return mats.get(key); const r = rng(kind.length * 17);
  const t = ctex(key, 256, (g, s) => {
    g.fillStyle = color; g.fillRect(0, 0, s, s);
    if (kind === 'asphalt') { for (let i = 0; i < 3500; i++) { g.fillStyle = r() > .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.07)'; g.fillRect(r() * s, r() * s, 2 + r() * 3, 2 + r() * 3); } g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.beginPath(); let x = r() * s, y = r() * s; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - .5) * 60; y += (r() - .5) * 60; g.lineTo(x, y); } g.stroke(); } }
    else if (kind === 'walk') { g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 3; for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, s); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(s, i * 128); g.stroke(); } for (let i = 0; i < 700; i++) { g.fillStyle = r() > .5 ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.05)'; g.fillRect(r() * s, r() * s, 3, 3); } }
    else if (kind === 'grass') { for (let i = 0; i < 2600; i++) { g.fillStyle = r() > .5 ? 'rgba(255,255,255,.07)' : 'rgba(0,40,0,.09)'; g.fillRect(r() * s, r() * s, 2, 5 + r() * 5); } }
    else if (kind === 'plank') { for (let y = 0; y < 8; y++) { g.fillStyle = shade(color, .9 + r() * .2); g.fillRect(0, y * 32, s, 30); } }
    else if (kind === 'lot') { for (let i = 0; i < 1500; i++) { g.fillStyle = r() > .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.06)'; g.fillRect(r() * s, r() * s, 3, 3); } g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 3; g.strokeRect(0, 0, s, s); }
  });
  return texMat(key, t, { roughness: kind === 'asphalt' ? .95 : 1 });
}
export function textTex(text, bg, fg, w = 512, h = 128, font = 'bold 70px Arial', border = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  if (border) { g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16); } g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function stripeTex(c1, c2, n = 8) { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? c2 : c1; g.fillRect(i * 256 / n, 0, 256 / n, 64); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
export function glowTex() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,235,170,1)'); gr.addColorStop(.35, 'rgba(255,215,120,.45)'); gr.addColorStop(1, 'rgba(255,200,100,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); }
