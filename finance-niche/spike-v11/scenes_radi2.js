// STYLE B dark comedy #4 v2 (upgrade pack) - "Why did Americans drink radioactive water for their health?"  NEW sets + NEW cast
// sets: tonic shop (1920s), bottling works (400,000 bottles), golf course, hospital ward 1932, night lab with glowing skeleton
import { lib, wk } from './scenes_dark.js';
const put = (g, o) => (g.add(o), o);
let _s = 4417; const rnd = () => (_s = (_s * 16807) % 2147483647) / 2147483647;

// ---------- props ----------
// Radithor bottle: green glowing liquid, cork, curved label (cylinder segment, not a flat plane)
const bottle = (L, s = 1, label = true) => {
  const { THREE, mk, K } = L, g = new THREE.Group(), r = .17, hgt = .62;
  g.add(mk(new THREE.CylinderGeometry(r, r, hgt, 20), K.glow('#8dff9a', .5), null, 0, 0, 0));
  g.add(mk(new THREE.CylinderGeometry(r * .42, r, .2, 20), K.glow('#8dff9a', .5), null, 0, hgt / 2 + .08, 0));
  g.add(mk(new THREE.CylinderGeometry(r * .4, r * .4, .22, 14), '#6a4a2a', { roughness: .8 }, 0, hgt / 2 + .3, 0));
  g.add(mk(new THREE.CylinderGeometry(r * 1.06, r * 1.06, .05, 20), '#cfd8d0', { roughness: .15, metalness: .1 }, 0, -hgt / 2, 0));
  if (label) { const lb0 = K.sign('RADI-\nTHOR', r * 2.4, hgt * .5, '#f2ead0', '#1a3a1a', false, 70); const lb = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.02, r * 1.02, hgt * .5, 24, 1, true, -.8, 1.6), lb0.material); lb.position.y = -.02; g.add(lb); }
  g.scale.setScalar(s); return g;
};
// glowing X-ray skeleton (flat-ish, lying or standing), cap optional
const skeleton = (L, glow = '#9dffb0', cap = false) => {
  const { THREE, mk, K } = L, g = new THREE.Group(), M = () => K.glow(glow, .8), mat = M();
  const bone = (geo, x, y, z, rx = 0, rz = 0) => { const m = mk(geo, mat, null, x, y, z); m.rotation.set(rx, 0, rz); g.add(m); return m; };
  bone(new THREE.SphereGeometry(.32, 18, 14), 0, 3.25, 0); const sc = g.children[g.children.length - 1]; sc.scale.set(.9, 1.05, .95);
  bone(new THREE.BoxGeometry(.34, .16, .3), 0, 2.95, .04);
  for (const sx of [-1, 1]) { bone(new THREE.SphereGeometry(.09, 8, 8), sx * .13, 3.28, .27); }
  for (let i = 0; i < 9; i++) bone(new THREE.CylinderGeometry(.06, .06, .12, 8), 0, 2.7 - i * .17, -.04);
  for (let i = 0; i < 5; i++) { const r = bone(new THREE.TorusGeometry(.3 - i * .02, .028, 6, 20), 0, 2.62 - i * .16, 0); r.rotation.x = Math.PI / 2; r.scale.set(1, .75, 1); }
  bone(new THREE.BoxGeometry(.5, .2, .24), 0, 1.7, 0);
  for (const sx of [-1, 1]) { bone(new THREE.CapsuleGeometry(.05, .75, 4, 8), sx * .5, 2.4, 0, 0, sx * .12); bone(new THREE.CapsuleGeometry(.045, .7, 4, 8), sx * .58, 1.7, .05, 0, sx * .06); bone(new THREE.CapsuleGeometry(.065, .9, 4, 8), sx * .2, 1.0, 0); bone(new THREE.CapsuleGeometry(.055, .9, 4, 8), sx * .2, .15, 0); bone(new THREE.BoxGeometry(.18, .08, .34), sx * .2, -.2, .08); }
  if (cap) { const c1 = mk(new THREE.CylinderGeometry(.34, .36, .12, 18), '#2a5a3a', { roughness: .8 }, 0, 3.52, 0); g.add(c1); const br = mk(new THREE.BoxGeometry(.4, .04, .24), '#1a3a28', { roughness: .8 }, 0, 3.47, .34); g.add(br); }
  return g;
};
const geiger = (L) => { const { THREE, mk, K } = L, g = new THREE.Group(); g.add(mk(new THREE.BoxGeometry(.9, .7, .5), '#4a5a48', { roughness: .6 }, 0, .35, 0)); g.add(mk(new THREE.CylinderGeometry(.22, .22, .05, 20), K.glow('#d8ffd0', .6), null, -.2, .45, .26)).rotation.x = Math.PI / 2; g.add(mk(new THREE.BoxGeometry(.5, .06, .06), '#1a1a1a', { roughness: .5 }, .1, .66, .1)); return g; };

