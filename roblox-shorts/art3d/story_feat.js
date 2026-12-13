// Feature reel: shows the new production assets (creature, bedroom, haunted street, park, pattern cast, DOF). Silent. Frame-addressable.
import * as THREE from 'three';
import { makeLook } from './look.js';
import { CIVILIANS } from './civilians.js';
import { makeRey } from './rig.js';
import { blinkAt } from './motion.js';
import { makeCreature, makeNightStreet, makeBedroom, makePark, makeLadder, makeLantern } from './hero.js';
const q = new URLSearchParams(location.search), W = +q.get('w') || 1080, H = +q.get('h') || 1920, FPS = +q.get('fps') || 30;
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('out'), antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping;
const cam = new THREE.PerspectiveCamera(46, W / H, .3, 2500), PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);
const mk = (root, bg, fog) => { const s = new THREE.Scene(); s.add(root); s.background = bg; if (fog) s.fog = fog; return s; };
const night = makeNightStreet(), sN = mk(night.root, night.background, night.fog), bed = makeBedroom(), sB = mk(bed.root, bed.background), park = makePark(60), sP = mk(park.root, park.background, park.fog);
// rim lights so the haunted house and creature read in the dark
{ const rim = new THREE.SpotLight('#7f9bff', 900, 160, .5, .6, 1.2); rim.position.set(30, 30, -40); rim.target.position.set(0, 8, -78); night.root.add(rim, rim.target); const rim2 = new THREE.PointLight('#5a78ff', 110, 90, 1.5); rim2.position.set(-12, 24, -2); night.root.add(rim2); }
const creature = makeCreature(); night.root.add(creature.group); const creatureB = makeCreature(); creatureB.headOnly(true); bed.root.add(creatureB.group);
const ladder = makeLadder(9.5), lw = new THREE.Group(); lw.position.set(9.7, 0, -78); lw.rotation.y = -PI / 2; ladder.rotation.x = .17; lw.add(ladder); night.root.add(lw);
const lantern = makeLantern(); lantern.scale.setScalar(1.3); const lanternGround = makeLantern(); lanternGround.position.set(11.2, 0, -75); night.root.add(lanternGround);
const cast = { rey: makeRey() }; for (const k of ['stripe_kid', 'bee_kid', 'plaid_dad', 'yellow_mom', 'pj_girl', 'pj_boy', 'elder']) cast[k] = CIVILIANS[k]();
const home = { rey: sP, stripe_kid: sP, bee_kid: sP, plaid_dad: sP, yellow_mom: sP, pj_girl: sP, pj_boy: sB, elder: sP };
for (const [id, c] of Object.entries(cast)) { c.group.rotation.order = 'YXZ'; c.group.visible = false; c.id = id; }
const E = { sm: (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, out: (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3) };
const mix = (a, b, k) => a + (b - a) * k, mixv = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
const S = (id, dur, fn) => ({ id, dur, fn });
const SHOTS = [
  S('loom', 2.4, (t, u) => ({ sc: sN, cr: { at: [-17.5, 18.5, -6], ry: PI / 2, scale: 2.4, jaw: .1 + .12 * Math.sin(t * 2) }, p: [mix(-3, -7, u), 1.2, 8], t: [-17, 17.5, -6], fov: 60, roll: mix(.06, -.03, u), dof: { focus: 28, ap: .0012 } })),
  S('head', 1.5, (t, u) => ({ sc: sN, cr: { at: [-17.5, 20.5, -6], ry: PI / 2, scale: 2.4, jaw: mix(.05, .8, E.sm(u)) }, p: [mix(-4, -6.5, u), 20.4, mix(2, -1.5, u)], t: [-17.5, 19.6, -6.3], fov: 38, roll: .08, dof: { focus: 14, ap: .0012, max: .025 } })),
  S('wide', 1.6, (t, u) => ({ sc: sN, cr: { at: [-17.5, 18.5, -6], ry: PI / 2, scale: 2.4, jaw: .15 }, p: [mix(3, 1, u), mix(2.4, 3.4, u), mix(48, 38, u)], t: [-9, 11, -8], fov: 52 })),
  S('bed', 1.5, (t, u) => ({ sc: sB, who: [{ id: 'pj_boy', at: [0, 3.1, -.9], lie: 1, ry: 0, expr: 'cry', arms: 'rest' }], p: [mix(2.2, .6, u), mix(10, 8.4, u), mix(3, 1, u)], t: [0, 3.2, -4.6], fov: 48, roll: mix(.05, 0, u), dof: { focus: 11, ap: .0008 } })),
  S('draw', 1.3, (t, u) => ({ sc: sB, p: [mix(-3.6, -6.2, u), 6.0, -1.8], t: [-6.2, 6, -7.4], fov: 40, dof: { focus: 5, ap: .0025, max: .035 } })),
  S('eye', 1.6, (t, u) => ({ sc: sB, who: [], crB: { at: [mix(2.4, .5, E.out(u * 1.4)), 5.4, mix(-9.8, -6.9, E.out(u * 1.4))], scale: .8, jaw: .3 }, p: [0, 4.8, 3.8], t: [.2, 5.6, -7], fov: 44, dof: { focus: 11.2, ap: .0009 } })),
  S('ladder', 1.7, (t, u) => ({ sc: sN, who: [{ id: 'stripe_kid', at: [9.95, mix(2.6, 4.4, u), -78], ry: -PI / 2, expr: 'worried', climb: t * 2.2, lant: 1 }], p: [mix(15.5, 14, u), mix(1.8, 3.8, u), mix(-65, -69, u)], t: [9.4, mix(4.6, 6.4, u), -78], fov: 42, dof: { focus: 14, ap: .0011 } })),
  S('haunt', 1.5, (t, u) => ({ sc: sN, cr: { at: [-6.5, 15.5, -78], ry: .25, scale: 1.1, jaw: .1 }, p: [mix(-3, 0, u), mix(1.6, 2.6, u), mix(-40, -55, u)], t: [0, 8.5, -78], fov: 50, roll: .035 })),
  S('park', 2.0, (t, u) => ({ sc: sP, who: [{ id: 'elder', at: [0, 1.1, 1.2], ry: 0, expr: 'neutral', arms: 'speak' }], p: [mix(-18, 8, E.sm(u)), mix(30, 11, E.sm(u)), mix(66, 46, E.sm(u))], t: [0, 5, 4], fov: 44 })),
  S('crowd', 1.4, (t, u) => ({ sc: sP, who: [{ id: 'elder', at: [0, 1.1, 1.2], ry: 0, expr: 'neutral', arms: 'speak' }], p: [mix(1.2, -1.2, u), 3.1, 26], t: [0, 5.2, 0], fov: 38, dof: { focus: 25, ap: .0011 } })),
  S('line', 2.2, (t, u) => ({ sc: sP, who: ['stripe_kid', 'bee_kid', 'plaid_dad', 'yellow_mom', 'pj_girl', 'elder'].map((id, i) => ({ id, at: [-12.5 + i * 5, 0, 24], ry: 0, expr: ['worried', 'wide', 'frown', 'worried', 'sleep', 'neutral'][i], arms: i % 2 ? 'rest' : 'wave' })), p: [mix(-12, 12, E.sm(u)), 5.2, 46], t: [mix(-8, 8, E.sm(u)), 4.4, 24], fov: 34 })),
  S('faces', 1.8, (t, u) => ({ sc: sP, who: [{ id: 'stripe_kid', at: [-.5, 0, 29.6], ry: .25, expr: 'cry', arms: 'rest' }, { id: 'yellow_mom', at: [1.3, 0, 24], ry: -.2, expr: 'worried', arms: 'rest' }, { id: 'plaid_dad', at: [-.2, 0, 18], ry: 0, expr: 'frown', arms: 'rest' }], p: [0, 4.9, 36.5], t: [0, 4.5, 24], fov: 24, dof: { focus: mix(6.9, 18.5, E.sm(u)), ap: .0035, max: .04 } })),
];
let acc = 0; for (const s of SHOTS) { s.f0 = acc; s.n = Math.round(s.dur * FPS); acc += s.n; }
window.TOTAL_FRAMES = acc; window.SHOTS = SHOTS.map((s) => ({ id: s.id, f0: s.f0, n: s.n }));
const lk = makeLook(r, sN, cam, W, H, { bloom: .3, threshold: 1.3 }); let lastSc = null;
function stage(i) {
  const s = SHOTS.find((x) => i >= x.f0 && i < x.f0 + x.n) || SHOTS[SHOTS.length - 1], t = (i - s.f0) / FPS, u = (i - s.f0) / Math.max(1, s.n - 1), d = s.fn(t, u), gt = i / FPS;
  Object.values(cast).forEach((c) => { c.group.visible = false; });
  creature.group.visible = !!d.cr; if (d.cr) { creature.group.position.set(...d.cr.at); creature.group.rotation.set(0, d.cr.ry, 0); creature.group.scale.setScalar(d.cr.scale); creature.setJaw(d.cr.jaw); creature.head.rotation.z = Math.sin(gt * .9) * .05; creature.head.rotation.x = Math.sin(gt * .7) * .04; }
  creatureB.group.visible = !!d.crB; if (d.crB) { creatureB.group.position.set(...d.crB.at); creatureB.group.rotation.set(0, 0, 0); creatureB.group.scale.setScalar(d.crB.scale); creatureB.setJaw(d.crB.jaw); }
  for (const w of d.who || []) { const c = cast[w.id], P = c.parts; d.sc.add(c.group); c.group.visible = true; c.pose('relaxed'); c.group.position.set(...w.at); c.group.rotation.set(0, w.ry || 0, 0); P.headPivot.rotation.set(0, 0, Math.sin(gt * 1.7 + w.at[0]) * .05);
    if (w.lie) c.group.rotation.set(-PI / 2, w.ry, 0);
    if (w.arms === 'wave') { P.armR.rotation.z = 2.5 + Math.sin(gt * 9 + w.at[0]) * .3; } if (w.arms === 'speak') { P.armR.rotation.z = 1.2 + Math.sin(gt * 4) * .25; P.armR.rotation.x = -.5; P.armL.rotation.z = -.3; }
    if (w.climb !== undefined) { const sw = Math.sin(w.climb * 3); P.armL.rotation.x = -2.6 - sw * .2; P.armR.rotation.x = -2.7 + sw * .2; P.armL.rotation.z = -.15; P.armR.rotation.z = .15; P.legL.rotation.x = -.7 * sw; P.legR.rotation.x = .7 * sw; if (w.lant) { P.armR.add(lantern); lantern.position.set(0, -1.9, .3); lantern.rotation.set(0, 0, 0); } }
    c.setExpression(w.expr || 'smile', blinkAt(gt + w.at[0])); }
  cam.position.set(...d.p); cam.up.set(0, 1, 0); cam.fov = d.fov || 46; cam.lookAt(...d.t); if (d.roll) cam.rotateZ(d.roll); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  return { d, s };
}
window.renderFrame = (i) => { const { d } = stage(i); const gt = i / FPS;
  if (d.sc === sN) { night.lamps.forEach((l, k) => { l.intensity = 120 * (1 + .03 * Math.sin(gt * 3 + k)); }); } if (d.sc === sB) { bed.lamp.intensity = 60 + 4 * Math.sin(gt * 5); }
  lk.setScene(d.sc); lk.setDof(d.dof || null); r.toneMappingExposure = d.sc === sN ? 1.35 : 1; lk.render(); return r.domElement.toDataURL('image/jpeg', .92); };
window.__dbg = { sN, night, cast, creature, creatureB }; window.__ready = true;
