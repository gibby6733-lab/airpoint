// Character-animation library for the R6 rig (Rey + civilians). Pure functions: clip(t) -> pose.
// V1 = the animation as shipped in story_ep4.js (kept verbatim as the "original" baseline for before/after tests).
// V2 = repaired version: gait driven by foot-planting (no skating), ground lock, anticipation/follow-through, step-turn, etc.
// A pose is { aLx,aLz,aRx,aRz,lLx,lLz,lRx,lRz, y,px,pz, rx,ry,rz, sy, hx,hy,hz, expr, blink, lock, air, v }.
import * as THREE from 'three';
const TAU = Math.PI * 2, PI = Math.PI;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const sm = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const lerp = (a, b, t) => a + (b - a) * t;
const sm2 = (a, b, x) => sm((x - a) / (b - a));
const spring = (x, w = 9, z = .45) => 1 - Math.exp(-z * w * x) * Math.cos(w * Math.sqrt(1 - z * z) * x); // damped overshoot 0->1
export const L = 2; // leg length (hip pivot height)

export const base = () => ({ aLx: 0, aLz: -.1, aRx: 0, aRz: .1, lLx: 0, lLz: -.03, lRx: 0, lRz: .03, y: 0, px: 0, pz: 0, rx: 0, ry: 0, rz: 0, sy: 1, hx: 0, hy: 0, hz: 0, expr: 'smile', blink: false, lock: 'feet', air: 0, v: 0, stL: true, stR: true, lockLeg: undefined });
const P = (o) => Object.assign(base(), o);

// ---------- ground lock: lowest point of the feet (or whole body) is placed exactly on y = air ----------
const _E = new THREE.Euler(), _M = new THREE.Matrix4(), _R = new THREE.Matrix4(), _S = new THREE.Matrix4(), _v = new THREE.Vector3();
const BOXES = (p, all, only) => { // [pivot, rot(x,z), center-in-pivot-frame, half-size]
  const b = [[[-.5, 2, 0], [p.lLx, p.lLz], [0, -1, 0], [.49, 1, .49]], [[.5, 2, 0], [p.lRx, p.lRz], [0, -1, 0], [.49, 1, .49]]];
  if (all) b.push([[-.98, 3.9, 0], [p.aLx, p.aLz], [-.52, -.9, 0], [.49, 1, .49]], [[.98, 3.9, 0], [p.aRx, p.aRz], [.52, -.9, 0], [.49, 1, .49]], [[0, 3, 0], [0, 0], [0, 0, 0], [1, 1, .5]], [[0, 4.1, 0], [p.hx, p.hz], [0, .55, 0], [.6, .6, .6]]);
  return only === 'L' ? [b[0]] : only === 'R' ? [b[1]] : b;
};
export function rootMatrix(p) { _E.set(p.rx, p.ry, p.rz, 'XYZ'); _R.makeRotationFromEuler(_E); _S.makeScale(1, p.sy, 1); return _R.clone().multiply(_S); }
export function lowestY(p, all = false, only) {
  const RM = rootMatrix(p); let mn = 1e9;
  for (const [pv, [rx, rz], c, h] of BOXES(p, all, only)) {
    _E.set(rx || 0, 0, rz || 0, 'XYZ'); _M.makeRotationFromEuler(_E);
    for (let i = 0; i < 8; i++) {
      _v.set(c[0] + (i & 1 ? h[0] : -h[0]), c[1] + (i & 2 ? h[1] : -h[1]), c[2] + (i & 4 ? h[2] : -h[2])).applyMatrix4(_M).add(new THREE.Vector3(...pv)).applyMatrix4(RM);
      mn = Math.min(mn, _v.y);
    }
  }
  return mn;
}
function lock(p) { if (p.lock === 'none') return p; const lo = lowestY({ ...p, y: 0 }, p.lock === 'all'); p.y = p.air - lo; return p; }

