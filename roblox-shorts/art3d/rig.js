// Reusable Roblox-style (R6 proportions) character rig for Three.js. Units ~ studs.
// makeCharacter(spec) -> { group, parts, setExpression(name), pose(name) }
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const EXPRESSIONS = ['smile', 'laugh', 'surprised', 'smug', 'sad', 'frown'];

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function faceTexture(expr, o = {}) {
  const ink = o.ink || '#1b1b1d';
  return canvasTex(512, 512, (g) => {
    g.clearRect(0, 0, 512, 512); g.lineCap = 'round'; g.lineJoin = 'round'; g.fillStyle = ink; g.strokeStyle = ink;
    const eye = (x, y, rx, ry, lid = 0) => {
      if (o.blink) { g.save(); g.strokeStyle = ink; g.lineWidth = 9; g.beginPath(); g.moveTo(x - rx - 2, y + 4); g.quadraticCurveTo(x, y + 14, x + rx + 2, y + 4); g.stroke(); g.restore(); return; }
      g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = ink; g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x - rx * .3, y - ry * .35, rx * .26, 0, Math.PI * 2); g.fill();
      if (lid) { // half-closed lid, clipped to the eye so nothing spills outside it
        g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.clip();
        g.fillStyle = o.lid || '#e9cdbb'; g.fillRect(x - rx - 2, y - ry - 2, rx * 2 + 4, ry * 2 * lid + 2); g.restore();
        g.strokeStyle = ink; g.lineWidth = 7; g.beginPath(); g.moveTo(x - rx - 2, y - ry + ry * 2 * lid); g.lineTo(x + rx + 2, y - ry + ry * 2 * lid); g.stroke();
      }
      g.restore();
    };
    const L = 168, R = 344, EY = 214;
    g.lineWidth = 12;
    switch (expr) {
      case 'laugh':
        eye(L, EY + 4, 17, 11); eye(R, EY + 4, 17, 11); // squinting happy eyes
        g.beginPath(); g.moveTo(160, 344); g.quadraticCurveTo(256, 356, 352, 344); g.quadraticCurveTo(340, 440, 256, 448); g.quadraticCurveTo(172, 440, 160, 344); g.fillStyle = '#2a0f10'; g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.moveTo(166, 348); g.quadraticCurveTo(256, 360, 346, 348); g.lineTo(342, 374); g.quadraticCurveTo(256, 384, 170, 374); g.fill();
        g.fillStyle = '#d9605f'; g.beginPath(); g.ellipse(256, 436, 40, 16, 0, Math.PI, 0); g.fill(); break;
      case 'surprised':
        eye(L, EY - 4, 22, 32); eye(R, EY - 4, 22, 32);
        g.beginPath(); g.ellipse(256, 372, 24, 34, 0, 0, Math.PI * 2); g.fillStyle = '#2a0f10'; g.fill(); break;
      case 'smug':
        eye(L, EY + 2, 17, 25, .38); eye(R, EY + 2, 17, 25, .38);
        g.beginPath(); g.moveTo(190, 362); g.quadraticCurveTo(280, 392, 352, 340); g.stroke(); break;
      case 'sad':
        eye(L, EY + 4, 17, 26); eye(R, EY + 4, 17, 26);
        g.beginPath(); g.moveTo(190, 398); g.quadraticCurveTo(256, 354, 322, 398); g.stroke();
        g.fillStyle = '#7fd0ff'; g.beginPath(); g.ellipse(L - 6, 300, 7, 15, 0, 0, Math.PI * 2); g.fill(); break;
      case 'neutral':
        eye(L, EY, 17, 26); eye(R, EY, 17, 26);
        g.beginPath(); g.moveTo(206, 364); g.lineTo(306, 364); g.stroke(); break;
      case 'frown':
        eye(L, EY, 17, 25); eye(R, EY, 17, 25);
        g.beginPath(); g.moveTo(180, 390); g.quadraticCurveTo(256, 342, 332, 390); g.stroke(); break;
      default: // smile (Rey's default)
        eye(L, EY, 19, 28); eye(R, EY, 19, 28);
        g.lineWidth = 13; g.beginPath(); g.moveTo(172, 346); g.quadraticCurveTo(256, 436, 340, 346); g.stroke();
        g.lineWidth = 9; g.beginPath(); g.moveTo(164, 354); g.lineTo(176, 336); g.moveTo(348, 354); g.lineTo(336, 336); g.stroke(); // smile creases
    }
  }, true);
}

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color: o.map ? '#ffffff' : color, roughness: o.rough ?? .55, metalness: o.metal ?? 0, map: o.map || null, ...(o.extra || {}) });
const rbox = (w, h, d, r = .06, seg = 4) => new RoundedBoxGeometry(w, h, d, seg, r);
function mesh(geo, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; }

