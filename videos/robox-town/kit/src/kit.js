import { THREE, M as Mat, rbox, sph, cyl, at, grp, sign, sprite, canvasTex, textLines, character, duck } from './world.js';
import { tree, cow, town, clockTower, house, lampPost } from './globe.js';
import { livingRoom, stars } from './santa.js';
import { DUR, K, INS, WORDS } from './words.js';
import { clamp01 as C, lerp as L, easeOutBack, easeInOutCubic as E3, seededRand, drawSpeedLines } from './base.js';
const S = Math.sin, PI = Math.PI, out3 = x => 1 - Math.pow(1 - C(x), 3), sm = (a, b, x) => { x = C((x - a) / (b - a)); return x * x * (3 - 2 * x); }, dec = (t, a, k = 6) => t >= a ? Math.exp(-(t - a) * k) : 0;
const T = t => t / K + INS.reduce((s, [a, d]) => s + (t > a ? d : 0), 0);
const mesh = (g, m) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; return x; };
export { THREE, Mat, rbox, sph, cyl, at, grp, sign, sprite, canvasTex, textLines, character, duck, tree, cow, town, clockTower, house, lampPost, livingRoom, stars, C, L, easeOutBack, E3, seededRand, S, PI, out3, sm, dec, T, mesh, DUR };

