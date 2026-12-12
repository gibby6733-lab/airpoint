// Episode 1 v2 - "In This Town, Everyone Has a Secret..." : action cut, 4 locations (two streets, cafe, classroom). Silent. Frame-addressable.
import * as THREE from 'three';
import { makeLook } from './look.js';
import { buildTown } from './town.js';
import { createSim } from './town_sim.js';
import { makeRey } from './rig.js';
import { CIVILIANS } from './civilians.js';
import { blinkAt } from './motion.js';
import { buildInterior } from './town_interiors.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const q = new URLSearchParams(location.search), W = +q.get('w') || 1080, H = +q.get('h') || 1920, FPS = +q.get('fps') || 24, seed = +q.get('seed') || 7;
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('out'), antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping;
const cam = new THREE.PerspectiveCamera(46, W / H, .3, 2500), PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// ---- town dressing: bunting across the street, string flags, flower planters ----
function dress(scn, T, o) {
  const flagGeo = new THREE.BufferGeometry(); flagGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1.3, 0, 0, .65, -1.6, 0], 3)); flagGeo.computeVertexNormals();
  const cols = ['#e84b4b', '#f2c230', '#3f8fe0', '#3fb56a', '#f08ab0', '#ffffff', '#ff8a3d'], rope = new THREE.MeshStandardMaterial({ color: '#d9cfb8', roughness: .8 }), pole = new THREE.MeshStandardMaterial({ color: '#5b4a3a', roughness: .7 });
  const at = (f, s) => V(o.x + f, 0, o.z + s);
  for (const f of [-18, -7, 4, 15]) {
    const pts = []; for (let k = 0; k <= 20; k++) { const s = -21 + k * 2.1; pts.push(V(o.x + f, 13.4 - 3.2 * (1 - (s / 21) ** 2), o.z + s)); }
    scn.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .09, 5), rope));
    const n = 30, im = new THREE.InstancedMesh(flagGeo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), n), m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -PI / 2, 0)), sc1 = new THREE.Vector3(1, 1, 1);
    for (let k = 0; k < n; k++) { const s = -20 + k * (40 / n), y = 13.4 - 3.2 * (1 - (s / 21) ** 2); m.compose(V(o.x + f, y - .05, o.z + s), q, sc1); im.setMatrixAt(k, m); im.setColorAt(k, new THREE.Color(cols[k % cols.length])); }
    scn.add(im);
    for (const sd of [-1, 1]) { const p1 = new THREE.Mesh(new THREE.CylinderGeometry(.28, .34, 13.6, 8), pole); p1.position.copy(at(f, sd * 21.4)); p1.position.y = 6.8; scn.add(p1); }
  }
  const wood = new THREE.MeshStandardMaterial({ color: '#8a5a3a', roughness: .8 }), leaf = new THREE.MeshStandardMaterial({ color: '#3f8a45', roughness: .9 }), fl = ['#ff5a7a', '#ffd23a', '#ff8a3d', '#c86bff', '#ffffff'];
  let seedv = 5; const rr = () => (seedv = (seedv * 16807) % 2147483647) / 2147483647;
  for (const sd of [-1, 1]) for (let f = -24; f <= 24; f += 6.5) { const x = o.x + f, z = o.z + sd * 13.9; if (T.obst.some((ob) => Math.hypot(ob[0] - x, ob[1] - z) < ob[2] + 2.6)) continue;
    const g = new THREE.Group(); g.position.set(x, 0, z); const bx = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.1, 1.1), wood); bx.position.y = .55; bx.castShadow = true; g.add(bx);
    for (let k = 0; k < 7; k++) { const sp = new THREE.Mesh(new THREE.SphereGeometry(.38 + rr() * .12, 8, 6), k % 2 ? leaf : new THREE.MeshStandardMaterial({ color: fl[(rr() * fl.length) | 0], roughness: .6 })); sp.position.set(-1.3 + k * .43, 1.35 + rr() * .2, (rr() - .5) * .4); g.add(sp); }
    scn.add(g); }
}
const mkTown = (theme, sd, cars, peds) => { const T = buildTown(theme, sd), s = new THREE.Scene(); s.add(T.root); s.background = T.background; s.fog = T.fog; T.fog.near *= 1.6; T.fog.far *= 1.6; const o = V((T.xs[1] + T.xs[2]) / 2, 0, T.zs[1]); const sim = createSim(T, s, { seed: sd + 11, center: [o.x, o.z], radius: 600, cars, peds }); if (theme === 'night') { for (const [c, I, x, z, y] of [['#ffc98f', 300, 6, 7, 9], ['#7fa0ff', 420, 12, -8, 12], ['#ffc98f', 240, -12, 3, 8]]) { const pl = new THREE.PointLight(c, I, 55, 2); pl.position.set(o.x + x, y, o.z + z); s.add(pl); } } dress(s, T, o); return { sc: s, T, sim, town: true, o, mainZ: T.mainZ }; };
const interior = (kind) => { const I = buildInterior(kind, 'maple', 3); const s = new THREE.Scene(); s.add(I.root); s.background = I.background; return { sc: s, I }; };
const base_ = { maple: null, seaside: null, autumn: null, night: null };
const TW = { maple: () => mkTown('maple', 7, 60, 70), seaside: () => mkTown('seaside', 3, 40, 50), autumn: () => mkTown('autumn', 5, 40, 50), night: () => mkTown('night', 4, 30, 40) }, TWc = {};
const town = (k) => (TWc[k] ||= TW[k]());
const CAML_K = { t: 1.5, n: 1.2, i: 0.55 };
const camL = new THREE.PointLight('#fff3e4', 330, 0, 1);
const mk = (k, dx = 0, useMain = false) => ({ get sc() { return town(k).sc; }, get T() { return town(k).T; }, get sim() { return town(k).sim; }, town: true, get o() { const t = town(k); return useMain ? V(t.o.x + 6, 0, t.mainZ) : t.o; }, F: V(1, 0, 0), RT: V(0, 0, 1), y0: 0 });
let cafeI, classI; const ci = () => (cafeI ||= interior('cafe')), cl = () => (classI ||= interior('classroom'));
const LOCS = {
  st: mk('maple'), dt: mk('maple', 0, true), sea: mk('seaside'), aut: mk('autumn'), nt: mk('night'),
  cafe: { get sc() { return ci().sc; }, get I() { return ci().I; }, o: V(-6, 0, -12), F: V(0, 0, 1), RT: V(-1, 0, 0), y0: .5, clamp: true },
  class: { get sc() { return cl().sc; }, get I() { return cl().I; }, o: V(-.75, 0, 0), F: V(0, 0, 1), RT: V(-1, 0, 0), y0: .5, clamp: true },
};
const W3 = (L, f, y, s) => V(L.o.x + L.F.x * f + L.RT.x * s, y, L.o.z + L.F.z * f + L.RT.z * s);
const cast = { rey: makeRey(), mia: CIVILIANS.gossip() };
['teacher', 'cop', 'barista', 'grandma', 'delivery', 'bully'].forEach((k, i) => { cast['c' + i] = CIVILIANS[k](); });
const envTex = (kind) => { const c = document.createElement('canvas'); c.width = 256; c.height = 176; const g = c.getContext('2d');
  g.fillStyle = kind === 'open' ? '#fbfbf4' : kind === 'plain' ? '#f4f4f0' : '#f2e3b8'; g.fillRect(0, 0, 256, 176); g.strokeStyle = '#8a7a50'; g.lineWidth = 6; g.strokeRect(3, 3, 250, 170);
  if (kind === 'open') { g.fillStyle = '#e4d6a8'; g.beginPath(); g.moveTo(0, 0); g.lineTo(256, 0); g.lineTo(128, -60); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.fillRect(24, 30, 208, 120); g.strokeStyle = '#ccc'; g.lineWidth = 3; g.strokeRect(24, 30, 208, 120); g.fillStyle = '#bbb'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.fillText('(blank)', 128, 98); }
  else { g.strokeStyle = '#b9a770'; g.lineWidth = 4; g.beginPath(); g.moveTo(4, 4); g.lineTo(128, 96); g.lineTo(252, 4); g.stroke(); if (kind === 'sealed') { g.fillStyle = '#ffcf3a'; g.beginPath(); g.arc(128, 96, 24, 0, 7); g.fill(); g.fillStyle = '#fff6c0'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.fillText('?', 128, 107); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const TEX = { sealed: envTex('sealed'), plain: envTex('plain'), open: envTex('open') };
for (const [id, c] of Object.entries(cast)) { c.group.traverse((o) => { if (o.isMesh) o.receiveShadow = false; }); c.id = id; c.group.rotation.order = 'YXZ'; const m = new THREE.MeshBasicMaterial({ map: TEX.sealed, toneMapped: false }); const e = new THREE.Mesh(new THREE.PlaneGeometry(.86, .6), m); e.position.set(0, id === 'rey' ? 2.55 : 3.0, .515); c.group.add(e); c.env = e; c.group.visible = false; c.home = null; }
const prop = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.3), new THREE.MeshBasicMaterial({ map: TEX.sealed, toneMapped: false, side: THREE.DoubleSide, color: new THREE.Color(1.5, 1.5, 1.5) })); prop.visible = false;
const setEnv = (c, k) => { c.env.material.map = TEX[k]; c.env.material.color.setScalar(k === 'sealed' ? 1.25 : 1); c.env.scale.setScalar(k === 'open' ? 1.15 : 1); };
const E = { out: (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 4), sm: (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, lin: (x) => Math.min(1, Math.max(0, x)) };
const mix = (a, b, k) => a + (b - a) * k, mixv = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), orb = (deg, d, y) => [d * Math.cos(deg * PI / 180), y, d * Math.sin(deg * PI / 180)];
// ---- staging ----
const R6 = (rf, t, o = {}) => ['c0', 'c1', 'c2', 'c3', 'c4', 'c5'].map((id, i) => { const k = (o.skip || []).includes(i); return { id, f: rf - (o.gap ?? 6) - i * (o.step ?? 1.5), s: [-1.7, 1.9, -.2, -2.8, 2.9, .9][i] * (o.sk ?? 1), face: 0, expr: o.expr ?? 'frown', anim: o.anim ?? 'run', ph: t + i * .37, env: 'sealed', fall: o.fall ? o.fall(i) : 0 }; });

const palm = new THREE.Group(); { const skin = new THREE.MeshStandardMaterial({ color: '#f1c6a2', roughness: .46, emissive: '#7a3a20', emissiveIntensity: .07 }), nail = new THREE.MeshStandardMaterial({ color: '#f7dccb', roughness: .25 }), cuff = new THREE.MeshStandardMaterial({ color: '#35549a', roughness: .85 }), cuff2 = new THREE.MeshStandardMaterial({ color: '#e9eef8', roughness: .7 }), Y = new THREE.Vector3(0, 1, 0);
  const add = (m) => { m.castShadow = m.receiveShadow = true; palm.add(m); return m; };
  add(new THREE.Mesh(new RoundedBoxGeometry(11.2, 1.8, 9.6, 6, .85), skin)).position.set(0, .9, .6);                                                // flat palm
  const tex = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.clearRect(0, 0, 512, 512); g.lineCap = 'round';
    const line = (pts, w, a) => { g.strokeStyle = `rgba(150,82,52,${a})`; g.lineWidth = w; g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) g.quadraticCurveTo(...pts[i]); g.stroke(); };
    line([[90, 330], [170, 250, 300, 250], [330, 200, 420, 210]], 9, .55); line([[110, 170], [230, 220, 250, 330], [260, 380, 300, 430]], 10, .5); line([[150, 120], [200, 180, 230, 230]], 7, .35);
    const rg = g.createRadialGradient(256, 300, 20, 256, 300, 260); rg.addColorStop(0, 'rgba(255,225,200,.35)'); rg.addColorStop(1, 'rgba(255,225,200,0)'); g.fillStyle = rg; g.fillRect(0, 0, 512, 512);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 8.6), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: .5, depthWrite: false })); pl.rotation.x = -PI / 2; pl.position.set(0, 1.82, .8); palm.add(pl);
  const seg = (a1, b1, r, mat = skin) => { const d = b1.clone().sub(a1), len = d.length(), m = add(new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 8, 18), mat)); m.position.copy(a1).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(Y, d.normalize()); return m; };
  const finger = (x, z0, lens, r, curl, yaw = 0, y0 = 1.5) => { let p0 = V(x, y0, z0), ang = .1; for (let k = 0; k < lens.length; k++) { const rr = r * (1 - k * .11), dv = V(Math.sin(yaw), Math.sin(ang), -Math.cos(ang) * Math.cos(yaw)).normalize(), p1 = p0.clone().addScaledVector(dv, lens[k]); seg(p0, p1, rr); const kn = add(new THREE.Mesh(new THREE.SphereGeometry(rr * 1.04, 16, 12), skin)); kn.position.copy(p1); p0 = p1; ang += curl; if (k === lens.length - 1) { const n = add(new THREE.Mesh(new THREE.SphereGeometry(rr * .78, 14, 10), nail)); n.scale.set(.85, .4, 1.0); n.position.copy(p1).addScaledVector(dv, .05); n.position.y += rr * .62; n.lookAt(p1.clone().add(dv)); } } };
  [[-4.2, [2.6, 2.1, 1.8], .95, .46, -.14], [-1.4, [3.0, 2.5, 2.0], 1.0, .5, -.05], [1.4, [2.9, 2.4, 1.9], 1.0, .5, .05], [4.2, [2.3, 1.8, 1.6], .9, .44, .15]].forEach(([x, l, r, c, y]) => finger(x, -3.9, l, r, c, y));
  finger(5.3, -.4, [2.8, 2.3], 1.15, .22, .75, 1.7);                                                                                           // thumb, out to the side
  const th = add(new THREE.Mesh(new THREE.SphereGeometry(2.2, 20, 14), skin)); th.scale.set(1.0, .55, 1.1); th.position.set(4.0, 1.5, 1.2);       // thumb muscle
  const wr = add(new THREE.Mesh(new THREE.CylinderGeometry(2.9, 3.2, 3.2, 28), skin)); wr.rotation.x = PI / 2; wr.position.set(0, 1.5, 6.9);
  const c1 = add(new THREE.Mesh(new THREE.CylinderGeometry(3.7, 3.9, 1.6, 32), cuff2)); c1.rotation.x = PI / 2; c1.position.set(0, 1.6, 8.6);
  const sl = add(new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.5, 7, 32), cuff)); sl.rotation.x = PI / 2; sl.position.set(0, 1.7, 12.6);
  palm.visible = false; }
