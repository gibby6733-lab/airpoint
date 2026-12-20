// STYLE B dark comedy #5 - "Why did medieval France put pigs on trial?"  NEW sets + NEW cast
// sets: town street, courtroom, gallows square (Falaise), Savigny pen, tavern with bacon
import { lib, wk } from './scenes_dark.js';
const put = (g, o) => (g.add(o), o);
let _s = 9127; const rnd = () => (_s = (_s * 16807) % 2147483647) / 2147483647;

// cartoon pig, faces +x. s = scale, col = skin
const pig = (L, s = 1, col = '#f0a8a0') => {
  const { THREE, mk } = L, g = new THREE.Group(), M = { roughness: .7 };
  const body = mk(new THREE.SphereGeometry(.62, 22, 16), col, M, 0, .62, 0); body.scale.set(1.25, .85, .85); g.add(body);
  g.add(mk(new THREE.SphereGeometry(.4, 20, 14), col, M, .82, .66, 0));
  { const sn = mk(new THREE.CylinderGeometry(.16, .18, .16, 16), '#e08a86', M, 1.18, .62, 0); sn.rotation.z = Math.PI / 2; g.add(sn); }
  for (const sz of [-1, 1]) {
    g.add(mk(new THREE.SphereGeometry(.045, 8, 8), '#1a1a1a', null, .98, .78, sz * .17));
    const e = mk(new THREE.ConeGeometry(.13, .26, 10), '#e08a86', M, .78, 1.0, sz * .22); e.rotation.set(sz * .5, 0, -.25); g.add(e);
    g.add(mk(new THREE.CylinderGeometry(.07, .06, .36, 10), col, M, .5, .18, sz * .26));
    g.add(mk(new THREE.CylinderGeometry(.07, .06, .36, 10), col, M, -.5, .18, sz * .26));
  }
  const tail = mk(new THREE.TorusGeometry(.09, .025, 6, 12, 4.7), '#e08a86', M, -.82, .74, 0); tail.rotation.y = Math.PI / 2; g.add(tail);
  g.scale.setScalar(s); return g;
};

// ---------- 1: MEDIEVAL TOWN STREET ----------
export function street(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 22, d: 24, h: 9, z0: -10, floor: K.rep(K.tile('#8a8478', '#6a655a', '#3a3730', 4), 8, 8), wall: K.rep(X.brick('#b09a78', '#5a4a38'), 4, 2), trim: '#3a2a1a', fr: .5, fm: 0, strips: false, ceil: '#5a6a7a' });
  // timber frame beams on the back wall + shuttered windows
  for (const x of [-8, -4, 0, 4, 8]) g.add(B(.35, 8.6, .25, '#3a2616', x, 4.3, -9.7)); for (const y of [2.4, 6.6]) g.add(B(21, .35, .25, '#3a2616', 0, y, -9.7));
  for (const x of [-6, 6]) { g.add(B(1.8, 2.0, .2, '#6a4a2a', x, 4.6, -9.6)); g.add(B(1.5, 1.7, .1, '#1a2a3a', x, 4.6, -9.48, { roughness: .2 })); }
  { const sg = K.sign('TOWN\nMARKET', 5.6, 2.4, '#4a2a14', '#f2e2b0', false, 110); sg.position.set(0, 6.6, -9.5); g.add(sg); g.add(B(6.0, 2.8, .14, '#2a1a0c', 0, 6.6, -9.6)); }
  // stalls, barrels, hay
  g.add(B(5, .15, 2, '#7a5a34', -6.6, 1.5, -6.4)); for (const x of [-8.6, -4.6]) g.add(B(.2, 1.5, .2, '#5a4024', x, .75, -6.4));
  for (let i = 0; i < 5; i++) g.add(mk(new THREE.SphereGeometry(.28, 12, 10), ['#c8402a', '#d8a02a', '#7aa03a'][i % 3], { roughness: .6 }, -8.4 + i * .8, 1.8, -6.4));
  for (const [x, z] of [[7.6, -7], [8.8, -6.2], [6.4, -6.2]]) g.add(C(.7, .7, 1.3, '#6a4426', x, .65, z, 16, { roughness: .8 }));
  for (const [x, z] of [[-3, -7.6], [3.4, -7.8]]) g.add(B(1.8, 1.0, 1.2, '#c8a64a', x, .5, z, { roughness: 1 }));
  // roaming pigs
  { const p1 = pig(L, 1.15); p1.position.set(2.9, 0, -3.8); p1.rotation.y = -2.4; g.add(p1); const p2 = pig(L, .95, '#e8b0a8'); p2.position.set(-3.4, 0, -3.4); p2.rotation.y = .6; g.add(p2); const p3 = pig(L, 1.0); p3.position.set(-3.6, 0, -1.2); p3.rotation.y = 2.4; g.add(p3); g.userData.pig1 = p1; g.userData.pig2 = p2; g.userData.pig3 = p3; }
  { const pl = new THREE.PointLight('#ffd8a0', 8, 16, 2); pl.position.set(0, 4.2, -5); g.add(pl); const sp = new THREE.SpotLight('#fff0d0', 150, 50, .8, .9, 2); sp.position.set(-2, 10, 8); sp.target.position.set(0, 2, -4); sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -.0004; g.add(sp, sp.target); }
  g.add(H.S.dust(24, [[-8, 0, -8], [8, 8, 5]], '#f0e0c0'));
  const vil = wk(K, { outfit: 'stew', suit: '#8a4a3a', hatType: 'pill', hatColor: '#e8dcc0', hairStyle: 'bun', hair: '#5a3a20', skin: '#f0d0b0', expr: 'worry', scale: .95 }); vil.position.set(-1.6, 0, -2.4); vil.rotation.y = .5; g.add(vil);
  const bk = wk(K, { outfit: 'overalls', suit: '#6a7a4a', hatType: 'flat', hatColor: '#a8844a', hair: '#3a2a1a', mustache: true, skin: '#dfb78c', expr: 'awe', scale: 1.0 }); bk.position.set(.9, 0, -2.8); bk.rotation.y = -.35; g.add(bk);
  g.userData.cast = { vil, baker: bk };
}

