// STYLE B - NEW sets for "Why do you suddenly remember every embarrassing thing at 3 AM?" (3AM bedroom, alarm-center control room, talent-show stage, memory archive, dawn desk)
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


const bubble = (K, g, x, y, z, s, txt, col = '#ffffff') => { const { THREE } = K; const m = new THREE.MeshStandardMaterial({ color: col, roughness: .6 }); for (const [dx, dy, r] of [[0, 0, .9], [.9, .15, .75], [-.9, .1, .7], [.4, .55, .7], [-.4, .5, .65]]) { const sp = new THREE.Mesh(new THREE.SphereGeometry(r * s, 18, 14), m); sp.position.set(x + dx * s, y + dy * s, z); sp.scale.z = .5; g.add(sp); } const t = K.sign(txt, 1.9 * s, .8 * s, col, '#1c1c28', false, 110); t.position.set(x, y + .05 * s, z + .5 * s); g.add(t); for (let i = 0; i < 3; i++) g.add(K.Sp(.14 * s * (1 - i * .25), col, x - 1.2 * s - i * .45 * s, y - .9 * s - i * .35 * s, z)); };

// ---------- 1: 3 AM BEDROOM ----------
export function bedroom3(g, H) {
  const K = kit(H), { THREE, B, C, Sp, std } = K, X = TX(K);
  K.room(g, { w: 18, d: 22, h: 6.4, z0: -10, floor: K.rep(X.planks('#4a3a30'), 4, 5), wall: K.rep(X.paper('#1d4650', '#2f7a84'), 5, 2), trim: '#10262c', fr: .4, fm: 0, strips: false, ceil: '#10262c' });
  g.add(B(5.4, .55, 7.2, '#3a2a22', -4.8, .45, -6.2)); g.add(B(5.1, .5, 6.9, '#cfd6e8', -4.8, .95, -6.2)); g.add(B(5.2, .3, 4.2, '#3a56a8', -4.8, 1.22, -4.8)); g.add(B(5.4, 2.4, .3, '#3a2a22', -4.8, 1.6, -9.7));
  for (const x of [-6.0, -3.6]) g.add(B(1.7, .35, 1.1, '#f4f4ff', x, 1.35, -9.0));
  g.add(Sp(.5, '#e8b86a', -3.1, 1.4, -7.0)); g.add(B(1.6, .06, 2.2, '#7a2a3a', -6.3, 1.4, -5.7));
  g.add(B(1.7, 1.5, 1.2, '#2e2a38', -.6, .75, -9.0)); g.add(B(1.6, .06, 1.1, '#4a4258', -.6, 1.52, -9.0));
  g.add(B(1.2, .75, .5, '#101014', -.5, 1.95, -9.0)); put(g, K.sign('3:07\nAM', 1.05, .6, '#0a0a0e', '#ff3b30', false, 120)).position.set(-.5, 1.95, -8.73);
  g.add(C(.22, .3, .8, '#d8dce2', .2, 1.95, -9.0, 14)); g.add(C(.18, .22, .6, K.glow('#ff6ab0', 1.6), .2, 2.0, -9.0, 14)); g.add(B(.5, .08, .35, '#14141a', -1.2, 1.56, -8.4)); g.add(C(.14, .12, .3, '#bfe8ff', .7, 1.7, -8.6, 12));
  { const wn = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.0), new THREE.MeshBasicMaterial({ map: H.ctex(256, 220, (c, w, h) => { const gg = c.createLinearGradient(0, 0, 0, h); gg.addColorStop(0, '#050a24'); gg.addColorStop(1, '#1c3470'); c.fillStyle = gg; c.fillRect(0, 0, w, h); c.fillStyle = '#f4f0d0'; c.beginPath(); c.arc(170, 60, 26, 0, 7); c.fill(); c.fillStyle = '#1c3470'; c.beginPath(); c.arc(182, 52, 24, 0, 7); c.fill(); for (let i = 0; i < 50; i++) { c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(Math.random() * w, Math.random() * h * .8, 2, 2); } }) })); wn.position.set(4.8, 3.6, -9.85); g.add(wn); g.add(B(3.9, .15, .25, '#10262c', 4.8, 2.05, -9.75)); g.add(B(.12, 3.2, .2, '#10262c', 4.8, 3.6, -9.75)); g.add(B(3.9, .12, .2, '#10262c', 4.8, 3.6, -9.75)); }
  { const rg = C(2.8, 2.8, .05, '#7a3a5a', 1.8, .03, -1.5, 40); g.add(rg); g.add(C(2.0, 2.0, .06, '#e8c8a0', 1.8, .04, -1.5, 40)); }
  g.add(B(2.6, 1.9, 1.2, '#3a2a22', 6.8, .95, -7.4)); for (let i = 0; i < 4; i++) g.add(B(2.3, .06, .02, '#1a1410', 6.8, .3 + i * .45, -6.78)); g.add(B(1.2, .9, .6, '#6a4a82', 7.0, 2.4, -7.4));
  g.add(B(.4, 3.0, 2.4, '#4a3a30', 8.6, 1.5, -3.5)); for (let t = 0; t < 4; t++) for (let i = 0; i < 6; i++) g.add(B(.3, .5 + rnd() * .2, .25, ['#c4351f', '#1f5fa8', '#f0b81c', '#2f9a5a', '#7a3a9a'][(i + t) % 5], 8.3, .45 + t * .75, -4.5 + i * .4));
  g.add(C(.35, .28, .6, '#b5603a', -8.2, .3, -2.0, 14)); for (let i = 0; i < 7; i++) put(g, Sp(.26, '#2f9a5a', -8.2 + (rnd() - .5) * .6, .9 + rnd() * .6, -2.0 + (rnd() - .5) * .5)).scale.set(1, .5, .6);
  for (let i = 0; i < 6; i++) g.add(B(.7, .12, .5, ['#e0262c', '#2a6fb5', '#f0b81c'][i % 3], -1.5 + rnd() * .4, .08 + i * .13, 1.0));
  for (let i = 0; i < 5; i++) g.add(B(.6, .04, .4, ['#f4f4ff', '#ffd9a8', '#bfe8ff'][i % 3], -3 + rnd() * 5, .03, 1 + rnd() * 2, { roughness: .9 }));
  { const p = K.poster('#e0709a', '#2a2f55', 'GO TO\nSLEEP'); p.position.set(-8.9, 3.4, -3); p.rotation.y = Math.PI / 2; g.add(p); const p2 = K.poster('#2a8a4a', '#8ec0f0', 'DO NOT\nREPLAY'); p2.position.set(-8.9, 3.4, -6.5); p2.rotation.y = Math.PI / 2; g.add(p2); }
  wallDecor(K, g, { n: 4, x0: -2.6, dx: 1.4, y: 5.0, dy: .5, z: -9.85, frame: '#e8e8f0', cols: ['#e0709a', '#f0b81c', '#4ab0ff', '#2f9a5a'] });
  bubble(K, g, 0.5, 5.3, -3.2, .8, 'THAT WAS\nSO CRINGE', '#fffbe8'); bubble(K, g, 3.6, 4.6, -4.4, .6, '2012', '#ffd9d9'); bubble(K, g, -3.4, 5.1, -4.2, .55, 'OOPS', '#d9ecff');
  for (let i = 0; i < 16; i++) g.add(Sp(.06, K.glow(['#ffd070', '#ff7ab0', '#7ad0ff'][i % 3], 2.2), -8.2 + i * 1.05, 5.8 + Math.sin(i) * .15, -9.8));
  g.add(H.S.dust(80, [[-8, 0, -9], [8, 6, 4]], '#9fb4ff'));
  const ins = wk(K, { outfit: 'suit', suit: '#2fa89a', stripe: '#7fd8cc', tie: '#2fa89a', hair: '#2a1c14', expr: 'worry', scale: .9 }); ins.position.set(0, 0, -2.2); ins.rotation.y = .15; g.add(ins);
  g.userData.cast = { insomniac: ins };
}

