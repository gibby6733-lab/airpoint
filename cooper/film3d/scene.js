// Case File #03 preview, style: flat 2D stick figures inside a modelled 3D world (three.js).
(() => {
  const W = 1920, H = 1080, FPS = 30, END = 12.5, TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = v => { v = clamp(v); return v * v * (3 - 2 * v); };
  const out = v => 1 - Math.pow(1 - clamp(v), 3);
  const mix = (a, b, v) => a + (b - a) * v;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const gc = document.getElementById('g'), oc = document.getElementById('o');
  oc.width = W; oc.height = H;
  const R = new THREE.WebGLRenderer({ canvas: gc, antialias: true, preserveDrawingBuffer: true });
  R.setSize(W, H, false); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.15; R.outputColorSpace = THREE.SRGBColorSpace;
  const o = oc.getContext('2d');
  const WORDS = window.WORDS;
  const wt = (w, n = 0) => WORDS.filter(q => q.w.toLowerCase().replace(/[^a-z$-]/g, '') === w)[n].s;

  // ---------- helpers
  const std = (c, r = 0.6, m = 0, e) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, emissive: e || 0x000000 });
  const emi = (c, i = 1) => { const m = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: i }); return m; };
  const box = (w, h, d, mat, x = 0, y = 0, z = 0, p) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); (p || null)?.add(m); return m; };
  const cyl = (r1, r2, h, mat, seg = 24) => new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat);
  const ctex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const glowTex = ctex(128, 128, (x, w, h) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  const glow = (p, c, s, S) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: c, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.position.copy(p); m.scale.set(s, s, 1); S.add(m); return m; };
  const mkScene = (bg, fog, fd) => { const s = new THREE.Scene(); s.background = new THREE.Color(bg); s.fog = new THREE.FogExp2(fog, fd); return s; };

  // ---------- flat 2D stick figure on a billboard (drawn at 12 poses per second)
  function Figure(S, o2) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 768;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.8 * (o2.s || 1), 2.7 * (o2.s || 1)), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.4, fog: false, toneMapped: false }));
    mesh.position.set(...o2.at); mesh.position.y += 1.35 * (o2.s || 1); S.add(mesh);
    const x = c.getContext('2d');
    const draw = (tt, P) => {
      x.clearRect(0, 0, 512, 768); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#000'; x.fillStyle = '#fff';
      const w = P.walk || 0, bob = P.walk ? Math.abs(Math.sin(w)) * 8 : Math.sin(tt * 2.2) * 3;
      x.translate(0, -bob);
      const noodle = (x0, y0, x1, y1, bend) => { x.lineWidth = 11; x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo((x0 + x1) / 2 + bend, (y0 + y1) / 2, x1, y1); x.stroke(); };
      // legs
      const ls = P.walk ? Math.sin(w) * 44 : 0;
      noodle(238, 520, 232 - ls, 700, -8); noodle(278, 520, 284 + ls, 700, 8);
      x.fillStyle = '#000'; x.beginPath(); x.ellipse(226 - ls, 706, 26, 12, 0, 0, TAU); x.fill(); x.beginPath(); x.ellipse(294 + ls, 706, 26, 12, 0, 0, TAU); x.fill();
      // arms
      const as = P.walk ? Math.sin(w + Math.PI) * 40 : Math.sin(tt * 1.7) * 6;
      let lx = 168 - as * 0.4, ly = 470 + Math.abs(as) * 0.3, rx = 346 + as * 0.4, ry = 470;
      if (P.armR) { rx = 330; ry = 330 - P.armR * 20; }
      if (P.armL) { lx = 190; ly = 360; }
      noodle(206, 312, lx, ly, -16); noodle(306, 312, rx, ry, 16);
      x.fillStyle = '#fff'; x.lineWidth = 8; for (const [hx, hy] of [[lx, ly], [rx, ry]]) { x.beginPath(); x.arc(hx, hy, 15, 0, TAU); x.fill(); x.stroke(); }
      if (P.case) { x.fillStyle = '#7a4a22'; x.lineWidth = 7; x.beginPath(); x.roundRect(lx - 44, ly + 12, 88, 64, 8); x.fill(); x.stroke(); x.beginPath(); x.moveTo(lx - 16, ly + 12); x.lineTo(lx - 16, ly - 4); x.lineTo(lx + 16, ly - 4); x.lineTo(lx + 16, ly + 12); x.stroke(); }
      // torso (flat clothing)
      x.fillStyle = P.suit; x.lineWidth = 8; x.beginPath(); x.roundRect(196, 290, 120, 240, 26); x.fill(); x.stroke();
      if (P.tie) { x.fillStyle = P.tie; x.beginPath(); x.moveTo(256, 296); x.lineTo(272, 318); x.lineTo(262, 430); x.lineTo(256, 442); x.lineTo(250, 430); x.lineTo(240, 318); x.closePath(); x.fill(); x.lineWidth = 4; x.stroke(); }
      if (P.collar) { x.fillStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.moveTo(256, 292); x.lineTo(228, 296); x.lineTo(244, 322); x.closePath(); x.moveTo(256, 292); x.lineTo(284, 296); x.lineTo(268, 322); x.closePath(); x.fill(); x.stroke(); }
      // head
      const ts = Math.floor(tt * 12) / 12, tilt = Math.sin(ts * 1.3) * 0.04;
      x.save(); x.translate(256, 290); x.rotate(tilt); x.translate(-256, -290);
      x.fillStyle = '#fff'; x.lineWidth = 9; x.beginPath(); x.ellipse(256, 178, 108, 112, 0, 0, TAU); x.fill(); x.stroke();
      if (P.hair) { x.fillStyle = P.hair; x.beginPath(); x.moveTo(150, 150); x.quadraticCurveTo(160, 60, 256, 62); x.quadraticCurveTo(352, 60, 362, 150); x.quadraticCurveTo(300, 108, 256, 112); x.quadraticCurveTo(210, 108, 150, 150); x.fill(); x.lineWidth = 7; x.stroke(); }
      if (P.hat) { x.fillStyle = P.hat; x.lineWidth = 8; x.beginPath(); x.roundRect(160, 54, 192, 70, 18); x.fill(); x.stroke(); x.beginPath(); x.roundRect(134, 112, 244, 20, 10); x.fill(); x.stroke(); }
      x.fillStyle = '#000'; x.lineWidth = 8;
      const blink = (Math.floor(tt * 12) % 40) === 0;
      if (P.glasses) { x.beginPath(); x.roundRect(184, 148, 66, 40, 14); x.fill(); x.beginPath(); x.roundRect(262, 148, 66, 40, 14); x.fill(); x.beginPath(); x.moveTo(248, 160); x.lineTo(264, 160); x.stroke(); }
      else if (!blink) { x.beginPath(); x.arc(220, 172, 10, 0, TAU); x.fill(); x.beginPath(); x.arc(292, 172, 10, 0, TAU); x.fill(); }
      else { x.beginPath(); x.moveTo(206, 174); x.lineTo(234, 174); x.moveTo(278, 174); x.lineTo(306, 174); x.stroke(); }
      const br = P.brow || 0; x.lineWidth = 8; x.beginPath(); x.moveTo(190, 132 - br * 6); x.lineTo(238, 126 + br * 12); x.moveTo(322, 132 - br * 6); x.lineTo(274, 126 + br * 12); x.stroke();
      x.lineWidth = 8; x.beginPath(); const m = P.mouth || 0; x.moveTo(222, 236); x.quadraticCurveTo(256, 236 + m * 30, 290, 236 - (P.smirk ? 10 : 0)); x.stroke();
      x.restore();
      tex.needsUpdate = true;
    };
    return { mesh, draw };
  }

  // ======================================================================
  // SCENE A: Portland airport apron, night, rain
  // ======================================================================
  const A = mkScene(0x0a1626, 0x0c1b2e, 0.014);
  A.add(new THREE.HemisphereLight(0x4a6fa0, 0x0a0f18, 0.9));
  const moon = new THREE.DirectionalLight(0x8fb0e0, 0.9); moon.position.set(-20, 30, 20); A.add(moon);
  { const g = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), std(0x15263a, 0.18, 0.5)); g.rotation.x = -Math.PI / 2; A.add(g);
    for (let i = -8; i <= 8; i++) { box(0.35, 0.02, 60, std(0xd9b33a, 0.5), i * 7 + 3.5, 0.011, 6, A); } // taxi lines
    const tex = ctex(1024, 128, (x, w, h) => { x.fillStyle = '#0d3a4a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) for (let j = 0; j < 4; j++) { x.fillStyle = Math.random() < 0.7 ? '#ffd27a' : '#1a2a3a'; x.fillRect(i * 17 + 3, 10 + j * 28, 12, 18); } });
    const term = box(90, 12, 10, new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.9, color: 0x1c4f63, roughness: 0.6 }), -6, 6, -34, A);
    box(92, 1.2, 12, std(0xd8e4ea, 0.4), -6, 12.6, -34, A);
    box(8, 4, 16, std(0x9fb4c0, 0.4, 0.3), 6, 3.2, -22, A); // jet bridge
    box(5, 5, 5, std(0xb7c4cc, 0.5), 6, 3, -14, A);
  }
  // Boeing 727 from primitives
  const plane = new THREE.Group(); A.add(plane); plane.position.set(2, 0, -10); plane.rotation.y = 0.12; plane.scale.setScalar(1.4);
  { const body = std(0xe4ecef, 0.35, 0.3), red = std(0xc2232b, 0.4, 0.2), dark = std(0x23303a, 0.5, 0.3);
    const f = cyl(2.2, 2.2, 36, body); f.rotation.z = Math.PI / 2; f.position.set(-2, 4.2, 0); plane.add(f);
    const nose = cyl(2.2, 0.5, 7, body); nose.rotation.z = -Math.PI / 2; nose.position.set(19.5, 4.2, 0); plane.add(nose);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), dark); tip.position.set(23, 4.2, 0); plane.add(tip);
    const tail = cyl(2.2, 1.1, 10, body); tail.rotation.z = Math.PI / 2; tail.position.set(-25, 4.7, 0); plane.add(tail);
    const stripe = cyl(2.23, 2.23, 36, red, 32); stripe.scale.set(1, 1, 1); stripe.rotation.z = Math.PI / 2; stripe.position.set(-2, 3.2, 0); stripe.geometry = new THREE.CylinderGeometry(2.24, 2.24, 36, 32, 1, true, 0, TAU); stripe.geometry.scale(1, 1, 1); plane.add(stripe);
    const ws = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.25, 0.5, 6, 1, true), dark);
    const fin = box(8, 9, 0.35, red, -28, 9.5, 0, plane); fin.rotation.z = 0.0; fin.geometry.translate(0, 0, 0); fin.matrix; fin.rotation.z = 0.35 * 0;
    const stab = box(5, 0.3, 14, body, -31.5, 14, 0, plane);
    for (const s of [-1, 1]) {
      const wing = box(8, 0.45, 13, std(0xd2dde3, 0.4, 0.3), -1, 2.2, s * 7, plane); wing.rotation.y = -s * 0.5; wing.position.x = -5; wing.position.z = s * 7.5;
      const eng = cyl(1.3, 1.1, 6, dark, 20); eng.rotation.z = Math.PI / 2; eng.position.set(-26, 6.3, s * 3.6); plane.add(eng);
      for (let g = 0; g < 2; g++) { const wh = cyl(0.55, 0.55, 0.4, std(0x080808, 0.9), 14); wh.rotation.x = Math.PI / 2; wh.position.set(3 + g * 0.1, 0.55, s * 1.5 + g * 0.0); plane.add(wh); }
    }
    const eng3 = cyl(1.2, 1.0, 5, dark, 20); eng3.rotation.z = Math.PI / 2; eng3.position.set(-28.5, 10, 0); plane.add(eng3);
    for (let i = 0; i < 28; i++) for (const s of [-1, 1]) { box(0.55, 0.65, 0.1, emi(0xffd98a, 1.4), 14 - i * 1.15, 5, s * 2.22, plane); }
    box(0.1, 0.1, 0.1, emi(0xff2a2a, 2), -35, 14.3, 7, plane); box(0.1, 0.1, 0.1, emi(0x2aff6a, 2), -35, 14.3, -7, plane);
    const nl = new THREE.PointLight(0xfff0c0, 40, 40, 1.6); nl.position.set(24, 3.8, 1); plane.add(nl);
  }
  // lamps
  for (const [lx, lz] of [[-14, 6], [10, 8], [30, 4], [-34, 2]]) {
    const pole = cyl(0.12, 0.16, 9, std(0x2a3340, 0.5, 0.6)); pole.position.set(lx, 4.5, lz); A.add(pole);
    const hd = box(1.6, 0.25, 0.7, emi(0xffc36a, 2), lx, 9.1, lz, A);
    glow(V(lx, 9, lz), 0xffa83a, 12, A);
    const l = new THREE.PointLight(0xffb45a, 90, 38, 1.5); l.position.set(lx, 8.6, lz); A.add(l);
  }
  for (let i = 0; i < 30; i++) { for (const [z, c] of [[16, 0x3a8cff], [26, 0xffb040]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), emi(c, 3)); b.position.set(-60 + i * 4, 0.2, z); A.add(b); glow(b.position.clone().setY(0.4), c, 2.4, A); } }
  // rain
  const NR = 900, rpos = new Float32Array(NR * 6), rseed = Array.from({ length: NR }, (_, i) => [Math.random() * 90 - 45, Math.random() * 30, Math.random() * 60 - 25, 14 + Math.random() * 8]);
  const rainG = new THREE.BufferGeometry(); rainG.setAttribute('position', new THREE.BufferAttribute(rpos, 3));
  const rain = new THREE.LineSegments(rainG, new THREE.LineBasicMaterial({ color: 0xa8c4e8, transparent: true, opacity: 0.35, fog: false })); rain.frustumCulled = false; A.add(rain);
  const camA = new THREE.PerspectiveCamera(34, W / H, 0.1, 400);
  const cooperA = Figure(A, { at: [-6, 0, 12], s: 0.95 });
  const cooperP = { suit: '#232832', tie: '#111', collar: true, glasses: true, case: true, mouth: 0.1 };
  const drawA = T => {
    for (let i = 0; i < NR; i++) { const s = rseed[i], y = ((s[1] - T * s[3]) % 30 + 30) % 30, px = s[0] + 0 - T * 3; const X = ((px % 90) + 135) % 90 - 45; rpos.set([X, y, s[2], X - 0.35, y + 1.3, s[2]], i * 6); }
    rainG.attributes.position.needsUpdate = true;
    const u = ease(T / 3.95);
    camA.position.set(mix(-22, -10, u) + Math.sin(T * 0.7) * 0.15, mix(1.2, 2.6, u) + Math.sin(T * 1.1) * 0.05, mix(30, 22, u));
    camA.lookAt(mix(-3, 2, u), mix(5.6, 5.2, u), -10); camA.fov = mix(38, 32, u); camA.updateProjectionMatrix();
    const wp = Math.floor(T * 12) / 12;
    cooperA.mesh.position.x = mix(-19, -9, out(T / 3.7)); cooperA.mesh.position.z = mix(14, 12, u);
    cooperA.mesh.quaternion.copy(camA.quaternion);
    cooperA.draw(wp, { ...cooperP, walk: wp * 7 * (T < 3.4 ? 1 : 0.0) });
  };

  // ======================================================================
  // SCENE B: ticket counter, interior
  // ======================================================================
  const B = mkScene(0x0b1a22, 0x0b1a22, 0.02);
  B.add(new THREE.HemisphereLight(0xcfe8ff, 0x3a2a1a, 0.9));
  const ceilB = new THREE.PointLight(0xfff0d0, 45, 40, 1.4); ceilB.position.set(0, 5, 2); B.add(ceilB);
  const ceilB2 = new THREE.PointLight(0xffb878, 60, 30, 1.5); ceilB2.position.set(-5, 3, -2); B.add(ceilB2);
  { const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: ctex(512, 512, (x, w, h) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#2b3a44' : '#3d4f5a'; x.fillRect(i * 64, j * 64, 64, 64); } }), roughness: 0.25, metalness: 0.3 })); fl.material.map.wrapS = fl.material.map.wrapT = THREE.RepeatWrapping; fl.material.map.repeat.set(5, 5); fl.rotation.x = -Math.PI / 2; B.add(fl);
    const wallTex = ctex(1024, 512, (x, w, h) => { x.fillStyle = '#0f5a66'; x.fillRect(0, 0, w, h); x.fillStyle = '#0a3f49'; x.fillRect(0, 380, w, 132); x.fillStyle = '#c2232b'; x.fillRect(80, 90, 864, 150); x.fillStyle = '#fff'; x.font = '900 94px "Arial Black",Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('NORTHWEST ORIENT', 512, 166); x.font = '700 40px Arial'; x.fillStyle = '#ffd98a'; x.fillText('AIRLINES  ·  PORTLAND', 512, 300); });
    box(30, 9, 0.4, new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.7 }), 0, 4.5, -7, B).geometry = new THREE.BoxGeometry(18, 9, 0.4);
    box(30, 9, 0.4, std(0x0d4d59, 0.7), -18, 4.5, -2, B).rotation.y = Math.PI / 2;
    box(8.6, 1.25, 1.6, std(0x6e4a2a, 0.45), 0, 0.62, -2.6, B); box(8.8, 0.12, 1.8, std(0xd9d2c4, 0.3, 0.1), 0, 1.29, -2.6, B);
    box(8.6, 0.12, 1.8, emi(0xffc36a, 0.6), 0, 0.08, -2.6, B);
    for (const lx of [-4, 4]) { box(1.6, 0.1, 5, emi(0xfff2d8, 2.2), lx, 6.6, -1, B); }
    glow(V(0, 5.5, -1), 0xffe3b0, 14, B);
    for (let i = 0; i < 4; i++) { box(1.4, 2.2, 0.5, std(i % 2 ? 0x0d6f78 : 0xc2232b, 0.5), -7.5 + i * 0.0, 1.1, 1 + i * 1.0, B).rotation.y = 0.3; B.children[B.children.length - 1].position.set(-7.4, 0.6, 0.5 + i * 1.3); B.children[B.children.length - 1].scale.set(0.9, 0.55, 1); }
  }
  const camB = new THREE.PerspectiveCamera(30, W / H, 0.1, 100);
  const agent = Figure(B, { at: [1.6, 1.28, -3.3], s: 1.0 });
  const coopB = Figure(B, { at: [-1.5, 0, -0.4], s: 0.95 });
  // 3D ticket
  const tkC = document.createElement('canvas'); tkC.width = 1024; tkC.height = 448; const tkT = new THREE.CanvasTexture(tkC); tkT.colorSpace = THREE.SRGBColorSpace; tkT.anisotropy = 8;
  const ticket = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.74, 0.03), [std(0xdcd3bd), std(0xdcd3bd), std(0xdcd3bd), std(0xdcd3bd), new THREE.MeshStandardMaterial({ map: tkT, roughness: 0.55 }), std(0xdcd3bd)]);
  B.add(ticket);
  const drawTicket = T => {
    const x = tkC.getContext('2d'); x.fillStyle = '#efe6cf'; x.fillRect(0, 0, 1024, 448); x.fillStyle = '#c2232b'; x.fillRect(0, 0, 1024, 92);
    x.fillStyle = '#fff'; x.font = '900 48px "Arial Black",Arial'; x.textBaseline = 'middle'; x.fillText('NORTHWEST ORIENT', 36, 48);
    x.fillStyle = '#16212a'; x.textAlign = 'left';
    const line = (txt, y, t0, font) => { const a = clamp((T - t0) / 0.3); if (a <= 0) return; x.globalAlpha = a; x.font = font; x.fillText(txt, 36 + (1 - out(a)) * 30, y); x.globalAlpha = 1; };
    line('PORTLAND  →  SEATTLE', 170, wt('portland'), '900 78px "Arial Black",Arial');
    line('ONE WAY  ·  $20.00', 270, wt('twenty'), '800 62px Arial');
    line('PASSENGER: DAN COOPER', 370, wt('dan'), '800 56px Arial');
    x.fillStyle = 'rgba(0,0,0,.08)'; for (let i = 0; i < 40; i++) x.fillRect(Math.random() * 1024, 92 + Math.random() * 356, 40, 2);
    tkT.needsUpdate = true;
  };
  const drawB = T => {
    const t = T - 3.95, u = ease(t / 6.05);
    camB.position.set(mix(-2.5, 0.3, u) + Math.sin(T * 0.6) * 0.04, mix(2.2, 1.85, u), mix(11, 1.0, out(t / 6.05)));
    const tgt = V(mix(0, -0.05, u), mix(1.6, 1.3, u), -2.4); camB.lookAt(tgt); camB.fov = mix(32, 28, u); camB.updateProjectionMatrix();
    ticket.position.set(-0.05, 1.38, mix(-1.0, -1.55, ease(t / 1.2))); ticket.rotation.set(-0.75, 0, 0);
    const tp = Math.floor(T * 12) / 12;
    agent.mesh.quaternion.copy(camB.quaternion); coopB.mesh.quaternion.copy(camB.quaternion);
    agent.draw(tp, { suit: '#0d6f78', tie: '#c2232b', collar: true, hair: '#6b3a1c', mouth: 0.6, brow: 0.5, armR: t > 1.2 ? 1 : 0 });
    const sp = T > wt('dan') ? 1 : 0;
    coopB.draw(tp, { ...cooperP, case: false, armR: t > 0.8 && t < 2.2 ? 1 : 0, smirk: !!sp, mouth: 0.1 });
    drawTicket(T);
  };

  // ======================================================================
  // SCENE C: cabin, the note
  // ======================================================================
  const C = mkScene(0x080f18, 0x0b1622, 0.03);
  C.add(new THREE.HemisphereLight(0xaac8e8, 0x1a1208, 0.8));
  const cl = new THREE.PointLight(0xffe8c0, 70, 30, 1.5); cl.position.set(0, 2.6, 0); C.add(cl);
  const cl2 = new THREE.PointLight(0xffd8a0, 40, 20, 1.5); cl2.position.set(0, 2.4, -6); C.add(cl2);
  { const fl = new THREE.Mesh(new THREE.PlaneGeometry(6, 40), std(0x2a2d36, 0.8)); fl.rotation.x = -Math.PI / 2; fl.position.z = -12; C.add(fl);
    const carpet = box(0.9, 0.02, 40, std(0x7a2229, 0.9), 0, 0.012, -12, C);
    for (const s of [-1, 1]) {
      box(0.2, 3, 40, std(0xcfd6da, 0.5), s * 2.4, 1.5, -12, C);
      box(0.3, 0.2, 40, std(0xdfe4e6, 0.4), s * 2.2, 2.75, -12, C);
      for (let i = 0; i < 20; i++) { const win = box(0.05, 0.62, 0.42, emi(0x2a5f9e, 1.2), s * 2.29, 1.45, 1 - i * 1.1, C); box(0.04, 0.72, 0.52, std(0x16202a, 0.4), s * 2.3, 1.45, 1 - i * 1.1, C); }
      for (let i = 0; i < 22; i++) {
        const z = 1.4 - i * 1.1, fabric = std(i % 2 ? 0x1c4f78 : 0x1c4f78, 0.85);
        for (const dx of [1.15, 1.75]) { box(0.55, 0.45, 0.8, fabric, s * dx, 0.5, z, C); const bk = box(0.55, 1.15, 0.18, fabric, s * dx, 0.95, z + 0.45, C); box(0.55, 0.22, 0.2, std(0xe8e4d8, 0.8), s * dx, 1.55, z + 0.45, C); }
      }
      box(1.4, 0.5, 40, std(0xe6e8e8, 0.5), s * 1.7, 3.0, -12, C);
    }
    box(6, 0.2, 40, std(0xd8dcde, 0.6), 0, 3.3, -12, C);
    for (let i = 0; i < 10; i++) box(0.6, 0.06, 1.4, emi(0xfff0d0, 1.8), 0, 3.15, 0.5 - i * 2.2, C);
  }
  const camC = new THREE.PerspectiveCamera(36, W / H, 0.1, 100);
  const coopC = Figure(C, { at: [-1.1, 0.05, -5.4], s: 0.8 });
  const attC = Figure(C, { at: [0.5, 0, -5.0], s: 0.95 });
  const noteT = ctex(512, 320, (x, w, h) => { x.fillStyle = '#f1e8d2'; x.fillRect(0, 0, w, h); x.fillStyle = '#14202a'; x.font = '800 44px Arial'; x.textAlign = 'center'; x.fillText('MISS, I HAVE A BOMB', 256, 110); x.fillText('AND WOULD LIKE YOU', 256, 170); x.fillText('TO SIT BY ME', 256, 230); });
  const note = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.4, 0.015), [std(0xe9dfc8), std(0xe9dfc8), std(0xe9dfc8), std(0xe9dfc8), new THREE.MeshStandardMaterial({ map: noteT, roughness: 0.6 }), std(0xe9dfc8)]); C.add(note);
  const drawC = T => {
    const t = T - 10, u = ease(t / 2.5);
    camC.position.set(mix(0.9, 0.3, u), mix(1.8, 1.7, u), mix(3.5, 0.2, u)); camC.lookAt(mix(-0.3, -0.1, u), 1.35, -5); camC.fov = mix(36, 30, u); camC.updateProjectionMatrix();
    const tp = Math.floor(T * 12) / 12;
    coopC.mesh.quaternion.copy(camC.quaternion); attC.mesh.quaternion.copy(camC.quaternion);
    attC.draw(tp, { suit: '#0d6f78', tie: '#fff', collar: false, hair: '#6b3a1c', mouth: -0.3, brow: -0.6, armL: 1, walk: 0 });
    coopC.draw(tp, { ...cooperP, case: false, mouth: 0.05, armR: 1 });
    const nu = out((t - 0.7) / 0.9);
    note.position.set(mix(-0.8, 0.0, nu), mix(1.5, 1.6, nu), mix(-5.2, -3.4, nu)); note.rotation.set(0, 0.1, mix(0.35, -0.05, nu)); note.scale.setScalar(mix(0.5, 1.3, nu));
    note.quaternion.setFromEuler(new THREE.Euler(0, 0, mix(0.3, -0.05, nu)));
    note.quaternion.premultiply(camC.quaternion);
  };

  // ---------- overlay: captions, lower third, tag
  const GOLD = '#ffd24a';
  const caption = T => {
    let i = WORDS.findIndex(w => T < w.e + 0.04 && T >= w.s - 0.06); if (i < 0) { const p = WORDS.filter(w => w.s <= T); if (!p.length) return; i = WORDS.indexOf(p[p.length - 1]); if (T - WORDS[i].e > 0.35) return; }
    const g0 = i - (i % 3), grp = WORDS.slice(g0, g0 + 3);
    const pop = 1 + 0.12 * Math.max(0, 1 - (T - WORDS[i].s) / 0.12);
    o.font = '900 78px "Arial Black",Arial'; o.textBaseline = 'middle'; o.lineJoin = 'round';
    const txt = grp.map(w => w.w.toUpperCase().replace(/[,.]/g, '')); const widths = txt.map(s => o.measureText(s + ' ').width); const tot = widths.reduce((a, b) => a + b, 0);
    let x0 = W / 2 - tot / 2; o.save(); o.translate(W / 2, 960); o.scale(pop, pop); o.translate(-W / 2, -960);
    txt.forEach((s, j) => { o.textAlign = 'left'; o.lineWidth = 16; o.strokeStyle = '#000'; o.strokeText(s, x0, 960); o.fillStyle = g0 + j === i ? GOLD : '#fff'; o.fillText(s, x0, 960); x0 += widths[j]; });
    o.restore();
  };
  const lower = (T, a, b, l1, l2) => { const u = clamp((T - a) / 0.35) * clamp((b - T) / 0.3); if (u <= 0) return; o.save(); o.globalAlpha = u; o.translate(mix(-60, 0, out(u)), 0);
    o.fillStyle = 'rgba(5,10,16,.86)'; o.fillRect(80, 110, 640, 96); o.fillStyle = '#c2232b'; o.fillRect(80, 110, 8, 96);
    o.fillStyle = '#fff'; o.font = '900 40px "Arial Black",Arial'; o.textAlign = 'left'; o.textBaseline = 'middle'; o.fillText(l1, 108, 140);
    o.fillStyle = '#ffd24a'; o.font = '700 22px Arial'; o.fillText(l2, 108, 180); o.restore(); };

  const SC = [{ id: 'airport', from: 0, to: 3.95 }, { id: 'ticket', from: 3.95, to: 10 }, { id: 'cabin', from: 10, to: END }];
  window.FILM = { fps: FPS, audio: 'voice.mp3', duration: END };
  window.SCENES = SC; window.DURATION = END; window.FPS = FPS; window.SIZE = { w: W, h: H };
  window.seek = T => {
    const sc = T < 3.95 ? 0 : T < 10 ? 1 : 2;
    [drawA, drawB, drawC][sc](T);
    R.render([A, B, C][sc], [camA, camB, camC][sc]);
    o.clearRect(0, 0, W, H);
    const vg = o.createRadialGradient(W / 2, H / 2, H * 0.5, W / 2, H / 2, H * 1.05); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)'); o.fillStyle = vg; o.fillRect(0, 0, W, H);
    o.font = '700 20px Arial'; o.fillStyle = 'rgba(255,255,255,.75)'; o.textAlign = 'right'; o.textBaseline = 'top'; o.fillRect(W - 360, 38, 3, 24); o.fillText('ILLUSTRATIVE RECONSTRUCTION', W - 56, 42);
    o.textAlign = 'left'; o.fillStyle = 'rgba(255,255,255,.6)'; o.fillText(['NORTHWEST ORIENT · FLIGHT 305', 'THE TICKET', 'THE NOTE'][sc], 70, 42);
    lower(T, 1.1, 3.8, 'NOVEMBER 24, 1971', 'PORTLAND INTERNATIONAL AIRPORT');
    lower(T, wt('dan') + 0.1, 10.0, 'DAN COOPER', 'NAME ON THE TICKET · NEVER IDENTIFIED');
    caption(T);
    const f = Math.min(1, T / 0.4, (END - T) / 0.3); if (f < 1) { o.fillStyle = `rgba(0,0,0,${1 - clamp(f)})`; o.fillRect(0, 0, W, H); }
  };
  window.READY = document.fonts.ready;
})();