// ---------- gait ----------
// Each leg alternates stance (foot travels back at constant speed => never slips on the ground) and swing (Hermite arc that leaves the
// ground moving at the stance speed, clears the other leg, and lands moving at the next stance speed => no skate at toe-off/heel-strike).
// Stride length S is fixed per step (changes only between steps), so speed ramps stay slip-free. Ground speed v(t) = backward speed of the stance foot.
const herm = (x, p0, m0, p1, m1, h) => { const x2 = x * x, x3 = x2 * x; return (2 * x3 - 3 * x2 + 1) * p0 + (x3 - 2 * x2 + x) * h * m0 + (-2 * x3 + 3 * x2) * p1 + (x3 - x2) * h * m1; };
const _tab = new WeakMap();
function phTab(K) { let T = _tab.get(K); if (!T) { const dt = 1 / 240, n = Math.ceil(12 / dt), ph = new Float64Array(n + 1); for (let i = 1; i <= n; i++) ph[i] = ph[i - 1] + K.f((i - .5) * dt) * dt; T = { dt, ph }; _tab.set(K, T); } return T; }
const phaseAt = (K, t) => { const { dt, ph } = phTab(K), x = Math.max(0, t) / dt, i = Math.min(ph.length - 2, Math.floor(x)); return ph[i] + (ph[i + 1] - ph[i]) * (x - i); };
const timeAtPhase = (K, p) => { const { dt, ph } = phTab(K); if (p <= 0) return 0; let lo = 0, hi = ph.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ph[m] < p) lo = m; else hi = m; } return hi * dt; };
const stepS = (K, g) => L * Math.sin(K.A * K.amp(timeAtPhase(K, g)));   // stride half-length of the stance window that began at global phase g
function legF(K, ph, off) { // -> { f, S, stance, v-factor }
  const x = ph + off, k = Math.floor(x), u = x - k, S0 = stepS(K, k - off), S1 = stepS(K, k + 1 - off), d = K.duty;
  if (u < d) return { f: S0 - 2 * S0 * (u / d), S: S0, stance: true };
  const s = (u - d) / (1 - d), m0 = -2 * S0 * (1 - d) / d, m1 = -2 * S1 * (1 - d) / d, hi = K.hi * Math.max(S0, S1);
  return { f: s < .5 ? herm(s / .5, -S0, m0, hi, 3.4 * (S0 + S1) / 2, .5) : herm((s - .5) / .5, hi, 3.4 * (S0 + S1) / 2, S1, m1, .5), S: S0, stance: false };
}
const thetaOf = (f) => -Math.asin(clamp(f / L, -.97, .97)); // forward foot -> negative x rotation

