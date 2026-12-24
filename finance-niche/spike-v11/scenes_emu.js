// STYLE B dark comedy v18 - "Why did the Australian army lose a war to birds?" (Emu War 1932) NEW sets + NEW cast
import { lib, wk } from './scenes_dark.js';
import { rot, lights, banner, lamp, add } from './scenes_c16.js';
const emu = (L, s = 1, ry = 0) => { const { THREE, mk, rod, C } = L, g = new THREE.Group(), col = '#6a5a48';
  const bd = mk(new THREE.SphereGeometry(.9, 18, 14), col, { roughness: 1 }, 0, 2.6, 0); bd.scale.set(.85, 1, 1.25); g.add(bd);
  add(g, rod([0, 3.0, .7], [0, 4.7, 1.0], .13, col, { roughness: 1 })); g.add(mk(new THREE.SphereGeometry(.26, 12, 10), '#4a4036', { roughness: 1 }, 0, 4.85, 1.05)); add(g, mk(new THREE.ConeGeometry(.1, .4, 8), '#2a2018', { roughness: .8 }, 0, 4.8, 1.4)).rotation.x = Math.PI / 2;
  for (const sx of [-1, 1]) { add(g, rod([sx * .3, 2.0, -.1], [sx * .32, .05, .1], .09, '#8a7a5a', { roughness: .9 })); add(g, mk(new THREE.SphereGeometry(.12, 8, 6), '#8a7a5a', { roughness: .9 }, sx * .32, .05, .3)).scale.set(1, .4, 2); g.add(mk(new THREE.SphereGeometry(.07, 8, 6), '#e8e0c0', { roughness: .5 }, sx * .12, 5.0, 1.2)); }
  g.scale.setScalar(s); g.rotation.y = ry; return g; };
const lewis = (L) => { const { THREE, mk, rod, C, B } = L, g = new THREE.Group();
  for (const [x, z] of [[-.5, .5], [.5, .5], [0, -.6]]) g.add(rod([0, 1.4, 0], [x * 1.6, 0, z * 1.6], .05, '#2a2a2e', { metalness: .8, roughness: .4 }));
  g.add(rot(C(.07, .07, 1.5, '#2a2a2e', 0, 1.5, .5, 10, { metalness: .8, roughness: .4 }), 'x', Math.PI / 2)); g.add(C(.3, .3, .14, '#3a3a40', 0, 1.78, .1, 16, { metalness: .8, roughness: .4 })); g.add(B(.3, .3, .8, '#3a3a40', 0, 1.5, -.1, { metalness: .7 })); return g; };