/* plain indoor set: walls, floor, skirting */
export function interior({ wall = 0x59b7c9, stripe = 0x66c2d3, floor = ['#f4ead6', '#e3d3b5'], trim = 0xfff4e2, w = 22, h = 14, z = -5.4, ceil = 0xfff4e2 } = {}) {
  const g = new THREE.Group(), hx = c => '#' + c.toString(16).padStart(6, '0');
  const wp = canvasTex(256, 256, c => { c.fillStyle = hx(wall); c.fillRect(0, 0, 256, 256); c.fillStyle = hx(stripe); c.fillRect(0, 0, 64, 256); c.fillRect(128, 0, 64, 256); }); wp.wrapS = wp.wrapT = THREE.RepeatWrapping;
  const fl = canvasTex(256, 256, c => { c.fillStyle = floor[0]; c.fillRect(0, 0, 256, 256); c.fillStyle = floor[1]; c.fillRect(0, 0, 128, 128); c.fillRect(128, 128, 128, 128); }); fl.wrapS = fl.wrapT = THREE.RepeatWrapping; fl.repeat.set(w / 3, 34 / 3);
  const pl = (a, b, x, y, zz, ry, rx, m) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(a, b), m); q.receiveShadow = true; q.position.set(x, y, zz); q.rotation.set(rx, ry, 0); g.add(q); return q; };
  const wm = a => { const t = wp.clone(); t.repeat.set(a / 3, 1); return new THREE.MeshStandardMaterial({ map: t, roughness: .95 }); };
  pl(w, h, 0, h / 2, z, 0, 0, wm(w)); pl(34, h, -w / 2, h / 2, z + 17, PI / 2, 0, wm(34)); pl(34, h, w / 2, h / 2, z + 17, -PI / 2, 0, wm(34));
  pl(w, 34, 0, 0, z + 17, 0, -PI / 2, new THREE.MeshStandardMaterial({ map: fl, roughness: .5 })); pl(w, 34, 0, h, z + 17, 0, PI / 2, Mat(ceil, { roughness: .95 }));
  g.add(at(rbox(w, .6, .2, trim, .05), 0, .3, z + .1)); return g;
}
export const paper = (w, h, lines, o = {}) => { const g = grp(rbox(w, h, .05, 0xf4e3bd, .02, { roughness: .9 })), bg = o.bg || '#fdf6e0'; const p = new THREE.Mesh(new THREE.PlaneGeometry(w * .98, h * .98), new THREE.MeshStandardMaterial({ roughness: .9, map: canvasTex(900, Math.round(900 * h / w), (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); if (o.e !== 0) { c.strokeStyle = o.e || '#d8343f'; c.lineWidth = 18; c.strokeRect(16, 16, W - 32, H - 32); } textLines(c, W, H, lines, { size: 90, color: '#23344f' }); if (o.draw) o.draw(c, W, H); }) })); p.position.z = .032; g.add(p); return g; };
/* self-lit screen */
export const screen = (w, h, lines, { bg = '#10202e', edge = 0x2c3b46, color = '#7dffb0' } = {}) => { const g = grp(rbox(w + .3, h + .3, .3, edge, .1)); const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(800, Math.round(800 * h / w), (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); textLines(c, W, H, lines, { size: 150, color }); }) })); p.position.z = .16; g.add(p); return g; };
export function car(c = 0xff5d6c) {
  const g = new THREE.Group(), b = new THREE.Group(); g.add(b); b.add(at(rbox(2.0, .85, 3.9, c, .28), 0, .95, 0), at(rbox(1.75, .8, 2.0, c, .28), 0, 1.65, -.25), at(rbox(1.5, .5, .1, 0xbfe6ff, .05, { roughness: .1 }), 0, 1.68, .76), at(rbox(1.5, .5, .1, 0xbfe6ff, .05, { roughness: .1 }), 0, 1.68, -1.26), at(rbox(1.8, .5, 1.5, 0xbfe6ff, .05, { roughness: .1 }), 0, 1.68, -.25), at(rbox(2.06, .2, .16, 0xe8edf2, .06), 0, .68, 1.95), at(rbox(2.06, .2, .16, 0xe8edf2, .06), 0, .68, -1.95));
  g.hl = []; for (const s of [-1, 1]) { const m = new THREE.MeshStandardMaterial({ color: 0xfff6cf, emissive: 0xffe08a, emissiveIntensity: .4 }), l = mesh(new THREE.SphereGeometry(.22, 14, 10), m); b.add(at(l, s * .66, 1.05, 1.92)); g.hl.push(m); b.add(at(rbox(.36, .2, .08, 0xe03131, .04), s * .66, 1.05, -1.96)); }
  g.wh = []; for (const x of [-.98, .98]) for (const z of [-1.2, 1.2]) { const w = new THREE.Group(), a = cyl(.46, .46, .36, 0x23232b, 20); a.rotation.z = PI / 2; const d = cyl(.22, .22, .4, 0xe8edf2, 6); d.rotation.z = PI / 2; w.add(a, d); g.add(at(w, x, .46, z)); g.wh.push(w); } g.body = b; return g;
}
export const barrel = () => grp(at(cyl(.85, .7, 1.7, 0x7b8794, 20, { metalness: .4 }), 0, .85, 0), at(cyl(.92, .92, .14, 0x5c6675, 20, { metalness: .4 }), 0, 1.7, 0));
export const battery = () => { const g = grp(at(cyl(.8, .8, 2.3, 0x23232b, 30, { roughness: .25 }), 0, 1.15, 0), at(cyl(.81, .81, .8, 0xffb01f, 30, { metalness: .5, roughness: .25 }), 0, 1.95, 0), at(cyl(.3, .3, .24, 0xd8dee6, 18, { metalness: .7, roughness: .25 }), 0, 2.45, 0)); const p = mesh(new THREE.PlaneGeometry(.8, .8), new THREE.MeshBasicMaterial({ transparent: true, map: canvasTex(256, 256, c => { c.fillStyle = '#23344f'; c.fillRect(105, 40, 46, 176); c.fillRect(40, 105, 176, 46); }) })); p.castShadow = false; g.add(at(p, 0, 1.95, .86)); const b = mesh(new THREE.PlaneGeometry(.9, .9), new THREE.MeshBasicMaterial({ transparent: true, map: canvasTex(256, 256, c => { c.fillStyle = '#ffd93b'; c.beginPath(); [[150, 10], [50, 150], [120, 150], [100, 246], [206, 100], [134, 100]].forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.fill(); }) })); b.castShadow = false; g.add(at(b, 0, .82, .86)); return g; };
export function clouds2(n = 14, seed = 4) { const g = new THREE.Group(), r = seededRand(seed); const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0x8899bb, emissiveIntensity: .35 }); for (let i = 0; i < n; i++) { const c = new THREE.Group(); for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), m), u = (k / 5 - .5) * 2; s.position.set(u * 2.6, (1 - u * u) * .7 * r(), (r() - .5) * 1.2); s.scale.setScalar(.8 + (1 - u * u) * .8); c.add(s); } c.position.set((r() - .5) * 26, (r() - .5) * 40, -4 - r() * 18); c.scale.setScalar(.8 + r() * 1); g.add(c); } g.mat = m; return g; }

