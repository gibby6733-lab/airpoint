// Case File #03: D.B. Cooper, 15 s preview. Every scene is drawn by code; figures are non-identifiable silhouettes.
const jet = (k, cx, cy, sc, T, lit = 1) => {
  const x = k.x; x.save(); x.translate(cx, cy); x.scale(sc, sc); x.lineJoin = 'round';
  const body = '#161d29', edge = 'rgba(143,184,255,.85)';
  x.fillStyle = body; x.strokeStyle = '#05080d'; x.lineWidth = 3;
  // wing (edge-on, swept) behind fuselage
  x.beginPath(); x.moveTo(-10, 20); x.lineTo(90, 26); x.lineTo(-170, 118); x.lineTo(-230, 118); x.closePath(); x.fill(); x.stroke();
  // fuselage
  x.beginPath(); x.moveTo(-430, -32); x.lineTo(250, -52); x.quadraticCurveTo(420, -46, 430, 4); x.quadraticCurveTo(410, 44, 250, 50); x.lineTo(-380, 36); x.closePath(); x.fill(); x.stroke();
  // T-tail
  x.beginPath(); x.moveTo(-430, -32); x.lineTo(-330, -205); x.lineTo(-262, -205); x.lineTo(-300, -40); x.closePath(); x.fill(); x.stroke();
  x.beginPath(); x.roundRect(-390, -222, 170, 20, 6); x.fill(); x.stroke();
  // rear engines (a 727 has three)
  x.beginPath(); x.roundRect(-330, -66, 130, 42, 20); x.fill(); x.stroke();
  x.beginPath(); x.roundRect(-300, 6, 120, 40, 20); x.fill(); x.stroke();
  // rim light along the top of the fuselage and fin
  x.strokeStyle = edge; x.lineWidth = 2.5; x.beginPath(); x.moveTo(-330, -205); x.lineTo(-262, -205); x.moveTo(-300, -50); x.lineTo(250, -52); x.quadraticCurveTo(410, -46, 428, -4); x.stroke();
  // lit windows
  for (let i = 0; i < 26; i++) { const wx = -270 + i * 21; x.fillStyle = `rgba(255,214,140,${0.85 * lit * (0.75 + 0.25 * k.rnd(i + 3))})`; x.fillRect(wx, -20, 9, 11); }
  // cockpit and nav light
  x.fillStyle = `rgba(255,214,140,${0.8 * lit})`; x.fillRect(372, -18, 28, 9);
  x.fillStyle = Math.sin(T * 5) > 0 ? '#e5483c' : '#5a1e1a'; x.beginPath(); x.arc(-262, -205, 5, 0, k.TAU); x.fill();
  x.restore();
};
const SKY = (k, T) => { k.bg('#0a111b', '#05080d', '#010203'); CAST.stars(k, T, 10); };
const airport = (k, s) => {
  const x = k.x, T = s.T; SKY(k, T);
  // terminal glow and far lights
  k.glow(300, 620, 520, 'rgba(255,200,130,.16)');
  for (let i = 0; i < 22; i++) { const lx = 40 + i * 90, ly = 760 + (i % 3) * 6; x.fillStyle = i % 4 ? 'rgba(255,214,140,.75)' : 'rgba(120,190,255,.7)'; x.fillRect(lx, ly, 5, 5); k.glow(lx, ly, 26, 'rgba(255,214,140,.28)'); }
  const px = 1180 - s.p * 110, py = 640;
  // runway (wet) with reflection of the jet
  x.fillStyle = '#080c12'; x.fillRect(0, 800, 1920, 280);
  NR.wet(k, 800, T, () => jet(k, px, py, 1.2, T));
  jet(k, px, py, 1.2, T);
  NR.beam(k, 1700, 80, 1500, 800, 1900, 800, 'rgba(255,225,160,.35)', 0.8);
  NR.lamp(k, 1640, 140, 800, T);
  NR.fog(k, T, 800, 220, 0.2); NR.rain(k, T, 170, 0.22, 0.28);
};
const ticket = (k, s) => {
  const x = k.x, T = s.T; k.bg('#0c131d', '#06090f', '#010203'); k.glow(1180, 420, 760, 'rgba(255,214,150,.20)');
  // counter edge
  x.fillStyle = '#0a0e14'; x.fillRect(0, 900, 1920, 180); x.fillStyle = 'rgba(255,214,150,.18)'; x.fillRect(0, 900, 1920, 3);
  // faceless figure at the counter, rim-lit
  NR.sil(k, 470, 1000, 2.5, T, { lit: '#8fb8ff', sd: 1 });
  NR.blinds(k, 0, 0, 1000, 800, 0.10, T);
  // ticket card
  const a = k.ease(k.clamp(s.t / 0.5)), tx = 1210, ty = 500 - (1 - a) * 80; x.save(); x.globalAlpha = a; x.translate(tx, ty); x.rotate(-0.04);
  x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 40; x.fillStyle = '#e8dfc6'; x.fillRect(-470, -210, 940, 420); x.shadowBlur = 0;
  x.fillStyle = '#b23a30'; x.fillRect(-470, -210, 940, 62);
  x.textAlign = 'left'; x.textBaseline = 'middle';
  x.font = '900 34px "Inter",Arial,sans-serif'; x.fillStyle = '#f4ecd8'; x.fillText('NORTHWEST ORIENT AIRLINES', -440, -179);
  const line = (t0, txt, y, sz, col) => { const v = k.clamp((s.t - t0) / 0.35); x.globalAlpha = a * v; x.font = `800 ${sz}px "Inter",Arial,sans-serif`; x.fillStyle = col || '#1d1913'; x.fillText(txt, -440, y); };
  line(1.5, 'PORTLAND  →  SEATTLE', -80, 54);
  line(2.7, 'ONE WAY  ·  $20.00', 10, 44);
  line(4.7, 'PASSENGER: DAN COOPER', 110, 50, '#7a1d16');
  x.restore();
};
const cabin = (k, s) => {
  const x = k.x, T = s.T; k.bg('#0b1220', '#06090f', '#010203'); x.fillStyle = '#0d131c'; x.fillRect(0, 0, 1920, 1080);
  NR.blinds(k, 0, 60, 1920, 760, 0.16, T); k.glow(960, 120, 800, 'rgba(255,214,150,.22)');
  // seated man (legs hidden behind the seat back) and the flight attendant standing
  NR.sil(k, 560, 1010, 2.7, T, { lit: '#8fb8ff', sd: 1 });
  x.fillStyle = '#0a0e15'; x.beginPath(); x.roundRect(380, 640, 420, 440, 40); x.fill(); x.fillStyle = 'rgba(143,184,255,.25)'; x.fillRect(388, 640, 404, 4);
  NR.sil(k, 1420, 1060, 2.9, T, { lit: '#ffd38f', sd: -1, arm: 'down' });
  // the note slides across
  const v = k.ease(k.clamp((s.t - 0.7) / 0.6)), nx = k.mix(760, 1010, v), ny = 700 + Math.sin(T * 2) * 4;
  x.save(); x.translate(nx, ny); x.rotate(-0.07); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 30; x.fillStyle = '#efe6cd'; x.fillRect(-250, -90, 500, 180); x.shadowBlur = 0;
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 27px "Inter",Arial,sans-serif'; x.fillStyle = '#1d1913';
  ['"MISS, I HAVE A BOMB', 'AND WOULD LIKE YOU', 'TO SIT BY ME"'].forEach((l, i) => x.fillText(l, 0, -46 + i * 46)); x.restore();
  NR.fog(k, T, 900, 200, 0.12);
};
const LBL = (k, txt, x, y, col = 'rgba(239,232,216,.75)') => { const c = k.x; c.save(); c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = '700 22px "Inter",Arial,sans-serif'; c.letterSpacing = '4px'; c.fillStyle = col; c.fillText(txt, x, y); const w = c.measureText(txt).width; c.letterSpacing = '0px'; c.fillStyle = 'rgba(229,72,60,.9)'; c.fillRect(x, y + 20, 64, 3); c.fillStyle = 'rgba(239,232,216,.25)'; c.fillRect(x + 72, y + 21, w - 72, 1); c.restore(); };
const SCAN = k => { const c = k.x; c.save(); c.fillStyle = 'rgba(0,0,0,.16)'; for (let y = 0; y < 1080; y += 4) c.fillRect(0, y, 1920, 1); c.restore(); };
const SCN0 = [
  { id: 'airport', at: 0, draw: airport },
  { id: 'ticket', at: 3.95, draw: ticket },
  { id: 'cabin', at: 10.0, draw: cabin },
];
const LBLS = { airport: ['NORTHWEST ORIENT · FLIGHT 305', 'ILLUSTRATIVE RECONSTRUCTION'], ticket: ['THE TICKET', 'ILLUSTRATIVE RECONSTRUCTION'], cabin: ['THE NOTE', 'ILLUSTRATIVE RECONSTRUCTION'] };
const SCN = SCN0.map(sc => Object.assign({}, sc, { draw: (k, s) => { sc.draw(k, s); const L = LBLS[sc.id], a = k.ease(k.clamp(s.t / 0.5)); k.alpha(a, () => { LBL(k, L[0], 90, 90); LBL(k, L[1], 1290, 90, 'rgba(255,200,87,.8)'); }); } }));
window.FILM = { fps: 30, w: 1920, h: 1080, audio: 'voice.mp3', duration: 12.5, palette: { bgTop: '#1c2a3a', bg: '#0d1520', deep: '#030508', ink: '#efe8d8', dim: '#8c98a3', hot: '#e5483c', num: '#ffc857' }, images: {}, scenes: SCN.map(sc => ({ id: sc.id, at: sc.at, draw: (k, s) => { const punch = 0.09 * (1 - k.ease(k.clamp(s.t / 0.3))), z = 1 + 0.05 * s.p + punch; k.camera(z, 960 + Math.sin(s.T * 0.7) * 7, 540 + Math.cos(s.T * 0.5) * 5, () => sc.draw(k, s)); fx(k, s); SCAN(k); } })) };