function fabricTexture(base, o = {}) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const r = rng(o.seed || 7);
    for (let i = 0; i < (o.folds ?? 40) / 4; i++) { // soft wide folds, low contrast
      const x = r() * w, y = r() * h, l = 50 + r() * 90, a = (r() - .5) * .9, lw = 10 + r() * 16;
      g.strokeStyle = `rgba(${o.dark ? '255,255,255' : '255,255,255'},${.035 + r() * .03})`; g.lineWidth = lw; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
      g.strokeStyle = `rgba(0,0,0,${.035 + r() * .03})`; g.lineWidth = lw * .7; g.beginPath(); g.moveTo(x + lw * .8, y + lw * .8); g.lineTo(x + lw * .8 + Math.cos(a) * l, y + lw * .8 + Math.sin(a) * l); g.stroke();
    }
    if (o.denim) { for (let y = 0; y < h; y += 3) { g.fillStyle = `rgba(255,255,255,${.03 + ((y * 7) % 5) * .008})`; g.fillRect(0, y, w, 1); } }
  });
}

// ---- hair toolkit: tapered, curved locks over a dome (shared by Rey and civilians) ----
export function lockGeo(len, rTop, rBot, depth = .5, bend = 0) {
  const g = new THREE.CylinderGeometry(rTop, rBot, len, 10, 6);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = (len / 2 - p.getY(i)) / len; p.setX(i, p.getX(i) + bend * t * t * len); p.setZ(i, p.getZ(i) * depth); }
  g.translate(0, -len / 2, 0); g.computeVertexNormals(); return g;
}
export function shade(hex, k) { const c = new THREE.Color(hex); c.offsetHSL(0, 0, k); return c; }
export function hairMats(color, rough = .55) {
  return [0, .06, -.01].map((k) => { const c = shade(color, k); return new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: 0, emissive: c, emissiveIntensity: .22 }); });
}
export function addLock(g, mats, r, o) { // o: x,y,z,len,w,tip,rx,ry,rz,bend,depth
  const m = mats[Math.floor(r() * mats.length)];
  const mesh_ = new THREE.Mesh(lockGeo(o.len, o.w ?? .12, o.tip ?? .035, o.depth ?? .5, o.bend ?? 0), m);
  mesh_.position.set(o.x, o.y, o.z); mesh_.rotation.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0); mesh_.castShadow = true; mesh_.receiveShadow = true; g.add(mesh_); return mesh_;
}
export function addDome(g, mats, { y = 5.03, rx = .7, ry = .4, rz = .7 } = {}) {
  const d = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), mats[0]);
  d.scale.set(rx, ry, rz); d.position.y = y; d.castShadow = true; d.receiveShadow = true; g.add(d); return d;
}

