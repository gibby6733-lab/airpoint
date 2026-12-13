import * as THREE from 'three';
import { makeLook } from './look.js';
import { makeCreature, makeNightStreet, makeBedroom, makePark, makeHouse, makeLadder, makeLantern } from './hero.js';
import { CIVILIANS } from './civilians.js';
const q = new URLSearchParams(location.search), W = +q.get('w') || 540, H = +q.get('h') || 960;
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('out'), antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping;
const cam = new THREE.PerspectiveCamera(40, W / H, .3, 2500);
const mk = (root, bg, fog) => { const s = new THREE.Scene(); s.add(root); s.background = bg; if (fog) s.fog = fog; return s; };
const night = makeNightStreet(), sN = mk(night.root, night.background, night.fog);
const cr = makeCreature(); cr.group.position.set(-17, 15.5, -6); cr.group.rotation.y = PI_(1.2); function PI_(k) { return Math.PI * k / 2; } night.root.add(cr.group); cr.group.scale.setScalar(.9);
const bed = makeBedroom(), sB = mk(bed.root, bed.background);
const park = makePark(), sP = mk(park.root, park.background, park.fog);
// cast lineup scene: park scene reused
const names = ['stripe_kid', 'bee_kid', 'plaid_dad', 'yellow_mom', 'pj_girl', 'pj_boy', 'elder', 'gossip'];
names.forEach((n, i) => { const c = CIVILIANS[n](); c.group.position.set(-17.5 + i * 5, 0, 24); c.group.rotation.y = Math.PI; c.pose('relaxed'); park.root.add(c.group); });
const hl = (c, e) => { c.setExpression(e); };
const views = [
  ['street wide', sN, [-5, 3, 30], [-8, 11, -20], 55], ['creature low', sN, [-8, 2, 6], [-17, 15, -6], 50], ['creature head', sN, [-13, 14, 2], [-17, 15.6, -5], 38], ['haunted', sN, [4, 5, -50], [0, 7, -78], 50],
  ['bedroom', sB, [0, 8, 6], [0, 3, -6], 55], ['bed close', sB, [0, 6, 0], [0, 3, -3], 45], ['window', sB, [0, 5.5, 2], [0, 5.6, -7], 40], ['park', sP, [0, 14, 60], [0, 5, 0], 45],
  ['cast', sP, [0, 6, 40], [0, 4, 24], 40], ['cast L', sP, [-12, 5, 34], [-12, 4.5, 24], 30], ['cast R', sP, [12, 5, 34], [12, 4.5, 24], 30], ['gaz', sP, [0, 4, 20], [0, 5, 0], 50],
];
let which = 0; const lk = makeLook(r, sN, cam, W, H, { bloom: .27, threshold: 1.4 });
window.SHOTS = views.map((v) => v[0]); window.TOTAL_FRAMES = views.length;
window.renderFrame = (i) => { const v = views[i]; cam.fov = v[4]; cam.position.set(...v[2]); cam.lookAt(...v[3]); cam.updateProjectionMatrix(); lk.setScene(v[1]); lk.render(); return r.domElement.toDataURL('image/jpeg', .9); };
window.__ready = true;
