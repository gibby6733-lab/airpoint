// STYLE B dark comedy #3 - "Why did Victorian painters paint with mummies?"  NEW sets + NEW cast
// sets: painter's studio, pigment mill (crypt workshop), Pre-Raphaelite gallery, dusk garden, artists' colourman shop
import { lib, wk } from './scenes_dark.js';
import { RBox } from './look.js';
const put = (g, o) => (g.add(o), o);
let _s = 9091; const rnd = () => (_s = (_s * 16807) % 2147483647) / 2147483647;

// ---------- props ----------
const tube = (L, len = 1.3, r = .2, label = 'MUMMY\nBROWN', bg = '#3a1e10', fg = '#ffe2a8') => {
  const { THREE, mk, K } = L, g = new THREE.Group();
  const bd = mk(new THREE.CylinderGeometry(r, r, len, 20), '#b9b9c2', { roughness: .55, metalness: .3 }); g.add(bd);
  const sh = mk(new THREE.SphereGeometry(r * 1.02, 16, 10, 0, 6.283, 0, 1.2), '#2a2a30', { roughness: .4, metalness: .5 }, 0, len / 2 - .02, 0); sh.scale.y = .9; g.add(sh);
  g.add(mk(new THREE.BoxGeometry(r * 2.3, .08, .05), '#9a9aa4', { roughness: .4, metalness: .7 }, 0, -len / 2, 0));
  const lb0 = K.sign(label, r * 2.6, len * .62, bg, fg, false, 100); const lb = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.012, r * 1.012, len * .62, 24, 1, true, -.8, 1.6), lb0.material); lb.position.set(0, .02, 0); g.add(lb);
  return g;
};
const mummy = (L, s = 1, face = '#d4af37') => {
  const { THREE, mk } = L, g = new THREE.Group(), lin = { roughness: .95 };
  const body = mk(new THREE.CapsuleGeometry(.5, 2.0, 8, 20), '#a8987a', lin, 0, 0, 0); body.scale.set(1, 1, .8); g.add(body);
  // irregular criss-cross bandages: tilted flat rings of two tones, slightly proud of the body
  for (let i = 0; i < 16; i++) { const y = -1.15 + i * .15; const r = .5 * (1 - Math.pow(y / 1.9, 2) * .32) + .035; const t = mk(new THREE.TorusGeometry(r, .05, 6, 26), i % 3 === 0 ? '#6e6046' : (i % 2 ? '#8a7c5e' : '#bcae8e'), lin, 0, y, 0); t.rotation.x = Math.PI / 2 + (rnd() - .5) * .5; t.rotation.y = (rnd() - .5) * .4; t.scale.set(1, .8, 1); g.add(t); }
  // loose trailing cloth strips
  for (let i = 0; i < 4; i++) { const st = mk(new THREE.BoxGeometry(.09, .55 + rnd() * .3, .02), '#bcae8e', lin, (rnd() - .5) * .7, -.2 - rnd() * .5, .42); st.rotation.z = (rnd() - .5) * .5; st.rotation.x = -.15; g.add(st); }
  // head: bandaged skull, gold mask, kohl eyes, striped headdress flaps, beard
  const hd = mk(new THREE.SphereGeometry(.5, 22, 16), '#a8987a', lin, 0, 1.45, 0); hd.scale.set(.92, 1.05, .88); g.add(hd);
  const mask = mk(new THREE.SphereGeometry(.42, 20, 14, -1.2, 2.4, .3, 2.2), face, { roughness: .22, metalness: .92 }, 0, 1.45, .1); mask.scale.set(.9, 1.15, .8); g.add(mask);
  for (const sx of [-1, 1]) { g.add(mk(new THREE.SphereGeometry(.07, 10, 8), '#f4f0e0', { roughness: .3 }, sx * .16, 1.55, .4)); g.add(mk(new THREE.SphereGeometry(.035, 8, 8), '#101010', { roughness: .3 }, sx * .16, 1.55, .455)); const ko = mk(new THREE.BoxGeometry(.2, .035, .03), '#1a1a30', { roughness: .5 }, sx * .2, 1.55, .43); ko.rotation.z = sx * -.2; g.add(ko); const fl = mk(new THREE.BoxGeometry(.2, .75, .18), '#1a4a8a', { roughness: .5, metalness: .3 }, sx * .43, 1.1, .1); fl.rotation.z = sx * -.08; g.add(fl); for (let k = 0; k < 5; k++) g.add(mk(new THREE.BoxGeometry(.205, .05, .185), '#d4af37', { roughness: .3, metalness: .9 }, sx * .43 - sx * .008 * k, .85 + k * .13, .1)).rotation.z = sx * -.08; }
  g.add(mk(new THREE.BoxGeometry(.07, .3, .06), '#1a4a8a', { roughness: .4 }, 0, 1.0, .42)); g.add(mk(new THREE.BoxGeometry(.18, .05, .05), '#8a1f1f', { roughness: .5 }, 0, 1.3, .45));
  const nose = mk(new THREE.BoxGeometry(.06, .2, .08), face, { roughness: .25, metalness: .9 }, 0, 1.42, .45); g.add(nose);
  g.scale.setScalar(s); return g;
};
const paintingTex = (K, tone, robe, hair) => K.ctex(256, 320, (c, w, h) => {
  const g2 = c.createLinearGradient(0, 0, 0, h); g2.addColorStop(0, tone[0]); g2.addColorStop(1, tone[1]); c.fillStyle = g2; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) { c.fillStyle = `rgba(30,60,30,${.2 + rnd() * .25})`; c.beginPath(); c.ellipse(rnd() * w, h * (.1 + rnd() * .5), 26 + rnd() * 30, 14 + rnd() * 18, rnd(), 0, 7); c.fill(); }
  // flowing hair behind, robe with collar, then a modelled face
  c.fillStyle = hair; c.beginPath(); c.ellipse(w / 2, h * .4, w * .24, h * .27, 0, 0, 7); c.fill(); c.fillRect(w * .26, h * .4, w * .48, h * .42);
  c.fillStyle = robe; c.beginPath(); c.ellipse(w / 2, h * 1.0, w * .4, h * .32, 0, 0, 7); c.fill();
  c.fillStyle = '#e6c8a4'; c.fillRect(w * .44, h * .55, w * .12, h * .09);
  c.fillStyle = '#d8b48a'; c.beginPath(); c.moveTo(w * .36, h * .74); c.quadraticCurveTo(w / 2, h * .62, w * .64, h * .74); c.lineTo(w * .64, h * .8); c.lineTo(w * .36, h * .8); c.fill();
  c.fillStyle = '#f0d6b4'; c.beginPath(); c.ellipse(w / 2, h * .42, w * .13, h * .17, 0, 0, 7); c.fill();
  c.fillStyle = hair; c.beginPath(); c.ellipse(w / 2, h * .29, w * .14, h * .07, 0, Math.PI, 0); c.fill();
  c.fillStyle = 'rgba(200,110,90,.35)'; for (const sx of [-1, 1]) { c.beginPath(); c.ellipse(w / 2 + sx * w * .07, h * .46, w * .035, h * .025, 0, 0, 7); c.fill(); }
  for (const sx of [-1, 1]) { const ex = w / 2 + sx * w * .055, ey = h * .4; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(ex, ey, 6, 3.6, 0, 0, 7); c.fill(); c.fillStyle = '#3a5a3a'; c.beginPath(); c.arc(ex, ey, 2.6, 0, 7); c.fill(); c.fillStyle = '#000'; c.beginPath(); c.arc(ex, ey, 1.2, 0, 7); c.fill(); c.strokeStyle = '#4a2a14'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(ex - 8, ey - 7); c.quadraticCurveTo(ex, ey - 10, ex + 8, ey - 6); c.stroke(); }
  c.strokeStyle = '#b0846a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(w / 2, h * .41); c.lineTo(w / 2 - 2, h * .465); c.lineTo(w / 2 + 3, h * .47); c.stroke();
  c.fillStyle = '#b8483a'; c.beginPath(); c.ellipse(w / 2, h * .505, w * .035, h * .011, 0, 0, 7); c.fill();
  c.fillStyle = '#e8d098'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(w * (.3 + i * .08), h * .27 + Math.sin(i) * 6, 5, 0, 7); c.fill(); }
});

