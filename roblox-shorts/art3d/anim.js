import * as THREE from 'three';
import { makeRey } from './rig.js';
import { CLIPS, poseAt, distAt, blinkAt, TOTAL, STARTS } from './motion.js';

const q = new URLSearchParams(location.search); const W = +q.get('w') || 720, H = +q.get('h') || 1280, FPS = +q.get('fps') || 30;
const out = document.getElementById('out'); out.width = W; out.height = H; const ctx = out.getContext('2d');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#d9edff', 32, 85);
scene.add(new THREE.HemisphereLight('#e2eeff', '#e8d8c4', 1.05));
const key = new THREE.DirectionalLight('#fff3e2', 2.7); key.position.set(4, 12, 9); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -9, right: 9, top: 12, bottom: -6, near: 1, far: 40 }); key.shadow.bias = -.0004; key.shadow.normalBias = .03; scene.add(key);
const rim = new THREE.DirectionalLight('#a9ccff', 1.1); rim.position.set(-6, 6, -6); scene.add(rim);

// ---- town backdrop: road that scrolls under Rey, houses/trees that scroll behind ----
const roadTex = (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#5b606a'; g.fillRect(0, 0, 1024, 512); for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${Math.random() > .5 ? '255,255,255' : '0,0,0'},.04)`; g.fillRect(Math.random() * 1024, Math.random() * 512, 3, 3); }
  g.fillStyle = '#e9c935'; [0, 512].forEach((x) => g.fillRect(x + 40, 244, 300, 18)); g.fillStyle = '#d5d9df'; g.fillRect(0, 0, 1024, 40); g.fillRect(0, 472, 1024, 40);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(6, 1); t.anisotropy = 8; return t; })();
const road = new THREE.Mesh(new THREE.PlaneGeometry(96, 22), new THREE.MeshStandardMaterial({ map: roadTex, roughness: .9 })); road.rotation.x = -Math.PI / 2; road.position.set(0, 0, 1); road.receiveShadow = true; scene.add(road);
const walk = new THREE.Mesh(new THREE.PlaneGeometry(96, 30), new THREE.MeshStandardMaterial({ color: '#b9c7a6', roughness: 1 })); walk.rotation.x = -Math.PI / 2; walk.position.set(0, -.02, -25); walk.receiveShadow = true; scene.add(walk);
const town = new THREE.Group(); scene.add(town); const SPAN = 48;
const pal = ['#f4c7a1', '#a8d4f0', '#f2a6a6', '#c3e2b0', '#f6e08f', '#c9b5ea'];
function house(x, z, i) { const g = new THREE.Group(); const w = 7 + (i % 3), h = 5 + (i % 2) * 1.5, d = 6;
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: pal[i % pal.length], roughness: .85 })); body.position.y = h / 2; body.castShadow = body.receiveShadow = true; g.add(body);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * .78, 3, 4), new THREE.MeshStandardMaterial({ color: '#7a4a3a', roughness: .8 })); roof.rotation.y = Math.PI / 4; roof.position.y = h + 1.5; roof.castShadow = true; g.add(roof);
  for (let k = 0; k < 2; k++) { const win = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.5, .1), new THREE.MeshStandardMaterial({ color: '#bfe6ff', emissive: '#6aa9d8', emissiveIntensity: .25 })); win.position.set(-w / 4 + k * w / 2, h * .6, d / 2 + .05); g.add(win); }
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, .1), new THREE.MeshStandardMaterial({ color: '#8a5a3a' })); door.position.set(0, 1.1, d / 2 + .05); g.add(door); g.position.set(x, 0, z); return g; }
function tree(x, z) { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.CylinderGeometry(.25, .35, 2.2, 8), new THREE.MeshStandardMaterial({ color: '#7a5330' })); t.position.y = 1.1; t.castShadow = true; g.add(t);
  const f = new THREE.Mesh(new THREE.SphereGeometry(1.7, 14, 12), new THREE.MeshStandardMaterial({ color: '#4fa65c', roughness: .9 })); f.position.y = 3.6; f.castShadow = true; g.add(f); g.position.set(x, 0, z); return g; }
for (let c = -1; c <= 1; c++) { for (let i = 0; i < 6; i++) { town.add(house(c * SPAN + i * 8 - 20, -14, i + c * 6)); } for (let i = 0; i < 4; i++) town.add(tree(c * SPAN + i * 12 - 18, -8.5)); }

const rey = makeRey(); scene.add(rey.group); rey.group.rotation.order = 'YXZ';
const hairBase = rey.parts.hair.position.clone();
const cam = new THREE.PerspectiveCamera(30, W / H, .1, 200);

function lab(t, name, sub, p) {
  ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,.88)'; const pw = W - 70, ph = 118; const x = 35, y = 40; ctx.beginPath(); ctx.roundRect(x, y, pw, ph, 22); ctx.fill();
  ctx.fillStyle = '#12233b'; ctx.font = `bold ${Math.round(W * .05)}px Arial`; ctx.fillText(name, W / 2, y + 52); ctx.fillStyle = '#4c5e78'; ctx.font = `${Math.round(W * .033)}px Arial`; ctx.fillText(sub, W / 2, y + 92);
  ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.font = `${Math.round(W * .028)}px Arial`; ctx.textAlign = 'left'; ctx.fillText(`REY v1 · motion test · ${t.toFixed(1)}s`, 36, H - 30); ctx.restore();
}

window.TOTAL_FRAMES = Math.round(TOTAL * FPS);
window.renderFrame = (i) => {
  const t = i / FPS, { i: si, p } = poseAt(t), dist = distAt(t);
  rey.parts.armL.rotation.set(p.aLx, 0, p.aLz); rey.parts.armR.rotation.set(p.aRx, 0, p.aRz);
  rey.parts.legL.rotation.set(p.lLx, 0, p.lLz); rey.parts.legR.rotation.set(p.lRx, 0, p.lRz);
  rey.group.position.y = p.y; rey.group.rotation.set(p.rx, p.ry, p.rz); rey.group.scale.set(1, p.sy, 1);
  rey.parts.headPivot.rotation.set(p.hx, p.hy, p.hz);
  const vy = (poseAt(t + .02).p.y - poseAt(t - .02).p.y) / .04; rey.parts.hair.position.y = hairBase.y - Math.max(-.12, Math.min(.12, vy * .03));
  rey.setExpression(p.expr, blinkAt(t) && p.expr !== 'laugh' && p.expr !== 'surprised');
  roadTex.offset.x = (dist / 16) % 1; town.position.x = -(dist % SPAN);
  cam.position.set(0, p.camY, p.camZ); cam.lookAt(0, 2.7 + (p.camY - 3.4) * .5, 0);
  renderer.render(scene, cam);
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#74bdf5'); g.addColorStop(.55, '#cfe8fb'); g.addColorStop(1, '#eaf5ff'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(renderer.domElement, 0, 0, W, H); lab(t, CLIPS[si].name, CLIPS[si].sub, p);
  return out.toDataURL('image/jpeg', .93);
};
window.__ready = true;
