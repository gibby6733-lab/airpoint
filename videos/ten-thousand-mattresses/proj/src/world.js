import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createBlockyFaces, seededRand } from './world-3d.js';

export const LAYER = 0.55, NL = 420, TOP = NL * LAYER;
export const Y = { grandma: 5, school: 58, sheep: 88, milo: 128 };
const mats = {};
export const M = (c, o = {}) => {
  const k = c + JSON.stringify(o);
  return mats[k] || (mats[k] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.42, metalness: 0.02, ...o }));
};
export const rbox = (w, h, d, c, r = 0.08, o) => {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), typeof c === 'number' ? M(c, o) : c);
  m.castShadow = m.receiveShadow = true; return m;
};
export const sph = (r, c, o, s = 20) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, s, Math.round(s * .7)), M(c, o)); m.castShadow = true; m.receiveShadow = true; return m; };
export const cyl = (a, b, h, c, s = 16, o) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, s), M(c, o)); m.castShadow = true; m.receiveShadow = true; return m; };
export const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
export const grp = (...c) => { const g = new THREE.Group(); c.forEach(x => g.add(x)); return g; };

export function canvasTex(w, h, fn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function textLines(g, w, h, lines, { color = '#2b1a0c', size = 80, lh = 1.12, font = 'Fredoka' } = {}) {
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  const sizes = lines.map(l => Array.isArray(l) ? l[1] : size), tot = sizes.reduce((a, b) => a + b * lh, 0);
  let y = h / 2 - tot / 2;
  lines.forEach((l, i) => { const s = sizes[i]; g.font = `700 ${s}px ${font}`; y += s * lh / 2; g.fillStyle = (Array.isArray(l) && l[2]) || color; g.fillText(Array.isArray(l) ? l[0] : l, w / 2, y + s * .04, w * .92); y += s * lh / 2; });
}
/** wooden sign board (w x h world units) */
export function sign(w, h, lines, { bg = '#c98d4b', edge = 0x7a4a20, color = '#2b1a0c', size = 90, post = 0 } = {}) {
  const px = 128 * Math.min(6, 8 / Math.max(w, h) * 1.0);
  const tex = canvasTex(Math.round(w * px), Math.round(h * px), (g, W, H) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(0,0,0,.08)'; g.lineWidth = 4;
    for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(0, H * i / 5); g.lineTo(W, H * i / 5); g.stroke(); }
    textLines(g, W, H, lines, { color, size });
  });
  const g = new THREE.Group();
  g.add(rbox(w + .24, h + .24, .18, edge, .06));
  const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: .7 })); f.position.z = .1; f.receiveShadow = true; g.add(f);
  if (post) { g.add(at(rbox(.22, post, .16, edge, .04), 0, -h / 2 - post / 2, -.05)); }
  return g;
}
export function sprite(txt, color = '#ffffff', stroke = '#14233f') {
  const t = canvasTex(256, 256, (g) => { g.font = '700 200px Fredoka'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 26; g.lineJoin = 'round'; g.strokeStyle = stroke; g.strokeText(txt, 128, 134, 250); g.fillStyle = color; g.fillText(txt, 128, 134, 250); });
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
}

