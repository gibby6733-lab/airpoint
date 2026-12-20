// STYLE B dark comedy #6 - "Why did a wave of molasses kill people in Boston?"  NEW sets + NEW cast
import { lib, wk } from './scenes_dark.js';
const rot = (m, ax, v) => { m.rotation[ax] = v; return m; };
const lights = (g, L, pc, pi, pp, sc, si, sp) => { const { THREE } = L; const pl = new THREE.PointLight(pc, pi, 16, 2); pl.position.set(...pp); g.add(pl); const s = new THREE.SpotLight(sc, si, 50, .8, .9, 2); s.position.set(...sp); s.target.position.set(0, 2, -4); s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -.0004; g.add(s, s.target); };
const goo = (L, w, d, x, z, y = .04) => { const { THREE, mk } = L; return mk(new THREE.BoxGeometry(w, .08, d), '#5a2c10', { roughness: .35, metalness: 0, emissive: '#1a0a04', emissiveIntensity: .5 }, x, y, z); };

// 1: NORTH END street, 1919
export function nend(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 22, d: 24, h: 9, z0: -10, floor: K.rep(K.tile('#7a7468', '#5e594e', '#2e2b26', 4), 8, 8), wall: K.rep(X.brick('#9a5a3e', '#4a2a20'), 4, 2), trim: '#2a1c14', fr: .5, fm: 0, strips: false, ceil: '#4a5a6a' });
  for (const x of [-7, 0, 7]) { g.add(B(2.0, 2.6, .2, '#2a2a3a', x, 4.8, -9.6)); g.add(B(2.4, .3, .4, '#d8d0c0', x, 3.4, -9.5)); }
  { const sg = K.sign('NORTH END\nBOSTON\n1919', 6.0, 2.8, '#1a2a4a', '#f4ecd0', false, 100); sg.position.set(0, 7.0, -9.5); g.add(sg); g.add(B(6.4, 3.2, .14, '#c9a23a', 0, 7.0, -9.6, { roughness: .35, metalness: .8 })); }
  for (const [x, z] of [[-7.4, -6.6], [7.6, -6.6]]) g.add(C(.45, .45, 1.9, '#2a2a2a', x, .95, z, 12, { roughness: .6, metalness: .6 }));
  g.add(B(3.4, 1.6, 1.8, '#6a4a2a', 5.6, .8, -7.4)); g.add(B(3.4, .2, 2.0, '#c8402a', 5.6, 3.0, -7.4)); for (const x of [4.2, 7.0]) g.add(rod([x, 1.6, -6.7], [x, 3.0, -6.7], .06, '#4a3018'));
  lights(g, L, '#ffd8a0', 8, [0, 4.2, -5], '#fff0d0', 150, [-2, 10, 8]); g.add(H.S.dust(24, [[-8, 0, -8], [8, 8, 5]], '#f0e0c0'));
  const nb = wk(K, { outfit: 'overalls', suit: '#4a5a7a', hatType: 'flat', hatColor: '#a89060', hair: '#6a4a2a', skin: '#e8c8a0', expr: 'awe', scale: .8 }); nb.position.set(-1.5, 0, -2.4); nb.rotation.y = .5; g.add(nb);
  const wm = wk(K, { outfit: 'stew', suit: '#4a6a5a', hatType: 'pill', hatColor: '#6a3a4a', hairStyle: 'bun', hair: '#5a3a20', skin: '#f0d0b0', expr: 'worry', scale: .95 }); wm.position.set(1.0, 0, -2.8); wm.rotation.y = -.35; g.add(wm);
  g.userData.cast = { newsboy: nb, woman: wm };
}
// 2: TANK yard
export function tank(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 24, d: 24, h: 10, z0: -10, floor: K.rep(K.tile('#6a655a', '#55504a', '#2a2824', 4), 8, 8), wall: K.rep(X.brick('#7a4a38', '#3a2018'), 5, 2), trim: '#1a1410', fr: .5, fm: 0, strips: false, ceil: '#4a525a' });
  g.add(C(4.6, 4.6, 8.0, '#7a8088', 0, 4.0, -8.0, 40, { roughness: .45, metalness: .7 })); g.userData.tank = g.children[g.children.length - 1];
  for (let i = 0; i < 4; i++) g.add(rot(mk(new THREE.TorusGeometry(4.64, .09, 6, 48), '#4a4f55', { roughness: .5, metalness: .8 }, 0, 1.2 + i * 2.1, -8.0), 'x', Math.PI / 2));
  { const sg = K.sign('MOLASSES\nTANK', 5.6, 2.6, '#2a1a10', '#f2e2b0', false, 110); sg.position.set(0, 4.6, -3.2); g.add(sg); g.userData.sign = sg; g.add(B(6.0, 3.0, .12, '#1a1008', 0, 4.6, -3.28)); }
  for (const x of [-8, 8]) for (let k = 0; k < 3; k++) g.add(C(.6, .6, 1.4, '#6a4426', x + (k % 2) * 1.2, .7 + Math.floor(k / 2) * 1.4, -7, 14, { roughness: .8 }));
  lights(g, L, '#ffd8a0', 8, [0, 4.5, -2], '#fff0d0', 150, [2, 10, 8]); g.add(H.S.dust(24, [[-8, 0, -8], [8, 8, 5]], '#f0e0c0'));
  const fm = wk(K, { outfit: 'suit', suit: '#5a4a3a', stripe: '#7a6a5a', lapel: '#3a2a1a', tie: '#8a2a1a', hatType: 'bowler', hatColor: '#2a2018', hair: '#6a5a4a', mustache: true, skin: '#e2bd92', expr: 'smug', scale: 1.0 }); fm.position.set(1.4, 0, -1.6); fm.rotation.y = -.3; g.add(fm);
  const wr = wk(K, { outfit: 'overalls', suit: '#5a6a7a', hatType: 'flat', hatColor: '#3a3a30', hair: '#3a2a1a', skin: '#d8a878', expr: 'worry', scale: .95 }); wr.position.set(-1.4, 0, -1.4); wr.rotation.y = .5; g.add(wr);
  g.userData.cast = { foreman: fm, worker: wr };
}
// 3: WAVE street (molasses surge)
export function surge(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 24, d: 24, h: 9.4, z0: -10, floor: K.rep(K.tile('#6e695d', '#585349', '#2a2824', 4), 8, 8), wall: K.rep(X.brick('#96583c', '#46281e'), 5, 2), trim: '#2a1c14', fr: .5, fm: 0, strips: false, ceil: '#4a525a' });
  { const sg = K.sign('SLOW DOWN', 5.2, 1.8, '#1a1a1a', '#e8d070', false, 110); sg.position.set(0, 7.0, -9.5); g.add(sg); }
  // the wave: stacked brown glossy humps coming from the back
  const wv = new THREE.Group(); const gm = new THREE.MeshStandardMaterial({ color: '#6a3412', roughness: .45, metalness: 0, emissive: '#2a1206', emissiveIntensity: .6 });
  for (const [x, y, z, s] of [[-5.5, 2.6, -8.2, 2.8], [-2.2, 3.2, -8.6, 3.3], [1.6, 3.0, -8.4, 3.0], [5.0, 2.4, -8.0, 2.6], [8.0, 2.2, -7.8, 2.2]]) { const h = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), gm); h.position.set(x, y, z); h.scale.set(s, s * 1.05, s * .8); h.castShadow = true; wv.add(h); }
  wv.add(goo(L, 22, 6, 0, -5.6).clone()); g.add(wv); g.userData.wave = wv;
  g.add(goo(L, 22, 4, 0, -3.6)); for (const [x, z] of [[-6, -2], [5.5, -1.5], [-3, 0.5]]) g.add(C(.5, .5, .05, '#3a1c0a', x, .06, z, 24, { roughness: .1 }));
  lights(g, L, '#ffd8a0', 8, [0, 4.2, -5], '#fff0d0', 150, [-2, 10, 8]); g.add(H.S.dust(24, [[-8, 0, -8], [8, 8, 5]], '#f0e0c0'));
  const rn = wk(K, { outfit: 'suit', suit: '#6a4a3a', stripe: '#8a6a5a', lapel: '#4a2a1a', tie: '#d8b060', hatType: 'bowler', hatColor: '#2a2018', hair: '#5a3a20', mustache: true, skin: '#e8c8a0', expr: 'shock', scale: 1.0 }); rn.position.set(1.0, 0, -2.6); rn.rotation.y = -.3; g.add(rn);
  const rw = wk(K, { outfit: 'stew', suit: '#6a8a5a', hatType: 'pill', hatColor: '#d8d0b8', hairStyle: 'long', hair: '#4a2a1a', skin: '#f0d0b0', expr: 'shock', scale: .95 }); rw.position.set(-1.5, 0, -2.3); rw.rotation.y = .5; g.add(rw);
  g.userData.cast = { runner: rn, runnerW: rw };
}
// 4: CLEANUP
export function mop(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 22, d: 24, h: 9, z0: -10, floor: K.rep(K.tile('#6e695d', '#585349', '#2a2824', 4), 8, 8), wall: K.rep(X.brick('#96583c', '#46281e'), 4, 2), trim: '#2a1c14', fr: .5, fm: 0, strips: false, ceil: '#4a525a' });
  { const sg = K.sign('CLEANUP:\nWEEKS', 5.6, 2.6, '#1a2a1a', '#f0f0d0', false, 110); sg.position.set(0, 6.8, -9.5); g.add(sg); g.add(B(6.0, 3.0, .14, '#8a8a80', 0, 6.8, -9.6)); }
  for (const [w, d, x, z] of [[8, 3, -2, -6], [6, 2.4, 5, -3.4], [5, 2, -6, -2.6], [10, 2.4, 1, -8]]) g.add(goo(L, w, d, x, z));
  for (const [x, z] of [[-7.6, -7], [7.6, -7.4]]) { g.add(C(.5, .45, .8, '#6a6a70', x, .4, z, 14, { roughness: .4, metalness: .7 })); g.add(rod([x + .7, 0, z + .6], [x + 1.1, 2.4, z + .6], .05, '#8a6a3a')); }
  lights(g, L, '#ffd8a0', 8, [0, 4.2, -5], '#fff0d0', 150, [2, 10, 8]); g.add(H.S.dust(24, [[-8, 0, -8], [8, 8, 5]], '#f0e0c0'));
  const cw = wk(K, { outfit: 'overalls', suit: '#6a5a3a', hatType: 'flat', hatColor: '#3a3028', hair: '#4a3a2a', skin: '#d8a878', expr: 'grit', scale: 1.0 }); cw.position.set(1.0, 0, -2.6); cw.rotation.y = -.3; g.add(cw);
  const cb = wk(K, { outfit: 'suit', suit: '#3a4a5a', stripe: '#5a6a7a', lapel: '#2a3a4a', tie: '#c8b060', hatType: 'hard', hatColor: '#a8844a', hair: '#7a7a7a', glasses: true, skin: '#e2bd92', expr: 'deadpan', scale: 1.0 }); cb.position.set(-1.5, 0, -2.3); cb.rotation.y = .5; g.add(cb);
  g.userData.cast = { mopper: cw, boss: cb };
}
