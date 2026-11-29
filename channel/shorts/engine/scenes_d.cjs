// Shorts 31-42: the "I Hid Inside..." batch. Bright, single-colour worlds (what performed best).
const C = require('./core.cjs');
const K = require('./kit.cjs');
const { W, H, g, clamp, ease, lerp, line, rect, circle, ell, vgrad, rgrad, glow, fig, crowd, P } = C;
const { sh, HERO, bigWord, darkBG } = K;
const SC = {};
const label = (t, y, size = 110, col = '#ffffff') => C.textBox(t, W / 2, y, size, col, '#000', 16, 'Anton');

// ---------- 31. Shark tank catwalk ----------
function tankSide(T, o = {}) { // tank seen through the glass
  g.fillStyle = vgrad(0, H, [[0, '#1aa3c9'], [0.55, '#0b5f86'], [1, '#04253a']]); g.fillRect(-300, -300, W + 600, H + 600);
  for (let i = 0; i < 12; i++) { g.fillStyle = 'rgba(220,250,255,0.07)'; g.beginPath(); g.moveTo(i * 120 + Math.sin(T + i) * 40, -100); g.lineTo(i * 120 + 90, 1500); g.lineTo(i * 120 - 40, 1500); g.fill(); }
  rect(-300, 1700, W + 600, 400, '#d9c79a'); for (let i = 0; i < 14; i++) ell(i * 90, 1720, 40, 14, '#c7b383');
  if (!o.noSharks) { K.shark(lerp(-300, 1400, (T * 0.07) % 1), 1000, 1.3, 1); K.shark(lerp(1400, -300, (T * 0.05 + 0.4) % 1), 1380, 1.0, -1); }
  // catwalk at the top
  rect(-300, 600, W + 600, 34, '#f2c230'); for (let i = 0; i < 24; i++) rect(i * 52 - 20, 634, 8, 60, '#c99a1a'); rect(-300, 470, W + 600, 10, '#f2c230'); for (let i = 0; i < 12; i++) rect(i * 100, 470, 8, 130, '#f2c230');
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(-300, 760, W + 600, 6); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(-300, -300, W + 600, 900);
}
function tankTop(T, o = {}) { // looking straight down from the catwalk
  g.fillStyle = rgrad(540, 1000, 50, 1100, [[0, '#2bb6dc'], [1, '#063e5c']]); g.fillRect(-300, -300, W + 600, H + 600);
  for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(230,255,255,0.12)'; g.lineWidth = 5; g.beginPath(); for (let x = -50; x < W + 50; x += 30) g.lineTo(x, 200 + i * 200 + Math.sin(x / 70 + T * 1.6 + i) * 14); g.stroke(); }
  const a = o.circle !== undefined ? o.circle : T * 0.6;
  for (let k = 0; k < (o.n || 2); k++) { const ang = a + k * P; const x = 540 + Math.cos(ang) * 300, y = 1100 + Math.sin(ang) * 260; g.save(); g.translate(x, y); g.rotate(ang + P / 2); g.fillStyle = '#3d5566'; g.beginPath(); g.ellipse(0, 0, 40, 150, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-90, -10); g.lineTo(0, -40); g.lineTo(90, -10); g.fill(); g.beginPath(); g.moveTo(0, 130); g.lineTo(-40, 200); g.lineTo(40, 200); g.fill(); g.restore(); }
  if (o.stop) { g.save(); g.translate(540, 1050); g.fillStyle = '#3d5566'; g.beginPath(); g.ellipse(0, 0, 44, 160, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-100, -10); g.lineTo(0, -45); g.lineTo(100, -10); g.fill(); g.restore(); }
  // catwalk grating
  rect(330, -300, 420, H + 600, 'rgba(242,194,48,0.92)'); for (let y = -300; y < H + 300; y += 46) rect(330, y, 420, 8, '#c99a1a'); rect(320, -300, 14, H + 600, '#8a6a10'); rect(746, -300, 14, H + 600, '#8a6a10');
}
SC[31] = {
  hook: 'There is a catwalk above the shark tank', fact: 2, bed: 'underwater', thumbShot: 9,
  sfx: [['heartbeat', 3, 0.2, 1], ['splash', 4, 0.3, 1], ['splash', 4, 1.3, 0.8], ['heartbeat', 9, 0, 1.1], ['sting', 10, 0, 1]],
  shots: [
    sh(0, (lt, T) => { tankSide(T); fig({ x: 540, y: 602, s: 1.3, ...HERO('#ff8a1f'), pose: 'hide', face: 'scared', look: [0, 1] }); }, { cam: [1.0, 1.12], cy: 600 }),
    sh(1, (lt, T) => { tankSide(T); fig({ x: lerp(-60, 540, ease(lt * 1.6)), y: 602, s: 1.3, ...HERO('#ff8a1f'), pose: () => C.runPose(T, 1), face: 'determined' }); }, { cam: [1.2, 1.25], cy: 700, sfx: ['whoosh'] }),
    sh(2, (lt, T) => { tankSide(T, { noSharks: true }); K.shark(540, 1000, 2.4, 1); for (let i = 0; i < 4; i++) { const r = 80 + ((T * 160 + i * 70) % 280); g.strokeStyle = `rgba(255,240,120,${1 - r / 360})`; g.lineWidth = 8; g.beginPath(); g.arc(250, 990, r, -0.9, 0.9); g.stroke(); } label('IT FEELS YOUR HEARTBEAT', 1680, 86, '#ffe14a'); }, { hit: true }),
    sh(3, (lt, T) => { tankTop(T); fig({ x: 640, y: 980, s: 2.0, ...HERO('#ff8a1f'), pose: 'lie', face: 'scared', look: [0, 1] }); }, { cam: [1.0, 1.1] }),
    sh(4, (lt, T) => { tankSide(T); for (let i = 0; i < 3; i++) { const k = clamp(lt * 1.6 - i * 0.3); if (k <= 0) continue; fig({ x: 260 + i * 260, y: lerp(760, 1650, ease(k)), s: 1.3, kind: 'zombie', pose: 'arms_up', look: [0, -1], lean: Math.sin(T * 2 + i) * 10 }); if (k > 0.05 && k < 0.25) circle(260 + i * 260, 780, 70 * (k / 0.25), null, 'rgba(255,255,255,0.7)', 6); } }, { cam: [1.0, 1.08] }),
    sh(5, (lt, T) => { tankSide(T, { noSharks: true }); fig({ x: 540, y: 1700, s: 1.6, kind: 'zombie', pose: 'lie' }); fig({ x: 300, y: 1690, s: 1.4, kind: 'zombie', pose: 'sit' }); K.shark(lerp(-200, 1300, lt), 1150, 1.4, 1); }, { cam: [1.05, 1.0] }),
    sh(6, (lt, T) => { darkBG('#03141f', '#000'); g.strokeStyle = '#3cff8a'; g.lineWidth = 10; g.beginPath(); g.moveTo(0, 960); g.lineTo(W, 960); g.stroke(); label('NO HEARTBEAT', 700, 120, '#3cff8a'); }, { hit: true, sfx: [['tick', 0.1, 0.6]] }),
    sh(7, (lt, T) => { tankTop(T, { n: 1, circle: T * 0.6 }); fig({ x: 640, y: 980, s: 2.0, ...HERO('#ff8a1f'), pose: 'lie', face: 'terrified', look: [0, 1] }); }, { cam: [1.0, 1.06], sfx: ['whoosh'] }),
    sh(9, (lt, T) => { tankTop(T, { n: 0, stop: true }); fig({ x: 640, y: 980, s: 2.0, ...HERO('#ff8a1f'), pose: 'lie', face: 'terrified', look: [0, 1] }); }, { cam: [1.1, 1.3], cy: 1000, hit: true, shake: 4 }),
    sh(10, (lt, T) => { tankSide(T, { noSharks: true }); K.shark(lerp(1300, 760, ease(lt)), 1250, 1.6, -1); fig({ x: 340, y: 1180, s: 1.6, kind: 'kid', pose: 'swim', T, dress: '#e94b3c', face: 'terrified', look: [1, 0] }); }, { cam: [1.0, 1.15], cy: 1150 }),
    sh(11, (lt, T) => { tankSide(T); fig({ x: 540, y: 602, s: 1.3, ...HERO('#ff8a1f'), pose: 'hide', face: 'scared', look: [0, 1] }); }, { cam: [1.15, 1.0], cy: 700 }),
  ],
};

