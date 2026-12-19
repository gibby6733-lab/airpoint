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
