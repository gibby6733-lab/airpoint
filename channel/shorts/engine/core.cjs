// Last Shift Shorts engine: core drawing kit (1080x1920, 9:16).
const SK = '/root/.claude/skills/directing-stickman-videos';
const { createCanvas, GlobalFonts } = require(SK + '/node_modules/@napi-rs/canvas');
GlobalFonts.registerFromPath(SK + '/assets/fonts/ArchivoBlack.ttf', 'Archivo Black');
GlobalFonts.registerFromPath(SK + '/assets/fonts/Anton.ttf', 'Anton');

// LONGFORM=1 switches to 16:9 (1920x1080) for long videos; default is 9:16 Shorts.
const LF = process.env.LONGFORM === '1';
const W = LF ? 1920 : 1080, H = LF ? 1080 : 1920;
const canvas = createCanvas(W, H);
const g = canvas.getContext('2d');

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, t) => a + (b - a) * t;
function rng(seed) { let s = seed % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

// ---------- primitives ----------
function line(pts, col, w) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.stroke(); }
function rect(x, y, w, h, col) { g.fillStyle = col; g.fillRect(x, y, w, h); }
function circle(x, y, r, fill, stroke, sw) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = sw || 4; g.stroke(); } }
function ell(x, y, rx, ry, fill, rot = 0) { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); }
function vgrad(y0, y1, stops) { const gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; }
function rgrad(x, y, r0, r1, stops) { const gr = g.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; }
function glow(x, y, r, col, a = 0.5) { g.fillStyle = rgrad(x, y, 0, r, [[0, col.replace('A', a)], [1, col.replace('A', 0)]]); g.fillRect(x - r, y - r, r * 2, r * 2); }
const pol = (x, y, len, ang) => [x + Math.cos(ang) * len, y + Math.sin(ang) * len];

// ---------- skies / environment ----------
const STARS = (() => { const r = rng(5); return Array.from({ length: 220 }, () => [r() * W, r() * H * 0.55, 0.25 + r() * 0.7, r() * 6]); })();
function nightSky(T = 0, top = '#04050d', mid = '#141634', low = '#3a2340', horizon = 1000) {
  g.fillStyle = vgrad(0, horizon, [[0, top], [0.6, mid], [1, low]]); g.fillRect(-300, -300, W + 600, horizon + 300);
  STARS.forEach(([x, y, a, p]) => { if (y < horizon) { g.globalAlpha = a * (0.75 + 0.25 * Math.sin(T * 2 + p)); g.fillStyle = '#fff'; g.fillRect(x, y, 3, 3); } });
  g.globalAlpha = 1;
}
function moon(x, y, r = 70) { glow(x, y, r * 3.2, 'rgba(220,230,255,A)', 0.25); circle(x, y, r, '#e9ecf5'); circle(x + r * 0.35, y - r * 0.2, r * 0.18, '#d3d7e4'); circle(x - r * 0.3, y + r * 0.3, r * 0.12, '#d3d7e4'); }
function hills(y, col, amp = 40, seed = 1) { g.fillStyle = col; g.beginPath(); g.moveTo(-300, y + 200); for (let x = -300; x <= W + 300; x += 30) g.lineTo(x, y - Math.sin(x / 170 + seed) * amp - Math.sin(x / 61 + seed * 3) * amp * 0.3); g.lineTo(W + 300, H + 300); g.lineTo(-300, H + 300); g.fill(); }
function ground(y, c1, c2) { g.fillStyle = vgrad(y, H, [[0, c1], [1, c2]]); g.fillRect(-300, y, W + 600, H - y + 300); }
function room(wall = '#1a2030', floor = '#0e121b', floorY = 1250, wallTop = '#121726') {
  g.fillStyle = vgrad(0, floorY, [[0, wallTop], [1, wall]]); g.fillRect(-300, -300, W + 600, floorY + 300);
  g.fillStyle = vgrad(floorY, H, [[0, floor], [1, '#05070b']]); g.fillRect(-300, floorY, W + 600, H - floorY + 300);
  rect(-300, floorY - 8, W + 600, 10, 'rgba(0,0,0,0.35)');
}
function rain(T, a = 0.35, n = 160) { const r = rng(9); g.strokeStyle = `rgba(190,210,255,${a})`; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < n; i++) { const x = (r() * W * 1.4 + T * 300) % (W * 1.4) - W * 0.2, y = (r() * H + T * 2200 * (0.8 + r() * 0.4)) % H; g.moveTo(x, y); g.lineTo(x - 18, y + 70); } g.stroke(); }
function snow(T, a = 0.8, n = 140) { const r = rng(12); g.fillStyle = `rgba(255,255,255,${a})`; for (let i = 0; i < n; i++) { const sp = 60 + r() * 120, x = (r() * W + Math.sin(T + i) * 40) % W, y = (r() * H + T * sp) % H; g.beginPath(); g.arc(x, y, 3 + r() * 5, 0, 7); g.fill(); } }
function fog(y, a = 0.25) { g.fillStyle = vgrad(y - 200, y + 200, [[0, 'rgba(160,170,190,0)'], [0.5, `rgba(160,170,190,${a})`], [1, 'rgba(160,170,190,0)']]); g.fillRect(-300, y - 200, W + 600, 400); }
function water(y, T, top = '#0d2a3a', bot = '#030b12', shimmer = 'rgba(200,230,255,0.25)') {
  g.fillStyle = vgrad(y, H, [[0, top], [1, bot]]); g.fillRect(-300, y, W + 600, H - y + 300);
  g.strokeStyle = shimmer; g.lineWidth = 4;
  for (let i = 0; i < 18; i++) { const yy = y + 20 + i * i * 4; g.beginPath(); for (let x = -50; x < W + 50; x += 20) g.lineTo(x, yy + Math.sin(x / 40 + T * 2 + i) * (3 + i * 0.6)); g.stroke(); }
}