// ---- styled hair: many tapered, wavy strand ribbons layered over a dark scalp cap (Roblox-"realistic" look) ----
const HAIR_ZONES = {
  rey: [
    { n: 56, th: [-180, 180], ph: [0, 50], len: [.5, .78], w: [.13, .21], out: .8, down: .25, bias: [0, -.15, 0], grav: [.12, .8], wave: .3 },
    { n: 26, th: [-50, 50], ph: [30, 64], len: [.5, .82], w: [.1, .16], out: .55, down: .8, bias: [.4, 0, .55], grav: [.1, .45], wave: .28 },
    { n: 12, th: [60, 120], ph: [55, 92], len: [.4, .65], w: [.1, .15], out: .3, down: 1, bias: [0, 0, 0], grav: [.05, .2], wave: .2 },
    { n: 8, th: [-120, -60], ph: [55, 92], len: [.18, .3], w: [.1, .14], out: .3, down: 1, bias: [0, 0, 0], grav: [.02, .1], wave: .1 },
    { n: 26, th: [140, 220], ph: [40, 96], len: [.55, .9], w: [.12, .18], out: .35, down: 1, bias: [0, 0, 0], grav: [.05, .25], wave: .25 },
  ],
  slick: [
    { n: 40, th: [-180, 180], ph: [0, 52], len: [.38, .55], w: [.13, .2], out: .6, down: .2, bias: [0, .05, -.7], grav: [.02, .25], wave: .08 },
    { n: 14, th: [-38, 38], ph: [24, 46], len: [.4, .55], w: [.14, .2], out: .5, down: .1, bias: [.1, .8, .45], grav: [.0, .3], wave: .1 },
    { n: 10, th: [60, 120], ph: [55, 92], len: [.3, .42], w: [.1, .14], out: .3, down: 1, bias: [0, 0, 0], grav: [.02, .1], wave: .05 },
    { n: 10, th: [-120, -60], ph: [55, 92], len: [.3, .42], w: [.1, .14], out: .3, down: 1, bias: [0, 0, 0], grav: [.02, .1], wave: .05 },
    { n: 20, th: [140, 220], ph: [40, 96], len: [.4, .6], w: [.12, .17], out: .35, down: 1, bias: [0, 0, 0], grav: [.04, .15], wave: .1 },
  ],
  buns: [
    { n: 34, th: [-180, 180], ph: [0, 52], len: [.4, .6], w: [.13, .2], out: .7, down: .35, bias: [0, 0, -.5], grav: [.03, .3], wave: .1 },
    { n: 20, th: [-50, 50], ph: [36, 62], len: [.3, .42], w: [.11, .17], out: .5, down: 1, bias: [0, 0, .2], grav: [.02, .15], wave: .04 },
    { n: 10, th: [60, 120], ph: [55, 92], len: [.4, .6], w: [.1, .15], out: .3, down: 1, bias: [0, 0, 0], grav: [.05, .2], wave: .15 },
    { n: 10, th: [-120, -60], ph: [55, 92], len: [.4, .6], w: [.1, .15], out: .3, down: 1, bias: [0, 0, 0], grav: [.05, .2], wave: .15 },
    { n: 24, th: [140, 220], ph: [40, 96], len: [.55, .85], w: [.12, .18], out: .35, down: 1, bias: [0, 0, 0], grav: [.05, .25], wave: .2 },
  ],
  teacher: [
    { n: 34, th: [-180, 180], ph: [0, 52], len: [.4, .6], w: [.13, .2], out: .7, down: .3, bias: [0, 0, -.4], grav: [.03, .3], wave: .1 },
    { n: 18, th: [-50, 50], ph: [32, 62], len: [.4, .6], w: [.12, .18], out: .5, down: .9, bias: [-.5, 0, .35], grav: [.04, .3], wave: .12 },
    { n: 10, th: [60, 120], ph: [55, 92], len: [.35, .5], w: [.1, .14], out: .3, down: 1, bias: [0, 0, 0], grav: [.03, .15], wave: .1 },
    { n: 10, th: [-120, -60], ph: [55, 92], len: [.35, .5], w: [.1, .14], out: .3, down: 1, bias: [0, 0, 0], grav: [.03, .15], wave: .1 },
    { n: 18, th: [140, 220], ph: [40, 96], len: [.35, .55], w: [.12, .17], out: .35, down: 1, bias: [0, 0, 0], grav: [.04, .2], wave: .1 },
  ],
  pony: [
    { n: 34, th: [-180, 180], ph: [0, 52], len: [.45, .7], w: [.13, .2], out: .7, down: .3, bias: [0, 0, -.35], grav: [.03, .3], wave: .14 },
    { n: 22, th: [-50, 50], ph: [30, 62], len: [.45, .7], w: [.11, .17], out: .5, down: .85, bias: [.35, 0, .45], grav: [.05, .35], wave: .2 },
    { n: 10, th: [60, 120], ph: [55, 92], len: [.3, .45], w: [.1, .14], out: .3, down: 1, bias: [0, 0, 0], grav: [.03, .15], wave: .1 },
    { n: 10, th: [-120, -60], ph: [55, 92], len: [.3, .45], w: [.1, .14], out: .3, down: 1, bias: [0, 0, 0], grav: [.03, .15], wave: .1 },
  ],
  short: [
    { n: 12, th: [60, 120], ph: [55, 95], len: [.25, .38], w: [.1, .14], out: .3, down: 1, bias: [0, 0, 0], grav: [.02, .1], wave: .08 },
    { n: 12, th: [-120, -60], ph: [55, 95], len: [.25, .38], w: [.1, .14], out: .3, down: 1, bias: [0, 0, 0], grav: [.02, .1], wave: .08 },
    { n: 22, th: [140, 220], ph: [40, 100], len: [.3, .5], w: [.12, .17], out: .35, down: 1, bias: [0, 0, 0], grav: [.03, .15], wave: .08 },
  ],
};
for (const zs of Object.values(HAIR_ZONES)) for (const z of zs) { z.n = Math.round(z.n * 2.3); z.w = z.w.map((x) => x * 1.3); z.grav = [z.grav[0] + .12, z.grav[1] + .4]; z.out *= .55; z.hor = z.hor ?? .6; z.len = z.len.map((x) => x * ((z.th[1] - z.th[0] <= 100 && z.th[0] <= -35 && z.bias[2] > .1) ? .72 : .92)); if (Math.abs(z.th[0]) >= 55 && z.th[1] - z.th[0] < 130 || z.th[0] >= 130) { z.n = Math.round(z.n * 1.7); z.len = z.len.map((x) => x * 1.2); z.w = z.w.map((x) => x * 1.15); } }
export function styledHair(color, style = 'rey') {
  const g = new THREE.Group(), m = hairMats(color, .5); let seed = 11; for (const ch of style) seed = (seed * 31 + ch.charCodeAt(0)) | 0;
  const R = rng(Math.abs(seed) % 9973 + 1);
  const P = (geo, mt, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, mt); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; g.add(o); return o; };
  const ball = (rad, x, y, z, mt = m[1], sx = 1, sy = 1, sz = 1) => { const o = P(new THREE.SphereGeometry(rad, 20, 14), mt, x, y, z); o.scale.set(sx, sy, sz); return o; };
  const dark = shade(color, .03);
  const capM = new THREE.MeshStandardMaterial({ color: dark, roughness: .6, emissive: dark, emissiveIntensity: .5 });
  // dark scalp cap so no skin shows between strands
  if (style !== 'short') P(new RoundedBoxGeometry(1.3, .42, 1.3, 5, .2), capM, 0, 5.1, 0);
  P(new RoundedBoxGeometry(1.24, style === 'short' ? .55 : .8, .26, 5, .12), capM, 0, style === 'short' ? 4.78 : 4.7, -.62);
  P(new RoundedBoxGeometry(.12, .55, .7, 4, .05), capM, -.62, 4.85, -.08); P(new RoundedBoxGeometry(.12, .55, .7, 4, .05), capM, .62, 4.85, -.08);
  // strand ribbons
  const pos = [], col = [], idx = [], V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), C0 = new THREE.Color(), C1 = new THREE.Color();
  const cen = V(0, 4.9, 0), rad = V(.64, .42, .64), baseC = new THREE.Color(color);
  const strand = (S, nrm, dir, len, w, grav, wave, phase, rootC, tipC) => {
    const segs = 9, step = len / segs, p = S.clone(), d = dir.clone().normalize(), side0 = new THREE.Vector3().crossVectors(d, nrm).normalize(); if (side0.lengthSq() < 1e-4) side0.set(1, 0, 0);
    const pts = []; const ds = [];
    for (let i = 0; i <= segs; i++) { pts.push(p.clone()); ds.push(d.clone()); const t = i / segs; d.y -= (grav[0] + (grav[1] - grav[0]) * t * t) * step * 1.6; d.addScaledVector(side0, Math.sin(i * .85 + phase) * wave * step * 1.4); d.normalize(); p.addScaledVector(d, step); }
    for (const cross of [0, 1]) {
      const base = pos.length / 3;
      for (let i = 0; i <= segs; i++) {
        const t = i / segs, wi = w * (1 - .8 * Math.pow(t, 1.8)), dd = ds[i];
        let sd = new THREE.Vector3().crossVectors(dd, nrm); if (sd.lengthSq() < 1e-4) sd.copy(side0); sd.normalize();
        if (cross) sd = new THREE.Vector3().crossVectors(dd, sd).normalize().multiplyScalar(.75);
        const a = pts[i].clone().addScaledVector(sd, wi), b2 = pts[i].clone().addScaledVector(sd, -wi);
        pos.push(a.x, a.y, a.z, b2.x, b2.y, b2.z);
        C0.copy(rootC).lerp(tipC, Math.pow(t, .8)); col.push(C0.r, C0.g, C0.b, C0.r, C0.g, C0.b);
        if (i < segs) { const q = base + i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
      }
    }
  };
  for (const z of HAIR_ZONES[style] || []) for (let k = 0; k < z.n; k++) {
    const th = (z.th[0] + R() * (z.th[1] - z.th[0])) * Math.PI / 180, ph = (z.ph[0] + R() * (z.ph[1] - z.ph[0])) * Math.PI / 180;
    const S = V(cen.x + Math.sin(th) * Math.sin(ph) * rad.x, cen.y + Math.cos(ph) * rad.y, cen.z + Math.cos(th) * Math.sin(ph) * rad.z);
    const nrm = V((S.x - cen.x) / (rad.x * rad.x), (S.y - cen.y) / (rad.y * rad.y), (S.z - cen.z) / (rad.z * rad.z)).normalize();
    const hz = V(S.x - cen.x, 0, S.z - cen.z).normalize().multiplyScalar(z.hor); if (z.th[1] - z.th[0] < 130 && z.ph[0] > 20) hz.multiplyScalar(.15);
    const dir = nrm.clone().multiplyScalar(z.out).add(hz).add(V(0, -z.down, 0)).add(V(z.bias[0] + (R() - .5) * .35, z.bias[1] + (R() - .5) * .2, z.bias[2] + (R() - .5) * .35)).normalize();
    const len = z.len[0] + R() * (z.len[1] - z.len[0]), w = z.w[0] + R() * (z.w[1] - z.w[0]), hl = R() < .22, v = (R() - .5) * .08;
    const tipC = baseC.clone().offsetHSL(0, 0, v + (hl ? .09 : .02)), rootC = baseC.clone().offsetHSL(0, 0, v - .07);
    strand(S, nrm, dir, len, w, z.grav, z.wave, R() * 6, rootC, tipC);
  }
  if (idx.length) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const mt = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: 0, side: THREE.DoubleSide, emissive: shade(color, -.01), emissiveIntensity: .2 }); const hm = new THREE.Mesh(geo, mt); hm.castShadow = true; g.add(hm); }
  if (style === 'buns') [-1, 1].forEach((s) => ball(.34, s * .52, 5.55, -.1, m[1]));
  if (style === 'teacher') ball(.36, 0, 5.62, -.38, m[1]);
  if (style === 'pony') { P(new THREE.TorusGeometry(.2, .05, 8, 16), mat('#e85d75', { rough: .5 }), 0, 5.0, -.7, 1.1);
    const tc = new THREE.CatmullRomCurve3([V(0, 5.0, -.72), V(0, 4.8, -.98), V(0, 4.3, -1.1), V(0, 3.7, -1.0)]); const tm = new THREE.MeshStandardMaterial({ color: shade(color, .02), roughness: .45 });
    P(new THREE.TubeGeometry(tc, 20, .22, 10), tm, 0, 0, 0); ball(.2, 0, 3.62, -1.0, m[1], 1, 1.3, 1); }
  if (style === 'grandma') { const base = P(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), m[0], 0, 5.0, -.02); base.scale.set(.72, .5, .72);
    for (let i = 0; i < 34; i++) { const a = i * 2.399, k = Math.sqrt((i + .5) / 34), el = k * 1.25; const x = Math.sin(el) * Math.cos(a) * .78, z = Math.sin(el) * Math.sin(a) * .78, y = 5.0 + Math.cos(el) * .55; if (z > .45 && y < 5.3) continue; ball(.2 + (i % 3) * .03, x, y, z, m[i % 3]); }
    ball(.38, 0, 5.62, -.3, m[1]); }
  return g;
}
export { rng, mat, mesh, rbox, canvasTex };