// ---------- 32. Ski gondola ----------
function mountain(T, o = {}) {
  const dawn = o.dawn || 0;
  g.fillStyle = vgrad(0, 1100, [[0, dawn ? '#ff9a6a' : '#0d1a3a'], [1, dawn ? '#ffe2b0' : '#3a5a8a']]); g.fillRect(-300, -300, W + 600, 1500);
  if (!dawn) { C.moon(860, 260, 60); }
  g.fillStyle = '#f4f8ff'; g.beginPath(); g.moveTo(-300, 900); g.lineTo(200, 520); g.lineTo(520, 760); g.lineTo(820, 420); g.lineTo(1400, 950); g.lineTo(1400, H + 300); g.lineTo(-300, H + 300); g.fill();
  g.fillStyle = '#c9d8ee'; g.beginPath(); g.moveTo(820, 420); g.lineTo(980, 600); g.lineTo(870, 560); g.fill();
  for (let i = 0; i < 9; i++) { const x = 40 + i * 130, y = 1500 + (i % 3) * 60; g.fillStyle = '#2f5b3a'; g.beginPath(); g.moveTo(x, y - 160); g.lineTo(x - 60, y); g.lineTo(x + 60, y); g.fill(); }
  C.snow(T, 0.75, 110);
}
function cable(y0 = 200, y1 = 1100) { line([[-300, y0], [W + 300, y1]], '#222', 7); }
function gondola(x, y, s, o = {}) {
  g.save(); g.translate(x, y); g.scale(s, s); g.rotate(o.sway || 0);
  line([[0, -230], [0, -120]], '#333', 10); rect(-40, -240, 80, 22, '#333');
  g.fillStyle = o.col || '#e2382f'; g.beginPath(); g.roundRect(-150, -120, 300, 260, 34); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 7; g.stroke();
  rect(-125, -95, 250, 120, o.dark ? '#1b2533' : '#bfe3ff'); g.strokeStyle = '#111'; g.lineWidth = 6; g.strokeRect(-125, -95, 250, 120);
  g.restore();
}
SC[32] = {
  hook: 'The gondola stopped halfway up', fact: 2, bed: 'wind', thumbShot: 7,
  sfx: [['thump', 0, 1.5, 1], ['creak', 1, 0, 1], ['creak', 6, 0, 1.2], ['alarm', 8, 0, 0.7], ['sting', 9, 0, 1]],
  shots: [
    sh(0, (lt, T) => { mountain(T); cable(); gondola(540, 680 + 0, 1.3, { sway: Math.sin(T * 1.2) * 0.04 }); fig({ x: 540, y: 750, s: 0.7, ...HERO('#2a6ad0'), pose: 'stand', face: 'scared' }); }, { cam: [1.0, 1.1], cy: 700 }),
    sh(1, (lt, T) => { mountain(T); cable(); const sw = Math.sin(T * 2.2) * 0.12; gondola(540, 680, 2.2, { sway: sw }); g.save(); g.translate(540, 680); g.rotate(sw); fig({ x: 0, y: 230, s: 1.15, ...HERO('#2a6ad0'), pose: 'scared', face: 'scared' }); g.restore(); }, { cam: [1.0, 1.05], cy: 800, shake: 3 }),
    sh(2, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#bfe3ff'); rect(-300, 1100, W + 600, 900, '#8a96a6'); fig({ x: 540, y: 1300, s: 2.4, ...HERO('#2a6ad0'), pose: 'sit', face: 'determined' }); rect(400, 1150, 280, 120, '#e2382f'); label('METAL STEALS HEAT', 800, 96, '#ff4b4b'); label('SIT ON YOUR PACK', 1680, 90, '#ffffff'); }, { hit: true }),
    sh(3, (lt, T) => { mountain(T); crowd(T, { n: 20, y0: 1250, y1: 1800, xc: 540, spread: 1100, sMin: 0.5, sMax: 1.4, adv: 0 }); }, { cam: [1.0, 1.1], cy: 1300 }),
    sh(4, (lt, T) => { mountain(T); for (let i = 0; i < 5; i++) fig({ x: 140 + i * 200, y: 1600 + (i % 2) * 120, s: 1.4, kind: 'zombie', pose: 'stand', face: 'zombie', look: [0, -1] }); label('ALL NIGHT', 700, 130); }, { cam: [1.05, 1.15], cy: 1300 }),
    sh(6, (lt, T) => { mountain(T, { dawn: 1 }); cable(); gondola(540, 680, 1.3, { sway: Math.sin(T * 9) * 0.06 }); }, { cam: [1.0, 1.1], cy: 700, shake: 7, hit: true }),
    sh(7, (lt, T) => { mountain(T, { dawn: 1 }); cable(); gondola(lerp(-200, 200, lt), lerp(330, 530, lt), 1.0, { col: '#3a7a3a' }); gondola(700, 790, 1.0, { sway: Math.sin(T * 3) * 0.05 }); }, { cam: [1.0, 1.1], cy: 600 }),
    sh(8, (lt, T) => { mountain(T, { dawn: 1 }); cable(-100, 1100); gondola(540, 820, 2.6, { col: '#3a7a3a' }); g.save(); g.translate(540, 820); g.scale(2.6, 2.6); for (let i = -1; i <= 1; i++) fig({ x: i * 75, y: 140, s: 0.42, kind: 'zombie', pose: 'reach', face: 'zombie', eyeGlow: '#ff3b3b' }); g.restore(); }, { cam: [1.0, 1.12], cy: 900, hit: true }),
    sh(9, (lt, T) => { mountain(T, { dawn: 1 }); cable(); gondola(lerp(0, 380, lt), lerp(470, 670, lt), 1.0, { col: '#3a7a3a' }); gondola(700, 790, 1.0); }, { cam: [1.1, 1.3], cy: 650 }),
    sh(10, (lt, T) => { mountain(T, { dawn: 1 }); cable(); gondola(540, 680, 1.3, { sway: Math.sin(T * 1.2) * 0.04 }); }, { cam: [1.15, 1.0], cy: 700 }),
  ],
};

// ---------- 33. Mammoth skeleton ----------
function museumHall(T, o = {}) {
  g.fillStyle = vgrad(0, 1350, [[0, '#f3d9a4'], [1, '#d9a65a']]); g.fillRect(-300, -300, W + 600, 1650);
  for (let i = 0; i < 5; i++) { rect(i * 260 - 60, 120, 60, 1230, '#e9c98a'); rect(i * 260 - 80, 100, 100, 40, '#c99a5a'); }
  g.fillStyle = vgrad(1350, H, [[0, '#8a5a2a'], [1, '#4a2e12']]); g.fillRect(-300, 1350, W + 600, 700);
  if (o.night) { g.fillStyle = 'rgba(10,15,40,0.62)'; g.fillRect(-300, -300, W + 600, H + 600); }
}
function mammoth(x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s); const B = '#fff8e6', O = '#3a2a1a';
  const bone = (pts, w) => { line(pts, O, w + 8); line(pts, B, w); };
  [[-260, 0], [-170, 10], [170, 10], [260, 0]].forEach(([lx]) => bone([[lx, -330], [lx + 10, -160], [lx, 0]], 30));
  bone([[-320, -360], [-100, -470], [150, -460], [330, -380]], 30); // spine
  for (let i = 0; i < 9; i++) { const rx = -240 + i * 60; g.strokeStyle = O; g.lineWidth = 26; g.beginPath(); g.arc(rx, -300, 120, 0.2, P - 0.2); g.stroke(); g.strokeStyle = B; g.lineWidth = 16; g.beginPath(); g.arc(rx, -300, 120, 0.2, P - 0.2); g.stroke(); }
  circle(420, -400, 110, B, O, 8); circle(450, -410, 18, O);
  g.strokeStyle = O; g.lineWidth = 34; g.beginPath(); g.moveTo(470, -330); g.quadraticCurveTo(720, -200, 600, -520); g.stroke(); g.strokeStyle = '#fff2c8'; g.lineWidth = 22; g.beginPath(); g.moveTo(470, -330); g.quadraticCurveTo(720, -200, 600, -520); g.stroke();
  rect(-420, 0, 960, 40, '#5a3a1a');
  g.restore();
}
function sabre(x, y, s, o = {}) { g.save(); g.translate(x, y); g.scale(s, s); const B = '#fff8e6', O = '#3a2a1a'; const bone = (pts, w) => { line(pts, O, w + 8); line(pts, B, w); };
  bone([[-160, -200], [140, -220]], 22); [-140, -90, 90, 130].forEach(lx => bone([[lx, -200], [lx, 0]], 18)); for (let i = 0; i < 5; i++) { g.strokeStyle = O; g.lineWidth = 16; g.beginPath(); g.arc(-80 + i * 40, -160, 60, 0.3, P - 0.3); g.stroke(); g.strokeStyle = B; g.lineWidth = 9; g.beginPath(); g.arc(-80 + i * 40, -160, 60, 0.3, P - 0.3); g.stroke(); }
  circle(200, -240, 60, B, O, 6); bone([[215, -200], [225, -120]], 10); bone([[185, -200], [190, -130]], 10); rect(-220, 0, 480, 30, '#5a3a1a'); g.restore(); }
