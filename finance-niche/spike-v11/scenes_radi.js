// STYLE B dark comedy #4 - "Why did Americans drink radioactive water for their health?"  NEW sets + NEW cast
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

// ---------- 1: 1920s TONIC SHOP ----------
export function tonic(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 22, d: 24, h: 8.6, z0: -10, floor: K.rep(K.tile('#cfc6a8', '#8a9a7a', '#4a4a3a', 4), 8, 8), wall: K.rep(X.calm('#6a8a6a', .03), 3, 2), trim: '#2a3a28', fr: .4, fm: 0, strips: false, ceil: '#4a5446' });
  // back wall: shelves of glowing green bottles
  for (let r = 0; r < 2; r++) { g.add(B(12.4, .12, 1.0, '#3a2a18', 0, 3.0 + r * 1.5, -9.4)); for (let i = 0; i < 18; i++) { const b = bottle(L, .9, false); b.position.set(-5.8 + i * .68, 3.0 + r * 1.5 + .42, -9.4); g.add(b); } }
  { const sg = K.sign('RADITHOR\nCERTIFIED\nRADIOACTIVE WATER', 6.8, 2.8, '#12261a', '#d8ffd0', false, 100); sg.position.set(0, 7.2, -9.5); g.add(sg); g.add(B(7.2, 3.2, .14, '#c9a23a', 0, 7.2, -9.6, { roughness: .35, metalness: .8 })); }
  // counter with a pyramid of bottles and the hero bottle
  g.add(B(11, 1.6, 1.7, '#4a2c18', 0, .8, -6.2, { roughness: .45 })); g.add(B(11.3, .2, 1.9, '#7a5030', 0, 1.7, -6.2, { roughness: .3 }));
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) { const b = bottle(L, .9); b.position.set(3.2 + (i - (3 - r) / 2 + .5) * .7, 1.8 + .28 + r * .56, -6.2); g.add(b); }
  { const hb = bottle(L, 1.6); hb.rotation.set(0, -.3, 1.45); hb.position.set(-2.2, 2.2, -5.6); g.add(hb); g.userData.heroBottle = hb; }
  g.add(mk(new THREE.BoxGeometry(1.2, .9, .9), '#2a2a30', { roughness: .4, metalness: .6 }, -4.6, 2.15, -6.1));
  { const pl = new THREE.PointLight('#8dff9a', 8, 14, 2); pl.position.set(0, 3.2, -6.5); g.add(pl); }
  { const sp = new THREE.SpotLight('#ffe8b8', 160, 50, .8, .9, 2); sp.position.set(2, 10, 8); sp.target.position.set(0, 2, -4); sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -.0004; g.add(sp, sp.target); }
  g.add(H.S.dust(26, [[-8, 0, -8], [8, 8, 5]], '#d8ffd0'));
  const bailey = wk(K, { outfit: 'suit', suit: '#a8602a', stripe: '#d8b060', lapel: '#6a3a14', tie: '#8a1f1f', hatType: 'flat', hatColor: '#e8d8a0', hair: '#2a1810', mustache: true, skin: '#e8c8a0', expr: 'smug', scale: 1.0 }); bailey.position.set(1.0, 0, -2.8); bailey.rotation.y = -.3; g.add(bailey);
  const cust = wk(K, { outfit: 'stew', suit: '#8a3a5a', hatType: 'pill', hatColor: '#8a3a5a', hairStyle: 'bun', hair: '#4a2a1a', skin: '#f4dcc0', expr: 'awe', scale: .95 }); cust.position.set(-1.4, 0, -2.4); cust.rotation.y = .45; g.add(cust);
  g.userData.cast = { bailey, cust };
}