// ---------- 2: COURTROOM ----------
export function court(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 22, d: 24, h: 9.4, z0: -10, floor: K.rep(K.tile('#5a4a3a', '#4a3c2e', '#221a12', 4), 8, 8), wall: K.rep(X.calm('#7a7468', .03), 3, 2), trim: '#2a1c10', fr: .5, fm: 0, strips: false, ceil: '#2a2a2a' });
  for (const x of [-8, 8]) { g.add(C(.7, .8, 8.6, '#8a8478', x, 4.3, -9.2, 18, { roughness: .9 })); }
  { const sg = K.sign('COURT OF\nJUSTICE', 6.0, 2.6, '#5a0e14', '#f0d890', false, 110); sg.position.set(0, 7.0, -9.5); g.add(sg); g.add(B(6.4, 3.0, .14, '#c9a23a', 0, 7.0, -9.6, { roughness: .35, metalness: .8 })); }
  // judge's bench, gavel, scales
  g.add(B(8.0, 2.2, 1.6, '#4a2a14', 0, 1.1, -6.8, { roughness: .5 })); g.add(B(8.4, .2, 2.0, '#6a4020', 0, 2.3, -6.8, { roughness: .35 }));
  { const gv = mk(new THREE.CylinderGeometry(.09, .09, .6, 10), '#3a2412', { roughness: .6 }, 1.6, 2.7, -6.4); gv.rotation.z = Math.PI / 2; g.add(gv); } g.add(C(.2, .22, .3, '#3a2412', 1.0, 2.55, -6.4, 12));
  { const sc = new THREE.Group(); sc.add(rod([0, 0, 0], [0, 1.0, 0], .04, '#c9a23a', { metalness: .8, roughness: .3 })); sc.add(rod([-.5, 1.0, 0], [.5, 1.0, 0], .035, '#c9a23a', { metalness: .8, roughness: .3 })); for (const sx of [-.5, .5]) sc.add(mk(new THREE.CylinderGeometry(.2, .1, .06, 14), '#c9a23a', { metalness: .8, roughness: .3 }, sx, .75, 0)); sc.position.set(-2.4, 2.4, -6.4); g.add(sc); }
  // dock rail + witness bench
  g.add(B(6, .9, .15, '#5a3a1c', 6.0, .45, -4.2)); g.add(B(3.4, .5, 1.1, '#4a2e16', -6.2, .25, -5.2));
  { const pl = new THREE.PointLight('#ffd8a0', 8, 16, 2); pl.position.set(0, 4.5, -5.5); g.add(pl); const sp = new THREE.SpotLight('#fff0d0', 150, 50, .8, .9, 2); sp.position.set(2, 10, 8); sp.target.position.set(0, 2, -4); sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -.0004; g.add(sp, sp.target); }
  g.add(H.S.dust(24, [[-8, 0, -8], [8, 8, 5]], '#f0e0c0'));
  const jd = wk(K, { outfit: 'suit', suit: '#7a1a22', stripe: '#c8a050', lapel: '#4a0e14', tie: '#f0f0e8', hatType: 'pill', hatColor: '#1a1a1a', hair: '#e8e8e8', mustache: true, skin: '#e8c8a0', expr: 'proud', scale: 1.0 }); jd.position.set(1.2, 0, -2.8); jd.rotation.y = -.3; g.add(jd);
  const ck = wk(K, { outfit: 'suit', suit: '#3a4a5a', stripe: '#6a7a8a', lapel: '#2a3a4a', tie: '#a8844a', hair: '#4a3020', glasses: true, skin: '#d8b890', expr: 'deadpan', scale: .95 }); ck.position.set(-1.5, 0, -2.4); ck.rotation.y = .45; g.add(ck);
  g.userData.cast = { judge: jd, clerk: ck };
}

