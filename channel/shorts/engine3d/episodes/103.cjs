// The Building, Episode 1 "The Zombies Got a Noise Complaint" in 3D.
// Sets (page.html): hallway (3A Dave's door on the left at z=-5, 3B mine on the right at z=-9), apartment 3B at x~40.
// Sentences: 0-2 Linda · 3-5 me (whisper) · 6-8 Linda · 9 me (shout) · 10-11 Linda · 12 "I'm calling Dave." · 13 "Already here." · 14-15 Dave · 16-17 narrator
module.exports = ({ at, path3, orbit, C, cast, ctx, ease, clamp }) => {
  const O = { lw: 15, shadow: false, tag: false };
  const HALL = 0xeef2ff, APT = 0xfff0e2, RED = 0xffc4bc;
  const LINDA = [-0.35, -7.3], DAVE_PEEK = [-2.45, -4.72], DAVE_OUT = [-1.3, -5.0], ME = [41.75, 0.85];
  const pulse = (T, t0, k = 8) => T >= t0 ? Math.exp(-(T - t0) * k) : 0;
  const ring = at(13, -0.95), open0 = at(13, -0.35), open1 = at(13, 0.05);
  const phoneArms = () => ({ armL: [1.85, 1.75], armR: [-1.9, -2.6], legL: [1.75, 1.65], legR: [1.4, 1.5] });
  // zombies pounding on 3B: arm cycle quantised to 24 phases so the sprites can be cached
  const zbang = (i, T, x, z) => { const q = Math.round(((T * 9 + i * 1.7) % (2 * Math.PI)) / (2 * Math.PI) * 24) % 24, Tq = (q / 24 * 2 * Math.PI - i * 1.7) / 9;
    return { x, z, key: 'bang' + q, draw: (x0, y0, s) => C.fig({ x: x0, y: y0, s, lw: 15, kind: 'zombie', pose: cast.bang(Tq, i), face: 'zombie', look: [1, 0], lean: 10, shadow: false }) }; };
  const zpos = [[1.45, -8.5], [1.1, -8.92], [1.45, -9.34], [1.1, -9.76]];
  const banging = T => Object.fromEntries(zpos.map(([x, z], i) => ['z' + i, zbang(i, T, x, z)]));
  const linda = (T, o = {}, p = LINDA) => ({ x: p[0], z: p[1], draw: (x, y, s) => cast.linda(x, y, s, T, ctx, { ...O, ...o }) });
  const davePeek = { x: DAVE_PEEK[0], z: DAVE_PEEK[1], key: 'peek', shadow: false, draw: (x, y, s) => cast.dave(x, y, s, 0, null, { ...O, face: 'evilsmile', look: [1, 0] }) };
  const me = (T, o = {}) => ({ x: ME[0], z: ME[1], draw: (x, y, s) => cast.me(x, y, s, T, ctx, { ...O, ...o }) });

  return {
    chars: ['linda', 'dave', 'me', 'z0', 'z1', 'z2', 'z3', 'z4', 'z5'],
    shots: [
      // 0 · first second: zombies pounding on 3B, Linda waiting with her petition, Dave peeking out of 3A. Crane down + push in.
      { at: 0, tint: HALL,
        cam: T => path3([{ t: 0, pos: [0.45, 2.35, -2.3], look: [0.2, 0.95, -8.2], fov: 52 }, { t: 1.7, pos: [0.4, 1.75, -3.3], look: [-0.15, 1.15, -7.6], fov: 46 }, { t: at(3), pos: [0.75, 1.45, -4.4], look: [-0.35, 1.3, -7.3], fov: 40 }], T),
        state: T => ({ door3A: 0.42, shake3B: true }),
        chars: T => ({ linda: linda(T, { look: [0.4, 0] }), dave: davePeek, ...banging(T) }) },
      // 3 · inside 3B: me crouched behind the barricade, whispering, the door rattling. Slow push.
      { at: 3, tint: APT, mood: 'warm',
        cam: T => path3([{ t: at(3, -0.1), pos: [38.3, 1.95, 2.7], look: [42, 0.95, 0.2], fov: 52 }, { t: at(6), pos: [39.9, 1.25, 2.45], look: [41.85, 0.85, 0.6], fov: 44 }], T),
        state: T => ({ shakeApt: true }),
        chars: T => ({ me: me(T, { pose: 'hide', face: 'sweatsmile', look: [1, 0] }) }) },
      // 6 · "Your door. Your noise." orbit around Linda rolling her eyes, zombies behind her
      { at: 6, tint: HALL,
        cam: T => { const k = clamp((T - at(6, -0.1)) / (at(9) - at(6))); return { pos: orbit([LINDA[0], 0, LINDA[1]], 2.9, -0.45 + 1.2 * ease(k), 1.5), look: [LINDA[0], 1.2, LINDA[1]], fov: 44 }; },
        state: T => ({ door3A: 0.42, shake3B: true }),
        chars: T => ({ linda: linda(T, { face: 'eyeroll' }), dave: davePeek, ...banging(T) }) },
      // 9 · "They're trying to eat me!" crash push-in, red light, camera kick
      { at: 9, tint: RED, mood: 'danger', hit: true,
        cam: T => path3([{ t: at(9, -0.1), pos: [40.0, 1.3, 2.7], look: [41.6, 1.1, 0.6], fov: 48 }, { t: at(9, 0.25), pos: [40.75, 1.35, 2.65], look: [41.65, 1.1, 0.7], fov: 46, ease: 'out' }, { t: at(10), pos: [40.7, 1.33, 2.58], look: [41.65, 1.1, 0.7], fov: 45 }], T),
        kick: T => pulse(T, at(9), 3) * 1.4,
        state: T => ({ shakeApt: true, danger: true }),
        chars: T => ({ me: { ...me(T, { pose: 'scared', face: 'terrified', squash: -0.6 * pulse(T, at(9), 6) }), x: 41.65, z: 0.7 } }) },
      // 10 · "Then get eaten quietly." low angle, slow push on smug Linda
      { at: 10, tint: HALL,
        cam: T => path3([{ t: at(10, -0.1), pos: [0.2, 0.95, -5.1], look: [-0.35, 1.25, -7.3], fov: 42 }, { t: at(12), pos: [0.05, 1.0, -5.55], look: [-0.35, 1.28, -7.3], fov: 37 }], T),
        state: T => ({ door3A: 0.42, shake3B: true }),
        chars: T => ({ linda: linda(T, { face: 'smug' }), ...banging(T) }) },
      // 11 · cutaway: "Some of us work in the morning." ...and Dave is listening through the gap in 3A, smiling
      { at: 11, tint: HALL, hand: 0.6,
        cam: T => path3([{ t: at(11, -0.1), pos: [-0.3, 1.5, -3.75], look: [-2.2, 1.38, -4.75], fov: 36 }, { t: at(12), pos: [-0.65, 1.47, -3.95], look: [-2.2, 1.38, -4.75], fov: 31 }], T),
        sfx: [['creak', at(11, 0.1), 0.6]],
        state: T => ({ door3A: 0.42 }),
        chars: T => ({ dave: davePeek, linda: linda(T, { face: 'smug' }) }) },
      // 12-13 · "I'm calling Dave." she dials... a phone rings behind her: whip-pan to 3A, the door swings open: "Already here."
      { at: 12, tint: HALL,
        cam: T => path3([{ t: at(12, -0.1), pos: [0.7, 1.45, -4.9], look: [-0.35, 1.2, -7.3], fov: 42 }, { t: ring, pos: [0.55, 1.45, -5.2], look: [-0.35, 1.2, -7.3], fov: 40 },
          { t: ring + 0.38, pos: [0.6, 1.5, -6.4], look: [-2.1, 1.25, -5.0], fov: 48 }, { t: open1, pos: [0.4, 1.45, -6.3], look: [-1.5, 1.25, -5.0], fov: 44 }, { t: at(14), pos: [0.2, 1.42, -6.15], look: [-1.35, 1.3, -5.0], fov: 40 }], T),
        blur: T => T > ring && T < ring + 0.4 ? 0.55 : 0,
        sfx: [['whoosh', ring + 0.05, 0.9]],
        state: T => ({ door3A: 0.42 + (1.6 - 0.42) * ease(clamp((T - open0) / (open1 - open0))), shake3B: true, points: { door3A: [-2.0, 1.4, -5.0] } }),
        chars: T => { const k = ease(clamp((T - open0 - 0.1) / 0.4)); const dp = [DAVE_PEEK[0] + (DAVE_OUT[0] - DAVE_PEEK[0]) * k, DAVE_PEEK[1] + (DAVE_OUT[1] - DAVE_PEEK[1]) * k];
          return { linda: linda(T, { face: T > ring ? 'shock' : 'smug', phone: true, pose: phoneArms, look: T > ring ? [-1, 0] : [0, 0] }),
            dave: { x: dp[0], z: dp[1], shadow: k > 0.5, draw: (x, y, s) => cast.dave(x, y, s, T, ctx, { ...O, face: 'evilsmile', look: [1, 0], squash: 0.4 * pulse(T, open1, 8) }) }, ...banging(T) }; },
        post: (T, pts) => { const p = pts.door3A; if (!p || T < ring || T > open0 + 0.1) return; const r = T - ring;
          for (let k = 0; k < 3; k++) { const a = clamp(1 - ((r * 2 + k * 0.33) % 1)); C.g.strokeStyle = `rgba(255,210,60,${a})`; C.g.lineWidth = 9; C.g.beginPath(); C.g.arc(p[0], p[1], 70 + k * 45 + ((r * 90) % 45), 0, 7); C.g.stroke(); }
          C.textBox('RING RING', 540, 640, 84, '#ffd23f', '#000', 12, 'Anton'); } },
      // 14 · "That's a noise violation. Fifty dollars." low-angle hero push on Dave
      { at: 14, tint: HALL,
        cam: T => path3([{ t: at(14, -0.1), pos: [0.55, 0.65, -6.75], look: [-1.3, 1.25, -5.0], fov: 46 }, { t: at(16), pos: [0.3, 0.75, -6.5], look: [-1.25, 1.3, -5.0], fov: 44 }], T),
        state: T => ({ door3A: 1.6 }),
        chars: T => ({ dave: { x: DAVE_OUT[0], z: DAVE_OUT[1], draw: (x, y, s) => cast.dave(x, y, s, T, ctx, { ...O, face: 'evilsmile', ticket: T > at(15) }) }, linda: linda(T, { face: 'shock' }) }) },
      // 16 · "Even the zombies signed Linda's petition." tracking shot down the queue
      { at: 16, tint: HALL, hit: true,
        cam: T => path3([{ t: at(16, -0.1), pos: [-1.45, 1.6, -4.9], look: [0.4, 1.0, -8.4], fov: 50 }, { t: at(17), pos: [-1.4, 1.55, -5.8], look: [0.8, 1.0, -10.2], fov: 47, ease: 'lin' }], T),
        state: T => ({ door3A: 0 }),
        chars: T => ({ linda: linda(T, { face: 'happy', look: [1, 0] }, [0.0, -8.1]),
          ...Object.fromEntries([0, 1, 2, 3, 4, 5].map(i => ['z' + i, { x: 0.75 + (i % 2) * 0.12, z: -8.8 - i * 0.8, key: i === 0 ? 'sign' : 'wait', draw: (x, y, s) => C.fig({ x, y, s, lw: 15, kind: 'zombie', pose: i === 0 ? 'reach' : 'stand', face: 'zombie', look: [-1, 0], shadow: false }) }])) }) },
      // 17 · comment bait: who's worse?
      { at: 17, flat: T => cast.versus(T, ctx) },
    ],
  };
};
