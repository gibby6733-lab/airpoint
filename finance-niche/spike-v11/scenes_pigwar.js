// STYLE B dark comedy v20 - "Why did two empires nearly go to war over a pig?" (Pig War 1859) NEW sets + NEW cast
import { lib, wk } from './scenes_dark.js';
import { rot, lights, banner, lamp, add } from './scenes_c16.js';
const pig = (L, s = 1, dead = false) => { const { THREE, mk, C, rod } = L, g = new THREE.Group(), p = '#e8a8a0';
  const b = mk(new THREE.SphereGeometry(.8, 18, 14), p, { roughness: .8 }, 0, 1.0, 0); b.scale.set(1.1, .85, 1.5); g.add(b);
  add(g, mk(new THREE.SphereGeometry(.5, 14, 12), p, { roughness: .8 }, 0, 1.15, 1.2)); add(g, mk(new THREE.CylinderGeometry(.22, .22, .2, 12), '#f0b8b0', { roughness: .7 }, 0, 1.05, 1.62)).rotation.x = Math.PI / 2;
  for (const sx of [-1, 1]) { g.add(mk(new THREE.ConeGeometry(.16, .3, 4), '#d89890', { roughness: .8 }, sx * .3, 1.62, 1.1)); for (const z of [-.6, .7]) g.add(rod([sx * .4, .6, z], [sx * .4, 0, z], .1, '#d89890')); }
  if (dead) { for (const sx of [-1, 1]) g.add(mk(new THREE.SphereGeometry(.07, 8, 6), '#1a1210', { roughness: .9 }, sx * .2, 1.3, 1.6)); }
  g.add(rot(mk(new THREE.TorusGeometry(.14, .03, 6, 12), '#d89890', { roughness: .8 }, 0, 1.0, -1.2), 'y', .6)); g.scale.setScalar(s); return g; };
const flag = (L, x, y, z, kind) => { const { THREE, mk, rod, B } = L, g = new THREE.Group(); g.add(rod([0, 0, 0], [0, 6, 0], .09, '#8a7a5a')); const f = mk(new THREE.PlaneGeometry(2.4, 1.5), kind === 'us' ? '#a8283a' : '#2a3a8a', { roughness: .9, side: THREE.DoubleSide }, 1.3, 5.2, 0); g.add(f);
  if (kind === 'us') for (let i = 0; i < 4; i++) g.add(B(2.4, .12, .02, '#f0f0f0', 1.3, 4.7 + i * .3, .02)); else { g.add(B(2.4, .22, .02, '#f0f0f0', 1.3, 5.2, .02)); g.add(B(.22, 1.5, .02, '#f0f0f0', 1.3, 5.2, .02)); } g.position.set(x, y, z); return g; };

