// Environment-only multi-angle viewer (no characters): ?view=cafe&old=1&cam=px,py,pz,lx,ly,lz&w=&h=
import * as THREE from 'three';
import { makeLook } from './look.js';
const q = new URLSearchParams(location.search), kind = q.get('view') || 'cafe', W = +q.get('w') || 800, H = +q.get('h') || 600;
const { buildInterior } = await import(q.get('old') === '1' ? './town_interiors_before.js' : './town_interiors.js');
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('out'), antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;
const I = buildInterior(kind, 'maple', 3); r.toneMappingExposure = I.exposure; const sc = new THREE.Scene(); sc.add(I.root); sc.background = I.background;
const c = (q.get('cam') || '0,8,29,0,4.4,-6').split(',').map(Number); const cam = new THREE.PerspectiveCamera(+q.get('fov') || 50, W / H, .5, 400); cam.position.set(c[0], c[1], c[2]); cam.lookAt(c[3], c[4], c[5]);
makeLook(r, sc, cam, W, H, { bloom: .2 }).render(); window.__done = true;
