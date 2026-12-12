// Camera-moves demo: 15 shots, every one locked on the character. A framing guard projects the character's bounds each frame and
// widens the lens until nothing is cut off; check mode (?check=1) replays all frames without rendering and reports violations.
import * as THREE from 'three';
import { makeLook } from './look.js';
import { buildTown } from './town.js';
import { createSim } from './town_sim.js';
import { makeRey } from './rig.js';
import { CIVILIANS } from './civilians.js';
import { blinkAt } from './motion.js';
const q = new URLSearchParams(location.search), W = +q.get('w') || 1080, H = +q.get('h') || 1920, FPS = +q.get('fps') || 24, seed = +q.get('seed') || 7;
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('out'), antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1;
const sc = new THREE.Scene(), T = buildTown('maple', seed); sc.add(T.root); sc.background = T.background; sc.fog = T.fog; T.fog.near *= 1.6; T.fog.far *= 1.6;
const cam = new THREE.PerspectiveCamera(46, W / H, .3, 2500);
// stage: the middle of a side street, clear of poles, trees, parked cars and traffic lights; Rey faces down the road
const P = new THREE.Vector3((T.xs[1] + T.xs[2]) / 2, 0, T.zs[1]);
const F = new THREE.Vector3(1, 0, 0), RT = new THREE.Vector3(0, 0, 1);
const sim = createSim(T, sc, { seed: seed + 11, center: [P.x, P.z], radius: 400, cars: 60, peds: 70 });
T.fitSun(P.x, P.z, 150);
const rey = makeRey(); rey.group.rotation.y = Math.PI / 2; sc.add(rey.group);
const mia = CIVILIANS.rich_kid(); mia.group.rotation.y = -Math.PI / 2; sc.add(mia.group);
const bus = T.makeCar('bus', '#e9a21b'); sc.add(bus); { const b = new THREE.Box3().setFromObject(bus), sz = b.getSize(new THREE.Vector3()); bus.userData.long = sz.x > sz.z; bus.userData.len = Math.max(sz.x, sz.z); bus.userData.wid = Math.min(sz.x, sz.z); bus.userData.hgt = sz.y; }
const BUSK = 3.4;
const W3 = (f, y, s) => new THREE.Vector3(P.x + F.x * f + RT.x * s, y, P.z + F.z * f + RT.z * s);
const E = { out: (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 4), sm: (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, lin: (x) => Math.min(1, Math.max(0, x)) };
const mix = (a, b, k) => a + (b - a) * k, orb = (deg, d, y) => [d * Math.cos(deg * Math.PI / 180), y, d * Math.sin(deg * Math.PI / 180)];
const mixv = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
// ---- shots: (t seconds into shot, u 0..1) -> camera + staging ----
const SHOTS = [
  { id: 'macro', label: 'HOOK  macro snap-zoom', dur: 1.5, fn(t) { const k = E.out((t - .5) / .2); return { p: mixv(orb(8, 12.5, 3.6), orb(8, 3.9, 4.6), k), t: mixv([0, 3.3, 0], [0, 4.3, 0], k), fov: 46, frame: t < .5 ? 'full' : 'bust', expr: t < .5 ? 'smile' : 'surprised' }; } },
  { id: 'push', label: 'HOOK  slow push-in', dur: 2.0, fn(t, u) { return { p: orb(10, mix(15, 8.2, E.sm(u)), 3.5), t: [0, mix(3.1, 3.5, u), 0], fov: 46, frame: 'full', expr: 'smug' }; } },
  { id: 'whip', label: 'HOOK  whip-pan (locked on Rey)', dur: 1.5, fn(t) { const k = E.sm((t - .35) / .3), a = mix(-62, 24, k), sp = Math.abs(E.sm((t - .35 + .01) / .3) - k) * 100; return { p: orb(a, 9.5, 3.6), t: [0, 3.2, 0], fov: 46, blur: Math.min(.05, sp * .05), frame: 'full', expr: t > .65 ? 'laugh' : 'smile' }; } },
  { id: 'crane', label: 'WORLD  crane-down reveal', dur: 2.2, fn(t, u) { const k = E.sm(u); return { p: [mix(23, 10, k), mix(15, 3.5, k), mix(2, 1.5, k)], t: [0, mix(1.5, 3.2, k), 0], fov: mix(52, 46, k), frame: 'full', expr: 'smile', wave: u > .45 }; } },
  { id: 'low', label: 'WORLD  low-angle hero', dur: 1.8, fn(t, u) { return { p: orb(14, mix(10, 8.2, E.sm(u)), .6), t: [0, 3.5, 0], fov: 54, frame: 'full', expr: 'smug', hero: true }; } },
  { id: 'ots', label: 'WORLD  over-the-shoulder', dur: 2.0, fn(t, u) { return { p: [12.6, 8.4, 1.5 - u * .4], t: [0, 3.9, -.1], fov: 46, frame: 'bust', mia: true, expr: u < .5 ? 'smile' : 'surprised', talk: true }; } },
  { id: 'dutch', label: 'EMOTION  Dutch angle', dur: 1.8, fn(t, u) { return { p: orb(12, mix(10, 8.4, E.sm(u)), 3.8), t: [0, 3.3, 0], fov: 46, roll: mix(0, 15, E.sm(u * 1.4)) * Math.PI / 180, frame: 'full', expr: 'frown' }; } },
  { id: 'take', label: 'EMOTION  double-take zoom', dur: 1.8, fn(t) { const k = E.out((t - 1.15) / .16); return { p: mixv(orb(6, 10.5, 3.8), orb(6, 5.3, 4.5), k), t: mixv([0, 3.2, 0], [0, 4.2, 0], k), fov: 46, frame: t < 1.15 ? 'full' : 'bust', expr: t < .35 ? 'smile' : t < 1.15 ? 'smile' : 'surprised', take: t }; } },
  { id: 'hold', label: 'EMOTION  hold on reaction', dur: 1.8, fn(t) { return { p: orb(5, 5.3 + Math.sin(t * 1.3) * .05, 4.5 + Math.sin(t * 2.1) * .03), t: [0, 4.3, 0], fov: 46, frame: 'bust', expr: t < .6 ? 'smile' : t < 1.0 ? 'surprised' : 'laugh' }; } },
  { id: 'track', label: 'MOVE  tracking (walks to camera)', dur: 2.2, fn(t) { const rf = t * 4.2; return { p: [rf + 9.6, 3.5 + Math.sin(t * 8.4) * .05, 1.1 + Math.sin(t * 2) * .2], t: [rf, 3.2, 0], fov: 46, frame: 'full', reyF: rf, walk: t, expr: 'smile' }; } },
  { id: 'orbit', label: 'MOVE  orbit arc (front 130°)', dur: 2.2, fn(t, u) { return { p: orb(mix(-65, 65, E.sm(u)), 9.4, mix(3.6, 4.4, u)), t: [0, 3.2, 0], fov: 46, frame: 'full', expr: 'smile', wave: true }; } },
  { id: 'dolly', label: 'MOVE  parallax dolly', dur: 2.0, fn(t, u) { return { p: [9.8, 3.7, mix(-6.5, 6.5, E.sm(u))], t: [0, 3.2, 0], fov: 46, frame: 'full', expr: 'smug' }; } },
  { id: 'bus', label: 'CUT  object wipe (bus passes behind Rey)', dur: 1.7, fn(t) { const cut = t > .78, sB = mix(-46, 46, E.lin((t - .22) / 1.1)); return { p: cut ? orb(-30, 9.6, 3.6) : orb(14, 9.6, 3.6), t: [0, 3.2, 0], fov: 46, frame: 'full', bus: sB, expr: cut ? 'laugh' : 'smile' }; } },
  { id: 'match', label: 'CUT  match cut (same framing)', dur: 1.4, fn(t) { const b = t > .7; return { p: orb(b ? 52 : 4, 5.3, 4.5), t: [0, 4.3, 0], fov: 46, frame: 'bust', expr: b ? 'laugh' : 'smile' }; } },
  { id: 'smash', label: 'CUT  smash cut to black', dur: 1.2, fn(t, u) { return { p: orb(10, mix(11, 9, u), 3.6), t: [0, 3.2, 0], fov: 46, frame: 'full', expr: t < .7 ? 'surprised' : 'surprised', fade: t >= .8 ? 1 : 0 }; } },
];
let acc = 0; for (const s of SHOTS) { s.f0 = acc; s.n = Math.round(s.dur * FPS); acc += s.n; }
window.TOTAL_FRAMES = acc; window.SHOTS = SHOTS.map((s) => ({ id: s.id, label: s.label, f0: s.f0, n: s.n }));
// ---- framing guard ----
const MX = .9, MY = .8, v = new THREE.Vector3();
function boxCorners(base, kind, face) { // world-space corner points of the part of a character that must stay in frame
  const [hw, y0, y1] = kind === 'head' ? [.75, 4.0, 5.5] : kind === 'bust' ? [1.05, 2.7, 5.5] : [1.6, -.05, 5.5], c = [];
  for (const sx of [-1, 1]) for (const sf of [-1, 1]) for (const y of [y0, y1]) c.push(new THREE.Vector3(base.x + F.x * sf * .7 * face + RT.x * sx * hw, y, base.z + F.z * sf * .7 * face + RT.z * sx * hw));
  return c;
}
const maxNdc = (pts) => { cam.updateMatrixWorld(); cam.updateProjectionMatrix(); let mx = 0, my = 0; for (const p of pts) { v.copy(p).project(cam); if (v.z > 1 || v.z < -1) return [9, 9]; mx = Math.max(mx, Math.abs(v.x)); my = Math.max(my, Math.abs(v.y)); } return [mx, my]; };
const log = [];
function stage(i) {
  const s = SHOTS.find((x) => i >= x.f0 && i < x.f0 + x.n) || SHOTS[SHOTS.length - 1], t = (i - s.f0) / FPS, u = (i - s.f0) / Math.max(1, s.n - 1), d = s.fn(t, u);
  const rf = d.reyF || 0, reyBase = W3(rf, 0, 0);
  rey.group.position.copy(reyBase); mia.group.visible = !!d.mia; bus.visible = d.bus !== undefined;
  // Rey's pose
  rey.pose('relaxed'); const pt = rey.parts; pt.headPivot.rotation.set(0, 0, 0); pt.torso.rotation.set(0, 0, 0); rey.group.position.y = 0;
  const br = Math.sin(t * 2.4) * .035; pt.armL.rotation.z = -.1 - br; pt.armR.rotation.z = .1 + br;
  if (d.wave) { pt.armR.rotation.z = 2.5 + Math.sin(t * 9) * .3; }
  if (d.hero) { pt.armL.rotation.z = -.28; pt.armR.rotation.z = .28; }
  if (d.walk !== undefined) { const w = Math.sin(d.walk * 9); pt.legL.rotation.x = -w * .55; pt.legR.rotation.x = w * .55; pt.armL.rotation.x = w * .5; pt.armR.rotation.x = -w * .5; rey.group.position.y = Math.abs(Math.cos(d.walk * 9)) * .1; }
  if (d.take !== undefined) { const k = d.take, a = k < .25 ? 0 : k < .5 ? E.sm((k - .25) / .25) * -.7 : k < .65 ? -.7 : k < .85 ? E.sm((k - .65) / .2) * .7 - .7 : k < 1.0 ? 0 : k < 1.12 ? E.sm((k - 1.0) / .12) * .55 : .55 - E.sm((k - 1.12) / .08) * .55; pt.headPivot.rotation.y = a; if (k > 1.12) { pt.armL.rotation.z = -.5; pt.armR.rotation.z = .5; } }
  if (d.talk) { pt.armR.rotation.x = -.35 + Math.sin(t * 6) * .12; }
  rey.setExpression(d.expr || 'smile', blinkAt(t + s.f0 / FPS));
  if (d.mia) { mia.group.position.copy(W3(rf + 6.6, 0, .9)); mia.parts.armL.rotation.x = Math.sin(t * 5) * .15 - .2; mia.parts.armR.rotation.z = .1; mia.parts.headPivot && (mia.parts.headPivot.rotation.y = 0); mia.setExpression && mia.setExpression('smile'); }
  if (d.bus !== undefined) { bus.scale.setScalar(BUSK); bus.rotation.y = bus.userData.long ? Math.PI / 2 : 0; bus.position.copy(W3(-(2.2 + bus.userData.wid * BUSK / 2), 0, d.bus)); }
  // camera
  const pos = W3(rf + d.p[0] - rf * 0, d.p[1], d.p[2]); if (d.reyF === undefined) pos.copy(W3(d.p[0], d.p[1], d.p[2]));
  const tgt = d.reyF === undefined ? W3(d.t[0], d.t[1], d.t[2]) : W3(d.t[0], d.t[1], d.t[2]);
  const aim = () => { cam.position.copy(pos); cam.up.set(0, 1, 0); cam.lookAt(tgt); if (d.roll) cam.rotateZ(d.roll); cam.updateMatrixWorld(); };
  cam.fov = d.fov; aim();
  // pts that must stay in frame
  const need = (kind) => boxCorners(reyBase, kind, 1).concat(d.mia ? boxCorners(mia.group.position, 'bust', -1) : []);
  const pts = need(d.frame); let adj = 0, g = maxNdc(pts);
  while ((g[0] > MX || g[1] > MY) && adj < 40) { cam.fov *= 1.03; adj++; g = maxNdc(pts); }
  // face visibility: angle between where Rey looks (+x, plus any head turn) and the camera
  const toCam = cam.position.clone().sub(W3(rf, 4.65, 0)).setY(0).normalize(), fd = toCam.dot(F);
  log[i] = { i, shot: s.id, adj, fovAdd: +(cam.fov / d.fov).toFixed(3), mx: +g[0].toFixed(3), my: +g[1].toFixed(3), face: +fd.toFixed(3) };
  return d;
}
window.checkAll = () => { for (let i = 0; i < window.TOTAL_FRAMES; i++) stage(i); return log; };
window.renderFrame = (i) => {
  const d = stage(i); sim.advance(i / FPS);
  for (const c of sim.cars) if (Math.hypot(c.g.position.x - P.x, c.g.position.z - P.z) < 70) c.g.visible = false; else c.g.visible = true; // keep the stage road clear; traffic elsewhere
  const L = (window.__look ||= makeLook(r, sc, cam, W, H)); L.grade.blur.value = d.blur || 0; L.grade.fade.value = d.fade || 0; L.render(); return r.domElement.toDataURL('image/jpeg', .92);
};
window.__ready = true;