// 1: GARDEN (the potato patch, scene of the crime)
export function pgarden(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 24, d: 24, h: 10, z0: -10, floor: K.rep(X.boards('#5a4428'), 8, 8), wall: K.rep(X.boards('#6a5a3a'), 3, 2), trim: '#2a1c10', fr: .4, fm: 0, strips: false, ceil: '#4a3e2a' });
  banner(L, g, 'SAN JUAN ISLAND\nPOTATOES (PRIVATE)', 6.8, 2.4, '#3a2a14', '#f0d890', 7.6, '#5a4020');
  for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) add(g, mk(new THREE.SphereGeometry(.36, 10, 8), r % 2 ? '#7a6a3a' : '#8a7a44', { roughness: 1 }, -7.4 + i * 1.8, .22, -8.0 + r * 1.2)).scale.set(1.3, .6, 1);
  for (let i = 0; i < 12; i++) g.add(rod([-10 + i * 1.8, 0, -4.0], [-10 + i * 1.8, 1.8, -4.0], .07, '#7a6a48')); g.add(rod([-10, 1.5, -4.0], [10.6, 1.5, -4.0], .05, '#7a6a48')); g.add(rod([-10, .7, -4.0], [10.6, .7, -4.0], .05, '#7a6a48'));
  { const pg = pig(L, 1.0, false); pg.position.set(-6.2, 0, -5.0); pg.rotation.y = .6; g.add(pg); g.userData.pig = pg; }   // the pig, alive for now
  { const sg = K.sign('PIG CROSSING', 2.4, .9, '#e8dcb8', '#2a1a10', false, 70); sg.position.set(7.2, 1.4, -3.4); g.add(sg); }
  g.add(rod([5.6, 0, 1.6], [5.6, 5.4, 1.6], .12, '#6a4a28'));
  lights(g, L, '#ffd890', 11, [0, 5, -3.5], '#fff0c8', 130, [0, 10, 8]); g.add(H.S.dust(28, [[-9, 0, -8], [9, 8, 5]], '#e8d8a8'));
  const cu = wk(K, { outfit: 'overalls', suit: '#6a5a3a', hatType: 'flat', hatColor: '#4a3a24', hair: '#5a3a20', mustache: true, skin: '#d8a878', expr: 'angry', scale: 1.05 }); cu.position.set(-1.4, 0, -2.5); cu.rotation.y = .45; g.add(cu);
  const gr = wk(K, { outfit: 'suit', suit: '#7a2a2a', stripe: '#a84848', lapel: '#5a1a1a', tie: '#e8d8a0', hatType: 'bowler', hatColor: '#1a1618', hair: '#7a7a7a', mustache: true, skin: '#e8c8a0', expr: 'shock', scale: 1.02 }); gr.position.set(1.5, 0, -2.8); gr.rotation.y = -.4; g.add(gr);
  g.userData.cast = { cutlar: cu, griffin: gr };
}
// 2: TRADING POST (Hudson's Bay Company)
export function pcompany(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 22, d: 24, h: 9, z0: -10, floor: K.rep(X.boards('#5a3c20'), 8, 8), wall: K.rep(X.boards('#7a4a2a'), 3, 2), trim: '#2a1a0c', fr: .5, fm: 0, strips: false, ceil: '#2a1c12' });
  banner(L, g, 'HUDSON\'S BAY COMPANY\nEST. 1670 (PIGS: OURS)', 7.6, 2.6, '#14301e', '#f0d890', 7.0, '#c9a23a');
  g.add(B(9, 1.5, 1.8, '#4a2c18', 0, .75, -6.4, { roughness: .6 })); g.add(B(9.4, .16, 2.1, '#7a5030', 0, 1.58, -6.4)); for (let i = 0; i < 5; i++) g.add(C(.34, .34, .8, '#6a4a28', -3.4 + i * 1.7, 2.0, -6.4, 12, { roughness: .8 }));
  for (let i = 0; i < 4; i++) g.add(B(2.0, 1.0, 1.0, '#8a6a3a', -7.8 + i * .0, .5 + i * 1.0, -8.0 + 0, { roughness: .8 }));
  { const pg = pig(L, .6, false); pg.position.set(6.2, 0, -4.6); pg.rotation.y = -.7; g.add(pg); }   // bg gag: another pig keeping an eye on things
  g.add(B(.5, 7.4, .5, '#2a1a10', 5.0, 3.7, 1.2));
  lights(g, L, '#ffb868', 12, [0, 4.6, -3.5], '#ffe0b0', 140, [0, 10, 8]); g.add(H.S.dust(22, [[-8, 0, -8], [8, 8, 5]], '#e8d8a8'));
  const gr = wk(K, { outfit: 'suit', suit: '#7a2a2a', stripe: '#a84848', lapel: '#5a1a1a', tie: '#e8d8a0', hatType: 'bowler', hatColor: '#1a1618', hair: '#7a7a7a', mustache: true, skin: '#e8c8a0', expr: 'angry', scale: 1.06 }); gr.position.set(1.4, 0, -2.7); gr.rotation.y = -.4; g.add(gr);
  const ck = wk(K, { outfit: 'suit', suit: '#3a4a3a', stripe: '#5a6a5a', lapel: '#2a3a2a', tie: '#2a3a2a', hair: '#4a3a2a', glasses: true, skin: '#f0d0ac', expr: 'worry', scale: .86 }); ck.position.set(-1.6, 0, -2.3); ck.rotation.y = .5; g.add(ck);
  g.userData.cast = { griffinC: gr, clerkC: ck };
}
// 3: US CAMP (Pickett's company)
export function pcamp(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 24, d: 24, h: 10, z0: -10, floor: K.rep(X.boards('#6a5a3a'), 8, 8), wall: K.rep(X.calm('#7a8a6a', .04), 3, 2), trim: '#2a2a1a', fr: .45, fm: 0, strips: false, ceil: '#5a6a4a' });
  banner(L, g, 'CAMP PICKETT\n64 MEN. 1 PIG. 0 PLAN.', 7.0, 2.4, '#1a2a4a', '#f0f0e0', 7.4, '#4a5a7a');
  g.add(flag(L, -6.4, 0, -7.0, 'us')); for (let i = 0; i < 3; i++) { const t = mk(new THREE.ConeGeometry(2.0, 3.0, 4), '#c8c0a0', { roughness: .95 }, 5.0 + i * 1.6, 1.5, -7.6 - i * .5); t.rotation.y = Math.PI / 4; g.add(t); }
  for (let i = 0; i < 3; i++) g.add(rot(C(.07, .07, 2.2, '#2a2a2e', -3.6 + i * 1.2, 1.4, -5.4, 8, { metalness: .8 }), 'z', .25));   // stacked rifles
  g.add(B(.5, 7.8, .5, '#4a3a20', -5.0, 3.9, 1.2));
  lights(g, L, '#ffd890', 11, [0, 5, -3.5], '#fff0c8', 130, [0, 10, 8]); g.add(H.S.dust(24, [[-9, 0, -8], [9, 8, 5]], '#e8d8a8'));
  const pk = wk(K, { outfit: 'suit', suit: '#1a2a5a', stripe: '#d4aa3a', lapel: '#d4aa3a', tie: '#d4aa3a', hatType: 'flat', hatColor: '#1a2a5a', hair: '#3a2a1a', mustache: true, skin: '#e2bd92', expr: 'grit', scale: 1.08 }); pk.position.set(1.5, 0, -2.7); pk.rotation.y = -.4; g.add(pk);
  const sd = wk(K, { outfit: 'suit', suit: '#2a3a6a', stripe: '#d4aa3a', lapel: '#1a2a4a', tie: '#1a2a4a', hatType: 'hard', hatColor: '#2a3a6a', hair: '#5a3a20', skin: '#e8c8a0', expr: 'scared', scale: .86 }); sd.position.set(-1.6, 0, -2.3); sd.rotation.y = .5; g.add(sd);
  g.userData.cast = { pickett: pk, soldier: sd };
}
// 4: SHIP (HMS deck, cannons)
export function pship(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 24, d: 24, h: 10, z0: -10, floor: K.rep(X.boards('#7a5a38'), 8, 8), wall: K.rep(X.boards('#5a3c22'), 4, 2), trim: '#2a1a0c', fr: .5, fm: 0, strips: false, ceil: '#2a2016' });
  banner(L, g, 'H.M.S. TRIBUNE\n(ONE VERY ANGRY SHIP)', 7.0, 2.4, '#1a2a4a', '#f0f0e0', 7.4, '#c9a23a');
  for (const x of [-6, -2, 2, 6]) { g.add(rot(C(.5, .6, 3.0, '#2a2a30', x, 1.3, -6.6, 16, { metalness: .8, roughness: .4 }), 'x', Math.PI / 2)); for (const s of [-1, 1]) g.add(rot(C(.5, .5, .3, '#4a3220', x + s * .7, .5, -7.4, 14), 'z', Math.PI / 2)); }   // cannons
  g.add(flag(L, 7.8, 0, -7.6, 'uk')); for (let i = 0; i < 4; i++) g.add(mk(new THREE.SphereGeometry(.32, 12, 10), '#1a1a1e', { metalness: .6, roughness: .5 }, -8.2 + i * .65, .32, -5.0));   // cannonballs
  g.add(rod([-9, 4, -8.4], [-4.4, 5.2, -8.4], .06, '#6a5a3a')); g.add(rod([4.4, 5.9, -8.4], [9, 6.6, -8.4], .06, '#6a5a3a')); g.add(rod([-9, 5.8, -8.4], [-4.4, 7.0, -8.4], .06, '#6a5a3a')); g.add(rod([4.4, 7.7, -8.4], [9, 8.4, -8.4], .06, '#6a5a3a'));
  g.add(B(.5, 7.8, .5, '#3a2a18', 5.0, 3.9, 1.2));
  lights(g, L, '#ffd8a0', 12, [0, 4.8, -3.5], '#ffe8c8', 130, [0, 10, 8]); g.add(H.S.dust(22, [[-8, 0, -8], [8, 8, 5]], '#e8d8a8'));
  const cp = wk(K, { outfit: 'suit', suit: '#1a2a5a', stripe: '#d4aa3a', lapel: '#d4aa3a', tie: '#f0f0f0', hatType: 'bowler', hatColor: '#14142a', hair: '#9a9a9a', mustache: true, skin: '#e8c8a0', expr: 'smug', scale: 1.08 }); cp.position.set(1.5, 0, -2.7); cp.rotation.y = -.4; g.add(cp);
  const sa = wk(K, { outfit: 'overalls', suit: '#e8e8e0', hatType: 'flat', hatColor: '#1a2a5a', hair: '#5a3a20', skin: '#d8a878', expr: 'worry', scale: .85 }); sa.position.set(-1.6, 0, -2.3); sa.rotation.y = .5; g.add(sa);
  g.userData.cast = { captain: cp, sailor: sa };
}