// ---------- 1: PAINTER'S STUDIO ----------
export function studio(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C, Sp, lathe } = L;
  K.room(g, { w: 22, d: 24, h: 8.4, z0: -10, floor: K.rep(X.boards('#6a4a30'), 4, 5), wall: K.rep(X.calm('#4f6a62', .03), 3, 2), trim: '#2a2018', fr: .4, fm: 0, strips: false, ceil: '#3a3a36' });
  // big north window (glowing, cool)
  { const wn = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 5.2), K.glow('#cfe2ff', .75)); wn.position.set(-4.8, 4.6, -9.88); g.add(wn); for (const x of [-4.8]) { g.add(B(6.9, .22, .2, '#2a2018', x, 7.25, -9.8)); g.add(B(6.9, .22, .2, '#2a2018', x, 1.95, -9.8)); g.add(B(.2, 5.4, .2, '#2a2018', x, 4.6, -9.8)); for (const s of [-1, 1]) g.add(B(.22, 5.4, .2, '#2a2018', x + s * 3.3, 4.6, -9.8)); g.add(B(6.9, .16, .2, '#2a2018', x, 4.6, -9.8)); } g.add(B(1.2, 5.6, .4, '#5a2a30', -8.6, 4.6, -9.6, { roughness: .95 })); g.add(B(1.2, 5.6, .4, '#5a2a30', -1.0, 4.6, -9.6, { roughness: .95 })); const pl = new THREE.PointLight('#cfe2ff', 26, 26, 2); pl.position.set(-4.8, 5, -6); g.add(pl); }
  // easel + canvas with a half-finished brown portrait
  { const ez = new THREE.Group(); for (const [x, z, r] of [[-.9, .3, -.12], [.9, .3, .12], [0, -.6, 0]]) { const l = C(.07, .07, 5.2, '#7a5430', x, 2.6, z, 8, { roughness: .6 }); l.rotation.z = r; ez.add(l); } ez.add(B(2.6, .12, .2, '#7a5430', 0, 1.3, .25)); const cv = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.1), new THREE.MeshStandardMaterial({ map: paintingTex(K, ['#8a6a44', '#3a2814'], '#4a2a14', '#3a1c0c'), roughness: .8 })); cv.position.set(0, 3.2, .36); ez.add(cv); ez.add(B(2.5, 3.2, .1, '#f0e8d4', 0, 3.2, .3, { roughness: .9 })); ez.position.set(3.8, 0, -6.4); ez.rotation.y = -.2; g.add(ez); }
  // table with palette, tubes, brushes, jar
  g.add(B(4.6, .16, 1.9, '#6a4a2c', -3.8, 2.3, -5.6, { roughness: .5 })); for (const [x, z] of [[-5.9, -6.4], [-1.7, -6.4], [-5.9, -4.8], [-1.7, -4.8]]) g.add(B(.22, 2.3, .22, '#4a3018', x, 1.15, z));
  { const pal = mk(new THREE.CylinderGeometry(1, 1, .06, 36), '#a87a4a', { roughness: .45 }, -3.2, 2.42, -5.4); pal.scale.set(1.3, 1, .85); g.add(pal); [['#c8442a', -3.9, -5.5], ['#e8c04a', -3.5, -5.8], ['#3a68a8', -3.0, -5.9], ['#4f8a4a', -2.6, -5.7], ['#5a3318', -2.3, -5.35]].forEach(([c, x, z]) => g.add(mk(new THREE.SphereGeometry(.15, 10, 8), c, { roughness: .35 }, x, 2.47, z))); const mm = mummy(L, .3); mm.rotation.z = Math.PI / 2; mm.rotation.y = .3; mm.position.set(-3.3, 2.62, -5.1); mm.visible = false; g.add(mm); g.userData.palMummy = mm; }
  { const t1 = tube(L, 1.5, .24); t1.rotation.set(0, -.2, 1.25); t1.position.set(-5.0, 2.66, -5.2); g.add(t1); g.userData.heroTube = t1; for (const [c, i] of [['#c8442a', 0], ['#3a68a8', 1], ['#4f8a4a', 2]]) { const tt = tube(L, .8, .12, '', c, c); tt.rotation.set(0, i * .3, 1.4); tt.position.set(-2.0 - i * .1, 2.46, -4.5 - i * .35); g.add(tt); } g.add(C(.3, .3, .8, '#9ab8c8', -5.4, 2.8, -6.2, 14, { roughness: .1, transparent: true, opacity: .6 })); for (let i = 0; i < 5; i++) { const br = rod([-5.4 + (i - 2) * .06, 3.1, -6.2], [-5.4 + (i - 2) * .16, 3.9, -6.2], .02, '#6a4a2a'); g.add(br); } }
  // leaning canvases, plaster bust, rug, stool, shelf with jars
  for (let i = 0; i < 4; i++) { const cv = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 2.3), new THREE.MeshStandardMaterial({ map: paintingTex(K, [['#7a6a4a', '#2a2418'], ['#5a6a5a', '#1c2a20'], ['#8a5a3a', '#2a1810'], ['#6a5a7a', '#1c1824']][i], ['#4a2a14', '#6a2a2a', '#2a3a5a', '#4a3a2a'][i], '#2a1608'), roughness: .8 })); cv.position.set(6.6 + i * .18, 1.4 + i * .06, -9.3 + i * .12); cv.rotation.set(-.1, -.15 + i * .05, 0); g.add(cv); }
  g.add(B(.9, 1.3, .9, '#d8d0c0', 8.8, .65, -6.2, { roughness: .7 })); g.add(mk(new THREE.SphereGeometry(.45, 16, 12), '#e8e0d0', { roughness: .6 }, 8.8, 1.7, -6.2));
  { const r1 = new THREE.Mesh(new THREE.CircleGeometry(4.2, 48), new THREE.MeshStandardMaterial({ color: '#7a3a2a', roughness: .95 })); r1.rotation.x = -Math.PI / 2; r1.scale.set(1, .7, 1); r1.position.set(0, .03, -2.2); r1.receiveShadow = true; g.add(r1); }
  g.add(C(.55, .5, 1.5, '#6a4a2a', 2.2, .75, -1.0, 16, { roughness: .6 }));
  { const sp = new THREE.SpotLight('#ffd9a0', 300, 50, .8, .9, 2); sp.position.set(4, 10, 8); sp.target.position.set(0, 2, -4); sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -.0004; g.add(sp, sp.target); }
  g.add(H.S.dust(30, [[-8, 0, -9], [8, 7, 5]], '#e8f0ff'));
  const a = wk(K, { outfit: 'suit', suit: '#6a4a2a', stripe: '#6a4a2a', lapel: '#4a3018', tie: '#c8a040', hair: '#2a1810', hairStyle: 'long', mustache: true, skin: '#e8c8a0', expr: 'happy', scale: 1.0 }); a.position.set(.2, 0, -2.6); a.rotation.y = .3; g.add(a);
  const b = wk(K, { outfit: 'suit', suit: '#3e2a58', stripe: '#3e2a58', lapel: '#2a1a40', tie: '#d8b040', hair: '#a8744a', glasses: true, skin: '#f1d9b5', expr: 'think', scale: .95 }); b.position.set(-1.6, 0, -2.2); b.rotation.y = -.35; g.add(b);
  g.userData.cast = { rossi: a, burne: b };
}