// ---------- 2: ALARM-CENTER CONTROL ROOM ----------
export function alarmRoom(g, H) {
  const K = kit(H), { THREE, B, C, Sp, std } = K, X = TX(K);
  K.room(g, { w: 22, d: 24, h: 12, z0: -10, floor: K.rep(X.checker('#3a4a6c', '#222c44', '#0a1020'), 5, 6), wall: K.rep(X.subway('#3a6aa8', '#16284a'), 6, 5), trim: '#0e1830', fr: .75, fm: 0, stripCol: '#8ab0ff', ceil: '#0e1830' });
  const big = K.sign('ALARM CENTER\nAMYGDALA', 5.6, 1.9, '#1a0a0e', '#ff5a4a', true, 100); big.position.set(-6.6, 5.6, -9.6); g.add(big); g.add(B(5.9, 2.2, .2, '#2a2f3a', -6.6, 5.6, -9.72));
  for (const sx of [-1, 1]) { g.add(C(.6, .8, 1.0, K.glow('#ff2a1a', 1.8), sx * 3.3, 6.2, -9.2, 24)); g.add(C(.9, .9, .15, '#2a2f3a', sx * 3.3, 5.65, -9.2, 24)); }
  const mons = [['NO\nPHONE', '#101a30', '#ff8a7a'], ['NO\nNOISE', '#101a30', '#ffd070'], ['NO\nWORK', '#101a30', '#9cf0a0']];
  mons.forEach((m, i) => { const y = 2.5 + i * 1.8; g.add(B(3.5, 1.65, .25, '#2a2f3a', 0, y, -9.75)); const s2 = K.sign(m[0].replace('\n', ' '), 3.2, 1.4, m[1], m[2], true, 100); s2.position.set(0, y, -9.6); g.add(s2); const bar = B(3.3, .09, .05, '#ff3b30', 0, y, -9.5); bar.rotation.z = .28; g.add(bar); });
  g.add(B(14, 1.0, 2.6, '#1c2438', 0, .5, -6.8)); g.add(B(14.3, .1, 2.8, '#3a4a6a', 0, 1.02, -6.8, { metalness: .5 }));
  for (let i = 0; i < 24; i++) g.add(C(.14, .16, .18, ['#e0262c', '#f0b81c', '#2f9a5a', '#4ab0ff'][i % 4], -6 + (i % 12) * 1.05, 1.12 + (i > 11 ? .45 : 0), -6.5 - (i > 11 ? .5 : 0), 14));
  for (let i = 0; i < 6; i++) g.add(C(.3, .3, .1, '#c9ccd2', -5.2 + i * 2.1, 1.15, -7.4, 24, { metalness: .8 }));
  // CALM dial panel (left) and VOLUME knob (right)
  { const cp = K.sign('CALM\nPART', 2.6, 1.6, '#10301f', '#7fe0a0', true, 100); cp.position.set(-6.6, 3.0, -9.6); g.add(cp); g.add(B(2.9, 1.9, .2, '#2a2f3a', -6.6, 3.0, -9.72)); const nd = B(.08, .9, .04, '#7fe0a0', -6.6, 2.8, -9.45); nd.rotation.z = .9; g.add(nd); g.userData.calmNeedle = nd; }
  { const vp = K.sign('VOLUME', 2.6, 1.0, '#301010', '#ff8a5a', true, 100); vp.position.set(6.6, 3.8, -9.6); g.add(vp); g.add(B(2.9, 1.3, .2, '#2a2f3a', 6.6, 3.8, -9.72)); put(g, C(.7, .7, .3, '#c9ccd2', 6.6, 2.6, -9.5, 28, { metalness: .8 })).rotation.x = Math.PI / 2; g.add(B(.08, .6, .06, '#ff3b30', 6.6, 2.75, -9.3)); }
  for (const x of [-8.5, 8.5]) { g.add(B(1.8, 2.2, 1.4, '#2a3652', x, 1.1, -3.4, { metalness: .5 })); for (let i = 0; i < 5; i++) g.add(Sp(.07, K.glow(['#ff3b30', '#ffd070', '#7fe0a0'][i % 3], 2.4), x - .5 + i * .25, 1.8, -2.68)); }
  g.add(C(.4, .4, 1.4, '#3a4660', -3.5, .7, -3.2, 18)); g.add(C(.4, .4, 1.4, '#3a4660', 3.8, .7, -3.8, 18)); g.add(B(1.0, 1.0, 1.0, '#c4a070', 5.5, .5, -1.4)); g.add(B(.7, .7, .7, '#c4a070', 6.0, 1.35, -1.4));
  for (let i = 0; i < 10; i++) g.add(B(.5 + rnd() * .3, .04, .35, '#f4f4ff', -3 + rnd() * 6, 1.1, -6.8 + rnd() * .6));
  { const cl = H.S.clock(3, 0, .5); cl.position.set(-4, 6.2, -9.3); g.add(cl); }
  { const p = K.poster('#e0262c', '#2a2f55', 'STAY\nCALM'); p.position.set(-10.7, 3.4, -2); p.rotation.y = Math.PI / 2; g.add(p); const p3 = K.poster('#f0b81c', '#2a2f55', 'NIGHT\nSHIFT'); p3.position.set(10.7, 3.4, -2); p3.rotation.y = -Math.PI / 2; g.add(p3); }
  g.add(H.S.dust(120, [[-9, 0, -8], [9, 6, 6]], '#8ab0ff'));
  const op = wk(K, { outfit: 'lab', suit: '#1c2a52', tie: '#ff5a4a', shirt: '#8ab0ff', glasses: true, hair: '#b5472a', skin: '#f1d0b0', expr: 'think', scale: .9 }); op.position.set(.4, 0, -4.6); op.rotation.y = -.1; g.add(op);
  g.userData.cast = { operator: op };
}

