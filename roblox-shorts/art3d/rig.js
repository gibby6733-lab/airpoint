// Reusable Roblox-style (R6 proportions) character rig for Three.js. Units ~ studs.
// makeCharacter(spec) -> { group, parts, setExpression(name), pose(name) }
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const EXPRESSIONS = ['smile', 'laugh', 'surprised', 'smug', 'sad', 'frown', 'cry', 'worried', 'wide', 'sleep'];

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 16;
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
      case 'cry': {
        eye(L, EY + 6, 17, 24, .3); eye(R, EY + 6, 17, 24, .3);
        g.beginPath(); g.moveTo(186, 404); g.quadraticCurveTo(256, 356, 326, 404); g.stroke();
        g.fillStyle = '#6cc4ff'; for (const x of [L - 8, R + 8]) { g.beginPath(); g.moveTo(x, 262); g.quadraticCurveTo(x - 30, 330, x - 4, 372); g.quadraticCurveTo(x + 22, 330, x + 10, 262); g.fill(); g.beginPath(); g.ellipse(x - 2, 396, 9, 15, 0, 0, Math.PI * 2); g.fill(); }
        g.strokeStyle = '#6cc4ff'; g.lineWidth = 7; g.beginPath(); g.moveTo(L - 14, 238); g.lineTo(L - 12, 372); g.moveTo(R + 14, 238); g.lineTo(R + 12, 372); g.stroke(); break; }
      case 'worried':
        eye(L, EY + 6, 17, 27); eye(R, EY + 6, 17, 27);
        g.lineWidth = 11; g.beginPath(); g.moveTo(L - 28, EY - 40); g.lineTo(L + 24, EY - 62); g.moveTo(R + 28, EY - 40); g.lineTo(R - 24, EY - 62); g.stroke();
        g.lineWidth = 12; g.beginPath(); g.moveTo(196, 386); g.quadraticCurveTo(226, 362, 256, 386); g.quadraticCurveTo(286, 410, 316, 384); g.stroke(); break;
      case 'wide':
        for (const x of [L, R]) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, EY - 2, 36, 44, 0, 0, Math.PI * 2); g.fill(); g.lineWidth = 9; g.stroke(); g.fillStyle = ink; g.beginPath(); g.arc(x, EY, 9, 0, Math.PI * 2); g.fill(); }
        g.beginPath(); g.ellipse(256, 392, 20, 26, 0, 0, Math.PI * 2); g.fillStyle = '#2a0f10'; g.fill(); g.stroke(); break;
      case 'sleep':
        for (const x of [L, R]) { g.lineWidth = 10; g.beginPath(); g.moveTo(x - 24, EY + 2); g.quadraticCurveTo(x, EY + 24, x + 24, EY + 2); g.stroke(); }
        g.lineWidth = 9; g.beginPath(); g.moveTo(216, 376); g.quadraticCurveTo(256, 396, 296, 376); g.stroke(); break;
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

