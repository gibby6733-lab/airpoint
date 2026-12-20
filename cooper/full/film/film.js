// Case File #03: D.B. Cooper. Flat 2D stick figures inside a modelled 3D world (three.js), narrated, word-synced.
(() => {
  const SHQ = new URLSearchParams(location.search).get('short'), SHORT = !!SHQ, SA = SHORT ? +SHQ.split('-')[0] : 0, SB = SHORT ? +SHQ.split('-')[1] : 0;
  const W = SHORT ? innerWidth : 1920, H = SHORT ? innerHeight : 1080, FPS = 24, OFF = 3.0, TAU = Math.PI * 2, TOPY = SHORT ? 250 : 110;
  const TM = window.TIMING, NEND = TM[TM.length - 1].t1, END = OFF + NEND + 8;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = v => { v = clamp(v); return v * v * (3 - 2 * v); };
  const out = v => 1 - Math.pow(1 - clamp(v), 3);
  const mix = (a, b, v) => a + (b - a) * v;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const rn = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const gc = document.getElementById('g'), oc = document.getElementById('o'); oc.width = W; oc.height = H;
  const R = new THREE.WebGLRenderer({ canvas: gc, antialias: true, preserveDrawingBuffer: true });
  R.setSize(W, H, false); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.1; R.outputColorSpace = THREE.SRGBColorSpace;
  const o = oc.getContext('2d');

  // ---------- timing helpers
  TM.forEach(b => { b.t0 += OFF; b.t1 += OFF; b.words.forEach(w => { w.s += OFF; w.e += OFF; }); });
  const nrm = s => s.toLowerCase().replace(/[^a-z0-9$]/g, '');
  const kwT = (b, kw, n = 0) => { const k = nrm(kw); const m = b.words.filter(w => nrm(w.w) === k); return (m[n] || m[0] || b.words[0]).s; };

  // ---------- 3D helpers
  const std = (c, r = 0.7, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const emi = (c, i = 1) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: i });
  const box = (S, w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); S.add(m); return m; };
  const cyl = (r1, r2, h, mat, seg = 20) => new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat);
  const ctex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const glowTex = ctex(128, 128, (x, w, h) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  const glow = (S, p, c, s) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: c, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.position.copy(p); m.scale.set(s, s, 1); S.add(m); return m; };
  const mkS = (bg, fog, fd) => { const s = new THREE.Scene(); s.background = new THREE.Color(bg); if (fd) s.fog = new THREE.FogExp2(fog, fd); return s; };
  const pt = (S, c, i, d, x, y, z) => { const l = new THREE.PointLight(c, i, d, 1.5); l.position.set(x, y, z); S.add(l); return l; };

  // ---------- flat 2D stick figure (billboard, stepped poses)
  function Figure(S, cfg) {
    const sc = cfg.s || 1, cv = document.createElement('canvas'); cv.width = 512; cv.height = 768;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.6 * sc, 2.4 * sc), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.4, fog: false, toneMapped: false }));
    mesh.visible = false; S.add(mesh);
    const blob = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.2, fog: false })); blob.rotation.x = -Math.PI / 2; blob.scale.set(1.1 * sc, 0.55 * sc, 1); blob.visible = false; S.add(blob);
    const x = cv.getContext('2d'); let dirty = 1e9;
    const draw = (tt, P) => {
      const key = JSON.stringify(P); if (key === dirty) return; dirty = key;
      const dir = P.dir ?? cfg.dir ?? 1, yaw = P.yaw ?? 1, cx = 256;
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 512, 768); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#000';
      x.translate(cx, 384); x.rotate(P.tilt || 0); x.translate(-cx, -384);
      const bob = P.walk != null ? Math.abs(Math.sin(P.walk)) * 7 : Math.sin(tt * 1.6) * 1.5; x.translate(0, -bob);
      const noodle = (x0, y0, x1, y1, bend) => { x.lineWidth = 11; x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo((x0 + x1) / 2 + bend, (y0 + y1) / 2, x1, y1); x.stroke(); };
      const sw = P.walk != null ? Math.sin(P.walk) * 40 : 0, sh = dir * yaw * 6;
      if (P.pack) { x.fillStyle = '#4b5a3a'; x.lineWidth = 8; x.beginPath(); x.roundRect(cx - dir * 70 - 36, 300, 72, 160, 14); x.fill(); x.stroke(); }
      noodle(cx - 20 + sh, 520, cx - 24 + sh - sw * dir, 705, -6); noodle(cx + 20 + sh, 520, cx + 26 + sh + sw * dir, 705, 6);
      x.fillStyle = '#000'; for (const [fx, s2] of [[-24, -sw], [26, sw]]) { x.beginPath(); x.ellipse(cx + fx + sh + dir * yaw * 14 + s2 * dir, 710, 24, 11, 0, 0, TAU); x.fill(); }
      const up = P.arm || 0, wave = P.wave ? Math.sin(tt * 9) * 12 : 0, as = P.walk != null ? Math.sin(P.walk + Math.PI) * 30 : 0;
      const hand = (hx, hy) => { x.fillStyle = '#fff'; x.lineWidth = 8; x.beginPath(); x.arc(hx, hy, 15, 0, TAU); x.fill(); x.stroke(); };
      let farX = cx - dir * (30 * yaw + as * 0.4) - (1 - yaw) * 70, farY = 470;
      let sv = null; if (P.hold === 'shovel') { const d = P.dig || 0, T = [cx + dir * (170 - 60 * d), 700 - 150 * d], Hh = [cx - dir * 60, 380 + 20 * d], L = (u) => [Hh[0] + (T[0] - Hh[0]) * u, Hh[1] + (T[1] - Hh[1]) * u]; sv = { T, Hh, L, d };
        x.strokeStyle = '#8a5a2a'; x.lineWidth = 12; x.beginPath(); x.moveTo(Hh[0], Hh[1]); x.lineTo(T[0], T[1]); x.stroke();
        x.save(); x.translate(T[0], T[1]); x.rotate(Math.atan2(T[1] - Hh[1], T[0] - Hh[0])); x.fillStyle = '#9aa3ab'; x.strokeStyle = '#000'; x.lineWidth = 6; x.beginPath(); x.moveTo(0, -22); x.lineTo(60, -28); x.quadraticCurveTo(96, 0, 60, 28); x.lineTo(0, 22); x.closePath(); x.fill(); x.stroke();
        if (d > 0.45) { x.fillStyle = '#6b4a2a'; x.beginPath(); x.ellipse(52, -2, 36, 22, 0, 0, TAU); x.fill(); x.stroke(); } x.restore(); x.strokeStyle = '#000';
        [farX, farY] = L(0.55); }
      noodle(cx - 38, 316, farX, farY, -14); hand(farX, farY);
      let nx = cx + dir * ((24 + 80 * up) * yaw + as * 0.4) + (1 - yaw) * 70, ny = 478 - 150 * up + wave; if (sv) [nx, ny] = sv.L(0.25);
      noodle(cx + 38, 316, nx, ny, 14);
      const hold = P.hold;
      if (hold === 'case') { x.fillStyle = '#7a4a22'; x.lineWidth = 7; x.beginPath(); x.roundRect(nx - 44, ny + 12, 88, 64, 8); x.fill(); x.stroke(); }
      if (hold === 'folder') { x.fillStyle = '#e7dcc0'; x.lineWidth = 6; x.beginPath(); x.roundRect(nx - 40, ny - 18, 80, 100, 6); x.fill(); x.stroke(); }
      if (hold === 'flash') { x.fillStyle = '#444'; x.lineWidth = 6; x.beginPath(); x.roundRect(nx - 8, ny - 50, 22, 70, 6); x.fill(); x.stroke(); }
      hand(nx, ny);
      const tw = 128 - 22 * yaw, tx = cx - tw / 2 + dir * yaw * 6;
      x.fillStyle = cfg.suit; x.lineWidth = 8; x.beginPath(); x.roundRect(tx, 292, tw, 240, 26); x.fill(); x.stroke();
      x.fillStyle = cfg.trim || '#efe6d0'; x.lineWidth = 5; x.beginPath(); x.moveTo(tx + tw / 2, 296); x.lineTo(tx + tw / 2 - 26, 300); x.lineTo(tx + tw / 2 - 8, 326); x.closePath(); x.moveTo(tx + tw / 2, 296); x.lineTo(tx + tw / 2 + 26, 300); x.lineTo(tx + tw / 2 + 8, 326); x.closePath(); x.fill(); x.stroke();
      if (cfg.tie) { x.fillStyle = cfg.tie; x.lineWidth = 4; x.beginPath(); x.moveTo(tx + tw / 2, 322); x.lineTo(tx + tw / 2 + 12, 340); x.lineTo(tx + tw / 2 + 6, 420); x.lineTo(tx + tw / 2, 430); x.lineTo(tx + tw / 2 - 6, 420); x.lineTo(tx + tw / 2 - 12, 340); x.closePath(); x.fill(); x.stroke(); }
      x.save(); const nod = P.nod || 0; x.translate(cx, 290); x.rotate(dir * nod * 0.12); x.translate(-cx, -290 + nod * 12);
      x.fillStyle = '#fff'; x.lineWidth = 9; x.beginPath(); x.ellipse(cx, 178, 108, 112, 0, 0, TAU); x.fill(); x.stroke();
      if (cfg.hair) { x.fillStyle = cfg.hair; x.beginPath(); x.moveTo(150, 150); x.quadraticCurveTo(160, 62, cx, 64); x.quadraticCurveTo(352, 62, 362, 150); x.quadraticCurveTo(300, 112, cx, 116); x.quadraticCurveTo(212, 112, 150, 150); x.fill(); x.lineWidth = 7; x.stroke(); }
      if (cfg.hat === 'fedora') { x.fillStyle = cfg.hatc || '#40352a'; x.lineWidth = 8; x.beginPath(); x.roundRect(164, 56, 184, 68, 18); x.fill(); x.stroke(); x.beginPath(); x.roundRect(134, 112, 244, 18, 9); x.fill(); x.stroke(); }
      if (cfg.hat === 'cap') { x.fillStyle = cfg.hatc || '#c2503f'; x.lineWidth = 8; x.beginPath(); x.moveTo(150, 130); x.quadraticCurveTo(160, 56, cx, 58); x.quadraticCurveTo(352, 56, 362, 130); x.closePath(); x.fill(); x.stroke(); x.beginPath(); x.roundRect(cx + dir * 40 - 50, 118, 120, 16, 8); x.fill(); x.stroke(); }
      const fx = cx + dir * yaw * 64, sp = 38 * (1 - 0.5 * yaw);
      x.fillStyle = '#000'; x.lineWidth = 8;
      const eyes = yaw > 0.85 ? [fx + dir * 6] : [fx - sp, fx + sp];
      for (const ex of eyes) { if (cfg.glasses) { x.beginPath(); x.roundRect(ex - 30, 150, 60, 38, 13); x.fill(); } else { x.beginPath(); x.arc(ex, 172, 10, 0, TAU); x.fill(); } }
      if (cfg.glasses && eyes.length === 2) { x.beginPath(); x.moveTo(eyes[0] + 28, 162); x.lineTo(eyes[1] - 28, 162); x.stroke(); }
      for (const ex of eyes) { x.beginPath(); x.moveTo(ex - 26, 136 - (P.brow || 0) * 6); x.lineTo(ex + 26, 130 - (P.brow || 0) * 6); x.stroke(); }
      const mw = 40 * (1 - 0.35 * yaw), mx = fx + dir * yaw * 14; x.beginPath(); x.moveTo(mx - mw / 2, 236); x.quadraticCurveTo(mx, 236 + (P.mouth || 0) * 22, mx + mw / 2, 236); x.stroke();
      x.restore(); tex.needsUpdate = true;
    };
    const place = (px, py, pz, cam, rot) => { mesh.visible = true; blob.visible = true; mesh.position.set(px, py + 1.2 * sc, pz); blob.position.set(px, py + 0.02, pz); mesh.quaternion.copy(cam.quaternion); if (rot) mesh.rotateZ(rot); };
    const hide = () => { mesh.visible = false; blob.visible = false; };
    return { mesh, draw, place, hide };
  }

  // ---------- reusable models
  function makePlane(parent) {
    const g = new THREE.Group(); parent.add(g); const gear = new THREE.Group(); g.add(gear); g.userData.gear = gear;
    const sb = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, fog: false })); sb.rotation.x = -Math.PI / 2; sb.scale.set(30, 7, 1); sb.position.set(-4, 0.03, 0); gear.add(sb);
    const body = std(0xf2f5f6, 0.4, 0.05), red = std(0xc2232b, 0.4, 0.2), dark = std(0x1c262e, 0.5, 0.3), wm = std(0xaab6bf, 0.45, 0.2), nac = std(0x8c979f, 0.4, 0.3);
    const f = cyl(2.2, 2.2, 36, body, 28); f.rotation.z = Math.PI / 2; f.position.set(-2, 4.2, 0); g.add(f);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(2.2, 24, 16), body); nose.scale.set(2.6, 1, 1); nose.position.set(16, 4.2, 0); g.add(nose);
    const tail = cyl(1.0, 2.2, 12, body, 28); tail.rotation.z = Math.PI / 2; tail.position.set(-26, 4.9, 0); g.add(tail);
    const wsh = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.8, 3.6), emi(0x1a3a5a, 0.8)); wsh.position.set(19.0, 5.3, 0); g.add(wsh);
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(2.24, 2.24, 36, 32, 1, true), red); stripe.rotation.z = Math.PI / 2; stripe.position.set(-2, 3.4, 0); g.add(stripe);
    const fin = box(g, 8, 10, 0.4, red, -29, 10.5, 0); fin.geometry.translate(0, 0, 0); fin.rotation.z = 0; box(g, 6, 0.35, 15, wm, -33, 15.6, 0);
    for (const sg of [-1, 1]) {
      const sh = new THREE.Shape(); sh.moveTo(2, 0); sh.lineTo(-7, 0); sh.lineTo(-13.5, -16); sh.lineTo(-11, -16); sh.closePath();
      const gm = new THREE.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: false }); gm.rotateX(-Math.PI / 2); const wing = new THREE.Mesh(gm, wm); wing.scale.z = sg; wing.position.set(4, 2.4, sg * 1.8); g.add(wing);
      const eng = cyl(1.25, 1.1, 6, nac); eng.rotation.z = Math.PI / 2; eng.position.set(-25, 5.6, sg * 3.6); g.add(eng); const ink = new THREE.Mesh(new THREE.CircleGeometry(1.0, 16), dark); ink.rotation.y = Math.PI / 2; ink.position.set(-21.97, 5.6, sg * 3.6); g.add(ink);
      const lip = cyl(1.3, 1.3, 0.5, std(0xaab4ba, 0.3, 0.8)); lip.rotation.z = Math.PI / 2; lip.position.set(-21.9, 5.6, sg * 3.6); g.add(lip);
      box(g, 4, 0.3, 0.3, wm, -22, 5.2, sg * 2.5);
      const wh = cyl(0.6, 0.6, 0.5, std(0x080808, 0.9), 12); wh.rotation.x = Math.PI / 2; wh.position.set(3, 0.6, sg * 2.4); gear.add(wh); box(gear, 0.2, 2.2, 0.2, dark, 3, 1.6, sg * 2.3); const wh2 = wh.clone(); wh2.position.set(1.5, 0.6, sg * 2.4); gear.add(wh2);
    }
    const e3 = cyl(1.25, 1.1, 6, nac); e3.rotation.z = Math.PI / 2; e3.position.set(-30, 10, 0); g.add(e3); const ink3 = new THREE.Mesh(new THREE.CircleGeometry(1.0, 16), dark); ink3.rotation.y = Math.PI / 2; ink3.position.set(-26.97, 10, 0); g.add(ink3);
    const nw = cyl(0.5, 0.5, 0.4, std(0x080808, 0.9), 12); nw.rotation.x = Math.PI / 2; nw.position.set(15, 0.5, 0); gear.add(nw); box(gear, 0.2, 2.6, 0.2, dark, 15, 1.9, 0);
    for (let i = 0; i < 26; i++) for (const sg of [-1, 1]) box(g, 0.55, 0.65, 0.1, emi(0xffd98a, 1.4), 12 - i * 1.15, 5.2, sg * 2.22);
    box(g, 0.2, 0.2, 0.2, emi(0xff2a2a, 3), -34, 15.6, 7.5); box(g, 0.2, 0.2, 0.2, emi(0x2aff6a, 3), -34, 15.6, -7.5);
    return g;
  }
  function makeJet(parent) { const g = new THREE.Group(); parent.add(g); const m = std(0x59636b, 0.5, 0.4); const f = cyl(0.6, 0.6, 9, m, 12); f.rotation.z = Math.PI / 2; g.add(f); const n = cyl(0.6, 0.1, 3, m, 12); n.rotation.z = -Math.PI / 2; n.position.x = 6; g.add(n); box(g, 3, 0.1, 7, m, -0.5, 0, 0).rotation.y = 0.4; box(g, 2, 1.8, 0.1, m, -4.2, 1, 0); box(g, 0.2, 0.2, 0.2, emi(0xff3030, 3), -4.6, 0.3, 3); return g; }
  function rainSys(S, N, span, h) {
    const pos = new Float32Array(N * 6), seed = Array.from({ length: N }, (_, i) => [rn(i) * span - span / 2, rn(i + 7) * h, rn(i + 13) * span - span / 2, 14 + rn(i + 3) * 8]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xa8c4e8, transparent: true, opacity: 0.35, fog: false })); l.frustumCulled = false; S.add(l);
    return { l, upd: (T, cx, cz) => { for (let i = 0; i < N; i++) { const s = seed[i], y = ((s[1] - T * s[3]) % h + h) % h, X = cx + (((s[0] - T * 3) % span) + span * 1.5) % span - span / 2 + 0 * 0; pos.set([X, y, cz + s[2], X - 0.35, y + 1.3, cz + s[2]], i * 6); } g.attributes.position.needsUpdate = true; } };
  }
  function trees(S, n, rx, z0, z1, col, tall = 1, seed = 1, hole) {
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.26, 2.2, 6), std(0x4a3626, 0.9), n), crown = new THREE.InstancedMesh(new THREE.ConeGeometry(1.5, 5, 7), std(col, 0.9), n), d = new THREE.Object3D();
    for (let i = 0; i < n; i++) { let x = (rn(i * 3 + seed) - 0.5) * 2 * rx, z = mix(z0, z1, rn(i * 5 + seed + 1)); if (hole && Math.abs(x) < hole[0] && z > hole[1] && z < hole[2]) x += Math.sign(x || 1) * hole[0] * 1.6; const s = (0.8 + rn(i + seed) * 0.9) * tall; d.position.set(x, 1.1 * s, z); d.scale.set(s, s, s); d.updateMatrix(); trunk.setMatrixAt(i, d.matrix); d.position.y = 1.1 * s + 3.4 * s; d.updateMatrix(); crown.setMatrixAt(i, d.matrix); }
    S.add(trunk, crown);
  }

  // ======================================================================
  // SETS: each returns { S, cams:[templates], upd(ctx) }. ctx: T, b (beat), u (0..1 in beat), cam
  // ======================================================================
  const SETS = {};

  // ---- APRON (night, rain): also used for the tarmac beat, title card and end card
  SETS.apron = (() => {
    const S = mkS(0x0a1626, 0x0c1b2e, 0.014);
    S.add(new THREE.HemisphereLight(0x4a6fa0, 0x0a0f18, 0.9)); const mo = new THREE.DirectionalLight(0x8fb0e0, 0.9); mo.position.set(-20, 30, 20); S.add(mo);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), std(0x15263a, 0.18, 0.5)); g.rotation.x = -Math.PI / 2; S.add(g);
    for (let i = -8; i <= 8; i++) box(S, 0.35, 0.02, 60, std(0xd9b33a, 0.5), i * 7 + 3.5, 0.011, 6);
    const tx = ctex(1024, 128, (x, w, h) => { x.fillStyle = '#0d3a4a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) for (let j = 0; j < 4; j++) { x.fillStyle = rn(i * 4 + j) < 0.7 ? '#ffd27a' : '#1a2a3a'; x.fillRect(i * 17 + 3, 10 + j * 28, 12, 18); } });
    box(S, 90, 12, 10, new THREE.MeshStandardMaterial({ map: tx, emissiveMap: tx, emissive: 0xffffff, emissiveIntensity: 0.9, color: 0x1c4f63, roughness: 0.6 }), -6, 6, -34); box(S, 92, 1.2, 12, std(0xd8e4ea, 0.4), -6, 12.6, -34);
    box(S, 8, 4, 16, std(0x9fb4c0, 0.4, 0.3), 6, 3.2, -22); box(S, 5, 5, 5, std(0xb7c4cc, 0.5), 6, 3, -14);
    const plane = makePlane(S); plane.position.set(4, 0, -14); plane.rotation.y = 0.12; plane.scale.setScalar(1.0);
    pt(S, 0xe8f0ff, 400, 90, 4, 16, 6); pt(S, 0xffe0b0, 250, 70, -22, 8, 0); const nl = new THREE.PointLight(0xfff0c0, 60, 50, 1.6); nl.position.set(34, 4, -9); S.add(nl);
    for (const [lx, lz] of [[-14, 6], [10, 8], [30, 4], [-34, 2]]) { const p = cyl(0.12, 0.16, 9, std(0x2a3340, 0.5, 0.6)); p.position.set(lx, 4.5, lz); S.add(p); box(S, 1.6, 0.25, 0.7, emi(0xffc36a, 2), lx, 9.1, lz); glow(S, V(lx, 9, lz), 0xffa83a, 12); pt(S, 0xffb45a, 90, 38, lx, 8.6, lz); }
    for (let i = 0; i < 30; i++) for (const [z, c] of [[16, 0x3a8cff], [26, 0xffb040]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), emi(c, 3)); b.position.set(-60 + i * 4, 0.2, z); S.add(b); glow(S, b.position.clone().setY(0.4), c, 2.4); }
    const rain = rainSys(S, 900, 90, 30);
    const cooper = Figure(S, { suit: '#232832', tie: '#111', glasses: true, s: 0.95, dir: 1 });
    const pax = Array.from({ length: 7 }, (_, i) => Figure(S, { suit: ['#7a4a3a', '#3f6f8f', '#8a7a3a', '#5a3f6a', '#3f7f5f', '#8a3f4a', '#555'][i], hair: ['#3a2a1a', '#999', '#6b4426', null, '#222', '#a0522d', null][i], s: 0.9 + rn(i) * 0.12, dir: -1 }));
    const atts = Figure(S, { suit: '#0d6f78', hair: '#6b3a1c', s: 0.95, dir: -1 });
    return { S, rain, cams: [
      { p0: [-30, 3, 52], l0: [0, 4.5, -12], p1: [-18, 3.5, 48], l1: [2, 4.5, -12], fov: 38 },
      { p0: [48, 2, 34], l0: [14, 4.5, -12], p1: [40, 3, 30], l1: [8, 4.5, -12], fov: 38 },
      { p0: [-4, 2, 40], l0: [4, 4.5, -12], p1: [6, 2.4, 36], l1: [4, 4.5, -12], fov: 40 },
      { p0: [-34, 16, 50], l0: [4, 3, -12], p1: [-22, 14, 46], l1: [4, 3, -12], fov: 40 },
      { p0: [26, 2, 22], l0: [14, 4.2, -12], p1: [20, 2.5, 18], l1: [10, 4.2, -12], fov: 38 } ],
    upd(c) {
      rain.upd(c.T, c.cam.position.x, c.cam.position.z - 10);
      const tar = c.b && c.b.id === 'b09', ttl = c.mode === 'title', fin = c.mode === 'end', op = c.b && c.b.id === 'b01';
      cooper.hide(); pax.forEach(p => p.hide()); atts.hide();
      if (op || ttl) { const u = ttl ? 1 : out(c.tb / 9); cooper.draw(Math.floor(c.T * 12) / 12, { yaw: 1, walk: ttl ? null : (c.tb < 9 ? c.T * 7 : null), hold: 'case' }); cooper.place(mix(-24, -12, u), 0, ttl ? 6 : mix(8, 6, ease(c.tb / 9)), c.cam); }
      if (fin) { cooper.draw(Math.floor(c.T * 12) / 12, { yaw: 1, walk: null, hold: 'case' }); cooper.place(-12, 0, 6, c.cam); }
      if (tar) pax.forEach((p, i) => { const k = clamp((c.tb - i * 0.9) / 11); if (k <= 0) return; const t = Math.floor(c.T * 12) / 12; p.draw(t, { yaw: 1, dir: -1, walk: t * 5 + i, hold: i % 2 ? 'case' : null }); p.place(mix(21, -2, k), 0, 2 + (i % 3) * 1.4, c.cam); });
    } };
  })();

  // ---- COUNTER (interior)
  SETS.counter = (() => {
    const S = mkS(0x0b1a22, 0x0b1a22, 0.02);
    S.add(new THREE.HemisphereLight(0xcfe8ff, 0x3a2a1a, 0.9)); pt(S, 0xfff0d0, 45, 40, 0, 5, 2); pt(S, 0xffb878, 60, 30, -5, 3, -2);
    const ft = ctex(512, 512, (x, w, h) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#2b3a44' : '#3d4f5a'; x.fillRect(i * 64, j * 64, 64, 64); } }); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(5, 5);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.25, metalness: 0.3 })); fl.rotation.x = -Math.PI / 2; S.add(fl);
    const wt = ctex(1024, 512, (x, w, h) => { x.fillStyle = '#0f5a66'; x.fillRect(0, 0, w, h); x.fillStyle = '#0a3f49'; x.fillRect(0, 380, w, 132); x.fillStyle = '#c2232b'; x.fillRect(80, 90, 864, 150); x.fillStyle = '#fff'; x.font = '900 94px "Arial Black",Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('NORTHWEST ORIENT', 512, 166); x.font = '700 40px Arial'; x.fillStyle = '#ffd98a'; x.fillText('AIRLINES  ·  PORTLAND', 512, 300); });
    box(S, 18, 9, 0.4, new THREE.MeshStandardMaterial({ map: wt, roughness: 0.7 }), 0, 4.5, -7); box(S, 0.4, 9, 30, std(0x0d4d59, 0.7), -9, 4.5, -2);
    box(S, 8.6, 1.25, 1.6, std(0x6e4a2a, 0.45), 0, 0.62, -2.6); box(S, 8.8, 0.12, 1.8, std(0xd9d2c4, 0.3, 0.1), 0, 1.29, -2.6); box(S, 8.6, 0.12, 1.8, emi(0xffc36a, 0.6), 0, 0.08, -2.6);
    for (const lx of [-4, 4]) box(S, 1.6, 0.1, 5, emi(0xfff2d8, 2.2), lx, 6.6, -1);
    glow(S, V(0, 5.5, -1), 0xffe3b0, 14);
    for (let i = 0; i < 4; i++) { const m = box(S, 1.4, 2.2, 0.5, std(i % 2 ? 0x0d6f78 : 0xc2232b, 0.5), -7.4, 0.6, 0.5 + i * 1.3); m.rotation.y = 0.3; m.scale.set(0.9, 0.55, 1); }
    const tk = document.createElement('canvas'); tk.width = 1024; tk.height = 448; const tt = new THREE.CanvasTexture(tk); tt.colorSpace = THREE.SRGBColorSpace; tt.anisotropy = 8;
    const tx = tk.getContext('2d'); tx.fillStyle = '#efe6cf'; tx.fillRect(0, 0, 1024, 448); tx.fillStyle = '#c2232b'; tx.fillRect(0, 0, 1024, 92); tx.fillStyle = '#fff'; tx.font = '900 48px "Arial Black",Arial'; tx.textBaseline = 'middle'; tx.fillText('NORTHWEST ORIENT', 36, 48); tx.fillStyle = '#16212a'; tx.font = '900 78px "Arial Black",Arial'; tx.fillText('PORTLAND  →  SEATTLE', 36, 170); tx.font = '800 62px Arial'; tx.fillText('ONE WAY  ·  $20.00', 36, 270); tx.font = '800 56px Arial'; tx.fillText('PASSENGER: DAN COOPER', 36, 370); tt.needsUpdate = true;
    const tick = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.74, 0.03), [std(0xdcd3bd), std(0xdcd3bd), std(0xdcd3bd), std(0xdcd3bd), new THREE.MeshStandardMaterial({ map: tt, roughness: 0.55 }), std(0xdcd3bd)]); tick.position.set(-0.05, 1.38, -1.55); tick.rotation.set(-0.75, 0, 0); S.add(tick);
    const agent = Figure(S, { suit: '#0d6f78', tie: '#c2232b', hair: '#6b3a1c', s: 1.0, dir: -1 }), coop = Figure(S, { suit: '#232832', tie: '#111', glasses: true, s: 0.95, dir: 1 });
    return { S, cams: [
      { p0: [-2.5, 2.2, 11], l0: [0, 1.6, -2.4], p1: [0.3, 1.9, 5.5], l1: [0, 1.4, -2.4], fov: 32 },
      { p0: [0.6, 2.0, 2.4], l0: [-0.05, 1.3, -1.4], p1: [0.2, 1.8, 1.0], l1: [-0.05, 1.3, -1.5], fov: 30 },
      { p0: [-7, 2.4, 3], l0: [0, 1.6, -1], p1: [-5.5, 2.2, 2], l1: [0, 1.6, -1], fov: 34 } ],
    upd(c) { const t = Math.floor(c.T * 12) / 12; agent.draw(t, { yaw: 1, dir: -1, mouth: 0.4, nod: c.b.id === 'b02' && c.tb > 8 ? Math.sin((c.tb - 8) * 3) * 0.6 : 0 }); agent.place(1.6, 0, -4.0, c.cam); coop.draw(t, { yaw: 1, dir: 1, arm: c.b.id === 'b02' && c.tb > 3 && c.tb < 7 ? 1 : 0 }); coop.place(-1.4, 0, -0.3, c.cam); } };
  })();

  // ---- CABIN
  SETS.cabin = (() => {
    const S = mkS(0x080f18, 0x0b1622, 0.03);
    S.add(new THREE.HemisphereLight(0xaac8e8, 0x1a1208, 0.8)); pt(S, 0xffe8c0, 70, 30, 0, 2.6, 0); pt(S, 0xffd8a0, 50, 20, 0, 2.4, -6); pt(S, 0xffd8a0, 40, 20, 0, 2.4, -2);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(6, 40), std(0x2a2d36, 0.8)); fl.rotation.x = -Math.PI / 2; fl.position.z = -12; S.add(fl); box(S, 0.9, 0.02, 40, std(0x7a2229, 0.9), 0, 0.012, -12);
    for (const s of [-1, 1]) {
      box(S, 0.2, 3, 40, std(0xcfd6da, 0.5), s * 2.4, 1.5, -12); box(S, 0.3, 0.2, 40, std(0xdfe4e6, 0.4), s * 2.2, 2.75, -12);
      for (let i = 0; i < 20; i++) { box(S, 0.05, 0.62, 0.42, emi(0x2a5f9e, 1.2), s * 2.29, 1.45, 1 - i * 1.1); box(S, 0.04, 0.72, 0.52, std(0x16202a, 0.4), s * 2.3, 1.45, 1 - i * 1.1); }
      for (let i = 0; i < 22; i++) { const z = 1.4 - i * 1.1, fb = std(0x1c4f78, 0.85); for (const dx of [1.15, 1.75]) { box(S, 0.55, 0.45, 0.8, fb, s * dx, 0.5, z); box(S, 0.55, 1.15, 0.18, fb, s * dx, 0.95, z + 0.45); box(S, 0.55, 0.22, 0.2, std(0xe8e4d8, 0.8), s * dx, 1.55, z + 0.45); } }
      box(S, 1.4, 0.5, 40, std(0xe6e8e8, 0.5), s * 1.7, 3.0, -12);
    }
    box(S, 6, 0.2, 40, std(0xd8dcde, 0.6), 0, 3.3, -12); for (let i = 0; i < 10; i++) box(S, 0.6, 0.06, 1.4, emi(0xfff0d0, 1.8), 0, 3.15, 0.5 - i * 2.2);
    const nt = ctex(512, 320, (x, w, h) => { x.fillStyle = '#f1e8d2'; x.fillRect(0, 0, w, h); x.fillStyle = '#14202a'; x.font = '800 44px Arial'; x.textAlign = 'center'; x.fillText('MISS, I HAVE A BOMB', 256, 110); x.fillText('AND WOULD LIKE YOU', 256, 170); x.fillText('TO SIT BY ME', 256, 230); });
    const note = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.4, 0.015), [std(0xe9dfc8), std(0xe9dfc8), std(0xe9dfc8), std(0xe9dfc8), new THREE.MeshStandardMaterial({ map: nt, roughness: 0.6 }), std(0xe9dfc8)]); S.add(note);
    const bc = new THREE.Group(); S.add(bc); bc.position.set(-0.55, 1.02, -4.1); { box(bc, 0.9, 0.18, 0.6, std(0x5a3a1c, 0.6), 0, 0, 0); const lid = box(bc, 0.9, 0.05, 0.6, std(0x6a4524, 0.6), 0, 0.4, -0.3); lid.rotation.x = -1.2; lid.position.set(0, 0.28, -0.35); for (let i = 0; i < 6; i++) { const st = cyl(0.045, 0.045, 0.5, std(0xb02a22, 0.6), 10); st.rotation.z = Math.PI / 2; st.position.set(0, 0.12 + (i % 2) * 0.1, -0.2 + i * 0.08); bc.add(st); } box(bc, 0.5, 0.01, 0.03, std(0x111111), 0, 0.2, 0.28); box(bc, 0.03, 0.01, 0.4, std(0x1a3a8a), 0.2, 0.2, 0.1); }
    const coop = Figure(S, { suit: '#232832', tie: '#111', glasses: true, s: 0.8, dir: 1 }), att = Figure(S, { suit: '#0d6f78', trim: '#fff', hair: '#6b3a1c', s: 0.95, dir: -1 });
    return { S, cams: [
      { p0: [0.9, 1.8, 3.5], l0: [-0.3, 1.35, -5], p1: [0.3, 1.7, 0.2], l1: [-0.1, 1.35, -5], fov: 36 },
      { p0: [0.4, 1.6, -1.6], l0: [-0.3, 1.5, -5.2], p1: [0.1, 1.55, -2.6], l1: [-0.3, 1.5, -5.2], fov: 28 },
      { p0: [1.8, 2.4, 2], l0: [-1, 1.4, -6], p1: [1.3, 2.2, 0], l1: [-1, 1.4, -6], fov: 34 },
      { p0: [-0.2, 1.7, -2.2], l0: [-0.7, 1.15, -4.3], p1: [-0.4, 1.5, -3.2], l1: [-0.7, 1.15, -4.3], fov: 30 } ],
    upd(c) {
      const t = Math.floor(c.T * 12) / 12, id = c.b.id;
      att.draw(t, { yaw: 1, dir: -1, arm: id === 'b06' && c.T > kwT(c.b, 'note') - 0.6 ? 1 : 0, mouth: -0.3, brow: -0.6 }); att.place(0.5, 0, -5.0, c.cam);
      coop.draw(t, { yaw: 1, dir: 1, arm: id === 'b06' && c.T > kwT(c.b, 'note') - 1.2 && c.T < kwT(c.b, 'note') + 1 ? 1 : 0 }); coop.place(-1.1, 0.05, -5.4, c.cam);
      note.visible = id === 'b06' && c.T > kwT(c.b, 'note') - 0.2; const nu = out((c.T - kwT(c.b, 'note') + 0.2) / 1.2);
      note.position.set(mix(-0.8, 0.0, nu), mix(1.5, 1.6, nu), mix(-5.2, -3.6, nu)); note.quaternion.setFromEuler(new THREE.Euler(0, 0, mix(0.3, -0.05, nu))); note.quaternion.premultiply(c.cam.quaternion); note.scale.setScalar(mix(0.5, 1.3, nu));
      bc.visible = id === 'b07' || id === 'b08';
    } };
  })();

  // ---- SKY (flight)
  SETS.sky = (() => {
    const S = mkS(0x050a16, 0, 0);
    S.add(new THREE.HemisphereLight(0x4a6a9a, 0x0a0f18, 0.7)); const mo = new THREE.DirectionalLight(0xcfdcff, 2.4); mo.position.set(-30, 40, 60); S.add(mo); const fl2 = new THREE.DirectionalLight(0x6f8fd0, 1.0); fl2.position.set(40, 10, 40); S.add(fl2);
    const sp = new Float32Array(900 * 3); for (let i = 0; i < 900; i++) { const a = rn(i) * TAU, e = rn(i + 5) * 1.3 - 0.1, r = 220; sp.set([Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r + 20, Math.sin(a) * Math.cos(e) * r], i * 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); S.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.4, fog: false })));
    const plane = makePlane(S); plane.userData.gear.visible = false; for (const sg of [-1, 1]) { const ct = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 1.4, 90, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xbcd0f0, transparent: true, opacity: 0.12, side: THREE.DoubleSide, fog: false, depthWrite: false })); ct.rotation.z = Math.PI / 2; ct.position.set(-72, 5.6, sg * 3.6); plane.add(ct); }
    const jets = [makeJet(S), makeJet(S)];
    const stairs = new THREE.Group(); stairs.position.set(-30, 2.4, 0); plane.add(stairs); box(stairs, 1.8, 0.12, 1.2, std(0xaaaaaa, 0.5, 0.5), -0.9, 0, 0);
    const cl = []; for (let i = 0; i < 46; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: 0x1b2740, transparent: true, opacity: 0.55, fog: false })); m.scale.set(8 + rn(i) * 14, 1.2 + rn(i + 3) * 1.6, 5 + rn(i + 9) * 8); m.userData = [rn(i + 2) * 300, -6 - rn(i + 6) * 14, (rn(i + 4) - 0.5) * 120, 20 + rn(i + 8) * 24]; S.add(m); cl.push(m); }
    const rain = rainSys(S, 500, 60, 24);
    return { S, cams: [
      { p0: [0, 6, 62], l0: [0, 4, 0], p1: [14, 6, 56], l1: [2, 4, 0], fov: 38 },
      { p0: [-60, 10, 44], l0: [-14, 5, 0], p1: [-52, 9, 40], l1: [-12, 5, 0], fov: 38 },
      { p0: [56, 4, 36], l0: [8, 4, 0], p1: [48, 5, 32], l1: [6, 4, 0], fov: 38 },
      { p0: [-58, 6, 34], l0: [-24, 4, 0], p1: [-52, 6, 30], l1: [-22, 4, 0], fov: 38 } ],
    upd(c) {
      const T = c.T; plane.position.set(0, Math.sin(T * 0.5) * 0.3, 0); plane.rotation.z = Math.sin(T * 0.4) * 0.025; plane.rotation.x = Math.sin(T * 0.3) * 0.02;
      jets[0].position.set(-22 + Math.sin(T * 0.4) * 2, -4 + Math.sin(T * 0.7), 24); jets[1].position.set(-36 + Math.cos(T * 0.3) * 2, 3, -26 + Math.sin(T * 0.5)); jets[0].rotation.y = 0.15; jets[1].rotation.y = -0.15;
      cl.forEach(m => { const d = m.userData; m.position.set(((d[0] - T * d[3]) % 300 + 450) % 300 - 150, d[1], d[2]); });
      const open = c.b.id === 'b11' ? ease((c.T - kwT(c.b, 'lowered')) / 1.5) : (c.b.id === 'b10' ? 0 : 1); stairs.rotation.z = open * 1.2;
      rain.upd(T, c.cam.position.x, c.cam.position.z - 15); rain.l.visible = false;
    } };
  })();

  // ---- JUMP (dark forest, falling figure)
  SETS.jump = (() => {
    const S = mkS(0x04080e, 0x07101a, 0.012);
    S.add(new THREE.HemisphereLight(0x5a7aa0, 0x14201a, 1.6)); const mo = new THREE.DirectionalLight(0x9ab8e8, 1.4); mo.position.set(30, 50, 10); S.add(mo); glow(S, V(10, 60, -150), 0xcfe0ff, 70);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), std(0x0d1f17, 0.95)); g.rotation.x = -Math.PI / 2; S.add(g);
    trees(S, 700, 150, -260, 60, 0x0f2f20, 1.4, 4);
    const river = box(S, 14, 0.06, 500, new THREE.MeshStandardMaterial({ color: 0x1a3550, roughness: 0.15, metalness: 0.6, emissive: 0x0a1a2a, emissiveIntensity: 0.6 }), 60, 0.03, -100);
    for (let i = 0; i < 14; i++) glow(S, V(60 + (rn(i) - 0.5) * 8, 0.4, -200 + i * 24), 0x9ac0ff, 5);
    const jf = Figure(S, { suit: '#232832', tie: '#111', glasses: true, s: 1.0, dir: 1 });
    const can = new THREE.Mesh(new THREE.SphereGeometry(2.4, 18, 10, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xe8e2cc, roughness: 0.8, side: THREE.DoubleSide, emissive: 0x302c20, emissiveIntensity: 0.6 })); S.add(can);
    const rip = box(can, 0.5, 0.05, 2.4, std(0x050505), 0, 2.2, 0); rip.visible = false;
    const cords = new THREE.Group(); S.add(cords); const cs = []; for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 5), new THREE.MeshBasicMaterial({ color: 0xeeeeee, fog: false })); cords.add(m); cs.push(m); }
    const rain = rainSys(S, 800, 60, 40);
    const pos = u => V(mix(-10, 4, u), mix(70, 5, Math.pow(u, 0.9)), mix(-20, -42, u));
    return { S, jumpPos: pos, cams: [
      { rel: 1, p0: [10, 8, 22], l0: [0, 0, 0], p1: [8, 4, 16], l1: [0, 0, 0], fov: 38 },
      { rel: 1, p0: [-8, 3, 15], l0: [0, 2.5, 0], p1: [-6, 3, 12], l1: [0, 2.5, 0], fov: 36 },
      { rel: 1, p0: [14, 2, 26], l0: [0, 3, 0], p1: [10, 3, 22], l1: [0, 3, 0], fov: 38 },
      { rel: 0, p0: [-30, 34, 70], l0: [20, 4, -90], p1: [-18, 30, 55], l1: [28, 8, -90], fov: 44 } ],
    upd(c) {
      const id = c.b.id, u = clamp(c.tb / c.bd), p = pos(id === 'b13' ? 0.78 + u * 0.1 : (id === 'b12' ? u * 0.85 : 1));
      const show = id === 'b12' || id === 'b13'; jf.hide(); can.visible = false; cords.visible = false;
      if (show) { jf.draw(Math.floor(c.T * 12) / 12, { yaw: 0.2, dir: 1, arm: 1, pack: true, brow: 1, mouth: 0.8 }); jf.place(p.x, p.y, p.z, c.cam, Math.sin(c.T * 1.3) * 0.08); can.visible = true; can.position.set(p.x, p.y + 4.0, p.z); can.rotation.z = Math.sin(c.T) * 0.06; cords.visible = true; for (let i = 0; i < 10; i++) { const ang = i / 10 * TAU, A = V(p.x + Math.cos(ang) * 2.2, p.y + 3.95, p.z + Math.sin(ang) * 1.0), B = V(p.x + (i < 5 ? -0.15 : 0.15), p.y + 2.0, p.z); const m = cs[i]; m.position.copy(A).add(B).multiplyScalar(0.5); m.scale.set(1, A.distanceTo(B), 1); m.quaternion.setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()); } rip.visible = id === 'b13'; }
      rain.upd(c.T, c.cam.position.x, c.cam.position.z - 20);
    },
    curPos(c) { const id = c.b.id, u = clamp(c.tb / c.bd); return pos(id === 'b13' ? 0.78 + u * 0.1 : (id === 'b12' ? u * 0.85 : 1)); } };
  })();

  // ---- WOODS (day, overcast)
  SETS.woods = (() => {
    const S = mkS(0xa8b8b4, 0xa8b8b4, 0.018);
    S.add(new THREE.HemisphereLight(0xdfe8e4, 0x4a5a35, 1.1)); const su = new THREE.DirectionalLight(0xfff0d8, 1.2); su.position.set(-20, 30, 20); S.add(su);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), std(0x56683c, 0.95)); g.rotation.x = -Math.PI / 2; S.add(g);
    trees(S, 260, 40, -70, 14, 0x2f5a35, 1.2, 9, [6, -12, 6]);
    for (let i = 0; i < 40; i++) { const r = new THREE.Mesh(new THREE.SphereGeometry(0.4 + rn(i) * 0.5, 7, 5), std(0x707a70, 0.95)); r.position.set((rn(i + 2) - 0.5) * 40, 0.1, -40 + rn(i + 4) * 50); S.add(r); }
    const chute = new THREE.Group(); S.add(chute); chute.position.set(0, 0, -5); { const c1 = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8), std(0xeeeadc, 0.9)); c1.scale.set(2.4, 0.16, 1.9); c1.position.y = 0.15; chute.add(c1); for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), std(0xe5e0d0, 0.9)); f.scale.set(1, 0.3, 0.8); f.position.set((rn(i) - 0.5) * 3, 0.3, (rn(i + 4) - 0.5) * 2.4); chute.add(f); } }
    const srch = Array.from({ length: 5 }, (_, i) => Figure(S, { suit: ['#5a6a3a', '#3f5a7a', '#6a5a3a', '#4a4a4a', '#7a3f3f'][i], hat: 'cap', hatc: ['#c2503f', '#d9a441', '#3f7a7a', '#c2503f', '#555'][i], s: 0.95, dir: 1 }));
    const kids = [Figure(S, { suit: '#c2503f', hair: '#6b4426', s: 0.62, dir: 1 }), Figure(S, { suit: '#3f7a9a', hair: '#d9a441', s: 0.6, dir: 1 })];
    const fbi = Figure(S, { suit: '#2d3744', hat: 'fedora', tie: '#8a1f2a', s: 0.98, dir: 1 });
    return { S, cams: [
      { p0: [-16, 2.4, 8], l0: [0, 1.5, -10], p1: [-10, 2.2, 6], l1: [2, 1.5, -10], fov: 38 },
      { p0: [6, 1.2, 4], l0: [-2, 1.4, -9], p1: [3, 1.4, 2], l1: [-2, 1.4, -9], fov: 32 },
      { p0: [0, 14, 6], l0: [0, 0, -8], p1: [0, 10, 0], l1: [0, 0, -8], fov: 42 },
      { p0: [3.5, 1.1, 0.5], l0: [0, 0.6, -5], p1: [2.2, 1.0, -1.5], l1: [0, 0.5, -5], fov: 30 } ],
    upd(c) {
      const t = Math.floor(c.T * 12) / 12, id = c.b.id; srch.forEach(s => s.hide()); kids.forEach(k => k.hide()); fbi.hide(); chute.visible = id === 'b20';
      if (id === 'b14') srch.forEach((s, i) => { const u = c.tb * 0.35 + i * 0.2; s.draw(t, { yaw: 1, dir: 1, walk: t * 3.2 + i, arm: 0, hold: i % 2 ? 'flash' : null }); s.place(mix(-12, 8, (u % 1.6) / 1.6) , 0, -4 - i * 1.6, c.cam); });
      if (id === 'b20') { kids.forEach((k, i) => { k.draw(t, { yaw: 1, dir: i ? -1 : 1, arm: 0.4 + 0.3 * Math.sin(t * 2 + i), mouth: 0.6 }); k.place(i ? 2.2 : -2.2, 0, -4.2 + i * 0.6, c.cam); }); if (c.tb > 5) { fbi.draw(t, { yaw: 1, dir: 1, arm: 0, hold: 'folder' }); fbi.place(-4.5, 0, -3, c.cam); } }
    } };
  })();

  // ---- OFFICE (FBI field office)
  SETS.office = (() => {
    const S = mkS(0x14201f, 0x14201f, 0.01);
    S.add(new THREE.HemisphereLight(0xdfe8e0, 0x3a2a1a, 0.9)); pt(S, 0xffe8c0, 60, 30, 0, 5, 0); pt(S, 0xffd8a0, 40, 20, -3, 2.6, -2);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(14, 16), std(0x3a2c22, 0.5, 0.1)); fl.rotation.x = -Math.PI / 2; fl.position.z = -2; S.add(fl);
    box(S, 14, 6.2, 0.3, std(0x587a78, 0.8), 0, 3.1, -7); box(S, 0.3, 6.2, 16, std(0x587a78, 0.8), -7, 3.1, -2); box(S, 0.3, 6.2, 16, std(0x587a78, 0.8), 7, 3.1, -2); box(S, 14, 0.3, 16, std(0xe3dcc8, 0.8), 0, 6.2, -2);
    box(S, 14, 0.9, 0.2, std(0x3f5f5d, 0.8), 0, 0.45, -6.8);
    const bc = document.createElement('canvas'); bc.width = 1536; bc.height = 768; const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace; bt.anisotropy = 8;
    box(S, 7.6, 3.8, 0.15, new THREE.MeshStandardMaterial({ map: bt, roughness: 0.9 }), 0, 3.0, -6.8);
    const bx = bc.getContext('2d'), CP = [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2]];
    const drawBoard = (n, stamp, hi, gray) => { bx.fillStyle = gray ? '#7d7466' : '#b78d5a'; bx.fillRect(0, 0, 1536, 768); bx.strokeStyle = '#6b4a2a'; bx.lineWidth = 14; bx.strokeRect(7, 7, 1522, 754); const pos = i => [130 + CP[i][0] * 250 + (rn(i) - 0.5) * 30, 120 + CP[i][1] * 230 + (rn(i + 9) - 0.5) * 24]; bx.strokeStyle = gray ? '#6a5a5a' : '#b02a22'; bx.lineWidth = 3; for (let i = 1; i < n; i++) { const a = pos(i), b = pos((i * 7) % i); bx.beginPath(); bx.moveTo(a[0] + 60, a[1] + 10); bx.lineTo(b[0] + 60, b[1] + 10); bx.stroke(); } for (let i = 0; i < n; i++) { const [px, py] = pos(i); bx.save(); bx.translate(px + 60, py + 90); bx.rotate((rn(i + 3) - 0.5) * 0.12); bx.fillStyle = '#efe6d0'; bx.fillRect(-60, -90, 120, 170); bx.fillStyle = '#9aa0a0'; bx.beginPath(); bx.arc(0, -35, 26, 0, TAU); bx.fill(); bx.beginPath(); bx.ellipse(0, 25, 42, 30, 0, Math.PI, 0); bx.fill(); bx.fillStyle = '#c2232b'; bx.beginPath(); bx.arc(0, -86, 7, 0, TAU); bx.fill(); if (hi === i) { bx.strokeStyle = '#ffd24a'; bx.lineWidth = 7; bx.strokeRect(-60, -90, 120, 170); bx.fillStyle = '#14202a'; bx.font = '900 70px Arial'; bx.textAlign = 'center'; bx.fillText('?', 0, -12); } if (stamp && i % 3 === 1) { bx.strokeStyle = '#b02a22'; bx.lineWidth = 12; bx.beginPath(); bx.moveTo(-50, -60); bx.lineTo(50, 60); bx.moveTo(50, -60); bx.lineTo(-50, 60); bx.stroke(); } bx.restore(); } bt.needsUpdate = true; };
    box(S, 3.2, 0.12, 1.5, std(0x4a3626, 0.5), 2.2, 1.2, -2.6); for (const dx of [-1.5, 1.5]) box(S, 0.12, 1.2, 1.3, std(0x4a3626, 0.5), 2.2 + dx, 0.6, -2.6);
    const lamp = cyl(0.04, 0.04, 0.8, std(0x222), 8); lamp.position.set(3.4, 1.7, -2.8); S.add(lamp); const sh = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.3, 12, 1, true), emi(0xffd98a, 1.5)); sh.position.set(3.2, 2.1, -2.8); sh.rotation.z = 0.5; S.add(sh); glow(S, V(3.1, 1.9, -2.8), 0xffc060, 3);
    const stack = []; for (let i = 0; i < 14; i++) { const f = box(S, 0.8, 0.05, 0.55, std(i % 3 ? 0xe7dcc0 : 0xd9b87a, 0.8), 1.4 + (i % 2) * 0.05, 1.3 + i * 0.05, -2.6 + (i % 3) * 0.03); stack.push(f); }
    for (let i = 0; i < 3; i++) { box(S, 1.2, 2.6, 1.0, std(0x6b7a7a, 0.4, 0.4), -6.3, 1.3, -4.8 + i * 1.3); for (let j = 0; j < 3; j++) box(S, 0.5, 0.08, 0.05, std(0xaaa, 0.3, 0.7), -5.68, 0.7 + j * 0.8, -4.8 + i * 1.3); }
    box(S, 0.05, 2.2, 3.4, new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x2a4a7a, emissiveIntensity: 0.9 }), 6.8, 3.3, -3.5);
    const ag1 = Figure(S, { suit: '#4a5258', hat: 'fedora', hatc: '#3a3a3a', tie: '#8a1f2a', s: 1.0, dir: 1 }), ag2 = Figure(S, { suit: '#2d3744', tie: '#2a5a8a', hair: '#222', s: 1.0, dir: -1 });
    return { S, drawBoard, stack, cams: [
      { p0: [0, 2.4, 7], l0: [0, 2.0, -6], p1: [0.5, 2.2, 5], l1: [0, 2.0, -6], fov: 38 },
      { p0: [0, 2.5, 0], l0: [0, 3.0, -6.8], p1: [0, 2.9, -3.2], l1: [0, 3.0, -6.8], fov: 32 },
      { p0: [-4, 1.9, 2], l0: [1.5, 1.3, -2.6], p1: [-2.6, 1.8, 0.6], l1: [1.5, 1.3, -2.6], fov: 34 },
      { p0: [4.5, 2.0, 0], l0: [-1, 2.6, -5], p1: [3.2, 2.0, 0.5], l1: [-1, 2.6, -5], fov: 36 } ],
    upd(c) {
      const t = Math.floor(c.T * 12) / 12, id = c.b.id;
      const n = id === 'b15' ? Math.floor(3 + 15 * clamp((c.T - kwT(c.b, 'By')) / 9)) : 18;
      drawBoard(n, id === 'b26', id === 'b16' ? 6 : -1, id === 'b24' || id === 'b27');
      stack.forEach((f, i) => { f.visible = id === 'b15' ? i < Math.floor(14 * clamp((c.T - kwT(c.b, 'By') + 1) / 9)) : i < (id === 'b24' ? 14 : 8); });
      const pointing = id === 'b15' || id === 'b16' || id === 'b26';
      ag1.draw(t, { yaw: 0.8, dir: 1, arm: pointing ? 0.9 : 0, hold: null, brow: 0 }); ag1.place(-2.6, 0, -5.0, c.cam);
      ag2.draw(t, { yaw: 1, dir: -1, hold: id === 'b24' ? 'folder' : null, arm: id === 'b24' ? 0.5 : 0, nod: id === 'b24' ? Math.sin(c.tb * 1.4) * 0.5 : 0 }); ag2.place(3.9, 0, -3.8, c.cam);
    } };
  })();

  // ---- RIVER BANK (day)
  SETS.river = (() => {
    const S = mkS(0xa7c8d8, 0xb9d2dc, 0.01);
    S.add(new THREE.HemisphereLight(0xe8f2ff, 0x8a7a5a, 1.0)); const su = new THREE.DirectionalLight(0xfff1d0, 1.5); su.position.set(-30, 40, 20); S.add(su);
    const stx = ctex(512, 512, (x, w, h) => { x.fillStyle = '#cdb88e'; x.fillRect(0, 0, w, h); for (let i = 0; i < 2200; i++) { const v = rn(i); x.fillStyle = v < 0.5 ? 'rgba(150,125,85,.35)' : 'rgba(240,225,190,.35)'; x.fillRect(rn(i + 1) * w, rn(i + 2) * h, 2 + rn(i + 3) * 4, 2 + rn(i + 4) * 3); } }); stx.wrapS = stx.wrapT = THREE.RepeatWrapping; stx.repeat.set(14, 8);
    const sand = new THREE.Mesh(new THREE.PlaneGeometry(200, 80), new THREE.MeshStandardMaterial({ map: stx, roughness: 1 })); sand.rotation.x = -Math.PI / 2; sand.position.set(0, 0.05, 36); S.add(sand);
    const wet = new THREE.Mesh(new THREE.PlaneGeometry(200, 3), std(0x8f7c58, 0.6)); wet.rotation.x = -Math.PI / 2; wet.position.set(0, 0.06, -3.4); S.add(wet);
    const rt = ctex(512, 512, (x, w, h) => { x.fillStyle = '#2f6f8a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { x.strokeStyle = `rgba(255,255,255,${0.1 + rn(i) * 0.2})`; x.lineWidth = 2 + rn(i + 1) * 3; x.beginPath(); const y = rn(i + 2) * h, xx = rn(i + 3) * w; x.moveTo(xx, y); x.lineTo(xx + 50 + rn(i + 4) * 90, y); x.stroke(); } }); rt.wrapS = rt.wrapT = THREE.RepeatWrapping; rt.repeat.set(6, 6);
    const rv = new THREE.Mesh(new THREE.PlaneGeometry(300, 140), new THREE.MeshStandardMaterial({ map: rt, roughness: 0.15, metalness: 0.4 })); rv.rotation.x = -Math.PI / 2; rv.position.set(0, 0.01, -72); S.add(rv);
    for (let i = 0; i < 6; i++) { const h = new THREE.Mesh(new THREE.ConeGeometry(30 + rn(i) * 30, 24 + rn(i + 3) * 14, 6), std(0x3f6a4a, 1)); h.position.set(-120 + i * 50, 10, -130); S.add(h); }
    for (let i = 0; i < 7; i++) { const l = cyl(0.3, 0.3, 4 + rn(i) * 3, std(0x6a5a44, 0.9), 8); l.rotation.z = Math.PI / 2; l.rotation.y = rn(i + 2); l.position.set(-10 + i * 3.2, 0.3, 3 + rn(i + 7) * 5); S.add(l); }
    trees(S, 60, 40, 8, 24, 0x3f6a3a, 1.3, 5);
    const mound = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 8), std(0x7a6040, 1)); mound.scale.set(0.9, 0.3, 0.7); mound.position.set(-1.6, 0, 1.1); S.add(mound);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.38, 16), std(0x2a2014, 1)); hole.rotation.x = -Math.PI / 2; hole.position.set(-0.2, 0.02, 1.4); S.add(hole);
    const bun = []; for (let i = 0; i < 3; i++) { const g = new THREE.Group(); box(g, 0.55, 0.14, 0.28, std(0x6c8f5c, 0.9), 0, 0, 0); box(g, 0.1, 0.15, 0.3, std(0xd8cfa0, 0.9), 0, 0, 0); g.position.set(-1.0 + i * 0.6, 0.1, 1.7 + (i % 2) * 0.3); g.rotation.y = i * 0.5; S.add(g); bun.push(g); }
    const boy = Figure(S, { suit: '#c2503f', hair: '#6b4426', s: 0.62, dir: -1 });
    return { S, rv: rt, cams: [
      { p0: [-8, 2.6, 12], l0: [0, 1.2, -4], p1: [-5, 2.2, 9], l1: [0, 1.2, -2], fov: 38 },
      { p0: [1.2, 0.8, 4.2], l0: [-0.3, 0.9, 1.4], p1: [0.8, 0.9, 3.4], l1: [-0.3, 0.9, 1.4], fov: 32 },
      { p0: [-0.2, 5.5, 3.4], l0: [-0.2, 0, 1.5], p1: [-0.2, 4.2, 2.6], l1: [-0.2, 0, 1.5], fov: 34 },
      { p0: [9, 1.8, -6], l0: [-6, 2, -30], p1: [6, 1.9, -4], l1: [-6, 2, -30], fov: 40 } ],
    upd(c) {
      const t = Math.floor(c.T * 12) / 12, id = c.b.id; rt.offset.x = c.T * 0.02; rt.offset.y = c.T * 0.01;
      const fT = kwT(c.b, id === 'b17' ? 'finds' : 'rest'); const k = id === 'b17' ? out((c.T - fT) / 0.8) : 1;
      bun.forEach((g, i) => { g.visible = k > 0.01; g.scale.setScalar(Math.max(0.01, k)); g.position.y = 0.1 + (1 - k) * 0.8; });
      const dig = id === 'b17' && c.T < fT ? 0.5 + 0.5 * Math.sin(t * 5) : 0.15;
      boy.draw(t, { yaw: 1, dir: -1, dig: Math.round(dig * 6) / 6, hold: 'shovel', mouth: 0.3 }); boy.place(0.35, 0, 1.6, c.cam);
    } };
  })();

  // ---- EVIDENCE ROOM
  SETS.evidence = (() => {
    const S = mkS(0x070a0f, 0x070a0f, 0.03);
    S.add(new THREE.HemisphereLight(0x3a4a5a, 0x0a0a0a, 0.5));
    const sp = new THREE.SpotLight(0xfff0d0, 70, 14, 0.55, 0.6, 1.2); sp.position.set(0, 5, 0.5); sp.target.position.set(0, 1, 0); S.add(sp, sp.target);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), std(0x1a1d22, 0.6)); fl.rotation.x = -Math.PI / 2; S.add(fl);
    box(S, 30, 7, 0.3, std(0x2a3640, 0.9), 0, 3.5, -7); box(S, 4.4, 0.16, 2.4, std(0x20323a, 0.5), 0, 0.9, 0);
    for (const [x, z] of [[-2, -1], [2, -1], [-2, 1], [2, 1]]) box(S, 0.14, 0.9, 0.14, std(0x111, 0.5), x, 0.45, z);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const b = box(S, 0.9, 0.7, 0.7, std([0xc9a878, 0xb59468, 0xd8bc90][(i + r) % 3], 0.9), -6 + i * 1.5, 0.5 + r * 1.2, -6.4); b.scale.y = 0.85 + rn(i + r * 9) * 0.3; }
    for (let r = 0; r < 4; r++) box(S, 14, 0.08, 1.2, std(0x4a5560, 0.5, 0.6), 0, 0.12 + r * 1.2, -6.4);
    const mk = [];
    const butt = new THREE.Group(); for (let i = 0; i < 2; i++) { const b = cyl(0.04, 0.04, 0.28, std(0xf0ece0, 0.8), 10); b.rotation.z = Math.PI / 2; b.position.set(i * 0.15, 0.04, i * 0.1); butt.add(b); const t = cyl(0.04, 0.04, 0.08, std(0xd98a3a, 0.8), 10); t.rotation.z = Math.PI / 2; t.position.set(i * 0.15 + 0.17, 0.04, i * 0.1); butt.add(t); } butt.position.set(-1.2, 1.0, 0.2); S.add(butt);
    const hairG = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0, 0), V(0.12, 0.01, 0.06), V(0.2, 0.0, -0.04), V(0.34, 0.01, 0.05)]), 20, 0.006, 5), std(0x222, 0.5)); hairG.position.set(0, 1.0, 0.4); S.add(hairG);
    const tieS = new THREE.Shape(); tieS.moveTo(-0.07, 0.3); tieS.lineTo(0.07, 0.3); tieS.lineTo(0.06, 0.2); tieS.lineTo(0.12, -0.3); tieS.lineTo(0, -0.38); tieS.lineTo(-0.12, -0.3); tieS.lineTo(-0.06, 0.2); tieS.closePath();
    const tie = new THREE.Mesh(new THREE.ExtrudeGeometry(tieS, { depth: 0.03, bevelEnabled: false }), std(0x15161a, 0.6)); tie.rotation.x = -Math.PI / 2; tie.rotation.z = 0.5; tie.position.set(1.2, 1.0, 0.1); S.add(tie);
    const clip = box(S, 0.12, 0.03, 0.05, std(0xb0b6bc, 0.3, 0.9), 1.26, 1.04, -0.14);
    const bag = (x, z, w, h) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, h), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, roughness: 0.1 })); m.position.set(x, 1.05, z); S.add(m); }; bag(-1.1, 0.25, 0.9, 0.7); bag(0.17, 0.42, 0.7, 0.5); bag(1.2, 0.0, 0.9, 1.2);
    box(S, 0.7, 0.04, 0.5, std(0xe3d9b8, 0.8), -0.2, 1.0, -0.6); const seal = cyl(0.07, 0.07, 0.02, std(0xb02a22, 0.5), 14); seal.position.set(-0.2, 1.04, -0.6); S.add(seal);
    const hl = glow(S, V(0, 1.2, 0), 0xfff0c0, 1.8);
    return { S, cams: [
      { p0: [0, 3.4, 2.2], l0: [0, 1.0, 0.1], p1: [0, 2.6, 1.4], l1: [0, 1.0, 0.1], fov: 36 },
      { p0: [-2.6, 2.0, 2.6], l0: [-1.2, 1.0, 0.2], p1: [-2.1, 1.8, 2.2], l1: [-1.2, 1.0, 0.2], fov: 32 },
      { p0: [2.4, 2.1, 2.6], l0: [1.2, 1.0, 0.1], p1: [2.0, 1.9, 2.2], l1: [1.2, 1.0, 0.1], fov: 32 },
      { p0: [0, 1.9, 5], l0: [0, 1.8, -4], p1: [0, 1.8, 3.2], l1: [0, 1.8, -4], fov: 40 } ],
    upd(c) { const id = c.b.id; let tx = 0, tz = 0.1; if (id === 'b21') { const k = c.T - c.b.t0, f = c.b.words; const tb = kwT(c.b, 'butts', 0), th = kwT(c.b, 'hair'), tt2 = kwT(c.b, 'clip-on'); tx = c.T < th ? -1.2 : (c.T < tt2 ? 0.17 : 1.2); } else if (id === 'b22') tx = 1.2; else if (id === 'b23') tx = -0.2, tz = -0.6; hl.position.set(tx, 1.15, tz); hl.material.opacity = 0.7 + 0.2 * Math.sin(c.T * 3); } };
  })();

  // ---------- shot selection
  const BSET = { apron: 'apron', tarmac: 'apron', counter: 'counter', cabin: 'cabin', sky: 'sky', jump: 'jump', woods: 'woods', office: 'office', recap: 'office', river: 'river', evidence: 'evidence' };
  const OVR = { b01: [0, 2, 4], b03: [1, 0], b06: [1, 0, 2], b07: [3, 1, 0], b08: [0, 2], b09: [0, 2, 4], b10: [0, 1, 2], b11: [1, 3, 2, 0], b12: [0, 1, 2], b13: [1, 0], b14: [0, 1, 2], b15: [0, 3, 1, 2], b16: [1, 0], b17: [0, 1, 2], b18: [2, 3], b19: [3, 0], b20: [0, 3, 1, 2], b21: [0, 1, 2, 1], b22: [2, 0], b23: [0, 2], b24: [0, 2, 3], b25: [3, 0], b26: [1, 0, 3], b27: [0, 3, 2, 1], b28: [3, 0], b29: [2, 0] };
  const BEATS = TM.map((b, i) => { const set = SETS[BSET[b.set]]; const bd = b.t1 - b.t0, n = Math.max(1, Math.round(bd / 5.5)), seq = OVR[b.id] || [0, 1, 2, 3]; b.bd = bd; b.setk = BSET[b.set]; b.shots = []; for (let k = 0; k < n; k++) b.shots.push({ a: b.t0 + bd * k / n, z: b.t0 + bd * (k + 1) / n, tpl: seq[k % seq.length] % set.cams.length }); return b; });
  const beatAt = T => { for (const b of BEATS) if (T >= b.t0 - 0.3 && T < b.t1 + 0.3) return b; return T < BEATS[0].t0 ? BEATS[0] : BEATS[BEATS.length - 1]; };

  // ---------- overlay specs (flat graphics, long form)
  const CALL = {
    b01: [['Thanksgiving', 'lower', 'NOVEMBER 24, 1971', 'PORTLAND INTERNATIONAL AIRPORT', 6]],
    b02: [['Twenty', 'card', '$20.00', 'ONE-WAY · CASH · NAME: "DAN COOPER"', 5]],
    b03: [['Flight', 'lower', 'FLIGHT 305', 'BOEING 727 · SCHEDULED 4:35 P.M.', 5]],
    b04: [['Witnesses', 'card', 'MID-40s · THIN · SUIT · SUNGLASSES', 'WITNESS DESCRIPTION (ESTIMATED)', 6]],
    b06: [['Florence', 'lower', 'FLORENCE SCHAFFNER', 'FLIGHT ATTENDANT · AGE 23', 5]],
    b07: [['Whether', 'card', 'REAL BOMB?', 'NEVER ESTABLISHED', 5]],
    b08: [['Two', 'card', '$200,000 + 4 PARACHUTES', '2 MAIN · 2 RESERVE', 6]],
    b09: [['At', 'lower', '5:40 P.M. · SEA-TAC', '36 PASSENGERS RELEASED (AP) · 35 (A&E)', 9]],
    b10: [['At', 'lower', '7:36 P.M. · TAKEOFF', 'TO MEXICO CITY · MAX 10,000 FT', 8]],
    b11: [['pressure', 'card', '"PRESSURE BUMP"', '~30 MIN AFTER TAKEOFF', 5]],
    b12: [['apparently', 'lower', 'SOUTHWESTERN WASHINGTON', 'DISPUTED: JUMP LOCATION AND WEATHER', 8]],
    b13: [['One', 'card', 'UNCONFIRMED', 'DEFECTIVE PARACHUTE · SINGLE SOURCE', 6]],
    b14: [['For', 'card', '1 WEEK', 'NO SIGN FOUND', 5]],
    b15: [['By', 'card', '1,000+ LEADS CHECKED', 'BY 2011', 6]],
    b16: [['One', 'card', 'SPECULATION', '1963 FRENCH COMIC "DAN COOPER"', 6]],
    b17: [['In', 'lower', '1980 · COLUMBIA RIVER', '~$5,800 IN $20 BILLS · SERIALS MATCH', 9]],
    b19: [['Researchers', 'card', '2020 ANALYSIS (ESTIMATE)', 'BILLS WET MONTHS AFTER THE HIJACKING', 6]],
    b20: [['In', 'lower', '2008 · AMBOY, WASHINGTON', 'FBI: NOT COOPER\'S · 1945 SILK CHUTE', 8]],
    b21: [['Cigarette', 'card', 'BUTTS · HAIR · CLIP-ON TIE', 'SOME EVIDENCE LOST (A&E)', 7]],
    b22: [['In', 'card', 'TITANIUM PARTICLES', '2011 · ESTIMATE, NOT AN IDENTIFICATION', 7]],
    b23: [['That', 'lower', 'QUANTICO LAB · AUG 2011', 'NO IDENTIFICATION REPORTED', 7]],
    b24: [['In', 'lower', 'JULY 2016', 'FBI ENDS ACTIVE INVESTIGATION', 8]],
    b25: [['The', 'lower', 'FBI HEADQUARTERS · WASHINGTON, D.C.', 'NEW TIPS: PARACHUTES OR MONEY ONLY', 7]]
  };
  const RECAP = [['Two', '$200,000', 'DEMANDED'], ['Four', '4', 'PARACHUTES'], ['Thirty-six', '36', 'PASSENGERS RELEASED'], ['Ten', '10,000 FT', 'MAX ALTITUDE'], ['More', '1,000+', 'LEADS'], ['Nearly', '~45 YEARS', 'ACTIVE INVESTIGATION'], ['And', '~$5,800', 'FOUND']];
  const GOLD = '#ffd24a';
  const roundR = (x, y, w, h, r) => { o.beginPath(); o.roundRect(x, y, w, h, r); };
  function lower(a, line1, line2) { o.save(); o.globalAlpha = a; o.translate(mix(-70, 0, out(a)), 0); o.fillStyle = 'rgba(5,10,16,.88)'; o.fillRect(60, TOPY, 760, 100); o.fillStyle = '#c2232b'; o.fillRect(60, TOPY, 8, 100); o.fillStyle = '#fff'; o.font = '900 40px "Arial Black",Arial'; o.textAlign = 'left'; o.textBaseline = 'middle'; o.fillText(line1, 88, TOPY + 32); o.fillStyle = GOLD; o.font = '700 22px Arial'; o.fillText(line2, 88, TOPY + 74); o.restore(); }
  function card(a, big, sub) { o.save(); o.globalAlpha = a; const w = Math.min(760, W - 100), x = W - w - (SHORT ? 50 : 80), y = TOPY; o.translate(mix(60, 0, out(a)), 0); o.fillStyle = 'rgba(239,230,208,.96)'; roundR(x, y, w, 150, 16); o.fill(); o.fillStyle = '#c2232b'; roundR(x, y, w, 14, 7); o.fill(); o.fillStyle = '#12302f'; o.font = '900 52px "Arial Black",Arial'; o.textAlign = 'left'; o.textBaseline = 'middle'; let s = 52; while (o.measureText(big).width > w - 60 && s > 26) { s -= 2; o.font = `900 ${s}px "Arial Black",Arial`; } o.fillText(big, x + 30, y + 72); o.fillStyle = '#34706d'; o.font = '800 24px Arial'; o.fillText(sub, x + 30, y + 118); o.restore(); }
  function caption(T, b) {
    const ws = b.words; let i = ws.findIndex(w => T >= w.s - 0.05 && T < w.e + 0.05); if (i < 0) { let p = -1; ws.forEach((w, k) => { if (w.s <= T) p = k; }); if (p < 0 || T - ws[p].e > 0.4) return; i = p; }
    const g0 = i - (i % 3), grp = ws.slice(g0, g0 + 3), pop = 1 + 0.1 * Math.max(0, 1 - (T - ws[i].s) / 0.1);
    o.font = '900 74px "Arial Black",Arial'; o.textBaseline = 'middle'; o.lineJoin = 'round'; o.textAlign = 'left';
    const txt = grp.map(w => w.w.toUpperCase().replace(/[,.:;]/g, '')); let wd = txt.map(s => o.measureText(s + ' ').width), tot = wd.reduce((a, c) => a + c, 0); const fs = Math.min(74, 74 * (W - 90) / tot); o.font = `900 ${fs}px "Arial Black",Arial`; wd = txt.map(s => o.measureText(s + ' ').width); tot = wd.reduce((a, c) => a + c, 0); let x0 = W / 2 - tot / 2; const CY = SHORT ? Math.round(H * 0.7) : 960;
    o.save(); o.translate(W / 2, CY); o.scale(pop, pop); o.translate(-W / 2, -CY);
    txt.forEach((s, j) => { o.lineWidth = 15; o.strokeStyle = '#000'; o.strokeText(s, x0, CY); o.fillStyle = g0 + j === i ? GOLD : '#fff'; o.fillText(s, x0, CY); x0 += wd[j]; }); o.restore();
  }

  // ---------- main
  const cam = new THREE.PerspectiveCamera(36, W / H, 0.1, 600), look = V(0, 0, 0);
  const sub = (a, b) => a.map((v, i) => v);
  function setCam(set, tpl, u, T, rel, base) {
    const e = ease(u), p0 = tpl.p0, p1 = tpl.p1, l0 = tpl.l0, l1 = tpl.l1;
    const P = [mix(p0[0], p1[0], e), mix(p0[1], p1[1], e), mix(p0[2], p1[2], e)], L = [mix(l0[0], l1[0], e), mix(l0[1], l1[1], e), mix(l0[2], l1[2], e)];
    const ox = rel ? base.x : 0, oy = rel ? base.y : 0, oz = rel ? base.z : 0;
    cam.position.set(ox + P[0] + Math.sin(T * 0.6) * 0.03, oy + P[1] + Math.sin(T * 0.9) * 0.02, oz + P[2]); look.set(ox + L[0], oy + L[1], oz + L[2]); cam.lookAt(look); cam.fov = SHORT ? Math.min(70, tpl.fov * 1.45) : tpl.fov; cam.updateProjectionMatrix();
  }
  window.SCENES = BEATS.map(b => ({ id: b.id, from: b.t0, to: b.t1 })); window.FILM = { fps: FPS, duration: END };
  window.DURATION = SHORT ? SB - SA : END; window.FPS = FPS; window.SIZE = { w: W, h: H };
  window.seek = T0 => {
    const T = SHORT ? SA + T0 : T0;
    let b, set, tpl, u, mode = 'beat', tb, bd;
    if (!SHORT && T < OFF) { mode = 'title'; b = BEATS[0]; set = SETS.apron; tpl = { p0: [38, 3, 26], l0: [8, 5, -12], p1: [30, 3.4, 24], l1: [6, 5, -12], fov: 38 }; u = T / OFF; tb = 0; bd = OFF; }
    else if (!SHORT && T > OFF + NEND + 0.3) { mode = 'end'; b = BEATS[BEATS.length - 1]; set = SETS.apron; tpl = { p0: [-30, 3, 56], l0: [0, 5, -12], p1: [-18, 3.6, 50], l1: [2, 5.2, -10], fov: 36 }; u = (T - OFF - NEND) / 8; tb = 0; bd = 8; }
    else { b = beatAt(T); set = SETS[b.setk]; const sh = b.shots.find(s => T >= s.a && T < s.z) || b.shots[b.shots.length - 1]; tpl = set.cams[sh.tpl]; u = clamp((T - sh.a) / (sh.z - sh.a)); tb = T - b.t0; bd = b.bd; }
    let base = null; if (tpl.rel) { base = set === SETS.jump ? set.curPos({ b, tb, bd }) : V(0, 0, 0); }
    setCam(set, tpl, u, T, tpl.rel, base);
    set.upd({ T, b, tb: Math.max(0, tb), bd, u, cam, mode });
    R.render(set.S, cam);
    // ---- overlay
    o.clearRect(0, 0, W, H);
    const vg = o.createRadialGradient(W / 2, H / 2, H * 0.5, W / 2, H / 2, H * 1.05); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)'); o.fillStyle = vg; o.fillRect(0, 0, W, H);
    if (mode === 'title') {
      const g = o.createLinearGradient(0, 0, W * 0.75, 0); g.addColorStop(0, 'rgba(4,10,16,.9)'); g.addColorStop(1, 'rgba(4,10,16,0)'); o.fillStyle = g; o.fillRect(0, 0, W, H);
      o.fillStyle = '#c2232b'; o.fillRect(100, 360, 14, 330); o.fillStyle = '#fff'; o.textAlign = 'left'; o.textBaseline = 'middle'; o.font = '900 66px "Arial Black",Arial'; o.fillText('CASE FILE #03', 140, 400); o.fillStyle = GOLD; o.font = '900 190px "Arial Black",Arial'; o.fillText('D.B.', 140, 540); o.fillText('COOPER', 140, 690); o.fillStyle = 'rgba(255,255,255,.8)'; o.font = '800 34px Arial'; o.fillText("UNDERGROUND THEORY  ·  WORLD'S MOST WANTED", 140, 790);
    } else if (mode === 'end') {
      const a = ease((T - OFF - NEND - 0.5) / 1.2); o.fillStyle = `rgba(4,10,16,${0.55 * a})`; o.fillRect(0, 0, W, H); o.globalAlpha = a; o.textAlign = 'center'; o.textBaseline = 'middle'; o.fillStyle = '#fff'; o.font = '900 86px "Arial Black",Arial'; o.fillText('UNDERGROUND THEORY', W / 2, 440); o.fillStyle = GOLD; o.font = '800 44px Arial'; o.fillText("WORLD'S MOST WANTED  ·  CASE FILE #03: D.B. COOPER", W / 2, 540); o.fillStyle = '#c2232b'; roundR(W / 2 - 190, 620, 380, 90, 14); o.fill(); o.fillStyle = '#fff'; o.font = '900 46px "Arial Black",Arial'; o.fillText('SUBSCRIBE', W / 2, 667); o.globalAlpha = 1;
    } else {
      if (SHORT) { o.fillStyle = 'rgba(5,10,16,.85)'; o.fillRect(0, 70, W, 100); o.fillStyle = '#c2232b'; o.fillRect(0, 70, 12, 100); o.fillStyle = GOLD; o.font = '900 52px "Arial Black",Arial'; o.textAlign = 'left'; o.textBaseline = 'middle'; o.fillText('D.B. COOPER', 44, 108); o.fillStyle = '#fff'; o.font = '700 24px Arial'; o.fillText("CASE FILE #03  ·  WORLD'S MOST WANTED", 44, 148); o.textAlign = 'right'; o.font = '700 18px Arial'; o.fillStyle = 'rgba(255,255,255,.7)'; o.fillText('ILLUSTRATIVE RECONSTRUCTION', W - 30, 150); }
      o.font = '700 20px Arial'; o.textBaseline = 'top'; o.textAlign = 'right'; o.fillStyle = 'rgba(255,255,255,.75)'; if (!SHORT) { o.fillRect(W - 360, 38, 3, 24); o.fillText('ILLUSTRATIVE RECONSTRUCTION', W - 56, 42); o.textAlign = 'left'; o.fillStyle = 'rgba(255,255,255,.6)'; o.fillText("D.B. COOPER · CASE FILE #03", 70, 42); }
      const sp = CALL[b.id]; if (sp) sp.forEach(([kw, kind, a1, a2, len]) => { const t0 = kwT(b, kw), a = clamp((T - t0 + 0.1) / 0.35) * clamp((t0 + len - T) / 0.35); if (a > 0) (kind === 'lower' ? lower : card)(a, a1, a2); });
      if (b.id === 'b27') RECAP.forEach(([kw, big, small], i) => { const t0 = kwT(b, kw), a = clamp((T - t0 + 0.1) / 0.3); if (a <= 0) return; o.save(); o.globalAlpha = a; o.translate(mix(60, 0, out(a)), 0); const y = 130 + i * 112, x = W - 660; o.fillStyle = 'rgba(5,10,16,.88)'; o.fillRect(x, y, 580, 96); o.fillStyle = '#c2232b'; o.fillRect(x, y, 8, 96); o.fillStyle = GOLD; o.font = '900 46px "Arial Black",Arial'; o.textAlign = 'left'; o.textBaseline = 'middle'; o.fillText(big, x + 28, y + 36); o.fillStyle = '#fff'; o.font = '700 24px Arial'; o.fillText(small, x + 28, y + 72); o.restore(); });
      caption(T, b);
    }
    const f = SHORT ? 1 : Math.min(1, (END - T) / 0.7); if (f < 1) { o.fillStyle = `rgba(0,0,0,${1 - clamp(f)})`; o.fillRect(0, 0, W, H); }
  };
  window.READY = document.fonts.ready;
})();