// 1: FIELD (wheat paddock with the enemy)
export function efield(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 26, d: 24, h: 11, z0: -10, floor: K.rep(X.boards('#9a8438'), 8, 8), wall: K.rep(X.calm('#a89060', .03), 3, 2), trim: '#4a3a1c', fr: .4, fm: 0, strips: false, ceil: '#8a7a58' });
  banner(L, g, 'WESTERN AUSTRALIA\nWHEAT BELT (FORMERLY)', 7.2, 2.4, '#3a2a14', '#f0e0a0', 8.2, '#6a5028');
  for (let i = 0; i < 14; i++) g.add(rod([-11 + i * 1.7, 0, -9.0], [-11 + i * 1.7, 2.0, -9.0], .07, '#6a4a28')); g.add(rod([-11, 1.7, -9.0], [11, 1.7, -9.0], .05, '#6a4a28')); g.add(rod([-11, .8, -9.0], [11, .8, -9.0], .05, '#6a4a28'));
  for (const [x, z, r] of [[-6, -6.6, .4], [-3.4, -7.4, -.5], [3.8, -6.9, .3], [6.6, -6.2, -.3], [8.4, -8.0, .6], [-8.6, -7.8, 1.0]]) add(g, emu(L, .85, r)).position.set(x, 0, z);
  for (let i = 0; i < 12; i++) g.add(C(.14, .3, 1.5, '#d8b848', -9 + i * 1.6, .75, -4.6 + (i % 3) * .5, 8, { roughness: 1 }));   // wheat sheaves
  { const tk = new THREE.Group(); tk.add(B(2.4, .8, 1.4, '#4a5a3a', 0, .9, 0)); tk.add(B(1.2, .8, 1.3, '#3a4a2a', -.5, 1.6, 0)); for (const x of [-.8, .8]) for (const z of [-.7, .7]) tk.add(rot(C(.3, .3, .2, '#1a1a1a', x, .3, z, 14), 'x', Math.PI / 2)); tk.position.set(-8, 0, -4.5); g.add(tk); }   // bg: army truck (too slow)
  g.add(rod([5.2, 0, 1.4], [5.2, 6, 1.4], .12, '#6a4a28')); g.add(B(2.2, .3, .1, '#6a4a28', 5.2, 5.6, 1.4));   // foreground fence post
  lights(g, L, '#ffd890', 10, [0, 5, -3], '#fff0c8', 130, [2, 11, 8]); g.add(H.S.dust(34, [[-10, 0, -8], [10, 8, 5]], '#e8d8a8'));
  const gn = wk(K, { outfit: 'suit', suit: '#6a6a3a', stripe: '#5a5a2e', lapel: '#4a4a24', tie: '#4a4a24', hatType: 'flat', hatColor: '#6a6a3a', hair: '#3a2a1a', skin: '#e0b890', expr: 'grit', scale: 1.0 }); gn.position.set(-1.4, 0, -2.5); gn.rotation.y = .45; g.add(gn);
  const fm = wk(K, { outfit: 'overalls', suit: '#5a7a9a', hatType: 'flat', hatColor: '#c8b070', hair: '#8a6a3a', mustache: true, skin: '#d0a070', expr: 'worry', scale: 1.05 }); fm.position.set(1.4, 0, -2.8); fm.rotation.y = -.4; g.add(fm);
  g.userData.cast = { gunnerF: gn, farmerF: fm };
}
// 2: CAMP (command tent)
export function ecamp(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 22, d: 24, h: 9, z0: -10, floor: K.rep(X.boards('#8a7448'), 8, 8), wall: K.rep(X.calm('#7a7a52', .04), 3, 2), trim: '#3a3a1e', fr: .5, fm: 0, strips: false, ceil: '#6a6a48' });
  banner(L, g, 'OPERATION: EMU\nSTATUS: CONFIDENT', 6.4, 2.4, '#2a2a18', '#f0e8b0', 6.8, '#4a4a2a');
  g.add(B(7, .3, 3.2, '#6a5030', 0, 1.7, -6.2, { roughness: .8 })); for (const [x, z] of [[-3.2, -5], [3.2, -5], [-3.2, -7.4], [3.2, -7.4]]) g.add(B(.3, 1.6, .3, '#4a3820', x, .8, z)); g.add(B(5.2, .05, 2.6, '#e8dcb8', 0, 1.88, -6.2, { roughness: .95 }));
  for (let i = 0; i < 6; i++) g.add(mk(new THREE.SphereGeometry(.12, 8, 6), '#c8402a', { roughness: .6 }, -2 + i * .8, 1.98, -6.2 + ((i * 7) % 5) * .2 - .4));   // map pins
  { const lw = lewis(L); lw.position.set(5.6, 0, -4.6); lw.rotation.y = -.5; g.add(lw); }
  for (let i = 0; i < 5; i++) add(g, C(.45, .45, .9, '#4a5a3a', -8 + i * .02, .45 + i * 0, -6 + i * .0, 14, { roughness: .8 })).position.set(-6.6 + (i % 3) * 1.0, .45 + (i > 2 ? .9 : 0), -7.4 + (i > 2 ? .4 : 0));   // ammo drums
  g.add(B(.5, 7.6, .5, '#4a3820', -5.0, 3.8, 1.3));
  lights(g, L, '#ffd890', 12, [0, 4.8, -3.5], '#fff0c8', 130, [0, 10, 8]); g.add(H.S.dust(22, [[-8, 0, -8], [8, 8, 5]], '#e8d8a8'));
  const mr = wk(K, { outfit: 'suit', suit: '#5a5a2e', stripe: '#7a7a42', lapel: '#d4aa3a', tie: '#3a3a1e', hatType: 'bowler', hatColor: '#4a4a24', hair: '#7a7a7a', mustache: true, skin: '#e2bd92', expr: 'proud', scale: 1.08 }); mr.position.set(1.5, 0, -2.7); mr.rotation.y = -.4; g.add(mr);
  const gu = wk(K, { outfit: 'overalls', suit: '#6a6a3a', hatType: 'hard', hatColor: '#6a6a3a', hair: '#2a1a10', skin: '#e0b890', expr: 'shock', scale: .84 }); gu.position.set(-1.6, 0, -2.3); gu.rotation.y = .5; g.add(gu);
  g.userData.cast = { meredith: mr, gunner: gu };
}
// 3: BARN (the farmer's complaint)
export function ebarn(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 22, d: 24, h: 9.4, z0: -10, floor: K.rep(X.boards('#6a5030'), 8, 8), wall: K.rep(X.boards('#7a5a38'), 3, 2), trim: '#2a1c10', fr: .5, fm: 0, strips: false, ceil: '#3a2a1c' });
  banner(L, g, 'WHEAT\n(WHAT\'S LEFT)', 5.0, 2.2, '#3a2a14', '#f0d890', 6.8, '#5a4020');
  for (let k = 0; k < 4; k++) for (let j = 0; j < 4 - k; j++) g.add(B(1.8, 1.2, 1.4, '#c8a858', -7 + k * 2.0, .6 + j * 1.2, -8.0, { roughness: .9 }));   // hay stacks
  { const wb = new THREE.Group(); wb.add(B(2.2, .8, 1.4, '#6a4a28', 0, .9, 0)); for (const x of [-.8, .8]) wb.add(rot(C(.5, .5, .15, '#3a2a18', x, .5, .8, 16), 'x', Math.PI / 2)); wb.position.set(5.4, 0, -5.2); g.add(wb); for (let i = 0; i < 8; i++) g.add(mk(new THREE.SphereGeometry(.16, 8, 6), '#d8b848', { roughness: .9 }, 4.6 + i * .15, 1.4 + (i % 2) * .1, -5.2 + (i % 3) * .15)); }
  add(g, mk(new THREE.ConeGeometry(.5, 1.0, 4), '#8a8a90', { roughness: .5 }, -4.4, 1.2, -4.6)).rotation.x = 0; g.add(B(.12, 1.1, .06, '#5a4a38', -4.4, .55, -4.6));   // bg gag: scarecrow-ish pitchfork
  g.add(B(.5, 8, .5, '#2a1c10', -5.0, 4, 1.2));
  lights(g, L, '#ffb868', 12, [0, 4.4, -3.5], '#ffe0b0', 140, [0, 10, 8]); g.add(H.S.dust(30, [[-8, 0, -8], [8, 8, 5]], '#e8d8a8'));
  const fa = wk(K, { outfit: 'overalls', suit: '#4a6a8a', hatType: 'flat', hatColor: '#c8b070', hair: '#8a6a3a', mustache: true, skin: '#d0a070', expr: 'angry', scale: 1.06 }); fa.position.set(1.3, 0, -2.7); fa.rotation.y = -.35; g.add(fa);
  const sg = wk(K, { outfit: 'suit', suit: '#5a5a2e', stripe: '#7a7a42', lapel: '#3a3a1e', tie: '#3a3a1e', hatType: 'hard', hatColor: '#5a5a2e', hair: '#2a1a10', skin: '#e0b890', expr: 'worry', scale: .9 }); sg.position.set(-1.6, 0, -2.3); sg.rotation.y = .5; g.add(sg);
  g.userData.cast = { farmer: fa, sergeant: sg };
}
// 4: OFFICE (the report: 986)
export function eoffice(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 22, d: 24, h: 9, z0: -10, floor: K.rep(K.tile('#5a4a3a', '#4a3c2e', '#1e1610', 4), 8, 8), wall: K.rep(X.calm('#6a6a50', .03), 3, 2), trim: '#2a2418', fr: .5, fm: 0, strips: false, ceil: '#2e2a20' });
  { const bd = B(9, 4.6, .3, '#1a2a1e', 0, 4.4, -9.5, { roughness: .8 }); g.add(bd); g.add(B(9.4, 5.0, .2, '#5a3a20', 0, 4.4, -9.6)); const sg = K.sign('EMUS KILLED:  986\nBULLETS USED:  9,860', 8.2, 3.6, '#1a2a1e', '#f0f0d8', false, 90); sg.position.set(0, 4.4, -9.3); g.add(sg); }
  g.add(B(6, 1.3, 2.2, '#4a3220', 0, .65, -6.2, { roughness: .6 })); g.add(B(6.4, .14, 2.5, '#6a4a2a', 0, 1.36, -6.2)); for (let i = 0; i < 9; i++) g.add(C(.1, .1, .26, '#c8a040', -2 + i * .5, 1.56, -6.4, 8, { roughness: .3, metalness: .8 }));   // spent bullets lined up
  for (let i = 0; i < 4; i++) g.add(mk(new THREE.BoxGeometry(1.4, .9, 1.0), '#8a7a58', { roughness: .8 }, 5.2, .45 + i * .9, -6.0 + (i % 2) * .2));   // ammo crates tower
  { const f = mk(new THREE.PlaneGeometry(1.0, 1.4), '#e8dcc0', { roughness: .9 }, -6.4, 2.8, -9.3); g.add(f); }
  g.add(B(.5, 7.4, .5, '#2a2418', 5.0, 3.7, 1.2));
  lights(g, L, '#ffd890', 12, [0, 4.6, -3.5], '#ffe8c0', 140, [0, 10, 8]); g.add(H.S.dust(22, [[-8, 0, -8], [8, 8, 5]], '#e8d8a8'));
  const mn = wk(K, { outfit: 'suit', suit: '#3a3a44', stripe: '#5a5a66', lapel: '#26262e', tie: '#8a1f1f', hatType: 'bowler', hatColor: '#1a1a22', hair: '#8a8a8a', glasses: true, skin: '#e8c8a0', expr: 'deadpan', scale: 1.05 }); mn.position.set(1.4, 0, -2.7); mn.rotation.y = -.4; g.add(mn);
  const cl = wk(K, { outfit: 'suit', suit: '#6a6a50', stripe: '#8a8a6a', lapel: '#4a4a38', tie: '#4a4a38', hair: '#3a2a1a', glasses: true, skin: '#f0d0ac', expr: 'worry', scale: .86 }); cl.position.set(-1.6, 0, -2.3); cl.rotation.y = .5; g.add(cl);
  g.userData.cast = { minister: mn, clerk: cl };
}
