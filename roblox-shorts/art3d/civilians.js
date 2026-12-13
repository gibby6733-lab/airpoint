// Eight reusable town civilians built on the same R6 rig as Rey.
import * as THREE from 'three';
import { makeCharacter, makeRey, patTex, styledHair, glasses, hairMats, addLock, addDome, rng, mat, mesh, rbox, canvasTex } from './rig.js';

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
    hairBuilder(c) { const g = styledHair(c, 'slick'); return g; },
    extras(group, parts) { const sg = glasses(4.65, true); sg.position.y = .02; group.add(sg);
      const chain = new THREE.CatmullRomCurve3([[-.55, 4.1, .1], [-.5, 3.85, .4], [-.25, 3.35, .53], [0, 3.2, .55], [.25, 3.35, .53], [.5, 3.85, .4], [.55, 4.1, .1]].map((p) => new THREE.Vector3(...p)));
      group.add(mesh(new THREE.TubeGeometry(chain, 40, .04, 8), mat('#f2c200', { metal: .9, rough: .25 })));
      group.add(mesh(new THREE.SphereGeometry(.12, 16, 12), mat('#f2c200', { metal: .9, rough: .2 }), 0, 3.18, .56));
      stripe(group, '#2a2a30', 0, 3.0, .505, 1.9, .04, .02); } }),

  bully: () => makeCharacter({ name: 'Bully', skin: '#d9a77f', shirt: '#243a8c', sleeve: '#243a8c', pants: '#3a3a40', shoes: '#151517', expr: 'frown', denim: false,
    extras(group, parts) { cap(group, '#c9302c', { backwards: true });
      group.add(styledHair('#3c2b20', 'short'));
      [parts.armL, parts.armR].forEach((a) => { stripe(a, '#f1e4b8', 0, -.3, 0, 1.05, .1, 1.05); stripe(a, '#f1e4b8', 0, -.5, 0, 1.05, .1, 1.05); });
      stripe(group, '#f1e4b8', 0, 3.97, .0, 2.06, .1, 1.06); parts.armL.rotation.z = -.2; parts.armR.rotation.z = .2; } }),

  gossip: () => makeCharacter({ name: 'Gossip', skin: '#e6b995', shirt: '#f2f2f4', sleeve: '#f2f2f4', pants: '#37497a', shoes: '#f6f6f6', expr: 'laugh', denim: true, hairColor: '#4a3022',
    hairBuilder(c) { const g = styledHair(c, 'buns'); return g; },
    extras(group, parts) { const t = mat('#16b7b3', { rough: .4 });
      const band = new THREE.Mesh(new THREE.TorusGeometry(.62, .05, 10, 28, Math.PI), t); band.rotation.set(0, 0, 0); band.position.set(0, 4.68, 0); band.scale.set(1, 1.05, 1); group.add(band);
      [-1, 1].forEach((s) => group.add(mesh(rbox(.14, .46, .42, .05, 2), t, s * .66, 4.68, 0)));
      group.add(mesh(rbox(1.5, 1.8, .55, .12, 4), mat('#f58ab0', { rough: .5 }), 0, 3.05, -.78));
      group.add(mesh(rbox(1.0, .6, .1, .04, 2), mat('#e46f9a'), 0, 2.7, -1.07)); stripe(group, '#e8f0ff', 0, 3.35, -1.07, .8, .04, .03); } }),

  teacher: () => makeCharacter({ name: 'Teacher', skin: '#efcdb4', shirt: '#6f47a8', sleeve: '#6f47a8', pants: '#34343d', shoes: '#18181b', expr: 'neutral', denim: false, hairColor: '#a9a9ae',
    hairBuilder(c) { const g = styledHair(c, 'teacher'); const pencil = mesh(new THREE.CylinderGeometry(.03, .03, .8, 8), mat('#e8b53a'), .1, 5.72, -.38); pencil.rotation.z = -.9; g.add(pencil); return g; },
    extras(group, parts) { const sg = glasses(4.65); group.add(sg);
      group.add(mesh(rbox(.7, 1.9, .06, .02, 2), mat('#f4ede2'), 0, 3.0, .505)); // blouse front
      [3.55, 3.15, 2.75].forEach((y) => group.add(mesh(new THREE.SphereGeometry(.05, 10, 8), mat('#e8c34f'), -.55, y, .52)));
      const mug = mesh(new THREE.CylinderGeometry(.22, .22, .42, 18), mat('#ffffff', { rough: .3 }), 0, -1.6, .55); parts.armR.add(mug); parts.armR.rotation.x = -.5; } }),

  cop: () => makeCharacter({ name: 'Town Cop', skin: '#c58c63', shirt: '#1f3c78', sleeve: '#1f3c78', pants: '#18284d', shoes: '#0e0e10', expr: 'neutral', denim: false,
    extras(group, parts) { cap(group, '#16284d', { flat: true });
      group.add(mesh(rbox(2.04, .22, 1.04, .03, 2), mat('#101012', { rough: .4 }), 0, 2.2, 0)); // belt
      group.add(mesh(rbox(.28, .28, .06, .03, 2), mat('#f2c200', { metal: .8, rough: .3 }), .55, 3.4, .52)); // badge
      group.add(mesh(rbox(.3, .3, .06, .04, 2), mat('#f2c200', { metal: .8, rough: .3 }), 0, 5.12, .93)); // cap badge
      group.add(styledHair('#3b2d24', 'short')); } }),

  barista: () => makeCharacter({ name: 'Barista', skin: '#8d5a3b', shirt: '#f2ead9', sleeve: '#f2ead9', pants: '#3b3b44', shoes: '#1c1c20', expr: 'smile', denim: false, hairColor: '#3a2418',
    hairBuilder(c) { const g = styledHair(c, 'pony'); return g; },
    extras(group) { group.add(mesh(rbox(1.5, 2.1, .12, .06, 3), mat('#2f7a56', { rough: .7 }), 0, 2.85, .56)); // apron
      group.add(mesh(rbox(.45, .3, .05, .03, 2), mat('#ffffff'), -.45, 3.55, .64)); // name tag
      [-.5, .5].forEach((x) => group.add(mesh(rbox(.1, .7, .06, .02, 2), mat('#2f7a56'), x, 3.95, .5)));
      group.add(mesh(rbox(1.3, .16, 1.3, .06, 3), mat('#e85d75'), 0, 5.12, -.02)); } }),

  grandma: () => makeCharacter({ name: 'Grandma', skin: '#efcfb8', shirt: '#b69be0', sleeve: '#b69be0', pants: '#5c5c68', shoes: '#3b3b42', expr: 'smile', denim: false, hairColor: '#efeff2',
    hairBuilder(c) { const g = styledHair(c, 'grandma'); return g; },
    extras(group, parts) { const sg = glasses(4.65); group.add(sg);
      const cane = mesh(new THREE.CylinderGeometry(.06, .06, 3.4, 10), mat('#8b5a2b', { rough: .6 }), 0, -1.0, .55); parts.armR.add(cane);
      const hook = mesh(new THREE.TorusGeometry(.22, .06, 8, 16, Math.PI), mat('#8b5a2b'), .22, .7, .55); hook.rotation.z = 0; parts.armR.add(hook);
      stripe(group, '#9b7fc9', 0, 3.0, .505, .12, 2.0, .02); parts.armR.rotation.z = .25; } }),

  delivery: () => makeCharacter({ name: 'Delivery Driver', skin: '#d8a878', shirt: '#6b4423', sleeve: '#6b4423', pants: '#4e3d2e', shoes: '#1a1a1c', expr: 'smile', denim: false,
    extras(group, parts) { cap(group, '#6b4423'); group.add(mesh(rbox(.5, .3, .05, .03, 2), mat('#f2c200'), .5, 3.45, .52));
      const box = mesh(rbox(1.5, 1.2, 1.1, .06, 3), mat('#c9a46a', { rough: .8 }), 0, 3.05, 1.15); group.add(box);
      box.add(mesh(rbox(1.52, .16, .3, .02, 2), mat('#e9d8b0'), 0, .1, 0)); box.add(mesh(rbox(.4, .3, .02, .01, 2), mat('#ffffff'), .4, -.1, .56));
      group.add(styledHair('#3a2616', 'short'));
      parts.armL.rotation.x = parts.armR.rotation.x = -1.35; parts.armL.rotation.z = .15; parts.armR.rotation.z = -.15; } }),

  stripe_kid: () => makeCharacter({ name: 'Stripe Kid', skin: '#f2d6c4', shirt: '#d93a3a', shirtMap: patTex('hstripe', '#d93a3a', '#17171b', 8), pants: '#2c2f3a', shoes: '#f0f0f2', expr: 'worried', hairColor: '#e8431a', hairBuilder(c) { return styledHair(c, 'spiky'); } }),
  bee_kid: () => makeCharacter({ name: 'Bee Kid', skin: '#f0d0b8', shirt: '#f2c230', shirtMap: patTex('hstripe', '#f2d230', '#17171b', 8), pants: '#2c52a8', shoes: '#f0f0f2', expr: 'wide', hairColor: '#5a3b25', hairBuilder(c) { return styledHair(c, 'rey'); } }),
  plaid_dad: () => makeCharacter({ name: 'Plaid Dad', skin: '#e9c7a8', shirt: '#2c52a8', shirtMap: patTex('plaid', '#2c52a8', '#8fb4ff', 8), pants: '#2c3a6a', shoes: '#3a2a1c', expr: 'frown', denim: true, hairColor: '#d9b66a', hairBuilder(c) { return styledHair(c, 'bowl'); } }),
  yellow_mom: () => makeCharacter({ name: 'Yellow Mom', skin: '#f0d4c2', shirt: '#f2c230', sleeve: '#f2c230', pants: '#e0b020', shoes: '#7a4a2a', expr: 'worried', hairColor: '#b5541f', hairBuilder(c) { return styledHair(c, 'long'); },
    extras(group) { group.add(mesh(rbox(2.04, .35, 1.04, .05, 2), mat('#fff3c0'), 0, 3.95, 0)); group.add(mesh(rbox(2.04, .14, 1.04, .03, 2), mat('#c98a14'), 0, 2.15, 0)); } }),
  pj_girl: () => makeCharacter({ name: 'Pajama Girl', skin: '#f6dccb', shirt: '#f3b6d2', shirtMap: patTex('stars', '#f3b6d2', '#fff3a0', 8), pantsMap: patTex('stars', '#c9a0f0', '#fff3a0', 8), pants: '#c9a0f0', shoes: '#fff', expr: 'sleep', hairColor: '#c8501c', hairBuilder(c) { return styledHair(c, 'long'); } }),
  pj_boy: () => makeCharacter({ name: 'Pajama Boy', skin: '#e8c4a0', shirt: '#cfe0ff', shirtMap: patTex('vstripe', '#f4f4ff', '#6a8ae0', 8), pantsMap: patTex('vstripe', '#f4f4ff', '#6a8ae0', 8), pants: '#cfe0ff', shoes: '#fff', expr: 'cry', hairColor: '#2a1d14', hairBuilder(c) { return styledHair(c, 'rey'); } }),
  elder: () => makeCharacter({ name: 'Elder', skin: '#e8c8b0', shirt: '#8a6a3a', shirtMap: patTex('plaid', '#8a6a3a', '#d8c59a', 6), pants: '#4a4a52', shoes: '#2a2018', expr: 'neutral', hairColor: '#c9c9d0', hairBuilder(c) { return styledHair(c, 'short'); },
    extras(group) { group.add(glasses(4.65)); const bm = mat('#d2d2d8', { rough: .85 }), b = new THREE.Group(); b.name = 'headAttach';
      const e = (rx, ry, rz, x, y, z) => { const o = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), bm); o.scale.set(rx, ry, rz); o.position.set(x, y, z); o.castShadow = true; b.add(o); };
      e(.5, .34, .15, 0, 4.17, .55); e(.2, .3, .28, -.52, 4.3, .3); e(.2, .3, .28, .52, 4.3, .3); e(.28, .07, .08, 0, 4.42, .6); group.add(b); } }),
};

export const CAST = [['Rey', 'MAIN', () => makeRey()], ...Object.entries(CIVILIANS).map(([k, f]) => [f.name || k, k, f])];