// ---------- 2: PIGMENT MILL (crypt workshop) ----------
export function mill(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C, Sp, lathe, vase } = L;
  K.room(g, { w: 24, d: 24, h: 9, z0: -10, floor: K.rep(K.tile('#7a6a50', '#6a5a42', '#3a3024', 4), 7, 8), wall: K.rep(X.brick('#7a6446', '#3c3226'), 5, 2), trim: '#2a2218', fr: .4, fm: 0, strips: false, ceil: '#2a2218' });
  // arches + columns
  for (const x of [-8, -3, 3, 8]) g.add(C(.7, .8, 8.4, '#8a7656', x, 4.2, -9.0, 16, { roughness: .9 }));
  for (const x of [-5.5, 0, 5.5]) { const ar = mk(new THREE.TorusGeometry(2.5, .35, 10, 32, Math.PI), '#8a7656', { roughness: .9 }, x, 6.6, -9.0); g.add(ar); }
  { const sg = K.sign('PIGMENT MILL\nBROWNS A SPECIALTY', 3.8, 1.4, '#2a1a10', '#e8c880', false, 100); sg.position.set(0, 7.2, -9.84); g.add(sg); }
  // sarcophagus on a trestle + wrapped mummies leaning on the wall
  { g.add(B(5.6, .3, 1.8, '#4a3420', -4.8, 1.55, -6.2, { roughness: .8 })); for (const x of [-7, -2.6]) g.add(B(.3, 1.6, 1.6, '#4a3420', x, .8, -6.2)); const sc = mummy(L, 1.15); sc.rotation.z = Math.PI / 2; sc.rotation.y = .2; sc.position.set(-4.8, 2.4, -6.2); g.add(sc); g.userData.sarc = sc; }
  for (let i = 0; i < 3; i++) { const m = mummy(L, 1.2, ['#d4af37', '#c9a23a', '#b8923a'][i]); m.position.set(-9.4 + i * 1.3, 2.6, -9.3); m.rotation.z = .12 + i * .04; g.add(m); }
  // grinding mill: round trough + upright stone wheel on an arm (turns)
  { const tr = mk(new THREE.CylinderGeometry(2.4, 2.6, .8, 36), '#6a6256', { roughness: .85 }, 3.6, .4, -5.0); g.add(tr); const fill = mk(new THREE.CylinderGeometry(2.1, 2.1, .5, 36), '#5a3a22', { roughness: 1 }, 3.6, .7, -5.0); g.add(fill); g.add(C(.2, .2, 3.6, '#2a2018', 3.6, 2.0, -5.0, 10, { roughness: .6, metalness: .6 })); const arm = new THREE.Group(); arm.position.set(3.6, 1.95, -5.0); const wh = mk(new THREE.CylinderGeometry(1.25, 1.25, .75, 36), '#8a8478', { roughness: .8 }); wh.rotation.z = Math.PI / 2; wh.position.set(1.5, .05, 0); arm.add(wh); arm.add(rod([0, .2, 0], [1.5, .2, 0], .09, '#2a2018', { roughness: .6, metalness: .6 })); g.add(arm); g.userData.arm = arm; }
  // pitch pot over embers, myrrh jars, powder piles, sacks
  { const pot = lathe([[0, 0], [.7, 0], [.9, .5], [.85, 1.0], [.7, 1.05], [.75, 1.0]], '#16100c', { roughness: .5, metalness: .6 }, 8.0, 1.0, -3.0); g.add(pot); g.add(mk(new THREE.CylinderGeometry(.78, .78, .06, 20), '#0a0806', { roughness: .15 }, 8.0, 1.95, -3.0)); for (let i = 0; i < 5; i++) g.add(mk(new THREE.DodecahedronGeometry(.18, 0), K.glow('#ff7a2a', 1.6), null, 7.5 + i * .25, .95, -3.0 + (i % 2) * .2)); g.add(B(2.2, .4, 1.6, '#3a3028', 8.0, .5, -3.0)); const pl = new THREE.PointLight('#ff8a40', 14, 12, 2); pl.position.set(7.6, 1.8, -2.4); g.add(pl); }
  for (let i = 0; i < 4; i++) { const j = vase(['#b87a2a', '#c48a38', '#a86a22', '#c48a38'][i], .6); j.position.set(-9.2 + i * .9, .0, -3.6 - (i % 2) * .5); g.add(j); }
  for (const [x, z, s] of [[-1.5, -7.6, 1.2], [.2, -7.2, .9], [6.8, -7.6, 1.1]]) { const p = mk(new THREE.SphereGeometry(s, 16, 10), '#5a3a22', { roughness: 1 }, x, 0, z); p.scale.y = .55; g.add(p); }
  for (const [x, z] of [[-2.4, -4.2], [-1.8, -3.8]]) { const sk = mk(new THREE.CapsuleGeometry(.5, .6, 6, 12), '#bfa878', { roughness: 1 }, x, .6, z); sk.scale.set(1, 1, .8); g.add(sk); }
  for (const x of [-7.5, 7.5]) { const lt = mk(new THREE.SphereGeometry(.2, 10, 8), K.glow('#ffd08a', 1.6), null, x, 5.2, -9.4); g.add(lt); const pl = new THREE.PointLight('#ffb36a', 12, 16, 2); pl.position.set(x, 5, -8.8); g.add(pl); }
  { const sp = new THREE.SpotLight('#ffcf90', 280, 50, .8, .9, 2); sp.position.set(-2, 11, 7); sp.target.position.set(0, 1.5, -5); sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -.0004; g.add(sp, sp.target); }
  g.add(H.S.dust(70, [[-9, 0, -9], [9, 8, 5]], '#e8c898'));
  const w = wk(K, { outfit: 'overalls', suit: '#6a6a52', hatType: 'flat', hatColor: '#3a3a30', hair: '#2a2018', mustache: true, skin: '#c89a6c', expr: 'grit', scale: 1.0 }); w.position.set(-.3, 0, -2.2); w.rotation.y = .5; g.add(w);
  g.userData.cast = { miller: w };
}