// ---------- 2: BOTTLING WORKS (400,000 bottles) ----------
export function works(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 24, d: 24, h: 9.4, z0: -10, floor: K.rep(K.tile('#6a6a62', '#5a5a54', '#2a2a26', 4), 7, 8), wall: K.rep(X.brick('#7a5a46', '#3a2a22'), 5, 2), trim: '#1a1a18', fr: .45, fm: 0, strips: false, ceil: '#2a2a28' });
  { const bd = K.sign('400,000\nBOTTLES SOLD', 6.4, 2.8, '#10201a', '#d8ffd0', false, 100); bd.position.set(0, 6.6, -9.5); g.add(bd); g.add(B(6.8, 3.2, .12, '#3a3a38', 0, 6.6, -9.6)); }
  // conveyor of bottles
  g.add(B(16, .5, 1.5, '#3a3a40', 0, 1.2, -6.4, { roughness: .5, metalness: .5 })); for (const x of [-7, -3.5, 0, 3.5, 7]) g.add(B(.3, 1.2, 1.2, '#2a2a30', x, .6, -6.4));
  for (let i = 0; i < 14; i++) { const b = bottle(L, 1.0); b.position.set(-7.2 + i * 1.1, 1.45 + .32, -6.4); g.add(b); }
  // vat of glowing green water with pipe
  { g.add(C(1.9, 2.1, 3.6, '#5a6a6a', -8.4, 1.8, -6.6, 28, { roughness: .4, metalness: .7 })); g.add(mk(new THREE.CylinderGeometry(1.8, 1.8, .1, 28), K.glow('#8dff9a', .9), null, -8.4, 3.62, -6.6)); g.add(rod([-6.6, 3.2, -6.6], [-5.2, 3.2, -6.6], .16, '#4a5a5a', { roughness: .4, metalness: .8 })); g.add(rod([-5.2, 3.2, -6.6], [-5.2, 1.9, -6.6], .16, '#4a5a5a', { roughness: .4, metalness: .8 })); g.userData.vat = true; }
  // stacked crates of finished bottles
  for (let k = 0; k < 3; k++) for (let j = 0; j < 4 - k; j++) g.add(B(1.7, 1.1, 1.3, '#a8844a', 5.0 + k * 1.9, .55 + j * 1.12, -7.8, { roughness: .8 }));
  for (let k = 0; k < 3; k++) { const b = bottle(L, 1.0); b.position.set(4.6 + k * .5, 4.9, -7.8); g.add(b); }
  { const pl = new THREE.PointLight('#8dff9a', 22, 18, 2); pl.position.set(-4, 3.5, -4); g.add(pl); }
  { const sp = new THREE.SpotLight('#ffe0b0', 280, 50, .8, .9, 2); sp.position.set(-1, 11, 7); sp.target.position.set(0, 1.5, -5); sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -.0004; g.add(sp, sp.target); }
  g.add(H.S.dust(26, [[-9, 0, -8], [9, 8, 5]], '#cfe8d0'));
  const bailey = wk(K, { outfit: 'suit', suit: '#a8602a', stripe: '#d8b060', lapel: '#6a3a14', tie: '#8a1f1f', hatType: 'flat', hatColor: '#e8d8a0', hair: '#2a1810', mustache: true, skin: '#e8c8a0', expr: 'proud', scale: 1.0 }); bailey.position.set(.8, 0, -2.6); bailey.rotation.y = -.3; g.add(bailey);
  const wr = wk(K, { outfit: 'overalls', suit: '#3a5a6a', hatType: 'flat', hatColor: '#2a2a30', hair: '#4a2a1a', skin: '#d8a878', expr: 'grit', scale: 1.0 }); wr.position.set(-1.8, 0, -2.4); wr.rotation.y = .5; g.add(wr);
  g.userData.cast = { bailey, wr };
}

