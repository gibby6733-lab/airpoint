// Automated Quality Control. Every check inspects real data: scene specs, engine geometry sampled over time, and
// pixel statistics measured on the frames Chromium actually rendered. Nothing here is simulated.
import { Engine } from './scene.mjs';
const E = Engine;

function overlap1(a0, a1, b0, b1) { return Math.max(0, Math.min(a1, b1) - Math.max(a0, b0)); }
const area = (b) => Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]);

export const CHECKS = ['missing_parts', 'rig', 'hairstyle', 'appearance', 'floating', 'clipping', 'camera', 'unfinished', 'background', 'lighting', 'artifacts', 'transitions', 'glitches'];

export function inspect({ scene, sheets, settings, analysis }) {
  const cfg = settings.cfg || {}; const fps = settings.fps || 15;
  const issues = []; const add = (check, severity, message, extra = {}) => issues.push({ check, severity, message, ...extra });
  const required = cfg.required_parts || E.REQUIRED_PARTS;
  const dur = scene.duration;

  /* ----- unfinished ----- */
  if (!E.isNum(dur) || dur <= 0) add('unfinished', 'error', 'Scene has no valid duration.', { hint: 'Set numeric "duration" in seconds.' });
  if (cfg.max_scene_seconds && dur > cfg.max_scene_seconds) add('unfinished', 'error', `Scene is ${dur}s, longer than the skill limit of ${cfg.max_scene_seconds}s.`, { hint: 'Shorten duration and clip/dialogue times.' });
  if (cfg.min_scene_seconds && dur < cfg.min_scene_seconds) add('unfinished', 'error', `Scene is ${dur}s, shorter than the skill minimum of ${cfg.min_scene_seconds}s.`);
  if (/\b(todo|placeholder|tbd|lorem)\b/i.test(JSON.stringify([scene.title, scene.dialogue]))) add('unfinished', 'error', 'Scene contains TODO/placeholder text.');
  if (!(scene.characters || []).length) add('unfinished', 'warn', 'Scene has no characters.');
  for (const d of scene.dialogue || []) if (E.isNum(dur) && d.t + (d.dur || 2) > dur + 0.01) add('unfinished', 'error', `Dialogue "${String(d.text).slice(0, 30)}…" ends after the scene (${(d.t + (d.dur || 2)).toFixed(1)}s > ${dur}s).`, { time: d.t, hint: 'Shorten dialogue or lengthen the scene.' });

  /* ----- background ----- */
  const bg = scene.background;
  if (!bg || (!bg.sky && !(bg.layers || []).length && !bg.ground)) add('background', 'error', 'Scene has no background (no sky, ground or layers).', { hint: 'Environment must define background.sky/ground/layers.' });
  else {
    if (!bg.ground) add('background', 'warn', 'Background has no ground plane.');
    if (!bg.sky && !(bg.layers || []).length) add('background', 'warn', 'Background has no sky or backdrop layers.');
  }
  if ((scene.props || []).length === 0) add('background', 'warn', 'Scene has no props (empty environment).');

  /* ----- lighting (spec) ----- */
  const amb = scene.lighting && scene.lighting.ambient != null ? scene.lighting.ambient : 1;
  const minAmb = cfg.min_ambient || 0.35;
  if (!E.isNum(amb)) add('lighting', 'error', 'Ambient light is not a number.');
  else if (amb < minAmb) add('lighting', 'error', `Ambient light ${amb} is too dark (min ${minAmb}).`, { hint: 'Raise lighting.ambient.' });
  else if (amb > 1.3) add('lighting', 'error', `Ambient light ${amb} is blown out (max 1.3).`, { hint: 'Lower lighting.ambient.' });

  /* ----- transitions ----- */
  const tr = scene.transition || {};
  for (const k of ['in', 'out']) {
    if (tr[k] != null && !E.TRANSITIONS.includes(tr[k])) add('transitions', 'error', `Unknown transition "${tr[k]}" (${k}).`, { hint: 'Use "cut" or "fade".' });
    const d = tr[k + '_dur'];
    if (d != null && (!E.isNum(d) || d < 0 || (E.isNum(dur) && d > dur / 2))) add('transitions', 'error', `Transition ${k}_dur ${d} is invalid (must be 0..${(dur / 2).toFixed(1)}).`);
  }

  /* ----- per-character static checks ----- */
  for (const inst of scene.characters || []) {
    const sheet = sheets[inst.ref];
    if (!sheet) { add('appearance', 'error', `Character "${inst.id}" references missing sheet "${inst.ref}".`, { target: inst.id }); continue; }
    const sheetParts = sheet.parts || [];
    const present = sheetParts.filter((p) => !(inst.omit || []).includes(p));
    const missing = required.filter((p) => !present.includes(p));
    if (missing.length) add('missing_parts', 'error', `Character "${inst.id}" is missing body parts: ${missing.join(', ')}.`, { target: inst.id, hint: `Add ${missing.join(', ')} to characters/${inst.ref}.json "parts" and remove from the scene "omit".` });
    const joints = (sheet.rig && sheet.rig.joints) || [];
    const mj = E.REQUIRED_JOINTS.filter((j) => !joints.includes(j));
    if (mj.length) add('rig', 'error', `Rig of "${inst.ref}" lacks joints: ${mj.join(', ')}.`, { target: inst.ref, hint: `Add ${mj.join(', ')} to characters/${inst.ref}.json rig.joints.` });
    const ap = inst.appearance || {};
    if (ap.hair && ap.hair.style && ap.hair.style !== (sheet.hair || {}).style) add('hairstyle', 'error', `Hairstyle of "${inst.id}" is "${ap.hair.style}" but its character sheet says "${(sheet.hair || {}).style}".`, { target: inst.id, hint: 'Remove the scene appearance override so the sheet is used.' });
    if (sheet.hair && !E.HAIR_STYLES.includes(sheet.hair.style)) add('hairstyle', 'error', `Unsupported hair style "${sheet.hair.style}" on "${inst.ref}" (use ${E.HAIR_STYLES.join('/')}).`, { target: inst.ref });
    const same = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();
    if (ap.hair && ap.hair.color && !same(ap.hair.color, (sheet.hair || {}).color)) add('appearance', 'error', `Hair color of "${inst.id}" differs from its sheet (${ap.hair.color} vs ${(sheet.hair || {}).color}).`, { target: inst.id });
    if (ap.skin && !same(ap.skin, sheet.skin)) add('appearance', 'error', `Skin tone of "${inst.id}" differs from its sheet.`, { target: inst.id });
    for (const k of Object.keys(ap.outfit || {})) if (!same(ap.outfit[k], (sheet.outfit || {})[k])) add('appearance', 'error', `Outfit ${k} of "${inst.id}" differs from its sheet (${ap.outfit[k]} vs ${(sheet.outfit || {})[k]}).`, { target: inst.id });
    if (!(inst.clips || []).length) add('unfinished', 'error', `Character "${inst.id}" has no animation clips.`, { target: inst.id, hint: 'Add clips: [{start,end,action,from,to}].' });
    for (const c of inst.clips || []) {
      if (!E.isNum(c.start) || !E.isNum(c.end) || c.end <= c.start) add('rig', 'error', `Invalid clip timing on "${inst.id}" (${c.start}→${c.end}).`, { target: inst.id });
      if (c.action && !E.ACTIONS.includes(c.action)) add('glitches', 'error', `Unknown action "${c.action}" on "${inst.id}" (would silently idle).`, { target: inst.id, hint: 'Use ' + E.ACTIONS.join('/') });
      if (E.isNum(dur) && c.end > dur + 0.01) add('unfinished', 'warn', `Clip on "${inst.id}" ends at ${c.end}s after the scene (${dur}s).`, { target: inst.id });
      for (const [k, v] of Object.entries(c.pose || {})) if (!E.isNum(v) || Math.abs(v) > 200) add('rig', 'error', `Pose value ${k}=${v} on "${inst.id}" is not a sane joint angle.`, { target: inst.id, time: c.start });
      for (const pt of [c.from, c.to]) if (pt && !(Array.isArray(pt) && pt.length === 2 && pt.every(E.isNum))) add('rig', 'error', `Clip position on "${inst.id}" is not [x,y] numbers.`, { target: inst.id });
    }
  }

  /* ----- camera ----- */
  for (const k of scene.camera || []) {
    if (![k.t, k.x, k.y, k.zoom].every(E.isNum)) add('camera', 'error', 'Camera keyframe has non-numeric values.', { hint: 'Each keyframe: {t,x,y,zoom}.' });
    else if (k.zoom < 0.4 || k.zoom > 3.5) add('camera', 'error', `Camera zoom ${k.zoom} out of range 0.4–3.5 at t=${k.t}.`, { time: k.t });
    else if (k.x < 0 || k.x > E.WORLD.w || k.y < 0 || k.y > E.WORLD.h) add('camera', 'error', `Camera center (${k.x},${k.y}) is outside the world at t=${k.t}.`, { time: k.t });
  }

  /* ----- sampled geometry: floating, clipping, teleports, camera framing ----- */
  const sampleOk = E.isNum(dur) && dur > 0 && dur < 120 && (scene.camera || []).every((k) => [k.t, k.x, k.y, k.zoom].every(E.isNum));
  if (sampleOk) {
    const gy = bg && bg.ground ? bg.ground.y : E.WORLD.ground;
    const step = 1 / fps; const seen = new Set(); const flag = (key, fn) => { if (!seen.has(key)) { seen.add(key); fn(); } };
    let prev = null;
    for (let t = 0; t <= dur + 1e-6; t += step) {
      const g = E.geometryAt(scene, sheets, Math.min(t, dur));
      for (const c of g.chars) {
        if (!c.airborne && !c.seated && c.feet[1] < gy - 8) flag('cf' + c.id, () => add('floating', 'error', `Character "${c.id}" floats ${Math.round(gy - c.feet[1])}px above the ground at t=${t.toFixed(1)}s.`, { target: c.id, time: +t.toFixed(2), hint: `Set feet y >= ground y (${gy}).` }));
        if (c.feet[0] < -200 || c.feet[0] > E.WORLD.w + 200) flag('co' + c.id, () => add('camera', 'warn', `Character "${c.id}" leaves the world at t=${t.toFixed(1)}s.`, { target: c.id, time: +t.toFixed(2) }));
        for (const p of g.props) {
          if (!p.solid) continue; const inst = (scene.characters || []).find((x) => x.id === c.id);
          if (c.seated && ['chair', 'bench'].includes(p.type)) continue; if (inst && inst.ignoreCollision) continue;
          const w = c.bbox[2] - c.bbox[0]; const ox = overlap1(c.bbox[0], c.bbox[2], p.bbox[0], p.bbox[2]);
          if (ox / w > 0.5 && Math.abs(c.feet[1] - p.y) < 40 && overlap1(c.bbox[1], c.bbox[3], p.bbox[1], p.bbox[3]) > 20) flag(`cl${c.id}${p.id}`, () => add('clipping', 'error', `Character "${c.id}" clips through solid "${p.id}" at t=${t.toFixed(1)}s.`, { target: c.id, time: +t.toFixed(2), hint: `Route "${c.id}" around "${p.id}" or move the prop.` }));
        }
        if (c.speaking) { const cx = (c.bbox[0] + c.bbox[2]) / 2, cy = (c.bbox[1] + c.bbox[3]) / 2; const v = g.view;
          if (cx < v[0] || cx > v[2] || cy < v[1] || cy > v[3]) flag('cs' + c.id + Math.floor(t), () => add('camera', 'error', `Speaker "${c.id}" is outside the camera frame at t=${t.toFixed(1)}s.`, { target: c.id, time: +t.toFixed(2), hint: 'Adjust camera keyframes to keep the speaker in view.' })); }
      }
      for (let i = 0; i < g.chars.length; i++) for (let j = i + 1; j < g.chars.length; j++) {
        const a = g.chars[i], b = g.chars[j]; const ox = overlap1(a.bbox[0], a.bbox[2], b.bbox[0], b.bbox[2]) / Math.min(a.bbox[2] - a.bbox[0], b.bbox[2] - b.bbox[0]);
        if (ox > 0.7 && Math.abs(a.feet[1] - b.feet[1]) < 30) flag(`cc${a.id}${b.id}`, () => add('clipping', 'warn', `Characters "${a.id}" and "${b.id}" overlap at t=${t.toFixed(1)}s.`, { time: +t.toFixed(2) }));
      }
      for (const p of g.props) {
        if (p.ref.onGround === false || p.restsOn || ['cloud', 'sun', 'circle', 'window'].includes(p.type)) continue;
        if (p.y < gy - 8) flag('pf' + p.id, () => add('floating', 'error', `Prop "${p.id}" (${p.type}) floats ${Math.round(gy - p.y)}px above the ground.`, { target: p.id, hint: `Set its y to ${gy} or mark "onGround": false / "restsOn".` }));
      }
      if (prev) for (const c of g.chars) { const pc = prev.chars.find((x) => x.id === c.id); if (pc && Math.hypot(c.feet[0] - pc.feet[0], c.feet[1] - pc.feet[1]) > 140) flag('tp' + c.id + Math.floor(t * 2), () => add('glitches', 'error', `Character "${c.id}" teleports ${Math.round(Math.hypot(c.feet[0] - pc.feet[0], c.feet[1] - pc.feet[1]))}px in one frame at t=${t.toFixed(2)}s.`, { target: c.id, time: +t.toFixed(2), hint: 'Make clip "from" equal the previous clip "to" (no position jumps).' })); }
      prev = g;
    }
  }

  /* ----- measured frame analysis (real rendered pixels) ----- */
  const stats = {};
  if (analysis && analysis.frames && analysis.frames.length) {
    const fr = analysis.frames; const lums = fr.map((f) => f.lum).sort((a, b) => a - b); const med = lums[Math.floor(lums.length / 2)];
    stats.frames = fr.length; stats.medianLum = +med.toFixed(3);
    const tin0 = tr.in === 'fade' ? (tr.in_dur || 0.4) : 0, tout0 = tr.out === 'fade' ? (tr.out_dur || 0.4) : 0;
    const blank = fr.filter((f, i) => f.std < 0.012 && !(tin0 && i / fps < tin0) && !(tout0 && i / fps > dur - tout0 - 1e-6)).length;
    if (blank) add('artifacts', 'error', `${blank} rendered frame(s) are blank/uniform.`, { hint: 'Check background, camera and lighting.' });
    if (med < 0.1) add('lighting', 'error', `Rendered frames are too dark (median luminance ${med.toFixed(2)}).`, { hint: 'Raise lighting.ambient or brighten the background.' });
    if (med > 0.93) add('lighting', 'error', `Rendered frames are blown out (median luminance ${med.toFixed(2)}).`);
    for (const w of analysis.warnings || []) add('artifacts', 'error', 'Renderer warning: ' + w, { hint: 'Fix the object/rig the warning refers to.' });
    const tin = tr.in === 'fade' ? (tr.in_dur || 0.4) : 0, tout = tr.out === 'fade' ? (tr.out_dur || 0.4) : 0;
    const diffs = fr.map((f, i) => ({ d: f.diff, i, t: i / fps })).filter((x) => x.i > 0 && !(tin && x.t <= tin + 0.15) && !(tout && x.t >= dur - tout - 0.15));
    const sd = diffs.map((x) => x.d).sort((a, b) => a - b); const md = sd.length ? sd[Math.floor(sd.length / 2)] : 0;
    stats.medianDiff = +md.toFixed(4); stats.maxDiff = +(sd[sd.length - 1] || 0).toFixed(4);
    let n = 0; for (const x of diffs) if (x.d > Math.max(0.1, md * 8)) { if (n++ < 5) add('glitches', 'error', `Frame discontinuity at t=${x.t.toFixed(2)}s (pixel change ${(x.d * 100).toFixed(1)}%, typical ${(md * 100).toFixed(2)}%).`, { time: +x.t.toFixed(2), hint: 'Look for popping props, camera jumps or teleporting characters.' }); }
  } else stats.note = 'No rendered frames analysed.';

  const checks = CHECKS.map((name) => { const own = issues.filter((i) => i.check === name); return { name, passed: !own.some((i) => i.severity === 'error'), errors: own.filter((i) => i.severity === 'error').length, warnings: own.filter((i) => i.severity === 'warn').length }; });
  return { passed: !issues.some((i) => i.severity === 'error'), issues, checks, stats };
}
