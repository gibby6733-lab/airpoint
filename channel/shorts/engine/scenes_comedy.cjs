// Comedy Shorts (dialogue with several voices). 101: "My Landlord Survived the Apocalypse".
const C = require('./core.cjs');
const K = require('./kit.cjs');
const path = require('path'), fs = require('fs');
const { W, H, g, clamp, ease, lerp, line, rect, circle, ell, vgrad, rgrad, glow, fig, crowd, P } = C;
const { sh, HERO, bigWord, darkBG } = K;
const SC = {};
const label = (t, y, size = 110, col = '#ffffff') => C.textBox(t, W / 2, y, size, col, '#000', 16, 'Anton');
const loadSpk = f => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'comedy', f), 'utf8')); } catch (e) { return []; } };
const SPK101 = loadSpk('landlord.mp3.speakers.json');
// who is speaking right now (mouth flaps + name tag only while their line plays)
const talking = (ctx, T, who, spk) => { if (!ctx || !ctx.SENT) return false; const i = ctx.SENT.findIndex(s => T >= s.start && T < s.end - 0.04); return i >= 0 && spk[i] === who; };
const nameTag = (x, y, txt, col) => { g.font = '44px "Archivo Black"'; const w = g.measureText(txt).width + 40; g.fillStyle = col; g.beginPath(); g.roundRect(x - w / 2, y - 34, w, 64, 16); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; };

// ---------- characters ----------
const spkOf = ctx => (ctx && ctx.scene && ctx.scene.speakers) || SPK101;
const pulse = (T, t0, k = 8) => T >= t0 ? Math.exp(-(T - t0) * k) : 0;
const sentStart = (ctx, i, d = 0) => (ctx && ctx.SENT && ctx.SENT[i] ? ctx.SENT[i].start : d);
function dave(x, y, s, T, ctx, o = {}) {
  const talk = talking(ctx, T, 'D', spkOf(ctx));
  const r = fig({ x, y, s, kind: 'adult', pose: o.pose || 'hold', dress: '#a07a4a', face: o.face || 'relief', look: o.look || [0, 0], talk, squash: o.squash, outfit: { buttons: true, glasses: true }, shoes: '#8a5a9a',
    extra: (hd, s2, hip, arms, sc) => { const hr = 40 * sc; g.strokeStyle = '#4a3a2a'; g.lineCap = 'round'; g.lineWidth = 3.5 * sc; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(hd[0] - hr * 0.8, hd[1] - hr * 0.5 - i * 4 * sc); g.quadraticCurveTo(hd[0], hd[1] - hr * 0.95 - i * 5 * sc, hd[0] + hr * 0.7, hd[1] - hr * 0.62 - i * 3 * sc); g.stroke(); } g.fillStyle = '#4a3a2a'; g.beginPath(); g.ellipse(hd[0] - 8 * sc, hd[1] + 10 * sc, 9 * sc, 3.5 * sc, 0.2, 0, 7); g.ellipse(hd[0] + 8 * sc, hd[1] + 10 * sc, 9 * sc, 3.5 * sc, -0.2, 0, 7); g.fill(); },
    held: o.clip === false ? undefined : (p, sc) => { g.save(); g.translate(p[0] + 8 * sc, p[1] - 30 * sc); g.rotate(-0.15); rect(-26 * sc, -36 * sc, 52 * sc, 70 * sc, '#b88a4a'); rect(-21 * sc, -28 * sc, 42 * sc, 58 * sc, '#ffffff'); for (let i = 0; i < 4; i++) rect(-16 * sc, -20 * sc + i * 12 * sc, 32 * sc, 3 * sc, '#999'); rect(-10 * sc, -40 * sc, 20 * sc, 9 * sc, '#666'); g.restore(); } });
  if (talk && o.tag !== false) nameTag(r.hd[0], r.hd[1] - 70 * s, 'DAVE', '#a0642a');
  return r;
}
function me(x, y, s, T, ctx, o = {}) {
  const talk = talking(ctx, T, 'M', spkOf(ctx));
  const r = fig({ x, y, s, ...HERO('#2a6ad0', { lampOn: o.lamp }), pose: o.pose || 'stand', face: o.face || 'scared', look: o.look || [0, 0], talk, squash: o.squash, shoes: '#e2382f' });
  if (talk && o.tag !== false) nameTag(r.hd[0], r.hd[1] - 70 * s, 'ME', '#2a6ad0');
  return r;
}