// ---------- 3: TALENT-SHOW STAGE 2012 ----------
export function stage2012(g, H) {
  const K = kit(H), { THREE, B, C, Sp, std } = K, X = TX(K);
  g.add(B(28, .3, 24, new THREE.MeshStandardMaterial({ map: K.rep(X.planks('#8a5a34'), 6, 5), roughness: .5 }), 0, -.15, -2));
  const wl = new THREE.Mesh(new THREE.PlaneGeometry(32, 12), new THREE.MeshStandardMaterial({ map: K.rep(X.paper('#4a1a2a', '#7a2a40'), 8, 3), roughness: .9 })); wl.position.set(0, 6, -9); g.add(wl);
  for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) { g.add(B(1.6, 9, .5, ['#a01822', '#8a1220'][i % 2], sx * (9.5 - i * .1) + sx * 0, 4.5, -8.2 + i * .12 - 0)); }
  for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) g.add(B(1.7, 9.4, .6, ['#a01822', '#c4202e', '#8a1220'][i % 3], sx * (7.5 + i * 1.65), 4.7, -8.6 + (i % 2) * .15));
  g.add(B(26, 1.6, .6, '#a01822', 0, 8.8, -8.4));
  const bn = K.sign('TALENT SHOW\n2012', 7, 2.2, '#f4e4b0', '#7a1a22', true, 100); bn.position.set(0, 6.2, -8.6); g.add(bn); g.add(B(7.3, 2.5, .15, '#6a4a22', 0, 6.2, -8.7));
  g.add(B(18, .35, 7, '#6a4528', 0, .17, -4.5)); g.add(B(18.2, .08, 7.2, '#b98a5a', 0, .38, -4.5));
  g.add(C(.05, .05, 2.2, '#c9ccd2', 1.2, 1.5, -4.2, 8, { metalness: .9 })); g.add(C(.3, .3, .06, '#2a2f3a', 1.2, .43, -4.2, 20)); g.add(Sp(.16, '#2a2f3a', 1.2, 2.65, -4.2));
  for (let i = 0; i < 5; i++) g.add(B(.5, .3, .7, ['#e0262c', '#2a6fb5', '#f0b81c'][i % 3], -6.5 + i * .7, .6, -6.5));
  g.add(B(1.2, 1.8, .6, '#222', -7.5, .9, -7.0)); g.add(B(1.2, 1.3, .6, '#e8e8ee', 7.5, 1.0, -7.2)); g.add(C(.5, .5, 1.0, '#8a5a34', -3.8, .7, -6.8, 18));
  { const sp = new THREE.Mesh(new THREE.ConeGeometry(3.4, 9, 32, 1, true), new THREE.MeshBasicMaterial({ color: '#fff4c0', transparent: true, opacity: .045, side: THREE.DoubleSide, depthWrite: false })); sp.position.set(.2, 4.6, -3.4); g.add(sp); g.add(C(.5, .8, .9, '#2a2f3a', .2, 9.2, -3.4, 18)); g.add(C(.35, .35, .1, K.glow('#fff4c0', 2), .2, 8.7, -3.4, 18)); }
  for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const x = -9 + i * 2.25, z = 1.4 + r * 1.6; g.add(B(1.1, .12, .9, '#7a1a22', x, .75 + r * .08, z)); g.add(B(1.1, 1.1, .12, '#7a1a22', x, 1.35 + r * .08, z + .4)); g.add(B(.12, .75, .12, '#2a2a30', x, .38, z)); if ((i + r) % 3 === 0) { g.add(Sp(.25, '#e0b080', x, 1.5 + r * .08, z + .1)); g.add(B(.5, .6, .35, ['#4a6aa8', '#8a4aa8', '#4aa86a'][(i + r) % 3], x, 1.0 + r * .08, z + .1)); } }
  bubble(K, g, -3.6, 4.2, -3.4, .65, 'UM...', '#ffffff'); bubble(K, g, 4.4, 4.6, -3.6, .6, 'AWKWARD', '#fffbe8');
  for (let i = 0; i < 12; i++) g.add(Sp(.05, K.glow(['#ffd070', '#ff7ab0', '#7ad0ff'][i % 3], 2.2), -8 + i * 1.5, 7.6, -8.4));
  g.add(H.S.dust(100, [[-8, 0, -8], [8, 7, 4]], '#ffe6c8'));
  const sp = wk(K, { outfit: 'suit', suit: '#2a52a8', stripe: '#6a8ad8', tie: '#f0b81c', hair: '#1c120e', skin: '#e2bd92', expr: 'shock', scale: .9 }); sp.position.set(.3, .35, -3.2); sp.rotation.y = .05; g.add(sp);
  g.userData.cast = { speaker: sp };
}

