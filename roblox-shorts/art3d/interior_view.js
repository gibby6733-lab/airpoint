import * as THREE from 'three';
import { makeLook } from './look.js';
import { buildInterior } from './town_interiors.js';
import { makeRey } from './rig.js';
import { CIVILIANS } from './civilians.js';
const q = new URLSearchParams(location.search), theme = q.get('theme') || 'maple', kind = q.get('view') || 'cafe', W = +q.get('w') || 1280, H = +q.get('h') || 720, seed = +q.get('seed') || 3;
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('out'), antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;
const I = buildInterior(kind, theme, seed); r.toneMappingExposure = I.exposure; const sc = new THREE.Scene(); sc.add(I.root); sc.background = I.background;
const rey = makeRey(); rey.group.position.set(...I.spots.rey); rey.group.rotation.y = .25; rey.setExpression('smile'); rey.parts.armR.rotation.z = 2.4; sc.add(rey.group);
const keys = Object.keys(CIVILIANS); (I.spots.civ || []).forEach((p, i) => { const c = CIVILIANS[keys[(seed + i * 3) % keys.length]](); c.group.position.set(...p); c.group.rotation.y = (i % 2 ? .5 : -.5); sc.add(c.group); });
const asp = W / H, vfov = asp >= 1 ? I.camera.fov : 2 * Math.atan(Math.tan(I.camera.fov * Math.PI / 360) * (16 / 9) * .52 / asp) * 180 / Math.PI; // portrait (Shorts): keep ~60% of the set's width, so the vertical fov grows
const cam = new THREE.PerspectiveCamera(vfov, asp, .5, 400); cam.position.set(...I.camera.pos); cam.lookAt(I.camera.look[0], I.camera.look[1] + (asp < 1 ? -2.2 : 0), I.camera.look[2]); makeLook(r, sc, cam, W, H, { bloom: .3 }).render(); window.__done = true;
