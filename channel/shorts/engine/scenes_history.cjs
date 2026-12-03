// True con-artist history Shorts (3D engine). Cast: the Count (Victor Lustig), the buyer, the banker, the Texas sheriff.
const C = require('./core.cjs');
const { g, rect, circle } = C;
const SC = {};
const ink = '#0c0c0c';
const cash = (p, sc, n = 1) => { for (let i = 0; i < n; i++) { const y = p[1] - 30 * sc - i * 9 * sc; rect(p[0] - 34 * sc, y, 68 * sc, 30 * sc, '#5f8f4e'); g.strokeStyle = ink; g.lineWidth = 3 * sc; g.strokeRect(p[0] - 34 * sc, y, 68 * sc, 30 * sc); rect(p[0] - 6 * sc, y, 12 * sc, 30 * sc, '#e8dca0'); } };
const bill = (p, sc) => { g.save(); g.translate(p[0] + 20 * sc, p[1] - 30 * sc); g.rotate(-0.25); rect(-44 * sc, -20 * sc, 88 * sc, 40 * sc, '#8fbf7a'); g.strokeStyle = '#2f5a2a'; g.lineWidth = 3 * sc; g.strokeRect(-40 * sc, -16 * sc, 80 * sc, 32 * sc); circle(0, 0, 10 * sc, '#cfe6c0', '#2f5a2a', 2 * sc); C.textBox('100', -26 * sc, -6 * sc, 12 * sc, '#2f5a2a', '#000', 0, 'Archivo Black'); g.restore(); };
const suitcase = (p, sc) => { rect(p[0] - 36 * sc, p[1], 72 * sc, 52 * sc, '#7a4a22'); g.strokeStyle = ink; g.lineWidth = 4 * sc; g.strokeRect(p[0] - 36 * sc, p[1], 72 * sc, 52 * sc); g.beginPath(); g.arc(p[0], p[1], 12 * sc, Math.PI, 0); g.stroke(); rect(p[0] - 36 * sc, p[1] + 22 * sc, 72 * sc, 6 * sc, '#d9b36a'); };
const HELD = { cash: (p, sc) => cash(p, sc, 4), bill, suitcase };
// the Count: black tailcoat, red tie, top hat, monocle, pencil moustache
function count(x, y, s, T, o = {}) {
  return C.fig({ x, y, s, lw: o.lw, shadow: o.shadow, kind: 'adult', pose: o.pose || 'hold', dress: '#1c1c28', face: o.face || 'smug', look: o.look || [0, 0], talk: o.talk, squash: o.squash, shoes: '#111', outfit: { tie: '#b0202a', buttons: true },
    held: o.held ? HELD[o.held] : undefined,
    extra: (hd, s2, hip, arms, sc) => { const hr = 40 * sc;
      g.strokeStyle = ink; g.lineWidth = 4 * sc; g.beginPath(); g.moveTo(hd[0] - 22 * sc, hd[1] + 12 * sc); g.quadraticCurveTo(hd[0], hd[1] + 6 * sc, hd[0] + 22 * sc, hd[1] + 12 * sc); g.stroke();
      g.lineWidth = 3 * sc; g.beginPath(); g.arc(hd[0] + 15 * sc, hd[1] - 4 * sc, 15 * sc, 0, 7); g.stroke(); g.beginPath(); g.moveTo(hd[0] + 29 * sc, hd[1] + 2 * sc); g.lineTo(hd[0] + 34 * sc, hd[1] + 40 * sc); g.stroke();
      if (o.hat !== false) { const top = hd[1] - hr * 0.7; g.fillStyle = '#16161e'; g.strokeStyle = ink; g.lineWidth = 4 * sc; g.beginPath(); g.ellipse(hd[0], top, 62 * sc, 12 * sc, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.roundRect(hd[0] - 36 * sc, top - 86 * sc, 72 * sc, 86 * sc, 6 * sc); g.fill(); g.stroke(); rect(hd[0] - 36 * sc, top - 22 * sc, 72 * sc, 12 * sc, '#b0202a'); } } });
}
// the buyer: tweed jacket, bow tie, round spectacles, combed hair
function buyer(x, y, s, T, o = {}) {
  return C.fig({ x, y, s, lw: o.lw, shadow: o.shadow, kind: 'adult', pose: o.pose || 'stand', dress: '#7a6a3a', face: o.face || 'shock', look: o.look || [0, 0], squash: o.squash, shoes: '#3a2a1a', outfit: { glasses: true, buttons: true },
    held: o.held ? HELD[o.held] : undefined,
    hair: (hx, hy, hr) => { g.fillStyle = '#3a2a1a'; g.beginPath(); g.ellipse(hx - hr * 0.1, hy - hr * 0.55, hr * 1.1, hr * 0.62, -0.1, Math.PI, 0); g.fill(); },
    extra: (hd, s2) => { const sc = s; g.fillStyle = '#c0392b'; g.strokeStyle = ink; g.lineWidth = 3 * sc; g.beginPath(); g.moveTo(s2[0], s2[1] + 4 * sc); g.lineTo(s2[0] - 16 * sc, s2[1] - 6 * sc); g.lineTo(s2[0] - 16 * sc, s2[1] + 14 * sc); g.closePath(); g.moveTo(s2[0], s2[1] + 4 * sc); g.lineTo(s2[0] + 16 * sc, s2[1] - 6 * sc); g.lineTo(s2[0] + 16 * sc, s2[1] + 14 * sc); g.closePath(); g.fill(); g.stroke(); } });
}
// the banker: navy suit, glasses, green visor
function banker(x, y, s, T, o = {}) {
  return C.fig({ x, y, s, lw: o.lw, shadow: o.shadow, kind: 'adult', pose: o.pose || 'hold', dress: '#2a3a5a', face: o.face || 'neutral', look: o.look || [0, 0], squash: o.squash, outfit: { tie: '#d9b36a', glasses: true },
    held: o.held ? HELD[o.held] : undefined,
    extra: (hd) => { const sc = s; g.fillStyle = 'rgba(40,160,80,0.85)'; g.strokeStyle = ink; g.lineWidth = 4 * sc; g.beginPath(); g.moveTo(hd[0] - 50 * sc, hd[1] - 22 * sc); g.lineTo(hd[0] + 50 * sc, hd[1] - 22 * sc); g.lineTo(hd[0] + 38 * sc, hd[1] - 40 * sc); g.lineTo(hd[0] - 38 * sc, hd[1] - 40 * sc); g.closePath(); g.fill(); g.stroke(); } });
}
// the Texas sheriff: tan shirt, star badge, big moustache, cowboy hat, gun on his hip
function sheriff(x, y, s, T, o = {}) {
  return C.fig({ x, y, s, lw: o.lw, shadow: o.shadow, kind: 'adult', pose: o.pose || 'stand', dress: '#b08850', face: o.face || 'angry', look: o.look || [0, 0], squash: o.squash, shoes: '#5a3a1a', outfit: { buttons: true },
    held: o.held ? HELD[o.held] : undefined,
    extra: (hd, s2, hip, arms, sc) => { const hr = 40 * sc;
      g.fillStyle = '#5a3a1a'; g.beginPath(); g.ellipse(hd[0] - 12 * sc, hd[1] + 12 * sc, 15 * sc, 6 * sc, 0.3, 0, 7); g.ellipse(hd[0] + 12 * sc, hd[1] + 12 * sc, 15 * sc, 6 * sc, -0.3, 0, 7); g.fill();
      const st = [s2[0] - 14 * sc, s2[1] + 28 * sc]; g.fillStyle = '#ffd23f'; g.strokeStyle = ink; g.lineWidth = 2.5 * sc; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = (i % 2 ? 6 : 14) * sc; g.lineTo(st[0] + Math.cos(a) * r, st[1] + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke();
      rect(hip[0] - 34 * sc, hip[1] - 12 * sc, 68 * sc, 12 * sc, '#4a2a12'); g.save(); g.translate(hip[0] + 30 * sc, hip[1] - 2 * sc); g.rotate(0.15); rect(-9 * sc, 0, 18 * sc, 46 * sc, '#6a3a1a'); g.strokeStyle = ink; g.lineWidth = 3 * sc; g.strokeRect(-9 * sc, 0, 18 * sc, 46 * sc); rect(-7 * sc, -16 * sc, 14 * sc, 18 * sc, '#3a3a3a'); g.restore();
      const top = hd[1] - hr * 0.6; g.fillStyle = '#c9a26a'; g.strokeStyle = ink; g.lineWidth = 4 * sc; g.beginPath(); g.moveTo(hd[0] - 84 * sc, top - 14 * sc); g.quadraticCurveTo(hd[0], top + 22 * sc, hd[0] + 84 * sc, top - 14 * sc); g.quadraticCurveTo(hd[0], top + 4 * sc, hd[0] - 84 * sc, top - 14 * sc); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(hd[0] - 40 * sc, top); g.lineTo(hd[0] - 34 * sc, top - 52 * sc); g.quadraticCurveTo(hd[0], top - 40 * sc, hd[0] + 34 * sc, top - 52 * sc); g.lineTo(hd[0] + 40 * sc, top); g.closePath(); g.fill(); g.stroke(); rect(hd[0] - 38 * sc, top - 14 * sc, 76 * sc, 9 * sc, '#5a3a1a'); } });
}

SC[201] = {
  hook: 'He sold a box that prints money', fact: null, bed: 'comedy', loop: false, capY: 1720, tail: 2.6,
  question: 'Would you have bought the box?',
  speakers: Array(16).fill('N'), speakerColors: { N: '#ffd23f' },
  zooms: [[6, 0.05, 0.1], [7, 0.1, 0.12], [15, 1.5, 0.14]],
  freezes: [[15, 1.45, 0.9]],
  mood: 'warm',
  sfx: [['click', 0, 2.0, 0.8], ['tap', 0, 3.9, 0.8], ['thump', 0, 5.7, 1], ['tick', 3, 0.0, 0.8], ['tick', 3, 0.5, 0.8], ['tick', 3, 1.0, 0.8], ['tick', 3, 1.5, 0.8], ['electric', 4, 0.7, 1], ['ding', 4, 2.4, 1], ['bell', 6, 0, 0.8], ['sting', 8, 0, 0.8], ['pop', 9, 3.6, 1], ['creak', 10, 1.8, 1], ['electric', 11, 0, 0.8], ['trombone', 11, 2.2, 0.7], ['steps', 12, 0, 1], ['steps', 12, 1.0, 1], ['steps', 12, 2.0, 1], ['pop', 13, 3.4, 0.8], ['creak', 14, 0.9, 0.8], ['dundun', 15, 1.4, 1]],
};
SC._history = { count, buyer, banker, sheriff, HELD };
module.exports = SC;
