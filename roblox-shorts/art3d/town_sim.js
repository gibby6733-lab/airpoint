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
const CAR_LEN = { sedan: 9, taxi: 9, van: 10, bus: 18, hatch: 7.4, pickup: 10, suv: 10 };

export function createSim(town, scene, { seed = 5, center = [0, 0], radius = 150, cars = 60, peds = 24 } = {}) {
  const R = rng(seed), { xs, zs, ROAD } = town, [XMIN, XMAX, ZMIN, ZMAX] = town.ext, T = town.theme, pick = (a) => a[(R() * a.length) | 0];
  const lanes = [];
  const isSigX = (x) => town.sig.xs.includes(x), isSigZ = (z) => town.sig.zs.includes(z);
  for (const z of zs) for (const dir of [1, -1]) { const lo = Math.max(XMIN, center[0] - radius), hi = Math.min(XMAX, center[0] + radius); if (hi - lo < 40) continue; const stops = isSigZ(z) ? xs.filter(isSigX).filter((c) => c > lo && c < hi).map((c) => ({ c, line: c - dir * (ROAD / 2 + 6.8), axis: 'x' })) : []; lanes.push({ axis: 'x', dir, fixed: z + dir * LANE, lo, hi, stops, cars: [] }); }
  for (const x of xs) for (const dir of [1, -1]) { const lo = Math.max(ZMIN, center[1] - radius), hi = Math.min(ZMAX, center[1] + radius); if (hi - lo < 40) continue; const stops = isSigX(x) ? zs.filter(isSigZ).filter((c) => c > lo && c < hi).map((c) => ({ c, line: c - dir * (ROAD / 2 + 6.8), axis: 'z' })) : []; lanes.push({ axis: 'z', dir, fixed: x - dir * LANE, lo, hi, stops, cars: [] }); }
  const totalLen = lanes.reduce((a, l) => a + (l.hi - l.lo), 0), cars0 = [];
  const kinds = ['sedan', 'sedan', 'hatch', 'hatch', 'suv', 'suv', 'pickup', 'van', 'taxi', 'bus'], FLEET = ['#e8e8ec', '#2b2e36', '#8a8f98', '#b23a3a', '#2f5fb0', '#2e8b57', '#e07b2a', '#7a4fb0', '#6b4a32'], busCols = ['#3f7ad9', '#2e8b57', '#e8e8ec', '#c9482f'];
  for (const l of lanes) { const n = Math.max(1, Math.round(cars * (l.hi - l.lo) / totalLen)); let s = l.lo + 10 + R() * 25; for (let k = 0; k < n; k++) { const kind = pick(kinds), len = CAR_LEN[kind]; if (s > l.hi - 10) break; let color = kind === 'taxi' ? '#f2c230' : kind === 'bus' ? pick(busCols) : R() < .45 ? pick(FLEET) : pick(T.cars); if (color === '#f2c230' && kind !== 'taxi') color = pick(FLEET); const g = town.makeCar(kind, color); scene.add(g); const car = { lane: l, kind, len, v0: 9 + R() * 5, v: 0, g, s: l.dir > 0 ? s : l.hi - (s - l.lo) }; car.v = car.v0 * .6; l.cars.push(car); cars0.push(car); s += len + 14 + R() * 55; } }
  const init = cars0.map((c) => [c.s, c.v]);
  // pedestrians walking the sidewalk ring of nearby blocks
  const kindsC = Object.keys(CIVILIANS), walkers = [];
  const near = town.blocks.filter((b) => Math.abs((b.bx0 + b.bx1) / 2 - center[0]) < radius + 40 && Math.abs((b.bz0 + b.bz1) / 2 - center[1]) < radius + 40);
  // each side of a block's sidewalk ring gets its own inset, chosen so the path keeps clear of lamps, trees, benches, hydrants (town.obst)
  const ringCache = new Map(), clearAt = (x, z) => { let m = 99; for (const [ox, oz, r] of town.obst) { const dx = Math.abs(ox - x), dz = Math.abs(oz - z); if (dx > 14 || dz > 14) continue; m = Math.min(m, Math.hypot(dx, dz) - (.5 * r + 1.1)); } return m; };
  const ring = (b) => { if (ringCache.has(b)) return ringCache.get(b); const best = (fn, len) => { let bi = 5.5, bs = -99; for (let ins = 3; ins <= 6.4; ins += .25) { let mn = 99; for (let t = 0; t <= len; t += 2) mn = Math.min(mn, fn(ins, t)); const sc = Math.min(mn, 3) - Math.abs(ins - 5.5) * .05; if (sc > bs) { bs = sc; bi = ins; } } return [bi, bs]; };
    const W = b.bx1 - b.bx0, D = b.bz1 - b.bz0, r = { x0: best((ins, t) => clearAt(b.bx0 + ins, b.bz0 + t), D), x1: best((ins, t) => clearAt(b.bx1 - ins, b.bz0 + t), D), z0: best((ins, t) => clearAt(b.bx0 + t, b.bz0 + ins), W), z1: best((ins, t) => clearAt(b.bx0 + t, b.bz1 - ins), W) }; ringCache.set(b, r); return r; };
  // Door list per block: buildings on the z0/z1 facade lines, with the world x of their front door (set by door() in town_build.js).
  const doorsOf = new Map(), doorsFor = (b) => { if (doorsOf.has(b)) return doorsOf.get(b); const L = []; for (const bd of town.buildings) { if (bd.x < b.bx0 || bd.x > b.bx1) continue; const dx = (bd.doorX || 0) * (bd.face < 0 ? -1 : 1), wx = bd.x + dx; if (wx < b.ix0 + 2 || wx > b.ix1 - 2) continue; if (Math.abs(bd.z - b.iz0) < 1 && bd.face < 0) L.push({ side: 'z0', x: wx, front: b.iz0 - 2.5 }); else if (Math.abs(bd.z - b.iz1) < 1 && bd.face > 0) L.push({ side: 'z1', x: wx, front: b.iz1 + 2.5 }); } doorsOf.set(b, L); return L; };
  // four-corner crosswalk loop around a signalised intersection; each corner turn picks the spot that clears signal poles, lamps, signs
  const crossLoop = (X, Z) => { const loc = town.obst.filter((o) => Math.abs(o[0] - X) < 32 && Math.abs(o[1] - Z) < 32), clr = (x, z) => { let m = 99; for (const [ox, oz, r] of loc) { const d = Math.hypot(ox - x, oz - z) - (.5 * r + 1.1); if (d < m) m = d; } return m; }, C = [];
    for (const [sx, sz] of [[1, -1], [1, 1], [-1, 1], [-1, -1]]) { let best = null, bs = -99; for (const oa of [14.8, 15.6, 16.4, 17.2]) for (const ob of [14.8, 15.6, 16.4, 17.2]) for (let u = 15.5; u <= 22; u += 1) for (let v = 15.5; v <= 22; v += 1) { const ea = [X + sx * oa, Z + sz * 13.8], eb = [X + sx * 13.8, Z + sz * ob], c = [X + sx * u, Z + sz * v]; let mn = 99; for (const [p, q] of [[ea, c], [c, eb]]) for (let k = 0; k <= 6; k++) mn = Math.min(mn, clr(p[0] + (q[0] - p[0]) * k / 6, p[1] + (q[1] - p[1]) * k / 6)); const sc = Math.min(mn, 3) - (u + v - 31) * .01 - (Math.abs(oa - 16) + Math.abs(ob - 16)) * .02; if (sc > bs) { bs = sc; best = { ea, c, eb }; } } C.push(best); }
    const [pm, pp, mp, mm] = C; return { N: [pm.ea, pp.ea, pp.c, pp.eb, mp.eb, mp.c, mp.ea, mm.ea, mm.c, mm.eb, pm.eb, pm.c], X: [ 'x', null, null, 'z', null, null, 'x', null, null, 'z', null, null ] }; };
  const sigNear = []; for (const X of town.sig.xs) for (const Z of town.sig.zs) if (Math.abs(X - center[0]) < radius + 30 && Math.abs(Z - center[1]) < radius + 30) sigNear.push([X, Z]);
  for (let i = 0; i < peds && (near.length || sigNear.length); i++) {
    const c = CIVILIANS[pick(kindsC)](), isX = sigNear.length && (R() < .35 || !near.length), rev = R() < .5; let segs, sp, doors = null, blk = null;
    if (isX) { const [X, Z] = pick(sigNear), { N, X: XC } = crossLoop(X, Z); segs = []; const n = N.length; for (let k = 0; k < n; k++) { const a = N[k], b2 = N[(k + 1) % n], len = Math.hypot(b2[0] - a[0], b2[1] - a[1]); segs.push(rev ? { ax: b2, bx: a, len, cross: XC[k] } : { ax: a, bx: b2, len, cross: XC[k] }); } if (rev) segs.reverse(); sp = 3.4 + R(); }
    else { const b = near[(R() * near.length) | 0], rg = ring(b); blk = b; const x0 = b.bx0 + rg.x0[0], x1 = b.bx1 - rg.x1[0], z0 = b.bz0 + rg.z0[0], z1 = b.bz1 - rg.z1[0];
      const nodes = [{ p: [x0, z0], side: 'z0' }, { p: [x1, z0], side: 'x1' }, { p: [x1, z1], side: 'z1' }, { p: [x0, z1], side: 'x0' }]; segs = []; const seq = rev ? [{ p: nodes[0].p, side: 'x0' }, { p: nodes[3].p, side: 'z1' }, { p: nodes[2].p, side: 'x1' }, { p: nodes[1].p, side: 'z0' }] : nodes; for (let k = 0; k < 4; k++) { const a = seq[k], b2 = seq[(k + 1) % 4]; segs.push({ ax: a.p, bx: b2.p, len: Math.hypot(b2.p[0] - a.p[0], b2.p[1] - a.p[1]), cross: null, side: a.side }); } sp = R() < .12 ? 0 : 2.6 + R() * 1.8; doors = doorsFor(b).filter((d) => true); }
    let k0 = (R() * segs.length) | 0; while (segs[k0].cross) k0 = (k0 + 1) % segs.length; const w = { c, segs, i: k0, u: R() * segs[k0].len, sp, off: isX ? 0 : (R() - .5) * .5, ph: R() * 6.28, dist: 0, mode: 'walk', timer: 0, lat: 0, door: null, rs: ((R() * 4294967296) >>> 0) || 1, doors, kind: isX ? 'cross' : 'ring', crossed: 0, visits: 0, last: -1 };
    scene.add(c.group); walkers.push(w);
  }
  const snap = (w) => ({ i: w.i, u: w.u, mode: w.mode, timer: w.timer, lat: w.lat, door: w.door, rs: w.rs, dist: w.dist, crossed: w.crossed, visits: w.visits, last: w.last }), wInit = walkers.map(snap);
  const rnd = (w) => { w.rs = (Math.imul(w.rs, 1664525) + 1013904223) >>> 0; return w.rs / 4294967296; };
  let simT = 0;
  const place = (t) => {
    for (const car of cars0) { const l = car.lane; if (l.axis === 'x') { car.g.position.set(car.s, .3, l.fixed); car.g.rotation.y = l.dir > 0 ? 0 : Math.PI; } else { car.g.position.set(l.fixed, .3, car.s); car.g.rotation.y = l.dir > 0 ? -Math.PI / 2 : Math.PI / 2; } }
    for (const w of walkers) {
      const sg = w.segs[w.i], f = Math.min(1, w.u / Math.max(sg.len, .01)), dxs = (sg.bx[0] - sg.ax[0]) / sg.len, dzs = (sg.bx[1] - sg.ax[1]) / sg.len; let x = sg.ax[0] + (sg.bx[0] - sg.ax[0]) * f - dzs * w.off, z = sg.ax[1] + (sg.bx[1] - sg.ax[1]) * f + dxs * w.off, ry = Math.atan2(dxs, dzs);
      if (w.mode === 'out' || w.mode === 'in' || w.mode === 'back') { const d = w.door, nz = d.side === 'z0' ? 1 : -1; z += nz * w.lat; x = w.dx; ry = nz > 0 ? 0 : Math.PI; if (w.mode === 'back') ry += Math.PI; }
      const g = w.c.group, p = w.c.parts, moving = (w.mode === 'walk' && w.sp > 0 && !w.waiting) || w.mode === 'out' || w.mode === 'back', A = .55 * Math.sin(w.dist * .95 + w.ph);
      g.visible = w.mode !== 'in';
      if (moving) { p.legL.rotation.x = A; p.legR.rotation.x = -A; p.armL.rotation.x = -A * .8; p.armR.rotation.x = A * .8; g.position.set(x, .5 - 2 * (1 - Math.cos(Math.abs(A))), z); } else { const br = Math.sin(t * 1.6 + w.ph) * .02; p.legL.rotation.x = p.legR.rotation.x = 0; p.armL.rotation.x = p.armR.rotation.x = br; g.position.set(x, .5, z); }
      g.rotation.y = ry; w.wx = x; w.wz = z;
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
    for (const w of walkers) {
      if (w.mode === 'in') { w.timer -= DT; if (w.timer <= 0) w.mode = 'back'; continue; }
      if (w.mode === 'out') { w.lat += 2.2 * DT; w.dist += 2.2 * DT; if (w.lat >= w.door.L) { w.lat = w.door.L; w.mode = 'in'; w.timer = 3 + rnd(w) * 5; w.visits++; } continue; }
      if (w.mode === 'back') { w.lat -= 2.2 * DT; w.dist += 2.2 * DT; if (w.lat <= 0) { w.lat = 0; w.mode = 'walk'; } continue; }
      if (w.sp <= 0) continue;
      let sg = w.segs[w.i]; w.waiting = false;
      if (sg.cross && w.u <= .001) { const tx = simT % PERIOD, ph = sg.cross === 'x' ? tx - 11 : (((tx + 12.5) % PERIOD) - 11); if (!(ph >= 2.5 && ph <= 4.5)) { w.waiting = true; continue; } }
      const prev = w.u; w.u += w.sp * DT; w.dist += w.sp * DT;
      if (w.doors && w.doors.length && sg.side && (sg.side === 'z0' || sg.side === 'z1')) { for (let q = 0; q < w.doors.length; q++) { const d = w.doors[q]; if (d.side !== sg.side) continue; const ux = Math.abs(sg.bx[0] - sg.ax[0]) < .01 ? null : (d.x - sg.ax[0]) / (sg.bx[0] - sg.ax[0]) * sg.len; if (ux == null || prev >= ux || w.u < ux || w.last === q + 1000 * w.i) continue; w.last = q + 1000 * w.i; if (rnd(w) < .3) { const L = sg.side === 'z0' ? d.front - sg.ax[1] : sg.ax[1] - d.front; if (L > .02) { w.door = { side: d.side, L }; w.dx = d.x; w.mode = 'out'; w.lat = 0; w.u = ux; } } break; } }
      if (w.u >= sg.len) { w.u -= sg.len; if (sg.cross) w.crossed++; w.i = (w.i + 1) % w.segs.length; w.last = -1; w.u = 0; }
    }
    simT += DT;
  };
  const reset = () => { cars0.forEach((c, i) => { c.s = init[i][0]; c.v = init[i][1]; }); walkers.forEach((w, i) => Object.assign(w, wInit[i], { waiting: false })); simT = 0; };
  return {
    lanes, cars: cars0, walkers,
    advance(t) { if (t < simT - 1e-6) reset(); while (simT < t - 1e-6) step(); place(t); },
  };
}
