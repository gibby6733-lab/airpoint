// Procedural Roblox-style town generator v2: a grid of streets, district zones, detailed buildings and props.
// Scale: a character is ~5 units tall, a floor is 7. Every episode picks a theme + seed => a different-looking town.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { M, RB, put, box, uvBox, planeT, groundMat, textTex, unique, glowTex, rng, shade } from './town_kit.js';
import { makeBuildings } from './town_build.js';
import { THEMES } from './town_themes.js';
export { THEMES, rng };

export const ROAD = 26, WALK = 9;
const XNAMES = ['LAKE RD', '1ST ST', '2ND ST', '3RD ST', '4TH ST'], ZNAMES = ['PINE AVE', 'OAK AVE', 'MAIN ST', 'ELM AVE', 'CEDAR AVE'];

export function buildTown(themeKey = 'maple', seed = 7, opts = {}) {
  const T = THEMES[themeKey], R = rng(seed), pick = (a) => a[Math.floor(R() * a.length)], night = !!T.night;
  const root = new THREE.Group(); root.name = 'town:' + T.name;
  const C = { T, R, pick, night }; const B = makeBuildings(C); const H = B.helpers;
  // ---- seeded layout: street spacing, district assignment, lake side all vary per seed ----
  const shuffle = (p) => { const a = p.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (R() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const wd = () => 114 + R() * 12, gd = () => 100 + R() * 10, [wa, wb, wc, wdd] = [wd(), wd(), wd(), wd()], [ga, gb, gc, gdd] = [gd(), gd(), gd(), gd()];
  const XS = [-(wa + wb), -wb, 0, wc, wc + wdd], ZS = [-(ga + gb), -gb, 0, gc, gc + gdd];
  const centralZones = shuffle(['park', 'civic', 'school', 'down', 'down', 'down', 'res', 'res']), outerZones = shuffle(['hospital', 'mall', 'church', 'gasres', 'res', 'res', 'res', 'res']);
  const zoneAt = (j, i) => (j === 1 || j === 2 ? centralZones[(j - 1) * 4 + i] : outerZones[(j === 0 ? 0 : 4) + i]);
  const lakeSide = pick(['W', 'E', 'N', 'S']);
  const sigXs = [XS[1], XS[2], XS[3]], sigZs = [ZS[1], ZS[2], ZS[3]], isSig = (x, z) => sigXs.includes(x) && sigZs.includes(z);
  const lights = [];
  const asphalt = groundMat('asphalt', T.road), walkM = groundMat('walk', T.walk), grassM = groundMat('grass', T.grass), lotM = groundMat('lot', shade(T.road, 1.12));
  const halo = glowTex();

  // ================= PROPS =================
  const obst = []; // [x, z, radius] of trees, lamps, lights, benches: lets shot-framing code avoid them
  const tree = (x, z, s = 1, type, force = false) => { if (!force && XS.some((X) => Math.abs(x - X) < 22) && ZS.some((Z) => Math.abs(z - Z) < 22)) return; /* keep intersection corners clear for crosswalks */ obst.push([x, z, 2.6 * s]);
    const g = new THREE.Group(); g.name = 'tree'; g.position.set(x, 0, z); type = type || (T.pines ? pick(['round', 'pine', 'pine']) : pick(['round', 'round', 'round', 'pine', 'poplar'])); const c = pick(T.tree);
    // detailed trees: tapered trunk with root flare, real branches, many faceted leaf lumps shaded light-to-dark with height. Own local rng so the town layout (which consumes the shared rng) is unchanged.
    const lr = rng(((Math.round(x * 73) ^ Math.round(z * 131)) >>> 0) || 1), bark = M('#7a5330', { roughness: 1 }), bark2 = M('#5e3e22', { roughness: 1 });
    const lump = (a, b, d, r, k, sy = 1) => { const m = put(g, new THREE.IcosahedronGeometry(r * s, 1), M(shade(c, k), { roughness: .92, flatShading: true }), a * s, b * s, d * s); m.scale.y = sy; m.rotation.set(lr() * 3, lr() * 3, lr() * 3); return m; };
    const branch = (x0, y0, z0, x1, y1, z1, r0, r1) => { const geo = new THREE.CylinderGeometry(r1 * s, r0 * s, Math.hypot(x1 - x0, y1 - y0, z1 - z0) * s, 6).rotateX(Math.PI / 2); const m = put(g, geo, bark2, (x0 + x1) / 2 * s, (y0 + y1) / 2 * s, (z0 + z1) / 2 * s); m.lookAt(g.position.x + x1 * s, y1 * s, g.position.z + z1 * s); };
    put(g, new THREE.CylinderGeometry(.34 * s, .66 * s, 5.4 * s, 10), bark, 0, 2.7 * s, 0); put(g, new THREE.CylinderGeometry(.66 * s, 1.0 * s, .7 * s, 10), bark2, 0, .35 * s, 0);
    if (type === 'pine') { for (let k = 0; k < 6; k++) { const m = put(g, new THREE.ConeGeometry((4.4 - k * .62) * s, 3.6 * s, 12), M(shade('#2f7a4a', .78 + k * .07), { roughness: .92, flatShading: true }), 0, (4.6 + k * 2.1) * s, 0); m.rotation.y = k * .5; } put(g, new THREE.ConeGeometry(.5 * s, 1.5 * s, 8), M('#3f9a5a', { roughness: .9 }), 0, 17.4 * s, 0); }
    else if (type === 'poplar') { for (let k = 0; k < 6; k++) lump((lr() - .5) * .9, 5.4 + k * 1.7, (lr() - .5) * .9, 2.0 - Math.abs(k - 2.4) * .22, .78 + k * .06, 1.35); }
    else { const tips = []; for (let k = 0; k < 4; k++) { const a = k * 1.6 + lr() * .6, len = 2.4 + lr() * 1.2, x1 = Math.cos(a) * len, z1 = Math.sin(a) * len, y1 = 7.2 + lr() * 1.4; branch(0, 4.6, 0, x1, y1, z1, .26, .1); tips.push([x1, y1, z1]); }
      for (const [a, b, d] of tips) lump(a, b + .8, d, 1.5 + lr() * .5, .82 + lr() * .1);
      for (let k = 0; k < 9; k++) { const th = lr() * 6.28, ph = Math.acos(1 - 2 * lr()), rr = 2.2 + lr() * 1.4, yy = Math.max(6, 8.3 + Math.cos(ph) * rr * 1.05); lump(Math.sin(ph) * Math.cos(th) * rr * 1.1, yy, Math.sin(ph) * Math.sin(th) * rr * 1.1, 1.5 + lr() * 1.0, .74 + (yy - 6) / 8 * .5); }
      lump(0, 10.4, 0, 1.9, 1.22); }
    root.add(g); return g;
  };
  const bush = (x, z, s = 1, c) => { const g = new THREE.Group(); g.name = 'bush'; g.position.set(x, 0, z); const col = c || pick(T.tree), lr = rng(((Math.round(x * 71) ^ Math.round(z * 113)) >>> 0) || 1); for (let k = 0; k < 7; k++) { const r = (.7 + lr() * .45) * s, m = put(g, new THREE.IcosahedronGeometry(r, 1), M(shade(col, .8 + lr() * .35), { roughness: .92, flatShading: true }), (k - 3) * .62 * s + (lr() - .5) * .3, (.6 + (k % 3) * .22) * s, (lr() - .5) * 1.1 * s); m.rotation.set(lr() * 3, lr() * 3, lr() * 3); } put(g, new THREE.CylinderGeometry(.14 * s, .2 * s, .5 * s, 6), M('#5e3e22'), 0, .25 * s, 0); root.add(g); };
  const flowerBed = (x, z, w, d) => { box(root, w, .5, d, '#6b4a33', x, .25, z, {}, .1); for (let i = 0; i < Math.round(w * d / 2.4); i++) put(root, new THREE.SphereGeometry(.32, 6, 5), M(pick(T.flowers)), x + (R() - .5) * (w - .6), .75, z + (R() - .5) * (d - .6)); };
  const picket = (x0, z, x1, gap) => { for (let x = x0 + .4; x < x1; x += 1.15) { if (gap && Math.abs(x - gap) < 2.2) continue; box(root, .6, 2.6, .25, '#fbfbf4', x, 1.3, z, {}, .05); } box(root, x1 - x0, .3, .2, '#f0f0e6', (x0 + x1) / 2, 2, z - .15, {}, .03); box(root, x1 - x0, .3, .2, '#f0f0e6', (x0 + x1) / 2, .9, z - .15, {}, .03); };
  const hedge = (x0, z, x1, h = 2.4) => box(root, x1 - x0, h, 1.8, pick(T.tree), (x0 + x1) / 2, h / 2, z, { roughness: 1 }, .6);
  const lamp = (x, z, rot, banner) => { if (XS.some((X) => Math.abs(x - X) < 21) && ZS.some((Z) => Math.abs(z - Z) < 21)) return; obst.push([x, z, 3.2]); const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; put(g, new THREE.CylinderGeometry(.14, .22, 11, 10), M('#2b2f3a'), 0, 5.5, 0); box(g, .22, .22, 3, '#2b2f3a', 0, 11, 1.4, {}, .08); box(g, 1.2, .5, 1.2, '#2b2f3a', 0, .25, 0, {}, .1);
    put(g, new THREE.SphereGeometry(.5, 14, 12), M('#fff4c8', { emissive: '#ffdf8a', emissiveIntensity: night ? 3 : .6 }), 0, 10.5, 2.8);
    if (banner) box(g, .12, 4, 1.6, pick(T.door), .2, 7.6, -1, {}, .03);
    if (night) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .55 })); sp.scale.set(8, 8, 1); sp.position.set(0, 10.5, 2.8); sp.userData.keep = true; g.add(sp); } root.add(g); };
  const trafficLight = (x, z, rot, axis = 'z') => { obst.push([x, z, 3.5]); const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; g.userData.keep = true; const lm = []; put(g, new THREE.CylinderGeometry(.18, .24, 10, 8), M('#33363f'), 0, 5, 0); box(g, .25, .25, 6, '#33363f', 0, 10, 3, {}, .05); box(g, 1.1, 3.2, 1.1, '#1e2027', 0, 9.2, 5.8, {}, .15);
    [['#ff3b3b', 10.3], ['#ffc83b', 9.2], ['#3bff6a', 8.1]].forEach(([c, y], i) => { const m = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .1 }); lm.push(m); put(g, new THREE.SphereGeometry(.4, 8, 8), m, 0, y, 6.4); }); lights.push({ axis, mats: lm }); root.add(g); };
  const stopSign = (x, z, rot) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; put(g, new THREE.CylinderGeometry(.12, .12, 7, 8), M('#8a8f98'), 0, 3.5, 0); const o = put(g, new THREE.CylinderGeometry(1.5, 1.5, .2, 8), M('#d93a3a'), 0, 7.3, .2); o.rotation.set(Math.PI / 2, Math.PI / 8, 0); box(g, 1.9, .35, .1, '#fff', 0, 7.3, .35, {}, .02); root.add(g); };
  const streetSign = (x, z, t1, t2, rot = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; put(g, new THREE.CylinderGeometry(.14, .14, 10, 8), M('#33363f'), 0, 5, 0);
    [[t1, 9.4, 0], [t2, 8.4, Math.PI / 2]].forEach(([t, y, r]) => { const m = unique({ map: textTex(t, '#1f6a46', '#ffffff', 256, 64, 'bold 34px Arial'), color: '#fff', roughness: .6 }); const p = put(g, RB(4.6, 1, .2, .05), m, 0, y, 0); p.rotation.y = r; p.position.x = r ? 0 : 0; }); root.add(g); };
  const hydrant = (x, z) => { obst.push([x, z, 1.5]); const g = new THREE.Group(); g.position.set(x, .5, z); put(g, new THREE.CylinderGeometry(.55, .65, 2, 12), M('#d94f4f'), 0, 1, 0); put(g, new THREE.SphereGeometry(.6, 12, 8), M('#d94f4f'), 0, 2.1, 0); box(g, 1.7, .4, .4, '#d94f4f', 0, 1.3, 0, {}, .1); root.add(g); };
  const trash = (x, z) => { const g = new THREE.Group(); g.position.set(x, .5, z); put(g, new THREE.CylinderGeometry(.8, .65, 2.2, 10), M('#4a5a4a'), 0, 1.1, 0); put(g, new THREE.CylinderGeometry(.85, .85, .25, 10), M('#2f3a2f'), 0, 2.3, 0); root.add(g); };
  const mailbox = (x, z, rot = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; box(g, .25, 2.6, .25, '#6a5a4a', 0, 1.3, 0, {}, .03); box(g, 1.2, 1, 1.8, pick(['#3f6ad9', '#d94f4f', '#2f7a5a']), 0, 3, 0, {}, .3); root.add(g); };
  const bench = (x, z, rot) => { obst.push([x, z, 3]); const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; box(g, 5, .4, 1.5, '#8a5a3a', 0, 1.7, 0, {}, .1); box(g, 5, 1.6, .3, '#8a5a3a', 0, 2.7, -.7, {}, .1); for (const s of [-1, 1]) box(g, .3, 1.7, 1.4, '#333', s * 2.2, .85, 0, {}, .05); root.add(g); };
  const bikeRack = (x, z, rot = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; for (let i = 0; i < 4; i++) { const t = put(g, new THREE.TorusGeometry(.7, .09, 6, 12, Math.PI), M('#4a4f5a'), i * 1.4 - 2, .7, 0); } box(g, 1, .8, .2, '#2f7a5a', 0, 1.2, .5, {}, .05); root.add(g); };
  const busStop = (x, z, rot) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; for (const s of [-1, 1]) box(g, .3, 7, .3, '#33363f', s * 3.6, 3.5, 0, {}, .05); box(g, 8.4, .4, 3.4, '#33363f', 0, 7.2, .3, {}, .1); box(g, 7.4, 5, .15, M('#a5d9f0', { transparent: true, opacity: .4 }), 0, 4.2, -1.3, {}, .03); box(g, 5.4, 1.2, .3, '#a5a9b0', 0, 1.8, -1, {}, .1); box(g, 1.8, 2.4, .2, '#2f4f9a', 4.6, 4, 0, {}, .05); root.add(g); };
  const planter = (x, z) => { box(root, 2.6, 1.4, 2.6, '#a8a29a', x, .9, z, {}, .2); put(root, new THREE.IcosahedronGeometry(1.2, 0), M(pick(T.tree), { flatShading: true }), x, 2.4, z); };
  const sandwichBoard = (x, z, rot) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; for (const s of [-1, 1]) { const p = box(g, 2.2, 3, .18, s > 0 ? '#2a3a2a' : '#2a3a2a', 0, 1.6, s * .8, {}, .04); p.rotation.x = s * .22; } root.add(g); };
  const dumpster = (x, z, rot = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; box(g, 5, 2.8, 2.6, '#2f6a4a', 0, 1.4, 0, {}, .15); box(g, 5.2, .3, 2.8, '#1f4a35', 0, 2.9, 0, {}, .05); root.add(g); };
  const carModel = (kind = 'sedan', color = '#d94f4f') => {
    const g = new THREE.Group(), long = kind === 'bus' ? 18 : kind === 'fire' ? 15 : kind === 'van' || kind === 'ambulance' ? 10 : kind === 'hatch' ? 7.4 : kind === 'pickup' || kind === 'suv' ? 10 : 9, tall = kind === 'bus' ? 5.6 : kind === 'fire' ? 4 : 3.4;
    const glass = M('#4d6882', { roughness: .15 });
    if (kind === 'bus' || kind === 'fire' || kind === 'van' || kind === 'ambulance') { box(g, long, tall, 4.4, color, 0, 1.2 + tall / 2, 0, { roughness: .45 }, .5); box(g, long - 1, 1.4, 4.5, glass, .3, 1.2 + tall * .65, 0, {}, .3); if (kind === 'bus') box(g, long, .5, 4.5, '#fff', 0, 3.2, 0, {}, .1); if (kind === 'ambulance') { box(g, 3, .9, 4.5, '#d94f4f', 0, 3.4, 0, {}, .05); box(g, .9, 3, 4.5, '#d94f4f', 0, 3.4, 0, {}, .05); } if (kind === 'fire') { box(g, 5, 1.4, 1, '#cfcfcf', -3, 6.2, 0, {}, .05); box(g, 10, .4, 1.4, '#cfcfcf', -3, 6.6, 0, {}, .05); } }
    else if (kind === 'hatch') { box(g, long, 2, 4.2, color, 0, 1.9, 0, { roughness: .4 }, .6); box(g, 5, 2, 3.8, color, -.6, 3.7, 0, { roughness: .4 }, .6); box(g, 5.1, 1.2, 3.9, glass, -.6, 3.8, 0, {}, .4); }
    else if (kind === 'pickup') { box(g, 4.2, 2.6, 4.2, color, 2.6, 2.2, 0, { roughness: .4 }, .6); box(g, 3.2, 1.3, 3.8, color, 2.2, 4.0, 0, { roughness: .4 }, .6); box(g, 3.3, .9, 3.9, glass, 2.2, 4.1, 0, {}, .4); box(g, 5.2, 1.4, 4.2, color, -2.4, 1.7, 0, { roughness: .5 }, .4); box(g, 5, .5, .3, shade(color, .7), -2.4, 2.6, 2, {}, .1); box(g, 5, .5, .3, shade(color, .7), -2.4, 2.6, -2, {}, .1); }
    else if (kind === 'suv') { box(g, long, 2.4, 4.4, color, 0, 2.1, 0, { roughness: .4 }, .6); box(g, 7, 1.8, 4.1, color, -.8, 4.1, 0, { roughness: .4 }, .6); box(g, 7.1, 1.2, 4.2, glass, -.8, 4.2, 0, {}, .4); box(g, 5.5, .3, 3, '#444', -.8, 5.1, 0, {}, .05); }
    else { box(g, long, 2, 4.2, color, 0, 1.9, 0, { roughness: .4 }, .6); box(g, 4.6, 1.7, 3.8, color, -.4, 3.6, 0, { roughness: .4 }, .6); box(g, 4.7, 1.1, 3.9, glass, -.4, 3.7, 0, {}, .4); if (kind === 'taxi') box(g, 1.6, .6, .8, '#ffeb3b', -.4, 4.7, 0, { emissive: '#ffeb3b', emissiveIntensity: .4 }, .1); if (kind === 'police') { box(g, .9, .5, 2.4, '#fff', -.4, 4.7, 0, {}, .1); put(g, new THREE.SphereGeometry(.4, 8, 8), M('#ff3030', { emissive: '#f00', emissiveIntensity: .8 }), -.4, 4.9, -.9); put(g, new THREE.SphereGeometry(.4, 8, 8), M('#3060ff', { emissive: '#00f', emissiveIntensity: .8 }), -.4, 4.9, .9); box(g, 3, 1.2, 4.3, '#fff', 1.5, 2.2, 0, {}, .1); } }
    // wheels: dark arch behind, tyre with sidewall, silver rim, hub and five spokes
    const wx = long / 2 - 2, dark = '#141418'; for (const sx of [-wx, wx]) for (const sz of [-2.1, 2.1]) { const out = Math.sign(sz); const arch = put(g, new THREE.CylinderGeometry(1.4, 1.4, .3, 18), M('#0b0b0e'), sx, 1.15, out * 1.98); arch.rotation.x = Math.PI / 2;
      const tyre = put(g, new THREE.CylinderGeometry(1.05, 1.05, .8, 18), M(dark), sx, 1.05, sz); tyre.rotation.x = Math.PI / 2; const side = put(g, new THREE.CylinderGeometry(.84, .84, .84, 16), M('#2c2c32'), sx, 1.05, sz); side.rotation.x = Math.PI / 2;
      const rim = put(g, new THREE.CylinderGeometry(.62, .62, .88, 14), M('#d3d6dc', { metalness: .5 }), sx, 1.05, sz); rim.rotation.x = Math.PI / 2; const hub = put(g, new THREE.CylinderGeometry(.2, .2, .96, 10), M('#8b8f98'), sx, 1.05, sz); hub.rotation.x = Math.PI / 2;
      for (let k = 0; k < 5; k++) { const sp = box(g, .1, .95, .06, '#7b7f88', sx, 1.05, sz + out * .46, {}, .01); sp.rotation.z = k * Math.PI * 2 / 5; sp.position.set(sx + Math.sin(sp.rotation.z) * .0, 1.05, sz + out * .46); } }
    for (const s of [-1, 1]) { box(g, .3, .6, .9, '#fff3b0', long / 2 + .05, 2.2, s * 1.4, { emissive: '#fff3b0', emissiveIntensity: night ? 2 : .3 }, .1); box(g, .3, .5, .8, '#d33', -long / 2 - .05, 2.2, s * 1.4, { emissive: '#f00', emissiveIntensity: night ? 1.2 : .1 }, .1); }
    // body detail: pillars, door seams + handles, mirrors, grille, plates, lamp housings (merged into one mesh by vcMerge, so colour only)
    const isCar = !['bus', 'fire', 'van', 'ambulance'].includes(kind), cab = { sedan: [-.4, 4.7, 3.7, 1.1], taxi: [-.4, 4.7, 3.7, 1.1], police: [-.4, 4.7, 3.7, 1.1], hatch: [-.6, 5.1, 3.8, 1.2], suv: [-.8, 7.1, 3.8, 1.2], pickup: [2.2, 3.3, 4.1, .9] }[kind] || [-.4, 4.7, 3.7, 1.1];
    if (isCar) { const [cx, cl, cy, gh] = cab, zw = (kind === 'pickup' ? 3.9 : 3.9); for (const px of [cx - cl / 2, cx, cx + cl / 2]) box(g, px === cx ? .22 : .38, gh + .1, zw + .06, color, px, cy, 0, { roughness: .4 }, .05);
      for (const sz of [-1, 1]) { for (const dx of [-.3, .27]) box(g, .07, 1.5, .06, '#16161b', cx + dx * cl, 2.5, sz * 2.13, {}, .01); for (const dx of [-.2, .38]) box(g, .5, .11, .09, '#d3d6dc', cx + dx * cl, 2.9, sz * 2.16, { metalness: .6 }, .02); box(g, .55, .38, .5, color, cx + cl / 2 - .1, 3.15, sz * 2.3, {}, .1); box(g, .5, .3, .08, '#9fb4c8', cx + cl / 2 - .1, 3.15, sz * 2.56, {}, .02); } }
    else { for (const sz of [-1, 1]) { box(g, .08, tall - .7, .06, '#16161b', long * .28, 1.2 + tall / 2, sz * 2.23, {}, .01); box(g, .5, .12, .09, '#d3d6dc', long * .28 + .6, 2.8, sz * 2.26, {}, .02); box(g, .55, .5, .5, '#222', long / 2 - .5, 3.6, sz * 2.5, {}, .1); } }
    box(g, .16, .9, 2.4, '#15151a', long / 2 + .08, 1.75, 0, {}, .03); for (let k = 0; k < 3; k++) box(g, .18, .07, 2.3, '#bfc3ca', long / 2 + .1, 1.5 + k * .27, 0, { metalness: .6 }, .01);
    box(g, .1, .5, 1.3, '#f2f2e6', long / 2 + .16, 1.0, 0, {}, .03); box(g, .1, .5, 1.3, '#f2f2e6', -long / 2 - .22, 1.1, 0, {}, .03);
    for (const s of [-1, 1]) { box(g, .18, .86, 1.25, '#d8dce2', long / 2 + .02, 2.2, s * 1.4, {}, .05); box(g, .18, .7, 1.1, '#9a1d1d', -long / 2 - .02, 2.2, s * 1.4, {}, .05); }
    box(g, .3, .7, 2.4, '#bbb', long / 2 + .1, 1.1, 0, {}, .1); box(g, .3, .7, 2.4, '#bbb', -long / 2 - .1, 1.1, 0, {}, .1); return g;
  };
  const carSpots = [];
  const car = (x, z, rot, kind, color) => { if (carSpots.some((s) => Math.hypot(s[0] - x, s[1] - z) < 10.5)) return null; carSpots.push([x, z]); const g = carModel(kind || pick(['sedan', 'sedan', 'sedan', 'van', 'taxi']), color || (R() < .45 ? pick(['#e8e8ec', '#2b2e36', '#8a8f98', '#b23a3a', '#2f5fb0', '#2e8b57', '#e07b2a', '#7a4fb0', '#6b4a32']) : pick(T.cars))); g.position.set(x, .3, z); g.rotation.y = rot; root.add(g); return g; };

  // ================= ground, roads =================
  const gnd = new THREE.Mesh(new THREE.PlaneGeometry(2800, 2800), M(T.ground, { roughness: 1 })); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -.06; gnd.receiveShadow = true; root.add(gnd);
  planeT(root, XS[4] - XS[0] + 420, ZS[4] - ZS[0] + 420, grassM, 0, -.03, 0, 60, 50);
  const XMIN = lakeSide === 'W' ? XS[0] - 55 : XS[0] - 120, XMAX = lakeSide === 'E' ? XS[4] + 55 : XS[4] + 120, ZMIN = lakeSide === 'N' ? ZS[0] - 55 : ZS[0] - 100, ZMAX = lakeSide === 'S' ? ZS[4] + 55 : ZS[4] + 100;
  for (const z of ZS) planeT(root, XMAX - XMIN, ROAD, asphalt, (XMIN + XMAX) / 2, .12, z, (XMAX - XMIN) / 20, ROAD / 20);
  { const edges = [ZMIN, ...ZS.flatMap((z, k) => (k === 0 ? [z - ROAD / 2, z + ROAD / 2] : [z - ROAD / 2, z + ROAD / 2])), ZMAX]; for (const x of XS) for (let k = 0; k < edges.length; k += 2) { const a2 = edges[k], b2 = edges[k + 1]; if (b2 - a2 > 1) planeT(root, ROAD, b2 - a2, asphalt, x, .12, (a2 + b2) / 2, ROAD / 20, (b2 - a2) / 20); } }
  const near = (v, arr, r) => arr.some((a) => Math.abs(v - a) < r);
  for (const z of ZS) for (let x = XMIN + 4; x < XMAX; x += 9) { if (near(x, XS, ROAD / 2 + 4)) continue; box(root, 4.5, .05, .4, '#f2d35b', x, .16, z, {}, .02); }
  for (const x of XS) for (let z = ZMIN + 4; z < ZMAX; z += 9) { if (near(z, ZS, ROAD / 2 + 4)) continue; box(root, .4, .05, 4.5, '#f2d35b', x, .16, z, {}, .02); }
  for (const x of XS) for (const z of ZS) {
    for (let k = -3; k <= 3; k++) for (const s of [-1, 1]) { box(root, 4, .05, 1.1, '#ffffff', x + s * (ROAD / 2 + 3), .16, z + k * 2.0, {}, .02); box(root, 1.1, .05, 4, '#ffffff', x + k * 2.0, .16, z + s * (ROAD / 2 + 3), {}, .02); }
    for (const s of [-1, 1]) { box(root, .5, .05, ROAD / 2 - .4, '#ffffff', x + s * (ROAD / 2 + 6.5), .16, z - s * ROAD / 4, {}, .02); box(root, ROAD / 2 - .4, .05, .5, '#ffffff', x + s * ROAD / 4, .16, z + s * (ROAD / 2 + 6.5), {}, .02); }
    if (isSig(x, z)) { trafficLight(x - ROAD / 2 - 1, z - ROAD / 2 - 7.5, 0, 'z'); trafficLight(x + ROAD / 2 + 1, z + ROAD / 2 + 7.5, Math.PI, 'z'); trafficLight(x + ROAD / 2 + 7.5, z - ROAD / 2 - 1, Math.PI / 2, 'x'); trafficLight(x - ROAD / 2 - 7.5, z + ROAD / 2 + 1, -Math.PI / 2, 'x'); /* poles sit just behind each stop line, clear of the crosswalks */ streetSign(x + ROAD / 2 + 1.6, z - ROAD / 2 - 1.6, XNAMES[XS.indexOf(x)], ZNAMES[ZS.indexOf(z)]); }
    else stopSign(x - ROAD / 2 - 1.5, z - ROAD / 2 - 1.5, 0);
    for (const [sx, sz] of [[1, 1], [-1, -1]]) box(root, 1.6, .06, 1.6, '#555a63', x + sx * 3, .16, z + sz * 3, {}, .1); // manholes
  }
  // ================= blocks =================
  const blocks = [];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const bx0 = XS[i] + ROAD / 2, bx1 = XS[i + 1] - ROAD / 2, bz0 = ZS[j] + ROAD / 2, bz1 = ZS[j + 1] - ROAD / 2, ix0 = bx0 + WALK, ix1 = bx1 - WALK, iz0 = bz0 + WALK, iz1 = bz1 - WALK, zone = zoneAt(j, i);
    blocks.push({ i, j, zone, bx0, bx1, bz0, bz1, ix0, ix1, iz0, iz1 });
    // sidewalk ring
    const strip = (x0, x1, z0, z1) => { const w = x1 - x0, d = z1 - z0; box(root, w, .5, d, T.walk, (x0 + x1) / 2, .25, (z0 + z1) / 2, {}, .08); planeT(root, w, d, walkM, (x0 + x1) / 2, .51, (z0 + z1) / 2, w / 8, d / 8); };
    strip(bx0, bx1, bz0, bz0 + WALK); strip(bx0, bx1, bz1 - WALK, bz1); strip(bx0, bx0 + WALK, bz0 + WALK, bz1 - WALK); strip(bx1 - WALK, bx1, bz0 + WALK, bz1 - WALK);
    if (['down', 'civic', 'hospital', 'mall', 'gasres', 'school'].includes(zone)) planeT(root, ix1 - ix0, iz1 - iz0, lotM, (ix0 + ix1) / 2, .06, (iz0 + iz1) / 2, (ix1 - ix0) / 14, (iz1 - iz0) / 14);
    // street furniture along the block's sidewalk outer edge
    const bxm = (bx0 + bx1) / 2;
    for (let x = bx0 + 12; x < bx1 - 8; x += 24) { lamp(x, bz0 + 1.2, Math.PI, R() < .5); lamp(x + 12, bz1 - 1.2, 0, R() < .5); }
    for (let x = bx0 + 18; x < bx1 - 10; x += 26) { tree(x, bz0 + 2.4, .62); tree(x + 13, bz1 - 2.4, .62); }
    if (zone !== 'park') { hydrant(bx0 + 3, bz0 + 22); trash(bx1 - 3, bz1 - 22); }
    if (['down', 'civic'].includes(zone)) { busStop(bxm, bz1 - 2.6, 0); trash(bxm + 10, bz0 + 3.2); bench(bxm - 22, bz1 - 3, Math.PI); }
  }
  // ================= zone fillers =================
  const buildings = [], L = (kind, g) => { g.userData.kind = kind; return g; };
  const placeB = (g, x, z, face) => { g.position.set(x, 0, z); if (face < 0) g.rotation.y = Math.PI; g.userData.building = true; root.add(g); buildings.push({ id: (g.userData.kind || 'building') + '#' + buildings.length, kind: g.userData.kind || 'building', group: g, x, z, face, doorX: g.userData.doorX }); return g; };
  function fillRow(x0, x1, zf, face, pool, o = {}) {
    let x = x0 + (o.pad || 0); const gap = o.gap ?? 1.2; let n = 0;
    while (n++ < 40) {
      const k = pool[(R() * pool.length) | 0]; const spec = mk(k, o); if (x + spec.w > x1 + .3) { if (x1 - x > 12 && !o.noFill) { const s2 = mk('shop', Object.assign({}, o, { fit: x1 - x - gap })); if (s2.w <= x1 - x + .3) { placeB(s2.g, x + s2.w / 2, zf, face); } } break; }
      placeB(spec.g, x + spec.w / 2, zf, face); spec.after && spec.after(x + spec.w / 2, zf, face); x += spec.w + gap;
    }
  }
  const SHOPS = [['BAKERY', '#ffcf6b', '#7a3b1f'], ['BOOKS', '#3f6ad9', '#ffffff'], ['PIZZA', '#d94f4f', '#fff6d6'], ['TOYS', '#8a5bd9', '#ffe066'], ['MARKET', '#2f9a5a', '#ffffff'], ['ARCADE', '#1f1f33', '#35e0ff'], ['FLOWERS', '#ff8fb1', '#ffffff'], ['PETS', '#35b8e8', '#ffffff']];
  let shopI = (R() * SHOPS.length) | 0;
  function mk(k, o) { const sp = mk0(k, o); sp.kind = k === 'shop' ? 'shop:' + SHOPS[(shopI - 1 + SHOPS.length) % SHOPS.length][0] : k; sp.g.userData.kind = sp.kind; return sp; }
  function mk0(k, o) {
    const rw = (a, b) => a + Math.floor(R() * (b - a + 1));
    if (k === 'shop') { const w = o.fit ? Math.min(o.fit, 18) : rw(14, 20), s = SHOPS[shopI++ % SHOPS.length]; return { w, g: B.shop(w, 20, 2 + (R() < .35 ? 1 : 0), s[0], s[1], s[2]) }; }
    if (k === 'cafe') { const w = rw(18, 20); return { w, g: B.cafe(w, 20) }; }
    if (k === 'diner') { const w = rw(16, 18); return { w, g: B.restaurant(w, 20) }; }
    if (k === 'apt') { const w = rw(20, 26); return { w, g: B.apartment(w, 20, rw(4, 6)) }; }
    if (k === 'bank') return { w: 26, g: B.bank(26, 22) }; if (k === 'cinema') return { w: 28, g: B.cinema(28, 24) }; if (k === 'hotel') return { w: 28, g: B.hotel(28, 22) };
    if (k === 'house') {
      const w = rw(14, 17), gar = R() < .55 ? (R() < .5 ? 1 : -1) : 0, tw = gar ? w + 10 : w, hz = o.setback ?? 6; const g = B.house(w, 15, 2, { garage: gar });
      return { w: tw, g, gar, after: (hx, dirW, zf, face) => {
        const dz = -face; picket(hx - w / 2, zf + dz * .8, hx + w / 2, hx); box(root, 3, .12, hz + 1, '#cdbfa6', hx, .08, zf + dz * (hz / 2 + .5), {}, .03);
        bush(hx - 6, zf + dz * (hz + 1.5), .9); bush(hx + 6, zf + dz * (hz + 1.5), .9); flowerBed(hx + (R() < .5 ? -9 : 9), zf + dz * (hz - 1.4), 4, 2); if (R() < .6) tree(hx + (R() < .5 ? -7 : 7), zf + dz * 3.8, .9); mailbox(hx + 5, zf + dz * 1.4, 0);
        if (gar) { const gx = hx + dirW * (w / 2 + 5); box(root, 7, .1, hz + 1, '#9a9fa6', gx, .08, zf + dz * (hz / 2 + .5), {}, .02); if (R() < .6) car(gx, zf + dz * (hz / 2 + 1.5), Math.PI / 2, 'sedan'); } } };
    }
    return { w: 16, g: B.house(16, 15, 2) };
  }
  function placeHouse(sp, cx, zf, face, hz = 6) { const dirW = sp.gar * (face < 0 ? -1 : 1), hx = cx - dirW * 5; placeB(sp.g, hx, zf - face * hz, face); sp.after && sp.after(hx, dirW, zf, face); }
  function houseRow(x0, x1, zf, face) { let x = x0, guard = 0; while (guard++ < 14) { const sp = mk('house', { setback: 6 }); if (x + sp.w > x1 + .3) break; placeHouse(sp, x + sp.w / 2, zf, face); x += sp.w + 1.5; } }
  function resBlock(b) {
    houseRow(b.ix0 + 1, b.ix1, b.iz0, -1); houseRow(b.ix0 + 1, b.ix1, b.iz1, 1);
    // backyards in the middle strip
    const zm = (b.iz0 + b.iz1) / 2, mid0 = b.iz0 + 22, mid1 = b.iz1 - 22;
    for (let x = b.ix0 + 6; x < b.ix1 - 6; x += 14) { const t = R(), z = mid0 + (mid1 - mid0) * R();
      if (t < .22) { box(root, 7, .4, 4.5, '#e8f4f8', x, .3, zm, {}, .1); box(root, 6, .2, 3.5, '#35b8e8', x, .5, zm, { roughness: .1, emissive: '#2a8fc0', emissiveIntensity: night ? .6 : .1 }, .05); }
      else if (t < .42) { const g = new THREE.Group(); g.position.set(x, 0, zm); put(g, new THREE.CylinderGeometry(2.4, 2.4, .4, 18), M('#1d2a4a'), 0, 2.2, 0); for (let k = 0; k < 4; k++) put(g, new THREE.CylinderGeometry(.1, .1, 2.2, 6), M('#888'), Math.cos(k * 1.57) * 2.2, 1.1, Math.sin(k * 1.57) * 2.2); root.add(g); }
      else if (t < .6) { box(root, 3.4, 3.6, 3.4, pick(['#8a5a3a', '#a8a29a']), x, 1.8, zm, {}, .15); box(root, 4, .5, 4, '#5a3a2a', x, 3.8, zm, {}, .1); }
      else { tree(x, zm + (R() - .5) * 4, 1.0 + R() * .3); bush(x + 3, zm + 2, .8); } }
    for (let x = b.ix0 + 3; x < b.ix1 - 3; x += 22) tree(Math.min(x + R() * 8, b.ix1 - 3), zm + (R() - .5) * 8, .9 + R() * .4);
    box(root, b.ix1 - b.ix0 - 2, 2.4, .25, '#d9d2c2', (b.ix0 + b.ix1) / 2, 1.2, mid0 + 1, {}, .03); box(root, b.ix1 - b.ix0 - 2, 2.4, .25, '#d9d2c2', (b.ix0 + b.ix1) / 2, 1.2, mid1 - 1, {}, .03);
  }
  function parkingLot(x0, x1, z0, z1, density = .6) {
    for (let x = x0 + 3; x < x1 - 2; x += 5) { box(root, .25, .04, 8, '#ffffff', x, .1, z0 + 5, {}, .01); box(root, .25, .04, 8, '#ffffff', x, .1, z1 - 5, {}, .01); if (R() < density) car(x + 2.5, z0 + 5, Math.PI / 2, null); if (R() < density) car(x + 2.5, z1 - 5, Math.PI / 2, null); }
  }
  const sheet = new Map();
  function downBlock(b) {
    const pool = ['shop', 'shop', 'cafe', 'apt', 'diner', 'shop', 'bank', 'cinema', 'hotel', 'shop', 'apt'];
    fillRow(b.ix0, b.ix1, b.iz0, -1, shufflePool(pool), { gap: 1 }); fillRow(b.ix0, b.ix1, b.iz1, 1, shufflePool(pool), { gap: 1 });
    parkingLot(b.ix0, b.ix1, b.iz0 + 21, b.iz1 - 21, .5); for (let k = 0; k < 3; k++) dumpster(b.ix0 + 8 + k * 28, (R() < .5 ? b.iz0 + 21.6 : b.iz1 - 21.6), 0);
    for (let x = b.ix0 + 10; x < b.ix1; x += 26) tree(x, (b.iz0 + b.iz1) / 2, .8);
  }
  function shufflePool(p) { const a = p.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (R() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function civicBlock(b) {
    placeB(L('townhall', B.townhall(40, 24)), b.ix0 + 21.5, b.iz1, 1); placeB(L('library', B.library(24, 22)), b.ix1 - 13.5, b.iz1, 1);
    placeB(L('fire', B.fire(36, 22)), b.ix0 + 19, b.iz0, -1); placeB(L('police', B.police(30, 22)), b.ix1 - 16.5, b.iz0, -1); car(b.ix1 - 28, b.iz0 + 24, 0, 'police', '#101820'); car(b.ix1 - 40, b.iz0 + 24, 0, 'police', '#101820'); car(b.ix0 + 12, b.iz0 + 26, Math.PI / 2, 'fire', '#d33');
    const cx = (b.ix0 + b.ix1) / 2, cz = (b.iz0 + b.iz1) / 2; box(root, 6, 1.4, 6, '#b8b2a4', cx, .8, cz, {}, .2); put(root, new THREE.CylinderGeometry(1.1, 1.4, 5.5, 10), M('#8a6a3a', { metalness: .5 }), cx, 4.2, cz); put(root, new THREE.SphereGeometry(1.2, 12, 10), M('#8a6a3a', { metalness: .5 }), cx, 7.8, cz);
    for (const s of [-1, 1]) { bench(cx + s * 9, cz + 3, 0); tree(cx + s * 15, cz - 3, 1.1); } for (let x = b.ix0 + 6; x < b.ix1; x += 22) tree(x, cz, .9);
    put(root, new THREE.CylinderGeometry(.18, .18, 16, 8), M('#ccc'), cx + 18, 8, cz + 6); box(root, 5, 3, .15, '#d94f4f', cx + 20.6, 14.4, cz + 6, {}, .03);
  }
  function schoolBlock(b) {
    placeB(L('school', B.school(52, 26)), b.ix0 + 29, b.iz1, 1);
    const fx = (b.ix0 + b.ix1) / 2, fz = b.iz0 + 16; const grass = new THREE.Mesh(new THREE.PlaneGeometry(56, 28), M(shade(T.grass, 1.08))); grass.rotation.x = -Math.PI / 2; grass.position.set(fx, .09, fz); grass.receiveShadow = true; root.add(grass);
    const tr = new THREE.Mesh(new THREE.RingGeometry(10, 13.5, 40), M('#b9573f', { roughness: 1 })); tr.rotation.x = -Math.PI / 2; tr.position.set(fx, .12, fz); tr.scale.set(1.9, 1, 1); tr.receiveShadow = true; root.add(tr);
    for (const s of [-1, 1]) { for (const o of [-1, 1]) box(root, .25, 7, .25, '#eee', fx + s * 22, 3.5, fz + o * 3.3, {}, .03); box(root, .25, .25, 7, '#eee', fx + s * 22, 7, fz, {}, .03); }
    for (let i = 0; i < 4; i++) box(root, 22, .5 + i * .5, 1.5, '#8a8f98', b.ix1 - 14, .3 + i * .45, b.iz0 + 3 + i * 1.5, {}, .05);
    const pg = new THREE.Group(); pg.position.set(b.ix0 + 12, 0, b.iz0 + 8); for (const s of [-1, 1]) put(pg, new THREE.CylinderGeometry(.2, .2, 7, 8), M('#e0a82e'), s * 4, 3.5, 0); put(pg, new THREE.CylinderGeometry(.2, .2, 8.4, 8), M('#e0a82e'), 0, 7, 0).rotation.z = Math.PI / 2; for (const s of [-1.5, 1.5]) { put(pg, new THREE.CylinderGeometry(.05, .05, 4.6, 4), M('#444'), s, 4.6, 0); box(pg, 1.6, .3, .9, '#d94f4f', s, 2.3, 0, {}, .1); } root.add(pg);
    const sl = new THREE.Group(); sl.position.set(b.ix0 + 26, 0, b.iz0 + 8); box(sl, 3, .4, 8, '#3f6ad9', 0, 4, 0, {}, .1).rotation.x = .5; for (const s of [-1, 1]) box(sl, .3, 4.4, .3, '#888', s * 1.4, 2.2, -3.4, {}, .05); box(sl, 3, .4, 1.6, '#e0a82e', 0, 4.3, -3.4, {}, .1); root.add(sl);
    car(b.ix1 - 16, b.iz1 - 29, Math.PI / 2, 'bus', '#f2c230'); for (let i = 0; i < 3; i++) tree(b.ix0 + 8 + i * 26, b.iz1 - 29, .8);
  }
  function parkBlock(b) {
    const cx = (b.ix0 + b.ix1) / 2, cz = (b.iz0 + b.iz1) / 2; const pad = new THREE.Mesh(new THREE.PlaneGeometry(b.ix1 - b.ix0, b.iz1 - b.iz0), M(shade(T.grass, 1.07), { roughness: 1 })); pad.rotation.x = -Math.PI / 2; pad.position.set(cx, .08, cz); pad.receiveShadow = true; root.add(pad);
    const pathM = '#e3d8c0'; box(root, b.ix1 - b.ix0, .2, 4, pathM, cx, .14, cz, {}, .05); box(root, 4, .2, b.iz1 - b.iz0, pathM, cx, .14, cz, {}, .05);
    const pond = new THREE.Mesh(new THREE.CircleGeometry(11, 32), M('#4cc3f0', { roughness: .1, emissive: '#2a8fc0', emissiveIntensity: night ? .4 : .08 })); pond.rotation.x = -Math.PI / 2; pond.position.set(cx - 22, .2, cz + 14); root.add(pond); const rim = new THREE.Mesh(new THREE.RingGeometry(10.6, 12, 32), M('#b8b2a4')); rim.rotation.x = -Math.PI / 2; rim.position.set(cx - 22, .22, cz + 14); root.add(rim);
    for (let i = 0; i < 7; i++) put(root, new THREE.SphereGeometry(.5 + R() * .4, 8, 6), M('#8a8f98'), cx - 22 + (R() - .5) * 18, .35, cz + 14 + (R() - .5) * 18);
    const f = new THREE.Group(); f.position.set(cx, 0, cz); put(f, new THREE.CylinderGeometry(5.2, 5.6, 1.2, 28), M('#cfd6de'), 0, .7, 0); put(f, new THREE.CylinderGeometry(4.4, 4.4, 1.1, 28), M('#4cc3f0', { roughness: .1, emissive: '#2a8fc0', emissiveIntensity: night ? .6 : .1 }), 0, .95, 0); put(f, new THREE.CylinderGeometry(.6, .9, 4, 12), M('#cfd6de'), 0, 2.6, 0); put(f, new THREE.SphereGeometry(1.4, 14, 10), M('#cfd6de'), 0, 4.9, 0); put(f, new THREE.SphereGeometry(1, 12, 8), M('#9ee4ff', { transparent: true, opacity: .7 }), 0, 6.5, 0); root.add(f);
    // Ferris wheel
    const fw = new THREE.Group(); fw.position.set(cx + 22, 0, cz - 12); const RAD = 17, hub = RAD + 3;
    for (const s of [-1, 1]) { const leg = box(fw, .9, hub + 2, .9, '#d94f4f', s * 3.2, hub / 2, 0, {}, .1); leg.rotation.z = -s * .22; box(fw, 1.6, .5, 8, '#a8a29a', s * 6.4, .3, 0, {}, .1); }
    const wheel = new THREE.Group(); wheel.position.y = hub; put(wheel, new THREE.CylinderGeometry(1.2, 1.2, 4.4, 14), M('#ffd23f'), 0, 0, 0).rotation.x = Math.PI / 2;
    for (const zz of [-1.6, 1.6]) { const r = new THREE.Mesh(new THREE.TorusGeometry(RAD, .35, 8, 48), M('#e8e8f0', { metalness: .3 })); r.position.z = zz; r.castShadow = true; wheel.add(r); for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; const sp = box(wheel, .18, RAD, .18, '#e8e8f0', Math.sin(a) * RAD / 2, Math.cos(a) * RAD / 2, zz, {}, .02); sp.rotation.z = -a; } }
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; const gd = new THREE.Group(); gd.position.set(Math.sin(a) * RAD, Math.cos(a) * RAD, 0); box(gd, 4.2, 3, 3.2, pick(['#ff4f4f', '#ffd23f', '#4fa3ff', '#6bd96b', '#c58bff', '#ff9a3d']), 0, -2.6, 0, {}, .4); box(gd, 4.6, .5, 3.6, '#fff', 0, -.9, 0, {}, .1); box(gd, .15, 1.8, .15, '#444', 0, -.9, 1.6, {}, .02); wheel.add(gd); gd.userData.gondola = true; }
    fw.add(wheel); fw.userData.wheel = wheel; fw.userData.keep = true; root.userData.ferris = wheel; root.add(fw);
    const band = new THREE.Group(); band.position.set(cx - 18, 0, cz - 20); put(band, new THREE.CylinderGeometry(7, 7.6, 1.2, 8), M('#e0d8c4'), 0, .6, 0); for (let k = 0; k < 8; k++) put(band, new THREE.CylinderGeometry(.25, .25, 8, 6), M('#fff'), Math.cos(k * Math.PI / 4) * 6.4, 5.2, Math.sin(k * Math.PI / 4) * 6.4); put(band, new THREE.ConeGeometry(8.6, 3.6, 8), M(pick(T.roof)), 0, 11.4, 0); root.add(band);
    for (let k = 0; k < 18; k++) { const a = R() * 6.28, rr = 8 + R() * 36; tree(Math.max(b.ix0 + 3, Math.min(b.ix1 - 3, cx + Math.cos(a) * rr * 1.1)), Math.max(b.iz0 + 3, Math.min(b.iz1 - 3, cz + Math.sin(a) * rr * .75)), 1 + R() * .3); }
    for (const [dx, dz, r] of [[-12, -10, 0], [12, 10, Math.PI], [0, 14, 1.57], [-8, 0, 0]]) bench(cx + dx, cz + dz, r);
    for (let k = 0; k < 40; k++) { const x = cx + (R() - .5) * 66, z = cz + (R() - .5) * 52; if (Math.abs(x - cx) < 4 || Math.abs(z - cz) < 4) continue; put(root, new THREE.SphereGeometry(.4, 6, 5), M(pick(T.flowers)), x, .5, z); }
    const pt = new THREE.Group(); pt.position.set(cx + 24, 0, cz + 18); box(pt, 5, .3, 2.6, '#8a5a3a', 0, 2.4, 0, {}, .08); box(pt, 5, .3, .9, '#8a5a3a', 0, 1.7, 1.8, {}, .06); box(pt, 5, .3, .9, '#8a5a3a', 0, 1.7, -1.8, {}, .06); root.add(pt);
    const cart = new THREE.Group(); cart.position.set(cx + 6, 0, cz - 4); box(cart, 3, 2, 2, '#ffd23f', 0, 2, 0, {}, .2); box(cart, 3.4, .3, 2.4, '#fff', 0, 3.1, 0, {}, .1); put(cart, new THREE.ConeGeometry(2.2, 1, 12), M('#d94f4f'), 0, 4.1, 0); root.add(cart);
  }
  function hospitalBlock(b) {
    placeB(L('hospital', B.hospital(54, 24)), b.ix0 + 31, b.iz0, -1); parkingLot(b.ix0, b.ix1, b.iz0 + 26, b.iz1 - 2, .65); car(b.ix1 - 12, b.iz0 + 22, Math.PI, 'ambulance', '#f4f4f4');
    for (let x = b.ix0 + 8; x < b.ix1; x += 24) tree(x, (b.iz0 + b.iz1) / 2 + 10, .8); placeB(L('house', B.house(16, 15, 2, {})), b.ix1 - 12, b.iz1 - 3, 1);
  }
  function mallBlock(b) {
    placeB(L('supermarket', B.supermarket(64, 30)), b.ix0 + 36, b.iz0 + 30, 1); parkingLot(b.ix0, b.ix1, b.iz0 + 32, b.iz1 - 1, .55);
    for (let k = 0; k < 6; k++) { const c = new THREE.Group(); c.position.set(b.ix0 + 12 + k * 1.6, 0, b.iz0 + 33); box(c, 1.3, .9, 1.9, '#aab', 0, 1.6, 0, {}, .05); box(c, 1.3, .1, .1, '#444', 0, 2.4, -.9, {}, .02); root.add(c); }
    for (let x = b.ix0 + 6; x < b.ix1; x += 20) tree(x, b.iz0 + 31, .7);
  }
  function churchBlock(b) {
    placeB(L('church', B.church(36, 28)), b.ix0 + 24, b.iz0, -1); const cx = (b.ix0 + b.ix1) / 2;
    for (let k = 0; k < 24; k++) { const gx = b.ix0 + 8 + (k % 8) * 5, gz = b.iz0 + 36 + Math.floor(k / 8) * 5; box(root, 1.6, 2.4, .5, '#a8a29a', gx, 1.2, gz, {}, .2); put(root, new THREE.CylinderGeometry(.8, .8, .5, 10), M('#a8a29a'), gx, 2.4, gz).rotation.x = Math.PI / 2; }
    for (const s of [0, 1]) tree(b.ix0 + 6 + s * 60, b.iz0 + 30, 1.1); houseRow(b.ix0 + 1, b.ix1, b.iz1, 1);
  }
  function gasResBlock(b) {
    placeB(L('gas', B.gas(34, 18)), b.ix0 + 22, b.iz0 + 15, -1); placeB(L('restaurant', B.restaurant(18, 20)), b.ix0 + 55, b.iz0, -1); car(b.ix0 + 18, b.iz0 + 12, Math.PI / 2, 'taxi', '#f2c230');
    houseRow(b.ix0 + 1, b.ix1, b.iz1, 1);
    parkingLot(b.ix0 + 36, b.ix1, b.iz0 + 21, b.iz0 + 36, .4); for (let x = b.ix0 + 6; x < b.ix1; x += 20) tree(x, (b.iz0 + b.iz1) / 2 + 6, .9);
  }
  for (const b of blocks) ({ res: resBlock, down: downBlock, civic: civicBlock, school: schoolBlock, park: parkBlock, hospital: hospitalBlock, mall: mallBlock, church: churchBlock, gasres: gasResBlock })[b.zone](b);
  // church block also needs houses on its south row – handled above; res blocks use resBlock
  // parked cars along the curbs (moving traffic comes from town_sim.js)
  const PK = ROAD / 2 - 2.5;
  for (const z of ZS) for (let k = 0; k < 9; k++) { const x = XMIN + 20 + R() * (XMAX - XMIN - 40); if (near(x, XS, ROAD / 2 + 8)) continue; car(x, z + (R() < .5 ? PK : -PK), R() < .5 ? 0 : Math.PI, pick(['sedan', 'sedan', 'hatch', 'suv', 'pickup', 'van'])); }
  for (const x of XS) for (let k = 0; k < 6; k++) { const z = ZMIN + 20 + R() * (ZMAX - ZMIN - 40); if (near(z, ZS, ROAD / 2 + 12)) continue; car(x + (R() < .5 ? PK : -PK), z, R() < .5 ? Math.PI / 2 : -Math.PI / 2, pick(['sedan', 'sedan', 'hatch', 'suv', 'pickup', 'van'])); }

  // ================= outskirts: lake (side varies per seed), forest, hills, landmarks, sky =================
  const LR = 160, lk = { W: [XS[0] - 55 - LR, 0, 1, 1.5], E: [XS[4] + 55 + LR, 0, 1, 1.5], N: [0, ZS[0] - 55 - LR, 1.6, 1], S: [0, ZS[4] + 55 + LR, 1.6, 1] }[lakeSide];
  const inLake = (x, z, m = 1.12) => ((x - lk[0]) / (LR * lk[2] * m)) ** 2 + ((z - lk[1]) / (LR * lk[3] * m)) ** 2 < 1;
  const lake = new THREE.Mesh(new THREE.CircleGeometry(LR, 56), M(T.water || '#3fa8e8', { roughness: .12, metalness: .1 })); lake.rotation.x = -Math.PI / 2; lake.position.set(lk[0], .14, lk[1]); lake.scale.set(lk[2], lk[3], 1); root.add(lake);
  const beach = new THREE.Mesh(new THREE.CircleGeometry(LR + 14, 56), M('#efdca8', { roughness: 1 })); beach.rotation.x = -Math.PI / 2; beach.position.set(lk[0], .05, lk[1]); beach.scale.set(lk[2], lk[3], 1); root.add(beach);
  { const d = new THREE.Group(), sh = { W: [XS[0] - 58, 0, 0], E: [XS[4] + 58, 0, Math.PI], N: [0, ZS[0] - 58, -Math.PI / 2], S: [0, ZS[4] + 58, Math.PI / 2] }[lakeSide]; d.position.set(sh[0], 0, sh[1]); d.rotation.y = sh[2];
    box(d, 40, .6, 5, '#8a5a3a', -18, .9, 0, {}, .1); for (let k = 0; k < 8; k++) { box(d, .6, 2.6, .6, '#5a3a2a', -36 + k * 5, .3, -2.2, {}, .05); box(d, .6, 2.6, .6, '#5a3a2a', -36 + k * 5, .3, 2.2, {}, .05); } box(d, 8, 1.6, 3, '#e0a82e', -40, .6, 7, {}, .5); box(d, .2, 9, .2, '#ccc', -40, 5, 7, {}, .02); box(d, 4.4, 6, .15, '#ffffff', -38, 5.2, 7, {}, .05); root.add(d); }
  { const cx = (XS[0] + XS[4]) / 2, cz = (ZS[0] + ZS[4]) / 2, hw = (XS[4] - XS[0]) / 2 + 140, hd = (ZS[4] - ZS[0]) / 2 + 120; let n = 0, tries = 0;
    while (n < 1500 && tries++ < 12000) { const x = cx + (R() - .5) * (hw * 2 + 900), z = cz + (R() - .5) * (hd * 2 + 800); const dx = Math.max(0, Math.abs(x - cx) - hw), dz = Math.max(0, Math.abs(z - cz) - hd), d = Math.hypot(dx, dz); if (d < 6 || R() > Math.exp(-d / 230) || inLake(x, z)) continue; tree(x, z, .9 + R() * .9); n++; } }
  for (let i = 0; i < 14; i++) { const h = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), M(T.hills, { roughness: 1 })); const s = 90 + R() * 90, a = (i / 14) * Math.PI * 2 + R() * .2; h.scale.set(s * 1.8, s * .6, s); h.position.set(Math.cos(a) * 760, -s * .12, Math.sin(a) * 700); root.add(h); }
  { const sides = ['N', 'S', 'E', 'W'].filter((q) => q !== lakeSide), q = pick(sides), g = new THREE.Group(); const px = q === 'E' ? XMAX + 40 : q === 'W' ? XMIN - 40 : XS[1] + R() * (XS[3] - XS[1]), pz = q === 'N' ? ZMIN - 40 : q === 'S' ? ZMAX + 40 : ZS[1] + R() * (ZS[3] - ZS[1]); g.position.set(px, 0, pz);
    for (const [x, z] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) box(g, .7, 24, .7, '#7a5a3a', x * .8, 12, z * .8, {}, .1); put(g, new THREE.CylinderGeometry(7, 7, 10, 20), M('#c9b28a'), 0, 29, 0); put(g, new THREE.ConeGeometry(7.6, 5, 20), M('#7a3b1f'), 0, 36.5, 0); for (const rr of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const sg = new THREE.Mesh(new THREE.BoxGeometry(10, 3, .3), unique({ map: textTex(T.name.toUpperCase().split(' ')[0], '#c9b28a', '#3a2a1a', 256, 64, 'bold 40px Arial', false), color: '#fff' })); sg.position.set(Math.sin(rr) * 7.2, 29, Math.cos(rr) * 7.2); sg.rotation.y = rr; sg.castShadow = true; g.add(sg); } root.add(g); }
  { const west = lakeSide !== 'W', g = new THREE.Group(); g.position.set(west ? XS[0] - 38 : XS[4] + 38, 0, ZS[2]); g.rotation.y = west ? -Math.PI / 2 : Math.PI / 2; for (const s of [-1, 1]) box(g, 2, 16, 2, '#cfd6de', s * 11, 8, 0, {}, .3); box(g, 26, 4.5, 2.2, '#ffffff', 0, 16.2, 0, {}, .5); const wtx = textTex('WELCOME TO ' + T.name.toUpperCase(), '#1f6a46', '#fff6d6', 1024, 128, 'bold 62px Arial'), m = unique({ map: wtx, emissiveMap: wtx, color: '#fff', emissive: night ? '#fff' : '#000', emissiveIntensity: night ? .9 : 0 }); put(g, new THREE.BoxGeometry(22, 3.2, .3), m, 0, 16.2, 1.2); root.add(g); }
  if (night) { const pts = []; for (let i = 0; i < 700; i++) { const a = R() * Math.PI * 2, e = .1 + R() * 1.3; pts.push(Math.cos(a) * 900, 120 + Math.sin(e) * 600, -500 - R() * 400); } const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); const P = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffffff', size: 3, fog: false })); P.userData.keep = true; root.add(P); const moon = new THREE.Mesh(new THREE.SphereGeometry(30, 24, 16), new THREE.MeshBasicMaterial({ color: '#f4f1d8', fog: false })); moon.position.set(-260, 300, -700); moon.userData.keep = true; root.add(moon); }
  else for (let i = 0; i < 16; i++) { const c = new THREE.Group(); const n = 4 + Math.floor(R() * 3); for (let k = 0; k < n; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false, transparent: true, opacity: .95 })); const r = 12 + R() * 10; s.scale.set(r * 1.3, r * .75, r * .8); s.position.set(k * 18 - n * 9, (k % 2) * 4, 0); c.add(s); } c.position.set(-500 + i * 70 + R() * 40, 160 + R() * 70, -520 - R() * 120); c.userData.keep = true; c.traverse((o) => { o.userData.keep = true; }); root.add(c); }

  // ================= sky, lights, bake =================
  const sk = document.createElement('canvas'); sk.width = 4; sk.height = 256; const sg = sk.getContext('2d'); const gr = sg.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, T.sky[0]); gr.addColorStop(1, T.sky[1]); sg.fillStyle = gr; sg.fillRect(0, 0, 4, 256); const skyTex = new THREE.CanvasTexture(sk); skyTex.colorSpace = THREE.SRGBColorSpace;
  const sun = new THREE.DirectionalLight(T.sun[0], T.sun[1]); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0004; sun.shadow.normalBias = .08; sun.shadow.radius = 3; root.add(sun); root.add(sun.target);
  const fitSun = (cx, cz, rad) => { const d = new THREE.Vector3(...T.sunPos).normalize(); sun.target.position.set(cx, 0, cz); sun.position.set(cx + d.x * 300, d.y * 300, cz + d.z * 300); Object.assign(sun.shadow.camera, { left: -rad, right: rad, top: rad, bottom: -rad, near: 10, far: 700 }); sun.shadow.camera.updateProjectionMatrix(); sun.target.updateMatrixWorld(); };
  fitSun(0, 0, 150); root.add(new THREE.HemisphereLight(T.hemi[0], T.hemi[1], T.hemi[2]));
  root.updateMatrixWorld(true); for (const b of buildings) { b.box = new THREE.Box3().setFromObject(b.group); }
  const editable = opts.editable === true; bake(root, buildings, editable ? 'editable' : 'frozen');
  const byZone = (z) => blocks.find((b) => b.zone === z);
  const info = { lakeSide, mainZ: ZS[2], blocks, park: byZone('park'), civic: byZone('civic'), school: byZone('school'), hospital: byZone('hospital'), mall: byZone('mall'), church: byZone('church'), gas: byZone('gasres'), down: blocks.filter((b) => b.zone === 'down'), res: blocks.filter((b) => b.zone === 'res') };
  const makeCar = (kind, color) => { const g = carModel(kind, color); return vcMerge(g); };
  return { root, theme: T, background: skyTex, fog: new THREE.Fog(T.fog, T.fogN * 2.4, T.fogF * 3), sun, fitSun, ROAD, WALK, xs: XS, zs: ZS, ext: [XMIN, XMAX, ZMIN, ZMAX], sig: { xs: sigXs, zs: sigZs }, blocks, buildings, info, lights, obst, ferris: root.userData.ferris, makeCar, makeTree: (x, z, s = 1, type) => tree(x, z, s, type, true), makeBush: bush, editable, seed };
}

