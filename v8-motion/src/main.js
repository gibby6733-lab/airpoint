import { THREE } from './lib.js';
import { buildEngine } from './engine.js';
import { createStudio } from './studio.js';
import { stateAt, cameraAt, prepareKeys, fStopAt } from './timeline.js';
import { createPost } from './post.js';
let ctx;
window.init = (W = 1080, H = 1920) => {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0; renderer.localClippingEnabled = true;
  document.body.style.margin = 0; document.body.appendChild(renderer.domElement);
  const eng = buildEngine(); const world = new THREE.Group(); world.scale.setScalar(0.01); world.add(eng.root);
  const D = 7.0; const studio = createStudio(renderer, D); studio.scene.add(world);
  eng.update(stateAt(0)); world.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(eng.root);
  const cam = new THREE.PerspectiveCamera(30, W / H, 0.2, 200);
  const vfov = (lens) => 2 * Math.atan(18 / lens) * 180 / Math.PI;
  const place = (c, root) => {
    const az = c.az * Math.PI / 180, el = c.el * Math.PI / 180, d = c.dist * 0.01;
    const tg = new THREE.Vector3(c.tg[0], c.tg[1], c.tg[2]).multiplyScalar(0.01); tg.y += root.y;
    cam.fov = vfov(c.lens); cam.aspect = ctx ? ctx.W / ctx.H : W / H; cam.near = Math.max(0.05, d * 0.04); cam.far = 200; cam.updateProjectionMatrix();
    cam.position.set(tg.x + d * Math.sin(az) * Math.cos(el), tg.y + d * Math.sin(el), tg.z + d * Math.cos(az) * Math.cos(el));
    cam.up.set(0, 1, 0); cam.lookAt(tg); cam.updateMatrixWorld(true);
  };
  const corners = []; for (const x of [bounds.min.x, bounds.max.x]) for (const y of [bounds.min.y, bounds.max.y]) for (const z of [bounds.min.z, bounds.max.z]) corners.push(new THREE.Vector3(x, y, z));
  const fitDist = (k) => { let lo = 300, hi = 20000;
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; place({ az: k.az, el: k.el, lens: k.lens, tg: k.tg, dist: m }, { y: 0 });
      let mn = 9, mx = -9; for (const c of corners) { const p = c.clone().project(cam); mn = Math.min(mn, p.x); mx = Math.max(mx, p.x); }
      ((mx - mn) / 2 > k.frac) ? (lo = m) : (hi = m); }
    return (lo + hi) / 2; };
  const post = createPost(renderer, W, H);
  ctx = { renderer, eng, world, studio, cam, place, W, H, post };
  prepareKeys(fitDist);
  return { D, bounds: [bounds.min.x, bounds.min.y, bounds.min.z, bounds.max.x, bounds.max.y, bounds.max.z].map((v) => +v.toFixed(2)) };
};
window.renderFrame = (n, override, opts = {}) => {
  const { renderer, eng, studio, cam, place, world, post } = ctx;
  const t = n / 30, st = stateAt(t);
  eng.update(st); eng.root.position.y = st.engineY; world.updateMatrixWorld(true);
  studio.setLight(st.brightness, st.sweep);
  const c = override ?? cameraAt(t); place(c, { y: st.engineY * 0.01 });
  post.render(studio.scene, cam, { fNumber: fStopAt(t), focusMM: c.dist, lensMM: c.lens, ao: opts.ao ?? true, dof: opts.dof ?? true, aoRadius: 0.28 });
  return { frame: n, t, rpm: +st.rpm.toFixed(1), calls: renderer.info.render.calls, tris: renderer.info.render.triangles };
};
