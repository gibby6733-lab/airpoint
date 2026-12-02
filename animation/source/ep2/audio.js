// Ep2 audio: synthesized gibberish voices (no TTS), SFX, music -> mix.wav + env.json (mouth envelopes)
const fs = require('fs');
const SR = 48000, DUR = 14.8, N = Math.ceil(SR * DUR);
let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647 * 2 - 1;
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const track = () => new Float32Array(N);
const add = (out, t0, buf, gain = 1) => { const i0 = Math.floor(t0 * SR); for (let i = 0; i < buf.length; i++) { const j = i0 + i; if (j >= 0 && j < N) out[j] += buf[i] * gain; } };

// ---------------- formant voice synth ----------------
const VOW = { a: [800, 1250, 2600], e: [480, 1950, 2650], i: [300, 2350, 3050], o: [520, 900, 2500], u: [340, 760, 2350], m: [260, 1100, 2300], n: [280, 1700, 2600] };
function biquadBP(f, Q) { const w = 2 * Math.PI * Math.min(f, SR * 0.45) / SR, al = Math.sin(w) / (2 * Q), a0 = 1 + al; return [al / a0, 0, -al / a0, -2 * Math.cos(w) / a0, (1 - al) / a0]; }
function syllable(o, ch) {
  const d = o.d, n = Math.floor(d * SR), out = new Float32Array(n);
  const vs = Array.isArray(o.v) ? o.v : [o.v];
  const fsc = ch.fscale; let ph = 0; const st = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]; let co = null;
  const gains = [1, 0.55, 0.28];
  for (let i = 0; i < n; i++) {
    const k = i / n, tt = i / SR;
    let f = o.p0 * Math.pow(o.p1 / o.p0, k);
    f *= 1 + (o.vib || 0) * 0.045 * Math.sin(2 * Math.PI * (o.vibHz || 6) * tt) * Math.min(1, tt * 4);
    ph += f / SR; if (ph > 1) ph -= 1;
    // band-limited saw via additive harmonics
    let saw = 0; const H = Math.min(18, Math.floor(5500 / f));
    for (let h = 1; h <= H; h++) saw += Math.sin(2 * Math.PI * h * ph) / h;
    saw *= 0.6;
    // consonant onset
    let br = o.breath || 0, nas = 0, amp = 1;
    const ct = tt;
    if (o.c === 'h' && ct < 0.06) br = Math.max(br, 1 - ct / 0.06 * 0.6);
    if ((o.c === 'n' || o.c === 'm') && ct < 0.07) nas = 1 - ct / 0.07;
    if (o.c === 'b') { if (ct < 0.012) amp = 0; else if (ct < 0.02) br = 1; }
    const src = saw * (1 - br) + rnd() * br * 0.9;
    // formant target (interpolate through vowel list)
    const pos = k * (vs.length - 1), vi = Math.min(vs.length - 2, Math.floor(pos)), fr = vs.length > 1 ? pos - vi : 0;
    const A = VOW[vs[vs.length > 1 ? vi : 0]], B = VOW[vs[vs.length > 1 ? vi + 1 : 0]];
    if (i % 24 === 0) {
      const tgt = A.map((x, j) => (x + (B[j] - x) * fr));
      const nm = VOW[o.c === 'm' ? 'm' : 'n'];
      co = tgt.map((x, j) => biquadBP((x + (nm[j] - x) * nas) * fsc, [5, 9, 11][j]));
    }
    let y = 0;
    for (let j = 0; j < 3; j++) { const c = co[j], z = st[j]; const v = c[0] * src + c[2] * z[1] - c[3] * z[2] - c[4] * z[3]; z[1] = z[0]; z[0] = src; z[3] = z[2]; z[2] = v; y += v * gains[j]; }
    // fix biquad state ordering (x1,x2,y1,y2)
    let env = Math.min(1, tt / 0.015) * Math.min(1, (d - tt) / 0.04);
    if (nas > 0) env *= 1 - 0.55 * nas;
    if (o.trem) env *= 1 - o.trem * Math.max(0, k - 0.55) * 2 * (0.5 + 0.5 * Math.sin(2 * Math.PI * 17 * tt));
    out[i] = y * env * amp * (o.a ?? 0.8) * 3.2;
  }
  return out;
}
// note: biquad state above stores x1 in z[0], x2 in z[1], y1 in z[2], y2 in z[3]
const CHIP = { fscale: 1.22 }, CUBEY = { fscale: 1.4 };
const say = (tr, ch, list) => list.forEach(o => add(tr, o.t, syllable(o, ch)));

