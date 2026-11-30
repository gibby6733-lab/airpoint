// Shorts 43-52: batch 3, "I Hid..." stories narrated with the free Kokoro voice.
// Text rules: labels stay out of y 190-610 on the fact shot and out of y 1340-1540 (captions).
const C = require('./core.cjs');
const K = require('./kit.cjs');
const { W, H, g, clamp, ease, lerp, line, rect, circle, ell, vgrad, rgrad, glow, fig, crowd, P } = C;
const { sh, HERO, bigWord, darkBG } = K;
const SC = {};
const label = (t, y, size = 110, col = '#ffffff') => C.textBox(t, W / 2, y, size, col, '#000', 16, 'Anton');
const climbP = () => ({ armL: [-1.9, -1.7], armR: [-1.3, -1.6], legL: [1.9, 1.4], legR: [1.2, 1.7] });
const sky = (top, bot, y = 1300) => { g.fillStyle = vgrad(0, y, [[0, top], [1, bot]]); g.fillRect(-300, -300, W + 600, y + 300); };

// ---------- 43. Ferris wheel ----------
function fair(T, o = {}) {
  sky(o.day ? '#ff9a6a' : '#0d0a2a', o.day ? '#ffe0a8' : '#5a2a6a');
  if (!o.day) C.moon(860, 240, 55);
  const cx = 540, cy = o.cy || 820, R = 520, ang = o.spin !== undefined ? o.spin : 0;
  g.strokeStyle = '#e8e2d0'; g.lineWidth = 14; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke(); g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, R - 60, 0, 7); g.stroke();
  for (let i = 0; i < 12; i++) { const a = ang + i * P / 6; line([[cx, cy], [cx + Math.cos(a) * R, cy + Math.sin(a) * R]], '#e8e2d0', 6); if (o.lights) circle(cx + Math.cos(a) * R, cy + Math.sin(a) * R, 12, ['#ff4b4b', '#ffd23f', '#5ad0ff'][i % 3]); }
  line([[cx, cy], [cx - 300, 1700]], '#bfb6a0', 22); line([[cx, cy], [cx + 300, 1700]], '#bfb6a0', 22); circle(cx, cy, 34, '#bfb6a0');
  for (let i = 0; i < 12; i++) { const a = ang + i * P / 6; const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R; line([[x, y], [x, y + 40]], '#888', 6); g.fillStyle = i === (o.mine || 9) ? '#e2382f' : ['#3a6ad0', '#ffd23f', '#3a9a3a'][i % 3]; g.beginPath(); g.roundRect(x - 50, y + 40, 100, 80, 14); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 4; g.stroke(); }
  g.fillStyle = vgrad(1650, H, [[0, '#3a2a3a'], [1, '#150a15']]); g.fillRect(-300, 1650, W + 600, 600);
  [[150, '#e2382f'], [930, '#3a6ad0']].forEach(([x, c]) => { g.fillStyle = c; g.beginPath(); g.moveTo(x - 110, 1700); g.lineTo(x, 1520); g.lineTo(x + 110, 1700); g.fill(); rect(x - 90, 1700, 180, 120, '#f2efe6'); });
  if (o.crowd) crowd(T, { n: 16, y0: 1660, y1: 1900, xc: 540, spread: 1100, sMin: 0.5, sMax: 1.0, adv: 0.004 });
}
SC[43] = {
  hook: 'I stopped the Ferris wheel at the top', fact: 1, bed: 'wind', thumbShot: 7,
  sfx: [['creak', 0, 1.2, 1], ['thump', 6, 0, 1.1], ['click', 7, 0, 1], ['bell', 8, 0, 0.7], ['ding', 8, 0.5, 0.6], ['sting', 10, 0, 1]],
  shots: [
    sh(0, (lt, T) => { fair(T, { spin: -P / 2 - P / 6 * 3 + lt * 0.4 }); }, { cam: [1.0, 1.1], cy: 800 }),
    sh(1, (lt, T) => { fair(T, { day: 1, lights: 1 }); for (let i = 0; i < 12; i++) { const a = i * P / 6; const x = 540 + Math.cos(a) * 520, y = 820 + Math.sin(a) * 520; for (let k = 0; k < 3; k++) circle(x - 25 + k * 25, y + 75, 9, '#fff'); } label('36 CARS', 1680, 130, '#ffd23f'); C.textBox('60 PEOPLE EACH', W / 2, 1800, 80, '#fff', '#000', 14, 'Anton'); }, { hit: true }),
    sh(2, (lt, T) => { sky('#0d0a2a', '#5a2a6a'); g.save(); g.translate(540, 900); g.rotate(Math.sin(T * 1.3) * 0.05); line([[0, -700], [0, -200]], '#888', 12); g.fillStyle = '#e2382f'; g.beginPath(); g.roundRect(-300, -200, 600, 520, 50); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 10; g.stroke(); rect(-250, -150, 500, 230, '#2a3a6a'); fig({ x: 0, y: 260, s: 1.6, ...HERO('#2a6ad0'), pose: 'sit', face: 'relief' }); g.restore(); }, { cam: [1.0, 1.08] }),
    sh(3, (lt, T) => { fair(T, { crowd: 1 }); }, { cam: [1.1, 1.0], cy: 1100 }),
    sh(4, (lt, T) => { sky('#0d0a2a', '#5a2a6a'); rect(-300, 1300, W + 600, 900, '#2a1a2a'); for (let i = 0; i < 7; i++) fig({ x: 120 + i * 140, y: 1700 + (i % 2) * 60, s: 1.2, kind: 'zombie', pose: 'stand', face: 'zombie', look: [1, 0] }); rect(860, 1150, 200, 400, '#e2382f'); C.textBox('RIDES', 960, 1100, 60, '#ffd23f', '#000', 10, 'Anton'); }, { cam: [1.0, 1.08], cy: 1400 }),
    sh(5, (lt, T) => { fair(T, { spin: -P / 2 - P / 6 * 3 }); label('DAY 2', 1700, 130); }, { cam: [1.6, 1.7], cy: 300 }),
    sh(6, (lt, T) => { fair(T, { day: 1, spin: -P / 2 - P / 6 * 3 + Math.sin(T * 30) * 0.01 }); }, { cam: [1.0, 1.06], cy: 800, shake: 8, hit: true }),
    sh(7, (lt, T) => { fair(T, { day: 1, lights: 1, crowd: 1, spin: -P / 2 - P / 6 * 3 + lt * 0.6 }); }, { cam: [1.0, 1.06], cy: 900 }),
    sh(9, (lt, T) => { sky('#ff9a6a', '#ffe0a8'); rect(-300, 1100, W + 600, 900, '#3a2a3a'); rect(380, 900, 320, 420, '#555'); rect(500, 1000, 80, 160, '#e2382f'); fig({ x: 700, y: 1600, s: 2.2, kind: 'zombie', pose: 'reach', face: 'zombie', eyeGlow: '#ff3b3b', look: [-1, 0] }); }, { cam: [1.0, 1.12], cy: 1200 }),
    sh(10, (lt, T) => { fair(T, { day: 1, lights: 1, crowd: 1, spin: -P / 2 - P / 6 * 3 + P * ease(lt) }); }, { cam: [1.1, 1.2], cy: 1300, hit: true }),
    sh(11, (lt, T) => { fair(T, { day: 1, lights: 1, spin: P / 2 - P / 6 * 3 }); }, { cam: [1.15, 1.0], cy: 900 }),
  ],
};

