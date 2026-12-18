// STYLE B dark comedy #2 - "Why do wombats poop perfect cubes?"  NEW sets + NEW cast (none shared with the Victorian video)
// sets: outback dusk, university lab, gut-model classroom, moonlit ridge, awards stage
import { lib, wk } from './scenes_dark.js';
import { RBox } from './look.js';
const put = (g, o) => (g.add(o), o);
let _s = 4242; const rnd = () => (_s = (_s * 16807) % 2147483647) / 2147483647;

// ---------- wombat: stocky rounded body, blunt snout, small ears, stubby legs (cartoon, matches flat cast) ----------
const wombat = (L, fur = '#6b5f55', belly = '#7a6e62', s = 1) => {
  // real wombat proportions: long low barrel body, no neck, broad flat head, small side-set eyes, small ears, big leathery nose pad, very short legs
  const { THREE, mk } = L, g = new THREE.Group(), fm = { roughness: 1 }, dark = '#2a2420', pad = '#3a2e2c';
  const body = mk(new THREE.SphereGeometry(1, 28, 20), fur, fm, 0, .72, -.1); body.scale.set(1.0, .72, 1.7); g.add(body);
  const rump = mk(new THREE.SphereGeometry(1, 20, 16), fur, fm, 0, .66, -1.3); rump.scale.set(.95, .68, .95); g.add(rump);
  const head = new THREE.Group(); head.position.set(0, .78, 1.35); g.add(head);
  const sk = mk(new THREE.SphereGeometry(.62, 24, 18), fur, fm); sk.scale.set(1.15, .78, 1.15); head.add(sk);
  const nose = mk(new THREE.SphereGeometry(.3, 18, 12), pad, { roughness: .8 }, 0, -.06, .66); nose.scale.set(1.0, .55, .55); head.add(nose);
  for (const sx of [-1, 1]) {
    const ear = mk(new THREE.SphereGeometry(.15, 12, 10), fur, fm, sx * .5, .36, -.2); ear.scale.set(.8, 1.1, .5); head.add(ear);
    head.add(mk(new THREE.SphereGeometry(.085, 10, 8), dark, { roughness: .15 }, sx * .55, .1, .34));
    head.add(mk(new THREE.SphereGeometry(.02, 6, 6), '#ffffff', { roughness: .1 }, sx * .565, .12, .385));
  }
  const bel = mk(new THREE.SphereGeometry(.8, 20, 14), belly, fm, 0, .42, .3); bel.scale.set(.95, .55, 1.5); g.add(bel);
  for (const [x, z] of [[-.55, .75], [.55, .75], [-.55, -1.15], [.55, -1.15]]) { g.add(mk(new THREE.CylinderGeometry(.24, .28, .42, 12), fur, fm, x, .21, z)); for (const dx of [-.12, 0, .12]) g.add(mk(new THREE.BoxGeometry(.08, .06, .22), '#cfc6b4', { roughness: .6 }, x + dx, .04, z + .22)); }
  g.userData.head = head; g.userData.body = body; g.scale.setScalar(s); return g;
};
const cube = (L, sz = .26, col = '#5a4524') => { const { THREE, mk } = L; const m = mk(new L.RB(sz, sz, sz), col, { roughness: .92 }); return m; };

