// STYLE B dark comedy v17 - "Why did a pope put a dead pope on trial?" (Cadaver Synod 897) NEW sets + NEW cast
import { lib, wk } from './scenes_dark.js';
import { rot, lights, banner, lamp } from './scenes_c16.js';
// robed corpse on a throne (pale skull, mitre, crimson robe, gold trim)
const corpse = (L) => { const { THREE, mk, C, B } = L, g = new THREE.Group();
  g.add(C(.5, 1.0, 2.2, '#8a1f2a', 0, 1.1, 0, 20, { roughness: .8 })); g.add(B(.12, 2.0, .06, '#d4aa3a', 0, 1.15, .86, { roughness: .3, metalness: .8 }));
  g.add(C(.28, .5, .5, '#d4aa3a', 0, 2.2, 0, 16, { roughness: .3, metalness: .7 }));
  { const sk = mk(new THREE.SphereGeometry(.46, 18, 14), '#e8e4d0', { roughness: .6 }, 0, 2.85, 0); sk.scale.set(.9, 1.05, .95); g.add(sk); }
  for (const s of [-1, 1]) g.add(mk(new THREE.SphereGeometry(.1, 10, 8), '#1a1410', { roughness: .9 }, s * .17, 2.9, .38));
  g.add(B(.36, .1, .1, '#2a2218', 0, 2.55, .36)); g.add(mk(new THREE.CylinderGeometry(.2, .4, .55, 14), '#d4aa3a', { roughness: .3, metalness: .8 }, 0, 3.4, 0)); g.add(mk(new THREE.SphereGeometry(.12, 10, 8), '#d4aa3a', { roughness: .3, metalness: .8 }, 0, 3.75, 0));
  for (const s of [-1, 1]) { const a = mk(new THREE.CapsuleGeometry(.1, 1.0, 4, 8), '#8a1f2a', { roughness: .8 }, s * .78, 1.5, .5); a.rotation.set(1.1, 0, s * .25); g.add(a); }
  return g; };
const throne = (L, x, z) => { const { B } = L, t = new L.THREE.Group(); t.add(B(2.6, .7, 2.2, '#3a2a14', 0, .35, 0, { roughness: .6 })); t.add(B(2.6, 6.2, .5, '#4a3418', 0, 3.4, -1.0, { roughness: .6 })); t.add(B(2.0, 1.2, .3, '#d4aa3a', 0, 5.4, -.72, { roughness: .3, metalness: .8 }));
  for (const s of [-1, 1]) { t.add(B(.4, 1.4, 2.0, '#3a2a14', s * 1.4, 1.2, 0, { roughness: .6 })); t.add(B(.5, .24, .5, '#d4aa3a', s * 1.4, 2.0, .9, { roughness: .3, metalness: .8 })); } t.position.set(x, 0, z); return t; };

