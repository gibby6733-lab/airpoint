// STYLE B dark comedy #9 - "Why did the U.S. government poison alcohol during Prohibition?"  NEW sets + NEW cast
import { lib, wk } from './scenes_dark.js';
const rot = (m, ax, v) => { m.rotation[ax] = v; return m; };
const lights = (g, L, pc, pi, pp, sc, si, sp) => { const { THREE } = L; const pl = new THREE.PointLight(pc, pi, 16, 2); pl.position.set(...pp); g.add(pl); const s = new THREE.SpotLight(sc, si, 50, .8, .9, 2); s.position.set(...sp); s.target.position.set(0, 2, -4); s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -.0004; g.add(s, s.target); };
const bottle = (L, col, s = 1) => { const { THREE, mk, C } = L; const g = new THREE.Group(); g.add(C(.14, .16, .5, col, 0, .25, 0, 12, { roughness: .2 })); g.add(C(.05, .08, .22, col, 0, .6, 0, 10, { roughness: .2 })); g.scale.setScalar(s); return g; };
const skull = (L, g, x, y, z) => { const { THREE, mk } = L; g.add(mk(new THREE.SphereGeometry(.3, 14, 12), '#e8e4d8', { roughness: .6 }, x, y, z)); g.add(mk(new THREE.BoxGeometry(.2, .14, .2), '#e8e4d8', { roughness: .6 }, x, y - .3, z)); for (const sx of [-1, 1]) g.add(mk(new THREE.SphereGeometry(.07, 8, 8), '#1a1a1a', null, x + sx * .1, y + .02, z + .24)); };

