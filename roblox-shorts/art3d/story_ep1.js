// Episode 1 - "In This Town, Everyone Has a Secret..." : silent animatic-quality render (no VO, no SFX). Frame-addressable.
import * as THREE from 'three';
import { makeLook } from './look.js';
import { buildTown } from './town.js';
import { createSim } from './town_sim.js';
import { makeRey } from './rig.js';
import { CIVILIANS } from './civilians.js';
import { blinkAt } from './motion.js';
const q = new URLSearchParams(location.search), W = +q.get('w') || 1080, H = +q.get('h') || 1920, FPS = +q.get('fps') || 24, seed = +q.get('seed') || 7;
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('out'), antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping;
const sc = new THREE.Scene(), T = buildTown('maple', seed); sc.add(T.root); sc.background = T.background; sc.fog = T.fog; T.fog.near *= 1.6; T.fog.far *= 1.6;
const cam = new THREE.PerspectiveCamera(46, W / H, .3, 2500);
const P = new THREE.Vector3((T.xs[1] + T.xs[2]) / 2, 0, T.zs[1]), F = new THREE.Vector3(1, 0, 0), RT = new THREE.Vector3(0, 0, 1);
const sim = createSim(T, sc, { seed: seed + 11, center: [P.x, P.z], radius: 400, cars: 60, peds: 70 }); T.fitSun(P.x, P.z, 150);
const W3 = (f, y, s) => new THREE.Vector3(P.x + F.x * f + RT.x * s, y, P.z + F.z * f + RT.z * s);
// ---- cast ----
const cast = { rey: makeRey(), mia: CIVILIANS.gossip() };
['teacher', 'cop', 'barista', 'grandma', 'delivery', 'bully'].forEach((k, i) => { cast['c' + i] = CIVILIANS[k](); });
const envTex = (kind) => { const c = document.createElement('canvas'); c.width = 256; c.height = 176; const g = c.getContext('2d');
  g.fillStyle = kind === 'open' ? '#fbfbf4' : kind === 'plain' ? '#f4f4f0' : '#f2e3b8'; g.fillRect(0, 0, 256, 176); g.strokeStyle = '#8a7a50'; g.lineWidth = 6; g.strokeRect(3, 3, 250, 170);
  if (kind === 'open') { g.fillStyle = '#e4d6a8'; g.beginPath(); g.moveTo(0, 0); g.lineTo(256, 0); g.lineTo(128, -60); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.fillRect(24, 30, 208, 120); g.strokeStyle = '#ccc'; g.lineWidth = 3; g.strokeRect(24, 30, 208, 120); g.fillStyle = '#bbb'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.fillText('(blank)', 128, 98); }
  else { g.strokeStyle = '#b9a770'; g.lineWidth = 4; g.beginPath(); g.moveTo(4, 4); g.lineTo(128, 96); g.lineTo(252, 4); g.stroke(); if (kind === 'sealed') { g.fillStyle = '#ffcf3a'; g.beginPath(); g.arc(128, 96, 24, 0, 7); g.fill(); g.fillStyle = '#fff6c0'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.fillText('?', 128, 107); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const TEX = { sealed: envTex('sealed'), plain: envTex('plain'), open: envTex('open') };
for (const [id, c] of Object.entries(cast)) { c.id = id; const m = new THREE.MeshBasicMaterial({ map: TEX.sealed, toneMapped: false }); const e = new THREE.Mesh(new THREE.PlaneGeometry(.86, .6), m); e.position.set(0, id === 'rey' ? 2.55 : 3.0, .515); c.group.add(e); c.env = e; sc.add(c.group); c.group.visible = false; }
const setEnv = (c, k) => { c.env.material.map = TEX[k]; c.env.material.color.setScalar(k === 'sealed' ? 1.25 : 1); c.env.scale.setScalar(k === 'open' ? 1.15 : 1); };
const E = { out: (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 4), sm: (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, lin: (x) => Math.min(1, Math.max(0, x)) };
const mix = (a, b, k) => a + (b - a) * k, mixv = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), orb = (deg, d, y) => [d * Math.cos(deg * Math.PI / 180), y, d * Math.sin(deg * Math.PI / 180)];
// ---- staging helpers: a shot returns { cam, who: [{id,f,s,face,expr,env,arm...}], feat: [[id,kind]] } ----
const LINE = [['c0', -4.6, -2.4], ['c1', -4.6, 2.4], ['c2', -9, -4.4], ['c3', -9, 4.4], ['c4', -13.5, -2.6], ['c5', -13.5, 2.6]];
const crowd = (o = {}) => LINE.map(([id, f, s], i) => ({ id, f: f + (o.df || 0), s: s * (o.sk ?? 1), face: o.face ?? 'cam', expr: o.expr ?? 'smile', env: o.env ?? 'sealed', walk: o.walk, shrug: o.shrug && E.sm((o.shrug - i * .15) * 4), openAt: o.openAt }));
const featCrowd = LINE.map(([id]) => [id, 'bust']);
const SHOTS = [
  { id: 'hook', dur: 3.2, text: ['IN THIS TOWN, EVERYONE', 'HAS A SECRET...'], size: 56, fn(t) { const k = E.out((t - .3) / .2); return { p: mixv(orb(6, 8, 3.8), orb(6, 3.9 + t * .1, 4.6), k), t: mixv([0, 3.3, 0], [0, 4.3, 0], k), who: [{ id: 'rey', f: 0, s: 0, face: 'cam', expr: t < .3 ? 'smile' : 'surprised', env: 'plain', head: Math.sin(t * 5) * .12 * k }], feat: [['rey', t < .3 ? 'full' : 'bust']] }; } },
  { id: 'lineup', dur: 4.6, text: ['Everyone wears a sealed envelope.'], fn(t, u) { const k = E.sm(u); return { p: [mix(24, 11, k), mix(15, 3.6, k), 1.4], t: [-1.5, mix(2.2, 3.2, k), 0], fov: mix(52, 46, k), who: [{ id: 'rey', f: 0, s: 0, face: 'cam', expr: 'smile', env: 'plain', wave: u > .5 }, ...crowd()], feat: [['rey', 'full'], ...featCrowd] }; } },
  { id: 'mia', dur: 3.6, text: ['Nobody knows what is inside.'], fn(t, u) { return { p: orb(4, mix(12, 7, E.sm(u)), 3.9), t: [0, 3.4, 0], who: [{ id: 'rey', f: 0, s: -1.35, face: 'cam', expr: 'smile', env: 'plain' }, { id: 'mia', f: 0, s: 1.35, face: 'cam', expr: u < .55 ? 'smile' : 'surprised', env: 'sealed' }], feat: [['rey', 'bust'], ['mia', 'bust']] }; } },
  { id: 'track', dur: 3.6, text: ['Rey just moved in.', 'His envelope was... blank.'], fn(t) { const rf = t * 3.6; return { p: [rf + 9.8, 3.5 + Math.sin(t * 7.5) * .05, 1], t: [rf, 3.2, 0], who: [{ id: 'rey', f: rf, s: 0, face: 'cam', expr: 'smile', env: 'plain', walk: t }], feat: [['rey', 'full']] }; } },
  { id: 'blank', dur: 2.6, text: ['His envelope was... blank.'], fn(t, u) { return { p: orb(8, mix(5.6, 4.6, E.sm(u)), 3.9), t: [0, 3.2, 0], who: [{ id: 'rey', f: 0, s: 0, face: 'cam', expr: t < 1 ? 'smile' : 'sad', env: 'plain', headX: E.sm((t - .5) / .6) * .5 }], feat: [['rey', 'chest']] }; } },
  { id: 'rule', dur: 3.8, text: ['Rule #1:', 'Never open anyone\'s envelope.'], fn(t, u) { return { p: orb(12, mix(9.5, 7.4, E.sm(u)), 3.9), t: [0, 3.3, 0], roll: mix(0, 12, E.sm(u)) * Math.PI / 180, who: [{ id: 'rey', f: 0, s: -1.35, face: 'cam', expr: 'frown', env: 'plain', head: -.5 * E.sm((t - .5) / .5), lean: 1 }, { id: 'mia', f: 0, s: 1.35, face: 'cam', expr: 'smile', env: 'sealed' }], feat: [['rey', 'bust'], ['mia', 'bust']] }; } },
  { id: 'turn', dur: 3.6, text: ['Then everyone', 'turned around.'], fn(t) { const k = E.out((t - 1.9) / .2), turned = t > 1.9; return { p: mixv(orb(6, 12.5, 3.8), orb(6, 9.5, 4.0), k), t: [-1.5, 3.2, 0], who: [{ id: 'rey', f: 0, s: 0, face: 'cam', expr: turned ? 'surprised' : 'smile', env: 'plain' }, ...crowd({ face: turned ? 'cam' : 'away', expr: turned ? 'frown' : 'smile' }).map((c) => ({ ...c, turnK: turned ? E.sm((t - 1.9) / .12) : 0 }))], feat: [['rey', 'full'], ...featCrowd] }; } },
  { id: 'walk', dur: 6.0, text: ['...and slowly walked', 'toward him.'], fn(t, u) { const df = mix(0, 5.2, E.sm(u)); return { p: orb(mix(-32, 30, E.sm(u)), 12.5, 3.8), t: [-2.2, 3.2, 0], who: [{ id: 'rey', f: 0, s: 0, face: 'cam', expr: 'sad', env: 'plain', shrug: true }, ...crowd({ df, sk: mix(1, .62, E.sm(u)), face: 'cam', expr: 'frown', walk: t })], feat: [['rey', 'full'], ...featCrowd] }; } },
  { id: 'open', dur: 4.2, text: ['Mia ripped hers open.'], fn(t, u) { const op = t > 1.8; return { p: orb(5, mix(7.2, 6.2, u), 4.0), t: [0, 3.5, 0], who: [{ id: 'mia', f: 0, s: -.5, face: 'cam', expr: op ? 'surprised' : 'frown', env: op ? 'open' : 'sealed', hand: E.sm((t - .9) / .6) }, { id: 'rey', f: -3.2, s: 2.1, face: 'cam', expr: 'surprised', env: 'plain' }], feat: [['mia', 'chest'], ['rey', 'bust']] }; } },
  { id: 'reveal', dur: 6.8, text: ['Nobody had a secret.', 'Nobody wanted to be the boring one.'], size: 50, fn(t, u) { const k = E.sm(u); return { p: [mix(10, 17, k), mix(3.4, 8.5, k), 1.4], t: [-3, mix(3.0, 2.4, k), 0], fov: mix(46, 50, k), who: [{ id: 'rey', f: 0, s: 0, face: 'cam', expr: t > 2 ? 'laugh' : 'smile', env: 'plain', wave: false }, ...crowd({ df: 4.6, sk: .62, face: 'cam', expr: t > .8 ? 'sad' : 'frown', openAt: .4, t, shrug: t > 1.2 ? t - 1.2 : 0 })], feat: [['rey', 'full'], ...featCrowd] }; } },
  { id: 'end', dur: 5.8, text: ['...So what is', 'YOUR secret, Rey?'], fn(t, u) { return { p: orb(8, mix(11, 8.6, E.sm(u)), .8), t: [-1, 3.6, 0], fov: 54, fade: t > 5.1 ? E.sm((t - 5.1) / .6) : 0, who: [{ id: 'rey', f: 0, s: 0, face: 'cam', expr: 'smug', env: 'plain', hero: true }, ...crowd({ df: 4.6, sk: .62, face: 'cam', expr: 'smile', env: 'open' })], feat: [['rey', 'full'], ...featCrowd] }; } },
];
let acc = 0; for (const s of SHOTS) { s.f0 = acc; s.n = Math.round(s.dur * FPS); acc += s.n; }
window.TOTAL_FRAMES = acc; window.SHOTS = SHOTS.map((s) => ({ id: s.id, text: s.text, size: s.size || 58, f0: s.f0, n: s.n }));
const MX = .92, MY = .8, v = new THREE.Vector3(), PI = Math.PI;
function corners(base, kind) { const [hw, y0, y1] = kind === 'head' ? [.75, 4.0, 5.5] : kind === 'bust' ? [1.05, 2.7, 5.5] : kind === 'chest' ? [1.05, 2.2, 5.5] : [1.6, -.05, 5.5], c = []; for (const sx of [-1, 1]) for (const sf of [-1, 1]) for (const y of [y0, y1]) c.push(new THREE.Vector3(base.x + F.x * sf * .7 + RT.x * sx * hw, y, base.z + F.z * sf * .7 + RT.z * sx * hw)); return c; }
const maxNdc = (pts) => { cam.updateMatrixWorld(); cam.updateProjectionMatrix(); let mx = 0, my = 0; for (const p of pts) { v.copy(p).project(cam); if (v.z > 1 || v.z < -1) return [9, 9]; mx = Math.max(mx, Math.abs(v.x)); my = Math.max(my, Math.abs(v.y)); } return [mx, my]; };
const log = [];
function stage(i) {
  const s = SHOTS.find((x) => i >= x.f0 && i < x.f0 + x.n) || SHOTS[SHOTS.length - 1], t = (i - s.f0) / FPS, u = (i - s.f0) / Math.max(1, s.n - 1), d = s.fn(t, u), gt = i / FPS;
  Object.values(cast).forEach((c) => { c.group.visible = false; });
  for (const w of d.who) {
    const c = cast[w.id], pt = c.parts; c.group.visible = true; c.group.position.copy(W3(w.f, 0, w.s)); c.pos = c.group.position.clone();
    c.pose('relaxed'); pt.headPivot.rotation.set(w.headX || 0, w.head || 0, 0); pt.torso.rotation.set(0, 0, 0);
    const yaw = w.face === 'away' ? -PI / 2 : PI / 2; c.group.rotation.y = w.turnK !== undefined ? mix(-PI / 2, PI / 2, w.turnK) : yaw;
    const br = Math.sin(gt * 2.4 + w.f) * .03; pt.armL.rotation.z = -.1 - br; pt.armR.rotation.z = .1 + br; c.group.position.y = 0;
    if (w.wave) pt.armR.rotation.z = 2.5 + Math.sin(gt * 9) * .3;
    if (w.hero) { pt.armL.rotation.z = -.28; pt.armR.rotation.z = .28; }
    if (w.walk !== undefined) { const ph = w.walk * 8 + w.f; const sw = Math.sin(ph); pt.legL.rotation.x = -sw * .5; pt.legR.rotation.x = sw * .5; pt.armL.rotation.x = sw * .45; pt.armR.rotation.x = -sw * .45; c.group.position.y = Math.abs(Math.cos(ph)) * .09; }
    if (w.shrug) { const k = w.shrug === true ? E.sm(Math.sin(gt * 1.4) * .5 + .5) : Math.min(1, w.shrug); pt.armL.rotation.z = -.1 - .45 * k; pt.armR.rotation.z = .1 + .45 * k; pt.armL.rotation.x = pt.armR.rotation.x = -.3 * k; }
    if (w.lean) { pt.armR.rotation.x = -.9; pt.armR.rotation.z = .25; }
    if (w.hand !== undefined) { pt.armL.rotation.z = -.1 - 1.0 * w.hand; pt.armR.rotation.z = .1 + 1.0 * w.hand; }
    let env = w.env; if (w.openAt !== undefined && d.who.length > 3) { const idx = +w.id.slice(1); env = (w.t ?? gt) >= 0 && t > w.openAt + idx * .45 + .3 ? 'open' : env; } setEnv(c, env);
    c.setExpression(w.expr || 'smile', blinkAt(gt + w.s));
  }
  const pos = W3(d.p[0], d.p[1], d.p[2]), tgt = W3(d.t[0], d.t[1], d.t[2]);
  cam.position.copy(pos); cam.up.set(0, 1, 0); cam.fov = d.fov || 46; cam.lookAt(tgt); if (d.roll) cam.rotateZ(d.roll); cam.updateMatrixWorld();
  const pts = d.feat.flatMap(([id, k]) => corners(cast[id].pos, k)); let adj = 0, g = maxNdc(pts);
  const dir0 = pos.clone().sub(tgt); while ((g[0] > MX || g[1] > MY) && adj < 80) { adj++; cam.position.copy(tgt).addScaledVector(dir0, 1 + adj * .03); cam.position.y = Math.max(.6, cam.position.y); cam.lookAt(tgt); if (d.roll) cam.rotateZ(d.roll); cam.updateMatrixWorld(); g = maxNdc(pts); } // pull the camera back (not the lens wider) until nobody is cropped
  log[i] = { i, shot: s.id, adj, fovAdd: +(1 + adj * .03).toFixed(3), mx: +g[0].toFixed(3), my: +g[1].toFixed(3) };
  return d;
}
window.checkAll = () => { for (let i = 0; i < window.TOTAL_FRAMES; i++) stage(i); return log; };
window.renderFrame = (i) => { const d = stage(i); sim.advance(i / FPS);
  for (const c of sim.cars) c.g.visible = Math.hypot(c.g.position.x - P.x, c.g.position.z - P.z) >= 70;
  const L = (window.__look ||= makeLook(r, sc, cam, W, H)); L.grade.fade.value = d.fade || 0; L.render(); return r.domElement.toDataURL('image/jpeg', .92); };
window.__ready = true;