// ---------- 3: GOLF COURSE ----------
export function golf(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(120, 70), new THREE.MeshStandardMaterial({ map: K.rep(X.calm('#5a9a46', .06), 10, 6), roughness: 1 })); gr.rotation.x = -Math.PI / 2; gr.position.set(0, 0, -8); gr.receiveShadow = true; g.add(gr);
  // rolling hills + trees + distant clubhouse
  for (const [x, z, sx, sy] of [[-14, -22, 16, 3.2], [10, -26, 20, 4], [-30, -28, 18, 5], [26, -20, 14, 3]]) { const h = mk(new THREE.SphereGeometry(1, 24, 14), '#4e8a3e', { roughness: 1 }, x, -.4, z); h.scale.set(sx, sy, 8); g.add(h); }
  const tree = (x, z, h, k) => { const t = new THREE.Group(); t.add(C(.3 * k, .45 * k, h, '#5a4028', 0, h / 2, 0, 10, { roughness: .95 })); for (let i = 0; i < 5; i++) { const b = mk(new THREE.IcosahedronGeometry((1.2 + rnd() * .5) * k, 1), ['#3a7a3a', '#2f6a30', '#448a40'][i % 3], { roughness: 1 }, (rnd() - .5) * 1.8 * k, h + (rnd() - .3) * 1.2 * k, (rnd() - .5) * 1.6 * k); b.scale.y = .75; t.add(b); } t.position.set(x, 0, z); g.add(t); };
  [[-10, -11, 5.5, 1.2], [12, -12, 6.5, 1.3], [-17, -14, 7, 1.4], [18, -15, 6, 1.3], [-5, -16, 6, 1.2]].forEach(a => tree(...a));
  { g.add(B(12, 4.2, 3, '#b0a890', 4, 2.1, -17, { roughness: .9 })); g.add(B(12.6, .6, 3.6, '#8a3a2a', 4, 4.5, -17)); for (const x of [0, 3, 6, 9]) g.add(B(1.3, 1.5, .1, '#7ab0d0', x - 1, 2.4, -15.45, { roughness: .1 })); }
  // flag, hole, bag of clubs
  { g.add(rod([-6.5, 0, -7.5], [-6.5, 4.2, -7.5], .06, '#f0f0f0')); const fl = mk(new THREE.BoxGeometry(1.1, .7, .04), '#d8342a', { roughness: .7 }, -5.95, 3.85, -7.5); g.add(fl); g.add(mk(new THREE.CylinderGeometry(.4, .4, .05, 20), '#1a1a1a', null, -6.5, .02, -7.5)); }
  { const bag = new THREE.Group(); bag.add(C(.32, .36, 1.6, '#2a4a8a', 0, .8, 0, 16, { roughness: .6 })); for (let i = 0; i < 4; i++) { const cl = rod([0, 1.5, 0], [(i - 1.5) * .12, 2.5, .05], .03, '#c8c8d0', { metalness: .8, roughness: .3 }); bag.add(cl); } bag.position.set(2.2, 0, -3.0); bag.rotation.z = .12; g.add(bag); }
  // pyramid of empty Radithor bottles beside the tee = the "more than a thousand"
  { const py = new THREE.Group(); let n = 0; for (let r = 0; r < 5; r++) for (let i = 0; i < 6 - r; i++) { const b = bottle(L, 1.0, r === 0 && i === 0); b.position.set((i - (5 - r) / 2) * .46, .31 + r * .62, 0); py.add(b); n++; } py.position.set(4.8, 0, -4.6); g.add(py); g.userData.empties = py; }
  { const mo = new THREE.Mesh(new THREE.CircleGeometry(2.6, 40), K.glow('#fff4d0', 1.0)); mo.position.set(16, 22, -60); g.add(mo); }
  g.add(H.S.dust(20, [[-9, 0, -8], [9, 6, 5]], '#fff8d8'));
  const by = wk(K, { outfit: 'suit', suit: '#a8946a', stripe: '#8a7a50', lapel: '#6a5a38', tie: '#2a6a3a', hatType: 'flat', hatColor: '#2a5a3a', hair: '#4a3020', skin: '#c89a70', expr: 'proud', scale: 1.0 }); by.position.set(-.2, 0, -2.7); by.rotation.y = .1; g.add(by);
  const cad = wk(K, { outfit: 'overalls', suit: '#6a8a4a', hatType: 'flat', hatColor: '#3a3a30', hair: '#6a3a1a', skin: '#e2bd92', expr: 'worry', scale: .85 }); cad.position.set(-2.4, 0, -2.2); cad.rotation.y = .6; g.add(cad);
  g.userData.cast = { byers: by, caddy: cad };
}

