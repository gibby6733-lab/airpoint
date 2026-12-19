import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export { THREE, RoundedBoxGeometry, mergeGeometries };

export const D2R = Math.PI / 180;
export const S = Math.SQRT1_2;

// ---- seeded RNG (mulberry32) so every texture is deterministic
export const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ---- procedural surface textures (bump maps): fixed to UV space, no crawling
const canvasTex = (w, h, draw, repeat) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat);
  t.anisotropy = 4; return t;
};
const castTex = (seed) => canvasTex(512, 512, (g, w, h) => {
  const r = rng(seed); const id = g.createImageData(w, h);
  const base = new Float32Array(w * h); for (let i = 0; i < base.length; i++) base[i] = r();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { // 3x3 blur -> fine grain, wrap-around so tiles seamlessly
    let s = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += base[((y + dy + h) % h) * w + ((x + dx + w) % w)];
    const v = 128 + (s / 9 - 0.5) * 255 * 1.6; const k = (y * w + x) * 4; id.data[k] = id.data[k + 1] = id.data[k + 2] = v; id.data[k + 3] = 255;
  } g.putImageData(id, 0, 0);
}, 1);
const brushTex = (seed) => canvasTex(512, 512, (g, w, h) => { // fine directional machining lines
  const r = rng(seed); g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { const y = r() * h, v = 90 + r() * 80; g.strokeStyle = `rgb(${v},${v},${v})`; g.globalAlpha = 0.35; g.lineWidth = 0.6 + r(); g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + (r() - 0.5) * 1.2); g.stroke(); }
}, 1);

