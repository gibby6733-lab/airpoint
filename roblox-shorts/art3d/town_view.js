import * as THREE from 'three';
import { buildTown, populate } from './town.js';
import { makeRey } from './rig.js';
const q = new URLSearchParams(location.search); const theme = q.get('theme') || 'maple', view = q.get('view') || 'street', W = +q.get('w') || 1280, H = +q.get('h') || 720, seed = +q.get('seed') || 7;
const cv = document.getElementById('out'); const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace; r.toneMappingExposure = theme === 'night' ? 1.35 : 1.05;
const sc = new THREE.Scene(); const t0 = performance.now(); const T = buildTown(theme, seed); console.log('build ms', Math.round(performance.now() - t0)); sc.add(T.root); sc.background = T.background; sc.fog = T.fog;
const cam = new THREE.PerspectiveCamera(42, W / H, .5, 2500);
// view: [cameraPos, lookAt, fov, shadowCentre[x,z], shadowRadius, populate[cx,cz,radius,count], withRey]
const V = {
  aerial: [[-250, 260, 290], [0, 0, 10], 40, [0, 0], 330, null],
  street: [[-216, 13, 1], [40, 8, 0], 52, [-60, 0], 170, [-90, 0, 90, 26]],
  downtown: [[-112, 34, -50], [-40, 4, 10], 48, [-40, 0], 120, [-40, 0, 80, 26]],
  park: [[-125, 30, 118], [-48, 9, 38], 46, [-50, 40], 110, [-50, 43, 60, 22]],
  house: [[-70, 7, -79], [-48, 5, -105], 50, [-50, -100], 90, [-55, -86, 40, 8]],
  civic: [[78, 10, 4], [35, 11, -14], 50, [40, -10], 90, [50, 0, 50, 18]],
  corner: [[0, 16, 66], [0, 6, -40], 46, [0, 0], 110, [0, -10, 50, 18]],
  hero: [[22, 5.4, -2.5], [42, 5.4, 1.5], 46, [40, 0], 70, [40, 0, 45, 14], true],
  vertical: [[27, 6.2, -2.5], [39, 5.9, .8], 62, [40, 0], 70, [40, 0, 45, 14], true],
}[view];
if (view === 'aerial') { T.fog.near *= 5; T.fog.far *= 5; }
T.fitSun(V[3][0], V[3][1], V[4]);
if (V[5]) populate(sc, { count: V[5][3], cx: V[5][0], cz: V[5][1], radius: V[5][2], seed: seed + 11 });
if (V[6]) { const rey = makeRey(); rey.group.position.set(38, .5, .8); rey.group.rotation.y = -1.8; sc.add(rey.group); rey.parts.armR.rotation.z = 2.5; rey.parts.armR.rotation.x = -.1; rey.setExpression('smile'); }
cam.position.set(...V[0]); cam.lookAt(...V[1]); cam.fov = V[2]; cam.updateProjectionMatrix(); r.render(sc, cam); window.__done = true;