const rot = (m, ax, v) => { m.rotation[ax] = v; return m; };
const spot = (g, THREE, c, i, p, t = [0, 2, -4]) => { const sp = new THREE.SpotLight(c, i, 50, .8, .9, 2); sp.position.set(...p); sp.target.position.set(...t); sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -.0004; g.add(sp, sp.target); };
const plant = (L, x, z, wilt) => { const { THREE, mk, C, rod } = L, p = new THREE.Group(); p.add(C(.3, .24, .4, '#8a4a2a', 0, .2, 0, 14, { roughness: .8 })); for (let i = 0; i < 6; i++) { const a = i * 1.05, l = .5 + (i % 3) * .12; const st = rod([0, .4, 0], [Math.cos(a) * l * (wilt ? 1.1 : .5), .4 + (wilt ? .3 : .6) - (wilt ? i * .02 : 0), Math.sin(a) * l * (wilt ? 1.1 : .5)], .02, wilt ? '#6a6a2a' : '#3a7a3a'); p.add(st); const lf = mk(new THREE.SphereGeometry(.14, 8, 6), wilt ? '#8a8a3a' : '#4a9a46', { roughness: .9 }, Math.cos(a) * l * (wilt ? 1.1 : .5), (wilt ? .3 : .75) - (wilt ? i * .05 : 0), Math.sin(a) * l * (wilt ? 1.1 : .5)); lf.scale.set(1, .35, 1); p.add(lf); } p.position.set(x, 0, z); return p; };
const armchair = (L, x, z, col = '#6a2a2a') => { const { B } = L, c = new L.THREE.Group(); c.add(B(2.2, .5, 2.0, col, 0, .9, 0, { roughness: .8 })); c.add(B(2.2, 2.0, .45, col, 0, 1.9, -.9, { roughness: .8 })); c.add(B(.45, 1.1, 2.0, col, -1.1, 1.3, 0, { roughness: .8 })); c.add(B(.45, 1.1, 2.0, col, 1.1, 1.3, 0, { roughness: .8 })); for (const sx of [-.9, .9]) for (const sz of [-.8, .8]) c.add(B(.2, .65, .2, '#2a1a10', sx, .32, sz)); c.position.set(x, 0, z); return c; };