const L5 = (rf, t, o) => R6(rf, t, o).map((c) => ({ ...c, kind: 'bust' }));
const CROWD = (o = {}) => [['c0', -3.4, -3.0], ['c1', -3.4, 3.0], ['c2', -7, -1.5], ['c3', -7, 1.5], ['c4', -10.6, -3.1], ['c5', -10.6, 3.1]].map(([id, f, s], i) => ({ id, f: f + (o.df || 0), s: s * (o.sk ?? 1), face: o.face ?? 0, expr: o.expr ?? 'smile', env: o.env ?? 'sealed', anim: o.anim, ph: (o.t || 0) + i * .37, shrug: o.shrug, arms: o.arms, turnK: o.turnK, jump: o.jump ? o.jump(i) : 0, headY: Math.sin((o.t || 0) * 3 + i) * .15 })).slice(0, o.n ?? 6);
const LINE6 = (o = {}) => R6(-1.6, 0, { gap: 0, step: 1.5, sk: .62, anim: null, expr: o.expr ?? 'smile', ...o });
const REY = (o = {}) => ({ id: 'rey', f: 0, s: 0, face: 0, expr: 'smile', env: 'plain', ...o });
const B = (id, extra) => ({ id, f: 0, s: 0, face: 0, expr: 'smile', env: 'sealed', kind: 'bust', ...extra });
const walkers = (t, ids, o = {}) => ids.map((id, i) => { const k = (i + 1) / (ids.length + 1), s0 = mix(-3.2, 3.2, k) * (i % 2 ? -1 : 1); return { id, f: -1 - i * 1.6, s: s0 + t * (o.v ?? .9) * (i % 2 ? -1 : 1), faceTo: [-1 - i * 1.6, s0 + 40 * (i % 2 ? -1 : 1)], anim: 'walk', ph: t + i * .5, env: 'sealed', expr: o.expr ?? 'smile', kind: 'bust' }; });
const SHOTS = [
  { id: 'rey_0', loc: 'st', dur: .125, fn(t, u) { return { p: orb(0, 5.6, 4.3), t: [0, 4.1, 0], fov: 38, who: [REY({ kind: 'bust', expr: 'smile' })] }; } },
  { id: 'mia_0', loc: 'st', dur: .125, fn(t, u) { return { p: orb(0, 5.6, 4.3), t: [0, 4.1, 0], fov: 38, who: [B('mia')] }; } },
  { id: 'c0_0', loc: 'st', dur: .125, fn(t, u) { return { p: orb(0, 5.6, 4.3), t: [0, 4.1, 0], fov: 38, who: [B('c0')] }; } },
  { id: 'c1_0', loc: 'st', dur: .125, fn(t, u) { return { p: orb(0, 5.6, 4.3), t: [0, 4.1, 0], fov: 38, who: [B('c1')] }; } },
  { id: 'c2_0', loc: 'st', dur: .125, fn(t, u) { return { p: orb(0, 5.6, 4.3), t: [0, 4.1, 0], fov: 38, who: [B('c2')] }; } },
  { id: 'c3_0', loc: 'st', dur: .125, fn(t, u) { return { p: orb(0, 5.6, 4.3), t: [0, 4.1, 0], fov: 38, who: [B('c3')] }; } },
  { id: 'c4_0', loc: 'st', dur: .125, fn(t, u) { return { p: orb(0, 5.6, 4.3), t: [0, 4.1, 0], fov: 38, who: [B('c4')] }; } },
  { id: 'c5_0', loc: 'st', dur: .125, fn(t, u) { return { p: orb(0, 5.6, 4.3), t: [0, 4.1, 0], fov: 38, who: [B('c5')] }; } },
  { id: 'rey_50', loc: 'st', dur: .125, fn(t, u) { return { p: orb(50, 5.6, 4.3), t: [0, 4.1, 0], fov: 38, who: [REY({ kind: 'bust', expr: 'smile' })] }; } },
  { id: 'mia_50', loc: 'st', dur: .125, fn(t, u) { return { p: orb(50, 5.6, 4.3), t: [0, 4.1, 0], fov: 38, who: [B('mia')] }; } },
  { id: 'c0_50', loc: 'st', dur: .125, fn(t, u) { return { p: orb(50, 5.6, 4.3), t: [0, 4.1, 0], fov: 38, who: [B('c0')] }; } },
  { id: 'c1_50', loc: 'st', dur: .125, fn(t, u) { return { p: orb(50, 5.6, 4.3), t: [0, 4.1, 0], fov: 38, who: [B('c1')] }; } },
  { id: 'c2_50', loc: 'st', dur: .125, fn(t, u) { return { p: orb(50, 5.6, 4.3), t: [0, 4.1, 0], fov: 38, who: [B('c2')] }; } },
  { id: 'c3_50', loc: 'st', dur: .125, fn(t, u) { return { p: orb(50, 5.6, 4.3), t: [0, 4.1, 0], fov: 38, who: [B('c3')] }; } },
  { id: 'c4_50', loc: 'st', dur: .125, fn(t, u) { return { p: orb(50, 5.6, 4.3), t: [0, 4.1, 0], fov: 38, who: [B('c4')] }; } },
  { id: 'c5_50', loc: 'st', dur: .125, fn(t, u) { return { p: orb(50, 5.6, 4.3), t: [0, 4.1, 0], fov: 38, who: [B('c5')] }; } },
  { id: 'rey_150', loc: 'st', dur: .125, fn(t, u) { return { p: orb(150, 5.6, 4.3), t: [0, 4.1, 0], fov: 38, who: [REY({ kind: 'bust', expr: 'smile' })] }; } },
  { id: 'mia_150', loc: 'st', dur: .125, fn(t, u) { return { p: orb(150, 5.6, 4.3), t: [0, 4.1, 0], fov: 38, who: [B('mia')] }; } },
  { id: 'c0_150', loc: 'st', dur: .125, fn(t, u) { return { p: orb(150, 5.6, 4.3), t: [0, 4.1, 0], fov: 38, who: [B('c0')] }; } },
  { id: 'c1_150', loc: 'st', dur: .125, fn(t, u) { return { p: orb(150, 5.6, 4.3), t: [0, 4.1, 0], fov: 38, who: [B('c1')] }; } },
  { id: 'c2_150', loc: 'st', dur: .125, fn(t, u) { return { p: orb(150, 5.6, 4.3), t: [0, 4.1, 0], fov: 38, who: [B('c2')] }; } },
  { id: 'c3_150', loc: 'st', dur: .125, fn(t, u) { return { p: orb(150, 5.6, 4.3), t: [0, 4.1, 0], fov: 38, who: [B('c3')] }; } },
  { id: 'c4_150', loc: 'st', dur: .125, fn(t, u) { return { p: orb(150, 5.6, 4.3), t: [0, 4.1, 0], fov: 38, who: [B('c4')] }; } },
  { id: 'c5_150', loc: 'st', dur: .125, fn(t, u) { return { p: orb(150, 5.6, 4.3), t: [0, 4.1, 0], fov: 38, who: [B('c5')] }; } },
];
let acc = 0; for (const s of SHOTS) { s.f0 = acc; s.n = Math.round(s.dur * FPS); acc += s.n; }
window.TOTAL_FRAMES = acc; window.SHOTS = SHOTS.map((s) => ({ id: s.id, text: s.text, size: s.size || 58, f0: s.f0, n: s.n }));
const MX = .92, MY = .8, v = new THREE.Vector3();
function corners(L, base, kind, sc = 1, yb = 0) { const [hw, y0, y1] = (kind === 'bust' ? [1.05, 2.7, 5.5] : kind === 'chest' ? [1.05, 2.2, 5.5] : [1.6, -.05, 5.5]).map((x, i) => i ? x * sc + yb : x * sc), c = []; for (const sx of [-1, 1]) for (const sf of [-1, 1]) for (const y of [y0, y1]) c.push(V(base.x + L.F.x * sf * .7 + L.RT.x * sx * hw, y, base.z + L.F.z * sf * .7 + L.RT.z * sx * hw)); return c; }
const maxNdc = (pts) => { cam.updateMatrixWorld(); cam.updateProjectionMatrix(); let mx = 0, my = 0; for (const p of pts) { v.copy(p).project(cam); if (v.z > 1 || v.z < -1) return [9, 9]; mx = Math.max(mx, Math.abs(v.x)); my = Math.max(my, Math.abs(v.y)); } return [mx, my]; };
const log = [];
const RAWS = [];
function stage(i, rawOnly) {
  const s = SHOTS.find((x) => i >= x.f0 && i < x.f0 + x.n) || SHOTS[SHOTS.length - 1]; if (!rawOnly) for (let j = Math.max(s.f0, i - 28); j <= Math.min(s.f0 + s.n - 1, i + 28); j++) if (RAWS[j] === undefined) stage(j, true);
  const L = LOCS[s.loc], t = (i - s.f0) / FPS, u = (i - s.f0) / Math.max(1, s.n - 1), d = s.fn(t, u), gt = i / FPS, base = Math.atan2(L.F.x, L.F.z);
  Object.values(cast).forEach((c) => { c.group.visible = false; L.sc.add(c.group); }); L.sc.add(prop); L.sc.add(camL); camL.intensity = L.I ? 110 : (L.T && L.T.theme && L.T.theme.night ? 260 : 330);
  const feat = []; palm.visible = !!s.hand; if (s.hand) { palm.position.copy(W3(L, 0, 0, 0)); palm.rotation.y = base; L.sc.add(palm); }
  for (const w of d.who) {
    const c = cast[w.id], pt = c.parts; c.group.visible = true; c.group.position.copy(W3(L, w.f, L.y0 + (w.y || 0), w.s)); c.group.scale.setScalar(w.scale || 1); c.pos = c.group.position.clone(); c.pos.y = 0;
    c.pose('relaxed'); pt.headPivot.rotation.set(w.headX || 0, w.headY || 0, 0); pt.torso.rotation.set(0, 0, 0); c.group.rotation.set(0, base + (w.face || 0) * PI / 180 + (w.spin || 0), 0);
    if (w.faceTo) { const T = W3(L, w.faceTo[0], 0, w.faceTo[1]); c.group.rotation.y = Math.atan2(T.x - c.group.position.x, T.z - c.group.position.z); }
    if (w.turnK !== undefined) c.group.rotation.y = base + PI * (1 - w.turnK);
    pt.headPivot.rotation.z = Math.sin(gt * 1.7 + (w.f || 0)) * .05; pt.headPivot.rotation.x += Math.sin(gt * 1.3 + (w.s || 0)) * .03; const br = Math.sin(gt * 2.4 + w.f) * .03; pt.armL.rotation.z = -.1 - br; pt.armR.rotation.z = .1 + br;
    if (w.anim === 'run' || w.anim === 'walk') { const run = w.anim === 'run', ph = (w.ph || 0) * (run ? 13 : 8), sw = Math.sin(ph), a = run ? .95 : .5; pt.legL.rotation.x = -sw * a; pt.legR.rotation.x = sw * a; pt.armL.rotation.x = sw * a * .9; pt.armR.rotation.x = -sw * a * .9; c.group.position.y += Math.abs(Math.cos(ph)) * (run ? .2 : .09); if (run) c.group.rotation.x = .2; }
    if (w.up) { pt.armR.rotation.x = 0; pt.armR.rotation.z = 2.8 + Math.sin(gt * 9) * .12; }
    if (w.wave) pt.armR.rotation.z = 2.5 + Math.sin(gt * 9) * .3;
    if (w.reachBack) { pt.armR.rotation.x = 1.1 * w.reachBack; pt.armR.rotation.z = .35; pt.armL.rotation.x = .3 * w.reachBack; }
    if (w.arms) { pt.armL.rotation.z = -.1 - 2.3 * w.arms; pt.armR.rotation.z = .1 + 2.3 * w.arms; }
    if (w.shrug) { const k = w.shrug === 1 ? E.sm(Math.sin(gt * 1.6) * .5 + .5) : w.shrug; pt.armL.rotation.z = -.1 - .45 * k; pt.armR.rotation.z = .1 + .45 * k; pt.armL.rotation.x = pt.armR.rotation.x = -.3 * k; }
    if (w.panic) { pt.armL.rotation.z = -.9 + Math.sin(gt * 14) * .2; pt.armR.rotation.z = .9 - Math.sin(gt * 14) * .2; pt.armL.rotation.x = pt.armR.rotation.x = -.5; }
    if (w.hand !== undefined) { pt.armL.rotation.z = -.1 - 1.0 * w.hand; pt.armR.rotation.z = .1 + 1.0 * w.hand; }
    if (w.jump) { c.group.position.y += 4 * w.jump * (1 - w.jump) * 1.3; pt.legL.rotation.x = -.5 * Math.sin(w.jump * PI); pt.legR.rotation.x = .3 * Math.sin(w.jump * PI); }
    if (w.airY) { c.group.position.y += w.airY; pt.armL.rotation.z = -2.6; pt.armR.rotation.z = 2.6; pt.legL.rotation.x = -.7; pt.legR.rotation.x = .5; }
    if (w.fall) { c.group.rotation.x = w.fall * 1.45; c.group.position.y += w.fall * .9; pt.armL.rotation.x = pt.armR.rotation.x = -w.fall * 1.2; }
    if (w.back) { c.group.rotation.x = -.35 * Math.min(1, w.back); }
    let env = w.env || 'sealed'; setEnv(c, env); if (w.glow) c.env.material.color.setScalar(1.8);
    c.setExpression(w.expr || 'smile', blinkAt(gt + (w.s || 0)));
    if (!w.bg) feat.push([c, w.kind || (w.id === 'rey' || w.anim === 'run' || w.airY ? 'full' : 'bust'), w.scale || 1, w.y || 0]);
  }
  prop.visible = !!d.prop; if (d.prop) { prop.position.copy(W3(L, d.prop[0], d.prop[1], d.prop[2])); prop.rotation.set(0, 0, Math.sin(gt * 5) * .12); prop.rotation.y = base + (d.propSpin ?? Math.sin(gt * 3) * .3); prop.scale.setScalar(d.propScale || 1); prop.material.map = TEX[d.propTex || 'sealed']; }
  const pos = W3(L, d.p[0], d.p[1], d.p[2]), tgt = W3(L, d.t[0], d.t[1], d.t[2]);
  cam.position.copy(pos); cam.up.set(0, 1, 0); cam.fov = d.fov || 46; cam.lookAt(tgt); if (d.roll) cam.rotateZ(d.roll); cam.updateMatrixWorld(); camL.position.copy(cam.position).add(V(0, 2.2, 0)); { const dd = Math.max(3, cam.position.distanceTo(tgt)); camL.intensity = (CAML_K[L.I ? 'i' : (L.T && L.T.theme && L.T.theme.night ? 'n' : 't')]) * Math.min(dd, 16); }
  const pts = feat.flatMap(([c, k, sc, yb]) => corners(L, c.pos, k, sc, yb)); let adj = 0, g = maxNdc(pts);
  const dir0 = pos.clone().sub(tgt), clampP = () => { cam.position.y = Math.max(.6, cam.position.y); if (L.clamp) { cam.position.x = Math.min(23, Math.max(-23, cam.position.x)); cam.position.y = Math.min(13, cam.position.y); } };
  const place = (k) => { cam.position.copy(tgt).addScaledVector(dir0, k); clampP(); cam.lookAt(tgt); if (d.roll) cam.rotateZ(d.roll); cam.updateMatrixWorld(); return maxNdc(pts); }, bad = (q) => q[0] > MX || q[1] > MY;
  let raw = 1; g = place(1); if (bad(g)) { let hi = 1.04; while (bad(place(hi)) && hi < 14) hi *= 1.25; let lo = Math.max(1, hi / 1.25); for (let q = 0; q < 14; q++) { const mid = (lo + hi) / 2; if (bad(place(mid))) lo = mid; else hi = mid; } raw = hi; }
  RAWS[i] = raw; let sc = raw;
  if (!rawOnly) { const W = 14, lo2 = Math.max(s.f0, i - 2 * W), hi2 = Math.min(s.f0 + s.n - 1, i + 2 * W); const env = (j) => { let m = 1; for (let q = Math.max(s.f0, j - W); q <= Math.min(s.f0 + s.n - 1, j + W); q++) m = Math.max(m, RAWS[q] ?? 1); return m; }; let sum = 0, cnt = 0; for (let j = Math.max(s.f0, i - W); j <= Math.min(s.f0 + s.n - 1, i + W); j++) { sum += env(j); cnt++; } sc = Math.max(sum / cnt, raw); }
  adj = sc > 1.001 ? 1 : 0; g = place(sc);
  if (g[0] > MX || g[1] > MY) { let k = 0; while ((g[0] > MX || g[1] > MY) && k++ < 40) { cam.fov *= 1.03; g = maxNdc(pts); } }
  let ymin = 9, ymax = -9; for (const q of pts) { v.copy(q).project(cam); ymin = Math.min(ymin, v.y); ymax = Math.max(ymax, v.y); }
  log[i] = { cx: +cam.position.x.toFixed(4), cy: +cam.position.y.toFixed(4), cz: +cam.position.z.toFixed(4), i, shot: s.id, ymin: +ymin.toFixed(3), ymax: +ymax.toFixed(3), adj, fovAdd: +(cam.fov / (d.fov || 46)).toFixed(3), mx: +g[0].toFixed(3), my: +g[1].toFixed(3) };
  return { d, L };
}
window.checkAll = () => { for (let i = 0; i < window.TOTAL_FRAMES; i++) stage(i); return log; };
const looks = new Map();
window.renderFrame = (i) => { const { d, L } = stage(i); const s2 = SHOTS.find((x) => i >= x.f0 && i < x.f0 + x.n) || SHOTS[SHOTS.length - 1];
  if (L.town) { L.sim.advance(i / FPS); for (const c of L.sim.cars) c.g.visible = Math.hypot(c.g.position.x - L.o.x, c.g.position.z - L.o.z) >= 130; L.T.fitSun(L.o.x, L.o.z, 160); }
  const lk = (window.__lk ||= makeLook(r, L.sc, cam, W, H, { bloom: .27, threshold: 1.4 })); lk.setScene(L.sc);
  r.toneMappingExposure = (L.I ? L.I.exposure : 1) * (L.T && L.T.theme && L.T.theme.night ? 1.25 : 1); const G = s2.grade || {}; lk.grade.fade.value = d.fade || 0; lk.grade.blur.value = d.blur || 0; lk.grade.sat.value = G.sat ?? 1.28; lk.grade.tint.value = G.tint ?? 1; lk.grade.vig.value = G.vig ?? .22; lk.grade.sepia.value = G.sepia ?? 0;
  lk.render(); return r.domElement.toDataURL('image/jpeg', .92); };
window.__ready = true;
