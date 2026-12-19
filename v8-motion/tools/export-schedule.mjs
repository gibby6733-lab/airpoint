// Exports the animation's deterministic schedule so the audio synth is locked to the picture.
import fs from 'node:fs';
import { crankAngle, displayedRpm } from '../src/sim/kinematics.js';
import { KEYS, stateAt } from '../src/timeline.js';
const N = 6001, rows = [];
for (let i = 0; i < N; i++) { const t = i / 100; rows.push([t, displayedRpm(t), crankAngle(t)]); }
// approximate camera speed from az/el/target channels (frac-keys use a nominal distance)
const ks = KEYS.map((k) => ({ t: k.t, v: [k.az, k.el, ...k.tg.map((x) => x / 25)] }));
const camAt = (t) => { let i = 0; while (i < ks.length - 2 && t > ks[i + 1].t) i++; const a = ks[i], b = ks[i + 1], u = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))), s = u * u * (3 - 2 * u); return a.v.map((x, j) => x + (b.v[j] - x) * s); };
const cam = []; for (let i = 0; i < N; i++) { const t = i / 100, a = camAt(t), b = camAt(t + 0.05); cam.push(Math.hypot(...a.map((x, j) => (b[j] - x) / 0.05))); }
const st = []; for (let i = 0; i < N; i += 5) { const s = stateAt(i / 100); st.push([i / 100, s.brightness, s.glow, s.mBolt, s.mLift, s.mSlide, s.cBolt, s.cLift, s.cSlide, s.fCover, s.ex.heads, s.ex.pist, s.ex.crank, s.ex.pan, s.ex.hdr, s.ex.fly, s.ex.chain, s.ex.pulley]); }
fs.writeFileSync('audio/schedule.json', JSON.stringify({ rows, cam, st }));
console.log('wrote audio/schedule.json', rows.length);
