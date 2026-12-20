// STYLE B dark comedy #8 - "Why did Victorians cover their walls in poison?"  NEW sets + NEW cast
import { lib, wk } from './scenes_dark.js';
const rot = (m, ax, v) => { m.rotation[ax] = v; return m; };
const lights = (g, L, pc, pi, pp, sc, si, sp) => { const { THREE } = L; const pl = new THREE.PointLight(pc, pi, 16, 2); pl.position.set(...pp); g.add(pl); const s = new THREE.SpotLight(sc, si, 50, .8, .9, 2); s.position.set(...sp); s.target.position.set(0, 2, -4); s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -.0004; g.add(s, s.target); };
const GREEN = '#3f9a4a';
// patterned green wallpaper texture (damask-ish diamonds)
const paper = (L, a, b) => { const { K, X } = L; return K.rep(X.calm(a, .05), 3, 2); };

// 1: PARLOUR with green wallpaper
export function parlour(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 22, d: 24, h: 9, z0: -10, floor: K.rep(K.tile('#6a4a3a', '#5a3c2e', '#2a1c14', 4), 8, 8), wall: paper(L, '#3f8a46'), trim: '#3a2a1a', fr: .5, fm: 0, strips: false, ceil: '#d8d0b8' });
  for (let i = -3; i <= 3; i++) g.add(B(.5, 8.4, .08, '#2f7a38', i * 3, 4.2, -9.85));
  { const sg = K.sign('HOME SWEET\nHOME', 5.6, 2.4, '#1a3a20', '#f4ecd0', false, 110); sg.position.set(0, 6.8, -9.5); g.add(sg); g.add(B(6.0, 2.8, .14, '#c9a23a', 0, 6.8, -9.6, { roughness: .35, metalness: .8 })); }
  g.add(B(5, 1.8, 1.4, '#6a2a2a', -6, .9, -6.6)); g.add(B(5, 1.4, .5, '#6a2a2a', -6, 2.0, -7.2)); g.add(B(1.4, 1.0, 1.4, '#5a3a20', 6.4, .5, -6.8)); g.add(C(.45, .3, 1.1, '#e8e0c8', 6.4, 1.55, -6.8, 16, { roughness: .4 }));
  lights(g, L, '#ffd8a0', 8, [0, 4.4, -5], '#fff0d0', 150, [-2, 10, 8]); g.add(H.S.dust(24, [[-8, 0, -8], [8, 8, 5]], '#f0e8c8'));
  const lady = wk(K, { outfit: 'stew', suit: '#7a3a5a', hatType: 'pill', hatColor: '#5a2a4a', hairStyle: 'bun', hair: '#5a3a20', skin: '#f0d0b0', expr: 'proud', scale: .95 }); lady.position.set(-1.5, 0, -2.4); lady.rotation.y = .5; g.add(lady);
  const lord = wk(K, { outfit: 'suit', suit: '#3a3a4a', stripe: '#5a5a6a', lapel: '#2a2a3a', tie: '#c8a050', hatType: 'bowler', hatColor: '#1a1a22', hair: '#6a5a4a', mustache: true, skin: '#e8c8a0', expr: 'smug', scale: 1.0 }); lord.position.set(1.0, 0, -2.8); lord.rotation.y = -.3; g.add(lord);
  g.userData.cast = { lady, lord };
}
// 2: SCHEELE'S LAB (Sweden)
export function slab(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 22, d: 24, h: 9, z0: -10, floor: K.rep(K.tile('#5a5248', '#484038', '#221c18', 4), 8, 8), wall: K.rep(X.brick('#7a6a58', '#3a3028'), 4, 2), trim: '#2a2018', fr: .5, fm: 0, strips: false, ceil: '#2a2420' });
  { const sg = K.sign('SWEDEN\nLAB', 5.0, 2.4, '#1a2a4a', '#f4ecd0', false, 110); sg.position.set(0, 6.8, -9.5); g.add(sg); g.add(B(5.4, 2.8, .14, '#c9a23a', 0, 6.8, -9.6, { roughness: .35, metalness: .8 })); }
  g.add(B(9, 1.5, 1.6, '#4a3018', 0, .75, -6.6)); g.add(B(9.4, .16, 1.9, '#6a4a28', 0, 1.58, -6.6));
  for (let i = 0; i < 6; i++) { const col = i % 2 ? GREEN : '#c8d8a0'; g.add(mk(new THREE.SphereGeometry(.3, 14, 12), K.glow(col, .5), null, -3.6 + i * 1.4, 2.0, -6.6)); g.add(C(.1, .14, .3, '#d8d8d0', -3.6 + i * 1.4, 1.76, -6.6, 10, { roughness: .2 })); }
  { const cb = mk(new THREE.BoxGeometry(2.8, 1.8, 1.0), GREEN, { roughness: .6 }, -7.6, .9, -7.4); g.add(cb); }
  lights(g, L, '#8aff9a', 10, [0, 3.2, -6], '#ffe8c0', 140, [2, 10, 8]); g.add(H.S.dust(24, [[-8, 0, -8], [8, 8, 5]], '#e8f0d0'));
  const sc = wk(K, { outfit: 'lab', suit: '#d8d0c0', lapel: '#b0a890', hair: '#8a8a88', glasses: true, skin: '#e2bd92', expr: 'proud', scale: 1.0 }); sc.position.set(1.0, 0, -2.7); sc.rotation.y = -.3; g.add(sc);
  const as = wk(K, { outfit: 'overalls', suit: '#5a6a5a', hatType: 'flat', hatColor: '#3a3a30', hair: '#6a3a1a', skin: '#e2bd92', expr: 'awe', scale: .85 }); as.position.set(-1.5, 0, -2.3); as.rotation.y = .5; g.add(as);
  g.userData.cast = { scheele: sc, assistant: as };
}
// 3: GREEN GOODS SHOP (wallpaper, dresses, candles, toys)
export function goods(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 24, d: 24, h: 9.4, z0: -10, floor: K.rep(K.tile('#6a5a4a', '#5a4c3e', '#2a221a', 4), 8, 8), wall: K.rep(X.calm('#d8c8a0', .03), 3, 2), trim: '#3a2a1a', fr: .5, fm: 0, strips: false, ceil: '#e0d8c0' });
  { const sg = K.sign('EVERYTHING\nGREEN', 6.0, 2.6, '#1a4a26', '#f4f0d0', false, 110); sg.position.set(0, 7.2, -9.5); g.add(sg); g.add(B(6.4, 3.0, .14, '#c9a23a', 0, 7.2, -9.6, { roughness: .35, metalness: .8 })); }
  // shelves: green wallpaper rolls, candles, toys, dresses on stands
  for (const y of [2.4, 4.2]) g.add(B(15, .14, 1.0, '#5a3a1c', 0, y, -9.2));
  for (let i = 0; i < 12; i++) g.add(C(.3, .3, 1.0, GREEN, -6.6 + i * 1.2, 2.96, -9.2, 14, { roughness: .6 }));
  for (let i = 0; i < 12; i++) { g.add(C(.14, .14, .9, '#4aa858', -6.6 + i * 1.2, 4.7, -9.2, 10, { roughness: .6 })); g.add(mk(new THREE.SphereGeometry(.08, 8, 8), K.glow('#ffe090', .8), null, -6.6 + i * 1.2, 5.2, -9.2)); }
  for (const x of [-6.5, 6.5]) { g.add(C(.7, 1.0, 2.8, GREEN, x, 1.4, -6.6, 18, { roughness: .6 })); g.add(mk(new THREE.SphereGeometry(.5, 14, 12), '#e8c8a0', { roughness: .6 }, x, 3.2, -6.6)); }
  for (let i = 0; i < 4; i++) g.add(B(.6, .6, .6, GREEN, -3 + i * 2, 1.0, -6.4, { roughness: .6 }));
  lights(g, L, '#d8ffd0', 8, [0, 4.4, -5], '#fff0d0', 150, [2, 10, 8]); g.add(H.S.dust(24, [[-8, 0, -8], [8, 8, 5]], '#f0f0d0'));
  const sk = wk(K, { outfit: 'suit', suit: '#2a5a3a', stripe: '#4a7a5a', lapel: '#1a4a2a', tie: '#f0e0b0', hatType: 'bowler', hatColor: '#2a2a22', hair: '#6a5a4a', mustache: true, skin: '#e8c8a0', expr: 'proud', scale: 1.0 }); sk.position.set(1.1, 0, -2.7); sk.rotation.y = -.3; g.add(sk);
  const cu = wk(K, { outfit: 'stew', suit: '#4a8a5a', hatType: 'pill', hatColor: '#3a6a46', hairStyle: 'long', hair: '#4a2a1a', skin: '#f0d0b0', expr: 'awe', scale: .95 }); cu.position.set(-1.5, 0, -2.4); cu.rotation.y = .5; g.add(cu);
  g.userData.cast = { shopkeeper: sk, customer: cu };
}
// 4: DOCTOR'S SURGERY
export function surgery(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 22, d: 24, h: 8.8, z0: -10, floor: K.rep(K.tile('#6a7a70', '#566660', '#2a3430', 4), 8, 8), wall: K.rep(X.calm('#7a8a84', .03), 3, 2), trim: '#3a4a44', fr: .5, fm: 0, strips: false, ceil: '#b8c4c0' });
  { const sg = K.sign('DAMP ROOMS:\nDANGER', 5.8, 2.6, '#5a1010', '#f4ecd0', false, 100); sg.position.set(0, 6.8, -9.5); g.add(sg); g.add(B(6.2, 3.0, .14, '#c9a23a', 0, 6.8, -9.6, { roughness: .35, metalness: .8 })); }
  g.add(B(5.4, 1.2, 1.8, '#4a3018', -5.4, .6, -7.2)); g.add(B(2.0, 2.0, 1.2, '#5a4a38', 6.4, 1.0, -7.8)); g.add(B(3.2, 3.4, .5, '#e8e0d0', 6.4, 4.2, -9.3));
  for (let i = 0; i < 3; i++) g.add(mk(new THREE.CylinderGeometry(.22, .26, .7, 14), K.glow(i ? '#90e0a0' : '#e0f0c0', .35), null, -6.5 + i * .9, 1.6 + .35, -7.2));
  lights(g, L, '#dfffee', 8, [0, 4.4, -5], '#e8fff4', 150, [-2, 10, 8]); g.add(H.S.dust(24, [[-8, 0, -8], [8, 8, 5]], '#e8fff4'));
  const dc = wk(K, { outfit: 'lab', suit: '#e8e8e0', lapel: '#c8c8c0', hair: '#7a7a78', glasses: true, mustache: true, skin: '#e2bd92', expr: 'worry', scale: 1.0 }); dc.position.set(1.1, 0, -2.7); dc.rotation.y = -.3; g.add(dc);
  const pt = wk(K, { outfit: 'stew', suit: '#5a6a8a', hatType: 'pill', hatColor: '#d8d0b8', hairStyle: 'bun', hair: '#5a3a20', skin: '#e8dcc0', expr: 'sad', scale: .95 }); pt.position.set(-1.5, 0, -2.4); pt.rotation.y = .5; g.add(pt);
  g.userData.cast = { doctor: dc, patient: pt };
}
