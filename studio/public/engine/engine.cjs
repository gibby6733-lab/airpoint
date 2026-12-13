/* AI Animation Studio — "Stagehand" 2D scene engine.
   Shared by the browser (live preview), Playwright (frame rendering) and Node (QC geometry checks). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StageEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const WORLD = { w: 1600, h: 900, ground: 700 };
  const REQUIRED_PARTS = ['head', 'torso', 'armL', 'armR', 'legL', 'legR'];
  const REQUIRED_JOINTS = ['neck', 'shoulderL', 'shoulderR', 'hipL', 'hipR'];
  const SOLID_TYPES = ['desk', 'box', 'bench', 'wall', 'table', 'board', 'locker', 'counter', 'car'];
  const OBJECT_TYPES = ['rect', 'circle', 'building', 'tree', 'cloud', 'hill', 'door', 'window', 'desk', 'chair', 'board', 'lamp', 'box', 'ball', 'bench', 'locker', 'table', 'sun', 'fence', 'bush', 'car', 'sign', 'wall'];
  const ACTIONS = ['idle', 'walk', 'run', 'wave', 'jump', 'talk', 'sit', 'point'];
  const HAIR_STYLES = ['short', 'spiky', 'long', 'cap', 'bald', 'ponytail', 'bun'];
  const TRANSITIONS = ['cut', 'fade'];

  const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, u) => a + (b - a) * u;
  const smooth = (u) => u * u * (3 - 2 * u);

  /* ---------- character resolution ---------- */
  function resolveChar(inst, sheets) {
    const sheet = (sheets && sheets[inst.ref]) || null;
    const ov = inst.appearance || {};
    const sh = sheet || {};
    const appearance = {
      skin: ov.skin || sh.skin || '#f1c27d',
      hair: Object.assign({ style: 'short', color: '#3b2a1a' }, sh.hair || {}, ov.hair || {}),
      outfit: Object.assign({ top: '#4c6ef5', bottom: '#2b2d42', shoes: '#111' }, sh.outfit || {}, ov.outfit || {}),
    };
    const sheetParts = sh.parts || REQUIRED_PARTS;
    const omit = inst.omit || [];
    const parts = new Set(sheetParts.filter((p) => !omit.includes(p)));
    return { sheet, appearance, parts, height: (sh.height || 180) * (inst.scale || 1), name: sh.name || inst.id };
  }

  /* ---------- animation state ---------- */
  function actionPose(action, ph, u) {
    const s = Math.sin(ph), c = Math.cos(ph);
    switch (action) {
      case 'walk': return { legL: s * 30, legR: -s * 30, armL: -s * 26, armR: s * 26, torso: 2, head: 0, yoff: -Math.abs(c) * 4 };
      case 'run': return { legL: s * 50, legR: -s * 50, armL: -s * 55, armR: s * 55, torso: 10, head: 0, yoff: -Math.abs(c) * 10 };
      case 'wave': return { armR: 150 + Math.sin(ph * 2) * 22, armL: 4, legL: 0, legR: 0, head: 4 };
      case 'point': return { armR: 85, armL: 4, head: 4 };
      case 'jump': { const h = Math.sin(clamp(u, 0, 1) * Math.PI); return { armL: 150, armR: 150, legL: 25 * h, legR: -25 * h, yoff: -h * 120, airborne: h > 0.05 }; }
      case 'sit': return { legL: 88, legR: 88, armL: 20, armR: 20, yoff: 30, seated: true };
      case 'talk': return { armR: 28 + s * 18, armL: 8, head: s * 3 };
      default: return { armL: Math.sin(ph * 0.8) * 4, armR: -Math.sin(ph * 0.8) * 4, yoff: Math.sin(ph * 0.8) * 1.2 };
    }
  }

  function charStateAt(inst, t, scene) {
    const clips = (inst.clips || []).slice().sort((a, b) => a.start - b.start);
    let pos = [inst.x, inst.y], facing = inst.facing || 1, action = 'idle', ph = 0, u = 0, active = null, override = null;
    for (const c of clips) {
      if (t < c.start) break;
      const from = c.from || pos, to = c.to || from;
      const dur = Math.max(1e-6, c.end - c.start);
      const uu = clamp((t - c.start) / dur, 0, 1);
      const e = c.ease === 'smooth' ? smooth(uu) : uu;
      if (t < c.end) {
        pos = [lerp(from[0], to[0], e), lerp(from[1], to[1], e)];
        action = c.action || 'idle'; u = uu; active = c; override = c.pose || null;
        const dx = to[0] - from[0];
        facing = c.facing || (dx > 1 ? 1 : dx < -1 ? -1 : facing);
        ph = (t - c.start) * (action === 'run' ? 14 : action === 'walk' ? 8 : action === 'wave' ? 6 : 3);
        break;
      }
      pos = to; if (c.facing) facing = c.facing; else { const dx = to[0] - from[0]; if (dx > 1) facing = 1; else if (dx < -1) facing = -1; }
    }
    if (!active) { ph = t * 3; }
    const speaking = ((scene && scene.dialogue) || []).some((d) => d.speaker === inst.id && t >= d.t && t < d.t + (d.dur || 2));
    let pose = actionPose(action, ph, u);
    if (speaking && !['walk', 'run', 'jump'].includes(action)) pose = Object.assign({}, pose, actionPose('talk', t * 7, 0), { yoff: pose.yoff || 0, seated: pose.seated });
    if (override) pose = Object.assign({}, pose, override);
    return { pos, facing, action, pose, speaking, airborne: !!pose.airborne, seated: !!pose.seated };
  }

  /* ---------- geometry (shared with QC) ---------- */
  function cameraAt(scene, t) {
    const ks = (scene.camera || []).slice().sort((a, b) => a.t - b.t);
    let cam = { x: WORLD.w / 2, y: WORLD.h / 2, zoom: 1 };
    if (!ks.length) return cam;
    if (t <= ks[0].t) return Object.assign({}, cam, ks[0]);
    for (let i = 0; i < ks.length - 1; i++) {
      const a = ks[i], b = ks[i + 1];
      if (t >= a.t && t <= b.t) {
        const u = smooth(clamp((t - a.t) / Math.max(1e-6, b.t - a.t), 0, 1));
        return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), zoom: lerp(a.zoom, b.zoom, u) };
      }
    }
    return Object.assign({}, cam, ks[ks.length - 1]);
  }
  function viewRect(cam) { const w = WORLD.w / cam.zoom, h = (WORLD.w * 9 / 16) / cam.zoom; return [cam.x - w / 2, cam.y - h / 2, cam.x + w / 2, cam.y + h / 2]; }
  function charBBox(inst, res, st) {
    const h = res.height, w = h * 0.36;
    const x = st.pos[0], y = st.pos[1] + (st.pose.yoff || 0) * (res.height / 192);
    return [x - w / 2, y - h, x + w / 2, y];
  }
  function propBBox(o) {
    if (o.type === 'circle' || o.type === 'sun' || o.type === 'cloud') { const r = o.r || (o.w ? o.w / 2 : 40); return [o.x - r, o.y - r, o.x + r, o.y + r]; }
    return [o.x - (o.w || 60) / 2, o.y - (o.h || 60), o.x + (o.w || 60) / 2, o.y];
  }
  function geometryAt(scene, sheets, t) {
    const cam = cameraAt(scene, t);
    const chars = (scene.characters || []).map((inst) => {
      const res = resolveChar(inst, sheets), st = charStateAt(inst, t, scene);
      return { id: inst.id, bbox: charBBox(inst, res, st), feet: st.pos.slice(), action: st.action, airborne: st.airborne, seated: st.seated, speaking: st.speaking, facing: st.facing };
    });
    const props = (scene.props || []).map((o) => ({ id: o.id || o.type, type: o.type, bbox: propBBox(o), solid: o.solid != null ? !!o.solid : SOLID_TYPES.includes(o.type), onGround: o.onGround !== false, restsOn: o.restsOn, y: o.y, ref: o }));
    return { cam, view: viewRect(cam), chars, props };
  }

  /* ---------- drawing ---------- */
  function shade(hex, amt) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return hex || '#888';
    const n = parseInt(m[1], 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    r = clamp(Math.round(r + amt), 0, 255); g = clamp(Math.round(g + amt), 0, 255); b = clamp(Math.round(b + amt), 0, 255);
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }

  function drawObject(ctx, o, warn) {
    const c = o.color || '#8a8fa3', w = o.w || 60, h = o.h || 60, x = o.x, y = o.y;
    if (![x, y].every(isNum)) { warn('non-finite position on object ' + (o.id || o.type)); return; }
    if (!OBJECT_TYPES.includes(o.type)) { warn('unknown object type "' + o.type + '"'); ctx.fillStyle = '#ff00ff'; ctx.fillRect(x - w / 2, y - h, w, h); return; }
    ctx.save();
    ctx.fillStyle = c; ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2;
    switch (o.type) {
      case 'circle': case 'sun': ctx.beginPath(); ctx.arc(x, y, o.r || w / 2, 0, 7); ctx.fill(); break;
      case 'ball': ctx.beginPath(); ctx.arc(x, y - (o.r || w / 2), o.r || w / 2, 0, 7); ctx.fill(); ctx.stroke(); break;
      case 'cloud': { const r = o.r || w / 4; ctx.globalAlpha = 0.92; ctx.beginPath(); ctx.arc(x - r, y, r, 0, 7); ctx.arc(x, y - r * 0.5, r * 1.2, 0, 7); ctx.arc(x + r, y, r, 0, 7); ctx.fill(); break; }
      case 'hill': ctx.beginPath(); ctx.ellipse(x, y, w / 2, h, 0, Math.PI, 0); ctx.fill(); break;
      case 'tree': ctx.fillStyle = '#5b3b24'; ctx.fillRect(x - w * 0.07, y - h * 0.4, w * 0.14, h * 0.4); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y - h * 0.65, h * 0.38, 0, 7); ctx.fill(); break;
      case 'bush': ctx.beginPath(); ctx.ellipse(x, y - h / 2, w / 2, h / 2, 0, 0, 7); ctx.fill(); break;
      case 'building': {
        ctx.fillRect(x - w / 2, y - h, w, h); ctx.fillStyle = shade(c, -25); ctx.fillRect(x - w / 2 - 6, y - h - 12, w + 12, 12);
        if (o.windows !== false) { ctx.fillStyle = 'rgba(255,238,170,.85)'; const cols = Math.max(2, Math.floor(w / 70)), rows = Math.max(1, Math.floor((h - 60) / 80)); for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) ctx.fillRect(x - w / 2 + 20 + i * ((w - 40) / cols), y - h + 24 + j * 80, (w - 40) / cols - 16, 44); }
        break;
      }
      case 'wall': case 'rect': ctx.fillRect(x - w / 2, y - h, w, h); break;
      case 'door': ctx.fillRect(x - w / 2, y - h, w, h); ctx.fillStyle = '#d9b46a'; ctx.beginPath(); ctx.arc(x + w * 0.3, y - h * 0.45, 4, 0, 7); ctx.fill(); break;
      case 'window': ctx.fillStyle = '#9fd3ff'; ctx.fillRect(x - w / 2, y - h, w, h); ctx.strokeStyle = shade(c, -30); ctx.lineWidth = 5; ctx.strokeRect(x - w / 2, y - h, w, h); ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x, y); ctx.moveTo(x - w / 2, y - h / 2); ctx.lineTo(x + w / 2, y - h / 2); ctx.stroke(); break;
      case 'desk': case 'table': ctx.fillRect(x - w / 2, y - h, w, h * 0.18); ctx.fillStyle = shade(c, -30); ctx.fillRect(x - w / 2 + 6, y - h * 0.82, 8, h * 0.82); ctx.fillRect(x + w / 2 - 14, y - h * 0.82, 8, h * 0.82); break;
      case 'chair': ctx.fillRect(x - w / 2, y - h * 0.5, w, h * 0.12); ctx.fillRect(x - w / 2, y - h, w * 0.14, h * 0.55); ctx.fillStyle = shade(c, -30); ctx.fillRect(x - w / 2 + 3, y - h * 0.38, 6, h * 0.38); ctx.fillRect(x + w / 2 - 9, y - h * 0.38, 6, h * 0.38); break;
      case 'bench': ctx.fillRect(x - w / 2, y - h * 0.5, w, h * 0.14); ctx.fillStyle = shade(c, -30); ctx.fillRect(x - w / 2 + 8, y - h * 0.4, 8, h * 0.4); ctx.fillRect(x + w / 2 - 16, y - h * 0.4, 8, h * 0.4); break;
      case 'board': ctx.fillStyle = '#e9e9e9'; ctx.fillRect(x - w / 2 - 6, y - h - 6, w + 12, h + 12); ctx.fillStyle = c === '#8a8fa3' ? '#1f3b2d' : c; ctx.fillRect(x - w / 2, y - h, w, h); break;
      case 'lamp': ctx.fillStyle = '#444'; ctx.fillRect(x - 4, y - h, 8, h); ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(x, y - h, 16, 0, 7); ctx.fill(); break;
      case 'box': case 'locker': ctx.fillRect(x - w / 2, y - h, w, h); ctx.strokeRect(x - w / 2, y - h, w, h); break;
      case 'fence': for (let i = 0; i < Math.floor(w / 30); i++) ctx.fillRect(x - w / 2 + i * 30, y - h, 14, h); ctx.fillRect(x - w / 2, y - h * 0.7, w, 8); break;
      case 'sign': ctx.fillStyle = '#555'; ctx.fillRect(x - 4, y - h, 8, h); ctx.fillStyle = c; ctx.fillRect(x - w / 2, y - h, w, h * 0.4); break;
      case 'car': rr(ctx, x - w / 2, y - h * 0.7, w, h * 0.5, 14); ctx.fill(); rr(ctx, x - w * 0.28, y - h, w * 0.56, h * 0.4, 12); ctx.fill(); ctx.fillStyle = '#111'; [-0.3, 0.3].forEach((k) => { ctx.beginPath(); ctx.arc(x + w * k, y - h * 0.18, h * 0.18, 0, 7); ctx.fill(); }); break;
    }
    ctx.restore();
  }

  function limb(ctx, x, y, w, len, deg, color) {
    ctx.save(); ctx.translate(x, y); ctx.rotate((deg * Math.PI) / 180);
    ctx.fillStyle = color; rr(ctx, -w / 2, -2, w, len + 2, w * 0.35); ctx.fill(); ctx.restore();
  }

  function drawCharacter(ctx, inst, res, st, warn) {
    const { appearance: ap, parts } = res; const k = res.height / 192; const p = st.pose;
    const nums = [st.pos[0], st.pos[1], k];
    if (!nums.every(isNum)) { warn('non-finite transform on character ' + inst.id); return; }
    const joints = (res.sheet && res.sheet.rig && res.sheet.rig.joints) || REQUIRED_JOINTS;
    const j = (n) => { if (!joints.includes(n)) warn('rig joint "' + n + '" missing on ' + inst.id); };
    ctx.save(); ctx.translate(st.pos[0], st.pos[1] + (p.yoff || 0) * k); ctx.scale(st.facing * k, k);
    ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(0, 0, 34, 7, 0, 0, 7); ctx.fill();
    const sk = ap.skin, top = ap.outfit.top, bot = ap.outfit.bottom, shoe = ap.outfit.shoes;
    const A = (n, d) => { const v = p[n]; return isNum(v) ? v : d; };
    if (parts.has('legL')) { j('hipL'); limb(ctx, -14, -72, 24, 72, A('legL', 0), bot); limb(ctx, -14, -4, 26, 8, A('legL', 0), shoe); }
    if (parts.has('legR')) { j('hipR'); limb(ctx, 14, -72, 24, 72, A('legR', 0), bot); limb(ctx, 14, -4, 26, 8, A('legR', 0), shoe); }
    ctx.save(); ctx.translate(0, -72); ctx.rotate(((A('torso', 0)) * Math.PI) / 180); ctx.translate(0, 72);
    if (parts.has('armL')) { j('shoulderL'); limb(ctx, -38, -136, 17, 64, A('armL', 0), top); limb(ctx, -38, -136 + 58, 17, 12, A('armL', 0), sk); }
    if (parts.has('torso')) { ctx.fillStyle = top; rr(ctx, -31, -142, 62, 72, 8); ctx.fill(); }
    if (parts.has('armR')) { j('shoulderR'); limb(ctx, 38, -136, 17, 64, A('armR', 0), top); limb(ctx, 38, -136 + 58, 17, 12, A('armR', 0), sk); }
    if (parts.has('head')) {
      j('neck');
      ctx.save(); ctx.translate(0, -142); ctx.rotate((A('head', 0) * Math.PI) / 180);
      const hs = ap.hair.style, hc = ap.hair.color;
      if (hs === 'long') { ctx.fillStyle = hc; rr(ctx, -30, -50, 60, 78, 12); ctx.fill(); }
      ctx.fillStyle = sk; rr(ctx, -26, -50, 52, 50, 10); ctx.fill();
      ctx.fillStyle = '#1b1b1b'; ctx.beginPath(); ctx.arc(8, -28, 3.2, 0, 7); ctx.arc(-8, -28, 3.2, 0, 7); ctx.fill();
      ctx.strokeStyle = '#6b2f2f'; ctx.lineWidth = 3; ctx.beginPath();
      if (st.speaking) { ctx.ellipse(0, -13, 7, 3 + Math.abs(Math.sin(Date.now ? 0 : 0)) * 0 + 3 * Math.abs(Math.sin(st.pos[0] * 0 + (inst._mt || 0))), 0, 0, 7); } else { ctx.moveTo(-7, -13); ctx.lineTo(7, -13); }
      ctx.stroke();
      ctx.fillStyle = hc;
      if (hs === 'short' || hs === 'long' || hs === 'ponytail' || hs === 'bun') { rr(ctx, -28, -58, 56, 18, 8); ctx.fill(); }
      if (hs === 'ponytail') { rr(ctx, -34, -44, 12, 44, 6); ctx.fill(); }
      if (hs === 'bun') { ctx.beginPath(); ctx.arc(0, -64, 11, 0, 7); ctx.fill(); }
      if (hs === 'spiky') { ctx.beginPath(); for (let i = 0; i < 5; i++) { const x0 = -26 + i * 13; ctx.moveTo(x0, -48); ctx.lineTo(x0 + 6.5, -72); ctx.lineTo(x0 + 13, -48); } ctx.fill(); rr(ctx, -27, -54, 54, 10, 4); ctx.fill(); }
      if (hs === 'cap') { ctx.fillStyle = hc; rr(ctx, -28, -62, 56, 20, 9); ctx.fill(); ctx.fillRect(2, -46, 34, 7); }
      ctx.restore();
    }
    ctx.restore(); ctx.restore();
  }

  function renderFrame(ctx, W, H, scene, sheets, t) {
    const warnings = [], warn = (m) => { if (!warnings.includes(m)) warnings.push(m); };
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    const cam = cameraAt(scene, t);
    if (![cam.x, cam.y, cam.zoom].every(isNum) || cam.zoom <= 0) { warn('invalid camera'); cam.x = 800; cam.y = 450; cam.zoom = 1; }
    const S = (W / WORLD.w) * cam.zoom;
    ctx.setTransform(S, 0, 0, S, W / 2 - cam.x * S, H / 2 - cam.y * S);
    const bg = scene.background || {}, ground = bg.ground || null, gy = ground ? ground.y : WORLD.ground;
    if (bg.sky) {
      const g = ctx.createLinearGradient(0, -400, 0, gy); const s = Array.isArray(bg.sky) ? bg.sky : [bg.sky, bg.sky];
      g.addColorStop(0, s[0]); g.addColorStop(1, s[s.length - 1]); ctx.fillStyle = g; ctx.fillRect(-2000, -1000, 5600, gy + 1000);
    }
    (bg.layers || []).forEach((o) => { const px = o.parallax != null ? o.parallax : 1; ctx.save(); ctx.translate((cam.x - 800) * (1 - px), 0); drawObject(ctx, o, warn); ctx.restore(); });
    if (ground) { ctx.fillStyle = ground.color || '#4b6b3c'; ctx.fillRect(-2000, gy, 5600, 2500); ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(-2000, gy, 5600, 6); }
    const items = [];
    (scene.props || []).forEach((o) => items.push({ y: o.y, f: () => drawObject(ctx, o, warn) }));
    (scene.characters || []).forEach((inst) => {
      const res = resolveChar(inst, sheets), st = charStateAt(inst, t, scene); inst._mt = t * 14;
      items.push({ y: st.pos[1], f: () => drawCharacter(ctx, inst, res, st, warn) });
    });
    items.sort((a, b) => (a.y || 0) - (b.y || 0)).forEach((i) => i.f());
    (scene.foreground || []).forEach((o) => drawObject(ctx, o, warn));
    const L = scene.lighting || {}; const amb = isNum(L.ambient) ? L.ambient : 1;
    if (!isNum(amb)) warn('invalid ambient light');
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (L.sun && isNum(L.sun.x)) { const g = ctx.createRadialGradient(L.sun.x * S + W / 2 - cam.x * S, L.sun.y * S + H / 2 - cam.y * S, 0, L.sun.x * S + W / 2 - cam.x * S, L.sun.y * S + H / 2 - cam.y * S, W * 0.6); g.addColorStop(0, `rgba(255,236,170,${0.35 * (L.sun.intensity == null ? 1 : L.sun.intensity)})`); g.addColorStop(1, 'rgba(255,236,170,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    if (amb < 1) { ctx.fillStyle = `rgba(0,0,0,${clamp(1 - amb, 0, 1)})`; ctx.fillRect(0, 0, W, H); }
    else if (amb > 1) { ctx.fillStyle = `rgba(255,255,255,${clamp((amb - 1) * 0.8, 0, 0.6)})`; ctx.fillRect(0, 0, W, H); }
    if (L.tint && L.tint.color) { ctx.globalAlpha = clamp(L.tint.alpha == null ? 0.15 : L.tint.alpha, 0, 0.6); ctx.fillStyle = L.tint.color; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    const tr = scene.transition || {}, dur = scene.duration || 0;
    const tin = tr.in === 'fade' ? (tr.in_dur || 0.4) : 0, tout = tr.out === 'fade' ? (tr.out_dur || 0.4) : 0;
    let fade = 0; if (tin && t < tin) fade = 1 - t / tin; if (tout && t > dur - tout) fade = Math.max(fade, (t - (dur - tout)) / tout);
    if (fade > 0) { ctx.fillStyle = `rgba(0,0,0,${clamp(fade, 0, 1)})`; ctx.fillRect(0, 0, W, H); }
    const d = (scene.dialogue || []).find((x) => t >= x.t && t < x.t + (x.dur || 2));
    if (d && d.text) {
      const fs = Math.round(H * 0.042); ctx.font = `600 ${fs}px Arial, Helvetica, sans-serif`;
      const sp = d.speaker ? (((scene.characters || []).find((c) => c.id === d.speaker) || {}).id) : ''; const name = d.speaker ? ((sheets && sheets[(((scene.characters || []).find((c) => c.id === d.speaker)) || {}).ref] || {}).name || d.speaker) : '';
      const line = (name ? name + ': ' : '') + d.text; const tw = Math.min(W * 0.9, ctx.measureText(line).width + 40);
      ctx.fillStyle = 'rgba(8,6,20,.78)'; rr(ctx, (W - tw) / 2, H - fs * 2.5, tw, fs * 1.7, 12); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(line, W / 2, H - fs * 1.65, tw - 24);
    }
    ctx.restore();
    return { warnings };
  }

  let _small = null;
  function analyzeCanvas(canvas, prevGray) {
    const gw = 64, gh = 36;
    if (!_small) { _small = (typeof OffscreenCanvas !== 'undefined') ? new OffscreenCanvas(gw, gh) : document.createElement('canvas'); _small.width = gw; _small.height = gh; }
    const sc = _small.getContext('2d', { willReadFrequently: true }); sc.drawImage(canvas, 0, 0, gw, gh);
    const d = sc.getImageData(0, 0, gw, gh).data; const gray = new Uint8Array(gw * gh); let sum = 0;
    for (let i = 0; i < gw * gh; i++) { const g = 0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2]; gray[i] = g; sum += g; }
    const mean = sum / gray.length; let v = 0, diff = 0;
    for (let i = 0; i < gray.length; i++) { v += (gray[i] - mean) ** 2; if (prevGray) diff += Math.abs(gray[i] - prevGray[i]); }
    return { lum: mean / 255, std: Math.sqrt(v / gray.length) / 255, diff: prevGray ? diff / gray.length / 255 : 0, gray };
  }

  return { WORLD, REQUIRED_PARTS, REQUIRED_JOINTS, SOLID_TYPES, OBJECT_TYPES, ACTIONS, HAIR_STYLES, TRANSITIONS, isNum, resolveChar, charStateAt, cameraAt, viewRect, geometryAt, renderFrame, analyzeCanvas, drawObject, drawCharacter, propBBox };
});
