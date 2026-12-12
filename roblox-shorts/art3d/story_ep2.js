// Episode 1 v2 - "In This Town, Everyone Has a Secret..." : action cut, 4 locations (two streets, cafe, classroom). Silent. Frame-addressable.
import * as THREE from 'three';
import { makeLook } from './look.js';
import { buildTown } from './town.js';
import { createSim } from './town_sim.js';
import { makeRey } from './rig.js';
import { CIVILIANS } from './civilians.js';
import { blinkAt } from './motion.js';
import { buildInterior } from './town_interiors.js';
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
const SHOTS = [
  { id: 'chase0', loc: 'dt', dur: 3.6, text: ['IN THIS TOWN, EVERYONE', 'HAS A SECRET...'], size: 56, fn(t) { const rf = -6 + 9.5 * t; return { p: [rf + 10.5, 3.4 + Math.sin(t * 13) * .08, .5], t: [rf - 1, 3.1, 0], who: [{ id: 'rey', f: rf, s: 0, face: 0, expr: 'surprised', anim: 'run', ph: t, env: 'plain', up: 1 }, ...R6(rf, t)], prop: [rf + .1, 6.7, -1.5] }; } },
  { id: 'street', loc: 'st', dur: 4.4, text: ['10 minutes earlier...', 'Everyone wears a sealed envelope.'], size: 50, fn(t, u) { const k = E.sm(u); return { p: [mix(22, 10.5, k), mix(14, 3.6, k), 1.8], t: [-.5, mix(2.2, 3.2, k), 0], who: [{ id: 'rey', f: -3 + 1.5 * t, s: 0, face: 0, expr: 'smile', anim: 'walk', ph: t, env: 'plain' }, { id: 'mia', f: 1.5, s: 2.6, face: 0, expr: 'smile', env: 'sealed', wave: u > .4 }, { id: 'c3', f: -7, s: -9 + t * 3.4, face: 90, anim: 'walk', ph: t, env: 'sealed', bg: 1 }, { id: 'c4', f: -11, s: 10 - t * 3, face: -90, anim: 'walk', ph: t + 1, env: 'sealed', bg: 1 }] }; } },
  { id: 'cafe1', loc: 'cafe', dur: 3.8, text: ['Rule #1:', 'Never touch anyone\'s envelope.'], fn(t, u) { return { p: orb(14, mix(11.5, 8.2, E.sm(u)), 4.2), t: [1.8, 3.9, 0], roll: mix(0, 11, E.sm(u)) * PI / 180, who: [{ id: 'rey', f: 3.5, s: 0, face: 0, expr: 'smug', env: 'plain', headY: -.7 * E.sm(t / .8), reachBack: E.sm((t - 1) / 1.2) }, { id: 'c2', f: -5.2, s: .6, face: 0, expr: 'smile', env: 'sealed' }, { id: 'mia', f: 3.5, s: -3.8, face: 0, expr: 'smile', env: 'sealed' }], prop: [-1.6, 4.0, 0] }; } },
  { id: 'cafe2', loc: 'cafe', dur: 3.0, text: ['So Rey grabbed one.'], fn(t) { const g = t > .7, k = E.out((t - .7) / .18); return { p: mixv(orb(10, 10.5, 4.0), orb(10, 7.4, 4.2), k), t: [1.8, 3.9, 0], who: [{ id: 'rey', f: 3.5, s: 0, face: 0, expr: g ? 'laugh' : 'smug', env: 'plain', up: g ? 1 : 0, jump: g ? E.lin((t - .7) / .5) : 0 }, { id: 'c2', f: -5.2, s: .6, face: 0, expr: g ? 'surprised' : 'smile', env: 'sealed', arms: g ? E.sm((t - .85) / .25) : 0 }, { id: 'mia', f: 3.5, s: -3.8, face: 0, expr: g ? 'surprised' : 'smile', env: 'sealed', jump: g ? E.lin((t - .95) / .5) * .7 : 0, arms: g ? E.sm((t - .9) / .2) : 0 }], prop: g ? [3.6, 6.7, -1.4 + 0 * t] : [-1.6, 4.0, 0] }; } },
  { id: 'class', loc: 'class', dur: 3.6, text: ['Everyone noticed.'], fn(t) { const rz = -6 + 9.5 * t; return { p: [rz + 9.8, 4.4 + Math.sin(t * 13) * .08, .4], t: [rz - 1, 3.2, 0], who: [{ id: 'rey', f: rz, s: 0, face: 0, expr: 'surprised', anim: 'run', ph: t, env: 'plain', up: 1 }, { id: 'c0', f: rz - 6.5, s: -.6, face: 0, expr: 'frown', anim: 'run', ph: t, env: 'sealed' }, { id: 'c4', f: rz - 10, s: 1.2, face: 0, expr: 'frown', anim: 'run', ph: t + .5, env: 'sealed' }], prop: [rz + .1, 6.7, -1.5] }; } },
  { id: 'chase1', loc: 'dt', dur: 4.0, text: ['Everyone chased him.'], fn(t, u) { const rf = -8 + 9.5 * t; return { p: [rf + orb(mix(-38, 38, E.sm(u)), 10, 3.3)[0], 3.3 + Math.sin(t * 13) * .07, orb(mix(-38, 38, E.sm(u)), 10, 3.3)[2]], t: [rf - 1, 3.1, 0], who: [{ id: 'rey', f: rf, s: 0, face: 0, expr: 'surprised', anim: 'run', ph: t, env: 'plain', up: 1 }, ...R6(rf, t, { gap: 5, step: 1.4 })], prop: [rf + .1, 6.7, -1.5] }; } },
  { id: 'jump', loc: 'dt', dur: 3.2, text: ['...'], fn(t, u) { const tt = t * .55, rf = -3 + 9.5 * tt, jt = E.lin((t - .5) / 1.5); return { p: orb(mix(-25, 40, E.sm(u)), 11, mix(1.2, 4.2, E.sm(u))), t: [rf - .5, 3.6 + 4 * 4 * jt * (1 - jt) * .7, 0], who: [{ id: 'rey', f: rf, s: 0, face: 0, expr: jt > 0 && jt < 1 ? 'laugh' : 'smug', anim: jt > 0 && jt < 1 ? null : 'run', ph: tt, env: 'plain', up: 1, airY: jt > 0 && jt < 1 ? 5.0 * 4 * jt * (1 - jt) : 0, spin: jt > 0 && jt < 1 ? jt * 2 * PI : 0 }, ...R6(rf, tt, { gap: 5.5, step: 1.5, expr: 'surprised', anim: 'run', fall: (i) => E.sm((t - 1.3 - i * .12) / .35) })], prop: [rf + .1, 6.7 + (jt > 0 && jt < 1 ? 5 * 4 * jt * (1 - jt) : 0), -1.5] }; } },
  { id: 'corner', loc: 'st', dur: 4.2, text: ['Cornered.'], fn(t, u) { const k = E.sm(u); return { p: orb(mix(-28, 28, k), 11.5, mix(3.4, 4.2, k)), t: [-2.2, 3.1, 0], who: [{ id: 'rey', f: 0, s: 0, face: 0, expr: 'sad', env: 'plain', panic: 1, up: 0, shrug: 1 }, ...R6(-1, t, { gap: mix(10, 4.4, E.sm(u * 1.3)), step: 1.3, sk: mix(1.5, .8, k), anim: u < .55 ? 'walk' : null, expr: 'frown' })], prop: [0, 6.7, -1.6, 0] }; } },
  { id: 'open', loc: 'st', dur: 3.4, text: ['Then Mia ripped hers open.'], fn(t, u) { const op = t > 1.9; return { p: orb(5, mix(7.8, 6.6, u), 4.0), t: [0, 3.5, 0], who: [{ id: 'mia', f: 0, s: -.5, face: 0, expr: op ? 'surprised' : 'frown', env: op ? 'open' : 'sealed', hand: E.sm((t - 1.0) / .6) }, { id: 'rey', f: -3.2, s: 2.1, face: 0, expr: 'surprised', env: 'plain' }] }; } },
  { id: 'reveal', loc: 'st', dur: 5.2, text: ['Nobody had a secret.', 'Nobody wanted to be the boring one.'], size: 50, fn(t, u) { const k = E.sm(u); return { p: [mix(10, 17, k), mix(3.4, 8.5, k), 1.4], t: [-3, mix(3.0, 2.4, k), 0], who: [{ id: 'rey', f: 0, s: 0, face: 0, expr: t > 1.6 ? 'laugh' : 'smile', env: 'plain', jump: t > 1.6 ? E.lin(Math.sin(t * 6) * .5 + .5) * .3 : 0 }, ...R6(-1.6, t, { gap: 0, step: 1.5, sk: .62, anim: null, expr: t > .8 ? 'sad' : 'frown' }).map((c, i) => ({ ...c, env: t > .5 + i * .35 ? 'open' : 'sealed', shrug: t > .9 + i * .1 ? 1 : 0 }))] }; } },
  { id: 'end', loc: 'st', dur: 5.6, text: ['...Then his envelope', 'started to glow.'], fn(t, u) { const g = t > 2.1, k = E.out((t - 2.1) / .25); return { p: mixv(orb(6, 12, 3.8), orb(6, 6.2, 3.8), g ? k : E.sm(t / 2.1) * .35), t: [0, 3.2, 0], roll: g ? 7 * PI / 180 * E.sm((t - 2.1) / 1) : 0, fade: t > 4.9 ? E.sm((t - 4.9) / .65) : 0, who: [{ id: 'rey', f: 0, s: 0, face: 0, expr: g ? 'surprised' : 'smug', env: g ? 'sealed' : 'plain', glow: g }, ...R6(-1.6, t, { gap: 0, step: 1.5, sk: .62, anim: null, expr: g ? 'surprised' : 'smile' }).map((c, i) => ({ ...c, env: 'open', back: g ? E.sm((t - 2.2 - i * .06) / .25) * 1.6 : 0, jump: g ? E.lin((t - 2.2 - i * .06) / .5) * .6 : 0, arms: g ? E.sm((t - 2.2) / .2) : 0 }))] }; } },
];
let acc = 0; for (const s of SHOTS) { s.f0 = acc; s.n = Math.round(s.dur * FPS); acc += s.n; }
window.TOTAL_FRAMES = acc; window.SHOTS = SHOTS.map((s) => ({ id: s.id, text: s.text, size: s.size || 58, f0: s.f0, n: s.n }));
const MX = .92, MY = .8, v = new THREE.Vector3();
function corners(L, base, kind) { const [hw, y0, y1] = kind === 'bust' ? [1.05, 2.7, 5.5] : kind === 'chest' ? [1.05, 2.2, 5.5] : [1.6, -.05, 5.5], c = []; for (const sx of [-1, 1]) for (const sf of [-1, 1]) for (const y of [y0, y1]) c.push(V(base.x + L.F.x * sf * .7 + L.RT.x * sx * hw, y, base.z + L.F.z * sf * .7 + L.RT.z * sx * hw)); return c; }
const maxNdc = (pts) => { cam.updateMatrixWorld(); cam.updateProjectionMatrix(); let mx = 0, my = 0; for (const p of pts) { v.copy(p).project(cam); if (v.z > 1 || v.z < -1) return [9, 9]; mx = Math.max(mx, Math.abs(v.x)); my = Math.max(my, Math.abs(v.y)); } return [mx, my]; };
const log = [];
function stage(i) {
  const s = SHOTS.find((x) => i >= x.f0 && i < x.f0 + x.n) || SHOTS[SHOTS.length - 1], L = LOCS[s.loc], t = (i - s.f0) / FPS, u = (i - s.f0) / Math.max(1, s.n - 1), d = s.fn(t, u), gt = i / FPS, base = Math.atan2(L.F.x, L.F.z);
  Object.values(cast).forEach((c) => { c.group.visible = false; L.sc.add(c.group); }); L.sc.add(prop);
  const feat = [];
  for (const w of d.who) {
    const c = cast[w.id], pt = c.parts; c.group.visible = true; c.group.position.copy(W3(L, w.f, L.y0, w.s)); c.pos = c.group.position.clone(); c.pos.y = 0;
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
    if (!w.bg) feat.push([c, w.id === 'rey' || w.anim === 'run' || w.airY ? 'full' : 'bust']);
  }
  prop.visible = !!d.prop; if (d.prop) { prop.position.copy(W3(L, d.prop[0], d.prop[1], d.prop[2])); prop.rotation.set(0, base + (L.town ? PI / 2 : 0) + Math.sin(gt * 3) * .3, Math.sin(gt * 5) * .25); prop.rotation.y = base + Math.sin(gt * 3) * .3; }
  const pos = W3(L, d.p[0], d.p[1], d.p[2]), tgt = W3(L, d.t[0], d.t[1], d.t[2]);
  cam.position.copy(pos); cam.up.set(0, 1, 0); cam.fov = d.fov || 46; cam.lookAt(tgt); if (d.roll) cam.rotateZ(d.roll); cam.updateMatrixWorld();
  const pts = feat.flatMap(([c, k]) => corners(L, c.pos, k)); let adj = 0, g = maxNdc(pts);
  const dir0 = pos.clone().sub(tgt), clampP = () => { cam.position.y = Math.max(.6, cam.position.y); if (L.clamp) { cam.position.x = Math.min(23, Math.max(-23, cam.position.x)); cam.position.y = Math.min(13, cam.position.y); } };
  while ((g[0] > MX || g[1] > MY) && adj < 90) { adj++; cam.position.copy(tgt).addScaledVector(dir0, 1 + adj * .03); clampP(); cam.lookAt(tgt); if (d.roll) cam.rotateZ(d.roll); cam.updateMatrixWorld(); g = maxNdc(pts); }
  if (g[0] > MX || g[1] > MY) { let k = 0; while ((g[0] > MX || g[1] > MY) && k++ < 40) { cam.fov *= 1.03; g = maxNdc(pts); } }
  log[i] = { i, shot: s.id, adj, fovAdd: +(cam.fov / (d.fov || 46)).toFixed(3), mx: +g[0].toFixed(3), my: +g[1].toFixed(3) };
  return { d, L };
}
window.checkAll = () => { for (let i = 0; i < window.TOTAL_FRAMES; i++) stage(i); return log; };
const looks = new Map();
window.renderFrame = (i) => { const { d, L } = stage(i); if (L.town) { sim.advance(i / FPS); for (const c of sim.cars) c.g.visible = Math.hypot(c.g.position.x - L.o.x, c.g.position.z - L.o.z) >= 130; }
  r.toneMappingExposure = L.I ? L.I.exposure : 1; let lk = looks.get(L.sc); if (!lk) { lk = makeLook(r, L.sc, cam, W, H, L.I ? { bloom: .26 } : {}); looks.set(L.sc, lk); }
  lk.grade.fade.value = d.fade || 0; lk.render(); return r.domElement.toDataURL('image/jpeg', .92); };
window.__ready = true;