// ---------- 44. Clock tower ----------
function clockFace(x, y, r, T, o = {}) { circle(x, y, r + 30, '#5a4a3a'); circle(x, y, r, o.lit ? '#fff4c8' : '#e8e2d0', '#111', 12); for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * P; line([[x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8], [x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92]], '#111', 10); } const m = o.stop ? 1.2 : T * 0.6, hr = m / 12; line([[x, y], [x + Math.cos(m - P / 2) * r * 0.8, y + Math.sin(m - P / 2) * r * 0.8]], '#111', 12); line([[x, y], [x + Math.cos(hr - P / 2) * r * 0.5, y + Math.sin(hr - P / 2) * r * 0.5]], '#111', 16); circle(x, y, 16, '#111'); }
function towerExt(T, o = {}) { sky('#1a1440', '#ff8a5a', 1500); rect(300, 100, 480, 1700, '#7a5a3a'); g.fillStyle = '#5a3a2a'; g.beginPath(); g.moveTo(270, 110); g.lineTo(540, -200); g.lineTo(810, 110); g.fill(); clockFace(540, 500, 190, T, o); rect(-300, 1650, W + 600, 600, '#4a4a5a'); if (o.crowd) crowd(T, { n: 22, y0: 1650, y1: 1950, xc: 540, spread: 1200, sMin: 0.6, sMax: 1.3, adv: 0 }); }
function gears(T, o = {}) { darkBG('#3a2a1a', '#120a05'); const sp = o.stop ? 0 : 1; [[300, 600, 220, 1], [640, 820, 160, -1.4], [820, 500, 120, 1.8], [400, 1100, 180, -1.2]].forEach(([x, y, r, d]) => { g.save(); g.translate(x, y); g.rotate(T * 0.4 * d * sp); g.fillStyle = '#b08a3a'; for (let i = 0; i < 16; i++) { g.rotate(P / 8); g.fillRect(-16, -r - 24, 32, 40); } circle(0, 0, r, '#c9a04a', '#5a3a0a', 8); circle(0, 0, r * 0.3, '#5a3a0a'); g.restore(); }); rect(840, 300, 30, 1500, '#666'); for (let i = 0; i < 20; i++) rect(840, 320 + i * 75, 140, 10, '#666'); rect(970, 300, 30, 1500, '#666'); }
SC[44] = {
  hook: 'I hid inside the clock tower', fact: 2, bed: 'drone', thumbShot: 8,
  sfx: [['tick', 1, 0, 1], ['tick', 1, 0.5, 1], ['tick', 1, 1.0, 1], ['bell', 3, 0.2, 1.1], ['bell', 5, 0.3, 0.8], ['crash', 6, 0.6, 1], ['sting', 7, 0.2, 1], ['steps', 9, 0, 1]],
  shots: [
    sh(0, (lt, T) => { towerExt(T); fig({ x: lerp(100, 540, ease(lt)), y: 1700, s: 1.2, ...HERO('#ff8a1f'), pose: () => C.runPose(T, 1), face: 'scared' }); }, { cam: [1.0, 1.1], cy: 900 }),
    sh(1, (lt, T) => { gears(T); fig({ x: 900, y: lerp(1800, 1000, ease(lt)), s: 1.4, ...HERO('#ff8a1f', { lampOn: true }), pose: climbP, face: 'determined', look: [0, -1] }); }, { cam: [1.0, 1.08] }),
    sh(2, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#2a1a3a'); clockFace(540, 1100, 380, T); fig({ x: 540, y: 1800, s: 1.3, ...HERO('#ff8a1f'), pose: 'stand', face: 'neutral', look: [0, -1] }); label('14 FEET', 1700, 140, '#ffd23f'); }, { hit: true }),
    sh(3, (lt, T) => { gears(T); for (let i = 0; i < 3; i++) { const r = 100 + ((T * 400 + i * 150) % 500); g.strokeStyle = `rgba(255,230,150,${1 - r / 600})`; g.lineWidth = 12; g.beginPath(); g.arc(540, 400, r, 0, 7); g.stroke(); } fig({ x: 540, y: 1700, s: 2.2, ...HERO('#ff8a1f'), pose: () => ({ armL: [-2.4, -1.2], armR: [-0.7, -2.0], legL: [1.75, 1.65], legR: [1.4, 1.5] }), face: 'terrified' }); }, { shake: 6 }),
    sh(4, (lt, T) => { towerExt(T, { crowd: 1 }); }, { cam: [1.0, 1.1], cy: 1300 }),
    sh(5, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#4a4a5a'); for (let i = 0; i < 6; i++) fig({ x: 120 + i * 170, y: 1500 + (i % 2) * 120, s: 1.6, kind: 'zombie', pose: 'stand', face: 'zombie', look: [0, -1] }); label('EVERY HOUR', 800, 120, '#ffd23f'); }, { cam: [1.0, 1.08] }),
    sh(6, (lt, T) => { gears(T, { stop: lt > 0.5 }); line([[200, 1500], [360 + ease(clamp(lt * 2)) * 60, 900]], '#c33', 26); fig({ x: 220, y: 1700, s: 2.0, ...HERO('#ff8a1f', { lampOn: true }), pose: 'hold', face: 'determined', look: [1, -1] }); }, { cam: [1.0, 1.1], hit: true }),
    sh(7, (lt, T) => { towerExt(T, { stop: 1 }); label('SILENCE', 1100, 140); }, { cam: [1.0, 1.06], cy: 800 }),
    sh(8, (lt, T) => { towerExt(T, { stop: 1, crowd: 1 }); }, { cam: [1.0, 1.15], cy: 1300 }),
    sh(9, (lt, T) => { towerExt(T, { stop: 1 }); rect(470, 1450, 140, 200, '#3a2a1a'); for (let i = 0; i < 5; i++) fig({ x: 300 + i * 120, y: 1750, s: 1.4, kind: 'zombie', pose: 'reach', face: 'zombie', eyeGlow: '#ff3b3b', look: [0, -0.3] }); }, { cam: [1.1, 1.25], cy: 1500, hit: true }),
    sh(10, (lt, T) => { towerExt(T, { stop: 1 }); }, { cam: [1.15, 1.0], cy: 800 }),
  ],
};

// ---------- 45. Freight train ----------
function plains(T, o = {}) { sky(o.dawn ? '#ff9a5a' : '#0b1530', o.dawn ? '#ffe0a0' : '#3a4a7a', 1100); if (o.dawn) glow(900, 1050, 400, 'rgba(255,220,120,A)', 0.7); C.hills(1100, o.dawn ? '#c9a05a' : '#2a3a2a', 40, 2); g.fillStyle = o.dawn ? '#d9b36a' : '#1a2a1a'; g.fillRect(-300, 1150, W + 600, 900); }
function railcar(x, y, s, col = '#8a3a2a', o = {}) { g.save(); g.translate(x, y); g.scale(s, s); rect(-260, -300, 520, 300, col); g.strokeStyle = '#111'; g.lineWidth = 8; g.strokeRect(-260, -300, 520, 300); for (let i = 1; i < 6; i++) line([[-260 + i * 87, -300], [-260 + i * 87, 0]], 'rgba(0,0,0,0.25)', 6); if (o.open) rect(-90, -260, 180, 240, '#120a08'); [-180, 180].forEach(wx => { circle(wx, 20, 40, '#222'); circle(wx, 20, 14, '#777'); }); g.restore(); }
function train(T, o = {}) { const sh0 = o.move ? (T * 600) % 1200 : 0; for (let i = -2; i < 4; i++) railcar(i * 560 + 300 - (o.scroll ? sh0 : 0), 1500, 1.0, ['#8a3a2a', '#3a5a8a', '#7a6a2a'][(i + 3) % 3], { open: i === 0 }); rect(-300, 1540, W + 600, 20, '#555'); }
SC[45] = {
  hook: 'I jumped on a freight train out of the city', fact: 1, bed: 'wind', thumbShot: 7,
  sfx: [['thump', 0, 0.5, 1], ['steps', 0, 0.8, 0.6], ['crash', 4, 0, 1], ['boom', 4, 0.2, 0.8], ['creak', 6, 0, 1.2], ['tap', 6, 0.6, 1], ['tap', 6, 1.0, 1], ['sting', 9, 0, 1]],
  shots: [
    sh(0, (lt, T) => { plains(T); K.silhouetteCity(1150, '#0b0d16', 3); train(T, { scroll: 1, move: 1 }); fig({ x: lerp(-100, 300, ease(lt)), y: 1700, s: 1.4, ...HERO('#ff8a1f'), pose: () => C.runPose(T, 1), face: 'scared' }); }, { cam: [1.0, 1.08], cy: 1300 }),
    sh(1, (lt, T) => { plains(T); rect(-300, 1560, W + 600, 30, '#555'); for (let i = 0; i < 20; i++) rect(i * 90 - 200, 1580, 40, 20, '#3a2a1a'); railcar(lerp(1400, 600, ease(lt)), 1500, 1.0); line([[-300, 1620], [W + 300, 1620]], '#ffd23f', 6); label('1 MILE TO STOP', 1750, 100, '#ffd23f'); }, { hit: true }),
    sh(2, (lt, T) => { plains(T); for (let i = 0; i < 8; i++) fig({ x: 100 + i * 120, y: 1650 + (i % 2) * 40, s: 1.1, kind: 'zombie', pose: 'stand', face: 'zombie', look: [1, 0] }); rect(-300, 1690, W + 600, 14, '#777'); glow(1100, 1500, 400, 'rgba(255,240,180,A)', 0.6); }, { cam: [1.0, 1.1], cy: 1500 }),
    sh(3, (lt, T) => { plains(T); crowd(T, { n: 30, y0: 1150, y1: 1900, xc: 540, spread: 1400, sMin: 0.4, sMax: 1.3, adv: 0 }); }, { cam: [1.0, 1.08], cy: 1400 }),
    sh(4, (lt, T) => { plains(T); train(T, { scroll: 1, move: 1 }); for (let i = 0; i < 6; i++) { const k = (lt * 2 + i * 0.2) % 1; fig({ x: 200 + i * 150 + k * 300, y: 1700 - k * 400, s: 1.0, kind: 'zombie', pose: 'arms_up', face: 'zombie' }); } }, { shake: 9, hit: true }),
    sh(5, (lt, T) => { plains(T, { dawn: 1 }); rect(-300, -300, W + 600, 500, '#120a08'); rect(-300, 1500, W + 600, 800, '#120a08'); rect(-300, -300, 220, H + 600, '#120a08'); rect(860, -300, 520, H + 600, '#120a08'); fig({ x: 300, y: 1500, s: 1.6, ...HERO('#ff8a1f'), pose: 'sit', face: 'relief', look: [1, 0] }); }, { cam: [1.0, 1.06] }),
    sh(6, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#2a1a12'); for (let i = 0; i < 8; i++) line([[i * 150, 0], [i * 150, 200]], '#120a08', 10); fig({ x: 540, y: 1600, s: 2.2, ...HERO('#ff8a1f', { lampOn: true }), pose: 'stand', face: 'scared', look: [0, -1] }); for (let i = 0; i < 4; i++) { const x = 300 + i * 160 + Math.sin(T * 6 + i) * 20; line([[x, 150], [x + 20, 180]], '#93a08d', 8); } }, { cam: [1.0, 1.1], shake: 2 }),
    sh(7, (lt, T) => { plains(T, { dawn: 1 }); train(T, {}); for (let i = 0; i < 4; i++) fig({ x: 0 + i * 280, y: 1200, s: 1.0, kind: 'zombie', pose: 'lie', face: 'zombie', eyeGlow: '#ff3b3b' }); }, { cam: [1.0, 1.12], cy: 1300, hit: true }),
    sh(9, (lt, T) => { plains(T, { dawn: 1 }); train(T, {}); for (let i = 0; i < 4; i++) fig({ x: lerp(-300, 100, lt) + i * 220, y: 1200, s: 1.0, kind: 'zombie', pose: 'lie', face: 'zombie', eyeGlow: '#ff3b3b' }); fig({ x: 300, y: 1440, s: 0.9, ...HERO('#ff8a1f'), pose: 'scared', face: 'terrified', look: [-1, -1] }); }, { cam: [1.1, 1.2], cy: 1300 }),
    sh(10, (lt, T) => { plains(T, { dawn: 1 }); train(T, { scroll: 1, move: 1 }); }, { cam: [1.15, 1.0], cy: 1300 }),
  ],
};

// ---------- 46. Hot air balloon ----------
function balloon(x, y, s, T) { g.save(); g.translate(x, y + Math.sin(T * 0.8) * 10); g.scale(s, s); const cols = ['#e2382f', '#ffd23f', '#3a6ad0', '#ffd23f', '#e2382f']; for (let i = 0; i < 5; i++) { g.fillStyle = cols[i]; g.beginPath(); g.moveTo(0, 220); g.bezierCurveTo(-260 + i * 20, 100, -260 + i * 104, -360, 0 - 210 + i * 105, -300); g.lineTo(-105 + i * 105, -300); g.bezierCurveTo(-150 + i * 104, -360, 260 - (4 - i) * 20, 100, 0, 220); g.fill(); } g.fillStyle = '#e2382f'; g.beginPath(); g.ellipse(0, -40, 250, 300, 0, 0, 7); g.globalAlpha = 0.0; g.fill(); g.globalAlpha = 1; line([[-60, 220], [-50, 330]], '#5a3a1a', 5); line([[60, 220], [50, 330]], '#5a3a1a', 5); rect(-70, 330, 140, 90, '#8a5a2a'); g.restore(); }
function balloonSimple(x, y, s, T) { g.save(); g.translate(x, y + Math.sin(T * 0.8) * 10); g.scale(s, s); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#ffd23f' : '#e2382f'; g.beginPath(); g.moveTo(0, 240); g.quadraticCurveTo(-280 + i * 40, 60, -230 + i * 92, -260); g.quadraticCurveTo(-180 + i * 92, -360, -138 + i * 92, -260); g.quadraticCurveTo(-200 + i * 64 + 160, 60, 0, 240); g.fill(); } g.strokeStyle = '#111'; g.lineWidth = 5; g.beginPath(); g.ellipse(0, -60, 250, 300, 0, 0, 7); g.stroke(); line([[-60, 230], [-50, 330]], '#5a3a1a', 5); line([[60, 230], [50, 330]], '#5a3a1a', 5); rect(-70, 330, 140, 90, '#8a5a2a'); g.strokeStyle = '#111'; g.strokeRect(-70, 330, 140, 90); g.restore(); }
function farmland(T, o = {}) { sky(o.dusk ? '#ff8a5a' : '#5ab8ff', o.dusk ? '#ffd29a' : '#dff3ff', 1100); for (let i = 0; i < 4; i++) { const x = (i * 400 + T * 30) % 1500 - 200; ell(x, 300 + i * 120, 120, 40, 'rgba(255,255,255,0.9)'); } for (let r = 0; r < 6; r++) for (let c = 0; c < 5; c++) rect(c * 230 - 60, 1100 + r * 140, 225, 135, ['#6abf5a', '#c9b05a', '#4a9a4a', '#a08a4a'][(r + c) % 4]); if (o.city) K.silhouetteCity(1120, '#3a4a5a', 6); }
const windArrows = (T, dir = 1, a = 0.8) => { for (let i = 0; i < 6; i++) { const y = 300 + i * 140, x = ((T * 300 * dir + i * 260) % 1400 + 1400) % 1400 - 200; g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = 8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 120 * dir, y); g.moveTo(x + 120 * dir, y); g.lineTo(x + 90 * dir, y - 20); g.moveTo(x + 120 * dir, y); g.lineTo(x + 90 * dir, y + 20); g.stroke(); } };
SC[46] = {
  hook: 'I escaped in a hot air balloon', fact: 1, bed: 'wind', thumbShot: 5,
  sfx: [['hiss', 0, 0.5, 1], ['hiss', 3, 0.3, 0.8], ['whoosh', 7, 0, 1.1], ['hiss', 8, 0.2, 1], ['sting', 10, 0, 1], ['boom', 11, 0, 0.8]],
  shots: [
    sh(0, (lt, T) => { farmland(T, { city: 1 }); crowd(T, { n: 14, y0: 1500, y1: 1900, xc: 540, spread: 1100, sMin: 0.5, sMax: 1.0, adv: 0 }); balloonSimple(540, lerp(1100, 700, ease(lt)), 0.9, T); }, { cam: [1.0, 1.08], cy: 900 }),
    sh(1, (lt, T) => { farmland(T); balloonSimple(540, 760, 1.4, T); label("CAN'T STEER", 1680, 130, '#ffd23f'); }, { hit: true }),
    sh(2, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#5ab8ff'); windArrows(T, 1); windArrows(T * 0.8 + 3, -1, 0.5); g.save(); g.translate(0, -lt * 300); balloonSimple(540, 1100, 0.8, T); g.restore(); label('UP = NEW WIND', 1720, 100, '#ffffff'); }, {}),
    sh(3, (lt, T) => { farmland(T); windArrows(T, 1, 0.5); balloonSimple(lerp(300, 800, lt), 700, 0.9, T); g.save(); g.translate(lerp(300, 800, lt), 700); fig({ x: 0, y: 360, s: 0.4, ...HERO('#2a6ad0'), pose: 'stand', face: 'relief' }); g.restore(); }, { cam: [1.0, 1.06] }),
    sh(4, (lt, T) => { farmland(T); }, { cam: [1.1, 1.0], cy: 1300 }),
    sh(7, (lt, T) => { farmland(T, { dusk: 1 }); windArrows(T, -1, 0.9); balloonSimple(lerp(700, 500, lt), 700, 0.9, T); }, { cam: [1.0, 1.06], hit: true }),
    sh(8, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#ff8a5a'); balloonSimple(540, lerp(1100, 700, ease(lt)), 1.1, T); for (let i = 0; i < 6; i++) { const k = (T * 2 + i / 6) % 1; ell(540, lerp(1050, 600, ease(lt)) + 300 - k * 100, 20 + k * 30, 30, `rgba(255,170,60,${1 - k})`); } }, {}),
    sh(9, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#3a3a6a'); windArrows(T, -1, 0.9); windArrows(T + 1.3, -1, 0.6); label("THERE WASN'T ONE", 1700, 100, '#ffffff'); }, {}),
    sh(11, (lt, T) => { farmland(T, { dusk: 1, city: 1 }); windArrows(T, -1, 0.6); crowd(T, { n: 20, y0: 1500, y1: 1900, xc: 540, spread: 1200, sMin: 0.5, sMax: 1.1, adv: 0 }); balloonSimple(lerp(900, 600, lt), 600, 0.7, T); }, { cam: [1.0, 1.12], cy: 1100, hit: true }),
    sh(12, (lt, T) => { farmland(T, { dusk: 1 }); balloonSimple(540, 700, 0.9, T); }, { cam: [1.15, 1.0] }),
  ],
};

// ---------- 47. Gorilla enclosure ----------
function gorilla(x, y, s, T, o = {}) { g.save(); g.translate(x, y); g.scale(s, s); const beat = o.beat ? Math.sin(T * 14) : 0; g.fillStyle = '#2a2a2e'; g.beginPath(); g.ellipse(0, -220, 170, 200, 0, 0, 7); g.fill(); g.fillStyle = '#9aa0a8'; g.beginPath(); g.ellipse(0, -170, 120, 130, 0, 0, 7); g.globalAlpha = o.silver === false ? 0 : 0.35; g.fill(); g.globalAlpha = 1; circle(0, -440, 90, '#2a2a2e'); ell(0, -420, 62, 52, '#4a4a50'); circle(-24, -450, 9, '#fff'); circle(24, -450, 9, '#fff'); circle(-24, -450, 5, '#111'); circle(24, -450, 5, '#111'); ell(0, -405, 22, 12, '#2a2a2e'); const a = o.beat ? -1.2 + beat * 0.3 : 0.4; [-1, 1].forEach(sd => { g.save(); g.translate(sd * 150, -300); g.rotate(sd * (o.beat ? 0.9 + beat * 0.25 : 0.25)); g.fillStyle = '#2a2a2e'; g.beginPath(); g.roundRect(-45, 0, 90, 300, 40); g.fill(); g.restore(); }); [-80, 80].forEach(lx => { g.fillStyle = '#2a2a2e'; g.beginPath(); g.roundRect(lx - 50, -80, 100, 160, 30); g.fill(); }); if (o.bite) { circle(-190, -150, 22, '#8a1010'); } g.restore(); }
function enclosure(T, o = {}) { sky(o.night ? '#0b1530' : '#7fc8ff', o.night ? '#2a3a5a' : '#dff3ff', 1100); for (let i = 0; i < 8; i++) { g.fillStyle = o.night ? '#1a3a1a' : '#3a8a3a'; g.beginPath(); g.arc(i * 160, 1000, 160, P, 0); g.fill(); } g.fillStyle = o.night ? '#2a3a1a' : '#6a9a3a'; g.fillRect(-300, 1000, W + 600, 1100); rect(600, 900, 420, 260, o.night ? '#3a3a3a' : '#8a8a8a'); if (o.fence) { for (let i = 0; i < 24; i++) line([[i * 50 - 50, 1150], [i * 50 - 50, 1650]], '#888', 5); line([[-100, 1150], [W + 100, 1150]], '#888', 8); line([[-100, 1400], [W + 100, 1400]], '#888', 5); } }
SC[47] = {
  hook: 'I climbed into the gorilla enclosure', fact: 1, bed: 'drone', thumbShot: 4,
  sfx: [['thump', 0, 0.8, 1], ['creak', 3, 0.3, 1], ['crash', 4, 0.2, 0.9], ['thump', 5, 0.6, 1.2], ['thump', 5, 0.9, 1.2], ['thump', 5, 1.2, 1.2], ['heartbeat', 9, 0, 1], ['sting', 10, 0, 1]],
  shots: [
    sh(0, (lt, T) => { enclosure(T); fig({ x: lerp(100, 400, ease(lt)), y: lerp(1300, 1700, ease(lt)), s: 1.6, ...HERO('#ff8a1f'), pose: climbP, face: 'scared' }); }, { cam: [1.0, 1.08], cy: 1300 }),
    sh(1, (lt, T) => { enclosure(T); gorilla(560, 1700, 1.3, T); label('98% SAME DNA', 1780, 110, '#ffd23f'); }, { hit: true }),
    sh(2, (lt, T) => { enclosure(T, { night: 1 }); gorilla(800, 1600, 0.9, T); fig({ x: 220, y: 1700, s: 1.6, ...HERO('#ff8a1f'), pose: 'hide', face: 'scared', look: [1, 0] }); }, { cam: [1.0, 1.08], cy: 1300 }),
    sh(3, (lt, T) => { enclosure(T, { night: 1, fence: 1 }); for (let i = 0; i < 6; i++) fig({ x: 120 + i * 170 + Math.sin(T * 3 + i) * 15, y: 1500, s: 1.4, kind: 'zombie', pose: 'reach', face: 'zombie', eyeGlow: '#ff3b3b' }); }, { cam: [1.0, 1.1], cy: 1300, shake: 3 }),
    sh(5, (lt, T) => { enclosure(T, { night: 1 }); gorilla(540, 1800, 1.4, T, { beat: 1 }); }, { cam: [1.0, 1.1], cy: 1200, shake: 6, hit: true }),
    sh(6, (lt, T) => { enclosure(T, { night: 1, fence: 1 }); for (let i = 0; i < 6; i++) fig({ x: 120 + i * 170, y: lerp(1500, 1200, ease(lt)), s: lerp(1.4, 1.0, ease(lt)), kind: 'zombie', pose: () => C.walkPose(T + i, 0.5, true, -1), face: 'zombie' }); }, {}),
    sh(7, (lt, T) => { enclosure(T); gorilla(700, 1700, 1.0, T); fig({ x: 260, y: 1720, s: 1.6, ...HERO('#ff8a1f'), pose: 'sit', face: 'relief', look: [1, 0] }); label('3 DAYS', 1720, 120); }, { cam: [1.0, 1.06], cy: 1300 }),
    sh(8, (lt, T) => { enclosure(T, { night: 1 }); gorilla(lerp(800, 600, lt), 1700, 1.0, T, { bite: 1 }); }, { cam: [1.0, 1.1], cy: 1300 }),
    sh(9, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#1a2a1a'); g.save(); g.translate(540, 1000); g.scale(3, 3); g.fillStyle = '#2a2a2e'; g.beginPath(); g.roundRect(-60, -150, 120, 300, 50); g.fill(); circle(10, 0, 26, '#8a1010'); g.restore(); }, { hit: true }),
    sh(10, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#0b1530'); g.save(); g.translate(540, 1500); g.scale(2.6, 2.6); circle(0, -300, 90, '#2a2a2e'); ell(0, -280, 62, 52, '#4a4a50'); circle(-24, -310, 10, '#ff3b3b'); circle(24, -310, 10, '#ff3b3b'); glow(0, -310, 60, 'rgba(255,60,60,A)', 0.4); g.restore(); }, { cam: [1.0, 1.15], cy: 800 }),
    sh(11, (lt, T) => { enclosure(T, { night: 1 }); gorilla(760, 1700, 1.0, T, { bite: 1 }); fig({ x: 260, y: 1720, s: 1.6, ...HERO('#ff8a1f'), pose: 'scared', face: 'terrified', look: [1, 0] }); }, { cam: [1.15, 1.0], cy: 1300 }),
  ],
};

// ---------- 48. Cargo hold ----------
function hold(T, o = {}) { darkBG('#2a2f36', '#0d1014'); g.strokeStyle = '#4a525c'; g.lineWidth = 30; g.beginPath(); g.ellipse(540, 900, 640, 1000, 0, 0, 7); g.stroke(); for (let i = 0; i < 6; i++) line([[-100, 300 + i * 260], [W + 100, 300 + i * 260]], 'rgba(255,255,255,0.05)', 8); const bags = [[150, 1500, 260, 180, '#3a6ad0'], [430, 1520, 220, 160, '#e2382f'], [680, 1490, 280, 200, '#3a9a3a'], [260, 1340, 240, 160, '#ffd23f'], [600, 1330, 200, 150, '#8a5a9a']]; bags.forEach(([x, y, w, h, c]) => { g.fillStyle = c; g.beginPath(); g.roundRect(x - w / 2, y - h, w, h, 18); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 5; g.stroke(); rect(x - 30, y - h - 20, 60, 22, '#222'); }); if (o.crate !== false) { const j = o.shake ? Math.sin(T * 40) * 6 : 0; g.save(); g.translate(930 + j, 1500); rect(-130, -220, 260, 220, '#cfd6dc'); g.strokeStyle = '#111'; g.lineWidth = 6; g.strokeRect(-130, -220, 260, 220); for (let i = 0; i < 7; i++) line([[-100 + i * 33, -190], [-100 + i * 33, -40]], '#555', 5); if (o.eyes) { circle(-30, -120, 10, '#ff3b3b'); circle(30, -120, 10, '#ff3b3b'); glow(0, -120, 80, 'rgba(255,60,60,A)', 0.4); } g.restore(); } if (o.door) { const k = o.door; g.fillStyle = `rgba(255,240,200,${0.8 * k})`; g.fillRect(-300, -300, 500 * k, H + 600); } rect(-300, 1520, W + 600, 600, '#1a1e24'); }
function jetExt(T, o = {}) { sky(o.day ? '#5ab8ff' : '#0b1530', o.day ? '#dff3ff' : '#3a4a7a', 1300); rect(-300, 1300, W + 600, 900, '#4a4a52'); for (let i = 0; i < 6; i++) rect(i * 220 - 50, 1600, 120, 16, '#e8e2d0'); g.save(); g.translate(540, 1150); g.fillStyle = '#f2f4f6'; g.beginPath(); g.roundRect(-700, -120, 1400, 240, 120); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 6; g.stroke(); for (let i = 0; i < 14; i++) circle(-560 + i * 80, -40, 16, '#2a3a6a'); g.fillStyle = '#3a6ad0'; g.fillRect(-700, 20, 1400, 20); g.fillStyle = '#d0d4d8'; g.beginPath(); g.moveTo(-100, 40); g.lineTo(200, 360); g.lineTo(320, 360); g.lineTo(150, 40); g.fill(); ell(120, 200, 90, 60, '#9aa0a8'); if (o.engine) for (let i = 0; i < 6; i++) { const k = (T * 3 + i / 6) % 1; ell(40 - k * 400, 200, 40 + k * 60, 30, `rgba(200,200,220,${0.5 * (1 - k)})`); } g.restore(); }
SC[48] = {
  hook: 'I hid in the cargo hold of a plane', fact: 1, bed: 'hum', thumbShot: 10,
  sfx: [['steps', 0, 0.5, 0.7], ['riser', 3, 0, 1], ['boom', 3, 0.3, 0.7], ['thump', 5, 0.2, 1.2], ['creak', 6, 0, 1], ['creak', 10, 0, 1.2], ['sting', 11, 0, 1]],
  shots: [
    sh(0, (lt, T) => { jetExt(T); fig({ x: lerp(100, 400, ease(lt)), y: 1550, s: 1.3, ...HERO('#ff8a1f'), pose: () => C.runPose(T, 1), face: 'scared' }); }, { cam: [1.0, 1.08], cy: 1200 }),
    sh(1, (lt, T) => { hold(T, { crate: false }); for (let i = 0; i < 4; i++) { const k = (T * 0.4 + i / 4) % 1; glow(200 + i * 220, 900 - k * 100, 160, 'rgba(255,170,80,A)', 0.25 * (1 - k)); } label('HEATED', 900, 140, '#ffd23f'); label('PRESSURIZED', 1100, 110, '#ffffff'); }, { hit: true }),
    sh(2, (lt, T) => { hold(T); fig({ x: 450, y: 1340, s: 1.3, ...HERO('#ff8a1f', { lampOn: true }), pose: 'hide', face: 'neutral' }); }, { cam: [1.0, 1.1], cy: 1200 }),
    sh(3, (lt, T) => { jetExt(T, { engine: 1 }); }, { cam: [1.0, 1.1], cy: 1150, shake: 4 }),
    sh(5, (lt, T) => { jetExt(T, { day: 1 }); }, { cam: [1.1, 1.0], cy: 1150 }),
    sh(6, (lt, T) => { hold(T, { door: ease(lt) }); fig({ x: 450, y: 1340, s: 1.3, ...HERO('#ff8a1f'), pose: 'hide', face: 'scared', look: [-1, 0] }); }, { cam: [1.0, 1.06], hit: true }),
    sh(7, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#fff0c8'); fig({ x: 540, y: 1800, s: 2.6, kind: 'adult', pose: 'stand', face: 'happy', dress: '#ff8a1f', extra: (hd) => { rect(hd[0] - 60, hd[1] - 70, 120, 30, '#ffd23f'); } }); }, { cam: [1.0, 1.08] }),
    sh(8, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#fff0c8'); fig({ x: 540, y: 1800, s: 2.6, kind: 'adult', pose: 'stand', face: 'shock', look: [1, 0], dress: '#ff8a1f', extra: (hd) => { rect(hd[0] - 60, hd[1] - 70, 120, 30, '#ffd23f'); } }); }, { cam: [1.08, 1.15] }),
    sh(9, (lt, T) => { hold(T, { door: 0.5 }); }, { cam: [1.3, 1.5], cx: 930, cy: 1350 }),
    sh(10, (lt, T) => { hold(T, { door: 0.5, shake: 1 }); }, { cam: [1.5, 1.6], cx: 930, cy: 1350, shake: 3 }),
    sh(11, (lt, T) => { hold(T, { door: 0.3, shake: 1, eyes: 1 }); }, { cam: [1.6, 1.8], cx: 930, cy: 1380, hit: true }),
    sh(12, (lt, T) => { hold(T, { door: 0.5, eyes: 1 }); fig({ x: 450, y: 1340, s: 1.3, ...HERO('#ff8a1f'), pose: 'hide', face: 'terrified', look: [1, 0] }); }, { cam: [1.15, 1.0], cy: 1200 }),
  ],
};

// ---------- 49. Bee farm ----------
function beeFarm(T, o = {}) { sky(o.dusk ? '#ff9a5a' : '#8fd0ff', o.dusk ? '#ffe0a0' : '#f4fbff', 1100); C.hills(1100, '#7abf5a', 40, 1); g.fillStyle = '#9ad06a'; g.fillRect(-300, 1150, W + 600, 900); if (o.house) { rect(760, 850, 260, 240, '#f2efe6'); g.fillStyle = '#c0392b'; g.beginPath(); g.moveTo(740, 860); g.lineTo(890, 740); g.lineTo(1040, 860); g.fill(); rect(860, 960, 60, 130, '#5a3a1a'); } for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) { const x = 120 + c * 200 + (r % 2) * 60, y = 1300 + r * 200; for (let k = 0; k < 3; k++) rect(x - 60, y - 60 - k * 46, 120, 44, k % 2 ? '#f4e0a0' : '#e9c86a'); rect(x - 70, y - 200, 140, 16, '#fff'); } if (o.flowers) for (let i = 0; i < 30; i++) circle((i * 97) % W, 1200 + (i * 53) % 700, 8, ['#ff6a8a', '#ffd23f', '#fff'][i % 3]); }
function bees(T, x, y, n, rad, a = 1) { for (let i = 0; i < n; i++) { const t = T * (1.5 + (i % 5) * 0.3) + i; const bx = x + Math.cos(t) * rad * (0.4 + (i % 7) / 10) + Math.sin(t * 2.3) * 20, by = y + Math.sin(t * 1.3) * rad * 0.6 * (0.4 + (i % 5) / 8); g.globalAlpha = a; ell(bx, by, 9, 6, '#ffd23f'); line([[bx - 3, by - 6], [bx - 3, by + 6]], '#111', 3); ell(bx - 2, by - 8, 6, 4, 'rgba(255,255,255,0.8)'); g.globalAlpha = 1; } }
SC[49] = {
  hook: 'I hid on a bee farm with 40 hives', fact: 1, bed: 'wind', thumbShot: 9,
  sfx: [['electric', 0, 0.2, 0.8], ['electric', 5, 0, 1.2], ['electric', 6, 0, 1.2], ['steps', 4, 0, 1], ['electric', 10, 0, 1.2], ['sting', 11, 0, 1], ['heartbeat', 12, 0, 1]],
  shots: [
    sh(0, (lt, T) => { beeFarm(T, { house: 1 }); bees(T, 540, 1100, 30, 400, 0.9); fig({ x: 540, y: 1750, s: 1.6, ...HERO('#ffd23f'), pose: 'stand', face: 'neutral' }); }, { cam: [1.0, 1.08], cy: 1300 }),
    sh(1, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#ffd23f'); circle(540, 1000, 300, '#fff', '#111', 14); circle(440, 950, 30, '#111'); circle(640, 950, 30, '#111'); g.strokeStyle = '#111'; g.lineWidth = 14; g.beginPath(); g.arc(540, 1040, 120, 0.3, P - 0.3); g.stroke(); bees(T, 540, 1000, 14, 380); label('BEES KNOW FACES', 1700, 100, '#ffffff'); }, { hit: true }),
    sh(2, (lt, T) => { beeFarm(T, { flowers: 1 }); bees(T, 540, 1300, 20, 200); fig({ x: 540, y: 1750, s: 2.0, ...HERO('#ffd23f'), pose: 'stand', face: 'happy' }); }, { cam: [1.0, 1.08], cy: 1300 }),
    sh(4, (lt, T) => { beeFarm(T, { dusk: 1, house: 1 }); crowd(T, { n: 14, y0: 1150, y1: 1900, xc: 540, spread: 1200, sMin: 0.4, sMax: 1.2, adv: 0.006 }); label('DAY 8', 800, 130); }, { cam: [1.0, 1.08], cy: 1300 }),
    sh(5, (lt, T) => { beeFarm(T, { dusk: 1 }); bees(T, 540, 1200, 120, 500); for (let i = 0; i < 4; i++) fig({ x: 180 + i * 240, y: 1700, s: 1.6, kind: 'zombie', pose: () => C.walkPose(T + i, 0.4, true, 1), face: 'zombie' }); }, { cam: [1.0, 1.1], cy: 1300, hit: true }),
    sh(7, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#ff9a5a'); fig({ x: 540, y: 1850, s: 3.4, kind: 'zombie', pose: 'stand', face: 'zombie' }); bees(T, 540, 900, 80, 260); }, { cam: [1.0, 1.08] }),
    sh(8, (lt, T) => { beeFarm(T, { dusk: 1 }); bees(T, 540, 1300, 160, 600); for (let i = 0; i < 5; i++) fig({ x: lerp(-100, 1100, (lt + i * 0.2) % 1), y: 1700 + (i % 2) * 60, s: 1.4, kind: 'zombie', pose: () => C.walkPose(T + i, 0.4, true, 1), face: 'zombie' }); }, {}),
    sh(9, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#1a1a1a'); label("THEY DON'T", 800, 120); label('FEEL STINGS', 980, 140, '#ffd23f'); }, { hit: true }),
    sh(10, (lt, T) => { beeFarm(T, { dusk: 1, house: 1 }); bees(T, 540, 1150, 200, 600); }, { cam: [1.0, 1.08], shake: 2 }),
    sh(11, (lt, T) => { beeFarm(T, { dusk: 1, house: 1 }); bees(T, 540, 1300, 160, 350); fig({ x: 540, y: 1750, s: 2.0, ...HERO('#ffd23f'), pose: 'scared', face: 'terrified' }); }, { cam: [1.0, 1.12], cy: 1300 }),
    sh(13, (lt, T) => { beeFarm(T, { dusk: 1, house: 1 }); bees(T, lerp(300, 700, lt), 1400, 160, 300); fig({ x: lerp(200, 700, lt), y: 1750, s: 1.6, ...HERO('#ffd23f'), pose: () => C.runPose(T, 1), face: 'terrified' }); }, { cam: [1.15, 1.0], cy: 1300 }),
  ],
};

// ---------- 50. Space shuttle ----------
function hangar(T, o = {}) { darkBG('#1a2236', '#06080f'); for (let i = 0; i < 6; i++) { glow(180 + i * 160, 150, 200, 'rgba(200,220,255,A)', 0.15); rect(170 + i * 160, 140, 30, 20, '#dde'); } rect(-300, 1650, W + 600, 600, '#2a2f3a'); g.save(); g.translate(540, 1100); g.rotate(-0.12); g.fillStyle = '#f4f6f8'; g.beginPath(); g.moveTo(-520, 60); g.quadraticCurveTo(-560, -60, -420, -100); g.lineTo(380, -100); g.lineTo(520, -40); g.lineTo(520, 60); g.closePath(); g.fill(); g.fillStyle = '#1a1a1a'; g.beginPath(); g.moveTo(-520, 60); g.lineTo(520, 60); g.lineTo(500, 110); g.lineTo(-460, 110); g.fill(); g.fillStyle = '#f4f6f8'; g.beginPath(); g.moveTo(320, -100); g.lineTo(480, -360); g.lineTo(540, -360); g.lineTo(500, -100); g.fill(); g.fillStyle = '#e8eaec'; g.beginPath(); g.moveTo(-100, 60); g.lineTo(300, 260); g.lineTo(420, 260); g.lineTo(300, 60); g.fill(); rect(-430, -90, 90, 50, o.lit ? '#7fe3ff' : '#1b2533'); if (o.lit) glow(-385, -65, 200, 'rgba(120,220,255,A)', 0.6); g.restore(); }
function cockpit(T, o = {}) { darkBG('#0d1018', '#05060a'); rect(-300, 200, W + 600, 500, '#1b2533'); for (let i = 0; i < 40; i++) rect((i * 61) % W, 220 + (i * 37) % 460, 3, 3, 'rgba(255,255,255,0.5)'); rect(-300, 700, W + 600, 1400, '#2a2f3a'); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const x = 90 + c * 240, y = 800 + r * 190; rect(x, y, 200, 150, '#0a0d12'); if (o.lit) { rect(x + 10, y + 10, 180, 130, '#0a3a2a'); for (let k = 0; k < 5; k++) rect(x + 20, y + 20 + k * 24, 40 + ((T * 50 + k * 30 + c * 20) % 140), 10, '#3cff8a'); } } for (let i = 0; i < 30; i++) circle(80 + (i * 33) % 920, 1420 + Math.floor(i / 28) * 40, 10, ['#ff3b3b', '#ffd23f', '#3cff8a'][i % 3]); }
SC[50] = {
  hook: 'I hid inside the space shuttle', fact: 1, bed: 'hum', thumbShot: 8,
  sfx: [['steps', 0, 0.3, 0.7], ['hiss', 1, 0.5, 0.8], ['thump', 3, 0.3, 1.1], ['click', 4, 0, 1], ['static', 6, 0, 1], ['static', 8, 0, 0.8], ['sting', 9, 0, 1]],
  shots: [
    sh(0, (lt, T) => { hangar(T); fig({ x: lerp(100, 300, ease(lt)), y: 1750, s: 1.4, ...HERO('#ff8a1f', { lampOn: true }), pose: () => C.walkPose(T, 0.7), face: 'scared' }); }, { cam: [1.0, 1.08], cy: 1200 }),
    sh(1, (lt, T) => { darkBG('#120808', '#000'); const heat = clamp(1 - lt * 1.5); g.fillStyle = `rgb(${Math.round(40 + 215 * heat)},${Math.round(40 + 120 * heat)},${Math.round(40 + 20 * heat)})`; g.beginPath(); g.roundRect(340, 800, 400, 260, 20); g.fill(); glow(540, 930, 400, 'rgba(255,140,40,A)', 0.6 * heat); [[330, 930], [750, 930]].forEach(([x, y], i) => { circle(x, y, 40, '#fff', '#111', 6); line([[x + (i ? 30 : -30), y], [x + (i ? 300 : -300), y + 400]], '#111', 26); }); label('2,000°F', 1700, 150, '#ff8a1f'); }, { hit: true }),
    sh(2, (lt, T) => { hangar(T); crowd(T, { n: 10, y0: 1650, y1: 1900, xc: 540, spread: 1100, sMin: 0.6, sMax: 1.1, adv: 0 }); }, { cam: [1.0, 1.08], cy: 1300 }),
    sh(3, (lt, T) => { cockpit(T); fig({ x: 540, y: 1900, s: 2.4, ...HERO('#ff8a1f'), pose: 'sit', face: 'relief' }); }, { cam: [1.0, 1.06] }),
    sh(4, (lt, T) => { cockpit(T, { lit: 1 }); fig({ x: 540, y: 1900, s: 2.4, ...HERO('#ff8a1f'), pose: 'sit', face: 'shock' }); }, { cam: [1.0, 1.1], hit: true }),
    sh(5, (lt, T) => { cockpit(T, { lit: 1 }); }, { cam: [1.2, 1.3], cy: 950 }),
    sh(6, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#0a3a2a'); for (let i = 0; i < 40; i++) { const h = 40 + Math.abs(Math.sin(T * 9 + i)) * 300; rect(40 + i * 25, 960 - h / 2, 14, h, '#3cff8a'); } }, {}),
    sh(8, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#0a3a2a'); label('"WE SEE YOU."', 900, 140, '#3cff8a'); }, { hit: true }),
    sh(9, (lt, T) => { hangar(T, { lit: 1 }); crowd(T, { n: 24, y0: 1600, y1: 1950, xc: 540, spread: 1300, sMin: 0.6, sMax: 1.3, adv: 0 }); }, { cam: [1.0, 1.12], cy: 1300 }),
    sh(10, (lt, T) => { cockpit(T, { lit: 1 }); fig({ x: 540, y: 1900, s: 2.4, ...HERO('#ff8a1f'), pose: 'sit', face: 'terrified' }); }, { cam: [1.15, 1.0] }),
  ],
};

// ---------- 51. Giant sequoia ----------
function forest(T, o = {}) { sky(o.smoke ? '#8a5a3a' : '#5ab8ff', o.smoke ? '#e0a070' : '#dff3ff', 1400); for (let i = 0; i < 10; i++) { const x = i * 130 - 40; rect(x, 0, 70, 1500, o.smoke ? '#4a2a1a' : '#6a3a2a'); g.fillStyle = o.smoke ? '#3a4a2a' : '#2f6b3a'; g.beginPath(); g.moveTo(x + 35, -100); g.lineTo(x - 80, 500); g.lineTo(x + 150, 500); g.fill(); } g.fillStyle = o.smoke ? '#5a4a2a' : '#5a7a3a'; g.fillRect(-300, 1500, W + 600, 700); if (o.smoke) for (let i = 0; i < 14; i++) { const k = (T * 0.15 + i / 14) % 1; circle((i * 137) % W, 1500 - k * 1500, 120 + k * 150, `rgba(120,110,100,${0.35 * (1 - k)})`); } }
function sequoia(T, o = {}) { forest(T, o); g.fillStyle = '#8a3a1a'; g.beginPath(); g.moveTo(140, 1650); g.lineTo(260, -300); g.lineTo(820, -300); g.lineTo(940, 1650); g.fill(); for (let i = 0; i < 9; i++) line([[220 + i * 80, -300], [180 + i * 90, 1650]], 'rgba(60,20,10,0.4)', 10); g.fillStyle = '#1a0a05'; g.beginPath(); g.moveTo(380, 1650); g.quadraticCurveTo(540, 900, 700, 1650); g.fill(); if (o.hero) fig({ x: 540, y: 1640, s: 1.4, ...HERO('#ff8a1f', { lampOn: true }), pose: o.pose || 'sit', face: o.face || 'relief' }); if (o.fire) for (let i = 0; i < 12; i++) { const f = Math.sin(T * 10 + i) * 30; g.fillStyle = i % 2 ? '#ffb02a' : '#ff5a1a'; g.beginPath(); g.moveTo(i * 100 - 60, 1700); g.lineTo(i * 100 - 20 + f, 1480 - (i % 3) * 60); g.lineTo(i * 100 + 30, 1700); g.fill(); } }
SC[51] = {
  hook: 'I hid inside a giant sequoia tree', fact: 2, bed: 'wind', thumbShot: 9,
  sfx: [['creak', 0, 0.8, 0.8], ['steps', 4, 0, 0.8], ['hiss', 6, 0, 1], ['crash', 7, 0.3, 0.8], ['heartbeat', 9, 0, 1.1], ['sting', 9, 0.4, 1]],
  shots: [
    sh(0, (lt, T) => sequoia(T), { cam: [1.0, 1.1], cy: 900 }),
    sh(1, (lt, T) => sequoia(T, { hero: 1 }), { cam: [1.2, 1.35], cy: 1350 }),
    sh(2, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#8a3a1a'); for (let i = 0; i < 12; i++) line([[i * 100, 0], [i * 100 - 40, H]], 'rgba(60,20,10,0.5)', 14); rect(0, 900, 300, 400, '#4a1a08'); line([[320, 900], [320, 1300]], '#fff', 8); label('2 FEET THICK', 1700, 120, '#ffd23f'); }, { hit: true }),
    sh(3, (lt, T) => { sequoia(T, { fire: 1, smoke: 1 }); label('FIRE PROOF', 1720, 120, '#ffffff'); }, {}),
    sh(4, (lt, T) => { forest(T); crowd(T, { n: 20, y0: 1450, y1: 1950, xc: 540, spread: 1300, sMin: 0.6, sMax: 1.3, adv: 0.005 }); }, { cam: [1.0, 1.08], cy: 1300 }),
    sh(5, (lt, T) => { sequoia(T, { hero: 1, face: 'determined' }); for (let i = 0; i < 4; i++) fig({ x: 120 + i * 280 + (i > 1 ? 300 : 0), y: 1800, s: 1.3, kind: 'zombie', pose: 'stand', face: 'zombie' }); }, { cam: [1.0, 1.08], cy: 1300 }),
    sh(6, (lt, T) => { sequoia(T, { smoke: 1, hero: 1, face: 'scared' }); }, { cam: [1.1, 1.2], cy: 1350 }),
    sh(7, (lt, T) => { forest(T, { smoke: 1 }); sequoia(T, { fire: 1, smoke: 1 }); fig({ x: 980, y: 1750, s: 1.2, kind: 'adult', pose: 'hold', face: 'determined', dress: '#3a6a3a', held: (p) => { circle(p[0], p[1] - 30, 18, '#ffb02a'); glow(p[0], p[1] - 30, 60, 'rgba(255,170,40,A)', 0.6); } }); }, { cam: [1.0, 1.08], cy: 1300, hit: true }),
    sh(8, (lt, T) => sequoia(T, { fire: 1, smoke: 1 }), { cam: [1.0, 1.06] }),
    sh(9, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#1a0a05'); g.fillStyle = `rgba(255,90,20,${0.15 + 0.35 * lt})`; g.fillRect(-300, -300, W + 600, H + 600); fig({ x: 540, y: 1700, s: 2.4, ...HERO('#ff8a1f', { lampOn: true }), pose: 'scared', face: 'terrified' }); for (let i = 0; i < 6; i++) { const k = (T * 0.6 + i / 6) % 1; line([[200 + i * 140, 1800 - k * 900], [220 + i * 140, 1760 - k * 900]], `rgba(255,200,120,${1 - k})`, 6); } }, { shake: 3 }),
    sh(10, (lt, T) => sequoia(T, { fire: 1, smoke: 1, hero: 1, pose: 'hide', face: 'terrified' }), { cam: [1.15, 1.0], cy: 1300 }),
  ],
};

// ---------- 52. Aircraft carrier ----------
function harbor(T, o = {}) { sky(o.night ? '#0b1530' : '#5ab8ff', o.night ? '#3a4a7a' : '#dff3ff', 1000); C.water(1000, T, '#1a6a9a', '#05233a'); g.fillStyle = '#6a737c'; g.beginPath(); g.moveTo(-200, 1000); g.lineTo(1250, 980); g.lineTo(1150, 1300); g.lineTo(-100, 1300); g.fill(); rect(-200, 940, 1450, 50, '#7a838c'); rect(700, 700, 180, 250, '#7a838c'); rect(760, 620, 60, 90, '#5a636c'); g.fillStyle = '#fff'; g.font = '70px "Anton"'; g.fillText('72', 300, 1200); if (o.gangway) { line([[0, 1500], [200, 1000]], '#999', 20); } }
function flightDeck(T, o = {}) { sky(o.night ? '#0b1530' : '#ff9a5a', o.night ? '#3a4a7a' : '#ffe0a0', 900); rect(-300, 900, W + 600, 1100, '#4a4f56'); for (let i = 0; i < 12; i++) rect(520, 950 + i * 90, 40, 50, '#ffd23f'); line([[540, 900], [540, H + 100]], '#e8e2d0', 8); g.save(); g.translate(540, 1300); g.fillStyle = '#9aa2aa'; g.beginPath(); g.moveTo(0, -420); g.lineTo(70, -200); g.lineTo(80, 200); g.lineTo(-80, 200); g.lineTo(-70, -200); g.fill(); g.beginPath(); g.moveTo(-60, -40); g.lineTo(-330, 120); g.lineTo(-330, 170); g.lineTo(-60, 100); g.fill(); g.beginPath(); g.moveTo(60, -40); g.lineTo(330, 120); g.lineTo(330, 170); g.lineTo(60, 100); g.fill(); ell(0, -220, 40, 80, o.pilot ? '#1b2533' : '#7fd0ff'); if (o.pilot) { circle(0, -220, 26, '#93a08d', '#111', 3); circle(-8, -224, 4, '#ff3b3b'); circle(8, -224, 4, '#ff3b3b'); } g.restore(); if (o.steam) for (let i = 0; i < 8; i++) { const k = (T * 0.6 + i / 8) % 1; circle(540 + Math.sin(i) * 60, 1700 - k * 300, 60 + k * 80, `rgba(255,255,255,${0.4 * (1 - k)})`); } }
SC[52] = {
  hook: 'I hid on an aircraft carrier', fact: 1, bed: 'wind', thumbShot: 8,
  sfx: [['thump', 0, 0.6, 0.8], ['riser', 1, 0.3, 0.8], ['steps', 5, 0, 1.1], ['steps', 7, 0, 1], ['hiss', 8, 0, 1], ['heartbeat', 10, 0, 1], ['sting', 12, 0, 1.1]],
  shots: [
    sh(0, (lt, T) => { harbor(T); fig({ x: lerp(-100, 150, ease(lt)), y: lerp(1500, 1150, ease(lt)), s: 0.9, ...HERO('#ff8a1f'), pose: () => C.runPose(T, 1), face: 'scared' }); line([[0, 1500], [200, 1000]], '#999', 20); }, { cam: [1.0, 1.08], cy: 1100 }),
    sh(1, (lt, T) => { flightDeck(T, { steam: 1 }); g.save(); g.translate(0, -ease(lt) * 1500); g.restore(); label('0 TO 165 MPH', 1700, 120, '#ffd23f'); C.textBox('IN 2 SECONDS', W / 2, 1830, 80, '#fff', '#000', 14, 'Anton'); }, { hit: true, shake: 3 }),
    sh(2, (lt, T) => { flightDeck(T); fig({ x: 300, y: 1750, s: 1.8, ...HERO('#ff8a1f'), pose: 'stand', face: 'sad', look: [1, -0.5] }); }, { cam: [1.0, 1.06], cy: 1300 }),
    sh(4, (lt, T) => { darkBG('#3a3f46', '#15181c'); for (let i = 0; i < 6; i++) line([[i * 200, 0], [i * 200, H]], '#22262b', 30); rect(-300, 1650, W + 600, 600, '#2a2f36'); circle(860, 300, 26, '#ff3b3b'); glow(860, 300, 150, 'rgba(255,60,60,A)', 0.4); fig({ x: 540, y: 1700, s: 2.0, ...HERO('#ff8a1f', { lampOn: true }), pose: 'sit', face: 'neutral' }); label('BELOW DECK', 800, 100, '#ffd23f'); }, { cam: [1.0, 1.06] }),
    sh(5, (lt, T) => { harbor(T, { night: 1, gangway: 1 }); crowd(T, { n: 20, y0: 1300, y1: 1900, xc: 200, spread: 700, sMin: 0.4, sMax: 1.1, adv: 0.02, dir: 1 }); }, { cam: [1.0, 1.1], cy: 1200, hit: true }),
    sh(7, (lt, T) => { flightDeck(T, { night: 1 }); fig({ x: lerp(100, 400, ease(lt)), y: 1800, s: 1.8, ...HERO('#ff8a1f'), pose: () => C.runPose(T, 1), face: 'terrified' }); }, { cam: [1.0, 1.06], cy: 1300 }),
    sh(8, (lt, T) => { flightDeck(T, { night: 1, steam: 1 }); }, { cam: [1.0, 1.12], cy: 1200 }),
    sh(9, (lt, T) => { flightDeck(T, { night: 1, pilot: 1 }); }, { cam: [1.5, 1.7], cy: 1080 }),
    sh(10, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#1b2533'); fig({ x: 540, y: 1900, s: 4.0, kind: 'zombie', pose: 'sit', face: 'zombie', eyeGlow: '#ff3b3b', still: true, extra: (hd, s2, hip, arms, sc) => { g.fillStyle = '#3a4a2a'; g.beginPath(); g.arc(hd[0], hd[1] - 10 * sc, 46 * sc, P, 0); g.fill(); } }); }, { cam: [1.0, 1.06], hit: true }),
    sh(12, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#1b2533'); rect(200, 1100, 680, 500, '#2a2f36'); line([[540, 1500], [540 + lerp(-60, 120, ease(lt)), 1150]], '#999', 30); circle(540 + lerp(-60, 120, ease(lt)), 1140, 40, '#c33'); g.save(); g.translate(lerp(150, 480, ease(lt)), 1200); g.scale(2, 2); line([[-200, 0], [0, 0]], '#2a2f2a', 26); circle(10, 0, 26, '#93a08d', '#0c0c0c', 4); g.restore(); }, { cam: [1.0, 1.12], cy: 1250 }),
    sh(13, (lt, T) => { flightDeck(T, { night: 1, pilot: 1, steam: 1 }); }, { cam: [1.15, 1.0], cy: 1200 }),
  ],
};

module.exports = SC;
