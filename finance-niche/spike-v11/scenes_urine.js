// STYLE B dark comedy v19 - "Why did ancient Rome tax pee?" (Vespasian's urine tax) NEW sets + NEW cast
import { lib, wk } from './scenes_dark.js';
import { rot, lights, banner, lamp, add } from './scenes_c16.js';
const col = (L, x, z, h = 8, c = '#d8d0bc') => { const { C, B } = L, g = new L.THREE.Group(); g.add(B(1.5, .4, 1.5, c, 0, .2, 0, { roughness: .5 })); g.add(C(.5, .55, h, c, 0, h / 2 + .4, 0, 18, { roughness: .5 })); g.add(B(1.4, .4, 1.4, c, 0, h + .6, 0, { roughness: .5 })); g.position.set(x, 0, z); return g; };
const coin = (L, x, y, z, r = .3) => L.mk(new L.THREE.CylinderGeometry(r, r, .06, 16), '#d4aa3a', { roughness: .25, metalness: .9 }, x, y, z);
const toga = (L, x, y, z, c = '#f0ece0') => { const { B } = L; return B(1.4, 2.2, .08, c, x, y, z, { roughness: .95 }); };

// 1: FULLERY (laundry vats, hanging togas)
export function ufullery(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C, vase } = L;
  K.room(g, { w: 24, d: 24, h: 10, z0: -10, floor: K.rep(K.tile('#a89a7a', '#8a7c5e', '#3a3224', 4), 8, 8), wall: K.rep(X.calm('#c0a888', .04), 3, 2), trim: '#5a4a30', fr: .5, fm: 0, strips: false, ceil: '#4a3e2c' });
  banner(L, g, 'FULLONICA FELIX\nWE WASH THE TOGAS', 7.0, 2.4, '#5a1a22', '#f0e0b0', 7.8, '#c9a23a');
  for (const x of [-4.6, 0, 4.6]) { g.add(C(1.5, 1.4, 1.6, '#7a5a38', x, .8, -7.0, 24, { roughness: .6 })); g.add(mk(new THREE.CylinderGeometry(1.3, 1.3, .06, 24), '#e8e090', { roughness: .1, metalness: .1, transparent: true, opacity: .9 }, x, 1.58, -7.0)); }
  g.add(rod([-8.6, 5.4, -8.6], [8.6, 5.4, -8.6], .08, '#4a3a22')); for (let i = 0; i < 6; i++) g.add(toga(L, -7 + i * 2.8, 4.3, -8.6, ['#f0ece0', '#e8e0cc', '#f4f0e4'][i % 3]));
  for (let i = 0; i < 3; i++) { const am = vase('#b8683a', 1.6); am.position.set(7.4 + (i % 2) * .8, 0, -5.4 + i * .8); g.add(am); }   // amphorae of the key ingredient
  add(g, mk(new THREE.SphereGeometry(.4, 10, 8), '#f0ece0', { roughness: .9 }, -7.4, .4, -5.6)).scale.set(1.3, .6, 1);   // bg gag: sock lost in the wash
  g.add(col(L, 5.6, 1.6, 8));
  lights(g, L, '#ffd890', 14, [0, 5, -3.5], '#fff0c8', 150, [1, 10, 8]); g.add(H.S.dust(26, [[-9, 0, -8], [9, 8, 5]], '#f0e8c8'));
  const fu = wk(K, { outfit: 'overalls', suit: '#c8b890', hatType: 'flat', hatColor: '#8a6a3a', hair: '#4a3020', mustache: true, skin: '#d8a878', expr: 'proud', scale: 1.05 }); fu.position.set(1.3, 0, -2.7); fu.rotation.y = -.4; g.add(fu);
  const tn = wk(K, { outfit: 'overalls', suit: '#8a5a32', hatType: 'flat', hatColor: '#4a3220', hair: '#2a1a10', skin: '#c89868', expr: 'smug', scale: .9 }); tn.position.set(-1.6, 0, -2.3); tn.rotation.y = .5; g.add(tn);
  g.userData.cast = { fuller: fu, tanner: tn };
}
// 2: PALACE (treasury, empty chests)
export function upalace(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 24, d: 24, h: 11, z0: -10, floor: K.rep(K.tile('#a8a088', '#8a8268', '#3a3624', 4), 8, 8), wall: K.rep(X.calm('#b8a078', .03), 3, 2), trim: '#6a4a22', fr: .5, fm: 0, strips: false, ceil: '#4a3a24' });
  banner(L, g, 'IMPERIAL TREASURY\nBALANCE: SAD', 6.8, 2.4, '#1a1214', '#f0d890', 8.2, '#c9a23a');
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) g.add(col(L, s * (6.4 + i * 2.6), -8.6, 9));
  for (let i = 0; i < 5; i++) { const ch = new THREE.Group(); ch.add(B(2.0, 1.0, 1.2, '#5a3a1a', 0, .5, 0, { roughness: .7 })); ch.add(B(2.1, .2, 1.3, '#c9a23a', 0, 1.1, 0, { roughness: .3, metalness: .8 })); ch.position.set(-7.6 + i * 3.8, 0, -7.4); g.add(ch); }
  g.add(B(4.6, 1.0, 1.8, '#3a2412', 0, .5, -5.4, { roughness: .6 })); g.add(coin(L, -.3, 1.05, -5.4, .5)); for (let i = 0; i < 3; i++) g.add(coin(L, .5 + i * .02, 1.05 + i * .06, -5.3, .3));   // desk with the last few coins
  { const cb = mk(new THREE.SphereGeometry(.3, 10, 8), '#8a7a58', { roughness: .8 }, 6.2, .3, -4.6); g.add(cb); g.add(B(.9, .35, .6, '#2a2a2a', 6.2, .2, -4.6)); }   // bg gag: a sad cobweb-bag "COINS?"
  g.add(col(L, -5.6, 1.6, 8));
  lights(g, L, '#ffd890', 14, [0, 5.4, -3.5], '#fff0c8', 160, [0, 11, 8]); g.add(H.S.dust(26, [[-9, 0, -8], [9, 9, 5]], '#f0e8c8'));
  const vs = wk(K, { outfit: 'suit', suit: '#f0ece0', stripe: '#a22a4a', lapel: '#a22a4a', tie: '#a22a4a', hair: '#8a8a8a', skin: '#e0b888', mustache: true, expr: 'smug', scale: 1.1 }); vs.position.set(1.5, 0, -2.7); vs.rotation.y = -.4; g.add(vs);
  const ti = wk(K, { outfit: 'suit', suit: '#f4f0e4', stripe: '#6a2a8a', lapel: '#6a2a8a', tie: '#6a2a8a', hair: '#3a2a1c', skin: '#f0d0ac', expr: 'shock', scale: .92 }); ti.position.set(-1.6, 0, -2.3); ti.rotation.y = .5; g.add(ti);
  g.userData.cast = { vesp: vs, titus: ti };
}
// 3: FORUM (the public urinal gag)
export function uforum(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 26, d: 24, h: 11, z0: -10, floor: K.rep(K.tile('#b8b0a0', '#9a9284', '#3a3628', 4), 8, 8), wall: K.rep(X.brick('#b49a78', '#6a5a40'), 5, 2), trim: '#5a4a30', fr: .5, fm: 0, strips: false, ceil: '#3a3226' });
  banner(L, g, 'PUBLIC VESPASIANO\n(PAY AT EXIT)', 6.6, 2.4, '#e8dcb8', '#5a1a22', 7.2, '#8a6a2a');
  g.add(B(4.4, 3.4, 1.0, '#8a8272', 0, 1.7, -8.2, { roughness: .6 })); for (const s of [-1, 1]) g.add(B(1.6, 3.8, 2.2, '#8a8272', s * 2.2, 1.9, -7.4, { roughness: .6 })); g.add(B(4.4, .5, 2.6, '#a09888', 0, 3.7, -7.6));
  for (const s of [-1, 1]) g.add(col(L, s * 8.4, -8.4, 9));
  for (let i = 0; i < 6; i++) g.add(mk(new THREE.CylinderGeometry(.04, .04, .9, 6), '#6a4a2a', { roughness: .8 }, -4 + i * .5, 1.2, -4.2));   // queue rope posts
  { const sg = K.sign('LINE STARTS\nHERE', 2.6, 1.0, '#e8dcb8', '#2a1a10', false, 80); sg.position.set(-5.8, 1.6, -3.6); g.add(sg); }   // bg gag
  g.add(col(L, 6.0, 1.6, 8));
  lights(g, L, '#ffd890', 12, [0, 5, -3.5], '#fff0c8', 150, [0, 11, 8]); g.add(H.S.dust(24, [[-9, 0, -8], [9, 9, 5]], '#f0e8c8'));
  const ci = wk(K, { outfit: 'suit', suit: '#e8e0c8', stripe: '#c8b890', lapel: '#c8b890', tie: '#c8b890', hair: '#4a3020', skin: '#d8a878', expr: 'worry', scale: .98 }); ci.position.set(-1.5, 0, -2.4); ci.rotation.y = .5; g.add(ci);
  const sn = wk(K, { outfit: 'suit', suit: '#f0ece0', stripe: '#6a2a8a', lapel: '#6a2a8a', tie: '#6a2a8a', hair: '#9a9a9a', skin: '#e8c8a0', mustache: true, glasses: true, expr: 'deadpan', scale: 1.06 }); sn.position.set(1.4, 0, -2.8); sn.rotation.y = -.4; g.add(sn);
  g.userData.cast = { citizen: ci, senator: sn };
}
// 4: TAX OFFICE (tax on everything)
export function utax(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 22, d: 24, h: 9.4, z0: -10, floor: K.rep(K.tile('#8a7a5a', '#6a5c42', '#2a2216', 4), 8, 8), wall: K.rep(X.calm('#a89068', .03), 3, 2), trim: '#4a3a1e', fr: .5, fm: 0, strips: false, ceil: '#3a2e1e' });
  { const bd = B(9.4, 5.6, .3, '#3a2a18', 0, 4.6, -9.6, { roughness: .8 }); g.add(bd); const sg = K.sign('TAX ON:  WINE  •  SALT  •  DOORS\nCOUGHING  •  BREATHING  •  PEE', 8.8, 4.2, '#e8dcb8', '#5a1a22', false, 70); sg.position.set(0, 4.6, -9.4); g.add(sg); }
  g.add(B(6.4, 1.3, 2.0, '#4a3220', 0, .65, -6.2, { roughness: .6 })); g.add(B(6.8, .14, 2.3, '#6a4a2a', 0, 1.36, -6.2)); for (let i = 0; i < 12; i++) g.add(coin(L, -2.2 + (i % 6) * .7, 1.45 + Math.floor(i / 6) * .08, -6.2));
  for (let i = 0; i < 4; i++) add(g, mk(new THREE.CylinderGeometry(.14, .14, .7, 10), '#e8dcc0', { roughness: .9 }, -6.2 + i * .35, 1.0, -5.0)).rotation.z = 1.5;   // scroll pile
  add(g, mk(new THREE.SphereGeometry(.5, 12, 10), '#c9a23a', { roughness: .25, metalness: .9 }, 6.0, .5, -5.4)).scale.set(1, .6, 1);   // bg gag: pot of gold
  g.add(col(L, -5.8, 1.6, 8));
  lights(g, L, '#ffd890', 13, [0, 5, -3.5], '#fff0c8', 150, [0, 10, 8]); g.add(H.S.dust(22, [[-8, 0, -8], [8, 8, 5]], '#f0e8c8'));
  const co = wk(K, { outfit: 'suit', suit: '#f0ece0', stripe: '#8a1f1f', lapel: '#8a1f1f', tie: '#8a1f1f', hair: '#3a2a1c', skin: '#e0b888', glasses: true, expr: 'smug', scale: 1.06 }); co.position.set(1.4, 0, -2.7); co.rotation.y = -.4; g.add(co);
  const py = wk(K, { outfit: 'overalls', suit: '#8a7a58', hatType: 'flat', hatColor: '#6a5a3a', hair: '#5a3a20', skin: '#d0a070', expr: 'sad', scale: .88 }); py.position.set(-1.6, 0, -2.3); py.rotation.y = .5; g.add(py);
  g.userData.cast = { collector: co, payer: py };
}
