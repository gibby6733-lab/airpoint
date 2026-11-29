// Scenes for the long (16:9) videos. Shots are keyed by sentence index from voiceNN_timing.json.
const E = '../shorts/engine/';
const C = require(E + 'core.cjs');
const K = require(E + 'kit.cjs');
const { W, H, g, clamp, ease, lerp, line, rect, circle, ell, vgrad, rgrad, glow, fig, crowd, P } = C;
const sh = (at, draw, o = {}) => ({ at, draw, ...o });
const HERO = (vest, extra = {}) => ({ kind: 'hero', headlamp: true, vest, ...extra });
const label = (t, x, y, size = 90, col = '#fff') => C.textBox(t, x, y, size, col, '#000', 14, 'Anton', 'center', 1500);
const climb = () => ({ armL: [-1.9, -1.7], armR: [-1.3, -1.6], legL: [1.9, 1.4], legR: [1.2, 1.7] });
const SC = {};

// ======================= 1. SHARK TUNNEL =======================
function lobby(T, o = {}) {
  C.room('#1d2a44', '#0b111d', 860, '#121a2c');
  for (let i = 0; i < 3; i++) { const x = 120 + i * 420; rect(x, 220, 340, 420, '#0d4a6a'); g.strokeStyle = '#08121c'; g.lineWidth = 14; g.strokeRect(x, 220, 340, 420); for (let f = 0; f < 4; f++) { const fx = x + ((T * 40 * (f + 1) + f * 90) % 340), fy = 300 + f * 80; ell(fx, fy, 18, 9, ['#ff8a1f', '#ffd23f', '#5ad0ff', '#ff5a7a'][f]); } glow(x + 170, 430, 260, 'rgba(80,200,255,A)', 0.25); }
  // entrance doors on the right
  rect(1420, 180, 440, 680, '#0a0f18'); rect(1440, 200, 190, 660, 'rgba(160,200,230,0.18)'); rect(1650, 200, 190, 660, 'rgba(160,200,230,0.18)');
  g.strokeStyle = '#8a96a6'; g.lineWidth = 12; g.strokeRect(1440, 200, 190, 660); g.strokeRect(1650, 200, 190, 660);
  if (o.mob) { const sx = (o.shake || 0) * Math.sin(T * 40) * 6; for (let i = 0; i < 6; i++) { const x = 1470 + i * 65 + sx, y = 380 + (i % 3) * 120; g.globalAlpha = 0.85; circle(x, y, 38, '#93a08d', '#0c0c0c', 4); circle(x - 12, y - 4, 6, '#000'); circle(x + 12, y - 4, 6, '#000'); ell(x, y + 16, 8, 10, '#000'); g.globalAlpha = 1; circle(x - 40, y + 70, 20, '#7d8a77', '#0c0c0c', 4); circle(x + 40, y + 60, 20, '#7d8a77', '#0c0c0c', 4); } }
  rect(-300, 860, W + 600, 300, '#0b111d');
}
function tunnelH(T, o = {}) {
  g.fillStyle = vgrad(0, H, [[0, '#1aa3c9'], [0.6, '#0b5f86'], [1, '#04253a']]); g.fillRect(-300, -300, W + 600, H + 600);
  for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(220,250,255,0.06)'; g.beginPath(); g.moveTo(i * 140 + Math.sin(T + i) * 40, -100); g.lineTo(i * 140 + 90, 900); g.lineTo(i * 140 - 40, 900); g.fill(); }
  if (!o.noSharks) { K.shark(lerp(-300, 2200, (T * 0.05) % 1), 190, 1.1, 1); K.shark(lerp(2200, -300, (T * 0.04 + 0.4) % 1), 330, 0.8, -1); }
  if (o.zombie !== undefined) { const zx = lerp(1700, 200, o.zombie); fig({ x: zx, y: 400, s: 1.0, kind: 'zombie', pose: () => C.walkPose(T, 0.35, true, -1), face: 'zombie', look: [0, 1], bodyCol: '#2a3a5a', extra: (hd) => { rect(hd[0] - 30, hd[1] - 46, 60, 16, '#1a2a4a'); } }); }
  // arch
  g.strokeStyle = '#a9c4cf'; g.lineWidth = 24; g.beginPath(); g.ellipse(960, 1000, 1150, 640, 0, P, 0); g.stroke();
  g.strokeStyle = 'rgba(200,240,255,0.35)'; g.lineWidth = 8; g.beginPath(); g.ellipse(960, 1000, 1110, 610, 0, P + 0.3, P + 0.9); g.stroke();
  g.fillStyle = vgrad(860, H, [[0, '#2b3a40'], [1, '#0b1215']]); g.fillRect(-300, 860, W + 600, 400); rect(-300, 856, W + 600, 8, '#5a6a72');
  if (o.doors) { [60, 1760].forEach(x => { rect(x, 520, 100, 340, '#6a7686'); circle(x + 50, 690, 18, '#333'); }); }
  if (o.night) { g.fillStyle = 'rgba(0,10,40,0.35)'; g.fillRect(-300, -300, W + 600, H + 600); }
}
function tankSideH(T, o = {}) {
  g.fillStyle = vgrad(0, H, [[0, '#08101e'], [1, '#08101e']]); g.fillRect(-300, -300, W + 600, H + 600);
  g.fillStyle = vgrad(560, H, [[0, '#1aa3c9'], [1, '#04253a']]); g.fillRect(-300, 560, W + 600, H);
  g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 5; g.beginPath(); for (let x = -50; x < W + 50; x += 20) g.lineTo(x, 560 + Math.sin(x / 50 + T * 2) * 6); g.stroke();
  K.shark(lerp(-300, 2200, (T * 0.05) % 1), 800, 1.0, 1); K.shark(lerp(2200, -300, (T * 0.04 + 0.5) % 1), 980, 0.8, -1);
  if (o.turn) { for (let i = 0; i < 4; i++) K.shark(lerp(400 + i * 350, o.tx || 960, ease(o.turn)), lerp(760 + (i % 2) * 180, 640, ease(o.turn)), 0.9, i % 2 ? -1 : 1); }
  rect(-300, 440, W + 600, 26, '#f2c230'); for (let i = 0; i < 40; i++) rect(i * 52 - 20, 466, 8, 40, '#c99a1a'); rect(-300, 330, W + 600, 8, '#f2c230'); for (let i = 0; i < 20; i++) rect(i * 110, 330, 8, 110, '#f2c230');
  rect(80, 440, 18, 640, '#8a96a6'); rect(150, 440, 18, 640, '#8a96a6'); for (let i = 0; i < 12; i++) rect(80, 470 + i * 55, 88, 8, '#8a96a6');
  rect(1700, 200, 160, 30, '#555'); line([[1780, 230], [1780, 440]], '#8a96a6', 10); // roof hatch
  if (o.dark) { g.fillStyle = `rgba(0,0,20,${o.dark})`; g.fillRect(-300, -300, W + 600, H + 600); }
}
function roof(T, o = {}) {
  C.nightSky(T, '#04050d', '#141634', '#3a2340', 700); C.moon(1600, 180, 60);
  K.silhouetteCity(760, '#0b0d16', 7); K.windowsLit(760, 9);
  if (o.sirens) { glow(400, 650, 300, `rgba(255,40,40,A)`, 0.4 * (Math.sin(T * 8) > 0 ? 1 : 0.2)); glow(1300, 680, 300, `rgba(40,80,255,A)`, 0.4 * (Math.sin(T * 8) > 0 ? 0.2 : 1)); }
  rect(-300, 760, W + 600, 400, '#2a2a34'); rect(-300, 756, W + 600, 10, '#4a4a5a');
  rect(1200, 800, 300, 40, '#555'); rect(1220, 780, 260, 30, o.hatchOpen ? '#111' : '#6a6a7a');
}
SC[1] = {
  bed: 'underwater', facts: [[18, 'Big aquarium windows are acrylic, and the largest panels can be over a foot thick'], [23, 'Water absorbs red light first, so deep water looks blue'], [42, 'Sharks sense the electric signals of a beating heart through organs in their snouts']],
  sfx: [['steps', 2, 0, 0.6], ['static', 3, 0, 0.8], ['click', 4, 0.6, 1], ['glassShake', 5, 0.4, 1.1], ['glassShake', 7, 0, 1.1], ['heartbeat', 11, 0, 1], ['steps', 12, 0, 1], ['thump', 19, 0.8, 1], ['thump', 19, 1.4, 1], ['tap', 26, 0, 1.2], ['tap', 27, 0, 1.2], ['tap', 28, 0, 1.2], ['tap', 40, 0.9, 1.1], ['tap', 40, 1.4, 1.1], ['sting', 33, 0, 1], ['creak', 53, 0, 1], ['splash', 55, 0, 1.2], ['heartbeat', 59, 0, 1.1], ['heartbeat', 60, 0, 1.1], ['thump', 61, 1.2, 1], ['alarm', 63, 0, 0.6], ['carAlarm', 64, 0, 0.6], ['tap', 65, 0.6, 1.2], ['tap', 66, 0.2, 1.2], ['sting', 67, 0, 1.1]],
  shots: [
    sh(0, (lt, T) => { lobby(T); fig({ x: lerp(300, 900, lt), y: 980, s: 1.9, ...HERO('#2a7a8a', { lampOn: true }), pose: () => C.walkPose(T, 0.7), face: 'neutral' }); }, { cam: [1.0, 1.08] }),
    sh(2, (lt, T) => { tunnelH(T); fig({ x: 700, y: 980, s: 1.8, ...HERO('#2a7a8a'), pose: 'hold', face: 'happy', look: [0, -1], held: (p) => { rect(p[0] - 20, p[1] - 30, 40, 50, '#c9a06a'); } }); for (let i = 0; i < 6; i++) { const k = (T * 0.7 + i / 6) % 1; ell(760 + i * 12, 600 - k * 200, 6, 4, '#c9a06a'); } }, { cam: [1.0, 1.06] }),
    sh(3, (lt, T) => { lobby(T); rect(800, 760, 220, 120, '#333'); rect(820, 780, 120, 60, '#5a8a5a'); circle(980, 810, 20, '#999'); label('STAY INDOORS', 910, 300, 110, '#ff4b4b'); fig({ x: 1150, y: 980, s: 1.8, ...HERO('#2a7a8a'), pose: 'stand', face: 'scared', look: [-1, 0] }); }, { cam: [1.05, 1.12] }),
    sh(4, (lt, T) => { lobby(T); fig({ x: 1380, y: 980, s: 1.9, ...HERO('#2a7a8a'), pose: 'reach', face: 'determined', look: [1, 0] }); }, { cam: [1.1, 1.2], cx: 1500 }),
    sh(5, (lt, T) => { lobby(T, { mob: 1, shake: 1 }); fig({ x: 900, y: 980, s: 1.9, ...HERO('#2a7a8a'), pose: 'scared', face: 'scared', look: [1, 0] }); }, { cam: [1.0, 1.1], cx: 1300, shake: 3, hit: true }),
    sh(7, (lt, T) => { lobby(T, { mob: 1, shake: 1 }); }, { cam: [1.6, 1.8], cx: 1640, cy: 480, shake: 5 }),
    sh(9, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#0a0f18'); rect(200, 80, 1520, 920, 'rgba(160,200,230,0.15)'); fig({ x: 960, y: 1500, s: 5.0, kind: 'zombie', pose: 'reach', face: 'zombie', eyeGlow: '#ff3b3b' }); g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(200, 80, 1520, 920); }, { cam: [1.0, 1.1], hit: true }),
    sh(10, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#0a0f18'); label('NO BREATH. NO FOG.', 960, 540, 130, '#ffffff'); }, {}),
    sh(11, (lt, T) => { lobby(T, { mob: 1, shake: 1 }); fig({ x: 900, y: 980, s: 1.9, ...HERO('#2a7a8a'), pose: 'stand', face: 'terrified', look: [1, 0] }); label('10 MINUTES', 700, 160, 100, '#ffd23f'); }, { cam: [1.15, 1.05], cx: 900 }),
    sh(12, (lt, T) => { lobby(T); fig({ x: lerp(1300, -100, lt), y: 980, s: 1.9, ...HERO('#2a7a8a', { lampOn: true }), pose: () => C.runPose(T, -1), face: 'scared' }); }, { cam: [1.0, 1.05], sfx: ['whoosh'] }),
    sh(13, (lt, T) => { tunnelH(T, { doors: 1 }); label('THE SHARK TUNNEL', 960, 540, 140, '#ffffff'); }, { hit: true }),
    sh(14, (lt, T) => { tunnelH(T, { doors: 1 }); for (let i = 0; i < 4; i++) fig({ x: 400 + i * 300 + Math.sin(T + i) * 10, y: 980, s: 1.4, kind: i % 2 ? 'kid' : 'adult', pose: 'point', face: 'happy', look: [0, -1], dress: ['#e94b3c', '#3a6ad0', '#ffd23f', '#3a9a3a'][i] }); }, { cam: [1.0, 1.08] }),
    sh(16, (lt, T) => { tunnelH(T); fig({ x: 960, y: 980, s: 2.0, ...HERO('#2a7a8a'), pose: 'point', face: 'determined', look: [0, -1] }); }, { cam: [1.05, 1.15] }),
    sh(17, (lt, T) => { tunnelH(T, { noSharks: true }); rect(560, 200, 800, 520, 'rgba(200,240,255,0.15)'); g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(560, 200, 800, 520); rect(900, 200, 120, 520, 'rgba(200,240,255,0.35)'); label('ACRYLIC', 960, 400, 150, '#ffffff'); label('1 FOOT THICK', 960, 600, 90, '#ffd23f'); }, { hit: true }),
    sh(19, (lt, T) => { tunnelH(T, { doors: 1 }); fig({ x: lerp(1500, 1700, ease(lt * 2)), y: 980, s: 1.9, ...HERO('#2a7a8a'), pose: 'reach', face: 'determined', look: [1, 0] }); }, { cam: [1.0, 1.1], cx: 1500 }),
    sh(20, (lt, T) => { tunnelH(T); rect(760, 860, 400, 30, '#555'); [[800, '#e94b3c'], [880, '#3a6ad0'], [960, '#ffd23f']].forEach(([x, c]) => rect(x, 800, 60, 60, c)); K.bottle(1060, 860, 0.9); rect(1120, 830, 90, 26, '#222'); fig({ x: 560, y: 980, s: 1.8, ...HERO('#2a7a8a'), pose: 'sit', face: 'relief' }); }, { cam: [1.05, 1.12] }),
    sh(21, (lt, T) => { tunnelH(T); K.shark(lerp(-300, 2200, lt), 420, 1.8, 1); fig({ x: 960, y: 980, s: 1.8, ...HERO('#2a7a8a'), pose: 'lie', face: 'neutral', look: [0, -1] }); }, { cam: [1.0, 1.08] }),
    sh(22, (lt, T) => { tunnelH(T, { night: 1 }); fig({ x: 960, y: 980, s: 1.8, ...HERO('#2a7a8a'), pose: 'lie', face: 'relief' }); label(['NIGHT 1', 'NIGHT 2', 'NIGHT 3'][Math.min(2, Math.floor(lt * 3))], 960, 200, 110); }, { cam: [1.0, 1.05] }),
    sh(23, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#0b5f86'); const cols = ['#ff3b3b', '#ff9a1f', '#ffe14a', '#3ad06a', '#3a8aff']; cols.forEach((c, i) => { const fade = clamp(1 - lt * 2 + i * 0.12); rect(360 + i * 260, 260, 180, 420 * Math.max(0.05, i < 3 ? fade : 1), c); }); label('RED FADES FIRST', 960, 820, 100, '#ffffff'); }, { hit: true }),
    sh(24, (lt, T) => { tunnelH(T, { night: 1 }); fig({ x: 960, y: 980, s: 1.8, ...HERO('#2a7a8a'), pose: 'lie', face: 'relief' }); }, { cam: [1.1, 1.0] }),
    sh(25, (lt, T) => { tunnelH(T, { night: 1 }); fig({ x: 960, y: 980, s: 1.8, ...HERO('#2a7a8a'), pose: 'lie', face: 'scared', look: [0, -1] }); }, { cam: [1.0, 1.1], hit: true }),
    sh(26, (lt, T) => { tunnelH(T, { night: 1 }); bigTap(T, lt); }, { shake: 4 }),
    sh(29, (lt, T) => { tunnelH(T, { night: 1, doors: 1 }); fig({ x: lerp(300, 1600, lt), y: 980, s: 1.8, ...HERO('#2a7a8a', { lampOn: true }), pose: () => C.walkPose(T, 0.8), face: 'scared' }); }, { cam: [1.0, 1.05] }),
    sh(32, (lt, T) => { tunnelH(T, { night: 1 }); fig({ x: 960, y: 980, s: 2.0, ...HERO('#2a7a8a', { lampOn: true }), pose: 'stand', face: 'scared', look: [0, -1] }); }, { cam: [1.1, 1.2] }),
    sh(33, (lt, T) => { tunnelH(T, { night: 1, zombie: lt * 0.6 }); }, { cam: [1.2, 1.35], cy: 320, hit: true }),
    sh(34, (lt, T) => { g.fillStyle = vgrad(0, H, [[0, '#0b5f86'], [1, '#04253a']]); g.fillRect(-300, -300, W + 600, H + 600); fig({ x: 960, y: 1900, s: 5.5, kind: 'zombie', pose: 'stand', face: 'zombie', eyeGlow: '#cfd8c8', bodyCol: '#2a3a5a', extra: (hd, s2, hip, arms, sc) => { rect(hd[0] - 45 * sc, hd[1] - 46 * sc, 90 * sc, 18 * sc, '#1a2a4a'); rect(s2[0] + 10 * sc, s2[1] + 20 * sc, 24 * sc, 18 * sc, '#ffd23f'); } }); }, { cam: [1.0, 1.1] }),
    sh(37, (lt, T) => { tankSideH(T); fig({ x: lerp(900, 1000, lt), y: lerp(440, 1000, ease(lt)), s: 1.2, kind: 'zombie', pose: 'arms_up', face: 'zombie', bodyCol: '#2a3a5a' }); }, { cam: [1.0, 1.08] }),
    sh(39, (lt, T) => { tunnelH(T, { night: 1, zombie: 0.3 + lt * 0.4 }); fig({ x: 960, y: 980, s: 1.8, ...HERO('#2a7a8a', { lampOn: true }), pose: 'hide', face: 'terrified', look: [0, -1] }); }, { cam: [1.0, 1.06] }),
    sh(40, (lt, T) => { g.fillStyle = vgrad(0, H, [[0, '#0b5f86'], [1, '#04253a']]); g.fillRect(-300, -300, W + 600, H + 600); fig({ x: 960, y: 1300, s: 3.6, kind: 'zombie', pose: 'arms_up', face: 'zombie', look: [0, 1], bodyCol: '#2a3a5a' }); g.fillStyle = 'rgba(200,240,255,0.12)'; g.fillRect(-300, -300, W + 600, H + 600); }, { cam: [1.0, 1.12], shake: 3 }),
    sh(41, (lt, T) => { tunnelH(T, { night: 1, zombie: 0.7 }); K.shark(lerp(-300, 2200, lt), 260, 1.6, 1); }, { cam: [1.0, 1.08] }),
    sh(42, (lt, T) => { tunnelH(T, { noSharks: true }); K.shark(960, 480, 2.6, 1); for (let i = 0; i < 4; i++) { const r = 80 + ((T * 160 + i * 70) % 300); g.strokeStyle = `rgba(255,240,120,${1 - r / 380})`; g.lineWidth = 8; g.beginPath(); g.arc(560, 470, r, -0.9, 0.9); g.stroke(); } }, { hit: true }),
    sh(43, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#03141f'); g.strokeStyle = '#3cff8a'; g.lineWidth = 8; g.beginPath(); g.moveTo(0, 540); g.lineTo(W, 540); g.stroke(); label('NO HEARTBEAT', 960, 360, 120, '#3cff8a'); }, {}),
    sh(44, (lt, T) => { tunnelH(T, { night: 1, zombie: 0.75 }); K.shark(lerp(2200, -300, lt), 200, 1.4, -1); }, {}),
    sh(45, (lt, T) => { tunnelH(T, { night: 1, zombie: 0.5 }); fig({ x: 960, y: 980, s: 1.8, ...HERO('#2a7a8a'), pose: 'hide', face: 'terrified', look: [0, -1] }); }, { cam: [1.15, 1.3], cy: 600, hit: true }),
    sh(46, (lt, T) => { tunnelH(T, { night: 1 }); K.bottle(1100, 960, 1.2, false); fig({ x: 860, y: 980, s: 1.8, ...HERO('#2a7a8a'), pose: 'sit', face: 'sad' }); label('DAY 6', 960, 180, 110); }, { cam: [1.0, 1.08] }),
    sh(47, (lt, T) => { tankSideH(T); fig({ x: 124, y: 1060, s: 1.2, ...HERO('#2a7a8a'), pose: 'stand', face: 'determined', look: [0, -1] }); }, { cam: [1.0, 1.06] }),
    sh(48, (lt, T) => { tankSideH(T); label('THE CATWALK', 960, 250, 90, '#ffd23f'); }, { cam: [1.1, 1.0], cy: 450 }),
    sh(52, (lt, T) => { tankSideH(T, { dark: 0.45 }); fig({ x: 124, y: lerp(1150, 440, ease(lt)), s: 1.2, ...HERO('#2a7a8a', { lampOn: true }), pose: climb, face: 'scared', look: [0, -1] }); }, { cam: [1.0, 1.1], cx: 300, cy: 600 }),
    sh(54, (lt, T) => { tankSideH(T, { dark: 0.45 }); fig({ x: 900, y: 440, s: 1.2, ...HERO('#2a7a8a', { lampOn: true }), pose: 'reach', face: 'terrified', look: [0, 1] }); const k = ease(lt); circle(940, lerp(460, 570, k), 14, '#ffe9a0'); if (lt > 0.6) { for (let i = 0; i < 8; i++) circle(940 + Math.cos(i) * 60 * (lt - 0.6) * 5, 560 - Math.abs(Math.sin(i)) * 80 * (lt - 0.6) * 4, 10, '#e9f7ff'); } }, { cam: [1.2, 1.3], cx: 900, cy: 480 }),
    sh(56, (lt, T) => { tankSideH(T, { dark: 0.45, turn: lt, tx: 900 }); fig({ x: 900, y: 440, s: 1.2, ...HERO('#2a7a8a'), pose: 'scared', face: 'terrified', look: [0, 1] }); }, { cam: [1.0, 1.1], cy: 500, hit: true }),
    sh(59, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#3a0008'); const b = 1 + 0.15 * Math.max(0, Math.sin(T * 9)); g.save(); g.translate(960, 500); g.scale(b, b); g.fillStyle = '#e0202a'; g.beginPath(); g.moveTo(0, 120); g.bezierCurveTo(-260, -40, -120, -220, 0, -90); g.bezierCurveTo(120, -220, 260, -40, 0, 120); g.fill(); g.restore(); }, { shake: 3 }),
    sh(61, (lt, T) => { tankSideH(T, { dark: 0.45, turn: 1, tx: 1700 }); fig({ x: lerp(900, 1780, ease(lt * 1.3)), y: 440, s: 1.2, ...HERO('#2a7a8a'), pose: () => C.runPose(T, 1), face: 'terrified' }); }, { cam: [1.0, 1.05], sfx: ['whoosh'] }),
    sh(62, (lt, T) => { roof(T, { sirens: 1 }); fig({ x: 800, y: 900, s: 1.8, ...HERO('#2a7a8a'), pose: 'lie', face: 'relief' }); }, { cam: [1.0, 1.08] }),
    sh(65, (lt, T) => { roof(T); fig({ x: 800, y: 900, s: 1.8, ...HERO('#2a7a8a'), pose: 'lie', face: 'terrified', look: [1, 0] }); const j = Math.sin(T * 20) * 4; rect(1220, 780 + j, 260, 30, '#6a6a7a'); }, { cam: [1.1, 1.25], cx: 1200, cy: 800, hit: true }),
    sh(67, (lt, T) => { roof(T, { hatchOpen: 1 }); fig({ x: 1350, y: lerp(1100, 860, ease(lt)), s: 1.8, kind: 'zombie', pose: 'reach', face: 'zombie', eyeGlow: '#ff3b3b', bodyCol: '#2a3a5a', extra: (hd) => { rect(hd[0] - 30, hd[1] - 46, 60, 16, '#1a2a4a'); } }); fig({ x: 600, y: 900, s: 1.8, ...HERO('#2a7a8a'), pose: 'scared', face: 'terrified', look: [1, 0] }); }, { cam: [1.0, 1.1], hit: true }),
    sh(69, (lt, T) => { roof(T, { hatchOpen: 1, sirens: 1 }); crowd(T, { n: 14, y0: 760, y1: 1000, xc: 960, spread: 1800, sMin: 0.5, sMax: 1.2, adv: 0.01 }); }, { cam: [1.0, 1.1] }),
    sh(70, (lt, T) => { tunnelH(T, { night: 1, zombie: 0.5 }); }, { cam: [1.15, 1.0] }),
  ],
};
function bigTap(T, lt) { const k = (T * 1.4) % 1; fig({ x: 960, y: 1500, s: 3.6, kind: 'zombie', pose: 'arms_up', face: 'zombie', look: [0, 1], bodyCol: '#2a3a5a' }); if (k < 0.2) { g.strokeStyle = `rgba(255,255,255,${1 - k * 5})`; g.lineWidth = 8; g.beginPath(); g.arc(960, 300, 120 + k * 400, 0, 7); g.stroke(); } label('TAP.', 960, 140, 120, '#ffffff'); }

// ======================= 2. SNOW CAVE =======================
function mountainH(T, o = {}) {
  const sun = o.sunset ? 1 : 0, day = o.day ? 1 : 0;
  g.fillStyle = vgrad(0, 700, [[0, day ? '#5ab8ff' : sun ? '#ff8a5a' : '#060914'], [1, day ? '#dff3ff' : sun ? '#ffd29a' : '#2b3554']]); g.fillRect(-300, -300, W + 600, 1100);
  if (!day && !sun) { C.moon(1600, 160, 55); for (let i = 0; i < 80; i++) rect((i * 251) % W, (i * 97) % 500, 3, 3, 'rgba(255,255,255,0.7)'); }
  g.fillStyle = '#eef4fb'; g.beginPath(); g.moveTo(-300, 760); g.lineTo(500, 260); g.lineTo(900, 520); g.lineTo(1300, 220); g.lineTo(2300, 820); g.lineTo(2300, H + 300); g.lineTo(-300, H + 300); g.fill();
  g.fillStyle = '#c9d6e8'; g.beginPath(); g.moveTo(1300, 220); g.lineTo(1450, 420); g.lineTo(1340, 380); g.fill();
  if (o.lodge) { rect(1350, 640, 420, 240, '#4a3020'); g.fillStyle = '#6b4a30'; g.beginPath(); g.moveTo(1320, 650); g.lineTo(1560, 520); g.lineTo(1800, 650); g.fill(); rect(1400, 710, 90, 80, o.lodgeDark ? '#20140c' : '#ffcf7a'); rect(1620, 710, 90, 80, o.lodgeDark ? '#20140c' : '#ffcf7a'); }
  if (o.lift) { line([[-100, 300], [2000, 820]], '#333', 5); for (let i = 0; i < 6; i++) { const x = ((i * 380 + (o.liftRun ? T * 60 : 0)) % 2200) - 100, y = 300 + (x + 100) * 0.2476; line([[x, y], [x, y + 60]], '#333', 5); rect(x - 34, y + 60, 68, 14, '#333'); } [200, 1100].forEach(x => { rect(x - 10, 300 + (x + 100) * 0.2476, 20, 700, '#555'); }); }
  for (let i = 0; i < 12; i++) { const x = 40 + i * 170, y = 960 + (i % 3) * 40; g.fillStyle = '#2f5b3a'; g.beginPath(); g.moveTo(x, y - 150); g.lineTo(x - 55, y); g.lineTo(x + 55, y); g.fill(); }
  if (!o.noSnow) C.snow(T, 0.7, 120);
}
function caveCut(T, o = {}) { // cross-section of the snow cave
  g.fillStyle = vgrad(0, 380, [[0, o.day ? '#5ab8ff' : '#060914'], [1, o.day ? '#dff3ff' : '#2b3554']]); g.fillRect(-300, -300, W + 600, 700);
  g.fillStyle = '#eef4fb'; g.beginPath(); g.moveTo(-300, 380); g.quadraticCurveTo(960, 120, 2300, 380); g.lineTo(2300, H + 300); g.lineTo(-300, H + 300); g.fill();
  g.fillStyle = '#2c3a58'; g.beginPath(); g.moveTo(480, 900); g.quadraticCurveTo(540, 420, 960, 400); g.quadraticCurveTo(1380, 420, 1440, 760); g.lineTo(1440, 900); g.fill(); // chamber
  rect(1040, 700, 400, 60, '#c9d6e8'); // sleeping shelf
  g.fillStyle = '#2c3a58'; g.beginPath(); g.moveTo(80, 1000); g.lineTo(80, 880); g.lineTo(520, 860); g.lineTo(520, 1000); g.fill(); // low entrance tunnel
  rect(-300, 1000, W + 600, 200, '#dbe6f2');
  if (o.vent !== false) { rect(950, 200, 20, 210, '#2c3a58'); }
  glow(960, 650, 500, 'rgba(120,170,255,A)', 0.18);
  if (o.arrows) { const k = (T * 0.6) % 1; g.fillStyle = `rgba(255,140,60,${1 - k})`; g.beginPath(); g.moveTo(1250, 650 - k * 150); g.lineTo(1230, 690 - k * 150); g.lineTo(1270, 690 - k * 150); g.fill(); g.fillStyle = `rgba(90,170,255,${1 - k})`; g.beginPath(); g.moveTo(300 - k * 150, 960); g.lineTo(340 - k * 150, 940); g.lineTo(340 - k * 150, 980); g.fill(); }
  if (o.hero !== false) fig({ x: (o.pose && o.pose !== 'lie') ? 1250 : 1330, y: (o.pose && o.pose !== 'lie') ? 900 : 715, s: 1.3, ...HERO('#c0392b', { lampOn: o.lamp }), pose: o.pose || 'lie', face: o.face || 'neutral', look: o.look || [0, -1] });
  if (o.pole !== undefined) { const y = lerp(200, 560, o.pole); line([[1220, 200], [1220, y]], '#222', 12); circle(1220, y - 20, 18, null, '#222', 5); }
  if (o.dig) { for (let i = 0; i < 10; i++) { const a = T * 3 + i; circle(1200 + Math.sin(a) * 120, 380 - Math.abs(Math.cos(a * 1.3)) * 80, 14, '#fff'); } for (let i = 0; i < 6; i++) { const k = (T * 0.8 + i / 6) % 1; circle(1150 + i * 30, 420 + k * 260, 8, '#e9f2ff'); } }
  if (o.hand !== undefined) { const y = lerp(380, 600, o.hand); g.save(); g.translate(1200 + Math.sin(T * 1.5) * 40 * o.hand, y); line([[0, -300], [0, 0]], '#2a2f2a', 22); circle(0, 10, 22, '#93a08d', '#0c0c0c', 4); for (let i = -2; i <= 2; i++) line([[i * 8, 20], [i * 10, 46]], '#93a08d', 7); g.restore(); }
}
SC[2] = {
  bed: 'wind', facts: [[10, 'Snow is mostly trapped air, so a snow cave stays near freezing in far colder weather'], [14, 'Keep the entrance lower than where you sleep: warm air rises, cold air sinks out'], [16, 'Poke a vent hole: a sealed snow cave slowly fills with the carbon dioxide you exhale'], [28, 'Eating snow makes your body spend heat to melt it. Melt it first']],
  sfx: [['bell', 0, 0.5, 0.6], ['crash', 3, 0.3, 0.9], ['crash', 5, 0.2, 1], ['thump', 9, 0.2, 1], ['thump', 9, 0.8, 1], ['thump', 13, 0.3, 0.8], ['whoosh', 21, 0.2, 1.1], ['steps', 22, 0, 0.7], ['heartbeat', 25, 0, 1], ['whoosh', 26, 0.4, 0.9], ['heartbeat', 30, 0, 0.9], ['sting', 31, 0, 0.9], ['crash', 36, 0.1, 1], ['heartbeat', 37, 0, 1.1], ['thump', 41, 0.3, 0.9], ['thump', 42, 0.1, 0.9], ['thump', 44, 0.2, 0.9], ['crash', 47, 0, 1.1], ['sting', 47, 0, 1.1], ['creak', 51, 0, 0.9], ['sting', 58, 0, 1], ['boom', 62, 0, 0.8]],
  shots: [
    sh(0, (lt, T) => { mountainH(T, { lodge: 1, lift: 1, sunset: 1 }); fig({ x: 700, y: 1000, s: 1.6, ...HERO('#c0392b'), pose: 'stand', face: 'neutral' }); }, { cam: [1.0, 1.08] }),
    sh(1, (lt, T) => { mountainH(T, { sunset: 1, noSnow: 1 }); g.save(); g.translate(lerp(900, 2200, ease(lt)), 900); rect(-220, -150, 440, 140, '#ffd23f'); for (let i = 0; i < 5; i++) rect(-200 + i * 85, -130, 65, 50, '#1b2533'); circle(-140, -10, 34, '#111'); circle(140, -10, 34, '#111'); g.restore(); fig({ x: 600, y: 1000, s: 1.8, ...HERO('#c0392b'), pose: 'reach', face: 'sad', look: [1, 0] }); }, { cam: [1.0, 1.05] }),
    sh(2, (lt, T) => { mountainH(T, { lodge: 1, sunset: 1 }); crowd(T, { n: 10, y0: 860, y1: 1000, xc: 1560, spread: 500, sMin: 0.5, sMax: 0.9, adv: 0 }); }, { cam: [1.3, 1.5], cx: 1560, cy: 760, hit: true }),
    sh(3, (lt, T) => { C.room('#6a5a4a', '#3a2e24', 860, '#4a3e32'); rect(100, 500, 600, 360, '#cfd6dc'); for (let i = 0; i < 3; i++) circle(250 + i * 180, 520, 40, '#888'); for (let i = 0; i < 3; i++) fig({ x: 900 + i * 280, y: 1000, s: 1.6, kind: 'zombie', pose: () => C.walkPose(T + i, 0.5, true, -1), face: 'zombie', dress: '#f2efe6' }); }, { cam: [1.0, 1.1] }),
    sh(4, (lt, T) => { C.room('#6a5a4a', '#3a2e24', 860, '#4a3e32'); rect(300, 640, 900, 220, '#8a6a4a'); for (let i = 0; i < 12; i++) rect(360 + i * 70, 600, 50, 40, ['#7a3a1a', '#c0392b', '#ffd23f'][i % 3]); fig({ x: 1400, y: 1000, s: 2.0, ...HERO('#c0392b'), pose: 'hold', face: 'determined', look: [-1, 0], held: (p) => { line([[p[0], p[1] - 120], [p[0], p[1] + 60]], '#777', 10); rect(p[0] - 30, p[1] + 40, 60, 50, '#777'); } }); }, { cam: [1.05, 1.15] }),
    sh(5, (lt, T) => { mountainH(T, { lodge: 1, sunset: 1 }); fig({ x: lerp(1300, 600, lt), y: 1000, s: 1.6, ...HERO('#c0392b'), pose: () => C.runPose(T, -1), face: 'scared' }); }, { cam: [1.0, 1.06], sfx: ['whoosh'] }),
    sh(6, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#f4f8ff'); C.snow(T, 0.9, 200); fig({ x: 960, y: 900, s: 1.4, ...HERO('#c0392b'), pose: () => C.walkPose(T, 0.5), face: 'scared' }); }, { cam: [1.0, 1.15] }),
    sh(7, (lt, T) => { mountainH(T, { sunset: 1 }); g.fillStyle = 'rgba(10,20,60,0.35)'; g.fillRect(-300, -300, W + 600, H + 600); label('-15°F AND FALLING', 960, 200, 100, '#7fd0ff'); }, { cam: [1.0, 1.08] }),
    sh(9, (lt, T) => { mountainH(T, { lift: 1 }); for (let i = 0; i < 12; i++) circle(960 + Math.sin(T * 9 + i) * 160, 860 - Math.abs(Math.sin(T * 7 + i)) * 200, 18, '#fff'); fig({ x: 960, y: 1000, s: 2.0, ...HERO('#c0392b', { lampOn: true }), pose: () => ({ armL: [2.2 + Math.sin(T * 6) * 0.4, 2.6], armR: [1.4 + Math.sin(T * 6) * 0.4, 2.0], legL: [1.9, 1.6], legR: [1.3, 1.5] }), face: 'determined' }); }, { cam: [1.05, 1.15], shake: 2 }),
    sh(10, (lt, T) => { caveCut(T, { hero: false }); for (let i = 0; i < 40; i++) circle(200 + (i * 137) % 1500, 500 + (i * 89) % 400, 9, null, '#7a8aa8', 3); label('SNOW = TRAPPED AIR', 960, 200, 100, '#2a6ad0'); }, { hit: true }),
    sh(12, (lt, T) => { caveCut(T); label('INSIDE: ~32°F', 860, 520, 80, '#7fd0ff'); label('OUTSIDE: -15°F', 960, 150, 80, '#2a6ad0'); }, { cam: [1.0, 1.05] }),
    sh(13, (lt, T) => { mountainH(T, { lift: 1 }); fig({ x: 1150, y: 980, s: 1.6, ...HERO('#c0392b', { lampOn: true }), pose: 'hide', face: 'determined' }); }, { cam: [1.1, 1.2], cx: 1150, cy: 800 }),
    sh(14, (lt, T) => { caveCut(T, { arrows: 1 }); label('WARM AIR RISES', 1270, 330, 64, '#ff8a3a'); label('COLD AIR SINKS OUT', 340, 780, 64, '#5ab0ff'); }, { hit: true }),
    sh(15, (lt, T) => { caveCut(T, { pole: 0.5 + 0.5 * Math.sin(T * 3) }); label('VENT', 960, 130, 90, '#ffd23f'); }, { cam: [1.05, 1.15], cy: 400 }),
    sh(16, (lt, T) => { caveCut(T, { face: 'relief' }); for (let i = 0; i < 6; i++) { const k = (T * 0.4 + i / 6) % 1; circle(1000 - k * 40, 650 - k * 400, 14 + k * 20, `rgba(200,210,230,${0.6 * (1 - k)})`); } label('CO2', 1040, 330, 70, '#ffffff'); }, {}),
    sh(17, (lt, T) => { caveCut(T, { lamp: true, face: 'relief' }); g.fillStyle = 'rgba(0,10,40,0.35)'; g.fillRect(-300, -300, W + 600, H + 600); }, { cam: [1.15, 1.3], cx: 1200, cy: 650 }),
    sh(19, (lt, T) => { mountainH(T, { lift: 1 }); g.fillStyle = 'rgba(0,10,40,0.4)'; g.fillRect(-300, -300, W + 600, H + 600); ell(1150, 960, 160, 60, '#f4f8ff'); }, { cam: [1.1, 1.0] }),
    sh(20, (lt, T) => { caveCut(T, { face: 'neutral' }); label('NIGHT 1', 960, 150, 110); }, {}),
    sh(21, (lt, T) => { mountainH(T, { noSnow: 0 }); fig({ x: lerp(300, 1150, ease(lt)), y: lerp(500, 900, ease(lt)), s: 1.0, kind: 'zombie', pose: 'stand', face: 'zombie', extra: (hd, s2, hip) => { line([[hip[0] - 70, hip[1] + 110], [hip[0] + 90, hip[1] + 130]], '#c33', 10); } }); label('NIGHT 2', 960, 150, 110); }, { cam: [1.0, 1.1] }),
    sh(24, (lt, T) => { caveCut(T, { face: 'scared' }); fig({ x: 1220, y: 300, s: 1.0, kind: 'zombie', pose: 'stand', face: 'zombie', look: [0, 1] }); }, { cam: [1.1, 1.2], cy: 500 }),
    sh(25, (lt, T) => { caveCut(T, { face: 'terrified' }); }, { cam: [1.3, 1.4], cx: 1260, cy: 620, hit: true }),
    sh(26, (lt, T) => { caveCut(T, { face: 'relief' }); fig({ x: lerp(1220, 1900, ease(lt)), y: 300, s: 1.0, kind: 'zombie', pose: () => C.walkPose(T, 0.4, true, 1), face: 'zombie' }); }, {}),
    sh(27, (lt, T) => { caveCut(T, { pose: 'sit', face: 'sad' }); K.bottle(1380, 895, 0.8, false); label('NIGHT 3', 960, 150, 110); }, {}),
    sh(28, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#2a6ad0'); circle(760, 560, 160, '#f4f8ff'); label('EAT SNOW?', 760, 300, 90); line([[980, 560], [1100, 560]], '#fff', 14); circle(1300, 560, 160, '#ff5a3a'); label('YOU LOSE HEAT', 1300, 300, 80, '#ffd23f'); }, { hit: true }),
    sh(29, (lt, T) => { caveCut(T, { pose: 'hold', face: 'determined' }); glow(1290, 760, 120, 'rgba(255,170,80,A)', 0.4); }, { cam: [1.2, 1.3], cx: 1260, cy: 640 }),
    sh(30, (lt, T) => { mountainH(T, { lodge: 1, lodgeDark: 1, lift: 1 }); for (let i = 0; i < 10; i++) fig({ x: 200 + i * 160, y: 800 + (i % 3) * 70, s: 0.8, kind: 'zombie', pose: 'stand', face: 'zombie', eyeGlow: '#ff3b3b', look: [1, 0] }); label('NIGHT 4', 960, 150, 110); }, { cam: [1.0, 1.1] }),
    sh(32, (lt, T) => { mountainH(T, { lift: 1 }); const n = lt < 0.5 ? 10 : 20; for (let i = 0; i < n; i++) fig({ x: 100 + (i * 97) % 1720, y: 760 + (i % 4) * 70, s: 0.6 + (i % 4) * 0.1, kind: 'zombie', pose: 'stand', face: 'zombie', eyeGlow: '#ff3b3b' }); bigNum(String(n), T); }, { cam: [1.0, 1.06], hit: true }),
    sh(35, (lt, T) => { mountainH(T, { lift: 1 }); for (let i = 0; i < 8; i++) fig({ x: 200 + i * 220, y: 1000, s: 1.3, kind: 'zombie', pose: 'stand', face: 'zombie', look: [0, -0.3], headCol: '#b9d0de' }); }, { cam: [1.0, 1.08] }),
    sh(36, (lt, T) => caveCut(T, { pole: ease(clamp(lt * 3)), face: 'terrified', look: [0, -1] }), { cam: [1.3, 1.4], cx: 1240, cy: 560, hit: true, shake: 5 }),
    sh(38, (lt, T) => caveCut(T, { pole: 1, face: 'scared', look: [0, -1] }), { cam: [1.6, 1.7], cx: 1240, cy: 640 }),
    sh(40, (lt, T) => caveCut(T, { pole: 1 - ease(clamp(lt * 2)), face: 'scared', look: [0, -1] }), { cam: [1.3, 1.25], cx: 1240, cy: 560 }),
    sh(41, (lt, T) => caveCut(T, { dig: true, face: 'scared', look: [0, -1] }), { cam: [1.1, 1.2], cy: 500, shake: 3 }),
    sh(45, (lt, T) => caveCut(T, { dig: true, face: 'terrified', look: [0, -1] }), { cam: [1.3, 1.35], cx: 1240, cy: 600, shake: 4 }),
    sh(46, (lt, T) => { caveCut(T, { hero: false, dig: true }); fig({ x: 1150, y: 900, s: 1.4, ...HERO('#c0392b', { lampOn: true }), pose: 'hold', face: 'terrified', look: [-1, -1], held: (p) => { line([[p[0], p[1] - 120], [p[0], p[1] + 60]], '#777', 10); rect(p[0] - 30, p[1] + 40, 60, 50, '#777'); } }); }, { cam: [1.2, 1.3], cx: 1240, cy: 600 }),
    sh(47, (lt, T) => { caveCut(T, { hero: false, hand: ease(clamp(lt * 3)) }); fig({ x: 1150, y: 900, s: 1.4, ...HERO('#c0392b', { lampOn: true }), pose: 'scared', face: 'terrified', look: [-1, -1] }); }, { cam: [1.3, 1.4], cx: 1260, cy: 560, hit: true, shake: 6 }),
    sh(48, (lt, T) => { rect(-300, -300, W + 600, H + 600, '#1a2236'); g.save(); g.translate(960, 300); g.scale(3, 3); line([[0, -300], [0, 0]], '#2a2f2a', 22); circle(0, 10, 22, '#93a08d', '#0c0c0c', 4); for (let i = -2; i <= 2; i++) line([[i * 8, 20], [i * 10, 46]], '#93a08d', 7); g.restore(); C.snow(T, 0.6, 60); }, { cam: [1.0, 1.1], shake: 2 }),
    sh(51, (lt, T) => { caveCut(T, { hero: false, hand: 1 }); fig({ x: 1150, y: 900, s: 1.4, ...HERO('#c0392b', { lampOn: true }), pose: 'scared', face: 'terrified', look: [-1, -1] }); }, { cam: [1.2, 1.3], cx: 1260, cy: 560 }),
    sh(52, (lt, T) => { caveCut(T, { day: 1, hero: false, hand: 1 - ease(clamp(lt * 2)) }); fig({ x: 1150, y: 900, s: 1.4, ...HERO('#c0392b'), pose: 'stand', face: 'relief' }); g.fillStyle = `rgba(255,220,150,${0.25 * lt})`; g.fillRect(-300, -300, W + 600, H + 600); }, { cam: [1.1, 1.0], hit: true }),
    sh(54, (lt, T) => { mountainH(T, { day: 1, lift: 1, lodge: 1, noSnow: 1 }); fig({ x: 1150, y: lerp(1060, 990, ease(lt)), s: 1.6, ...HERO('#c0392b'), pose: 'stand', face: 'scared' }); }, { cam: [1.0, 1.06] }),
    sh(55, (lt, T) => { mountainH(T, { day: 1, lift: 1, noSnow: 1 }); for (let i = 0; i < 160; i++) { const x = (i * 211) % 1900, y = 760 + (i * 61) % 300; ell(x, y, 9, 5, '#9fb0c6'); } }, { cam: [1.0, 1.1], cy: 800 }),
    sh(57, (lt, T) => { mountainH(T, { day: 1, lift: 1, noSnow: 1 }); for (let i = 0; i < 160; i++) { const k = (i % 40) / 40, lane = Math.floor(i / 40); const x = lerp(-100 + lane * 300, 1100, k), y = lerp(1060 - lane * 40, 520 + 600 * 0.2476 * 0, k); ell(x, y, 8, 5, '#9fb0c6'); } rect(1080, 520, 40, 420, '#555'); label('THE SKI LIFT', 1100, 180, 100, '#e2382f'); }, { cam: [1.0, 1.12], cx: 1100, hit: true }),
    sh(59, (lt, T) => { mountainH(T, { lift: 1, liftRun: 1, sunset: 1 }); crowd(T, { n: 24, y0: 760, y1: 1000, xc: 1100, spread: 900, sMin: 0.4, sMax: 0.9, adv: 0 }); }, { cam: [1.0, 1.08] }),
    sh(61, (lt, T) => { mountainH(T, { lift: 1, liftRun: 1, sunset: 1, noSnow: 1 }); for (let i = 0; i < 6; i++) { const x = ((i * 380 + T * 60) % 2200) - 100, y = 300 + (x + 100) * 0.2476; fig({ x, y: y + 60, s: 0.35, kind: 'zombie', pose: 'sit', face: 'zombie', still: true }); } }, { cam: [1.0, 1.1] }),
    sh(62, (lt, T) => { C.nightSky(T, '#060914', '#1a2244', '#3a3054', 700); C.hills(700, '#2a3450', 40, 4); K.silhouetteCity(900, '#1a2030', 3); K.windowsLit(900, 5); rect(-300, 900, W + 600, 300, '#e9f0f8'); label('THE TOWN', 960, 160, 110, '#ffd23f'); }, { cam: [1.0, 1.1], hit: true }),
    sh(64, (lt, T) => { caveCut(T, { lamp: true, face: 'scared' }); }, { cam: [1.15, 1.0] }),
  ],
};
function bigNum(t, T) { C.textBox(t, 960, 420, 260, '#ffffff', '#000', 24, 'Anton'); }
SC._ = { tunnelH, caveCut, HERO };
module.exports = SC;