SC[33] = {
  hook: 'I hid inside the mammoth skeleton', fact: 2, bed: 'drone', thumbShot: 7,
  sfx: [['creak', 1, 0, 0.8], ['tick', 4, 0, 1], ['tick', 4, 0.35, 1], ['tick', 4, 0.7, 1], ['tick', 6, 0.2, 1.1], ['boom', 7, 0, 0.9], ['sting', 9, 0, 1]],
  shots: [
    sh(0, (lt, T) => { museumHall(T); mammoth(500, 1450, 1.1); fig({ x: 460, y: 1350, s: 1.0, ...HERO('#2a6ad0'), pose: 'sit', face: 'scared' }); }, { cam: [1.0, 1.12], cy: 1100 }),
    sh(1, (lt, T) => { museumHall(T); mammoth(540, 1650, 2.0); fig({ x: 470, y: 1460, s: 1.7, ...HERO('#2a6ad0'), pose: 'sit', face: 'neutral' }); }, { cam: [1.15, 1.2], cy: 1100 }),
    sh(2, (lt, T) => { museumHall(T); rect(110, 660, 860, 680, '#3a2a1a'); rect(130, 680, 820, 640, '#f7ecd2'); label('WOOLLY MAMMOTH', 770, 80, '#3a2a1a'); C.textBox('STILL ALIVE', W / 2, 920, 90, '#c0392b', '#000', 0, 'Anton'); C.textBox('4,000 YEARS AGO', W / 2, 1040, 110, '#c0392b', '#000', 0, 'Anton'); C.textBox('GREAT PYRAMID: 4,500 YEARS AGO', W / 2, 1230, 56, '#3a2a1a', '#000', 0, 'Archivo Black', 'center', 760); }, { hit: true }),
    sh(3, (lt, T) => { museumHall(T, { night: 1 }); mammoth(540, 1650, 2.0); fig({ x: 470, y: 1460, s: 1.7, ...HERO('#2a6ad0', { lampOn: true }), pose: 'sit', face: 'neutral', look: [1, 0] }); }, { cam: [1.1, 1.0], cy: 1100 }),
    sh(4, (lt, T) => { museumHall(T, { night: 1 }); mammoth(540, 1650, 2.0); fig({ x: 470, y: 1460, s: 1.7, ...HERO('#2a6ad0', { lampOn: true }), pose: 'sit', face: 'scared', look: [1, 0] }); label('CLICK. CLICK.', 500, 110, '#ffd23f'); }, { cam: [1.2, 1.3], cy: 1150 }),
    sh(5, (lt, T) => { museumHall(T, { night: 1 }); mammoth(540, 1450, 1.1); }, { cam: [1.0, 1.08], cy: 1100 }),
    sh(6, (lt, T) => { museumHall(T, { night: 1 }); sabre(560, 1500, 2.0); glow(560, 1200, 600, 'rgba(255,240,170,A)', 0.2); }, { cam: [1.0, 1.15], cy: 1200, hit: true }),
    sh(7, (lt, T) => { museumHall(T, { night: 1 }); sabre(560, 1500, 2.0); const k = ease(clamp(lt * 1.5)); fig({ x: 520, y: lerp(1500, 1700, k), s: 2.0, kind: 'zombie', pose: () => C.walkPose(T, 0.5, true, 1), face: 'zombie', eyeGlow: '#ff3b3b', lean: 8 }); }, { cam: [1.05, 1.2], cy: 1250, shake: 3 }),
    sh(8, (lt, T) => { museumHall(T, { night: 1 }); fig({ x: 540, y: 1650, s: 2.4, kind: 'zombie', pose: 'zombieL', face: 'zombie', dress: '#7a5a9a', extra: (hd) => { rect(hd[0] - 40, hd[1] + 70, 80, 26, '#fff'); } }); label('SAME IDEA', 560, 120); }, { cam: [1.0, 1.1], cy: 1200 }),
    sh(9, (lt, T) => { museumHall(T, { night: 1 }); fig({ x: 540, y: 1700, s: 2.8, kind: 'zombie', pose: 'reach', face: 'zombie', dress: '#7a5a9a', eyeGlow: '#ff3b3b', extra: (hd) => { circle(hd[0] + 30, hd[1] + 160, 16, '#8a1010'); } }); }, { cam: [1.0, 1.2], cy: 1250, hit: true }),
    sh(10, (lt, T) => { museumHall(T, { night: 1 }); mammoth(540, 1450, 1.1); fig({ x: 470, y: 1350, s: 1.0, ...HERO('#2a6ad0', { lampOn: true }), pose: 'sit', face: 'terrified' }); }, { cam: [1.15, 1.0], cy: 1100 }),
  ],
};

