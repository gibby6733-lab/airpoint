// Automated town checks, run in the browser by qa_town.js. Results land in window.__qa.
import * as THREE from 'three';
import { buildTown } from './town.js';
import { createSim } from './town_sim.js';
const q = new URLSearchParams(location.search), seeds = (q.get('seeds') || '1,2,3').split(',').map(Number), themes = (q.get('themes') || 'maple').split(',');
const out = [], scene = new THREE.Scene();
for (const theme of themes) for (const seed of seeds) {
  const rec = { theme, seed, problems: [] }; const P = (m) => rec.problems.push(m);
  try {
    const t0 = performance.now(); const T = buildTown(theme, seed, { editable: true }); rec.buildMs = Math.round(performance.now() - t0); scene.add(T.root);
    const bs = T.buildings; rec.buildings = bs.length; rec.kinds = [...new Set(bs.map((b) => b.kind.split(':')[0]))].sort().join(',');
    // 1) building footprints must not overlap each other (ignore tiny slivers) or the roads
    const half = T.ROAD / 2; const roadsX = T.zs.map((z) => [z - half, z + half]), roadsZ = T.xs.map((x) => [x - half, x + half]);
    for (const b of bs) { const bx = b.box; if (!bx || !isFinite(bx.min.x + bx.max.x + bx.min.z + bx.max.z + bx.max.y)) { P('bad box ' + b.id + ' ' + b.kind); continue; }
      for (const [a, c] of roadsX) if (Math.min(bx.max.z - a, c - bx.min.z) > .5 && bx.min.z < c && bx.max.z > a && bx.max.x - bx.min.x > 1 && bx.min.x > T.ext[0] && bx.max.x < T.ext[1]) P(`${b.kind} #${b.id} overlaps an east-west road by ${Math.min(bx.max.z - a, c - bx.min.z).toFixed(1)} (box z ${bx.min.z.toFixed(0)}..${bx.max.z.toFixed(0)}, road ${a.toFixed(0)}..${c.toFixed(0)})`);
      for (const [a, c] of roadsZ) if (Math.min(bx.max.x - a, c - bx.min.x) > .5 && bx.min.x < c && bx.max.x > a && bx.min.z > T.ext[2] && bx.max.z < T.ext[3]) P(`${b.kind} #${b.id} overlaps a north-south road by ${Math.min(bx.max.x - a, c - bx.min.x).toFixed(1)}`); }
    for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const A = bs[i].box, B = bs[j].box; if (!A || !B) continue; const ox = Math.min(A.max.x, B.max.x) - Math.max(A.min.x, B.min.x), oz = Math.min(A.max.z, B.max.z) - Math.max(A.min.z, B.min.z); if (ox > 1.5 && oz > 1.5) P(`overlap ${bs[i].kind}#${bs[i].id} / ${bs[j].kind}#${bs[j].id} (${ox.toFixed(1)}x${oz.toFixed(1)})`); }
    // 2) NaN geometry anywhere in the scene
    let nan = 0, tris = 0, meshes = 0; T.root.traverse((o) => { if (o.isMesh) { meshes++; const p = o.geometry.attributes.position; tris += p.count / 3; for (let k = 0; k < p.array.length; k += 97) if (!isFinite(p.array[k])) { nan++; break; } } }); if (nan) P(nan + ' meshes with NaN positions'); rec.meshes = meshes; rec.tris = Math.round(tris);
    // 3) editable mode really lets a building move; frozen mode default is a few dozen meshes
    const b0 = bs[0], y0 = b0.group.position.y; b0.group.position.y += 5; b0.group.updateMatrixWorld(true); const moved = new THREE.Box3().setFromObject(b0.group).min.y - b0.box.min.y; if (Math.abs(moved - 5) > .01) P('editable building did not move (' + moved + ')'); b0.group.position.y = y0; b0.group.visible = false; if (b0.group.visible) P('hide failed'); b0.group.visible = true;
    const F = buildTown(theme, seed); let fm = 0; F.root.traverse((o) => { if (o.isMesh) fm++; }); rec.frozenMeshes = fm; if (fm > 900) P('frozen scene has ' + fm + ' meshes (expected a few hundred at most)');
    // 4) sim: runs, deterministic, no NaN, cars stay on lanes, no two cars overlap in a lane
    const mk = () => { const sc2 = new THREE.Scene(), s = createSim(F, sc2, { seed: 5, center: [0, 0], radius: 150, cars: 60, peds: 40 }); return s; };
    const s1 = mk(), s2 = mk(); s1.advance(40); s2.advance(10); s2.advance(40); const diff = s1.cars.reduce((m, c, i) => Math.max(m, Math.abs(c.s - s2.cars[i].s)), 0); if (diff > 1e-6) P('sim not deterministic (diff ' + diff + ')'); rec.cars = s1.cars.length; rec.peds = s1.walkers.length;
    if (s1.cars.some((c) => !isFinite(c.s + c.v))) P('NaN car state');
    for (const l of s1.lanes) { const cs = l.cars.slice().sort((a, b) => a.s - b.s); for (let i = 1; i < cs.length; i++) { const gap = cs[i].s - cs[i - 1].s - (cs[i].len + cs[i - 1].len) / 2; if (gap < -1) P(`cars overlap in a lane by ${(-gap).toFixed(1)}`); } }
    { let hits = 0, worst = 99; for (const w of s1.walkers) for (const sg of w.segs) for (let u = 0; u <= sg.len; u += 1.5) { const f = u / sg.len, x = sg.ax[0] + (sg.bx[0] - sg.ax[0]) * f, z = sg.ax[1] + (sg.bx[1] - sg.ax[1]) * f;
      for (const [ox, oz, r] of T.obst) { const d = Math.hypot(ox - x, oz - z); if (d < .5 * r + .45) { hits++; worst = Math.min(worst, d); if (hits < 6) console.log('hit', w.kind, ox.toFixed(1), oz.toFixed(1), x.toFixed(1), z.toFixed(1), r.toFixed(1)); } } } if (hits) P(`pedestrian paths pass through ${hits} sampled prop positions (closest ${worst.toFixed(1)})`); }
    { // pedestrians: crossers only step into a road while that road's cars are held, visitors really go in and come out, nobody stands in a lane of cars
      const s3 = mk(); let bad = 0, crossed = 0, visits = 0, inCar = 0; const lightOf = (t) => { const f = (tt) => (tt < 9 ? 'g' : tt < 11 ? 'y' : 'r'), tx = ((t % 25) + 25) % 25; return { x: f(tx), z: f((tx + 12.5) % 25) }; };
      for (let t = 0; t <= 150; t += .2) { s3.advance(t); const L = lightOf(t); for (const w of s3.walkers) { const sg = w.segs[w.i]; if (sg.cross && w.u > .3 && w.u < sg.len - .3 && L[sg.cross] === 'g') bad++; if (sg.cross && w.u > .3 && w.u < sg.len - .3) for (const c of s3.cars) { if (Math.abs(c.g.position.x - w.wx) < c.len / 2 + 1 && Math.abs(c.g.position.z - w.wz) < c.len / 2 + 1 && Math.hypot(c.g.position.x - w.wx, c.g.position.z - w.wz) < 3.6) inCar++; } } }
      console.log('hit ring', JSON.stringify(s3.walkers.filter((w) => w.doors && w.doors.length).map((w) => [w.i, +w.u.toFixed(1), w.mode, w.last, w.sp.toFixed(1), w.segs[w.i].side])));
      for (const w of s3.walkers) { crossed += w.crossed; visits += w.visits; } if (inCar) P(`${inCar} walker-frames with a car within 3.6 units of a crossing pedestrian`); if (bad) P(`${bad} walker-frames crossing a road while its traffic had a green`); rec.crossings = crossed; rec.visits = visits; rec.crossers = s3.walkers.filter((w) => w.kind === 'cross').length; if (rec.crossers && !crossed) P('crossing pedestrians never crossed in 150 s');
    }
    { const w = s1.walkers.find((w) => w.doors && w.doors.length); if (w) console.log('hit w', JSON.stringify(w.doors), JSON.stringify(w.segs.map((g) => [g.ax, g.bx, g.side])), w.i, w.u, w.sp); }
    console.log('hit doors', s1.walkers.filter((w) => w.kind === 'ring').length, s1.walkers.filter((w) => w.doors && w.doors.length).length, T.buildings.length, 0);
    if (s1.walkers.some((w) => !isFinite(w.c.group.position.x))) P('NaN ped');
    scene.remove(T.root);
  } catch (e) { P('EXCEPTION ' + e.message); }
  out.push(rec);
}
window.__qa = out; window.__done = true;