// world position of a foot's bottom centre (root at origin, ground-locked) for pose p
const _fp = new THREE.Vector3();
function footWorld(p, leg) {
  const lo = lowestY({ ...p, y: 0 }, false, p.lockLeg), y = p.air - lo, RM = rootMatrix(p);
  _E.set(leg === 'L' ? p.lLx : p.lRx, 0, leg === 'L' ? p.lLz : p.lRz, 'XYZ'); _M.makeRotationFromEuler(_E);
  _fp.set(0, -2, 0).applyMatrix4(_M).add(new THREE.Vector3(leg === 'L' ? -.5 : .5, 2, 0)).applyMatrix4(RM); _fp.y += y; return _fp.clone();
}
// generic gait pose. K: {A,duty,hi,arm,armOut,lean,sway,twist,H(flight hop),f(t) cycles/s,amp(t) 0..1}
function gaitCore(t, K, extra) {
  const ph = phaseAt(K, t), l1 = legF(K, ph, 0), l2 = legF(K, ph, .5), th1 = thetaOf(l1.f), th2 = thetaOf(l2.f), amp = K.amp(t);
  const sw1 = Math.sin(TAU * ph), c = Math.cos(TAU * ph);
  const u1 = ph - Math.floor(ph), o = { lLx: th1, lRx: th2, aLx: -K.arm * amp * th2, aRx: -K.arm * amp * th1, aLz: -.1 - K.armOut * amp, aRz: .1 + K.armOut * amp };
  let air = 0; if (K.duty < .5) { const fl = (u) => (u >= K.duty && u < .5) ? (u - K.duty) / (.5 - K.duty) : -1, s1 = fl(u1), s2 = fl(((u1 + .5) % 1)), s = s1 >= 0 ? s1 : s2; if (s >= 0) air = Math.min(K.H, 196.2 * ((.5 - K.duty) / K.f(t)) ** 2 / 8) * amp * 4 * s * (1 - s); }
  const stL = l1.stance && air === 0, stR = l2.stance && air === 0;
  let yFixed; if (K.duty < .5 && !stL && !stR && !extra._noFlight) { // flight: blend the root height from the take-off foot's lock to the landing foot's lock (no pop), plus the hop
    const n = Math.floor(ph), inA = u1 >= K.duty && u1 < .5, g0 = n + (inA ? K.duty : .5 + K.duty), g1 = n + (inA ? .5 : 1), t0 = timeAtPhase(K, g0) - 1e-4, t1 = timeAtPhase(K, g1) + 1e-4;
    const yAt = (tt) => { const q = gaitCore(tt, K, { ...extra, _noFlight: true }); return q.air - lowestY({ ...q, y: 0 }, false, q.lockLeg); };
    const w = clamp((t - t0) / Math.max(1e-6, t1 - t0), 0, 1); yFixed = lerp(yAt(t0), yAt(t1), sm(w)) + air; }
  Object.assign(o, { yFixed, stL, stR, lockLeg: stL ? 'L' : stR ? 'R' : undefined, rx: K.lean * amp, ry: K.twist * amp * sw1, rz: K.sway * amp * c, hy: -K.twist * amp * sw1 * .8, hx: -K.lean * amp * .6 + .03 * amp * Math.cos(TAU * ph * 2), hz: -K.sway * amp * c * .8, air });
  return P(Object.assign(o, extra));
}
function stanceSpeed(t, K, extra) { // exact ground speed if a foot is planted at t, else null
  const p = gaitCore(t, K, extra), leg = p.stL ? 'L' : p.stR ? 'R' : null; if (!leg) return null;
  const dt = 1 / 480, a = gaitCore(Math.max(0, t - dt), K, extra), bq = gaitCore(t + dt, K, extra); a.lockLeg = bq.lockLeg = p.lockLeg; a.air = bq.air = p.air;
  return Math.max(0, -(footWorld(bq, leg).z - footWorld(a, leg).z) / (t - dt >= 0 ? 2 * dt : dt + dt));
}
function gaitPose(t, K, extra = {}) {
  const p = gaitCore(t, K, extra); let v = stanceSpeed(t, K, extra);
  { // pelvis twist/sway pivot about the planted foot (no lateral foot slide); cross-fade between feet around hand-over so the body never snaps sideways
    if (K.noComp) { p.px = 0; } else {
    const ph = phaseAt(K, t), wOf = (u0, d) => { const x = ((u0 + .2) % 1 + 1) % 1 - .2; return sm2(-.04, 0, x) * (1 - sm2(d, d + .04, x)); };
    const wL = wOf(ph, K.duty), wR = wOf(ph + .5, K.duty);
    p.px = (wL > .001 ? wL * (-.5 - footWorld({ ...p, lockLeg: 'L' }, 'L').x) : 0) + (wR > .001 ? wR * (.5 - footWorld({ ...p, lockLeg: 'R' }, 'R').x) : 0); } }
  if (v === null) { // flight: keep the body speed continuous between the last and next planted foot
    let vb = null, va = null, tb = 0, ta = 0; for (let k = 1; k <= 40 && vb === null; k++) { tb = t - k * .005; if (tb < 0) { vb = 0; break; } vb = stanceSpeed(tb, K, extra); }
    for (let k = 1; k <= 40 && va === null; k++) { ta = t + k * .005; va = stanceSpeed(ta, K, extra); }
    v = vb === null ? (va ?? 0) : va === null ? vb : lerp(vb, va, (t - tb) / Math.max(1e-6, ta - tb));
  }
  p.v = v; return p;
}
const WALK = { A: .5, duty: .5, hi: .8, arm: .9, armOut: .0, lean: .05, sway: .015, twist: .045, H: 0, noComp: true, f: () => 1.1, amp: () => 1 };