// ---------- 34. Water tower ----------
function townDay(T, o = {}) {
  g.fillStyle = vgrad(0, 1400, [[0, o.dusk ? '#ff8c5a' : '#4fb3ff'], [1, o.dusk ? '#ffd29a' : '#bfe8ff']]); g.fillRect(-300, -300, W + 600, 1700);
  for (let i = 0; i < 4; i++) { const x = (i * 360 + T * 18) % 1500 - 200; ell(x, 260 + i * 60, 110, 40, 'rgba(255,255,255,0.85)'); ell(x + 70, 240 + i * 60, 80, 36, 'rgba(255,255,255,0.85)'); }
  K.silhouetteCity(1650, '#5a7a9a', 4);
  g.fillStyle = '#6a8a5a'; g.fillRect(-300, 1650, W + 600, 500);
}
function tower(x, y, s, o = {}) {
  g.save(); g.translate(x, y); g.scale(s, s);
  [[-220, 1], [220, -1]].forEach(([lx, d]) => line([[lx * 0.6, 0], [lx, 900]], '#8a96a6', 24));
  for (let i = 1; i < 4; i++) line([[-132 - i * 22, i * 220], [132 + i * 22, i * 220]], '#8a96a6', 12);
  rect(-30, 0, 18, 900, '#6a7686'); for (let i = 0; i < 30; i++) rect(-44, i * 30, 46, 6, '#6a7686');
  g.fillStyle = '#e8eef5'; g.beginPath(); g.roundRect(-300, -380, 600, 380, 60); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 10; g.stroke();
  g.fillStyle = '#c9d6e4'; g.beginPath(); g.moveTo(-300, -340); g.lineTo(0, -520); g.lineTo(300, -340); g.fill(); g.stroke();
  rect(-340, -10, 680, 18, '#444'); for (let i = 0; i < 12; i++) rect(-330 + i * 60, -60, 6, 60, '#444');
  g.fillStyle = '#2a6ad0'; g.font = '110px "Anton"'; g.textAlign = 'center'; g.fillText('TOWN', 0, -150); g.textAlign = 'left';
  g.restore();
}
SC[34] = {
  hook: 'When the city fell I climbed the water tower', fact: 2, bed: 'wind', thumbShot: 8,
  sfx: [['steps', 0, 0.4, 0.7], ['bell', 4, 0, 0.8], ['steps', 5, 0, 1], ['crash', 7, 0, 0.8], ['sting', 8, 0, 1]],
  shots: [
    sh(0, (lt, T) => { townDay(T); tower(540, 900, 1.0); fig({ x: 470, y: lerp(1780, 1000, ease(lt)), s: 0.8, ...HERO('#ff8a1f'), pose: () => C.runPose(T, 1), face: 'determined' }); crowd(T, { n: 10, y0: 1700, y1: 1900, xc: 540, spread: 1200, sMin: 0.6, sMax: 0.9, adv: 0 }); }, { cam: [1.0, 1.1], cy: 1100 }),
    sh(1, (lt, T) => { townDay(T); tower(540, 900, 1.0); for (let i = 0; i < 6; i++) { const k = (T * 0.6 + i / 6) % 1; circle(510, 900 + k * 800, 14, '#4fb3ff'); } }, { cam: [1.0, 1.06], cy: 1100 }),
    sh(2, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#2a6ad0'); line([[150, 700], [150, 1300]], '#fff', 12); line([[110, 700], [190, 700]], '#fff', 12); line([[110, 1300], [190, 1300]], '#fff', 12); label('2.31 FT', 860, 160, '#ffffff'); label('= 1 PSI', 1130, 160, '#ffd23f'); }, { hit: true }),
    sh(3, (lt, T) => { townDay(T); for (let i = 0; i < 4; i++) { const x = 150 + i * 260; rect(x - 70, 1300, 140, 160, '#c94a3a'); g.fillStyle = '#7a2a1a'; g.beginPath(); g.moveTo(x - 90, 1310); g.lineTo(x, 1220); g.lineTo(x + 90, 1310); g.fill(); line([[x + 70, 1400], [x + 110, 1400], [x + 110, 1430]], '#aaa', 12); for (let j = 0; j < 4; j++) circle(x + 110, 1450 + ((T * 200 + j * 40) % 160), 8, '#4fb3ff'); } }, { cam: [1.0, 1.1], cy: 1300 }),
    sh(4, (lt, T) => { townDay(T, { dusk: 1 }); tower(540, 1300, 1.6); fig({ x: 870, y: 1290, s: 1.3, ...HERO('#ff8a1f'), pose: 'stand', face: 'scared', look: [0, 1] }); label('DAY 6', 400, 130); }, { cam: [1.0, 1.08], cy: 1100 }),
    sh(5, (lt, T) => { townDay(T, { dusk: 1 }); rect(380, -300, 30, H + 600, '#6a7686'); for (let i = 0; i < 40; i++) rect(330, i * 60 - 300, 130, 12, '#6a7686'); fig({ x: 420, y: lerp(1900, 1300, ease(lt)), s: 2.2, kind: 'adult', pose: () => ({ armL: [-1.9, -1.7], armR: [-1.3, -1.6], legL: [1.9, 1.4], legR: [1.2, 1.7] }), face: 'angry', look: [0, -1], dress: '#5a7a3a', held: (p) => { line([[p[0], p[1]], [p[0] + 70, p[1] - 60]], '#999', 16); } }); }, { cam: [1.0, 1.1], cy: 1300 }),
    sh(6, (lt, T) => { townDay(T, { dusk: 1 }); fig({ x: 340, y: 1650, s: 2.4, ...HERO('#ff8a1f'), pose: 'point', face: 'angry', look: [1, 0] }); fig({ x: 760, y: 1650, s: 2.4, kind: 'adult', pose: () => ({ armL: [P + 0.25, P + 0.15], armR: [1.3, 1.4], legL: [1.75, 1.65], legR: [1.4, 1.5] }), face: 'angry', look: [-1, 0], dress: '#5a7a3a' }); }, { cam: [1.0, 1.05], cy: 1300 }),
    sh(7, (lt, T) => { townDay(T, { dusk: 1 }); bigWord('HEY!', 900, 300, '#ffffff', T, 0); }, { hit: true, shake: 8 }),
    sh(8, (lt, T) => { townDay(T, { dusk: 1 }); crowd(T, { n: 30, y0: 1200, y1: 1900, xc: 540, spread: 1300, sMin: 0.5, sMax: 1.6, adv: 0.01 }); }, { cam: [1.0, 1.15], cy: 1400 }),
    sh(9, (lt, T) => { townDay(T, { dusk: 1 }); tower(540, 900, 1.0); fig({ x: 470, y: 1500, s: 0.8, kind: 'adult', pose: 'reach', face: 'scared', dress: '#5a7a3a', look: [0, -1] }); crowd(T, { n: 14, y0: 1700, y1: 1900, xc: 540, spread: 1200, sMin: 0.6, sMax: 0.9, adv: 0 }); }, { cam: [1.15, 1.0], cy: 1100 }),
  ],
};

// ---------- 35. Ice hotel ----------
function iceRoom(T, o = {}) {
  const melt = o.melt || 0;
  g.fillStyle = vgrad(0, H, [[0, '#cff4ff'], [1, '#6ccbe8']]); g.fillRect(-300, -300, W + 600, H + 600);
  for (let r = 0; r < 14; r++) for (let c = -1; c < 6; c++) { const x = c * 220 + (r % 2) * 110, y = r * 120; g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 5; g.strokeRect(x, y, 220, 120); g.fillStyle = `rgba(150,220,245,${0.15 + 0.1 * ((r + c) % 3)})`; g.fillRect(x + 4, y + 4, 212, 112); }
  if (o.fire) { g.save(); g.globalCompositeOperation = 'lighter'; glow(980, 900, 700 + Math.sin(T * 9) * 40, 'rgba(255,140,40,A)', 0.55); g.restore(); }
  if (melt > 0) for (let i = 0; i < 26; i++) { const x = (i * 83) % W, k = (T * 0.9 + i * 0.13) % 1; ell(x, 100 + k * 1500, 7, 12, `rgba(40,140,200,${0.8 * melt})`); line([[x, 0], [x, 60 + melt * 200 * ((i % 5) / 5)]], `rgba(255,255,255,${0.7 * melt})`, 8); }
  rect(-300, 1500, W + 600, 600, '#e9fbff');
  if (o.bed !== false) { rect(220, 1340, 640, 170, '#bfefff'); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(220, 1340, 640, 170); g.fillStyle = '#8a5a2a'; g.beginPath(); g.ellipse(540, 1330, 330, 50, 0, 0, 7); g.fill(); for (let i = 0; i < 20; i++) line([[230 + i * 32, 1310], [236 + i * 32, 1350]], '#6a4018', 4); }
}
SC[35] = {
  hook: 'I hid in a hotel made of ice', fact: 1, bed: 'wind', thumbShot: 7,
  sfx: [['thump', 3, 0.3, 0.8], ['tap', 4, 0.2, 0.7], ['tap', 4, 0.9, 0.7], ['hiss', 6, 0, 1], ['crash', 7, 0.4, 0.9], ['sting', 7, 0, 1]],
  shots: [
    sh(0, (lt, T) => { iceRoom(T); fig({ x: 540, y: 1720, s: 2.0, ...HERO('#c0392b'), pose: 'stand', face: 'neutral' }); }, { cam: [1.0, 1.12], cy: 1100 }),
    sh(1, (lt, T) => { iceRoom(T); fig({ x: 540, y: 1360, s: 1.8, ...HERO('#c0392b'), pose: 'lie', face: 'relief' }); label('-5°C INSIDE', 860, 150, '#0a4a7a'); label('REINDEER SKINS', 1060, 90, '#ffffff'); }, { hit: true }),
    sh(2, (lt, T) => { iceRoom(T, { bed: false }); for (let i = 0; i < 3; i++) fig({ x: 220 + i * 320, y: 1600, s: 1.6, kind: 'zombie', pose: () => C.walkPose(T * 0.25 + i, 0.4, true, 1), face: 'zombie', headCol: '#b9d6e4', lean: -4 }); label('SLOW', 500, 160, '#0a4a7a'); }, { cam: [1.0, 1.08], cy: 1200 }),
    sh(3, (lt, T) => { iceRoom(T, { bed: false }); rect(360, 700, 360, 800, '#ffffff'); for (let i = 0; i < 8; i++) circle(400 + (i * 47) % 300, 760 + i * 90, 40, '#eef9ff'); fig({ x: 820, y: 1600, s: 2.0, ...HERO('#c0392b'), pose: 'hold', face: 'determined', look: [-1, 0] }); }, { cam: [1.0, 1.06], cy: 1200 }),
    sh(4, (lt, T) => { iceRoom(T, { melt: ease(lt) }); fig({ x: 540, y: 1360, s: 1.8, ...HERO('#c0392b'), pose: 'lie', face: 'scared', look: [0, -1] }); label('NIGHT 5', 420, 130); }, { cam: [1.0, 1.1], cy: 1100 }),
    sh(5, (lt, T) => { iceRoom(T, { melt: 1 }); fig({ x: 540, y: 1600, s: 2.2, ...HERO('#c0392b'), pose: 'scared', face: 'scared', look: [1, 0] }); }, { cam: [1.05, 1.12], cy: 1200 }),
    sh(6, (lt, T) => { iceRoom(T, { melt: 1, fire: 1, bed: false }); g.globalAlpha = 0.75; fig({ x: 640, y: 1600, s: 2.0, kind: 'adult', pose: 'hold', face: 'happy', dress: '#5a3a8a', look: [-1, 0] }); g.globalAlpha = 1; for (let i = 0; i < 6; i++) { const f = Math.sin(T * 12 + i) * 20; g.fillStyle = i % 2 ? '#ffb02a' : '#ff5a1a'; g.beginPath(); g.moveTo(800 + i * 40, 1600); g.lineTo(830 + i * 40 + f, 1350 - (i % 3) * 40); g.lineTo(860 + i * 40, 1600); g.fill(); } }, { cam: [1.0, 1.15], cx: 800, cy: 1300, hit: true }),
    sh(7, (lt, T) => { iceRoom(T, { melt: 1, fire: 1 }); g.save(); g.translate(0, ease(lt) * 120); for (let i = 0; i < 6; i++) rect(i * 200 - 40, -40 + Math.sin(i) * 20, 180, 100, 'rgba(255,255,255,0.8)'); g.restore(); fig({ x: 540, y: 1600, s: 2.2, ...HERO('#c0392b'), pose: 'scared', face: 'terrified', look: [0, -1] }); }, { cam: [1.0, 1.1], cy: 1200, shake: 7 }),
    sh(8, (lt, T) => { iceRoom(T, { melt: 1, fire: 1 }); fig({ x: 540, y: 1720, s: 2.0, ...HERO('#c0392b'), pose: 'stand', face: 'scared' }); }, { cam: [1.15, 1.0], cy: 1100 }),
  ],
};

// ---------- 36. Bank vault ----------
function vaultRoom(T, o = {}) {
  g.fillStyle = vgrad(0, H, [[0, '#d9b24a'], [1, '#6a4a12']]); g.fillRect(-300, -300, W + 600, H + 600);
  for (let r = 0; r < 9; r++) for (let c = 0; c < 6; c++) { const x = 60 + c * 165, y = 220 + r * 120; rect(x, y, 150, 105, '#b8913a'); g.strokeStyle = '#5a3a0a'; g.lineWidth = 5; g.strokeRect(x, y, 150, 105); circle(x + 75, y + 52, 10, '#5a3a0a'); }
  rect(-300, 1350, W + 600, 700, '#3a2a10');
  if (o.dark) { g.fillStyle = `rgba(0,0,0,${o.dark})`; g.fillRect(-300, -300, W + 600, H + 600); }
}
function vaultDoor(x, y, s, spin = 0, open = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  circle(0, 0, 380, '#1a1a1a'); circle(0, 0, 350, '#c9ced4', '#555', 14); circle(0, 0, 260, '#aeb4bb', '#666', 8);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * P; circle(Math.cos(a) * 320, Math.sin(a) * 320, 16, '#777'); }
  g.rotate(spin); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * P; line([[0, 0], [Math.cos(a) * 200, Math.sin(a) * 200]], '#444', 26); circle(Math.cos(a) * 200, Math.sin(a) * 200, 24, '#333'); } circle(0, 0, 60, '#333');
  g.restore();
}
function lockClock(x, y, txt, col = '#ff3b3b') { rect(x - 300, y - 110, 600, 220, '#111'); g.strokeStyle = '#555'; g.lineWidth = 10; g.strokeRect(x - 300, y - 110, 600, 220); C.textBox(txt, x, y, 150, col, '#000', 0, 'Anton'); }
const hms = s => { const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, ss = Math.floor(s) % 60; const p = v => String(v).padStart(2, '0'); return `${p(h)}:${p(m)}:${p(ss)}`; };
SC[36] = {
  hook: 'I locked myself in the bank vault', fact: 1, bed: 'hum', thumbShot: 7,
  sfx: [['thump', 0, 1.2, 1.2], ['tick', 2, 0, 1], ['tick', 2, 0.5, 1], ['heartbeat', 4, 0.2, 1], ['sting', 7, 0, 1], ['boom', 8, 0, 0.8]],
  shots: [
    sh(0, (lt, T) => { vaultRoom(T); vaultDoor(540, 950, 1.2, ease(lt) * 2); fig({ x: 540, y: 1700, s: 1.8, ...HERO('#2a6ad0'), pose: 'reach', face: 'determined', look: [0, -1] }); }, { cam: [1.0, 1.1], cy: 1100 }),
    sh(1, (lt, T) => { vaultRoom(T); lockClock(540, 800, 'TIME LOCK', '#ffd23f'); C.textBox('NOT EVEN THE MANAGER', W / 2, 1150, 76, '#ffffff', '#000', 14, 'Anton'); }, { hit: true }),
    sh(2, (lt, T) => { vaultRoom(T); lockClock(540, 900, hms(72 * 3600 - lt * 3)); }, { cam: [1.0, 1.1] }),
    sh(3, (lt, T) => { vaultRoom(T); vaultDoor(540, 950, 1.4, 2); fig({ x: 540, y: 1700, s: 2.0, ...HERO('#2a6ad0'), pose: 'sit', face: 'relief' }); }, { cam: [1.1, 1.0], cy: 1200 }),
    sh(4, (lt, T) => { vaultRoom(T, { dark: 0.55 }); fig({ x: 300, y: 1700, s: 2.0, ...HERO('#2a6ad0', { lampOn: true }), pose: 'sit', face: 'scared', look: [1, 0] }); label('BREATHING...', 500, 110, '#ffd23f'); }, { cam: [1.0, 1.12], cy: 1200 }),
    sh(5, (lt, T) => { vaultRoom(T, { dark: 0.6 }); C.flashlight(200, 1300, -0.35, 1100, 0.3, 0.55); g.globalAlpha = 0.5; fig({ x: 820, y: 1380, s: 1.5, kind: 'adult', pose: 'hide', face: 'none', dress: '#3a6a9a' }); g.globalAlpha = 1; }, { cam: [1.0, 1.2], cx: 800, cy: 1200 }),
    sh(6, (lt, T) => { vaultRoom(T, { dark: 0.3 }); fig({ x: 620, y: 1700, s: 2.4, kind: 'adult', pose: 'hide', face: 'sad', dress: '#3a6a9a', look: [-1, 0], hair: (x, y, r) => { circle(x, y - r * 0.4, r * 1.05, '#3a2a1a'); } }); C.textBox('TELLER', 620, 1060, 70, '#ffffff', '#000', 12, 'Anton'); }, { cam: [1.0, 1.1], cy: 1300 }),
    sh(7, (lt, T) => { vaultRoom(T, { dark: 0.3 }); fig({ x: 540, y: 1750, s: 3.4, kind: 'adult', pose: () => ({ armL: [1.85, 1.75], armR: [-0.4, -0.6], legL: [1.75, 1.65], legR: [1.4, 1.5] }), face: 'sad', dress: '#3a6a9a', look: [1, -0.5], hair: (x, y, r) => { circle(x, y - r * 0.4, r * 1.05, '#3a2a1a'); }, extra: (hd, s2, hip, arms) => { const p = arms[1][2]; circle(p[0], p[1], 34, '#ffffff', '#8a1010', 8); } }); }, { cam: [1.0, 1.15], cy: 1200, hit: true }),
    sh(8, (lt, T) => { vaultRoom(T, { dark: 0.3 }); lockClock(540, 900, hms(70 * 3600 - lt * 3)); }, { cam: [1.0, 1.2], shake: 3 }),
    sh(9, (lt, T) => { vaultRoom(T); vaultDoor(540, 950, 1.2, 2); }, { cam: [1.15, 1.0], cy: 1000 }),
  ],
};