const vChip = track(), vCubey = track(), vChip2 = track();
const pant = t => ({ t, d: 0.2, v: ['a', 'e'], c: 'h', p0: 330, p1: 280, breath: 0.72, a: 0.55 });
say(vChip, CHIP, [0.15, 0.55, 0.95, 1.35, 1.75].map(pant));
say(vChip2, CHIP, [13.75, 14.15, 14.55].map(pant));
say(vChip, CHIP, [
  { t: 2.3, d: 0.6, v: ['u', 'o', 'o'], c: null, p0: 320, p1: 560, vib: 0.6, a: 0.95 },              // "ooooh!"
  { t: 3.5, d: 0.12, v: 'a', p0: 560, p1: 600, a: 1 }, { t: 3.62, d: 0.16, v: ['e', 'i'], p0: 620, p1: 500, a: 1 }, // "ai-ee!"
  { t: 4.2, d: 0.24, v: ['a', 'o', 'u'], p0: 600, p1: 440, a: 1 },                                   // "ow!"
  { t: 4.9, d: 0.24, v: ['a', 'o', 'u'], p0: 660, p1: 480, a: 1 },                                   // "ow!"
  { t: 5.6, d: 0.16, v: ['a', 'u'], p0: 700, p1: 560, a: 1 }, { t: 5.77, d: 0.18, v: ['i', 'e'], c: 'w', p0: 600, p1: 520, a: 0.9 }, // "ow-ie"
  { t: 7.15, d: 1.5, v: ['a', 'a', 'a', 'o'], c: 'h', p0: 440, p1: 250, vib: 1, vibHz: 5, breath: 0.3, a: 0.85 }, // "ahhhh~"
  { t: 8.7, d: 0.1, v: 'e', c: 'h', p0: 470, p1: 480, breath: 0.25, a: 0.75 }, { t: 8.84, d: 0.1, v: 'e', c: 'h', p0: 500, p1: 510, breath: 0.25, a: 0.75 }, { t: 8.98, d: 0.12, v: 'e', c: 'h', p0: 530, p1: 520, breath: 0.25, a: 0.75 }, // "hehehe"
  { t: 10.0, d: 0.28, v: ['u', 'a'], p0: 300, p1: 450, a: 0.7 },                                     // "uh?"
  { t: 10.38, d: 1.45, v: ['a', 'a', 'i', 'i', 'u'], p0: 760, p1: 230, vib: 1.6, vibHz: 9, trem: 0.9, a: 1 }, // scream -> gurgle
  { t: 12.2, d: 0.13, v: 'u', c: 'b', p0: 210, p1: 170, a: 0.55 }, { t: 12.42, d: 0.15, v: 'u', c: 'b', p0: 190, p1: 150, a: 0.5 }, // blub blub
]);
say(vCubey, CUBEY, [
  { t: 2.9, d: 0.14, v: 'u', c: 'n', p0: 470, p1: 450, a: 0.9 }, { t: 3.06, d: 0.22, v: ['a', 'u'], p0: 430, p1: 350, a: 0.9 }, // "nu-uh"
  { t: 8.0, d: 0.4, v: 'u', c: 'm', p0: 390, p1: 310, breath: 0.15, a: 0.7 },                          // "hmph"
  { t: 10.5, d: 0.15, v: 'o', p0: 540, p1: 580, a: 0.9 }, { t: 10.67, d: 0.32, v: 'o', c: 'n', p0: 580, p1: 420, a: 0.9 }, // "o-no"
  { t: 13.55, d: 0.3, v: 'u', c: 'm', p0: 340, p1: 300, a: 0.6 },                                      // "mm."
]);

// mouth envelopes @30fps
function envOf(tr) { const F = Math.ceil(DUR * 30), e = []; for (let f = 0; f < F; f++) { let a = 0; const i0 = Math.floor(f / 30 * SR), n = Math.floor(SR / 30); for (let i = 0; i < n && i0 + i < N; i++) a += tr[i0 + i] ** 2; e.push(Math.sqrt(a / n)); } const mx = Math.max(...e) || 1; return e.map(v => +Math.min(1, Math.pow(v / mx, 0.6) * 1.15).toFixed(3)); }
fs.writeFileSync(__dirname + '/env.json', JSON.stringify({ chip: envOf(vChip), cubey: envOf(vCubey), chip2: envOf(vChip2) }));