// ======================================================================================================
// V1  ORIGINAL (verbatim formulas from story_ep4.js stage())
// ======================================================================================================
const v1micro = (t, o = {}) => { const gt = t; return Object.assign(P({ hz: Math.sin(gt * 1.7) * .05, hx: Math.sin(gt * 1.3) * .03, aLz: -.1 - Math.sin(gt * 2.4) * .03, aRz: .1 + Math.sin(gt * 2.4) * .03 }), o); };
const v1walk = (t, run, v) => { const ph = t * 8 * (run ? 13 / 8 : 1), sw = Math.sin(ph), a = run ? .95 : .5; return v1micro(t, { lLx: -sw * a, lRx: sw * a, aLx: sw * a * .9, aRx: -sw * a * .9, y: Math.abs(Math.cos(ph)) * (run ? .2 : .09), rx: run ? .2 : 0, lock: 'none', v }); };
export const V1 = {
  idle: (t) => v1micro(t, { lock: 'none' }),
  walk: (t) => v1walk(t, false, 1.2),
  walkTrack: (t) => v1walk(t, false, 7.1),
  run: (t) => v1walk(t, true, 9),
  sprint: (t) => v1walk(t, true, 9),
  jump: (t) => { const j = clamp((t - .3) / 1.0, 0, 1); return v1micro(t, { y: 4 * j * (1 - j) * 1.3, lLx: -.5 * Math.sin(j * PI), lRx: .3 * Math.sin(j * PI), lock: 'none' }); },
  turn: (t) => { const k = sm2(.5, .75, t); return v1micro(t, { ry: PI * k, lock: 'none' }); }, // turnK: 180 deg in 0.25 s about the root
  stop: (t) => (t < 1.0 ? v1walk(t, true, 9) : v1micro(t, { lock: 'none' })), // anim flag simply switched off
  sitstand: (t) => v1micro(t, { lock: 'none' }), // no sit/stand exists in the original rig
  fall: (t) => { const f = sm2(.4, 1.2, t); return v1micro(t, { rx: f * 1.45, y: f * .9, aLx: -f * 1.2, aRx: -f * 1.2, lock: 'none' }); },
  wave: (t) => v1micro(t, { aRz: 2.5 + Math.sin(t * 9) * .3, lock: 'none' }),
  gestures: (t) => { const k = t < 1 ? 0 : t < 2 ? 1 : t < 3 ? 2 : 3; return k === 0 ? v1micro(t, { lock: 'none' }) : k === 1 ? v1micro(t, { aLz: -.1 - 2.3, aRz: .1 + 2.3, lock: 'none' }) : k === 2 ? v1micro(t, { aLz: -.1 - .45, aRz: .1 + .45, aLx: -.3, aRx: -.3, lock: 'none' }) : v1micro(t, { aLz: -.9 + Math.sin(t * 14) * .2, aRz: .9 - Math.sin(t * 14) * .2, aLx: -.5, aRx: -.5, lock: 'none' }); },
  head: (t) => { const k = t < 1 ? 0 : t < 2 ? 1 : t < 3 ? 2 : 3; return v1micro(t, { lock: 'none', hy: k === 1 ? .7 : k === 2 ? -.7 : 0, hx: k === 3 ? .5 : 0 }); }, // set per script, no easing in the original
  expressions: (t) => v1micro(t, { lock: 'none', expr: EXPR_ORDER[Math.floor(t / 1.0) % EXPR_ORDER.length] }),
};
export const EXPR_ORDER = ['smile', 'laugh', 'surprised', 'smug', 'sad', 'frown', 'cry', 'worried', 'wide', 'sleep'];

