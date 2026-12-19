// Coordinate conventions (right-handed):
//  X across banks, Y up, Z along crank (front = +Z).
//  Crank angle phi is measured about +Z, counter-clockwise when viewed from
//  the front (+Z looking toward -Z), zero when a pin with offset 0 points +Y.
//  Pin direction at total angle t: (-sin t, cos t) in the XY plane.
//  Bank A axis points up-and-toward -X, Bank B up-and-toward +X (45 deg each).
import { ENGINE, CRANK_PIN_ANGLES, CYLINDERS } from '../config/dimensions.js';

const D2R = Math.PI / 180;
const norm = (a, p = 360) => ((a % p) + p) % p;

export const bankAxis = (bank) => {
  const s = Math.SQRT1_2;
  return bank === 'A' ? { x: -s, y: s } : { x: s, y: s };
};

export const pinAngleDeg = (cyl, phiDeg) =>
  phiDeg + CRANK_PIN_ANGLES[cyl.journal];

export const crankPinXY = (cyl, phiDeg) => {
  const t = pinAngleDeg(cyl, phiDeg) * D2R, r = ENGINE.crankRadius;
  return { x: -r * Math.sin(t), y: r * Math.cos(t) };
};

// Exact slider-crank. theta = angle between crank arm and cylinder axis.
export const pistonDistance = (theta) => {
  const r = ENGINE.crankRadius, L = ENGINE.rodLength;
  return r * Math.cos(theta) + Math.sqrt(L * L - (r * Math.sin(theta)) ** 2);
};

// Full state for one cylinder: pin, wrist pin, rod endpoints (mm, world XY).
export const cylinderState = (cyl, phiDeg) => {
  const ax = bankAxis(cyl.bank);
  const pin = crankPinXY(cyl, phiDeg);
  // component of crank pin along axis and perpendicular offset
  const along = pin.x * ax.x + pin.y * ax.y;
  const perp = pin.x * -ax.y + pin.y * ax.x;
  const L = ENGINE.rodLength;
  const wristAlong = along + Math.sqrt(L * L - perp * perp);
  const wrist = { x: ax.x * wristAlong, y: ax.y * wristAlong };
  return { pin, wrist, wristAlong, rodLen: Math.hypot(wrist.x - pin.x, wrist.y - pin.y) };
};

// Crank angle at which a cylinder's piston is at TDC (crank arm along bank axis).
export const tdcAngle = (cyl) => {
  const ax = bankAxis(cyl.bank);
  const beta = Math.atan2(-ax.x, ax.y) / D2R; // pin direction angle from +Y
  return norm(beta - CRANK_PIN_ANGLES[cyl.journal]);
};

// Engine speed integrated from an RPM schedule (never rpm * t).
export const integrateAngle = (rpmAt, tEnd, dt = 1 / 600) => {
  let a = 0;
  for (let t = 0; t < tEnd; t += dt) a += rpmAt(t + dt / 2) * 6 * dt; // deg/s = rpm*6
  return a;
};

// ---------------------------------------------------------------- cam / valves
export const FIRING_ORDER = ['A1', 'B4', 'A4', 'B1', 'B3', 'A3', 'B2', 'A2']; // validated, see tools/validate.mjs
export const fireTdc = (id) => 45 + 90 * FIRING_ORDER.indexOf(id);            // crank deg of firing TDC
// Position in the 720-deg cycle: 0 = firing TDC, 0-180 power, 180-360 exhaust, 360-540 intake, 540-720 compression
export const psi = (id, phiDeg) => norm(phiDeg - fireTdc(id), 720);

export const CAM = { R0: 13, intake: { lift: 11, durCrank: 230, peakPsi: 465 }, exhaust: { lift: 10, durCrank: 235, peakPsi: 252.5 } };