// ---------- 37. Planetarium ----------
function dome(T, vis = 1, o = {}) {
  rect(-300, -300, W + 600, H + 600, '#000');
  g.save(); g.globalAlpha = vis;
  g.fillStyle = vgrad(0, 1200, [[0, '#120a3a'], [1, '#2a1a6a']]); g.beginPath(); g.ellipse(540, 1200, 1100, 1100, 0, P, 0); g.fill();
  const r = C.rng(8); for (let i = 0; i < 160; i++) { const x = r() * W, y = r() * 1100; g.globalAlpha = vis * (0.5 + 0.5 * Math.sin(T * 2 + i)); g.fillStyle = '#fff'; g.fillRect(x, y, 4, 4); }
  g.globalAlpha = vis; g.strokeStyle = 'rgba(180,160,255,0.25)'; g.lineWidth = 4; for (let i = 1; i < 5; i++) { g.beginPath(); g.ellipse(540, 1200, 1100 * i / 5, 1100 * i / 5, 0, P, 0); g.stroke(); }
  for (let r2 = 0; r2 < 5; r2++) { const y = 1250 + r2 * 150, s = 0.6 + r2 * 0.12; for (let i = -4; i <= 4; i++) { const x = 540 + i * 210 * s; rect(x - 70 * s, y, 140 * s, 90 * s, '#5a2a7a'); if (o.shapes && (i + r2) % 2 === 0) fig({ x, y: y + 110 * s, s: s * 0.95, kind: 'zombie', pose: 'sit', face: o.shapes > 1 ? 'zombie' : 'none', eyeGlow: o.shapes > 1 ? '#ff3b3b' : undefined, look: [0, 0] }); } }
  g.restore();
}
SC[37] = {
  hook: 'I hid in the darkest room in the city', fact: 2, bed: 'drone', thumbShot: 7,
  sfx: [['click', 1, 0, 1.2], ['tick', 3, 0, 1], ['tick', 3, 0.6, 1], ['heartbeat', 6, 0, 1], ['sting', 7, 0, 1.1], ['boom', 8, 0.2, 0.8]],
  shots: [
    sh(0, (lt, T) => { dome(T, 1); fig({ x: 540, y: 1700, s: 1.8, ...HERO('#ffd23f'), pose: 'sit', face: 'relief', look: [0, -1] }); }, { cam: [1.0, 1.1], cy: 1000 }),
    sh(1, (lt, T) => { dome(T, 0.03); g.globalAlpha = 0.12; fig({ x: 540, y: 1900, s: 3.2, ...HERO('#ffd23f'), pose: () => ({ armL: [1.85, 1.75], armR: [-1.2, -1.5], legL: [1.75, 1.65], legR: [1.4, 1.5] }), face: 'scared' }); g.globalAlpha = 1; label('PITCH BLACK', 600, 120, '#333'); }, { hit: true, cam: [1.0, 1.05] }),
    sh(2, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#05030f'); circle(540, 880, 260, '#ffffff', '#3a2a6a', 18); circle(540, 880, lerp(70, 180, ease(lt)), '#3a6ad0'); circle(540, 880, lerp(30, 120, ease(lt)), '#000'); label('20-30 MINUTES', 1240, 120, '#ffd23f'); C.textBox('TO SEE IN THE DARK', W / 2, 1650, 66, '#fff', '#000', 12, 'Anton'); }, { cam: [1.0, 1.08] }),
    sh(3, (lt, T) => { dome(T, 0.06); bigWord(String(Math.min(30, 1 + Math.floor(lt * 30))), 900, 300, '#555', T, 0); }, {}),
    sh(4, (lt, T) => dome(T, lerp(0.1, 0.45, lt)), { cam: [1.1, 1.0], cy: 900 }),
    sh(5, (lt, T) => dome(T, lerp(0.45, 0.65, lt)), { cam: [1.0, 1.1], cy: 1450 }),
    sh(6, (lt, T) => dome(T, 0.7, { shapes: 1 }), { cam: [1.15, 1.25], cy: 1450 }),
    sh(7, (lt, T) => { dome(T, 0.95, { shapes: 2 }); fig({ x: 540, y: 1860, s: 2.1, ...HERO('#ffd23f'), pose: 'sit', face: 'terrified', look: [0, -1] }); }, { cam: [1.0, 1.08], cy: 1300, hit: true }),
    sh(8, (lt, T) => { dome(T, 0.9, { shapes: 2 }); }, { cam: [1.3, 1.15], cy: 1500 }),
    sh(9, (lt, T) => { dome(T, 0.6, { shapes: 2 }); }, { cam: [1.15, 1.0], cy: 1000 }),
  ],
};

// ---------- 38. Wind turbine ----------
function windHills(T) {
  g.fillStyle = vgrad(0, 1400, [[0, '#3aa0ff'], [1, '#c9ecff']]); g.fillRect(-300, -300, W + 600, 1800);
  for (let i = 0; i < 3; i++) { const x = (i * 420 + T * 25) % 1500 - 200; ell(x, 300 + i * 90, 120, 40, 'rgba(255,255,255,0.9)'); }
  C.hills(1500, '#5abf5a', 60, 2); C.hills(1650, '#3a9a3a', 40, 5);
}
function turbine(x, y, s, ang, o = {}) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = '#f4f6f8'; g.beginPath(); g.moveTo(-22, 0); g.lineTo(22, 0); g.lineTo(40, 1300); g.lineTo(-40, 1300); g.fill(); g.strokeStyle = '#9aa'; g.lineWidth = 4; g.stroke();
  rect(-40, -30, 120, 60, '#e6eaee');
  for (let i = 0; i < 3; i++) { const a = ang + i * 2 * P / 3; g.save(); g.rotate(a); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(0, -12); g.quadraticCurveTo(300, -40, 620, -6); g.lineTo(620, 6); g.quadraticCurveTo(300, 30, 0, 12); g.fill(); g.strokeStyle = '#99a'; g.lineWidth = 3; g.stroke(); rect(560, -6, 60, 12, '#e2382f'); g.restore(); }
  circle(0, 0, 30, '#dfe4e8', '#99a', 4);
  g.restore();
}
function shaftInside(T, o = {}) {
  rect(-300, -300, W + 600, H + 600, '#2a2f36'); rect(240, -300, 600, H + 600, '#3c4552');
  for (let i = 0; i < 40; i++) rect(440, i * 70 - 300, 200, 12, '#9aa4ad'); rect(430, -300, 14, H + 600, '#9aa4ad'); rect(636, -300, 14, H + 600, '#9aa4ad');
  for (let i = 0; i < 6; i++) { const y = (i * 360 + 100); glow(540, y, 160, 'rgba(255,240,180,A)', 0.25); circle(300, y, 14, '#ffe9a0'); }
  if (o.hatch) { g.fillStyle = '#000'; g.beginPath(); g.ellipse(540, 1800, 220, 60, 0, 0, 7); g.fill(); glow(540, 1800, 260, 'rgba(120,200,255,A)', 0.4); }
}
SC[38] = {
  hook: 'I hid 300 feet up inside a wind turbine', fact: 2, bed: 'wind', thumbShot: 8,
  sfx: [['whoosh', 0, 0.5, 1], ['whoosh', 2, 0.2, 1.1], ['whoosh', 2, 1.2, 1], ['creak', 5, 0, 1.2], ['steps', 8, 0, 1.1], ['sting', 7, 0, 1]],
  shots: [
    sh(0, (lt, T) => { windHills(T); turbine(540, 500, 1.0, T * 2.4); fig({ x: 510, y: 470, s: 0.22, ...HERO('#ff8a1f'), pose: 'stand', face: 'neutral', still: true }); }, { cam: [1.0, 1.12], cy: 700 }),
    sh(1, (lt, T) => { shaftInside(T); fig({ x: 540, y: lerp(1900, 700, ease(lt)), s: 1.6, ...HERO('#ff8a1f', { lampOn: true }), pose: () => ({ armL: [-1.9, -1.7], armR: [-1.3, -1.6], legL: [1.9, 1.4], legR: [1.2, 1.7] }), face: 'determined', look: [0, -1] }); }, { cam: [1.0, 1.05] }),
    sh(2, (lt, T) => { windHills(T); turbine(540, 700, 1.25, T * 7); label('180 MPH', 1230, 180, '#e2382f'); C.textBox('BLADE TIPS', W / 2, 1660, 80, '#ffffff', '#000', 14, 'Anton'); }, { hit: true, shake: 3 }),
    sh(3, (lt, T) => { windHills(T); turbine(540, 600, 1.0, T * 7); for (let i = 0; i < 4; i++) fig({ x: 200 + i * 220, y: 1700, s: 1.2, kind: 'zombie', pose: 'stand', face: 'zombie', look: [0, -1] }); }, { cam: [1.0, 1.08], cy: 1000 }),
    sh(4, (lt, T) => { windHills(T); turbine(540, 600, 1.0, 20 + T * lerp(5, 0.3, ease(lt))); label('DAY 4', 1300, 130); }, { cam: [1.0, 1.1], cy: 800 }),
    sh(5, (lt, T) => { windHills(T); turbine(540, 600, 1.0, 22); fig({ x: 510, y: 570, s: 0.22, ...HERO('#ff8a1f'), pose: 'stand', face: 'scared', still: true }); }, { cam: [1.6, 1.8], cx: 540, cy: 600 }),
    sh(6, (lt, T) => { shaftInside(T); fig({ x: 540, y: 760, s: 1.8, ...HERO('#ff8a1f', { lampOn: true }), pose: 'hide', face: 'scared', look: [0, 1] }); }, { cam: [1.0, 1.1], cy: 700 }),
    sh(7, (lt, T) => { shaftInside(T, { hatch: 1 }); }, { cam: [1.2, 1.5], cy: 1700, hit: true }),
    sh(8, (lt, T) => { shaftInside(T, { hatch: 1 }); fig({ x: 540 + Math.sin(T * 30) * 3, y: lerp(2100, 1500, ease(lt)), s: 1.7, kind: 'zombie', pose: () => ({ armL: [-1.9, -1.7], armR: [-1.3, -1.6], legL: [1.9, 1.4], legR: [1.2, 1.7] }), face: 'zombie', eyeGlow: '#ff3b3b', look: [0, -1] }); }, { cam: [1.0, 1.15], cy: 1400, shake: 6 }),
    sh(9, (lt, T) => { windHills(T); turbine(540, 600, 1.0, 22); fig({ x: 760, y: 600, s: 0.3, ...HERO('#ff8a1f'), pose: 'reach', face: 'scared', still: true }); }, { cam: [1.15, 1.0], cy: 700 }),
  ],
};