// ---------- baking ----------
function collect(node, out, skip) { if (node.userData.keep || (skip && skip(node))) return; if (node.isMesh) out.push(node); for (const c of node.children) collect(c, out, skip); return out; }
function mergeInto(list, parent, localTo) {
  const inv = localTo ? localTo.matrixWorld.clone().invert() : null, groups = new Map();
  for (const m of list) {
    const g = m.geometry.clone(); g.applyMatrix4(inv ? inv.clone().multiply(m.matrixWorld) : m.matrixWorld);
    for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const id = m.material.uuid; if (!groups.has(id)) groups.set(id, { mat: m.material, geos: [], cast: false }); const gp = groups.get(id); gp.geos.push(g); gp.cast ||= m.castShadow; m.parent.remove(m);
  }
  for (const gp of groups.values()) {
    const idx = gp.geos.filter((g) => g.index).length; if (idx && idx !== gp.geos.length) gp.geos = gp.geos.map((g) => (g.index ? g.toNonIndexed() : g));
    const chunks = []; let cur = [], vc = 0; for (const g of gp.geos) { cur.push(g); vc += g.attributes.position.count; if (vc > 2.5e6) { chunks.push(cur); cur = []; vc = 0; } } if (cur.length) chunks.push(cur);
    for (const ch of chunks) { const merged = mergeGeometries(ch, false); if (!merged) continue; const mesh = new THREE.Mesh(merged, gp.mat); mesh.castShadow = gp.cast; mesh.receiveShadow = true; mesh.frustumCulled = false; parent.add(mesh); }
  }
}
// frozen: everything merged by material (fewest draw calls). editable: every building stays its own group (merged internally) so it can be moved, hidden, rotated or swapped.
export function bake(root, buildings = [], mode = 'frozen') {
  root.updateMatrixWorld(true);
  if (mode === 'editable') { for (const b of buildings) { const l = collect(b.group, []); mergeInto(l, b.group, b.group); } const isB = (n) => n.userData.building; mergeInto(collect(root, [], isB), root, null); }
  else { mergeInto(collect(root, []), root, null); for (const b of buildings) { b.frozen = true; root.remove(b.group); b.group = null; } }
}
// merge a small model into one (or two) draw calls using vertex colours; used for the many moving cars
export function vcMerge(group) {
  group.updateMatrixWorld(true); const inv = group.matrixWorld.clone().invert(), op = [], em = [];
  group.traverse((o) => { if (!o.isMesh) return; const m = o.material; let g = o.geometry.clone(); g.applyMatrix4(inv.clone().multiply(o.matrixWorld)); for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n); if (g.index) g = g.toNonIndexed(); const c = m.color || new THREE.Color('#888'), n = g.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); (m.emissiveIntensity > .5 ? em : op).push(g); });
  const out = new THREE.Group(); const mk = (arr, mat) => { if (!arr.length) return; const mesh = new THREE.Mesh(mergeGeometries(arr, false), mat); mesh.castShadow = true; mesh.receiveShadow = true; out.add(mesh); };
  mk(op, VC_MAT); mk(em, VC_EMIT); return out;
}
const VC_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5 }), VC_EMIT = new THREE.MeshBasicMaterial({ vertexColors: true });
