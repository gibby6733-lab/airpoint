import * as THREE from 'three';
import { makeLook } from './look.js';
import { buildTown } from './town.js';
import { createSim } from './town_sim.js';
import { makeRey } from './rig.js';
const q = new URLSearchParams(location.search); const theme = q.get('theme') || 'maple', view = q.get('view') || 'street', W = +q.get('w') || 1280, H = +q.get('h') || 720, seed = +q.get('seed') || 7, tNow = +q.get('t') || 6;
const cv = document.getElementById('out'); const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace; r.toneMappingExposure = theme === 'night' ? 1.35 : 1.05;
const sc = new THREE.Scene(); const t0 = performance.now(); const T = buildTown(theme, seed, { editable: q.get('editable') === '1' }); console.log('build ms', Math.round(performance.now() - t0)); sc.add(T.root); sc.background = T.background; sc.fog = T.fog;
const cam = new THREE.PerspectiveCamera(42, W / H, view === 'aerial' ? 8 : .5, 2500);
const { info, xs, zs, ext, ROAD } = T, ctr = (b) => [(b.bx0 + b.bx1) / 2, (b.bz0 + b.bz1) / 2];
const away = info.lakeSide === 'W' ? -1 : 1; // Main St: start at the end away from the lake
const mainEnd = away > 0 ? ext[0] + 25 : ext[1] - 25, mainZ = info.mainZ;
// a 3/4 view over any block: camera sits above the street on its south-west side
const blockView = (b, h = 40, back = 62, fov = 46) => { const [cx, cz] = ctr(b); return { cam: [cx - 48, h, b.bz1 + back], look: [cx, 6, cz + 4], fov, shadow: [cx, cz, 130], pop: [cx, cz, 70, 22] }; };
const rb = (k) => info.res[k % info.res.length], db = (k) => info.down[k % info.down.length];
const heroCfg = { rz: mainZ + ROAD / 2 + 5.5, camZ: mainZ + ROAD / 2 - 3, side: 1 }; let reyX = xs[2] + 40;
if (view === 'hero' || view === 'vertical') { // pick a spot on the Main St sidewalk whose camera line and background are clear of trees/walls
  const hit = (a, b) => { const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), L = D.length(), ray = new THREE.Ray(A, D.normalize()), p = new THREE.Vector3(); return T.buildings.some((bd) => bd.box && ray.intersectBox(bd.box, p) && p.distanceTo(A) < L); };
  // occlusion probe: render a tiny distance image from the candidate camera and check the lens-to-Rey corridor is empty
  const PW = 96, PH = 54, rt = new THREE.WebGLRenderTarget(PW, PH), buf = new Uint8Array(PW * PH * 4), pc = new THREE.PerspectiveCamera(50, PW / PH, .3, 200);
  const dmat = new THREE.ShaderMaterial({ vertexShader: 'varying float d; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); d = length(mv.xyz); gl_Position = projectionMatrix*mv; }', fragmentShader: 'varying float d; void main(){ gl_FragColor = vec4(vec3(min(d/60.,1.)),1.); }', side: THREE.DoubleSide });
  const probe = (cx, cy, cz, tx, ty, tz, D) => { pc.position.set(cx, cy, cz); pc.lookAt(tx, ty, tz); pc.updateMatrixWorld(); sc.overrideMaterial = dmat; const bg = sc.background, fg = sc.fog; sc.background = null; sc.fog = null; T.sun.visible = false; r.setRenderTarget(rt); r.setClearColor(0xffffff, 1); r.clear(); r.render(sc, pc); r.setRenderTarget(null); r.readRenderTargetPixels(rt, 0, 0, PW, PH, buf); sc.overrideMaterial = null; sc.background = bg; sc.fog = fg; T.sun.visible = true;
    let near = 0, tot = 0, tiny = 0; for (let y = 8; y < 46; y++) for (let x = 26; x < 70; x++) { const d = buf[(y * PW + x) * 4] / 255 * 60; tot++; if (d < D - 1.2) near++; } for (let i = 0; i < PW * PH; i++) if (buf[i * 4] / 255 * 60 < 2.5) tiny++;
    return near / tot + 3 * tiny / (PW * PH); };
  let best = null, bestScore = 1e9, tried = 0;
  const rows = zs.slice(1, 4).flatMap((zz) => [[zz, 1], [zz, -1]]);
  outer: for (const [zz, side] of rows) { const rz = zz + side * (ROAD / 2 + 5.5), camZ = zz + side * (ROAD / 2 - .6);
    for (let x = xs[0] + 30; x < xs[4] - 30; x += 6) { if (!xs.every((c) => Math.abs(x - c) > ROAD / 2 + 14)) continue;
      const r0 = [x, 5, rz]; let ok = false; for (const dist of [9, 12, 16, 22, 30]) if (hit(r0, [x, 5, rz + side * dist])) { ok = true; break; }
      if (hit(r0, [x, 5, rz + side * 8]) || !ok) continue; // want a building 9-30 units behind him (a front yard), not a wall or open field
      tried++; const D = Math.hypot(14, rz - camZ);
      const sc0 = probe(x - 14, 5.4, camZ, x, 5, rz, D); if (sc0 < bestScore) { bestScore = sc0; best = { x, rz, camZ, side }; } if (sc0 < .01) break outer; } }
  console.log('hero probes', tried, 'score', bestScore.toFixed(3));
  console.log('hero best', JSON.stringify(best));
  if (best) { reyX = best.x; Object.assign(heroCfg, { rz: best.rz, camZ: best.camZ, side: best.side }); }
}
const reyZ = heroCfg.rz, camZ = heroCfg.camZ, sd = heroCfg.side;
const V = {
  aerial: { cam: [xs[0] - 90, 300, zs[4] + 260], look: [0, 0, 10], fov: 40, shadow: [0, 0, 380], pop: [0, 0, 700, 70] },
  street: { cam: [mainEnd, 13, mainZ + (away > 0 ? 4.2 : -4.2)], look: [mainEnd + away * 240, 8, mainZ], fov: 52, shadow: [mainEnd + away * 110, mainZ, 200], pop: [mainEnd + away * 90, mainZ, 100, 26] },
  downtown: blockView(db(0)), park: blockView(info.park), house: blockView(rb(0), 28, 55), civic: blockView(info.civic), school: blockView(info.school),
  hospital: blockView(info.hospital), mall: blockView(info.mall), church: blockView(info.church), gas: blockView(info.gas),
  corner: { cam: [xs[0] - 28, 30, zs[0] - 28], look: [xs[1], 4, zs[1]], fov: 50, shadow: [xs[1], zs[1], 140], pop: [xs[1], zs[1], 70, 18] },
  corner2: { cam: [xs[4] + 28, 30, zs[4] + 28], look: [xs[3], 4, zs[3]], fov: 50, shadow: [xs[3], zs[3], 140], pop: [xs[3], zs[3], 70, 18] },
  edge: { cam: [xs[4] + 4.2, 9, zs[3]], look: [xs[4], 8, zs[0] - 60], fov: 60, shadow: [xs[4], (zs[0] + zs[3]) / 2, 160], pop: [xs[4], (zs[0] + zs[3]) / 2, 90, 16] },
  hero: { cam: [reyX - 14, 5.4, camZ], look: [reyX + 4, 5.4, reyZ + sd * .8], fov: 46, shadow: [reyX, reyZ, 80], pop: [reyX, reyZ, 80, 14], rey: true },
  vertical: { cam: [reyX - 10, 6.2, camZ], look: [reyX + 1, 5.9, reyZ + sd * .6], fov: 62, shadow: [reyX, reyZ, 80], pop: [reyX, reyZ, 80, 14], rey: true },
}[view];
if (!V) throw new Error('unknown view ' + view);
if (view === 'aerial') { T.fog.near *= 5; T.fog.far *= 5; }
T.fitSun(V.shadow[0], V.shadow[1], V.shadow[2]);
const sim = createSim(T, sc, { seed: seed + 11, center: [V.pop[0], V.pop[1]], radius: V.pop[2] + 40, cars: Math.round(V.pop[3] * 1.1), peds: V.pop[3] }); sim.advance(tNow);
if (V.rey) { const rey = makeRey(); rey.group.position.set(reyX, .5, reyZ + sd * .8); rey.group.rotation.y = sd > 0 ? -1.8 : -1.34; sc.add(rey.group); rey.parts.armR.rotation.z = 2.5; rey.parts.armR.rotation.x = -.1; rey.setExpression('smile'); }
if (q.get('hide')) { T.buildings.filter((b) => b.kind.startsWith(q.get('hide'))).forEach((b) => { b.group.visible = false; }); }
cam.position.set(...V.cam); cam.lookAt(...V.look); cam.fov = V.fov; cam.updateProjectionMatrix(); if (q.get('look') === '0') r.render(sc, cam); else makeLook(r, sc, cam, W, H).render(); window.__done = true; window.__T = T;
