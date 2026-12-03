// THE BUILDING: recurring-cast comedy series (see channel/comedy/THE-BUILDING.md).
const C = require('./core.cjs');
const K = require('./kit.cjs');
const LK = require('./look.cjs');
const path = require('path'), fs = require('fs');
const { W, H, g, clamp, ease, lerp, line, rect, circle, ell, vgrad, rgrad, glow, fig, P } = C;
const { sh, HERO } = K;
const SC = {};
const spkFile = f => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'comedy', f), 'utf8')); } catch (e) { return []; } };
const speaking = (ctx, T, who) => { if (!ctx || !ctx.SENT || !ctx.scene) return false; const i = ctx.SENT.findIndex(s => T >= s.start && T < s.end - 0.03); return i >= 0 && (ctx.scene.speakers || [])[i] === who ? C.viseme(ctx, T) : false; };
const tag = (x, y, txt, col) => { g.font = '42px "Archivo Black"'; const w = g.measureText(txt).width + 36; g.fillStyle = col; g.beginPath(); g.roundRect(x - w / 2, y - 32, w, 60, 16); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; };
const label = (t, y, size = 100, col = '#ffffff') => C.textBox(t, W / 2, y, size, col, '#000', 16, 'Anton');
const pulse = (T, t0, k = 8) => T >= t0 ? Math.exp(-(T - t0) * k) : 0;
const at = (ctx, i, d = 0) => (ctx && ctx.SENT && ctx.SENT[i] ? ctx.SENT[i].start : d);

// ---------- the cast ----------
function me(x, y, s, T, ctx, o = {}) { const v = speaking(ctx, T, 'M'); const r = fig({ x, y, s, lw: o.lw, shadow: o.shadow, ...HERO('#2a6ad0', { lampOn: o.lamp }), pose: o.pose || 'stand', face: o.face || 'scared', look: o.look || [0, 0], talk: v, squash: o.squash, shoes: '#e2382f' }); if (v && o.tag !== false) tag(r.hd[0], r.hd[1] - 74 * s, 'ME', '#2a6ad0'); return r; }
function dave(x, y, s, T, ctx, o = {}) { const v = speaking(ctx, T, 'D'); const r = fig({ x, y, s, lw: o.lw, shadow: o.shadow, kind: 'adult', pose: o.pose || 'hold', dress: '#a07a4a', face: o.face || 'evilsmile', look: o.look || [0, 0], talk: v, squash: o.squash, outfit: { buttons: true, glasses: true }, shoes: '#8a5a9a',
  extra: (hd, s2, hip, arms, sc) => { const hr = 40 * sc; g.strokeStyle = '#4a3a2a'; g.lineCap = 'round'; g.lineWidth = 3.5 * sc; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(hd[0] - hr * 0.8, hd[1] - hr * 0.5 - i * 4 * sc); g.quadraticCurveTo(hd[0], hd[1] - hr * 0.95 - i * 5 * sc, hd[0] + hr * 0.7, hd[1] - hr * 0.62 - i * 3 * sc); g.stroke(); } g.fillStyle = '#4a3a2a'; g.beginPath(); g.ellipse(hd[0] - 8 * sc, hd[1] + 11 * sc, 9 * sc, 3.5 * sc, 0.2, 0, 7); g.ellipse(hd[0] + 8 * sc, hd[1] + 11 * sc, 9 * sc, 3.5 * sc, -0.2, 0, 7); g.fill(); },
  held: o.ticket ? (p, sc) => { g.save(); g.translate(p[0] + 30 * sc, p[1] - 40 * sc); g.rotate(-0.12); rect(-60 * sc, -40 * sc, 120 * sc, 80 * sc, '#fff6c8'); g.strokeStyle = '#c0392b'; g.lineWidth = 4 * sc; g.strokeRect(-55 * sc, -35 * sc, 110 * sc, 70 * sc); C.textBox('$50', 0, 0, 40 * sc, '#c0392b', '#000', 0, 'Anton'); g.restore(); } : undefined });
  if (v && o.tag !== false) tag(r.hd[0], r.hd[1] - 74 * s, 'DAVE', '#a0642a'); return r; }
