// Hockey arcade layer for the "worst team in America" engine (loaded after core.js).
// Wide scrolling pond rink + camera, depth-sorted skaters with a real skating cycle, skates, two-handed sticks,
// goalies, puck, ice particles, shadows. Everything is a pure function of time t (frames render independently).
// Tunables live in HK so later days can adjust them without touching the drawing code.
const PAL = { ink: '#14233C', ink2: '#233956', ice: '#B9E4F7', iceHi: '#E4F8FF', iceSh: '#83BEDD', snow: '#FFFFFF', yellow: '#FFD338',
  blue: '#2785F5', purple: '#8650E8', red: '#FF414D', green: '#42D977', pine: '#25865B', black: '#202633', silver: '#C8D5E2', wood: '#A65D32' };
const HK = {
  ICE_TOP: 830,        // screen y of the far edge of the ice
  RINK_HALF: 1150,     // world half-width of the pond (wider than the screen: the camera scrolls)
  DEPTH: 880,          // world depth of the ice (far edge 0 -> near edge DEPTH)
  NET_X: 960,          // goals ~12% in from the ends, ice behind them
  CENTER_Y: 430,       // depth of centre ice / faceoff dot
  Z_GAME: .78,         // default gameplay zoom (~12% further out than the old framing)
  Z_WIDE: .5,         // rink reveal / backdrop zoom (whole pond)
  PERSON_GAP: 1.5,     // preferred centre-to-centre spacing in character widths
  BODY_W: 96,          // world width of one skater (for spacing)
  OUTLINE: 5,
};
const CAM = { x: 0, z: HK.Z_GAME, sx: 0, sy: 0 };
function camSet(x, z) { CAM.z = z; const half = 540 / z; CAM.x = clamp(x, -HK.RINK_HALF - 80 + half, HK.RINK_HALF + 80 - half); if (half > HK.RINK_HALF + 80) CAM.x = 0; }
// stateless smoothing: average the target over the last ~0.4 s
function camFollow(fn, t, z) { let s = 0, n = 9; for (let i = 0; i < n; i++) s += fn(Math.max(0, t - i * .05)); camSet(s / n, z); }
function camShake(t0, t, amp = 14, dur = .35) { const k = seg(t, t0, t0 + dur); if (k <= 0 || k >= 1) return; const a = amp * (1 - k); CAM.sx = Math.sin(t * 90) * a; CAM.sy = Math.cos(t * 70) * a * .6; }
function worldBegin() { ctx.save(); ctx.translate(540 + CAM.sx, HK.ICE_TOP + CAM.sy); ctx.scale(CAM.z, CAM.z); ctx.translate(-CAM.x, 0); }
function worldEnd() { ctx.restore(); }
const toScreen = (x, y) => [(x - CAM.x) * CAM.z + 540 + CAM.sx, HK.ICE_TOP + y * CAM.z + CAM.sy];

// ------------------------------------------------------------- paths (scripted movement)
// keys: [[time, x, y, ease?], ...]  ease: 'in' (accelerate) | 'out' (decelerate) | 'lin' | default ease-in-out  -> {x, y, vx, vy, dist}
function kpath(keys, t) {
  const at = tt => { if (tt <= keys[0][0]) return [keys[0][1], keys[0][2]]; for (let i = 1; i < keys.length; i++) if (tt <= keys[i][0]) { const a = keys[i - 1], b = keys[i], q = (tt - a[0]) / (b[0] - a[0]), k = b[3] === 'in' ? q * q : b[3] === 'out' ? 1 - (1 - q) * (1 - q) : b[3] === 'lin' ? q : eInOut(q); return [lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; } const l = keys[keys.length - 1]; return [l[1], l[2]]; };
  const [x, y] = at(t), [x2, y2] = at(t + .02);
  let d = 0, prev = at(keys[0][0]); const steps = 40, t0 = keys[0][0];
  for (let i = 1; i <= steps; i++) { const q = at(lerp(t0, Math.max(t0, t), i / steps)); d += Math.hypot(q[0] - prev[0], q[1] - prev[1]); prev = q; }
  return { x, y, vx: (x2 - x) / .02, vy: (y2 - y) / .02, dist: d, at };
}
const STRIDE = 150; // world units per full skating cycle (animation speed follows real velocity)

// ------------------------------------------------------------- spacing + depth sort
// soft separation: actors {x, y, w, pin, contact}. Stateless (runs every frame on the scripted positions).
function separate(list, gap = HK.PERSON_GAP) {
  for (let it = 0; it < 4; it++) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j]; if (a.contact && b.contact) continue;
    const want = gap * (a.w + b.w) / 2, dx = b.x - a.x, dy = (b.y - a.y) * 1.6, d = Math.hypot(dx, dy) || .01;
    if (d >= want) continue; const push = (want - d) * .5, ux = dx / d, uy = dy / d / 1.6;
    const wa = a.pin ? 0 : b.pin ? 1 : .5, wb = 1 - wa;
    a.x -= ux * push * wa; a.y -= uy * push * wa; b.x += ux * push * wb; b.y += uy * push * wb;
    for (const q of [a, b]) q.y = clamp(q.y, 40, HK.DEPTH - 30);
  }
  return list;
}
const DL = []; // depth-sorted draw list: push(y, fn) then flush()
const dl = (y, fn) => DL.push([y, fn]);
function dlFlush() { DL.sort((a, b) => a[0] - b[0]); for (const [, f] of DL) { ctx.save(); f(); ctx.restore(); } DL.length = 0; }

// ------------------------------------------------------------- drawing helpers
function oline(w = HK.OUTLINE, c = PAL.ink) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; }
function limb(x1, y1, x2, y2, w, col) { ctx.lineCap = 'round'; ctx.strokeStyle = PAL.ink; ctx.lineWidth = w + HK.OUTLINE * 2; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
function ik(hx, hy, fx, fy, l1, l2, bendDir = 1) { // two-bone IK, returns knee/elbow
  const dx = fx - hx, dy = fy - hy, d = Math.min(Math.hypot(dx, dy), l1 + l2 - .01), a = Math.atan2(dy, dx);
  const c = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)); const k = a - c * bendDir; return [hx + Math.cos(k) * l1, hy + Math.sin(k) * l1];
}
const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; r = clamp(Math.round(r * f), 0, 255); g = clamp(Math.round(g * f), 0, 255); b = clamp(Math.round(b * f), 0, 255); return `rgb(${r},${g},${b})`; };
function shadowBlob(x, y, w, a = .28) { ctx.fillStyle = `rgba(60,110,150,${a})`; ctx.beginPath(); ctx.ellipse(x, y, w, w * .2, 0, 0, 7); ctx.fill(); }