/* ---------- characters ---------- */
let FACES;
export function character({ skin = 0xf5cfa8, shirt = 0x1fb6a6, pants = 0x1a7f86, shoe = 0xffffff, hair = 0x4a2b17, style = 'short', chest = null, build = 1 } = {}) {
  FACES = FACES || createBlockyFaces(THREE);
  const root = new THREE.Group(), S = { roughness: .34 };
  const bodyMat = chest ? new THREE.MeshStandardMaterial({ map: chest, roughness: .34 }) : M(shirt, S);
  const torso = rbox(1.5 * build, 1.5, .8 * build, M(shirt, S), .1); torso.position.y = 2.25; root.add(torso);
  if (chest) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0), new THREE.MeshStandardMaterial({ map: chest, transparent: true, roughness: .34 })); p.position.set(0, 2.25, .41 * build); root.add(p); }
  const head = new THREE.Group(); head.position.y = 3.55; root.add(head);
  const hm = new THREE.Mesh(new RoundedBoxGeometry(1.24, 1.16, 1.2, 5, .42), M(skin, S)); hm.castShadow = true; head.add(hm);
  const fm = new THREE.MeshBasicMaterial({ map: FACES.smile, transparent: true, depthWrite: false });
  const fp = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), fm); fp.position.set(0, -.02, .615); head.add(fp);
  const H = (m, x, y, z) => { m.position.set(x, y, z); head.add(m); return m; };
  if (style === 'short' || style === 'nightcap' || style === 'messy') {
    H(rbox(1.34, .42, 1.3, hair, .18), 0, .48, -.04); H(rbox(1.34, .8, .4, hair, .16), 0, .15, -.5);
    if (style !== 'short') for (const [x, z, r] of [[-.42, .5, .4], [-.12, .56, .1], [.2, .55, -.2], [.46, .48, -.5]]) { const c = new THREE.Mesh(new THREE.ConeGeometry(.2, .42, 6), M(hair)); c.rotation.set(2.6, 0, r); H(c, x, .38, z); }
  }
  if (style === 'nightcap') {
    H(cyl(.7, .74, .26, 0xffffff, 20, { roughness: .9 }), 0, .62, 0);
    const c = new THREE.Mesh(new THREE.ConeGeometry(.64, 1.0, 18), M(shirt, S)); c.castShadow = true; c.rotation.z = -.28; H(c, .12, 1.14, 0);
    H(sph(.2, 0xffffff, { roughness: .9 }, 12), .32, 1.62, 0);
  }
  if (style === 'bun') {
    H(rbox(1.36, .44, 1.32, hair, .2), 0, .46, -.04); H(rbox(1.36, .9, .4, hair, .18), 0, .1, -.5); H(sph(.4, hair, {}, 14), 0, .92, -.12);
    const gm = M(0x2b2b33, { metalness: .4 });
    for (const x of [-.24, .24]) { const t = new THREE.Mesh(new THREE.TorusGeometry(.2, .035, 8, 20), gm); H(t, x * .84, .09, .67); }
  }
  if (style === 'tophat') {
    H(cyl(.95, .95, .1, 0x1c1c24, 22), 0, .56, 0); H(cyl(.6, .62, .95, 0x1c1c24, 22), 0, 1.05, 0); H(cyl(.63, .64, .2, 0xd62839, 22), 0, .72, 0);
    H(rbox(.42, .16, .16, 0xffffff, .07), -.2, -.22, .66).rotation.z = .25; H(rbox(.42, .16, .16, 0xffffff, .07), .2, -.22, .66).rotation.z = -.25;
  }
  if (style === 'crown') { H(rbox(1.34, .36, 1.3, hair, .18), 0, .48, -.04); H(cyl(.66, .56, .4, 0xffd23f, 7, { metalness: .6, roughness: .25, emissive: 0x7a4a00, emissiveIntensity: .4 }), 0, .86, 0); }
  if (style === 'bald') { H(rbox(1.36, .34, .5, hair, .12), 0, .0, -.44); }
  if (style === 'long') { H(rbox(1.38, .44, 1.32, hair, .18), 0, .48, -.04); H(rbox(1.4, 1.5, .4, hair, .18), 0, -.2, -.52); }
  const arm = s => { const p = new THREE.Group(); p.position.set(s * (.75 * build + .36), 2.86, 0); p.add(at(rbox(.66, .8, .7, M(shirt, S), .09), 0, -.24, 0), at(rbox(.62, .9, .66, M(skin, S), .09), 0, -1.0, 0)); root.add(p); return p; };
  const leg = s => { const p = new THREE.Group(); p.position.set(s * .39 * build, 1.5, 0); p.add(at(rbox(.72, 1.34, .74, M(pants, S), .07), 0, -.67, 0), at(rbox(.74, .26, .92, M(shoe, S), .08), 0, -1.37, .07)); root.add(p); return p; };
  const o = { root, head, armL: arm(-1), armR: arm(1), legL: leg(-1), legR: leg(1), face(n) { if (fm.map !== FACES[n]) { fm.map = FACES[n]; fm.needsUpdate = true; } } };
  o.reset = () => { root.visible = false; root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); root.scale.setScalar(.5); head.rotation.set(0, 0, 0); head.position.y = 3.55;
    for (const l of [o.armL, o.armR, o.legL, o.legR]) l.rotation.set(0, 0, 0); o.armL.rotation.z = -.08; o.armR.rotation.z = .08; o.face('smile'); };
  return o;
}
export function duck() {
  const g = new THREE.Group(), y = 0xffd21f;
  const b = sph(.5, y); b.scale.set(1, .82, 1.2); b.position.y = .42; g.add(b);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(.2, .45, 8), M(y)); tail.position.set(0, .62, -.58); tail.rotation.x = -.9; g.add(tail);
  const head = new THREE.Group(); head.position.set(0, .98, .22); g.add(head);
  head.add(sph(.42, y));
  const bill = rbox(.42, .1, .36, 0xff8a1f, .05); bill.position.set(0, -.08, .5); head.add(bill);
  const jaw = rbox(.36, .08, .3, 0xe86f0a, .04); jaw.position.set(0, -.17, .46); head.add(jaw);
  const eyes = [], lids = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * .2, .14, .32);
    const w = sph(.17, 0xffffff, { roughness: .15 }, 28); w.castShadow = false; const p = sph(.085, 0x111111, { roughness: .1 }, 24); p.position.set(-s * .02, 0, .115); const hl = sph(.028, 0xffffff, { emissive: 0xffffff }, 8); hl.position.set(.03, .04, .19); e.add(w, p, hl); head.add(e); eyes.push(e);
    const l = rbox(.24, .045, .06, 0x3a2a10, .02); l.position.set(s * .2, .12, .44); head.add(l); lids.push(l);
  }
  const cap = new THREE.Mesh(new THREE.ConeGeometry(.27, .5, 14), M(0x1fb6a6)); cap.position.set(.05, .55, -.02); cap.rotation.z = -.25; head.add(cap); head.add(at(sph(.09, 0xffffff, {}, 10), .13, .82, -.02), at(cyl(.29, .31, .12, 0xffffff, 16), 0, .34, -.02));
  const wings = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * .46, .55, 0); const w = sph(.28, 0xf5bd00, {}, 12); w.scale.set(.35, .7, 1.1); w.position.y = -.1; p.add(w); g.add(p); return p; });
  for (const s of [-1, 1]) g.add(at(rbox(.2, .07, .32, 0xff8a1f, .03), s * .2, .03, .12));
  return { root: g, head, jaw, wings, sleep(v) { eyes.forEach(e => e.visible = !v); lids.forEach(l => l.visible = v); }, reset() { g.visible = false; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.setScalar(.8); head.rotation.set(0, 0, 0); jaw.position.y = -.17; jaw.rotation.x = 0; wings.forEach(w => w.rotation.set(0, 0, 0)); this.sleep(false); } };
}
export function sheep() {
  const g = new THREE.Group(), wool = new THREE.Group(); g.add(wool);
  const r = seededRand(5), geo = new THREE.SphereGeometry(.42, 12, 9), wm = M(0xfffaf0, { roughness: .95 });
  for (let i = 0; i < 38; i++) { const a = i * 2.4, v = 1 - 2 * (i + .5) / 38, q = Math.sqrt(1 - v * v); const m = new THREE.Mesh(geo, wm); m.position.set(Math.cos(a) * q * .85, 1.5 + v * .85, Math.sin(a) * q * .72); m.scale.setScalar(.8 + r() * .35); m.castShadow = true; wool.add(m); }
  const core = sph(.62, 0xe8a7a0); core.position.y = 1.45; g.add(core);
  const head = new THREE.Group(); head.position.set(0, 2.55, .45); g.add(head);
  const f = new THREE.Mesh(new RoundedBoxGeometry(.86, 1.0, .8, 4, .3), M(0x3a3340)); f.castShadow = true; head.add(f);
  for (const s of [-1, 1]) { const w = sph(.18, 0xffffff, { roughness: .15 }, 14); w.position.set(s * .2, .14, .34); const p = sph(.08, 0x111111, {}, 10); p.position.set(s * .18, .12, .5); head.add(w, p); const ear = sph(.2, 0x3a3340, {}, 10); ear.scale.set(1.5, .6, .6); ear.position.set(s * .58, .12, 0); ear.rotation.z = -s * .35; head.add(ear); }
  const m = rbox(.24, .05, .05, 0xe59b9b, .02); m.position.set(0, -.24, .42); head.add(m);
  for (const [x, y, z] of [[-.24, .55, .1], [0, .66, .14], [.24, .55, .1], [0, .56, -.15]]) { const p = new THREE.Mesh(geo, wm); p.scale.setScalar(.62); p.position.set(x, y, z); head.add(p); }
  for (const s of [-1, 1]) g.add(at(cyl(.13, .13, .8, 0x3a3340), s * .32, .4, 0));
  const arms = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * .85, 1.75, .3); p.add(at(cyl(.12, .12, .8, 0x3a3340), 0, -.35, 0)); g.add(p); return p; });
  wool.add(at(rbox(.9, .8, .06, 0x3f8efc, .03), 0, 1.25, 1.16));
  return { root: g, wool, head, arms, shrink(k) { wool.scale.setScalar(k); wool.position.y = (1 - k) * 1.45; arms.forEach((a, i) => { a.position.x = (i ? 1 : -1) * (.2 + .65 * k); }); }, reset() { g.visible = false; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.setScalar(.75); this.shrink(1); head.rotation.set(0, 0, 0); arms.forEach(a => a.rotation.set(-.4, 0, 0)); } };
}

