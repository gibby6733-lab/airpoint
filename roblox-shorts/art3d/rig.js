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
  return [0, .035, -.03].map((k) => new THREE.MeshStandardMaterial({ color: shade(color, k), roughness: rough, metalness: .05 }));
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
export { rng, mat, mesh, rbox, canvasTex };

// ---- Rey's hair: chunky blocks, seeded so it is identical in every render ----
function reyHair(color) {
  const g = new THREE.Group(); const mats = hairMats(color); const r = rng(21);
  addDome(g, mats, { y: 5.0, rx: .71, ry: .46, rz: .71 });
  // back + nape locks
  for (let i = 0; i < 9; i++) { const x = -.58 + i * .145; addLock(g, mats, r, { x, y: 5.05, z: -.6, len: .5 + r() * .12, w: .12, tip: .05, rx: .08 + r() * .08, rz: (r() - .5) * .12, depth: .6 }); }
  // side locks: left (viewer's left) short so the earbud shows, right longer over the ear
  [-.1, .1, .3].forEach((z, i) => addLock(g, mats, r, { x: -.64, y: 5.0, z, len: .3 + i * .03, w: .1, tip: .04, rz: .04, depth: .9 }));
  [-.3, -.05, .2, .38].forEach((z, i) => addLock(g, mats, r, { x: .64, y: 5.0, z, len: .42 + (i % 2) * .08, w: .1, tip: .04, rz: -.05, depth: .9, rx: 0 }));
  // fringe: tapered strands over the forehead, combed toward viewer's right
  const F = [[-.58, .30, .10], [-.44, .36, .18], [-.29, .33, .26], [-.14, .38, .3], [.01, .34, .34], [.16, .4, .4], [.31, .46, .5], [.46, .36, .42], [.58, .3, .3]];
  F.forEach(([x, len, rz]) => addLock(g, mats, r, { x, y: 5.2, z: .55, len, w: .13, tip: .045, rx: -.2 - r() * .1, rz, bend: .1 + r() * .12, depth: .45 }));
  // soft, short tufts that break up the dome silhouette (follow the dome surface, lean outward)
  for (let i = 0; i < 12; i++) {
    const a = r() * Math.PI * 2, rad = .12 + r() * .5; const x = Math.cos(a) * rad, z = Math.sin(a) * rad * .9;
    const surf = 5.0 + .46 * Math.sqrt(Math.max(0, 1 - (x * x + z * z) / .5));
    addLock(g, mats, r, { x, y: surf + .02, z, len: .16 + r() * .12, w: .15, tip: .07, rx: Math.sin(a) * -.7, ry: 0, rz: Math.PI + Math.cos(a) * .7, bend: (r() - .5) * .08, depth: .75 });
  }
  return g;
}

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
      const bud = mesh(new THREE.SphereGeometry(.075, 16, 12), white, -.605, 4.58, .12); bud.name = 'headAttach'; group.add(bud);
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-.6, 4.55, .12), new THREE.Vector3(-.58, 4.15, .22), new THREE.Vector3(-.5, 3.95, .45), new THREE.Vector3(-.42, 3.6, .525),
        new THREE.Vector3(-.2, 3.0, .53), new THREE.Vector3(.15, 2.55, .53), new THREE.Vector3(.5, 2.35, .52), new THREE.Vector3(.72, 2.3, .5)]);
      group.add(mesh(new THREE.TubeGeometry(curve, 48, .013, 6, false), white));
    },
  }, over));
}