// 1: HALL (Lateran trial hall, 897)
export function shall(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 24, d: 24, h: 11, z0: -10, floor: K.rep(K.tile('#8a7a60', '#6a5a44', '#2a2218', 4), 8, 8), wall: K.rep(X.calm('#7a6a50', .03), 3, 2), trim: '#3a2a18', fr: .5, fm: 0, strips: false, ceil: '#2a2218' });
  banner(L, g, 'SYNOD OF ROME\nCASE: THE DEAD POPE', 7.2, 2.4, '#2a1218', '#f0d890', 8.6, '#c9a23a');
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { g.add(C(.55, .6, 8.6, '#b0a48a', s * (5 + i * 2.2), 4.3, -9.2 + (i % 2) * .3, 16, { roughness: .5 })); }
  g.add(B(9, .5, 3.2, '#5a1a22', 0, .25, -6.2, { roughness: .9 })); g.add(throne(L, 0, -7.2)); const cp = corpse(L); cp.position.set(0, .8, -6.7); g.add(cp); g.userData.corpse = cp;   // corpse on the throne
  g.add(B(1.2, 1.2, 1.2, '#4a3218', 5.6, .6, -5.2, { roughness: .7 })); g.add(mk(new THREE.BoxGeometry(.9, .06, .7), '#e8dcc0', { roughness: .9 }, 5.6, 1.25, -5.2));   // bg gag: deacon's tiny lectern with a very long scroll
  for (let i = 0; i < 5; i++) { const sc = mk(new THREE.CylinderGeometry(.08, .08, .6, 8), '#e8dcc0', { roughness: .9 }, 5.2 + i * .1, 1.35, -5.0 + i * .02); sc.rotation.z = 1.5; g.add(sc); }
  g.add(C(.3, .3, 5.0, '#b0a48a', -5.4, 2.5, 2.2, 14, { roughness: .5 }));   // foreground pillar
  lights(g, L, '#ffd890', 16, [0, 5, -3], '#ffe8c0', 170, [0, 11, 8]); g.add(H.S.dust(30, [[-9, 0, -8], [9, 9, 5]], '#f0e0c0'));
  const st = wk(K, { outfit: 'suit', suit: '#8a1f2a', stripe: '#d4aa3a', lapel: '#d4aa3a', tie: '#d4aa3a', hatType: 'pill', hatColor: '#d4aa3a', hair: '#8a8a8a', skin: '#e8cfa8', expr: 'smug', scale: 1.08 }); st.position.set(2.6, 0, -2.6); st.rotation.y = -.4; g.add(st);
  const dc = wk(K, { outfit: 'lab', suit: '#f0ece0', lapel: '#d8d0b8', hair: '#3a2a1c', skin: '#f0d0ac', expr: 'worry', scale: .86 }); dc.position.set(-1.6, 0, -2.3); dc.rotation.y = .5; g.add(dc);
  g.userData.cast = { stephen: st, deacon: dc };
}
// 2: CRYPT (exhumation)
export function scrypt(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 22, d: 24, h: 9, z0: -10, floor: K.rep(K.tile('#4a4640', '#3a3630', '#14120e', 4), 8, 8), wall: K.rep(X.brick('#5a544a', '#24201a'), 4, 2), trim: '#1a1812', fr: .5, fm: 0, strips: false, ceil: '#14120e' });
  banner(L, g, 'HERE LIES FORMOSUS\n(FOR NOW)', 6.2, 2.2, '#1a1814', '#d8d0b0', 6.6, '#4a4438');
  { const cf = coffinBox(L); cf.position.set(0, 0, -6.2); g.add(cf); }
  for (const s of [-1, 1]) { g.add(rod([s * 5.6, 0, -4.2], [s * 5.9, 4.2, -4.0], .09, '#6a4a2a')); g.add(B(.7, .12, .5, '#8a8a90', s * 5.9, .06, -3.9, { roughness: .4, metalness: .7 })); }
  for (let i = 0; i < 6; i++) g.add(mk(new THREE.SphereGeometry(.4 + (i % 3) * .12, 10, 8), '#4a3a28', { roughness: 1 }, -8 + i * 1.3, .2, -8.2));   // dirt mounds
  { const sk = mk(new THREE.SphereGeometry(.26, 12, 10), '#e8e4d0', { roughness: .6 }, 6.8, .8, -5.6); g.add(sk); g.add(B(.7, .6, .6, '#4a4034', 6.8, .3, -5.6, { roughness: .9 })); }   // bg gag: a skull on a crate ("LUNCH")
  g.add(B(.5, 7, .5, '#4a443a', 5.0, 3.5, 1.4, { roughness: .8 }));
  lights(g, L, '#ffb060', 14, [-3, 4.2, -3.5], '#ffe0b0', 130, [1, 10, 8]); g.add(H.S.dust(28, [[-8, 0, -8], [8, 8, 5]], '#d8c8a8'));
  const st = wk(K, { outfit: 'suit', suit: '#8a1f2a', stripe: '#d4aa3a', lapel: '#d4aa3a', tie: '#d4aa3a', hatType: 'pill', hatColor: '#d4aa3a', hair: '#8a8a8a', skin: '#e8cfa8', expr: 'grit', scale: 1.08 }); st.position.set(1.6, 0, -2.7); st.rotation.y = -.4; g.add(st);
  const gd = wk(K, { outfit: 'overalls', suit: '#5a4a32', hatType: 'flat', hatColor: '#3a3024', hair: '#4a3a2a', skin: '#d8b088', expr: 'scared', scale: .82 }); gd.position.set(-1.6, 0, -2.3); gd.rotation.y = .55; g.add(gd);
  g.userData.cast = { stephen: st, digger: gd };
}
const coffinBox = (L) => { const { THREE, B, mk } = L, g = new THREE.Group(); g.add(B(2.0, .9, 4.4, '#4a2c18', 0, .45, 0, { roughness: .5 })); g.add(B(1.6, .16, 4.0, '#7a1c2a', 0, .88, 0, { roughness: .85 })); g.add(B(2.2, .14, 1.2, '#4a2c18', 0, 1.1, 1.5, { roughness: .5 }));
  for (const z of [-1.4, 0, 1.4]) g.add(B(2.06, .1, .2, '#d4aa3a', 0, .6, z, { roughness: .3, metalness: .8 })); return g; };