// ---------- characters ----------
// pose: angles in radians from +x axis (PI/2 = straight down). Each limb [upper, lower].
const P = Math.PI;
const POSES = {
  stand: () => ({ armL: [1.85, 1.75], armR: [1.3, 1.4], legL: [1.75, 1.65], legR: [1.4, 1.5] }),
  scared: () => ({ armL: [2.5, -1.9], armR: [0.65, -1.25], legL: [1.85, 1.6], legR: [1.3, 1.55] }),
  hide: () => ({ armL: [1.0, 2.6], armR: [2.1, 0.5], legL: [2.6, 1.0], legR: [0.55, 2.1], crouch: 1 }),
  point: () => ({ armL: [1.85, 1.75], armR: [-0.25, -0.15], legL: [1.75, 1.65], legR: [1.4, 1.5] }),
  reach: () => ({ armL: [-0.15, -0.05], armR: [0.05, 0.12], legL: [1.75, 1.65], legR: [1.4, 1.5] }),
  zombieL: () => ({ armL: [P + 0.12, P + 0.05], armR: [P - 0.1, P - 0.05], legL: [1.75, 1.65], legR: [1.4, 1.5] }),
  arms_up: () => ({ armL: [-2.5, -2.7], armR: [-0.65, -0.45], legL: [1.75, 1.65], legR: [1.4, 1.5] }),
  hold: () => ({ armL: [2.2, -0.2], armR: [0.9, 3.0], legL: [1.75, 1.65], legR: [1.4, 1.5] }),
  sit: () => ({ armL: [2.0, 0.6], armR: [1.15, 2.5], legL: [0.3, 1.6], legR: [0.15, 1.5], sit: 1 }),
  swim: (T) => ({ armL: [P + Math.sin(T * 6) * 0.9, P + Math.sin(T * 6) * 0.9], armR: [-Math.sin(T * 6) * 0.9, -Math.sin(T * 6) * 0.9], legL: [1.9, 2.0], legR: [1.25, 1.1] }),
  lie: () => ({ armL: [0.32, 0.12], armR: [-0.3, -0.1], legL: [0.06, 0.04], legR: [-0.06, -0.04], lie: 1 }),
};
function walkPose(T, speed = 1, zombie = false, dir = 1) {
  const s = Math.sin(T * 5 * speed), c = Math.cos(T * 5 * speed);
  const legs = { legL: [P / 2 + s * 0.42, P / 2 + s * 0.42 + Math.max(0, -c) * 0.5], legR: [P / 2 - s * 0.42, P / 2 - s * 0.42 + Math.max(0, c) * 0.5] };
  if (zombie) { const a = dir > 0 ? 0 : P; return { ...legs, armL: [a + 0.1 * dir + s * 0.05, a + 0.05], armR: [a - 0.05 * dir - s * 0.05, a - 0.1 * dir] }; }
  return { ...legs, armL: [P / 2 - s * 0.5, P / 2 - s * 0.5 - 0.4], armR: [P / 2 + s * 0.5, P / 2 + s * 0.5 - 0.4] };
}
function runPose(T, dir = 1) {
  const s = Math.sin(T * 9);
  const m = a => dir > 0 ? a : P - a;
  return { legL: [m(P / 2 - 0.2 + s * 0.7), m(P / 2 + 0.3 + s * 0.4)], legR: [m(P / 2 - 0.2 - s * 0.7), m(P / 2 + 0.3 - s * 0.4)], armL: [m(P / 2 + s * 0.8), m(P / 2 + s * 0.8 - 1.2)], armR: [m(P / 2 - s * 0.8), m(P / 2 - s * 0.8 - 1.2)] };
}
let NOW = 0; function setTime(t) { NOW = t; }
// STYLE.shadows: soft contact shadow under every character (scenes can turn it off per figure with o.shadow=false)
const STYLE = { shadows: true, ink: 7 };
const LOOK = { HERO: { head: '#ffffff', body: '#111111', glove: '#ffffff' }, ZOMBIE: { head: '#93a08d', body: '#2a2f2a', glove: '#7d8a77' } };