// ---------------- SFX + music ----------------
const fx = track(), mus = track();
function pluck(freq, dur = 0.8, bright = 0.5) { const n = Math.floor(SR * dur), p = Math.max(2, Math.round(SR / freq)); const b = new Float32Array(p); for (let i = 0; i < p; i++) b[i] = rnd() * 0.5; const o = new Float32Array(n); let idx = 0; for (let i = 0; i < n; i++) { const a = b[idx], c = b[(idx + 1) % p]; b[idx] = (a * bright + c * (1 - bright)) * 0.996; o[i] = a; idx = (idx + 1) % p; } for (let i = 0; i < 200; i++) o[i] *= i / 200; return o; }
function tone(f0, f1, dur, type = 'sine', decay = 6, vib = 0) { const n = Math.floor(SR * dur), o = new Float32Array(n); let ph = 0; for (let i = 0; i < n; i++) { const k = i / n, f = f0 * Math.pow(f1 / f0, k) * (1 + vib * Math.sin(2 * Math.PI * 6 * i / SR)); ph += 2 * Math.PI * f / SR; const w = type === 'sine' ? Math.sin(ph) : type === 'tri' ? 2 / Math.PI * Math.asin(Math.sin(ph)) : type === 'saw' ? ((ph / (2 * Math.PI)) % 1) * 2 - 1 : Math.sign(Math.sin(ph)) * 0.5; o[i] = w * Math.exp(-decay * k * dur) * Math.min(1, i / 80) * Math.min(1, (n - i) / 200); } return o; }
function noise(dur, lp = 0.2, env = k => 1 - k, hp = false) { const n = Math.floor(SR * dur), o = new Float32Array(n); let y = 0, prev = 0; for (let i = 0; i < n; i++) { const r = rnd(); y += lp * (r - y); const v = hp ? r - prev : y; prev = r; o[i] = v * env(i / n); } return o; }
function sizzle(dur, gain = 1) { const n = Math.floor(SR * dur), o = new Float32Array(n); let prev = 0; for (let i = 0; i < n; i++) { const k = i / n, r = rnd(); let v = (r - prev) * 0.35; prev = r; if (Math.abs(rnd()) > 0.9985) v += rnd() * 1.6; o[i] = v * Math.pow(1 - k, 1.2) * Math.min(1, i / 300) * gain; } return o; }

// music: uke F-C-Dm-Bb @ 124bpm until 9.82 (record scratch)
const BPM = 124, beat = 60 / BPM, STOP = 9.82;
const prog = [[53, 57, 60, 65], [48, 55, 60, 64], [50, 57, 62, 65], [46, 53, 58, 62]];
const strum = [0, 0.5, 1, 1.5, 1.75, 2.5, 3, 3.5];
for (let bar = 0; bar * 4 * beat < STOP; bar++) { const ch = prog[bar % 4];
  strum.forEach((b, j) => { const t = (bar * 4 + b) * beat; if (t >= STOP) return; ch.forEach((m, k) => add(mus, t + k * 0.012 * (j % 2 ? -1 : 1) + (j % 2 ? 0.04 : 0), pluck(mtof(m + 12), 0.6, 0.55), j % 2 ? 0.08 : 0.12)); });
  [0, 2].forEach(b => { const t = (bar * 4 + b) * beat; if (t < STOP) add(mus, t, tone(mtof(ch[0] - 12), mtof(ch[0] - 12), 0.42, 'tri', 5), 0.32); });
  for (let b = 0.5; b < 4; b += 1) { const t = (bar * 4 + b) * beat; if (t < STOP) add(mus, t, noise(0.05, 0.9, k => (1 - k) ** 3), 0.05); } }
for (let i = Math.floor(STOP * SR); i < N; i++) mus[i] = 0;
// bliss harp gliss
[65, 69, 72, 77, 81, 84, 89].forEach((m, i) => add(mus, 7.05 + i * 0.05, pluck(mtof(m), 1.2, 0.3), 0.12));
// ta-da strum when shades land
[53, 57, 60, 65, 69].forEach((m, k) => add(mus, 13.0 + k * 0.018, pluck(mtof(m + 12), 1.0, 0.5), 0.13));
// sad trombone over puddle
[[58, 11.92, 0.26], [57, 12.18, 0.26], [56, 12.44, 0.26], [55, 12.7, 0.55]].forEach(([m, t, d], i) => { const o = tone(mtof(m - 12), mtof(m - 12), d, 'saw', 1.5, i === 3 ? 0.02 : 0.004); let y = 0; for (let j = 0; j < o.length; j++) { y += 0.08 * (o[j] - y); o[j] = y; } add(mus, t, o, 0.5); });

