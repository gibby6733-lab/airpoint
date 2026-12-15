// Episode "I Became The Plug" (RS-002): first-person memory storytime, timed to episodes/RS-002/audio/words.json. Frame-addressable.
import * as THREE from 'three';
import { makeLook } from './look.js';
import { buildTown } from './town.js';
import { createSim } from './town_sim.js';
import { makeRey } from './rig.js';
import { CIVILIANS } from './civilians.js';
import { blinkAt } from './motion.js';
import { buildInterior } from './town_interiors.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const q = new URLSearchParams(location.search), W = +q.get('w') || 1080, H = +q.get('h') || 1920, FPS = +q.get('fps') || 24, seed = +q.get('seed') || 7, HQ = q.get('hq') === '1', NOCAST = q.get('nocast') === '1';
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
let livI, cafeI, classI; const lv = () => (livI ||= interior('living')); const ci = () => (cafeI ||= interior('cafe')), cl = () => (classI ||= interior('classroom'));
const LOCS = {
  st: mk('maple'), dt: mk('maple', 0, true), sea: mk('seaside'), aut: mk('autumn'), nt: mk('night'),
  cafe: { get sc() { return ci().sc; }, get I() { return ci().I; }, o: V(-6, 0, -12), F: V(0, 0, 1), RT: V(-1, 0, 0), y0: .5, clamp: true },
  liv: { get sc() { return lv().sc; }, get I() { return lv().I; }, o: V(-.75, 0, 0), F: V(0, 0, 1), RT: V(-1, 0, 0), y0: .5, clamp: true },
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
const noticeTex = () => { const c = document.createElement('canvas'); c.width = 256; c.height = 176; const g = c.getContext('2d'); g.fillStyle = '#f6f0dc'; g.fillRect(0, 0, 256, 176); g.strokeStyle = '#a53a2a'; g.lineWidth = 8; g.strokeRect(4, 4, 248, 168); g.fillStyle = '#a53a2a'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.fillText('RENT NOTICE', 128, 56); g.fillStyle = '#444'; g.font = 'bold 28px sans-serif'; g.fillText('DUE ON THE 1ST', 128, 104); g.fillRect(40, 124, 176, 6); g.fillRect(40, 142, 120, 6); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const TEX = { sealed: envTex('sealed'), plain: envTex('plain'), open: envTex('open'), notice: noticeTex() };
// paper bag: origin at the top handle so it hangs from the hand
const bag = new THREE.Group(); { const pm = new THREE.MeshStandardMaterial({ color: '#b98a55', roughness: 1 }), dk = new THREE.MeshStandardMaterial({ color: '#9a7040', roughness: 1 }); const bd = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.5, .8), pm); bd.position.y = -1.05; const fold = new THREE.Mesh(new THREE.BoxGeometry(1.14, .3, .84), dk); fold.position.y = -.38; const hn = new THREE.Mesh(new THREE.TorusGeometry(.3, .04, 6, 14, Math.PI), dk); hn.position.y = -.28; bd.castShadow = fold.castShadow = true; bag.add(bd, fold, hn); bag.visible = false; }
for (const [id, c] of Object.entries(cast)) { c.group.traverse((o) => { if (o.isMesh) o.receiveShadow = false; }); c.id = id; c.group.rotation.order = 'YXZ'; const m = new THREE.MeshBasicMaterial({ map: TEX.sealed, toneMapped: false }); const e = new THREE.Mesh(new THREE.PlaneGeometry(.86, .6), m); e.position.set(0, id === 'rey' ? 2.55 : 3.0, .515); c.group.add(e); c.env = e; c.group.visible = false; c.home = null; }
Object.values(cast).forEach((c) => { c.env.visible = false; });
const prop = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.3), new THREE.MeshBasicMaterial({ map: TEX.sealed, toneMapped: false, side: THREE.DoubleSide, color: new THREE.Color(1.5, 1.5, 1.5) })); prop.visible = false;
const setEnv = (c, k) => { return;  c.env.material.map = TEX[k]; c.env.material.color.setScalar(k === 'sealed' ? 1.25 : 1); c.env.scale.setScalar(k === 'open' ? 1.15 : 1); };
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
  { id: 'notice', loc: 'aut', dur: 2.9, fn(t, u) { return { p: orb(mix(-30, 12, u), mix(9, 7, u), 6.0), t: [0, 3.6, 0], fov: 46, prop: [2.4, 4.6, 0], propScale: .5, propTex: 'notice', propSpin: .3, who: [REY({ expr: 'sad', kind: 'bust' })] }; } },
  { id: 'grandma', loc: 'liv', dur: 2.6, fn(t, u) { return { p: orb(mix(18, -6, u), mix(7, 5.6, u), 4.2), t: [0, 4, 0], fov: 40, who: [B('c3', { expr: 'sad' })] }; } },
  { id: 'guy', loc: 'aut', dur: 1.9, fn(t, u) { return { p: orb(-18, mix(7, 5.2, u), 1.8), t: [0, 4.2, 0], fov: 44, who: [B('c5', { expr: 'smug' })] }; } },
  { id: 'offer', loc: 'aut', dur: 2.2, fn(t, u) { return { p: orb(mix(8, -6, u), mix(8, 5.4, E.sm(u)), 9), t: [0, 2.6, 0], fov: 50, bag: { on: 'c5' }, who: [{ ...B('c5', { expr: 'smug' }), hold: -.9 }] }; } },
  { id: 'no', loc: 'aut', dur: 1.8, fn(t, u) { return { p: orb(mix(-10, 12, u), 6, 4.0), t: [0, 4, 0], fov: 42, who: [REY({ expr: 'frown', kind: 'bust', headY: Math.sin(t * 8) * .5 * (1 - E.sm(t / 1.6)) })] }; } },
  { id: 'yes', loc: 'aut', dur: 1.0, fn(t, u) { return { p: orb(mix(30, 10, u), 5.5, 3.8), t: [0, 4, 0], fov: 40, bag: { on: 'rey' }, who: [REY({ expr: 'sad', kind: 'bust', hold: -.8 })] }; } },
  { id: 'rich', loc: 'st', dur: 2.3, fn(t, u) { const rs = mix(-5, 5, u); return { p: [9, 3.4, rs + 5], t: [0, 3.0, rs], fov: 46, bag: { on: 'rey' }, who: [REY({ s: rs, face: -55, anim: 'walk', ph: t, expr: 'smile' })] }; } },
  { id: 'watched', loc: 'nt', dur: 2.5, fn(t, u) { return { p: orb(mix(-25, 15, u), 6.2, 4.4), t: [0, 4, 0], fov: 42, bag: { on: 'rey' }, who: [REY({ hold: -.7, expr: 'surprised', kind: 'bust', headY: Math.sin(t * 2.2) * .7 }), { id: 'c1', f: -7, s: 5, face: 200, expr: 'frown', kind: 'bust', bg: true }] }; } },
  { id: 'heavy1', loc: 'nt', dur: 2.0, fn(t, u) { return { p: orb(5, mix(7.5, 4.6, u), 3.9), t: [0, 3.8, 0], fov: 42, bag: { on: 'rey' }, who: [REY({ hold: -.7, expr: 'sad', kind: 'bust', headX: .3 })] }; } },
  { id: 'heavy2', loc: 'nt', dur: 2.1, fn(t, u) { return { p: orb(mix(22, -8, u), mix(4.4, 3.6, u), 3.0), t: [0, 2.8, 0], fov: 46, roll: 5 * PI / 180, bag: { on: 'rey' }, who: [REY({ hold: -.7, expr: 'sad', kind: 'bust', headX: .3 })] }; } },
  { id: 'late', loc: 'nt', dur: 1.9, fn(t, u) { const rs = mix(-5, 5, u); return { p: [9, 3.0, rs + 5], t: [0, 2.8, rs], fov: 46, bag: { on: 'rey' }, who: [REY({ s: rs, face: -55, anim: 'walk', ph: t, expr: 'sad' })] }; } },
  { id: 'light', loc: 'liv', dur: 1.8, fn(t, u) { return { p: orb(-14, mix(6.5, 5, u), 4.2), t: [0, 4, 0], fov: 40, who: [B('c3', { expr: 'smile' })] }; } },
  { id: 'proud', loc: 'liv', dur: 1.8, fn(t, u) { return { p: orb(8, mix(7.4, 6.2, u), 4.4), t: [0, 4, 0], fov: 44, who: [{ ...REY({ expr: 'sad', kind: 'bust', headX: .3 }), s: -1.2 }, { ...B('c3', { expr: 'smile' }), s: 1.2 }] }; } },
  { id: 'deserve', loc: 'liv', dur: 1.7, fn(t, u) { return { p: orb(mix(-18, -4, u), 5, 4.2), t: [0, 4, 0], fov: 40, who: [REY({ expr: 'sad', kind: 'bust', headX: .4 })] }; } },
  { id: 'river', loc: 'sea', dur: 2.4, fn(t, u) { const rel = 1.1, tau = Math.max(0, t - rel), thrown = t >= rel, ar = t < .8 ? mix(0, 1.2, E.sm(t / .8)) : t < rel ? mix(1.2, -2.4, E.sm((t - .8) / (rel - .8))) : -2.4, by = 4 + 8 * tau - 8 * tau * tau; return { p: orb(60, mix(9, 8, u), 5), t: [2, 3, 0], fov: 46, bag: thrown ? (by > 0 ? { world: [.8 + 6 * tau, by, 1 + 1 * tau], spin: tau * 4 } : null) : { on: 'rey' }, who: [REY({ expr: 'sad', hold: ar })] }; } },
  { id: 'tell', loc: 'liv', dur: 1.5, fn(t, u) { return { p: orb(0, 6.5, 4.4), t: [0, 4, 0], fov: 44, who: [{ ...REY({ expr: 'sad', kind: 'bust' }), s: -1.2 }, { ...B('c3', { expr: 'sad' }), s: 1.2 }] }; } },
  { id: 'hand', loc: 'liv', dur: 2.5, fn(t, u) { return { p: orb(mix(12, -6, u), 6.4, 5.6), t: [0, 3.6, 0], fov: 44, who: [{ ...REY({ expr: 'sad', kind: 'bust', hold: -1.3, both: 1 }), s: -.95, faceTo: [0, .95] }, { ...B('c3', { expr: 'smile' }), s: .95, faceTo: [0, -.95], hold: -1.3, both: 1 }] }; } },
  { id: 'easy', loc: 'nt', dur: 1.8, fn(t, u) { return { p: orb(mix(5, -10, u), mix(5, 6.2, u), 4.0), t: [0, 3.9, 0], fov: 42, who: [REY({ expr: 'sad', kind: 'bust' })] }; } },
  { id: 'end', loc: 'nt', dur: 1.7, fn(t, u) { return { p: orb(0, mix(7, 16, E.sm(u)), mix(4, 8, E.sm(u))), t: [0, 3.4, 0], fov: 44, fade: t > 1.2 ? E.sm((t - 1.2) / .5) : 0, who: [REY({ expr: 'sad' })] }; } },
];
let acc = 0; for (const s of SHOTS) { s.f0 = acc; s.n = Math.round(s.dur * FPS); acc += s.n; }
window.TOTAL_FRAMES = acc; window.SHOTS = SHOTS.map((s) => ({ id: s.id, text: s.text, size: s.size || 58, f0: s.f0, n: s.n }));
const SMW = Math.round(14 * FPS / 24), SM2 = 2 * SMW, MX = .92, MY = .8, v = new THREE.Vector3();
function corners(L, base, kind, sc = 1, yb = 0) { const [hw, y0, y1] = (kind === 'bust' ? [1.05, 2.7, 5.5] : kind === 'chest' ? [1.05, 2.2, 5.5] : [1.6, -.05, 5.5]).map((x, i) => i ? x * sc + yb : x * sc), c = []; for (const sx of [-1, 1]) for (const sf of [-1, 1]) for (const y of [y0, y1]) c.push(V(base.x + L.F.x * sf * .7 + L.RT.x * sx * hw, y, base.z + L.F.z * sf * .7 + L.RT.z * sx * hw)); return c; }
const maxNdc = (pts) => { cam.updateMatrixWorld(); cam.updateProjectionMatrix(); let mx = 0, my = 0; for (const p of pts) { v.copy(p).project(cam); if (v.z > 1 || v.z < -1) return [9, 9]; mx = Math.max(mx, Math.abs(v.x)); my = Math.max(my, Math.abs(v.y)); } return [mx, my]; };
const log = [];
const RAWS = [];
function stage(i, rawOnly) {
  const s = SHOTS.find((x) => i >= x.f0 && i < x.f0 + x.n) || SHOTS[SHOTS.length - 1]; if (!rawOnly) for (let j = Math.max(s.f0, i - SM2); j <= Math.min(s.f0 + s.n - 1, i + SM2); j++) if (RAWS[j] === undefined) stage(j, true);
  const L = LOCS[s.loc], t = (i - s.f0) / FPS, u = (i - s.f0) / Math.max(1, s.n - 1), d = s.fn(t, u), gt = i / FPS, base = Math.atan2(L.F.x, L.F.z);
  Object.values(cast).forEach((c) => { c.group.visible = false; L.sc.add(c.group); }); L.sc.add(prop); L.sc.add(camL); camL.intensity = L.I ? 110 : (L.T && L.T.theme && L.T.theme.night ? 260 : 330);
  const feat = []; palm.visible = !!s.hand; if (s.hand) { palm.position.copy(W3(L, 0, 0, 0)); palm.rotation.y = base; L.sc.add(palm); }
  for (const w of d.who) {
    const c = cast[w.id], pt = c.parts; c.group.visible = !NOCAST; c.group.position.copy(W3(L, w.f, L.y0 + (w.y || 0), w.s)); c.group.scale.setScalar(w.scale || 1); c.pos = c.group.position.clone(); c.pos.y = 0;
    c.pose('relaxed'); pt.headPivot.rotation.set(w.headX || 0, w.headY || 0, 0); pt.torso.rotation.set(0, 0, 0); c.group.rotation.set(0, base + (w.face || 0) * PI / 180 + (w.spin || 0), 0);
    if (w.faceTo) { const T = W3(L, w.faceTo[0], 0, w.faceTo[1]); c.group.rotation.y = Math.atan2(T.x - c.group.position.x, T.z - c.group.position.z); }
    if (w.turnK !== undefined) c.group.rotation.y = base + PI * (1 - w.turnK);
    pt.headPivot.rotation.z = Math.sin(gt * 1.7 + (w.f || 0)) * .05; pt.headPivot.rotation.x += Math.sin(gt * 1.3 + (w.s || 0)) * .03; const br = Math.sin(gt * 2.4 + w.f) * .03; pt.armL.rotation.z = -.1 - br; pt.armR.rotation.z = .1 + br;
    if (w.anim === 'run' || w.anim === 'walk') { const run = w.anim === 'run', ph = (w.ph || 0) * (run ? 13 : 8), sw = Math.sin(ph), a = run ? .95 : .5; pt.legL.rotation.x = -sw * a; pt.legR.rotation.x = sw * a; pt.armL.rotation.x = sw * a * .9; pt.armR.rotation.x = -sw * a * .9; c.group.position.y += Math.abs(Math.cos(ph)) * (run ? .2 : .09); if (run) c.group.rotation.x = .2; }
    if (w.up) { pt.armR.rotation.x = 0; pt.armR.rotation.z = 2.8 + Math.sin(gt * 9) * .12; }
    if (w.wave) pt.armR.rotation.z = 2.5 + Math.sin(gt * 9) * .3;
    if (w.reachBack) { pt.armR.rotation.x = 1.1 * w.reachBack; pt.armR.rotation.z = .35; pt.armL.rotation.x = .3 * w.reachBack; }
    if (w.hold !== undefined) { pt.armR.rotation.x = w.hold; if (w.both) pt.armL.rotation.x = w.hold; }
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
  bag.visible = false; if (bag.parent) bag.parent.remove(bag);
  if (d.bag) { if (d.bag.on) { const c = cast[d.bag.on], ar = c.parts.armR; ar.add(bag); bag.position.set(.1, -1.9, .45); bag.rotation.set(-ar.rotation.x, 0, 0); bag.rotation.z = Math.sin(gt * 3) * .06; bag.visible = !NOCAST; } else { L.sc.add(bag); bag.position.copy(W3(L, d.bag.world[0], d.bag.world[1], d.bag.world[2])); bag.rotation.set(d.bag.spin || 0, base, d.bag.tilt || 0); bag.visible = !NOCAST; } }
  const pos = W3(L, d.p[0], d.p[1], d.p[2]), tgt = W3(L, d.t[0], d.t[1], d.t[2]);
  cam.position.copy(pos); cam.up.set(0, 1, 0); cam.fov = d.fov || 46; cam.lookAt(tgt); if (d.roll) cam.rotateZ(d.roll); cam.updateMatrixWorld(); camL.position.copy(cam.position).add(V(0, 2.2, 0)); { const dd = Math.max(3, cam.position.distanceTo(tgt)); camL.intensity = (CAML_K[L.I ? 'i' : (L.T && L.T.theme && L.T.theme.night ? 'n' : 't')]) * Math.min(dd, 16); }
  const pts = feat.flatMap(([c, k, sc, yb]) => corners(L, c.pos, k, sc, yb)); let adj = 0, g = maxNdc(pts);
  const dir0 = pos.clone().sub(tgt), clampP = () => { cam.position.y = Math.max(.6, cam.position.y); if (L.clamp) { cam.position.x = Math.min(23, Math.max(-23, cam.position.x)); cam.position.y = Math.min(13, cam.position.y); } };
  const place = (k) => { cam.position.copy(tgt).addScaledVector(dir0, k); clampP(); cam.lookAt(tgt); if (d.roll) cam.rotateZ(d.roll); cam.updateMatrixWorld(); return maxNdc(pts); }, bad = (q) => q[0] > MX || q[1] > MY;
  let raw = 1; g = place(1); if (bad(g)) { let hi = 1.04; while (bad(place(hi)) && hi < 14) hi *= 1.25; let lo = Math.max(1, hi / 1.25); for (let q = 0; q < 14; q++) { const mid = (lo + hi) / 2; if (bad(place(mid))) lo = mid; else hi = mid; } raw = hi; }
  RAWS[i] = raw; let sc = raw;
  if (!rawOnly) { const W = SMW, lo2 = Math.max(s.f0, i - 2 * W), hi2 = Math.min(s.f0 + s.n - 1, i + 2 * W); const env = (j) => { let m = 1; for (let q = Math.max(s.f0, j - W); q <= Math.min(s.f0 + s.n - 1, j + W); q++) m = Math.max(m, RAWS[q] ?? 1); return m; }; let sum = 0, cnt = 0; for (let j = Math.max(s.f0, i - W); j <= Math.min(s.f0 + s.n - 1, i + W); j++) { sum += env(j); cnt++; } sc = Math.max(sum / cnt, raw); }
  adj = sc > 1.001 ? 1 : 0; g = place(sc);
  if (g[0] > MX || g[1] > MY) { let k = 0; while ((g[0] > MX || g[1] > MY) && k++ < 40) { cam.fov *= 1.03; g = maxNdc(pts); } }
  let ymin = 9, ymax = -9; for (const q of pts) { v.copy(q).project(cam); ymin = Math.min(ymin, v.y); ymax = Math.max(ymax, v.y); }
  log[i] = { cx: +cam.position.x.toFixed(4), cy: +cam.position.y.toFixed(4), cz: +cam.position.z.toFixed(4), i, shot: s.id, ymin: +ymin.toFixed(3), ymax: +ymax.toFixed(3), adj, fovAdd: +(cam.fov / (d.fov || 46)).toFixed(3), mx: +g[0].toFixed(3), my: +g[1].toFixed(3) };
  return { d, L };
}
window.checkAll = () => { for (let i = 0; i < window.TOTAL_FRAMES; i++) stage(i); return log; };

// ---- automated character/scene audit (QC test 1, 2, 4, 5, 6): node audit_ep4.js ----
const REST = {}, HAIR = {};
window.__cast = cast;
window.auditFrame = (i) => {
  const { d } = stage(i), shot = SHOTS.find((x) => i >= x.f0 && i < x.f0 + x.n) || SHOTS[SHOTS.length - 1], out = [], B3 = new THREE.Box3(), vv = new THREE.Vector3();
  for (const w of d.who) {
    const c = cast[w.id], P = c.parts, g = c.group, hp = P.headPivot, flag = (test, msg) => out.push({ i, shot: shot.id, id: w.id, test, msg });
    g.updateMatrixWorld(true);
    // T1 character integrity: all parts present, visible, finite, attached to the right parent, rest transform unchanged
    for (const k of ['head', 'face', 'torso', 'armL', 'armR', 'legL', 'legR', 'headPivot']) { const o = P[k]; if (!o) { flag('T1', 'missing part ' + k); continue; } if (!g.visible || o.visible === false) flag('T1', k + ' hidden'); const e = o.matrixWorld.elements; if (e.some((x) => !Number.isFinite(x))) flag('T1', k + ' NaN transform'); }
    for (const k of ['torso', 'armL', 'armR', 'legL', 'legR', 'headPivot']) if (P[k] && P[k].parent !== g) flag('T1', k + ' detached from body');
    for (const k of ['head', 'face', 'hair']) if (P[k] && P[k].parent !== hp) flag('T2', k + ' not attached to head pivot');
    const rest = (REST[w.id] ||= Object.fromEntries(['head', 'face', 'torso', 'armL', 'armR', 'legL', 'legR', 'headPivot', 'hair'].filter((k) => P[k]).map((k) => [k, [P[k].position.toArray(), P[k].scale.toArray()]])));
    for (const k in rest) { const o = P[k], [p0, s0] = rest[k]; if (o.position.distanceTo(vv.fromArray(p0)) > 1e-4) flag('T1', k + ' moved off its joint by ' + o.position.distanceTo(vv.fromArray(p0)).toFixed(3)); if (o.scale.distanceTo(vv.fromArray(s0)) > 1e-4) flag('T1', k + ' scale changed'); }
    if (Math.abs(g.scale.x - g.scale.y) > 1e-6 || Math.abs(g.scale.x - g.scale.z) > 1e-6) flag('T1', 'non-uniform stretch');
    // joint limits (T4)
    for (const k of ['armL', 'armR']) { const r = P[k].rotation; if (Math.abs(r.x) > 3.3 || Math.abs(r.z) > 3.3) flag('T4', k + ' beyond joint limit'); }
    for (const k of ['legL', 'legR']) { const r = P[k].rotation; if (Math.abs(r.x) > 1.2 || Math.abs(r.z) > .6) flag('T4', k + ' beyond joint limit'); }
    if (Math.abs(hp.rotation.x) > .9 || Math.abs(hp.rotation.z) > .5) flag('T4', 'head tilt beyond limit');
    // T2 hair: single hairstyle, same mesh count, stays on head
    if (P.hair) { const n = P.hair.children.length; (HAIR[w.id] ||= {}).n ??= n; if (n !== HAIR[w.id].n) flag('T2', 'hair mesh count changed'); if (!P.hair.visible) flag('T2', 'hair hidden');
      if (!HAIR[w.id].hairBox) { const sv = hp.rotation.clone(); hp.rotation.set(0, 0, 0); g.updateMatrixWorld(true); const gi = g.matrixWorld.clone().invert(), hb = new THREE.Box3().setFromObject(P.hair).applyMatrix4(gi), hd = new THREE.Box3().setFromObject(P.head).applyMatrix4(gi); HAIR[w.id].hairBox = [hb.min.toArray(), hb.max.toArray(), hd.min.toArray(), hd.max.toArray()]; hp.rotation.copy(sv); g.updateMatrixWorld(true); }
      const [a, b, hm, hM] = HAIR[w.id].hairBox; if (i === shot.f0 && !HAIR[w.id].hairChecked) { HAIR[w.id].hairChecked = 1; if (b[1] < hM[1] - .05) flag('T2', 'hair does not reach head top'); if (b[1] > hM[1] + .95) flag('T2', 'hair floats ' + (b[1] - hM[1]).toFixed(2) + ' above head'); if (a[2] > hm[2] + .1) flag('T2', 'hair does not cover back of head'); if (b[0] < hM[0] - .05 || a[0] > hm[0] + .05) flag('T2', 'hair narrower than head'); if (a[1] > hM[1] - .15 && w.id !== 'c3') flag('T2', 'hair only above head, no side coverage'); } }
    // T5/T4 feet on ground
    g.updateMatrixWorld(true); const legs = new THREE.Box3().setFromObject(P.legL).union(new THREE.Box3().setFromObject(P.legR)), dy = (legs.min.y - g.position.y) / (w.scale || 1), airborne = w.jump || w.airY || w.fall || w.anim === 'run' || w.anim === 'walk';
    if (!airborne && dy > .12) flag('T4', 'floating ' + dy.toFixed(2)); if (!airborne && dy < -.12) flag('T4', 'sinking ' + dy.toFixed(2));
    // T7 head-height items (caps, hats, badges, glasses, beards) must be parented under the head pivot so they turn with the head
    for (const ch of g.children) { if (ch === hp || Object.values(P).includes(ch) || ch === c.env || !ch.visible) continue; const bx = new THREE.Box3().setFromObject(ch), sc = w.scale || 1, lo = (bx.min.y - g.position.y) / sc, hi = (bx.max.y - g.position.y) / sc; if (hi > 4.25 && lo > 3.4) flag('T7', 'head item not on head pivot: ' + ch.type + ' ' + (ch.geometry ? ch.geometry.type : '') + ' y ' + lo.toFixed(1) + '-' + hi.toFixed(1)); }
    // T6 face
    if (!P.face.material || !P.face.material.map) flag('T6', 'face texture missing'); if (!P.face.visible) flag('T6', 'face hidden');
  }
  // T8 objects: characters must not stand inside solid scene objects (walls, lamps, trees, furniture); held envelopes must stay on their owner. Sampled ~10x/s (static boxes cached per location).
  if (i % Math.max(1, Math.round(FPS / 10)) === 0) {
    const { L } = stage(i); const groups = new Set(Object.values(cast).map((c) => c.group)); const simG = L.town ? [...L.sim.cars.map((c) => c.g), ...L.sim.walkers.map((w) => w.c.group)] : []; simG.forEach((g) => groups.add(g)); // moving traffic/pedestrians are tested dynamically below, exactly as renderFrame positions them
    const dyn = []; if (L.town) { L.sim.advance(i / FPS); for (const c of L.sim.cars) c.g.visible = Math.hypot(c.g.position.x - L.o.x, c.g.position.z - L.o.z) >= 130; for (const g0 of simG) { if (!g0.visible) continue; g0.updateMatrixWorld(true); const b0 = new THREE.Box3().setFromObject(g0); if (b0.max.y > 1.2) { dyn.push(b0); (L._solidO ||= new Map()).set(b0, g0); } } }
    if (!L._solid) { L._solid = []; L.sc.updateMatrixWorld(true); L.sc.traverse((o) => { if (!o.isMesh || !o.geometry || o.material.transparent || !o.visible) return; let q = o, skip = false; while (q) { if (groups.has(q)) { skip = true; break; } q = q.parent; } if (skip) return; const b = new THREE.Box3().setFromObject(o), sz = b.getSize(new THREE.Vector3()); if (sz.y > 1.2 && b.max.y > 1.4 && sz.x < 40 && sz.z < 40 && sz.x > .15 && sz.z > .15) L._solid.push(b); (L._solidO ||= new Map()).set(b, o); }); }
    for (const w of d.who) { const c = cast[w.id], g = c.group, P = c.parts; g.updateMatrixWorld(true);
      if (window.__injectT8) { const q = window.__injectT8(L); if (q) { g.position.set(q.x, 0, q.z); g.updateMatrixWorld(true); } } // self-test hook: drop a character into a known solid
      const cb = new THREE.Box3().setFromObject(P.torso).union(new THREE.Box3().setFromObject(P.legL)).union(new THREE.Box3().setFromObject(P.legR)); cb.expandByScalar(-.2);
      const shown = (o) => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
      for (const sb of [...L._solid, ...dyn]) { if (!cb.intersectsBox(sb) || !shown(L._solidO.get(sb))) continue; const ox = Math.min(cb.max.x, sb.max.x) - Math.max(cb.min.x, sb.min.x), oy = Math.min(cb.max.y, sb.max.y) - Math.max(cb.min.y, sb.min.y), oz = Math.min(cb.max.z, sb.max.z) - Math.max(cb.min.z, sb.min.z); if (ox > .4 && oz > .4 && oy > 1.0) { out.push({ i, shot: shot.id, id: w.id, test: 'T8', msg: 'inside solid object (overlap ' + ox.toFixed(1) + 'x' + oy.toFixed(1) + 'x' + oz.toFixed(1) + ') obj@' + sb.getCenter(new THREE.Vector3()).toArray().map((x) => x.toFixed(0)) + ' size ' + sb.getSize(new THREE.Vector3()).toArray().map((x) => x.toFixed(1)) + ' [' + (() => { let n = [], q = L._solidO.get(sb); while (q && n.length < 5) { n.push(q.type + (q.name ? ':' + q.name : '') + '[' + q.children.length + ']' + (q.geometry ? q.geometry.type : '')); q = q.parent; } return n.join('<'); })() + '] char@' + g.position.toArray().map((x) => x.toFixed(0)) }); break; } }
      if (c.env.visible) { const ep = c.env.getWorldPosition(vv), gp = g.getWorldPosition(new THREE.Vector3()); if (ep.distanceTo(gp.add(new THREE.Vector3(0, 3, 0))) > 3.2) out.push({ i, shot: shot.id, id: w.id, test: 'T8', msg: 'envelope detached from owner (' + ep.distanceTo(gp).toFixed(1) + ')' }); } } }
  if (d.prop && !(prop.visible && prop.material.map)) out.push({ i, shot: shot.id, id: 'prop', test: 'T5', msg: 'prop hidden or untextured' });
  return out;
};
const looks = new Map();
window.renderFrame = (i) => { const { d, L } = stage(i); const s2 = SHOTS.find((x) => i >= x.f0 && i < x.f0 + x.n) || SHOTS[SHOTS.length - 1];
  if (L.town) { L.sim.advance(i / FPS); for (const c of L.sim.cars) c.g.visible = Math.hypot(c.g.position.x - L.o.x, c.g.position.z - L.o.z) >= 130; L.T.fitSun(L.o.x, L.o.z, 160); }
  const lk = (window.__lk ||= makeLook(r, L.sc, cam, W, H, { bloom: .27, threshold: 1.4 })); lk.setScene(L.sc);
  r.toneMappingExposure = (L.I ? L.I.exposure : 1) * (L.T && L.T.theme && L.T.theme.night ? 1.25 : 1); const G = s2.grade || {}; lk.grade.fade.value = d.fade || 0; lk.grade.blur.value = d.blur || 0; lk.grade.sat.value = G.sat ?? .98; lk.grade.tint.value = G.tint ?? 1; lk.grade.vig.value = G.vig ?? .34; lk.grade.sepia.value = G.sepia ?? .18;
  if (HQ) { // v8 quality pass: stronger contrast/vignette + depth of field on close-ups (focus = Rey, or nearest visible cast member)
    lk.grade.con.value = 1.15; lk.grade.vig.value = (G.vig ?? .34) + .06; lk.bloom.strength = .34;
    let fd = null; for (const c of Object.values(cast)) { if (!c.group.visible) continue; const dd = cam.position.distanceTo(c.group.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 3.5, 0))); if (c.id === 'rey' || fd === null || dd < fd) fd = c.id === 'rey' ? dd : (fd === null ? dd : Math.min(fd, dd)); }
    lk.setDof(fd !== null && fd < 16 ? { focus: fd, ap: .0007, max: .018 } : null); } else lk.setDof(null);
  lk.render(); return r.domElement.toDataURL('image/jpeg', .92); };
window.__LOCS = LOCS; window.__ready = true;
