// STYLE B dark comedy v2 - "Why did rich Victorians pay extra to be buried with a doorbell?"
// Clean modelled geometry (lathe bells, extruded coffins, arched headstones, panelled doors), restrained PBR materials,
// practical + moonlight lighting, and windows that open onto REAL 3D exteriors (street, buildings, lamp posts).
import { kit as kit0 } from './scenes_ram.js';
import { RBox } from './look.js';
const kit = (H) => { const K = kit0(H); const B0 = K.B; K.B = (w, h, d, ...r) => { const m = B0(w, h, d, ...r); if (Math.min(w, h, d) > .05) { m.geometry.dispose(); m.geometry = new RBox(w, h, d); } return m; }; return K; };
const put = (g, o) => (g.add(o), o);
let _s = 777; const rnd = () => (_s = (_s * 16807) % 2147483647) / 2147483647;
const hexMul = (h, k) => { const n = parseInt(h.slice(1), 16); const f = (v) => Math.max(0, Math.min(255, v * k | 0)); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
const wk = (K, o) => K.makeChar({ noLegs: false, ...o });

// ---------- quiet, low-contrast textures (colour only; no bump, no speckle) ----------
const TX = (K) => ({
  calm: (base, amt = .025) => K.ctex(512, 512, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); const g2 = c.createLinearGradient(0, 0, 0, h); g2.addColorStop(0, 'rgba(255,255,255,.03)'); g2.addColorStop(1, 'rgba(0,0,0,.10)'); c.fillStyle = g2; c.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { c.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,255,255'},${rnd() * amt})`; c.fillRect(rnd() * w, rnd() * h, 3, 3); } }),
  boards: (base) => K.ctex(512, 512, (c, w, h) => { const n = 5; for (let i = 0; i < n; i++) { const g2 = c.createLinearGradient(0, 0, w, 0); const v = .93 + rnd() * .14; g2.addColorStop(0, hexMul(base, v * .97)); g2.addColorStop(.5, hexMul(base, v * 1.04)); g2.addColorStop(1, hexMul(base, v * .98)); c.fillStyle = g2; c.fillRect(0, i * h / n, w, h / n); c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(0, i * h / n, w, 2); for (let k = 0; k < 7; k++) { c.strokeStyle = 'rgba(30,14,6,.05)'; c.lineWidth = 1; c.beginPath(); const y = i * h / n + rnd() * h / n; c.moveTo(0, y); c.bezierCurveTo(w * .3, y + 2, w * .7, y - 2, w, y + 1); c.stroke(); } c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect((i * 193 + 60) % w, i * h / n, 2, h / n); } }),
  brick: (base, mortar) => K.ctex(512, 512, (c, w, h) => { c.fillStyle = mortar; c.fillRect(0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = -1; x < 7; x++) { const v = .94 + rnd() * .12; c.fillStyle = hexMul(base, v); c.fillRect(x * 77 + (y % 2) * 38 + 2, y * 32 + 2, 73, 28); } }),
  strata: () => K.ctex(512, 512, (c, w, h) => { const bands = [['#3a281a', 0], ['#4a3320', .16], ['#5a4328', .34], ['#4a3b2c', .6], ['#3c342c', .85]]; const g2 = c.createLinearGradient(0, 0, 0, h); bands.forEach(([col, p]) => g2.addColorStop(p, col)); c.fillStyle = g2; c.fillRect(0, 0, w, h); for (let b = 0; b < 4; b++) { c.strokeStyle = 'rgba(0,0,0,.10)'; c.lineWidth = 3; c.beginPath(); for (let x = 0; x <= w; x += 16) c.lineTo(x, h * (.18 + b * .2) + Math.sin(x * .02 + b) * 6); c.stroke(); } }),
  portrait: (face, coat) => K.ctex(256, 320, (c, w, h) => { const g2 = c.createRadialGradient(w / 2, h * .4, 10, w / 2, h * .5, w); g2.addColorStop(0, '#5a4630'); g2.addColorStop(1, '#1c140c'); c.fillStyle = g2; c.fillRect(0, 0, w, h); c.fillStyle = coat; c.beginPath(); c.ellipse(w / 2, h * .95, w * .42, h * .34, 0, 0, 7); c.fill(); c.fillStyle = face; c.beginPath(); c.ellipse(w / 2, h * .42, w * .17, h * .21, 0, 0, 7); c.fill(); c.fillStyle = '#1c140c'; c.beginPath(); c.ellipse(w / 2, h * .26, w * .19, h * .09, 0, Math.PI, 0); c.fill(); }),
});

// ---------- shared library of properly shaped objects ----------
const lib = (H) => {
  const K = kit(H), { THREE, B, C, Sp, std } = K, X = TX(K);
  const mk = (geo, col, o, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, typeof col === 'string' ? std(col, o) : col); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
  const brass = { roughness: .3, metalness: .9 }, iron = { roughness: .5, metalness: .75 };
  const lathe = (pts, col, o, x = 0, y = 0, z = 0, seg = 40) => mk(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg), col, { side: THREE.DoubleSide, ...o }, x, y, z);
  const rod = (a, b, r, col, o) => { const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), L = A.distanceTo(Bv); const m = mk(new THREE.CylinderGeometry(r, r, L, 8), col, o); m.position.copy(A.clone().add(Bv).multiplyScalar(.5)); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), Bv.clone().sub(A).normalize()); return m; };
  const bell = (s = 1, col = '#b98a2e') => { const g = new THREE.Group(); g.add(lathe([[.62, 0], [.58, .05], [.5, .13], [.41, .32], [.33, .6], [.27, .9], [.2, 1.08], [.11, 1.18], [0, 1.2]], col, brass)); g.add(lathe([[.52, .03], [.41, .14], [.33, .34], [.26, .65], [.18, .95], [0, 1.02]], '#4a3410', { roughness: .6, metalness: .6 })); g.add(mk(new THREE.SphereGeometry(.12, 16, 12), '#3a2808', { roughness: .5, metalness: .7 }, 0, .1, 0)); g.add(mk(new THREE.TorusGeometry(.13, .028, 8, 20), col, brass, 0, 1.28, 0)); g.scale.setScalar(s); return g; };
  // coffin: tapered six-sided outline, bevelled, optionally open with satin lining, gold trim and handles
  const xs = [-1, -.46, .52, 1], ys = [.55, 1, .78, .42];
  const outline = (L, W, inset = 0) => { const l = L / 2 - inset, w = W / 2 - inset, s = new THREE.Shape(); xs.forEach((x, i) => { const p = [x * l, ys[i] * w]; i ? s.lineTo(...p) : s.moveTo(...p); }); for (let i = 3; i >= 0; i--) s.lineTo(xs[i] * l, -ys[i] * w); s.closePath(); return s; };
  const widthAt = (L, W, x) => { const t = x / (L / 2); for (let i = 0; i < 3; i++) if (t >= xs[i] && t <= xs[i + 1]) { const k = (t - xs[i]) / (xs[i + 1] - xs[i]); return (ys[i] + k * (ys[i + 1] - ys[i])) * W / 2; } return W * .3; };
  const ext = (shape, depth, bev) => { const g2 = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 3, curveSegments: 1 }); g2.rotateX(-Math.PI / 2); return g2; };
  const coffin = (L, W, Hh, wood, trim, opt = {}) => { const g = new THREE.Group(), pol = { roughness: .38, metalness: .04 };
    const o = outline(L, W); if (opt.open) o.holes.push(new THREE.Path(outline(L, W, .16).getPoints()));
    g.add(mk(ext(o, Hh, .05), wood, pol));
    if (opt.open) { g.add(mk(ext(outline(L, W, .15), .08, .01), '#7a1c2a', { roughness: .85 }, 0, .12, 0)); }
    const ring = outline(L, W, .02); ring.holes.push(new THREE.Path(outline(L, W, .12).getPoints())); g.add(mk(ext(ring, .03, .01), trim, brass, 0, Hh + .04, 0));
    if (!opt.open) { g.add(mk(ext(outline(L, W, .05), .14, .06), wood, pol, 0, Hh, 0)); g.add(mk(ext(outline(L, W, .34), .03, .012), trim, { roughness: .4, metalness: .6 }, 0, Hh + .2, 0)); }
    for (const sg of [-1, 1]) for (const f of [-.22, .12, .42]) { const x = f * L; g.add(mk(new RBox(.34, .07, .07), trim, brass, x, Hh * .62, sg * (widthAt(L, W, x) + .06))); }
    return g; };
  const headstone = (w, h, col = '#8c8e89') => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.absarc(0, h, w / 2, 0, Math.PI, false); s.lineTo(-w / 2, 0); const g2 = new THREE.ExtrudeGeometry(s, { depth: .22, bevelEnabled: true, bevelSize: .035, bevelThickness: .035, bevelSegments: 2, curveSegments: 18 }); g2.translate(0, 0, -.11); return mk(g2, col, { roughness: .9 }); };
  const chair = (fab, wood = '#2e1a10') => { const g = new THREE.Group(); g.add(B(1.5, .28, 1.4, fab, 0, 1.25, 0, { roughness: .9 })); g.add(B(1.62, .14, 1.52, wood, 0, 1.08, 0, { roughness: .4 })); for (const [x, z] of [[-.68, -.62], [.68, -.62], [-.68, .62], [.68, .62]]) g.add(mk(new THREE.CylinderGeometry(.06, .09, 1.05, 10), wood, { roughness: .4 }, x, .52, z)); g.add(B(1.5, 1.7, .26, fab, 0, 2.15, -.68, { roughness: .9 })); g.add(B(1.62, .14, .32, wood, 0, 3.05, -.68, { roughness: .4 })); for (const sx of [-1, 1]) { g.add(B(.2, .12, 1.3, wood, sx * .8, 1.9, 0, { roughness: .4 })); g.add(mk(new THREE.CylinderGeometry(.05, .05, .7, 8), wood, { roughness: .4 }, sx * .8, 1.55, .5)); } return g; };
  const sconce = (g, x, y, z, ry, col = '#ffb36a', pl = 1) => { const s = new THREE.Group(); s.add(B(.22, .6, .1, '#2a1c10', 0, 0, 0, { roughness: .4 })); s.add(rod([0, 0, 0], [0, .0, .55], .035, '#a07a28', brass)); s.add(mk(new THREE.SphereGeometry(.2, 18, 14), K.glow(col, 1.4), null, 0, .12, .6)); s.add(lathe([[.14, 0], [.2, .1], [.26, .2]], '#a07a28', brass, 0, -.06, .6)); s.position.set(x, y, z); s.rotation.y = ry; g.add(s); if (pl) { const l = new THREE.PointLight(col, 11, 17, 2); l.position.set(x + Math.sin(ry) * .7, y + .1, z + Math.cos(ry) * .7); g.add(l); } return s; };
  const frame = (w, h, tex) => { const g = new THREE.Group(); g.add(B(w + .26, h + .26, .12, '#9a7a28', 0, 0, 0, { roughness: .35, metalness: .8 })); g.add(mk(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: .6 }), null, 0, 0, .07)); return g; };
  const vase = (col, s = 1) => lathe([[0, 0], [.22, 0], [.3, .15], [.34, .45], [.24, .75], [.14, .85], [.16, 1.0], [.22, 1.1], [.2, 1.12], [.12, 1.02], [.1, .86], [.2, .74], [.3, .45], [.26, .15], [0, .03]].map(p => [p[0] * s, p[1] * s]), col, { roughness: .35, metalness: .1 });
  const barrel = (s = 1) => { const g = new THREE.Group(); g.add(lathe([[0, 0], [.55, 0], [.68, .5], [.72, 1.0], [.68, 1.5], [.55, 2], [0, 2]].map(p => [p[0] * s, p[1] * s]), '#6a4528', { roughness: .6 })); for (const y of [.35, 1.0, 1.65]) g.add(mk(new THREE.TorusGeometry((.6 + .12 * Math.sin((y / 2) * Math.PI)) * s, .03 * s, 8, 32), '#2a2a30', iron, 0, y * s, 0).rotateX(Math.PI / 2)); return g; };
  // wall with a real opening + real 3D night street outside
  const windowWall = (g, o) => { const { sx, zc, zw, y0, y1, d, z0, h, w, col } = o, th = .5, x = sx * (w / 2 + th / 2), mat = new THREE.MeshStandardMaterial({ map: o.map, roughness: .9 }), zf = z0 + d;
    g.children[sx < 0 ? 2 : 3].visible = false;
    const wallBox = (len, hh, zz, yy) => { const m = new THREE.Mesh(new THREE.BoxGeometry(th, hh, len), mat); m.position.set(x, yy, zz); m.castShadow = m.receiveShadow = true; g.add(m); };
    wallBox(zc - zw / 2 - z0, h, (z0 + zc - zw / 2) / 2, h / 2); wallBox(zf - (zc + zw / 2), h, (zc + zw / 2 + zf) / 2, h / 2); wallBox(zw, y0, zc, y0 / 2); wallBox(zw, h - y1, zc, (y1 + h) / 2);
    const ix = sx * (w / 2 - .02), F = '#2a1a10', gp = new THREE.Group(); gp.position.set(sx * (w / 2 + .08), 0, zc);
    gp.add(B(.2, .22, zw + .4, F, 0, y0 - .02, 0)); gp.add(B(.3, .12, zw + .7, F, -sx * .12, y0 - .16, 0));
    for (const zz of [-zw / 2, zw / 2]) gp.add(B(.2, y1 - y0, .22, F, 0, (y0 + y1) / 2, zz)); gp.add(B(.2, .24, zw + .2, F, 0, y1, 0));
    gp.add(B(.12, y1 - y0, .1, F, 0, (y0 + y1) / 2, 0)); gp.add(B(.12, .1, zw, F, 0, (y0 + y1) / 2 + .6, 0)); gp.add(B(.12, .1, zw, F, 0, (y0 + y1) / 2 - 1.0, 0));
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(zw, y1 - y0), new THREE.MeshStandardMaterial({ color: '#a8c4e8', roughness: .04, metalness: 0, transparent: true, opacity: .12, depthWrite: false })); gl.rotation.y = -sx * Math.PI / 2; gl.position.set(0, (y0 + y1) / 2, 0); gp.add(gl);
    for (const sg of [-1, 1]) { gp.add(B(.34, y1 - y0 + .6, .7, o.curtain || '#5a1824', -sx * .35, (y0 + y1) / 2 - .1, sg * (zw / 2 + .5), { roughness: .95 })); } gp.add(rod([-sx * .35, y1 + .3, -zw / 2 - 1.1], [-sx * .35, y1 + .3, zw / 2 + 1.1], .04, '#a07a28', brass));
    g.add(gp);
    // exterior: cobbled street, terraced houses with lit windows, gas lamp, moon - all at real depth
    const out = new THREE.Group(), gnd = new THREE.Mesh(new THREE.PlaneGeometry(90, 60), new THREE.MeshStandardMaterial({ map: K.rep(X.calm('#2a2a30', .03), 9, 6), roughness: .8 })); gnd.rotation.x = -Math.PI / 2; gnd.position.set(sx * 55, -.25, zc); gnd.receiveShadow = true; out.add(gnd);
    for (let i = 0; i < 9; i++) { const hh = 11 + rnd() * 7, ww = 4.6, hx = sx * (32 + (i % 2) * 2.5), hz = zc - 24 + i * 5.4; const hm = new THREE.Mesh(new THREE.BoxGeometry(5, hh, ww), new THREE.MeshStandardMaterial({ map: K.rep(X.brick(['#3c3a4c', '#343a50', '#4a4440'][i % 3], '#2a2a30'), 1.5, 3), roughness: .9 })); hm.position.set(hx, hh / 2 - .25, hz); hm.castShadow = true; out.add(hm);
      const rf = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 3.4, 2.4, 4, 1), new THREE.MeshStandardMaterial({ color: '#2a2e3a', roughness: .8 })); rf.rotation.y = Math.PI / 4; rf.scale.set(1, 1, .95); rf.position.set(hx, hh + .95, hz); out.add(rf);
      for (let r = 0; r < Math.floor(hh / 3); r++) { const lit = rnd() < .45; const wn = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.5), lit ? K.glow('#ffc070', .75) : new THREE.MeshStandardMaterial({ color: '#1c2234', roughness: .1, metalness: .3 })); wn.rotation.y = -sx * Math.PI / 2; wn.position.set(hx - sx * 2.52, 2.2 + r * 3.1, hz); out.add(wn); const fr2 = new THREE.Mesh(new THREE.BoxGeometry(.12, 1.7, 1.9), new THREE.MeshStandardMaterial({ color: '#d8d4c8', roughness: .6 })); fr2.position.set(hx - sx * 2.55, 2.2 + r * 3.1, hz); out.add(fr2); const mu = new THREE.Mesh(new THREE.BoxGeometry(.14, 1.7, .08), new THREE.MeshStandardMaterial({ color: '#d8d4c8', roughness: .6 })); mu.position.set(hx - sx * 2.5, 2.2 + r * 3.1, hz); out.add(mu); } }
    out.add(rod([sx * 14, -.25, zc + 4], [sx * 14, 5.6, zc + 4], .09, '#1c1c22', iron)); out.add(mk(new THREE.SphereGeometry(.4, 16, 12), K.glow('#ffc070', 2.4), null, sx * 14, 5.9, zc + 4)); { const pl = new THREE.PointLight('#ffb870', 60, 26, 2); pl.position.set(sx * 13.4, 5.8, zc + 4); out.add(pl); }
    const mn = new THREE.Mesh(new THREE.CircleGeometry(3, 48), K.glow('#f4f0d8', 1.1)); mn.position.set(sx * 60, 30, zc - 20); mn.lookAt(0, 6, zc); out.add(mn);
    for (let i = 0; i < 40; i++) { const st = new THREE.Mesh(new THREE.CircleGeometry(.12, 6), K.glow('#ffffff', 2)); st.position.set(sx * 62, 22 + rnd() * 22, zc - 40 + rnd() * 80); st.lookAt(0, 8, zc); out.add(st); }
    g.add(out);
    const sp = new THREE.SpotLight('#9fb8ff', 700, 90, .62, .9, 2); sp.userData.win = 1; sp.position.set(sx * 30, 16, zc + 5); sp.target.position.set(-sx * 3, 0, zc - 1); sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -.0004; g.add(sp, sp.target); };
  return { K, X, THREE, mk, brass, iron, lathe, rod, bell, coffin, headstone, chair, sconce, frame, vase, barrel, windowWall, B, C, Sp, std };
};
const gold = '#c9a23a';