// ---------- sets ----------
function apartment(T, o = {}) {
  C.room('#e2c99a', '#6a4a2a', 1380, '#d4b888');
  for (let i = 0; i < 9; i++) rect(i * 130, 0, 4, 1380, 'rgba(120,80,40,0.12)');
  // window: the city outside is on fire
  rect(90, 300, 420, 520, '#3a2a1a'); g.save(); g.beginPath(); g.rect(110, 320, 380, 480); g.clip();
  g.fillStyle = vgrad(320, 800, [[0, '#2a0a1a'], [1, '#ff6a2a']]); g.fillRect(110, 320, 380, 480); K.silhouetteCity(800, '#140a10', 5);
  for (let i = 0; i < 3; i++) glow(170 + i * 130, 760 - (i % 2) * 80, 120 + Math.sin(T * 6 + i) * 15, 'rgba(255,120,30,A)', 0.6); g.restore();
  line([[300, 320], [300, 800]], '#3a2a1a', 14); line([[110, 560], [490, 560]], '#3a2a1a', 14);
  // couch + lamp
  g.fillStyle = '#7a3a4a'; g.beginPath(); g.roundRect(60, 1180, 520, 220, 40); g.fill(); g.beginPath(); g.roundRect(60, 1080, 520, 140, 40); g.fill();
  rect(600, 1100, 16, 300, '#333'); g.fillStyle = '#f4e0a0'; g.beginPath(); g.moveTo(560, 1100); g.lineTo(656, 1100); g.lineTo(630, 1020); g.lineTo(586, 1020); g.fill(); glow(608, 1080, 260, 'rgba(255,220,140,A)', 0.35);
  // front door with chain, barricaded with boxes
  const kn = o.knock ? Math.sin(T * 40) * 5 * (Math.floor(T * 3) % 2) : 0;
  rect(730 + kn, 560, 300, 820, '#7a4a2a'); g.strokeStyle = '#3a2210'; g.lineWidth = 8; g.strokeRect(750 + kn, 590, 260, 340); g.strokeRect(750 + kn, 960, 260, 380); circle(760 + kn, 1000, 14, '#d9b36a'); circle(880 + kn, 700, 16, '#111');
  line([[770 + kn, 900], [830 + kn, 940], [890 + kn, 900]], '#bbb', 5);
  if (o.boxes !== false) { [[700, 1260, 200, 130, '#b8864a'], [880, 1240, 160, 150, '#a8763a'], [760, 1150, 170, 110, '#c8965a']].forEach(([x, y, w, h, c]) => { rect(x, y, w, h, c); g.strokeStyle = '#6a4a2a'; g.lineWidth = 4; g.strokeRect(x, y, w, h); line([[x + w / 2, y], [x + w / 2, y + h]], 'rgba(0,0,0,0.2)', 6); }); }
}
function hallway(T, o = {}) {
  K.corridor(T, { wall: '#6a5a48', floor: '#4a3a2c', ceil: '#2e2620', end: '#120c08', lit: o.dim ? 0.4 : 0.9 });
  g.fillStyle = 'rgba(160,40,40,0.35)'; g.beginPath(); g.moveTo(380, H + 200); g.lineTo(510, 940); g.lineTo(570, 940); g.lineTo(700, H + 200); g.fill(); // hallway carpet
  if (o.zombies) crowd(T, { n: o.zombies, y0: 980, y1: o.zy1 || 1500, xc: 540, spread: 520, sMin: 0.35, sMax: o.zmax || 1.1, adv: o.adv || 0.006 });
}
function laundry(T) {
  C.room('#cfe0e8', '#7a8a94', 1350, '#b8ccd6'); rect(60, 300, 960, 120, '#9ab0bc');
  for (let i = 0; i < 4; i++) { const x = 60 + i * 250; const j = i === 1 ? Math.sin(T * 30) * 4 : 0; rect(x + j, 900, 220, 460, '#f4f6f8'); g.strokeStyle = '#555'; g.lineWidth = 5; g.strokeRect(x + j, 900, 220, 460); circle(x + 110 + j, 1150, 75, '#2a3a4a', '#888', 10); circle(x + 110 + j, 1150, 50, 'rgba(120,170,220,0.6)'); }
  rect(760, 380, 240, 200, '#1a2228'); for (let i = 0; i < 3; i++) fig({ x: 800 + i * 70, y: 620, s: 0.6, kind: 'zombie', pose: 'reach', face: 'zombie', eyeGlow: '#ff3b3b', look: [-1, 0] });
  rect(760, 560, 240, 30, '#555');
}
function peephole(T, draw) { rect(-300, -300, W + 600, H + 600, '#050403'); g.save(); g.beginPath(); g.arc(540, 900, 500, 0, 7); g.clip(); g.translate(540, 900); g.scale(1.15, 1.15); g.translate(-540, -900); draw(); g.restore(); g.fillStyle = rgrad(540, 900, 300, 520, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.85)']]); g.beginPath(); g.arc(540, 900, 502, 0, 7); g.fill(); }
function split(T, left, right) { g.save(); g.beginPath(); g.rect(-300, -300, 840, H + 600); g.clip(); left(); g.restore(); g.save(); g.beginPath(); g.rect(540, -300, 840, H + 600); g.clip(); right(); g.restore(); rect(522, -300, 36, H + 600, '#5a3418'); rect(530, -300, 6, H + 600, 'rgba(255,255,255,0.15)'); }
const notice = (lt, T, big) => { rect(-300, -300, W + 600, H + 600, '#6a4a2a'); for (let i = 0; i < 8; i++) rect(-300, 200 + i * 220, W + 600, 6, 'rgba(0,0,0,0.25)'); rect(-300, -300, W + 600, 700, '#7a4a2a'); rect(-300, 380, W + 600, 30, '#120a05'); const k = big ? 1 : ease(clamp(lt * 1.6)); g.save(); g.translate(540, lerp(250, 1000, k)); g.rotate(lerp(-0.25, 0.06, k)); rect(-330, -230, 660, 460, '#fffdf2'); g.strokeStyle = '#c0392b'; g.lineWidth = 12; g.strokeRect(-300, -200, 600, 400); C.textBox('FINAL', 0, -80, 120, '#c0392b', '#000', 0, 'Anton'); C.textBox('WARNING', 0, 60, 120, '#c0392b', '#000', 0, 'Anton'); C.textBox('- DAVE (MANAGEMENT)', 0, 170, 34, '#333', '#000', 0, 'Archivo Black'); g.restore(); };

SC[101] = {
  hook: 'My landlord survived the apocalypse', fact: null, bed: 'hum', thumbShot: 21,
  sfx: [['thump', 2, 0.2, 1.3], ['thump', 2, 0.55, 1.3], ['thump', 2, 0.9, 1.3], ['crash', 8, 0.6, 0.6], ['click', 10, 0.8, 1], ['whoosh', 17, 0.5, 0.9], ['sting', 18, 0, 0.8], ['steps', 24, 0, 1.1], ['sting', 24, 0.2, 1], ['heartbeat', 25, 0, 1.1]],
  shots: [
    sh(0, (lt, T) => { C.nightSky(T, '#0a0614', '#2a1430', '#6a2a2a', 1100); K.silhouetteCity(1150, '#140a10', 2); glow(300, 1100, 300, 'rgba(255,110,30,A)', 0.5); rect(330, 520, 420, 1200, '#3a3040'); for (let r = 0; r < 7; r++) for (let c = 0; c < 4; c++) rect(360 + c * 100, 560 + r * 150, 60, 80, (r === 3 && c === 2) ? '#ffd98a' : '#1a1420'); rect(-300, 1650, W + 600, 600, '#1a1418'); crowd(T, { n: 16, y0: 1650, y1: 1950, xc: 540, spread: 1200, sMin: 0.6, sMax: 1.2, adv: 0.004 }); label('DAY 3', 330, 120); }, { cam: [1.0, 1.1], cy: 1000 }),
    sh(1, (lt, T, ctx) => { apartment(T); me(320, 1330, 1.5, T, ctx, { pose: 'sit', face: 'neutral', look: [1, 0] }); for (let i = 0; i < 6; i++) rect(150 + i * 30, 1395, 22, 30, ['#e2382f', '#ffd23f', '#3a9a3a'][i % 3]); }, { cam: [1.0, 1.06], cy: 1100 }),
    sh(2, (lt, T, ctx) => { apartment(T, { knock: 1 }); me(320, 1330, 1.5, T, ctx, { pose: 'sit', face: 'terrified', look: [1, 0] }); label('KNOCK KNOCK', 460, 100, '#ffd23f'); }, { cam: [1.05, 1.15], cy: 1000, hit: true }),
    sh(3, (lt, T, ctx) => peephole(T, () => { hallway(T); dave(540, 1500, 2.3, T, ctx, { pose: () => ({ armL: [1.85, 1.75], armR: [-0.9 + Math.sin(T * 8) * 0.3, -1.6], legL: [1.75, 1.65], legR: [1.4, 1.5] }), clip: false, face: 'happy' }); }), { cam: [1.0, 1.08] }),
    sh(6, (lt, T, ctx) => split(T, () => { apartment(T, { boxes: false }); me(300, 1500, 1.9, T, ctx, { face: 'shock', look: [1, 0] }); }, () => { hallway(T); dave(800, 1500, 1.9, T, ctx, { look: [-1, 0] }); }), { cam: [1.0, 1.04] }),
    sh(8, (lt, T, ctx) => { laundry(T); dave(330, 1450, 1.7, T, ctx, { pose: 'hide', face: 'scared', clip: false, look: [1, -0.5] }); label('THE LAUNDRY ROOM', 220, 80, '#ffffff'); }, { cam: [1.0, 1.08], cy: 1100 }),
    sh(9, (lt, T, ctx) => split(T, () => { apartment(T, { boxes: false }); me(300, 1500, 1.9, T, ctx, { face: 'neutral', look: [1, 0] }); }, () => { hallway(T); dave(800, 1500, 1.9, T, ctx, { look: [-1, 0] }); }), { cam: [1.0, 1.04] }),
    sh(10, (lt, T, ctx) => { hallway(T); dave(540, 1750, 2.6, T, ctx, { face: 'happy' }); rect(620, 760, 340, 240, '#fffdf2'); g.strokeStyle = '#111'; g.lineWidth = 6; g.strokeRect(620, 760, 340, 240); C.textBox('RENT DUE', 790, 830, 56, '#c0392b', '#000', 0, 'Anton'); C.textBox('THE 1ST', 790, 920, 70, '#111', '#000', 0, 'Anton'); }, { cam: [1.0, 1.1], cy: 1100, hit: true }),
    sh(11, (lt, T, ctx) => { apartment(T); me(560, 1700, 2.2, T, ctx, { pose: () => ({ armL: [1.85, 1.75], armR: [P + 0.5, P + 0.4], legL: [1.75, 1.65], legR: [1.4, 1.5] }), face: 'angry', look: [-1, 0] }); }, { cam: [1.0, 1.08], cy: 1000 }),
    sh(12, (lt, T, ctx) => { hallway(T, { zombies: 10, zy1: 1250, zmax: 0.8 }); dave(540, 1800, 2.2, T, ctx, { face: 'happy', look: [0, 0] }); }, { cam: [1.0, 1.1], cy: 1200 }),
    sh(13, (lt, T, ctx) => split(T, () => { apartment(T, { boxes: false }); me(300, 1500, 1.9, T, ctx, { face: 'shock', look: [1, 0] }); }, () => { hallway(T, { zombies: 6, zy1: 1150, zmax: 0.6 }); dave(800, 1500, 1.9, T, ctx, { look: [-1, 0], face: 'relief' }); }), { cam: [1.0, 1.04] }),
    sh(15, (lt, T, ctx) => { hallway(T); dave(540, 1800, 2.5, T, ctx, { pose: 'arms_up', clip: false, face: 'happy' }); g.save(); g.translate(540, 760); g.rotate(-0.04); rect(-260, -110, 520, 220, '#ffd23f'); g.strokeStyle = '#111'; g.lineWidth = 8; g.strokeRect(-260, -110, 520, 220); C.textBox('LATE FEE: $50', 0, 0, 80, '#111', '#000', 0, 'Anton'); g.restore(); }, { cam: [1.0, 1.08], cy: 1100, hit: true }),
    sh(16, (lt, T, ctx) => { apartment(T); me(560, 1700, 2.2, T, ctx, { pose: 'hide', face: 'scared', look: [1, 0] }); }, { cam: [1.05, 1.12], cy: 1300 }),
    sh(17, (lt, T) => notice(lt, T, false), { cam: [1.0, 1.06] }),
    sh(18, (lt, T) => notice(1, T, true), { cam: [1.1, 1.2], hit: true }),
    sh(19, (lt, T, ctx) => split(T, () => { apartment(T, { boxes: false }); me(420, 1500, 1.9, T, ctx, { face: 'scared', look: [1, 0], pose: () => ({ armL: [1.85, 1.75], armR: [-0.3, -1.4], legL: [1.75, 1.65], legR: [1.4, 1.5] }) }); }, () => { hallway(T); dave(800, 1500, 1.9, T, ctx, { look: [-1, 0] }); }), { cam: [1.0, 1.04] }),
    sh(20, (lt, T, ctx) => { hallway(T); [[150, 1300, '4A'], [930, 1300, '4B']].forEach(([x, y, t]) => { rect(x - 110, y - 520, 220, 520, '#120c08'); C.textBox(t, x, y - 560, 50, '#d9b36a', '#000', 0, 'Archivo Black'); fig({ x, y, s: 1.3, kind: 'zombie', pose: 'stand', face: 'zombie', look: [1, 0] }); }); dave(540, 1800, 2.2, T, ctx, { pose: 'point', clip: false, face: 'happy', look: [1, 0] }); }, { cam: [1.0, 1.08], cy: 1200 }),
    sh(21, (lt, T, ctx) => { hallway(T); rect(260, 600, 560, 1100, '#120c08'); fig({ x: 540, y: 1700, s: 3.4, kind: 'zombie', pose: 'stand', face: 'zombie', eyeGlow: '#ff3b3b', still: true }); rect(330, 1700, 420, 70, '#8a5a2a'); C.textBox('HOME SWEET HOME', 540, 1735, 36, '#fff', '#000', 0, 'Archivo Black'); label('GREAT TENANTS', 380, 100, '#ffd23f'); }, { cam: [1.0, 1.08], cy: 1150 }),
    sh(22, (lt, T) => { hallway(T, { dim: 1 }); fig({ x: 540, y: 2100, s: 4.4, kind: 'zombie', pose: 'stand', face: 'zombie', still: true }); label('QUIET.', 400, 130); }, { cam: [1.0, 1.08], cy: 1000 }),
    sh(23, (lt, T) => { hallway(T, { dim: 1 }); for (let i = 0; i < 3; i++) { const x = 220 + i * 320; rect(x - 120, 700, 240, 700, '#120c08'); fig({ x, y: 1400, s: 1.3, kind: 'zombie', pose: 'stand', face: 'zombie', eyeGlow: '#ff3b3b' }); } label('ALWAYS HOME.', 400, 120); }, { cam: [1.0, 1.06], cy: 1100 }),
    sh(24, (lt, T, ctx) => { hallway(T, { zombies: 28, zy1: 1500, zmax: 1.1, adv: 0.02 }); dave(540, 1850, 2.3, T, ctx, { face: 'happy', tag: false }); }, { cam: [1.0, 1.12], cy: 1250, hit: true }),
    sh(25, (lt, T, ctx) => peephole(T, () => { hallway(T, { zombies: 30, zy1: 1600, zmax: 1.4, adv: 0.004 }); dave(540, 1650, 2.0, T, ctx, { face: 'happy', clip: false, tag: false, pose: () => ({ armL: [1.85, 1.75], armR: [-0.9 + Math.sin(T * 8) * 0.3, -1.6], legL: [1.75, 1.65], legR: [1.4, 1.5] }) }); }), { cam: [1.0, 1.15], shake: 2 }),
    sh(26, (lt, T, ctx) => { apartment(T, { knock: 1 }); me(560, 1700, 2.2, T, ctx, { pose: 'scared', face: 'terrified', look: [1, 0] }); }, { cam: [1.15, 1.0], cy: 1100 }),
  ],
};


// ---------- 102. Landlord, 20-second cut: entrances, bounces, reaction zooms, freeze frame, music, loop ----------
const walkIn = (T, t0, from, to, dur = 0.6) => { const k = clamp((T - t0) / dur); return { x: lerp(from, to, ease(k)), moving: k > 0 && k < 1 }; };
const daveWave = T => () => ({ armL: [1.85, 1.75], armR: [-0.9 + Math.sin(T * 8) * 0.3, -1.6], legL: [1.75, 1.65], legR: [1.4, 1.5] });
const opening = (T) => { C.nightSky(T, '#0a0614', '#2a1430', '#6a2a2a', 1100); K.silhouetteCity(1150, '#140a10', 2); glow(300, 1100, 300, 'rgba(255,110,30,A)', 0.5); rect(330, 520, 420, 1200, '#3a3040'); for (let r = 0; r < 7; r++) for (let c = 0; c < 4; c++) rect(360 + c * 100, 560 + r * 150, 60, 80, (r === 3 && c === 2) ? '#ffd98a' : '#1a1420'); rect(-300, 1650, W + 600, 600, '#1a1418'); crowd(T, { n: 16, y0: 1650, y1: 1950, xc: 540, spread: 1200, sMin: 0.6, sMax: 1.2, adv: 0.004 }); };
SC[102] = {
  hook: 'My landlord survived the apocalypse', fact: null, bed: 'comedy', thumbShot: 6, loop: true, capY: 1690,
  speakers: (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'comedy', 'landlord-short.mp3.speakers.json'), 'utf8')); } catch (e) { return []; } })(),
  zooms: [[4, 0.05, 0.1], [6, 0.15, 0.13], [9, 0.25, 0.12]],
  freezes: [[7, -0.45, 0.55]],
  sfx: [['thump', 1, 0.05, 1.3], ['thump', 1, 0.32, 1.3], ['thump', 1, 0.6, 1.3], ['boing', 1, 0.1, 0.9], ['steps', 2, -0.35, 0.8], ['pop', 3, 0.2, 1], ['boing', 6, 0.1, 0.8], ['dundun', 9, 0.1, 1], ['trombone', 10, 0.4, 0.8]],
  shots: [
    sh(0, (lt, T) => { opening(T); }, { cam: [1.0, 1.08], cy: 1000 }),
    sh(1, (lt, T, ctx) => { apartment(T, { knock: 1 }); const t0 = sentStart(ctx, 1); me(320, 1330, 1.5, T, ctx, { pose: T > t0 ? 'scared' : 'sit', face: T > t0 ? 'terrified' : 'neutral', look: [1, 0], squash: -0.8 * pulse(T, t0, 7) }); label('KNOCK KNOCK', 460, 100, '#ffd23f'); }, { cam: [1.0, 1.08], cy: 1100 }),
    sh(2, (lt, T, ctx) => peephole(T, () => { hallway(T); const w = walkIn(T, sentStart(ctx, 2, T) - 0.35, 1300, 540, 0.55); dave(w.x, 1500, 2.3, T, ctx, { pose: w.moving ? () => C.walkPose(T, 1.2, false, -1) : daveWave(T), clip: false, face: 'happy', squash: w.moving ? 0 : 0.5 * pulse(T, sentStart(ctx, 2, T) + 0.2, 9) }); }), { cam: [1.0, 1.06] }),
    sh(3, (lt, T, ctx) => { hallway(T); dave(540, 1750, 2.6, T, ctx, { face: 'happy' }); const k = ease(clamp((T - sentStart(ctx, 3, T) - 0.15) / 0.25)); g.save(); g.translate(790, 880); g.scale(k, k); rect(-170, -120, 340, 240, '#fffdf2'); g.strokeStyle = '#111'; g.lineWidth = 6; g.strokeRect(-170, -120, 340, 240); C.textBox('RENT DUE', 0, -50, 56, '#c0392b', '#000', 0, 'Anton'); C.textBox('THE 1ST', 0, 40, 70, '#111', '#000', 0, 'Anton'); g.restore(); }, { cam: [1.0, 1.08], cy: 1100 }),
    sh(4, (lt, T, ctx) => split(T, () => { apartment(T, { boxes: false }); me(300, 1500, 1.9, T, ctx, { face: 'angry', look: [1, 0], pose: () => ({ armL: [1.85, 1.75], armR: [-0.25, -0.15], legL: [1.75, 1.65], legR: [1.4, 1.5] }), squash: -0.4 * pulse(T, sentStart(ctx, 4, T), 6) }); }, () => { hallway(T, { zombies: 7, zy1: 1250, zmax: 0.75 }); dave(800, 1500, 1.9, T, ctx, { look: [-1, 0] }); }), { cam: [1.0, 1.04] }),
    sh(5, (lt, T, ctx) => { hallway(T, { zombies: 5, zy1: 1150, zmax: 0.6 }); dave(540, 1800, 2.6, T, ctx, { face: 'relief', pose: () => ({ armL: [2.6, -2.2], armR: [0.55, -0.95], legL: [1.75, 1.65], legR: [1.4, 1.5] }), clip: false }); }, { cam: [1.05, 1.15], cy: 1150 }),
    sh(6, (lt, T, ctx) => { hallway(T); [[150, 1300, '4A'], [930, 1300, '4B']].forEach(([x, y, t]) => { rect(x - 110, y - 520, 220, 520, '#120c08'); C.textBox(t, x, y - 560, 50, '#d9b36a', '#000', 0, 'Archivo Black'); fig({ x, y, s: 1.3, kind: 'zombie', pose: 'stand', face: 'zombie', look: [x < 540 ? 1 : -1, 0] }); }); dave(540, 1800, 2.2, T, ctx, { pose: 'point', clip: false, face: 'happy', look: [1, 0], squash: 0.45 * pulse(T, sentStart(ctx, 6, T) + 0.1, 8) }); }, { cam: [1.0, 1.08], cy: 1200, hit: true }),
    sh(7, (lt, T) => { hallway(T); rect(260, 600, 560, 1100, '#120c08'); fig({ x: 540, y: 1700, s: 3.4, kind: 'zombie', pose: 'stand', face: 'zombie', eyeGlow: '#ff3b3b', still: true }); rect(330, 1700, 420, 70, '#8a5a2a'); C.textBox('HOME SWEET HOME', 540, 1735, 36, '#fff', '#000', 0, 'Archivo Black'); label('GREAT TENANTS', 380, 100, '#ffd23f'); }, { cam: [1.0, 1.08], cy: 1150 }),
    sh(8, (lt, T) => { hallway(T, { dim: 1 }); for (let i = 0; i < 3; i++) { const x = 220 + i * 320; rect(x - 120, 700, 240, 700, '#120c08'); fig({ x, y: 1400, s: 1.3, kind: 'zombie', pose: 'stand', face: 'zombie', eyeGlow: '#ff3b3b' }); } label('ALWAYS HOME.', 400, 120); }, { cam: [1.0, 1.06], cy: 1100 }),
    sh(9, (lt, T, ctx) => peephole(T, () => { hallway(T, { zombies: 30, zy1: 1600, zmax: 1.4, adv: 0.012 }); dave(540, 1650, 2.0, T, ctx, { face: 'happy', clip: false, tag: false, pose: daveWave(T) }); }), { cam: [1.0, 1.12], shake: 2 }),
    sh(10, (lt, T, ctx) => { apartment(T, { knock: 1 }); me(560, 1700, 2.2, T, ctx, { pose: 'scared', face: 'terrified', look: [1, 0] }); }, { cam: [1.12, 1.0], cy: 1100 }),
  ],
};

module.exports = SC;
