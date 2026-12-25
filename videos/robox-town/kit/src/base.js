// Small shared helpers: maths, repeatable randomness, face textures, speed lines.
export const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeOutBack = x => { const s = 1.70158, u = x - 1; return 1 + u * u * ((s + 1) * u + s); };
export const easeInOutCubic = x => (x < .5 ? 4 * x ** 3 : 1 - 4 * (1 - x) ** 3);
export function seededRand(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 2 ** 32; }; }

const INK = '#1a1a1f', RED = '#8c2233';
// eyes: [radius, pupil] | 'arc' | 'line';  brow: tilt in px (+ = angry, - = sad);  mouth: see draw()
const FACE = {
  happy: { eyes: 'arc', mouth: 'grin' }, smile: { eyes: [33, 16], mouth: 'curve' }, shock: { eyes: [43, 10], mouth: 'open' },
  gasp: { eyes: [37, 13], mouth: 'small' }, angry: { eyes: [29, 13], brow: 26, mouth: 'flat' }, sad: { eyes: [31, 14], brow: -18, mouth: 'frown' },
  deadpan: { eyes: 'line', mouth: 'flat' }, smug: { eyes: [27, 13], lid: 1, mouth: 'side' }, worried: { eyes: [33, 14], brow: -12, mouth: 'wave' }, blink: { eyes: 'line', mouth: 'curve' },
};
function draw(g, f) {
  g.lineCap = g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 12;
  const line = (...p) => { g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke(); };
  for (const s of [-1, 1]) {
    const x = 256 + s * 84, y = 222;
    if (f.eyes === 'arc') { g.beginPath(); g.arc(x, y + 4, 31, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    else if (f.eyes === 'line') line([x - 34, y + 3], [x + 34, y + 3]);
    else {
      const [r, p] = f.eyes; g.lineWidth = 9; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
      g.fillStyle = INK; g.beginPath(); g.arc(x, y + 2, p, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - p * .35, y - p * .3, p * .32, 0, 7); g.fill(); g.lineWidth = 12;
      if (f.lid) { g.fillStyle = '#f5cfa8'; g.fillRect(x - r - 7, y - r - 6, 2 * r + 14, r + 2); line([x - r - 5, y - 4], [x + r + 5, y - 4]); }
    }
    if (f.brow) line([x - s * 40, y - 46 + f.brow / 2], [x + s * 40, y - 46 - f.brow / 2]);
  }
  const m = f.mouth; g.beginPath();
  if (m === 'grin') { g.fillStyle = RED; g.arc(256, 310, 52, 0, Math.PI); g.closePath(); g.fill(); }
  else if (m === 'curve') g.arc(256, 288, 46, .45, Math.PI - .45);
  else if (m === 'frown') g.arc(256, 356, 40, Math.PI * 1.15, Math.PI * 1.85);
  else if (m === 'flat') { g.moveTo(215, 328); g.lineTo(297, 328); }
  else if (m === 'side') { g.moveTo(216, 328); g.quadraticCurveTo(268, 344, 304, 304); }
  else if (m === 'wave') { g.moveTo(206, 330); g.bezierCurveTo(240, 300, 272, 360, 306, 330); }
  else { g.fillStyle = RED; g.ellipse(256, 334, m === 'open' ? 42 : 28, m === 'open' ? 52 : 34, 0, 0, 7); g.fill(); }
  g.stroke();
}
export function createBlockyFaces(THREE) {
  return Object.fromEntries(Object.entries(FACE).map(([n, f]) => { const c = document.createElement('canvas'); c.width = c.height = 512; draw(c.getContext('2d'), f); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return [n, t]; }));
}
export function drawSpeedLines(g, k = 0, t = 0) {
  g.clearRect(0, 0, 1080, 1920); if (k <= .01) return;
  const r = seededRand(Math.floor(t * 24) + 13); g.strokeStyle = `rgba(255,255,255,${k * .85})`;
  for (let i = 0; i < 42; i++) { const a = r() * 2 * Math.PI, q = 260 + r() * 240; g.lineWidth = 2 + r() * 7; g.beginPath(); g.moveTo(540 + Math.cos(a) * q, 960 + Math.sin(a) * q); g.lineTo(540 + Math.cos(a) * 1100, 960 + Math.sin(a) * 1100); g.stroke(); }
}
