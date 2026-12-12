// Moving parts of the town: signalised traffic, pedestrians walking block perimeters, traffic-light colours, Ferris wheel.
// Deterministic: advance(t) always gives the same state for the same seed/t, so frames can be rendered in parallel.
import * as THREE from 'three';
import { rng } from './town_kit.js';
import { CIVILIANS } from './civilians.js';

const PERIOD = 25, LANE = 4.2, DT = 1 / 30;
export function lightState(t) {
  const f = (tt) => (tt < 9 ? 'g' : tt < 11 ? 'y' : 'r'), tx = ((t % PERIOD) + PERIOD) % PERIOD, tz = (tx + 12.5) % PERIOD;
  return { x: f(tx), z: f(tz) };
}
const CAR_LEN = { sedan: 9, taxi: 9, van: 10, bus: 18 };

export function createSim(town, scene, { seed = 5, center = [0, 0], radius = 150, cars = 60, peds = 24 } = {}) {
  const R = rng(seed), { xs, zs, ROAD } = town, [XMIN, XMAX, ZMIN, ZMAX] = town.ext, T = town.theme, pick = (a) => a[(R() * a.length) | 0];
  const lanes = [];
  const isSigX = (x) => town.sig.xs.includes(x), isSigZ = (z) => town.sig.zs.includes(z);
  for (const z of zs) for (const dir of [1, -1]) { const lo = Math.max(XMIN, center[0] - radius), hi = Math.min(XMAX, center[0] + radius); if (hi - lo < 40) continue; const stops = isSigZ(z) ? xs.filter(isSigX).filter((c) => c > lo && c < hi).map((c) => ({ c, line: c - dir * (ROAD / 2 + 1.5), axis: 'x' })) : []; lanes.push({ axis: 'x', dir, fixed: z + dir * LANE, lo, hi, stops, cars: [] }); }
  for (const x of xs) for (const dir of [1, -1]) { const lo = Math.max(ZMIN, center[1] - radius), hi = Math.min(ZMAX, center[1] + radius); if (hi - lo < 40) continue; const stops = isSigX(x) ? zs.filter(isSigZ).filter((c) => c > lo && c < hi).map((c) => ({ c, line: c - dir * (ROAD / 2 + 1.5), axis: 'z' })) : []; lanes.push({ axis: 'z', dir, fixed: x - dir * LANE, lo, hi, stops, cars: [] }); }
  const totalLen = lanes.reduce((a, l) => a + (l.hi - l.lo), 0), cars0 = [];
  const kinds = ['sedan', 'sedan', 'sedan', 'sedan', 'van', 'taxi', 'bus'];
  for (const l of lanes) { const n = Math.max(1, Math.round(cars * (l.hi - l.lo) / totalLen)); let s = l.lo + 10 + R() * 25; for (let k = 0; k < n; k++) { const kind = pick(kinds), len = CAR_LEN[kind]; if (s > l.hi - 10) break; const color = kind === 'taxi' ? '#f2c230' : kind === 'bus' ? '#f2c230' : pick(T.cars); const g = town.makeCar(kind, color); scene.add(g); const car = { lane: l, kind, len, v0: 9 + R() * 5, v: 0, g, s: l.dir > 0 ? s : l.hi - (s - l.lo) }; car.v = car.v0 * .6; l.cars.push(car); cars0.push(car); s += len + 14 + R() * 55; } }
  const init = cars0.map((c) => [c.s, c.v]);
  // pedestrians walking the sidewalk ring of nearby blocks
  const kindsC = Object.keys(CIVILIANS), walkers = [];
  const near = town.blocks.filter((b) => Math.abs((b.bx0 + b.bx1) / 2 - center[0]) < radius + 40 && Math.abs((b.bz0 + b.bz1) / 2 - center[1]) < radius + 40);
  // each side of a block's sidewalk ring gets its own inset, chosen so the path keeps clear of lamps, trees, benches, hydrants (town.obst)
  const ringCache = new Map(), clearAt = (x, z) => { let m = 99; for (const [ox, oz, r] of town.obst) { const dx = Math.abs(ox - x), dz = Math.abs(oz - z); if (dx > 14 || dz > 14) continue; m = Math.min(m, Math.hypot(dx, dz) - (.5 * r + 1.1)); } return m; };
  const ring = (b) => { if (ringCache.has(b)) return ringCache.get(b); const best = (fn, len) => { let bi = 5.5, bs = -99; for (let ins = 3; ins <= 8; ins += .25) { let mn = 99; for (let t = 0; t <= len; t += 2) mn = Math.min(mn, fn(ins, t)); const sc = Math.min(mn, 3) - Math.abs(ins - 5.5) * .05; if (sc > bs) { bs = sc; bi = ins; } } return [bi, bs]; };
    const W = b.bx1 - b.bx0, D = b.bz1 - b.bz0, r = { x0: best((ins, t) => clearAt(b.bx0 + ins, b.bz0 + t), D), x1: best((ins, t) => clearAt(b.bx1 - ins, b.bz0 + t), D), z0: best((ins, t) => clearAt(b.bx0 + t, b.bz0 + ins), W), z1: best((ins, t) => clearAt(b.bx0 + t, b.bz1 - ins), W) }; ringCache.set(b, r); return r; };
  for (let i = 0; i < peds && near.length; i++) {
    const b = near[(R() * near.length) | 0], c = CIVILIANS[pick(kindsC)](), rg = ring(b); const x0 = b.bx0 + rg.x0[0], x1 = b.bx1 - rg.x1[0], z0 = b.bz0 + rg.z0[0], z1 = b.bz1 - rg.z1[0], P = 2 * ((x1 - x0) + (z1 - z0));
    const w = { c, b, x0, x1, z0, z1, P, s: R() * P, sp: R() < .15 ? 0 : 2.6 + R() * 1.8, ccw: R() < .5, off: (R() - .5) * .5, ph: R() * 6.28 }; scene.add(c.group); walkers.push(w);
  }
  const wInit = walkers.map((w) => w.s);
  let simT = 0;
  const place = (t) => {
    for (const car of cars0) { const l = car.lane; if (l.axis === 'x') { car.g.position.set(car.s, .3, l.fixed); car.g.rotation.y = l.dir > 0 ? 0 : Math.PI; } else { car.g.position.set(l.fixed, .3, car.s); car.g.rotation.y = l.dir > 0 ? -Math.PI / 2 : Math.PI / 2; } }
    for (const w of walkers) {
      const { x0, x1, z0, z1, P } = w; let s = ((w.ccw ? P - w.s : w.s) % P + P) % P, x, z, ry; const a = x1 - x0, b2 = z1 - z0, o = w.off;
      if (s < a) { x = x0 + s; z = z0 + o; ry = Math.PI / 2; } else if (s < a + b2) { x = x1 - o; z = z0 + (s - a); ry = 0; } else if (s < 2 * a + b2) { x = x1 - (s - a - b2); z = z1 - o; ry = -Math.PI / 2; } else { x = x0 + o; z = z1 - (s - 2 * a - b2); ry = Math.PI; }
      if (w.ccw) ry += Math.PI; const g = w.c.group, p = w.c.parts, moving = w.sp > 0, ph = w.s * .95 + w.ph;
      if (moving) { const A = .55 * Math.sin(ph); p.legL.rotation.x = A; p.legR.rotation.x = -A; p.armL.rotation.x = -A * .8; p.armR.rotation.x = A * .8; g.position.set(x, .5 - 2 * (1 - Math.cos(Math.abs(A))), z); } else { const br = Math.sin(t * 1.6 + w.ph) * .02; p.legL.rotation.x = p.legR.rotation.x = 0; p.armL.rotation.x = p.armR.rotation.x = br; g.position.set(x, .5, z); }
      g.rotation.y = ry;
    }
    const st = lightState(t); for (const L of town.lights) { const s2 = st[L.axis]; L.mats[0].emissiveIntensity = s2 === 'r' ? 2.2 : .08; L.mats[1].emissiveIntensity = s2 === 'y' ? 2.2 : .08; L.mats[2].emissiveIntensity = s2 === 'g' ? 2.2 : .08; }
    if (town.ferris) { town.ferris.rotation.z = -t * .09; for (const ch of town.ferris.children) if (ch.userData.gondola) ch.rotation.z = t * .09; }
  };
  const step = () => {
    const st = lightState(simT);
    for (const l of lanes) {
      const cs = l.cars.slice().sort((p, q) => (p.s - q.s) * l.dir); // trailing -> leading
      for (let i = 0; i < cs.length; i++) {
        const c = cs[i], lead = cs[i + 1]; let acc = 4 * (1 - Math.pow(c.v / c.v0, 4));
        const idm = (gap, vl) => { const sStar = 3 + c.v * 1.1 + c.v * (c.v - vl) / (2 * Math.sqrt(4 * 8)); return -4 * Math.pow(sStar / Math.max(gap, .3), 2); };
        if (lead) { const gap = (lead.s - c.s) * l.dir - (lead.len + c.len) / 2; acc += idm(gap, lead.v); }
        for (const sp of l.stops) { const front = c.s + l.dir * c.len / 2, g = (sp.line - front) * l.dir; if (g < -1 || g > 45) continue; const state = st[sp.axis]; if (state === 'g') continue; if (state === 'y' && c.v * c.v / 16 > g) continue; acc += idm(Math.max(g, .3), 0); break; }
        c.v = Math.max(0, c.v + Math.max(-12, acc) * DT);
      }
      for (const c of cs) { c.s += l.dir * c.v * DT; if (l.dir > 0 ? c.s > l.hi : c.s < l.lo) { const back = l.dir > 0 ? l.lo : l.hi; const clear = cs.every((o) => o === c || Math.abs(o.s - back) > 16); c.s = back - l.dir * (clear ? 0 : 20); c.v = c.v0 * .7; } }
    }
    for (const w of walkers) w.s += w.sp * DT;
    simT += DT;
  };
  const reset = () => { cars0.forEach((c, i) => { c.s = init[i][0]; c.v = init[i][1]; }); walkers.forEach((w, i) => { w.s = wInit[i]; }); simT = 0; };
  return {
    lanes, cars: cars0, walkers,
    advance(t) { if (t < simT - 1e-6) reset(); while (simT < t - 1e-6) step(); place(t); },
  };
}