// ---------- 1: DRUGSTORE (soda-fountain pharmacy, 1926) ----------
export function drug(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 22, d: 24, h: 9, z0: -10, floor: K.rep(K.tile('#8a8068', '#2a3a30', '#141810', 4), 8, 8), wall: K.rep(X.calm('#6a5e44', .03), 3, 2), trim: '#3a2a1a', fr: .4, fm: 0, strips: false, ceil: '#5a5040' });
  // back wall apothecary cabinet with drawers + glowing bottles
  g.add(B(13, 5.6, .8, '#4a2c18', 0, 3.4, -9.5, { roughness: .6 })); for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) g.add(B(1.3, .7, .06, '#6a4a2a', -5.6 + i * 1.4, 1.5 + r * 1.55, -9.08, { roughness: .5 }));
  for (let i = 0; i < 12; i++) { const b = bottle(L, .85, false); b.position.set(-5.4 + i * .98, 5.9, -9.1); g.add(b); }
  { const sg = K.sign('RADITHOR\nTHE WATER OF LIFE', 6.6, 2.4, '#12261a', '#d8ffd0', false, 100); sg.position.set(0, 7.5, -9.5); g.add(sg); g.add(B(7.0, 2.8, .14, '#c9a23a', 0, 7.5, -9.6, { roughness: .35, metalness: .8 })); }
  // marble counter + pedestal with the hero bottle
  g.add(B(12, 1.5, 1.6, '#b8b0a0', 0, .75, -6.4, { roughness: .35 })); g.add(B(12.4, .2, 1.9, '#5a5a58', 0, 1.6, -6.4, { roughness: .2, metalness: .3 }));
  { g.add(C(.55, .7, 1.2, '#8a8068', -.2, .6, -3.9, 20, { roughness: .5 })); const hb = bottle(L, 1.7); hb.position.set(-.2, 2.0, -3.9); g.add(hb); g.userData.heroBottle = hb; const gl = new THREE.PointLight('#8dff9a', 6, 8, 2); gl.position.set(-.2, 2.4, -3.2); g.add(gl); }
  // foreground: bottles at the lens edge + bg gag: a wilted plant
  { const fb = bottle(L, 1.3, false); fb.position.set(-3.6, 1.0, 1.2); g.add(fb); const fb2 = bottle(L, 1.1, false); fb2.position.set(3.7, 1.0, .8); g.add(fb2); g.add(C(.7, .7, .1, '#e8e0c8', -3.6, .05, 1.2, 20)); }
  g.add(plant(L, 6.6, -5.4, true));
  g.add(H.S.dust(26, [[-8, 0, -8], [8, 8, 5]], '#d8ffd0')); { const pl = new THREE.PointLight('#8dff9a', 6, 14, 2); pl.position.set(0, 3.8, -6.5); g.add(pl); } spot(g, THREE, '#fff0d0', 150, [2, 10, 8]);
  const bailey = wk(K, { outfit: 'suit', suit: '#e8dcc0', stripe: '#c8b890', lapel: '#8a7a58', tie: '#1a3a6a', hatType: 'flat', hatColor: '#d8c890', hair: '#1a1410', mustache: true, skin: '#f0d0ac', expr: 'smug', scale: 1.1 }); bailey.position.set(1.4, 0, -2.8); bailey.rotation.y = -.35; g.add(bailey);
  const cust = wk(K, { outfit: 'stew', suit: '#3a6a8a', hatType: 'pill', hatColor: '#c8a040', hairStyle: 'bun', hair: '#7a3a1a', skin: '#f4dcc0', expr: 'awe', scale: .88 }); cust.position.set(-1.6, 0, -2.4); cust.rotation.y = .5; g.add(cust);
  g.userData.cast = { bailey, cust };
}