// ======================================================================================================
// V2  REPAIRED
// ======================================================================================================
const breathe = (t) => 1 + .012 * Math.sin(TAU * t / 2.8);
const idleBase = (t) => ({ sy: breathe(t), rz: .012 * Math.sin(TAU * t / 5.6), hz: .04 * Math.sin(TAU * t / 3.7), hy: .22 * Math.sin(TAU * t / 6.3) * sm(t / .8), hx: .03 * Math.sin(TAU * t / 4.1), aLx: .04 * Math.sin(TAU * t / 2.8 - .6), aRx: -.04 * Math.sin(TAU * t / 2.8 - .6), aLz: -.1 - .015 * Math.sin(TAU * t / 2.8 - .6), aRz: .1 + .015 * Math.sin(TAU * t / 2.8 - .6), blink: ((t + .9) % 3.1) < .12 });
const walkK = (over = {}) => Object.assign({}, WALK, over);
const ramp = (t, t0, t1) => sm2(t0, t1, t);

export const V2 = {
  idle: (t) => P({ ...idleBase(t), lock: 'feet' }),
  walk: (t) => gaitPose(t, walkK({ amp: (s) => ramp(s, 0, 1.0) * (1 - ramp(s, 2.9, 3.8)), f: (s) => 1.0 }), { expr: 'smile', blink: ((t + .9) % 3.1) < .12 }),
  walkTrack: (t) => V2.walk(t),
  run: (t) => gaitPose(t, { A: .66, duty: .32, hi: .8, arm: 1.15, armOut: .06, lean: .1, sway: .035, twist: .1, H: .3, f: (s) => lerp(.9, 1.85, ramp(s, 0, .8)), amp: (s) => ramp(s, 0, .8) * (1 - ramp(s, 3.0, 3.6)) }, { expr: 'smile', blink: ((t + .9) % 3.1) < .12 }),
  sprint: (t) => gaitPose(t, { A: .6, duty: .26, hi: .8, arm: 1.3, armOut: .1, lean: .17, sway: .04, twist: .12, H: .4, f: (s) => lerp(1.1, 2.6, ramp(s, 0, .9)), amp: (s) => ramp(s, 0, .9) * (1 - ramp(s, 3.0, 3.6)) }, { expr: 'smile' }),
  // run -> hard stop: stride shortens, body leans back, springs upright (follow-through)
  stop: (t) => {
    const tr = clamp(t / 1.2, 0, 1), amp = (s) => (1 - ramp(s, .2, 1.1)), p = gaitPose(t, { A: .8, duty: .4, hi: .8, arm: 1.1, armOut: .06, lean: .0, sway: .03, twist: .08, H: .22, f: (s) => lerp(1.5, .7, ramp(s, 0, 1.1)), amp }, { expr: 'smile' });
    p.rx = .2 * (1 - ramp(t, .1, .6)) - .09 * Math.sin(PI * ramp(t, .4, 1.5)) * (t < 1.5 ? 1 : 0); p.air *= 1; if (t > 1.1) { const k = ramp(t, 1.1, 1.6); const idle = idleBase(t); for (const key of ['aLx', 'aRx', 'aLz', 'aRz', 'sy', 'hx', 'hy', 'hz', 'rz']) p[key] = lerp(p[key], idle[key], k); p.rx = lerp(p.rx, 0, k); }
    return p; },
  jump: (t) => {
    const T0 = .45, T = .78, H = 2.3, tl = T0 + T; let p = P({ ...idleBase(t), lock: 'none' });
    if (t < T0) { const k = sm(t / T0), a = k * (1 - ramp(t, T0 - .06, T0)); p.sy = 1 - .15 * a; p.aLx = p.aRx = lerp(0, .95, k); p.rx = .12 * k; p.hx = -.1 * k; p.y = -(1 - p.sy) * 2 * .0; p.lock = 'feet'; if (t > T0 - .06) { const u = (t - (T0 - .06)) / .06; p.sy = lerp(p.sy, 1.04, u); p.aLx = p.aRx = lerp(p.aLx, -.8, u); } }
    else if (t < tl) { const s = (t - T0) / T, h = 4 * s * (1 - s) * H; p.y = h; p.sy = 1 + .05 * Math.sin(PI * clamp(s * 1.4, 0, 1)) * (s < .72 ? 1 : 0); const up = sm(s / .35), down = sm((s - .55) / .4); p.aLx = p.aRx = lerp(-.8, -2.6, up) * (1 - down) + 0 * down + down * -.35; p.aLz = -.1 - .5 * up * (1 - down); p.aRz = .1 + .5 * up * (1 - down); p.lLx = -.3 * Math.sin(PI * s) * (1 - down); p.lRx = -.55 * Math.sin(PI * s) * (1 - down); p.rx = .06 * (1 - s) * 2 * 0 + .1 * (1 - up) * (1 - s); p.hx = -.12 * Math.sin(PI * s); p.expr = 'laugh'; }
    else { const k = t - tl, d = spring(k / .55, 7, .55); p.sy = 1 - .17 * (1 - d) * 1 * Math.exp(-k * 3) * 1 - .0 * d; p.sy = 1 - .17 * Math.exp(-k * 4.2) * Math.cos(k * 7) * (k < .8 ? 1 : 0) + .0; p.aLx = p.aRx = lerp(-.35, 0, sm(k / .5)) + .2 * Math.exp(-k * 5) * Math.sin(k * 10); p.hx = .1 * Math.exp(-k * 5) * Math.cos(k * 8); p.rx = .06 * Math.exp(-k * 5); p.lock = 'feet'; p.expr = k < .7 ? 'laugh' : 'smile'; }
    return p; },
  // step-turn: head leads, body pivots on one planted foot while the other lifts clear, then swaps feet (no skating on the spot)
  turn: (t) => {
    const T = 1.2, tt = clamp((t - .3) / T, 0, 1), idle = idleBase(t), half = tt < .5, k = half ? tt * 2 : (tt - .5) * 2, e = sm2(.18, .82, k), ry = tt >= 1 ? PI : (half ? 0 : PI / 2) + PI / 2 * e;
    const head = PI * sm(clamp((t - .12) / (T * .8), 0, 1)), hOff = clamp(head - ry, -.9, .9);
    const rotFoot = (a, x) => [x * Math.cos(a), -x * Math.sin(a)]; // Ry(a)*(x,0,0) -> (x cos a, 0, -x sin a)
    let px, pz; // keep the pivot foot's world position fixed
    if (tt < .5) { const [qx, qz] = rotFoot(ry, .5); px = .5 - qx; pz = -qz; }
    else { const [r1x, r1z] = rotFoot(PI / 2, .5), [l1x, l1z] = rotFoot(PI / 2, -.5), Lx = (.5 - r1x) + l1x, Lz = -r1z + l1z, [qx, qz] = rotFoot(ry, -.5); px = Lx - qx; pz = Lz - qz; }
    const lift = (tt > 0 && tt < 1) ? sm2(0, .16, k) * (1 - sm2(.84, 1, k)) : 0, o = { ...idle, ry, px, pz, hy: hOff * .9, rx: .02 * Math.sin(PI * tt), rz: (half ? -1 : 1) * .02 * lift, expr: tt > 0 ? 'surprised' : 'smile', lock: 'none' };
    // free leg lifts forward (rigid legs => foot clears the ground by swinging up) and the pivot leg stays planted
    if (half) { o.lLx = -.6 * lift; o.stL = false; o.stR = true; o.lockLeg = 'R'; } else { o.lRx = -.6 * lift; o.stR = false; o.stL = true; o.lockLeg = 'L'; }
    o.aLx = idle.aLx + .3 * lift * (half ? 1 : -1); o.aRx = idle.aRx - .3 * lift * (half ? 1 : -1); o.lock = 'feet'; return P(o); },
  sitstand: (t) => {
    // idle -> lean forward (anticipation) -> legs lift forward -> hips lower onto an (implied) seat -> hold -> push up with arms -> legs lower -> idle
    const idle = idleBase(t), legs = ramp(t, .45, 1.05) * (1 - ramp(t, 3.0, 3.5)), drop = ramp(t, .8, 1.5) * (1 - ramp(t, 2.6, 3.1));
    const lean = Math.sin(PI * ramp(t, .3, 1.0)) * .2 + Math.sin(PI * ramp(t, 2.4, 3.0)) * .26, th = 1.42 * legs;
    const lo = lowestY({ ...base(), lLx: -th, lRx: -th, rx: lean, y: 0 }), dropY = Math.min(1.0 * drop, Math.max(0, lo - .02)); // hips never lower than the (lifted) feet allow => no floor penetration
    const push = Math.sin(PI * ramp(t, 2.5, 3.1));
    return P({ ...idle, y: -dropY, lLx: -th, lRx: -th, lLz: -.03 - .03 * legs, lRz: .03 + .03 * legs, aLx: -.55 * legs + idle.aLx * (1 - legs) - .6 * push, aRx: -.55 * legs + idle.aRx * (1 - legs) - .6 * push, rx: lean, hx: -lean * .8 + .02, lock: 'none', stL: false, stR: false, expr: 'smile' }); },
  fall: (t) => {
    // trip: stumble forward (arms flail), tip, brace with hands, impact squash, settle
    const f = sm2(.3, 1.0, t), imp = Math.exp(-(t - 1.0) * 9) * Math.sin((t - 1.0) * 28) * (t > 1.0 ? 1 : 0), idle = idleBase(t);
    const rx = 1.45 * Math.pow(f, 1.6) + .035 * imp, arms = -2.5 * sm2(.5, 1.0, t) + 1.0 * Math.sin(PI * sm2(.2, .6, t)) * (t < .7 ? 1 : 0);
    return P({ ...idle, rx, aLx: arms, aRx: arms, aLz: -.1 - .3 * f, aRz: .1 + .3 * f, lLx: .5 * f, lRx: .9 * f, hx: -.3 * f + .05 * imp, stL: false, stR: false, lock: 'all', expr: t < .3 ? 'smile' : t < 1.0 ? 'surprised' : 'sad', sy: 1 }); },
  wave: (t) => {
    const idle = idleBase(t), up = spring(clamp((t - .35) / .55, 0, 1), 8, .5), down = sm2(2.8, 3.4, t), k = up * (1 - down), wv = k * .32 * Math.sin(TAU * 2.6 * Math.max(0, t - .7)) * ramp(t, .7, 1.0);
    return P({ ...idle, aRz: .1 + .35 * k + wv, aRx: -2.5 * k - .1 * k * Math.sin(TAU * 2.6 * Math.max(0, t - .7)) * ramp(t, .7, 1), hz: -.14 * k, hy: .2 * k, rz: idle.rz - .03 * k, aLz: idle.aLz - .06 * k, expr: t > .5 && t < 3.0 ? 'laugh' : 'smile', lock: 'feet' }); },
  gestures: (t) => {
    // 0-1 cheer (arms up, bounce), 1-2 shrug, 2-3 panic hands, 3-4 settle
    const idle = idleBase(t), ch = spring(clamp(t / .5, 0, 1), 9, .5) * (1 - sm2(.75, 1.05, t)), sh = sm2(1.05, 1.45, t) * (1 - sm2(1.8, 2.1, t)), pn = sm2(2.1, 2.3, t) * (1 - sm2(3.0, 3.4, t));
    const wob = Math.sin(TAU * 4.5 * Math.max(0, t - 2.2)) * pn;
    return P({ ...idle, aLz: -.1 - .55 * ch - .5 * sh - .8 * pn + .18 * wob, aRz: .1 + .55 * ch + .5 * sh + .8 * pn - .18 * wob, aLx: -2.55 * ch - .3 * sh - .55 * pn, aRx: -2.55 * ch - .3 * sh - .55 * pn, sy: idle.sy + .02 * Math.sin(PI * clamp(t / .5, 0, 1)) - .0, hz: .16 * sh, hy: .1 * sh, y: .0, hx: -.15 * ch - .12 * pn, rz: .02 * wob, expr: ch > .1 ? 'laugh' : sh > .1 ? 'smug' : pn > .1 ? 'worried' : 'smile', lock: 'feet' }); },
  head: (t) => {
    // look left (0.4-1.4), look right (1.4-2.4), nod yes (2.4-3.2), shake no (3.2-4.0) — eased with overshoot, body follows slightly
    const idle = idleBase(t), l = spring(clamp((t - .4) / .5, 0, 1), 9, .55) * (1 - ramp(t, 1.0, 1.35)), r = spring(clamp((t - 1.4) / .5, 0, 1), 9, .55) * (1 - ramp(t, 2.0, 2.35));
    const nod = Math.sin(TAU * 2.2 * Math.max(0, t - 2.4)) * Math.sin(PI * clamp((t - 2.4) / .8, 0, 1)) * .32, sh = Math.sin(TAU * 2.4 * Math.max(0, t - 3.2)) * Math.sin(PI * clamp((t - 3.2) / .8, 0, 1)) * .5;
    const hy = .75 * l - .75 * r + sh; return P({ ...idle, hy, hx: nod + idle.hx, ry: hy * .12, rz: idle.rz, lock: 'feet' }); },
  expressions: (t) => { const i = Math.floor(t / 1.0), idx = i % EXPR_ORDER.length, f = t - i, idle = idleBase(t); return P({ ...idle, expr: EXPR_ORDER[idx], blink: f < .1 || idle.blink, hz: idle.hz + (f < .1 ? .05 : 0), lock: 'feet' }); },
};