// skate: boot + white holder + silver blade. (x,y) = blade contact point, a = rotation, side = foreshorten (stops)
function skate(x, y, a = 0, side = 1, col = PAL.black) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(side, 1);
  ctx.fillStyle = 'rgba(40,90,130,.35)'; ctx.beginPath(); ctx.ellipse(6, 3, 26, 4, 0, 0, 7); ctx.fill();
  oline(4); ctx.fillStyle = PAL.silver; rr(-16, -5, 46, 6, 3); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; rr(-12, -12, 38, 8, 3); ctx.fill(); ctx.stroke();
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-14, -12); ctx.lineTo(-14, -40); ctx.quadraticCurveTo(-4, -46, 6, -40); ctx.lineTo(10, -26); ctx.quadraticCurveTo(30, -24, 30, -12); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#d6dde6'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-2, -36); ctx.lineTo(8, -30); ctx.moveTo(0, -30); ctx.lineTo(10, -24); ctx.stroke();
  ctx.restore();
}
function hpuck(x, y, o = {}) { // world puck. o.air height, o.trail [dx,dy]
  const air = o.air || 0;
  ctx.fillStyle = `rgba(40,90,130,${.35 - Math.min(.2, air / 400)})`; ctx.beginPath(); ctx.ellipse(x, y + 4, 24 - Math.min(10, air / 20), 6, 0, 0, 7); ctx.fill();
  if (o.trail) { const [tx, ty] = o.trail; const g = ctx.createLinearGradient(x, y - air, x - tx, y - air - ty); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = g; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y - air - 4); ctx.lineTo(x - tx, y - air - 4 - ty); ctx.stroke(); }
  ctx.save(); ctx.translate(x, y - air); if (o.spin) ctx.rotate(o.spin);
  oline(4, '#4a5568'); ctx.fillStyle = '#0d0f14'; ctx.beginPath(); ctx.ellipse(0, 0, 25, 10, 0, 0, Math.PI); ctx.lineTo(-25, -9); ctx.ellipse(0, -9, 25, 10, 0, Math.PI, 0, true); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2a2f3a'; ctx.beginPath(); ctx.ellipse(0, -9, 25, 10, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(-8, -12, 9, 3, 0, 0, 7); ctx.fill();
  ctx.restore();
}

// ------------------------------------------------------------- faces
function face(hx, hy, r, o, t) {
  const f = o.face || 'happy', seed = (o.num || 3) * .37;
  const blink = ((t * .7 + seed) % 3.1) < .1 && f !== 'dizzy' && f !== 'ko';
  const ex = r * .42, ey = hy - r * .08, er = f === 'scared' ? r * .3 : r * .25;
  if (f === 'dizzy' || f === 'ko') { ctx.strokeStyle = PAL.ink; ctx.lineWidth = 5; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(hx + s * ex - 9, ey - 9); ctx.lineTo(hx + s * ex + 9, ey + 9); ctx.moveTo(hx + s * ex + 9, ey - 9); ctx.lineTo(hx + s * ex - 9, ey + 9); ctx.stroke(); } }
  else if (blink || f === 'sad' || f === 'sleepy') { ctx.strokeStyle = PAL.ink; ctx.lineWidth = 5; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(hx + s * ex - er, ey); ctx.lineTo(hx + s * ex + er, ey); ctx.stroke(); } }
  else { ctx.fillStyle = '#fff'; oline(3); for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(hx + s * ex, ey, er, 0, 7); ctx.fill(); ctx.stroke(); }
    const look = o.look ?? 1; ctx.fillStyle = PAL.ink; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(hx + s * ex + look * er * .35, ey + 1, er * (f === 'scared' ? .38 : .5), 0, 7); ctx.fill(); } }
  // eyebrows
  const bw = r * .3, by = ey - er - 7; ctx.strokeStyle = o.brows || PAL.ink; ctx.lineWidth = o.bigBrows ? 9 : 5;
  const tilt = f === 'angry' ? .35 : f === 'scared' || f === 'nervous' || f === 'sad' ? -.3 : Math.sin(t * 2 + seed) * .05;
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(hx + s * ex - bw * Math.cos(tilt) * s, by - bw * Math.sin(tilt) * s * -1 * s); ctx.lineTo(hx + s * ex + bw * s, by + (f === 'angry' ? 6 : f === 'scared' ? -8 : 0)); ctx.stroke(); }
  // mouth
  const my = hy + r * .42; ctx.strokeStyle = PAL.ink; ctx.lineWidth = 5; ctx.beginPath();
  if (f === 'scared' || f === 'ko') { ctx.fillStyle = '#5a1a1a'; ctx.ellipse(hx, my, r * .17, r * .22, 0, 0, 7); ctx.fill(); }
  else if (f === 'sad' || f === 'nervous') { ctx.arc(hx, my + r * .2, r * .2, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); }
  else if (f === 'angry') { ctx.moveTo(hx - r * .2, my); ctx.lineTo(hx + r * .2, my - 3); ctx.stroke(); }
  else if (f === 'yell' || f === 'cheer') { ctx.fillStyle = '#5a1a1a'; ctx.arc(hx, my - 4, r * .24, 0, Math.PI); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(hx - r * .16, my - 4, r * .32, 6); }
  else { ctx.arc(hx, my - r * .12, r * .22, .25, Math.PI - .25); ctx.stroke(); }
  if (f === 'nervous' || o.sweat) { ctx.fillStyle = '#9fe0ff'; ctx.beginPath(); ctx.arc(hx + r * .9, hy - r * .4, 7, 0, 7); ctx.fill(); }
  if (o.mustache) { ctx.fillStyle = o.mustache; ctx.beginPath(); ctx.ellipse(hx - 11, my - 8, 14, 6, .2, 0, 7); ctx.ellipse(hx + 11, my - 8, 14, 6, -.2, 0, 7); ctx.fill(); }
}
function dizzyStars(x, y, t, r = 50) { for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1; txt('★', x + Math.cos(a) * r, y + Math.sin(a) * r * .35, 30, PAL.yellow, { stroke: 4 }); } }

