import * as THREE from 'three';
import { buildTown } from './town.js';
import { makeRey } from './rig.js';
import { CIVILIANS } from './civilians.js';
const q = new URLSearchParams(location.search); const theme = q.get('theme') || 'maple', view = q.get('view') || 'street', W = +q.get('w') || 1280, H = +q.get('h') || 720, seed = +q.get('seed') || 7;
const cv = document.getElementById('out'); const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace; r.toneMappingExposure = theme === 'night' ? 1.15 : 1.05;
const sc = new THREE.Scene(); const T = buildTown(theme, seed); sc.add(T.root); sc.background = T.background; sc.fog = T.fog;
const cam = new THREE.PerspectiveCamera(42, W / H, .5, 900);
const V = { street: [[-58, 13, 1], [30, 6, -2], 48], aerial: [[-60, 90, 125], [8, 0, -8], 40], hero: [[-14, 5.5, 7], [10, 5, -3], 44], corner: [[22, 12, 78], [22, 6, 0], 44], vertical: [[-9, 6.5, 6], [4, 6, -1], 56] }[view];
if (view === 'hero' || view === 'vertical') { const rey = makeRey(); rey.group.position.set(2, .3, 1); rey.group.rotation.y = -1.15; sc.add(rey.group); rey.parts.armR.rotation.z = 2.5; rey.parts.armR.rotation.x = -.1; rey.setExpression('smile');
  [['gossip', 10, -4, -.9], ['cop', 18, 3.5, -1.2], ['grandma', -4, 9.5, .5]].forEach(([k, x, z, ry]) => { const c = CIVILIANS[k](); c.group.position.set(x, .3, z); c.group.rotation.y = ry; sc.add(c.group); }); }
if (view === 'aerial') T.fog.far *= 3, T.fog.near *= 3; cam.position.set(...V[0]); cam.lookAt(...V[1]); cam.fov = V[2]; cam.updateProjectionMatrix(); r.render(sc, cam); window.__done = true;
