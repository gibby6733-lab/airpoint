// One continuous 15 s vertical shot: flat 2D stick figures in a restrained 3D airport interior. No text anywhere.
(() => {
  const W = innerWidth, H = innerHeight, WIDE = W > H, FPS = 30, END = 15, TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = v => { v = clamp(v); return v * v * (3 - 2 * v); };
  const mix = (a, b, v) => a + (b - a) * v;
  const gc = document.getElementById('g');
  const R = new THREE.WebGLRenderer({ canvas: gc, antialias: true, preserveDrawingBuffer: true });
  R.setSize(W, H, false); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.outputColorSpace = THREE.SRGBColorSpace;
  const std = (c, r = 0.7, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const emi = (c, i = 1) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: i });
  const box = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); S.add(m); return m; };
  const ctex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const S = new THREE.Scene(); S.background = new THREE.Color(0x1d3a3c); S.fog = new THREE.FogExp2(0x1d3a3c, 0.018);
  S.add(new THREE.HemisphereLight(0xdfeee8, 0x4a3b2a, 1.0));
  for (const [x, z] of [[0, 1], [0, -5]]) { const l = new THREE.PointLight(0xffe2b0, 60, 28, 1.4); l.position.set(x, 4.2, z); S.add(l); }

  // ---- room (all static)
  const HW = 9, SY = WIDE ? 3.9 : 5.0;
  const floorT = ctex(512, 512, (x, w, h) => { x.fillStyle = '#d8cfba'; x.fillRect(0, 0, w, h); x.strokeStyle = '#bdb298'; x.lineWidth = 3; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 128, 0); x.lineTo(i * 128, h); x.moveTo(0, i * 128); x.lineTo(w, i * 128); x.stroke(); } });
  floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping; floorT.repeat.set(HW / 2, 28);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2 * HW, 70), new THREE.MeshStandardMaterial({ map: floorT, roughness: 0.35, metalness: 0.05 })); floor.rotation.x = -Math.PI / 2; floor.position.z = -4; S.add(floor);
  const teal = std(0x5f9a97, 0.85), tealD = std(0x3f7673, 0.85), cream = std(0xefe6d0, 0.6);
  box(0.3, 9, 30, teal, -HW, 4.5, -10); box(0.3, 9, 30, teal, HW, 4.5, -10);
  box(2 * HW + 0.4, 0.3, 30, cream, 0, 7.4, -10); // ceiling
  box(8.4, 1.2, 0.2, tealD, 0, 0.6, 3.4).visible = false;
  // back wall with corridor opening
  box(HW - 1.2, 9, 0.4, teal, -(1.2 + (HW - 1.2) / 2), 4.5, -11); box(HW - 1.2, 9, 0.4, teal, 1.2 + (HW - 1.2) / 2, 4.5, -11); box(2.4, 5.0, 0.4, teal, 0, 6.5, -11);
  // corridor behind
  box(0.3, 4, 16, tealD, -1.4, 2, -19); box(0.3, 4, 16, tealD, 1.4, 2, -19); box(3, 0.3, 16, cream, 0, 4.1, -19); box(3, 0.1, 16, std(0xcfc6ae, 0.4), 0, 0.02, -19);
  box(2.8, 3.6, 0.2, emi(0xfff0d0, 1.6), 0, 2, -27);
  for (let i = 0; i < 6; i++) box(0.9, 0.06, 1.6, emi(0xfff0d0, 2.0), 0, 3.95, -13 - i * 2.4);
  for (let i = 0; i < 5; i++) box(0.9, 0.06, 1.8, emi(0xfff0d0, 2.0), 0, 7.2, 1 - i * 3.2);
  box(0.12, 3.4, 0.12, std(0x6e9894, 0.6), -2.6, 1.7, -10.7);
  // floor stripe, subtle
  box(0.18, 0.012, 22, std(0xd9a441, 0.6), 2.6, 0.012, -4);
  // hanging flight-information sign (blank graphics only)
  const signT = ctex(1024, 320, (x, w, h) => { x.fillStyle = '#12302f'; x.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) { for (const [px, pw, col] of [[40, 90, '#efe6d0'], [160, 380, '#8fb8b2'], [580, 140, '#8fb8b2'], [750, 110, '#e0a94a'], [890, 90, '#efe6d0']]) { x.fillStyle = col; x.beginPath(); x.roundRect(px, 34 + r * 66, pw, 34, 17); x.fill(); } } });
  box(3.7, 1.15, 0.18, new THREE.MeshStandardMaterial({ map: signT, emissiveMap: signT, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.5 }), 0, SY, -4.6);
  for (const px of [-1.5, 1.5]) box(0.06, 7.3 - SY, 0.06, std(0x30403f, 0.5, 0.5), px, SY + (7.3 - SY) / 2, -4.6);

  // ---- counter: a solid barrier along z, between the two sides
  const wood = std(0xb08a58, 0.5), top = std(0xf0e8d6, 0.35);
  box(1.0, 1.1, 5.2, wood, 0, 0.55, -0.4); box(1.12, 0.1, 5.3, top, 0, 1.15, -0.4); box(1.04, 0.14, 5.2, std(0x3f7673, 0.6), 0, 0.07, -0.4);
  // agent-side computer on the counter top: stand + monitor with a stable ticket graphic
  const scrT = ctex(512, 384, (x, w, h) => { x.fillStyle = '#0f2a2c'; x.fillRect(0, 0, w, h); x.fillStyle = '#efe6d0'; x.beginPath(); x.roundRect(60, 60, 392, 250, 20); x.fill(); x.fillStyle = '#c2503f'; x.fillRect(60, 60, 392, 50); x.fillStyle = '#34706d'; for (const [yy, ww] of [[140, 250], [180, 190], [220, 300]]) { x.beginPath(); x.roundRect(90, yy, ww, 22, 11); x.fill(); } x.fillStyle = '#1b2b2b'; for (let i = 0; i < 18; i++) x.fillRect(90 + i * 11, 266, i % 3 ? 5 : 8, 30); });
  const mon = new THREE.Group(); mon.position.set(-0.22, 1.2, 0.9); mon.rotation.y = -Math.PI / 2 + 0.95; S.add(mon);
  { const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.62, 0.06), [std(0x1b2424), std(0x1b2424), std(0x1b2424), std(0x1b2424), new THREE.MeshStandardMaterial({ map: scrT, emissiveMap: scrT, emissive: 0xffffff, emissiveIntensity: 0.8 }), std(0x1b2424)]); m.position.y = 0.5; mon.add(m);
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, 0.08), std(0x1b2424)); st.position.y = 0.12; mon.add(st); const bs = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 0.3), std(0x1b2424)); bs.position.y = 0.02; mon.add(bs); }

  // ---- flat 2D figure drawn in profile / front poses (hand-drawn alt poses, stepped)
  function Figure(at, dir, c) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 768;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.6 * 1.2, 2.4 * 1.2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.4, fog: false, toneMapped: false }));
    mesh.position.set(at[0], at[1] + 1.2 * 1.2, at[2]); S.add(mesh);
    const blob = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, fog: false })); blob.rotation.x = -Math.PI / 2; blob.position.set(at[0], 0.02, at[2]); blob.scale.set(1.2, 0.6, 1); S.add(blob);
    const x = cv.getContext('2d');
    const draw = (tt, P) => {
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 512, 768); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#000';
      const yaw = P.yaw, breath = Math.sin(tt * 1.6) * 1.5, cx = 256;
      x.translate(0, breath);
      const noodle = (x0, y0, x1, y1, bend) => { x.lineWidth = 11; x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo((x0 + x1) / 2 + bend, (y0 + y1) / 2, x1, y1); x.stroke(); };
      // legs + feet (planted)
      const sh = dir * yaw * 6;
      noodle(cx - 20 + sh, 520, cx - 24 + sh, 705, -6); noodle(cx + 20 + sh, 520, cx + 26 + sh, 705, 6);
      x.fillStyle = '#000'; for (const fx of [-24, 26]) { x.beginPath(); x.ellipse(cx + fx + sh + dir * yaw * 14, 710, 24, 11, 0, 0, TAU); x.fill(); }
      // arms: far arm hangs, near arm may rise toward the counter
      const up = P.arm || 0, wave = Math.sin(tt * 9) * 10 * Math.sin(up * Math.PI);
      const hand = (hx, hy) => { x.fillStyle = '#fff'; x.lineWidth = 8; x.beginPath(); x.arc(hx, hy, 15, 0, TAU); x.fill(); x.stroke(); };
      const farX = cx - dir * 34 * yaw - (1 - yaw) * 70, farY = 470;
      noodle(cx - 38, 316, farX, farY, -14); hand(farX, farY);
      const nx = cx + dir * (24 + 78 * up) * yaw + (1 - yaw) * 70, ny = 478 - 140 * up + wave;
      noodle(cx + 38, 316, nx, ny, 14); hand(nx, ny);
      // torso (flat clothing)
      const tw = 128 - 22 * yaw, tx = cx - tw / 2 + dir * yaw * 6;
      x.fillStyle = c.suit; x.lineWidth = 8; x.beginPath(); x.roundRect(tx, 292, tw, 240, 26); x.fill(); x.stroke();
      x.fillStyle = c.trim; x.lineWidth = 5; x.beginPath(); x.moveTo(tx + tw / 2, 296); x.lineTo(tx + tw / 2 - 26, 300); x.lineTo(tx + tw / 2 - 8, 326); x.closePath(); x.moveTo(tx + tw / 2, 296); x.lineTo(tx + tw / 2 + 26, 300); x.lineTo(tx + tw / 2 + 8, 326); x.closePath(); x.fill(); x.stroke();
      // head
      x.save(); const nod = P.nod || 0; x.translate(cx, 290); x.rotate(dir * nod * 0.12); x.translate(-cx, -290 + nod * 12);
      x.fillStyle = '#fff'; x.lineWidth = 9; x.beginPath(); x.ellipse(cx, 178, 108, 112, 0, 0, TAU); x.fill(); x.stroke();
      if (c.hair) { x.fillStyle = c.hair; x.beginPath(); x.moveTo(150, 150); x.quadraticCurveTo(160, 62, cx, 64); x.quadraticCurveTo(352, 62, 362, 150); x.quadraticCurveTo(300, 112, cx, 116); x.quadraticCurveTo(212, 112, 150, 150); x.fill(); x.lineWidth = 7; x.stroke(); }
      if (c.hat) { x.fillStyle = c.hat; x.lineWidth = 8; x.beginPath(); x.roundRect(164, 56, 184, 68, 18); x.fill(); x.stroke(); x.beginPath(); x.roundRect(138, 112, 236, 18, 9); x.fill(); x.stroke(); }
      const fx = cx + dir * yaw * 64, sp = 38 * (1 - 0.5 * yaw);
      x.fillStyle = '#000'; x.lineWidth = 8;
      const eyes = yaw > 0.85 ? [fx + dir * 6] : [fx - sp, fx + sp];
      for (const ex of eyes) { if (c.glasses) { x.beginPath(); x.roundRect(ex - 30, 150, 60, 38, 13); x.fill(); } else { x.beginPath(); x.arc(ex, 172, 10, 0, TAU); x.fill(); } }
      if (c.glasses && eyes.length === 2) { x.beginPath(); x.moveTo(eyes[0] + 28, 162); x.lineTo(eyes[1] - 28, 162); x.stroke(); }
      for (const ex of eyes) { x.beginPath(); x.moveTo(ex - 26, 136 - (P.brow || 0) * 4); x.lineTo(ex + 26, 130 - (P.brow || 0) * 4); x.stroke(); }
      const mw = 40 * (1 - 0.35 * yaw), mx = fx + dir * yaw * 14; x.beginPath(); x.moveTo(mx - mw / 2, 236); x.quadraticCurveTo(mx, 236 + (P.mouth || 0) * 22, mx + mw / 2, 236); x.stroke();
      x.restore(); tex.needsUpdate = true;
    };
    return { mesh, draw };
  }
  const agent = Figure([WIDE ? -1.35 : -0.98, 0, -0.4], 1, { suit: '#3f8f8c', trim: '#efe6d0', hair: '#6b4426' });
  const trav = Figure([WIDE ? 1.35 : 0.98, 0, -0.4], -1, { suit: '#2d3744', trim: '#efe6d0', glasses: true, hat: '#40352a' });

  const cam = new THREE.PerspectiveCamera(WIDE ? 36 : 34, W / H, 0.1, 100);
  window.FILM = { fps: FPS, duration: END };
  window.SCENES = [{ id: 'counter', from: 0, to: END }]; window.DURATION = END; window.FPS = FPS; window.SIZE = { w: W, h: H };
  const q = v => Math.round(v * 15) / 15; // stepped poses
  window.seek = T => {
    const u = ease(T / END);
    cam.position.set(0, 1.45, WIDE ? mix(7.4, 6.6, u) : mix(10.2, 9.2, u)); cam.lookAt(0, WIDE ? 1.35 : 1.55, -1); cam.updateProjectionMatrix();
    const tt = Math.floor(T * 12) / 12;
    // traveler: one small hand gesture 4.5 to 7.0 s; agent: one nod 5.4 to 6.2 s
    const g = T < 4.5 ? 0 : T < 5.4 ? ease((T - 4.5) / 0.9) : T < 6.2 ? 1 : ease(1 - (T - 6.2) / 0.9);
    const nod = T < 5.4 || T > 6.3 ? 0 : Math.sin(((T - 5.4) / 0.9) * Math.PI);
    // agent turn toward the monitor 8.4-9.6, hold, turn back 12.0-13.2
    const tr = T < 8.4 ? 0 : T < 9.6 ? ease((T - 8.4) / 1.2) : T < 12 ? 1 : ease(1 - (T - 12) / 1.2);
    agent.draw(tt, { yaw: 1 - 0.55 * q(tr), nod: q(nod), mouth: 0.0, brow: 0 });
    trav.draw(tt, { yaw: 1, arm: q(g), mouth: 0.0 });
    agent.mesh.quaternion.copy(cam.quaternion); trav.mesh.quaternion.copy(cam.quaternion);
    R.render(S, cam);
  };
  window.READY = Promise.resolve();
})();
