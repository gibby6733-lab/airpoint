// Eight reusable town civilians built on the same R6 rig as Rey.
import * as THREE from 'three';
import { makeCharacter, makeRey, glasses, hairMats, addLock, addDome, rng, mat, mesh, rbox, canvasTex } from './rig.js';

const G = (parent, m) => { parent.add(m); return m; };
const cap = (g, color, { backwards = false, flat = false, brim = true } = {}) => {
  const m = mat(color, { rough: .6 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), m);
  dome.scale.set(.7, flat ? .3 : .44, .7); dome.position.y = flat ? 5.2 : 5.05; dome.castShadow = true; g.add(dome);
  if (flat) { const top = mesh(rbox(1.35, .16, 1.35, .07, 3), m, 0, 5.46, 0); g.add(top); }
  if (brim) { const b = mesh(rbox(1.0, .07, .62, .03, 3), m, 0, flat ? 5.12 : 5.0, (backwards ? -1 : 1) * .86); b.rotation.x = (backwards ? -1 : 1) * -.1; g.add(b); }
  return g;
};
const stripe = (parent, color, x, y, z, w, h, d) => parent.add(mesh(rbox(w, h, d, .02, 2), mat(color, { rough: .6 }), x, y, z));
const hold = (parts, which = 'both') => { if (which !== 'R') parts.armL.rotation.x = -1.3; if (which !== 'L') parts.armR.rotation.x = -1.3; };