function linda(x, y, s, T, ctx, o = {}) { const v = speaking(ctx, T, 'L'); const r = fig({ x, y, s, lw: o.lw, shadow: o.shadow, kind: 'adult', pose: o.pose || 'hold', dress: '#f49ab8', face: o.face || 'smug', look: o.look || [0, 0], talk: v, squash: o.squash, shoes: '#f4c2d4', outfit: { apron: undefined },
  hair: (hx, hy, hr) => { g.fillStyle = '#8a5a2a'; g.beginPath(); g.ellipse(hx, hy - hr * 0.25, hr * 1.25, hr * 1.05, 0, 0, 7); g.fill(); },
  extra: (hd, s2, hip, arms, sc) => { for (let i = -2; i <= 2; i++) { const cx = hd[0] + i * 17 * sc, cy = hd[1] - 42 * sc + Math.abs(i) * 6 * sc; g.fillStyle = ['#ff6fa0', '#6fc8ff', '#ffd23f'][(i + 3) % 3]; g.strokeStyle = '#111'; g.lineWidth = 2.5 * sc; g.beginPath(); g.roundRect(cx - 7 * sc, cy - 11 * sc, 14 * sc, 22 * sc, 5 * sc); g.fill(); g.stroke(); } g.strokeStyle = '#f49ab8'; g.lineWidth = 6 * sc; g.beginPath(); g.moveTo(s2[0] - 22 * sc, s2[1] + 4 * sc); g.lineTo(hip[0] + 4 * sc, hip[1] - 20 * sc); g.stroke(); },
  held: o.phone ? (p, sc) => { rect(p[0] - 10 * sc, p[1] - 44 * sc, 22 * sc, 40 * sc, '#222'); rect(p[0] - 7 * sc, p[1] - 40 * sc, 16 * sc, 30 * sc, '#6ec8ff'); } : (p, sc) => { g.save(); g.translate(p[0] + 10 * sc, p[1] - 34 * sc); g.rotate(-0.1); rect(-30 * sc, -40 * sc, 60 * sc, 78 * sc, '#6a4a2a'); rect(-25 * sc, -32 * sc, 50 * sc, 66 * sc, '#ffffff'); rect(-25 * sc, -32 * sc, 50 * sc, 14 * sc, '#d0487a'); C.textBox('PETITION', 0, -25 * sc, 9 * sc, '#fff', '#000', 0, 'Archivo Black', 'center', 60 * sc); for (let i = 0; i < 4; i++) rect(-18 * sc, -10 * sc + i * 10 * sc, (24 + (i % 3) * 6) * sc, 3 * sc, '#3a5ad0'); g.restore(); } });
  if (v && o.tag !== false) tag(r.hd[0], r.hd[1] - 80 * s, 'LINDA', '#d0487a'); return r; }
const bang = (T, i) => () => { const a = Math.sin(T * 9 + i * 1.7); return { armL: [-0.15 + a * 0.35, -0.1 + a * 0.4], armR: [0.1 - a * 0.35, 0.15 - a * 0.3], legL: [1.75, 1.65], legR: [1.4, 1.5] }; };