/* ---------- mattress tower ---------- */
const COLS = [0xff5d6c, 0x4dabf7, 0xffd43b, 0x9b7bff, 0xff9f43, 0x2ed3b7, 0xfff3e2, 0xff7ac6, 0x6bd968];
export function tower() {
  const g = new THREE.Group(), r = seededRand(42), o = new THREE.Object3D(), c = new THREE.Color();
  const im = new THREE.InstancedMesh(new RoundedBoxGeometry(6, LAYER * .97, 4.6, 2, .2), new THREE.MeshStandardMaterial({ roughness: .6 }), NL);
  const pp = new THREE.InstancedMesh(new RoundedBoxGeometry(6.08, .07, 4.68, 1, .03), M(0xffffff, { roughness: .8 }), NL);
  let last = -1;
  for (let i = 0; i < NL; i++) {
    const wob = Math.sin(i * .055) * .5 * Math.min(1, i / 40);
    o.position.set(wob + (r() - .5) * .34, i * LAYER + LAYER / 2, (r() - .5) * .24); o.rotation.y = (r() - .5) * .09; o.scale.set(.96 + r() * .08, 1, 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); pp.setMatrixAt(i, o.matrix);
    let k; do k = Math.floor(r() * COLS.length); while (k === last); last = k; c.setHex(COLS[k]); im.setColorAt(i, c);
  }
  im.castShadow = im.receiveShadow = true; im.frustumCulled = pp.frustumCulled = false; g.add(im, pp);
  // hanging blankets, pillows, ladders
  for (let i = 0; i < 70; i++) {
    const y = 1.5 + i * 3.2 + r() * 1.5, x = (r() - .5) * 4 + Math.sin(y / LAYER * .055) * .5;
    if (i % 3 === 0) { const b = rbox(1.3, 1.1 + r(), .12, COLS[i % 9], .05); b.position.set(x, y, 2.42); b.rotation.z = (r() - .5) * .12; g.add(b); }
    else if (i % 3 === 1) { const p = rbox(1.1, .4, .8, 0xffffff, .18, { roughness: .9 }); p.position.set(x, y, 2.5); p.rotation.set(.2, r() - .5, .1); g.add(p); }
  }
  const rungs = new THREE.InstancedMesh(new THREE.BoxGeometry(.8, .09, .09), M(0xa8692f), 620);
  for (let i = 0; i < 620; i++) { o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); o.position.set(2.2 + Math.sin(i * .37 / LAYER * .055) * .5, i * .37 + .2, 2.62); o.updateMatrix(); rungs.setMatrixAt(i, o.matrix); }
  rungs.frustumCulled = false; g.add(rungs);
  const rails = new THREE.InstancedMesh(new THREE.BoxGeometry(.1, 2.1, .1), M(0x8a5322), 224);
  for (let i = 0; i < 224; i++) { const y = Math.floor(i / 2) * 2.05 + 1; o.position.set(2.2 + Math.sin(y / LAYER * .055) * .5 + (i % 2 ? .4 : -.4), y, 2.62); o.updateMatrix(); rails.setMatrixAt(i, o.matrix); }
  rails.frustumCulled = false; g.add(rails);
  return g;
}
export function ledge(y, col, label) {
  const g = new THREE.Group(); g.position.y = y;
  g.add(at(rbox(10.6, .9, 8.4, col, .3, { roughness: .6 }), 0, -.45, 6.2));
  g.add(at(rbox(10.72, .1, 8.52, 0xffffff, .04), 0, -.16, 6.2), at(rbox(10.72, .1, 8.52, 0xffffff, .04), 0, -.74, 6.2));
  for (const s of [-1, 1]) for (const z of [3, 9.8]) g.add(at(cyl(.16, .16, 1.5, 0xa8692f), s * 5, .3, z), at(sph(.24, 0xffd43b, {}, 12), s * 5, 1.12, z));
  if (label) { const s = sign(2.9, 1.0, label, { size: 64 }); s.position.set(-3.1, 3.4, 2.75); g.add(s); }
  return g;
}
export function bed(col, w = 2.6) {
  const g = grp(at(rbox(w, .5, 4.2, 0xa8692f, .08), 0, .25, 0), at(rbox(w, 1.5, .24, 0x8a5322, .1), 0, .75, -2.1), at(rbox(w - .16, .4, 4.0, 0xffffff, .15, { roughness: .9 }), 0, .62, 0), at(rbox(w * .62, .34, .8, 0xffffff, .16, { roughness: .9 }), 0, .92, -1.4));
  const bl = rbox(w + .04, .62, 2.6, col, .22, { roughness: .8 }); bl.position.set(0, .86, .74); g.add(bl); g.blanket = bl; return g;
}

