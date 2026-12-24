// STYLE B dark comedy v16 - "Why did a whole city dance until it dropped?" (1518 dancing plague) NEW sets + NEW cast
import { lib, wk } from './scenes_dark.js';
import { rot, lights, banner, timber, lamp, add } from './scenes_c16.js';

// 1: STREET (Strasbourg lane, timber houses)
export function dstreet(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 22, d: 24, h: 9, z0: -10, floor: K.rep(K.tile('#6a6258', '#5a5248', '#26221c', 4), 8, 8), wall: K.rep(X.calm('#5a4a38', .03), 3, 2), trim: '#2a1a0c', fr: .5, fm: 0, strips: false, ceil: '#2a2420' });
  for (const [x, w, h] of [[-8, 5, 7.4], [-2.6, 5.2, 8.2], [3, 5.4, 7.0], [8.6, 4.6, 7.8]]) timber(L, g, x, -9.0, w, h, ['#d8c8a0', '#c8b890', '#d0c0a0', '#bfae88'][(x + 9 | 0) % 4]);
  { const sg = K.sign('GASSE DER\nTÄNZERIN', 4.6, 1.6, '#2a1a10', '#f0d8a0', false, 100); sg.position.set(0, 5.2, -8.0); g.add(sg); }
  for (const x of [-7, -1.5, 4.5, 9]) { g.add(B(1.2, 1.6, .1, '#2a3a4a', x, 3.6, -8.1, { roughness: .2 })); }
  for (let i = 0; i < 3; i++) g.add(barrel0(L, -6.2 + i * 1.1, -6.2 + (i % 2) * .4));
  g.add(B(2.4, 1.0, 1.0, '#6a4a2a', 6.6, .5, -5.8, { roughness: .8 })); g.add(C(.35, .35, .5, '#b8b8c0', 6.2, 1.25, -5.8, 14, { roughness: .3, metalness: .8 }));  // bg gag: tin cup on a crate
  g.add(B(.34, 5.6, .34, '#3a2412', -4.4, 2.8, .8)); lamp(L, g, -4.4, 5.8, .8);  // foreground lamp post
  lights(g, L, '#ffb060', 14, [-3, 4.5, -3], '#fff0d0', 150, [2, 10, 8]); g.add(H.S.dust(24, [[-8, 0, -8], [8, 8, 5]], '#f0e0c0'));
  const tr = wk(K, { outfit: 'stew', suit: '#8a3a3a', hatType: 'pill', hatColor: '#e8e0d0', hairStyle: 'bun', hair: '#5a3a24', skin: '#f2d6b6', expr: 'happy', scale: .95 }); tr.position.set(-1.2, 0, -2.5); tr.rotation.y = .45; g.add(tr);
  const bu = wk(K, { outfit: 'suit', suit: '#4a5a3a', stripe: '#6a7a52', lapel: '#32402a', tie: '#c8a050', hatType: 'flat', hatColor: '#3a2a1c', hair: '#6a4a30', mustache: true, skin: '#e2bd92', expr: 'worry', scale: 1.0 }); bu.position.set(1.5, 0, -2.9); bu.rotation.y = -.4; g.add(bu);
  g.userData.cast = { troff: tr, burgher: bu };
}
const barrel0 = (L, x, z) => { const { THREE, mk, C } = L; const g = new THREE.Group(); g.add(C(.55, .55, 1.2, '#6a4528', 0, .6, 0, 16, { roughness: .8 })); for (const y of [.2, .9]) g.add(rot(mk(new THREE.TorusGeometry(.56, .03, 6, 20), '#2a2a2a', { metalness: .8 }, 0, y, 0), 'x', Math.PI / 2)); g.position.set(x, 0, z); return g; };

