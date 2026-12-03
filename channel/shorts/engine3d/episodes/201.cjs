// "He Sold a Box That Prints Money": Victor Lustig's Rumanian Box (true story, narrated word for word).
// Sets: hotel suite (x -43..-37, desk + box at x -39.6 z -2.1, door on the left wall z 0.3..1.3), bank (x ~80), hallway (sheriff).
module.exports = ({ at, path3, orbit, C, ctx, ease, clamp }) => {
  const H = require('../../engine/scenes.cjs')._history;
  const O = { lw: 15, shadow: false };
  const WARM = 0xfff0dc, BANK = 0xfff8ec, HALL = 0xeef2ff;
  const COUNT = [-40.55, -1.55], BUYER = [-38.55, -1.15], DOOR = [-42.85, 0.8];
  const k = (T, a, b) => ease(clamp((T - a) / (b - a)));
  const mv = (a, b, q) => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q];
  const walk = (T, dir = 1) => () => C.walkPose(T, 1, false, dir);
  const talking = (T, i) => T >= at(i) && T < ctx.SENT[i].end ? C.viseme(ctx, T) : false;
  const ch = (fn, p, o, extra = {}) => ({ x: p[0], z: p[1], ...extra, draw: (x, y, s) => fn(x, y, s, 0, { ...O, ...o }) });
  const stamp = (txt, col, T, t0, y = 640, rot = -0.14) => { if (T < t0) return; const q = clamp((T - t0) / 0.12), s = 1.6 - 0.6 * q; C.g.save(); C.g.globalAlpha = q; C.g.translate(540, y); C.g.rotate(rot); C.g.scale(s, s); C.g.lineWidth = 12; C.g.strokeStyle = col; C.g.strokeRect(-330, -85, 660, 170); C.textBox(txt, 0, 0, 110, col, '#000', 10, 'Anton'); C.g.restore(); };
  const title = (txt, sub, T, t0, y = 470) => { const q = clamp((T - t0) / 0.25); if (q <= 0) return; C.g.save(); C.g.globalAlpha = q; C.textBox(txt, 540, y - (1 - q) * 30, 104, '#ffd23f', '#000', 16, 'Anton'); if (sub) C.textBox(sub, 540, y + 100, 54, '#ffffff', '#000', 12, 'Archivo Black'); C.g.restore(); };
  const s0 = at(0);
  return {
    sets: ['hotel', 'bank', 'hallway'], hallNums: ['301', '302', '303', '304'],
    chars: ['count', 'buyer', 'banker', 'sheriff'],
    shots: [
      // 0 · the demonstration: bill in, blank paper in, lid shut. Crane down from the corner onto the box.
      { at: 0, tint: WARM,
        cam: T => path3([{ t: 0, pos: [-38.2, 2.2, 1.9], look: [-39.9, 1.0, -1.9], fov: 52 }, { t: s0 + 2.2, pos: [-38.95, 1.6, -0.2], look: [-39.7, 0.95, -2.05], fov: 44 }, { t: at(1), pos: [-39.35, 1.32, -1.0], look: [-39.6, 0.92, -2.1], fov: 38 }], T),
        state: T => ({ box: { lid: 1.5 * (1 - k(T, s0 + 5.2, s0 + 5.6)), billIn: k(T, s0 + 1.2, s0 + 2.1), paperIn: T > s0 + 3.0 ? k(T, s0 + 3.4, s0 + 4.3) : undefined } }),
        chars: T => ({ count: ch(H.count, COUNT, { face: 'smug', look: [1, 0] }), buyer: ch(H.buyer, BUYER, { face: 'shock', look: [-1, 0] }) }) },
      // 1 · "Six hours, he says."
      { at: 1, tint: WARM,
        cam: T => path3([{ t: at(1, -0.1), pos: [-39.85, 1.5, 0.15], look: [-40.55, 1.5, -1.55], fov: 44 }, { t: at(2), pos: [-40.0, 1.5, -0.1], look: [-40.55, 1.5, -1.55], fov: 41 }], T),
        state: T => ({ box: {} }),
        chars: T => ({ count: ch(H.count, COUNT, { face: 'smug', talk: talking(T, 1), pose: 'point', look: [0.5, 0] }) }) },
      // 2 · "The chemicals need time." slow orbit around the box under the lamp
      { at: 2, tint: WARM,
        cam: T => ({ pos: orbit([-39.6, 0, -2.12], 1.0, -0.7 + 1.2 * k(T, at(2, -0.1), at(3)), 1.12), look: [-39.6, 0.9, -2.12], fov: 40 }),
        state: T => ({ box: {} }) },
      // 3 · "The buyer doesn't sleep." time-lapse: clock spins, night turns to dawn
      { at: 3, tint: WARM, hand: 0.5,
        cam: T => path3([{ t: at(3, -0.1), pos: [-37.7, 1.45, 1.0], look: [-39.3, 1.3, -2.4], fov: 46 }, { t: at(4), pos: [-37.85, 1.4, 0.6], look: [-39.3, 1.3, -2.4], fov: 44 }], T),
        state: T => ({ box: {}, clock: (T - at(3)) * 14, dawn: k(T, at(3), at(4, 0.4)) }),
        chars: T => ({ buyer: ch(H.buyer, [-38.5, -0.95], { face: 'shock', look: [-1, 0] }) }) },
      // 4 · dawn: the box hums, two bills slide out
      { at: 4, tint: 0xfff0d8, mood: 'warm',
        cam: T => path3([{ t: at(4, -0.1), pos: [-39.6, 1.05, -0.55], look: [-39.6, 0.86, -2.0], fov: 42 }, { t: at(5), pos: [-39.6, 0.98, -1.0], look: [-39.6, 0.86, -2.0], fov: 36 }], T),
        state: T => ({ dawn: 1, clock: 5.2, box: { hum: k(T, at(4, 0.6), at(4, 0.9)), bills: [k(T, at(4, 1.6), at(4, 2.3)), k(T, at(4, 1.9), at(4, 2.6))] } }) },
      // 5 · "Bankers check them." bank counter, truck right
      { at: 5, tint: BANK, mood: null,
        cam: T => path3([{ t: at(5, -0.1), pos: [78.7, 1.55, 2.0], look: [80, 1.35, -1.0], fov: 46 }, { t: at(6), pos: [79.6, 1.5, 1.4], look: [80.05, 1.4, -1.2], fov: 42 }], T),
        chars: T => ({ banker: ch(H.banker, [80, -1.3], { held: 'bill', face: 'neutral', look: [0.6, 0] }), buyer: ch(H.buyer, [80.75, 0.45], { face: 'sweatsmile', look: [-1, 0] }) }) },
      // 6 · "They're real."
      { at: 6, tint: BANK, hit: true,
        cam: T => path3([{ t: at(6, -0.1), pos: [80.1, 1.5, 0.45], look: [80, 1.42, -1.3], fov: 36 }, { t: at(7), pos: [80.1, 1.5, 0.3], look: [80, 1.42, -1.3], fov: 34 }], T),
        chars: T => ({ banker: ch(H.banker, [80, -1.3], { held: 'bill', face: 'happy' }) }),
        post: T => stamp('GENUINE', '#2fae4a', T, at(6, 0.1)) },
      // 7 · "Of course they're real." the Count, very pleased with himself
      { at: 7, tint: WARM,
        cam: T => path3([{ t: at(7, -0.1), pos: [-39.95, 1.5, 0.0], look: [-40.55, 1.5, -1.55], fov: 42 }, { t: at(8), pos: [-40.1, 1.5, -0.25], look: [-40.55, 1.5, -1.55], fov: 39 }], T),
        state: T => ({ dawn: 1, clock: 5.2, box: {} }),
        chars: T => ({ count: ch(H.count, COUNT, { face: 'evilsmile' }) }) },
      // 8 · flashback (sepia): the two real bills tucked under the false bottom, then tilt up to the man himself
      { at: 8, tint: WARM, mood: 'sepia', hit: true,
        cam: T => path3([{ t: at(8, -0.1), pos: [-39.6, 1.75, -1.72], look: [-39.6, 0.8, -2.12], fov: 40 }, { t: at(8, 1.4), pos: [-39.65, 1.7, -1.5], look: [-39.6, 0.82, -2.12], fov: 38 }, { t: at(8, 2.1), pos: [-39.95, 1.5, -0.55], look: [-40.45, 1.35, -1.6], fov: 44 }, { t: at(9), pos: [-40.0, 1.5, -0.7], look: [-40.45, 1.38, -1.6], fov: 42 }], T),
        state: T => ({ box: { lid: 1.6, hidden: true } }),
        chars: T => ({ count: ch(H.count, COUNT, { face: 'evilsmile', look: [1, 0] }) }),
        post: T => title('VICTOR LUSTIG', '"THE COUNT"', T, at(8, 0.15)) },
      // 9 · "the Rumanian Box": the buyer begs on his knees, cash in hand; the Count finally gives in
      { at: 9, tint: WARM,
        cam: T => ({ pos: orbit([-40.0, 0, -1.25], 2.5, 0.6 - 0.5 * k(T, at(9, -0.1), at(10)), 1.4), look: [-40.0, 1.0, -1.25], fov: 46 }),
        state: T => ({ dawn: 1, clock: 5.2, box: {} }),
        chars: T => { const paid = T > at(9, 3.6); return { count: ch(H.count, COUNT, { face: paid ? 'happy' : 'smug', held: paid ? 'cash' : undefined, look: [1, 0] }),
          buyer: ch(H.buyer, [-39.55, -0.85], { face: paid ? 'happy' : 'sad', look: [-1, 0], held: paid ? undefined : 'cash', pose: () => ({ ...C.POSES.arms_up(), legL: [2.6, 1.0], legR: [0.55, 2.1], crouch: 1 }) }) }; },
        post: T => title('THE RUMANIAN BOX', null, T, at(9, 0.9), 430) },
      // 10 · gone: the Count slips out with his suitcase while the buyer waits by the box
      { at: 10, tint: WARM,
        cam: T => path3([{ t: at(10, -0.1), pos: [-37.6, 1.7, 2.3], look: [-40.5, 1.1, -0.6], fov: 50 }, { t: at(11), pos: [-37.9, 1.6, 2.2], look: [-42.2, 1.1, 0.5], fov: 46 }], T),
        state: T => ({ dawn: 1, clock: 5.5, box: {}, hotelDoor: 1.3 * k(T, at(10, 1.4), at(10, 1.9)) * (1 - k(T, at(10, 2.9), at(10, 3.2))) }),
        chars: T => { const q = k(T, at(10, 0.2), at(10, 2.7)); const out = { buyer: ch(H.buyer, [-38.4, -1.0], { face: 'happy', look: [-1, 0] }) };
          if (q < 1) out.count = ch(H.count, mv(COUNT, DOOR, q), { held: 'suitcase', face: 'smug', pose: walk(T, -1), look: [-1, 0] }); return out; } },
      // 11 · the last two bills... then blank paper
      { at: 11, tint: WARM,
        cam: T => path3([{ t: at(11, -0.1), pos: [-39.3, 1.12, -0.75], look: [-39.6, 0.88, -2.0], fov: 42 }, { t: at(12), pos: [-39.45, 1.02, -1.1], look: [-39.6, 0.88, -2.0], fov: 38 }], T),
        state: T => ({ dawn: 1, clock: 5.8, box: { hum: 1 - k(T, at(11, 2.8), at(11, 3.2)), bills: [k(T, at(11, 0.3), at(11, 0.9)), k(T, at(11, 0.6), at(11, 1.2))], papers: [k(T, at(11, 1.7), at(11, 2.1)), k(T, at(11, 2.1), at(11, 2.5)), k(T, at(11, 2.5), at(11, 2.9))] } }) },
      // 12 · the Texas sheriff storms down the hotel corridor, gun on his hip (camera backs away in front of him)
      { at: 12, tint: HALL, mood: 'cold', hand: 1.3,
        cam: T => { const z = -13 + 5.5 * clamp((T - at(12, -0.1)) / (at(13) - at(12))); return { pos: [0.15, 0.95, z + 2.9], look: [-0.05, 1.4, z], fov: 46 }; },
        state: T => ({ door3A: 0 }),
        chars: T => ({ sheriff: ch(H.sheriff, [-0.05, -13 + 5.5 * clamp((T - at(12, -0.1)) / (at(13) - at(12)))], { face: 'angry', pose: walk(T) }) }) },
      // 13 · the apology and the refund
      { at: 13, tint: WARM,
        cam: T => ({ pos: orbit([-39.75, 0, -0.95], 3.1, 0.15 - 0.5 * k(T, at(13, -0.1), at(14)), 1.45), look: [-39.75, 1.15, -0.95], fov: 48 }),
        state: T => ({ dawn: 1, clock: 6.5, box: {} }),
        chars: T => { const paid = T > at(13, 3.4); return { count: ch(H.count, [-40.4, -1.15], { face: 'sweatsmile', held: paid ? undefined : 'cash', look: [1, 0] }),
          sheriff: ch(H.sheriff, [-39.1, -0.7], { face: paid ? 'happy' : 'angry', held: paid ? 'cash' : undefined, look: [-1, 0] }) }; } },
      // 14 · "The sheriff leaves satisfied."
      { at: 14, tint: WARM,
        cam: T => path3([{ t: at(14, -0.1), pos: [-37.7, 1.6, 2.2], look: [-40.3, 1.1, -0.5], fov: 48 }, { t: at(15), pos: [-37.9, 1.55, 2.1], look: [-41.9, 1.1, 0.4], fov: 46 }], T),
        state: T => ({ dawn: 1, clock: 6.7, box: {}, hotelDoor: 1.3 * k(T, at(14, 0.8), at(14, 1.3)) }),
        chars: T => ({ sheriff: ch(H.sheriff, mv([-39.1, -0.7], [-42.3, 0.75], k(T, at(14, 0.1), at(14, 2.4))), { face: 'happy', held: 'cash', pose: walk(T, -1), look: [-1, 0] }),
          count: ch(H.count, [-40.4, -1.15], { face: 'fakesmile', look: [-1, 0] }) }) },
      // 15 · "Every bill he's carrying is counterfeit." freeze + stamp
      { at: 15, tint: WARM, hand: 0.6,
        cam: T => path3([{ t: at(15, -0.1), pos: [-40.1, 1.5, -1.0], look: [-42.3, 1.35, 0.75], fov: 44 }, { t: at(15, 1.45), pos: [-40.35, 1.5, -0.8], look: [-42.3, 1.38, 0.75], fov: 42 }, { t: at(15, 6), pos: [-40.4, 1.5, -0.75], look: [-42.3, 1.38, 0.75], fov: 41 }], T),
        state: T => ({ dawn: 1, clock: 6.8, box: {}, hotelDoor: 1.3 }),
        chars: T => ({ sheriff: ch(H.sheriff, [-42.3, 0.75], { face: 'happy', held: 'cash', look: [1, 0] }) }),
        post: T => stamp('COUNTERFEIT', '#e02424', T, at(15, 1.3), 700) },
    ],
  };
};
