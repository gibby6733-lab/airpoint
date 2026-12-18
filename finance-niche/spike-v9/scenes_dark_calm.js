// STYLE B dark comedy - NEW sets for "Why did rich Victorians pay extra to be buried with a doorbell?" (undertaker parlour, inventor workshop, graveyard cutaway, patent office, modern doorstep)
import { kit as kit0 } from './scenes_ram.js';
import { RBox } from './look.js';
const kit = (H) => { const K = kit0(H); const B0 = K.B; K.B = (w, h, d, ...r) => { const m = B0(w, h, d, ...r); if (Math.min(w, h, d) > .06) { m.geometry.dispose(); m.geometry = new RBox(w, h, d); } return m; }; return K; };
const put = (g, o) => (g.add(o), o);
let _s = 777; const rnd = () => (_s = (_s * 16807) % 2147483647) / 2147483647;
const phone = (K, w, h, txt, bg, fg, glowCol) => { const { THREE, B } = K, p = new THREE.Group(); p.add(B(w, h, .12 * w / 1.2, '#16181d', 0, 0, 0, { roughness: .3, metalness: .5 })); const sc = K.sign(txt, w * .88, h * .9, bg, fg, false, 100); sc.position.set(0, 0, .07 * w / 1.2); p.add(sc); p.add(B(w * .3, .05, .02, '#050505', 0, h * .43, .075 * w / 1.2)); return p; };