// ---------- 2: FACTORY (bottling line) ----------
export function fact(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 24, d: 24, h: 10, z0: -10, floor: K.rep(K.tile('#7a7a72', '#6a6a64', '#2a2a26', 4), 7, 8), wall: K.rep(X.brick('#8a6a50', '#3a2a22'), 5, 2), trim: '#1a1a18', fr: .45, fm: 0, strips: false, ceil: '#2a2a28' });
  { const sg = K.sign('SAFE TO DRINK*\n*TERMS APPLY', 6.6, 2.6, '#10201a', '#d8ffd0', false, 100); sg.position.set(0, 7.0, -9.5); g.add(sg); g.add(B(7.0, 3.0, .12, '#3a3a38', 0, 7.0, -9.6)); }
  g.add(B(18, .5, 1.5, '#3a3a40', 0, 1.2, -6.4, { roughness: .5, metalness: .5 })); for (const x of [-8, -4, 0, 4, 8]) g.add(B(.3, 1.2, 1.2, '#2a2a30', x, .6, -6.4));
  for (let i = 0; i < 16; i++) { const b = bottle(L, 1.0); b.position.set(-8.2 + i * 1.1, 1.45 + .32, -6.4); g.add(b); }
  g.add(C(2.0, 2.2, 4.2, '#5a6a6a', -9, 2.1, -6.8, 28, { roughness: .4, metalness: .7 })); g.add(mk(new THREE.CylinderGeometry(1.9, 1.9, .1, 28), K.glow('#8dff9a', .9), null, -9, 4.22, -6.8));
  for (let k = 0; k < 3; k++) for (let j = 0; j < 4 - k; j++) g.add(B(1.7, 1.1, 1.3, '#b8944a', 5.4 + k * 1.9, .55 + j * 1.12, -7.9, { roughness: .8 }));
  for (let j = 0; j < 3; j++) g.add(B(1.7, 1.1, 1.3, '#b8944a', -6.4, .55 + j * 1.12, -3.0 + 0, { roughness: .8 }));  // foreground crates
  g.add(rod([-6, 8.6, -7], [6, 8.6, -7], .12, '#3a3a38')); for (let i = 0; i < 5; i++) { g.add(rod([-5 + i * 2.5, 8.6, -7], [-5 + i * 2.5, 7.6, -7], .03, '#222')); const lamp = mk(new THREE.SphereGeometry(.28, 12, 10), K.glow('#ffe6b0', .9), null, -5 + i * 2.5, 7.4, -7); g.add(lamp); }
  { const pl = new THREE.PointLight('#8dff9a', 20, 18, 2); pl.position.set(-4, 3.5, -4); g.add(pl); } spot(g, THREE, '#ffe0b0', 280, [-1, 11, 7], [0, 1.5, -5]); g.add(H.S.dust(26, [[-9, 0, -8], [9, 8, 5]], '#cfe8d0'));
  const bailey = wk(K, { outfit: 'suit', suit: '#e8dcc0', stripe: '#c8b890', lapel: '#8a7a58', tie: '#1a3a6a', hatType: 'flat', hatColor: '#d8c890', hair: '#1a1410', mustache: true, skin: '#f0d0ac', expr: 'proud', scale: 1.1 }); bailey.position.set(1.2, 0, -2.7); bailey.rotation.y = -.3; g.add(bailey);
  const wr = wk(K, { outfit: 'overalls', suit: '#6a4a3a', hatType: 'flat', hatColor: '#4a4a30', hair: '#2a2a2a', skin: '#c89a70', expr: 'grit', scale: .95 }); wr.position.set(-1.8, 0, -2.4); wr.rotation.y = .5; g.add(wr);
  g.userData.cast = { bailey, wr };
}