// 3: PRISON
export function sjail(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 20, d: 24, h: 8.6, z0: -10, floor: K.rep(K.tile('#3a3a3c', '#2e2e30', '#101012', 4), 8, 8), wall: K.rep(X.brick('#4a4a50', '#1a1a1e'), 4, 2), trim: '#101012', fr: .5, fm: 0, strips: false, ceil: '#101012' });
  banner(L, g, 'PAPAL SUITE\n(DOWNGRADED)', 5.6, 2.0, '#1a1a20', '#c8c8d0', 6.4, '#3a3a40');
  for (let i = -4; i <= 4; i++) g.add(rod([i * 1.1, 0, -9.0], [i * 1.1, 6.0, -9.0], .09, '#2a2a30', { metalness: .8, roughness: .4 })); g.add(rod([-5, 3, -9.0], [5, 3, -9.0], .09, '#2a2a30', { metalness: .8 }));
  g.add(B(3.6, .5, 1.8, '#6a5a44', -5.4, .5, -7.0, { roughness: .9 })); g.add(B(3.4, .22, 1.7, '#8a8a80', -5.4, .86, -7.0, { roughness: .95 }));   // cot
  { const b = mk(new THREE.TorusGeometry(.5, .1, 8, 14), '#3a3a40', { metalness: .8, roughness: .4 }, 5.8, 1.0, -7.0); g.add(b); g.add(C(.1, .1, 1.5, '#3a3a40', 5.8, .75, -7.0, 8, { metalness: .8 })); g.add(B(.7, 1.2, .7, '#2a2a30', 5.8, .6, -7.0)); }   // bg gag: ball and chain stool
  g.add(B(.4, 7.4, .4, '#2a2a30', -4.4, 3.7, 1.3, { metalness: .6 }));
  lights(g, L, '#8aa8ff', 9, [0, 4.6, -4], '#c8d8ff', 100, [-2, 10, 8]); g.add(H.S.dust(22, [[-8, 0, -8], [8, 8, 5]], '#c8d8ff'));
  const st = wk(K, { outfit: 'suit', suit: '#6a2a32', stripe: '#8a4a52', lapel: '#4a1a22', tie: '#8a4a52', hatType: 'pill', hatColor: '#8a7a3a', hair: '#8a8a8a', skin: '#e0c8a8', expr: 'sad', scale: 1.05 }); st.position.set(-1.2, 0, -2.6); st.rotation.y = .4; g.add(st);
  const jl = wk(K, { outfit: 'suit', suit: '#2a2a2e', stripe: '#3a3a40', lapel: '#1a1a1e', tie: '#2a2a2e', hatType: 'hard', hatColor: '#4a4a50', hair: '#1a1a1a', mustache: true, skin: '#d0a880', expr: 'deadpan', scale: 1.12 }); jl.position.set(1.6, 0, -2.8); jl.rotation.y = -.4; g.add(jl);
  g.userData.cast = { stephenJ: st, jailer: jl };
}
// 4: COUNCIL (the ban)
export function scouncil(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 22, d: 24, h: 9.4, z0: -10, floor: K.rep(K.tile('#9a8a6a', '#8a7a5c', '#2a2218', 4), 8, 8), wall: K.rep(X.calm('#8a7a5a', .03), 3, 2), trim: '#3a2a18', fr: .5, fm: 0, strips: false, ceil: '#2e261c' });
  banner(L, g, 'NEW RULE: NO TRIALS\nFOR THE DEAD', 6.8, 2.4, '#e8dcb8', '#6a1a22', 6.8, '#8a6a2a');
  g.add(B(11, 1.0, 2.2, '#4a3218', 0, .5, -6.4, { roughness: .6 })); g.add(B(11.4, .14, 2.5, '#6a4a28', 0, 1.06, -6.4)); for (let i = 0; i < 5; i++) { g.add(mk(new THREE.CylinderGeometry(.1, .1, .5, 8), '#e8dcc0', { roughness: .9 }, -4 + i * 2, 1.4, -6.4)); }
  for (const s of [-1, 1]) g.add(B(.3, 5.8, .3, '#3a2a18', s * 6.0, 2.9, -9.0));
  { const st = mk(new THREE.CylinderGeometry(.16, .16, .1, 16), '#c8402a', { roughness: .5 }, -4.6, 1.2, -4.6); g.add(st); g.add(B(1.5, .06, 1.0, '#e8dcc0', -4.6, 1.1, -4.6)); }   // bg gag: giant red NO stamp pad
  g.add(B(.5, 7, .5, '#6a5a3a', 5.0, 3.5, 1.2));
  lights(g, L, '#ffd890', 14, [0, 4.6, -3.5], '#ffe8c0', 160, [0, 10, 8]); g.add(H.S.dust(24, [[-8, 0, -8], [8, 8, 5]], '#f0e0c0'));
  const p2 = wk(K, { outfit: 'suit', suit: '#e8e0d0', stripe: '#d4aa3a', lapel: '#d4aa3a', tie: '#d4aa3a', hatType: 'pill', hatColor: '#e8e0d0', hair: '#aaaaaa', glasses: true, skin: '#e8cfa8', expr: 'proud', scale: 1.06 }); p2.position.set(1.5, 0, -2.7); p2.rotation.y = -.4; g.add(p2);
  const p3 = wk(K, { outfit: 'suit', suit: '#6a2a8a', stripe: '#8a4aaa', lapel: '#4a1a62', tie: '#d4aa3a', hatType: 'pill', hatColor: '#6a2a8a', hair: '#4a3a2a', mustache: true, skin: '#e2bd92', expr: 'smug', scale: .95 }); p3.position.set(-1.5, 0, -2.3); p3.rotation.y = .5; g.add(p3);
  g.userData.cast = { pope2: p2, pope3: p3 };
}