// ---------- 4: MEMORY ARCHIVE ----------
export function archive(g, H) {
  const K = kit(H), { THREE, B, C, Sp, std } = K, X = TX(K);
  K.room(g, { w: 22, d: 24, h: 7.4, z0: -10, floor: K.rep(X.checker('#4a4a52', '#2a2a32', '#101014'), 5, 6), wall: K.rep(X.brick('#6a5a3a', '#2a2418'), 5, 2), trim: '#1a1610', fr: .6, fm: 0, stripCol: '#ffe2a8', ceil: '#1a1610' });
  const labels = ['CRINGE 2012', 'OOPS 2015', 'AWKWARD', 'WRONG NAME', 'WAVED BACK', 'CRINGE 2019'];
  for (let k = 0; k < 7; k++) { const x = -9.2 + k * 3.05; g.add(B(2.4, 4.2, 1.1, '#6a727e', x, 2.1, -9.2, { metalness: .5, roughness: .45 })); for (let d = 0; d < 4; d++) { g.add(B(2.1, .9, .12, '#8a929e', x, .65 + d * 1.0, -8.62, { metalness: .5 })); g.add(B(.7, .18, .06, '#f4f0d8', x, .78 + d * 1.0, -8.54)); g.add(B(.4, .06, .06, '#14141a', x, .52 + d * 1.0, -8.54)); } if (k % 2 === 0) { const lb = K.sign(labels[(k / 2 | 0) % labels.length], 1.9, .5, '#f4f0d8', '#7a1a22', false, 100); lb.position.set(x, 4.7, -8.6); g.add(lb); } }
  { const rail = B(21, .08, .08, '#c9ccd2', 0, 5.3, -8.6, { metalness: .8 }); g.add(rail); }
  g.add(B(13, .5, 2.2, '#2a2a30', 0, .45, -5.4)); g.add(B(13.2, .1, 2.4, '#14141a', 0, .73, -5.4)); for (let i = 0; i < 13; i++) { g.add(B(.7, .5, 1.5, ['#e8d49a', '#c8d8e8'][i % 2], -6 + i * 1.0, .85 + (i % 3) * .02, -5.4)); if (i % 3 === 0) g.add(B(.5, .04, .3, '#c4351f', -6 + i * 1.0, 1.12, -5.4)); }
  for (const x of [-6.4, 6.4]) g.add(C(.3, .3, .15, '#c9ccd2', x, .45, -4.2, 20, { metalness: .8 }));
  { const sc = K.sign('REPLAYING:\nCRINGE.MP4', 5.4, 2.8, '#0a0a10', '#ffd070', false, 100); sc.position.set(-5.2, 3.2, -2.6); sc.rotation.y = .35; g.add(sc); put(g, B(5.7, 3.1, .2, '#2a2f3a', -5.25, 3.2, -2.75)).rotation.y = .35; g.add(C(.06, .06, 1.3, '#2a2f3a', -5.2, .65, -2.55, 8)); }
  { const vl = K.sign('VOLUME', 2.8, 1.0, '#301010', '#ff8a5a', true, 100); vl.position.set(6.0, 4.6, -2.8); vl.rotation.y = -.35; g.add(vl); const kn = C(.9, .9, .35, '#c9ccd2', 6.0, 3.2, -2.6, 28, { metalness: .8 }); kn.rotation.x = Math.PI / 2; kn.rotation.z = .35; g.add(kn); g.add(B(.1, .7, .08, '#ff3b30', 6.0, 3.45, -2.4)); g.add(C(.07, .07, 2.7, '#2a2f3a', 6.0, 1.35, -2.8, 8)); }
  { const al = C(.45, .55, .7, K.glow('#ff2a1a', 1.8), 0, 6.5, -6.0, 20); g.add(al); g.add(C(.7, .7, .12, '#2a2f3a', 0, 6.12, -6.0, 20)); }
  for (let i = 0; i < 12; i++) g.add(B(.45, .05, .32, '#f4f0d8', -8 + rnd() * 16, .04, -2 + rnd() * 5));
  g.add(B(1.2, 1.6, 1.0, '#8a7a5a', 8.8, .8, -3.5)); g.add(B(.9, .5, .7, '#a89a74', 8.8, 1.85, -3.5)); g.add(B(.9, 1.2, .9, '#8a7a5a', -8.9, .6, 0.5)); g.add(C(.3, .25, .5, '#b5603a', 9.4, .25, 1.0, 14));
  for (const p of [[-10.7, 3.3, -3], [10.7, 3.3, -5]]) { const ps = K.poster('#7a5a2a', '#f0d890', 'KEEP\nOUT'); ps.position.set(...p); ps.rotation.y = p[0] < 0 ? Math.PI / 2 : -Math.PI / 2; g.add(ps); }
  { const cl = H.S.clock(3, 7, .5); cl.position.set(3.5, 6.1, -9.2); g.add(cl); }
  g.add(H.S.dust(140, [[-9, 0, -8], [9, 6, 6]], '#ffe6c8'));
  const ar = wk(K, { outfit: 'suit', suit: '#5a5a66', stripe: '#9a9aa8', tie: '#c4351f', hatType: 'fedora', hatColor: '#3d3a33', glasses: true, hair: '#7a7a82', skin: '#e8c8a0', expr: 'smug', scale: .9 }); ar.position.set(.6, 0, -3.2); ar.rotation.y = -.15; g.add(ar);
  g.userData.cast = { archivist: ar };
}