// ---------- 3: GOLF CLUB (late afternoon) ----------
export function club(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(120, 70), new THREE.MeshStandardMaterial({ map: K.rep(X.calm('#5a9a46', .06), 10, 6), roughness: 1 })); gr.rotation.x = -Math.PI / 2; gr.position.set(0, 0, -8); gr.receiveShadow = true; g.add(gr);
  for (const [x, z, sx, sy] of [[-14, -22, 16, 3.2], [10, -26, 20, 4], [-30, -28, 18, 5]]) { const h = mk(new THREE.SphereGeometry(1, 24, 14), '#4e8a3e', { roughness: 1 }, x, -.4, z); h.scale.set(sx, sy, 8); g.add(h); }
  const tree = (x, z, h, k) => { const t = new THREE.Group(); t.add(C(.3 * k, .45 * k, h, '#5a4028', 0, h / 2, 0, 10, { roughness: .95 })); for (let i = 0; i < 5; i++) { const b = mk(new THREE.IcosahedronGeometry((1.2 + rnd() * .5) * k, 1), ['#3a7a3a', '#2f6a30', '#448a40'][i % 3], { roughness: 1 }, (rnd() - .5) * 1.8 * k, h + (rnd() - .3) * 1.2 * k, (rnd() - .5) * 1.6 * k); b.scale.y = .75; t.add(b); } t.position.set(x, 0, z); g.add(t); };
  [[-10, -11, 5.5, 1.2], [12, -12, 6.5, 1.3], [-17, -14, 7, 1.4], [18, -15, 6, 1.3]].forEach(a => tree(...a));
  { g.add(B(12, 4.2, 3, '#e8e0cc', 4, 2.1, -17, { roughness: .9 })); g.add(B(12.6, .6, 3.6, '#3a5a8a', 4, 4.5, -17)); { const sg = K.sign('CLUBHOUSE', 5.4, 1.2, '#1a2a4a', '#f0e8c8', false, 110); sg.position.set(4, 3.2, -15.4); g.add(sg); } }
  { g.add(rod([-6.5, 0, -7.5], [-6.5, 4.2, -7.5], .06, '#f0f0f0')); g.add(mk(new THREE.BoxGeometry(1.1, .7, .04), '#e8c82a', { roughness: .7 }, -5.95, 3.85, -7.5)); }
  { const py = new THREE.Group(); for (let r = 0; r < 5; r++) for (let i = 0; i < 6 - r; i++) { const b = bottle(L, 1.0, r === 0 && i === 0); b.position.set((i - (5 - r) / 2) * .46, .31 + r * .62, 0); py.add(b); } py.position.set(4.8, 0, -4.6); g.add(py); g.userData.empties = py; }
  // foreground: bench slat + golf ball + bg gag: ball with a "caution" cone
  g.add(mk(new THREE.SphereGeometry(.14, 14, 12), '#ffffff', { roughness: .4 }, -3.4, .14, 1.0)); g.add(C(.04, .04, .4, '#e8e8e8', -3.4, .2, 1.0, 8)); g.add(mk(new THREE.ConeGeometry(.35, .9, 14), '#ff7a1a', { roughness: .7 }, -7.6, .45, -4.6));
  { const mo = new THREE.Mesh(new THREE.CircleGeometry(2.6, 40), K.glow('#fff4d0', 1.0)); mo.position.set(16, 22, -60); g.add(mo); }
  g.add(H.S.dust(20, [[-9, 0, -8], [9, 6, 5]], '#fff8d8'));
  const by = wk(K, { outfit: 'suit', suit: '#9a8a5a', stripe: '#7a6a3a', lapel: '#5a4a28', tie: '#8a1f1f', hatType: 'flat', hatColor: '#c8b068', hair: '#5a3a20', mustache: true, skin: '#d8a880', expr: 'proud', scale: 1.05 }); by.position.set(-.2, 0, -2.7); by.rotation.y = .1; g.add(by);
  const cad = wk(K, { outfit: 'overalls', suit: '#5a7a8a', hatType: 'flat', hatColor: '#2a2a30', hair: '#8a4a1a', skin: '#e8c8a0', expr: 'worry', scale: .8 }); cad.position.set(-2.4, 0, -2.2); cad.rotation.y = .6; g.add(cad);
  g.userData.cast = { byers: by, caddy: cad };
}