// ---------- 1: UNDERTAKER'S PARLOUR ----------
export function parlour(g, H) {
  const L = lib(H), { K, X, THREE, mk, brass, iron, lathe, rod, bell, coffin, chair, sconce, frame, vase, B, C, Sp } = L, wallMap = K.rep(X.calm('#4e1a28', .02), 3, 2);
  K.room(g, { w: 20, d: 22, h: 8, z0: -10, floor: K.rep(X.boards('#4a2c1c'), 4, 5), wall: wallMap, trim: '#241410', fr: .36, fm: 0, strips: false, ceil: '#2a1a16' });
  windowWall(L, g, { sx: -1, zc: -3.2, zw: 4, y0: 1.8, y1: 6.0, d: 22, z0: -10, h: 8, w: 20, map: wallMap, curtain: '#4a1422' });
  // dado panelling + rail + cornice
  g.add(B(20, 2.4, .2, '#2c1810', 0, 1.2, -9.9, { roughness: .45 })); g.add(B(20, .18, .3, '#3a2214', 0, 2.5, -9.85, { roughness: .4 })); g.add(B(20, .45, .45, '#2c1810', 0, 7.75, -9.8, { roughness: .45 }));
  for (let i = 0; i < 9; i++) g.add(B(1.7, 1.7, .06, '#3a2214', -8 + i * 2, 1.2, -9.76, { roughness: .45 }));
  { const sg = K.sign('FINE COFFINS\n& SAFETY BELLS', 6.6, 1.8, '#1c0c10', gold, false, 100); sg.position.set(0, 5.6, -9.56); g.add(sg); g.add(B(7.0, 2.1, .16, gold, 0, 5.6, -9.72, { roughness: .35, metalness: .8 })); }
  // three display coffins on biers + the safety-bell demonstrator
  [['#3c2016', -5.5], ['#7a5634', 0], ['#17120f', 5.5]].forEach(([w, x], i) => { g.add(B(2.2, .3, 4.8, '#1c1210', x, .15, -6.6, { roughness: .5 })); g.add(B(2.0, .12, 4.6, '#2c1c14', x, .36, -6.6, { roughness: .4 })); const c = coffin(3.8, 1.45, .62, w, gold); c.rotation.y = Math.PI / 2; c.position.set(x, .42, -6.6); g.add(c); });
  { const px = -7.5, pz = -8.4; g.add(C(.08, .11, 3.4, '#1c1c22', px, 1.7, pz, 12, iron)); const bl = bell(.7); bl.position.set(px, 3.0, pz); g.add(bl); g.add(rod([px + .08, 3.4, pz], [-6.6, 1.1, -7.2], .015, '#d8c898', { roughness: .8 })); }
  // chandelier
  { const ch = new THREE.Group(); ch.add(mk(new THREE.TorusGeometry(1.25, .06, 10, 40), gold, brass).rotateX(Math.PI / 2)); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; ch.add(mk(new THREE.CylinderGeometry(.05, .05, .5, 8), '#efe6d0', { roughness: .6 }, Math.cos(a) * 1.25, .3, Math.sin(a) * 1.25)); ch.add(mk(new THREE.SphereGeometry(.09, 10, 8), K.glow('#ffd08a', 1.5), null, Math.cos(a) * 1.25, .62, Math.sin(a) * 1.25)); } for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283; ch.add(rod([Math.cos(a) * 1.25, 0, Math.sin(a) * 1.25], [0, 1.9, 0], .02, gold, brass)); } ch.add(rod([0, 1.9, 0], [0, 3.0, 0], .04, '#2a1c10')); ch.position.set(0, 6.2, 0); g.add(ch); const pl = new THREE.PointLight('#ffc27a', 38, 24, 2); pl.position.set(0, 5.6, -3.5); g.add(pl); }
  // counter, ledger, call bell
  g.add(B(3.8, 1.4, 1.3, '#2c1810', 7.6, .7, -8.8, { roughness: .45 })); g.add(B(4.0, .14, 1.5, '#4a2c1c', 7.6, 1.47, -8.8, { roughness: .3 })); g.add(B(1.0, .05, .7, '#f0e6d0', 7.0, 1.57, -8.6, { roughness: .9 })); g.add(B(1.0, .05, .7, '#f0e6d0', 8.0, 1.57, -8.6, { roughness: .9 })); g.add(B(2.1, .04, .8, '#6a1a24', 7.5, 1.53, -8.6, { roughness: .8 }));
  { const cb = lathe([[0, 0], [.3, 0], [.28, .1], [.15, .16], [0, .2]], gold, brass, 8.7, 1.54, -8.4); g.add(cb); g.add(mk(new THREE.SphereGeometry(.07, 10, 8), gold, brass, 8.7, 1.76, -8.4)); }
  // display cabinet with urns
  g.add(B(2.4, 4.4, 1.1, '#2c1810', -8.8, 2.2, -9.3, { roughness: .4 })); for (let i = 0; i < 4; i++) { g.add(B(2.1, .08, .9, '#4a2c1c', -8.8, .8 + i * 1.0, -9.25)); put(g, vase(['#d8d0c0', '#4a5a8a', '#8a3a2a', '#d8d0c0'][i], .55)).position.set(-8.8 + (i % 2 ? .4 : -.4), .84 + i * 1.0, -9.2); }
  { const gl = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 4.0), new THREE.MeshStandardMaterial({ color: '#b8d0e8', transparent: true, opacity: .08, roughness: .04, depthWrite: false })); gl.position.set(-8.8, 2.2, -8.72); g.add(gl); }
  // portraits
  [-3.6, 3.6].forEach((x, i) => { const f = frame(1.3, 1.7, X.portrait(['#e8c8a0', '#d8b890'][i], ['#14141a', '#2a2a30'][i])); f.position.set(x, 4.1, -9.76); g.add(f);  });
  sconce(g, -2.0, 4.0, -9.74, 0, '#ffb36a', 0); sconce(g, 2.0, 4.0, -9.74, 0, '#ffb36a', 0); { const pl = new THREE.PointLight('#ffb36a', 12, 16, 2); pl.position.set(-5, 4, -8); g.add(pl); const p2 = pl.clone(); p2.position.set(5, 4, -8); g.add(p2); }
  // rug (flat, two tones + brass ring), chairs
  { const r1 = new THREE.Mesh(new THREE.CircleGeometry(3.2, 56), new THREE.MeshStandardMaterial({ color: '#5a1a24', roughness: .95 })); r1.rotation.x = -Math.PI / 2; r1.scale.set(1, .72, 1); r1.position.set(0, .025, -2.0); r1.receiveShadow = true; g.add(r1); const r2 = new THREE.Mesh(new THREE.CircleGeometry(2.6, 56), new THREE.MeshStandardMaterial({ color: '#7a2433', roughness: .95 })); r2.rotation.x = -Math.PI / 2; r2.scale.set(1, .72, 1); r2.position.set(0, .03, -2.0); g.add(r2); const r3 = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.3, 56), new THREE.MeshStandardMaterial({ color: gold, roughness: .5, metalness: .5 })); r3.rotation.x = -Math.PI / 2; r3.scale.set(1, .72, 1); r3.position.set(0, .035, -2.0); g.add(r3); }
  { const c1 = chair('#6a1a28'); c1.position.set(-8.2, 0, 3.0); c1.rotation.y = Math.PI / 2 + .3; g.add(c1); const c2 = chair('#6a1a28'); c2.position.set(8.4, 0, 1.0); c2.rotation.y = -Math.PI / 2 - .25; g.add(c2); }
  g.add(H.S.dust(30, [[-8, 0, -9], [8, 7, 5]], '#ffd9a0'));
  const ut = wk(K, { outfit: 'suit', suit: '#17171c', stripe: '#3a3a44', lapel: '#0e0e12', tie: '#c9a23a', hatType: 'bowler', hatColor: '#0e0e12', hair: '#c8c8d0', skin: '#e8e0d0', mustache: true, expr: 'deadpan', scale: 1.0 }); ut.position.set(2.6, 0, -3.0); ut.rotation.y = -.5; g.add(ut);
  const cl = wk(K, { outfit: 'suit', suit: '#6a2a8a', stripe: '#a070c8', lapel: '#4a1a62', tie: '#f2f2f2', hatType: 'bowler', hatColor: '#3a1a4a', hair: '#2a1c14', skin: '#f1d9b5', mustache: true, expr: 'scared', scale: .92 }); cl.position.set(-1.6, 0, -2.4); cl.rotation.y = .45; g.add(cl);
  g.userData.cast = { undertaker: ut, client: cl };
}
const windowWall = (L, g, o) => L.windowWall(g, o);