// ---------- 5: DAWN DESK ----------
export function dawnDesk(g, H) {
  const K = kit(H), { THREE, B, C, Sp, std } = K, X = TX(K);
  K.room(g, { w: 18, d: 22, h: 6.6, z0: -10, floor: K.rep(X.planks('#b08050'), 4, 5), wall: K.rep(X.paper('#e8b890', '#f4d4b0'), 5, 2), trim: '#8a5a34', fr: .45, fm: 0, strips: false, ceil: '#f4e4cc' });
  { const wn = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 3.8), new THREE.MeshBasicMaterial({ map: H.ctex(256, 200, (c, w, h) => { const gg = c.createLinearGradient(0, 0, 0, h); gg.addColorStop(0, '#6a8ae0'); gg.addColorStop(.55, '#ffb070'); gg.addColorStop(1, '#ffe0a0'); c.fillStyle = gg; c.fillRect(0, 0, w, h); c.fillStyle = '#fff0b0'; c.beginPath(); c.arc(70, 150, 26, 0, 7); c.fill(); c.fillStyle = '#1c2a50'; for (let i = 0; i < 9; i++) c.fillRect(i * 32, 160 - Math.sin(i) * 14, 24, 60); }) })); wn.position.set(-4.6, 3.8, -9.85); g.add(wn); g.add(B(5.9, .18, .3, '#8a5a34', -4.6, 1.85, -9.75)); g.add(B(.14, 4.0, .2, '#8a5a34', -4.6, 3.8, -9.75)); g.add(B(5.8, .14, .2, '#8a5a34', -4.6, 3.8, -9.75)); }
  g.add(B(6.2, .2, 2.6, new THREE.MeshStandardMaterial({ map: K.rep(K.wood('#9a6a40'), 3, 1), roughness: .5 }), 2.4, 1.6, -6.4)); for (const sx of [-1, 1]) g.add(B(.2, 1.6, 2.2, '#6a4528', 2.4 + sx * 2.9, .8, -6.4));
  g.add(B(1.6, .06, 1.2, '#f8f4e8', 1.6, 1.72, -6.2)); g.add(B(1.6, .04, 1.2, '#e8e0c8', 1.6, 1.68, -6.2)); { const nb = K.sign('WRITE\nIT DOWN', 1.5, 1.1, '#f8f4e8', '#2a2f55', false, 100); nb.rotation.x = -Math.PI / 2; nb.position.set(1.6, 1.76, -6.2); g.add(nb); }
  put(g, C(.04, .04, .7, '#2a6fb5', 2.6, 1.76, -6.0, 8)).rotation.z = 1.3; g.add(C(.28, .22, .4, '#f4f4ff', 3.3, 1.9, -6.8, 16)); g.add(C(.24, .24, .02, '#6a3a1a', 3.3, 2.08, -6.8, 16)); g.add(C(.06, .06, .9, '#c9a23a', 4.6, 2.1, -7.2, 10)); g.add(C(.45, .6, .5, K.glow('#ffe0a0', 1.4), 4.6, 2.9, -7.2, 18));
  g.add(B(1.2, .9, .6, '#c4351f', 4.0, 1.95, -6.0)); g.add(B(1.0, .7, .5, '#1f5fa8', 4.1, 2.8, -6.0)); g.add(B(.45, .08, .3, '#14141a', .4, 1.74, -6.7)); g.add(Sp(.22, '#2f9a5a', 5.2, 1.95, -6.6));
  g.add(B(3.6, .5, 6.8, '#6a4528', 6.8, .45, -2.4)); g.add(B(3.3, .45, 6.5, '#f4f4ff', 6.8, .92, -2.4)); g.add(B(3.3, .3, 3.2, '#3a56a8', 6.8, 1.15, -.8)); g.add(B(1.6, .3, 1.0, '#ffffff', 7.0, 1.2, -4.8));
  g.add(B(.5, .2, .9, '#e0709a', -.8, .1, -1.8)); g.add(B(.5, .08, .9, '#2a6fb5', -.8, .02, -1.8)); g.add(B(.5, .2, .9, '#e0709a', -.3, .1, -1.3));
  g.add(C(.4, .32, .7, '#b5603a', -8.2, .35, -2.0, 14)); for (let i = 0; i < 8; i++) put(g, Sp(.28, '#2f9a5a', -8.2 + (rnd() - .5) * .7, 1.0 + rnd() * .7, -2.0 + (rnd() - .5) * .5)).scale.set(1, .5, .6);
  { const p = K.poster('#f0b81c', '#e0709a', 'NEW\nDAY'); p.position.set(-8.9, 3.4, -4); p.rotation.y = Math.PI / 2; g.add(p); }
  wallDecor(K, g, { n: 5, x0: -1.0, dx: 1.5, y: 4.8, dy: .5, z: -9.85, frame: '#fff4de', cols: ['#e0709a', '#f0b81c', '#4ab0ff', '#2f9a5a', '#c4351f'] });
  g.add(B(1.1, .1, .8, '#e8e8ee', -1.0, .06, 1.8)); for (let i = 0; i < 12; i++) g.add(B(.45, .04, .32, '#f8f4e8', -4 + rnd() * 6, .03, 1 + rnd() * 2.4));
  g.add(H.S.dust(80, [[-8, 0, -9], [8, 6, 4]], '#ffe8c0'));
  const wr = wk(K, { outfit: 'overalls', suit: '#c89020', sleeve: '#c89020', hair: '#3a2a1c', skin: '#e2bd92', expr: 'happy', scale: .9 }); wr.position.set(.6, 0, -3.6); wr.rotation.y = -.15; g.add(wr);
  g.userData.cast = { writer: wr };
}