// ------------------------------------------------------------- skater
// o: {x, y, dir(1 right/-1 left), dist (world units skated, drives the stride), state, t,
//     jersey, trim, pants, num, skin, hair, helmet (color or false), cage, face, look, stick:false|true, pose,
//     wide, tall, rot (fall rotation), air, lefty, handle (stickhandling 0-1)}
// states: idle | skate | sprint | glide | stop | celebrate | fall | down | faceoff
function skater(o) {
  const t = o.t || 0, st = o.state || 'idle', dir = o.dir || 1, wide = o.wide || 1, tall = o.tall || 1;
  const persp = .9 + .1 * clamp((o.y || 300) / HK.DEPTH); // tiny depth scaling (elevated arcade view)
  const s = (o.s || 1) * persp;
  ctx.save(); ctx.translate(o.x, o.y);
  // shadow stays on the ice even when airborne / tumbling
  shadowBlob(0, 2, 62 * wide * s * (1 - Math.min(.5, (o.air || 0) / 300)), .28 - Math.min(.15, (o.air || 0) / 600));
  ctx.translate(0, -(o.air || 0)); ctx.scale(s * dir, s);
  if (o.rot) ctx.rotate(o.rot * dir);
  const amp = st === 'sprint' ? 1.35 : st === 'skate' ? 1 : 0;
  const ph = (o.dist || 0) / STRIDE * Math.PI * 2;
  const crouch = { idle: .25, skate: .5, sprint: .7, glide: .55, stop: .85, celebrate: .1, fall: .2, down: 0, faceoff: .9, shoot: .6 }[st] ?? .4;
  const lean = ({ skate: .22, sprint: .38, glide: .2, stop: -.22, faceoff: .45, shoot: .25 }[st] ?? .05) + (o.lean || 0);
  const breathe = Math.sin(t * 3 + (o.num || 0)) * 2;
  const thigh = 46 * tall, shin = 44 * tall;
  const hipY = -(thigh + shin) + crouch * 30 - (amp ? Math.abs(Math.cos(ph)) * 5 * amp : 0) + (st === 'idle' ? breathe * .5 : 0);
  const sway = amp ? Math.sin(ph) * .05 * amp : 0;
  // feet (far = side -1, near = side +1); push: back + out, recover: lifted + forward
  const feet = [-1, 1].map(side => {
    let fx = side * 6, fy = 0, lift = 0, fa = 0, fs = 1;
    if (amp) { const p2 = ph + (side > 0 ? Math.PI : 0), push = Math.sin(p2); fx = -push * 34 * amp + 8; if (push < 0) lift = -push * 10 * amp; fy = side * (4 + Math.max(0, push) * 12 * amp); fa = push > 0 ? .12 * push : -.08; }
    else if (st === 'stop') { fx = side * 16 + 10; fs = .55; fa = -.1; }
    else if (st === 'glide') { fx = side * 18 + 4; }
    else if (st === 'faceoff' || st === 'idle' || st === 'shoot') { fx = side * 22; }
    else if (st === 'celebrate') { fx = side * 16; lift = side > 0 ? Math.max(0, Math.sin(t * 8)) * 18 : 0; }
    return { x: fx * wide, y: fy - lift, a: fa, s: fs };
  });
  const hip = [0, hipY];
  const drawLeg = f => { const ft = [f.x - 4, f.y - 34]; const kn = ik(hip[0] + (f === feet[0] ? -10 : 10) * wide, hip[1], ft[0], ft[1], thigh, shin, -1);
    limb(hip[0] + (f === feet[0] ? -10 : 10) * wide, hip[1], kn[0], kn[1], 26 * wide, o.pants || PAL.black);
    limb(kn[0], kn[1], ft[0], ft[1], 22, o.socks || o.jersey || TEAM.c1);
    ctx.fillStyle = o.pants || PAL.black; oline(4); ctx.beginPath(); ctx.arc(kn[0], kn[1], 11, 0, 7); ctx.fill(); ctx.stroke(); // knee pad
    skate(f.x, f.y, f.a, f.s, o.skateCol || PAL.black); };
  // torso frame
  ctx.save(); ctx.translate(hip[0], hip[1]); ctx.rotate(lean + sway);
  const tw = 82 * wide, th = 78;
  const sh = [-6, -th + 14]; // shoulder anchor (torso space)
  const toW = (px, py) => { const c = Math.cos(lean + sway), sn = Math.sin(lean + sway); return [hip[0] + px * c - py * sn, hip[1] + px * sn + py * c]; };
  ctx.restore();
  // stick geometry in body space (facing right)
  const pose = o.pose || (st === 'celebrate' ? 'up' : 'carry');
  const hasStick = o.stick !== false;
  const hd = Math.sin(t * 9 + (o.num || 0)) * (o.handle ?? (amp || st === 'idle' ? .6 : 0));
  let top, blade;
  if (pose === 'carry') { top = toW(-20, -th + 34); blade = [92 + hd * 16, -4]; }
  else if (pose === 'raise') { top = toW(10, -th + 30); blade = [-110, hipY - 150]; }
  else if (pose === 'follow') { top = toW(0, -th + 30); blade = [150, hipY - 120]; }
  else if (pose === 'up') { top = toW(-10, -th - 10); blade = [30, hipY - 260]; }
  else if (pose === 'poke') { top = toW(10, -th + 40); blade = [150, -4]; }
  else if (pose === 'drop') { top = [70, -60]; blade = [150, -2]; }
  const shL = toW(sh[0] - 22, sh[1]), shR = toW(sh[0] + 22, sh[1]);
  const along = (k) => [lerp(top[0], blade[0], k), lerp(top[1], blade[1], k)];
  const hUp = hasStick ? along(.06) : toW(30 + (st === 'celebrate' ? 0 : 20), -th + 70), hLo = hasStick ? along(.4) : toW(50, -th + 60);
  if (!hasStick && (o.armsUp || st === 'celebrate')) { hUp[0] = shL[0] - 20; hUp[1] = shL[1] - 80; hLo[0] = shR[0] + 30; hLo[1] = shR[1] - 80; }
  if (!hasStick && st === 'fall') { hUp[0] = shL[0] - 50; hUp[1] = shL[1] - 60 + Math.sin(t * 30) * 20; hLo[0] = shR[0] + 60; hLo[1] = shR[1] - 50 - Math.sin(t * 30) * 20; }
  // ---- draw: far leg, far arm, torso, stick, near leg, head, near arm
  drawLeg(feet[0]);
  const arm = (sp, hand) => { const el = ik(sp[0], sp[1], hand[0], hand[1], 40, 40, 1); limb(sp[0], sp[1], el[0], el[1], 24, o.jersey || TEAM.c1); limb(el[0], el[1], hand[0], hand[1], 20, o.jersey || TEAM.c1);
    ctx.fillStyle = o.gloves || shade(o.jersey || TEAM.c1, .7); oline(4); rr(hand[0] - 15, hand[1] - 13, 30, 26, 9); ctx.fill(); ctx.stroke(); };
  arm(shL, hUp);
  // torso
  ctx.save(); ctx.translate(hip[0], hip[1]); ctx.rotate(lean + sway);
  oline(); ctx.fillStyle = o.pants || PAL.black; rr(-tw / 2 + 4, -16, tw - 8, 40, 12); ctx.fill(); ctx.stroke(); // hockey pants
  const jc = o.jersey || TEAM.c1;
  ctx.fillStyle = jc; rr(-tw / 2, -th, tw, th + 4, 22); ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = shade(jc, .8); ctx.fillRect(tw * .12, -th, tw, th + 4); ctx.fillStyle = o.trim || TEAM.c2; ctx.fillRect(-tw / 2, -18, tw, 9); ctx.restore();
  rr(-tw / 2, -th, tw, th + 4, 22); ctx.stroke();
  ctx.fillStyle = jc; ctx.beginPath(); ctx.ellipse(-tw / 2 + 6, -th + 12, 22, 17, -.4, 0, 7); ctx.ellipse(tw / 2 - 6, -th + 12, 22, 17, .4, 0, 7); ctx.fill(); ctx.stroke(); // shoulder pads
  if (o.num !== undefined) { ctx.save(); ctx.scale(dir, 1); txt(String(o.num), 0, -th / 2 + 2, 38, '#fff', { stroke: 6, strokeColor: PAL.ink }); ctx.restore(); }
  ctx.restore();
  // stick (shaft + taped blade)
  if (hasStick) { const sc = o.stickCol || PAL.black; ctx.lineCap = 'round';
    const ang = Math.atan2(blade[1] - top[1], blade[0] - top[0]);
    limb(top[0], top[1], blade[0], blade[1], 9, sc);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(top[0], top[1]); ctx.lineTo(...along(.07)); ctx.stroke(); // grip tape
    ctx.strokeStyle = o.stickAccent || TEAM.c2; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(...along(.55)); ctx.lineTo(...along(.68)); ctx.stroke();
    ctx.save(); ctx.translate(blade[0], blade[1]); ctx.rotate(pose === 'carry' || pose === 'poke' || pose === 'drop' ? 0 : ang - Math.PI / 2.6);
    oline(4); ctx.fillStyle = sc; ctx.beginPath(); ctx.moveTo(-6, -8); ctx.lineTo(40, -6); ctx.quadraticCurveTo(52, -2, 46, 6); ctx.lineTo(-6, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillRect(8, -6, 22, 11); ctx.restore(); }
  drawLeg(feet[1]);
  // head + helmet
  const neck = toW(sh[0] + 6, sh[1] - 18), hr = 46, hx = neck[0] + 6, hy = neck[1] - 30;
  ctx.fillStyle = o.skin || '#e0ac69'; oline(); ctx.beginPath(); ctx.arc(hx, hy, hr, 0, 7); ctx.fill(); ctx.stroke();
  if (o.hair && !o.helmet) { ctx.fillStyle = o.hair; ctx.beginPath(); ctx.arc(hx, hy - 8, hr, Math.PI * 1.05, Math.PI * 1.95); ctx.fill(); ctx.stroke(); }
  ctx.save(); ctx.translate(hx, hy); ctx.scale(dir, 1); face(0, 0, hr, o, t); ctx.restore();
  if (o.helmet !== false) { const hc = o.helmet || TEAM.c1; ctx.fillStyle = hc; oline(); ctx.beginPath(); ctx.arc(hx, hy - 4, hr + 4, Math.PI * 1.04, Math.PI * 1.96); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(hx, hy - 4, hr - 6, Math.PI * 1.2, Math.PI * 1.45); ctx.stroke();
    if (o.hair) { ctx.fillStyle = o.hair; ctx.beginPath(); ctx.ellipse(hx - hr * .8, hy + 6, 10, 18, .3, 0, 7); ctx.fill(); }
    if (o.cage) { ctx.strokeStyle = '#c8d5e2'; ctx.lineWidth = 3; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(hx + i * 13 + 8, hy - 2); ctx.lineTo(hx + i * 12 + 10, hy + hr - 2); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(hx - 30, hy + 18); ctx.lineTo(hx + 44, hy + 18); ctx.stroke(); } }
  if (o.extra) o.extra(hx, hy, hr);
  arm(shR, hLo);
  ctx.restore();
  if (o.stars) dizzyStars(o.x, o.y - 190 * s - (o.air || 0), t);
}

// ------------------------------------------------------------- goalie
// o: {x, y, dir (faces), state: ready|shuffle|butterfly|dive|beaten|celebrate, pads:'std'|'cushion', jersey, trim, skin, mask, num, face}
function goalie(o) {
  const t = o.t || 0, st = o.state || 'ready', dir = o.dir || 1, s = (o.s || 1) * (.9 + .1 * clamp(o.y / HK.DEPTH));
  ctx.save(); ctx.translate(o.x, o.y); shadowBlob(0, 2, 90 * s, .3); ctx.scale(s * dir, s); if (o.rot) ctx.rotate(o.rot);
  const jc = o.jersey || TEAM.c1, padC = o.padCol || '#f3f3f3';
  const bf = st === 'butterfly', crouch = bf ? 60 : st === 'ready' || st === 'shuffle' ? 26 : 10;
  const shuf = st === 'shuffle' ? Math.sin(t * 12) * 6 : 0;
  const pad = (x, y, w, h, a) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); oline(); if (o.pads === 'cushion') { ctx.fillStyle = '#e9c46a'; rr(-w / 2, -h, w, h, 14); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#e5989b'; for (const [fx, fy] of [[-8, -h * .75], [8, -h * .45], [-6, -h * .18]]) { ctx.beginPath(); ctx.arc(fx, fy, 8, 0, 7); ctx.fill(); } ctx.fillStyle = '#6d6875'; ctx.beginPath(); ctx.arc(0, -h / 2, 4, 0, 7); ctx.fill(); if (o.torn) { ctx.fillStyle = PAL.ink; ctx.beginPath(); ctx.ellipse(4, -h * .55, 14, 18, .3, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; for (const [fx, fy, fr] of [[-6, -h * .62, 9], [10, -h * .5, 11], [2, -h * .7, 7]]) { ctx.beginPath(); ctx.arc(fx, fy, fr, 0, 7); ctx.fill(); } } }
    else { ctx.fillStyle = padC; rr(-w / 2, -h, w, h, 10); ctx.fill(); ctx.stroke(); ctx.strokeStyle = o.trim || TEAM.c2; ctx.lineWidth = 5; for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-w / 2 + 6, -h * i / 4); ctx.lineTo(w / 2 - 6, -h * i / 4); ctx.stroke(); } } ctx.restore(); };
  // skates + pads
  if (bf) { skate(-80, 0, -.2, 1); skate(70, 0, .2, 1); pad(-48, 4, 52, 96, -1.25); pad(40, 4, 52, 96, 1.25); }
  else { skate(-34 + shuf, 0, 0, 1); skate(38 + shuf, 0, 0, 1); pad(-30 + shuf, -8, 50, 98, -.08); pad(34 + shuf, -8, 50, 98, .08); }
  const hipY = bf ? -50 : -110 + crouch;
  ctx.save(); ctx.translate(0, hipY); ctx.rotate(st === 'beaten' ? -.3 : st === 'dive' ? .9 : .12);
  oline(); ctx.fillStyle = PAL.black; rr(-56, -12, 112, 44, 14); ctx.fill(); ctx.stroke();
  ctx.fillStyle = jc; rr(-60, -94, 120, 92, 26); ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = shade(jc, .8); ctx.fillRect(12, -94, 80, 100); ctx.fillStyle = o.trim || TEAM.c2; ctx.fillRect(-60, -22, 120, 9); ctx.restore(); rr(-60, -94, 120, 92, 26); ctx.stroke();
  if (o.num !== undefined) { ctx.save(); ctx.scale(dir, 1); txt(String(o.num), 0, -50, 40, '#fff', { stroke: 6, strokeColor: PAL.ink }); ctx.restore(); }
  // goalie stick (wide paddle) + blocker
  const gl = st === 'beaten' ? 0 : 1;
  limb(50, -60, 70, 60 - hipY - 50, 12, PAL.black); oline(4); ctx.fillStyle = PAL.black; rr(56, 40 - hipY - 50, 16, 40, 4); ctx.fill(); rr(56, 74 - hipY - 50, 70, 16, 6); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(80, 76 - hipY - 50, 30, 12);
  ctx.fillStyle = padC; oline(); rr(30, -86, 46, 56, 8); ctx.fill(); ctx.stroke(); // blocker
  // catching glove (big)
  const gy = st === 'dive' ? -150 : -60 - (st === 'celebrate' ? 80 : 0) * gl;
  limb(-50, -76, -86, gy + 10, 24, jc);
  ctx.save(); ctx.translate(-100, gy); ctx.fillStyle = padC; oline(); ctx.beginPath(); ctx.ellipse(0, 0, 40, 34, -.3, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = o.trim || TEAM.c2; ctx.beginPath(); ctx.ellipse(-6, -4, 22, 16, -.3, 0, 7); ctx.fill(); ctx.restore();
  ctx.restore();
  // head / mask
  const hx = st === 'dive' ? 60 : 6, hy = hipY - 140 + (st === 'beaten' ? 10 : 0);
  ctx.fillStyle = o.skin || '#e0ac69'; oline(); ctx.beginPath(); ctx.arc(hx, hy, 50, 0, 7); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.translate(hx, hy); ctx.scale(dir, 1); face(0, 0, 50, { face: o.face || (st === 'beaten' ? 'sad' : 'angry'), num: o.num, look: st === 'beaten' ? -1 : 1, bigBrows: o.bigBrows, brows: o.brows }, t); ctx.restore();
  if (o.mask !== false) { ctx.fillStyle = 'rgba(245,247,250,.25)'; oline(); ctx.beginPath(); ctx.arc(hx, hy, 54, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = o.maskCol || jc; ctx.beginPath(); ctx.arc(hx, hy - 6, 56, Math.PI * 1.05, Math.PI * 1.95); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#c8d5e2'; ctx.lineWidth = 3; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(hx + i * 14, hy + 2); ctx.lineTo(hx + i * 12, hy + 50); ctx.stroke(); } }
  if (o.extra) o.extra(hx, hy, 54);
  ctx.restore();
}

// ------------------------------------------------------------- particles (deterministic in t)
// ice spray from a hockey stop / push. dir = which way it flies
function iceSpray(x, y, t0, t, dir = 1, n = 16, power = 1) {
  const dt = t - t0; if (dt < 0 || dt > .7) return; const r = rng(Math.round(x * 7 + y * 3 + t0 * 100));
  for (let i = 0; i < n; i++) { const vx = dir * (180 + r() * 380) * power, vy = -(80 + r() * 260) * power, sz = 6 + r() * 10;
    const px = x + vx * dt, py = y + vy * dt + 700 * dt * dt; if (py > y + 6) continue; const a = 1 - dt / .7;
    ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.strokeStyle = `rgba(131,190,221,${a})`; ctx.lineWidth = 2; ctx.fillRect(px - sz / 2, py - sz / 2, sz, sz); ctx.strokeRect(px - sz / 2, py - sz / 2, sz, sz); }
  ctx.fillStyle = `rgba(255,255,255,${.5 * (1 - dt / .7)})`; ctx.beginPath(); ctx.ellipse(x + dir * 60 * dt * 3, y - 10, 40 + dt * 90, 16 + dt * 20, 0, 0, 7); ctx.fill();
}
function snowBurst(x, y, t0, t, n = 22) { const dt = t - t0; if (dt < 0 || dt > .8) return; const r = rng(Math.round(x + y * 5 + t0 * 99));
  for (let i = 0; i < n; i++) { const a = r() * Math.PI, v = 200 + r() * 420, sz = 7 + r() * 12; const px = x + Math.cos(a) * v * dt * (r() > .5 ? 1 : -1), py = y - Math.sin(a) * v * dt + 800 * dt * dt; if (py > y + 10) continue;
    ctx.fillStyle = `rgba(255,255,255,${1 - dt / .8})`; ctx.fillRect(px, py, sz, sz); }
  ctx.fillStyle = `rgba(255,255,255,${.6 * (1 - dt / .8)})`; ctx.beginPath(); ctx.ellipse(x, y - 20, 60 + dt * 160, 26 + dt * 40, 0, 0, 7); ctx.fill(); }
// skate trail: faint lines along the last ~0.8 s of a path
function skateTrail(path, t, t0 = 0) { ctx.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = t - i * .07, b = t - (i + 1) * .07; if (b < t0) break; const p1 = path.at(a), p2 = path.at(b);
  ctx.strokeStyle = `rgba(255,255,255,${.55 * (1 - i / 12)})`; ctx.lineWidth = 4; for (const off of [-8, 8]) { ctx.beginPath(); ctx.moveTo(p1[0], p1[1] + off); ctx.lineTo(p2[0], p2[1] + off); ctx.stroke(); } } }
function speedLines(x, y, dir, t, n = 5, len = 160) { ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) { const yy = y - 40 - i * 34, o = (t * 900 + i * 70) % 90; ctx.beginPath(); ctx.moveTo(x - dir * (90 + o), yy); ctx.lineTo(x - dir * (90 + o + len - i * 14), yy); ctx.stroke(); } }
function burst(x, y, r, k, col = PAL.yellow, label) { if (k <= 0 || k >= 1) return; const s = eBack(clamp(k * 3)) * (1 - seg(k, .7, 1) * .3);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(k * .4); ctx.fillStyle = col; oline(6); ctx.beginPath();
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, rr2 = i % 2 ? r * .55 : r; ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.rotate(-k * .4); if (label) txt(label, 0, 4, r * .42, '#fff', { stroke: 10 }); ctx.restore(); }
function exclaim(x, y, k, ch = '!') { if (k <= 0) return; withT(x, y - Math.sin(clamp(k) * Math.PI) * 10, eBack(clamp(k * 2)), .1, () => txt(ch, 0, 0, 90, PAL.red, { stroke: 12 })); }

