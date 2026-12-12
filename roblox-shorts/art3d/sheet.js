import * as THREE from 'three';
import { makeRey, EXPRESSIONS } from './rig.js';

const mode = new URLSearchParams(location.search).get('mode') || 'turnaround';
const VW = 560, VH = 900;
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight('#dfeaff', '#f3e2cf', 1.15));
const key = new THREE.DirectionalLight('#fff2e0', 2.6); key.position.set(1.5, 12, 7); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 12; key.shadow.blurSamples = 25; key.shadow.bias = -0.0004; key.shadow.normalBias = .03;
Object.assign(key.shadow.camera, { left: -10, right: 10, top: 12, bottom: -8, near: 1, far: 40 }); scene.add(key);
const rim = new THREE.DirectionalLight('#9ec4ff', 1.3); rim.position.set(-6, 5, -6); scene.add(rim);
const fill = new THREE.DirectionalLight('#ffe9d6', .6); fill.position.set(-6, 3, 6); scene.add(fill);
const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.ShadowMaterial({ opacity: .13 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

const rey = makeRey(); scene.add(rey.group);

function shot(cam, w, h, x, y, ctx, bg) {
  renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  renderer.setClearColor(0x000000, 0); renderer.render(scene, cam);
  ctx.drawImage(renderer.domElement, x, y, w, h);
}
function bgPanel(ctx, x, y, w, h) {
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#cfe6fb'); g.addColorStop(1, '#f3f8fd');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  const r = ctx.createRadialGradient(x + w / 2, y + h * .93, 5, x + w / 2, y + h * .93, w * .55); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = r; ctx.fillRect(x, y, w, h);
}
const out = document.getElementById('out'); const ctx = out.getContext('2d');
const title = (t, sub, W) => { ctx.fillStyle = '#142033'; ctx.font = 'bold 54px Arial'; ctx.textAlign = 'center'; ctx.fillText(t, W / 2, 70); ctx.fillStyle = '#51627a'; ctx.font = '26px Arial'; ctx.fillText(sub, W / 2, 112); };

if (mode === 'turnaround') {
  const views = [['FRONT', 0], ['3/4', .6], ['SIDE', Math.PI / 2], ['BACK', Math.PI]];
  const W = VW * 4 + 50 * 5, H = VH + 190; out.width = W; out.height = H;
  ctx.fillStyle = '#e8f1fa'; ctx.fillRect(0, 0, W, H); title('REY — Locked Design v1 · Turnaround', 'R6 blocky rig · relaxed pose · default expression: smile', W);
  const cam = new THREE.PerspectiveCamera(24, VW / VH, .1, 100); cam.position.set(0, 3.0, 17.5); cam.lookAt(0, 2.65, 0);
  views.forEach(([label, ry], i) => {
    const x = 50 + i * (VW + 50), y = 140; bgPanel(ctx, x, y, VW, VH);
    rey.group.rotation.y = ry; shot(cam, VW, VH, x, y, ctx);
    ctx.fillStyle = '#142033'; ctx.font = 'bold 30px Arial'; ctx.textAlign = 'center'; ctx.fillText(label, x + VW / 2, y + VH + 40);
  });
} else if (mode === 'expressions') {
  const S = 520, cols = 3, rows = 2, W = S * cols + 40 * (cols + 1), H = S * rows + 70 * rows + 190; out.width = W; out.height = H;
  ctx.fillStyle = '#e8f1fa'; ctx.fillRect(0, 0, W, H); title('REY — Expression Sheet', 'default = smile · others are story beats', W);
  const cam = new THREE.PerspectiveCamera(20, 1, .1, 100); cam.position.set(1.4, 5.0, 8.6); cam.lookAt(0, 4.5, 0);
  rey.group.rotation.y = -.18;
  EXPRESSIONS.forEach((e, i) => {
    const x = 40 + (i % cols) * (S + 40), y = 140 + Math.floor(i / cols) * (S + 70); bgPanel(ctx, x, y, S, S);
    rey.setExpression(e); shot(cam, S, S, x, y, ctx);
    ctx.fillStyle = '#142033'; ctx.font = 'bold 30px Arial'; ctx.textAlign = 'center'; ctx.fillText(e.toUpperCase(), x + S / 2, y + S + 40);
  });
}
window.__done = true;