export function makeMaterials() {
  const cast = castTex(11), brush = brushTex(7);
  const m = (o) => new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, ...o });
  const mats = {
    cast: m({ color: '#B8BDC2', metalness: 0.88, roughness: 0.52, bumpMap: cast, bumpScale: 0.35 }),
    machined: m({ color: '#D9DEE2', metalness: 0.95, roughness: 0.25, bumpMap: brush, bumpScale: 0.25 }),
    forged: m({ color: '#828B94', metalness: 0.98, roughness: 0.34, bumpMap: cast, bumpScale: 0.3 }),
    polished: m({ color: '#D5DBE1', metalness: 1.0, roughness: 0.15 }),
    gunmetal: m({ color: '#41484F', metalness: 0.9, roughness: 0.32 }),
    bronze: m({ color: '#B79865', metalness: 0.92, roughness: 0.27 }),
    graphite: m({ color: '#24282C', metalness: 0.02, roughness: 0.7 }),
    stainless: m({ color: '#BFC3C6', metalness: 0.96, roughness: 0.27, vertexColors: true }),
    ceramic: m({ color: '#F2F0E8', metalness: 0.0, roughness: 0.21, clearcoat: 0.6, clearcoatRoughness: 0.15 }),
    manifold: m({ color: '#3a4046', metalness: 0.85, roughness: 0.42, bumpMap: cast, bumpScale: 0.25 }),
  };
  // Cutaway materials need clipping planes: separate instances so only the block is sectioned.
  mats.castCut = mats.cast.clone(); mats.castCut.name = 'castCut';
  mats.castCutZ = mats.cast.clone(); mats.castCutZ.name = 'castCutZ';
  mats.castCut.shadowSide = mats.castCutZ.shadowSide = THREE.DoubleSide;
  mats.glowCore = new THREE.MeshBasicMaterial({ color: '#FFF0C2', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  mats.glowMid = new THREE.MeshBasicMaterial({ color: '#FFB34B', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  mats.glowOuter = new THREE.MeshBasicMaterial({ color: '#E87225', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  return mats;
}

// ---- geometry helpers (all in millimetres)
export const rrShape = (w, h, r, holes = []) => { // rounded rect centred on origin
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2; r = Math.min(r, w / 2, h / 2);
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, 1.5 * Math.PI);
  for (const [hx, hy, hr] of holes) { const p = new THREE.Path(); p.absarc(hx, hy, hr, 0, Math.PI * 2, true); s.holes.push(p); }
  return s;
};
export const discShape = (r, holeR = 0, seg = 48) => {
  const s = new THREE.Shape(); s.absarc(0, 0, r, 0, Math.PI * 2, false);
  if (holeR) { const p = new THREE.Path(); p.absarc(0, 0, holeR, 0, Math.PI * 2, true); s.holes.push(p); } return s;
};
// Extrude along +Z, centred on z=0 (bevel included in the thickness budget).
export const ext = (shape, depth, bevel = 1, seg = 24) => {
  const b = Math.min(bevel, depth * 0.3);
  const g = new THREE.ExtrudeGeometry(shape, { depth: depth - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: seg });
  g.translate(0, 0, -(depth - 2 * b) / 2); return g;
};
// Shape in XY (x = p, y = z) extruded along bank-local +Y from u0 to u1.
export const slabU = (shape, u0, u1, bevel = 1.5) => {
  const g = ext(shape, u1 - u0, bevel); g.rotateX(-Math.PI / 2); g.translate(0, (u0 + u1) / 2, 0); return g;
};
export const cylZ = (r, len, seg = 32, z0 = 0) => { const g = new THREE.CylinderGeometry(r, r, len, seg); g.rotateX(Math.PI / 2); g.translate(0, 0, z0 + len / 2); return g; };
export const cylY = (r, len, seg = 32, y0 = 0) => { const g = new THREE.CylinderGeometry(r, r, len, seg); g.translate(0, y0 + len / 2, 0); return g; };
export const lathe = (pts, seg = 48) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
export const hexBolt = (af = 16, head = 8, shank = 30, r = 4) => { // along +Y, head on top
  const h = new THREE.CylinderGeometry(af * 0.577, af * 0.577, head, 6); h.translate(0, shank + head / 2, 0);
  const s = cylY(r, shank, 12, 0); return mergeGeometries([h, s]);
};
export const socketBolt = (d = 12, head = 9, shank = 30, r = 4) => {
  const h = new THREE.CylinderGeometry(d / 2, d / 2, head, 20); h.translate(0, shank + head / 2, 0);
  return mergeGeometries([h, cylY(r, shank, 12, 0)]);
};
export const sector = (rIn, rOut, a0, a1) => { // angles in degrees, CCW
  const s = new THREE.Shape(); s.absarc(0, 0, rOut, a0 * D2R, a1 * D2R, false); s.absarc(0, 0, rIn, a1 * D2R, a0 * D2R, true); s.closePath(); return s;
};
export const gearShape = (N, rp, tooth, holeR = 0, holes = []) => {
  const s = new THREE.Shape(), da = (Math.PI * 2) / N, ro = rp + tooth * 0.6, ri = rp - tooth * 0.5;
  for (let i = 0; i < N; i++) {
    const a = i * da;
    const pts = [[ri, -0.46], [ro, -0.2], [ro, 0.2], [ri, 0.46]];
    for (const [r, f] of pts) { const x = Math.cos(a + f * da) * r, y = Math.sin(a + f * da) * r; (i === 0 && r === ri && f < 0) ? s.moveTo(x, y) : s.lineTo(x, y); }
  }
  s.closePath();
  if (holeR) { const p = new THREE.Path(); p.absarc(0, 0, holeR, 0, Math.PI * 2, true); s.holes.push(p); }
  for (const [x, y, r] of holes) { const p = new THREE.Path(); p.absarc(x, y, r, 0, Math.PI * 2, true); s.holes.push(p); }
  return s;
};
export const bake = (g, pos = [0, 0, 0], rot = [0, 0, 0], scl = 1) => {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1).multiplyScalar(scl));
  const c = g.clone(); c.applyMatrix4(m); return c;
};
export class Merger { // accumulate static geometry per material, emit one mesh per material
  constructor() { this.b = new Map(); }
  add(mat, geom, pos, rot, scl) { (this.b.get(mat) ?? this.b.set(mat, []).get(mat)).push(bake(geom, pos, rot, scl)); }
  build(parent, castShadow = true) {
    for (const [mat, gs] of this.b) {
      const g = mergeGeometries(gs.map((x) => { const y = x.index ? x.toNonIndexed() : x; for (const k of Object.keys(y.attributes)) if (!['position', 'normal', 'uv'].includes(k)) y.deleteAttribute(k); if (!y.attributes.uv) y.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(y.attributes.position.count * 2), 2)); return y; }));
      const mesh = new THREE.Mesh(g, mat); mesh.castShadow = castShadow; mesh.receiveShadow = true; parent.add(mesh);
    } this.b.clear();
  }
}
export const mesh = (g, mat, parent, { cast = true, recv = true } = {}) => { const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = recv; parent?.add(m); return m; };
export const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (6 * x - 15) + 10); };