// ------------------------------------------------------------- environment (layered, parallax with the camera)
const ENV = (() => { const r = rng(23), a = { snow: [], far: [], near: [], spark: [], scratch: [] };
  for (let i = 0; i < 80; i++) a.snow.push([r() * 1400 - 160, r() * 1920, 4 + r() * 6, r()]);
  for (let i = 0; i < 16; i++) a.far.push([i * 150 + r() * 60 - 1200, .5 + r() * .4]);
  for (let i = 0; i < 12; i++) a.near.push([i * 260 + r() * 80 - 1500, .8 + r() * .5]);
  for (let i = 0; i < 46; i++) a.spark.push([r() * 2 * HK.RINK_HALF - HK.RINK_HALF, 30 + r() * (HK.DEPTH - 40), r()]);
  for (let i = 0; i < 30; i++) a.scratch.push([r() * 2 * HK.RINK_HALF - HK.RINK_HALF, 40 + r() * (HK.DEPTH - 60), 60 + r() * 120, (r() - .5) * .5]);
  return a; })();
function hpine(x, y, s, col = PAL.pine) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); oline(4, PAL.ink2); ctx.fillStyle = PAL.wood; ctx.fillRect(-9, -18, 18, 22);
  for (let i = 0; i < 3; i++) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-64 + i * 12, -14 - i * 54); ctx.lineTo(0, -100 - i * 54); ctx.lineTo(64 - i * 12, -14 - i * 54); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-26 + i * 6, -66 - i * 54); ctx.lineTo(0, -100 - i * 54); ctx.lineTo(26 - i * 6, -66 - i * 54); ctx.closePath(); ctx.fill(); } ctx.restore(); }