// ---------- 3: PRE-RAPHAELITE GALLERY ----------
export function gallery(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C, Sp, frame, chair } = L;
  K.room(g, { w: 24, d: 24, h: 9.4, z0: -10, floor: K.rep(X.boards('#3a2a1c'), 5, 6), wall: K.rep(X.calm('#2f4a44', .02), 3, 2), trim: '#1a2a26', fr: .35, fm: 0, strips: false, ceil: '#1c2622' });
  g.add(B(24, 1.2, .2, '#2a1c14', 0, .6, -9.9)); g.add(B(24, .3, .4, '#c9a23a', 0, 9.2, -9.8, { roughness: .3, metalness: .8 }));
  const pics = [['#8a6a44', '#3a2814', '#6a2a1a', '#7a3a1c'], ['#5a6a50', '#1c2a1c', '#3a5a6a', '#8a4a20'], ['#7a5a3a', '#2a1c10', '#5a2a3a', '#2a1608'], ['#6a6a4a', '#202a18', '#4a3a2a', '#6a3a1a'], ['#8a5a3a', '#3a2010', '#2a4a3a', '#5a2a10']];
  pics.forEach((p, i) => { const x = -8.4 + i * 4.2, f = frame(2.6, 3.4, paintingTex(K, [p[0], p[1]], p[2], p[3])); f.position.set(x, 5.0, -9.7); g.add(f); const pl = new THREE.SpotLight('#ffe0a8', 60, 14, .6, .8, 2); pl.position.set(x, 8.6, -6.4); pl.target.position.set(x, 4.6, -9.7); g.add(pl, pl.target); });
  { const sg = K.sign('BRITISH ARTISTS\nA BROWN STUDY', 6.8, 1.7, '#14201c', '#f0d890', false, 100); sg.position.set(0, 8.1, -9.5); g.add(sg); }
  // two upholstered benches, rope stanchions, potted palms
  for (const x of [-4.4, 4.6]) { g.add(B(3.6, .6, 1.2, '#7a2a2a', x, .5, -6.2, { roughness: .9 })); g.add(B(3.8, .18, 1.35, '#3a2418', x, .15, -6.2)); for (const sx of [-1.7, 1.7]) g.add(B(.2, .8, 1.2, '#3a2418', x + sx, .45, -6.2)); }
  for (const x of [-10, 10]) { g.add(C(.6, .5, 1.0, '#8a4a2a', x, .5, -7.5, 14, { roughness: .7 })); for (let i = 0; i < 6; i++) { const lf = mk(new THREE.SphereGeometry(.7, 10, 8), ['#3a6a3a', '#2f5a30'][i % 2], { roughness: .9 }, x + (rnd() - .5) * 1.6, 2.2 + rnd() * 1.6, -7.5 + (rnd() - .5)); lf.scale.set(1, .35, .5); lf.rotation.z = (rnd() - .5) * 1.5; g.add(lf); } }
  for (const x of [-9, 9]) { const pl = new THREE.PointLight('#ffd8a0', 14, 18, 2); pl.position.set(x, 6, -3); g.add(pl); }
  g.add(H.S.dust(30, [[-9, 0, -9], [9, 8, 5]], '#ffe8c0'));
  const lady = wk(K, { outfit: 'stew', suit: '#2a7a6a', hairStyle: 'long', hair: '#8a3a1c', skin: '#f4dcc0', expr: 'awe', scale: .95 }); lady.position.set(-.9, 0, -2.4); lady.rotation.y = .5; g.add(lady);
  const crit = wk(K, { outfit: 'suit', suit: '#7a3a22', stripe: '#a8643c', lapel: '#4a2210', tie: '#e8d8a8', hair: '#c8c8c0', mustache: true, glasses: true, skin: '#e2bd92', expr: 'smug', scale: 1.0 }); crit.position.set(1.0, 0, -2.2); crit.rotation.y = -.4; g.add(crit);
  g.userData.cast = { lady, crit };
}