// ---------- 1: OUTBACK AT DUSK ----------
export function bush(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C, Sp } = L; L.RB = RBox;
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(90, 70), new THREE.MeshStandardMaterial({ map: K.rep(X.calm('#7a5230', .05), 9, 7), roughness: .95 })); gr.rotation.x = -Math.PI / 2; gr.position.set(0, 0, -6); gr.receiveShadow = true; g.add(gr);
  // distant ridges, layered, hazy
  [['#6a3a34', -30, 7, 46], ['#5a3040', -42, 10, 60], ['#3c2a46', -56, 14, 80]].forEach(([c, z, h, w], i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 10), new THREE.MeshStandardMaterial({ color: c, roughness: 1 })); m.scale.set(w, h, 10); m.position.set((i - 1) * 10, h * .08, z); g.add(m); });
  // low sun
  { const sun = new THREE.Mesh(new THREE.CircleGeometry(3.4, 40), K.glow('#ff9a4a', 1.6)); sun.position.set(-14, 6.5, -58); g.add(sun); const halo = new THREE.Mesh(new THREE.CircleGeometry(9, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff8040'), transparent: true, opacity: .25, depthWrite: false, fog: false })); halo.position.set(-14, 6.5, -58.5); g.add(halo); }
  // gum trees
  const tree = (x, z, h, k) => { const t = new THREE.Group(); t.add(C(.22 * k, .34 * k, h, '#cfc6b4', 0, h / 2, 0, 10, { roughness: .9 })); for (let i = 0; i < 5; i++) { const b = mk(new THREE.IcosahedronGeometry((1.0 + rnd() * .5) * k, 1), ['#4a5a3a', '#56683f', '#43553a'][i % 3], { roughness: 1 }, (rnd() - .5) * 1.6 * k, h + (rnd() - .3) * 1.1 * k, (rnd() - .5) * 1.4 * k); b.scale.y = .7; t.add(b); } t.position.set(x, 0, z); g.add(t); };
  [[-9, -9, 6.5, 1.1], [8.5, -11, 7.5, 1.2], [-15, -16, 8, 1.3], [15, -18, 8.5, 1.3], [-3.5, -22, 7, 1.1], [3.5, -26, 9, 1.4], [-22, -10, 7, 1.1], [21, -9, 6.5, 1.0]].forEach(a => tree(...a));
  // burrow mound + rocks + log + shrubs
  { const m = mk(new THREE.SphereGeometry(1, 24, 14), '#6a4528', { roughness: 1 }, -6.5, 0, -7); m.scale.set(4, 1.7, 2.6); g.add(m); const hole = mk(new THREE.SphereGeometry(1, 20, 14), '#0c0806', { roughness: 1 }, -6.5, .75, -5.2); hole.scale.set(1.2, .9, .5); g.add(hole); }
  [[4.4, -7.4, 1.5], [6.2, -6.2, 1.0], [-1.8, -8.2, .9], [2.5, -9.8, 1.2]].forEach(([x, z, k]) => { const r = mk(new THREE.DodecahedronGeometry(k, 1), '#8a7a6a', { roughness: .95 }, x, k * .55, z); r.scale.set(1.3, .85, 1); r.rotation.y = rnd() * 6; g.add(r); });
  { const lg = C(.55, .62, 6, '#5a4630', 4, .55, -3.4, 14, { roughness: .95 }); lg.rotation.z = Math.PI / 2; lg.rotation.y = .3; g.add(lg); }
  for (let i = 0; i < 40; i++) { const x = (rnd() - .5) * 40, z = -4 - rnd() * 16; if (Math.abs(x) < 4 && z > -9) continue; const b = mk(new THREE.IcosahedronGeometry(.5 + rnd() * .5, 1), ['#6a7440', '#7a8048', '#5a6a38'][i % 3], { roughness: 1 }, x, .3, z); b.scale.y = .6; g.add(b); }
  // stack of cubes on the big rock (the prize)
  { const stackG = new THREE.Group(); stackG.position.set(4.4, 1.5, -7.4); const rows = [[-.28, 0], [.28, 0], [0, .27], [-.55, .02], [.55, .02], [-.26, .54], [.28, .54]]; rows.forEach(([x, y], i) => { const c = cube(L, .5, ['#5a4524', '#4e3c20', '#645030'][i % 3]); c.position.set(x * 1.2, .25 + y * 1.4, 0); c.rotation.y = (rnd() - .5) * .5; stackG.add(c); }); g.add(stackG); g.userData.stack = stackG; }
  // warm low sun key (long shadows) + cool fill
  { const sp = new THREE.SpotLight('#ffae6a', 230, 90, .8, .9, 2); sp.position.set(-18, 8, 12); sp.target.position.set(0, 1, -4); sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -.0004; g.add(sp, sp.target); }
  g.add(H.S.dust(40, [[-10, 0, -8], [10, 6, 6]], '#ffc890'));
  const w1 = wombat(L, '#6b5f55', '#7a6e62', 1.1); w1.position.set(.6, 0, -2.4); w1.rotation.y = .9; g.add(w1);
  const w2 = wombat(L, '#5e544c', '#6a6058', .85); w2.position.set(-6.5, 0, -4.2); w2.rotation.y = .5; g.add(w2);
  { const drops = []; for (let i = 0; i < 8; i++) { const c = cube(L, .34, ['#8a6a34', '#7a5c2c', '#98763c'][i % 3]); c.position.set(-1.3 - (i % 4) * .34, .13, -3.5 - Math.floor(i / 4) * .45); c.rotation.y = (rnd() - .5) * .8; c.visible = false; g.add(c); drops.push(c); } g.userData.drops = drops; }
  g.userData.cast = {}; g.userData.wom = w1; g.userData.wom2 = w2; g.userData.hide = [w1, w2].filter(() => false);
}

// ---------- 2: UNIVERSITY LAB ----------
export function lab(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C, Sp } = L;
  K.room(g, { w: 22, d: 24, h: 8, z0: -10, floor: K.rep(K.tile('#9aa6ac', '#8a969c', '#5c666c', 4), 8, 9), wall: K.rep(K.panel('#6f9a98'), 5, 2), trim: '#14504a', fr: .4, fm: 0, strips: false, ceil: '#8a9a9c' });
  // steel bench with the rig
  g.add(B(11, 1.2, 3.2, '#9aa4ac', 0, .6, -5.4, { roughness: .35, metalness: .6 })); g.add(B(11.4, .14, 3.5, '#c8d0d6', 0, 1.27, -5.4, { roughness: .25, metalness: .7 }));
  for (const x of [-5.2, 5.2]) g.add(B(.4, 1.2, 3.0, '#5c666e', x, .6, -5.4, { roughness: .5, metalness: .5 }));
  // intestine tube on the bench (curvy), balloon inside, pump + gauge
  const pts = [[-4.6, 1.9, -5.4], [-3, 2.05, -4.6], [-1.2, 1.95, -6.0], [.6, 2.05, -4.8], [2.4, 1.95, -6.0], [4.0, 2.05, -5.0]].map(p => new THREE.Vector3(...p));
  const curve = new THREE.CatmullRomCurve3(pts); const tube = mk(new THREE.TubeGeometry(curve, 80, .32, 16, false), '#d98a96', { roughness: .45 }); g.add(tube);
  const bal = mk(new THREE.SphereGeometry(1, 28, 20), '#7ad0ff', { roughness: .15, transparent: true, opacity: .55 }, .6, 2.05, -4.8); bal.scale.set(.5, .5, .5); g.add(bal);
  g.add(C(.18, .18, 2.0, '#cfd6dc', -5.5, 1.9, -4.8, 14, { roughness: .2, metalness: .8 })); g.children[g.children.length - 1].rotation.z = Math.PI / 2;
  { const gg = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, .18, 32), new THREE.MeshStandardMaterial({ color: '#f4f4f0', roughness: .3 })); gg.rotation.x = Math.PI / 2; gg.position.set(-3.6, 3.0, -6.6); g.add(gg); const nd = B(.05, .5, .04, '#c62a2a', -3.6, 3.12, -6.5); nd.userData.needle = 1; g.add(nd); g.userData.needle = nd; g.add(rod([-3.6, 1.35, -6.6], [-3.6, 2.4, -6.6], .09, '#5c666e', { roughness: .5, metalness: .6 })); }
  g.add(B(1.2, .8, .9, '#2a7a94', -5.2, 1.7, -6.4, { roughness: .4 }));
  // whiteboard with the cube drawing
  { const wb = K.sign('WHY CUBES?\n\u25A1 \u25A1 \u25A1', 6.2, 3.4, '#f6f8f8', '#1f6f66', false, 100); wb.position.set(0, 5.0, -9.8); g.add(wb); g.add(B(6.5, 3.7, .12, '#b8c0c4', 0, 5.0, -9.88, { roughness: .4, metalness: .6 })); }
  // shelves with jars, side cabinet, stool
  g.add(B(2.2, 5.0, 1.2, '#b8c2c8', -9.2, 2.5, -9.0, { roughness: .4, metalness: .4 })); for (let i = 0; i < 4; i++) { g.add(B(2.0, .06, 1.0, '#8a949a', -9.2, .9 + i * 1.1, -9.0)); for (let j = 0; j < 3; j++) g.add(C(.22, .22, .5, ['#d8a8b0', '#a8d0c8', '#e8d098'][(i + j) % 3], -9.8 + j * .6, 1.2 + i * 1.1, -9.0, 14, { roughness: .2, transparent: true, opacity: .8 })); }
  g.add(B(2.6, 1.5, 1.2, '#cdd5da', 8.6, .75, -9.0, { roughness: .4, metalness: .4 })); g.add(C(.6, .6, 1.4, '#2a7a94', 7.4, .7, -3.4, 18, { roughness: .6 }));
  for (const x of [-4.5, 4.5]) { const pl = new THREE.PointLight('#e8f6ff', 7, 18, 2); pl.position.set(x, 6, -4); g.add(pl); }
  g.add(H.S.dust(24, [[-8, 0, -9], [8, 7, 5]], '#e8f4ff'));
  const a = wk(K, { outfit: 'lab', suit: '#eef6ff', shirt: '#2a8a7a', tie: '#e8742a', glasses: true, hair: '#4a2a18', hairStyle: 'bun', skin: '#d6a77c', expr: 'think', scale: .95 }); a.position.set(-.9, 0, -2.4); a.rotation.y = .35; g.add(a);
  const b = wk(K, { outfit: 'lab', suit: '#f3efe2', shirt: '#6a7aa8', tie: '#2a7a6a', hair: '#9a9a9c', skin: '#f1d9b5', expr: 'deadpan', scale: 1.0 }); b.position.set(.9, 0, -2.2); b.rotation.y = -.35; g.add(b);
  g.userData.cast = { yang: a, hu: b }; g.userData.bal = bal;
}