function snowman(x, y, s, t, dmg = 0) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(.12); oline(4, PAL.ink2); ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(0, -40, 44, 0, 7); ctx.fill(); ctx.stroke(); if (dmg >= 1) { ctx.translate(70, 90); ctx.rotate(1.9); } ctx.beginPath(); ctx.arc(4, -110, 32, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = PAL.ink; ctx.beginPath(); ctx.arc(-6, -116, 4, 0, 7); ctx.arc(12, -116, 4, 0, 7); ctx.fill();
  ctx.fillStyle = '#ff8c42'; ctx.beginPath(); ctx.moveTo(4, -108); ctx.lineTo(34, -104); ctx.lineTo(4, -100); ctx.fill();
  ctx.fillStyle = TEAM.c1; rr(-30, -150, 66, 14, 6); ctx.fill(); ctx.stroke(); // toque in team colours
  ctx.strokeStyle = PAL.wood; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-40, -60); ctx.lineTo(-80, -90 + Math.sin(t * 2) * 4); ctx.stroke(); ctx.restore(); }
function drawEnv(t, o = {}) {
  const px = k => -CAM.x * CAM.z * k; // parallax offset in screen px
  const g = ctx.createLinearGradient(0, 0, 0, HK.ICE_TOP); g.addColorStop(0, '#8fc1e6'); g.addColorStop(1, '#e8f4fb'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, HK.ICE_TOP + 40);
  ctx.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 4; i++) { const x = ((i * 340 + t * 10 + px(.05)) % (W + 400) + W + 400) % (W + 400) - 200, y = 110 + (i % 2) * 80; ctx.beginPath(); ctx.arc(x, y, 44, 0, 7); ctx.arc(x + 50, y - 20, 54, 0, 7); ctx.arc(x + 108, y, 42, 0, 7); ctx.fill(); }
  // distant mountains (light, desaturated)
  ctx.save(); ctx.translate(px(.1), 0); ctx.fillStyle = '#c9dbea'; ctx.beginPath(); ctx.moveTo(-600, 640); for (let i = 0; i < 12; i++) ctx.lineTo(-600 + i * 220 + 110, 420 + (i % 3) * 50), ctx.lineTo(-600 + (i + 1) * 220, 640); ctx.fill();
  ctx.fillStyle = '#eef5fb'; for (let i = 0; i < 12; i++) { const mx = -600 + i * 220 + 110, my = 420 + (i % 3) * 50; ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx - 40, my + 46); ctx.lineTo(mx + 40, my + 46); ctx.fill(); } ctx.restore();
  // far tree line
  ctx.save(); ctx.translate(540 + px(.3), 0); for (const [x, s] of ENV.far) hpine(x * .9, 700, s * .7, '#5f9c80'); ctx.restore();
  // snowy ground
  ctx.fillStyle = '#f7fbff'; ctx.fillRect(0, 690, W, H - 690);
  // midground: cabin (warm window, chimney smoke), fence, snowman, spectators
  ctx.save(); ctx.translate(540 + px(.55), 0);
  const cx = 420; oline(5, PAL.ink2); ctx.fillStyle = PAL.wood; ctx.fillRect(cx, 560, 230, 150); ctx.strokeRect(cx, 560, 230, 150);
  ctx.strokeStyle = shade(PAL.wood, .75); ctx.lineWidth = 3; for (let y = 580; y < 710; y += 22) { ctx.beginPath(); ctx.moveTo(cx, y); ctx.lineTo(cx + 230, y); ctx.stroke(); }
  oline(5, PAL.ink2); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(cx - 20, 566); ctx.lineTo(cx + 115, 470); ctx.lineTo(cx + 250, 566); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#7a4a2a'; ctx.fillRect(cx + 170, 470, 30, 60); ctx.strokeRect(cx + 170, 470, 30, 60);
  for (let i = 0; i < 4; i++) { const k = ((t * .35 + i * .25) % 1); ctx.fillStyle = `rgba(230,236,242,${.7 * (1 - k)})`; ctx.beginPath(); ctx.arc(cx + 185 + Math.sin(t + i) * 12 + k * 40, 460 - k * 160, 16 + k * 22, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#ffd56b'; ctx.fillRect(cx + 30, 600, 52, 44); ctx.strokeRect(cx + 30, 600, 52, 44); ctx.fillStyle = 'rgba(255,213,107,.25)'; ctx.beginPath(); ctx.arc(cx + 56, 622, 50, 0, 7); ctx.fill();
  ctx.fillStyle = '#5b3a22'; ctx.fillRect(cx + 130, 620, 50, 90); ctx.strokeRect(cx + 130, 620, 50, 90);
  // homemade sign + THIN ICE
  ctx.save(); ctx.translate(-330, 690); ctx.rotate(-.05); ctx.fillStyle = PAL.wood; ctx.fillRect(-7, -20, 14, 60); ctx.fillStyle = '#efe3c8'; oline(5, PAL.ink2); rr(-170, -86, 340, 70, 10); ctx.fill(); ctx.stroke(); txt(window.ENV_SIGN || 'POND ARENA', 0, -50, 40, '#7a4a2a'); ctx.restore();
  ctx.save(); ctx.translate(140, 700); ctx.rotate(.09); ctx.fillStyle = PAL.wood; ctx.fillRect(-6, -20, 12, 50); ctx.fillStyle = PAL.red; oline(4, PAL.ink2); rr(-100, -74, 200, 54, 8); ctx.fill(); ctx.stroke(); txt(window.ENV_SIGN2 || 'THIN ICE', 0, -46, 34, '#fff'); ctx.restore();
  snowman(-640, 720, .9, t, o.snowmanDmg ?? (window.SNOWMAN_HIT !== undefined && t > SNOWMAN_HIT ? 1 : 0));
  // fans with hot chocolate
  const ex = o.excite || 0;
  [[-80, '#ff6b6b', '#ffdbac'], [10, '#4dabf7', '#8d5524']].forEach(([x, c, sk], i) => { const b = Math.sin(t * 9 + i) * 8 * ex; oline(4, PAL.ink2);
    ctx.fillStyle = c; rr(x - 24, 640 + b, 48, 58, 16); ctx.fill(); ctx.stroke(); ctx.fillStyle = sk; ctx.beginPath(); ctx.arc(x, 620 + b, 20, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, 612 + b, 22, Math.PI, 0); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, 588 + b, 8, 0, 7); ctx.fill();
    if (ex > .3) { ctx.strokeStyle = c; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(x - 20, 654 + b); ctx.lineTo(x - 34, 606 + b); ctx.moveTo(x + 20, 654 + b); ctx.lineTo(x + 34, 606 + b); ctx.stroke(); }
    else { ctx.fillStyle = '#fff'; rr(x + 16, 650 + b, 18, 22, 4); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#7a4a2a'; ctx.fillRect(x + 18, 652 + b, 14, 5); } });
  ctx.restore();
  // near trees at the edges
  ctx.save(); ctx.translate(540 + px(.8), 0); for (const [x, s] of ENV.near) if (Math.abs(x + 200) > 520) hpine(x, 760, s); ctx.restore();
  ctx.save(); ctx.translate(540 + px(.7), 40); ctx.scale(1.08, 1.08);
  // named fans (in front of the near trees) from the comments ("can I be a fan"): window.FANS = ['name', ...]; they watch from the snowbank with a name sign
  const FSL = [250, -560, 400, -700, 550, -850, 700, -1000, 850, 1000];
  (window.FANS || []).slice(0, FSL.length).forEach((nm, i) => { const x = FSL[i], c = ['#ffd43b', '#8650E8', '#2ec4b6', '#ff924c', '#e63946'][i % 5], sk = ['#f1c27d', '#8d5524', '#ffdbac', '#c68642', '#e0ac69'][i % 5], b = Math.sin(t * 9 + i * 1.7) * 8 * ex;
    oline(4, PAL.ink2); ctx.fillStyle = c; rr(x - 24, 640 + b, 48, 58, 16); ctx.fill(); ctx.stroke(); ctx.fillStyle = sk; ctx.beginPath(); ctx.arc(x, 620 + b, 20, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, 612 + b, 22, Math.PI, 0); ctx.fill(); ctx.stroke();
    ctx.fillStyle = PAL.ink; ctx.beginPath(); ctx.arc(x - 7, 622 + b, 2.5, 0, 7); ctx.arc(x + 7, 622 + b, 2.5, 0, 7); ctx.fill();
    if (ex > .3) { ctx.strokeStyle = c; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(x - 20, 654 + b); ctx.lineTo(x - 34, 606 + b); ctx.moveTo(x + 20, 654 + b); ctx.lineTo(x + 34, 606 + b); ctx.stroke(); }
    ctx.font = '900 20px Inter, sans-serif'; const w = ctx.measureText(nm).width + 16; ctx.fillStyle = '#fff'; oline(3, PAL.ink2); rr(x - w / 2, 560 + b, w, 26, 6); ctx.fill(); ctx.stroke(); txt(nm, x, 574 + b, 20, PAL.ink); });
  ctx.restore();
}
// laundry-basket net (homemade). x = world x, faces = dir the opening faces (+1 opens right)
function basketNet(x, y, faces, t, o = {}) {
  if (window.REAL_NETS && !o.basket) return realNet(x, y, faces, t, o);
  const wob = o.wobble ? Math.sin(t * 40) * .08 * o.wobble : 0, flash = o.flash || 0;
  ctx.save(); ctx.translate(x, y); ctx.rotate(wob);
  ctx.fillStyle = 'rgba(60,110,150,.25)'; ctx.beginPath(); ctx.ellipse(0, 6, 110, 20, 0, 0, 7); ctx.fill();
  ctx.scale(faces, 1);
  oline(5); ctx.fillStyle = '#3d8fe0'; ctx.beginPath(); ctx.moveTo(-70, -120); ctx.lineTo(60, -120); ctx.lineTo(48, 0); ctx.lineTo(-58, 0); ctx.closePath(); ctx.fill(); ctx.stroke();   // back wall (side view)
  ctx.fillStyle = '#2a6fb8'; for (let r2 = 0; r2 < 4; r2++) for (let i = 0; i < 4; i++) { rr(-52 + i * 26, -104 + r2 * 26, 14, 15, 4); ctx.fill(); }
  ctx.fillStyle = 'rgba(232,240,248,.85)'; ctx.beginPath(); ctx.moveTo(60, -120); ctx.lineTo(96, -112); ctx.lineTo(90, 4); ctx.lineTo(48, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); // open mouth (white "net" opening)
  ctx.strokeStyle = 'rgba(160,180,200,.9)'; ctx.lineWidth = 2; for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(60 + i * 7, -118 + i * 1.6); ctx.lineTo(48 + i * 8.4, 0); ctx.stroke(); ctx.beginPath(); ctx.moveTo(56, -120 + i * 24); ctx.lineTo(94, -112 + i * 23); ctx.stroke(); }
  oline(5); ctx.fillStyle = '#7cc0ff'; rr(-76, -134, 176, 18, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; rr(-40, -146, 50, 14, 6); ctx.fill(); ctx.fillStyle = PAL.yellow; rr(-66, -144, 22, 10, 3); ctx.fill(); // sock hanging off
  // "goal light" = a bike light zip-tied on top
  ctx.fillStyle = PAL.black; rr(-8, -158, 26, 20, 5); ctx.fill(); ctx.fillStyle = flash > 0 && Math.sin(t * 30) > 0 ? PAL.red : '#7a2a30'; ctx.beginPath(); ctx.arc(5, -164, 10, Math.PI, 0); ctx.fill();
  if (flash > 0 && Math.sin(t * 30) > 0) { ctx.fillStyle = 'rgba(255,65,77,.35)'; ctx.beginPath(); ctx.arc(5, -164, 70, 0, 7); ctx.fill(); }
  ctx.restore();
}
// real hockey net (bought Day 4): same footprint as the basket, red frame, white mesh, proper goal light. o.ping flashes the post.
function realNet(x, y, faces, t, o = {}) {
  const wob = o.wobble ? Math.sin(t * 40) * .06 * o.wobble : 0, flash = o.flash || 0;
  ctx.save(); ctx.translate(x, y); ctx.rotate(wob);
  ctx.fillStyle = 'rgba(60,110,150,.25)'; ctx.beginPath(); ctx.ellipse(0, 6, 120, 22, 0, 0, 7); ctx.fill();
  ctx.scale(faces, 1);
  // netting
  ctx.fillStyle = 'rgba(255,255,255,.55)'; oline(4); ctx.beginPath(); ctx.moveTo(62, -124); ctx.quadraticCurveTo(-40, -120, -66, -40); ctx.lineTo(-60, 0); ctx.lineTo(50, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(150,165,185,.9)'; ctx.lineWidth = 2;
  for (let i = -80; i < 120; i += 16) { ctx.beginPath(); ctx.moveTo(i, -130); ctx.lineTo(i - 60, 10); ctx.stroke(); ctx.beginPath(); ctx.moveTo(i - 60, -130); ctx.lineTo(i, 10); ctx.stroke(); }
  ctx.restore();
  // mouth mesh
  ctx.fillStyle = 'rgba(240,245,250,.7)'; ctx.beginPath(); ctx.moveTo(62, -124); ctx.lineTo(98, -116); ctx.lineTo(92, 4); ctx.lineTo(50, 0); ctx.closePath(); ctx.fill();
  // white base tube
  ctx.strokeStyle = PAL.ink; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(50, 0); ctx.quadraticCurveTo(-50, 8, -60, 0); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.stroke();
  // red frame (posts + crossbar)
  const ping = o.ping || 0, pc = ping > 0 && Math.sin(t * 40) > 0 ? PAL.yellow : '#d62828';
  ctx.lineCap = 'round'; ctx.strokeStyle = PAL.ink; ctx.lineWidth = 18; ctx.beginPath(); ctx.moveTo(50, 0); ctx.lineTo(62, -124); ctx.lineTo(98, -116); ctx.lineTo(92, 4); ctx.stroke();
  ctx.strokeStyle = pc; ctx.lineWidth = 10; ctx.stroke(); ctx.lineCap = 'butt';
  if (ping > 0) { ctx.fillStyle = `rgba(255,212,59,${.5 * ping})`; ctx.beginPath(); ctx.arc(95, -60, 60 + 40 * (1 - ping), 0, 7); ctx.fill(); }
  // goal light on a pole behind the net
  ctx.strokeStyle = PAL.ink; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-40, -110); ctx.lineTo(-40, -170); ctx.stroke();
  const on = flash > 0 && Math.sin(t * 30) > 0; ctx.fillStyle = on ? PAL.red : '#7a2a30'; oline(4); ctx.beginPath(); ctx.arc(-40, -170, 16, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  if (on) { ctx.fillStyle = 'rgba(255,65,77,.35)'; ctx.beginPath(); ctx.arc(-40, -176, 80, 0, 7); ctx.fill(); }
  ctx.restore();
}
function hayBale(x, y, s = 1) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); oline(4, PAL.ink2); ctx.fillStyle = '#e8bf52'; rr(-80, -58, 160, 58, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d4a63a'; ctx.fillRect(10, -54, 66, 50); ctx.strokeStyle = '#b8902e'; ctx.lineWidth = 3; for (let i = -70; i < 80; i += 14) { ctx.beginPath(); ctx.moveTo(i, -54); ctx.lineTo(i + 6, -6); ctx.stroke(); }
  ctx.strokeStyle = PAL.wood; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-40, -58); ctx.lineTo(-40, 0); ctx.moveTo(40, -58); ctx.lineTo(40, 0); ctx.stroke(); ctx.restore(); }
// the pond (world space). Markings are spray-painted + wobbly (early story).
function drawIce(t, o = {}) {
  worldBegin();
  const L = -HK.RINK_HALF, R = HK.RINK_HALF, D = HK.DEPTH;
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(0, D / 2, R + 140, D / 2 + 90, 0, 0, 7); ctx.fill(); // snowbank rim
  const ig = ctx.createLinearGradient(0, 0, 0, D); ig.addColorStop(0, PAL.iceHi); ig.addColorStop(1, PAL.ice); ctx.fillStyle = ig;
  oline(6, PAL.iceSh); ctx.beginPath(); ctx.ellipse(0, D / 2, R + 40, D / 2 + 30, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.clip();
  ctx.fillStyle = 'rgba(131,190,221,.18)'; for (const [x, y, s] of [[-700, 600, 160], [300, 210, 220], [820, 680, 140]]) { ctx.beginPath(); ctx.ellipse(x, y, s, s * .3, 0, 0, 7); ctx.fill(); }
  ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 10; ctx.lineCap = 'round'; for (let i = 0; i < 9; i++) { const x = -1000 + i * 250; ctx.beginPath(); ctx.moveTo(x, 760); ctx.lineTo(x + 90, 640); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + 40, 780); ctx.lineTo(x + 80, 720); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 3; for (const [x, y, l, a] of ENV.scratch) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * .3); ctx.stroke(); }
  // spray-paint markings (faded): centre line, circle, dot, goal lines, creases
  ctx.globalAlpha = .55; ctx.strokeStyle = PAL.red; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(6, 0); ctx.bezierCurveTo(-20, 200, 30, 400, -8, D); ctx.stroke();
  ctx.strokeStyle = '#3d7fd6'; ctx.lineWidth = 7; ctx.beginPath(); ctx.ellipse(0, HK.CENTER_Y, 175, 90, .04, .2, Math.PI * 2 - .1); ctx.stroke();
  for (const sx of [-1, 1]) { ctx.strokeStyle = '#3d7fd6'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(sx * 480, 10); ctx.quadraticCurveTo(sx * 500, D / 2, sx * 470, D - 10); ctx.stroke(); // wobbly blue lines
    ctx.strokeStyle = PAL.red; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(sx * HK.NET_X, 30); ctx.lineTo(sx * HK.NET_X, D - 30); ctx.stroke();
    ctx.fillStyle = 'rgba(90,160,230,.55)'; ctx.beginPath(); ctx.ellipse(sx * HK.NET_X - sx * 70, HK.CENTER_Y + 30, 90, 55, 0, sx > 0 ? Math.PI / 2 : -Math.PI / 2, sx > 0 ? Math.PI * 1.5 : Math.PI / 2); ctx.fill(); }
  ctx.globalAlpha = 1; ctx.fillStyle = PAL.red; ctx.beginPath(); ctx.ellipse(0, HK.CENTER_Y, 16, 7, 0, 0, 7); ctx.fill();
  // ice-fishing hole + sparkles
  oline(5, '#fff'); ctx.fillStyle = '#2d6a8a'; ctx.beginPath(); ctx.ellipse(-300, 800, 54, 18, 0, 0, 7); ctx.fill(); ctx.stroke();
  for (const [x, y, k] of ENV.spark) { const a = Math.max(0, Math.sin(t * 2 + k * 20)); if (a < .6) continue; ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.save(); ctx.translate(x, y); ctx.rotate(.785); ctx.fillRect(-4, -4, 8, 8); ctx.restore(); }
  ctx.restore();
  // hay-bale boards along the far edge (story: homemade)
  for (let i = -8; i <= 8; i++) hayBale(i * 150, -26 + Math.abs(i) * Math.abs(i) * 1.1, .9);
  worldEnd();
}
function drawNearSnow(t) { // foreground snowbank + square snowflakes (screen space)
  const yb = HK.ICE_TOP + (HK.DEPTH + 60) * CAM.z;
  if (yb < H) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, yb); for (let x = 0; x <= W; x += 90) ctx.quadraticCurveTo(x + 45, yb - 26 + ((x / 90 | 0) % 2) * 14, x + 90, yb); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill(); oline(5, PAL.iceSh); ctx.beginPath(); ctx.moveTo(0, yb); for (let x = 0; x <= W; x += 90) ctx.quadraticCurveTo(x + 45, yb - 26 + ((x / 90 | 0) % 2) * 14, x + 90, yb); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,.9)';
  for (const [x, y, sz, k] of ENV.snow) { const yy = (y + t * (40 + k * 60)) % 1920, xx = ((x + Math.sin(t + k * 6) * 20 - CAM.x * CAM.z * .9) % 1400 + 1400) % 1400 - 160; ctx.fillRect(xx, yy, sz, sz); }
}
// full backdrop at a given camera (used by the story/menu scenes)
function pondBackdrop(t, o = {}) { camSet(o.camX ?? 0, o.z ?? HK.Z_WIDE); CAM.sx = CAM.sy = 0; drawEnv(t, o); drawIce(t, o);
  worldBegin(); basketNet(-HK.NET_X, HK.CENTER_Y + 30, 1, t); basketNet(HK.NET_X, HK.CENTER_Y + 30, -1, t); worldEnd(); drawNearSnow(t); }
