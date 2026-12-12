// Procedural motion clips for the R6 rig. Every clip is a pure function of local time -> pose (deterministic frames).
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const sm = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };       // smoothstep
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;
const ease = (x) => (x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

export const base = () => ({ aLx: 0, aLz: -.1, aRx: 0, aRz: .1, lLx: 0, lLz: -.03, lRx: 0, lRz: .03, y: 0, rx: 0, ry: 0, rz: 0, sy: 1, hx: 0, hy: 0, hz: 0, camZ: 19, camY: 3.4, expr: 'smile' });
const P = (o) => Object.assign(base(), o);

// per-time freq (Hz) & ground speed used to integrate leg phase and scenery scroll
const FACE_RIGHT = Math.PI / 2;

function jumpPart(t, t0, crouch, air, H, spin) { // returns partial pose for one jump starting at t0
  const o = {};
  const t1 = t0 + crouch, t2 = t1 + air, land = .4;
  if (t < t0) return null;
  if (t < t1) { const k = sm((t - t0) / crouch); o.sy = 1 - .15 * k; o.y = -.0; o.aLx = o.aRx = lerp(0, .9, k); o.lLx = o.lRx = 0; }
  else if (t < t2) { const p = (t - t1) / air; o.y = H * 4 * p * (1 - p); o.sy = 1 + .06 * Math.sin(Math.PI * Math.min(1, p * 2)) * (p < .5 ? 1 : 0) - .0; const up = sm(p / .3); o.aLx = o.aRx = lerp(.9, -2.7, up) + (p > .6 ? 1.2 * sm((p - .6) / .4) : 0);
    o.aLz = lerp(-.1, -.5, up); o.aRz = lerp(.1, .5, up); o.lLx = -.55 * Math.sin(Math.PI * p); o.lRx = -.85 * Math.sin(Math.PI * p); o.ry = spin ? TAU * ease(clamp(p / .85, 0, 1)) : 0; o.hx = -.15 * Math.sin(Math.PI * p); }
  else if (t < t2 + land) { const k = (t - t2) / land; o.sy = 1 - .17 * Math.sin(Math.PI * Math.min(1, k * 1.4)) * (1 - k * .3); o.y = 0; o.aLx = o.aRx = lerp(.1, 0, sm(k)); o.hx = .12 * Math.sin(Math.PI * k); o.ry = spin ? TAU : 0; }
  else return null;
  return o;
}

export const CLIPS = [
  { name: 'IDLE · BREATHE & BLINK', sub: 'weight shift, head look, blinks', dur: 2.6, fn(t) {
    const b = Math.sin(TAU * t / 2.4); return P({ sy: 1 + .012 * b, aLx: .05 * Math.sin(TAU * t / 2.4 + .5), aRx: -.05 * Math.sin(TAU * t / 2.4 + .5), hy: .3 * Math.sin(TAU * t / 4.4) * sm(t / .8), hz: .05 * Math.sin(TAU * t / 3.1), rz: .02 * Math.sin(TAU * t / 3.3), ry: .35 * (1 - sm(t / 1.2)) }); } },
  { name: 'WALK CYCLE', sub: '1.0 cycles/sec · arms counter-swing', dur: 3.0, fn(t, ph) {
    const A = .55, s = Math.sin(ph), turn = sm(t / .4);
    return P({ ry: FACE_RIGHT * turn, lLx: A * s, lRx: -A * s, aLx: -.75 * A * s, aRx: .75 * A * s, aLz: -.1, aRz: .1, y: -2 * (1 - Math.cos(A * Math.abs(s))), rx: .05, hy: -.2 * turn + .05 * Math.sin(ph * 2), rz: .015 * Math.sin(ph) }); } },
  { name: 'RUN CYCLE', sub: 'forward lean · airborne hops', dur: 3.6, fn(t, ph) {
    const A = .98, s = Math.sin(ph), ramp = sm(t / .7), brake = sm((t - 2.9) / .7);
    const A2 = lerp(.55, A, ramp) * (1 - .4 * brake);
    return P({ ry: FACE_RIGHT, lLx: A2 * s, lRx: -A2 * s, aLx: -1.25 * A2 * s, aRx: 1.25 * A2 * s, aLz: -.18, aRz: .18,
      y: -2 * (1 - Math.cos(A2 * Math.abs(s))) * .55 + .32 * ramp * Math.abs(Math.cos(ph)) * (1 - brake), rx: lerp(.06, .26, ramp) * (1 - brake) - .06 * brake, hx: -.1 * ramp, hy: -.12, rz: .03 * Math.sin(ph), expr: 'smile', camZ: 20.5 }); } },
  { name: 'WAVE', sub: 'raise · wave · lower', dur: 3.2, fn(t) {
    const up = sm((t - .25) / .45), down = sm((t - 2.6) / .5), k = up * (1 - down);
    const w = k * .3 * Math.sin(TAU * 3 * Math.max(0, t - .5));
    return P({ aRz: lerp(.1, 2.55, k) + w, aRx: -.15 * k, aLx: .04 * Math.sin(TAU * t / 2.4), hz: .12 * k, hy: .1 * k, rz: .025 * Math.sin(TAU * t / 2.2), sy: 1 + .01 * Math.sin(TAU * t / 2.4), expr: t > .8 && t < 2.5 ? 'laugh' : 'smile' }); } },
  { name: 'JUMP · JUMP + SPIN', sub: 'anticipation · stretch · squash · 360° spin', dur: 3.7, fn(t) {
    const a = jumpPart(t, .2, .35, .8, 1.7, false) || jumpPart(t, 1.75, .35, 1.0, 3.1, true) || {}; return P(Object.assign({ camZ: 23.5, camY: 4.4, expr: (a.y || 0) > .3 ? 'laugh' : 'smile' }, a)); } },
  { name: 'DOUBLE TAKE · SURPRISE', sub: 'snap · hop · look · look back', dur: 2.9, fn(t) {
    const s = sm((t - .35) / .12), hop = t > .35 && t < .8 ? 4 * ((t - .35) / .45) * (1 - (t - .35) / .45) * .45 : 0;
    const look = -.75 * sm((t - 1.3) / .18) * (1 - sm((t - 1.75) / .12)) + .6 * sm((t - 1.75) / .12) * (1 - sm((t - 2.3) / .4));
    const trem = t > .8 && t < 1.3 ? .015 * Math.sin(TAU * 18 * t) : 0;
    return P({ hx: -.3 * s * (1 - sm((t - 2.2) / .5)), y: hop, aLz: lerp(-.1, -.95, s) * (1 - sm((t - 2.2) / .5)) - .1 * (sm((t - 2.2) / .5)), aRz: lerp(.1, .95, s) * (1 - sm((t - 2.2) / .5)) + .1 * sm((t - 2.2) / .5), aLx: -.35 * s, aRx: -.35 * s, hy: look, rx: -.1 * s * (1 - sm((t - 2.2) / .5)), rz: trem, sy: 1 - .06 * sm((t - .3) / .05) * (1 - sm((t - .45) / .1)), expr: t > .35 && t < 2.2 ? 'surprised' : 'smile' }); } },
  { name: 'LAUGHING', sub: 'bounce · lean back · belly hold', dur: 3.0, fn(t) {
    const k = sm(t / .25), f = Math.sin(TAU * 6.5 * t);
    return P({ sy: 1 + .022 * f * k, hx: lerp(0, -.35, k) + .05 * f * k, rx: -.1 * k + .015 * f, rz: .035 * Math.sin(TAU * 3.25 * t) * k, aLx: lerp(0, -1.0, k) + .05 * f * k, aRx: lerp(0, -1.0, k) + .05 * f * k, aLz: lerp(-.1, .3, k), aRz: lerp(.1, -.3, k), y: .05 * Math.abs(f) * k, expr: 'laugh' }); } },
  { name: 'SHRUG · "OKAY… SO THIS IS HAPPENING"', sub: 'arms out · head tilt · smug', dur: 3.0, fn(t) {
    const k = sm((t - .2) / .4) * (1 - sm((t - 2.3) / .5)); const bob = .06 * Math.sin(Math.PI * clamp((t - .2) / .5, 0, 1));
    return P({ aLz: lerp(-.1, -.7, k), aRz: lerp(.1, .7, k), aLx: -.5 * k, aRx: -.5 * k, hz: .2 * k, hy: .08 * k, y: bob, sy: 1 + .012 * Math.sin(TAU * t / 2.4), expr: t > .3 && t < 2.4 ? 'smug' : 'smile' }); } },
  { name: 'IDLE · END', sub: 'smile and blink', dur: 1.8, fn(t) { const b = Math.sin(TAU * t / 2.4); return P({ sy: 1 + .012 * b, aLx: .05 * b, aRx: -.05 * b, hz: .04 * Math.sin(TAU * t / 2.7) }); } },
];

export const FREQ = [0, 1.0, null, 0, 0, 0, 0, 0, 0];
export const SPEED = [0, 4.0, null, 0, 0, 0, 0, 0, 0];
export const BLEND = .3;
export const TOTAL = CLIPS.reduce((a, c) => a + c.dur, 0);
export const STARTS = CLIPS.reduce((acc, c, i) => (acc.push(i ? acc[i - 1] + CLIPS[i - 1].dur : 0), acc), []);

function freqSpeed(t) { // global leg frequency (Hz) and scenery speed at global time t
  const i = segAt(t), lt = t - STARTS[i];
  if (i === 1) { const r = sm(lt / .4); return [r * 1.0, r * 4.0]; }
  if (i === 2) { const ramp = sm(lt / .7), brake = sm((lt - 2.9) / .7); return [lerp(1.0, 2.1, ramp) * (1 - .55 * brake), lerp(4, 12, ramp) * (1 - brake)]; }
  return [0, 0];
}
export function segAt(t) { let i = 0; while (i < CLIPS.length - 1 && t >= STARTS[i] + CLIPS[i].dur) i++; return i; }
// numerically integrated leg phase + distance travelled (cached lookup table, 1/240 s)
const DT = 1 / 240, N = Math.ceil(TOTAL / DT) + 2, PH = new Float64Array(N), DIST = new Float64Array(N);
for (let k = 1; k < N; k++) { const [f, s] = freqSpeed(k * DT); PH[k] = PH[k - 1] + TAU * f * DT; DIST[k] = DIST[k - 1] + s * DT; }
const phaseAt = (t) => PH[Math.min(N - 1, Math.round(t / DT))];
export const distAt = (t) => DIST[Math.min(N - 1, Math.round(t / DT))];

function rawPose(t) {
  const i = segAt(t), lt = clamp(t - STARTS[i], 0, CLIPS[i].dur);
  return { i, p: CLIPS[i].fn(lt, phaseAt(t)) };
}
export function poseAt(t) {
  const { i, p } = rawPose(t); const end = STARTS[i] + CLIPS[i].dur;
  if (i < CLIPS.length - 1 && t > end - BLEND) {
    const nxt = CLIPS[i + 1].fn(0, phaseAt(t)); const k = sm((t - (end - BLEND)) / BLEND); const o = {};
    for (const key of Object.keys(p)) o[key] = key === 'expr' ? (k > .5 ? nxt.expr : p.expr) : lerp(p[key], nxt[key], k);
    return { i, p: o };
  }
  return { i, p };
}
// blink every ~3.1 s for 0.12 s (not during laugh squints)
export const blinkAt = (t) => ((t + .9) % 3.1) < .12;