// ---------- 4: HOSPITAL WARD, 1932 ----------
export function ward(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 22, d: 24, h: 8.4, z0: -10, floor: K.rep(K.tile('#7a8f8a', '#5a706a', '#34423f', 4), 8, 8), wall: K.rep(X.calm('#5a8274', .02), 3, 2), trim: '#4a5a58', fr: .45, fm: 0, strips: false, ceil: '#8a9894' });
  g.add(B(22, 1.4, .2, '#5a7a74', 0, .7, -9.9));
  // iron bed + calendar + X-ray light box showing a glowing skeleton
  { g.add(B(3.2, .5, 6.2, '#e8e8e0', -6.4, 1.4, -6.4, { roughness: .9 })); g.add(B(3.2, .3, 6.4, '#3a3a40', -6.4, .85, -6.4, { roughness: .5, metalness: .6 })); g.add(B(3.2, 2.2, .2, '#3a3a40', -6.4, 2.0, -9.5, { roughness: .5, metalness: .6 })); g.add(B(3.0, .3, 1.2, '#f4f4ee', -6.4, 1.85, -8.6)); }
  { g.add(B(5.4, 4.0, .3, '#2a2a2e', 1.8, 5.0, -9.8)); const lb = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 3.4), K.glow('#e8fff0', .55)); lb.position.set(1.8, 5.0, -9.62); g.add(lb); const sk = skeleton(L, '#2a6a4a'); sk.scale.setScalar(.8); sk.position.set(1.8, 3.6, -9.55); g.add(sk); g.userData.xray = lb; }
  { const cal = K.sign('1932', 2.4, 1.6, '#1a2a28', '#f4f0d8', false, 140); cal.position.set(-3.2, 6.4, -9.5); g.add(cal); g.add(B(2.6, 1.8, .1, '#1a2a28', -3.2, 6.4, -9.58)); g.userData.cal = cal; }
  g.add(B(3.0, 1.9, 1.4, '#7a8a86', 8.4, .95, -7.5, { roughness: .6 })); g.add(B(3.2, .12, 1.6, '#aab8b4', 8.4, 1.95, -7.5));
  for (const x of [-4, 6]) { const pl = new THREE.PointLight('#dfffee', 6, 16, 2); pl.position.set(x, 6.4, -2); g.add(pl); }
  { const sp = new THREE.SpotLight('#e8fff4', 70, 50, .8, .9, 2); sp.position.set(0, 10, 7); sp.target.position.set(0, 2, -4); sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -.0004; g.add(sp, sp.target); }
  g.add(H.S.dust(20, [[-8, 0, -8], [8, 8, 5]], '#e8fff4'));
  const by = wk(K, { outfit: 'suit', suit: '#dfe6ee', stripe: '#aab8cc', lapel: '#c8d2de', tie: '#dfe6ee', hair: '#4a3020', skin: '#e8dcc0', expr: 'sad', scale: 1.0 }); by.position.set(-.8, 0, -2.6); by.rotation.y = .35; g.add(by);
  const dr = wk(K, { outfit: 'lab', suit: '#f0f0ec', lapel: '#d8d8d4', hair: '#8a8a88', glasses: true, skin: '#e2bd92', expr: 'worry', scale: 1.0 }); dr.position.set(1.3, 0, -2.3); dr.rotation.y = -.4; g.add(dr);
  g.userData.cast = { byers: by, doctor: dr };
}

// ---------- 5: NIGHT LAB, glowing bones ----------
export function crypt(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 22, d: 24, h: 8.6, z0: -10, floor: K.rep(K.tile('#2a2e2c', '#202422', '#0a0c0a', 4), 8, 8), wall: K.rep(X.calm('#1e2a26', .03), 3, 2), trim: '#0e1412', fr: .5, fm: 0, strips: false, ceil: '#0a0e0c' });
  { const sk = skeleton(L, '#8dff9a', true); sk.position.set(1.2, .46, -6.6); sk.rotation.y = -.3; g.add(sk); g.userData.skel = sk; g.add(C(1.2, 1.4, .3, '#2a2a2a', 1.2, .08, -6.6, 24, { roughness: .6 })); g.add(rod([1.2, .2, -6.9], [1.2, 3.6, -6.9], .05, '#3a3a3a', { metalness: .8, roughness: .4 })); }
  { g.add(B(4.2, .2, 1.8, '#3a3026', -5.2, 2.4, -6.4)); for (const [x, z] of [[-6.9, -7.1], [-3.5, -7.1], [-6.9, -5.7], [-3.5, -5.7]]) g.add(B(.2, 2.4, .2, '#2a2018', x, 1.2, z)); const gc = geiger(L); gc.position.set(-4.6, 2.5, -6.2); gc.rotation.y = .4; g.add(gc); g.userData.geiger = gc; for (let i = 0; i < 4; i++) { const b = bottle(L, 1.0); b.position.set(-6.2 + i * .6, 2.85, -6.9); g.add(b); } }
  { const sg = K.sign('RADIUM\nHANDLE WITH CARE', 6.6, 1.6, '#0c1a12', '#8dff9a', false, 100); sg.position.set(0, 7.0, -9.5); g.add(sg); }
  { const pl = new THREE.PointLight('#5aff8a', 40, 20, 2); pl.position.set(1.2, 3.2, -5.6); g.add(pl); const pl2 = new THREE.PointLight('#5aff8a', 14, 16, 2); pl2.position.set(-4.8, 3.6, -5); g.add(pl2); }
  { const sp = new THREE.SpotLight('#70ffa0', 220, 50, .8, .9, 2); sp.position.set(-2, 10, 7); sp.target.position.set(0, 2, -5); sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -.0004; g.add(sp, sp.target); }
  g.add(H.S.dust(30, [[-9, 0, -9], [9, 8, 5]], '#8dff9a'));
  const tc = wk(K, { outfit: 'lab', suit: '#8a9a94', lapel: '#6a7a74', hair: '#2a2a2a', glasses: true, skin: '#d8b890', expr: 'deadpan', scale: 1.0 }); tc.position.set(-.8, 0, -2.6); tc.rotation.y = .3; g.add(tc);
  g.userData.cast = { tech: tc };
}
