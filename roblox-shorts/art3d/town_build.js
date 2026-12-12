// Detailed building constructors. Local frame: origin at the centre of the FRONT face on the ground, building extends toward -z, front faces +z.
import * as THREE from 'three';
import { M, RB, put, box, uvBox, wallMat, roofMat, textTex, stripeTex, unique, shade } from './town_kit.js';

export function makeBuildings(C) {
  const { T, R, pick, night } = C, FLOOR = 7;
  const trimM = M(T.trim, { roughness: .7 }), darkM = M('#2b2f3a', { roughness: .6 }), woodM = M('#8a5a3a');
  const glassDay = M(T.glass, { roughness: .2, emissive: T.glass, emissiveIntensity: T.windows });
  const litM = ['#ffd98a', '#ffc46b', '#fff0b8', '#bfe0ff'].map((c) => M(c, { emissive: c, emissiveIntensity: 1.5, roughness: .4 }));
  const unlit = M('#26335a', { roughness: .2 });
  const glassM = () => (night ? (R() < .68 ? pick(litM) : unlit) : glassDay);
  const wallKind = () => pick(T.walls);
  const flowerCols = T.flowers;
  const roofColor = () => pick(T.roof);

  // ---------- small parts ----------
  function win(g, x, y, o = {}) {
    const w = o.w || 2.9, h = o.h || 3.6;
    box(g, w + .8, h + .8, .3, trimM, x, y, .02, {}, .08); box(g, w, h, .34, o.glass || glassM(), x, y, .06, {}, .05);
    box(g, .18, h, .4, trimM, x, y, .1, {}, .02); box(g, w, .18, .4, trimM, x, y, .1, {}, .02);
    box(g, w + 1.3, .35, .8, trimM, x, y - h / 2 - .55, .3, {}, .08); box(g, w + 1.1, .3, .5, trimM, x, y + h / 2 + .55, .15, {}, .06);
    if (o.shutters) for (const s of [-1, 1]) { box(g, .95, h + .3, .22, o.shutters, x + s * (w / 2 + 1), y, .08, {}, .05); for (let k = -1; k <= 1; k++) box(g, .75, .1, .1, shade(o.shutters, .75), x + s * (w / 2 + 1), y + k * .9, .2, {}, .02); }
    if (o.flowers) { box(g, w + .5, .7, .8, '#6b4a33', x, y - h / 2 - 1.2, .55, {}, .1); for (let i = 0; i < 6; i++) put(g, new THREE.SphereGeometry(.3, 6, 5), M(pick(flowerCols)), x - w / 2 + .3 + i * (w / 5.2), y - h / 2 - .65, .62); }
    if (o.curtain) { box(g, .9, h - .3, .1, o.curtain, x - w / 2 + .7, y, .27, {}, .03); box(g, .9, h - .3, .1, o.curtain, x + w / 2 - .7, y, .27, {}, .03); }
  }
  function windowRow(g, w, floor, o = {}) {
    const n = Math.max(2, Math.floor((w - 2) / (o.pitch || 6))), gap = w / n, y = floor * FLOOR + (o.y || 4.3);
    for (let i = 0; i < n; i++) { const x = -w / 2 + gap / 2 + i * gap; if (o.skip && o.skip(x)) continue; win(g, x, y, Object.assign({}, o, { curtain: R() < .5 ? pick(['#f2e6d0', '#e8b4b8', '#b8d4e8', '#d9c9f0']) : null, glass: o.arch ? undefined : undefined })); }
  }
  function door(g, x, color, o = {}) {
    const h = o.h || 5.4, w = o.w || 2.8;
    if (g.userData.doorX === undefined) g.userData.doorX = x; // read by town_sim.js so pedestrians can walk in
    box(g, w + 1, h + .8, .45, trimM, x, (h + .8) / 2, .05, {}, .08); box(g, w, h, .5, color, x, h / 2, .12, {}, .08);
    for (const sx of [-1, 1]) for (const sy of [.3, .72]) box(g, w * .36, h * .28, .12, shade(color, .8), x + sx * w * .22, h * sy, .4, {}, .04);
    put(g, new THREE.SphereGeometry(.2, 8, 8), M('#f2d35b', { metalness: .6, roughness: .3 }), x + w * .36, h * .5, .5);
    box(g, w + 2.4, .5, 2.2, '#cfcfcf', x, .25, 1.2, {}, .12); box(g, w + 1.2, .4, 1.2, '#bdbdbd', x, .55, 1.8 * .8, {}, .1);
    box(g, w, .12, 1.1, '#6f4f33', x, .72, 1.4, {}, .03);
    for (const s of [-1, 1]) { box(g, .5, .9, .4, darkM, x + s * (w / 2 + 1.5), h * .72, .2, {}, .08); put(g, new THREE.SphereGeometry(.34, 8, 8), M('#ffe9a8', { emissive: '#ffd36b', emissiveIntensity: night ? 2 : .25 }), x + s * (w / 2 + 1.5), h * .72 + .55, .4); }
    box(g, .9, .55, .1, '#ffffff', x, h + 1.4, .35, {}, .04);
    if (o.transom) box(g, w, 1.1, .4, glassM(), x, h + .8, .1, {}, .05);
  }
  function cornice(g, w, y, d = .8) { box(g, w + .8, .65, d, trimM, 0, y, d / 2 - .1, {}, .1); box(g, w + .5, .3, d + .3, trimM, 0, y - .5, d / 2, {}, .08); }
  function quoins(g, w, h) { for (const s of [-1, 1]) { box(g, 1.1, h, .55, trimM, s * (w / 2 - .45), h / 2, .1, {}, .08); } }
  function drainpipe(g, x, h) { put(g, new THREE.CylinderGeometry(.18, .18, h, 8), M('#7f8794', { metalness: .4 }), x, h / 2, .35); }
  function rooftop(g, w, d, y) {
    const n = 1 + Math.floor(R() * 3);
    for (let i = 0; i < n; i++) { const x = (R() - .5) * (w - 6), z = -d * (.25 + R() * .5); const t = R();
      if (t < .4) { box(g, 3, 1.8, 2.2, '#9aa3ad', x, y + 1.7, z, {}, .15); put(g, new THREE.CylinderGeometry(.7, .7, .3, 12), M('#6b727c'), x - .4, y + 2.75, z + .3); }
      else if (t < .7) { put(g, new THREE.CylinderGeometry(1.4, 1.4, 3, 12), M('#8a6a4a'), x, y + 3.2, z); put(g, new THREE.ConeGeometry(1.6, 1, 12), M('#5a4a3a'), x, y + 5.2, z); for (const s of [-1, 1]) put(g, new THREE.CylinderGeometry(.1, .1, 2, 6), darkM, x + s, y + 1, z + s); }
      else { put(g, new THREE.CylinderGeometry(.08, .08, 4, 6), darkM, x, y + 2.5, z); for (let k = 0; k < 3; k++) box(g, 2.4 - k * .5, .1, .1, darkM, x, y + 3 + k * .5, z, {}, .02); } }
  }
  function sign(g, text, bg, fg, w, y, z = .55, h = null) {
    const hh = h || w / 4, tex = textTex(text, bg, fg, 512, Math.round(512 * hh / w) + 8, `bold ${Math.round(46 * Math.max(.7, Math.min(1.2, hh / (w / 4))))}px Arial`);
    const m = unique({ map: tex, color: '#ffffff', roughness: .6, emissive: night ? '#ffffff' : '#000000', emissiveMap: night ? tex : null, emissiveIntensity: night ? .9 : 0 });
    const s = put(g, RB(w, hh, .5, .1), m, 0, y, z); return s;
  }
  function awning(g, w, y, c1, c2, x = 0) { const a = put(g, new THREE.BoxGeometry(w, .4, 3.4), unique({ map: stripeTex(c1, c2, Math.max(4, Math.round(w / 2.2))), color: '#fff', roughness: .9 }), x, y, 1.7); a.rotation.x = .3; box(g, w, .8, .15, c1, x, y - 1.4, 3.15, {}, .03); }
  function gableFront(g, w, d, y, rh, color) {   // ridge runs front-to-back; triangle visible on the facade
    const s = new THREE.Shape(); s.moveTo(-w / 2 - .8, 0); s.lineTo(w / 2 + .8, 0); s.lineTo(0, rh); s.closePath();
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: d + 1.6, bevelEnabled: false }), roofMat(color)); m.position.set(0, y, -d); m.castShadow = m.receiveShadow = true; g.add(m);
    box(g, 2.2, 2.2, .3, trimM, 0, y + rh * .32, .25, {}, .1); box(g, 1.6, 1.6, .34, glassM(), 0, y + rh * .32, .3, {}, .1);
    for (const s2 of [-1, 1]) { const b = box(g, .4, .4, d + 1.6, trimM, s2 * (w / 2 + .4), y + .1, -d / 2, {}, .05); b.rotation.z = -s2 * Math.atan2(rh, w / 2) * 0; }
  }
  function gableAcross(g, w, d, y, rh, color) {  // ridge runs along the street; slope faces the street, with dormers
    const s = new THREE.Shape(); s.moveTo(-.8, 0); s.lineTo(d + .8, 0); s.lineTo(d / 2, rh); s.closePath();
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: w + 1.6, bevelEnabled: false }), roofMat(color)); m.rotation.y = Math.PI / 2; m.position.set(-(w + 1.6) / 2, y, 0); m.castShadow = m.receiveShadow = true; g.add(m);
    const nd = w > 17 ? 2 : 1; for (let i = 0; i < nd; i++) { const x = (nd === 1 ? 0 : (i ? 1 : -1) * w / 4), t = .42, z = .8 - t * (.8 + d / 2), yy = y + t * rh;
      box(g, 3.4, 3.4, 2.6, shade(T.bld[0], 1), x, yy + 1.2, z - .8, {}, .1); box(g, 2.2, 2.2, .3, glassM(), x, yy + 1.2, z + .55, {}, .05); const rr = new THREE.Mesh(new THREE.ConeGeometry(2.7, 1.8, 4), roofMat(color)); rr.rotation.y = Math.PI / 4; rr.scale.set(1.05, 1, .95); rr.position.set(x, yy + 3.9, z - .8); rr.castShadow = true; g.add(rr); }
  }
  function hipRoof(g, w, d, y, rh, color) { const m = new THREE.Mesh(new THREE.ConeGeometry(.7071, 1, 4), M(color, { roughness: .8 })); m.rotation.y = Math.PI / 4; m.scale.set(w + 2, rh, d + 2); m.position.set(0, y + rh / 2, -d / 2); m.castShadow = true; g.add(m); }
  function chimney(g, x, y, z) { box(g, 1.8, 5, 1.8, '#a85a45', x, y + 2.5, z, {}, .1); box(g, 2.3, .5, 2.3, '#8a8f98', x, y + 5.2, z, {}, .1); }
  function flatRoof(g, w, d, y, color = T.trim) { box(g, w + .8, 1.2, d + .8, color, 0, y + .6, -d / 2, {}, .15); box(g, w - .6, .3, d - .6, '#7a8089', 0, y + 1.25, -d / 2, {}, .05); rooftop(g, w, d, y + 1.2); }
  function sideWindows(g, w, d, floors) {
    if (d < 14) return; for (const side of [-1, 1]) for (let f = 0; f < floors; f++) for (const k of [.28, .55, .82]) { if (f === 0 && k === .28 && false) continue; const sub = new THREE.Group(); sub.position.set(side * w / 2, 0, -d * k + 1.2); sub.rotation.y = side * Math.PI / 2; win(sub, 0, f * FLOOR + 4.3, { w: 2.6, h: 3.4 }); g.add(sub); }
  }
  const body = (g, w, h, d, color, kind) => { sideWindows(g, w, d, Math.max(1, Math.round(h / FLOOR))); return uvBox(g, w, h, d, wallMat(kind || wallKind(), color), 0, h / 2, -d / 2, .35, 10); };

  // ---------- residential ----------
  function house(w, d, floors = 2, o = {}) {
    const g = new THREE.Group(), c = pick(T.bld), h = floors * FLOOR, kind = wallKind(), shut = pick(T.door); body(g, w, h, d, c, kind);
    quoins(g, w, h); const dx = o.doorX ?? 0;
    for (let f = 0; f < floors; f++) windowRow(g, w, f, { skip: f === 0 ? (x) => Math.abs(x - dx) < 4 : null, shutters: R() < .5 ? shut : null, flowers: f === 1 && R() < .5 });
    door(g, dx, pick(T.door), { transom: R() < .5 }); cornice(g, w, FLOOR - .2); drainpipe(g, w / 2 - .5, h);
    if (R() < .55) { gableFront(g, w, d, h, 5 + R() * 2.5, roofColor()); chimney(g, w / 2 - 2.5, h + 2.5, -d * .55); } else { gableAcross(g, w, d, h, 4.6 + R() * 1.6, roofColor()); chimney(g, -w / 2 + 3, h + 2, -d * .55); }
    if (R() < .6) { for (const s of [-1, 1]) box(g, 1.2, 6, 1.2, trimM, dx + s * 3.3, 3, 3, {}, .15); box(g, 8.6, .9, 4, T.trim, dx, 6.3, 2, {}, .15); box(g, 9, .4, 4.4, M('#7a5a4a'), dx, 6.9, 2, {}, .1); for (let k = 0; k < 5; k++) for (const s of [-1, 1]) box(g, .22, 1.6, .22, trimM, dx + s * (3.3 - k * .55) * 1.0 - (s > 0 ? 0 : 0), 1.2, 3.8, {}, .02); }
    if (o.garage) { const gx = o.garage * (w / 2 + 5), gw = 9, gd = 12; uvBox(g, gw, 8, gd, wallMat(kind, c), gx, 4, -gd / 2, .3, 10); const gm = new THREE.Mesh(new THREE.ConeGeometry(.7071, 1, 4), roofMat(roofColor())); box(g, gw + 1, .7, gd + 1, '#5a5f6a', gx, 8.3, -gd / 2, {}, .1); box(g, 7, 6, .3, '#e9e9e9', gx, 3.2, .1, {}, .06); for (let k = 0; k < 4; k++) box(g, 6.6, .12, .2, '#c9c9c9', gx, 1.2 + k * 1.3, .3, {}, .02); }
    return g;
  }
  function apartment(w, d, floors = 5) {
    const g = new THREE.Group(), c = pick(T.bld), h = floors * FLOOR, kind = wallKind(); body(g, w, h, d, c, kind); quoins(g, w, h);
    for (let f = 1; f < floors; f++) { windowRow(g, w, f, { pitch: 5.5 }); const n = Math.max(2, Math.floor((w - 2) / 5.5)), gap = w / n; for (let i = 0; i < n; i += 2) { const x = -w / 2 + gap / 2 + i * gap; box(g, 4, .4, 2.2, '#cfcfcf', x, f * FLOOR + 1.9, 1.1, {}, .06); box(g, 4, 1.4, .15, '#8a929c', x, f * FLOOR + 2.7, 2.1, {}, .03); if (R() < .5) box(g, 1.6, 1.2, 1, '#aab', x + 1, f * FLOOR + 2.4, .9, {}, .1); } }
    windowRow(g, w, 0, { pitch: 5.5, skip: (x) => Math.abs(x) < 4 }); door(g, 0, pick(T.door), { w: 3.6, transom: true }); awning(g, 8, 6.7, '#2f4f9a', '#ffffff'); for (let f = 1; f < floors; f++) cornice(g, w, f * FLOOR - .2);
    flatRoof(g, w, d, h); return g;
  }
  // ---------- commercial ----------
  const GOODS = {
    BAKERY: (g, x, w) => { for (let i = 0; i < 6; i++) { const b = put(g, new THREE.SphereGeometry(.6, 8, 6), M(pick(['#c98a4a', '#e0b070', '#8a5a2a'])), x - w / 2 + 1.5 + i * (w - 3) / 5, 2.2 + (i % 2) * 1.5, .5); b.scale.set(1.4, .7, 1); } },
    BOOKS: (g, x, w) => { for (let i = 0; i < 12; i++) box(g, .5, 1.4 + R() * .6, 1, pick(['#d94f4f', '#3f6ad9', '#2f9a5a', '#e0a82e', '#8a5bd9']), x - w / 2 + 1.2 + i * (w - 2.4) / 11, 1.9, .5, {}, .05); },
    PIZZA: (g, x, w) => { for (let i = 0; i < 4; i++) { const p = put(g, new THREE.CylinderGeometry(.9, .9, .15, 14), M(i % 2 ? '#e8a23a' : '#d94f4f'), x - w / 2 + 2 + i * (w - 4) / 3, 2.4, .6); p.rotation.x = Math.PI / 2 - .4; } },
    TOYS: (g, x, w) => { for (let i = 0; i < 8; i++) box(g, .9, .9, .9, pick(['#ff4f4f', '#4fa3ff', '#ffd23f', '#6bd96b', '#c58bff']), x - w / 2 + 1.5 + i * (w - 3) / 7, 1.3 + (i % 3) * .9, .5, {}, .1); },
    MARKET: (g, x, w) => { for (let i = 0; i < 9; i++) put(g, new THREE.SphereGeometry(.5, 8, 6), M(pick(['#e0572d', '#6bc24a', '#f2c230'])), x - w / 2 + 1.4 + i * (w - 2.8) / 8, 1.6 + (i % 2) * .9, .5); },
    ARCADE: (g, x, w) => { for (let i = 0; i < 4; i++) { box(g, 1.8, 3.6, 1.2, '#222a44', x - w / 2 + 2.4 + i * (w - 4.8) / 3, 2, .6, {}, .1); box(g, 1.3, 1, .15, pick(['#35e0ff', '#ff4fa3', '#ffd23f']), x - w / 2 + 2.4 + i * (w - 4.8) / 3, 3, 1.25, { emissive: '#ffffff', emissiveIntensity: .6 }, .03); } },
    FLOWERS: (g, x, w) => { for (let i = 0; i < 7; i++) { put(g, new THREE.CylinderGeometry(.5, .4, .9, 8), M('#8a6a4a'), x - w / 2 + 1.5 + i * (w - 3) / 6, .9, 3.4); for (let k = 0; k < 5; k++) put(g, new THREE.SphereGeometry(.3, 6, 5), M(pick(flowerCols)), x - w / 2 + 1.2 + i * (w - 3) / 6 + k * .2, 1.6 + (k % 2) * .3, 3.4 + (k % 3 - 1) * .2); } },
    PETS: (g, x, w) => { box(g, 3.4, 2, 1.2, '#7ad6f0', x, 2.2, .55, { transparent: true, opacity: .6 }, .1); for (let i = 0; i < 5; i++) put(g, new THREE.SphereGeometry(.25, 6, 5), M('#ff9a3d'), x - 1.2 + i * .6, 2.2 + (i % 2) * .5, .55); },
  };
  function shop(w, d, floors, name, bg, fg, o = {}) {
    const g = new THREE.Group(), c = o.color || pick(T.bld), h = floors * FLOOR, kind = o.kind || wallKind(); body(g, w, h, d, c, kind); quoins(g, w, h);
    const sw = w - 2, dx = w / 2 - 3.2, sx = -1.6;
    box(g, sw - 5, 5.2, .5, M('#8fd0ee', { transparent: true, opacity: .45, roughness: .1 }), sx - .5, 3.3, .95, {}, .08); box(g, sw - 4.4, .5, .7, trimM, sx - .5, .9, .8, {}, .1); box(g, sw - 4.4, .5, .7, trimM, sx - .5, 6, .8, {}, .1);
    box(g, .35, 5.2, .6, trimM, sx - .5 + (sw - 5) / 2, 3.3, 1, {}, .03); box(g, .35, 5.2, .6, trimM, sx - .5 - (sw - 5) / 2, 3.3, 1, {}, .03); for (let k = 1; k < 4; k++) box(g, .25, 5.2, .5, trimM, sx - .5 - (sw - 5) / 2 + k * (sw - 5) / 4, 3.3, 1, {}, .03);
    if (GOODS[name]) GOODS[name](g, sx - .5, sw - 5); door(g, dx, pick(T.door), { w: 3, transom: true });
    awning(g, sw - 3, 6.9, bg, fg, sx - .5); sign(g, name, bg, fg, Math.min(w - 4, 13), FLOOR + 2.1);
    for (let f = 1; f < floors; f++) { windowRow(g, w, f, { flowers: f === 1 && R() < .5, shutters: R() < .3 ? pick(T.door) : null }); cornice(g, w, f * FLOOR - .2); }
    drainpipe(g, -w / 2 + .4, h); flatRoof(g, w, d, h);
    if (R() < .5) { const bx = new THREE.Group(); bx.position.set(w / 2 + .3, 0, 3.8); box(bx, .3, 2.4, 1.2, '#2f4f9a', 0, 2, 0, {}, .05); g.add(bx); } // newspaper box
    box(g, 2, 1.7, .2, '#fffbe6', -w / 2 + 3, 1.2, 4.5, {}, .04).rotation.y = .0;  // A-frame board
    return g;
  }
  function cafe(w, d) {
    const g = shop(w, d, 2, 'CAFE', '#7a4a2f', '#fff1d6');
    for (let i = 0; i < 3; i++) { const x = -w / 2 + 4 + i * (w - 6) / 2.4, t = new THREE.Group(); t.position.set(x, 0, 3.9); put(t, new THREE.CylinderGeometry(1.2, 1.2, .25, 20), M('#f4f4f4'), 0, 2.6, 0); put(t, new THREE.CylinderGeometry(.18, .18, 2.5, 8), darkM, 0, 1.3, 0);
      for (const s of [-1, 1]) { box(t, 1.4, .3, 1.4, T.door[0], s * 2.1, 1.6, 0, {}, .1); box(t, .3, 1.6, 1.4, T.door[0], s * 2.7, 2.4, 0, {}, .08); }
      put(t, new THREE.CylinderGeometry(.08, .08, 6, 8), M('#ccc'), 0, 3, 0); put(t, new THREE.ConeGeometry(2.2, 1.2, 12), M(pick(['#ff6b6b', '#ffd23f', '#4ecdc4'])), 0, 6.3, 0); g.add(t); }
    for (const s of [-1, 1]) { put(g, new THREE.CylinderGeometry(.7, .6, 1, 10), M('#8a8f98'), s * (w / 2 - 2), 1, 3.6); } return g;
  }
  function bank(w, d) { const g = new THREE.Group(), h = FLOOR * 2.4; body(g, w, h, d, '#e6dfcf', 'stucco'); quoins(g, w, h);
    for (let i = -2; i <= 2; i++) put(g, new THREE.CylinderGeometry(.85, .95, 12, 16), M('#fff'), i * 3.2, 6.4, 3.4); box(g, 17, 1.4, 6.6, '#fff', 0, 12.9, 3.2, {}, .15); box(g, 20, .7, 8, '#cfcfcf', 0, .35, 3.6, {}, .1);
    const s = new THREE.Shape(); s.moveTo(-8.8, 0); s.lineTo(8.8, 0); s.lineTo(0, 3.2); s.closePath(); const p = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 6.6, bevelEnabled: false }), M('#e9e3d3')); p.position.set(0, 13.6, -.1); p.castShadow = true; g.add(p);
    door(g, 0, '#3a2a1a', { w: 3.6, h: 7 }); sign(g, 'BANK', '#1d3a2a', '#f2d35b', 7, 15.6, 3.4, 1.8); windowRow(g, w, 1, { skip: () => false }); windowRow(g, w, 0, { skip: (x) => Math.abs(x) < 5 });
    flatRoof(g, w, d, h); return g; }
  function cinema(w, d) { const g = new THREE.Group(), h = FLOOR * 2.2; body(g, w, h, d, '#3a2f5a', 'stucco'); quoins(g, w, h);
    box(g, w - 2, 2.6, 5, '#d94f4f', 0, 8.4, 2.6, {}, .2); for (let i = 0; i < 18; i++) put(g, new THREE.SphereGeometry(.25, 6, 5), M('#fff3b0', { emissive: '#ffe08a', emissiveIntensity: night ? 3 : .5 }), -w / 2 + 2 + i * (w - 4) / 17, 7.3, 5.2);
    sign(g, 'CINEMA', '#1d1d2a', '#ffd23f', 12, 10.9, 2.8, 3); for (let i = -1; i <= 1; i += 2) { box(g, 4, 5.4, .3, pick(['#35a0e0', '#e04f8a', '#e0a82e']), i * 6.5, 3.4, .25, {}, .05); }
    door(g, 0, '#1d1d2a', { w: 3.4, h: 5.8 }); flatRoof(g, w, d, h, '#2a2040'); return g; }
  function hotel(w, d) { const g = new THREE.Group(), floors = 6, h = FLOOR * floors, c = pick(T.bld); body(g, w, h, d, c, 'brick'); quoins(g, w, h);
    for (let f = 1; f < floors; f++) { windowRow(g, w, f, { pitch: 5.2 }); cornice(g, w, f * FLOOR - .2); } windowRow(g, w, 0, { pitch: 5.2, skip: (x) => Math.abs(x) < 5 });
    box(g, 12, .6, 6, '#7a1f2f', 0, 7, 3, {}, .1); for (const s of [-1, 1]) box(g, .5, 7, .5, '#caa24a', s * 5.5, 3.5, 5.6, { metalness: .6 }, .1); door(g, 0, '#3a2a1a', { w: 3.6, h: 6, transom: true });
    sign(g, 'HOTEL', '#7a1f2f', '#f2d35b', 9, h + 3, .6, 2.6); box(g, 2.2, 8, .6, '#7a1f2f', w / 2 - 1.5, h - 5, 1.2, {}, .1); flatRoof(g, w, d, h); return g; }
  function supermarket(w, d) { const g = new THREE.Group(), h = 12; body(g, w, h, d, '#f2f2ea', 'stucco'); box(g, w, 4, .6, '#2f9a5a', 0, 10.2, .4, {}, .1);
    sign(g, 'SUPERMARKET', '#2f9a5a', '#ffffff', 22, 11.5, .9, 4.4); box(g, w - 12, 6.5, .5, M('#8fd0ee', { transparent: true, opacity: .45 }), -2, 3.4, .5, {}, .06);
    for (let i = 0; i < 2; i++) box(g, 3.2, 5.4, .4, glassM(), 4 + i * 3.4 - 6, 2.8, .7, {}, .05); box(g, w + .8, 1, d + .8, '#9aa0a8', 0, h + .5, -d / 2, {}, .1); rooftop(g, w, d, h + 1); return g; }
  function restaurant(w, d) { const g = shop(w, d, 2, 'DINER', '#d94f4f', '#fff6d6'); for (let i = 0; i < 4; i++) box(g, .9, .9, .9, M('#fff'), -w / 2 + 3 + i * 3.4, 1.4, 4.6, {}, .1); return g; }
  function gas(w, d) { const g = new THREE.Group(); box(g, 10, 6, 8, '#f2f2f2', -w / 2 + 6, 3, -5, {}, .2); box(g, 6, 3.5, .4, M('#8fd0ee', { transparent: true, opacity: .5 }), -w / 2 + 6, 3.2, -.9, {}, .05);
    for (const x of [-4, 6]) box(g, .8, 9, .8, '#e0e0e0', x, 4.5, 8, {}, .1); box(g, 20, 1.6, 12, '#d94f4f', 1, 9.6, 8, {}, .15); box(g, 20.4, .5, 12.4, '#fff', 1, 8.7, 8, {}, .1);
    for (const x of [-1, 3]) { box(g, 1.2, 3.4, 1.2, '#d94f4f', x, 1.7, 8, {}, .15); box(g, 1.3, .9, 1.3, '#222', x, 2.8, 8, {}, .1); }
    sign(g, 'GAS', '#d94f4f', '#fff', 5, 13, 8, 2); put(g, new THREE.CylinderGeometry(.3, .3, 8, 8), darkM, w / 2 - 3, 4, 3); return g; }
  // ---------- civic ----------
  function school(w, d) { const g = new THREE.Group(), h = FLOOR * 2; body(g, w, h, d, '#d9b48a', 'brick'); quoins(g, w, h);
    windowRow(g, w, 0, { skip: (x) => Math.abs(x) < 6 }); windowRow(g, w, 1, {}); for (let f = 1; f < 2; f++) cornice(g, w, f * FLOOR - .2);
    door(g, 0, '#b2453e', { w: 4.4, h: 6, transom: true }); for (let i = 0; i < 4; i++) box(g, 14 - i * 1.4, .55, 3 - i * .5, '#cfcfcf', 0, .3 + i * .55, 1.8 + 1.4 - i * .45, {}, .08);
    const tw = new THREE.Group(); tw.position.set(0, h, -d * .45); box(tw, 9, 10, 9, '#d9b48a', 0, 5, 0, {}, .3); const ck = put(tw, new THREE.CylinderGeometry(2.7, 2.7, .5, 32), M('#fff'), 0, 6.5, 4.6); ck.rotation.x = Math.PI / 2;
    box(tw, .25, 2, .2, '#222', 0, 6.9, 4.95, {}, .05); box(tw, 1.5, .25, .2, '#222', .5, 6.5, 4.95, {}, .05); const rf = new THREE.Mesh(new THREE.ConeGeometry(7, 6, 4), roofMat(roofColor())); rf.rotation.y = Math.PI / 4; rf.position.set(0, 13, 0); rf.castShadow = true; tw.add(rf); g.add(tw);
    sign(g, 'TOWN SCHOOL', '#2f4f9a', '#ffffff', 14, h - 2.5, 3.1, 3); flatRoof(g, w, d, h, '#e8e4dc'); put(g, new THREE.CylinderGeometry(.14, .14, 14, 8), M('#bbb'), w / 2 + 3, 7, 7); box(g, 4, 2.4, .12, '#d94f4f', w / 2 + 5, 12.6, 7, {}, .03);
    for (let i = 0; i < 3; i++) { box(g, 1.6, .15, .6, '#aaa', -w / 2 + 4 + i * 2.6, 1.1, 1.7, {}, .02); for (let k = 0; k < 4; k++) put(g, new THREE.TorusGeometry(.6, .06, 6, 12), M('#666'), -w / 2 + 4 + i * 2.6, 1.5, 1.7 + k * 0).rotation.y = Math.PI / 2; }
    return g; }
  function townhall(w, d) { const g = new THREE.Group(), h = FLOOR * 2.3; body(g, w, h, d, '#efe7d6', 'stucco'); quoins(g, w, h); windowRow(g, w, 0, { skip: (x) => Math.abs(x) < 8 }); windowRow(g, w, 1, { skip: (x) => Math.abs(x) < 8 });
    for (let i = -3; i <= 3; i++) put(g, new THREE.CylinderGeometry(.9, 1, 12.5, 16), M('#fff'), i * 2.6, 6.8, 4.2); box(g, 21, 1.5, 7, '#fff', 0, 13.3, 3.8, {}, .15); box(g, 22, .6, 9, '#cfcfcf', 0, .3, 4.4, {}, .1); for (let k = 0; k < 4; k++) box(g, 20 - k, .5, 2 + k * 0, '#d6d6d6', 0, .8 + k * .45, 6.2 - k * .5, {}, .06);
    const s = new THREE.Shape(); s.moveTo(-10.5, 0); s.lineTo(10.5, 0); s.lineTo(0, 3.6); s.closePath(); const p = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 7, bevelEnabled: false }), M('#efe7d6')); p.position.set(0, 14, -.4); p.castShadow = true; g.add(p);
    door(g, 0, '#3a2a1a', { w: 4, h: 7 }); const tw = new THREE.Group(); tw.position.set(0, h, -d * .4); box(tw, 10, 12, 10, '#efe7d6', 0, 6, 0, {}, .3); const ck = put(tw, new THREE.CylinderGeometry(3, 3, .5, 32), M('#fff'), 0, 8, 5.2); ck.rotation.x = Math.PI / 2; box(tw, .3, 2.4, .2, '#222', 0, 8.4, 5.55, {}, .05); box(tw, 1.8, .3, .2, '#222', .6, 8, 5.55, {}, .05);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(7.2, 11, 4), M('#3f6a8a')); sp.rotation.y = Math.PI / 4; sp.position.y = 17.5; sp.castShadow = true; tw.add(sp); put(tw, new THREE.CylinderGeometry(.1, .1, 4, 6), M('#ccc'), 0, 25, 0); box(tw, 2.4, 1.5, .1, '#d94f4f', 1.3, 26, 0, {}, .02); g.add(tw);
    sign(g, 'TOWN HALL', '#1d3a2a', '#f2d35b', 12, 15, 3.2, 2.6); flatRoof(g, w, d, h, '#d9d1be'); return g; }
  function library(w, d) { const g = new THREE.Group(), h = FLOOR * 2; body(g, w, h, d, '#e0d4c0', 'brick'); quoins(g, w, h); for (let i = -2; i <= 2; i++) put(g, new THREE.CylinderGeometry(.7, .8, 9, 14), M('#fff'), i * 3, 5, 3.2); box(g, 15, 1.2, 5.6, '#fff', 0, 9.9, 3, {}, .12);
    windowRow(g, w, 1, { skip: (x) => Math.abs(x) < 7 }); windowRow(g, w, 0, { skip: (x) => Math.abs(x) < 7, h: 4.4 }); door(g, 0, '#6f3a2a', { w: 3.6, h: 6 }); sign(g, 'LIBRARY', '#3a2a1a', '#f6ead6', 10, 12.4, .6, 2.4); box(g, 2.6, 1.8, .4, '#d94f4f', -4, 14.6, .4, {}, .05); flatRoof(g, w, d, h, '#d6c9b2'); return g; }
  function police(w, d) { const g = new THREE.Group(), h = FLOOR * 2; body(g, w, h, d, '#4a5f8a', 'brick'); quoins(g, w, h); windowRow(g, w, 1, {}); windowRow(g, w, 0, { skip: (x) => Math.abs(x) < 5 });
    door(g, 0, '#1d2a4a', { w: 3.6, h: 6, transom: true }); box(g, 12, .8, 4, '#fff', 0, 7.6, 2, {}, .1); sign(g, 'POLICE', '#1d2a4a', '#ffffff', 9, 10.2, .7, 2.4);
    const b = put(g, new THREE.CylinderGeometry(1.4, 1.4, .3, 20), M('#f2d35b', { metalness: .5 }), 0, 12.6, .6); b.rotation.x = Math.PI / 2; for (const x of [-1, 1]) put(g, new THREE.SphereGeometry(.4, 8, 8), M(x < 0 ? '#ff3030' : '#3060ff', { emissive: x < 0 ? '#ff0000' : '#0030ff', emissiveIntensity: night ? 2 : .5 }), x * 5, h + 1.8, -d / 2);
    flatRoof(g, w, d, h); return g; }
  function fire(w, d) { const g = new THREE.Group(), h = FLOOR * 2; body(g, w, h, d, '#b83a3a', 'brick'); quoins(g, w, h); for (let i = -1; i <= 1; i++) { box(g, 7.4, 8, .5, '#ececec', i * 9, 4, .2, {}, .08); for (let k = 0; k < 6; k++) box(g, 7, .12, .2, '#bdbdbd', i * 9, 1 + k * 1.3, .5, {}, .02); box(g, 8.2, .9, .6, '#fff', i * 9, 8.4, .2, {}, .08); }
    windowRow(g, w, 1, {}); sign(g, 'FIRE DEPT', '#ffffff', '#b83a3a', 13, 12.6, .6, 3); const tw = new THREE.Group(); tw.position.set(w / 2 - 4, 0, -d * .6); box(tw, 6, 24, 6, '#b83a3a', 0, 12, 0, {}, .3); box(tw, 7, 1, 7, '#fff', 0, 24.4, 0, {}, .1); for (let k = 0; k < 4; k++) box(tw, 3, 3, .3, glassM(), 0, 6 + k * 5, 3.1, {}, .05); g.add(tw); flatRoof(g, w, d, h); return g; }
  function hospital(w, d) { const g = new THREE.Group(), floors = 4, h = FLOOR * floors; body(g, w, h, d, '#f4f6f8', 'stucco'); quoins(g, w, h); for (let f = 1; f < floors; f++) { windowRow(g, w, f, { pitch: 5.4 }); cornice(g, w, f * FLOOR - .2); } windowRow(g, w, 0, { pitch: 5.4, skip: (x) => Math.abs(x) < 7 });
    box(g, 14, .7, 7, '#d94f4f', 0, 7.4, 3.5, {}, .1); for (const s of [-1, 1]) box(g, .8, 7, .8, '#fff', s * 6.5, 3.5, 6.6, {}, .15); door(g, 0, '#cfd6de', { w: 5, h: 6 });
    box(g, 4, 1.2, .5, '#d94f4f', -10, h - 3, .6, {}, .05); box(g, 1.2, 4, .5, '#d94f4f', -10, h - 3, .6, {}, .05); sign(g, 'HOSPITAL', '#d94f4f', '#ffffff', 11, h + 3.2, .7, 2.4);
    flatRoof(g, w, d, h); const hp = put(g, new THREE.CylinderGeometry(5, 5, .3, 28), M('#6b727c'), w / 4, h + 1.5, -d / 2); const hh = box(g, 4, .1, .8, '#fff', w / 4, h + 1.75, -d / 2, {}, .02); box(g, .8, .1, 4, '#fff', w / 4, h + 1.76, -d / 2, {}, .02); box(g, 4, .1, .8, '#fff', w / 4 + 0, h + 1.77, -d / 2, {}, .02); return g; }
  function church(w, d) { const g = new THREE.Group(), h = 14; body(g, w, h, d, '#e7e0d0', 'stucco'); quoins(g, w, h); gableFront(g, w, d, h, 7, roofColor()); const tw = new THREE.Group(); tw.position.set(-w / 2 + 4.5, 0, -2); box(tw, 8, 24, 8, '#e7e0d0', 0, 12, 0, {}, .3); const sp = new THREE.Mesh(new THREE.ConeGeometry(6, 12, 4), M('#4a5a7a')); sp.rotation.y = Math.PI / 4; sp.position.y = 30; sp.castShadow = true; tw.add(sp); box(tw, .5, 4, .5, '#f2d35b', 0, 37.4, 0, {}, .05); box(tw, 2.4, .5, .5, '#f2d35b', 0, 38, 0, {}, .05); box(tw, 2.2, 4.4, .3, glassM(), 0, 19, 4.1, {}, .1); g.add(tw);
    const rw = put(g, new THREE.CylinderGeometry(2, 2, .4, 20), M('#7ac1ff', { emissive: '#7ac1ff', emissiveIntensity: night ? 1 : .2 }), w / 4, 11, .25); rw.rotation.x = Math.PI / 2; door(g, w / 4 - 1, '#6f3a2a', { w: 4, h: 7 }); for (const x of [-2, -w / 2 + 11]) { }
    for (let i = 0; i < 3; i++) win(g, -w / 6 + i * 6 - 4, 5, { w: 2.2, h: 5.6 }); return g; }
  function mansion(w, d) { const g = new THREE.Group(), floors = 3, h = FLOOR * floors; body(g, w, h, d, '#f3ead8', 'stucco'); quoins(g, w, h); for (let f = 0; f < floors; f++) windowRow(g, w, f, { skip: f === 0 ? (x) => Math.abs(x) < 7 : null, shutters: '#2f4f4a', flowers: f === 1 });
    for (let i = -2; i <= 2; i++) put(g, new THREE.CylinderGeometry(.9, 1, 15, 16), M('#fff'), i * 3.4, 7.8, 4.4); box(g, 19, 1.4, 7, '#fff', 0, 15.6, 3.8, {}, .2); box(g, 20, .7, 9, '#cfcfcf', 0, .35, 4.6, {}, .1);
    door(g, 0, '#2a2a2a', { w: 4.2, h: 7, transom: true }); hipRoof(g, w, d, h, 9, roofColor()); for (const s of [-1, 1]) { const t = new THREE.Group(); t.position.set(s * (w / 2 - 3), h, -d / 2); put(t, new THREE.CylinderGeometry(2.6, 2.6, 7, 20), M('#f3ead8'), 0, 3.5, 0); put(t, new THREE.ConeGeometry(3.4, 6, 20), M('#8a3c3c'), 0, 10, 0); g.add(t); }
    sign(g, 'ESTATE', '#1d1d24', '#f2d35b', 8, 19, 4, 2); chimney(g, w / 4, h + 5, -d / 2); return g; }

  return { house, apartment, shop, cafe, bank, cinema, hotel, supermarket, restaurant, gas, school, townhall, library, police, fire, hospital, church, mansion, helpers: { win, door, sign, awning, trimM, darkM, glassM } };
}
