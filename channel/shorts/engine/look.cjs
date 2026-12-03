// Look kit: painted textures, light effects and parallax for richer sets.
const C = require('./core.cjs');
const { g, clamp, rect, circle, ell, glow, rgrad, vgrad, P } = C;
const SK = '/root/.claude/skills/directing-stickman-videos';
const { createCanvas } = require(SK + '/node_modules/@napi-rs/canvas');
const cache = {};
// ---------- painted textures (tiles drawn once, then repeated as patterns) ----------
function tile(key, w, h, paint) { if (!cache[key]) { const cv = createCanvas(w, h); paint(cv.getContext('2d'), w, h); cache[key] = g.createPattern(cv, 'repeat'); } return cache[key]; }
const rnd = seed => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
function shade(hex, k) { const n = parseInt(hex.slice(1), 16); const f = c => Math.max(0, Math.min(255, Math.round(c * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }
const PAINT = {
  wallpaper: (base, acc) => (t, w, h) => { t.fillStyle = base; t.fillRect(0, 0, w, h); t.fillStyle = acc; for (let x = 0; x < w; x += 40) t.fillRect(x, 0, 14, h); t.globalAlpha = 0.35; for (let y = 20; y < h; y += 60) for (let x = 27; x < w; x += 40) { t.beginPath(); t.arc(x, y, 5, 0, 7); t.fill(); } t.globalAlpha = 1; const r = rnd(3); for (let i = 0; i < 400; i++) { t.fillStyle = `rgba(0,0,0,${r() * 0.05})`; t.fillRect(r() * w, r() * h, 2, 2); } },
  carpet: (base) => (t, w, h) => { t.fillStyle = base; t.fillRect(0, 0, w, h); const r = rnd(7); for (let i = 0; i < 1600; i++) { t.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.07)'; t.fillRect(r() * w, r() * h, 2, 2); } t.strokeStyle = 'rgba(0,0,0,0.12)'; t.lineWidth = 3; for (let y = 0; y < h; y += 40) { t.beginPath(); t.moveTo(0, y); t.lineTo(w, y + 20); t.stroke(); } },
  wood: (base) => (t, w, h) => { t.fillStyle = base; t.fillRect(0, 0, w, h); const r = rnd(11); for (let y = 0; y < h; y += 34) { t.fillStyle = shade(base, 0.85 + r() * 0.3); t.fillRect(0, y, w, 32); t.fillStyle = 'rgba(0,0,0,0.35)'; t.fillRect(0, y + 32, w, 2); t.fillRect(r() * w, y, 2, 32); t.strokeStyle = 'rgba(0,0,0,0.08)'; t.lineWidth = 1.5; for (let k = 0; k < 3; k++) { t.beginPath(); const yy = y + 6 + k * 9; t.moveTo(0, yy); for (let x = 0; x < w; x += 20) t.lineTo(x, yy + Math.sin(x / 30 + k) * 2); t.stroke(); } } },
  brick: (base) => (t, w, h) => { t.fillStyle = '#d8cfc0'; t.fillRect(0, 0, w, h); const r = rnd(5); for (let row = 0; row * 30 < h; row++) for (let x = (row % 2) * -40; x < w; x += 80) { t.fillStyle = shade(base, 0.8 + r() * 0.35); t.fillRect(x + 3, row * 30 + 3, 74, 24); } },
  tiles: (base) => (t, w, h) => { t.fillStyle = base; t.fillRect(0, 0, w, h); t.strokeStyle = 'rgba(0,0,0,0.18)'; t.lineWidth = 3; for (let x = 0; x <= w; x += 60) { t.beginPath(); t.moveTo(x, 0); t.lineTo(x, h); t.stroke(); } for (let y = 0; y <= h; y += 60) { t.beginPath(); t.moveTo(0, y); t.lineTo(w, y); t.stroke(); } },
};
function texture(kind, x, y, w, h, base, acc) { g.fillStyle = tile(`${kind}|${base}|${acc}`, 240, 240, PAINT[kind](base, acc)); g.save(); g.translate(x, y); g.fillRect(0, 0, w, h); g.restore(); }
// ---------- light & atmosphere ----------
function dustBeam(x, y, ang, len, spread, T, a = 0.22) {
  g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(x, y, 10, x, y, len); gr.addColorStop(0, `rgba(255,236,190,${a})`); gr.addColorStop(1, 'rgba(255,236,190,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x, y); g.arc(x, y, len, ang - spread, ang + spread); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(x, y); g.arc(x, y, len, ang - spread, ang + spread); g.closePath(); g.clip(); const r = rnd(19);
  for (let i = 0; i < 70; i++) { const d = r() * len, aa = ang + (r() - 0.5) * 2 * spread; const px = x + Math.cos(aa) * d + Math.sin(T * 0.5 + i) * 14, py = y + Math.sin(aa) * d + ((T * 12 + i * 37) % 60) - 30; g.fillStyle = `rgba(255,245,220,${0.25 + 0.35 * Math.abs(Math.sin(T + i))})`; g.fillRect(px, py, 3, 3); }
  g.restore();
}
function rainWindow(x, y, w, h, T) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.strokeStyle = 'rgba(200,220,255,0.45)'; g.lineWidth = 2.5; const r = rnd(23); g.beginPath(); for (let i = 0; i < 60; i++) { const px = x + r() * w, py = y + ((r() * h + T * 900 * (0.7 + r() * 0.6)) % h); g.moveTo(px, py); g.lineTo(px - 6, py + 34); } g.stroke(); for (let i = 0; i < 25; i++) { const px = x + r() * w, py = y + ((r() * h + T * 40 * r()) % h); ell(px, py, 4, 5, 'rgba(220,235,255,0.5)'); } g.restore(); }
function tvGlow(x, y, w, h, T) { const fl = 0.55 + 0.25 * Math.sin(T * 13) * Math.sin(T * 5.3) + 0.2 * (Math.floor(T * 7) % 3 === 0 ? 1 : 0); rect(x - 10, y - 10, w + 20, h + 20, '#151515'); rect(x, y, w, h, `rgba(120,170,255,${0.6 + 0.3 * fl})`); g.save(); g.globalCompositeOperation = 'lighter'; glow(x + w / 2, y + h / 2, Math.max(w, h) * 2.2, 'rgba(90,140,255,A)', 0.35 * fl); g.restore(); }
// a bulb that mostly glows steadily but stutters now and then
function bulb(x, y, T, seed = 1, col = '255,240,190') { const ph = (T * 1.7 + seed * 3.1) % 5; const on = ph > 4.4 ? (Math.floor(T * 22) % 2 ? 0.2 : 1) : 1; circle(x, y, 12, on > 0.5 ? `rgb(${col})` : '#555'); g.save(); g.globalCompositeOperation = 'lighter'; glow(x, y, 260, `rgba(${col},A)`, 0.35 * on); g.restore(); return on; }
function lampGlow(x, y, r = 320, col = '255,210,140', a = 0.4) { g.save(); g.globalCompositeOperation = 'lighter'; glow(x, y, r, `rgba(${col},A)`, a); g.restore(); }
// ---------- parallax: far layers drift less than near ones when the camera floats ----------
const par = (T, depth) => (Math.sin(T * 0.45) * 38 + Math.sin(T * 0.21) * 20) * depth;
function layer(T, depth, draw) { g.save(); g.translate(par(T, depth), 0); draw(); g.restore(); }
module.exports = { texture, dustBeam, rainWindow, tvGlow, bulb, lampGlow, layer, par, shade };