// ---------- 3: GUT-MODEL CLASSROOM (stiff vs stretchy segments, cube squeezed out the end) ----------
export function gutRoom(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C, Sp } = L; L.RB = RBox;
  K.room(g, { w: 22, d: 24, h: 8, z0: -10, floor: K.rep(X.calm('#2a2e44', .02), 6, 6), wall: K.rep(X.calm('#1c2a4a', .02), 3, 2), trim: '#0e1830', fr: .3, fm: 0, strips: false, ceil: '#10182c' });
  // big banner label
  { const sg = K.sign('THE GUT MODEL', 6.4, 1.5, '#12203c', '#ffd070', false, 100); sg.position.set(-3.4, 6.4, -9.8); g.add(sg); }
  // plinth + long segmented tube along x
  g.add(B(14, .5, 3.4, '#2a2e3c', 0, .25, -6, { roughness: .4, metalness: .5 })); g.add(B(13.4, .2, 3.0, '#c8a24a', 0, .6, -6, { roughness: .3, metalness: .8 }));
  const seg = []; const N = 9; for (let i = 0; i < N; i++) { const stiff = i % 2 === 0, x0 = -6 + i * 1.5; const m = C(stiff ? .62 : .78, stiff ? .62 : .78, 1.45, stiff ? '#b0302a' : '#e8a0b0', x0 + .75, 2.6, -6, 28, { roughness: stiff ? .4 : .35 }); m.rotation.z = Math.PI / 2; g.add(m); seg.push(m); if (stiff) { for (const dx of [-.7, .7]) { const r = new THREE.Mesh(new THREE.TorusGeometry(.66, .07, 10, 28), new THREE.MeshStandardMaterial({ color: '#d8d8e0', metalness: .85, roughness: .25 })); r.rotation.y = Math.PI / 2; r.position.set(x0 + .75 + dx, 2.6, -6); g.add(r); } } }
  g.userData.segs = seg;
  // end nozzle with a square mouth + the cube emerging
  g.add(B(1.2, 1.7, 1.7, '#3a3e50', 7.8, 2.6, -6, { roughness: .4, metalness: .6 })); g.add(B(.3, 1.1, 1.1, '#0a0a10', 8.2, 2.6, -6));
  const cb = mk(new L.RB(.9, .9, .9), '#5a4524', { roughness: .9 }, 8.4, 2.6, -6); g.add(cb); g.userData.cube = cb;
  // labels with arrows
  { const s1 = K.sign('STIFF', 1.5, .7, '#b0302a', '#fff', false, 100); s1.position.set(-5.3, 4.6, -6); g.add(s1); const s2 = K.sign('STRETCHY', 2.4, .7, '#e8a0b0', '#3a1018', false, 100); s2.position.set(-3.0, 4.6, -6); g.add(s2); g.add(rod([-5.3, 4.25, -6], [-5.25, 3.35, -6], .04, '#fff', { roughness: .5 })); g.add(rod([-3.4, 4.25, -6], [-3.75, 3.5, -6], .04, '#fff', { roughness: .5 })); }
  // spotlights
  { const sp = new THREE.SpotLight('#ffe9c0', 360, 40, .7, .8, 2); sp.position.set(0, 12, 6); sp.target.position.set(0, 2.5, -6); sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -.0004; g.add(sp, sp.target); }
  { const pl = new THREE.PointLight('#8aa8ff', 10, 22, 2); pl.position.set(-6, 5, -2); g.add(pl); const p2 = new THREE.PointLight('#ffd8a0', 22, 14, 2); p2.position.set(10, 4.6, -3); g.add(p2); }
  g.add(H.S.dust(30, [[-8, 0, -9], [8, 7, 5]], '#cfdcff'));
  const t = wk(K, { outfit: 'lab', suit: '#f3efe2', shirt: '#6a7aa8', tie: '#2a7a6a', hair: '#9a9a9c', skin: '#f1d9b5', expr: 'proud', scale: 1.0 }); t.position.set(-2.3, 0, -1.6); t.rotation.y = .6; g.add(t);
  g.userData.cast = { teacher: t };
}