// 2: SQUARE (cathedral square, stage, band, dancers)
export function dsquare(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 24, d: 24, h: 10, z0: -10, floor: K.rep(K.tile('#7a7468', '#6a645a', '#2a261e', 4), 8, 8), wall: K.rep(X.brick('#8a7a66', '#4a4034'), 5, 2), trim: '#2a2218', fr: .5, fm: 0, strips: false, ceil: '#26221e' });
  banner(L, g, 'FREE DANCING\nAT THE CITY\'S EXPENSE', 7.4, 2.6, '#3a1620', '#ffe0a0', 7.6);
  g.add(B(10, .9, 4.2, '#7a5a3a', 0, .45, -6.6, { roughness: .8 })); g.add(B(10.4, .14, 4.5, '#9a7a4a', 0, .96, -6.6, { roughness: .6 }));   // stage
  for (const x of [-4.2, 4.2]) { g.add(B(.3, 5.4, .3, '#5a3a22', x, 3.5, -8.4)); }
  g.add(B(9.6, .5, .4, '#8a1f1f', 0, 6.2, -8.4)); for (let i = 0; i < 10; i++) { const fl = mk(new THREE.ConeGeometry(.28, .6, 3), ['#c9a23a', '#8a1f1f', '#2a4a8a'][i % 3], { roughness: .8 }, -4.5 + i, 5.7, -8.4); fl.rotation.x = Math.PI; g.add(fl); }
  for (const x of [-8.2, 8.2]) { g.add(C(.3, .3, 3.6, '#4a4a50', x, 1.8, -4, 12, { roughness: .6 })); for (let k = 0; k < 4; k++) g.add(B(.7, .25, .35, '#9a8a6a', x, 2.2 + k * .45, -3.9)); }  // fallen-dancer benches
  g.add(B(1.5, .1, 2.6, '#8a6a3a', 3.9, 1.02, -6.2, { roughness: .6 })); for (let i = 0; i < 3; i++) g.add(mk(new THREE.SphereGeometry(.28, 12, 10), '#c8a050', { roughness: .4, metalness: .6 }, 3.4 + i * .5, 1.35, -6.0));  // bg gag: a tip hat (coins)
  g.add(B(.34, 5.0, .34, '#3a2412', 5.0, 2.5, 1.0)); lamp(L, g, 5.0, 5.2, 1.0);   // foreground post
  lights(g, L, '#ffa850', 16, [0, 5, -3], '#ffe8c0', 170, [0, 10, 8]); g.add(H.S.dust(30, [[-9, 0, -8], [9, 8, 5]], '#f0e0c0'));
  const dA = wk(K, { outfit: 'stew', suit: '#2a5a8a', hatType: 'pill', hatColor: '#d8c070', hairStyle: 'long', hair: '#3a2418', skin: '#f2d6b6', expr: 'shock', scale: .92 }); dA.position.set(-1.8, 0, -2.4); dA.rotation.y = .5; g.add(dA);
  const mu = wk(K, { outfit: 'suit', suit: '#8a2a2a', stripe: '#aa4a4a', lapel: '#6a1a1a', tie: '#e8d8a0', hatType: 'fedora', hatColor: '#2a2018', hair: '#4a3a28', mustache: true, skin: '#e8c8a0', expr: 'deadpan', scale: 1.05 }); mu.position.set(1.3, 0, -2.8); mu.rotation.y = -.4; g.add(mu);
  g.userData.cast = { dancerA: dA, musician: mu };
}

// 3: PHYSICIAN (hot-blood theory: chart, leeches, big thermometer)
export function dphys(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 22, d: 24, h: 8.8, z0: -10, floor: K.rep(K.tile('#4a3a2a', '#3a2c20', '#1a120c', 4), 8, 8), wall: K.rep(X.calm('#4a5a48', .03), 3, 2), trim: '#2a1a0c', fr: .5, fm: 0, strips: false, ceil: '#1e1c18' });
  banner(L, g, 'CAUSE: HOT BLOOD\n(DIAGNOSIS PENDING)', 6.6, 2.4, '#e8dcb8', '#3a1a1a', 6.9, '#5a3a22');
  g.add(B(13, 5.4, .6, '#3a2616', 0, 3.2, -9.5, { roughness: .6 })); for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++) { const j = mk(new THREE.CylinderGeometry(.34, .34, .8, 14), ['#7a1a1a', '#6a5a2a', '#2a5a3a'][(r + i) % 3], { roughness: .3 }, -5.6 + i * 1.6, 1.6 + r * 1.5, -9.0); g.add(j); }
  g.add(B(6, 1.2, 2.0, '#5a3a22', 0, .6, -6.2, { roughness: .6 })); g.add(B(6.4, .16, 2.3, '#7a5430', 0, 1.28, -6.2)); g.add(C(.6, .5, .5, '#8a8a90', -2.0, 1.7, -6.2, 14, { roughness: .3, metalness: .7 }));  // desk + basin
  { const th = C(.14, .14, 3.2, '#d8d8e0', 4.6, 2.0, -5.0, 12, { roughness: .2, metalness: .3 }); g.add(th); g.add(mk(new THREE.SphereGeometry(.4, 14, 12), '#c01818', { roughness: .2 }, 4.6, .5, -5.0)); g.add(C(.07, .07, 2.6, '#c01818', 4.6, 1.8, -4.96, 8, { roughness: .2 })); }
  for (let i = 0; i < 4; i++) { const lz = mk(new THREE.CapsuleGeometry(.07, .5, 4, 8), '#1a0a0a', { roughness: .4 }, -2.8 + i * .3, 1.5, -6.0); rot(lz, 'z', 1.2); g.add(lz); }
  g.add(B(.5, 8, .4, '#2a1a10', -4.9, 4, 1.2));   // foreground door frame
  lights(g, L, '#ffb868', 12, [-1, 4, -3.5], '#ffe8c0', 150, [0, 10, 8]); g.add(H.S.dust(20, [[-8, 0, -8], [8, 8, 5]], '#f0e0c0'));
  const dc = wk(K, { outfit: 'lab', suit: '#2a2a30', lapel: '#1a1a20', hatType: 'bowler', hatColor: '#14141a', glasses: true, hair: '#8a8a8a', mustache: true, skin: '#e2c4a0', expr: 'smug', scale: 1.08 }); dc.position.set(1.4, 0, -2.6); dc.rotation.y = -.4; g.add(dc);
  const ck = wk(K, { outfit: 'suit', suit: '#6a5a3a', stripe: '#8a7a52', lapel: '#4a3c24', tie: '#8a1f1f', hair: '#3a2a1c', skin: '#f0d0ac', expr: 'worry', scale: .88 }); ck.position.set(-1.5, 0, -2.3); ck.rotation.y = .45; g.add(ck);
  g.userData.cast = { doctor: dc, clerk: ck };
}