// ---------- 39. Submarine ----------
function subInside(T, o = {}) {
  g.fillStyle = vgrad(0, H, [[0, '#4a6a5a'], [1, '#1a2a22']]); g.fillRect(-300, -300, W + 600, H + 600);
  g.strokeStyle = '#2a3a32'; g.lineWidth = 30; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(540, 960, 700 - i * 20, 1100, 0, 0, 7); g.stroke(); }
  for (let i = 0; i < 6; i++) line([[-100, 300 + i * 260], [W + 100, 280 + i * 260]], '#7a8a7a', 10);
  if (o.red) { g.fillStyle = 'rgba(200,20,20,0.35)'; g.fillRect(-300, -300, W + 600, H + 600); circle(900, 200, 30, '#ff4040'); glow(900, 200, 200, 'rgba(255,60,60,A)', 0.6); }
}
function bunks(T, o = {}) { [500, 950, 1400].forEach((y, i) => { rect(140, y, 800, 40, '#8a8f7a'); rect(160, y - 80, 760, 80, '#d9d2b8'); line([[140, y - 360], [140, y + 40]], '#555', 14); line([[940, y - 360], [940, y + 40]], '#555', 14); }); }
SC[39] = {
  hook: 'I hid inside an old submarine', fact: 1, bed: 'underwater', thumbShot: 7,
  sfx: [['creak', 0, 0.5, 0.8], ['heartbeat', 3, 0, 0.9], ['creak', 5, 0, 1.3], ['creak', 6, 0.3, 1.2], ['sting', 8, 0, 1], ['steps', 7, 0, 0.8]],
  shots: [
    sh(0, (lt, T) => { C.water(700, T, '#2a7ab0', '#0a2a40'); g.fillStyle = vgrad(0, 700, [[0, '#ffb070'], [1, '#ffe0b0']]); g.fillRect(-300, -300, W + 600, 1000); g.fillStyle = '#3a4a42'; g.beginPath(); g.ellipse(540, 720, 520, 110, 0, P, 0); g.fill(); rect(420, 470, 200, 180, '#3a4a42'); rect(470, 420, 30, 60, '#3a4a42'); fig({ x: 520, y: 470, s: 0.6, ...HERO('#ff8a1f'), pose: 'stand', face: 'scared' }); }, { cam: [1.0, 1.1], cy: 700 }),
    sh(1, (lt, T) => { subInside(T); bunks(T); label('HOT BUNKING', 700, 120, '#ffd23f'); fig({ x: 400, y: 1340, s: 1.0, kind: 'adult', pose: 'lie', face: 'neutral', dress: '#2a3a6a', still: true }); fig({ x: 700, y: 1700, s: 1.6, kind: 'adult', pose: () => C.walkPose(T, 0.8), face: 'neutral', dress: '#2a3a6a' }); }, { hit: true }),
    sh(2, (lt, T) => { subInside(T); C.textBox('ONE SLEEPS', W / 2, 700, 120, '#fff', '#000', 16, 'Anton'); C.textBox('ONE WORKS', W / 2, 1200, 120, '#ffd23f', '#000', 16, 'Anton'); }, { cam: [1.0, 1.06] }),
    sh(3, (lt, T) => { subInside(T); bunks(T); for (let i = 0; i < 4; i++) { const k = (T * 0.5 + i / 4) % 1; line([[300 + i * 120, 1300 - k * 160], [320 + i * 120, 1260 - k * 160]], `rgba(255,170,80,${1 - k})`, 8); } fig({ x: 760, y: 1700, s: 1.6, ...HERO('#ff8a1f', { lampOn: true }), pose: 'reach', face: 'scared', look: [-1, -0.4] }); }, { cam: [1.0, 1.1], cy: 1300 }),
    sh(4, (lt, T) => { subInside(T); bunks(T); fig({ x: 560, y: 1340, s: 1.0, ...HERO('#ff8a1f'), pose: 'lie', face: 'relief' }); }, { cam: [1.1, 1.0], cy: 1300 }),
    sh(5, (lt, T) => { subInside(T, { red: 1 }); bunks(T); fig({ x: 560, y: 1340, s: 1.0, ...HERO('#ff8a1f'), pose: 'lie', face: 'terrified', look: [0, -1] }); g.save(); g.translate(0, Math.sin(T * 20) * 6); rect(160, 870, 760, 80, '#d9d2b8'); g.restore(); }, { cam: [1.15, 1.3], cy: 1100, hit: true, shake: 3 }),
    sh(6, (lt, T) => { subInside(T, { red: 1 }); bunks(T); fig({ x: 900, y: lerp(900, 1360, ease(lt)), s: 1.4, kind: 'zombie', pose: () => ({ armL: [-1.9, -1.7], armR: [-1.3, -1.6], legL: [1.9, 1.4], legR: [1.2, 1.7] }), face: 'zombie', eyeGlow: '#ff3b3b', dress: '#2a3a6a', look: [-1, 0.5] }); }, { cam: [1.0, 1.12], cy: 1200 }),
    sh(7, (lt, T) => { subInside(T, { red: 1 }); fig({ x: 540, y: 2100, s: 4.0, kind: 'zombie', pose: 'reach', face: 'zombie', eyeGlow: '#ff3b3b', dress: '#2a3a6a' }); }, { cam: [1.0, 1.08], cy: 1100 }),
    sh(8, (lt, T) => { subInside(T, { red: 1 }); bunks(T); fig({ x: 560, y: 1340, s: 1.0, kind: 'zombie', pose: 'lie', face: 'zombie', dress: '#2a3a6a', eyeGlow: '#ff3b3b' }); label('MY SHIFT', 600, 130, '#ff4b4b'); }, { cam: [1.0, 1.15], cy: 1250, hit: true }),
    sh(9, (lt, T) => { subInside(T); bunks(T); }, { cam: [1.15, 1.0], cy: 1000 }),
  ],
};