// fig({x,y,s, pose, kind:'hero'|'zombie'|'kid'|'adult', vest, hat, face, look, lean, flip, extra})
function fig(o) {
  const s = o.s || 1, x = o.x, y = o.y, isZ = o.kind === 'zombie';
  const pz = typeof o.pose === 'function' ? o.pose : null;
  const pose0 = { ...(pz ? pz() : (POSES[o.pose || 'stand'] || POSES.stand)(o.T || 0)), ...(o.poseOv || {}) };
  const tl = NOW + x * 0.0137 + y * 0.0071; const still = o.still;
  const wob = (a, k, f) => a ? [a[0] + (still ? 0 : Math.sin(tl * f) * k), a[1] + (still ? 0 : Math.sin(tl * f + 1.3) * k * 1.4)] : a;
  const isZ0 = o.kind === 'zombie';
  const pose = { ...pose0, armL: wob(pose0.armL, isZ0 ? 0.07 : 0.035, isZ0 ? 2.6 : 1.7), armR: wob(pose0.armR, isZ0 ? 0.07 : 0.035, isZ0 ? 2.3 : 1.9) };
  const look = isZ ? LOOK.ZOMBIE : LOOK.HERO;
  const head = o.headCol || look.head, body = o.bodyCol || look.body, glove = o.gloveCol || look.glove;
  const kid = o.kind === 'kid', sc = kid ? s * 0.68 : s;
  const L = 52 * sc, lw = (o.lw || 12) * sc, INK = STYLE.ink * sc;
  let hip, sh, hd;
  const lean = ((o.lean || 0) + (still || pose.lie ? 0 : (isZ ? Math.sin(tl * 1.3) * 7 : Math.sin(tl * 0.9) * 2))) * sc;
  const breath = still || pose.lie ? 0 : (1 + Math.sin(tl * 2.3)) * 2.6 * sc;
  if (pose.lie) { hip = [x, y - 20 * sc]; sh = [x - 120 * sc, y - 20 * sc]; hd = [x - 158 * sc, y - 26 * sc]; }
  else {
    const drop = pose.crouch ? 55 : pose.sit ? 48 : 0;
    hip = [x, y - (104 - drop) * sc]; sh = [x + lean, y - (176 - drop) * sc - breath]; hd = [x + lean * 1.25 + (still ? 0 : Math.sin(tl * 1.1) * 3 * sc), y - (218 - drop) * sc - breath * 1.3];
  }
  const limb = (from, a) => { const k = pol(from[0], from[1], L, a[0]); return [from, k, pol(k[0], k[1], L, a[1])]; };
  const legs = [limb(hip, pose.legL), limb(hip, pose.legR)];
  // shoulders sit on the edges of the vest/dress so arms hang beside the body, not across it
  const shW = pose.lie ? 0 : o.vest ? 21 * sc : o.dress ? 14 * sc : 0;
  const shL = [sh[0] - shW, sh[1] + (shW ? 3 * sc : 0)], shR = [sh[0] + shW, sh[1] + (shW ? 3 * sc : 0)];
  const arms = [limb(shL, pose.armL), limb(shR, pose.armR)];
  // an arm whose elbow swings across to the other side of the chest passes behind the body
  const behind = [shW && arms[0][1][0] > sh[0] + 4 * sc, shW && arms[1][1][0] < sh[0] - 4 * sc];
  const drawArm = p => { line(p, OUT, lw + STYLE.ink * sc); line(p, body, lw); circle(p[2][0], p[2][1], 12 * sc, glove, OUT, 4 * sc); };
  const OUT = '#0c0c0c';
  // squash & stretch around the feet (o.squash > 0 squashes, < 0 stretches)
  const sq = o.squash || 0; g.save(); if (sq) { g.translate(x, y); g.scale(1 + 0.14 * sq, 1 - 0.16 * sq); g.translate(-x, -y); }
  if (STYLE.shadows && o.shadow !== false && o.pose !== 'swim') { g.fillStyle = 'rgba(0,0,0,0.28)'; g.beginPath(); if (pose.lie) g.ellipse(x - 70 * sc, y + 4 * sc, 150 * sc, 14 * sc, 0, 0, 7); else g.ellipse(x + lean * 0.3, y + 4 * sc, (pose.crouch || pose.sit ? 78 : 62) * sc, 13 * sc, 0, 0, 7); g.fill(); }
  arms.forEach((p, i) => { if (behind[i]) drawArm(p); });
  legs.forEach(p => { line(p, OUT, lw + INK); line(p, body, lw); });
  // shoes: point outward from the hips
  if (!pose.lie) legs.forEach((p, i) => { const e = p[2], d = Math.sign(e[0] - hip[0]) || (i ? 1 : -1); g.fillStyle = o.shoes || (isZ ? '#3a3f36' : '#1e1e1e'); g.strokeStyle = OUT; g.lineWidth = 4 * sc; g.beginPath(); g.ellipse(e[0] + d * 9 * sc, e[1] + 2 * sc, 17 * sc, 8.5 * sc, 0, 0, 7); g.fill(); g.stroke(); });
  line([hip, sh], OUT, lw * 1.25 + INK); line([hip, sh], body, lw * 1.25);
  // neck: always joins the head to the body, whatever the lean/breath/lie offsets
  line([sh, hd], OUT, lw * 0.9 + INK); line([sh, hd], body, lw * 0.9);
  if (o.vest && !pose.lie) { // work vest
    g.fillStyle = o.vest; g.strokeStyle = OUT; g.lineWidth = 4 * sc;
    g.beginPath(); g.moveTo(sh[0] - 26 * sc, sh[1] - 4 * sc); g.lineTo(sh[0] + 26 * sc, sh[1] - 4 * sc); g.lineTo(hip[0] + 22 * sc, hip[1] + 6 * sc); g.lineTo(hip[0] - 22 * sc, hip[1] + 6 * sc); g.closePath(); g.fill(); g.stroke();
    if (o.stripe) { rect(sh[0] - 22 * sc, lerp(sh[1], hip[1], 0.55), 44 * sc, 7 * sc, o.stripe); }
    circle(sh[0] + 11 * sc, sh[1] + 20 * sc, 7 * sc, '#ff8a1f');
  }
  if (o.dress && !pose.lie) { g.fillStyle = o.dress; g.beginPath(); g.moveTo(sh[0] - 18 * sc, sh[1]); g.lineTo(sh[0] + 18 * sc, sh[1]); g.lineTo(hip[0] + 34 * sc, hip[1] + 26 * sc); g.lineTo(hip[0] - 34 * sc, hip[1] + 26 * sc); g.closePath(); g.fill(); }
  const of = o.outfit || {};
  if (of.apron && !pose.lie) { g.fillStyle = of.apron; g.strokeStyle = OUT; g.lineWidth = 3 * sc; g.beginPath(); g.roundRect(hip[0] - 24 * sc, lerp(sh[1], hip[1], 0.35), 48 * sc, (hip[1] - sh[1]) * 0.75, 8 * sc); g.fill(); g.stroke(); }
  if (of.tie && !pose.lie) { const ty = sh[1] + 4 * sc; g.fillStyle = of.tie; g.strokeStyle = OUT; g.lineWidth = 3 * sc; g.beginPath(); g.moveTo(sh[0] - 7 * sc, ty); g.lineTo(sh[0] + 7 * sc, ty); g.lineTo(sh[0] + 9 * sc, ty + 48 * sc); g.lineTo(sh[0], ty + 60 * sc); g.lineTo(sh[0] - 9 * sc, ty + 48 * sc); g.closePath(); g.fill(); g.stroke(); }
  if (of.buttons && !pose.lie) for (let i = 0; i < 3; i++) circle(lerp(sh[0], hip[0], 0.25 + i * 0.25), lerp(sh[1], hip[1], 0.25 + i * 0.25), 4 * sc, '#f2e6c8', OUT, 1.5 * sc);
  if (o.held) o.held(arms[1][2], sc);
  arms.forEach((p, i) => { if (!behind[i]) drawArm(p); });
  // head
  const hr = 40 * sc;
  if (o.hair) o.hair(hd[0], hd[1], hr, sc);
  if (of.hood) { g.fillStyle = of.hood; g.strokeStyle = OUT; g.lineWidth = 5 * sc; g.beginPath(); g.ellipse(hd[0], hd[1] + 6 * sc, hr * 1.22, hr * 1.25, 0, 0, 7); g.fill(); g.stroke(); }
  g.fillStyle = head; g.strokeStyle = OUT; g.lineWidth = 6 * sc; g.beginPath(); g.moveTo(hd[0], hd[1] - hr * 1.02); g.bezierCurveTo(hd[0] + hr * 1.32, hd[1] - hr * 1.02, hd[0] + hr * 1.42, hd[1] + hr * 1.08, hd[0], hd[1] + hr * 1.08); g.bezierCurveTo(hd[0] - hr * 1.42, hd[1] + hr * 1.08, hd[0] - hr * 1.32, hd[1] - hr * 1.02, hd[0], hd[1] - hr * 1.02); g.closePath(); g.fill(); g.stroke();
  if (isZ) { circle(hd[0] + 14 * sc, hd[1] + 14 * sc, 6 * sc, 'rgba(90,40,40,0.5)'); }
  if (o.headlamp) {
    const bw = Math.sqrt(hr * hr - (31 * sc) * (31 * sc)); rect(hd[0] - bw - 2 * sc, hd[1] - 36 * sc, bw * 2 + 4 * sc, 9 * sc, '#1b1b1b');
    circle(hd[0] + (o.faceDir || 0) * 8 * sc, hd[1] - 33 * sc, 9 * sc, o.lampOn ? '#fff3a8' : '#5a5a5a', OUT, 3 * sc);
    if (o.lampOn) glow(hd[0], hd[1] - 33 * sc, 90 * sc, 'rgba(255,240,170,A)', 0.55);
  }
  if (o.cap) { g.fillStyle = o.cap; g.beginPath(); g.arc(hd[0], hd[1] - 20 * sc, hr + 2 * sc, P + 0.12, -0.12); g.closePath(); g.fill(); rect(hd[0] + (o.faceDir || 1) * 10 * sc - 4 * sc, hd[1] - 27 * sc, (o.faceDir || 1) * 50 * sc, 8 * sc, o.cap); }
  face(hd[0], hd[1], sc, o);
  if (of.glasses) { const lk = o.look || [0, 0]; const gx = hd[0] + lk[0] * 7 * sc, gy = hd[1] + lk[1] * 6 * sc; g.strokeStyle = OUT; g.lineWidth = 3 * sc; g.beginPath(); g.arc(gx - 13 * sc, gy, 11 * sc, 0, 7); g.moveTo(gx + 24 * sc, gy); g.arc(gx + 13 * sc, gy, 11 * sc, 0, 7); g.moveTo(gx - 2 * sc, gy); g.lineTo(gx + 2 * sc, gy); g.stroke(); }
  if (o.extra) o.extra(hd, sh, hip, arms, sc);
  g.restore();
  return { hd, sh, hip, arms, legs };
}
function face(hx, hy, s, o) {
  const f0 = o.face || (o.kind === 'zombie' ? 'zombie' : 'neutral'), lk = o.look || [0, 0];
  const t = NOW + Math.abs(hx) * 0.0031;
  // fear makes the whole face tremble
  const shake = (f0 === 'scared' || f0 === 'shock' || f0 === 'terrified') && !o.still ? 1 : 0;
  const jx = shake * Math.sin(t * 47) * 1.6 * s, jy = shake * Math.cos(t * 53) * 1.2 * s;
  // eyes dart around when scared; idle eyes drift occasionally
  const dart = shake ? Math.sin(t * 3.1) * 0.7 + Math.sin(t * 7.3) * 0.3 : (Math.floor(t / 2.3) % 3 === 1 ? 0.5 : 0) * Math.sign(Math.sin(t));
  const fx = hx + lk[0] * 7 * s + jx, fy = hy + lk[1] * 6 * s + jy;
  const K = '#0c0c0c';
  g.fillStyle = K; g.strokeStyle = K; g.lineCap = 'round'; g.lineJoin = 'round';
  if (f0 === 'none') return;
  const brow = (lIn, lOut, rIn, rOut, w = 4) => { g.lineWidth = w * s; g.beginPath(); g.moveTo(fx - 24 * s, fy + lOut * s); g.lineTo(fx - 6 * s, fy + lIn * s); g.moveTo(fx + 24 * s, fy + rOut * s); g.lineTo(fx + 6 * s, fy + rIn * s); g.stroke(); };
  if (f0 === 'zombie' || f0 === 'smile_z') {
    // sunken sockets, pulsing glowing pupils, jaw that slowly works open and shut
    const pulse = 0.65 + 0.35 * Math.sin(t * 4.2);
    const lid = 0.75 + 0.25 * Math.sin(t * 0.9);
    ell(fx - 13 * s, fy - 2 * s, 8.5 * s, 10.5 * s * lid, K); ell(fx + 13 * s, fy - 2 * s, 8.5 * s, 10.5 * s * lid, K);
    const gc = o.eyeGlow || '#cfd8c8';
    g.globalAlpha = pulse; circle(fx - 13 * s + lk[0] * 2 * s, fy - 3 * s, 2.6 * s, gc); circle(fx + 13 * s + lk[0] * 2 * s, fy - 3 * s, 2.6 * s, gc); g.globalAlpha = 1;
    if (o.eyeGlow) { glow(fx - 13 * s, fy - 3 * s, 16 * s, 'rgba(255,60,60,A)', 0.45 * pulse); glow(fx + 13 * s, fy - 3 * s, 16 * s, 'rgba(255,60,60,A)', 0.45 * pulse); }
    if (f0 === 'smile_z') { g.lineWidth = 4 * s; g.beginPath(); g.arc(fx, fy + 10 * s, 16 * s, 0.25, P - 0.25); g.stroke(); for (let i = -2; i <= 2; i++) { g.lineWidth = 2 * s; g.beginPath(); g.moveTo(fx + i * 6 * s, fy + 22 * s); g.lineTo(fx + i * 6 * s, fy + 27 * s); g.stroke(); } return; }
    const jaw = 0.35 + 0.65 * Math.max(0, Math.sin(t * 1.7));
    ell(fx, fy + 21 * s, 9 * s, (3 + 7 * jaw) * s, K);
    g.lineWidth = 1.5 * s; g.strokeStyle = '#cfd8c8'; g.beginPath(); g.moveTo(fx - 5 * s, fy + 17 * s); g.lineTo(fx - 5 * s, fy + 19 * s); g.moveTo(fx + 4 * s, fy + 17 * s); g.lineTo(fx + 4 * s, fy + 19 * s); g.stroke(); g.strokeStyle = K;
    return;
  }
  const f = f0;
  const blink = !o.still && !shake && ((NOW + Math.abs(hx) * 0.0021) % 3.7) < 0.12;
  const big = f === 'scared' || f === 'shock' || f === 'terrified';
  if (blink) { g.lineWidth = 4 * s; g.beginPath(); g.moveTo(fx - 19 * s, fy); g.lineTo(fx - 7 * s, fy); g.moveTo(fx + 7 * s, fy); g.lineTo(fx + 19 * s, fy); g.stroke(); }
  else if (big) {
    // wide white eyes with small darting pupils
    const ew = (f === 'terrified' ? 10 : 9) * s, eh = (f === 'terrified' ? 13 : 12) * s;
    [-1, 1].forEach(sd => { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(fx + sd * 13 * s, fy, ew, eh, 0, 0, 7); g.fill(); g.lineWidth = 2.6 * s; g.strokeStyle = K; g.stroke();
      circle(fx + sd * 13 * s + (lk[0] * 3 + dart * 3.5) * s, fy + lk[1] * 3 * s, (f === 'terrified' ? 2.6 : 3.6) * s, K); });
  } else if (f === 'happy' || f === 'relief' || f === 'sweatsmile' || f === 'evilsmile') {
    g.lineWidth = 4 * s; g.beginPath(); g.arc(fx - 13 * s, fy + 3 * s, 6 * s, P + 0.3, -0.3); g.arc(fx + 13 * s, fy + 3 * s, 6 * s, P + 0.3, -0.3); g.stroke();
  } else if (f === 'eyeroll' || f === 'fakesmile') {
    // white eyes; eye-roll pupils sit at the very top, fake-smile pupils are tiny and staring
    [-1, 1].forEach(sd => { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(fx + sd * 13 * s, fy, 9 * s, 11 * s, 0, 0, 7); g.fill(); g.lineWidth = 2.6 * s; g.strokeStyle = K; g.stroke();
      if (f === 'eyeroll') circle(fx + sd * 13 * s + 2 * s, fy - 7 * s, 3.4 * s, K); else circle(fx + sd * 13 * s, fy, 2.2 * s, K); });
  } else if (f === 'smug') {
    // half-closed eyes: pupils under heavy lids
    [-1, 1].forEach(sd => { ell(fx + sd * 13 * s, fy + 2 * s, 6 * s, 5 * s, K); g.lineWidth = 3.5 * s; g.beginPath(); g.moveTo(fx + sd * 13 * s - 9 * s, fy - 2 * s); g.lineTo(fx + sd * 13 * s + 9 * s, fy - 2 * s); g.stroke(); });
  } else {
    const ox = dart * 2.5 * s;
    ell(fx - 13 * s + ox, fy, 5.5 * s, 8 * s, K); ell(fx + 13 * s + ox, fy, 5.5 * s, 8 * s, K);
    circle(fx - 11.5 * s + ox, fy - 3 * s, 1.6 * s, '#ffffff'); circle(fx + 14.5 * s + ox, fy - 3 * s, 1.6 * s, '#ffffff');
  }
  g.fillStyle = K; g.strokeStyle = K;
  const breathe = Math.max(0, Math.sin(t * 6));
  if (f === 'scared') { brow(-20, -14, -20, -14); g.lineWidth = 3 * s; g.beginPath(); for (let i = 0; i <= 6; i++) g.lineTo(fx - 9 * s + i * 3 * s, fy + 23 * s + (i % 2 ? -2 : 2) * s); g.stroke(); }
  else if (f === 'shock') { brow(-18, -21, -18, -21); ell(fx, fy + 24 * s, 8 * s, (10 + 3 * breathe) * s, K); }
  else if (f === 'terrified') { brow(-20, -15, -20, -15, 4.5); ell(fx, fy + 25 * s, 10 * s, (13 + 4 * breathe) * s, K); ell(fx, fy + 30 * s, 6 * s, 4 * s, '#c0392b'); }
  else if (f === 'determined' || f === 'angry') { brow(-10, -18, -10, -18, f === 'angry' ? 5 : 4); g.lineWidth = 3.5 * s; g.beginPath(); if (f === 'angry') g.arc(fx, fy + 28 * s, 9 * s, P + 0.5, -0.5); else { g.moveTo(fx - 8 * s, fy + 21 * s); g.lineTo(fx + 8 * s, fy + 21 * s); } g.stroke(); }
  else if (f === 'happy') { brow(-15, -13, -15, -13, 3); g.lineWidth = 3.5 * s; g.beginPath(); g.arc(fx, fy + 12 * s, 11 * s, 0.3, P - 0.3); g.stroke(); }
  else if (f === 'relief') { brow(-13, -16, -13, -16, 3); g.lineWidth = 3.5 * s; g.beginPath(); g.arc(fx, fy + 14 * s, 8 * s, 0.4, P - 0.4); g.stroke(); }
  else if (f === 'sad') { brow(-16, -10, -16, -10, 3.5); g.lineWidth = 3.5 * s; g.beginPath(); g.arc(fx, fy + 28 * s, 10 * s, P + 0.4, -0.4); g.stroke(); if (!o.still) { const k = (t * 0.6) % 1; ell(fx + 14 * s, fy + 10 * s + k * 26 * s, 3 * s, 4.5 * s, `rgba(120,190,255,${1 - k})`); } }
  else if (f === 'eyeroll') { brow(-19, -19, -19, -19, 3); g.lineWidth = 3.5 * s; g.beginPath(); g.moveTo(fx - 2 * s, fy + 22 * s); g.lineTo(fx + 12 * s, fy + 20 * s); g.stroke(); }
  else if (f === 'smug') { brow(-12, -12, -19, -16, 3.5); g.lineWidth = 3.5 * s; g.beginPath(); g.moveTo(fx - 10 * s, fy + 21 * s); g.quadraticCurveTo(fx + 2 * s, fy + 24 * s, fx + 13 * s, fy + 14 * s); g.stroke(); }
  else if (f === 'fakesmile' || f === 'evilsmile') {
    if (f === 'fakesmile') brow(-19, -17, -19, -17, 3); else brow(-12, -12, -21, -15, 3.5);
    const mw = f === 'evilsmile' ? 19 : 15, mh = f === 'evilsmile' ? 9 : 12;
    g.fillStyle = '#ffffff'; g.strokeStyle = K; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(fx - mw * s, fy + 16 * s); g.quadraticCurveTo(fx, fy + (16 + mh * 2) * s, fx + mw * s, fy + 16 * s); g.closePath(); g.fill(); g.stroke();
    g.lineWidth = 1.6 * s; g.beginPath(); for (let i = -2; i <= 2; i++) { g.moveTo(fx + i * mw / 3 * s, fy + 16 * s); g.lineTo(fx + i * mw / 3 * s, fy + (16 + mh * 0.8) * s); } g.moveTo(fx - mw * 0.8 * s, fy + 20 * s); g.lineTo(fx + mw * 0.8 * s, fy + 20 * s); g.stroke();
  }
  else if (f === 'sweatsmile') { brow(-14, -20, -14, -20, 3); g.lineWidth = 3.5 * s; g.beginPath(); for (let i = 0; i <= 8; i++) { const xx = fx - 12 * s + i * 3 * s; g.lineTo(xx, fy + 18 * s + Math.sin(i * 1.3) * 1.5 * s + Math.sin((i / 8) * P) * 5 * s); } g.stroke(); const k = (t * 0.35) % 1; ell(hx + 33 * s, hy - 18 * s + k * 14 * s, 5 * s, 8 * s, `rgba(150,210,255,${0.95 - k * 0.4})`); }
  else { brow(-14, -14, -14, -14, 3); g.lineWidth = 3.5 * s; g.beginPath(); g.moveTo(fx - 7 * s, fy + 21 * s); g.lineTo(fx + 7 * s, fy + 21 * s); g.stroke(); }
  // talking: lip shapes from the letters being spoken (o.talk = 'A'|'E'|'O'|'M'|'F'|'rest'), or a simple flap when true
  if (o.talk && !o.still) {
    const v = typeof o.talk === 'string' ? o.talk : (Math.abs(Math.sin(t * 15)) > 0.5 ? 'A' : 'E');
    const my = fy + 22 * s; ell(fx, my, 18 * s, 11 * s, o.headCol || '#ffffff'); g.fillStyle = K; g.strokeStyle = K;
    if (v === 'A') { ell(fx, my + 1 * s, 10 * s, 11 * s, K); ell(fx, my + 7 * s, 6 * s, 3 * s, '#c0392b'); }
    else if (v === 'E') { ell(fx, my, 13 * s, 5.5 * s, K); rect(fx - 9 * s, my - 5 * s, 18 * s, 3 * s, '#ffffff'); }
    else if (v === 'O') { ell(fx, my, 7 * s, 8.5 * s, K); ell(fx, my + 3 * s, 3.5 * s, 2 * s, '#c0392b'); }
    else if (v === 'M') { g.lineWidth = 4 * s; g.beginPath(); g.moveTo(fx - 9 * s, my); g.lineTo(fx + 9 * s, my); g.stroke(); }
    else if (v === 'F') { ell(fx, my + 1 * s, 10 * s, 5 * s, K); rect(fx - 7 * s, my - 4 * s, 14 * s, 4 * s, '#ffffff'); }
    else { ell(fx, my, 7 * s, 3.5 * s, K); }
  }
  // sweat drops slide down a frightened face
  if (shake) { for (let i = 0; i < 2; i++) { const k = (t * 0.7 + i * 0.5) % 1; ell(hx + (i ? -30 : 31) * s, hy - 22 * s + k * 34 * s, 3.6 * s, 5.4 * s, `rgba(150,210,255,${0.9 * (1 - k)})`); } }
}
// crowd of zombies walking toward a vanishing point or across
function crowd(T, opt = {}) {
  const n = opt.n || 24, r = rng(opt.seed || 3), y0 = opt.y0 || 1150, y1 = opt.y1 || 1900, xc = opt.xc || W / 2, spread = opt.spread || 900, sMin = opt.sMin || 0.25, sMax = opt.sMax || 1.3;
  const list = Array.from({ length: n }, (_, i) => ({ k: r(), x: (r() - 0.5) * spread, ph: r() * 9, dx: (r() - 0.5) * 30 })).map(m => ({ ...m, k: (m.k + T * (opt.adv || 0.03)) % 1 })).sort((a, b) => a.k - b.k);
  for (const m of list) {
    const k = m.k, y = lerp(y0, y1, k), s = lerp(sMin, sMax, k);
    const xx = xc + m.x * lerp(0.25, 1, k) + Math.sin(T + m.ph) * m.dx;
    const sh = Math.round(lerp(60, 150, k));
    fig({ x: xx, y, s, kind: 'zombie', pose: () => walkPose(T + m.ph, 0.6, true, opt.dir || -1), headCol: `rgb(${sh + 18},${sh + 30},${sh + 14})`, bodyCol: `rgb(${sh - 35},${sh - 28},${sh - 35})`, gloveCol: `rgb(${sh},${sh + 10},${sh - 4})`, look: [0, 0], lean: -6 });
  }
}

