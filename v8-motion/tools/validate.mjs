import { ENGINE, CYLINDERS, displacementLitres } from '../src/config/dimensions.js';
import { cylinderState, tdcAngle } from '../src/sim/kinematics.js';

let fail = 0;
const check = (name, ok, info = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name} ${info}`); if (!ok) fail++; };

// 1. Displacement
const L = displacementLitres();
check('Displacement ~5.0 L', Math.abs(L - 5.0) < 0.02, `(${L.toFixed(4)} L)`);
check('Stroke = 2 x crank radius', ENGINE.stroke === 2 * ENGINE.crankRadius);

// 2. Rod length constant over a full cycle, all cylinders
let maxErr = 0;
for (const c of CYLINDERS) for (let p = 0; p < 720; p += 0.25) {
  maxErr = Math.max(maxErr, Math.abs(cylinderState(c, p).rodLen - ENGINE.rodLength));
}
check('Rod length constant', maxErr < 1e-9, `(max err ${maxErr.toExponential(2)} mm)`);

// 3. Piston stroke equals 94 mm on every cylinder
for (const c of CYLINDERS) {
  let lo = 1e9, hi = -1e9;
  for (let p = 0; p < 360; p += 0.05) { const w = cylinderState(c, p).wristAlong; lo = Math.min(lo, w); hi = Math.max(hi, w); }
  check(`${c.id} stroke`, Math.abs(hi - lo - ENGINE.stroke) < 0.01, `(${(hi - lo).toFixed(3)} mm)`);
}

// 4. Firing order. TDC crank angles, then even-fire assignment.
const tdc = Object.fromEntries(CYLINDERS.map((c) => [c.id, tdcAngle(c)]));
console.log('\nTDC crank angles (deg):', tdc);
const groups = {};
for (const [id, a] of Object.entries(tdc)) (groups[a] ??= []).push(id);
check('4 TDC positions, 90 deg apart, 2 cylinders each',
  Object.keys(groups).length === 4 && Object.values(groups).every((g) => g.length === 2));

// Proposed order from the brief: fire time of k-th cylinder = 90*k + offset. Verify against TDC.
const proposed = ['A1', 'B1', 'B3', 'A2', 'B2', 'A3', 'A4', 'B4'];
const t0 = tdc[proposed[0]];
const proposedOk = proposed.every((id, k) => Math.abs(((tdc[id] - (t0 + 90 * k)) % 360 + 360) % 360) < 1e-6);
console.log('\nBrief order', proposed.join('-'), proposedOk ? 'is valid' : 'is NOT consistent with this crank/bank geometry');

// Build a valid order: step through 8 firing slots 90 deg apart; at each TDC pick
// the cylinder not yet fired, preferring alternating banks.
const sortedAngles = Object.keys(groups).map(Number).sort((a, b) => a - b);
const order = []; const used = new Set(); let lastBank = null;
for (let k = 0; k < 8; k++) {
  const ang = sortedAngles[(sortedAngles.indexOf(tdc[proposed[0]]) + k) % 4];
  const cand = groups[ang].filter((id) => !used.has(id));
  const pick = cand.find((id) => id[0] !== lastBank) ?? cand[0];
  used.add(pick); order.push(pick); lastBank = pick[0];
}
const t = order.map((id, k) => ({ id, fireAt: k * 90 }));
check('Valid even-fire order found', order.length === 8 && new Set(order).size === 8, `(${order.join('-')})`);
// Each cylinder's two TDCs are 360 apart: the firing TDC and the exhaust-overlap TDC.
console.log('Firing slot schedule (720-deg cycle, slot 0 = ' + order[0] + ' firing TDC):');
t.forEach((s) => console.log(`  ${String(s.fireAt).padStart(3)}  ${s.id}`));


// 5. Valve timing, mechanical consistency, piston clearance
import('../src/sim/kinematics.js').then(async (K) => {
  const { valveLift, CAM, psi, FIRING_ORDER, crankAngle } = K;
  const maxI = Math.max(...Array.from({ length: 720 }, (_, a) => valveLift('intake', a / 2)));
  const maxE = Math.max(...Array.from({ length: 720 }, (_, a) => valveLift('exhaust', a / 2)));
  console.log(`Max lift intake ${maxI.toFixed(3)} mm, exhaust ${maxE.toFixed(3)} mm`);
  // Opening/closing crank angles (first lift > 0.05 mm), relative to psi peak
  for (const [type, ref] of [['intake', 465], ['exhaust', 252.5]]) {
    let open = null, close = null;
    for (let d = -200; d <= 200; d += 0.25) { const l = valveLift(type, d / 2 * 1); if (l > 0.05 && open === null) open = d; if (l > 0.05) close = d; }
    console.log(`${type}: lift>0.05mm from psi ${ref + open} to ${ref + close} (crank deg)`);
  }
  // Piston/valve clearance: roof plane u=234. Valve head lowest point = 234 - lift. Piston crown = wristAlong+32.
  let minClr = 1e9, where = '';
  for (const c of CYLINDERS) for (let p = 0; p < 720; p += 0.25) {
    const ps = psi(c.id, p);
    const li = valveLift('intake', (ps - 465) / 2), le = valveLift('exhaust', (ps - 252.5) / 2);
    const crown = cylinderState(c, p).wristAlong + 32;
    for (const l of [li, le]) { const clr = (240 - l) - crown; if (clr < minClr) { minClr = clr; where = c.id + '@' + p; } }
  }
  console.log(`Min valve-to-piston axial clearance ${minClr.toFixed(2)} mm (${where})`);
  check('Valve/piston clearance > 0.8 mm', minClr > 0.8);
  check('Max lifts match spec', Math.abs(maxI - 11) < 0.05 && Math.abs(maxE - 10) < 0.05);
  console.log(fail ? `\n${fail} check(s) FAILED` : '\nAll checks passed');
  process.exit(fail ? 1 : 0);
});