export const CLIPS = [
  { id: 'idle', name: 'Idle', dur: 4.0 }, { id: 'walk', name: 'Walk', dur: 4.0, travel: true }, { id: 'walkTrack', name: 'Walk (hero speed)', dur: 3.0, travel: true },
  { id: 'run', name: 'Run', dur: 4.0, travel: true }, { id: 'sprint', name: 'Sprint', dur: 4.0, travel: true }, { id: 'jump', name: 'Jump + land', dur: 2.6 },
  { id: 'turn', name: 'Turn 180', dur: 2.2 }, { id: 'stop', name: 'Run -> stop', dur: 2.6, travel: true }, { id: 'sitstand', name: 'Sit / stand', dur: 4.2 },
  { id: 'fall', name: 'Fall', dur: 2.6 }, { id: 'wave', name: 'Wave', dur: 4.0 }, { id: 'gestures', name: 'Hand gestures', dur: 4.0 },
  { id: 'head', name: 'Head movement', dur: 4.2 }, { id: 'expressions', name: 'Facial expressions', dur: 10.0 },
];
export const poseOf = (ver, id, t) => (ver === 1 ? V1 : V2)[id](t);

// apply a pose to a makeCharacter() rig. root: group position y/px/pz added by caller if needed.
export function applyPose(c, p) {
  const pt = c.parts, g = c.group;
  if (p.yFixed !== undefined) p = { ...p, y: p.yFixed };
  else if (p.lock && p.lock !== 'none') { const q = { ...p, y: 0 }; const lo = lowestY(q, p.lock === 'all', p.lockLeg); p = { ...p, y: p.air - lo + (p.yoff || 0) }; }
  g.position.set(p.px, p.y, p.pz); g.rotation.set(p.rx, p.ry, p.rz); g.scale.set(1, p.sy, 1);
  pt.armL.rotation.set(p.aLx, 0, p.aLz); pt.armR.rotation.set(p.aRx, 0, p.aRz); pt.legL.rotation.set(p.lLx, 0, p.lLz); pt.legR.rotation.set(p.lRx, 0, p.lRz);
  pt.headPivot.rotation.set(p.hx, p.hy, p.hz); c.setExpression(p.expr, !!p.blink);
  return p;
}
