import { THREE } from './lib.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';

export function createStudio(renderer, D) {
  RectAreaLightUniformsLib.init();
  const scene = new THREE.Scene();
  // ---- procedural reflection environment: neutral grey room, luminous panels, dark flags
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.42, 0.43, 0.44), side: THREE.BackSide })));
  const panel = (w, h, pos, intensity, color = '#ffffff') => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); env.add(m); return m;
  };
  panel(22, 30, [-26, 30, 22], 7.0);              // key softbox
  panel(20, 20, [28, 14, 18], 3.0, '#e8f0ff');    // fill
  panel(30, 4, [10, 24, -28], 5.0);               // rear rim strip
  panel(26, 26, [0, 38, 0], 3.4);                 // overhead
  panel(3, 16, [-20, 3, 16], 2.6);                // low accent strip
  panel(3, 26, [30, 6, -6], 2.2);                 // vertical strip
  const flag = (w, h, pos) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0x050505, side: THREE.DoubleSide })); m.position.set(...pos); m.lookAt(0, 0, 0); env.add(m); };
  flag(24, 30, [-4, 8, 34]); flag(18, 30, [34, 4, 6]); flag(30, 12, [-24, -4, -26]);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(env, 0.02, 0.1, 100).texture;

  // ---- seamless background gradient + fog-matched floor
  const gc = document.createElement('canvas'); gc.width = 4; gc.height = 512; const g = gc.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#F8F8F7'); gr.addColorStop(0.5, '#F3F4F3'); gr.addColorStop(1, '#DFE2E4');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 512);
  const bg = new THREE.CanvasTexture(gc); bg.colorSpace = THREE.SRGBColorSpace; scene.background = bg;
    const floorY = -1.96;
  // matte studio floor: shadow-catching surface over the cyclorama gradient (no horizon line), plus soft contact occlusion
  const floor = new THREE.Mesh(new THREE.CircleGeometry(90, 64), new THREE.ShadowMaterial({ color: '#2b3138', opacity: 0.20, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = floorY; floor.receiveShadow = true; scene.add(floor);
  const cc = document.createElement('canvas'); cc.width = cc.height = 256; const cg = cc.getContext('2d');
  const rg = cg.createRadialGradient(128, 128, 8, 128, 128, 126); rg.addColorStop(0, 'rgba(30,36,44,0.55)'); rg.addColorStop(0.5, 'rgba(30,36,44,0.22)'); rg.addColorStop(1, 'rgba(30,36,44,0)');
  cg.fillStyle = rg; cg.fillRect(0, 0, 256, 256);
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 7.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cc), transparent: true, depthWrite: false, fog: false }));
  contact.rotation.x = -Math.PI / 2; contact.position.set(0, floorY + 0.004, -0.1); scene.add(contact);
  // ---- five-source studio (positions in multiples of D, aimed at the engine centre)
  const centre = new THREE.Vector3(0, 1.0, 0.3), rects = [];
  const rect = (pos, w, h, rel, tint, name) => {
    const l = new THREE.RectAreaLight(tint, rel, w * D, h * D); l.position.set(pos[0] * D, pos[1] * D, pos[2] * D).add(centre); l.lookAt(centre); l.name = name; l.userData.rel = rel; scene.add(l); rects.push(l); return l;
  };
  const BASE = 9;
  rect([-1.8, 2.3, 1.6], 1.8, 2.6, BASE * 1.0, new THREE.Color('#fff3e6'), 'key');
  rect([2.2, 1.1, 1.3], 1.8, 1.8, BASE * 0.40, new THREE.Color('#eaf1ff'), 'fill');
  rect([0.8, 1.8, -2.0], 2.5, 0.35, BASE * 0.75, new THREE.Color('#ffffff'), 'rim');
  rect([0, 2.8, 0], 2.2, 2.2, BASE * 0.45, new THREE.Color('#ffffff'), 'top');
  rect([-1.3, 0.15, 1.2], 0.25, 1.4, BASE * 0.2, new THREE.Color('#ffffff'), 'accent');
  const sun = new THREE.DirectionalLight('#fff4e8', 1.6); sun.position.set(-1.8 * D, 2.3 * D, 1.6 * D).add(centre); sun.target.position.copy(centre);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; const R = 11; sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 1; sc.far = 60; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 5;
  scene.add(sun, sun.target);
  const sweep = new THREE.RectAreaLight('#ffffff', 0, 0.5, 6); scene.add(sweep); // moving strip, Scene 1
  function setLight(b, sw) { // b = real studio light level 0..1 (not a fade)
    for (const l of rects) l.intensity = l.userData.rel * b;
    sun.intensity = 1.6 * b; scene.environmentIntensity = 0.55 * b; scene.backgroundIntensity = b;
    contact.material.opacity = Math.min(1, b * 1.2); contact.position.y = floorY + 0.004 + (sw.lift ?? 0);
    sweep.intensity = sw.i; sweep.position.set(sw.x, 3.6, 3.2); sweep.lookAt(sw.x * 0.2, 1.5, -0.5);
  }
  return { scene, setLight, floorY };
}
