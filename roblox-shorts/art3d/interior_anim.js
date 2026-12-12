// Animated interior: slow dolly-in on the set, Rey waves, civilians breathe. Frame-addressable so frames can render in parallel.
import * as THREE from 'three';
import { makeLook } from './look.js';
import { buildInterior } from './town_interiors.js';
import { makeRey } from './rig.js';
import { CIVILIANS } from './civilians.js';
const q = new URLSearchParams(location.search), theme = q.get('theme') || 'maple', kind = q.get('view') || 'cafe', W = +q.get('w') || 1080, H = +q.get('h') || 1920, FPS = +q.get('fps') || 24, DUR = +q.get('dur') || 4, seed = +q.get('seed') || 3;
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('out'), antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;
const I = buildInterior(kind, theme, seed); r.toneMappingExposure = I.exposure; const sc = new THREE.Scene(); sc.add(I.root); sc.background = I.background;
const rey = makeRey(); rey.group.position.set(...I.spots.rey); rey.group.rotation.y = .25; rey.setExpression('smile'); sc.add(rey.group);
const keys = Object.keys(CIVILIANS), civs = (I.spots.civ || []).map((p, i) => { const c = CIVILIANS[keys[(seed + i * 3) % keys.length]](); c.group.position.set(...p); c.group.rotation.y = (i % 2 ? .5 : -.5); sc.add(c.group); return c; });
const asp = W / H, vfov = asp >= 1 ? I.camera.fov : 2 * Math.atan(Math.tan(I.camera.fov * Math.PI / 360) * (16 / 9) * .52 / asp) * 180 / Math.PI;
const cam = new THREE.PerspectiveCamera(vfov, asp, .5, 400); const look = makeLook(r, sc, cam, W, H, { bloom: .26 });
window.TOTAL_FRAMES = Math.round(DUR * FPS);
window.renderFrame = (i) => {
  const t = i / FPS, u = i / Math.max(1, window.TOTAL_FRAMES - 1), e = u * u * (3 - 2 * u), P = I.camera.pos, L = I.camera.look;
  cam.position.set(P[0] + (e - .5) * 3, P[1] - e * .6, P[2] - e * 8); cam.lookAt(L[0] + (e - .5) * 1.5, L[1] + (asp < 1 ? -2.2 : 0), L[2]);
  rey.parts.armR.rotation.z = 2.4 + Math.sin(t * 7) * .28; rey.group.position.y = .5 + Math.abs(Math.sin(t * 2)) * .06;
  civs.forEach((c, k) => { c.parts.armL.rotation.x = c.parts.armR.rotation.x = Math.sin(t * 1.6 + k) * .03; });
  look.render(); return r.domElement.toDataURL('image/jpeg', .92);
};
window.__ready = true;