// ---------- 40. Lifeboat ----------
function sea(T, o = {}) {
  g.fillStyle = vgrad(0, 900, [[0, o.night ? '#0a1a3a' : '#5ab8ff'], [1, o.night ? '#2a3a6a' : '#cfeeff']]); g.fillRect(-300, -300, W + 600, 1300);
  if (o.night) C.moon(820, 260, 60);
  C.water(900, T, o.night ? '#0a3a6a' : '#1a8ad0', o.night ? '#02101e' : '#0a3a6a', 'rgba(230,250,255,0.35)');
}
function cruise(x, y, s, tilt = 0) { g.save(); g.translate(x, y); g.scale(s, s); g.rotate(tilt); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(-500, -100); g.lineTo(520, -100); g.lineTo(440, 60); g.lineTo(-460, 60); g.fill(); rect(-380, -240, 700, 140, '#f4f4f4'); rect(-260, -340, 440, 100, '#eeeeee'); for (let i = 0; i < 14; i++) circle(-420 + i * 64, -30, 12, '#2a3a6a'); rect(40, -460, 90, 120, '#e2382f'); g.restore(); }
function lifeboat(x, y, s, o = {}) { g.save(); g.translate(x, y); g.scale(s, s); g.rotate(Math.sin((o.T || 0) * 1.4) * 0.04); g.fillStyle = '#ff7a1a'; g.beginPath(); g.moveTo(-300, -40); g.quadraticCurveTo(0, 120, 300, -40); g.lineTo(260, -180); g.quadraticCurveTo(0, -300, -260, -180); g.closePath(); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 8; g.stroke(); for (let i = 0; i < 5; i++) circle(-180 + i * 90, -150, 22, '#1b2533', '#111', 5); g.restore(); }
SC[40] = {
  hook: 'I escaped the cruise ship in a lifeboat', fact: 1, bed: 'rain', thumbShot: 7,
  sfx: [['splash', 0, 2.2, 1.2], ['creak', 4, 0, 1.2], ['heartbeat', 5, 0, 1], ['sting', 6, 0, 1], ['boom', 7, 0, 0.8]],
  shots: [
    sh(0, (lt, T) => { sea(T); cruise(560, 820, 1.0, lerp(0, 0.12, lt)); lifeboat(lerp(820, 760, lt), lerp(620, 960, ease(lt)), 0.4, { T }); }, { cam: [1.0, 1.1], cy: 900 }),
    sh(1, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#ff7a1a'); for (let i = 0; i < 6; i++) K.bottle(160 + i * 152, 1300, 1.6); label('3 LITERS', 830, 170, '#ffffff'); C.textBox('PER SEAT, BY LAW', W / 2, 1000, 80, '#111', '#000', 0, 'Anton'); }, { hit: true }),
    sh(2, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#1a8ad0'); bigWord('x150', 860, 300, '#ffd23f', T, 0); }, {}),
    sh(3, (lt, T) => { sea(T); lifeboat(540, 1000, 1.6, { T }); fig({ x: 540, y: 820, s: 0.9, ...HERO('#ffd23f'), pose: 'sit', face: 'relief' }); }, { cam: [1.0, 1.08], cy: 900 }),
    sh(4, (lt, T) => { sea(T, { night: 1 }); rect(-300, 600, W + 600, 1400, '#5a3010'); for (let r = 0; r < 4; r++) rect(60, 900 + r * 220, 960, 40, '#8a5020'); g.fillStyle = '#ff7a1a'; g.beginPath(); g.moveTo(-100, 1250 + Math.sin(T * 6) * 20 * ease(lt)); g.quadraticCurveTo(540, 1050 + Math.sin(T * 7) * 30, 1180, 1250); g.lineTo(1180, H + 100); g.lineTo(-100, H + 100); g.fill(); fig({ x: 300, y: 1000, s: 1.6, ...HERO('#ffd23f', { lampOn: true }), pose: 'sit', face: 'scared', look: [1, 1] }); }, { cam: [1.0, 1.12], cy: 1200, shake: 3 }),
    sh(5, (lt, T) => { sea(T, { night: 1 }); rect(-300, 600, W + 600, 1400, '#5a3010'); fig({ x: 540, y: 1500, s: 2.6, ...HERO('#ffd23f', { lampOn: true }), pose: 'scared', face: 'terrified' }); }, { cam: [1.0, 1.1], cy: 1200, hit: true }),
    sh(6, (lt, T) => { sea(T, { night: 1 }); rect(-300, 600, W + 600, 1400, '#5a3010'); for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) fig({ x: 120 + i * 170 + (r % 2) * 60, y: 1150 + r * 260, s: 0.9 + r * 0.25, kind: 'adult', pose: 'sit', face: 'scared', dress: ['#e2382f', '#2a6ad0', '#ffd23f', '#3a9a3a'][(i + r) % 4], look: [0, 0] }); label('40 PASSENGERS', 420, 120, '#ffffff'); }, { cam: [1.0, 1.1], cy: 1300 }),
    sh(7, (lt, T) => { sea(T, { night: 1 }); rect(-300, 600, W + 600, 1400, '#5a3010'); for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const z = (i + r) % 2 === 0; fig({ x: 120 + i * 170 + (r % 2) * 60, y: 1150 + r * 260, s: 0.9 + r * 0.25, kind: z ? 'zombie' : 'adult', pose: z ? 'reach' : 'sit', face: z ? 'zombie' : 'terrified', eyeGlow: z ? '#ff3b3b' : undefined, dress: z ? undefined : ['#e2382f', '#2a6ad0', '#ffd23f', '#3a9a3a'][(i + r) % 4] }); } }, { cam: [1.0, 1.15], cy: 1300, hit: true }),
    sh(8, (lt, T) => { sea(T, { night: 1 }); lifeboat(540, 1000, 1.6, { T }); fig({ x: 860, y: 1300, s: 1.0, ...HERO('#ffd23f'), pose: 'swim', T, face: 'scared' }); }, { cam: [1.15, 1.0], cy: 1000 }),
  ],
};

