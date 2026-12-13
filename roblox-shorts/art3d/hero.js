// Hero assets + story sets for richer episodes: an original creature, bedroom set, haunted-house street, park with gazebo + crowd,
// plus textured wood/quilt materials, ladder, lantern. All procedural (no external files). Units ~ studs (character ~5.3 tall).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { wallMat, roofMat } from './town_kit.js';

export function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
const RB = (w, h, d, r = .08, s = 3) => new RoundedBoxGeometry(w, h, d, s, r);
function put(p, geo, mat, x = 0, y = 0, z = 0, shadow = true) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; p.add(m); return m; }
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .8, ...o });

// two canvases (colour + height) -> material with bump
function texMat(size, draw, o = {}, rep = [1, 1]) {
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = size; return c; }, cc = mk(), hc = mk(); draw(cc.getContext('2d'), size, hc.getContext('2d'));
  const w = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return new THREE.MeshStandardMaterial({ map: w(cc, true), bumpMap: w(hc, false), bumpScale: o.bump ?? 2, roughness: o.rough ?? .85, metalness: o.metal ?? 0, ...(o.extra || {}) });
}
const shadeC = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); };

// ---------- wood planks with nails / knots / weathering ----------
export function plankMat(color = '#5a4636', o = {}) {
  const { rows = 8, rep = [1, 1], vertical = false, nails = true } = o;
  return texMat(512, (g, s, h) => {
    const r = rng(o.seed || 3), ph = s / rows; g.fillStyle = shadeC(color, .5); g.fillRect(0, 0, s, s); h.fillStyle = '#101010'; h.fillRect(0, 0, s, s);
    for (let y = 0; y < rows; y++) { let x = -r() * 200; while (x < s) { const len = 160 + r() * 260, tone = .78 + r() * .4; g.fillStyle = shadeC(color, tone); g.fillRect(x + 2, y * ph + 2, len - 4, ph - 4); h.fillStyle = '#9a9a9a'; h.fillRect(x + 2, y * ph + 2, len - 4, ph - 4);
        for (let k = 0; k < 14; k++) { const gy = y * ph + 4 + r() * (ph - 8); g.strokeStyle = `rgba(${r() > .5 ? '0,0,0' : '255,255,255'},.10)`; g.lineWidth = 1 + r() * 1.6; g.beginPath(); g.moveTo(x + 4, gy); g.bezierCurveTo(x + len * .3, gy + r() * 5 - 2.5, x + len * .6, gy + r() * 5 - 2.5, x + len - 4, gy); g.stroke(); h.strokeStyle = 'rgba(0,0,0,.35)'; h.lineWidth = 1; h.beginPath(); h.moveTo(x + 4, gy); h.lineTo(x + len - 4, gy); h.stroke(); }
        if (r() < .35) { const kx = x + 30 + r() * (len - 60), ky = y * ph + ph / 2; g.fillStyle = shadeC(color, .4); g.beginPath(); g.ellipse(kx, ky, 9, 5, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.stroke(); h.fillStyle = '#303030'; h.beginPath(); h.ellipse(kx, ky, 8, 4, 0, 0, 7); h.fill(); }
        if (nails) for (const nx of [x + 12, x + len - 12]) { g.fillStyle = 'rgba(20,20,24,.8)'; g.beginPath(); g.arc(nx, y * ph + ph / 2, 3, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(nx - 1, y * ph + ph / 2 - 2, 1.5, 1.5); h.fillStyle = '#e0e0e0'; h.beginPath(); h.arc(nx, y * ph + ph / 2, 3, 0, 7); h.fill(); }
        x += len; } }
    for (let i = 0; i < 2500; i++) { g.fillStyle = r() > .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.07)'; g.fillRect(r() * s, r() * s, 2, 2); }
  }, { bump: o.bump ?? 2.2, rough: .9 }, rep);
}

// ---------- patchwork quilt ----------
export function quiltMat(rep = [1, 1]) {
  return texMat(512, (g, s, h) => {
    const r = rng(11), cols = ['#f2c230', '#e84b4b', '#3f8fe0', '#3fb56a', '#f08ab0', '#ff8a3d', '#8a6be0', '#ffffff'], n = 6, c = s / n; h.fillStyle = '#808080'; h.fillRect(0, 0, s, s);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const col = cols[(r() * cols.length) | 0]; g.fillStyle = col; g.fillRect(i * c, j * c, c, c); const k = (r() * 4) | 0;
      g.fillStyle = 'rgba(255,255,255,.28)'; if (k === 0) { g.beginPath(); g.moveTo(i * c, j * c); g.lineTo(i * c + c, j * c); g.lineTo(i * c, j * c + c); g.fill(); } else if (k === 1) { g.beginPath(); g.arc(i * c + c / 2, j * c + c / 2, c * .3, 0, 7); g.fill(); } else if (k === 2) { for (let q = 0; q < 4; q++) g.fillRect(i * c, j * c + q * c / 4, c, c / 8); }
      g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 3; g.setLineDash([6, 5]); g.strokeRect(i * c + 5, j * c + 5, c - 10, c - 10); g.setLineDash([]);
      h.fillStyle = '#b0b0b0'; h.fillRect(i * c + 3, j * c + 3, c - 6, c - 6); h.strokeStyle = '#303030'; h.lineWidth = 3; h.strokeRect(i * c + 1, j * c + 1, c - 2, c - 2); }
    for (let i = 0; i < 6000; i++) { g.fillStyle = r() > .5 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.07)'; g.fillRect(r() * s, r() * s, 2, 2); }
  }, { bump: 3, rough: .95 }, rep);
}

function crackTex(base, line, n = 22, seed = 4) { // returns [colourCanvasTexture, heightCanvasTexture]
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = 512; return c; }, cc = mk(), hc = mk(), g = cc.getContext('2d'), h = hc.getContext('2d'), r = rng(seed);
  const gr = g.createLinearGradient(0, 0, 512, 512); gr.addColorStop(0, shadeC(base, 1.1)); gr.addColorStop(1, shadeC(base, .82)); g.fillStyle = gr; g.fillRect(0, 0, 512, 512); h.fillStyle = '#909090'; h.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(${r() > .5 ? '255,255,255' : '10,20,60'},${.03 + r() * .06})`; g.beginPath(); g.arc(r() * 512, r() * 512, 10 + r() * 50, 0, 7); g.fill(); }
  for (let i = 0; i < n; i++) { let x = r() * 512, y = r() * 512, a = r() * 6.28; g.strokeStyle = line; h.strokeStyle = '#101010'; g.lineWidth = 1 + r() * 2.5; h.lineWidth = g.lineWidth + 1; g.beginPath(); h.beginPath(); g.moveTo(x, y); h.moveTo(x, y);
    for (let k = 0; k < 14; k++) { a += (r() - .5) * 1.1; x += Math.cos(a) * (14 + r() * 22); y += Math.sin(a) * (14 + r() * 22); g.lineTo(x, y); h.lineTo(x, y); if (r() < .15) { g.stroke(); h.stroke(); g.beginPath(); h.beginPath(); g.moveTo(x, y); h.moveTo(x, y); a += (r() - .5) * 2; } } g.stroke(); h.stroke(); }
  for (let i = 0; i < 4000; i++) { g.fillStyle = r() > .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,20,.08)'; g.fillRect(r() * 512, r() * 512, 2, 2); }
  const w = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return [w(cc, true), w(hc, false)];
}

// tapered tube along a curve (r0 at start -> r1 at end)
function taperTube(pts, r0, r1, radial = 10, tub = 36) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), geo = new THREE.TubeGeometry(curve, tub, 1, radial, false), pos = geo.attributes.position;
  for (let i = 0; i <= tub; i++) { const t = i / tub, c = curve.getPointAt(t), rr = r0 + (r1 - r0) * Math.pow(t, .9); for (let j = 0; j <= radial; j++) { const k = i * (radial + 1) + j; pos.setXYZ(k, c.x + (pos.getX(k) - c.x) * rr, c.y + (pos.getY(k) - c.y) * rr, c.z + (pos.getZ(k) - c.z) * rr); } }
  geo.computeVertexNormals(); return geo;
}

// ======================= THE CREATURE ("the Hollow Postmaster", original design) =======================
export function makeCreature() {
  const g = new THREE.Group(), api = { group: g };
  const [bc, bh] = crackTex('#7f89a6', '#0c1230', 34, 4), [dc, dh] = crackTex('#1c2450', '#080a1c', 14, 9);
  const bone = new THREE.MeshPhysicalMaterial({ map: bc, bumpMap: bh, bumpScale: 2.2, roughness: .5, clearcoat: .35, clearcoatRoughness: .4, emissive: '#10183a', emissiveIntensity: .25 });
  const skin = new THREE.MeshPhysicalMaterial({ map: dc, bumpMap: dh, bumpScale: 1.6, roughness: .38, clearcoat: .7, clearcoatRoughness: .3, emissive: '#101a48', emissiveIntensity: .5, color: '#c8d0ff' });
  const claw = new THREE.MeshPhysicalMaterial({ color: '#0a0b14', roughness: .2, metalness: .1, clearcoat: 1, emissive: '#101530', emissiveIntensity: .4 });
  const tooth = new THREE.MeshStandardMaterial({ color: '#f1efe4', roughness: .35, emissive: '#2a2a24', emissiveIntensity: .25 });
  const gum = new THREE.MeshStandardMaterial({ color: '#4a0f1a', roughness: .5, emissive: '#2a0610', emissiveIntensity: .4 });
  // head
  const head = new THREE.Group(); g.add(head); api.head = head;
  const hg = new THREE.SphereGeometry(1, 72, 54), hp = hg.attributes.position, dent = (v, cx, cy, cz, sig, depth) => { const d2 = (v.x - cx) ** 2 + (v.y - cy) ** 2 + (v.z - cz) ** 2; return -depth * Math.exp(-d2 / (sig * sig)); };
  for (let i = 0; i < hp.count; i++) { const v = V(hp.getX(i), hp.getY(i), hp.getZ(i)), n = v.clone(); let d = 0;
    for (const s of [-1, 1]) { d += dent(n, s * .42, .2, .86, .34, .42); d += dent(n, s * .66, -.3, .72, .36, .26); d += .08 * Math.exp(-((n.y - .5) ** 2) / .02) * (n.z > 0 ? 1 : 0); }
    d += dent(n, 0, -.06, .98, .17, .22); d += .05 * Math.sin(n.x * 9) * Math.sin(n.y * 7);
    v.multiplyScalar(1 + d); v.x *= .8; v.y *= 1.32; v.z *= 1.05; hp.setXYZ(i, v.x, v.y, v.z); }
  hg.computeVertexNormals(); put(head, hg, bone, 0, 0, 0); head.children[0].scale.setScalar(1.35);
  // eyes (sunk in sockets)
  const eyeTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); const gr = x.createRadialGradient(128, 128, 6, 128, 128, 120); gr.addColorStop(0, '#0a0a08'); gr.addColorStop(.18, '#0a0a08'); gr.addColorStop(.22, '#d6cf6a'); gr.addColorStop(.7, '#8a8a38'); gr.addColorStop(1, '#2a2a10'); x.fillStyle = gr; x.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const eyeM = new THREE.MeshPhysicalMaterial({ map: eyeTex, roughness: .08, clearcoat: 1, emissive: '#8a8a30', emissiveMap: eyeTex, emissiveIntensity: .75 });
  api.eyes = []; for (const s of [-1, 1]) { const e = put(head, new THREE.SphereGeometry(.33, 28, 20), eyeM, s * .56, .26, 1.02, false); e.rotation.y = -s * .35; api.eyes.push(e); }
  // nose slits
  for (const s of [-1, 1]) { const n = put(head, new THREE.SphereGeometry(.07, 8, 8), std('#05060c'), s * .09, -.14, 1.34, false); n.scale.set(.6, 1.7, .5); }
  // upper teeth
  const toothAt = (parent, x, y, z, h, rad, tilt = 0, flip = false) => { const t = put(parent, new THREE.ConeGeometry(rad, h, 7), tooth, x, y, z, false); t.rotation.set(flip ? 0 : PI, 0, tilt); return t; };
  const upper = new THREE.Group(); head.add(upper); put(upper, new THREE.TorusGeometry(.66, .09, 8, 40, PI), gum, 0, -.66, .78, false).rotation.set(PI / 2, 0, PI);
  upper.children[0].scale.set(1, 1.15, 1);
  for (let i = 0; i < 17; i++) { const a = PI + (i / 16) * PI, x = Math.cos(a) * .66, z = .78 + Math.sin(a) * -.74 * 1.0; const big = i % 4 === 2; toothAt(upper, x, -.7 - (big ? .12 : 0), z * 1.0 + .0, big ? .5 : .3, big ? .058 : .045, 0, false); }
  // jaw
  const jaw = new THREE.Group(); jaw.position.set(0, -.68, .1); head.add(jaw); api.jaw = jaw;
  const jg = new THREE.SphereGeometry(1, 40, 24, 0, PI * 2, PI * .5, PI * .5); put(jaw, jg, bone, 0, -.02, .38).scale.set(.78, .56, .98); put(jaw, new THREE.CircleGeometry(.77, 26), gum, 0, .08, .35, false).rotation.x = -PI / 2;
  for (let i = 0; i < 15; i++) { const a = (i / 14) * PI, x = Math.cos(a) * .74, z = .35 + Math.sin(a) * .9; const big = i % 4 === 1; toothAt(jaw, x, .12 + (big ? .08 : 0), z, big ? .55 : .3, big ? .06 : .045, 0, true); }
  const hornG = new THREE.ConeGeometry(.12, 1.1, 7); for (let i = 0; i < 7; i++) { const a = -PI * .5 + (i - 3) * .32; const h = put(head, hornG, bone, Math.sin(a) * .5 + 0, 1.28 - Math.abs(i - 3) * .06, -.3 + Math.cos(a) * -.1, false); h.rotation.set(-.4 - Math.abs(i - 3) * .06, 0, -(i - 3) * .22); h.scale.setScalar(.7 + (3 - Math.abs(i - 3)) * .2); }
  // neck + body
  put(g, taperTube([[0, -1.1, -.2], [0, -2.2, -.6], [.1, -3.6, -.9], [0, -5.4, -.8]], .45, .8, 12, 28), skin, 0, 0, 0);
  put(g, new THREE.SphereGeometry(1, 24, 16), skin, 0, -5.0, -.85).scale.set(1.15, 1.5, .8);
  // arms: spider-like long limbs
  const arm = (s) => { const A = new THREE.Group(); g.add(A);
    put(A, taperTube([[s * .7, -3.5, -.7], [s * 2.6, -3.0, -.2], [s * 4.8, -5.2, .9], [s * 5.6, -8.4, 1.9]], .36, .17, 10, 32), skin);
    const wrist = V(s * 5.6, -8.4, 1.9); put(A, new THREE.SphereGeometry(.34, 14, 10), skin, wrist.x, wrist.y, wrist.z);
    for (let f = 0; f < 4; f++) { const ang = (f - 1.5) * .36; put(A, taperTube([[wrist.x, wrist.y, wrist.z], [wrist.x + s * .3 + ang * 1.0, wrist.y - 1.0, wrist.z + .4], [wrist.x + s * .2 + ang * 1.8, wrist.y - 2.0, wrist.z + .9]], .12, .05, 6, 12), skin);
      const tip = put(A, new THREE.ConeGeometry(.07, .5, 6), claw, wrist.x + s * .2 + ang * 1.85, wrist.y - 2.3, wrist.z + 1.0, false); tip.rotation.set(PI - .2, 0, -ang * .3); }
    return A; };
  arm(-1); arm(1);
  // wings
  const memb = new THREE.MeshStandardMaterial({ color: '#141a40', roughness: .6, emissive: '#0a1030', emissiveIntensity: .5, side: THREE.DoubleSide, transparent: true, opacity: .93 });
  for (const s of [-1, 1]) { const sh = V(s * .6, -3.2, -1.2), wr = V(s * 6.5, 1.5, -2.0), tips = [V(s * 12, 5.5, -3.2), V(s * 12.5, -.5, -3.0), V(s * 10.5, -5.8, -2.4), V(s * 6, -8.6, -1.8)];
    put(g, taperTube([[sh.x, sh.y, sh.z], [s * 3.5, -.6, -1.8], [wr.x, wr.y, wr.z]], .22, .13, 8, 16), skin);
    for (const t of tips) put(g, taperTube([[wr.x, wr.y, wr.z], [(wr.x + t.x) / 2, (wr.y + t.y) / 2 + .6, (wr.z + t.z) / 2], [t.x, t.y, t.z]], .1, .04, 6, 14), skin);
    const pos = [], push = (a) => pos.push(a.x, a.y, a.z); const ring = [wr, ...tips, V(s * .7, -6.2, -1.0)]; for (let k = 0; k < ring.length - 1; k++) { push(sh); push(ring[k]); push(ring[k + 1]); }
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); mg.computeVertexNormals(); put(g, mg, memb, 0, 0, 0, false); }
  api.setJaw = (o) => { jaw.rotation.x = o; };
  api.headOnly = (on) => { g.children.forEach((c) => { c.visible = !on || c === head; }); };
  g.scale.setScalar(1.0); return api;
}

// ======================= HOUSES =======================
export function makeHouse(o = {}) {
  const { w = 11, h = 9, d = 9, wall = '#c9a98a', trim = '#f4efe4', roof = '#4a3a52', kind = 'siding', shutters = '#2f6a4a', boards = false, tower = false, glow = false, dark = false, door = '#6a3a2a' } = o;
  const g = new THREE.Group(), wm = wallMat(kind === 'plank' ? 'siding' : kind, wall);
  const wallM = kind === 'plank' ? plankMat(wall, { rows: 12, rep: [1, 1] }) : wm;
  const body = put(g, RB(w, h, d, .15, 3), wallM, 0, h / 2, 0); const tex = wallM.map; if (tex && tex.repeat) { /* wallMat tiles by uv */ }
  const uv = body.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (w / 6), uv.getY(i) * (h / 6));
  // gabled roof (two slabs) + gable fill
  const roofM = roofMat(roof); const rise = h * .42, run = w / 2 + .7, len = Math.hypot(run, rise), ang = Math.atan2(rise, run);
  for (const s of [-1, 1]) { const slab = put(g, RB(len, .45, d + 1.4, .1, 2), roofM, s * (run / 2 - .35), h + rise / 2 - .1, 0); slab.rotation.z = -s * ang; }
  const gable = new THREE.Shape(); gable.moveTo(-w / 2, 0); gable.lineTo(w / 2, 0); gable.lineTo(0, rise); gable.closePath(); const gg = new THREE.ShapeGeometry(gable);
  for (const s of [-1, 1]) { const m = put(g, gg, wallM, 0, h, s * (d / 2 + .02), false); if (s < 0) m.rotation.y = PI; }
  // front face is +z. windows, door, porch
  const glass = new THREE.MeshStandardMaterial({ color: '#0b1226', roughness: .08, metalness: .2, emissive: glow ? '#ffb347' : '#04060f', emissiveIntensity: glow ? 1.2 : .3 });
  const trimM = std(trim, { roughness: .6 }), shutM = std(shutters, { roughness: .7 });
  const win = (x, y, lit = false, board = false) => { put(g, RB(2.9, 3.5, .35, .05, 2), trimM, x, y, d / 2 + .05); put(g, RB(2.3, 2.9, .2, .03, 2), lit ? new THREE.MeshStandardMaterial({ color: '#ffd98a', emissive: '#ffb347', emissiveIntensity: 1.6 }) : glass, x, y, d / 2 + .2, false);
    put(g, RB(.14, 2.9, .12, .02, 1), trimM, x, y, d / 2 + .3, false); put(g, RB(2.3, .14, .12, .02, 1), trimM, x, y, d / 2 + .3, false);
    if (shutters && !board) for (const s of [-1, 1]) put(g, RB(.95, 3.4, .22, .04, 2), shutM, x + s * 2.0, y, d / 2 + .12);
    if (board) { const bm = plankMat('#6a4f38', { rows: 2, rep: [1, 1] }); for (const [yy, rz] of [[y + .85, .12], [y, -.1], [y - .9, .07]]) { const b = put(g, RB(3.6, .5, .12, .02, 1), bm, x, yy, d / 2 + .36); b.rotation.z = rz; } } };
  const wy = h * .68, wy2 = h * .3; win(-w * .28, wy, glow, boards); win(w * .28, wy, false, boards); win(-w * .3, wy2 - .6, false, boards);
  put(g, RB(2.3, 4.4, .28, .06, 2), std(door, { roughness: .6 }), w * .24, 2.2, d / 2 + .1); put(g, new THREE.SphereGeometry(.12, 8, 6), std('#d9b04a', { metalness: .8, roughness: .3 }), w * .24 + .75, 2.1, d / 2 + .3, false);
  put(g, RB(w + 1, .5, 3.2, .06, 2), std('#9a9a98', { roughness: .9 }), 0, .25, d / 2 + 1.6); // porch slab
  for (const s of [-1, 1]) put(g, RB(.4, 4.6, .4, .05, 2), trimM, s * (w * .5 - .4), 2.8, d / 2 + 2.6); // porch posts
  put(g, RB(w + .6, .4, 3.4, .05, 2), std(roof, { roughness: .7 }), 0, 5.1, d / 2 + 1.6); // porch roof
  if (tower) { const tw = put(g, new THREE.CylinderGeometry(2.1, 2.3, h * 1.5, 12), wallM, -w / 2 - 1, h * .75, -.5); const cone = put(g, new THREE.ConeGeometry(2.9, 3.6, 12), roofM, -w / 2 - 1, h * 1.5 + 1.8, -.5); }
  return g;
}

export function makeIronFence(len, h = 3.4, spacing = .55) {
  const g = new THREE.Group(), m = std('#0a0b10', { roughness: .45, metalness: .5 }); const n = Math.floor(len / spacing);
  for (let i = 0; i <= n; i++) { const x = -len / 2 + i * spacing; put(g, new THREE.CylinderGeometry(.045, .05, h, 6), m, x, h / 2, 0, false); put(g, new THREE.ConeGeometry(.09, .3, 4), m, x, h + .1, 0, false); }
  for (const y of [.6, h - .5]) put(g, RB(len, .1, .1, .02, 1), m, 0, y, 0, false); return g;
}
export function makeLadder(h = 9) {
  const g = new THREE.Group(), m = plankMat('#8a6a46', { rows: 2, nails: false, rep: [.3, 1] }); for (const s of [-1, 1]) put(g, RB(.28, h, .22, .04, 2), m, s * .85, h / 2, 0);
  for (let y = .8; y < h; y += .9) put(g, new THREE.CylinderGeometry(.09, .09, 1.7, 8), m, 0, y, 0).rotation.z = PI / 2; return g;
}
export function makeLantern() {
  const g = new THREE.Group(), iron = std('#16161a', { roughness: .4, metalness: .6 }); put(g, RB(.62, .1, .62, .02, 1), iron, 0, 0, 0); put(g, RB(.62, .1, .62, .02, 1), iron, 0, .9, 0);
  put(g, new THREE.ConeGeometry(.45, .3, 4), iron, 0, 1.1, 0).rotation.y = PI / 4; for (const [x, z] of [[-.27, -.27], [.27, -.27], [-.27, .27], [.27, .27]]) put(g, new THREE.CylinderGeometry(.035, .035, .9, 5), iron, x, .45, z, false);
  put(g, RB(.5, .78, .5, .04, 1), new THREE.MeshStandardMaterial({ color: '#ffd68a', emissive: '#ffb347', emissiveIntensity: 2.2, transparent: true, opacity: .92 }), 0, .45, 0, false);
  const l = new THREE.PointLight('#ffb766', 40, 22, 1.6); l.position.set(0, .5, 0); g.add(l); g.userData.light = l; return g;
}

// ======================= NIGHT STREET (haunted house at the end) =======================
export function makeNightStreet() {
  const root = new THREE.Group(), api = { root };
  const skyG = new THREE.Color('#03050f');
  const ground = put(root, new THREE.PlaneGeometry(400, 400), texMat(256, (g, s, h) => { const r = rng(2); g.fillStyle = '#16301f'; g.fillRect(0, 0, s, s); h.fillStyle = '#808080'; h.fillRect(0, 0, s, s); for (let i = 0; i < 3000; i++) { g.fillStyle = r() > .5 ? '#1e4a2c' : '#0e2214'; g.fillRect(r() * s, r() * s, 2, 4); } }, { bump: 1 }, [80, 80]), 0, -.02, 0, false); ground.rotation.x = -PI / 2;
  const road = put(root, new THREE.PlaneGeometry(10, 400), texMat(256, (g, s, h) => { const r = rng(3); g.fillStyle = '#23262f'; g.fillRect(0, 0, s, s); h.fillStyle = '#808080'; h.fillRect(0, 0, s, s); for (let i = 0; i < 2600; i++) { g.fillStyle = r() > .5 ? '#2c303a' : '#1a1c24'; g.fillRect(r() * s, r() * s, 3, 3); } g.fillStyle = '#c9b25a'; g.fillRect(s / 2 - 3, 0, 6, s * .45); }, { bump: 1.2 }, [1, 40]), 0, 0, 0, false); road.rotation.x = -PI / 2;
  for (const s of [-1, 1]) { const sw = put(root, RB(4, .35, 400, .04, 1), std('#4a4e62', { roughness: .9 }), s * 7, .17, 0, false); }
  const cols = [['#c8a58c', '#4a3a52', '#2f6a4a', 'siding'], ['#b9d0c8', '#5a3a3a', '#2f4a6a', 'siding'], ['#d9a7b0', '#3a4a5a', '#3a6a3a', 'siding'], ['#a8b8d8', '#4a3a4a', '#6a2f2f', 'siding']];
  [-28, -6, 18].forEach((z, i) => { const c = cols[i % cols.length]; const hs = makeHouse({ wall: c[0], roof: c[1], shutters: c[2], kind: c[3], glow: i === 1, w: 10 + i, h: 8.5 }); hs.position.set(-17, 0, z); hs.rotation.y = PI / 2; root.add(hs); const f = makeIronFence(14, 3, .6); f.position.set(-11.5, 0, z); f.rotation.y = PI / 2; root.add(f); });
  [-22, 4].forEach((z, i) => { const c = cols[(i + 2) % cols.length]; const hs = makeHouse({ wall: c[0], roof: c[1], shutters: c[2], kind: c[3], w: 10, h: 8.5 }); hs.position.set(17, 0, z); hs.rotation.y = -PI / 2; root.add(hs); });
  const haunt = makeHouse({ kind: 'plank', wall: '#3a4258', roof: '#161a28', shutters: null, boards: true, tower: true, w: 16, h: 13, d: 11, door: '#1a1410', trim: '#8a90a6' }); haunt.position.set(0, 0, -78); root.add(haunt); api.haunt = haunt;
  const fence = makeIronFence(22, 3.8, .6); fence.position.set(0, 0, -68); root.add(fence);
  // street lamps + lights
  api.lamps = []; for (const z of [-44, -20, 6, 30]) for (const s of [-1, 1]) { const L = new THREE.Group(); put(L, new THREE.CylinderGeometry(.14, .2, 8, 8), std('#0d0e14', { metalness: .5, roughness: .5 }), 0, 4, 0); put(L, RB(1.5, .14, .14, .03, 1), std('#0d0e14'), -s * .7, 8, 0, false); const bulb = put(L, new THREE.SphereGeometry(.32, 12, 10), new THREE.MeshStandardMaterial({ color: '#fff0c8', emissive: '#ffcf80', emissiveIntensity: 3 }), -s * 1.4, 7.9, 0, false); L.position.set(s * 6.4, 0, z); root.add(L);
    if (z === -20 || z === 6) { const pl = new THREE.PointLight('#ffc27a', 120, 40, 1.7); pl.position.set(s * 6.4 - s * 1.4, 7.7, z); root.add(pl); api.lamps.push(pl); } }
  // trees: dark cones
  const r = rng(8); for (let i = 0; i < 40; i++) { const side = r() > .5 ? 1 : -1, z = -120 + r() * 160, x = side * (24 + r() * 40); const t = new THREE.Group(); put(t, new THREE.CylinderGeometry(.5, .7, 5, 6), std('#1a120e'), 0, 2.5, 0, false); for (let k = 0; k < 4; k++) put(t, new THREE.ConeGeometry(4 - k * .8, 5, 8), std('#0f2a1c', { roughness: .9 }), 0, 6 + k * 2.6, 0, false); t.scale.setScalar(.9 + r() * .8); t.position.set(x, 0, z); root.add(t); }
  // moon + stars
  const moon = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 16), new THREE.MeshBasicMaterial({ color: '#e8eeff', fog: false })); moon.position.set(-60, 90, -230); root.add(moon);
  const st = []; for (let i = 0; i < 400; i++) { const a = r() * 6.28, e = .15 + r() * 1.2, rad = 360; st.push(Math.cos(a) * Math.cos(e) * rad, Math.sin(e) * rad, Math.sin(a) * Math.cos(e) * rad - 100); } const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(st, 3)); root.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fff', size: 1.4, sizeAttenuation: false, fog: false })));
  const hemi = new THREE.HemisphereLight('#4a5aa8', '#0a0e1c', .9); root.add(hemi); const mo = new THREE.DirectionalLight('#8fa6ff', 1.3); mo.position.set(-40, 60, 30); mo.castShadow = true; mo.shadow.mapSize.set(2048, 2048); const sc = mo.shadow.camera; sc.left = -60; sc.right = 60; sc.top = 60; sc.bottom = -60; sc.far = 300; root.add(mo);
  api.background = skyG; api.fog = new THREE.Fog('#0a1030', 40, 230); return api;
}

// ======================= BEDROOM SET =======================
export function makeBedroom() {
  const root = new THREE.Group(), api = { root }; const RW = 18, RD = 15, RH = 10;
  put(root, new THREE.PlaneGeometry(RW, RD), plankMat('#9a6a42', { rows: 10, rep: [1.4, 1.2], nails: false }), 0, 0, 0, false).rotation.x = -PI / 2;
  const wp = texMat(256, (g, s, h) => { g.fillStyle = '#cfe0f3'; g.fillRect(0, 0, s, s); h.fillStyle = '#808080'; h.fillRect(0, 0, s, s); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#bcd2ea' : '#d8e6f6'; g.fillRect(i * 32, 0, 32, s); } g.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.beginPath(); g.arc(i * 32 + 16, j * 32 + 16 + (i % 2) * 16, 3, 0, 7); g.fill(); } }, { bump: .6 }, [3, 2]);
  const back = put(root, new THREE.PlaneGeometry(RW, RH), wp, 0, RH / 2, -RD / 2, false); const left = put(root, new THREE.PlaneGeometry(RD, RH), wp, -RW / 2, RH / 2, 0, false); left.rotation.y = PI / 2; const right = put(root, new THREE.PlaneGeometry(RD, RH), wp, RW / 2, RH / 2, 0, false); right.rotation.y = -PI / 2;
  put(root, new THREE.PlaneGeometry(RW, RD), std('#eef2f8'), 0, RH, 0, false).rotation.x = PI / 2;
  for (const [x, z, ry, len] of [[0, -RD / 2 + .15, 0, RW], [-RW / 2 + .15, 0, PI / 2, RD], [RW / 2 - .15, 0, -PI / 2, RD]]) { const b = put(root, RB(len, .9, .3, .04, 1), std('#f4efe4'), x, .45, z, false); b.rotation.y = ry; }
  // window on the back wall (night outside, moon)
  const wx = 0, wy = 5.6; put(root, RB(5.4, 6.4, .4, .06, 2), std('#f4efe4'), wx, wy, -RD / 2 + .2);
  const night = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 5.6), new THREE.MeshBasicMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d'); const gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#0b1230'); gr.addColorStop(1, '#27346e'); x.fillStyle = gr; x.fillRect(0, 0, 128, 256); x.fillStyle = '#e8eeff'; x.beginPath(); x.arc(90, 60, 14, 0, 7); x.fill(); for (let i = 0; i < 30; i++) { x.fillRect(Math.random() * 128, Math.random() * 150, 1.5, 1.5); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })(), toneMapped: false })); night.position.set(wx, wy, -RD / 2 + .42); root.add(night); api.night = night;
  put(root, RB(.18, 5.6, .16, .02, 1), std('#f4efe4'), wx, wy, -RD / 2 + .5, false); put(root, RB(4.6, .18, .16, .02, 1), std('#f4efe4'), wx, wy, -RD / 2 + .5, false);
  for (const s of [-1, 1]) { const cur = put(root, new THREE.PlaneGeometry(1.7, 6.6, 8, 1), std('#e9a6b8', { side: THREE.DoubleSide, roughness: .9 }), s * 3.3, wy, -RD / 2 + .7, false); const p = cur.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 7) * .18); cur.geometry.computeVertexNormals(); }
  put(root, new THREE.CylinderGeometry(.08, .08, 9, 8), std('#3a2a1a'), 0, 8.9, -RD / 2 + .7, false).rotation.z = PI / 2;
  // child's drawing on the wall
  const dr = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 320; const x = c.getContext('2d'); x.fillStyle = '#fff8e6'; x.fillRect(0, 0, 256, 320); x.fillStyle = '#7fd0ff'; x.fillRect(0, 230, 256, 90); x.strokeStyle = '#1a1a22'; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.arc(128, 90, 22, 0, 7); x.moveTo(128, 112); x.lineTo(128, 190); x.moveTo(128, 130); x.lineTo(80, 170); x.moveTo(128, 130); x.lineTo(176, 170); x.moveTo(128, 190); x.lineTo(96, 250); x.moveTo(128, 190); x.lineTo(160, 250); x.stroke(); x.fillStyle = '#e84b4b'; x.fillRect(190, 200, 40, 40); x.beginPath(); x.moveTo(186, 200); x.lineTo(210, 176); x.lineTo(234, 200); x.fill(); x.fillStyle = '#1a1a22'; x.beginPath(); x.arc(128, 90, 6, 0, 7); x.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  put(root, RB(3.2, 4.0, .16, .04, 1), std('#8a5a2a'), -6.2, 6.0, -RD / 2 + .1, false); const dm = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 3.6), new THREE.MeshStandardMaterial({ map: dr, roughness: .9 })); dm.position.set(-6.2, 6.0, -RD / 2 + .2); root.add(dm); api.drawing = dm;
  // bed (head against the back wall, foot toward camera): blue frame, mattress, patchwork quilt, pillow, star finials
  const bed = new THREE.Group(); bed.position.set(0, 0, -RD / 2 + 4.6); root.add(bed); api.bed = bed;
  const blue = std('#2a67e0', { roughness: .45 }); put(bed, RB(5.4, 1.3, 8.6, .1, 3), blue, 0, 1.2, 0); put(bed, RB(5.4, 4.2, .5, .12, 3), blue, 0, 3.0, -4.2); put(bed, RB(5.4, 2.4, .5, .12, 3), blue, 0, 2.1, 4.2);
  for (const [x, z] of [[-2.6, -4.2], [2.6, -4.2]]) { put(bed, new THREE.SphereGeometry(.34, 12, 10), std('#f2c230', { metalness: .3 }), x, 5.2, z); }
  const star = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = -PI / 2 + k * PI / 5, rr = k % 2 ? .55 : 1.25; k ? star.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : star.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } star.closePath();
  const sg = new THREE.ExtrudeGeometry(star, { depth: .4, bevelEnabled: true, bevelSize: .08, bevelThickness: .08, bevelSegments: 2 }); const st = put(bed, sg, new THREE.MeshStandardMaterial({ color: '#ffd23a', roughness: .3, metalness: .4, emissive: '#6a5000', emissiveIntensity: .5 }), 0, 6.1, -4.2); st.rotation.z = .12; api.star = st;
  put(bed, RB(4.8, .9, 8.0, .25, 4), std('#f6f2ea', { roughness: .95 }), 0, 2.15, 0); const quilt = put(bed, RB(5.0, .5, 5.3, .22, 4), quiltMat([1.2, 1.2]), 0, 3.9, 1.4); api.quilt = quilt;
  put(bed, RB(3.2, .75, 1.8, .3, 4), std('#fffaf0', { roughness: .95 }), 0, 2.85, -3.0);
  // nightstand + lamp
  put(root, RB(2.6, 3, 2.4, .08, 2), plankMat('#8a5a30', { rows: 4, nails: false }), 4.9, 1.5, -RD / 2 + 1.6); const lampB = put(root, new THREE.CylinderGeometry(.3, .45, 1.2, 10), std('#f2c230'), 4.9, 3.6, -RD / 2 + 1.6); const shd = put(root, new THREE.CylinderGeometry(.55, .9, 1.1, 14, 1, true), new THREE.MeshStandardMaterial({ color: '#fff0d0', emissive: '#ffb347', emissiveIntensity: 1.4, side: THREE.DoubleSide }), 4.9, 4.6, -RD / 2 + 1.6, false);
  const lamp = new THREE.PointLight('#ffb766', 60, 30, 1.6); lamp.position.set(4.9, 4.5, -RD / 2 + 2.0); root.add(lamp); api.lamp = lamp;
  const fill = new THREE.PointLight('#6a86e8', 90, 40, 1.4); fill.position.set(0, 8, 2); root.add(fill); root.add(new THREE.HemisphereLight('#7a8ad8', '#3a2a20', .85));
  api.background = new THREE.Color('#05070f'); api.size = [RW, RD, RH]; return api;
}

// ======================= PARK + GAZEBO + CROWD =======================
export function miniPerson(r) {
  const g = new THREE.Group(), cols = ['#e84b4b', '#3f8fe0', '#f2c230', '#3fb56a', '#f08ab0', '#8a6be0', '#ff8a3d', '#e8e8ee', '#2a2a30'], skins = ['#f0d4c2', '#d9a77f', '#8d5a3b', '#e6b995', '#c58c63'], hairs = ['#2a1d14', '#5a3b25', '#d9b66a', '#b5541f', '#e8e8ea', '#1a1a1a', '#e8431a'];
  const sc = cols[(r() * cols.length) | 0], skin = skins[(r() * skins.length) | 0];
  put(g, RB(2, 2, 1, .09, 2), std(sc, { roughness: .8 }), 0, 3, 0); for (const s of [-1, 1]) { put(g, RB(.98, 2, .98, .08, 2), std(sc), s * 1.5, 3, 0); put(g, RB(.98, 2, .98, .08, 2), std(['#2c52a8', '#3c3c40', '#55565c', '#8a6a3a'][(r() * 4) | 0]), s * .5, 1, 0); }
  put(g, RB(1.2, 1.2, 1.2, .3, 3), std(skin, { roughness: .5 }), 0, 4.65, 0); put(g, RB(1.3, .55, 1.3, .22, 3), std(hairs[(r() * hairs.length) | 0], { roughness: .55 }), 0, 5.12, -.06); put(g, RB(1.3, .75, .5, .15, 2), g.children[g.children.length - 1].material, 0, 4.85, -.5);
  for (const s of [-1, 1]) { const e = put(g, new THREE.SphereGeometry(.07, 6, 6), std('#111'), s * .24, 4.7, .6, false); }
  g.scale.setScalar(.8 + r() * .35); return g;
}
export function makePark(crowdN = 48, seed = 5) {
  const root = new THREE.Group(), api = { root }, r = rng(seed);
  const grass = texMat(256, (g, s, h) => { const q = rng(6); g.fillStyle = '#4fa05a'; g.fillRect(0, 0, s, s); h.fillStyle = '#808080'; h.fillRect(0, 0, s, s); for (let i = 0; i < 5000; i++) { g.fillStyle = q() > .5 ? '#5fb868' : '#3f8a4a'; g.fillRect(q() * s, q() * s, 2, 5); h.fillStyle = '#ffffff'; h.fillRect(q() * s, q() * s, 1, 3); } }, { bump: 1.5, rough: 1 }, [60, 60]);
  put(root, new THREE.PlaneGeometry(500, 500), grass, 0, 0, 0, false).rotation.x = -PI / 2;
  const path = put(root, new THREE.PlaneGeometry(5, 120), texMat(256, (g, s, h) => { const q = rng(2); g.fillStyle = '#c9c0ae'; g.fillRect(0, 0, s, s); h.fillStyle = '#101010'; h.fillRect(0, 0, s, s); for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { g.fillStyle = `hsl(35,${12 + q() * 8}%,${62 + q() * 12}%)`; g.fillRect(x * 64 + 2, y * 32 + 2, 60, 28); h.fillStyle = '#b0b0b0'; h.fillRect(x * 64 + 2, y * 32 + 2, 60, 28); } }, { bump: 1.6 }, [1, 14]), 0, .03, 30, false); path.rotation.x = -PI / 2;
  // gazebo
  const gz = new THREE.Group(); root.add(gz); api.gazebo = gz; const white = std('#f6f3ec', { roughness: .5 });
  put(gz, new THREE.CylinderGeometry(7, 7.4, .8, 8), std('#c9c0ae', { roughness: .9 }), 0, .4, 0); put(gz, new THREE.CylinderGeometry(6.6, 6.6, .3, 8), plankMat('#b08a5a', { rows: 6, nails: false, rep: [1, 1] }), 0, .95, 0);
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 + PI / 8, x = Math.cos(a) * 6.1, z = Math.sin(a) * 6.1; put(gz, new THREE.CylinderGeometry(.25, .28, 8, 8), white, x, 5.1, z); if (i !== 3) { const b = put(gz, RB(4.6, .22, .22, .04, 1), white, Math.cos(a + PI / 8) * 5.9, 2.4, Math.sin(a + PI / 8) * 5.9); b.rotation.y = -(a + PI / 8) + PI / 2; for (let k = 0; k < 6; k++) { const bb = put(gz, new THREE.CylinderGeometry(.06, .06, 1.5, 6), white, Math.cos(a + PI / 8) * 5.9 + Math.cos(a + PI / 8 + PI / 2) * (k - 2.5) * .75, 1.7, Math.sin(a + PI / 8) * 5.9 + Math.sin(a + PI / 8 + PI / 2) * (k - 2.5) * .75, false); } } }
  put(gz, new THREE.CylinderGeometry(7.2, 7.4, .45, 8), white, 0, 9.3, 0); put(gz, new THREE.ConeGeometry(8.6, 4.2, 8), std('#e8392f', { roughness: .45 }), 0, 11.6, 0); put(gz, new THREE.SphereGeometry(.45, 10, 8), std('#f2c230', { metalness: .6, roughness: .3 }), 0, 14, 0);
  // crowd: rows of seated/standing little people facing the gazebo
  api.crowd = []; for (let i = 0; i < crowdN; i++) { const p = miniPerson(r), row = Math.floor(i / 12), k = i % 12, a = -PI * .5 + (k / 11 - .5) * 2.1 + (r() - .5) * .08, rad = 15 + row * 3.4 + (r() - .5) * .7; p.position.set(Math.sin(a) * rad, 0, Math.cos(a) * rad); p.rotation.y = a + PI + (r() - .5) * .3; root.add(p); api.crowd.push(p); }
  // trees ring
  for (let i = 0; i < 70; i++) { const a = r() * PI * 2, rad = 40 + r() * 90, x = Math.sin(a) * rad, z = Math.cos(a) * rad - 6; const t = new THREE.Group(); put(t, new THREE.CylinderGeometry(.6, .9, 6, 7), std('#5a3a22'), 0, 3, 0, false); const lc = ['#3f9a4a', '#2f8a46', '#4fb056', '#7ab04a'][(r() * 4) | 0]; for (let k = 0; k < 3; k++) put(t, new THREE.SphereGeometry(4.2 - k * .7, 10, 8), std(lc, { roughness: .9 }), (r() - .5) * 2, 7.5 + k * 2.4, (r() - .5) * 2, false); t.scale.setScalar(.9 + r() * .8); t.position.set(x, 0, z); root.add(t); }
  // hills
  for (let i = 0; i < 6; i++) { const h = put(root, new THREE.SphereGeometry(70 + i * 12, 24, 12, 0, PI * 2, 0, PI / 2), std(['#5aa85a', '#4f9a56', '#6ab864'][i % 3], { roughness: 1 }), (i - 3) * 90, -4, -220 - (i % 2) * 40, false); h.scale.y = .38; }
  api.sun = new THREE.DirectionalLight('#fff1d6', 2.6); api.sun.position.set(60, 90, 40); api.sun.castShadow = true; api.sun.shadow.mapSize.set(2048, 2048); const sc = api.sun.shadow.camera; sc.left = -50; sc.right = 50; sc.top = 50; sc.bottom = -50; sc.far = 300; root.add(api.sun);
  root.add(new THREE.HemisphereLight('#cfe6ff', '#b8d8a0', 1.05)); api.background = new THREE.Color('#8ec8ff'); api.fog = new THREE.Fog('#d6ecff', 120, 420); return api;
}