// ---------- sets ----------
// 3rd-floor hallway, side-on: wallpaper, carpet, numbered doors, flickering bulbs
function hallway(T, o = {}) {
  LK.layer(T, 0.25, () => { LK.texture('wallpaper', -300, -300, W + 600, 1650, '#3f5f58', '#36524c'); rect(-300, 1290, W + 600, 60, '#2a201a'); });
  LK.layer(T, 0.5, () => {
    [[40, '3A'], [700, '3B']].forEach(([x, n]) => { rect(x - 14, 690, 328, 614, '#2a1a10');
      if (n === '3A' && (o.peek || o.open3A)) { const op = o.open3A || 0.3; rect(x, 704, 300, 590, '#0c0806'); if (o.peek && !o.open3A) { const px = x + 268, py = 930; circle(px, py, 46, '#ffffff', '#0c0c0c', 6); g.strokeStyle = '#0c0c0c'; g.lineWidth = 3; g.beginPath(); g.arc(px - 14, py - 4, 12, 0, 7); g.moveTo(px + 26, py - 4); g.arc(px + 14, py - 4, 12, 0, 7); g.stroke(); circle(px - 12, py - 4, 4, '#0c0c0c'); circle(px + 16, py - 4, 4, '#0c0c0c'); g.lineWidth = 3; g.beginPath(); g.arc(px + 2, py + 16, 10, 0.2, P - 0.2); g.stroke(); } g.save(); g.translate(x, 704); g.scale(1 - op * 0.85, 1); rect(0, 0, 300, 590, '#5a3a24'); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 6; g.strokeRect(24, 36, 252, 230); g.strokeRect(24, 296, 252, 260); g.restore(); rect(x + 110, 640, 80, 44, '#d9b36a'); C.textBox(n, x + 150, 662, 34, '#3a2a10', '#000', 0, 'Archivo Black'); return; }
      rect(x, 704, 300, 590, n === '3B' ? '#7a4a2a' : '#5a3a24'); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 6; g.strokeRect(x + 24, 740, 252, 230); g.strokeRect(x + 24, 1000, 252, 260); circle(x + 260, 1010, 13, '#d9b36a'); rect(x + 110, 640, 80, 44, '#d9b36a'); C.textBox(n, x + 150, 662, 34, '#3a2a10', '#000', 0, 'Archivo Black'); });
    if (o.doorShake) { const j = Math.sin(T * 40) * 6 * (Math.floor(T * 4) % 2); g.save(); g.translate(j, 0); rect(700, 704, 300, 590, '#7a4a2a'); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 6; g.strokeRect(724, 740, 252, 230); g.strokeRect(724, 1000, 252, 260); g.restore(); }
  });
  LK.layer(T, 0.8, () => { LK.texture('carpet', -300, 1340, W + 600, 700, '#6a2a2a'); });
  [200, 560, 920].forEach((x, i) => { LK.bulb(x, 240, T, i + 1, '200,230,255'); });
  LK.dustBeam(560, 250, P / 2, 1100, 0.33, T, 0.12);
}
// apartment 3B: wallpaper, wood floor, rainy window, TV glow, lamp, barricaded door
function apartment(T, o = {}) {
  LK.layer(T, 0.25, () => { LK.texture('wallpaper', -300, -300, W + 600, 1650, '#c99a6a', '#bb8c5c'); rect(-300, 1300, W + 600, 50, '#4a2e1a');
    rect(70, 300, 430, 520, '#3a2210'); g.save(); g.beginPath(); g.rect(90, 320, 390, 480); g.clip(); g.fillStyle = vgrad(320, 800, [[0, '#0d1428'], [1, '#3a2a40']]); g.fillRect(90, 320, 390, 480); K.silhouetteCity(800, '#0a0a14', 5); g.restore(); LK.rainWindow(90, 320, 390, 480, T); line([[285, 320], [285, 800]], '#3a2210', 12); line([[90, 560], [480, 560]], '#3a2210', 12); });
  LK.layer(T, 0.55, () => { LK.texture('wood', -300, 1340, W + 600, 700, '#8a5a32');
    rect(560, 980, 240, 40, '#3a2a1a'); rect(580, 1020, 20, 300, '#3a2a1a'); rect(760, 1020, 20, 300, '#3a2a1a'); LK.tvGlow(590, 820, 180, 140, T);
    if (o.door !== false) { const j = o.doorShake ? Math.sin(T * 40) * 6 * (Math.floor(T * 4) % 2) : 0; rect(838 + j, 600, 260, 760, '#7a4a2a'); g.strokeStyle = '#3a2210'; g.lineWidth = 7; g.strokeRect(858 + j, 640, 220, 300); g.strokeRect(858 + j, 970, 220, 340); circle(870 + j, 1000, 12, '#d9b36a'); line([[880 + j, 900], [930 + j, 940], [980 + j, 900]], '#ccc', 5); [[820, 1240, 180, 120, '#b8864a'], [900, 1150, 150, 100, '#c8965a']].forEach(([x, y, w, h, c]) => { rect(x, y, w, h, c); g.strokeStyle = '#6a4a2a'; g.lineWidth = 4; g.strokeRect(x, y, w, h); }); }
  });
  LK.lampGlow(300, 1000, 520, '255,190,120', 0.18);
}
// a quick "versus" card for the comment-bait ending
function versus(T, ctx) { const k = ease(clamp((T - at(ctx, 17, T)) / 0.35)); rect(-300, -300, (W + 600) / 2 + 300, H + 600, '#d0487a'); rect(540, -300, 900, H + 600, '#a0642a'); g.save(); g.translate(-200 * (1 - k), 0); linda(290, 1500, 2.4, T, ctx, { face: 'smug', tag: false }); g.restore(); g.save(); g.translate(200 * (1 - k), 0); dave(800, 1500, 2.4, T, ctx, { face: 'evilsmile', tag: false, ticket: true }); g.restore(); C.textBox('LINDA', 270, 760, 110, '#fff', '#000', 14, 'Anton'); C.textBox('DAVE', 810, 760, 110, '#fff', '#000', 14, 'Anton'); g.save(); g.translate(540, 600); g.rotate(-0.08); g.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k); C.textBox('VS', 0, 0, 170, '#ffd23f', '#000', 20, 'Anton'); g.restore(); }

