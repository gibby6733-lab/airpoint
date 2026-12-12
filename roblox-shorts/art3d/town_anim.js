// Animated town flythrough: traffic with working lights, pedestrians, spinning Ferris wheel. Frame-addressable, so it renders in parallel.
import * as THREE from 'three';
import { makeLook } from './look.js';
import { buildTown } from './town.js';
import { createSim } from './town_sim.js';
const q = new URLSearchParams(location.search), W = +q.get('w') || 720, H = +q.get('h') || 1280, FPS = +q.get('fps') || 24, DUR = +q.get('dur') || 12, theme = q.get('theme') || 'maple', seed = +q.get('seed') || 7;
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('out'), antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace; r.toneMappingExposure = theme === 'night' ? 1.35 : 1.05;
const sc = new THREE.Scene(), T = buildTown(theme, seed); sc.add(T.root); sc.background = T.background; sc.fog = T.fog; T.fog.near *= 1.6; T.fog.far *= 1.6;
const cam = new THREE.PerspectiveCamera(W < H ? 62 : 48, W / H, .5, 2500);
const { info, ext } = T, mainZ = info.mainZ, A = info.lakeSide === 'W' ? -1 : 1, L = A > 0 ? ext[0] + 25 : ext[1] - 25, d = A, lane = mainZ + d * 4.2;
const sim = createSim(T, sc, { seed: seed + 11, center: [0, 0], radius: 900, cars: 110, peds: 90 });
// camera path (time, position, look-at): high arc in, swoop down onto Main St, then glide along it above the traffic
const K = [[0, [L - A * 30, 120, mainZ + 150], [L + d * 120, 0, mainZ]], [3.2, [L + d * 20, 46, mainZ + 70], [L + d * 200, 4, mainZ]], [6, [L + d * 95, 12, lane], [L + d * 260, 6, mainZ]], [9, [L + d * 215, 9, lane], [L + d * 380, 6, mainZ]], [DUR, [L + d * 330, 9, lane], [L + d * 480, 7, mainZ + A * 10]]];
const cp = new THREE.CatmullRomCurve3(K.map((k) => new THREE.Vector3(...k[1])), false, 'centripetal'), cl = new THREE.CatmullRomCurve3(K.map((k) => new THREE.Vector3(...k[2])), false, 'centripetal');
const ease = (u) => u * u * (3 - 2 * u), tmp = new THREE.Vector3();
window.TOTAL_FRAMES = Math.round(DUR * FPS);
window.renderFrame = (n) => { const t = n / FPS; sim.advance(t); const u = t / DUR; // map time -> curve parameter by keyframe times so speed follows the keyframes
  let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const f = ease(Math.min(1, Math.max(0, (t - K[i][0]) / (K[i + 1][0] - K[i][0])))), s = (i + f) / (K.length - 1);
  cp.getPoint(s, tmp); cam.position.copy(tmp); cl.getPoint(s, tmp); cam.lookAt(tmp); cam.updateMatrixWorld(); const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
  T.fitSun(cam.position.x + fwd.x * 70, cam.position.z + fwd.z * 70, cam.position.y > 30 ? 330 : 160); (window.__look ||= makeLook(r, sc, cam, W, H)).render(); return r.domElement.toDataURL('image/jpeg', .92); };
window.__ready = true;