// ---------- 2: INVENTOR'S WORKSHOP ----------
export function workshop(g, H) {
  const L = lib(H), { K, X, THREE, mk, brass, iron, lathe, rod, bell, coffin, sconce, barrel, vase, B, C, Sp } = L, wallMap = K.rep(X.boards('#58402a'), 3, 2);
  K.room(g, { w: 22, d: 24, h: 8, z0: -10, floor: K.rep(X.boards('#5a4028'), 4, 5), wall: wallMap, trim: '#2a1a10', fr: .4, fm: 0, strips: false, ceil: '#2a1c14' });
  windowWall(L, g, { sx: 1, zc: -2.5, zw: 4, y0: 1.8, y1: 6.0, d: 24, z0: -10, h: 8, w: 22, map: wallMap, curtain: '#2a3a52' });
  g.add(B(22, .45, .5, '#2a1c10', 0, 7.7, -9.8, { roughness: .5 })); g.add(B(22, .5, .6, '#3a2616', 0, 7.35, -4.8, { roughness: .6 }));
  // bench with real legs, shelf, vise, tools
  g.add(B(10.2, .16, 2.8, '#8a5a34', -1, 1.3, -6.6, { roughness: .32 })); g.add(B(9.6, .3, 2.4, '#4a3220', -1, 1.05, -6.6)); for (const x of [-5.6, 3.6]) for (const z of [-7.6, -5.6]) g.add(B(.38, 1.0, .38, '#4a3220', x, .5, z)); g.add(B(9.4, .1, 2.0, '#3a2616', -1, .45, -6.6));
  g.add(B(.6, .5, .5, '#3a3a40', 3.4, 1.65, -5.7, { metalness: .8, roughness: .45 })); g.add(B(.2, .35, .5, '#2a2a30', 3.4, 2.0, -5.7, { metalness: .8, roughness: .45 }));
  { const cf = coffin(3.8, 1.5, .62, '#3a2216', gold, { open: true }); cf.scale.setScalar(.62); cf.rotation.y = Math.PI / 2; cf.position.set(-2.4, 1.38, -6.6); g.add(cf); const lid = coffin(3.8, 1.5, .02, '#3a2216', gold); lid.scale.setScalar(.62); lid.rotation.set(0, Math.PI / 2, .4); lid.position.set(-4.4, 1.95, -6.2); g.add(lid); }
  for (let i = 0; i < 3; i++) { const bx = .8 + i * 1.5, bl = bell(.5 + i * .08); bl.position.set(bx, 4.8 - i * .1, -6.6); g.add(bl); g.add(rod([bx, 7.1, -6.6], [bx, 5.85 - i * .1 + 0.1, -6.6], .018, '#d8c898', { roughness: .9 })); }
  // rolled plans, jars, hammer
  for (let i = 0; i < 4; i++) { const r = mk(new THREE.CylinderGeometry(.14, .14, 1.4, 14), '#e8dcc0', { roughness: .85 }, 1.2 + i * .28, 1.55, -7.4); r.rotation.z = Math.PI / 2; g.add(r); }
  for (let i = 0; i < 3; i++) put(g, vase(['#b0c8c0', '#c8b890', '#b0c8c0'][i], .5)).position.set(5.3 + i * .55, 1.38, -7.2);
  g.add(B(.9, .06, .1, '#6a4528', 2.4, 1.4, -5.4, { roughness: .5 })); g.add(B(.28, .2, .14, '#3a3a40', 2.0, 1.48, -5.4, { metalness: .8, roughness: .45 }));
  // boards on the back wall (framed, not coplanar)
  { const bl = K.sign('PLAN:\nBELL + ROPE\n+ LADDER', 3.0, 2.6, '#1a3a6a', '#e8f0ff', false, 100); bl.position.set(-8.0, 4.4, -9.62); g.add(bl); g.add(B(3.3, 2.9, .16, '#e8e0d0', -8.0, 4.4, -9.76, { roughness: .8 })); }
  { const bl = K.sign('SAFETY\nCOFFIN No. 30', 3.0, 1.8, '#1a3a6a', '#e8f0ff', false, 100); bl.position.set(-2.6, 5.0, -9.62); g.add(bl); g.add(B(3.3, 2.1, .16, '#e8e0d0', -2.6, 5.0, -9.76, { roughness: .8 })); }
  // cog on wall
  { const cg = new THREE.Group(); cg.add(mk(new THREE.CylinderGeometry(1.0, 1.0, .25, 36), '#4a4a52', iron).rotateX(Math.PI / 2)); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; const t = B(.3, .34, .25, '#4a4a52', Math.cos(a) * 1.1, Math.sin(a) * 1.1, 0, iron); t.rotation.z = a; cg.add(t); } cg.add(mk(new THREE.CylinderGeometry(.3, .3, .35, 20), '#8a6a28', brass).rotateX(Math.PI / 2)); cg.position.set(5.5, 4.2, -9.6); g.add(cg); }
  // shelving + barrels
  g.add(B(2.0, 4.4, .9, '#3a2616', -9.4, 2.2, -9.3, { roughness: .5 })); for (let i = 0; i < 5; i++) { g.add(B(1.8, .08, .8, '#5a3c22', -9.4, .7 + i * .9, -9.25)); for (let k = 0; k < 3; k++) g.add(mk(new THREE.CylinderGeometry(.16, .18, .42, 14), ['#8a8a92', '#b9892e', '#6a4a2a'][(i + k) % 3], { roughness: .45, metalness: i % 2 ? .6 : .1 }, -9.9 + k * .5, .96 + i * .9, -9.2)); }
  for (const [x, z] of [[7.4, -8.4], [8.5, -7.6], [7.9, -6.4]]) put(g, barrel(.8)).position.set(x, 0, z);
  // lamps
  { const lp = new THREE.Group(); lp.add(lathe([[.12, 0], [.4, .0], [.62, .35], [.66, .42]], '#2a5a3a', { roughness: .4, metalness: .3 }, 0, 0, 0)); lp.add(mk(new THREE.SphereGeometry(.17, 12, 10), K.glow('#ffd08a', 1.5), null, 0, -.1, 0)); lp.add(rod([0, .3, 0], [0, 1.6, 0], .025, '#2a1c10')); lp.position.set(-1, 4.7, -3.2); g.add(lp); const pl = new THREE.PointLight('#ffc27a', 34, 22, 2); pl.position.set(-1, 4.4, -3.2); g.add(pl); }
  sconce(g, 4.2, 4.0, -9.74, 0); sconce(g, -6.0, 3.8, -9.74, 0, '#ffb36a', 0);
  { const cl = H.S.clock(3, 40, .5); cl.position.set(1.5, 6.4, -9.5); g.add(cl); }
  g.add(H.S.dust(30, [[-9, 0, -9], [9, 7, 5]], '#ffd9a0'));
  const iv = wk(K, { outfit: 'lab', suit: '#d8cfa8', tie: '#6a4a2a', shirt: '#a89870', glasses: true, mustache: true, hair: '#b8b8c0', skin: '#e2bd92', expr: 'proud', scale: .95 }); iv.position.set(1.2, 0, -3.8); iv.rotation.y = -.25; g.add(iv);
  g.userData.cast = { inventor: iv };
}