// ---------- 4: MOONLIT RIDGE (territory: round poop rolls away, cubes stay put) ----------
export function ridge(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C, Sp } = L; L.RB = RBox;
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(90, 60), new THREE.MeshStandardMaterial({ map: K.rep(X.calm('#58544e', .04), 8, 6), roughness: .95 })); gr.rotation.x = -Math.PI / 2; gr.position.set(0, -.02, -6); gr.receiveShadow = true; g.add(gr);
  // slope ramp (rotated slab) with a flat shelf on top
  const ramp = mk(new THREE.BoxGeometry(9, .5, 7), '#6a6660', { roughness: .95 }, 0, 1.4, -4.2); ramp.rotation.x = .38; g.add(ramp);
  g.add(mk(new THREE.BoxGeometry(9, 2.9, 3.6), '#6a6660', { roughness: .95 }, 0, 1.45, -9.3));
  [[-6.5, -6, 1.6], [6.2, -7, 1.9], [-3, -12, 2.2], [3.5, -13, 1.5]].forEach(([x, z, k]) => { const r = mk(new THREE.DodecahedronGeometry(k, 1), '#7a766e', { roughness: .95 }, x, k * .55, z); r.scale.set(1.2, .9, 1); r.rotation.y = rnd() * 6; g.add(r); });
  // moon
  { const mo = new THREE.Mesh(new THREE.CircleGeometry(3, 40), K.glow('#eef0ff', 1.1)); mo.position.set(8, 16, -48); g.add(mo); const hl = new THREE.Mesh(new THREE.CircleGeometry(6, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color('#8aa0ff'), transparent: true, opacity: .07, depthWrite: false, fog: false })); hl.position.set(8, 16, -48.4); g.add(hl); }
  // cube stack on the shelf (stays put)
  const stack = new THREE.Group(); stack.position.set(0, 2.9, -9.3); [[-.5, 0], [.5, 0], [0, .55], [-1.0, .02], [1.0, .02], [-.5, 1.1], [.5, 1.1]].forEach(([x, y], i) => { const c = cube(L, .8, ['#8a6a34', '#7a5c2c', '#98763c'][i % 3]); c.position.set(x * 1.25, .4 + y * 1.4, 0); c.rotation.y = (rnd() - .5) * .4; stack.add(c); }); g.add(stack);
  // round balls that roll down the ramp (animated)
  const balls = []; for (let i = 0; i < 6; i++) { const b = mk(new THREE.SphereGeometry(.34, 16, 12), '#8a6a34', { roughness: .85 }, -2.4 + i * .95, 2.9, -6.2); b.userData.x0 = -2.4 + i * .95; b.userData.y0 = 2.9; b.userData.z0 = -6.2; g.add(b); balls.push(b); } g.userData.balls = balls;
  // a few cubes sitting on the ramp that do NOT move
  for (let i = 0; i < 5; i++) { const c = cube(L, .55, '#8a6a34'); c.position.set(-3.6 + i * 1.8, 2.45, -5.4); c.rotation.set(.38, (rnd() - .5) * .8, 0); g.add(c); }
  { const sp = new THREE.SpotLight('#cdd8ff', 380, 70, .7, .9, 2); sp.position.set(10, 16, 8); sp.target.position.set(0, 1, -6); sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -.0004; g.add(sp, sp.target); }
  { const pl = new THREE.PointLight('#ffb070', 20, 18, 2); pl.position.set(-4, 4, 1); g.add(pl); }
  g.add(H.S.dust(30, [[-9, 0, -8], [9, 6, 5]], '#aac0ff'));
  const w = wombat(L, '#6b5f55', '#7a6e62', 1.0); w.position.set(-5.6, 0, -2.2); w.rotation.y = .9; g.add(w);
  g.userData.cast = {}; g.userData.wom = w;
}

