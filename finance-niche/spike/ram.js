import * as THREE from 'three';
import { PAL, rnd, sm } from '../src/style.js';
import * as Wd from '../src/world.js';
import { Card, crowdVariants, CARD_GEO } from '../src/chars.js';
const { box, std } = Wd;
const R = rnd(31);


// ================= helpers =================
const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
function town(g, o = {}) {
  const gap = o.gap, ctx = o.ctx, rr = rnd(77), RR = rnd(o.seed || 5);
  g.add(Wd.street(260, -20));
  const awC = [['#c0222b', '#fff'], ['#2a8a4a', '#fff'], ['#1d5fa8', '#f2e8d0'], ['#e08a1e', '#fff']], bladeT = ['DELI', 'BOOKS', 'CAFE', 'INN', 'BANK', 'PIZZA', 'SHOES', 'BAR'];
  for (const s of [-1, 1]) { let zz = 58, i = 0; while (zz > -150) { const len = 11 + (RR() * 7 | 0), h = 8 + RR() * 7, kind = ['brick', 'cream', 'brick', 'brown', 'teal'][(RR() * 5) | 0], dpt = 12;
      if (!(gap && gap[0] === s && zz > gap[1] && zz - len < gap[2])) { const b = Wd.building(len, h, dpt, kind, s < 0 ? Math.PI / 2 : -Math.PI / 2); b.position.set(s * (13.5 + dpt / 2), 0, zz - len / 2); g.add(b);
        if (zz > -60) { const [c1, c2] = awC[(rr() * 4) | 0]; for (let k = 0; k < 2; k++) { const aw = Wd.awning(len / 2 - 1, c1, c2); aw.position.set(s * 12.75, 2.9, zz - len * (.25 + .5 * k)); aw.rotation.y = s > 0 ? Math.PI : 0; g.add(aw); }
          if (i % 2 === 0) { const bl = Wd.blade(bladeT[(rr() * 8) | 0], ['#b4202b', '#1d5fa8', '#2a8a4a', '#8a3a8a'][(rr() * 4) | 0]); bl.position.set(s * 13.45, 4.6, zz - len / 2); bl.rotation.y = s > 0 ? Math.PI : 0; g.add(bl); } } }
      zz -= len + (RR() < .15 ? 6 : .6); i++; }
    for (let k = 0; k < 14; k++) { const t = Wd.tree(.8 + RR() * .4, k + 1); t.position.set(s * 7.6, .2, 50 - k * 13 - RR() * 3); g.add(t); const l = Wd.lamp(false); l.position.set(s * 6.9, .2, 44 - k * 13); l.rotation.y = s > 0 ? Math.PI : 0; g.add(l); }
    for (let k = 0; k < 9; k++) { const z = 52 - k * 14.5 - rr() * 4, kind = k % 5, o2 = [Wd.hydrant, Wd.mailbox, Wd.trashcan, Wd.bench, Wd.hydrant][kind](); o2.position.set(s * 11.6, .22, z); if (kind === 3) o2.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2; g.add(o2); } }
  for (let i = 0; i < 9; i++) { const tw = Wd.tower(10 + RR() * 12, 22 + RR() * 22, 10 + RR() * 8); tw.position.set((RR() - .5) * 140, 0, -150 - RR() * 90); g.add(tw); }
  g.add(Wd.crosswalk(8));
  const pc = ['#b4202b', '#1d9c8d', '#2a6fb5', '#e8e8ee', '#2b2b33', '#d98a1e', '#6a2f8a']; let n = 0;
  for (const s of [-1, 1]) for (let z = 50; z > -60; z -= 10 + rr() * 4) { if (Math.abs(z - 8) < 5 || (o.keepClear && Math.abs(z - o.keepClear[0]) < o.keepClear[1])) continue; const c = Wd.car(pc[n++ % pc.length], n % 4 === 0 ? 'taxi' : 'sedan'); c.rotation.y = Math.PI / 2 + (s > 0 ? Math.PI : 0); c.position.set(s * 4.7, 0, z); g.add(c); }
  if (ctx) { const vars = crowdVariants(8, 21), peds = []; for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(CARD_GEO, vars[i % 8]); m.castShadow = true; m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: vars[i % 8].map, alphaTest: .4 }); m.scale.setScalar(.8 + rr() * .15); g.add(m); ctx.billboards.push(m); peds.push({ m, x: (i % 2 ? 1 : -1) * (8.6 + rr() * 1.6), z0: -30 + rr() * 70, d: rr() < .5 ? 1 : -1, sp: .5 + rr() * .6, ph: rr() * 6 }); }
    const prev = ctx.tick; ctx.tick = (lt) => { prev && prev(lt); peds.forEach(o => { const z = ((o.z0 + o.d * o.sp * lt) % 110 + 110) % 110 - 55; o.m.position.set(o.x, .25 + Math.abs(Math.sin(lt * 7 + o.ph)) * .07, z); }); }; }
}
function person(ctx, g, p, x, y, z, sc = 1) { const c = new Card(Object.assign({ seed: R() * 50 | 0 }, p), sc); c.group.position.set(x, y, z); g.add(c.group); ctx.cards.push(c); return c; }
function crowd(ctx, g, n, seed, area, scale = .9) { const vars = crowdVariants(10, seed), rr = rnd(seed + 3), list = []; for (let i = 0; i < n; i++) { const m = new THREE.Mesh(CARD_GEO, vars[i % 10]); m.castShadow = true; m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: vars[i % 10].map, alphaTest: .4 }); m.scale.setScalar(scale * (.85 + rr() * .2)); const x = area.x[0] + rr() * (area.x[1] - area.x[0]), z = area.z[0] + rr() * (area.z[1] - area.z[0]); m.position.set(x, area.y ?? .25, z); g.add(m); ctx.billboards.push(m); list.push({ m, x, z, ph: rr() * 6 }); } return list; }
const bill = (txt, w, h, bg, fg, o) => Wd.textSign(txt, w, h, bg, fg, o);
function redraw(sign, text, bg, fg, size) { const { g, canvas, t } = sign.userData; g.fillStyle = bg; g.fillRect(0, 0, canvas.width, canvas.height); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(8, 8, canvas.width - 16, canvas.height - 16); g.fillStyle = fg; g.font = `900 ${size || canvas.height * .55}px "DejaVu Sans",Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, canvas.width / 2, canvas.height / 2 + 4); t.needsUpdate = true; }
const pop = (lt, t0, d = .22) => { const a = (lt - t0) / d; return a < 0 ? 0 : 1 + .25 * Math.sin(Math.min(1, a) * Math.PI) * (a < 1 ? 1 : 0) - (a < 1 ? (1 - sm(a)) * .0 : 0); };

// ---- Ronald: old man, flat cap, brown coat held together with safety pins; broom / axe drawn in-hand ----
const RON = { hat: 'flat', hatColor: '#6b6b5c', hair: '#d0d0d0', shirt: '#8a7656', expr: 'deadpan', fat: 72 };
function drawPin(c, x, y, r, s = 1) { c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s); c.strokeStyle = PAL.ink; c.lineWidth = 14; c.lineCap = 'round'; c.beginPath(); c.moveTo(-34, 0); c.lineTo(34, 0); c.stroke(); c.beginPath(); c.arc(34, 8, 8, -1.2, 1.2); c.stroke(); c.strokeStyle = '#d7dde6'; c.lineWidth = 6; c.beginPath(); c.moveTo(-34, 0); c.lineTo(34, 0); c.stroke(); c.beginPath(); c.moveTo(-34, 0); c.bezierCurveTo(-52, 10, -52, 24, -34, 24); c.lineTo(34, 24); c.stroke(); c.fillStyle = '#d7dde6'; c.fillRect(30, -6, 12, 12); c.strokeStyle = PAL.ink; c.lineWidth = 3; c.strokeRect(30, -6, 12, 12); c.restore(); }
const pins = (c) => { drawPin(c, 150, 410, .25, 1.0); drawPin(c, 250, 455, -.3, 1.0); drawPin(c, 175, 495, .1, .9); };
const broom = (st) => (c, a) => { const hx = a[1][4], hy = a[1][5], sw = Math.sin(st.t * 5) * 38; c.save(); c.strokeStyle = PAL.ink; c.lineWidth = 14; c.lineCap = 'round'; c.beginPath(); c.moveTo(hx - 6, hy - 230); c.lineTo(hx + 10 + sw * .4, 735); c.stroke(); c.strokeStyle = '#a8793a'; c.lineWidth = 7; c.stroke(); c.translate(hx + 10 + sw * .4, 735); c.rotate(sw * .004); c.fillStyle = '#e0b84a'; c.strokeStyle = PAL.ink; c.lineWidth = 6; c.beginPath(); c.moveTo(-26, 0); c.lineTo(26, 0); c.lineTo(62, 62); c.lineTo(-62, 62); c.closePath(); c.fill(); c.stroke(); c.restore(); };
const axe = (st) => (c, a) => { const hx = a[1][4], hy = a[1][5], an = st.axe || 0; c.save(); c.translate(hx, hy); c.rotate(-1.05 + an * 1.7); c.strokeStyle = PAL.ink; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 60); c.lineTo(0, -150); c.stroke(); c.strokeStyle = '#a8793a'; c.lineWidth = 8; c.stroke(); c.fillStyle = '#9aa0aa'; c.strokeStyle = PAL.ink; c.lineWidth = 6; c.beginPath(); c.moveTo(-6, -150); c.lineTo(-62, -140); c.lineTo(-62, -92); c.lineTo(-6, -102); c.closePath(); c.fill(); c.stroke(); c.restore(); };
const coin = () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .05, 16).rotateX(Math.PI / 2), std({ color: '#f2c230', metalness: .6, roughness: .3, emissive: '#6a4a00' })); m.castShadow = true; return m; };
function pump(label) { const g = new THREE.Group(); g.add(box(1.1, 2.4, .9, std({ color: '#c4161c', roughness: .4 }), 0, 1.2, 0)); g.add(box(1.2, .25, 1.0, std({ color: '#2a2a30' }), 0, 2.5, 0)); const d = bill(label || '$', .8, .45, '#111', '#7CFC9a', { border: '#444', glow: true }); d.position.set(0, 1.9, .47); g.add(d); const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(.55, 1.4, .1), new THREE.Vector3(.9, 1.0, .4), new THREE.Vector3(.95, .5, .7), new THREE.Vector3(.7, .15, .9)]), 20, .06, 6), std({ color: '#111' })); g.add(hose); g.add(box(.5, .2, .1, std({ color: '#999', metalness: .5 }), .55, 1.45, .1)); return g; }
function log(r = .22, len = 1.1) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 12).rotateZ(Math.PI / 2), std({ color: '#8a5a32', roughness: 1 })); m.castShadow = true; return m; }
function room(g, cx, o = {}) { const wallM = std({ color: o.wall || '#3a7a52', roughness: .9 }), W = 12, D = 12, Hh = 5; g.add(box(W, .2, D, std({ color: o.floor || '#6b2a2e', roughness: .9 }), cx, -.1, 0)); g.add(box(W, Hh, .2, wallM, cx, Hh / 2, -D / 2)); g.add(box(.2, Hh, D, wallM, cx - W / 2, Hh / 2, 0)); g.add(box(.2, Hh, D, wallM, cx + W / 2, Hh / 2, 0)); g.add(box(W, .2, D, std({ color: o.ceil || '#7a7268' }), cx, Hh, 0)); }

// ================= RAM preview (silent, 15 s) =================
const B = [0, 3, 6, 9, 12, 15];
const T = B.slice(0, -1).map((t0, i) => ({ t0, t1: B[i + 1] }));
// silent preview: on-screen caption only, paced for reading
const PH = [['WHY', 0, .55], ['IS RAM', .55, 1.5], ['SO EXPENSIVE?', 1.5, 3.0], ['AI ATE IT.', 3.1, 4.6], ['HBM CHIPS', 4.7, 5.8], ['USE ~3X SILICON', 5.8, 7.0], ['FACTORIES SWITCHED.', 7.1, 8.9], ['FEWER CHIPS,', 9.0, 10.3], ['HIGHER PRICES.', 10.3, 11.8], ['2027? 2028?', 12.1, 13.8], ['AI GOT IN LINE FIRST', 13.9, 15]];
const words = []; for (const [txt, s, e] of PH) { const ws = txt.split(' '), d = (e - s) / ws.length; ws.forEach((w, i) => words.push({ w, s: s + i * d, e: s + (i + 1) * d })); }

function robot(sc = 1) {
  const g = new THREE.Group(), body = std({ color: '#7d8aa0', metalness: .5, roughness: .4 }), dark = std({ color: '#1b1d26' });
  g.add(box(2.0, 2.2, 1.4, body, 0, 1.2, 0)); const ch = bill('AI', 1.1, .8, '#1d5fa8', '#fff', { glow: true }); ch.position.set(0, 1.4, .72); g.add(ch);
  const head = new THREE.Group(); head.position.set(0, 3.1, 0); head.add(box(1.9, 1.5, 1.4, body, 0, 0, 0));
  for (const s of [-1, 1]) { head.add(box(.5, .5, .1, std({ color: '#fff' }), s * .45, .25, .72)); head.add(box(.2, .2, .12, std({ color: '#c4161c', emissive: '#c4161c' }), s * .45, .25, .78)); }
  const mouth = box(1.2, .45, .12, dark, 0, -.4, .72); head.add(mouth); head.add(box(.08, .5, .08, dark, 0, 1.0, 0)); head.add(box(.3, .3, .3, std({ color: '#c4161c', emissive: '#a01010' }), 0, 1.3, 0)); g.add(head);
  for (const s of [-1, 1]) { g.add(box(.5, 1.7, .5, body, s * 1.35, 1.4, 0)); g.add(box(.7, 1.0, .8, body, s * .55, -.1 + .5, 0)); }
  g.scale.setScalar(sc); g.userData = { head, mouth }; return g;
}
function ramStick() { const g = new THREE.Group(); g.add(box(1.5, .5, .06, std({ color: '#2a8a4a', roughness: .5 }), 0, 0, 0)); for (let i = 0; i < 4; i++) g.add(box(.26, .24, .09, std({ color: '#15151b' }), -.52 + i * .35, .02, 0)); g.add(box(1.4, .08, .08, std({ color: '#d8b43a', metalness: .8, roughness: .3 }), 0, -.26, 0)); return g; }
function belt(len) { const g = new THREE.Group(); g.add(box(1.5, .5, len, std({ color: '#3a3d48', metalness: .4 }), 0, .45, 0)); g.add(box(1.3, .06, len, std({ color: '#15151b' }), 0, .73, 0)); return g; }

const shots = [
// 1 — hook: man vs giant RAM price tag
{ ...T[0], look: 'day', focus: [0, 0, 8], cam: [{ t: 0, p: [10, 12, 34], l: [0, 3, 8], f: 56 }, { t: 1.4, p: [3.5, 4.6, 27], l: [0, 3.4, 8], f: 52 }, { t: 3, p: [1.2, 3.6, 24], l: [0, 3.4, 8.5], f: 48 }],
  build(ctx, g) { town(g, { ctx, seed: 7 }); const tag = bill('RAM\n$$$$ ▲', 6.4, 3.4, '#c4161c', '#fff', { glow: true }); tag.position.set(0, 4.9, 11.0); g.add(tag); g.add(box(.2, 4.4, .2, std({ color: '#555' }), -3.0, 2.2, 10.9)); g.add(box(.2, 4.4, .2, std({ color: '#555' }), 3.0, 2.2, 10.9));
    const shop = bill('PC SHOP', 4, .9, '#14315a', '#fff', { glow: true }); shop.position.set(0, 7.9, 11.0); g.add(shop);
    const man = person(ctx, g, { hat: 'cap', hatColor: '#2a6fb5', hair: '#3a2a20', shirt: '#4a8a5a', expr: 'worry', arms: { l: [-50, 80], r: [55, 80] } }, 0, 0, 8.4, 1.15);
    return { update(lt) { tag.scale.setScalar(.6 + .4 * sm(lt / .4) + .04 * Math.sin(lt * 6)); man.set({ expr: lt > 1.6 ? 'shock' : 'worry', arms: lt > 1.6 ? { l: [-70, -10], r: [70, -10] } : { l: [-50, 80], r: [55, 80] } }); } }; } },
// 2 — AI robot eats the RAM sticks
{ ...T[1], look: 'interior', dissolve: .3, focus: [200, 1, -2], cam: [{ t: 0, p: [200, 3.6, 8.5], l: [200, 2.3, -2.5], f: 58 }, { t: 1.8, p: [200.4, 3.2, 6.6], l: [200, 2.4, -2.5], f: 50 }, { t: 3, p: [200.2, 3.0, 5.6], l: [200, 2.6, -2.6], f: 44 }],
  build(ctx, g) { room(g, 200, { wall: '#2f4a6a', floor: '#2b2f3a' }); const lamp = new THREE.PointLight('#bcd4ff', 55, 22, 1.5); lamp.position.set(200, 4.4, 1); g.add(lamp);
    const rb = robot(1.0); rb.position.set(200, 0, -3.2); g.add(rb); const sticks = [0, 1, 2].map(i => { const s = ramStick(); s.rotation.y = 0; g.add(s); return s; });
    const lab = bill('NOMNOMNOM', 4, .8, '#c4161c', '#fff', { glow: true }); lab.position.set(200, 5.3, -3.6); g.add(lab); lab.visible = false;
    return { update(lt) { const mo = rb.userData.mouth; sticks.forEach((s, i) => { const a = (lt - (.1 + i * .85)) / .85; if (a < 0) { s.position.set(197.6 + i * .2, 1.3 + i * .5, -1.4); s.rotation.z = .3 * (i - 1); s.visible = true; } else if (a < 1) { const k = sm(a); s.position.set(197.6 + (200 - 197.6) * k, 1.3 + i * .5 + (3.1 - 1.3 - i * .5) * k + Math.sin(k * Math.PI) * .8, -1.4 + (-2.45 + 1.4) * k); s.rotation.z = (.3 * (i - 1)) * (1 - k); s.visible = true; } else s.visible = false; });
      const chew = lt > .9 ? Math.abs(Math.sin(lt * 9)) : 0; mo.scale.y = 1 + chew * 1.2; rb.userData.head.rotation.z = Math.sin(lt * 9) * .04 * (lt > .9 ? 1 : 0); lab.visible = lt > 1.6; lab.scale.setScalar(.8 + .2 * Math.sin(lt * 8)); } }; } },
// 3 — factory switches production line: DDR5 dwindles, HBM grows
{ ...T[2], look: 'interior', dissolve: .3, focus: [300, 1, -1], cam: [{ t: 0, p: [300, 4.5, 13.5], l: [300, 1.6, -2.0], f: 56 }, { t: 3, p: [300, 4.2, 10.5], l: [300, 1.7, -2.2], f: 52 }],
  build(ctx, g) { room(g, 300, { wall: '#3d4752', floor: '#444955' }); const lamp = new THREE.PointLight('#fff1d0', 40, 26, 1.5); lamp.position.set(300, 4.0, 2); g.add(lamp);
    const bl = belt(10), br = belt(10); bl.position.set(298.9, 0, -.5); br.position.set(301.1, 0, -.5); g.add(bl); g.add(br);
    const s1 = bill('DDR5\nNORMAL', 2.4, 1.3, '#2a8a4a', '#fff', { glow: true }); s1.position.set(298.9, 3.4, -5.7); g.add(s1); const s2 = bill('HBM\nFOR AI', 2.4, 1.3, '#c4161c', '#fff', { glow: true }); s2.position.set(301.1, 3.4, -5.7); g.add(s2);
    const L = [], Rr = []; for (let i = 0; i < 8; i++) { const a = box(.9, .18, .5, std({ color: '#2a8a4a' }), 298.9, .9, 0); g.add(a); L.push(a); const b = box(1.0, .42, .8, std({ color: '#25262e', metalness: .5 }), 301.1, 1.0, 0); b.add(box(1.0, .08, .8, std({ color: '#d8b43a', metalness: .8 }), 0, .26, 0)); g.add(b); Rr.push(b); }
    const ai = robot(.55); ai.position.set(304.2, 0, -3); ai.rotation.y = -.5; g.add(ai);
    return { update(lt) { L.forEach((m, i) => { const z = ((lt * 1.6 + i * 1.25) % 10) - 5.5; m.position.z = z; m.visible = i < Math.max(1, 8 - Math.floor(lt * 2.6)); }); Rr.forEach((m, i) => { const z = ((lt * 1.6 + i * 1.25) % 10) - 5.5; m.position.z = z; m.visible = i < 2 + Math.floor(lt * 2.6); }); } }; } },
// 4 — prices climb, Crucial ends
{ ...T[3], look: 'day', dissolve: .3, focus: [0, 0, 8], cam: [{ t: 0, p: [-3, 3.6, 29], l: [0, 3.8, 9], f: 54 }, { t: 3, p: [1, 3.6, 25], l: [0, 3.8, 9], f: 50 }],
  build(ctx, g) { town(g, { ctx, seed: 21 }); const pr = bill('RAM PRICE\n▲ ▲ ▲', 5.0, 2.2, '#c4161c', '#fff', { glow: true }); pr.position.set(0, 5.9, 11.0); g.add(pr); g.add(box(.2, 5.6, .2, std({ color: '#555' }), -2.9, 2.8, 10.9)); g.add(box(.2, 5.6, .2, std({ color: '#555' }), 2.9, 2.8, 10.9));
    const cr = bill('CRUCIAL\nCONSUMER RAM ENDS\nFEB 2026', 4.8, 1.9, '#14315a', '#ffe9a0', { glow: true }); cr.position.set(0, 3.5, 10.95); g.add(cr);
    const man = person(ctx, g, { hat: 'cap', hatColor: '#2a6fb5', hair: '#3a2a20', shirt: '#4a8a5a', expr: 'worry', sweat: true, arms: { l: [-50, 80], r: [55, 80] } }, 0, 0, 8.2, 1.1);
    return { update(lt) { pr.scale.setScalar(1 + .06 * Math.sin(lt * 7)); cr.visible = lt > .5; cr.scale.setScalar(pop(lt, .5)); man.set({ expr: lt > 1.4 ? 'shock' : 'worry' }); } }; } },
// 5 — AI cuts the line: 2027? 2028?
{ ...T[4], look: 'day', dissolve: .3, focus: [0, 0, 8], cam: [{ t: 0, p: [6, 5.0, 31], l: [0, 2.6, 8], f: 58 }, { t: 3, p: [1.2, 3.2, 26], l: [-.3, 2.2, 8], f: 52 }],
  build(ctx, g) { town(g, { ctx, seed: 33 }); const sg = bill('2027?  2028?', 6.4, 1.8, '#c4161c', '#fff', { glow: true }); sg.position.set(0, 7.0, 11.0); g.add(sg); const ps = bill('NEW PCs', 2.6, .8, '#14315a', '#fff', { glow: true }); ps.position.set(-3.7, 3.4, 10.9); g.add(ps);
    const ai = robot(.5); ai.position.set(-3.0, 0, 8.4); ai.rotation.y = .35; g.add(ai);
    const q = []; const xs = [-1.5, -.45, .6, 1.65, 2.7]; xs.forEach((x, i) => q.push(person(ctx, g, { hat: i % 2 ? 'cap' : null, hair: ['#3a2a20', '#d0a060', '#222', '#8a3a1a', '#aaa'][i], shirt: ['#4a8a5a', '#a04a6a', '#3a6aa0', '#c08a2a', '#6a4a8a'][i], expr: 'worry', arms: { l: [-45, 90], r: [45, 90] } }, x, 0, 8.4 + (i % 2) * .15, 1.0)));
    return { update(lt) { q.forEach((c, i) => c.set({ expr: lt > 1.2 + i * .15 ? 'shock' : 'worry' })); ai.userData.head.rotation.z = Math.sin(lt * 4) * .08; ai.position.y = Math.abs(Math.sin(lt * 5)) * .04; sg.scale.setScalar(.85 + .15 * sm(lt / .5)); } }; } },
];
export const story = { duration: B[B.length - 1], words, shots };