// ---------- 3: GALLOWS SQUARE (Falaise, 1386) ----------
export function gallows(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(120, 70), new THREE.MeshStandardMaterial({ map: K.rep(X.calm('#8a8060', .06), 10, 6), roughness: 1 })); gr.rotation.x = -Math.PI / 2; gr.position.set(0, 0, -8); gr.receiveShadow = true; g.add(gr);
  for (const [x, z, sx, sy] of [[-14, -22, 16, 3.2], [10, -26, 20, 4], [-30, -28, 18, 5], [26, -20, 14, 3]]) { const h = mk(new THREE.SphereGeometry(1, 24, 14), '#6a7a4a', { roughness: 1 }, x, -.4, z); h.scale.set(sx, sy, 8); g.add(h); }
  // town wall + gate in the distance, dead tree
  { g.add(B(26, 5.0, 1.6, '#8a8478', 0, 2.5, -16, { roughness: .95 })); for (let i = -6; i <= 6; i++) g.add(B(1.2, .8, 1.6, '#8a8478', i * 2, 5.4, -16)); g.add(B(3.2, 3.4, 1.7, '#2a1c10', -6, 1.7, -16)); }
  { const t = new THREE.Group(); t.add(C(.3, .45, 5.5, '#3a2c20', 0, 2.75, 0, 10, { roughness: .95 })); for (const [a, b, c] of [[1.2, 4.6, .3], [-1.0, 5.0, -.4], [.4, 5.8, .2]]) t.add(rod([0, 4.2, 0], [a, b, c], .08, '#3a2c20')); t.position.set(-11, 0, -9); g.add(t); }
  // gallows: two posts, beam, rope, platform
  { g.add(B(4.6, .6, 3.0, '#6a4a2a', 3.6, .3, -5.4, { roughness: .9 })); g.add(B(.3, 4.8, .3, '#4a3018', 2.0, 3.0, -5.4)); g.add(B(.3, 4.8, .3, '#4a3018', 5.2, 3.0, -5.4)); g.add(B(3.5, .3, .3, '#4a3018', 3.6, 5.4, -5.4)); g.add(rod([3.6, 5.3, -5.4], [3.6, 3.8, -5.4], .04, '#c8b078')); g.add(mk(new THREE.TorusGeometry(.2, .035, 8, 16), '#c8b078', null, 3.6, 3.65, -5.4)); }
  { const p = pig(L, 1.1); p.position.set(3.6, .6, -5.4); p.rotation.y = -1.4; g.add(p); g.userData.sow = p; }
  for (const [x, z] of [[-6, -6], [-8, -4.4]]) g.add(C(.5, .5, 1.0, '#6a4426', x, .5, z, 14, { roughness: .8 }));
  { const mo = new THREE.Mesh(new THREE.CircleGeometry(2.4, 40), K.glow('#fff4d0', 1.0)); mo.position.set(-16, 22, -60); g.add(mo); }
  g.add(H.S.dust(20, [[-9, 0, -8], [9, 6, 5]], '#e8dcc0'));
  const ex = wk(K, { outfit: 'overalls', suit: '#2a2a2a', hatType: 'hard', hatColor: '#1a1a1a', hair: '#1a1a1a', skin: '#d8b890', expr: 'deadpan', scale: 1.1 }); ex.position.set(1.1, 0, -2.6); ex.rotation.y = -.3; g.add(ex);
  const mn = wk(K, { outfit: 'stew', suit: '#5a4630', hairStyle: 'long', hair: '#3a2a1a', skin: '#f0d0b0', expr: 'worry', scale: .9 }); mn.position.set(-1.6, 0, -2.3); mn.rotation.y = .5; g.add(mn);
  g.userData.cast = { exec: ex, monk: mn };
}