// ---------- 5: AWARDS STAGE (Ig Nobel) ----------
export function stage(g, H) {
  const L = lib(H), { K, X, THREE, mk, lathe, rod, B, C, Sp } = L; L.RB = RBox;
  K.room(g, { w: 24, d: 24, h: 10, z0: -10, floor: K.rep(X.boards('#3a2616'), 4, 5), wall: K.rep(X.calm('#3a0e1c', .02), 3, 2), trim: '#1a0810', fr: .35, fm: 0, strips: false, ceil: '#120608' });
  // curtains
  for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) g.add(B(1.6, 9.4, .7, ['#6a1226', '#7a1830', '#5a0e20'][i % 3], sx * (9.6 - i * 1.2), 4.7, -9.2 + i * .12, { roughness: .95 }));
  { const bn = K.sign('IG NOBEL PRIZES', 11, 1.8, '#1a0810', '#ffd070', false, 100); bn.position.set(0, 7.6, -9.4); g.add(bn); g.add(B(11.6, 2.3, .2, '#c9a23a', 0, 7.6, -9.6, { roughness: .35, metalness: .8 })); }
  // podium + trophy (a gold cube on a pedestal, naturally)
  g.add(B(2.6, 2.4, 1.4, '#3a2418', 3.8, 1.2, -6.4, { roughness: .45 })); g.add(B(2.8, .16, 1.6, '#5a3a24', 3.8, 2.5, -6.4, { roughness: .4 }));
  { const ped = lathe([[0, 0], [.5, 0], [.4, .2], [.2, .5], [.3, .65], [0, .7]], '#c9a23a', { roughness: .3, metalness: .9 }, 0, 0, 0); const tg = new THREE.Group(); tg.add(ped); const tc = mk(new L.RB(.6, .6, .6), '#e8c050', { roughness: .22, metalness: .95 }, 0, 1.0, 0); tc.rotation.y = .5; tg.add(tc); tg.position.set(3.8, 2.6, -6.4); g.add(tg); g.userData.trophy = tg; }
  // audience silhouettes
  for (let r = 0; r < 3; r++) for (let i = 0; i < 12; i++) { const x = -10 + i * 1.8 + (r % 2) * .8, z = 9 - r * 1.8; const hd = mk(new THREE.SphereGeometry(.4, 12, 10), '#0a0508', { roughness: 1 }, x, 2.4, z); const bd = mk(new THREE.CapsuleGeometry(.5, .9, 4, 10), ['#14080c', '#0e0a14', '#100a0a'][i % 3], { roughness: 1 }, x, 1.4, z); g.add(hd, bd); }
  // spotlights
  { const sp = new THREE.SpotLight('#fff0cc', 560, 60, .55, .7, 2); sp.position.set(0, 14, 8); sp.target.position.set(1.5, 1.6, -5); sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -.0004; g.add(sp, sp.target); }
  for (const x of [-7, 7]) { const pl = new THREE.PointLight('#ff9a60', 10, 20, 2); pl.position.set(x, 6, -4); g.add(pl); }
  g.add(H.S.dust(70, [[-9, 0, -9], [9, 9, 6]], '#ffe0a0'));
  const a = wk(K, { outfit: 'lab', suit: '#eef6ff', shirt: '#2a8a7a', tie: '#e8742a', glasses: true, hair: '#4a2a18', hairStyle: 'bun', skin: '#d6a77c', expr: 'proud', scale: .95 }); a.position.set(2.3, 0, -4.4); a.rotation.y = -.5; g.add(a);
  const p = wk(K, { outfit: 'suit', suit: '#101018', stripe: '#101018', lapel: '#000', tie: '#8a1f2a', hair: '#e8e8ea', skin: '#e8c8a8', mustache: true, expr: 'smug', scale: 1.0 }); p.position.set(-.8, 0, -3.4); p.rotation.y = .4; g.add(p);
  g.userData.cast = { winner: a, host: p };
}