// ---------- 41. Ice fishing shack ----------
function frozenLake(T, o = {}) {
  g.fillStyle = vgrad(0, 900, [[0, o.night ? '#0d1a3a' : '#9ad4ff'], [1, o.night ? '#3a4a7a' : '#eaf7ff']]); g.fillRect(-300, -300, W + 600, 1200);
  if (o.night) C.moon(800, 240, 60);
  C.hills(880, o.night ? '#2a3a5a' : '#8aa8c8', 30, 3);
  g.fillStyle = vgrad(900, H, [[0, '#f4fbff'], [1, '#c9e4f4']]); g.fillRect(-300, 900, W + 600, 1300);
  for (let i = 0; i < 8; i++) line([[i * 160 - 50, 1100 + i * 90], [i * 160 + 120, 1150 + i * 90]], 'rgba(140,190,220,0.6)', 4);
  C.snow(T, 0.6, 80);
}
function shack(x, y, s, o = {}) { g.save(); g.translate(x, y); g.scale(s, s); rect(-200, -320, 400, 320, '#c0392b'); g.strokeStyle = '#111'; g.lineWidth = 8; g.strokeRect(-200, -320, 400, 320); g.fillStyle = '#5a2a1a'; g.beginPath(); g.moveTo(-230, -310); g.lineTo(0, -430); g.lineTo(230, -310); g.fill(); rect(-60, -230, 120, 230, o.open ? '#ffb040' : '#7a2a1a'); rect(110, -250, 70, 70, '#ffcf7a'); rect(120, -470, 30, 110, '#444'); if (o.smoke) for (let i = 0; i < 5; i++) { const k = ((o.T || 0) * 0.4 + i / 5) % 1; circle(135 + k * 60, -480 - k * 300, 20 + k * 40, `rgba(200,200,200,${0.5 * (1 - k)})`); } g.restore(); }
SC[41] = {
  hook: 'I hid on a frozen lake', fact: 4, bed: 'wind', thumbShot: 7,
  sfx: [['crash', 2, 0.2, 0.9], ['splash', 2, 0.4, 1], ['hiss', 3, 0, 0.6], ['heartbeat', 5, 0, 1], ['creak', 6, 0, 1.2], ['sting', 7, 0, 1]],
  shots: [
    sh(0, (lt, T) => { frozenLake(T); shack(540, 1400, 1.3, { smoke: true, T }); }, { cam: [1.0, 1.12], cy: 1200 }),
    sh(1, (lt, T) => { frozenLake(T); for (let i = 0; i < 3; i++) fig({ x: 200 + i * 340, y: 1500, s: 1.4, kind: 'zombie', pose: () => C.walkPose(T + i, 0.5, true, 1), face: 'zombie', lean: Math.sin(T * 3 + i) * 18 }); }, { cam: [1.0, 1.08], cy: 1300 }),
    sh(2, (lt, T) => { frozenLake(T); g.fillStyle = '#0a3a6a'; g.beginPath(); g.ellipse(540, 1500, 220, 70, 0, 0, 7); g.fill(); fig({ x: 540, y: lerp(1500, 1800, ease(lt * 2)), s: 1.6, kind: 'zombie', pose: 'arms_up', face: 'zombie' }); g.fillStyle = '#f4fbff'; g.fillRect(-300, 1520, W + 600, 600); }, { hit: true, shake: 5 }),
    sh(3, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#7a3a1a'); rect(-300, 1400, W + 600, 700, '#c9e4f4'); circle(540, 1500, 80, '#0a3a6a'); rect(700, 1200, 160, 200, '#333'); glow(780, 1260, 300, 'rgba(255,120,40,A)', 0.7); fig({ x: 360, y: 1500, s: 1.8, ...HERO('#2a6ad0'), pose: 'sit', face: 'relief' }); }, { cam: [1.0, 1.08], cy: 1300 }),
    sh(4, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#7a3a1a'); for (let i = 0; i < 30; i++) { const k = (T * 0.15 + i / 30) % 1; circle((i * 97) % W, 1300 - k * 1200, 40 + k * 60, `rgba(255,255,255,${0.06 * (1 - k)})`); } label('CARBON MONOXIDE', 780, 100, '#ffffff'); C.textBox("YOU CAN'T SEE IT", W / 2, 1000, 90, '#ff4b4b', '#000', 14, 'Anton'); C.textBox("YOU CAN'T SMELL IT", W / 2, 1150, 90, '#ff4b4b', '#000', 14, 'Anton'); }, { hit: true }),
    sh(5, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#7a3a1a'); rect(-300, 1400, W + 600, 700, '#c9e4f4'); fig({ x: 540, y: 1700, s: 2.4, ...HERO('#2a6ad0'), pose: () => ({ armL: [-2.4, -1.2], armR: [-0.7, -2.0], legL: [1.75, 1.65], legR: [1.4, 1.5] }), face: 'sad' }); g.fillStyle = `rgba(255,255,255,${0.25 + 0.15 * Math.sin(T * 5)})`; g.fillRect(-300, -300, W + 600, H + 600); }, { cam: [1.0, 1.12], cy: 1200, shake: 2 }),
    sh(6, (lt, T) => { frozenLake(T, { night: 1 }); shack(540, 1400, 1.6, { open: true }); fig({ x: 540, y: 1390, s: 0.9, ...HERO('#2a6ad0', { lampOn: true }), pose: 'stand', face: 'neutral', look: [0, 0.5] }); }, { cam: [1.0, 1.1], cy: 1200 }),
    sh(7, (lt, T) => { frozenLake(T, { night: 1 }); for (let i = 0; i < 6; i++) fig({ x: 100 + i * 180 + Math.sin(T + i) * 10, y: 1300 + (i % 3) * 200 + lt * 60, s: 1.1 + (i % 3) * 0.2, kind: 'zombie', pose: 'lie', face: 'zombie', eyeGlow: '#ff3b3b' }); }, { cam: [1.0, 1.15], cy: 1400, hit: true }),
    sh(8, (lt, T) => { frozenLake(T, { night: 1 }); fig({ x: lerp(700, 620, lt), y: 1600, s: 2.6, kind: 'zombie', pose: 'lie', face: 'zombie', eyeGlow: '#ff3b3b' }); }, { cam: [1.0, 1.1], cy: 1400 }),
    sh(9, (lt, T) => { frozenLake(T, { night: 1 }); label('SPREADING THEIR WEIGHT', 600, 80, '#ffffff'); for (let i = 0; i < 4; i++) fig({ x: 180 + i * 260, y: 1500 + lt * 80, s: 1.3, kind: 'zombie', pose: 'lie', face: 'zombie', eyeGlow: '#ff3b3b' }); }, { cam: [1.0, 1.06], cy: 1300 }),
    sh(10, (lt, T) => { frozenLake(T, { night: 1 }); shack(540, 1400, 1.3, { smoke: true, T }); }, { cam: [1.15, 1.0], cy: 1200 }),
  ],
};

// ---------- 42. Haunted house attraction ----------
function hauntRoom(T, o = {}) {
  g.fillStyle = vgrad(0, H, [[0, '#4a1a6a'], [1, '#150420']]); g.fillRect(-300, -300, W + 600, H + 600);
  for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(255,140,30,0.15)'; g.beginPath(); g.moveTo(i * 200, -100); g.lineTo(i * 200 + 120, 1500); g.lineTo(i * 200 - 40, 1500); g.fill(); }
  rect(-300, 1500, W + 600, 600, '#1a0a1a');
  for (let i = 0; i < 5; i++) { const x = 120 + i * 210; g.fillStyle = '#ff8a1f'; g.beginPath(); g.ellipse(x, 1480, 40, 34, 0, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.moveTo(x - 20, 1470); g.lineTo(x - 8, 1460); g.lineTo(x - 4, 1476); g.fill(); g.beginPath(); g.moveTo(x + 20, 1470); g.lineTo(x + 8, 1460); g.lineTo(x + 4, 1476); g.fill(); glow(x, 1480, 80, 'rgba(255,160,40,A)', 0.4); }
  if (o.sign) { rect(200, 560, 680, 160, '#111'); C.textBox('HAUNTED HOUSE', W / 2, 640, 90, '#ff8a1f', '#000', 0, 'Anton'); }
}
const robo = T => { const k = Math.floor(T * 2) % 4; const poses = [[-0.1, -0.1], [-0.6, -0.4], [0.3, 0.4], [-0.1, -0.1]]; const p = poses[k]; return () => ({ armL: [P + 0.1, P + 0.05], armR: [p[0], p[1]], legL: [1.75, 1.65], legR: [1.4, 1.5] }); };
SC[42] = {
  hook: 'I hid inside a haunted house attraction', fact: 5, bed: 'drone', thumbShot: 10,
  sfx: [['creak', 0, 0.6, 1], ['sting', 2, 0, 0.6], ['tick', 5, 0.2, 1], ['tick', 5, 1.2, 1], ['tick', 5, 2.2, 1], ['click', 8, 0, 1], ['click', 9, 0.3, 1], ['steps', 11, 0, 1], ['boom', 10, 0, 0.9]],
  shots: [
    sh(0, (lt, T) => { hauntRoom(T, { sign: 1 }); fig({ x: lerp(100, 540, ease(lt)), y: 1500, s: 1.8, ...HERO('#2a6ad0'), pose: () => C.runPose(T, 1), face: 'scared' }); }, { cam: [1.0, 1.1], cy: 1100 }),
    sh(1, (lt, T) => { hauntRoom(T); label('ALL FAKE', 700, 170, '#ff8a1f'); }, { hit: true }),
    sh(2, (lt, T) => { hauntRoom(T); for (let i = 0; i < 9; i++) { const x = 120 + i * 105; line([[x, 200], [x + 6, 300 + (i % 3) * 100 + Math.sin(T + i) * 10]], '#c0101a', 26); } label('THE BLOOD', 1100, 120); }, {}),
    sh(3, (lt, T) => { hauntRoom(T); [200, 540, 880].forEach((x, i) => fig({ x, y: 1500, s: 1.6, kind: 'zombie', pose: robo(T + i * 0.5), face: 'zombie', still: true })); label('THE BODIES', 500, 120); }, {}),
    sh(4, (lt, T) => { hauntRoom(T); fig({ x: 540, y: 1700, s: 3.0, kind: 'zombie', pose: 'arms_up', face: 'terrified', still: true }); label('THE SCREAMING', 400, 110); }, { shake: 4 }),
    sh(5, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#ff8a1f'); circle(540, 980, 300, '#fff', '#111', 18); const a = T * 0.4; line([[540, 980], [540 + Math.cos(a - P / 2) * 230, 980 + Math.sin(a - P / 2) * 230]], '#111', 16); line([[540, 980], [540 + Math.cos(a / 12 - P / 2) * 160, 980 + Math.sin(a / 12 - P / 2) * 160]], '#111', 20); label('FEAR SLOWS TIME', 1680, 110, '#ffffff'); }, { hit: true }),
    sh(6, (lt, T) => { hauntRoom(T); fig({ x: 540, y: 1650, s: 2.2, ...HERO('#2a6ad0'), pose: 'hide', face: 'sad' }); label('NIGHT 1 = 1 WEEK', 500, 100); }, { cam: [1.0, 1.08], cy: 1300 }),
    sh(7, (lt, T) => { hauntRoom(T); [220, 540, 860].forEach((x, i) => fig({ x: i === 2 ? x + lt * 30 : x, y: 1500, s: 1.6, kind: 'zombie', pose: i === 2 ? 'zombieL' : robo(T + i * 0.5), face: 'zombie', still: i !== 2, eyeGlow: i === 2 ? '#ff3b3b' : undefined })); }, { cam: [1.0, 1.2], cx: 800, cy: 1200 }),
    sh(8, (lt, T) => { hauntRoom(T); g.save(); g.translate(540, 1100); g.scale(2.2, 2.2); rect(-120, -60, 240, 120, '#555'); for (let i = 0; i < 3; i++) { g.save(); g.translate(-60 + i * 60, 0); g.rotate(T * 3 * (i % 2 ? -1 : 1)); for (let k = 0; k < 8; k++) { g.rotate(P / 4); rect(-6, -36, 12, 14, '#999'); } circle(0, 0, 26, '#888', '#333', 4); g.restore(); } g.restore(); label('ANIMATRONIC', 500, 120, '#ff8a1f'); }, {}),
    sh(9, (lt, T) => { hauntRoom(T); [220, 540, 860].forEach((x, i) => fig({ x, y: 1500, s: 1.6, kind: 'zombie', pose: robo(T + i * 0.5), face: 'zombie', still: true })); label('ON A LOOP', 500, 120); }, {}),
    sh(10, (lt, T) => { hauntRoom(T); fig({ x: 540, y: 1750, s: 3.0, kind: 'zombie', pose: () => C.walkPose(T, 0.6, true, -1), face: 'zombie', eyeGlow: '#ff3b3b' }); }, { cam: [1.0, 1.15], cy: 1250, hit: true }),
    sh(11, (lt, T) => { hauntRoom(T); fig({ x: lerp(980, 640, ease(lt)), y: 1500, s: 1.8, kind: 'zombie', pose: () => C.walkPose(T, 0.6, true, -1), face: 'zombie', eyeGlow: '#ff3b3b' }); fig({ x: 220, y: 1600, s: 1.8, ...HERO('#2a6ad0'), pose: 'hide', face: 'terrified', look: [1, 0] }); }, { cam: [1.0, 1.12], cy: 1300 }),
    sh(12, (lt, T) => { hauntRoom(T, { sign: 1 }); [220, 540, 860].forEach((x, i) => fig({ x, y: 1500, s: 1.6, kind: 'zombie', pose: robo(T + i * 0.5), face: 'zombie', still: true })); }, { cam: [1.15, 1.0], cy: 1100 }),
  ],
};

module.exports = SC;
