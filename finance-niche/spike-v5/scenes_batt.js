// STYLE B — NEW sets for "Why is your phone battery dying faster every year?" (bedroom, battery lab, charging cafe, beach, repair shop)
import { kit } from './scenes_ram.js';
const put = (g, o) => (g.add(o), o);
let _s = 777; const rnd = () => (_s = (_s * 16807) % 2147483647) / 2147483647;
const phone = (K, w, h, txt, bg, fg, glowCol) => { const { THREE, B } = K, p = new THREE.Group(); p.add(B(w, h, .12 * w / 1.2, '#16181d', 0, 0, 0, { roughness: .3, metalness: .5 })); const sc = K.sign(txt, w * .88, h * .9, bg, fg, false, 100); sc.position.set(0, 0, .07 * w / 1.2); p.add(sc); p.add(B(w * .3, .05, .02, '#050505', 0, h * .43, .075 * w / 1.2)); return p; };

// ---- high-contrast procedural textures (fix for flat walls/floors) ----
const hexMul = (h, k) => { const n = parseInt(h.slice(1), 16); const f = (v) => Math.max(0, Math.min(255, v * k | 0)); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
const TX = (K) => ({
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

// ---------- 1: NIGHT BEDROOM (hook: 1%) ----------
export function bedroom(g, H) {
  const K = kit(H), { THREE, B, C, Sp, std } = K, X = TX(K);
  K.room(g, { w: 18, d: 22, h: 6.4, z0: -10, floor: K.rep(X.planks('#9a6a40'), 4, 5), wall: K.rep(X.paper('#4a5698', '#7a88d0'), 5, 2), trim: '#2a2f55', fr: .5, strips: false, ceil: '#2c3160' });
  // bed
  g.add(B(5.4, .5, 7.2, '#5a3a22', -4.5, .45, -6.2)); g.add(B(5.1, .45, 6.9, '#e8e8f0', -4.5, .95, -6.2)); g.add(B(5.2, .3, 4.4, '#d2506a', -4.5, 1.2, -4.9)); g.add(B(5.4, 2.2, .3, '#5a3a22', -4.5, 1.5, -9.7));
  for (const x of [-5.7, -3.3]) g.add(B(1.7, .35, 1.1, '#fffbe8', x, 1.3, -9.0));
  g.add(Sp(.55, '#f2b81c', -3.0, 1.35, -7.2)); g.add(Sp(.4, '#e0262c', -6.2, 1.4, -6.5));
  // nightstand + lamp + clock + charger
  g.add(B(1.6, 1.4, 1.2, '#6a4528', -.4, .7, -9.1)); g.add(B(1.5, .06, 1.1, '#8a5a34', -.4, 1.43, -9.1)); g.add(C(.08, .1, .8, '#c9a23a', -.7, 1.85, -9.1, 10)); g.add(C(.35, .55, .6, K.glow('#ffc878', 1.6), -.7, 2.5, -9.1, 20));
  put(g, K.sign('3:07', 1.0, .5, '#111', '#ff4a3a', false, 120)).position.set(.0, 1.7, -8.55); g.add(B(1.05, .55, .3, '#222', .0, 1.72, -8.7));
  g.add(B(.5, .35, .3, '#e8e8ee', .5, 1.6, -9.1)); g.add(B(.05, .05, 2.6, '#e8e8ee', .5, .9, -8.3)); g.add(B(.45, .6, .08, '#e8e8ee', 2.4, 1.0, -9.9)); g.add(B(.05, .05, 1.7, '#e8e8ee', 2.3, .15, -9.0));
  // window with moon
  { const wn = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.0), new THREE.MeshBasicMaterial({ map: H.ctex(256, 220, (c, w, h) => { const gg = c.createLinearGradient(0, 0, 0, h); gg.addColorStop(0, '#0a1030'); gg.addColorStop(1, '#2a3c80'); c.fillStyle = gg; c.fillRect(0, 0, w, h); c.fillStyle = '#fff6c8'; c.beginPath(); c.arc(70, 60, 24, 0, 7); c.fill(); for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(rnd() * w, rnd() * h * .7, 2, 2); } c.fillStyle = '#12183a'; for (let i = 0; i < 9; i++) c.fillRect(i * 30, h - 30 - rnd() * 60, 24, 100); }) })); wn.position.set(4.2, 3.6, -9.85); g.add(wn); g.add(B(3.9, .15, .2, '#e8e8ee', 4.2, 5.15, -9.8)); g.add(B(3.9, .15, .2, '#e8e8ee', 4.2, 2.05, -9.8)); g.add(B(.15, 3.2, .2, '#e8e8ee', 4.2, 3.6, -9.8)); }
  // rug, posters, shelf, plant, desk, laundry, shoes, string lights
  { const rg = C(2.6, 2.6, .05, '#c4552f', 1.4, .03, -1.5, 40); g.add(rg); g.add(C(1.9, 1.9, .06, '#f0d8a0', 1.4, .04, -1.5, 40)); }
  for (const [x, c1, c2, t] of [[-8.9, '#e0262c', '#2a2f55', 'LOW\nBATT'], [-8.9, '#2a8a4a', '#8ec0f0', 'CHARGE\nME']]) { const p = K.poster(c1, c2, t); p.position.set(x, x === -8.9 && t.startsWith('CHARGE') ? 4.0 : 3.0, t.startsWith('CHARGE') ? -6 : -3.5); p.rotation.y = Math.PI / 2; g.add(p); }
  g.add(B(.4, 3.2, 2.6, '#6a4528', 8.6, 1.6, -4)); for (let t = 0; t < 4; t++) for (let i = 0; i < 6; i++) g.add(B(.3, .5 + rnd() * .2, .25, ['#c4351f', '#1f5fa8', '#f0b81c', '#2f9a5a', '#7a3a9a'][(i + t) % 5], 8.3, .45 + t * .8, -5 + i * .4));
  g.add(C(.35, .28, .6, '#b5603a', 7.0, .3, -8.6, 14)); for (let i = 0; i < 7; i++) put(g, Sp(.28, '#2f9a5a', 7.0 + (rnd() - .5) * .6, 1.0 + rnd() * .7, -8.6 + (rnd() - .5) * .5)).scale.set(1, .5, .6);
  g.add(B(2.4, .12, 1.2, '#8a5a34', 3.2, 1.7, -5.5)); for (const sx of [-1, 1]) g.add(B(.12, 1.7, 1.0, '#6a4528', 3.2 + sx * 1.1, .85, -5.5)); g.add(B(1.2, .06, .8, '#c9ccd2', 3.2, 1.76, -5.5, { metalness: .6 })); g.add(B(1.2, .75, .05, '#9fd0ff', 3.2, 2.15, -5.85, { emissive: '#5aa0e8', emissiveIntensity: .6 }));
  for (let i = 0; i < 6; i++) g.add(B(.7, .12, .5, ['#e0262c', '#2a6fb5', '#f0b81c'][i % 3], 5.5 + rnd() * .5, .08 + i * .13, -1.0, { roughness: .8 }));
  for (const [x, z] of [[-1.2, -1.0], [-1.0, -.6]]) { g.add(B(.45, .2, .9, '#e8e8ee', x, .1, z)); g.add(B(.45, .08, .9, '#2a6fb5', x, .02, z)); }
  for (let i = 0; i < 18; i++) g.add(Sp(.07, K.glow(['#ffd070', '#ff7ab0', '#7ad0ff'][i % 3], 2.2), -8.5 + i * .95, 5.7 + Math.sin(i) * .15, -9.8));
  wallDecor(K, g, { n: 5, x0: -7.5, dx: 1.5, y: 3.6, dy: .9, z: -9.85, frame: '#e8e8f0', cols: ['#e0709a', '#f0b81c', '#4ab0ff', '#2f9a5a', '#c4351f'] });
  // hero prop: giant phone showing 1%
  const ph = phone(K, 1.6, 3.0, '1%\n🪫', '#1a0e10', '#ff3b30'); ph.position.set(2.0, 1.55, -2.4); ph.rotation.y = -.35; g.add(ph); g.add(B(.2, .02, 1.6, '#e8e8ee', 2.7, .02, -.8));
  g.add(H.S.dust(80, [[-8, 0, -9], [8, 6, 4]], '#bcc8ff'));
  const sl = wk(K, { outfit: 'suit', suit: '#e0709a', stripe: '#f4a8c4', tie: '#e0709a', hair: '#2a1c14', expr: 'sad', scale: .9, hatType: undefined }); sl.position.set(0, 0, -2.2); sl.rotation.y = .2; g.add(sl);
  g.userData.cast = { sleepy: sl };
}