// ---- Rey's hair: chunky blocks, seeded so it is identical in every render ----
function reyHair(color) { return styledHair(color, 'rey'); }

export function glasses(headY, tint = false) {
  const g = new THREE.Group(); const m = mat('#0d0d0f', { rough: .35, metal: .1 }); const z = .625, t = .05, lw = .42, lh = .27, cx = .225, cy = headY + .065;
  [-1, 1].forEach((s) => {
    const x = s * cx;
    g.add(mesh(rbox(lw, t, .045, .018, 2), m, x, cy + lh / 2, z)); g.add(mesh(rbox(lw, t, .045, .018, 2), m, x, cy - lh / 2, z));
    g.add(mesh(rbox(t, lh + t, .045, .018, 2), m, x - lw / 2, cy, z)); g.add(mesh(rbox(t, lh + t, .045, .018, 2), m, x + lw / 2, cy, z));
    g.add(mesh(rbox(.04, .04, .62, .015, 2), m, s * (cx + lw / 2 + .0), cy + lh / 2 - .02, z - .31)); // temple arm
    const lens = new THREE.Mesh(new THREE.PlaneGeometry(lw - .02, lh - .02), new THREE.MeshPhysicalMaterial({ color: tint ? '#050505' : '#cfe8ff', transparent: true, opacity: tint ? .92 : .10, roughness: .05, clearcoat: 0, depthWrite: false }));
    lens.position.set(x, cy, z + .005); g.add(lens);
  });
  g.add(mesh(rbox(.14, .04, .04, .015, 2), m, 0, cy + .08, z)); // bridge
  return g;
}

