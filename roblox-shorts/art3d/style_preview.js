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
const sc = new THREE.Scene(), T = buildTown('maple', seed); sc.add(T.root); sc.background = T.background; sc.fog = T.fog; T.fog.near *= 1.6; T.fog.far *= 1.6;

const cam = new THREE.PerspectiveCamera(46, W / H, .3, 2500), PI = Math.PI;
// ---- locations: two stretches of street (town scene), a cafe and a classroom (interior scenes) ----
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const simP = V((T.xs[1] + T.xs[2]) / 2, 0, T.zs[1]);
const sim = createSim(T, sc, { seed: seed + 11, center: [simP.x, simP.z], radius: 600, cars: 70, peds: 80 }); T.fitSun(simP.x, simP.z, 160);
const interior = (kind) => { const I = buildInterior(kind, 'maple', 3); const s = new THREE.Scene(); s.add(I.root); s.background = I.background; return { sc: s, I }; };
const LOCS = {
  st: { sc, town: true, o: V((T.xs[1] + T.xs[2]) / 2, 0, T.zs[1]), F: V(1, 0, 0), RT: V(0, 0, 1), y0: 0 },
  dt: { sc, town: true, o: V((T.xs[1] + T.xs[2]) / 2 + 6, 0, T.mainZ), F: V(1, 0, 0), RT: V(0, 0, 1), y0: 0 },
  cafe: { ...interior('cafe'), o: V(-6, 0, -12), F: V(0, 0, 1), RT: V(-1, 0, 0), y0: .5, clamp: true },
  class: { ...interior('classroom'), o: V(-.75, 0, 0), F: V(0, 0, 1), RT: V(-1, 0, 0), y0: .5, clamp: true },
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
for (const [id, c] of Object.entries(cast)) { c.id = id; c.group.rotation.order = 'YXZ'; const m = new THREE.MeshBasicMaterial({ map: TEX.sealed, toneMapped: false }); const e = new THREE.Mesh(new THREE.PlaneGeometry(.86, .6), m); e.position.set(0, id === 'rey' ? 2.55 : 3.0, .515); c.group.add(e); c.env = e; c.group.visible = false; c.home = null; }
const prop = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.3), new THREE.MeshBasicMaterial({ map: TEX.sealed, toneMapped: false, side: THREE.DoubleSide, color: new THREE.Color(1.5, 1.5, 1.5) })); prop.visible = false;
const setEnv = (c, k) => { c.env.material.map = TEX[k]; c.env.material.color.setScalar(k === 'sealed' ? 1.25 : 1); c.env.scale.setScalar(k === 'open' ? 1.15 : 1); };
const E = { out: (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 4), sm: (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, lin: (x) => Math.min(1, Math.max(0, x)) };
const mix = (a, b, k) => a + (b - a) * k, mixv = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), orb = (deg, d, y) => [d * Math.cos(deg * PI / 180), y, d * Math.sin(deg * PI / 180)];
// ---- staging ----
const R6 = (rf, t, o = {}) => ['c0', 'c1', 'c2', 'c3', 'c4', 'c5'].map((id, i) => { const k = (o.skip || []).includes(i); return { id, f: rf - (o.gap ?? 6) - i * (o.step ?? 1.5), s: [-1.7, 1.9, -.2, -2.8, 2.9, .9][i] * (o.sk ?? 1), face: 0, expr: o.expr ?? 'frown', anim: o.anim ?? 'run', ph: t + i * .37, env: 'sealed', fall: o.fall ? o.fall(i) : 0 }; });

const palm = new THREE.Group(); { const skin = new THREE.MeshStandardMaterial({ color: '#f0c8a6', roughness: .55 }); const bx = (w, h, d, x, y, z, ry = 0) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(w, h, d) * .35), skin); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; palm.add(m); };
  bx(11, 1.8, 12, 0, .9, 0); for (let i = 0; i < 4; i++) { bx(2.2, 1.9, 7, -3.9 + i * 2.6, 1.0, -9.2); bx(2.2, 5, 2.2, -3.9 + i * 2.6, 3.0, -12.2); } bx(2.6, 2, 6, 6.3, 1.1, 2, -.5); palm.visible = false; }