// Lobe radius as a function of angular offset from the nose (cam degrees).
// Polynomial (1-x^2)^3 flank: zero velocity AND acceleration at ramp ends.
// Half-width hw is calibrated so lift crosses 0.5 mm at the specified valve events.
const radiusHw = (type, hw, d) => { const x = d / hw; return CAM.R0 + (Math.abs(x) < 1 ? CAM[type].lift * (1 - x * x) ** 3 : 0); };
const supportAt = (type, hw, a) => { let b = 0; for (let d = a - 89; d <= a + 89; d += 0.5) b = Math.max(b, radiusHw(type, hw, d) * Math.cos((d - a) * D2R)); return b - CAM.R0; };
const calibrate = (type) => {
  const target = CAM[type].durCrank / 4; // cam deg from nose to 0.5 mm lift
  let lo = target, hi = target * 2.2;
  for (let i = 0; i < 24; i++) {
    const hw = (lo + hi) / 2; let a0 = 0, a1 = hw + 80;
    for (let j = 0; j < 30; j++) { const m = (a0 + a1) / 2; supportAt(type, hw, m) > 0.5 ? (a0 = m) : (a1 = m); }
    a0 < target ? (lo = hw) : (hi = hw);
  }
  return (lo + hi) / 2;
};
export const lobeRadius = (type, deltaDeg) => radiusHw(type, (CAM[type].hw ??= calibrate(type)), deltaDeg);
// Flat bucket follower: valve lift is the support function of the lobe.
const tables = {};
const buildTable = (type) => {
  const step = 0.25, n = 1441, t = new Float64Array(n), prof = [];
  for (let d = -180; d < 180; d += step) prof.push([d, lobeRadius(type, d)]);
  for (let i = 0; i < n; i++) {
    const a = -180 + i * step; let best = 0;
    for (const [d, r] of prof) { const dd = d - a; if (Math.abs(dd) < 90) best = Math.max(best, r * Math.cos(dd * D2R)); }
    t[i] = best - CAM.R0;
  }
  return t;
};
// alphaDeg = angle between lobe nose and the follower direction.
export const valveLift = (type, alphaDeg) => {
  const t = (tables[type] ??= buildTable(type));
  const a = ((alphaDeg + 180) % 360 + 360) % 360 - 180;
  const f = (a + 180) / 0.25, i = Math.floor(f), k = f - i;
  return t[i] * (1 - k) + t[Math.min(i + 1, 1440)] * k;
};

// ---------------------------------------------------------------- engine speed
// Displayed (cinematic) RPM schedule, piecewise smooth. Audio uses a separate "real" curve.
const sm = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (6 * x - 15) + 10); };
const ramp = (t, t0, t1, a, b) => a + (b - a) * sm((t - t0) / (t1 - t0));
export const displayedRpm = (t) => {
  if (t < 14.5) return 0;
  if (t < 16) return ramp(t, 14.5, 16, 0, 30);
  if (t < 22) return ramp(t, 16, 22, 30, 60);
  if (t < 25) return ramp(t, 22, 25, 60, 95);
  if (t < 29) return 95;
  if (t < 33) return ramp(t, 29, 33, 95, 60);
  if (t < 38) return ramp(t, 33, 38, 60, 105);
  if (t < 41) return 105;
  if (t < 42.5) return ramp(t, 41, 42.5, 105, 0);
  if (t < 52.5) return 0;
  return ramp(t, 52.5, 60, 0, 150);
};
// Integrated crank angle (deg): cumulative sum, never rpm*t.
const DT = 1 / 2400, NS = Math.ceil(60 / DT) + 2, PHI = new Float64Array(NS);
for (let i = 1; i < NS; i++) PHI[i] = PHI[i - 1] + displayedRpm((i - 0.5) * DT) * 6 * DT;
export const crankAngle = (t) => { const f = Math.min(Math.max(t, 0), 60) / DT, i = Math.floor(f); return PHI[i] + (PHI[i + 1] - PHI[i]) * (f - i); };