// ---------- 4: DUSK GARDEN (the burial) ----------
export function garden(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C, Sp } = L;
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(90, 60), new THREE.MeshStandardMaterial({ map: K.rep(X.calm('#3a5a34', .06), 9, 6), roughness: 1 })); gr.rotation.x = -Math.PI / 2; gr.position.set(0, 0, -6); gr.receiveShadow = true; g.add(gr);
  // brick garden wall with coping + ivy, hedge, trees
  g.add(B(34, 6, .6, '#7a4a38', 0, 3, -13, { roughness: .95 })); g.add(B(34.4, .35, .9, '#a89a88', 0, 6.1, -13, { roughness: .9 }));
  for (let i = 0; i < 26; i++) { const iv = mk(new THREE.IcosahedronGeometry(.5 + rnd() * .5, 1), ['#2f5a30', '#3a6a38', '#264a2a'][i % 3], { roughness: 1 }, (rnd() - .5) * 30, 1 + rnd() * 4.8, -12.6); iv.scale.z = .5; g.add(iv); }
  for (let i = 0; i < 16; i++) { const h = mk(new THREE.IcosahedronGeometry(1.1, 1), ['#2a4a2a', '#34562e'][i % 2], { roughness: 1 }, -13 + i * 1.7, .9, -10.5); h.scale.set(1.2, .9, 1); g.add(h); }
  const tree = (x, z, h, k) => { const t = new THREE.Group(); t.add(C(.3 * k, .45 * k, h, '#4a3828', 0, h / 2, 0, 10, { roughness: .95 })); for (let i = 0; i < 5; i++) { const b = mk(new THREE.IcosahedronGeometry((1.2 + rnd() * .5) * k, 1), ['#2e5a32', '#2a4e2c', '#386438'][i % 3], { roughness: 1 }, (rnd() - .5) * 1.8 * k, h + (rnd() - .3) * 1.2 * k, (rnd() - .5) * 1.6 * k); b.scale.y = .75; t.add(b); } t.position.set(x, 0, z); g.add(t); };
  [[-9, -9, 6, 1.2], [10, -8, 7, 1.3], [-15, -12, 7, 1.3], [16, -12, 7.5, 1.3]].forEach(a => tree(...a));
  // flowerbeds
  for (let i = 0; i < 26; i++) { const x = -11 + i * .9 + (rnd() - .5), z = -8.2 - rnd() * .7; g.add(mk(new THREE.SphereGeometry(.2, 8, 6), ['#d8607a', '#e8c050', '#c070d0', '#f0f0e0'][i % 4], { roughness: .7 }, x, .6 + rnd() * .3, z)); g.add(rod([x, 0, z], [x, .6, z], .03, '#3a6a30')); }
  // freshly dug grave-like mound with the tube stuck in it like a headstone
  { const hole = mk(new THREE.CylinderGeometry(1.5, 1.5, .08, 24), '#2a1a0e', { roughness: 1 }, 1.4, .03, -5.6); hole.scale.set(1.1, 1, .8); g.add(hole); const mound = mk(new THREE.SphereGeometry(1, 20, 12), '#4a3220', { roughness: 1 }, 3.3, 0, -5.4); mound.scale.set(1.6, .5, 1.1); g.add(mound); const tb = tube(L, 2.0, .3); tb.position.set(3.0, .95, -5.0); tb.rotation.set(.12, -.2, .18); g.add(tb); g.userData.tb = tb; const cr = new THREE.Group(); cr.add(B(.1, 1.1, .1, '#cdbf9c', 0, .55, 0)); cr.add(B(.6, .1, .1, '#cdbf9c', 0, .85, 0)); cr.position.set(4.4, 0, -4.8); cr.rotation.z = .12; g.add(cr); const sh = new THREE.Group(); sh.add(C(.05, .05, 2.6, '#7a5430', 0, 1.3, 0, 8)); sh.add(B(.6, .08, .5, '#9a9aa4', 0, .06, .2, { roughness: .4, metalness: .7 })); sh.position.set(-.4, 0, -4.4); sh.rotation.z = -.35; g.add(sh); for (let i = 0; i < 6; i++) g.add(mk(new THREE.IcosahedronGeometry(.14, 0), '#3a2616', { roughness: 1 }, 1.9 + rnd() * 1.4, .08, -3.8 + rnd() * 1.2)); }
  // lantern + dusk light
  { g.add(rod([-3.5, 0, -3.5], [-3.5, 1.6, -3.5], .05, '#1a1a1e', { roughness: .5, metalness: .7 })); g.add(mk(new THREE.SphereGeometry(.28, 12, 10), K.glow('#ffd08a', 1.8), null, -3.5, 1.75, -3.5)); const pl = new THREE.PointLight('#ffb36a', 18, 16, 2); pl.position.set(-3.5, 1.9, -3.2); g.add(pl); }
  { const sp = new THREE.SpotLight('#a8c0e8', 240, 70, .75, .9, 2); sp.position.set(-8, 12, 10); sp.target.position.set(1, 1, -5); sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -.0004; g.add(sp, sp.target); }
  { const mo = new THREE.Mesh(new THREE.CircleGeometry(2.4, 40), K.glow('#fff4d8', 1.0)); mo.position.set(-12, 15, -50); g.add(mo); }
  g.add(H.S.dust(28, [[-9, 0, -8], [9, 6, 5]], '#cfe0ff'));
  const b = wk(K, { outfit: 'suit', suit: '#3e2a58', stripe: '#3e2a58', lapel: '#2a1a40', tie: '#d8b040', hair: '#a8744a', glasses: true, skin: '#f1d9b5', expr: 'worry', scale: .95 }); b.position.set(.6, 0, -2.6); b.rotation.y = .4; g.add(b);
  g.userData.cast = { burne: b };
}

