// Asset baseline/close-up viewer: window.renderFrame(i) renders view i of VIEWS (cars, trees, houses, clothing close-ups) so asset quality can be inspected and compared before/after.
import * as THREE from 'three';
import { makeLook } from './look.js';
import { buildTown } from './town.js';
import { CIVILIANS } from './civilians.js';
import { makeRey } from './rig.js';
const q = new URLSearchParams(location.search), W = +q.get('w') || 720, H = +q.get('h') || 1280;
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('out'), antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping;
const cam = new THREE.PerspectiveCamera(40, W / H, .3, 2500), V = (x, y, z) => new THREE.Vector3(x, y, z);
const T = buildTown('maple', 7), sc = new THREE.Scene(); sc.background = T.background; sc.fog = new THREE.Fog('#bfe3ff', 160, 420);
const gnd = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshStandardMaterial({ color: '#6aa84f', roughness: 1 })); gnd.rotation.x = -Math.PI / 2; gnd.receiveShadow = true; sc.add(gnd);
const road = new THREE.Mesh(new THREE.PlaneGeometry(600, 14), new THREE.MeshStandardMaterial({ color: '#3b3d45', roughness: .95 })); road.rotation.x = -Math.PI / 2; road.position.y = .02; road.position.z = 0; road.receiveShadow = true; sc.add(road);
sc.add(new THREE.HemisphereLight('#ffffff', '#9ab07a', .9)); const sun = new THREE.DirectionalLight('#fff1dc', 2.2); sun.position.set(-60, 90, 70); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -90, right: 90, top: 60, bottom: -60, near: 10, far: 300 }); sc.add(sun);
const ox = 0, oz = 0, place = (g, x, z, ry = 0) => { g.position.set(x, .3, z); g.rotation.y = ry; sc.add(g); return g; };
const cars = ['sedan', 'hatch', 'suv', 'pickup', 'van', 'bus'].map((k, i) => place(T.makeCar(k, ['#b23a3a', '#2f5fb0', '#e8e8ec', '#e07b2a', '#2e8b57', '#e0b02a'][i]), -50 + i * 20, 0, 0));
const rey = makeRey(), cop = CIVILIANS.cop(), gr = CIVILIANS.grandma(), bu = CIVILIANS.bully();
[[rey, 0], [cop, 6], [gr, 12], [bu, 18]].forEach(([c, dx]) => { c.group.position.set(-3 + dx, .3, 30); c.pose('relaxed'); sc.add(c.group); });
const tr = [['round', 1], ['pine', 1], ['poplar', 1]].map(([ty, s], i) => { const g = T.makeTree(-40 + i * 24, -40, s, ty); sc.add(g); return g; }); T.makeBush(20, -30, 1); T.makeBush(26, -30, 1); [...T.root.children].slice(-2).forEach((g) => sc.add(g));
const VIEWS = [
  { n: 'sedan side', p: [-50, 3.5, 17], t: [-50, 2.2, 0], fov: 38 },
  { n: 'hatch 3/4', p: [-12, 5, 14], t: [-30, 2.2, 0], fov: 40 },
  { n: 'suv front 3/4', p: [-12, 4.5, 22], t: [-30 + 20 - 20 + 20, 2.2, 0], fov: 40 },
  { n: 'pickup/van row', p: [26, 9, 40], t: [20, 2, 0], fov: 46 },
  { n: 'bus', p: [60, 5, 26], t: [70, 3, 0], fov: 44 },
  { n: 'tree A', p: [-40 + 12, 6, -40 + 20], t: [-40, 7, -40], fov: 46 },
  { n: 'tree B', p: [-16 + 12, 6, -40 + 20], t: [-16, 7, -40], fov: 46 },
  { n: 'tree C', p: [8 + 12, 6, -40 + 20], t: [8, 8, -40], fov: 46 },
  { n: 'bushes', p: [24, 3, -18], t: [23, 1.2, -30], fov: 40 },
  { n: 'Rey clothes', p: [-3, 3.2, 38], t: [-3, 2.9, 30], fov: 34 },
  { n: 'cop clothes', p: [3, 3.2, 38], t: [3, 2.9, 30], fov: 34 },
  { n: 'grandma clothes', p: [9, 3.2, 38], t: [9, 2.9, 30], fov: 34 },
  { n: 'bully clothes', p: [15, 3.2, 38], t: [15, 2.9, 30], fov: 34 },
  { n: 'shoes + pants', p: [0, 1.4, 38], t: [3, 1.2, 30], fov: 40 },
];
window.VIEWS = VIEWS; window.TOTAL_FRAMES = VIEWS.length;
const lk = makeLook(r, sc, cam, W, H, { bloom: .27, threshold: 1.4 });
window.renderFrame = (i) => { const v = VIEWS[i]; cam.position.set(...v.p); cam.up.set(0, 1, 0); cam.fov = v.fov || 40; cam.lookAt(...v.t); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); r.toneMappingExposure = 1; lk.render(); return r.domElement.toDataURL('image/jpeg', .92); };
window.__ready = true;