// fx
add(fx, 2.25, tone(1568, 1568, 0.5, 'sine', 9), 0.18); add(fx, 2.31, tone(2093, 2093, 0.6, 'sine', 8), 0.15);   // spot ding
add(fx, 2.93, tone(260, 720, 0.28, 'sine', 3, 0.05), 0.35);                                                   // jump boing
[3.5, 4.2, 4.9, 5.6].forEach(t => { add(fx, t, sizzle(0.6), 0.9); add(fx, t, tone(180, 90, 0.1, 'sine', 20), 0.35); });
[3.92, 4.62, 5.32].forEach(t => add(fx, t, tone(380, 640, 0.18, 'sine', 6), 0.18));                          // small hop boings
add(fx, 3.5, noise(2.9, 0.6, k => 0.25 * (1 - k), true), 0.25);                                              // ongoing hot-plate hiss
[6.88, 9.15, 9.45, 9.75].forEach(t => { add(fx, t, tone(2400, 1800, 0.03, 'sq', 60), 0.25); add(fx, t + 0.005, noise(0.02, 0.9), 0.25); }); // clicks
// fan motor: hum + blade chop following speed
const speedAt = t => t < 6.95 ? 0 : t < 9.15 ? 900 * Math.min(1, (t - 6.95) / 0.5) : t < 9.45 ? 1400 : t < 9.75 ? 2000 : t < 11.9 ? 2700 : t < 12.6 ? 2700 * (1 - (t - 11.9) / 0.7) * (0.6 + 0.4 * Math.abs(Math.sin(t * 40))) : 0;
{ let ph = 0, ph2 = 0, y = 0; for (let i = Math.floor(6.95 * SR); i < Math.floor(12.6 * SR); i++) { const t = i / SR, sp = speedAt(t); ph += 3 * sp / 360 / SR; ph2 += 2 * Math.PI * (60 + sp / 30) / SR; y += 0.25 * (rnd() - y); const chop = 0.5 + 0.5 * Math.sin(2 * Math.PI * ph); fx[i] += (y * chop * 0.22 + Math.sin(ph2) * 0.05) * Math.min(1, sp / 900); } }
add(fx, 9.82, (() => { const d = 0.45, n = Math.floor(SR * d), o = new Float32Array(n); let ph = 0; for (let i = 0; i < n; i++) { const k = i / n, f = 900 * (1 - k) * (1 + 0.6 * Math.sin(k * 40)) + 120; ph += 2 * Math.PI * f / SR; o[i] = (Math.sin(ph) * 0.5 + rnd() * 0.5 * (1 - k)) * Math.pow(1 - k, 1.5); } return o; })(), 0.5); // record scratch
add(fx, 10.3, noise(0.7, 0.05, k => Math.pow(1 - k, 1.5)), 2.2); add(fx, 10.3, tone(90, 45, 0.6, 'sine', 4), 0.6); // WHOOMPF
add(fx, 10.45, noise(1.45, 0.08, k => 0.6 + 0.4 * Math.sin(k * 30)), 0.55);                                   // heater roar
add(fx, 10.4, sizzle(1.6, 1.3), 1.0);                                                                          // melting sizzle
add(fx, 10.95, tone(500, 1500, 0.9, 'sine', 0.5, 0.01), 0.12); add(fx, 11.85, tone(1500, 700, 1.1, 'sine', 0.5, 0.01), 0.12); // slide whistle (shades)
add(fx, 12.3, noise(0.18, 0.5, k => (1 - k) ** 2), 0.9); add(fx, 12.3, tone(900, 200, 0.15, 'sine', 15), 0.5); // POP
add(fx, 12.45, tone(700, 140, 0.22, 'sine', 10), 0.6); add(fx, 12.47, noise(0.45, 0.5, k => (1 - k) ** 2), 0.3); // plop splash
add(fx, 13.0, tone(2637, 2637, 0.7, 'sine', 7), 0.16); add(fx, 13.06, tone(3520, 3520, 0.6, 'sine', 8), 0.1);   // shades ding
add(fx, 13.0, noise(1.3, 0.7, k => Math.sin(Math.PI * k) * 0.5, true), 0.35);                                // evaporation hiss

// ---------------- mix ----------------
const mix = new Float32Array(N);
for (let i = 0; i < N; i++) mix[i] = vChip[i] * 0.9 + vChip2[i] * 0.9 + vCubey[i] * 0.85 + fx[i] * 0.8 + mus[i] * 0.9;
let mx = 0; mix.forEach(v => mx = Math.max(mx, Math.abs(v))); const g = 0.95 / mx;
const b = Buffer.alloc(44 + N * 2);
b.write('RIFF', 0); b.writeUInt32LE(36 + N * 2, 4); b.write('WAVE', 8); b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(N * 2, 40);
for (let i = 0; i < N; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, mix[i] * g)) * 32767), 44 + i * 2);
fs.writeFileSync(__dirname + '/mix.wav', b);
// voice-only preview
const vb = Buffer.from(b); for (let i = 0; i < N; i++) vb.writeInt16LE(Math.round(Math.max(-1, Math.min(1, (vChip[i] + vChip2[i] + vCubey[i]) * 0.3)) * 32767), 44 + i * 2);
fs.writeFileSync(__dirname + '/voices.wav', vb);
console.log('ok peak', mx.toFixed(2));