export const CIVILIANS = {
  rich_kid: () => makeCharacter({ name: 'Rich Kid', skin: '#f6dccb', shirt: '#17171b', sleeve: '#17171b', pants: '#e8e2d2', shoes: '#d8ad2f', expr: 'smug', denim: false, hairColor: '#d8b45a',
    hairBuilder(c) { const g = new THREE.Group(), m = hairMats(c, .4), r = rng(3); addDome(g, m, { y: 5.0, rx: .7, ry: .44, rz: .7 });
      for (let i = 0; i < 8; i++) addLock(g, m, r, { x: -.55 + i * .16, y: 5.2, z: .56, len: .3 + (i > 4 ? .1 : 0), w: .13, tip: .05, rx: -.5, rz: .2 + i * .02, bend: .14 });
      for (let i = 0; i < 6; i++) addLock(g, m, r, { x: -.5 + i * .2, y: 5.1, z: -.6, len: .42, w: .13, tip: .05, rx: .1 }); return g; },
    extras(group, parts) { const sg = glasses(4.65, true); sg.position.y = .02; group.add(sg);
      const chain = new THREE.CatmullRomCurve3([[-.55, 4.1, .1], [-.5, 3.85, .4], [-.25, 3.35, .53], [0, 3.2, .55], [.25, 3.35, .53], [.5, 3.85, .4], [.55, 4.1, .1]].map((p) => new THREE.Vector3(...p)));
      group.add(mesh(new THREE.TubeGeometry(chain, 40, .04, 8), mat('#f2c200', { metal: .9, rough: .25 })));
      group.add(mesh(new THREE.SphereGeometry(.12, 16, 12), mat('#f2c200', { metal: .9, rough: .2 }), 0, 3.18, .56));
      stripe(group, '#2a2a30', 0, 3.0, .505, 1.9, .04, .02); } }),

  bully: () => makeCharacter({ name: 'Bully', skin: '#d9a77f', shirt: '#243a8c', sleeve: '#243a8c', pants: '#3a3a40', shoes: '#151517', expr: 'frown', denim: false,
    extras(group, parts) { cap(group, '#c9302c', { backwards: true });
      const stub = mat('#3a2a20'); const hr = rng(4); const hm = hairMats('#2a1d16'); const hg = new THREE.Group();
      for (let i = 0; i < 7; i++) addLock(hg, hm, hr, { x: -.45 + i * .15, y: 5.0, z: .5, len: .16, w: .1, tip: .05, rx: -.3 }); group.add(hg);
      [parts.armL, parts.armR].forEach((a) => { stripe(a, '#f1e4b8', 0, -.3, 0, 1.0, .1, 1.0); stripe(a, '#f1e4b8', 0, -.5, 0, 1.0, .1, 1.0); });
      stripe(group, '#f1e4b8', 0, 3.95, .0, 2.0, .1, 1.0); parts.armL.rotation.z = -.2; parts.armR.rotation.z = .2; } }),

  gossip: () => makeCharacter({ name: 'Gossip', skin: '#e6b995', shirt: '#f2f2f4', sleeve: '#f2f2f4', pants: '#37497a', shoes: '#f6f6f6', expr: 'laugh', denim: true, hairColor: '#35241a',
    hairBuilder(c) { const g = new THREE.Group(), m = hairMats(c), r = rng(8); addDome(g, m, { y: 5.0, rx: .7, ry: .42, rz: .7 });
      for (let i = 0; i < 8; i++) addLock(g, m, r, { x: -.55 + i * .157, y: 5.2, z: .56, len: .3, w: .12, tip: .05, rx: -.3, rz: (i - 3.5) * -.05 });
      [-1, 1].forEach((s) => { const bun = new THREE.Mesh(new THREE.SphereGeometry(.3, 20, 16), m[1]); bun.position.set(s * .5, 5.42, -.05); bun.castShadow = true; g.add(bun); });
      for (let i = 0; i < 7; i++) addLock(g, m, r, { x: -.5 + i * .17, y: 5.0, z: -.6, len: .5, w: .12, tip: .05, rx: .1 }); return g; },
    extras(group, parts) { const t = mat('#16b7b3', { rough: .4 });
      const band = new THREE.Mesh(new THREE.TorusGeometry(.62, .05, 10, 28, Math.PI), t); band.rotation.set(0, 0, 0); band.position.set(0, 4.68, 0); band.scale.set(1, 1.05, 1); group.add(band);
      [-1, 1].forEach((s) => group.add(mesh(rbox(.14, .46, .42, .05, 2), t, s * .66, 4.68, 0)));
      group.add(mesh(rbox(1.5, 1.8, .55, .12, 4), mat('#f58ab0', { rough: .5 }), 0, 3.05, -.78));
      group.add(mesh(rbox(1.0, .6, .1, .04, 2), mat('#e46f9a'), 0, 2.7, -1.07)); stripe(group, '#e8f0ff', 0, 3.35, -1.07, .8, .04, .03); } }),

  teacher: () => makeCharacter({ name: 'Teacher', skin: '#efcdb4', shirt: '#6f47a8', sleeve: '#6f47a8', pants: '#34343d', shoes: '#18181b', expr: 'neutral', denim: false, hairColor: '#a9a9ae',
    hairBuilder(c) { const g = new THREE.Group(), m = hairMats(c), r = rng(5); addDome(g, m, { y: 5.0, rx: .68, ry: .4, rz: .68 });
      for (let i = 0; i < 7; i++) addLock(g, m, r, { x: -.5 + i * .17, y: 5.15, z: .55, len: .26, w: .12, tip: .05, rx: -.2 });
      const bun = new THREE.Mesh(new THREE.SphereGeometry(.3, 20, 16), m[1]); bun.position.set(0, 5.52, -.15); g.add(bun);
      const pencil = mesh(new THREE.CylinderGeometry(.03, .03, .8, 8), mat('#e8b53a'), .1, 5.62, -.15); pencil.rotation.z = -.9; g.add(pencil); return g; },
    extras(group, parts) { const sg = glasses(4.65); group.add(sg);
      group.add(mesh(rbox(.7, 1.9, .06, .02, 2), mat('#f4ede2'), 0, 3.0, .505)); // blouse front
      [3.55, 3.15, 2.75].forEach((y) => group.add(mesh(new THREE.SphereGeometry(.05, 10, 8), mat('#e8c34f'), -.55, y, .52)));
      const mug = mesh(new THREE.CylinderGeometry(.22, .22, .42, 18), mat('#ffffff', { rough: .3 }), 0, -1.6, .55); parts.armR.add(mug); parts.armR.rotation.x = -.5; } }),

  cop: () => makeCharacter({ name: 'Town Cop', skin: '#c58c63', shirt: '#1f3c78', sleeve: '#1f3c78', pants: '#18284d', shoes: '#0e0e10', expr: 'neutral', denim: false,
    extras(group, parts) { cap(group, '#16284d', { flat: true });
      group.add(mesh(rbox(2.04, .22, 1.04, .03, 2), mat('#101012', { rough: .4 }), 0, 2.2, 0)); // belt
      group.add(mesh(rbox(.28, .28, .06, .03, 2), mat('#f2c200', { metal: .8, rough: .3 }), .55, 3.4, .52)); // badge
      group.add(mesh(rbox(.3, .3, .06, .04, 2), mat('#f2c200', { metal: .8, rough: .3 }), 0, 5.12, .93)); // cap badge
      const hg = new THREE.Group(), hm = hairMats('#1b1612'), hr = rng(6); [-1, 1].forEach((s) => [-.4, -.15, .08].forEach((z) => addLock(hg, hm, hr, { x: s * .64, y: 4.98, z, len: .28, w: .1, tip: .04, depth: .9 }))); group.add(hg); } }),

  barista: () => makeCharacter({ name: 'Barista', skin: '#8d5a3b', shirt: '#f2ead9', sleeve: '#f2ead9', pants: '#3b3b44', shoes: '#1c1c20', expr: 'smile', denim: false, hairColor: '#2a1a12',
    hairBuilder(c) { const g = new THREE.Group(), m = hairMats(c), r = rng(9); addDome(g, m, { y: 5.0, rx: .7, ry: .44, rz: .7 });
      for (let i = 0; i < 8; i++) addLock(g, m, r, { x: -.55 + i * .157, y: 5.18, z: .56, len: .28, w: .12, tip: .05, rx: -.25 });
      const tail = addLock(g, m, r, { x: 0, y: 5.05, z: -.7, len: 1.0, w: .24, tip: .08, rx: .5, depth: .8 }); for (let i = 0; i < 5; i++) addLock(g, m, r, { x: -.5 + i * .25, y: 5.0, z: -.62, len: .45, w: .12, tip: .05 }); return g; },
    extras(group) { group.add(mesh(rbox(1.5, 2.1, .12, .06, 3), mat('#2f7a56', { rough: .7 }), 0, 2.85, .56)); // apron
      group.add(mesh(rbox(.45, .3, .05, .03, 2), mat('#ffffff'), -.45, 3.55, .64)); // name tag
      [-.5, .5].forEach((x) => group.add(mesh(rbox(.1, .7, .06, .02, 2), mat('#2f7a56'), x, 3.95, .5)));
      group.add(mesh(rbox(1.3, .16, 1.3, .06, 3), mat('#e85d75'), 0, 5.12, -.02)); } }),

  grandma: () => makeCharacter({ name: 'Grandma', skin: '#efcfb8', shirt: '#b69be0', sleeve: '#b69be0', pants: '#5c5c68', shoes: '#3b3b42', expr: 'smile', denim: false, hairColor: '#efeff2',
    hairBuilder(c) { const g = new THREE.Group(), m = hairMats(c, .6), r = rng(2); addDome(g, m, { y: 5.0, rx: .72, ry: .46, rz: .72 });
      for (let i = 0; i < 20; i++) { const a = r() * 6.28; const cu = new THREE.Mesh(new THREE.SphereGeometry(.17, 12, 10), m[i % 3]); cu.position.set(Math.cos(a) * .66, 5.05 + r() * .3, Math.sin(a) * .62); g.add(cu); }
      const bun = new THREE.Mesh(new THREE.SphereGeometry(.34, 20, 16), m[1]); bun.position.set(0, 5.55, -.1); g.add(bun); return g; },
    extras(group, parts) { const sg = glasses(4.65); group.add(sg);
      const cane = mesh(new THREE.CylinderGeometry(.06, .06, 3.4, 10), mat('#8b5a2b', { rough: .6 }), 0, -1.0, .55); parts.armR.add(cane);
      const hook = mesh(new THREE.TorusGeometry(.22, .06, 8, 16, Math.PI), mat('#8b5a2b'), .22, .7, .55); hook.rotation.z = 0; parts.armR.add(hook);
      stripe(group, '#9b7fc9', 0, 3.0, .505, .12, 2.0, .02); parts.armR.rotation.z = .25; } }),

  delivery: () => makeCharacter({ name: 'Delivery Driver', skin: '#d8a878', shirt: '#6b4423', sleeve: '#6b4423', pants: '#4e3d2e', shoes: '#1a1a1c', expr: 'smile', denim: false,
    extras(group, parts) { cap(group, '#6b4423'); group.add(mesh(rbox(.5, .3, .05, .03, 2), mat('#f2c200'), .5, 3.45, .52));
      const box = mesh(rbox(1.5, 1.2, 1.1, .06, 3), mat('#c9a46a', { rough: .8 }), 0, 3.05, 1.15); group.add(box);
      box.add(mesh(rbox(1.52, .16, .3, .02, 2), mat('#e9d8b0'), 0, .1, 0)); box.add(mesh(rbox(.4, .3, .02, .01, 2), mat('#ffffff'), .4, -.1, .56));
      const hg = new THREE.Group(), hm = hairMats('#3a2616'), hr = rng(12); [-1, 1].forEach((s) => [-.4, -.15, .08].forEach((z) => addLock(hg, hm, hr, { x: s * .64, y: 4.98, z, len: .3, w: .1, tip: .04, depth: .9 }))); group.add(hg);
      parts.armL.rotation.x = parts.armR.rotation.x = -1.35; parts.armL.rotation.z = .15; parts.armR.rotation.z = -.15; } }),
};

export const CAST = [['Rey', 'MAIN', () => makeRey()], ...Object.entries(CIVILIANS).map(([k, f]) => [f.name || k, k, f])];