// ---------- 4: SAVIGNY PEN (sow + six piglets) ----------
export function pen(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(120, 70), new THREE.MeshStandardMaterial({ map: K.rep(X.calm('#6a9a46', .06), 10, 6), roughness: 1 })); gr.rotation.x = -Math.PI / 2; gr.position.set(0, 0, -8); gr.receiveShadow = true; g.add(gr);
  for (const [x, z, sx, sy] of [[-14, -22, 16, 3.2], [10, -26, 20, 4], [-30, -28, 18, 5], [26, -20, 14, 3]]) { const h = mk(new THREE.SphereGeometry(1, 24, 14), '#4e8a3e', { roughness: 1 }, x, -.4, z); h.scale.set(sx, sy, 8); g.add(h); }
  const tree = (x, z, h, k) => { const t = new THREE.Group(); t.add(C(.3 * k, .45 * k, h, '#5a4028', 0, h / 2, 0, 10, { roughness: .95 })); for (let i = 0; i < 5; i++) { const b = mk(new THREE.IcosahedronGeometry((1.2 + rnd() * .5) * k, 1), ['#3a7a3a', '#2f6a30', '#448a40'][i % 3], { roughness: 1 }, (rnd() - .5) * 1.8 * k, h + (rnd() - .3) * 1.2 * k, (rnd() - .5) * 1.6 * k); b.scale.y = .75; t.add(b); } t.position.set(x, 0, z); g.add(t); };
  [[-10, -11, 5.5, 1.2], [12, -12, 6.5, 1.3], [-17, -14, 7, 1.4]].forEach(a => tree(...a));
  // village houses + hanging sign
  for (const [x, w] of [[-4, 6], [6, 7]]) { g.add(B(w, 4.0, 3, '#b8a888', x, 2.0, -15, { roughness: .9 })); g.add(B(w + .6, .6, 3.6, '#7a3a2a', x, 4.3, -15)); g.add(B(1.2, 1.4, .1, '#6a4a2a', x - 1, 1.2, -13.45)); }
  { const sg = K.sign('SAVIGNY\n1457', 3.4, 2.0, '#4a2a14', '#f2e2b0', false, 120); sg.position.set(-4, 2.7, -13.35); g.add(sg); g.add(B(3.8, 2.4, .1, '#2a1a0c', -4, 2.7, -13.44)); g.userData.sign = sg; }
  // wooden pen fence
  for (let i = 0; i < 9; i++) g.add(B(.2, 1.3, .2, '#5a4024', 1.0 + i * .9, .65, -5.8)); g.add(B(8.0, .15, .15, '#6a4a2a', 5.0, 1.0, -5.8)); g.add(B(8.0, .15, .15, '#6a4a2a', 5.0, .5, -5.8));
  for (let i = 0; i < 4; i++) g.add(B(1.8, .8, 1.2, '#c8a64a', 7.6 + (i % 2) * .6, .4 + Math.floor(i / 2) * .8, -8.4, { roughness: 1 }));
  { const sow = pig(L, 1.3); sow.position.set(4.7, 0, -4.4); sow.rotation.y = -2.0; g.add(sow); g.userData.sow = sow; const lit = new THREE.Group(); for (let i = 0; i < 6; i++) { const p = pig(L, .42, '#f4b8b0'); p.position.set(3.2 + (i % 3) * .6, 0, -2.4 - Math.floor(i / 3) * .6); p.rotation.y = -2.4 + i * .35; lit.add(p); } g.add(lit); g.userData.litter = lit; }
  { const mo = new THREE.Mesh(new THREE.CircleGeometry(2.6, 40), K.glow('#fff4d0', 1.0)); mo.position.set(16, 22, -60); g.add(mo); }
  g.add(H.S.dust(20, [[-9, 0, -8], [9, 6, 5]], '#fff8d8'));
  const lw = wk(K, { outfit: 'suit', suit: '#3a5a3a', stripe: '#6a8a5a', lapel: '#2a4a2a', tie: '#f0e0b0', hatType: 'bowler', hatColor: '#2a2a2a', hair: '#4a3020', glasses: true, skin: '#e2bd92', expr: 'proud', scale: 1.0 }); lw.position.set(-1.0, 0, -2.6); lw.rotation.y = .35; g.add(lw);
  const fm = wk(K, { outfit: 'overalls', suit: '#8a6a3a', hatType: 'flat', hatColor: '#6a5a3a', hair: '#7a5a2a', skin: '#d8a878', expr: 'worry', scale: .95 }); fm.position.set(1.3, 0, -2.3); fm.rotation.y = -.4; g.add(fm);
  g.userData.cast = { lawyer: lw, farmer: fm };
}