// ---------- 3: GRAVEYARD CUTAWAY (coffin, shaft with ladder, bell) ----------
export function graveyard(g, H) {
  const L = lib(H), { K, X, THREE, mk, brass, iron, lathe, rod, bell, coffin, headstone, B, C, Sp } = L;
  const dm = new THREE.MeshStandardMaterial({ map: K.rep(X.strata(), 3, 1), roughness: 1 });
  const slab = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), dm); m.position.set(x, y, z); m.receiveShadow = true; g.add(m); return m; };
  slab(14, 6, 6, -10, -3, 1); slab(14, 6, 6, 10, -3, 1); slab(6, 1.2, 6, 0, -5.4, 1); slab(40, 14, 14, 0, -13, 6); { const bk = new THREE.Mesh(new THREE.PlaneGeometry(40, 6), dm); bk.position.set(0, -3, -2); bk.receiveShadow = true; g.add(bk); }
  const grass = new THREE.MeshStandardMaterial({ map: K.rep(X.calm('#2c4a28', .035), 6, 3), roughness: 1 });
  for (const sx of [-1, 1]) { const gt = new THREE.Mesh(new THREE.BoxGeometry(14, .3, 6), grass); gt.position.set(sx * 10, .15, 1); gt.receiveShadow = true; g.add(gt); }
  const gnd = new THREE.Mesh(new THREE.PlaneGeometry(110, 60), new THREE.MeshStandardMaterial({ map: K.rep(X.calm('#223a22', .035), 16, 8), roughness: 1 })); gnd.rotation.x = -Math.PI / 2; gnd.position.set(0, .01, -32); gnd.receiveShadow = true; g.add(gnd);
  // coffin in the pit: open, satin lined, lid leaning on the wall
  { const cf = coffin(3.8, 1.5, .62, '#3a2216', gold, { open: true }); cf.scale.setScalar(1.22); cf.position.set(0, -4.8, 1); g.add(cf); const lid = coffin(3.8, 1.5, .02, '#3a2216', gold); lid.rotation.set(0, 0, 1.2); lid.position.set(2.7, -4.7, .2); lid.rotation.y = .5; g.add(lid); }
  // timber shaft (open front) with ladder, bell cord and bell above ground
  { const wd = '#4a3220'; g.add(B(.12, 4.8, .9, wd, -.45, -2.4, 1.0, { roughness: .6 })); g.add(B(.12, 4.8, .9, wd, .45, -2.4, 1.0, { roughness: .6 })); g.add(B(1.0, 4.8, .1, wd, 0, -2.4, .58, { roughness: .6 }));
    for (const sx of [-.28, .28]) g.add(B(.05, 4.4, .05, '#6a4a2a', sx, -2.4, 1.2, { roughness: .6 })); for (let i = 0; i < 11; i++) g.add(B(.6, .04, .05, '#6a4a2a', 0, -4.2 + i * .4, 1.2, { roughness: .6 }));
    g.add(rod([.12, 3.0, 1.0], [.12, -4.3, 1.0], .012, '#e8dca8', { roughness: .9 })); g.add(mk(new THREE.TorusGeometry(.07, .015, 8, 14), gold, brass, .12, -4.28, 1.0));
    g.add(B(1.1, .18, 1.1, '#3a3a40', 0, .1, 1.0, iron)); const post = C(.07, .09, 2.8, '#1c1c22', 0, 1.5, 1.0, 12, iron); g.add(post); const bl = bell(.95); bl.position.set(0, 1.6, 1.0); g.add(bl); g.userData.bell = bl; g.add(rod([-.55, 2.0, 1.0], [.55, 2.0, 1.0], .05, '#1c1c22', iron)); }
  { const cp = K.sign('RING IF ALIVE', 2.8, .6, '#1c0c10', gold, false, 100); cp.position.set(0, 4.0, 1.0); g.add(cp); g.add(rod([-1.0, 3.2, 1.0], [-1.0, 3.7, 1.0], .03, '#1c1c22', iron)); g.add(rod([1.0, 3.2, 1.0], [1.0, 3.7, 1.0], .03, '#1c1c22', iron)); }
  // cemetery: arched headstones at varied depth, iron fence, cypress silhouettes, church, moon
  const placeStone = (x, z, h, ry) => { const hs = headstone(.95, h); hs.position.set(x, .3, z); hs.rotation.y = ry; g.add(hs); const bs = B(1.2, .3, .6, '#7c7e79', x, .15, z, { roughness: .9 }); g.add(bs); };
  [[-13, 1.2, 1.6, .1], [-8.6, -.4, 1.2, -.08], [8.8, .3, 1.5, .06], [13.5, -.8, 1.9, -.12], [-5, -5, 1.4, .1], [6, -6, 1.7, -.05], [-11, -8, 1.6, .15], [11, -9.5, 1.3, 0], [-15, -13, 1.8, -.1], [3, -14, 1.5, .08], [-3, -16, 1.4, 0], [16, -15, 1.7, .1]].forEach(a => placeStone(...a));
  for (let i = 0; i < 14; i++) { const x = -20 + i * 3.1, z = -20; g.add(rod([x, 0, z], [x, 2.6, z], .06, '#1c1c22', iron)); g.add(mk(new THREE.ConeGeometry(.12, .4, 4), '#1c1c22', iron, x, 2.8, z)); } g.add(rod([-20, 2.2, -20], [23.6, 2.2, -20], .05, '#1c1c22', iron)); g.add(rod([-20, .8, -20], [23.6, .8, -20], .05, '#1c1c22', iron));
  for (const [x, z, s] of [[-22, -26, 1.3], [-14, -30, 1], [18, -28, 1.4], [26, -24, 1.1], [-30, -22, 1.2]]) g.add(mk(new THREE.ConeGeometry(1.6 * s, 11 * s, 14), '#101c14', { roughness: 1 }, x, 5.5 * s, z));
  { const ch = new THREE.Group(); ch.add(B(8, 7, 6, '#1c2230', 0, 3.5, 0)); ch.add(mk(new THREE.CylinderGeometry(.01, 3.3, 3.2, 4), '#141a26', { roughness: 1 }, 0, 8.6, 0).rotateY(Math.PI / 4)); ch.add(B(2.4, 11, 2.4, '#1c2230', 5.2, 5.5, 0)); ch.add(mk(new THREE.ConeGeometry(1.9, 4, 4), '#141a26', { roughness: 1 }, 5.2, 13, 0).rotateY(Math.PI / 4)); for (const wy of [3.2, 8.5]) ch.add(mk(new THREE.PlaneGeometry(.8, 1.8), K.glow('#ffc070', 1.3), null, wy > 5 ? 5.2 : -1.5, wy, wy > 5 ? 1.25 : 3.02)); ch.position.set(-4, 0, -34); g.add(ch); }
  { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const cx = cv.getContext('2d'), gr = cx.createRadialGradient(118, 112, 20, 128, 128, 128); gr.addColorStop(0, '#fbf8e6'); gr.addColorStop(.75, '#e4dfc2'); gr.addColorStop(1, '#b8b49c'); cx.fillStyle = gr; cx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 26; i++) { const a = rnd() * 6.283, r = rnd() * 92, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, rr = 6 + rnd() * 26; const g2 = cx.createRadialGradient(x, y, 0, x, y, rr); g2.addColorStop(0, 'rgba(120,118,104,' + (.18 + rnd() * .2) + ')'); g2.addColorStop(1, 'rgba(120,118,104,0)'); cx.fillStyle = g2; cx.beginPath(); cx.arc(x, y, rr, 0, 6.283); cx.fill(); }
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const mo = new THREE.Mesh(new THREE.CircleGeometry(2.2, 64), new THREE.MeshBasicMaterial({ map: tx, color: '#ffffff', fog: false })); mo.position.set(-8, 14, -44); g.add(mo);
    const hc = document.createElement('canvas'); hc.width = hc.height = 128; const hx = hc.getContext('2d'), hg = hx.createRadialGradient(64, 64, 0, 64, 64, 56); hg.addColorStop(0, 'rgba(190,210,255,.55)'); hg.addColorStop(.35, 'rgba(150,180,255,.18)'); hg.addColorStop(1, 'rgba(120,150,255,0)'); hx.fillStyle = hg; hx.fillRect(0, 0, 128, 128); const ht = new THREE.CanvasTexture(hc);
    for (const [sz, op, z] of [[9, .9, -44.2], [20, .45, -44.4], [38, .22, -44.6]]) { const sp = new THREE.Mesh(new THREE.PlaneGeometry(sz, sz), new THREE.MeshBasicMaterial({ map: ht, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); sp.position.set(-8, 14, z); g.add(sp); } }
  for (let i = 0; i < 70; i++) { const st = new THREE.Mesh(new THREE.CircleGeometry(.07, 6), K.glow('#ffffff', 2)); st.position.set(-34 + rnd() * 68, 7 + rnd() * 24, -45); g.add(st); }
  { const pl = new THREE.SpotLight('#9fb8ff', 520, 80, .5, .9, 2); pl.position.set(-8, 16, 14); pl.target.position.set(0, -2, 1); pl.castShadow = true; pl.shadow.mapSize.set(1024, 1024); pl.shadow.bias = -.0004; g.add(pl, pl.target); const lamp = new THREE.PointLight('#ffb870', 30, 14, 2); lamp.position.set(2.4, -3.2, 3); g.add(lamp); }
  g.add(H.S.dust(25, [[-10, 0, -4], [10, 6, 6]], '#9ab0c8'));
  const sk = wk(K, { outfit: 'suit', suit: '#6a2a8a', stripe: '#a070c8', lapel: '#4a1a62', tie: '#f2f2f2', hatType: 'bowler', hatColor: '#3a1a4a', hair: '#2a1c14', skin: '#f1d9b5', mustache: true, expr: 'sad', scale: .62 }); sk.rotation.z = Math.PI / 2; sk.position.set(1.3, -4.45, 1); g.add(sk);
  g.userData.cast = {}; g.userData.hide = [sk];
}