// ---------- 5: ARTISTS' COLOURMAN SHOP, 1933 ----------
export function shop(g, H) {
  const L = lib(H), { K, X, THREE, mk, rod, B, C, Sp, vase } = L;
  K.room(g, { w: 22, d: 24, h: 8.6, z0: -10, floor: K.rep(K.tile('#8a7a5a', '#7a6a4a', '#3a3020', 4), 8, 8), wall: K.rep(X.calm('#7a6c3c', .03), 3, 2), trim: '#2a2010', fr: .4, fm: 0, strips: false, ceil: '#4a4030' });
  // wall of shelves full of paint tubes + jars
  for (let r = 0; r < 4; r++) { g.add(B(11.4, .12, 1.0, '#4a3018', -.3, 2.2 + r * 1.4, -9.4)); for (let i = 0; i < 17; i++) { const col = ['#c8442a', '#e8c04a', '#3a68a8', '#4f8a4a', '#8a3a8a', '#e8e0d0', '#d8782a'][(i + r * 3) % 7]; const t = tube(L, .8, .13, '', col, col); t.position.set(-5.6 + i * .66, 2.2 + r * 1.4 + .48, -9.4); t.rotation.z = (r % 2) * .0; g.add(t); } }
  { const sg = K.sign("ARTISTS' COLOURMAN", 7.4, 1.5, '#1a1208', '#f0d890', false, 100); sg.position.set(1, 7.8, -9.5); g.add(sg); g.add(B(7.8, 1.8, .14, '#c9a23a', 1, 7.8, -9.6, { roughness: .35, metalness: .8 })); }
  // counter + register + the special tube display
  g.add(B(9, 1.5, 1.7, '#4a2c18', 1.5, .75, -5.8, { roughness: .45 })); g.add(B(9.3, .18, 1.9, '#6a4428', 1.5, 1.58, -5.8, { roughness: .3 }));
  { const hs = tube(L, 1.5, .24); hs.rotation.set(0, -.2, 1.35); hs.position.set(2.2, 1.95, -5.4); g.add(hs); g.userData.heroTube = hs; g.add(mk(new THREE.CylinderGeometry(.6, .7, .1, 20), '#c9a23a', { roughness: .3, metalness: .8 }, 2.2, 1.7, -5.4)); const reg = B(1.2, .9, .9, '#2a2a30', -1.5, 2.1, -5.7, { roughness: .4, metalness: .6 }); g.add(reg); }
  // blackboard + calendar with the year
  { const bb = K.sign('NOW IN STOCK:\nMUMMY BROWN', 4.8, 2.6, '#1a2a22', '#f2f2e0', false, 100); bb.position.set(-8.4, 4.8, -9.2); g.add(bb); g.add(B(5.1, 2.9, .1, '#5a3a20', -8.4, 4.8, -9.3)); const cal = K.sign('1933', 2.6, 1.8, '#2a1c10', '#f4e8c0', false, 140); cal.position.set(8.0, 4.8, -9.2); g.add(cal); g.add(B(2.8, 2.0, .1, '#2a1c10', 8.0, 4.8, -9.28)); g.userData.cal = cal; }
  for (let i = 0; i < 3; i++) { const j = vase(['#a8c0d8', '#d8a8a8', '#b8d0a8'][i], .55); j.position.set(-1 + i * .9, 1.7, -5.9); g.add(j); }
  for (const x of [-4, 5.6]) { const pl = new THREE.PointLight('#ffcf90', 16, 16, 2); pl.position.set(x, 6.2, -4); g.add(pl); }
  g.add(B(.12, 1.4, 1.4, '#d8d0c0', -9.8, 4.8, -2));
  { const sp = new THREE.SpotLight('#ffe0a8', 360, 50, .75, .9, 2); sp.position.set(2, 10, 6); sp.target.position.set(1.5, 2, -6); sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -.0004; g.add(sp, sp.target); }
  g.add(H.S.dust(28, [[-8, 0, -9], [8, 7, 5]], '#ffe8b8'));
  const sk = wk(K, { outfit: 'suit', suit: '#5a6a3a', stripe: '#5a6a3a', lapel: '#3a4a24', tie: '#2a2a2a', hair: '#d8d8d4', glasses: true, skin: '#e2bd92', expr: 'smug', scale: .98 }); sk.position.set(2.0, 0, -3.0); sk.rotation.y = -.3; g.add(sk);
  g.userData.cast = { clerk: sk };
}