/* ---------- sky ---------- */
export function sky() {
  const mk = st => canvasTex(16, 512, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); st.forEach(([p, c]) => l.addColorStop(p, c)); g.fillStyle = l; g.fillRect(0, 0, w, h); });
  const T = {
    day: mk([[0, '#1f63c4'], [.3, '#2f86e6'], [.5, '#8fd0ff'], [.56, '#c9ecff'], [1, '#bfe6ff']]),
    sunset: mk([[0, '#4a2a6b'], [.28, '#a2447a'], [.44, '#f0805a'], [.52, '#ffc46b'], [1, '#e79a5c']]),
    dusk: mk([[0, '#120f3d'], [.3, '#34246f'], [.46, '#7a4391'], [.53, '#d9708a'], [1, '#6a3f77']]),
    night: mk([[0, '#070a2c'], [.35, '#111c5c'], [.52, '#2c4390'], [1, '#1c2c6c']]),
  };
  const m = new THREE.Mesh(new THREE.SphereGeometry(480, 24, 24), new THREE.MeshBasicMaterial({ map: T.day, side: THREE.BackSide, fog: false, depthWrite: false })); m.renderOrder = -10;
  const r = seededRand(9), pos = []; for (let i = 0; i < 420; i++) { const a = r() * 6.283, e = r() * 1.45 + .03; pos.push(Math.cos(a) * Math.cos(e) * 440, Math.sin(e) * 440, Math.sin(a) * Math.cos(e) * 440); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 5, sizeAttenuation: false, fog: false, transparent: true, opacity: .9 }));
  const moon = grp(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 18), new THREE.MeshBasicMaterial({ color: 0xfff3c4, fog: false }))); moon.position.set(-95, 190, -330);
  const g = grp(m, stars, moon);
  return { root: g, set(n) { m.material.map = T[n]; stars.visible = n === 'night' || n === 'dusk'; moon.visible = n === 'night' || n === 'dusk'; } };
}
export function clouds() {
  const g = new THREE.Group(), r = seededRand(77), geo = new THREE.SphereGeometry(1, 12, 9), list = [], o = new THREE.Object3D();
  const add = (cx, cy, cz, s) => { const n = 7; for (let i = 0; i < n; i++) { const u = (i / (n - 1) - .5) * 2; list.push([cx + u * 3.2 * s, cy + (1 - u * u) * .9 * s * r(), cz + (r() - .5) * 1.6 * s, s * (1.0 + (1 - u * u) * .9), s * (.75 + (1 - u * u) * .7)]); } };
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + r() * .3, d = 11 + r() * 26; add(Math.cos(a) * d, 38 + r() * 8, Math.sin(a) * d - 6, 1.6 + r() * 1.6); }
  add(-7, 37, 4, 1.7); add(8, 39, 3, 1.8); add(0, 40, 7.5, 1.3);
  for (let i = 0; i < 34; i++) { const a = r() * 6.283, d = 24 + r() * 60; add(Math.cos(a) * d, 48 + r() * 190, Math.sin(a) * d - 20, 1.8 + r() * 3); }
  for (let i = 0; i < 30; i++) { const a = r() * 6.283, d = 16 + r() * 60; add(Math.cos(a) * d, 204 + r() * 9, Math.sin(a) * d - 6, 2.6 + r() * 3); }
  const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0x8899bb, emissiveIntensity: .6 }), list.length);
  list.forEach((l, i) => { o.position.set(l[0], l[1], l[2]); o.scale.set(l[3], l[4], l[3]); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  im.frustumCulled = false; g.add(im); g.mat = im.material; return g;
}

/* ---------- giant + town ---------- */
export const BR = 72, BF = .36; // belly radius, flatten
export const surf = (x, z) => BR * BF * (Math.sqrt(Math.max(0, 1 - (x * x + z * z) / (BR * BR))) - 1);
export function giant() {
  const g = new THREE.Group(), G = 0x5cc04a, GD = 0x3f9a3a;
  const quilt = canvasTex(1024, 1024, (c, W) => { const n = 16, cs = ['#59c247', '#6ccc50', '#4fb545', '#7bd35a', '#62c64c']; const r = seededRand(3); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { c.fillStyle = cs[Math.floor(r() * 5)]; c.fillRect(i * W / n, j * W / n, W / n + 1, W / n + 1); } });
  const belly = new THREE.Mesh(new THREE.SphereGeometry(BR, 64, 40, 0, 6.2832, 0, 1.9), new THREE.MeshStandardMaterial({ map: quilt, roughness: .85 })); belly.scale.y = BF; belly.position.y = -BR * BF; belly.receiveShadow = true; g.add(belly);
  const land = new THREE.Mesh(new THREE.CircleGeometry(460, 48), M(0x2f86c9, { roughness: .6 })); land.rotation.x = -Math.PI / 2; land.position.y = -31; g.add(land);
  const big = (m, x, y, z) => { m.position.set(x, y, z); m.castShadow = false; m.receiveShadow = false; g.add(m); return m; };
  const cap = (r, l, c = G) => new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 8, 20), M(c, { roughness: .85 }));
  for (const s of [-1, 1]) {
    const a = big(cap(13, 74), s * 82, -22, 4); a.rotation.x = Math.PI / 2; a.rotation.z = -s * .16;
    big(sph(15, G, { roughness: .85 }), s * 92, -20, 52); for (let i = 0; i < 4; i++) { const f = big(cap(3.6, 10), s * (84 + i * 5.6), -20, 68); f.rotation.x = Math.PI / 2; }
    const l = big(cap(20, 80), s * 28, -24, 108); l.rotation.x = Math.PI / 2; l.rotation.z = s * .05;
    const ft = big(sph(17, G, { roughness: .85 }), s * 32, -6, 166); ft.scale.set(.9, 1.5, .7); for (let i = 0; i < 5; i++) big(sph(i === 2 - 2 * s ? 5.4 : 4, 0x74d15f, { roughness: .8 }, 14), s * 32 + (i - 2) * 6.4, 20 - Math.abs(i - 2) * 1.6, 168);
  }
  // pillow mountain
  const pil = big(rbox(130, 34, 52, 0xeef3ff, 15, { roughness: .95 }), 0, -16, -128); pil.rotation.x = .25;
  const head = new THREE.Group(); head.position.set(0, 13, -112); g.add(head);
  const sk = sph(33, G, { roughness: .85 }, 40); sk.scale.set(1.22, .96, .92); sk.castShadow = sk.receiveShadow = false; head.add(sk);
  const hadd = (m, x, y, z) => { m.position.set(x, y, z); m.castShadow = false; m.receiveShadow = false; head.add(m); return m; };
  const nose = hadd(sph(5.4, G, { roughness: .85 }), 0, -1, 29.6); nose.scale.set(1.1, .95, 1);
  const HG = new THREE.MeshStandardMaterial({ color: 0x1f5a2a, roughness: .9 }), lids = [], eyes = [], pupils = [];
  for (const s of [-1, 1]) {
    
    const l = new THREE.Group(); hadd(l, s * 13.4, 6.4, 29.3); l.rotation.y = s * .3;
    const arc = new THREE.Mesh(new THREE.TorusGeometry(5.2, .62, 8, 28, Math.PI * .86), HG); arc.rotation.z = Math.PI + Math.PI * .07; arc.position.y = 2.2; l.add(arc);
    for (let i = -2; i <= 2; i++) { const a = -Math.PI / 2 + i * .42; const e = rbox(.6, 2, .5, HG, .2); e.position.set(Math.cos(a) * 6.3, 2.2 + Math.sin(a) * 6.3, 0); e.rotation.z = a + Math.PI / 2; e.castShadow = false; l.add(e); }
    lids.push(l);
    const e = new THREE.Group(); hadd(e, s * 13, 6.4, 25.4); e.rotation.y = s * .2;
    const w = sph(7.4, 0xffffff, { roughness: .2, emissive: 0xffffff, emissiveIntensity: .25 }, 28); w.scale.z = .7; w.castShadow = false; const p = sph(3.3, 0x14141c, { roughness: .1 }, 20); p.scale.z = .5; p.position.z = 4.6; p.castShadow = false; const h = sph(.9, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 1 }, 10); h.position.set(1.1, 1.2, 6.1); e.add(w, p, h); eyes.push(e); pupils.push(p);
    const br = hadd(rbox(10, 2, 2, HG, .9), s * 13.4, 17.4, 24.4); br.rotation.set(-.4, s * .42, s * -.08);
    const ear = hadd(sph(7, G, { roughness: .85 }), s * 40, 2, -2); ear.scale.set(.5, 1, .8);
  }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(6, .6, 8, 24, Math.PI * .7), HG); mouth.rotation.z = Math.PI + Math.PI * .15; hadd(mouth, 0, -8.2, 29.2);
  const r = seededRand(21), tr = new THREE.InstancedMesh(new THREE.ConeGeometry(2.3, 8, 7), M(0x2c7f3c, { roughness: .9 }), 230), o = new THREE.Object3D();
  for (let i = 0; i < 230; i++) { let a = r() * 6.283, ph = r() * .82, R = 33; if (i > 170) { a = Math.PI / 2 + (i % 2 ? 1 : -1) * (.95 + r() * .5); ph = .9 + r() * .9; } const p = new THREE.Vector3(Math.sin(ph) * Math.cos(a) * R * 1.22, Math.cos(ph) * R * .96, Math.sin(ph) * Math.sin(a) * R * .92 - (i > 170 ? 0 : 3)); o.position.copy(p); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p.clone().normalize()); const s = .7 + r() * .8; o.scale.set(s, s, s); o.updateMatrix(); tr.setMatrixAt(i, o.matrix); }
  tr.frustumCulled = false; head.add(tr);
  return { root: g, belly, head, hedge(c) { HG.color.setHex(c); }, open(v) { lids.forEach(l => l.visible = v < .06); eyes.forEach(e => { e.visible = v >= .06; e.scale.y = Math.max(.05, v); }); }, look(x, y) { pupils.forEach(p => { p.position.x = x; p.position.y = y; }); } };
}
export function town() {
  const g = new THREE.Group(), r = seededRand(11), o = new THREE.Object3D(), c = new THREE.Color();
  const HC = [0xff6b6b, 0x4dabf7, 0xffd43b, 0xa78bfa, 0xf8f9fa, 0xff9f43, 0x63e6be, 0xff8fc7];
  const house = (x, z, i, s = 1) => {
    const h = new THREE.Group(); h.position.set(x, surf(x, z) - .1, z); h.rotation.y = Math.atan2(-x, 14 - z) * .6; h.scale.setScalar(s);
    h.add(at(rbox(3.2, 2.6, 3, HC[i % 8], .1), 0, 1.3, 0));
    const rf = new THREE.Mesh(new THREE.ConeGeometry(2.75, 1.7, 4), M([0xb9382c, 0x3566a8, 0x7a4a9c, 0xc4622d][i % 4], { flatShading: true })); rf.rotation.y = Math.PI / 4; rf.position.y = 3.42; rf.castShadow = true; h.add(rf);
    h.add(at(rbox(.8, 1.3, .1, 0x6b3f22, .04), 0, .65, 1.52)); for (const s of [-1, 1]) h.add(at(rbox(.68, .68, .1, 0xffe9a0, .04, { emissive: 0xffc94a, emissiveIntensity: .45 }), s * 1.02, 1.55, 1.52), at(rbox(.82, .1, .16, 0xffffff, .03), s * 1.02, 1.18, 1.54));
    h.add(at(rbox(.45, 1.2, .45, 0x9b5a3c, .04), 1, 3.7, -.5)); g.add(h);
  };
  [[-9, 1], [9.4, 2], [-11, -7], [11.5, -6], [-7, -13], [7.5, -14], [-16, 5], [17, 7], [-18, -13], [18, -15], [-14, 14], [15, 15.5], [-25, -3], [26, -2], [0, -20], [-12, -23], [13, -24], [-27, 12], [28, 13]].forEach(([x, z], i) => house(x, z, i, .9 + r() * .25));
  // cobble plaza + path
  const cob = canvasTex(512, 512, (q, W) => { q.fillStyle = '#a89f8d'; q.fillRect(0, 0, W, W); for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { const v = 190 + r() * 40; q.fillStyle = `rgb(${v},${v - 8},${v - 24})`; q.beginPath(); q.roundRect(i * 42.6 + (j % 2) * 20 + 3, j * 42.6 + 3, 36, 36, 10); q.fill(); } }); cob.wrapS = cob.wrapT = THREE.RepeatWrapping; cob.repeat.set(4, 4);
  const pl = new THREE.Mesh(new THREE.CylinderGeometry(7.4, 7.6, .3, 40), new THREE.MeshStandardMaterial({ map: cob, roughness: .8 })); pl.position.y = -.08; pl.receiveShadow = true; g.add(pl);
  const pa = new THREE.Mesh(new THREE.BoxGeometry(3.4, .2, 22), new THREE.MeshStandardMaterial({ map: cob, roughness: .8 })); pa.position.set(0, -.75, 17); pa.rotation.x = .1; pa.receiveShadow = true; g.add(pa);
  // trees
  const n = 60, tk = new THREE.InstancedMesh(new THREE.CylinderGeometry(.2, .28, 1.4, 7), M(0x7a4a22), n), lf = new THREE.InstancedMesh(new THREE.SphereGeometry(1.1, 10, 8), new THREE.MeshStandardMaterial({ roughness: .8 }), n);
  for (let i = 0; i < n; i++) { const a = r() * 6.283, d = 13 + r() * 32; let x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x) < 5 && z > 0) x += 9 * Math.sign(x || 1); const s = .8 + r() * .7, y = surf(x, z); o.rotation.set(0, 0, 0); o.scale.setScalar(s); o.position.set(x, y + .6 * s, z); o.updateMatrix(); tk.setMatrixAt(i, o.matrix); o.position.y = y + 2 * s; o.scale.set(s, s * 1.15, s); o.updateMatrix(); lf.setMatrixAt(i, o.matrix); lf.setColorAt(i, c.setHex([0x2f9e44, 0x40c057, 0x5fcf4b, 0xff9fc9][Math.floor(r() * 4)])); }
  tk.castShadow = lf.castShadow = true; tk.frustumCulled = lf.frustumCulled = false; g.add(tk, lf);
  // grass + flowers
  const ng = 1500, gr = new THREE.InstancedMesh(new THREE.ConeGeometry(.09, .5, 4), M(0x3da63a, { roughness: .9 }), ng); for (let i = 0; i < ng; i++) { const a = r() * 6.283, d = 7.8 + Math.pow(r(), 1.3) * 24, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x) < 2.6 && z > 0) continue; o.position.set(x, surf(x, z) + .18, z); o.rotation.set((r() - .5) * .5, 0, (r() - .5) * .5); o.scale.setScalar(.7 + r() * .9); o.updateMatrix(); gr.setMatrixAt(i, o.matrix); } gr.frustumCulled = false; g.add(gr);
  const nf = 260, fl = new THREE.InstancedMesh(new THREE.SphereGeometry(.14, 7, 5), new THREE.MeshStandardMaterial({ roughness: .6 }), nf); for (let i = 0; i < nf; i++) { const a = r() * 6.283, d = 8 + r() * 20, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x) < 2.6 && z > 0) continue; o.rotation.set(0, 0, 0); o.position.set(x, surf(x, z) + .36, z); o.scale.setScalar(.8 + r() * .6); o.updateMatrix(); fl.setMatrixAt(i, o.matrix); fl.setColorAt(i, c.setHex([0xff6b9d, 0xffe066, 0xffffff, 0x9775fa][Math.floor(r() * 4)])); } fl.frustumCulled = false; g.add(fl);
  const s1 = sign(4.6, 1.9, [['MATTRESS TOWN', 78], ['FEET OFF THE GROUND', 50, '#8a1c1c']], { post: 1.8 }); s1.position.set(-5.4, 2.2, 10.5); s1.rotation.y = .3; g.add(s1);
  return g;
}
export { THREE };
