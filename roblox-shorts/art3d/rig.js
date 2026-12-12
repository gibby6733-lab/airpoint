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

// ---- Rey's hair: chunky blocks, seeded so it is identical in every render ----
function reyHair(color) {
  const g = new THREE.Group(); const m = mat(color, { rough: .85 }); const r = rng(11);
  const add = (w, h, d, x, y, z, rx = 0, ry = 0, rz = 0, rad = .07) => { const o = mesh(rbox(w, h, d, rad, 3), m, x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
  const T = 5.25; // top of head
  add(1.28, .24, 1.28, 0, T + .05, -.02, 0, 0, 0, .12);          // crown (sits just on top of the head)
  add(1.30, .78, .30, 0, T - .42, -.62, 0, 0, 0, .1);            // back of head
  add(.20, .62, .95, -.62, T - .40, -.08, 0, 0, .02, .08);       // left sideburn/hair over ear
  add(.20, .62, .95, .62, T - .40, -.08, 0, 0, -.02, .08);       // right
  // fringe: strands combed to Rey's left (viewer's right), ending above the eyes (~y4.7)
  const strands = [[-.55, .27], [-.36, .34], [-.17, .27], [.02, .38], [.21, .30], [.40, .36], [.57, .25]];
  strands.forEach(([x, len], i) => {
    const o = add(.25, len, .12, x, T - .06 - len / 2, .625, .18, 0, -.16 + (r() - .5) * .14, .05);
  });
  add(.24, .30, .1, -.6, T - .26, .6, .1, 0, .2, .05); add(.24, .30, .1, .61, T - .26, .6, .1, 0, -.22, .05); // side-fringe
  for (let i = 0; i < 6; i++) { // short messy tufts, kept low so the silhouette stays Roblox-compact
    const x = (r() - .5) * 1.0, z = (r() - .5) * .9, h = .18 + r() * .14;
    add(.24 + r() * .08, h, .24 + r() * .08, x, T + .24 + h / 2 - .06, z, (r() - .5) * .5, r() * 3, (r() - .5) * .7, .05);
  }
  return g;
}

function glasses(headY) {
  const g = new THREE.Group(); const m = mat('#0d0d0f', { rough: .35, metal: .1 }); const z = .625, t = .05, lw = .42, lh = .27, cx = .225, cy = headY + .065;
  [-1, 1].forEach((s) => {
    const x = s * cx;
    g.add(mesh(rbox(lw, t, .045, .018, 2), m, x, cy + lh / 2, z)); g.add(mesh(rbox(lw, t, .045, .018, 2), m, x, cy - lh / 2, z));
    g.add(mesh(rbox(t, lh + t, .045, .018, 2), m, x - lw / 2, cy, z)); g.add(mesh(rbox(t, lh + t, .045, .018, 2), m, x + lw / 2, cy, z));
    g.add(mesh(rbox(.04, .04, .62, .015, 2), m, s * (cx + lw / 2 + .0), cy + lh / 2 - .02, z - .31)); // temple arm
    const lens = new THREE.Mesh(new THREE.PlaneGeometry(lw - .02, lh - .02), new THREE.MeshPhysicalMaterial({ color: '#cfe8ff', transparent: true, opacity: .10, roughness: .05, clearcoat: 0, depthWrite: false }));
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
  parts.armL = limb(rbox(.98, 2, .98, .08, 4), sleeveM, -1.5, 4, -1);
  parts.armR = limb(rbox(.98, 2, .98, .08, 4), sleeveM, 1.5, 4, -1);
  [parts.armL, parts.armR].forEach((a) => { const hand = mesh(rbox(.9, .62, .9, .07, 4), skinM, 0, -1.72, 0); a.add(hand); });
  if (S.shoes) [parts.legL, parts.legR].forEach((l) => l.add(mesh(rbox(1.0, .42, 1.12, .12, 4), mat(S.shoes, { rough: .5 }), 0, -1.79, .07)));

  parts.head = mesh(rbox(1.2, 1.2, 1.2, .34, 7), skinM, 0, 4.65, 0); group.add(parts.head);
  const neck = mesh(rbox(.5, .2, .5, .05, 2), skinM, 0, 4.05, 0); group.add(neck);
  const faceMat = new THREE.MeshBasicMaterial({ map: faceTexture(S.expr, { skin: S.skin }), transparent: true, depthWrite: false, toneMapped: false });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0), faceMat); face.position.set(0, 4.65, .603); face.renderOrder = 2; group.add(face); parts.face = face;
  if (S.hairBuilder) { parts.hair = S.hairBuilder(S.hairColor); group.add(parts.hair); }
  if (S.extras) S.extras(group, parts, { mat, mesh, rbox, canvasTex, skinM });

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
    setExpression(e) { faceMat.map.dispose(); faceMat.map = faceTexture(e, { skin: S.skin }); faceMat.needsUpdate = true; },
    pose(n) { ['armL', 'armR', 'legL', 'legR'].forEach((k) => parts[k].rotation.set(0, 0, 0)); (poses[n] || poses.relaxed)(); },
  };
  api.pose('relaxed');
  return api;
}

// ---------- REY (locked v1) ----------
export function makeRey(over = {}) {
  return makeCharacter(Object.assign({
    name: 'Rey', skin: '#f1d5c4', shirt: '#cfcfd2', sleeve: '#d6d6d9', pants: '#55565c', shoes: null,
    hairColor: '#2b2421', hairBuilder: reyHair,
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
      const bud = mesh(new THREE.SphereGeometry(.075, 16, 12), white, -.605, 4.58, .12); group.add(bud);
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-.6, 4.55, .12), new THREE.Vector3(-.58, 4.15, .22), new THREE.Vector3(-.5, 3.95, .45), new THREE.Vector3(-.42, 3.6, .525),
        new THREE.Vector3(-.2, 3.0, .53), new THREE.Vector3(.15, 2.55, .53), new THREE.Vector3(.5, 2.35, .52), new THREE.Vector3(.72, 2.3, .5)]);
      group.add(mesh(new THREE.TubeGeometry(curve, 48, .013, 6, false), white));
    },
  }, over));
}
