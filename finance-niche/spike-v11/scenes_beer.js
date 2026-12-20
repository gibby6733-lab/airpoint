// STYLE B dark comedy #7 - "Why did London once drown in beer?"  NEW sets + NEW cast
import { lib, wk } from './scenes_dark.js';
const rot = (m, ax, v) => { m.rotation[ax] = v; return m; };
const lights = (g, L, pc, pi, pp, sc, si, sp) => { const { THREE } = L; const pl = new THREE.PointLight(pc, pi, 16, 2); pl.position.set(...pp); g.add(pl); const s = new THREE.SpotLight(sc, si, 50, .8, .9, 2); s.position.set(...sp); s.target.position.set(0, 2, -4); s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -.0004; g.add(s, s.target); };
const beer = (L, w, d, x, z, y = .05, h = .1) => { const { THREE, mk } = L; return mk(new THREE.BoxGeometry(w, h, d), '#b8741a', { roughness: .08, metalness: .05, transparent: true, opacity: .92 }, x, y, z); };
const foam = (L, g, n, x0, x1, z0, z1, y) => { const { THREE, mk } = L; for (let i = 0; i < n; i++) g.add(mk(new THREE.SphereGeometry(.22 + (i % 3) * .08, 10, 8), '#f4ecd0', { roughness: .8 }, x0 + (x1 - x0) * ((i * .618) % 1), y, z0 + (z1 - z0) * ((i * .37) % 1))); };
const barrel = (L, r, h, x, y, z, col = '#6a4426') => { const { THREE, mk, C } = L; const g = new THREE.Group(); g.add(C(r, r, h, col, 0, h / 2, 0, 18, { roughness: .8 })); for (const k of [.2, .8]) g.add(rot(mk(new THREE.TorusGeometry(r + .02, .035, 6, 24), '#2a2a2a', { metalness: .8, roughness: .5 }, 0, h * k, 0), 'x', Math.PI / 2)); g.position.set(x, y, z); return g; };