let _weave = {};
function weaveBump(twill = false) { // woven-thread height map: plain weave for shirts, diagonal twill for denim; tiled so the threads read at real scale
  const k = twill ? 'tw' : 'pl'; if (_weave[k]) return _weave[k];
  const t = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
    if (twill) { for (let i = -h; i < w + h; i += 4) { g.strokeStyle = (i / 4) % 2 ? '#a8a8a8' : '#585858'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); } }
    else { for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { const up = ((x + y) / 4) % 2 === 0; g.fillStyle = up ? '#b4b4b4' : '#5c5c5c'; g.fillRect(x, y + (up ? 0 : 1), 4, up ? 2 : 3); g.fillStyle = up ? '#9a9a9a' : '#707070'; g.fillRect(x + (up ? 1 : 0), y, up ? 3 : 2, 4); } } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 10); t.colorSpace = THREE.NoColorSpace; return (_weave[k] = t);
}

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
export function patTex(kind, c1, c2, n = 8) { // clothing patterns for the cast: hstripe, vstripe, plaid, stars, dots
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = c1; g.fillRect(0, 0, w, h); const s = w / n;
    if (kind === 'hstripe') for (let i = 0; i < n; i += 2) { g.fillStyle = c2; g.fillRect(0, i * s, w, s); }
    if (kind === 'vstripe') for (let i = 0; i < n; i += 2) { g.fillStyle = c2; g.fillRect(i * s, 0, s, h); }
    if (kind === 'plaid') { g.globalAlpha = .55; g.fillStyle = c2; for (let i = 0; i < n; i += 2) { g.fillRect(i * s, 0, s, h); g.fillRect(0, i * s, w, s); } g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < n; i += 2) for (let j = 0; j < n; j += 2) g.fillRect(i * s, j * s, s, s); }
    if (kind === 'stars') { g.fillStyle = c2; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const x = (i + .5 + (j % 2) * .5) * w / 3, y = (j + .5) * h / 3; g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? 9 : 22; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); } }
    if (kind === 'dots') { g.fillStyle = c2; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc((i + .5 + (j % 2) * .5) * w / 4, (j + .5) * h / 4, 11, 0, 7); g.fill(); } }
    const r = rng(5); for (let i = 0; i < 900; i++) { g.fillStyle = r() > .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.06)'; g.fillRect(r() * w, r() * h, 2, 2); }
  });
}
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
  // ---- solid sculpted hair (Roblox-catalog look): cap shell + smooth overlapping clumps ----
  const V = (x, y, z) => new THREE.Vector3(x, y, z), capM = m[0], rr = (a, b2) => a + R() * (b2 - a);
  const clump = (rx, ry, rz, x, y, z, rotx = 0, roty = 0, rotz = 0, mt = m[R() < .5 ? 0 : 2]) => { const o = P(new THREE.SphereGeometry(1, 18, 12), mt, x, y, z, rotx, roty, rotz); o.scale.set(rx, ry, rz); return o; };
  const short = style === 'short', slick = style === 'slick' || style === 'teacher' || style === 'pony' || style === 'buns';
  if (!short) P(new RoundedBoxGeometry(1.3, .5, 1.3, 6, .22), capM, 0, 5.07, 0);
  P(short ? new RoundedBoxGeometry(1.22, .5, .34, 5, .12) : new RoundedBoxGeometry(1.26, .85, .9, 6, .16), capM, 0, short ? 4.85 : 4.8, short ? -.46 : -.2);
  if (!short) { P(new RoundedBoxGeometry(.12, .62, .62, 4, .05), capM, -.625, 4.82, .1); P(new RoundedBoxGeometry(.12, .62, .62, 4, .05), capM, .625, 4.82, .1); }
  const sty = style === 'spiky' || style === 'bowl' || style === 'long';
  if (style === 'spiky') {
    const cone = (rad, h, x, y, z, rx, rz) => { const o = P(new THREE.ConeGeometry(rad, h, 8), m[R() < .5 ? 0 : 2], x, y, z, rx, 0, rz); return o; };
    for (let i = 0; i < 15; i++) { const a = i / 15 * Math.PI * 2 + R() * .3, rad2 = i ? rr(.2, .5) : 0, h = rr(.55, .85); cone(.17, h, Math.cos(a) * rad2, 5.3 + h * .25, Math.sin(a) * rad2 - .05, Math.sin(a) * rad2 * .9, -Math.cos(a) * rad2 * .9); }
    for (let i = 0; i < 6; i++) { const x = (i / 5 - .5) * 1.0; cone(.14, .5, x, 5.02, .6, 1.2 + rr(-.2, .2), -x * .5); }
    for (const s of [-1, 1]) { clump(.07, .26, .2, s * .64, 4.8, .1, 0, 0, 0, m[0]); cone(.14, .5, s * .6, 5.0, .1, 0, -s * 1.15); }
    for (let i = 0; i < 3; i++) clump(.33, .27, .1, (i - 1) * .3, 5.0 - (i % 2) * .05, -.6, 0, 0, 0, m[0]);
    clump(.5, .3, .1, 0, 4.78, -.62, 0, 0, 0, m[0]);
  } else if (style !== 'grandma') {
    // top volume
    if (!short && style !== 'bowl') { const nT = style === 'rey' ? 9 : 6; for (let i = 0; i < nT; i++) { const a2 = i / nT * Math.PI * 2 + R() * .5, rad2 = i ? rr(.18, .42) : 0; clump(rr(.26, .34), rr(.16, .22), rr(.26, .34), Math.cos(a2) * rad2, 5.27 + (slick ? -.02 : rr(0, .06)), Math.sin(a2) * rad2 - .05, rr(-.2, .2), R() * 3, rr(-.3, .3)); } }
    if (style === 'bowl') { clump(.62, .2, .62, 0, 5.22, -.02, 0, 0, 0, m[0]); for (let i = 0; i < 7; i++) { const x = (i / 6 - .5) * 1.16; clump(.19, .17, .09, x, 5.02, .64 - Math.abs(x) * .06, .05, 0, 0, m[i % 2 ? 2 : 0]); } }
    // fringe over the forehead, swept to one side
    else if (!short && style !== 'teacher') { const n = style === 'slick' ? 4 : 7, side = style === 'rey' ? 1 : -1; for (let i = 0; i < n; i++) { const t = i / (n - 1), x = (t - .5) * 1.1, ln = rr(.15, .21) * (style === 'slick' ? .7 : 1) * (1 - Math.abs(t - .5) * .5); const sw = side * (t - .5) * .5 + side * .08;
      clump(.19, ln, .1, x, 5.07 - ln * .3, .63 + rr(0, .04) + (i % 2) * .03, rr(-.1, .15), 0, sw + rr(-.1, .1)); } }
    // side burns + side volume
    if (!short) for (const s of [-1, 1]) { clump(.07, .26, .2, s * .64, 4.78, .1, 0, 0, 0, m[0]); if (!slick && !sty) clump(.12, .18, .22, s * .6, 5.06, .22, 0, 0, s * .4); }
    // back layers: few wide flat overlapping clumps (smooth nape)
    if (short) { for (let i = 0; i < 3; i++) clump(.27, .2, .09, (i - 1) * .3, 4.8, -.6, 0, 0, 0, m[0]); }
    else if (style === 'long') {
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) clump(.1, .5, .26 - k * .03, s * .63, 4.5 - k * .5, .05 - k * .04, 0, 0, s * .02 * k, m[k % 2 ? 2 : 0]);
      for (let k = 0; k < 4; k++) for (let i = 0; i < 3; i++) clump(.33 - k * .03, .34, .11, (i - 1) * .32 * (1 - k * .12), 4.95 - k * .5, -.62 - k * .02, 0, 0, 0, m[(i + k) % 2 ? 2 : 0]);
    }
    else for (let row = 0; row < 2; row++) for (let i = 0; i < 3; i++) clump(.33, .27, .1, (i - 1) * .3, 5.0 - row * .3, -.6 - row * .02, 0, 0, rr(-.05, .05), m[row ? 2 : 0]);
  }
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
  const shirtM = mat(S.shirt, { map: S.shirtMap || fabricTexture(S.shirt, { seed: 3, folds: 20 }), rough: .88, extra: { bumpMap: weaveBump(), bumpScale: .9 } });
  const sleeveM = mat(S.sleeve || S.shirt, { map: S.sleeveMap || S.shirtMap || fabricTexture(S.sleeve || S.shirt, { seed: 9, folds: 16 }), rough: .88, extra: { bumpMap: weaveBump(), bumpScale: .9 } });
  const pantsM = mat(S.pants, { map: S.pantsMap || fabricTexture(S.pants, { seed: 5, folds: 0, dark: true, denim: !!S.denim }), rough: .8, extra: { bumpMap: weaveBump(!!S.denim), bumpScale: 1.1 } });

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

  // garment construction: shirt hem band, collar, sleeve cuffs, pants waistband + cuffs + pockets, shoe soles and tongues, so clothes read as fitted garments instead of coloured blocks
  { const sh = (c, f) => { const o = new THREE.Color(c); o.multiplyScalar(f); return '#' + o.getHexString(); }, trim = (c, f, o = {}) => mat(sh(c, f), { rough: .85, ...o });
    const hem = mesh(rbox(2.04, .26, 1.04, .05, 3), trim(S.shirt, .9), 0, 2.13, 0); group.add(hem);
    const collar = mesh(rbox(1.02, .12, .7, .04, 3), trim(S.shirt, .8), 0, 4.0, -.02); group.add(collar);
    const wb = mesh(rbox(2.04, .26, 1.04, .05, 3), trim(S.pants, .78), 0, 1.87, 0); group.add(wb); [-.62, .62].forEach((x) => group.add(mesh(rbox(.1, .3, .06, .02, 2), trim(S.pants, .6), x, 1.87, .53))); // belt loops
    [parts.armL, parts.armR].forEach((a) => a.add(mesh(rbox(1.03, .18, 1.03, .04, 3), trim(S.sleeve || S.shirt, .86), 0, -1.36, 0)));
    [parts.legL, parts.legR].forEach((l, i) => { l.add(mesh(rbox(1.02, .16, 1.02, .04, 3), trim(S.pants, .84), 0, -1.5, 0)); l.add(mesh(rbox(.56, .52, .035, .02, 2), trim(S.pants, .88), (i ? -1 : 1) * .12, -.42, .505)); });
    if (S.shoes) { const lite = new THREE.Color(S.shoes).getHSL({ h: 0, s: 0, l: 0 }).l > .55; [parts.legL, parts.legR].forEach((l) => { l.add(mesh(rbox(1.05, .13, 1.17, .05, 3), mat(lite ? '#6a6a70' : '#ececec', { rough: .7 }), 0, -1.96, .07)); l.add(mesh(rbox(.52, .05, .42, .02, 2), mat(lite ? '#c9c9cf' : '#f2f2f2', { rough: .8 }), 0, -1.575, .3)); }); } }
  parts.head = mesh(rbox(1.2, 1.2, 1.2, .34, 7), skinM, 0, 4.65, 0); group.add(parts.head);
  const neck = mesh(rbox(.5, .2, .5, .05, 2), skinM, 0, 4.05, 0); group.add(neck);
  const faceMat = new THREE.MeshBasicMaterial({ map: faceTexture(S.expr, { skin: S.skin }), transparent: true, depthWrite: false, toneMapped: false });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0), faceMat); face.position.set(0, 4.65, .603); face.renderOrder = 2; group.add(face); parts.face = face;
  if (S.hairBuilder) { parts.hair = S.hairBuilder(S.hairColor); group.add(parts.hair); }
  if (S.extras) S.extras(group, parts, { mat, mesh, rbox, canvasTex, skinM });

  const hp = new THREE.Group(); hp.position.set(0, 4.1, 0); group.add(hp); parts.headPivot = hp; // head nods/turns about the neck
  // anything else sitting up at head height (caps, hats, badges on caps, beards, bows...) must turn with the head, not stay behind when it shakes
  group.updateMatrixWorld(true); const bodyParts = new Set([parts.torso, parts.armL, parts.armR, parts.legL, parts.legR, hp, parts.head, parts.face, parts.hair, parts.glasses]);
  const headStuff = group.children.filter((c) => !bodyParts.has(c) && c.name !== 'headAttach' && new THREE.Box3().setFromObject(c).max.y > 4.25);
  [parts.head, parts.face, parts.hair, parts.glasses, ...group.children.filter((c) => c.name === 'headAttach'), ...headStuff].forEach((o) => o && hp.attach(o));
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
      label.position.set(.0, 3.35, .512); group.add(label);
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
