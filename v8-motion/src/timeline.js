// Deterministic timeline: every value is a pure function of absolute time t (seconds).
import { displayedRpm, crankAngle } from './sim/kinematics.js';
const sm = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (6 * x - 15) + 10); };
export const w = (t, a, b) => sm((t - a) / (b - a));
const pulse = (t, a, b, c, d) => w(t, a, b) - w(t, c, d);

export function stateAt(t) {
  const phi = crankAngle(t);
  const b = 0.04 + 0.96 * w(t, 0.0, 4.6);                       // studio brightness (real light intensity)
  const sweepX = -9 + 18 * w(t, 0.2, 4.4), sweepI = t < 5.0 ? 90 * (1 - w(t, 3.2, 5.0)) : 0;
  return {
    t, phi, brightness: b, sweep: { x: sweepX, i: sweepI },
    mBolt: pulse(t, 10.0, 11.0, 51.7, 52.4), mLift: pulse(t, 11.0, 12.8, 50.8, 51.8), mSlide: pulse(t, 12.9, 14.9, 49.9, 51.1),
    cBolt: pulse(t, 12.4, 13.4, 51.5, 52.2), cLift: pulse(t, 13.0, 14.5, 50.7, 51.7), cSlide: pulse(t, 14.2, 15.8, 49.9, 51.0),
    fCover: pulse(t, 29.3, 32.3, 50.0, 51.3),
    cutP: 120 * (1 - w(t, 22.2, 24.6) + w(t, 47.0, 48.4)),
    cutZ: 600 - 580 * w(t, 23.0, 26.0) + 580 * w(t, 47.2, 48.6),
    glow: pulse(t, 34.8, 35.6, 40.4, 41.4),
    ex: {
      hdr: pulse(t, 42.0, 44.0, 49.7, 50.3), pulley: pulse(t, 41.8, 43.2, 51.1, 51.7),
      chain: pulse(t, 43.0, 44.6, 49.8, 50.4), fly: pulse(t, 42.6, 44.2, 48.9, 49.5),
      heads: pulse(t, 43.6, 45.8, 49.1, 49.9), pist: pulse(t, 44.0, 46.0, 48.5, 49.3),
      pan: pulse(t, 44.8, 46.8, 48.1, 48.9), crank: pulse(t, 45.4, 47.0, 48.0, 48.8),
    },
    engineY: 520 * pulse(t, 43.8, 47.2, 48.6, 50.6),
    rpm: displayedRpm(t),
  };
}

// Camera keyframes -> C1 cubic Hermite (non-uniform Catmull-Rom) per channel.
// az 0 = camera on +Z, +90 = camera on +X. lens = full-frame mm on a 36 mm portrait sensor height.
// tg/dist in engine mm. `frac` keys are converted to dist at init by projecting engine bounds.
export const KEYS = [
  { t: 0,    az: -38, el: 12, lens: 65, tg: [0, 150, 30],  frac: 0.74 },
  { t: 5,    az: -27, el: 18, lens: 60, tg: [0, 150, 30],  frac: 0.97 },
  { t: 7.5,  az: 14,  el: 22, lens: 55, tg: [0, 200, 20],  frac: 0.96 },
  { t: 9.0,  az: 40,  el: 26, lens: 55, tg: [0, 200, 20],  frac: 0.95 },
  { t: 10,   az: 48,  el: 27, lens: 58, tg: [0, 230, 10],  frac: 0.95 },
  { t: 13,   az: 34,  el: 40, lens: 66, tg: [0, 290, 0],   dist: 2300 },
  { t: 16,   az: 22,  el: 52, lens: 75, tg: [0, 330, 0],   dist: 1700 },
  { t: 18.5, az: 88,  el: 46, lens: 90, tg: [250, 245, 90], dist: 820 },
  { t: 20.5, az: 40,  el: 30, lens: 95, tg: [150, 245, -40], dist: 1300 },
  { t: 22,   az: -50, el: 42, lens: 90, tg: [-249, 245, -90], dist: 900 },
  { t: 25,   az: 0,   el: 58, lens: 70, tg: [0, 90, 0],      dist: 1500 },
  { t: 29,   az: 20,  el: 42, lens: 75, tg: [0, 100, 40],    dist: 1300 },
  { t: 31.5, az: 14,  el: 10, lens: 65, tg: [0, 200, 250],   dist: 1500 },
  { t: 35,   az: 4,   el: 58, lens: 80, tg: [0, 140, 0],     dist: 1500 },
  { t: 38,   az: 12,  el: 48, lens: 85, tg: [0, 130, -40],   dist: 1250 },
  { t: 41,   az: 40,  el: 22, lens: 60, tg: [0, 150, 0],     dist: 2100 },
  { t: 44.5, az: -10, el: 26, lens: 50, tg: [0, 330, -100],  dist: 3700 },
  { t: 48,   az: -50, el: 24, lens: 50, tg: [0, 330, -100],  dist: 3800 },
  { t: 51,   az: -32, el: 20, lens: 55, tg: [0, 170, 30],    dist: 2900 },
  { t: 54,   az: -8,  el: 16, lens: 62, tg: [0, 150, 30],    frac: 0.97 },
  { t: 57,   az: 22,  el: 20, lens: 65, tg: [0, 150, 30],    frac: 0.97 },
  { t: 60,   az: 34,  el: 22, lens: 65, tg: [0, 150, 30],    frac: 0.93 },
];
let K = null;
export function prepareKeys(fitDist) { K = KEYS.map((k) => ({ t: k.t, v: [k.az, k.el, k.lens, ...k.tg, k.dist ?? fitDist(k)] })); }
export function cameraAt(t) {
  let i = 0; while (i < K.length - 2 && t > K[i + 1].t) i++;
  const k0 = K[i], k1 = K[i + 1], h = k1.t - k0.t, u = Math.min(1, Math.max(0, (t - k0.t) / h)), km = K[i - 1], kp = K[i + 2], out = [];
  for (let c = 0; c < 7; c++) {
    const p0 = k0.v[c], p1 = k1.v[c], m0 = km ? (p1 - km.v[c]) / (k1.t - km.t) : 0, m1 = kp ? (kp.v[c] - p0) / (kp.t - k0.t) : 0, u2 = u * u, u3 = u2 * u;
    out.push((2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * h * m0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * h * m1);
  }
  return { az: out[0], el: out[1], lens: out[2], tg: [out[3], out[4], out[5]], dist: out[6] };
}

// Depth of field: equivalent aperture per scene (hero f/5.6-8, macro f/5.6, exploded f/8-11), smoothly blended.
const FST = [[0, 6.3], [10, 6.3], [12, 5.6], [35, 5.6], [41, 5.6], [43, 9], [48, 9], [51, 6.3], [60, 6.3]];
export const fStopAt = (t) => { let i = 0; while (i < FST.length - 2 && t > FST[i + 1][0]) i++; const [a, fa] = FST[i], [b, fb] = FST[i + 1], u = sm((t - a) / (b - a)); return Math.exp(Math.log(fa) + (Math.log(fb) - Math.log(fa)) * Math.min(1, Math.max(0, u))); };