// ---------- 5: TAVERN (bacon) ----------
export function tavern(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C } = L;
  K.room(g, { w: 22, d: 24, h: 8.8, z0: -10, floor: K.rep(K.tile('#6a4a2e', '#5a3c24', '#2a1c10', 4), 8, 8), wall: K.rep(X.brick('#8a5a3a', '#3a241a'), 4, 2), trim: '#2a1a0c', fr: .5, fm: 0, strips: false, ceil: '#3a2a1e' });
  { const sg = K.sign('FRESH\nBACON', 5.6, 2.4, '#5a1a14', '#fbe8c0', false, 110); sg.position.set(0, 7.2, -9.5); g.add(sg); g.add(B(6.0, 2.8, .14, '#2a1a0c', 0, 7.2, -9.6)); }
  // fireplace + hanging hams
  g.add(B(4.2, 3.6, 1.0, '#6a655a', -7, 1.8, -9.2)); g.add(mk(new THREE.BoxGeometry(2.4, 1.8, .2), K.glow('#ff8a2a', .8), null, -7, 1.2, -8.64));
  for (let i = 0; i < 5; i++) { g.add(rod([1.2 + i * 1.5, 8.8, -9.0], [1.2 + i * 1.5, 6.2, -9.0], .03, '#3a2a1a')); const h = mk(new THREE.SphereGeometry(.5, 14, 10), '#b05a4a', { roughness: .6 }, 1.2 + i * 1.5, 5.7, -9.0); h.scale.set(.8, 1.2, .8); g.add(h); }
  // long table loaded with bacon strips, plates, tankards
  g.add(B(11, .25, 2.2, '#6a4426', 0, 2.0, -6.4, { roughness: .6 })); for (const x of [-4.8, 4.8]) g.add(B(.4, 2.0, 1.8, '#4a2e16', x, 1.0, -6.4));
  for (let i = 0; i < 6; i++) { g.add(C(.55, .55, .06, '#d8d0c0', -4.4 + i * 1.7, 2.17, -6.4, 18, { roughness: .4 })); for (let k = 0; k < 3; k++) g.add(mk(new THREE.BoxGeometry(.6, .05, .14), k % 2 ? '#d86a5a' : '#b04a3c', { roughness: .5 }, -4.4 + i * 1.7 + (k - 1) * .02, 2.22 + k * .045, -6.4 + (k - 1) * .1)); }
  for (const x of [-5.2, 5.2]) g.add(C(.22, .2, .5, '#a8a8b0', x, 2.4, -5.9, 14, { roughness: .3, metalness: .8 }));
  { const pl = new THREE.PointLight('#ff9a4a', 22, 16, 2); pl.position.set(-6, 2.6, -6); g.add(pl); const sp = new THREE.SpotLight('#ffe0b0', 170, 50, .8, .9, 2); sp.position.set(0, 10, 8); sp.target.position.set(0, 2, -4); sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -.0004; g.add(sp, sp.target); }
  g.add(H.S.dust(24, [[-8, 0, -8], [8, 8, 5]], '#ffe8c0'));
  const ck = wk(K, { outfit: 'stew', suit: '#a8341e', hatType: 'flat', hatColor: '#f0e8d8', hairStyle: 'bun', hair: '#3a2a1a', skin: '#f0d0b0', expr: 'proud', scale: 1.0 }); ck.position.set(-1.4, 0, -2.4); ck.rotation.y = .45; g.add(ck);
  const dn = wk(K, { outfit: 'suit', suit: '#4a3a5a', stripe: '#7a6a8a', lapel: '#3a2a4a', tie: '#d8b060', hatType: 'bowler', hatColor: '#2a2030', hair: '#5a3a20', mustache: true, skin: '#e8c8a0', expr: 'smug', scale: 1.0 }); dn.position.set(1.0, 0, -2.8); dn.rotation.y = -.3; g.add(dn);
  g.userData.cast = { cook: ck, diner: dn };
}