// ---------- 2: BATTERY CUTAWAY LAB ----------
export function cellLab(g, H) {
  const K = kit(H), { THREE, B, C, Sp, std } = K, X = TX(K);
  g.add(B(16, .3, 16, new THREE.MeshStandardMaterial({ map: K.rep(X.planks('#9a6a40'), 4, 4), roughness: .5 }), 0, -.15, 4));
  const mt = new THREE.Mesh(new THREE.PlaneGeometry(10, 6), new THREE.MeshStandardMaterial({ map: K.mat('#26405e'), roughness: .8 })); mt.rotation.x = -Math.PI / 2; mt.position.set(0, .012, .5); mt.receiveShadow = true; g.add(mt);
  // big cutaway cell: shell (open, 300deg), spiral roll (concentric tubes), electrolyte ions
  const cell = new THREE.Group(); const R = 1.35, Hh = 3.0;
  cell.add(new THREE.Mesh(new THREE.CylinderGeometry(R, R, Hh, 56, 1, true, Math.PI * .775, Math.PI * 1.45), new THREE.MeshStandardMaterial({ map: K.ctex(512, 256, (c, w, h) => { c.fillStyle = '#9aa3b0'; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '40,50,70'},${rnd() * .18})`; c.fillRect(0, rnd() * h, w, 1 + rnd() * 2); } c.fillStyle = '#1f5fa8'; c.fillRect(0, 70, w, 120); c.fillStyle = '#fff'; c.font = '900 64px Arial Black, Impact, sans-serif'; c.fillText('Li-ion 3.7V', 20, 150); c.fillStyle = '#f0b81c'; c.fillRect(0, 70, w, 8); c.fillRect(0, 182, w, 8); for (let i = 0; i < 12; i++) { c.fillStyle = '#fff'; c.fillRect(380 + i * 10, 90, 4, 70); } }), metalness: .7, roughness: .35, side: THREE.DoubleSide })));
  for (let i = 0; i < 9; i++) { const r = .22 + i * .115; const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, Hh - .1, 48, 1, true), new THREE.MeshStandardMaterial({ map: K.rep(K.ctex(128, 128, (c, w, h) => { c.fillStyle = i % 3 === 0 ? '#c9ccd2' : i % 3 === 1 ? '#3a3f4c' : '#c47a2a'; c.fillRect(0, 0, w, h); for (let k = 0; k < 18; k++) { c.fillStyle = `rgba(0,0,0,${.15 + rnd() * .2})`; c.fillRect(0, k * 7, w, 2); } for (let k = 0; k < 6; k++) { c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(k * 22, 0, 3, h); } }), 6, 2), metalness: .6, roughness: .4, side: THREE.DoubleSide })); cell.add(m); }
  cell.add(C(R, R, .1, '#c9ccd2', 0, -Hh / 2, 0, 56, { metalness: .9 })); cell.add(C(.35, .35, .12, '#d8b43a', 0, Hh / 2 + .06, 0, 30, { metalness: .9 })); cell.add(C(R, R, .12, '#c9302c', 0, Hh / 2 - .1, 0, 56));
  put(cell, K.sign('+', .6, .6, '#c9302c', '#fff', false, 100)).position.set(0, Hh / 2 + .2, .6);
  for (let i = 0; i < 46; i++) { const a = rnd() * 6.28, r = rnd() * (R - .2); cell.add(Sp(.06, K.glow(i % 2 ? '#7fe0ff' : '#ffd070', 2.4), Math.cos(a) * r, (rnd() - .5) * (Hh - .3), Math.sin(a) * r)); }
  cell.rotation.z = Math.PI / 2; cell.position.set(0, R + .03, .4); g.add(cell);
  // second cell lying + 3 small cells, gauge board, thermometer, multimeter
  { const c2 = C(.6, .6, 2.2, '#8f98a6', -3.8, .62, 2.2, 32, { metalness: .85, roughness: .3 }); c2.rotation.z = Math.PI / 2; c2.rotation.y = .4; g.add(c2); for (let i = 0; i < 3; i++) g.add(C(.32, .32, 1.2, ['#2a6fb5', '#c9302c', '#2f9a5a'][i], 3.6 + i * .8, .6, 2.6, 24)); }
  const gauge = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.7), new THREE.MeshBasicMaterial({ map: K.ctex(512, 190, (c, w, h) => { c.fillStyle = '#0f1a2a'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(127,224,160,.28)'; c.lineWidth = 1; for (let x = 0; x < w; x += 32) { c.beginPath(); c.moveTo(x, 50); c.lineTo(x, h); c.stroke(); } for (let y = 50; y < h; y += 28) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } for (let i = 0; i < 12; i++) { const bh = (h - 56) * (1 - i * .018); c.fillStyle = i < 4 ? '#3ad07a' : i < 8 ? '#e8c03a' : '#e0702a'; c.fillRect(14 + i * 40, h - bh, 30, bh); } c.fillStyle = '#7fe0a0'; c.font = '900 40px Arial Black, Impact, sans-serif'; c.fillText('CAPACITY 100% → 80%', 14, 40); }) })); gauge.position.set(-.3, .9, -2.5); gauge.rotation.x = -.85; g.add(gauge); { const fr = B(4.9, 2.0, .12, '#1c2a40', -.3, .8, -2.78); fr.rotation.x = -.85; g.add(fr); } for (const x of [-2.4, 1.8]) g.add(B(.12, .7, .12, '#6a7280', x, .35, -2.8, { metalness: .7 }));
  g.add(B(1.8, 1.2, .9, '#e0b81c', 4.8, .6, -.6)); g.add(B(1.2, .5, .04, K.glow('#bfe8c8', .8), 4.8, .85, -.13)); g.add(C(.18, .18, .1, '#c9302c', 4.2, .5, -.12, 16)).rotation.x = Math.PI / 2;
  for (const [x, z, c] of [[-5.5, 0, '#e0262c'], [-5.1, .3, '#222']]) g.add(B(.08, .04, 2.2, c, x, .03, z));
  { const pcb = B(1.8, .1, 1.2, '#1f7a4a', -2.6, .06, 3.6); g.add(pcb); for (let i = 0; i < 9; i++) g.add(B(.2, .06, .2, '#14141a', -3.3 + (i % 5) * .35, .14, 3.3 + Math.floor(i / 5) * .35)); }
  for (let i = 0; i < 6; i++) g.add(Sp(.05, '#c9ccd2', 1 + rnd() * 1.5, .06, 3 + rnd(), { metalness: .9 }));
  g.add(B(.9, .12, .6, '#f7e25b', 2.4, .06, 3.2)); { const sd = C(.07, .07, 1.5, '#e0262c', 1.5, .1, 4.0, 10); sd.rotation.z = Math.PI / 2; g.add(sd); }
  const wl = new THREE.Mesh(new THREE.PlaneGeometry(26, 12), new THREE.MeshStandardMaterial({ map: K.rep(X.subway('#e8edf2'), 6, 3), roughness: .9 })); wl.position.set(0, 5, -7); g.add(wl);
  for (let t = 0; t < 4; t++) { g.add(B(12, .08, .6, '#6a7280', 2, 1.0 + t * 1.5, -6.6, { metalness: .5 })); for (let i = 0; i < 16; i++) g.add(B(.4 + rnd() * .5, .5 + rnd() * .5, .45, ['#2a6fb5', '#e0262c', '#f0b81c', '#2f9a5a', '#e8e8ee'][i % 5], -3.8 + i * .75, 1.3 + t * 1.5, -6.6)); }
  g.add(H.S.dust(80, [[-5, 0, -3], [5, 4, 3]], '#ffffff'));
  g.userData.cast = {};
}

// ---------- 3: CHARGING CAFE (cycle counter) ----------
export function chargeCafe(g, H) {
  const K = kit(H), { THREE, B, C, Sp, std } = K, X = TX(K);
  K.room(g, { w: 22, d: 24, h: 7, z0: -10, floor: K.rep(X.checker('#5a4a78', '#352a48', '#150f20'), 5, 6), wall: K.rep(X.brick('#8a4a9a', '#3a2450'), 5, 2), trim: '#1c1228', fr: .3, fm: .2, stripCol: '#ffd9a8', ceil: '#1c1228' });
  const board = K.sign('FULL CYCLES\n500', 7, 2.4, '#0b1220', '#ffd070', true, 100); board.position.set(0, 4.6, -9.6); g.add(board); g.add(B(7.3, 2.7, .2, '#2a2f3a', 0, 4.6, -9.72));
  { const b2 = K.sign('BATTERY\n80%', 3.2, 2.0, '#12301f', '#7fe0a0', true, 100); b2.position.set(-6.5, 4.4, -9.6); g.add(b2); const b3 = K.sign('HEAT ▲\nAGE ▲', 3.2, 2.0, '#3a1214', '#ff8a5a', true, 100); b3.position.set(6.5, 4.4, -9.6); g.add(b3); }
  // long charging table with phones
  g.add(B(14, .18, 2.2, new THREE.MeshStandardMaterial({ map: K.rep(K.wood('#b98a5a'), 4, 1), roughness: .5 }), 0, 1.15, -6.2)); for (const x of [-6.4, -2, 2, 6.4]) g.add(B(.3, 1.1, 1.8, '#3a3f4c', x, .55, -6.2));
  const pcts = ['3%', '12%', '40%', '88%', '100%', '67%', '25%', '95%'];
  for (let i = 0; i < 8; i++) { const x = -5.6 + i * 1.6; const p = phone(K, .6, 1.1, pcts[i], '#10151f', i % 2 ? '#7fe0a0' : '#ffd070'); p.rotation.x = -Math.PI / 2; p.position.set(x, 1.27, -6.1); g.add(p); g.add(C(.34, .34, .04, '#e8e8ee', x, 1.25, -6.1, 24)); g.add(B(.03, .03, 1.2, '#e8e8ee', x, 1.24, -5.4)); }
  for (const x of [-6, -1, 4.5]) { g.add(C(.18, .15, .3, '#e8e8f0', x + .8, 1.34, -6.9, 14)); g.add(C(.16, .16, .02, '#5a3a22', x + .8, 1.5, -6.9, 14)); }
  // power strips, stools, plants, counter, menu, clock
  for (let i = 0; i < 4; i++) { g.add(C(.45, .4, .08, '#e0262c', -5.5 + i * 3.7, .75, -4.7, 18)); g.add(C(.07, .07, .75, '#c9ccd2', -5.5 + i * 3.7, .38, -4.7, 8)); g.add(C(.3, .35, .05, '#e0262c', -5.5 + i * 3.7, .02, -4.7, 18)); }
  g.add(B(5, 1.3, 1.4, '#3a2a52', -7.5, .65, -8.2)); g.add(B(5.2, .1, 1.5, '#d8dce2', -7.5, 1.35, -8.2, { metalness: .4 })); g.add(B(1.0, .7, .7, '#c9ccd2', -8.6, 1.75, -8.2, { metalness: .7 })); for (let i = 0; i < 5; i++) g.add(C(.13, .1, .26, ['#e8e8ee', '#c4351f', '#f0b81c'][i % 3], -6.3 + i * .3, 1.53, -8.0, 12));
  g.add(B(1.2, 2.4, .2, '#1c1228', 8.5, 3.3, -9.7)); put(g, K.sign('MENU\nCOFFEE  $\nCHARGE  FREE', 1.1, 2.2, '#1c1228', '#ffd9a8', false, 100)).position.set(8.5, 3.3, -9.58);
  { const cl = H.S.clock(3, 10, .5); cl.position.set(4, 6.0, -9.3); g.add(cl); }
  for (const p of [[-10.7, 3.3, -3], [-10.7, 3.3, 1]]) { const ps = K.poster('#7a3a9a', '#f0a0d0', 'PLUG\nIN'); ps.position.set(...p); ps.rotation.y = Math.PI / 2; g.add(ps); }
  for (const [x, z] of [[-9.5, 2], [9.5, 0]]) { g.add(C(.45, .35, .7, '#b5603a', x, .35, z, 14)); for (let i = 0; i < 8; i++) put(g, Sp(.3, '#2f9a5a', x + (rnd() - .5) * .8, 1 + rnd() * .8, z + (rnd() - .5) * .6)).scale.set(1, .5, .6); }
  for (const x of [-5, 0, 5]) { g.add(C(.35, .3, .1, '#3a2a52', x, 1.0 - .55, -3.6, 18)); g.add(C(.07, .07, .55, '#c9ccd2', x, .5, -3.6, 8)); }
  wallDecor(K, g, { n: 4, x0: -9.5, dx: 1.3, y: 2.2, dy: .8, z: -9.85, frame: '#ffd9a8', cols: ['#f0b81c', '#4ab0ff', '#e0262c', '#2f9a5a'] });
  g.add(H.S.dust(120, [[-9, 0, -8], [9, 6, 6]], '#ffe6c8'));
  const gl = wk(K, { outfit: 'suit', suit: '#7a4ad0', stripe: '#b898f0', tie: '#f2f2f2', hair: '#4a2f1c', hairStyle: 'bun', skin: '#f1d9b5', expr: 'happy', scale: .9 }); gl.position.set(.4, 0, -3.0); gl.rotation.y = -.1; g.add(gl);
  g.userData.cast = { girl: gl };
}

// ---------- 4: HOT BEACH (heat) ----------
export function beach(g, H) {
  const K = kit(H), { THREE, B, C, Sp, std } = K, X = TX(K);
  const sand = H.ctex(512, 512, (c, w, h) => { c.fillStyle = '#e8cd8e'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = 190 + rnd() * 50 | 0; c.fillStyle = `rgba(${v},${v - 30},${v - 90},.35)`; c.fillRect(rnd() * w, rnd() * h, 2, 2); } });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.MeshStandardMaterial({ map: K.rep(X.sand(), 5, 4), roughness: .95 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, -2); fl.receiveShadow = true; g.add(fl);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(60, 20), new THREE.MeshStandardMaterial({ map: K.rep(X.sea(), 6, 3), roughness: .25, metalness: .1 })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, .02, -22); g.add(sea);
  g.add(B(60, .06, 3, '#f4ecd8', 0, .04, -12.2));
  { const sun = new THREE.Mesh(new THREE.CircleGeometry(2.4, 40), K.glow('#fff1b0', 2.2)); sun.position.set(-7, 14, -34); g.add(sun); }
  for (let i = 0; i < 12; i++) { const cl = new THREE.Mesh(new THREE.SphereGeometry(1.2 + rnd(), 14, 10), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false })); cl.scale.set(2.2, .55, .8); cl.position.set(-24 + i * 4.4, 9 + rnd() * 7, -30 - rnd() * 4); g.add(cl); }
  for (let i = 0; i < 30; i++) { const tf = new THREE.Group(); for (let k = 0; k < 5; k++) { const bl = B(.05, .5 + rnd() * .4, .05, '#3a9a4a', (k - 2) * .07, .3, 0); bl.rotation.z = (k - 2) * .25; tf.add(bl); } tf.position.set(-14 + rnd() * 28, 0, -9 + rnd() * 6); g.add(tf); }
  for (let i = 0; i < 6; i++) { const rk = Sp(.4 + rnd() * .5, '#8a8478', -12 + rnd() * 24, .2, -7 - rnd() * 3); rk.scale.set(1.3, .7, 1); g.add(rk); }
  // umbrella, towel, palm trees, sandcastle, ball, cooler, board, thermometer sign
  g.add(C(.07, .07, 3.6, '#e8e8ee', 5.2, 1.8, -4.6, 8)); { const um = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.1, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#e0262c', side: THREE.DoubleSide, roughness: .7 })); um.position.set(5.2, 3.8, -4.6); g.add(um); for (let i = 0; i < 6; i += 2) { const st = new THREE.Mesh(new THREE.ConeGeometry(2.62, 1.12, 24, 1, true, i * 1.047, 1.047), new THREE.MeshStandardMaterial({ color: '#fff', side: THREE.DoubleSide })); st.position.copy(um.position); g.add(st); } }
  g.add(B(3.2, .05, 5, K.mat('#2a8ad0'), 0, .03, -1.2)); g.add(B(3.2, .06, 1.0, '#fff', 0, .05, -3.3));
  for (const [x, z, s] of [[-9, -8, 1.2], [10, -9, 1.0], [-12, -3, .9]]) { const t = new THREE.Group(); const tr = C(.22, .34, 5 * s, '#8a5a34', 0, 2.5 * s, 0, 10); tr.rotation.z = .12; t.add(tr); for (let i = 0; i < 8; i++) { const lf = B(.3, .04, 2.6 * s, '#2f9a5a', 0, 5 * s, 1.2 * s); const pv = new THREE.Group(); pv.add(lf); pv.rotation.y = i * .785; pv.rotation.x = .35; pv.position.y = 5 * s; lf.position.set(0, 0, 1.2 * s); t.add(pv); } t.position.set(x, 0, z); g.add(t); }
  g.add(C(.9, 1.1, .5, '#e8cd8e', -4.5, .25, -5.5, 6)); g.add(C(.6, .75, .5, '#e0b878', -4.5, .75, -5.5, 6)); g.add(C(.3, .45, .5, '#e8cd8e', -4.5, 1.25, -5.5, 6)); g.add(B(.05, .5, .05, '#fff', -4.5, 1.7, -5.5)); g.add(B(.5, .3, .02, '#e0262c', -4.28, 1.85, -5.5));
  g.add(Sp(.45, '#f0b81c', -2.7, .45, -.5)); { const stp = new THREE.Mesh(new THREE.TorusGeometry(.45, .05, 8, 24), std('#e0262c')); stp.position.set(-2.7, .45, -.5); g.add(stp); }
  g.add(B(1.6, 1.0, 1.0, '#2a8ad0', 3.4, .5, -1.0)); g.add(B(1.7, .1, 1.1, '#fff', 3.4, 1.02, -1.0)); put(g, B(.7, .08, 7, '#e0262c', 8.0, 1.6, -5.5)).rotation.z = .25;
  g.add(C(.06, .06, 3.2, '#6a4528', -6.5, 1.6, -2.0, 8)); const th = K.sign('104°F', 1.5, 1.0, '#c9302c', '#fff', true, 110); th.position.set(-6.5, 3.2, -1.95); g.add(th);
  for (let i = 0; i < 20; i++) g.add(Sp(.07 + rnd() * .08, ['#f4a8c4', '#f2f2f2', '#c9a070'][i % 3], -8 + rnd() * 16, .08, -9 + rnd() * 8));
  for (let i = 0; i < 3; i++) { const sg = B(.5, .04, .15, '#fff', -3 + i * 6, 8 + i, -16); g.add(sg); }
  for (const x of [-1.2, 1.1]) { g.add(B(.6, .1, 1.4, '#2f9a5a', x, .06, 1.8)); }
  const sw = wk(K, { outfit: 'suit', suit: '#f2c230', stripe: '#ffe27a', tie: '#e0562c', hair: '#3a2a1c', hatType: 'flat', hatColor: '#f0e0a0', expr: 'sick', scale: .9 }); sw.position.set(.2, 0, -1.8); sw.rotation.y = -.1; g.add(sw);
  g.userData.cast = { sweaty: sw };
}

// ---------- 5: REPAIR SHOP (battery swap) ----------
export function repairShop(g, H) {
  const K = kit(H), { THREE, B, C, Sp, std } = K, X = TX(K);
  K.room(g, { w: 22, d: 24, h: 7, z0: -10, floor: K.rep(X.checker('#a8a294', '#7a7468', '#46423a'), 5, 6), wall: K.rep(X.brick('#3a8a8a', '#173636'), 5, 2), trim: '#1c3a3a', fr: .5, stripCol: '#fff4de' });
  // pegboard wall with tools
  g.add(B(14, 3.6, .1, '#c9a070', 0, 3.4, -9.9)); for (let i = 0; i < 28; i++) { const x = -6.5 + i * .5; g.add(B(.12, .9 + rnd() * .5, .08, ['#e0262c', '#2a6fb5', '#f0b81c', '#222', '#c9ccd2'][i % 5], x, 3.5 + (i % 3) * .45 - .3, -9.8, { metalness: .5 })); }
  const sg = K.sign('BATTERY SWAP', 6, 1.0, '#e0262c', '#fff', true, 100); sg.position.set(0, 5.9, -9.7); g.add(sg);
  // work counter with open phones, parts bins, lamp, drawers
  g.add(B(10, 1.2, 2.2, '#4a3a2a', 0, .6, -6.4)); g.add(B(10.3, .12, 2.4, new THREE.MeshStandardMaterial({ map: K.rep(K.wood('#b98a5a'), 3, 1), roughness: .5 }), 0, 1.26, -6.4));
  for (let i = 0; i < 5; i++) g.add(B(1.8, .02, 1.0, '#222', -4 + i * 2, .6, -5.25)); for (let i = 0; i < 4; i++) { const p = phone(K, .7, 1.3, '', '#222', '#fff'); p.rotation.x = -Math.PI / 2; p.position.set(-3.3 + i * 1.7, 1.35, -6.2); g.add(p); g.add(B(.6, .06, .5, '#f0b81c', -3.3 + i * 1.7, 1.37, -6.0)); }
  { const arm = C(.05, .05, 2.2, '#c9ccd2', 3.7, 2.3, -7, 8, { metalness: .8 }); g.add(arm); g.add(C(.4, .3, .35, K.glow('#fff4c8', 1.6), 3.2, 3.5, -7, 18)); }
  for (let t = 0; t < 3; t++) for (let i = 0; i < 6; i++) g.add(B(.9, .6, .8, ['#2a6fb5', '#2f9a5a', '#c4351f', '#f0b81c'][(i + t) % 4], -8.3 + i * 1.0, 1.0 + t * .75, -8.8 + 0, { roughness: .6 }));
  const pst = K.poster('#2a8a4a', '#8ec0f0', 'KEEP IT\nCOOL ❄'); pst.position.set(-9.2, 3.4, -4); pst.rotation.y = Math.PI / 2; g.add(pst);
  { const nb = K.sign('OLD 82%\nNEW 100%', 2.2, 1.4, '#0b1220', '#7fe0a0', false, 100); nb.position.set(8.4, 3.6, -5); nb.rotation.y = -Math.PI / 2; g.add(nb); }
  for (const x of [-7.5, 7.5]) { g.add(B(1.6, 1.0, 1.2, '#c9ccd2', x, .5, -1.5, { metalness: .6 })); for (let i = 0; i < 3; i++) g.add(B(1.3, .05, .02, '#6a7280', x, .25 + i * .3, -.88)); }
  for (let i = 0; i < 6; i++) g.add(B(.5, .3, .5, ['#e0262c', '#2a6fb5'][i % 2], 6.2 + (i % 3) * .55, .15 + Math.floor(i / 3) * .3, -2.2));
  g.add(C(.35, .3, .7, '#6a4528', -3, .35, 0, 14)); g.add(C(.28, .28, .06, '#c9302c', -3, .72, 0, 14)); g.add(C(.7, .7, .08, '#3a3f4c', 4.6, 1.0, -.5, 20)); g.add(C(.07, .07, 1.0, '#3a3f4c', 4.6, .5, -.5, 8));
  { const cl = H.S.clock(3, 20, .5); cl.position.set(5.5, 6.2, -9.3); g.add(cl); }
  wallDecor(K, g, { n: 3, x0: 8.4, dx: 0, y: 2.2, dy: .01, z: -9.85, frame: '#ffd9a8', cols: ['#f0b81c'] }); wallDecor(K, g, { n: 4, x0: -10, dx: 1.2, y: 5.2, dy: .6, z: -9.85, frame: '#e8e8f0', cols: ['#e0262c', '#2a6fb5', '#f0b81c', '#2f9a5a'] });
  g.add(H.S.dust(100, [[-9, 0, -8], [9, 6, 6]], '#ffe6c8'));
  const tc = wk(K, { outfit: 'overalls', suit: '#6a3ab0', sleeve: '#6a3ab0', hatType: 'flat', hatColor: '#222', hair: '#1c120e', glasses: true, skin: '#e2bd92', expr: 'proud', scale: .9 }); tc.position.set(.5, 0, -4.2); tc.rotation.y = .05; g.add(tc);
  g.userData.cast = { tech: tc };
}