// ---------- 4: PATENT OFFICE ----------
export function patentOffice(g, H) {
  const L = lib(H), { K, X, THREE, mk, brass, iron, lathe, rod, sconce, vase, frame, B, C, Sp } = L, wallMap = K.rep(X.calm('#2c4636', .02), 3, 2);
  K.room(g, { w: 22, d: 24, h: 8, z0: -10, floor: K.rep(X.boards('#5a4630'), 4, 5), wall: wallMap, trim: '#1c140c', fr: .4, fm: 0, strips: false, ceil: '#24302a' });
  windowWall(L, g, { sx: -1, zc: -2.0, zw: 4, y0: 1.8, y1: 6.0, d: 24, z0: -10, h: 8, w: 22, map: wallMap, curtain: '#1c3a2a' });
  g.add(B(22, 2.2, .2, '#2a1c10', 0, 1.1, -9.9, { roughness: .45 })); g.add(B(22, .16, .3, '#3a2616', 0, 2.3, -9.85, { roughness: .4 })); g.add(B(22, .45, .45, '#2a1c10', 0, 7.75, -9.8, { roughness: .45 }));
  { const sg = K.sign('PATENT OFFICE\nEST. 1790', 6, 1.6, '#1c140c', gold, false, 100); sg.position.set(0, 6.0, -9.56); g.add(sg); g.add(B(6.3, 1.9, .16, gold, 0, 6.0, -9.72, { roughness: .35, metalness: .8 })); }
  // archive shelving with neat boxes
  const cols = ['#d8cdb4', '#b8a888', '#8aa090', '#a89078'];
  for (let k = 0; k < 4; k++) { const x = -7.2 + k * 4.8; g.add(B(3.4, 4.2, .9, '#3a2616', x, 2.1 + .0, -9.2, { roughness: .45 })); for (let r = 0; r < 5; r++) { g.add(B(3.1, .07, .85, '#5a3c22', x, .55 + r * .78, -9.15)); for (let i = 0; i < 5; i++) { const bx = x - 1.2 + i * .6; g.add(B(.5, .6, .7, cols[(i + r + k) % 4], bx, .92 + r * .78, -9.12, { roughness: .85 })); g.add(B(.2, .1, .02, '#f4ecd8', bx, .98 + r * .78, -8.76, { roughness: .7 })); } } }
  // desk with banker's lamp, inkwell, stamp, papers
  g.add(B(9, .16, 2.4, '#7a4a2a', 0, 1.35, -5.2, { roughness: .3 })); g.add(B(8.4, .6, 2.0, '#4a3220', 0, 1.0, -5.2)); for (const x of [-4.1, 4.1]) for (const z of [-5.9, -4.5]) g.add(B(.4, 1.0, .4, '#4a3220', x, .5, z)); g.add(B(8.6, .06, 2.2, '#2a4a3a', 0, 1.46, -5.2, { roughness: .8 }));
  for (let i = 0; i < 6; i++) put(g, B(.9, .04 + (i % 3) * .01, 1.2, '#d6cdb6', -3.2 + (i % 3) * 1.3, 1.52 + (i / 3 | 0) * .05, -5.3 + (i % 2) * .3, { roughness: .9 })).rotation.y = (i - 3) * .06;
  { const lp = new THREE.Group(); lp.add(mk(new THREE.CylinderGeometry(.24, .3, .12, 20), '#a07a28', brass, 0, .06, 0)); lp.add(rod([0, .1, 0], [0, 1.1, 0], .04, '#a07a28', brass)); const sh = lathe([[.2, 0], [.5, .0], [.66, .38], [.68, .46]], '#1f6a3a', { roughness: .3, metalness: .2 }, 0, 1.05, 0); lp.add(sh); lp.add(mk(new THREE.SphereGeometry(.13, 12, 10), K.glow('#ffd08a', 1.5), null, 0, 1.0, 0)); lp.position.set(-1.8, 1.52, -5.3); g.add(lp); const pl = new THREE.PointLight('#ffc27a', 12, 22, 2); pl.position.set(-1.8, 3.4, -4.6); g.add(pl); }
  { const ik = lathe([[0, 0], [.16, 0], [.18, .1], [.1, .2], [.12, .24], [0, .24]], '#14141a', { roughness: .2, metalness: .3 }, 1.0, 1.52, -5.0); g.add(ik); g.add(rod([1.0, 1.74, -5.0], [1.3, 2.5, -4.9], .012, '#f2f2f2', { roughness: .9 })); }
  g.add(B(1.0, .1, .7, '#14141a', 2.7, 1.55, -5.2, { roughness: .4 })); g.add(B(.55, .35, .5, '#8a2a1c', 2.7, 1.8, -5.2, { roughness: .4 })); g.add(mk(new THREE.CylinderGeometry(.12, .14, .3, 12), '#1c1c22', { roughness: .4 }, 2.7, 2.1, -5.2));
  { const st = K.sign('PATENTED', 2.2, .7, '#8a2a1c', '#fff', false, 100); st.position.set(-3.0, 1.55, -4.5); st.rotation.x = -Math.PI / 2; g.add(st); }
  { const bd = K.sign('No. 81,437\nVESTER 1868\nCOFFIN + LADDER', 3.2, 2.4, '#1a3a6a', '#e8f0ff', false, 100); bd.position.set(8.0, 4.2, -9.62); g.add(bd); g.add(B(3.5, 2.7, .16, '#e8e0d0', 8.0, 4.2, -9.76, { roughness: .8 })); }
  for (const x of [-9.6, 9.8]) { g.add(B(2.0, 2.8, 1.0, '#3a2a1a', x, 1.4, -4.0, { roughness: .4 })); for (let i = 0; i < 4; i++) { g.add(B(1.8, .6, .04, '#4a3622', x, .5 + i * .66, -3.48, { roughness: .4 })); g.add(B(.4, .06, .06, '#a07a28', x, .56 + i * .66, -3.43, brass)); } }
  { const cl = H.S.clock(3, 52, .5); cl.position.set(-5.5, 6.6, -9.5); g.add(cl); }
  sconce(g, -3.5, 4.0, -9.74, 0, '#ffb36a', 0); sconce(g, 3.6, 4.0, -9.74, 0); sconce(g, 6.4, 3.4, -9.74, 0, '#ffb36a', 0);
  g.add(H.S.dust(30, [[-9, 0, -9], [9, 7, 5]], '#ffe6c8'));
  const pc = wk(K, { outfit: 'suit', suit: '#4a5a3a', stripe: '#8a9a6a', lapel: '#2a3a24', tie: '#7a3a2a', hair: '#3b2416', glasses: true, skin: '#e8c8a0', expr: 'deadpan', scale: .92 }); pc.position.set(.4, 0, -3.8); pc.rotation.y = .1; g.add(pc);
  g.userData.cast = { clerk: pc };
}