// 4: SHRINE (mountain chapel, votive candles, sunrise window)
export function dshrine(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 22, d: 24, h: 10, z0: -10, floor: K.rep(K.tile('#6a6e70', '#5a5e60', '#222628', 4), 8, 8), wall: K.rep(X.brick('#7a7a74', '#3a3a36'), 4, 2), trim: '#222018', fr: .5, fm: 0, strips: false, ceil: '#1c1e22' });
  { const wn = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 5.4), new THREE.MeshBasicMaterial({ color: '#f2dfae' })); wn.position.set(0, 5.6, -9.42); g.add(wn); g.add(B(3.8, .24, .2, '#3a3a38', 0, 5.6, -9.4)); g.add(B(.24, 5.8, .2, '#3a3a38', 0, 5.6, -9.4)); g.add(B(4.0, 5.8, .14, '#2a2a28', 0, 5.6, -9.72)); }
  banner(L, g, 'PILGRIMS:\nPLEASE STOP\nDANCING', 4.2, 2.4, '#1a1612', '#e8d8a8', 4.6, '#4a3a22', -6.4);
  g.add(B(5, 1.3, 1.6, '#8a8a84', 0, .65, -8.2, { roughness: .6 })); g.add(B(4.2, .1, 1.2, '#d8d0b8', 0, 1.35, -8.2));   // altar
  for (const x of [-3.2, -2.4, 2.4, 3.2]) { g.add(C(.14, .14, .8, '#f0e8c8', x, 1.7, -8.2, 10, { roughness: .6 })); lamp(L, g, x, 2.25, -8.2, '#ffcc70'); }
  for (let i = 0; i < 6; i++) add(g, B(5, .3, 1.2, '#4a3220', i % 2 ? -6.4 : 6.4, .5 + .0, -6.5 + i * 1.2 - 3, { roughness: .8 })).rotation.y = 0;   // pews (side)
  for (let i = 0; i < 5; i++) g.add(C(.12, .12, 1.2, '#f0e8c8', -7.6 + i * .5, .6, -3.0, 8, { roughness: .6 })); { const sh = mk(new THREE.SphereGeometry(.4, 8, 6), '#e0d8c0', { roughness: .8 }, 6.6, 1.0, -4.8); g.add(sh); g.add(C(.32, .38, .22, '#6a4a2a', 6.6, .55, -4.8, 10, { roughness: .8 })); }   // bg gag: pilgrim's hat on a barrel
  g.add(B(.7, 9, .7, '#7a7a74', 5.2, 4.5, .6, { roughness: .7 }));   // foreground column
  lights(g, L, '#ffd890', 12, [0, 3.6, -4.5], '#ffe8c0', 120, [-1, 10, 8]); g.add(H.S.dust(30, [[-9, 0, -9], [9, 8, 5]], '#fff0d0'));
  const mk1 = wk(K, { outfit: 'suit', suit: '#4a3a2a', stripe: '#4a3a2a', lapel: '#32281c', tie: '#4a3a2a', hair: '#8a8a8a', skin: '#e8cfa8', expr: 'deadpan', scale: 1.05 }); mk1.position.set(1.4, 0, -2.7); mk1.rotation.y = -.35; g.add(mk1);
  const dB = wk(K, { outfit: 'stew', suit: '#6a2a4a', hatType: 'pill', hatColor: '#c8c0a8', hairStyle: 'bun', hair: '#2a1a14', skin: '#f2d6b6', expr: 'sad', scale: .9 }); dB.position.set(-1.6, 0, -2.3); dB.rotation.y = .5; g.add(dB);
  g.userData.cast = { monk: mk1, dancerB: dB };
}
