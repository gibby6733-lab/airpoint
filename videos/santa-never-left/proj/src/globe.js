import { THREE, M, rbox, sph, cyl, at, grp, sign, canvasTex, textLines, character } from './world.js';
import { seededRand } from './world-3d.js';
const PI = Math.PI;
export const GR = 38, GC = 17; // glass radius, centre height
const mesh = (g, m) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; return x; };
export const cap = (r, l, c, o) => mesh(new THREE.CapsuleGeometry(r, l, 8, 18), M(c, o));

export function glass(R = GR) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.NormalBlending, uniforms: { c: { value: new THREE.Color(0xe6f6ff) }, k: { value: .75 } },
    vertexShader: 'varying vec3 n;varying vec3 v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader: 'varying vec3 n;varying vec3 v;uniform vec3 c;uniform float k;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.6);gl_FragColor=vec4(c,clamp(f*k+.02,0.,.85));}' });
  const g = new THREE.Group(), s = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 44, 0, 6.2832, 0, PI - Math.acos(GC / GR)), m); s.renderOrder = 5; g.add(s);
  const hm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .5, depthWrite: false });
  const hl = (len, tilt, rad, w) => { const a = new THREE.Mesh(new THREE.TorusGeometry(R * rad, w, 8, 30, len), hm); a.renderOrder = 6; a.position.z = R * Math.sqrt(1 - rad * rad) * .98; a.rotation.z = tilt; return a; };
  const h = grp(hl(.75, 2.15, .78, R * .022), hl(.16, 1.86, .78, R * .022)); g.add(h); g.hl = h; g.mat = m; g.position.y = GC * R / GR; return g;
}
export function base() {
  const g = grp(at(cyl(35.5, 40, 11, 0x9c2f2f, 56, { roughness: .35 }), 0, -6.6, 0), at(cyl(41, 43, 3.4, 0x7a2222, 56), 0, -13, 0), at(cyl(36.5, 36.5, 1.6, 0xffc93f, 56, { metalness: .5, roughness: .3 }), 0, -.9, 0));
  const pl = mesh(new THREE.PlaneGeometry(34, 7), new THREE.MeshStandardMaterial({ roughness: .4, map: canvasTex(1024, 211, (c, w, h) => { c.fillStyle = '#ffd35c'; c.fillRect(0, 0, w, h); textLines(c, w, h, [['OUR TOWN', 150, '#6b1d1d']]); }) })); pl.position.set(0, -6.8, 39.3); pl.rotation.x = -.38; g.add(pl); return g;
}
export function tree(h = 13) {
  const g = new THREE.Group(), r = seededRand(6), cols = [0xff4d5e, 0xffd43b, 0x4dabf7, 0xff8fd0, 0xffffff];
  g.add(at(cyl(.6, .8, 2, 0x7a4a22), 0, 1, 0));
  for (let i = 0; i < 4; i++) { const w = 4.6 - i * 1.0, y = 3 + i * 2.4, c = mesh(new THREE.ConeGeometry(w, 4.2, 18), M(0x1f8a4c, { roughness: .8 })); c.position.y = y; g.add(c); const s = mesh(new THREE.ConeGeometry(w * .55, 1.6, 18), M(0xf6fbff, { roughness: .9 })); s.position.y = y + 1.42; g.add(s);
    for (let k = 0; k < 11 - i * 2; k++) { const a = k / (11 - i * 2) * 6.283 + i; const b = sph(.27, cols[(k + i) % 5], { emissive: cols[(k + i) % 5], emissiveIntensity: .7 }, 10); b.position.set(Math.cos(a) * w * .8, y - 1.35, Math.sin(a) * w * .8); g.add(b); } }
  const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 + PI / 2, q = i % 2 ? .5 : 1.2; st[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  const star = mesh(new THREE.ExtrudeGeometry(st, { depth: .35, bevelEnabled: false }), M(0xffd43b, { emissive: 0xffb300, emissiveIntensity: .8 })); star.position.set(0, 13.3, -.17); g.add(star); return g;
}
export function cow() {
  const g = new THREE.Group(), w = 0xfafafa, k = 0x2a2a30;
  g.add(at(rbox(1.7, 1.5, 2.6, w, .3), 0, 1.75, 0)); for (const [x, y, z, a, b, c] of [[.6, 2.1, .5, .6, .8, .9], [-.6, 1.7, -.6, .6, .9, 1], [.1, 2.35, -.7, .9, .4, .9]]) g.add(at(rbox(a, b, c, k, .2), x, y, z));
  for (const x of [-.55, .55]) for (const z of [-.9, .9]) g.add(at(rbox(.45, 1.1, .45, w, .08), x, .55, z), at(rbox(.48, .22, .48, k, .05), x, .1, z));
  const h = new THREE.Group(); h.position.set(0, 2.55, 1.55); g.add(h); h.add(rbox(1.05, 1.05, .95, w, .25), at(rbox(.95, .5, .45, 0xffb3c1, .18), 0, -.32, .5));
  for (const s of [-1, 1]) { h.add(at(sph(.17, 0xffffff, { roughness: .2 }, 14), s * .28, .16, .45), at(sph(.085, 0x111111, {}, 10), s * .28, .16, .6), at(sph(.05, 0x8a4a5a, {}, 8), s * .18, -.3, .74)); const e = rbox(.5, .24, .16, k, .08); e.rotation.z = -s * .4; h.add(at(e, s * .72, .24, 0)); const c = mesh(new THREE.ConeGeometry(.13, .4, 8), M(0xe8d9b0)); h.add(at(c, s * .3, .68, 0)); }
  const belt = grp(at(rbox(1.84, 1.64, .4, 0xff8a1f, .3), 0, 1.76, 0), at(rbox(.6, .6, .16, 0xe03131, .06, { emissive: 0xff2222, emissiveIntensity: .3 }), 0, 2.0, 0)); belt.children[1].position.set(.93, 1.8, 0); belt.children[1].rotation.y = PI / 2; g.add(belt); g.head = h; g.belt = belt;
  const bell = cyl(.12, .2, .26, 0xffc93f, 12, { metalness: .5 }); h.add(at(bell, 0, -.72, .3)); return g;
}
export function house(i, s = 1) {
  const HC = [0xff6b6b, 0x4dabf7, 0xffd43b, 0xa78bfa, 0xff9f43, 0x63e6be, 0xff8fc7], h = new THREE.Group(); h.scale.setScalar(s);
  h.add(at(rbox(3.4, 2.7, 3.1, HC[i % 7], .1), 0, 1.35, 0)); const rf = mesh(new THREE.ConeGeometry(2.9, 1.9, 4), M([0xb9382c, 0x3566a8, 0x7a4a9c][i % 3], { flatShading: true })); rf.rotation.y = PI / 4; rf.position.y = 3.6; h.add(rf);
  const sn = mesh(new THREE.ConeGeometry(2.35, 1.5, 4), M(0xffffff, { roughness: .9, flatShading: true })); sn.rotation.y = PI / 4; sn.position.y = 3.95; h.add(sn);
  h.add(at(rbox(.85, 1.4, .1, 0x6b3f22, .04), 0, .7, 1.58)); for (const q of [-1, 1]) h.add(at(rbox(.7, .7, .1, 0xffe9a0, .04, { emissive: 0xffc94a, emissiveIntensity: .8 }), q * 1.08, 1.6, 1.56), at(rbox(.9, .14, .24, 0xffffff, .05), q * 1.08, 1.2, 1.6));
  h.add(at(rbox(.5, 1.3, .5, 0x9b5a3c, .04), 1, 3.9, -.5)); const bt = [];
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const b = grp(at(rbox(.62, .16, .62, 0x8c97a8, .05, { metalness: .6, roughness: .35 }), 0, .08, 0), at(cyl(.2, .2, .34, 0x5c6675, 6, { metalness: .6 }), 0, .3, 0)); b.position.set(x * 1.98, 0, z * 1.85); h.add(b); bt.push(b); } h.bolts = bt; return h;
}
export function lampPost() { return grp(at(cyl(.1, .16, 3.6, 0x2c3b46), 0, 1.8, 0), at(rbox(.6, .7, .6, 0xffe9a0, .1, { emissive: 0xffc94a, emissiveIntensity: 1 }), 0, 3.9, 0), at(rbox(.8, .14, .8, 0x2c3b46, .05), 0, 4.32, 0)); }
export function town() {
  const g = new THREE.Group(), r = seededRand(12);
  g.add(at(mesh(new THREE.CylinderGeometry(34, 34, 1.2, 60), M(0xf4f9ff, { roughness: .95 })), 0, -.6, 0));
  const hs = []; [[-9, -4], [9.5, -5], [-16, 1], [16.5, 0], [-15, -12], [15, -13], [-6, -17], [7, -18], [-24, -6], [24, -7], [-22, 9], [23, 9], [-1, -25], [-15, -22], [16, -22]].forEach(([x, z], i) => { const h = house(i, .95 + r() * .25); h.position.set(x, 0, z); h.rotation.y = Math.atan2(-x, 26 - z) * .7; g.add(h); hs.push(h); });
  for (let i = 0; i < 26; i++) { const a = r() * 6.283, d = 19 + r() * 13, x = Math.cos(a) * d, z = Math.sin(a) * d; if (z > 6 && Math.abs(x) < 20) continue; if (hs.some(h => Math.hypot(h.position.x - x, h.position.z - z) < 4)) continue; const s = .7 + r() * .5, t = grp(at(cyl(.18, .24, .8, 0x7a4a22), 0, .4, 0)); for (let k = 0; k < 3; k++) { t.add(at(mesh(new THREE.ConeGeometry(1.3 - k * .3, 1.5, 10), M(0x2a8f55, { roughness: .85 })), 0, 1.3 + k * .85, 0), at(mesh(new THREE.ConeGeometry(.75 - k * .18, .7, 10), M(0xffffff, { roughness: .9 })), 0, 1.72 + k * .85, 0)); } t.position.set(x, 0, z); t.scale.setScalar(s); g.add(t); }
  for (const [x, z] of [[-5.4, 1], [5.4, 1], [-12, 7], [12, 7]]) g.add(at(lampPost(), x, 0, z));
  for (let i = 0; i < 16; i++) { const m = sph(1, 0xffffff, { roughness: .95 }, 14); const a = r() * 6.283, d = 24 + r() * 8; m.scale.set(2 + r() * 2, .5 + r() * .5, 1.6 + r()); m.position.set(Math.cos(a) * d, 0, Math.sin(a) * d - 2); g.add(m); }
  g.hs = hs; return g;
}
export function clockTower() {
  const f = new THREE.Mesh(new THREE.CircleGeometry(1.55, 40), new THREE.MeshBasicMaterial({ map: canvasTex(512, 512, g => { g.fillStyle = '#fff6d8'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#3a2412'; g.font = '700 74px Fredoka'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 1; i <= 12; i++) g.fillText(i, 256 + Math.sin(i * PI / 6) * 200, 262 - Math.cos(i * PI / 6) * 200); }) }));
  const mk = (w, l) => { const p = new THREE.Group(); p.add(at(rbox(w, l, .08, 0x3a2412, .03), 0, l / 2 - .1, 0)); p.position.set(0, 9, 2.12); return p; }, hh = mk(.2, .85), mh = mk(.13, 1.25); f.position.set(0, 9, 2.06);
  const g = grp(at(rbox(4, 11, 4, 0xc66a4a, .15), 0, 5.5, 0), at(cyl(1.75, 1.75, .3, 0xffc93f, 40), 0, 9, 1.9), f, hh, mh); g.children[1].rotation.x = PI / 2; const rf = mesh(new THREE.ConeGeometry(3.4, 3.4, 4), M(0x3566a8, { flatShading: true })); rf.rotation.y = PI / 4; g.add(at(rf, 0, 12.6, 0)); g.hh = hh; g.mh = mh; return g;
}
/* flat open hand: palm down, fingers toward +z */
const SKIN = 0xf2c29a, SLV = 0xd8343f;
export function hand(skin = SKIN, slv = SLV) {
  const g = new THREE.Group(), o = { roughness: .5 }; g.add(rbox(32, 10, 32, skin, 4.5, o)); const fs = [];
  for (let i = 0; i < 4; i++) { const p = new THREE.Group(); p.position.set(-12 + i * 8, 0, 15); const L = [15, 19, 18, 13][i], a = rbox(7.2, 7.6, L, skin, 3.3, o); a.position.z = L / 2 - 1; p.add(a); const q = new THREE.Group(); q.position.z = L - 3; const b = rbox(6.8, 7, L * .8, skin, 3.2, o); b.position.z = L * .4 - 1; q.add(b, at(rbox(4.6, .8, 5, 0xffe3d0, .4), 0, 3.4, L * .8 - 5.4)); p.add(q); p.q = q; g.add(p); fs.push(p); }
  const t = rbox(8.4, 8.2, 23, skin, 3.8, o); t.position.set(20, -1, 4); t.rotation.y = .75; g.add(t);
  g.add(at(rbox(37, 15, 34, slv, 3), 0, 1, -31), at(rbox(39, 17, 8, 0xffffff, 3, { roughness: .9 }), 0, 1, -17)); g.fs = fs; g.curl = v => fs.forEach(f => { f.rotation.x = v; f.q.rotation.x = v * 1.1; }); g.traverse(m => { m.castShadow = false; }); return g;
}
/* hand wrapped round the globe; s=+1 right side */
export function grip(s) {
  const g = new THREE.Group(), o = { roughness: .5 };
  const seg = (y, t0, t1, w, d, c = SKIN, pad = 0) => { const rr = Math.sqrt(Math.max(0, 41 * 41 - (y - GC) * (y - GC))) + 1.6 + pad, m = (t0 + t1) / 2, len = rr * (t1 - t0) + 2.5; const b = rbox(d, w, len, c, 3.2, o); b.position.set(s * rr * Math.cos(m), y, rr * Math.sin(m)); b.rotation.y = -s * m; b.castShadow = false; g.add(b); };
  for (let i = 0; i < 4; i++) { const y = -2 + i * 8.6, L = [.85, 1, 1.05, .9][i]; seg(y, .02, .36 * L, 7.8, 7.4); seg(y, .34 * L, .68 * L, 7.4, 7); seg(y, .66 * L, .94 * L, 7, 6.6); }
  seg(11, -.62, .06, 36, 9, SKIN, 1.5);
  const th = rbox(8.6, 8.2, 27, SKIN, 3.8, o); th.position.set(s * 33, 41, -4); th.rotation.set(.1, -s * .5, -s * .7); g.add(th);
  const sl = rbox(18, 42, 50, SLV, 6); sl.position.set(s * 47, 8, -54); sl.rotation.y = s * .1; g.add(sl); const cf = rbox(20, 45, 8, 0xffffff, 3, { roughness: .9 }); cf.position.set(s * 46, 9, -29); g.add(cf); return g;
}
export function kid(s = 45) {
  const pj = canvasTex(256, 256, g => { g.fillStyle = '#d8343f'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#fff'; g.font = '150px Fredoka'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('★', 128, 136); });
  const k = character({ skin: SKIN, shirt: SLV, pants: 0xb02430, hair: 0xe0a13c, style: 'messy', chest: pj }); k.root.scale.setScalar(s); k.root.traverse(m => { m.castShadow = false; m.receiveShadow = false; });
  k.tears = [-1, 1].map(q => { const t = sph(.085, 0x7cd4ff, { roughness: .1, emissive: 0x3aa0e0, emissiveIntensity: .5 }, 14); t.scale.y = 1.5; k.head.add(t); return t; }); return k;
}
export function room() {
  const g = new THREE.Group(), wp = canvasTex(1024, 1024, (c, w) => { c.fillStyle = '#7fbdf0'; c.fillRect(0, 0, w, w); const r = seededRand(3); c.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 9; i++) { const x = (i % 3) * 341 + 150 + r() * 60, y = Math.floor(i / 3) * 341 + 150 + r() * 50; for (const [a, b, q] of [[0, 0, 46], [-46, 14, 32], [48, 14, 34], [16, -20, 34]]) { c.beginPath(); c.arc(x + a, y + b, q, 0, 7); c.fill(); } } }); wp.wrapS = wp.wrapT = THREE.RepeatWrapping;
  const wall = (w, h, x, y, z, ry = 0, rx = 0, mat) => { const t = wp.clone(); t.repeat.set(w / 260, h / 260); t.offset.set(x / 260, y / 260); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat || new THREE.MeshStandardMaterial({ map: t, roughness: .95 })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); g.add(m); return m; };
  const Z = -260, wx = 62, wy = 150, ww = 104, wh = 124, X = 280, y0 = -150, y1 = 290; g.win = { x: wx, y: wy, z: Z };
  wall(X + wx - ww / 2, y1 - y0, (-X + wx - ww / 2) / 2, (y0 + y1) / 2, Z); wall(X - wx - ww / 2, y1 - y0, (X + wx + ww / 2) / 2, (y0 + y1) / 2, Z); wall(ww, y1 - wy - wh / 2, wx, (y1 + wy + wh / 2) / 2, Z); wall(ww, wy - wh / 2 - y0, wx, (y0 + wy - wh / 2) / 2, Z);
  wall(660, y1 - y0, -X, 70, 70, PI / 2); wall(660, y1 - y0, X, 70, 70, -PI / 2);
  wall(X * 2, 660, 0, y0, 70, 0, -PI / 2, M(0x9a6236, { roughness: .8 })); wall(X * 2, 660, 0, y1, 70, 0, PI / 2, M(0xf2f6ff, { roughness: .95 }));
  const wf = c => (w, h, x, y, d = 9) => g.add(at(rbox(w, h, d, c, 2), wx + x, wy + y, Z + 2)), W = wf(0xffffff); W(ww + 16, 9, 0, wh / 2 + 3); W(ww + 26, 11, 0, -wh / 2 - 4, 22); W(9, wh + 10, -ww / 2 - 3, 0); W(9, wh + 10, ww / 2 + 3, 0); W(4.5, wh, 0, 0, 5); W(ww, 4.5, 0, 6, 5);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.add(at(cyl(5, 6, wh + 40, i % 2 ? 0xe85d6a : 0xf0717d, 10, { roughness: .9 }), wx + s * (ww / 2 + 9 + i * 7), wy - 4, Z + 11 + (i % 2) * 3)); const rod = cyl(2, 2, 190, 0xc98d4b); rod.rotation.z = PI / 2; g.add(at(rod, wx, wy + wh / 2 + 18, Z + 13));
  g.add(at(rbox(240, 10, 150, 0xb87840, 3), 0, -20, -4)); for (const s of [-1, 1]) g.add(at(rbox(12, 130, 12, 0x8a5322, 2), s * 105, -88, 40), at(rbox(12, 130, 12, 0x8a5322, 2), s * 105, -88, -50));
  const r = seededRand(8); for (let j = 0; j < 3; j++) { g.add(at(rbox(120, 5, 26, 0xc98d4b, 1), -160, 60 + j * 56, Z + 14)); let x = -212; while (x < -112) { const w = 6 + r() * 6, h = 28 + r() * 16; g.add(at(rbox(w, h, 20, [0xff6b6b, 0xffd43b, 0x63e6be, 0xa78bfa, 0xff9f43, 0xffffff][Math.floor(r() * 6)], 1), x + w / 2, 62.5 + j * 56 + h / 2, Z + 14)); x += w + .8; } }
  const lamp = grp(at(cyl(9, 11, 4, 0xffd43b), 0, 2, 0), at(cyl(1.6, 1.6, 30, 0xffd43b), 0, 18, 0), at(cyl(9, 17, 20, 0xfff0c0, 24, { emissive: 0xffc56a, emissiveIntensity: .9 }), 0, 42, 0)); g.add(at(lamp, -88, -15, -30));
  g.traverse(m => { m.castShadow = m.receiveShadow = false; }); return g;
}
/* glowing bulb lettering lying on the snow; lines=[text], returns group with .show(k 0..1 per line) */
export function bulbs(lines, W = 40, gap = 10.5, px = 150, rr = .42, step = .98) {
  const g = new THREE.Group(), cols = [0xff3b4e, 0xffc21f, 0x31d46a, 0x3aa0ff, 0xff6ad5], c = document.createElement('canvas'); g.L = [];
  lines.forEach((txt, li) => { c.width = 900; c.height = 220; const q = c.getContext('2d', { willReadFrequently: true }); q.fillStyle = '#fff'; q.font = `700 ${px}px Fredoka`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(txt, 450, 116, 880); const d = q.getImageData(0, 0, 900, 220).data, P = [], k = W / 900, st = step / k;
    for (let y = st / 2; y < 220; y += st) for (let x = st / 2; x < 900; x += st) if (d[(Math.floor(y) * 900 + Math.floor(x)) * 4 + 3] > 110) P.push([(x - 450) * k, (y - 110) * k]);
    P.sort((a, b) => a[0] - b[0]); const im = new THREE.InstancedMesh(new THREE.SphereGeometry(rr, 10, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), P.length), o = new THREE.Object3D(), col = new THREE.Color(); P.forEach((p, i) => { o.position.set(p[0], .35, p[1] + (li - (lines.length - 1) / 2) * gap); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, col.setHex(cols[Math.floor((p[0] + 60) / 3.2) % 5])); }); im.frustumCulled = false; im.n = P.length; g.add(im); g.L.push(im); });
  g.show = (...k) => g.L.forEach((m, i) => { m.count = Math.round(m.n * Math.max(0, Math.min(1, k[i] ?? 1))); m.visible = m.count > 0; }); return g;
}