SC[103] = {
  hook: 'The zombies got a noise complaint', fact: null, bed: 'comedy', thumbShot: 0, loop: true, capY: 1720,
  speakers: spkFile('ep01-noise.mp3.speakers.json'), speakerColors: { L: '#ff7fb0', D: '#ff9a3c', M: '#6ec8ff', N: '#ffd23f' },
  zooms: [[9, 0.05, 0.12], [10, 0.2, 0.1], [13, 0.05, 0.16]],
  freezes: [[16, -0.1, 0.5]],
  mood: 'cold',
  // sentences: 0-2 Linda · 3-5 me (whisper) · 6-8 Linda · 9 me (shout) · 10-11 Linda · 12 "I'm calling Dave." · 13 "Already here." · 14-15 Dave · 16-17 narrator
  sfx: [['thump', 0, 0.0, 1.1], ['thump', 0, 0.35, 1.1], ['thump', 0, 0.7, 1.1], ['thump', 3, 0.1, 1], ['thump', 3, 0.5, 1], ['boing', 9, 0.05, 0.8], ['click', 12, 0.5, 1], ['phone', 13, -0.95, 0.9], ['creak', 13, -0.3, 1], ['pop', 15, 0.1, 1], ['trombone', 16, 0.4, 0.7], ['dundun', 17, 0.1, 0.8]],
  shots: [
    // first second: zombies pounding on 3B, Linda waiting with her petition, and Dave already peeking out of 3A
    sh(0, (lt, T, ctx) => { hallway(T, { doorShake: true, peek: true }); for (let i = 0; i < 4; i++) fig({ x: 760 + i * 70, y: 1450 + (i % 2) * 40, s: 1.35, kind: 'zombie', pose: bang(T, i), face: 'zombie', look: [1, 0], lean: 10 }); linda(460, 1520, 1.9, T, ctx, { look: [0.4, 0] }); }, { cam: [1.0, 1.06], cy: 1150 }),
    sh(3, (lt, T, ctx) => { apartment(T, { doorShake: true }); me(700, 1560, 2.1, T, ctx, { pose: 'hide', face: 'sweatsmile', look: [1, 0] }); }, { cam: [1.05, 1.12], cy: 1150, mood: 'warm' }),
    sh(6, (lt, T, ctx) => { hallway(T, { doorShake: true, peek: true }); for (let i = 0; i < 4; i++) fig({ x: 760 + i * 70, y: 1450 + (i % 2) * 40, s: 1.35, kind: 'zombie', pose: bang(T, i), face: 'zombie', look: [1, 0], lean: 10 }); linda(470, 1650, 2.4, T, ctx, { face: 'eyeroll' }); }, { cam: [1.0, 1.08], cy: 1250 }),
    sh(9, (lt, T, ctx) => { apartment(T, { doorShake: true }); me(540, 1750, 2.7, T, ctx, { pose: 'scared', face: 'terrified', squash: -0.6 * pulse(T, at(ctx, 9, T), 6) }); }, { cam: [1.05, 1.15], cy: 1200, mood: 'danger', shake: 6, hit: true }),
    sh(10, (lt, T, ctx) => { hallway(T, { peek: true }); linda(600, 1780, 2.9, T, ctx, { face: 'smug' }); }, { cam: [1.05, 1.12], cy: 1250 }),
    // "I'm calling Dave." She dials... and a phone rings right behind her
    sh(12, (lt, T, ctx) => { hallway(T, { peek: true }); linda(600, 1780, 2.9, T, ctx, { face: 'smug', phone: true, pose: () => ({ armL: [1.85, 1.75], armR: [-1.9, -2.6], legL: [1.75, 1.65], legR: [1.4, 1.5] }) }); const r = T - (at(ctx, 13, T) - 0.95); if (r > 0) { for (let k = 0; k < 3; k++) { const a = clamp(1 - ((r * 2 + k * 0.33) % 1)); g.strokeStyle = `rgba(255,210,60,${a})`; g.lineWidth = 8; g.beginPath(); g.arc(150, 900, 60 + k * 40 + ((r * 80) % 40), -0.8, 0.8); g.stroke(); } C.textBox('RING RING', 330, 560, 70, '#ffd23f', '#000', 12, 'Anton'); } }, { cam: [1.0, 1.06], cy: 1250 }),
    // "Already here." Door 3A swings open: Dave, phone in hand, smiling
    sh(13, (lt, T, ctx) => { const t0 = at(ctx, 13, T) - 0.35; const op = ease(clamp((T - t0) / 0.4)); hallway(T, { open3A: Math.max(0.3, op) }); if (op > 0.2) dave(190, 1360, 1.75, T, ctx, { face: 'evilsmile', look: [1, 0], squash: 0.4 * pulse(T, t0 + 0.4, 8) }); linda(700, 1650, 2.2, T, ctx, { face: 'shock', phone: true, look: [-1, 0], pose: () => ({ armL: [1.85, 1.75], armR: [-1.9, -2.6], legL: [1.75, 1.65], legR: [1.4, 1.5] }) }); }, { cam: [1.0, 1.08], cy: 1250, hit: true }),
    sh(14, (lt, T, ctx) => { hallway(T, { open3A: 1 }); dave(540, 1780, 2.7, T, ctx, { face: 'evilsmile', ticket: T > at(ctx, 15, T) }); }, { cam: [1.05, 1.12], cy: 1250 }),
    sh(16, (lt, T, ctx) => { hallway(T); for (let i = 0; i < 5; i++) { const x = 120 + i * 150; fig({ x, y: 1450, s: 1.3, kind: 'zombie', pose: i === 4 ? 'reach' : 'stand', face: 'zombie', look: [1, 0] }); } linda(920, 1600, 2.0, T, ctx, { face: 'happy', look: [-1, 0] }); rect(700, 880, 140, 180, '#fff'); rect(700, 880, 140, 30, '#d0487a'); C.textBox('PETITION', 770, 895, 20, '#fff', '#000', 0, 'Archivo Black'); for (let i = 0; i < 6; i++) line([[720, 930 + i * 20], [720 + 40 + ((i * 37) % 60), 926 + i * 20 + (i % 2) * 6]], '#3a5ad0', 4); }, { cam: [1.0, 1.06], cy: 1200, hit: true }),
    sh(17, (lt, T, ctx) => versus(T, ctx), { cam: [1.0, 1.04] }),
  ],
};

SC._cast = { me, dave, linda, bang, versus, tag, speaking };
module.exports = SC;