const sky0 = 0;
const L5 = (rf, t, o) => R6(rf, t, o).map((c) => ({ ...c, kind: 'bust' }));
const LINE6 = (o = {}) => R6(-1.6, 0, { gap: 0, step: 1.5, sk: .62, anim: null, expr: o.expr ?? 'smile', ...o });
const SHOTS = [
  { id: 'aerial', loc: 'st', dur: .8, fn(t, u) { return { p: [mix(2, 8, u), mix(46, 36, u), 3], t: [-2, 0, 0], fov: 50, who: [{ id: 'rey', f: 0, s: 0, face: 0, expr: 'smile', env: 'plain', wave: 1 }, ...LINE6()] }; } },
  { id: 'worm', loc: 'st', dur: 1.2, fn(t, u) { return { p: orb(10, mix(6.2, 4.6, u), .5), t: [0, 4.6, 0], fov: 62, blur: t < .15 ? .03 : 0, who: [{ id: 'rey', f: 0, s: 0, face: 0, expr: 'smug', env: 'plain', kind: 'bust' }] }; } },
  { id: 'macro', loc: 'st', dur: 1.0, fn(t, u) { return { p: orb(5, mix(5.8, 4.2, E.out(u * 1.5)), 4.6), t: [0, 4.4, 0], fov: 40, who: [{ id: 'rey', f: 0, s: 0, face: 0, expr: t < .45 ? 'smile' : 'surprised', env: 'plain', kind: 'bust' }] }; } },
  { id: 'hand', loc: 'st', dur: 1.9, hand: 1, fn(t, u) { return { p: orb(mix(18, 4, E.sm(u)), mix(15, 9.5, E.sm(u)), mix(5.5, 3.2, u)), t: [-1, 2.4, 0], roll: 10 * PI / 180, who: [{ id: 'rey', f: 0, s: 0, y: 1.8, scale: .4, face: 0, expr: 'surprised', env: 'plain', panic: 1 }] }; } },
  { id: 'lowline', loc: 'st', dur: .9, fn(t, u) { return { p: [mix(10, 8, u), .7, 0], t: [-3, 3.8, 0], fov: 58, who: [{ id: 'rey', f: 0, s: 0, face: 0, expr: 'smile', env: 'plain' }, ...LINE6()] }; } },
  { id: 'env', loc: 'st', dur: .8, fn(t, u) { return { p: orb(5, mix(7, 5.4, u), 3.2), t: [0, 3.0, 0], fov: 42, who: [{ id: 'mia', f: 0, s: 0, face: 0, expr: 'smile', env: 'sealed', glow: 1, kind: 'bust' }] }; } },
  { id: 'worry', loc: 'st', dur: .8, fn(t, u) { return { p: orb(8, mix(6.6, 5.2, u), 4.5), t: [0, 4.2, 0], fov: 42, roll: 6 * PI / 180, who: [{ id: 'rey', f: 0, s: 0, face: 0, expr: 'sad', env: 'plain', kind: 'bust' }] }; } },
  { id: 'high', loc: 'st', dur: 1.1, fn(t, u) { return { p: [mix(9, 7, u), 17, 1.5], t: [-1.5, 2.6, 0], fov: 52, who: [{ id: 'rey', f: 0, s: 0, face: 0, expr: 'sad', env: 'plain', shrug: 1 }, ...R6(-1, t, { gap: mix(9, 4.4, u), step: 1.3, sk: mix(1.4, .8, u), anim: 'walk', expr: 'frown' })] }; } },
  { id: 'run', loc: 'dt', dur: 1.3, fn(t) { const rf = -6 + 9.5 * t; return { p: [rf + 8.5, 1.5 + Math.sin(t * 13) * .08, .5], t: [rf - 1, 3.4, 0], fov: 56, blur: t < .2 ? .04 * (1 - t / .2) : 0, who: [{ id: 'rey', f: rf, s: 0, face: 0, expr: 'surprised', anim: 'run', ph: t, env: 'plain', up: 1 }, ...R6(rf, t, { gap: 6, step: 1.5 })], prop: [rf + .1, 6.7, -1.5] }; } },
  { id: 'dusk', loc: 'st', dur: .9, grade: { exp: .38, tint: 3, sat: .9 }, fn(t, u) { return { p: orb(6, mix(7, 5.4, u), 4.3), t: [0, 4.0, 0], fov: 42, who: [{ id: 'rey', f: 0, s: 0, face: 0, expr: 'sad', env: 'plain', kind: 'bust', headX: .3 }] }; } },
  { id: 'sepia', loc: 'st', dur: .9, grade: { sat: .12, tint: 7, vig: .5 }, fn(t, u) { return { p: orb(-14, mix(9, 7, u), 3.8), t: [-1, 3.4, 0], who: [{ id: 'rey', f: 0, s: 0, face: 0, expr: 'smile', env: 'plain' }, ...LINE6({ sk: .62 })] }; } },
  { id: 'dolly', loc: 'st', dur: 1.0, fn(t, u) { return { p: [mix(16, 6.5, E.sm(u)), 1.3, mix(-1, 1, u)], t: [0, 3.9, 0], fov: 54, who: [{ id: 'rey', f: 0, s: 0, face: 0, expr: 'smug', env: 'plain' }, ...LINE6({ expr: 'frown' })] }; } },
  { id: 'gasp', loc: 'st', dur: .9, fn(t, u) { const g = E.sm(t / .25); return { p: orb(0, mix(10, 8, u), 3.8), t: [-3, 3.6, 0], who: [{ id: 'c0', f: -2, s: -2.6, face: 0, expr: 'surprised', env: 'open', arms: g }, { id: 'c1', f: -2, s: 0, face: 0, expr: 'surprised', env: 'open', arms: g, jump: E.lin(t / .6) * .6 }, { id: 'c2', f: -2, s: 2.6, face: 0, expr: 'surprised', env: 'open', arms: g }] }; } },
  { id: 'glow', loc: 'st', dur: 2.0, fn(t, u) { const g = t > .5; return { p: orb(5, mix(8, 4.8, E.sm(u)), 3.9), t: [0, 3.4, 0], fov: 44, fade: t > 1.6 ? E.sm((t - 1.6) / .4) : 0, who: [{ id: 'rey', f: 0, s: 0, face: 0, expr: g ? 'surprised' : 'smug', env: g ? 'sealed' : 'plain', glow: g }] }; } },
];
let acc = 0; for (const s of SHOTS) { s.f0 = acc; s.n = Math.round(s.dur * FPS); acc += s.n; }
window.TOTAL_FRAMES = acc; window.SHOTS = SHOTS.map((s) => ({ id: s.id, text: s.text, size: s.size || 58, f0: s.f0, n: s.n }));
const MX = .92, MY = .8, v = new THREE.Vector3();
function corners(L, base, kind, sc = 1, yb = 0) { const [hw, y0, y1] = (kind === 'bust' ? [1.05, 2.7, 5.5] : kind === 'chest' ? [1.05, 2.2, 5.5] : [1.6, -.05, 5.5]).map((x, i) => i ? x * sc + yb : x * sc), c = []; for (const sx of [-1, 1]) for (const sf of [-1, 1]) for (const y of [y0, y1]) c.push(V(base.x + L.F.x * sf * .7 + L.RT.x * sx * hw, y, base.z + L.F.z * sf * .7 + L.RT.z * sx * hw)); return c; }
const maxNdc = (pts) => { cam.updateMatrixWorld(); cam.updateProjectionMatrix(); let mx = 0, my = 0; for (const p of pts) { v.copy(p).project(cam); if (v.z > 1 || v.z < -1) return [9, 9]; mx = Math.max(mx, Math.abs(v.x)); my = Math.max(my, Math.abs(v.y)); } return [mx, my]; };
const log = [];
function stage(i) {
  const s = SHOTS.find((x) => i >= x.f0 && i < x.f0 + x.n) || SHOTS[SHOTS.length - 1], L = LOCS[s.loc], t = (i - s.f0) / FPS, u = (i - s.f0) / Math.max(1, s.n - 1), d = s.fn(t, u), gt = i / FPS, base = Math.atan2(L.F.x, L.F.z);
  Object.values(cast).forEach((c) => { c.group.visible = false; L.sc.add(c.group); }); L.sc.add(prop);
  const feat = []; palm.visible = !!s.hand; if (s.hand) { palm.position.copy(W3(L, 0, 0, 0)); palm.rotation.y = base; L.sc.add(palm); }
  for (const w of d.who) {
    const c = cast[w.id], pt = c.parts; c.group.visible = true; c.group.position.copy(W3(L, w.f, L.y0 + (w.y || 0), w.s)); c.group.scale.setScalar(w.scale || 1); c.pos = c.group.position.clone(); c.pos.y = 0;
    c.pose('relaxed'); pt.headPivot.rotation.set(w.headX || 0, w.headY || 0, 0); pt.torso.rotation.set(0, 0, 0); c.group.rotation.set(0, base + (w.face || 0) * PI / 180 + (w.spin || 0), 0);
    const br = Math.sin(gt * 2.4 + w.f) * .03; pt.armL.rotation.z = -.1 - br; pt.armR.rotation.z = .1 + br;
    if (w.anim === 'run' || w.anim === 'walk') { const run = w.anim === 'run', ph = (w.ph || 0) * (run ? 13 : 8), sw = Math.sin(ph), a = run ? .95 : .5; pt.legL.rotation.x = -sw * a; pt.legR.rotation.x = sw * a; pt.armL.rotation.x = sw * a * .9; pt.armR.rotation.x = -sw * a * .9; c.group.position.y += Math.abs(Math.cos(ph)) * (run ? .2 : .09); if (run) c.group.rotation.x = .2; }
    if (w.up) { pt.armR.rotation.x = 0; pt.armR.rotation.z = 2.8 + Math.sin(gt * 9) * .12; }
    if (w.wave) pt.armR.rotation.z = 2.5 + Math.sin(gt * 9) * .3;
    if (w.reachBack) { pt.armR.rotation.x = 1.1 * w.reachBack; pt.armR.rotation.z = .35; pt.armL.rotation.x = .3 * w.reachBack; }
    if (w.arms) { pt.armL.rotation.z = -.1 - 2.3 * w.arms; pt.armR.rotation.z = .1 + 2.3 * w.arms; }
    if (w.shrug) { const k = w.shrug === 1 ? E.sm(Math.sin(gt * 1.6) * .5 + .5) : w.shrug; pt.armL.rotation.z = -.1 - .45 * k; pt.armR.rotation.z = .1 + .45 * k; pt.armL.rotation.x = pt.armR.rotation.x = -.3 * k; }
    if (w.panic) { pt.armL.rotation.z = -.9 + Math.sin(gt * 14) * .2; pt.armR.rotation.z = .9 - Math.sin(gt * 14) * .2; pt.armL.rotation.x = pt.armR.rotation.x = -.5; }
    if (w.hand !== undefined) { pt.armL.rotation.z = -.1 - 1.0 * w.hand; pt.armR.rotation.z = .1 + 1.0 * w.hand; }
    if (w.jump) c.group.position.y += 4 * w.jump * (1 - w.jump) * 3.2;
    if (w.airY) { c.group.position.y += w.airY; pt.armL.rotation.z = -2.6; pt.armR.rotation.z = 2.6; pt.legL.rotation.x = -.7; pt.legR.rotation.x = .5; }
    if (w.fall) { c.group.rotation.x = w.fall * 1.45; c.group.position.y += w.fall * .9; pt.armL.rotation.x = pt.armR.rotation.x = -w.fall * 1.2; }
    if (w.back) { c.group.rotation.x = -.35 * Math.min(1, w.back); }
    let env = w.env || 'sealed'; setEnv(c, env); if (w.glow) c.env.material.color.setScalar(1.8);
    c.setExpression(w.expr || 'smile', blinkAt(gt + (w.s || 0)));
    if (!w.bg) feat.push([c, w.kind || (w.id === 'rey' || w.anim === 'run' || w.airY ? 'full' : 'bust'), w.scale || 1, w.y || 0]);
  }
  prop.visible = !!d.prop; if (d.prop) { prop.position.copy(W3(L, d.prop[0], d.prop[1], d.prop[2])); prop.rotation.set(0, base + (L.town ? PI / 2 : 0) + Math.sin(gt * 3) * .3, Math.sin(gt * 5) * .25); prop.rotation.y = base + Math.sin(gt * 3) * .3; }
  const pos = W3(L, d.p[0], d.p[1], d.p[2]), tgt = W3(L, d.t[0], d.t[1], d.t[2]);
  cam.position.copy(pos); cam.up.set(0, 1, 0); cam.fov = d.fov || 46; cam.lookAt(tgt); if (d.roll) cam.rotateZ(d.roll); cam.updateMatrixWorld();
  const pts = feat.flatMap(([c, k, sc, yb]) => corners(L, c.pos, k, sc, yb)); let adj = 0, g = maxNdc(pts);
  const dir0 = pos.clone().sub(tgt), clampP = () => { cam.position.y = Math.max(.6, cam.position.y); if (L.clamp) { cam.position.x = Math.min(23, Math.max(-23, cam.position.x)); cam.position.y = Math.min(13, cam.position.y); } };
  while ((g[0] > MX || g[1] > MY) && adj < 90) { adj++; cam.position.copy(tgt).addScaledVector(dir0, 1 + adj * .03); clampP(); cam.lookAt(tgt); if (d.roll) cam.rotateZ(d.roll); cam.updateMatrixWorld(); g = maxNdc(pts); }
  if (g[0] > MX || g[1] > MY) { let k = 0; while ((g[0] > MX || g[1] > MY) && k++ < 40) { cam.fov *= 1.03; g = maxNdc(pts); } }
  log[i] = { i, shot: s.id, adj, fovAdd: +(cam.fov / (d.fov || 46)).toFixed(3), mx: +g[0].toFixed(3), my: +g[1].toFixed(3) };
  return { d, L };
}
window.checkAll = () => { for (let i = 0; i < window.TOTAL_FRAMES; i++) stage(i); return log; };
const looks = new Map();
window.renderFrame = (i) => { const { d, L } = stage(i); const s2 = SHOTS.find((x) => i >= x.f0 && i < x.f0 + x.n) || SHOTS[SHOTS.length - 1]; if (L.town) { sim.advance(i / FPS); for (const c of sim.cars) c.g.visible = Math.hypot(c.g.position.x - L.o.x, c.g.position.z - L.o.z) >= 130; }
  let lk = looks.get(L.sc); if (!lk) { lk = makeLook(r, L.sc, cam, W, H, L.I ? { bloom: .26 } : {}); looks.set(L.sc, lk); }
  const G = s2.grade || {}; lk.grade.fade.value = d.fade || 0; lk.grade.blur.value = d.blur || 0; lk.grade.sat.value = G.sat ?? 1.28; lk.grade.tint.value = G.tint ?? 1; lk.grade.vig.value = G.vig ?? .22; r.toneMappingExposure = (L.I ? L.I.exposure : 1) * (G.exp ?? 1); lk.render(); return r.domElement.toDataURL('image/jpeg', .92); };
window.__ready = true;