// ---- high-contrast procedural textures (fix for flat walls/floors) ----
const hexMul = (h, k) => { const n = parseInt(h.slice(1), 16); const f = (v) => Math.max(0, Math.min(255, v * k | 0)); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
const TX = (K) => ({
  calm: (base, amt = .05) => K.ctex(512, 512, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); const g2 = c.createLinearGradient(0, 0, 0, h); g2.addColorStop(0, 'rgba(255,255,255,.05)'); g2.addColorStop(1, 'rgba(0,0,0,.14)'); c.fillStyle = g2; c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,255,255'},${rnd() * amt})`; c.fillRect(rnd() * w, rnd() * h, 2, 2); } }),
  wood2: (base) => K.ctex(512, 512, (c, w, h) => { for (let i = 0; i < 6; i++) { const v = .88 + rnd() * .22; c.fillStyle = hexMul(base, v); c.fillRect(0, i * 85, w, 85); for (let k = 0; k < 22; k++) { c.strokeStyle = `rgba(20,10,4,${.05 + rnd() * .06})`; c.lineWidth = 1; c.beginPath(); const y = i * 85 + rnd() * 85; c.moveTo(0, y); c.bezierCurveTo(w * .3, y + rnd() * 6 - 3, w * .6, y + rnd() * 6 - 3, w, y + rnd() * 4 - 2); c.stroke(); } c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, i * 85, w, 2); c.fillRect((i * 211) % w, i * 85, 2, 85); } const g2 = c.createLinearGradient(0, 0, w, 0); g2.addColorStop(0, 'rgba(255,230,190,.05)'); g2.addColorStop(1, 'rgba(0,0,0,.08)'); c.fillStyle = g2; c.fillRect(0, 0, w, h); }),
  paper: (base, acc) => K.ctex(512, 512, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 64) { c.fillStyle = hexMul(acc, .8); c.fillRect(x, 0, 28, h); c.fillStyle = acc; c.fillRect(x + 28, 0, 4, h); } for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { c.fillStyle = hexMul(acc, 1.3); c.beginPath(); c.moveTo(x + 46, y + 14); c.lineTo(x + 56, y + 32); c.lineTo(x + 46, y + 50); c.lineTo(x + 36, y + 32); c.closePath(); c.fill(); } for (let i = 0; i < 4000; i++) { c.fillStyle = `rgba(0,0,0,${rnd() * .12})`; c.fillRect(rnd() * w, rnd() * h, 2, 2); } }),
  planks: (base) => K.ctex(512, 512, (c, w, h) => { for (let i = 0; i < 8; i++) { const v = .7 + rnd() * .6; c.fillStyle = hexMul(base, v); c.fillRect(0, i * 64, w, 64); for (let k = 0; k < 40; k++) { c.strokeStyle = `rgba(30,15,5,${.15 + rnd() * .2})`; c.lineWidth = 1 + rnd() * 2; c.beginPath(); const y = i * 64 + rnd() * 64; c.moveTo(0, y); c.bezierCurveTo(w * .3, y + rnd() * 10 - 5, w * .6, y + rnd() * 10 - 5, w, y + rnd() * 8 - 4); c.stroke(); } c.fillStyle = 'rgba(0,0,0,.65)'; c.fillRect(0, i * 64, w, 3); c.fillRect((i * 173) % w, i * 64, 3, 64); } }),
  brick: (base, mortar = '#cfc8b8') => K.ctex(512, 512, (c, w, h) => { c.fillStyle = mortar; c.fillRect(0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++) { const v = .75 + rnd() * .5; c.fillStyle = hexMul(base, v); c.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28); for (let k = 0; k < 14; k++) { c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(x * 64 + (y % 2) * 32 + 2 + rnd() * 58, y * 32 + 2 + rnd() * 26, 3, 2); } } }),
  subway: (base, grout = '#8a92a0') => K.ctex(512, 512, (c, w, h) => { c.fillStyle = grout; c.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { const v = .85 + rnd() * .22; c.fillStyle = hexMul(base, v); c.fillRect(x * 128 + (y % 2) * 64 + 3, y * 64 + 3, 122, 58); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x * 128 + (y % 2) * 64 + 3, y * 64 + 3, 122, 6); } }),
  checker: (a, b2, grout) => K.ctex(512, 512, (c, w, h) => { const n = 4, s = w / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { c.fillStyle = (x + y) % 2 ? a : b2; c.fillRect(x * s, y * s, s, s); for (let k = 0; k < 90; k++) { c.fillStyle = `rgba(0,0,0,${rnd() * .1})`; c.fillRect(x * s + rnd() * s, y * s + rnd() * s, 3, 3); } c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(x * s, y * s, s, 5); } c.fillStyle = grout; for (let i = 0; i <= n; i++) { c.fillRect(i * s - 2, 0, 4, h); c.fillRect(0, i * s - 2, w, 4); } }),
  sand: () => K.ctex(512, 512, (c, w, h) => { c.fillStyle = '#e8cd8e'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 14) { c.strokeStyle = `rgba(${150 + rnd() * 30 | 0},${110 + rnd() * 30 | 0},60,.55)`; c.lineWidth = 3; c.beginPath(); for (let x = 0; x <= w; x += 16) c.lineTo(x, y + Math.sin(x * .04 + y) * 5); c.stroke(); c.strokeStyle = 'rgba(255,245,210,.5)'; c.lineWidth = 2; c.beginPath(); for (let x = 0; x <= w; x += 16) c.lineTo(x, y + 7 + Math.sin(x * .04 + y) * 5); c.stroke(); } for (let i = 0; i < 700; i++) { const v = 150 + rnd() * 90 | 0; c.fillStyle = `rgb(${v},${v - 40},${v - 100})`; c.beginPath(); c.arc(rnd() * w, rnd() * h, 1 + rnd() * 3, 0, 7); c.fill(); } }),
  sea: () => K.ctex(512, 512, (c, w, h) => { const g2 = c.createLinearGradient(0, 0, 0, h); g2.addColorStop(0, '#1f7fc0'); g2.addColorStop(1, '#3ec0e8'); c.fillStyle = g2; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 22) { c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2 + rnd() * 3; c.beginPath(); const o = rnd() * 40; for (let x = 0; x <= w; x += 12) c.lineTo(x, y + Math.sin((x + o) * .05) * 6); c.stroke(); c.strokeStyle = 'rgba(10,60,120,.35)'; c.lineWidth = 3; c.beginPath(); for (let x = 0; x <= w; x += 12) c.lineTo(x, y + 11 + Math.sin((x + o) * .05) * 6); c.stroke(); } }),
  ceiling: () => K.ctex(256, 256, (c, w, h) => { c.fillStyle = '#d8dce2'; c.fillRect(0, 0, w, h); c.strokeStyle = '#8a92a0'; c.lineWidth = 3; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, h); c.moveTo(0, i * 64); c.lineTo(w, i * 64); c.stroke(); } for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(0,0,0,${rnd() * .15})`; c.fillRect(rnd() * w, rnd() * h, 2, 2); } }),
});
const wallDecor = (K, g, o) => { const { B } = K; for (let i = 0; i < o.n; i++) { const x = o.x0 + i * o.dx, w = .5 + rnd() * .9, h = .5 + rnd() * 1.1; const fr = B(w + .12, h + .12, .06, o.frame, x, o.y + rnd() * o.dy, o.z); g.add(fr); g.add(B(w, h, .08, o.cols[i % o.cols.length], x, fr.position.y, o.z + .02)); } };
const wk = (K, o) => K.makeChar({ noLegs: false, ...o });


const gold = '#c9a23a';
// ---------- 1: UNDERTAKER'S PARLOUR (gaslit, rich Victorians) ----------
export function parlour(g, H) {
  const K = kit(H), { THREE, B, C, Sp, std } = K, X = TX(K);
  K.room(g, { w: 20, d: 22, h: 8, z0: -10, floor: K.rep(X.wood2('#3a2216'), 4, 5), wall: K.rep(X.calm('#4a1424', .04), 3, 2), trim: '#1c0c10', fr: .6, fm: 0, strips: false, ceil: '#1c0c10' });
  for (let i = 0; i < 3; i++) { const x = -5.5 + i * 5.5; const cf = new THREE.Group(); cf.add(B(1.7, .9, 4.2, ['#3a2216', '#2a1810', '#4a2a1c'][i], 0, .45, 0)); cf.add(B(1.9, .12, 4.4, gold, 0, .93, 0, { metalness: .7 })); cf.add(B(1.2, .06, 3.6, ['#7a1a2a', '#1a2a5a', '#2a5a3a'][i], 0, .98, 0)); for (const sz of [-1.6, 1.6]) cf.add(B(.2, .2, .3, gold, 0, 1.05, sz, { metalness: .8 })); cf.position.set(x, .3, -6.6); cf.rotation.y = Math.PI / 2 * .0; g.add(cf); g.add(B(2.4, .3, 4.8, '#1c1210', x, .15, -6.6)); }
  { const bell = new THREE.Group(); bell.add(C(.5, .9, .9, gold, 0, .45, 0, 24, { metalness: .8, roughness: .3 })); bell.add(Sp(.14, gold, 0, 0, 0)); bell.position.set(-5.5, 2.6, -6.6); g.add(bell); g.add(C(.04, .04, 1.4, '#3a2a1a', -5.5, 3.4, -6.6, 8)); }
  { const sg = K.sign('FINE COFFINS\n& SAFETY BELLS', 6.6, 1.8, '#1c0c10', gold, true, 100); sg.position.set(0, 5.6, -9.6); g.add(sg); g.add(B(7.0, 2.1, .2, gold, 0, 5.6, -9.72, { metalness: .6 })); }
  for (const sx of [-1, 1]) { g.add(C(.12, .12, 3.4, '#2a1c14', sx * 8.6, 1.7, -3.4, 10)); g.add(Sp(.3, K.glow('#ffd070', 2.2), sx * 8.6, 3.6, -3.4)); }
  { const ch = new THREE.Group(); ch.add(C(.05, .05, 1.8, '#2a1c14', 0, 0, 0, 8)); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; ch.add(C(.05, .05, 1.2, gold, Math.cos(a) * 1.1, -.9, Math.sin(a) * 1.1, 6)); ch.add(Sp(.16, K.glow('#ffd070', 2.4), Math.cos(a) * 1.1, -1.55, Math.sin(a) * 1.1)); } ch.add(C(1.2, 1.2, .1, gold, 0, -.9, 0, 24, { metalness: .7 })); ch.position.set(0, 7.0, -4.5); g.add(ch); }
  g.add(B(3.2, 1.4, 1.2, '#2a1810', 7.8, .7, -8.8)); g.add(B(3.0, .1, 1.1, '#5a3a22', 7.8, 1.45, -8.8)); for (let i = 0; i < 5; i++) g.add(B(.5, .9, .14, ['#6a1a2a', '#1a2a4a', '#2a4a2a'][i % 3], 7.0 + i * .4, 1.95, -8.8));
  g.add(B(1.8, 3.4, 1.0, '#2a1810', -8.2, 1.7, -8.8)); g.add(B(1.5, .8, .06, '#14100e', -8.2, 2.9, -8.28)); g.add(C(.2, .2, .5, '#c0c4cc', -8.2, 3.9, -8.8, 16, { metalness: .6 })); { const sk = Sp(.35, '#e8e0d0', -8.2, 4.35, -8.8); g.add(sk); }
  { const rg = C(3.0, 3.0, .05, '#4a1226', 0, .04, -2.0, 40); g.add(rg); g.add(C(2.2, 2.2, .06, '#c9a23a', 0, .05, -2.0, 40)); }
  for (let i = 0; i < 5; i++) { g.add(B(.5, .3, .35, ['#e8e0d0', '#c9b898'][i % 2], -7 + i * 3.5, .15, 1.0 + (i % 2), { roughness: .9 })); g.add(Sp(.12, '#e8e0d0', -6.5 + i * 3.2, 1.2, -4.2)); }
  wallDecor(K, g, { n: 5, x0: -7.6, dx: 3.8, y: 3.4, dy: .6, z: -9.85, frame: gold, cols: ['#2a1810', '#1a1a2a', '#3a2a1a', '#2a1a2a', '#1a2a1a'] });
  { const p = K.poster('#e8e0d0', '#9a8a6a', 'RIP\nSALE'); p.position.set(-9.7, 3.4, -2); p.rotation.y = Math.PI / 2; g.add(p); }
  g.add(H.S.dust(40, [[-8, 0, -9], [8, 7, 5]], '#ffd9a0'));
  const ut = wk(K, { outfit: 'suit', suit: '#17171c', stripe: '#3a3a44', lapel: '#0e0e12', tie: '#c9a23a', hatType: 'bowler', hatColor: '#0e0e12', hair: '#c8c8d0', skin: '#e8e0d0', mustache: true, expr: 'deadpan', scale: 1.0 }); ut.position.set(2.6, 0, -3.0); ut.rotation.y = -.5; g.add(ut);
  const cl = wk(K, { outfit: 'suit', suit: '#6a2a8a', stripe: '#a070c8', lapel: '#4a1a62', tie: '#f2f2f2', hatType: 'bowler', hatColor: '#3a1a4a', hair: '#2a1c14', skin: '#f1d9b5', mustache: true, expr: 'scared', scale: .92 }); cl.position.set(-1.6, 0, -2.4); cl.rotation.y = .45; g.add(cl);
  g.userData.cast = { undertaker: ut, client: cl };
}

// ---------- 2: INVENTOR'S WORKSHOP ----------
export function workshop(g, H) {
  const K = kit(H), { THREE, B, C, Sp, std } = K, X = TX(K);
  K.room(g, { w: 22, d: 24, h: 8, z0: -10, floor: K.rep(X.wood2('#5a4028'), 4, 5), wall: K.rep(X.calm('#6a4a34', .05), 3, 2), trim: '#1c140c', fr: .6, fm: 0, strips: false, ceil: '#1c140c' });
  g.add(B(10, 1.2, 2.6, '#4a3220', -1, .6, -6.6)); g.add(B(10.4, .14, 2.8, '#8a5a34', -1, 1.27, -6.6));
  { const cf = new THREE.Group(); cf.add(B(1.3, .7, 3.6, '#3a2216', 0, .35, 0)); cf.add(B(1.1, .06, 3.3, '#7a1a2a', 0, .72, 0)); cf.position.set(-2.4, 1.34, -6.6); cf.rotation.y = Math.PI / 2; g.add(cf); }
  for (const x of [-3.5, -2.2, -.9]) { g.add(C(.03, .03, 1.8, '#d8cfa8', x, 2.2, -6.6, 6)); g.add(C(.3, .38, .45, gold, x, 1.1 + 1.5, -6.6, 20, { metalness: .8 })); }
  { const bl = K.sign('PLAN:\nBELL + ROPE\n+ LADDER', 3.0, 2.6, '#1a3a6a', '#e8f0ff', false, 100); bl.position.set(-6.6, 4.2, -9.66); g.add(bl); g.add(B(3.3, 2.9, .16, '#e8e0d0', -6.6, 4.2, -9.78)); }
  { const bl = K.sign('SAFETY\nCOFFIN No. 30', 3.0, 1.8, '#1a3a6a', '#e8f0ff', false, 100); bl.position.set(-2.6, 4.6, -9.66); g.add(bl); g.add(B(3.3, 2.1, .16, '#e8e0d0', -2.6, 4.6, -9.78)); }
  for (let i = 0; i < 9; i++) g.add(B(.7, .06, .9, '#e8e0d0', 3 + (i % 3) * .4, 1.4 + (i / 3 | 0) * .08, -6.5 + (i % 2) * .2));
  for (let i = 0; i < 6; i++) { const c2 = C(.3, .3, 1.0, '#6a4a2a', 6.5 + (i % 3) * .7, .5, -7.6 + (i / 3 | 0) * .8, 14); g.add(c2); }
  g.add(C(.55, .55, 1.6, '#6a6a72', 8.4, .8, -4.0, 20, { metalness: .7 })); g.add(C(.6, .6, .1, '#2a2a30', 8.4, 1.65, -4.0, 20)); g.add(B(.1, 1.4, .1, '#2a2a30', 8.4, 2.3, -4.0)); g.add(C(.35, .5, .5, gold, 8.4, 3.0, -4.0, 20, { metalness: .8 }));
  { const gr = new THREE.Group(); gr.add(C(1.0, 1.0, .25, '#8a8a92', 0, 0, 0, 24, { metalness: .7 })); gr.children[0].rotation.x = Math.PI / 2; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; gr.add(B(.22, .3, .25, '#8a8a92', Math.cos(a) * 1.1, Math.sin(a) * 1.1, 0, { metalness: .7 })); } gr.position.set(5.5, 3.2, -9.7); g.add(gr); }
  g.add(B(1.8, 4.2, .9, '#3a2a1a', -9.2, 2.1, -9.2)); for (let i = 0; i < 6; i++) g.add(B(1.5, .08, .7, '#6a4a2a', -9.2, .6 + i * .65, -9.2)); for (let i = 0; i < 9; i++) g.add(C(.2, .24, .4, ['#8a8a92', gold, '#6a4a2a'][i % 3], -9.6 + (i % 3) * .5, 1.0 + (i / 3 | 0) * .65, -8.9, 12));
  { const lp = C(.35, .5, .8, K.glow('#ffd070', 1.8), 4.2, 3.9, -6.6, 18); g.add(lp); g.add(C(.04, .04, 1.4, '#2a1c14', 4.2, 4.9, -6.6, 6)); }
  for (let i = 0; i < 7; i++) g.add(B(.5 + rnd() * .3, .04, .35, '#e8e0d0', -6 + rnd() * 12, .04, -1 + rnd() * 3, { roughness: .9 }));
  g.add(B(1.2, 1.2, 1.2, '#6a4a2a', 6.5, .6, -1.0)); g.add(B(.8, .8, .8, '#7a5a3a', 6.6, 1.6, -1.0));
  { const cl = H.S.clock(3, 40, .5); cl.position.set(2.5, 6.2, -9.3); g.add(cl); }
  g.add(H.S.dust(40, [[-9, 0, -9], [9, 7, 5]], '#ffd9a0'));
  const iv = wk(K, { outfit: 'lab', suit: '#d8cfa8', tie: '#6a4a2a', shirt: '#a89870', glasses: true, mustache: true, hair: '#b8b8c0', skin: '#e2bd92', expr: 'proud', scale: .95 }); iv.position.set(1.2, 0, -3.8); iv.rotation.y = -.25; g.add(iv);
  g.userData.cast = { inventor: iv };
}

// ---------- 3: GRAVEYARD CUTAWAY (coffin, tube, ladder, bell) ----------
export function graveyard(g, H) {
  const K = kit(H), { THREE, B, C, Sp, std } = K, X = TX(K);
  const dirt = H.ctex(256, 256, (c, w, h) => { c.fillStyle = '#4a2e1c'; c.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { const v = 40 + rnd() * 50 | 0; c.fillStyle = `rgba(${v + 20},${v - 4},${v - 22},.22)`; c.fillRect(rnd() * w, rnd() * h, 3 + rnd() * 5, 2 + rnd() * 4); } });
  const dm = new THREE.MeshStandardMaterial({ map: K.rep(dirt, 3, 1.6), roughness: 1 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(40, 6), dm); back.position.set(0, -3, -2); g.add(back);
    { const rb = new THREE.Mesh(new THREE.BoxGeometry(14, 6, 6), dm); rb.position.set(9.5, -3, 1); g.add(rb); const lb = new THREE.Mesh(new THREE.BoxGeometry(14, 6, 6), dm); lb.position.set(-9.5, -3, 1); g.add(lb); const fl = new THREE.Mesh(new THREE.BoxGeometry(6, 1.2, 6), dm); fl.position.set(0, -5.4, 1); g.add(fl); }
  const grass = new THREE.MeshStandardMaterial({ color: '#2a5a2a', roughness: 1 });
  for (const sx of [-1, 1]) { const gt = new THREE.Mesh(new THREE.BoxGeometry(14, .35, 6), grass); gt.position.set(sx * 9.5, .17, 1); g.add(gt); }
  const gnd = new THREE.Mesh(new THREE.PlaneGeometry(80, 40), grass); gnd.rotation.x = -Math.PI / 2; gnd.position.set(0, .01, -22); g.add(gnd);
  { const cof = new THREE.Group(); cof.add(B(3.6, .9, 1.5, '#3a2216', 0, 0, 0)); cof.add(B(3.8, .14, 1.7, gold, 0, .5, 0, { metalness: .7 })); cof.add(B(3.2, .08, 1.3, '#7a1a2a', 0, .56, 0)); cof.position.set(0, -4.4, 1); g.add(cof); }
  g.add(C(.35, .35, 4.2, '#8a8a92', 0, -2.1, 1.0, 16, { metalness: .6 })); for (let i = 0; i < 10; i++) { g.add(B(.5, .05, .06, '#5a3a22', 0, -4 + i * .38, 1.36)); } g.add(B(.05, 4.0, .06, '#5a3a22', -.22, -2.1, 1.36)); g.add(B(.05, 4.0, .06, '#5a3a22', .22, -2.1, 1.36));
  g.add(C(.03, .03, 3.4, '#e8dca8', .4, -2.4, 1.2, 6)); g.add(C(.02, .02, 1.0, '#e8dca8', .4, 1.6, 1.2, 6));
  { const bl = new THREE.Group(); bl.add(C(.45, .8, .8, gold, 0, 0, 0, 24, { metalness: .8, roughness: .3 })); bl.add(Sp(.12, '#6a4a22', 0, -.5, 0)); bl.position.set(0, 2.0, 1.2); g.add(bl); g.add(C(.05, .05, 1.6, '#3a2a1a', 0, 1.1, 1.2, 8)); g.userData.bell = bl; }
  { const cp = K.sign('RING IF ALIVE', 3.2, .7, '#1c0c10', gold, false, 100); cp.position.set(0, 3.4, 1.2); g.add(cp); }
  for (let i = 0; i < 8; i++) { const x = -15 + i * 4.4 + (i > 3 ? 3 : 0); if (Math.abs(x) < 4) continue; g.add(B(1.3, 1.9 + rnd() * .5, .3, '#8a8a92', x, .95, -4 - rnd() * 3, { roughness: .9 })); g.add(Sp(.65, '#8a8a92', x, 1.9 + rnd() * .2, -4)); }
  for (let i = 0; i < 5; i++) { const x = -13 + i * 6.5; g.add(C(.18, .18, 2.0, '#3a3a40', x, 1.0, -9 - rnd() * 4, 8)); g.add(B(1.0, .2, .2, '#3a3a40', x, 1.7, -9)); }
  { const mo = new THREE.Mesh(new THREE.CircleGeometry(2.2, 40), K.glow('#f4f0d0', 1.6)); mo.position.set(-8, 13, -34); g.add(mo); }
  for (let i = 0; i < 60; i++) g.add(Sp(.05, K.glow('#ffffff', 2), -30 + rnd() * 60, 8 + rnd() * 20, -36));
  { const fg = new THREE.Mesh(new THREE.PlaneGeometry(60, 5), new THREE.MeshBasicMaterial({ color: '#9ab0c8', transparent: true, opacity: .16, depthWrite: false })); fg.position.set(0, 2.2, -8); g.add(fg); }
  for (let i = 0; i < 6; i++) { g.add(B(.8, .08, .5, '#2a2a30', -7 + i * 2.8, .3, 3.5, { roughness: 1 })); g.add(Sp(.25, '#4a2e1c', -7 + i * 2.8, .15, 4.2)); }
  g.add(H.S.dust(25, [[-10, 0, -4], [10, 6, 6]], '#9ab0c8'));
  const sk = wk(K, { outfit: 'suit', suit: '#6a2a8a', stripe: '#a070c8', lapel: '#4a1a62', tie: '#f2f2f2', hatType: 'bowler', hatColor: '#3a1a4a', hair: '#2a1c14', skin: '#f1d9b5', mustache: true, expr: 'sad', scale: .8 }); sk.rotation.z = Math.PI / 2; sk.rotation.y = 0; sk.position.set(.7, -4.0, 1); g.add(sk);
  g.userData.cast = {};
}

// ---------- 4: PATENT OFFICE ----------
export function patentOffice(g, H) {
  const K = kit(H), { THREE, B, C, Sp, std } = K, X = TX(K);
  K.room(g, { w: 22, d: 24, h: 8, z0: -10, floor: K.rep(X.wood2('#5a4630'), 4, 5), wall: K.rep(X.calm('#2c4636', .04), 3, 2), trim: '#1c140c', fr: .55, fm: 0, strips: false, ceil: '#1c2a22' });
  { const sg = K.sign('PATENT OFFICE\nEST. 1790', 6, 1.6, '#1c140c', gold, true, 100); sg.position.set(0, 5.8, -9.6); g.add(sg); g.add(B(6.3, 1.9, .2, gold, 0, 5.8, -9.72, { metalness: .5 })); }
  for (let k = 0; k < 5; k++) { const x = -8.8 + k * 4.4; g.add(B(3.2, 4.6, 1.0, '#4a3220', x, 2.3, -9.0)); for (let r = 0; r < 6; r++) { g.add(B(2.9, .06, .9, '#2a1c10', x, .5 + r * .7, -9.0)); for (let i = 0; i < 6; i++) g.add(B(.38, .6, .7, ['#e8e0d0', '#c9b898', '#a8c0b0', '#d8b8a8'][(i + r + k) % 4], x - 1.2 + i * .48, .85 + r * .7, -8.95)); } if (k % 2 === 0) { const lb = K.sign('GERMANY\n30+ DESIGNS', 1.9, .5, '#e8e0d0', '#2a1c10', false, 100); lb.position.set(x, 4.9, -8.45); g.add(lb); } }
  g.add(B(9, 1.3, 2.4, '#4a3220', 0, .65, -5.2)); g.add(B(9.3, .14, 2.6, '#8a5a34', 0, 1.35, -5.2));
  for (let i = 0; i < 12; i++) g.add(B(.7 + rnd() * .4, .06 + (i % 4) * .05, .9, '#e8e0d0', -3.5 + (i % 6) * 1.3, 1.5 + (i / 6 | 0) * .08, -5.2 + (i % 2) * .3));
  g.add(B(.9, .5, .6, '#c4351f', 3.2, 1.7, -5.0)); g.add(C(.22, .22, .5, '#c4351f', 3.2, 2.15, -5.0, 14)); g.add(C(.35, .35, .05, '#14100e', 2.2, 1.45, -5.4, 20)); g.add(C(.18, .1, .5, '#14100e', 1.6, 1.7, -5.0, 12)); g.add(C(.03, .03, .8, '#e8e0d0', 1.6, 2.2, -5.0, 6));
  { const st = K.sign('PATENTED', 2.2, .8, '#c4351f', '#fff', true, 100); st.position.set(-3.0, 1.45, -4.6); st.rotation.x = -Math.PI / 2; g.add(st); }
  { const bd = K.sign('No. 81,437\nVESTER 1868\nCOFFIN + LADDER', 3.2, 2.4, '#1a3a6a', '#e8f0ff', false, 100); bd.position.set(7.8, 4.2, -9.66); g.add(bd); g.add(B(3.5, 2.7, .16, '#e8e0d0', 7.8, 4.2, -9.78)); }
  for (const x of [-9.2, 9.2]) { g.add(B(2.0, 2.4, 1.0, '#3a2a1a', x, 1.2, -4.4)); for (let i = 0; i < 6; i++) g.add(B(.4, .5, .1, '#e8e0d0', x - .6 + (i % 3) * .6, 2.6 + (i / 3 | 0) * .4, -4.4)); }
  { const cl = H.S.clock(3, 52, .5); cl.position.set(-6.2, 6.4, -9.3); g.add(cl); }
  for (const x of [-4.5, 4.5]) { g.add(C(.12, .12, 3.2, '#2a1c14', x, 1.6, -2.0, 10)); g.add(Sp(.28, K.glow('#ffd070', 2.2), x, 3.4, -2.0)); }
  for (let i = 0; i < 9; i++) g.add(B(.5, .04, .35, '#e8e0d0', -6 + rnd() * 12, .04, -1 + rnd() * 3, { roughness: .9 }));
  g.add(H.S.dust(40, [[-9, 0, -9], [9, 7, 5]], '#ffe6c8'));
  const pc = wk(K, { outfit: 'suit', suit: '#4a5a3a', stripe: '#8a9a6a', lapel: '#2a3a24', tie: '#7a3a2a', hair: '#3b2416', glasses: true, skin: '#e8c8a0', expr: 'deadpan', scale: .92 }); pc.position.set(.4, 0, -3.8); pc.rotation.y = .1; g.add(pc);
  g.userData.cast = { clerk: pc };
}

// ---------- 5: MODERN DOORSTEP AT NIGHT ----------
export function doorstep(g, H) {
  const K = kit(H), { THREE, B, C, Sp, std } = K, X = TX(K);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.MeshStandardMaterial({ map: K.rep(X.calm('#34343a', .05), 3, 2), roughness: .85 })); ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -2); g.add(ground);
  const wl = new THREE.Mesh(new THREE.PlaneGeometry(30, 10), new THREE.MeshStandardMaterial({ map: K.rep(X.brick('#5a5a6a', '#3a3a46'), 4, 1.6), roughness: .9 })); wl.position.set(0, 5, -7); g.add(wl);
  g.add(B(3.2, 5.2, .3, '#1a2a4a', 0, 2.6, -6.8)); g.add(B(2.8, 4.8, .12, '#2a4a8a', 0, 2.6, -6.62)); g.add(B(3.6, .35, .5, '#e8e8f0', 0, 5.3, -6.8)); g.add(B(3.6, .2, 1.6, '#8a8a92', 0, .1, -6.0));
  for (let i = 0; i < 3; i++) { g.add(B(2.2, .9, .08, '#1a2a4a', 0, 1.0 + i * 1.4, -6.55)); }
  g.add(C(.14, .14, .3, gold, 1.0, 2.6, -6.5, 16, { metalness: .8 })); g.add(B(.5, .7, .18, '#14141a', 2.2, 2.4, -6.7)); g.add(C(.14, .14, .08, K.glow('#7fe0ff', 2.4), 2.2, 2.5, -6.58, 16)).rotation; g.add(Sp(.07, K.glow('#ff3b30', 2.6), 2.2, 2.0, -6.58));
  { const bn = K.sign('🔔 PRESS', .8, .45, '#14141a', '#ffd070', true, 100); bn.position.set(2.2, 1.9, -6.58); g.add(bn); }
  { const wm = K.sign('WELCOME\n(PLEASE KNOCK)', 2.6, 1.1, '#6a4a2a', '#f4e8c8', false, 100); wm.rotation.x = -Math.PI / 2; wm.position.set(0, .22, -4.9); g.add(wm); }
  for (const sx of [-1, 1]) { g.add(B(.2, 3.8, .2, '#2a2a34', sx * 4.6, 1.9, -6.2)); g.add(B(.6, .6, .6, K.glow('#ffd9a0', 2), sx * 4.6, 4.1, -6.2)); }
  for (let i = 0; i < 4; i++) { g.add(C(.5, .38, .7, '#b5603a', -7.5 + i * .6, .35, -5.4, 14)); for (let k = 0; k < 6; k++) put(g, Sp(.28, '#2f9a5a', -7.5 + i * .6 + (rnd() - .5) * .5, 1.0 + rnd() * .5, -5.4 + (rnd() - .5) * .4)).scale.set(1, .5, .6); }
  for (let i = 0; i < 5; i++) g.add(B(.6, .5, .5, ['#c4a070', '#a88858'][i % 2], 6.6 + (i % 2) * .5, .25 + (i / 2 | 0) * .5, -5.0, { roughness: .95 }));
  g.add(B(.9, 1.0, .9, '#6a6a72', -5.6, .5, -5.8, { metalness: .5 }));
  { const mo = new THREE.Mesh(new THREE.CircleGeometry(1.6, 40), K.glow('#f4f0d0', 1.6)); mo.position.set(9, 12, -24); g.add(mo); }
  for (let i = 0; i < 40; i++) g.add(Sp(.05, K.glow('#ffffff', 2), -24 + rnd() * 48, 6 + rnd() * 16, -26));
  for (let i = 0; i < 6; i++) g.add(B(.7, .08, .5, '#2a2a30', -6 + i * 2.4, .05, -1 + rnd() * 3, { roughness: 1 }));
  g.add(H.S.dust(25, [[-8, 0, -5], [8, 5, 5]], '#aac0ff'));
  const mp = wk(K, { outfit: 'suit', suit: '#e0709a', stripe: '#f4a8c4', tie: '#e0709a', hair: '#2a1c14', skin: '#f1d9b5', expr: 'worry', scale: .9 }); mp.position.set(.2, 0, -2.6); mp.rotation.y = -.1; g.add(mp);
  g.userData.cast = { neighbor: mp };
}