// ---------- effects ----------
function vignette(a = 0.7, r0 = 420) { g.fillStyle = rgrad(W / 2, H / 2, r0, 1250, [[0, 'rgba(0,0,0,0)'], [1, `rgba(0,0,0,${a})`]]); g.fillRect(0, 0, W, H); }
function grain(a = 0.035) { g.fillStyle = `rgba(255,255,255,${a})`; for (let i = 0; i < 500; i++) g.fillRect(Math.random() * W, Math.random() * H, 3, 3); g.fillStyle = `rgba(0,0,0,${a * 1.5})`; for (let i = 0; i < 500; i++) g.fillRect(Math.random() * W, Math.random() * H, 3, 3); }
function flash(a, col = '255,255,255') { if (a > 0) { g.fillStyle = `rgba(${col},${a})`; g.fillRect(0, 0, W, H); } }
function tint(col) { g.fillStyle = col; g.fillRect(0, 0, W, H); }
function flashlight(x, y, ang, len = 900, spread = 0.35, a = 0.35) {
  g.save(); g.globalCompositeOperation = 'lighter';
  const gr = g.createRadialGradient(x, y, 10, x, y, len); gr.addColorStop(0, `rgba(255,245,200,${a})`); gr.addColorStop(1, 'rgba(255,245,200,0)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(x, y); g.arc(x, y, len, ang - spread, ang + spread); g.closePath(); g.fill(); g.restore();
}

function dust(T, a = 0.22, n = 46) { const r = rng(77); g.fillStyle = '#fff'; for (let i = 0; i < n; i++) { const sp = 18 + r() * 40, x = (r() * W + Math.sin(T * 0.4 + i) * 30) % W, y = H - ((r() * H + T * sp) % H); g.globalAlpha = a * (0.4 + 0.6 * Math.abs(Math.sin(T * 0.8 + i))); g.beginPath(); g.arc(x, y, 2 + r() * 3.5, 0, 7); g.fill(); } g.globalAlpha = 1; }

// ---------- text ----------
function textBox(txt, x, y, size, fill = '#fff', stroke = '#000', sw = 0, font = 'Archivo Black', align = 'center', maxW = 960) {
  g.font = `${size}px "${font}"`; g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round';
  // wrap
  const words = txt.split(' '); const lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur);
  const lh = size * 1.12; const top = y - (lines.length - 1) * lh / 2;
  lines.forEach((l, i) => { if (sw) { g.strokeStyle = stroke; g.lineWidth = sw; g.strokeText(l, x, top + i * lh); } g.fillStyle = fill; g.fillText(l, x, top + i * lh); });
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  return lines.length * lh;
}

// lip shape for the word being spoken at time T (uses the renderer's word timings)
function viseme(ctx, T) {
  if (!ctx || !ctx.WORDS) return 'A';
  const w = ctx.WORDS.find(x => T >= x.start && T < x.end); if (!w) return 'rest';
  const word = w.w.toLowerCase().replace(/[^a-z']/g, ''); if (!word) return 'rest';
  const ch = word[Math.min(word.length - 1, Math.floor((T - w.start) / Math.max(0.01, w.end - w.start) * word.length))];
  return 'ai'.includes(ch) ? 'A' : 'ey'.includes(ch) ? 'E' : 'ouw'.includes(ch) ? 'O' : 'mbp'.includes(ch) ? 'M' : 'fv'.includes(ch) ? 'F' : 'E';
}
module.exports = { viseme, STYLE, setTime, dust, W, H, canvas, g, clamp, ease, lerp, rng, line, rect, circle, ell, vgrad, rgrad, glow, pol, nightSky, moon, hills, ground, room, rain, snow, fog, water, P, POSES, walkPose, runPose, fig, face, crowd, vignette, grain, flash, tint, flashlight, textBox };