export function makeCharacter(spec = {}) {
  const S = Object.assign({ skin: '#f0d4c2', shirt: '#d4d4d4', sleeve: null, pants: '#3c3c40', shoes: null, expr: 'smile', hair: null, name: 'char' }, spec);
  const group = new THREE.Group(); group.name = S.name; const parts = {};
  const skinM = mat(S.skin, { rough: .5 });
  const shirtM = mat(S.shirt, { map: fabricTexture(S.shirt, { seed: 3, folds: 55 }), rough: .8 });
  const sleeveM = mat(S.sleeve || S.shirt, { map: fabricTexture(S.sleeve || S.shirt, { seed: 9, folds: 45 }), rough: .8 });
  const pantsM = mat(S.pants, { map: fabricTexture(S.pants, { seed: 5, folds: 0, dark: true, denim: !!S.denim }), rough: .7 });

  parts.torso = mesh(rbox(2, 2, 1, .09, 5), shirtM, 0, 3, 0); group.add(parts.torso);
  // legs & arms pivot at hip/shoulder so poses rotate naturally
  const limb = (geo, m, px, py, off) => { const p = new THREE.Group(); p.position.set(px, py, 0); const o = mesh(geo, m, 0, off, 0); p.add(o); group.add(p); return p; };
  parts.legL = limb(rbox(.98, 2, .98, .08, 4), pantsM, -.5, 2, -1);
  parts.legR = limb(rbox(.98, 2, .98, .08, 4), pantsM, .5, 2, -1);
  // arms pivot at the shoulder corner of the torso (not the arm centre) so they stay attached at every angle.
  // Anything added to the pivot is redirected into `inner`, which sits where the old centred pivot was.
  const arm = (side) => { const inner = limb(rbox(.98, 2, .98, .08, 4), sleeveM, 0, 0, -1); group.remove(inner);
    const outer = new THREE.Group(); outer.position.set(side * .98, 3.9, 0); inner.position.set(side * .52, .1, 0); THREE.Group.prototype.add.call(outer, inner);
    outer.add = (...o) => { inner.add(...o); return outer; }; group.add(outer); return outer; };
  parts.armL = arm(-1); parts.armR = arm(1);
  [parts.armL, parts.armR].forEach((a) => { const hand = mesh(rbox(.9, .62, .9, .07, 4), skinM, 0, -1.72, 0); a.add(hand); });
  if (S.shoes) [parts.legL, parts.legR].forEach((l) => l.add(mesh(rbox(1.0, .42, 1.12, .12, 4), mat(S.shoes, { rough: .5 }), 0, -1.79, .07)));

  parts.head = mesh(rbox(1.2, 1.2, 1.2, .34, 7), skinM, 0, 4.65, 0); group.add(parts.head);
  const neck = mesh(rbox(.5, .2, .5, .05, 2), skinM, 0, 4.05, 0); group.add(neck);
  const faceMat = new THREE.MeshBasicMaterial({ map: faceTexture(S.expr, { skin: S.skin }), transparent: true, depthWrite: false, toneMapped: false });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0), faceMat); face.position.set(0, 4.65, .603); face.renderOrder = 2; group.add(face); parts.face = face;
  if (S.hairBuilder) { parts.hair = S.hairBuilder(S.hairColor); group.add(parts.hair); }
  if (S.extras) S.extras(group, parts, { mat, mesh, rbox, canvasTex, skinM });

  const hp = new THREE.Group(); hp.position.set(0, 4.1, 0); group.add(hp); parts.headPivot = hp; // head nods/turns about the neck
  [parts.head, parts.face, parts.hair, parts.glasses, ...group.children.filter((c) => c.name === 'headAttach')].forEach((o) => o && hp.attach(o));
  group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  face.castShadow = false;
  const poses = {
    relaxed: () => { parts.armL.rotation.z = -.1; parts.armR.rotation.z = .1; parts.legL.rotation.z = -.03; parts.legR.rotation.z = .03; },
    wave: () => { poses.relaxed(); parts.armR.rotation.z = 2.6; parts.armR.rotation.x = 0; },
    walk: () => { poses.relaxed(); parts.armL.rotation.x = .5; parts.armR.rotation.x = -.5; parts.legL.rotation.x = -.45; parts.legR.rotation.x = .45; },
    shrug: () => { poses.relaxed(); parts.armL.rotation.z = -.55; parts.armR.rotation.z = .55; parts.armL.rotation.x = -.35; parts.armR.rotation.x = -.35; },
  };
  const api = {
    group, parts, S,
    setExpression(e, blink = false) { const k = e + (blink ? ':b' : ''); if (api._k === k) return; api._k = k; (api._c ||= {})[k] ||= faceTexture(e, { skin: S.skin, blink }); faceMat.map = api._c[k]; faceMat.needsUpdate = true; },
    pose(n) { ['armL', 'armR', 'legL', 'legR'].forEach((k) => parts[k].rotation.set(0, 0, 0)); (poses[n] || poses.relaxed)(); },
  };
  api.pose('relaxed');
  return api;
}