/* green: ordinary (not winter) town. Default keeps the winter look of the first two videos */
function leafyTree() { const g = grp(at(cyl(.42, .6, 3.4, 0x8a5a2f, 12), 0, 1.7, 0)); for (const [x, y, z, r, c] of [[0, 5.6, 0, 2.3, 0x4fb84a], [-1.6, 4.5, .3, 1.6, 0x45a843], [1.6, 4.6, .2, 1.65, 0x5cc655], [.2, 4.3, 1.3, 1.5, 0x52bb4c], [0, 7.1, -.2, 1.5, 0x66d05e]]) g.add(at(sph(r, c, { roughness: .9 }, 20), x, y, z)); return g; }
function greenTown(TN) {
  let first = true;
  TN.traverse(o => { if (!o.isMesh) return; const h = o.material.color.getHex(), ty = o.geometry.type; if (first) { first = false; o.material = Mat(0x7fce68, { roughness: .95 }); return; } if (h !== 0xffffff) return; if (ty === 'ConeGeometry') o.visible = false; else if (ty === 'SphereGeometry') o.material = Mat(0x6fc25a, { roughness: .95 }); });
  const r = seededRand(77), cs = [0xff6b8a, 0xffd43b, 0xffffff, 0xb58bff]; for (let i = 0; i < 46; i++) { const x = r() * 40 - 20, z = r() * 14 - 9; if (Math.abs(x) < 3) continue; TN.add(at(sph(.13, cs[i % 4], {}, 10), x, .22, z), at(cyl(.03, .03, .22, 0x3f9a3c, 6), x, .1, z)); }
}
export function start({ chars = {}, hero = '', prop = [], build, green = false }) {
 const go = () => {
  const W = 1080, H = 1920, R = new THREE.WebGLRenderer({ canvas: document.getElementById('gl'), antialias: true, preserveDrawingBuffer: true });
  R.setPixelRatio(1); R.setSize(W, H, false); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping;
  const sc = new THREE.Scene(); sc.fog = new THREE.Fog(0xbfe2ff, 60, 700);
  const cam = new THREE.PerspectiveCamera(44, W / H, .3, 2000);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x8899bb, 1.6), sun = new THREE.DirectionalLight(0xfff3d6, 2.4), rim = new THREE.PointLight(0xffc46b, 0, 30, 1.6), rim2 = new THREE.PointLight(0xffd27a, 0, 26, 1.6);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0008; sun.shadow.normalBias = .05; sc.add(hemi, sun, sun.target, rim, rim2);
  const LR = livingRoom(), TN = town(), TR = green ? leafyTree() : tree(), CT = clockTower(), ST = stars(); LR.home.visible = false; const SETS = [LR, TN, TR, CT, ST]; sc.add(...SETS); if (green) greenTown(TN);
  /* per-house window light */
  TN.hs.forEach(h => { const m = new THREE.MeshStandardMaterial({ color: 0xffe9a0, emissive: 0xffc94a, emissiveIntensity: .8 }); h.traverse(o => { if (o.isMesh && o.material.emissiveIntensity === .8 && o.material.color.getHex() === 0xffe9a0) o.material = m; }); h.lit = k => { m.emissiveIntensity = k * 1.3; m.color.setHex(k > .05 ? 0xffe9a0 : 0x1b2440); }; });
  const LM = new THREE.MeshStandardMaterial({ color: 0xffe9a0, emissive: 0xffc94a, emissiveIntensity: 1 }); TN.traverse(o => { if (o.isMesh && o.material.emissiveIntensity === 1 && o.material.color.getHex() === 0xffe9a0) o.material = LM; });
  const lit = (k, lamps = k) => { TN.hs.forEach(h => h.lit(k)); LM.emissiveIntensity = lamps * 1.4; LM.color.setHex(lamps > .05 ? 0xffe9a0 : 0x1b2440); };
  const moon = new THREE.Mesh(new THREE.CircleGeometry(1, 60), new THREE.MeshBasicMaterial({ fog: false, map: canvasTex(512, 512, g => { g.fillStyle = '#fff3c4'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#f3dfa0'; for (const [x, y, r] of [[170, 180, 60], [330, 300, 80], [210, 370, 40], [360, 150, 34]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }) })); sc.add(moon); SETS.push(moon);
  const moonTex = canvasTex(256, 256, g => { g.fillStyle = '#0d5c66'; g.beginPath(); g.arc(128, 128, 110, 0, 7); g.fill(); g.fillStyle = '#ffd93b'; g.beginPath(); g.arc(128, 128, 78, 0, 7); g.fill(); g.fillStyle = '#0d5c66'; g.beginPath(); g.arc(160, 108, 66, 0, 7); g.fill(); });
  const MILO = { shirt: 0x1fb6a6, pants: 0x17908a, shoe: 0xffd43b, hair: 0x5a321a, style: green ? 'messy' : 'nightcap', chest: moonTex };
  const A = { milo: character(MILO), doug: character({ shirt: 0xff8a3d, pants: 0x5b4b8a, shoe: 0xff8a3d, hair: 0x2b1b12, style: 'messy', build: 1.12 }), gran: character({ shirt: 0x8e5bd6, pants: 0x7a48c2, hair: 0xe9e9f2, style: 'bun', shoe: 0xff8fc7 }), mayor: character({ shirt: 0x2b2d42, pants: 0x1d1f30, style: 'tophat', shoe: 0x111111 }), c1: character({ skin: 0x8d5a3b, shirt: 0xff5d6c, pants: 0x2f4b8a, hair: 0x1a1210, style: 'short' }), c2: character({ skin: 0xf0c39a, shirt: 0xffd43b, pants: 0x3a8f5c, hair: 0xd9622b, style: 'long' }), c3: character({ skin: 0xc98d5f, shirt: 0x4dabf7, pants: 0x444a5c, hair: 0x2b1b12, style: 'messy' }), c4: character({ skin: 0xf5cfa8, shirt: 0x6bd968, pants: 0x8a4b2f, hair: 0xf3d06b, style: 'long' }), girl: character({ skin: 0xe2b083, shirt: 0xff8fc7, pants: 0xffffff, hair: 0x6b3a1e, style: 'long' }), waf: duck() };
  for (const k in chars) A[k] = character(chars[k] === 'milo' ? MILO : chars[k]);
  for (const k in A) sc.add(A[k].root);
  const SC = []; if (!green) [['milo', 0xff4d5e], ['c1', 0xffffff], ['c2', 0xff4d5e], ['c3', 0xffd43b], ['c4', 0xff4d5e], ['gran', 0x63e6be], ['doug', 0x4dabf7]].forEach(([n, c]) => { const a = at(rbox(1.36, .32, 1.1, c, .14, { roughness: .9 }), 0, 3.0, 0), b = at(rbox(.36, .9, .16, c, .07, { roughness: .9 }), .36, 2.55, .52); A[n].root.add(a, b); SC.push(a, b); });
  if (green) for (const n in A) if (A[n].jaw) A[n].head.children.slice(-3).forEach(o => { o.visible = false; });
  const P = {}, add = (n, o) => { P[n] = o; sc.add(o); return o; }, addSet = o => { SETS.push(o); sc.add(o); return o; };
  const cw = add('cow', cow());
  const ropes = [0, 1, 2, 3].map(i => add('rope' + i, cyl(.09, .09, 1, 0xe3c07a, 10, { roughness: .9 }))); let rn = 0;
  const ropeAB = (a, b, w = 1) => { const rope = ropes[rn++ % 4], u = new THREE.Vector3(...a), v = new THREE.Vector3(...b), d = v.clone().sub(u), l = d.length(); rope.visible = true; rope.position.copy(u).addScaledVector(d, .5); rope.scale.set(w, l, w); rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };
  const puffs = [0, 1].map(q => { const puff = add('puff' + q, new THREE.Group()), r = seededRand(5 + q); for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(.5, 12, 9), new THREE.MeshStandardMaterial({ color: 0xf5efe6, roughness: 1, transparent: true })); m.d = [Math.cos(i * 2.4), .2 + r() * .9, S(i * 2.4)]; m.s = .5 + r() * .8; m.renderOrder = 3; puff.add(m); } return puff; }); let pn = 0;
  const puffAt = (x, y, z, k, s = 1, col = 0xf5efe6) => { if (k <= 0 || k >= 1) return; const puff = puffs[pn++ % 2]; puff.visible = true; puff.position.set(x, y, z); puff.children.forEach(m => { const q = out3(k) * 2.8 * s; m.position.set(m.d[0] * q, m.d[1] * q * .7, m.d[2] * q); m.scale.setScalar(m.s * s * (1 + k) * Math.min(1, .25 + k * 7)); m.material.opacity = (1 - k) * .85; m.material.color.setHex(col); }); };
  /* confetti / sparks burst */
  const CF = add('cf', new THREE.Group()); { const r = seededRand(3), cs = [0xff4d5e, 0xffd43b, 0x4dabf7, 0x31d46a, 0xff8fc7, 0xffffff]; for (let i = 0; i < 70; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.2, .3, .03), new THREE.MeshBasicMaterial({ color: cs[i % 6], side: THREE.DoubleSide })); m.d = [r() * 2 - 1, r(), r() * 2 - 1, r() * 9]; CF.add(m); } }
  const confetti = (x, y, z, t, s = 1) => { if (t < 0 || t > 3) return; CF.visible = true; CF.position.set(x, y, z); CF.children.forEach(m => { const [a, b, c, d] = m.d; m.position.set(a * 7 * out3(t * 1.2) * s, (5 + b * 6) * out3(t * 1.6) * s - t * t * 2.2, c * 4 * out3(t) * s); m.rotation.set(t * 5 + d, t * 7 + d, d); }); };
  const dot = canvasTex(64, 64, g => { const l = g.createRadialGradient(32, 32, 6, 32, 32, 31); l.addColorStop(0, '#fff'); l.addColorStop(.6, 'rgba(255,255,255,.95)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, 64, 64); });
  const glowT = canvasTex(256, 256, g => { const l = g.createRadialGradient(128, 128, 4, 128, 128, 127); l.addColorStop(0, 'rgba(255,255,255,1)'); l.addColorStop(.3, 'rgba(255,255,255,.45)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, 256, 256); });
  const glows = [0, 1, 2, 3].map(i => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); add('glow' + i, s); return s; }); let gn = 0;
  const glow = (x, y, z, s, col = 0xffd27a, op = .7) => { const g = glows[gn++ % 4]; g.visible = true; g.position.set(x, y, z); g.scale.set(s, s, 1); g.material.color.setHex(col); g.material.opacity = op; return g; };
  const SN = (() => { const g = new THREE.BufferGeometry(), r = seededRand(8), b = [...Array(1500)].map(() => [r(), r(), r(), r()]); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(4500), 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ size: .3, map: dot, transparent: true, depthWrite: false, fog: false })); p.frustumCulled = false; p.b = b; sc.add(p); return p; })(); SETS.push(SN);
  const snow = (t, size = .2, sp = 1, wx = 0, y0 = 0, op = .9) => { if (green) return; const a = SN.geometry.attributes.position.array; SN.b.forEach((b, i) => { a[i * 3] = ((b[0] + t * wx * (.7 + b[3])) % 1 + 1) % 1 * 60 - 30 + S(t + b[3] * 20) * .5; a[i * 3 + 1] = y0 + 40 * (1 - ((b[1] + t * sp * (.05 + b[3] * .04)) % 1)); a[i * 3 + 2] = b[2] * 60 - 36; }); SN.geometry.attributes.position.needsUpdate = true; SN.visible = true; SN.material.size = size; SN.material.opacity = op; };
  const MOOD = { day: [0xcfe9ff, 0xffffff, 0xd9b48f, 1.7, 0xfff0d8, 2.2, 1.1], cozy: [0x5a3a3a, 0xffe6cf, 0xa8705a, 1.35, 0xffd9ae, 1.9, 1.12], dim: [0x1c2347, 0xaeb4e8, 0x6a4a58, .85, 0xc8ccff, .9, 1.1], night: [0x1b2a5e, 0x8fa8ff, 0x4a5a9a, 1.15, 0xc8d6ff, 1.5, 1.14], black: [0x080c22, 0x6f86e0, 0x2a3358, .55, 0x9fb0ff, .5, 1.05], dawn: [0xffc9a0, 0xffe9d8, 0xb9a0c8, 1.6, 0xffc890, 2.5, 1.1], space: [0x0c1238, 0x9fb0ff, 0x3a4680, .9, 0xe8ecff, 1.9, 1.1] };
  const setMood = (n, near = 45, far = 420) => { const m = MOOD[n]; sc.fog.color.setHex(m[0]); sc.fog.near = near; sc.fog.far = far; hemi.color.setHex(m[1]); hemi.groundColor.setHex(m[2]); hemi.intensity = m[3]; sun.color.setHex(m[4]); sun.intensity = m[5]; R.toneMappingExposure = m[6]; R.setClearColor(m[0]); LR.sky.color.setHex({ day: 0xbfe6ff, cozy: 0x33447f, dim: 0x16204a, night: 0x1b2a5e, dawn: 0xffd0a6, black: 0x070b1e, space: 0x0c1238 }[n]); };
  const focus = (x, y, z, r) => { sun.target.position.set(x, y, z); sun.position.set(x + 14, y + 34, z + 34); const c = sun.shadow.camera; if (c.right !== r) { c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.near = 1; c.far = 160; c.updateProjectionMatrix(); } };
  let now = 0; const HUD = {};
  const view = (px, py, pz, lx, ly, lz, fov = 46, roll = 0, off = 170) => { cam.fov = fov; cam.setViewOffset(W, H, 0, off, W, H); const d = Math.hypot(px - lx, py - ly, pz - lz) * .0035; cam.position.set(px + S(now * .9) * d, py + S(now * 1.15 + 1) * d, pz); cam.up.set(S(roll), Math.cos(roll), 0); cam.lookAt(lx, ly, lz); };
  const put = (n, x, y, z, ry = 0, face, s) => { const a = A[n]; a.root.visible = true; a.root.position.set(x, y, z); a.root.rotation.set(0, ry, 0); if (s) a.root.scale.setScalar(s); if (face && a.face) a.face(face); return a; };
  const show = (o, x, y, z, s = 1, ry = 0) => { o.visible = true; o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.set(0, ry, 0); return o; };
  const walk = (a, t, sp = 9, amp = .7) => { a.legL.rotation.x = S(t * sp) * amp; a.legR.rotation.x = -S(t * sp) * amp; a.armL.rotation.x = -S(t * sp) * amp; a.armR.rotation.x = S(t * sp) * amp; return a; };
  const arms = (a, lx, lz, rx, rz) => { a.armL.rotation.x = lx; a.armL.rotation.z = -lz; a.armR.rotation.x = rx; a.armR.rotation.z = rz; return a; };
  const cheer = (a, t, i = 0) => arms(a, 0, 2.4 + S(t * 13 + i) * .3, 0, 2.4 + S(t * 13 + i + 1) * .3);
  const sit = a => { a.legL.rotation.x = a.legR.rotation.x = -1.5; return a; };
  const wave = (a, t) => { a.armR.rotation.z = 2.5 + S(t * 13) * .35; return a; };
  const shake = (a, t) => { cam.position.x += S(t * 71) * a; cam.position.y += S(t * 83 + 1) * a; };
  const light = (x, y, z, i, c = 0xffc46b) => { rim.position.set(x, y, z); rim.intensity = i; rim.color.setHex(c); }, light2 = (x, y, z, i, c = 0xffd27a) => { rim2.position.set(x, y, z); rim2.intensity = i; rim2.color.setHex(c); };
  const home = (m = 'day', xmas = 0) => { setMood(m); LR.visible = true; LR.X.visible = !!xmas; focus(0, 3, 0, 13); if (m !== 'day') light(0, 4, 1.5, m === 'dim' || m === 'black' ? 6 : 24); };
  const out = (m = 'day', o = {}) => { setMood(m, 45, 260); TN.visible = true; TR.visible = o.tree !== 0; TR.position.set(...(o.tp || [-7, 0, -6])); ST.visible = m === 'night' || m === 'black'; focus(0, 0, 8, o.r || 20); SC.forEach(s => { s.visible = true; }); if (o.snow !== 0) snow(now, .17, 1.1); lit(o.lit ?? (m === 'day' ? .25 : 1)); };
  const k = { sc, cam, R, sun, hemi, rim, rim2, LR, TN, TR, CT, ST, moon, A, SC, P, add, addSet, cw, ropeAB, puffAt, confetti, glow, snow, MOOD, setMood, focus, view, put, show, walk, arms, cheer, sit, wave, shake, light, light2, home, out, lit, LM, HUD, MILO, moonTex, get now() { return now; } };
  const { shots: SH, clean: cl } = build(k), starts = SH.map(s => T(s[0]));
  const PX = Object.values(P);
  function clean() {
    for (const n in A) A[n].reset(); SC.forEach(s => { s.visible = false; }); PX.forEach(p => { p.visible = false; }); SETS.forEach(o => { o.visible = false; }); moon.material.color.setHex(0xffffff); moon.scale.setScalar(16); TN.position.set(0, 0, 0); TN.hs.forEach(h => { h.visible = true; }); TR.rotation.set(0, 0, 0); TR.position.set(-7, 0, -6); CT.position.set(0, 0, 0); cw.head.rotation.set(0, 0, 0); cw.belt.visible = false; rn = pn = gn = 0;
    rim.intensity = rim2.intensity = 0; rim.color.setHex(0xffc46b); rim2.color.setHex(0xffd27a); lit(1); setMood('day'); cam.up.set(0, 1, 0); for (const q in HUD) delete HUD[q]; if (cl) cl();
  }
  const fx = document.getElementById('fx').getContext('2d'), $ = i => document.getElementById(i), capEl = $('caption-word'), fl = $('white-flash');
  const TINY = new Set('the a in is it my to and did was for of on at he she an are had be by so our we his if as up with'.split(' ')), PROP = new Set(['Doug', 'Milo', 'Waffles', 'Grandma', 'I', "Grandma's", "Doug's", ...prop]), HERO = new Set(('doug milo waffles nothing three two one no grandma mayor ' + hero).split(' '));
  const WL = WORDS.map(([a, b, w]) => { const q = w.replace(/[.,?!"]+$/g, ''), l = q.toLowerCase(); return [a, Math.min(b, a + .9), PROP.has(q) ? w : w.toLowerCase(), HERO.has(l) ? 'tier-hero' : TINY.has(l) ? 'tier-tiny' : 'tier-mid']; });
  function renderAt(t) {
    now = t; let i = 0; while (i < SH.length - 1 && t >= starts[i + 1] - 1e-4) i++;
    const a = starts[i], b = i < SH.length - 1 ? starts[i + 1] : DUR, lt = t - a; clean(); SH[i][1](C(lt / (b - a)), lt * K); if (moon.visible) moon.lookAt(cam.position); R.render(sc, cam);
    let act = null; for (const w of WL) if (t >= w[0] - .02) act = w; const nx = WL[WL.indexOf(act) + 1], vis = act && t < Math.min(act[1] + .32, nx ? nx[0] : 1e9) + .02;
    capEl.style.opacity = vis ? '1' : '0'; if (vis) { capEl.textContent = act[2]; capEl.className = act[3]; const d = C((t - act[0] + .02) / .1); capEl.style.transform = `scale(${d < .6 ? L(.72, 1.08, d / .6) : L(1.08, 1, (d - .6) / .4)})`; }
    fl.style.opacity = String(C(HUD.flash || 0)); drawSpeedLines(fx, HUD.sl || 0, t);
  }
  window.__renderAt = renderAt; window.__starts = starts; window.__dur = DUR;
  const st = { t: 0 }, tl = gsap.timeline({ paused: true }); tl.to(st, { t: DUR, duration: DUR, ease: 'none', onUpdate: () => renderAt(st.t) }); window.__timelines = window.__timelines || {}; window.__timelines.main = tl; renderAt(0); window.__ready = true;
 };
 document.fonts.load('700 80px Fredoka').then(go);
}
