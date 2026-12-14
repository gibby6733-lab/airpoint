// Character-only animation lab: ONLY Rey on a flat neutral background, fixed cameras, ORIGINAL (v1) vs REPAIRED (v2) side by side.
// Query: clip=<id> fps=30 guide=0|1 (guide = thin measurement overlay: ground line + scrolling ticks; off by default)
// window.renderFrame(i) -> JPEG data URL; window.measureAll() -> metrics for every clip/version (foot slide, floating, pops, clipping)
import * as THREE from 'three';
import { makeRey } from './rig.js';
import { CLIPS, poseOf, applyPose, lowestY } from './charanim.js';
const q = new URLSearchParams(location.search), FPS = +q.get('fps') || 30, CLIP = q.get('clip') || 'walk', GUIDE = q.get('guide') === '1';
const PW = [260, 420, 260, 420], PH = 560, TH = 70, W = PW.reduce((a, b) => a + b, 0), H = PH + TH;
const out = document.getElementById('out'); out.width = W; out.height = H; const ctx = out.getContext('2d');
const gl = document.createElement('canvas'); const r = new THREE.WebGLRenderer({ canvas: gl, antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping;
const sc = new THREE.Scene(); sc.background = new THREE.Color('#8e949c');
sc.add(new THREE.HemisphereLight('#ffffff', '#6f757d', 1.2)); const key = new THREE.DirectionalLight('#fff4e6', 2.2); key.position.set(5, 11, 9); sc.add(key); const fill = new THREE.DirectionalLight('#cfe0ff', .8); fill.position.set(-7, 4, 6); sc.add(fill);
const rey = makeRey(); sc.add(rey.group); rey.group.rotation.order = 'XYZ';
const EXT = 10, CY = 3.9, D = 28, FOV = 2 * Math.atan(EXT / 2 / D) * 180 / Math.PI;
const cams = PW.map((w, i) => { const c = new THREE.PerspectiveCamera(FOV, w / PH, .5, 200); if (i % 2 === 0) { c.position.set(0, CY, D); c.lookAt(0, CY, 0); } else { c.position.set(-D, CY, 1.8); c.lookAt(0, CY, 1.8); } return c; });
const clipOf = (id) => CLIPS.find((c) => c.id === id);
const clip = clipOf(CLIP); window.TOTAL_FRAMES = Math.ceil(clip.dur * FPS);
// root travel (world z) = integral of the clip's ground speed v(t)
const travel = (ver, id, t, dt = 1 / 240) => { if (!clipOf(id).travel) return 0; let z = 0; for (let s = 0; s < t; s += dt) z += poseOf(ver, id, s).v * dt; return z; };
const travelCache = {}; const travelAt = (ver, id, t) => { const k = ver + id; if (!travelCache[k]) { const a = [0]; const n = Math.ceil(clipOf(id).dur * 240) + 2; for (let i = 1; i <= n; i++) a.push(a[i - 1] + (clipOf(id).travel ? poseOf(ver, id, (i - 1) / 240).v / 240 : 0)); travelCache[k] = a; } const a = travelCache[k], x = t * 240, i = Math.min(a.length - 2, Math.floor(x)); return a[i] + (a[i + 1] - a[i]) * (x - i); };
const lab = (t, x, y, sz = 22, col = '#fff', al = 'left') => { ctx.font = `bold ${sz}px Arial`; ctx.fillStyle = col; ctx.textAlign = al; ctx.fillText(t, x, y); };
function drawPanel(i, ver, t) {
  const p = poseOf(ver, CLIP, t), w = PW[i], x0 = PW.slice(0, i).reduce((a, b) => a + b, 0);
  const ap = applyPose(rey, p); r.setSize(w, PH, false); rey.group.updateMatrixWorld(true); r.render(sc, cams[i]); ctx.drawImage(gl, x0, TH);
  if (GUIDE) { // measurement overlay only: ground line (y=0) + ticks that scroll backwards at the clip's travel distance
    const c = cams[i], v = new THREE.Vector3(0, 0, 0).project(c), gy = TH + (1 - v.y) / 2 * PH; ctx.strokeStyle = 'rgba(255,255,0,.9)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x0, gy); ctx.lineTo(x0 + w, gy); ctx.stroke();
    if (i % 2 === 1) { const z = travelAt(ver, CLIP, t); for (let k = -12; k <= 12; k++) { const zz = k - ((z % 1) + 1) % 1 + 1.8 * 0, wp = new THREE.Vector3(0, 0, k - (((z % 1) + 1) % 1)).project(c); const px = x0 + (wp.x + 1) / 2 * w; ctx.beginPath(); ctx.moveTo(px, gy - 7); ctx.lineTo(px, gy + 7); ctx.stroke(); } }
  }
  return ap;
}
window.renderFrame = (f) => {
  const t = Math.min(f / FPS, clip.dur); ctx.fillStyle = '#20242a'; ctx.fillRect(0, 0, W, H);
  drawPanel(0, 1, t); drawPanel(1, 1, t); drawPanel(2, 2, t); drawPanel(3, 2, t);
  ctx.fillStyle = '#20242a'; ctx.fillRect(0, 0, W, TH); lab(`${clip.name.toUpperCase()}`, 14, 30, 24); lab(`t = ${t.toFixed(2)} s   frame ${f}`, 14, 56, 16, '#9fb0c4');
  lab('ORIGINAL (as shipped)', PW[0] + PW[1] / 2, 30, 22, '#ff9d8a', 'center'); lab('front | side', PW[0] + PW[1] / 2, 56, 15, '#c9a29b', 'center');
  lab('REPAIRED', PW[0] + PW[1] + PW[2] + PW[3] / 2 - 120, 30, 22, '#8ae3a0', 'center'); lab('front | side', PW[0] + PW[1] + PW[2] + PW[3] / 2 - 120, 56, 15, '#9fc9aa', 'center');
  ctx.strokeStyle = '#000'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(PW[0] + PW[1], TH); ctx.lineTo(PW[0] + PW[1], H); ctx.stroke();
  return out.toDataURL('image/jpeg', .93);
};

// ===================== metrics =====================
const ANG = ['aLx', 'aLz', 'aRx', 'aRz', 'lLx', 'lLz', 'lRx', 'lRz', 'rx', 'ry', 'rz', 'hx', 'hy', 'hz'], POS = ['y', 'px', 'pz'];
const partBoxes = () => { const p = rey.parts; return { armL: [p.armL, [-.52, -.9, 0], [.49, 1, .49]], armR: [p.armR, [.52, -.9, 0], [.49, 1, .49]], legL: [p.legL, [0, -1, 0], [.49, 1, .49]], legR: [p.legR, [0, -1, 0], [.49, 1, .49]], torso: [p.torso, [0, 0, 0], [1, 1, .5]], head: [p.head, [0, 0, 0], [.6, .6, .6]] }; };
const PAIRS = [['armL', 'torso'], ['armR', 'torso'], ['legL', 'legR'], ['armL', 'legL'], ['armR', 'legR'], ['armL', 'armR'], ['head', 'torso'], ['armL', 'head'], ['armR', 'head']];
function clipDepth(B, a, b) { // deepest sample point of box a inside box b (units); samples on a 3x3x3 grid
  const [oa, ca, ha] = B[a], [ob, cb, hb] = B[b]; const inv = ob.matrixWorld.clone().invert(); let worst = 0; const v = new THREE.Vector3();
  for (let ix = -1; ix <= 1; ix++) for (let iy = -1; iy <= 1; iy++) for (let iz = -1; iz <= 1; iz++) {
    v.set(ca[0] + ix * ha[0], ca[1] + iy * ha[1], ca[2] + iz * ha[2]).applyMatrix4(oa.matrixWorld).applyMatrix4(inv);
    const d = Math.min(hb[0] - Math.abs(v.x - cb[0]), hb[1] - Math.abs(v.y - cb[1]), hb[2] - Math.abs(v.z - cb[2])); if (d > 0) worst = Math.max(worst, d); }
  return worst; }
const EXPECT_AIR = { 1: { jump: (t) => t > .3 && t < 1.3 }, 2: { jump: (t) => t > .45 && t < 1.23 } };
const FLOOR_SKIP = { sitstand: true, fall: true }; // seated on an implied seat: not floor-referenced
window.measure = (id, ver, fps = 60) => {
  const cl = clipOf(id), n = Math.ceil(cl.dur * fps), dt = 1 / fps, rows = []; let z = 0; const prev = { L: null, R: null }, runC = { L: 0, R: 0 }, series = {}; ANG.concat(POS).forEach((k) => (series[k] = []));
  const slideLog = [], floatLog = [], penLog = [], clipLog = {}, popLog = [], zs = [];
  for (let i = 0; i <= n; i++) {
    const t = Math.min(i * dt, cl.dur), p = poseOf(ver, id, t), ap = applyPose(rey, p); rey.group.updateMatrixWorld(true); z += i ? (cl.travel ? p.v * dt : 0) : 0;
    const feet = ['legL', 'legR'].map((k) => { const leg = rey.parts[k], bot = leg.localToWorld(new THREE.Vector3(0, -2, 0)); const bb = new THREE.Box3().setFromObject(leg, true); return { x: bot.x, z: bot.z + z, h: bb.min.y }; });
    const low = lowestY(ap, id === 'fall') + ap.y; if (id === 'fall') floatLog.push([i, +low.toFixed(3)]); const grounded = !(EXPECT_AIR[ver][id] && EXPECT_AIR[ver][id](t)) && !(p.air > .02) && !FLOOR_SKIP[id];
    if (grounded && id !== 'fall') { floatLog.push([i, +feet.reduce((m, f) => Math.min(m, f.h), 9).toFixed(3)]); }
    if (low < -.03) penLog.push([i, +low.toFixed(3)]);
    ['L', 'R'].forEach((s, k) => { const f = feet[k], pr = prev[s]; const des = ver === 2 ? (s === 'L' ? p.stL : p.stR) : true; if (pr && f.h < .05 && pr.h < .05 && grounded && des) { runC[s]++; const sp = Math.hypot(f.x - pr.x, f.z - pr.z) / dt; slideLog.push([i, +sp.toFixed(2), s, runC[s]]); } else runC[s] = 0; prev[s] = f; });
    ANG.forEach((k) => series[k].push(ap[k])); POS.forEach((k) => series[k].push(ap[k]));
    const B = partBoxes(); for (const [a, b] of PAIRS) { const d = clipDepth(B, a, b) + clipDepth(B, b, a) * 0; if (d > .1) (clipLog[a + '/' + b] ||= []).push([i, +d.toFixed(2)]); }
  }
  const lim = { ang: .75, pos: .9 }; /* x.35 below: 0.26 rad / 0.31 u second difference per frame at 60 fps */ ANG.concat(POS).forEach((k) => { const s = series[k], lm = ANG.includes(k) ? lim.ang : lim.pos; for (let i = 1; i < s.length - 1; i++) { const d2 = Math.abs(s[i + 1] - 2 * s[i] + s[i - 1]) * (60 / fps) ** 2 * (fps / 60) ** 0; if (d2 > lm * (60 / fps) ** 0 * .35) popLog.push([i, k, +d2.toFixed(2)]); } });
  const ENTRY_SKIP = { stop: 1 }; const p0 = poseOf(ver, id, 0), nz = poseOf(2, 'idle', 0); const entry = Math.max(...ANG.map((k) => Math.abs((p0[k] || 0) - (nz[k] || 0))));
  // contact slide: only count feet that are really on the ground
  const sl = slideLog.filter((x) => x[3] > 3).map((x) => x[1]); /* settled contact only: first 3 frames after touchdown are the foot landing */ const slideMax = sl.length ? Math.max(...sl) : 0, slideMean = sl.length ? sl.reduce((a, b) => a + b, 0) / sl.length : 0, slideBad = slideLog.filter((x) => x[3] > 3 && x[1] > .6).length;
  const fl = floatLog.map((x) => x[1]); const floatMax = fl.length ? Math.max(...fl) : 0, floatBad = floatLog.filter((x) => x[1] > .12).length;
  const pen = penLog.length ? Math.min(...penLog.map((x) => x[1])) : 0;
  const jitter = (() => { let bad = 0; for (const k of ANG) { const s = series[k]; let run = 0; for (let i = 2; i < s.length; i++) { const a = s[i] - s[i - 1], b = s[i - 1] - s[i - 2]; if (a * b < 0 && Math.abs(a) > .03 && Math.abs(b) > .03) run++; else run = 0; if (run === 4) bad++; } } return bad; })();
  const clipBad = Object.fromEntries(Object.entries(clipLog).map(([k, v]) => [k, { frames: v.length, maxDepth: Math.max(...v.map((x) => x[1])), first: v[0][0] }]));
  return { id, ver, fps, frames: n + 1, travelDist: +z.toFixed(2), slide: { max: +slideMax.toFixed(2), mean: +slideMean.toFixed(2), badFrames: slideBad, contactFrames: sl.length, worst: slideLog.filter((x) => x[3] > 3).sort((a, b) => b[1] - a[1]).slice(0, 5) }, floating: { max: +floatMax.toFixed(3), badFrames: floatBad }, penetration: { min: pen, frames: penLog.length }, pops: { count: popLog.length, worst: popLog.sort((a, b) => b[2] - a[2]).slice(0, 5) }, entryPop: ENTRY_SKIP[id] ? 0 : +entry.toFixed(2), jitter, clipping: clipBad };
};
window.__clipDepth = (a, b) => { rey.group.updateMatrixWorld(true); return clipDepth(partBoxes(), a, b); };
window.__rey = rey;
window.measureAll = (fps = 60) => CLIPS.flatMap((c) => [1, 2].map((v) => window.measure(c.id, v, fps)));
window.__ready = true;