// ---------- 4: SICKROOM 1932 ----------
export function sick(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 22, d: 24, h: 8.6, z0: -10, floor: K.rep(K.tile('#8a9a94', '#6a7a74', '#34423f', 4), 8, 8), wall: K.rep(X.calm('#7a9a90', .02), 3, 2), trim: '#4a5a58', fr: .45, fm: 0, strips: false, ceil: '#9aa8a4' });
  g.add(B(22, 1.4, .2, '#5a7a74', 0, .7, -9.9));
  { g.add(B(3.2, .5, 6.2, '#f0f0e8', -6.4, 1.4, -6.4, { roughness: .9 })); g.add(B(3.2, .3, 6.4, '#3a3a40', -6.4, .85, -6.4, { roughness: .5, metalness: .6 })); g.add(B(3.2, 2.2, .2, '#3a3a40', -6.4, 2.0, -9.5, { roughness: .5, metalness: .6 })); }
  { g.add(B(5.4, 4.0, .3, '#2a2a2e', 2.2, 5.0, -9.8)); const lb = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 3.4), K.glow('#e8fff0', .55)); lb.position.set(2.2, 5.0, -9.62); g.add(lb); const sk = skeleton(L, '#2a6a4a'); sk.scale.setScalar(.8); sk.position.set(2.2, 3.6, -9.55); g.add(sk); }
  { const cal = K.sign('GET WELL SOON', 3.4, 1.4, '#e8e0c0', '#8a1f1f', false, 120); cal.position.set(-2.6, 6.4, -9.5); g.add(cal); }
  g.add(B(3.0, 1.9, 1.4, '#7a8a86', 8.4, .95, -7.5, { roughness: .6 })); g.add(B(3.2, .12, 1.6, '#aab8b4', 8.4, 1.95, -7.5)); { const vb = bottle(L, .9, false); vb.position.set(8.4, 2.4, -7.5); g.add(vb); }
  // foreground: drip stand + door frame edge
  g.add(rod([-3.9, 0, 0.6], [-3.9, 4.2, 0.6], .05, '#c8c8d0', { metalness: .8, roughness: .3 })); g.add(mk(new THREE.SphereGeometry(.22, 12, 10), K.glow('#d8ffd8', .4), null, -3.9, 4.0, .6)); g.add(B(.5, 8, .4, '#4a5a58', 4.6, 4, 1.2));
  for (const x of [-4, 6]) { const pl = new THREE.PointLight('#dfffee', 6, 16, 2); pl.position.set(x, 6.4, -2); g.add(pl); } spot(g, THREE, '#e8fff4', 70, [0, 10, 7]); g.add(H.S.dust(20, [[-8, 0, -8], [8, 8, 5]], '#e8fff4'));
  const by = wk(K, { outfit: 'suit', suit: '#e0e6ee', stripe: '#aab8cc', lapel: '#c8d2de', tie: '#e0e6ee', hair: '#5a4a38', skin: '#ead8bc', expr: 'sad', scale: 1.0 }); by.position.set(-.8, 0, -2.6); by.rotation.y = .35; g.add(by);
  const dr = wk(K, { outfit: 'lab', suit: '#f4f4f0', lapel: '#dcdcd8', hair: '#aaaaa8', glasses: true, skin: '#d8b890', expr: 'worry', scale: 1.08 }); dr.position.set(1.3, 0, -2.3); dr.rotation.y = -.4; g.add(dr);
  g.userData.cast = { byers: by, doctor: dr };
}

// ---------- 5: STUDY (symmetrical finale: the glowing skeleton in the armchair) ----------
export function study(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 22, d: 24, h: 8.6, z0: -10, floor: K.rep(K.tile('#3a2a20', '#2e2018', '#120c08', 4), 8, 8), wall: K.rep(X.calm('#3a4a40', .03), 3, 2), trim: '#1a1208', fr: .5, fm: 0, strips: false, ceil: '#0e1210' });
  for (const s of [-1, 1]) { g.add(B(2.6, 6.4, .4, '#2a1c10', s * 6.6, 3.2, -9.6)); for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) g.add(B(.28, .8, .3, ['#6a2a2a', '#2a4a6a', '#8a6a2a'][(r + i) % 3], s * 6.6 - 1.0 + i * .4, 1.2 + r * 1.35, -9.3)); }
  { const sg = K.sign('IN MEMORY OF\nEBEN BYERS', 5.4, 2.0, '#0c1a12', '#8dff9a', false, 100); sg.position.set(0, 6.9, -9.5); g.add(sg); }
  g.add(armchair(L, 0, -5.4)); { const sk = skeleton(L, '#8dff9a', false); sk.scale.setScalar(.62); sk.position.set(0, 1.15, -5.5); g.add(sk); g.userData.skel = sk; }
  for (const s of [-1, 1]) { g.add(B(1.2, 1.5, 1.2, '#2a1c10', s * 3.6, .75, -5.4)); const b = bottle(L, 1.0); b.position.set(s * 3.6, 2.0, -5.4); g.add(b); }
  { const pl = new THREE.PointLight('#5aff8a', 30, 18, 2); pl.position.set(0, 3.6, -3.8); g.add(pl); } spot(g, THREE, '#70ffa0', 160, [0, 10, 8], [0, 1.5, -5.4]); g.add(H.S.dust(30, [[-9, 0, -9], [9, 8, 5]], '#8dff9a'));
  g.userData.cast = {};
}