// ---------- REY (locked v1) ----------
export function makeRey(over = {}) {
  return makeCharacter(Object.assign({
    name: 'Rey', skin: '#f1d5c4', shirt: '#cfcfd2', sleeve: '#d6d6d9', pants: '#55565c', shoes: null,
    hairColor: '#3a2c24', hairBuilder: reyHair,
    extras(group, parts, { mat, mesh, rbox, canvasTex }) {
      if (over.glasses) { parts.glasses = glasses(4.65); group.add(parts.glasses); } // Rey has no glasses (owner decision); option kept for civilians
      // chest label decal
      const lab = canvasTex(512, 128, (g, w, h) => {
        g.fillStyle = '#121214'; g.fillRect(0, 0, w, h); g.strokeStyle = '#5a5a5e'; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12);
        g.fillStyle = '#d9d9dc'; g.font = 'bold 54px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TAKE ME HOME', w / 2, h / 2 + 3);
      });
      const label = new THREE.Mesh(new THREE.PlaneGeometry(.92, .23), new THREE.MeshStandardMaterial({ map: lab, roughness: .7 }));
      label.position.set(.0, 3.35, .507); group.add(label);
      // white earbuds + draped wire
      const white = mat('#f4f4f4', { rough: .35 });
      const bud = mesh(new THREE.SphereGeometry(.075, 16, 12), white, -.605, 4.58, .12); bud.name = 'headAttach'; group.add(bud);
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-.6, 4.55, .12), new THREE.Vector3(-.58, 4.15, .22), new THREE.Vector3(-.5, 3.95, .45), new THREE.Vector3(-.42, 3.6, .525),
        new THREE.Vector3(-.2, 3.0, .53), new THREE.Vector3(.15, 2.55, .53), new THREE.Vector3(.5, 2.35, .52), new THREE.Vector3(.72, 2.3, .5)]);
      group.add(mesh(new THREE.TubeGeometry(curve, 48, .013, 6, false), white));
    },
  }, over));
}