// 1: SPEAKEASY
export function speak(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 22, d: 24, h: 8.8, z0: -10, floor: K.rep(K.tile('#3a3a3a', '#2e2e2e', '#101010', 4), 8, 8), wall: K.rep(X.calm('#5a3a30', .03), 3, 2), trim: '#1a1008', fr: .5, fm: 0, strips: false, ceil: '#2a2020' });
  { const sg = K.sign('NO ALCOHOL\nSERVED HERE', 6.0, 2.6, '#1a1a1a', '#f0d890', false, 110); sg.position.set(0, 7.0, -9.5); g.add(sg); g.add(B(6.4, 3.0, .14, '#c9a23a', 0, 7.0, -9.6, { roughness: .35, metalness: .8 })); }
  g.add(B(11, 1.6, 1.6, '#2a1a10', 0, .8, -6.4)); g.add(B(11.4, .2, 1.9, '#5a3a20', 0, 1.7, -6.4));
  for (let i = 0; i < 8; i++) { const b = bottle(L, ['#3a7a4a', '#7a4a2a', '#4a5a8a'][i % 3]); b.position.set(-4.2 + i * 1.2, 1.8, -6.4); g.add(b); }
  for (const y of [3.4, 4.8]) { g.add(B(10, .12, .8, '#3a2412', 0, y, -9.3)); for (let i = 0; i < 9; i++) { const b = bottle(L, ['#3a7a4a', '#7a4a2a', '#4a5a8a'][i % 3]); b.position.set(-4.4 + i * 1.1, y + .06, -9.3); g.add(b); } }
  lights(g, L, '#ff9a4a', 14, [-5, 3, -5], '#ffe0b0', 150, [0, 10, 8]); g.add(H.S.dust(24, [[-8, 0, -8], [8, 8, 5]], '#ffe8c0'));
  const fl = wk(K, { outfit: 'stew', suit: '#2a2a4a', hatType: 'pill', hatColor: '#2a2a4a', hairStyle: 'bun', hair: '#2a1a10', skin: '#f0d0b0', expr: 'smug', scale: .95 }); fl.position.set(-1.5, 0, -2.4); fl.rotation.y = .5; g.add(fl);
  const gs = wk(K, { outfit: 'suit', suit: '#2a2a2a', stripe: '#5a5a5a', lapel: '#1a1a1a', tie: '#8a1a1a', hatType: 'bowler', hatColor: '#1a1a1a', hair: '#3a2a1a', mustache: true, skin: '#e2bd92', expr: 'worry', scale: 1.0 }); gs.position.set(1.0, 0, -2.8); gs.rotation.y = -.3; g.add(gs);
  g.userData.cast = { flapper: fl, guy: gs };
}
// 2: DENATURING PLANT
export function plant(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 24, d: 24, h: 10, z0: -10, floor: K.rep(K.tile('#5a5a58', '#484846', '#222220', 4), 8, 8), wall: K.rep(X.brick('#6a6a68', '#2e2e2c'), 5, 2), trim: '#1a1a18', fr: .5, fm: 0, strips: false, ceil: '#2a2a2c' });
  { const sg = K.sign('INDUSTRIAL\nALCOHOL', 6.0, 2.6, '#1a2a1a', '#d8f0d0', false, 110); sg.position.set(0, 7.8, -9.5); g.add(sg); g.add(B(6.4, 3.0, .14, '#6a6a68', 0, 7.8, -9.6)); }
  for (const x of [-6, -2, 2, 6]) { g.add(C(1.4, 1.5, 5.2, '#7a8088', x, 2.6, -8, 28, { roughness: .4, metalness: .7 })); g.add(mk(new THREE.CylinderGeometry(1.35, 1.35, .1, 24), '#5aff7a', { roughness: .3, emissive: '#2a8a3a', emissiveIntensity: .4 }, x, 5.25, -8)); }
  for (let i = 0; i < 6; i++) g.add(C(.5, .5, .9, '#4a5a4a', -5 + i * 2, .45, -5, 14, { roughness: .5, metalness: .5 }));
  g.add(B(8, .3, .3, '#6a6a68', 0, 4.4, -6)); 
  lights(g, L, '#8aff9a', 12, [0, 4.2, -4], '#e8f0e0', 150, [2, 10, 8]); g.add(H.S.dust(24, [[-8, 0, -8], [8, 8, 5]], '#dfe8d8'));
  const ch = wk(K, { outfit: 'lab', suit: '#d0d0c8', lapel: '#a8a8a0', hair: '#3a2a1a', glasses: true, skin: '#e2bd92', expr: 'proud', scale: 1.0 }); ch.position.set(1.1, 0, -2.7); ch.rotation.y = -.3; g.add(ch);
  const wr = wk(K, { outfit: 'overalls', suit: '#4a5a6a', hatType: 'flat', hatColor: '#2a2a2a', hair: '#3a2a1a', skin: '#d8a878', expr: 'deadpan', scale: .95 }); wr.position.set(-1.5, 0, -2.3); wr.rotation.y = .5; g.add(wr);
  g.userData.cast = { chemist: ch, workerP: wr };
}
// 3: NIGHT WAREHOUSE (bootleggers)
export function ware(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 24, d: 24, h: 10, z0: -10, floor: K.rep(K.tile('#3a3a3a', '#2e2e2e', '#101010', 4), 8, 8), wall: K.rep(X.brick('#4a3a32', '#1e1612'), 5, 2), trim: '#0e0a08', fr: .5, fm: 0, strips: false, ceil: '#14100e' });
  { const sg = K.sign('KEEP OUT', 4.6, 1.8, '#1a1a1a', '#e8d070', false, 120); sg.position.set(0, 7.2, -9.5); g.add(sg); }
  for (let k = 0; k < 3; k++) for (let j = 0; j < 3 - k; j++) for (const x of [-6, 6]) g.add(C(.7, .7, 1.3, '#6a4426', x + k * 1.5 * Math.sign(x) * -1, .65 + j * 1.3, -7.5, 16, { roughness: .8 }));
  g.add(B(4.6, 1.8, 2.4, '#2a3a2a', 0, .9, -7.6, { roughness: .7 })); g.add(B(2.4, 1.4, 2.2, '#2a3a2a', 0, 2.4, -7.6));
  lights(g, L, '#ffb060', 14, [0, 3.6, -4.6], '#c8d8ff', 110, [2, 10, 8]); g.add(H.S.dust(24, [[-8, 0, -8], [8, 8, 5]], '#d0d8f0'));
  const bt = wk(K, { outfit: 'suit', suit: '#2a2a2a', stripe: '#4a4a4a', lapel: '#1a1a1a', tie: '#8a1a1a', hatType: 'bowler', hatColor: '#1a1a1a', hair: '#2a1a10', mustache: true, skin: '#d8b890', expr: 'smug', scale: 1.0 }); bt.position.set(1.1, 0, -2.7); bt.rotation.y = -.3; g.add(bt);
  const bs = wk(K, { outfit: 'overalls', suit: '#4a4a5a', hatType: 'flat', hatColor: '#3a3a3a', hair: '#4a3a2a', skin: '#d8a878', expr: 'grit', scale: .95 }); bs.position.set(-1.5, 0, -2.3); bs.rotation.y = .5; g.add(bs);
  g.userData.cast = { boss: bt, runnerB: bs };
}
// 4: GOVERNMENT OFFICE
export function office(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 22, d: 24, h: 9, z0: -10, floor: K.rep(K.tile('#5a5a4a', '#484840', '#222220', 4), 8, 8), wall: K.rep(X.calm('#6a7a6a', .03), 3, 2), trim: '#2a3a2a', fr: .5, fm: 0, strips: false, ceil: '#8a8a7a' });
  { const sg = K.sign('US TREASURY\nDEPARTMENT', 6.0, 2.6, '#14284a', '#f0e8c0', false, 100); sg.position.set(0, 7.0, -9.5); g.add(sg); g.add(B(6.4, 3.0, .14, '#c9a23a', 0, 7.0, -9.6, { roughness: .35, metalness: .8 })); }
  g.add(B(7.0, 1.4, 2.0, '#4a3018', 0, .7, -6.6)); g.add(B(7.4, .16, 2.3, '#6a4a28', 0, 1.5, -6.6));
  g.add(B(1.8, 2.4, 1.0, '#3a3a3a', -8, 1.2, -8.8)); g.add(mk(new THREE.BoxGeometry(2.4, 1.6, .1), K.glow('#d8ffd0', .35), null, 8.0, 4.4, -9.7));
  { const fm = K.sign('FORMULA:\nMORE POISON', 3.4, 1.4, '#1a2a1a', '#d8f0d0', false, 100); fm.position.set(7.6, 4.4, -9.6); g.add(fm); }
  lights(g, L, '#ffd8a0', 8, [0, 4.4, -5], '#fff0d0', 150, [-2, 10, 8]); g.add(H.S.dust(24, [[-8, 0, -8], [8, 8, 5]], '#f0e8c8'));
  const og = wk(K, { outfit: 'suit', suit: '#3a3a4a', stripe: '#5a5a6a', lapel: '#2a2a3a', tie: '#8a2a2a', hatType: 'bowler', hatColor: '#1a1a22', hair: '#6a5a4a', glasses: true, skin: '#e8c8a0', expr: 'smug', scale: 1.0 }); og.position.set(1.1, 0, -2.7); og.rotation.y = -.3; g.add(og);
  const ag = wk(K, { outfit: 'suit', suit: '#2a3a2a', stripe: '#4a5a4a', lapel: '#1a2a1a', tie: '#c8a050', hair: '#7a7a7a', mustache: true, skin: '#e2bd92', expr: 'deadpan', scale: 1.0 }); ag.position.set(-1.5, 0, -2.3); ag.rotation.y = .5; g.add(ag);
  g.userData.cast = { official: og, agent: ag };
}
// 5: MORGUE (Norris)
export function morgue(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 22, d: 24, h: 8.8, z0: -10, floor: K.rep(K.tile('#8a9a98', '#6a7a78', '#323c3a', 4), 8, 8), wall: K.rep(X.calm('#6a7e7a', .02), 3, 2), trim: '#3a4a48', fr: .5, fm: 0, strips: false, ceil: '#a0acaa' });
  { const sg = K.sign('MEDICAL\nEXAMINER', 5.6, 2.6, '#1a2a2a', '#e8fff8', false, 100); sg.position.set(0, 6.9, -9.5); g.add(sg); g.add(B(6.0, 3.0, .14, '#8a9a98', 0, 6.9, -9.6)); }
  for (const x of [-7, -4.6]) { g.add(B(2.0, 1.2, 4.0, '#b8c4c2', x, .6, -7.2, { roughness: .3, metalness: .6 })); }
  for (let i = 0; i < 3; i++) g.add(B(1.6, 1.6, .2, '#c8d2d0', 6 + 0, 1.2 + i * 1.8, -9.5 + .0, { roughness: .3, metalness: .6 }));
  g.add(B(3.6, .16, 1.0, '#8a9a98', 6.4, 1.2, -8.2)); for (let i = 0; i < 3; i++) g.add(mk(new THREE.CylinderGeometry(.2, .24, .6, 12), K.glow('#c0e8d0', .3), null, 5.4 + i * .8, 1.6, -8.2));
  skull(L, g, 6.6, 2.0, -7.8);
  lights(g, L, '#dfffee', 8, [0, 4.4, -5], '#e8fff4', 150, [-2, 10, 8]); g.add(H.S.dust(24, [[-8, 0, -8], [8, 8, 5]], '#e8fff4'));
  const nr = wk(K, { outfit: 'lab', suit: '#f0f0ec', lapel: '#d8d8d4', hair: '#5a5a58', glasses: true, mustache: true, skin: '#e2bd92', expr: 'grit', scale: 1.0 }); nr.position.set(1.1, 0, -2.7); nr.rotation.y = -.3; g.add(nr);
  const as = wk(K, { outfit: 'suit', suit: '#3a3a4a', stripe: '#5a5a6a', lapel: '#2a2a3a', tie: '#8a2a2a', hatType: 'bowler', hatColor: '#1a1a22', hair: '#4a3a2a', skin: '#d8b890', expr: 'worry', scale: .95 }); as.position.set(-1.5, 0, -2.3); as.rotation.y = .5; g.add(as);
  g.userData.cast = { norris: nr, assistantM: as };
}