// ---------- 5: MODERN DOORSTEP AT NIGHT ----------
export function doorstep(g, H) {
  const L = lib(H), { K, X, THREE, mk, brass, iron, lathe, rod, vase, B, C, Sp } = L;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(50, 36), new THREE.MeshStandardMaterial({ map: K.rep(X.calm('#34343c', .03), 8, 6), roughness: .75 })); ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -2); ground.receiveShadow = true; g.add(ground);
  const wl = new THREE.Mesh(new THREE.PlaneGeometry(40, 12), new THREE.MeshStandardMaterial({ map: K.rep(X.brick('#6a4a40', '#3a3a44'), 12.5, 3.75), roughness: .9 })); wl.position.set(0, 6, -7); wl.receiveShadow = true; g.add(wl);
  // panelled door in a proper frame, transom, steps
  const dc = '#243c78'; g.add(B(3.7, 5.6, .3, '#e8e8ee', 0, 2.8, -6.85, { roughness: .45 })); g.add(B(3.1, 5.0, .22, dc, 0, 2.5, -6.7, { roughness: .35 }));
  for (const [x, y, w, h] of [[-.7, 1.2, 1.1, 1.4], [.7, 1.2, 1.1, 1.4], [-.7, 3.4, 1.1, 1.2], [.7, 3.4, 1.1, 1.2]]) { g.add(B(w, h, .1, dc, x, y, -6.56, { roughness: .35 })); g.add(B(w * .72, h * .72, .05, hexMulCol(dc, .8), x, y, -6.5, { roughness: .35 })); }
  g.add(B(3.4, .9, .2, '#e8e8ee', 0, 5.3, -6.8, { roughness: .45 })); { const tg = new THREE.Mesh(new THREE.PlaneGeometry(3.0, .66), K.glow('#ffcf8a', 1.2)); tg.position.set(0, 5.3, -6.68); g.add(tg); for (const x of [-1, 0, 1]) g.add(B(.05, .66, .03, '#e8e8ee', x, 5.3, -6.66)); }
  g.add(mk(new THREE.SphereGeometry(.14, 16, 12), '#b98a2e', brass, .95, 2.6, -6.44)); g.add(mk(new THREE.CylinderGeometry(.2, .2, .04, 20), '#b98a2e', brass, .95, 2.6, -6.5).rotateX(Math.PI / 2)); g.add(B(.7, .14, .06, '#b98a2e', 0, 3.5, -6.5, brass)); g.add(mk(new THREE.TorusGeometry(.22, .035, 10, 24), '#b98a2e', brass, 0, 4.0, -6.46));
  g.add(B(4.4, .22, 1.8, '#a8a8ac', 0, .11, -5.6, { roughness: .8 })); g.add(B(4.8, .22, 1.2, '#9a9aa0', 0, .0, -4.5, { roughness: .8 })); g.add(B(5.2, .1, 4, '#8a8a90', 0, -.03, -2, { roughness: .85 }));
  // modern doorbell (the punchline prop) + number plate
  g.add(B(.56, .8, .14, '#14141a', 2.4, 2.6, -6.78, { roughness: .3, metalness: .4 })); g.add(mk(new THREE.CylinderGeometry(.13, .13, .06, 20), K.glow('#7fe0ff', 2.2), null, 2.4, 2.75, -6.68).rotateX(Math.PI / 2)); g.add(Sp(.06, K.glow('#ff3b30', 2.6), 2.4, 2.35, -6.7));
  { const bn = K.sign('PRESS', .8, .3, '#14141a', '#ffd070', false, 100); bn.position.set(2.4, 2.05, -6.7); g.add(bn); }
  { const wm = K.sign('WELCOME\n(PLEASE KNOCK)', 2.6, 1.1, '#5a3a22', '#f4e8c8', false, 100); wm.rotation.x = -Math.PI / 2; wm.position.set(0, .24, -4.7); g.add(wm); }
  for (const sx of [-1, 1]) { g.add(rod([sx * 4.4, 0, -6.4], [sx * 4.4, 3.6, -6.4], .07, '#1c1c22', iron)); const lt = new THREE.Group(); lt.add(mk(new THREE.BoxGeometry(.5, .7, .5), K.glow('#ffd9a0', 1.8), null)); lt.add(mk(new THREE.ConeGeometry(.42, .3, 4), '#1c1c22', iron, 0, .5, 0).rotateY(Math.PI / 4)); lt.position.set(sx * 4.4, 4.0, -6.4); g.add(lt); const pl = new THREE.PointLight('#ffb870', 38, 20, 2); pl.position.set(sx * 4.4, 3.8, -5.6); g.add(pl); }
  // upstairs windows for depth
  for (const x of [-7, -2.6, 2.6, 7]) { g.add(B(2.0, 3.0, .2, '#e8e8ee', x, 8.6, -6.9, { roughness: .45 })); const w2 = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.6), (x < 0) ? K.glow('#ffc878', 1.2) : new THREE.MeshStandardMaterial({ color: '#1c2234', roughness: .1, metalness: .3 })); w2.position.set(x, 8.6, -6.76); g.add(w2); g.add(B(1.7, .08, .08, '#e8e8ee', x, 8.6, -6.72)); }
  // planters with clipped boxwood
  for (const x of [-3.9, 3.9]) { g.add(lathe([[0, 0], [.55, 0], [.7, .9], [.76, 1.0], [.64, 1.0], [.6, .9], [0, .85]], '#8a4a30', { roughness: .7 }, x, 0, -5.2)); const bx = new THREE.Mesh(new THREE.IcosahedronGeometry(.62, 3), new THREE.MeshStandardMaterial({ color: '#2f6a3a', roughness: .9 })); bx.position.set(x, 1.5, -5.2); bx.castShadow = true; g.add(bx); }
  // street beyond: opposite houses, lamp, moon (real depth)
  for (let i = 0; i < 8; i++) { const hh = 10 + rnd() * 6, hx = -28 + i * 8; const hm = new THREE.Mesh(new THREE.BoxGeometry(7, hh, 6), new THREE.MeshStandardMaterial({ map: K.rep(X.brick(['#5a3a30', '#4a4a56', '#5a4a3a'][i % 3], '#2a2a30'), 2, 3), roughness: .9 })); hm.position.set(hx, hh / 2, -26); g.add(hm); for (let r = 0; r < 3; r++) for (const wx of [-1.6, 1.6]) { const wn = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.6), rnd() < .4 ? K.glow('#ffc878', 1.4) : new THREE.MeshStandardMaterial({ color: '#1c2234', roughness: .1 })); wn.position.set(hx + wx, 2.6 + r * 3.2, -22.95); g.add(wn); } }
  { const mo = new THREE.Mesh(new THREE.CircleGeometry(1.6, 40), K.glow('#f4f0d0', 1.1)); mo.position.set(9, 18, -40); g.add(mo); }
  { const sp = new THREE.SpotLight('#9fb8ff', 420, 70, .6, .9, 2); sp.position.set(10, 18, 10); sp.target.position.set(0, 1, -4); sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -.0004; g.add(sp, sp.target); }
  g.add(H.S.dust(25, [[-8, 0, -5], [8, 5, 5]], '#aac0ff'));
  const mp = wk(K, { outfit: 'suit', suit: '#e0709a', stripe: '#f4a8c4', tie: '#e0709a', hair: '#2a1c14', skin: '#f1d9b5', expr: 'worry', scale: .9 }); mp.position.set(.2, 0, -2.6); mp.rotation.y = -.1; g.add(mp);
  g.userData.cast = { neighbor: mp };
}
function hexMulCol(h, k) { const n = parseInt(h.slice(1), 16); const f = (v) => Math.max(0, Math.min(255, v * k | 0)); return '#' + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map(v => v.toString(16).padStart(2, '0')).join(''); }