// 1: PUB
export function pub(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 22, d: 24, h: 8.8, z0: -10, floor: K.rep(K.tile('#6a4a2e', '#5a3c24', '#2a1c10', 4), 8, 8), wall: K.rep(X.brick('#7a4a30', '#3a2218'), 4, 2), trim: '#2a1a0c', fr: .5, fm: 0, strips: false, ceil: '#3a2a1e' });
  { const sg = K.sign('THE PORTER\nARMS', 6.0, 2.6, '#1a3a24', '#f0d890', false, 110); sg.position.set(0, 7.0, -9.5); g.add(sg); g.add(B(6.4, 3.0, .14, '#c9a23a', 0, 7.0, -9.6, { roughness: .35, metalness: .8 })); }
  g.add(B(11, 1.6, 1.6, '#4a2c18', 0, .8, -6.4)); g.add(B(11.4, .2, 1.9, '#7a5030', 0, 1.7, -6.4)); for (let i = 0; i < 4; i++) g.add(C(.22, .2, .5, '#a8a8b0', -3.6 + i * 2.4, 2.05, -6.2, 14, { roughness: .3, metalness: .8 }));
  for (let i = 0; i < 5; i++) g.add(barrel(L, .6, 1.3, -8 + i * 4, 2.0 + 0, -9.0));
  lights(g, L, '#ff9a4a', 16, [-6, 3, -5], '#ffe0b0', 160, [0, 10, 8]); g.add(H.S.dust(24, [[-8, 0, -8], [8, 8, 5]], '#ffe8c0'));
  const dr = wk(K, { outfit: 'stew', suit: '#6a3a2a', hatType: 'pill', hatColor: '#e0d4b8', hairStyle: 'bun', hair: '#4a2a1a', skin: '#f0d0b0', expr: 'proud', scale: .95 }); dr.position.set(-1.5, 0, -2.4); dr.rotation.y = .5; g.add(dr);
  const dk = wk(K, { outfit: 'suit', suit: '#3a4a3a', stripe: '#5a6a5a', lapel: '#2a3a2a', tie: '#c8a050', hatType: 'bowler', hatColor: '#201a14', hair: '#5a3a20', mustache: true, skin: '#e2bd92', expr: 'smug', scale: 1.0 }); dk.position.set(1.0, 0, -2.8); dk.rotation.y = -.3; g.add(dk);
  g.userData.cast = { barmaid: dr, drinker: dk };
}
// 2: BREWERY (giant vats)
export function brewery(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 24, d: 24, h: 10, z0: -10, floor: K.rep(K.tile('#5a5048', '#483f38', '#221c18', 4), 8, 8), wall: K.rep(X.brick('#8a5a3a', '#3a2418'), 5, 2), trim: '#1a1008', fr: .5, fm: 0, strips: false, ceil: '#2a2420' });
  { const sg = K.sign('MEUX & CO\nBREWERY', 6.0, 2.6, '#2a1608', '#f2d890', false, 110); sg.position.set(0, 7.6, -9.5); g.add(sg); g.add(B(6.4, 3.0, .14, '#7a5a2a', 0, 7.6, -9.6)); }
  for (const [x, z] of [[-6.5, -7.6], [-2.2, -8.2], [2.2, -8.2], [6.5, -7.6]]) { const v = barrel(L, 1.7, 5.0, x, 0, z, '#7a5030'); for (const k of [.1, .35, .65, .9]) { const r = mk(new THREE.TorusGeometry(1.74, .07, 6, 36), '#2a2a2a', { metalness: .8, roughness: .5 }, 0, 5.0 * k, 0); r.rotation.x = Math.PI / 2; v.add(r); } g.add(v); if (x === 2.2) g.userData.vat = v; }
  g.add(beer(L, 3, 2, 3.4, -4.4, .06));
  lights(g, L, '#ff9a4a', 12, [0, 4.5, -4], '#ffe0b0', 160, [0, 10, 8]); g.add(H.S.dust(24, [[-8, 0, -8], [8, 8, 5]], '#ffe8c0'));
  const bw = wk(K, { outfit: 'overalls', suit: '#6a5a3a', hatType: 'flat', hatColor: '#4a3a28', hair: '#4a3a2a', mustache: true, skin: '#d8a878', expr: 'worry', scale: 1.05 }); bw.position.set(1.2, 0, -2.6); bw.rotation.y = -.3; g.add(bw);
  const bm = wk(K, { outfit: 'suit', suit: '#2a3a5a', stripe: '#4a5a7a', lapel: '#1a2a4a', tie: '#c8a050', hatType: 'bowler', hatColor: '#1a1a22', hair: '#7a7a7a', glasses: true, skin: '#e8c8a0', expr: 'smug', scale: 1.0 }); bm.position.set(-1.5, 0, -2.3); bm.rotation.y = .5; g.add(bm);
  g.userData.cast = { brewer: bw, owner: bm };
}
// 3: ST GILES street flooded
export function giles(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 24, d: 24, h: 9.4, z0: -10, floor: K.rep(K.tile('#6a655a', '#55504a', '#2a2824', 4), 8, 8), wall: K.rep(X.brick('#8a5238', '#3e241a'), 5, 2), trim: '#2a1c14', fr: .5, fm: 0, strips: false, ceil: '#3a424a' });
  { const sg = K.sign('ST GILES', 5.0, 1.8, '#1a1a1a', '#e8d8a0', false, 120); sg.position.set(0, 7.0, -9.5); g.add(sg); }
  g.add(beer(L, 22, 7, 0, -4.2, .24, .5)); g.add(beer(L, 12, 3, -2, -.2, .16, .34)); foam(L, g, 22, -9, 9, -7.6, -1.2, .5);
  for (let i = 0; i < 3; i++) g.add(rot(mk(new THREE.BoxGeometry(1.6, .9, 1.1), '#6a4426', { roughness: .8 }, -6 + i * 6, .5, -3 - i), 'y', i * .8));
  g.add(B(2.4, 1.3, 1.4, '#7a5a34', -7, .65, -7.6)); g.add(B(2.0, 1.2, 1.4, '#7a5a34', 7.4, .6, -7.8));
  lights(g, L, '#ffd8a0', 8, [0, 4.2, -5], '#fff0d0', 150, [2, 10, 8]); g.add(H.S.dust(24, [[-8, 0, -8], [8, 8, 5]], '#f0e0c0'));
  const sa = wk(K, { outfit: 'stew', suit: '#4a5a6a', hatType: 'pill', hatColor: '#8a7a5a', hairStyle: 'long', hair: '#3a2a1a', skin: '#f0d0b0', expr: 'shock', scale: .95 }); sa.position.set(-1.4, 0, -2.4); sa.rotation.y = .5; g.add(sa);
  const sb = wk(K, { outfit: 'overalls', suit: '#6a5a3a', hatType: 'flat', hatColor: '#5a4a38', hair: '#5a3a20', mustache: true, skin: '#dfb78c', expr: 'shock', scale: 1.0 }); sb.position.set(1.0, 0, -2.8); sb.rotation.y = -.35; g.add(sb);
  g.userData.cast = { woman: sa, man: sb };
}
// 4: INQUEST
export function inquest(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 22, d: 24, h: 9.4, z0: -10, floor: K.rep(K.tile('#5a4a3a', '#4a3c2e', '#221a12', 4), 8, 8), wall: K.rep(X.calm('#7a7468', .03), 3, 2), trim: '#2a1c10', fr: .5, fm: 0, strips: false, ceil: '#2a2a2a' });
  { const sg = K.sign('INQUEST', 5.0, 1.8, '#3a1010', '#f0d890', false, 120); sg.position.set(0, 7.0, -9.5); g.add(sg); g.add(B(5.4, 2.2, .14, '#c9a23a', 0, 7.0, -9.6, { roughness: .35, metalness: .8 })); }
  g.add(B(8.0, 2.0, 1.6, '#4a2a14', 0, 1.0, -6.8)); g.add(B(8.4, .2, 2.0, '#6a4020', 0, 2.1, -6.8)); g.add(B(4.4, 1.0, 1.4, '#4a2e16', -6.6, .5, -5.8));
  { const hd = K.sign('ACT OF GOD', 3.6, 1.2, '#1a1a1a', '#f0f0d0', false, 120); hd.position.set(5.4, 3.6, -9.5); g.add(hd); }
  lights(g, L, '#ffd8a0', 8, [0, 4.5, -5.5], '#fff0d0', 150, [2, 10, 8]); g.add(H.S.dust(24, [[-8, 0, -8], [8, 8, 5]], '#f0e0c0'));
  const cr = wk(K, { outfit: 'suit', suit: '#2a2a2a', stripe: '#4a4a4a', lapel: '#1a1a1a', tie: '#f0f0e8', hatType: 'pill', hatColor: '#1a1a1a', hair: '#d8d8d8', mustache: true, skin: '#e8c8a0', expr: 'deadpan', scale: 1.0 }); cr.position.set(1.2, 0, -2.8); cr.rotation.y = -.3; g.add(cr);
  const jr = wk(K, { outfit: 'suit', suit: '#5a4a3a', stripe: '#7a6a5a', lapel: '#3a2a1a', tie: '#a8844a', hair: '#4a3020', glasses: true, skin: '#d8b890', expr: 'worry', scale: .95 }); jr.position.set(-1.5, 0, -2.4); jr.rotation.y = .45; g.add(jr);
  g.userData.cast = { coroner: cr, juror: jr };
}
// 5: TAX OFFICE
export function taxoff(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 22, d: 24, h: 8.8, z0: -10, floor: K.rep(K.tile('#6a6a5a', '#555548', '#2a2a22', 4), 8, 8), wall: K.rep(X.calm('#6a7a6a', .03), 3, 2), trim: '#2a3a2a', fr: .5, fm: 0, strips: false, ceil: '#3a443a' });
  { const sg = K.sign('EXCISE\nOFFICE', 5.6, 2.6, '#1a2a1a', '#f0e8c0', false, 110); sg.position.set(0, 6.8, -9.5); g.add(sg); g.add(B(6.0, 3.0, .14, '#c9a23a', 0, 6.8, -9.6, { roughness: .35, metalness: .8 })); }
  g.add(B(9.0, 1.4, 1.5, '#5a3a1c', 0, .7, -6.6)); g.add(B(9.4, .16, 1.8, '#7a5230', 0, 1.5, -6.6));
  for (let i = 0; i < 5; i++) g.add(C(.45, .45, .16, '#d8b040', -3 + i * 1.4, 1.66, -6.6, 18, { roughness: .3, metalness: .9 }));
  for (let i = 0; i < 4; i++) g.add(B(.9, 3.4, .5, '#4a3018', -8 + i * 1.4 - 0, 1.7, -9.3));
  lights(g, L, '#ffd8a0', 8, [0, 4.5, -5], '#fff0d0', 150, [-2, 10, 8]); g.add(H.S.dust(24, [[-8, 0, -8], [8, 8, 5]], '#f0e0c0'));
  const tx = wk(K, { outfit: 'suit', suit: '#3a3a4a', stripe: '#5a5a6a', lapel: '#2a2a3a', tie: '#8a2a2a', hatType: 'bowler', hatColor: '#1a1a22', hair: '#6a5a4a', glasses: true, skin: '#e8c8a0', expr: 'deadpan', scale: 1.0 }); tx.position.set(1.1, 0, -2.7); tx.rotation.y = -.3; g.add(tx);
  const br = wk(K, { outfit: 'suit', suit: '#2a3a5a', stripe: '#4a5a7a', lapel: '#1a2a4a', tie: '#c8a050', hatType: 'bowler', hatColor: '#1a1a22', hair: '#7a7a7a', glasses: true, skin: '#e8c8a0', expr: 'smug', scale: 1.0 }); br.position.set(-1.5, 0, -2.3); br.rotation.y = .5; g.add(br);
  g.userData.cast = { clerk: tx, brewerO: br };
}
