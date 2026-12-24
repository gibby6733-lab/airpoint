import { THREE, M, rbox, sph, cyl, at, grp, sign, canvasTex, textLines, character } from './world.js';
import { seededRand } from './world-3d.js';
const PI = Math.PI, RED = 0xd8202f, WH = { roughness: .95 };
const mesh = (g, m) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; return x; };
const brickTex = (a, b, rx, ry) => { const t = canvasTex(512, 512, (g) => { g.fillStyle = b; g.fillRect(0, 0, 512, 512); const r = seededRand(4); for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { g.fillStyle = a[Math.floor(r() * a.length)]; g.beginPath(); g.roundRect(x * 128 + (y % 2) * 64 + 5, y * 64 + 5, 118, 54, 8); g.fill(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };
const box = (w, h, d, m) => mesh(new THREE.BoxGeometry(w, h, d), m);

export function boot(c = 0x17171c, cuff = 0xffffff) {
  const g = new THREE.Group(), o = { roughness: .22 };
  g.add(at(rbox(1.02, 1.25, 1.06, c, .2, o), 0, -.62, 0), at(rbox(1.12, .62, 1.75, c, .28, o), 0, -1.32, .3), at(rbox(1.16, .16, 1.82, 0x3a2a22, .06), 0, -1.63, .3), at(rbox(1.3, .46, 1.32, cuff, .2, WH), 0, -.02, 0), at(rbox(1.1, .2, 1.14, 0x4a2f1c, .05), 0, -.78, 0), at(rbox(.42, .36, .12, 0xffc93f, .05, { metalness: .6, roughness: .25 }), 0, -.78, .56));
  return g;
}
/* dangling legs, pivot at hips */
export function legs(pants = RED, bc, cuff) {
  const g = new THREE.Group(); g.L = [-1, 1].map(s => { const p = new THREE.Group(); p.position.x = s * .78; p.add(at(rbox(1.0, 2.9, 1.02, pants, .3, { roughness: .8 }), 0, -1.3, 0)); const b = boot(bc, cuff); b.position.y = -2.7; p.add(b); p.b = b; g.add(p); return p; });
  g.reset = () => { g.visible = false; g.position.set(0, 5.4, -4); g.rotation.set(0, 0, 0); g.scale.setScalar(1); g.L.forEach(p => { p.rotation.set(0, 0, 0); p.b.rotation.set(0, 0, 0); p.b.visible = true; }); };
  return g;
}
export function santa() {
  const c = character({ skin: 0xf6c7a5, shirt: RED, pants: RED, shoe: 0x17171c, hair: 0xffffff, style: 'nightcap', build: 1.25 }), H = c.head; const w = 0xffffff;
  H.add(at(rbox(1.3, .72, .5, w, .24, WH), 0, -.5, .48), at(rbox(.9, .6, .46, w, .22, WH), 0, -.88, .5), at(rbox(.3, .8, .6, w, .14, WH), -.58, -.22, .3), at(rbox(.3, .8, .6, w, .14, WH), .58, -.22, .3), at(sph(.13, 0xf08a7a), 0, -.1, .68));
  for (const s of [-1, 1]) { const m = rbox(.42, .17, .16, w, .08, WH); m.rotation.z = s * .3; H.add(at(m, s * .2, -.25, .74)); }
  const m = rbox(.32, .1, .06, 0x7a2430, .04); H.add(at(m, 0, -.42, .74));
  c.root.add(at(rbox(1.96, .3, 1.08, 0x17171c, .08), 0, 1.75, 0), at(rbox(.46, .42, .14, 0xffc93f, .06, { metalness: .6, roughness: .25 }), 0, 1.75, .55), at(rbox(.34, 1.3, .1, w, .05, WH), 0, 2.5, .51));
  c.legL.visible = c.legR.visible = false; const bs = [-1, 1].map(s => { const b = boot(); b.position.set(s * .92, 1.95, .1); b.scale.setScalar(1.17); c.root.add(b); return b; });
  const sock = grp(at(rbox(.6, 1.5, .6, 0xffffff, .2), 0, .85, 0), at(rbox(.64, .4, 1.0, 0x31c46a, .18), 0, .2, .2), at(rbox(.64, .2, .64, 0xe0313f, .08), 0, 1.0, 0)); sock.position.set(.85, 0, .1); c.root.add(sock); c.boots = bs; c.sock = sock;
  const r0 = c.reset; c.reset = () => { r0(); c.root.scale.setScalar(.5); bs[1].visible = true; sock.visible = false; bs.forEach((b, i) => b.position.y = 1.95); };
  return c;
}
export function livingRoom() {
  const g = new THREE.Group(), wp = canvasTex(512, 512, (c) => { c.fillStyle = '#2f8a86'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 8; i += 2) { c.fillStyle = '#38989a'; c.fillRect(i * 64, 0, 64, 512); } c.fillStyle = 'rgba(255,232,170,.75)'; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { c.beginPath(); c.arc(x * 128 + 96, y * 128 + 64 + (x % 2) * 64, 9, 0, 7); c.fill(); } }); wp.wrapS = wp.wrapT = THREE.RepeatWrapping;
  const pl = (w, h, x, y, z, ry, rx, mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.receiveShadow = true; m.position.set(x, y, z); m.rotation.set(rx, ry, 0); g.add(m); return m; };
  const wm = (a, b) => { const t = wp.clone(); t.repeat.set(a, b); return new THREE.MeshStandardMaterial({ map: t, roughness: .95 }); };
  pl(24, 14, 0, 7, -5.4, 0, 0, wm(4, 2.4)); pl(30, 14, -9.5, 7, 9, PI / 2, 0, wm(5, 2.4)); pl(30, 14, 9.5, 7, 9, -PI / 2, 0, wm(5, 2.4));
  const fl = canvasTex(512, 512, c => { c.fillStyle = '#a8662f'; c.fillRect(0, 0, 512, 512); const r = seededRand(9); for (let i = 0; i < 8; i++) { c.fillStyle = ['#b06d35', '#a15f2a', '#b87840', '#a96830'][Math.floor(r() * 4)]; c.fillRect(i * 64 + 2, 0, 60, 512); } }); fl.wrapS = fl.wrapT = THREE.RepeatWrapping; fl.repeat.set(3, 3); pl(24, 34, 0, 0, 10, 0, -PI / 2, new THREE.MeshStandardMaterial({ map: fl, roughness: .6 })); pl(24, 34, 0, 13.6, 10, 0, PI / 2, M(0xfff4e2, { roughness: .95 }));
  for (const x of [-7.8, 7.8]) g.add(at(rbox(8.6, .7, .2, 0xfff4e2, .05), x, .35, -5.3));
  const bt = new THREE.MeshStandardMaterial({ map: brickTex(['#c9705a', '#bd6350', '#d17c62', '#c46a52'], '#f3e0cf', 1.6, 2.6), roughness: .9 }), sb = new THREE.MeshStandardMaterial({ map: brickTex(['#c9705a', '#bd6350', '#d17c62'], '#f3e0cf', .4, 1.2), roughness: .9 }), dk = new THREE.MeshStandardMaterial({ map: brickTex(['#3a2a30', '#33242a', '#40303a'], '#1a1216', 1.4, 1.4), roughness: 1 });
  g.add(at(box(7, 9.6, 2.4, bt), 0, 9.1, -4.2), at(box(1.2, 4.3, 2.4, sb), -2.9, 2.15, -4.2), at(box(1.2, 4.3, 2.4, sb), 2.9, 2.15, -4.2), at(box(4.7, 4.4, .2, dk), 0, 2.2, -5.3), at(box(.06, 4.3, 2.3, dk), -2.28, 2.15, -4.2), at(box(.06, 4.3, 2.3, dk), 2.28, 2.15, -4.2));
  g.add(at(rbox(7.6, .3, 3.6, 0x8d8a92, .1, { roughness: .8 }), 0, .1, -2.9), at(rbox(7.9, .5, 1.5, 0xfff4e2, .1), 0, 4.75, -2.7), at(rbox(7.2, .4, .5, 0xffe6c4, .1), 0, 4.32, -2.8));
  g.add(at(cyl(4.4, 4.4, .08, 0xd8505a, 48, { roughness: 1 }), 0, .05, 3.2), at(cyl(3.5, 3.5, .1, 0xffe6c4, 48, { roughness: 1 }), 0, .05, 3.2), at(cyl(2.6, 2.6, .12, 0xd8505a, 48, { roughness: 1 }), 0, .05, 3.2));
  g.children.forEach(m => { if (m.material === dk) m.castShadow = false; });
  // xmas trimmings
  const X = new THREE.Group(); const cols = [0xff4d5e, 0xffd43b, 0x4dabf7, 0x31d46a]; for (let i = 0; i < 25; i++) { const u = i / 24 * 7.6 - 3.8, y = 4.45 - Math.abs(Math.sin(i / 24 * PI * 3)) * .42; X.add(at(sph(.24, 0x1f8a4c, { roughness: .9 }, 9), u, y, -1.95)); if (i % 2) X.add(at(sph(.13, cols[(i >> 1) % 4], { emissive: cols[(i >> 1) % 4], emissiveIntensity: 1.2 }, 9), u, y - .12, -1.75)); }
  [[-3.1, 0x1fb6a6], [3.1, 0xff8a3d]].forEach(([x, c]) => X.add(grp(at(rbox(.6, 1.1, .3, c, .12), x, 3.5, -1.8), at(rbox(.9, .46, .32, c, .14), x + .16, 2.95, -1.8), at(rbox(.72, .3, .38, 0xffffff, .1), x, 4.05, -1.8)))); g.add(X); g.X = X;
  // mantel things
  g.add(at(rbox(1.0, 1.1, .3, 0x8a5322, .1), 2.7, 5.55, -2.5), at(cyl(.36, .36, .06, 0xffffff, 24), 2.7, 5.6, -2.32)); g.children[g.children.length - 1].rotation.x = PI / 2; g.add(at(rbox(.06, .27, .03, 0x3a2412, .01), 2.7, 5.7, -2.27), at(rbox(.2, .06, .03, 0x3a2412, .01), 2.78, 5.6, -2.27));
  const fr = (x, y, w, h, lines, bg) => { const s = sign(w, h, lines, { bg, edge: 0xffc93f }); s.position.set(x, y, -2.85); g.add(s); return s; }; g.home = fr(0, 7.1, 4.2, 2.1, [['HOME SWEET', 92, '#a02030'], ['CHIMNEY', 124, '#a02030']], '#fff4dc');
  // window
  const W = new THREE.Group(); const sky = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 3.6), new THREE.MeshBasicMaterial({ color: 0xbfe6ff })); W.add(sky); for (const [w, h, x, y] of [[3.2, .3, 0, 1.9], [3.6, .36, 0, -1.9], [.3, 3.9, -1.5, 0], [.3, 3.9, 1.5, 0], [.14, 3.6, 0, 0], [2.8, .14, 0, 0]]) W.add(at(rbox(w, h, .3, 0xffffff, .05), x, y, .1)); W.position.set(-5.9, 6.2, -5.25); g.add(W); g.sky = sky.material;
  const W2 = W.clone(); W2.position.x = 5.9; g.add(W2);
  const ch = grp(at(rbox(3, 1.0, 2.6, 0x6b56c8, .3), 0, .9, 0), at(rbox(3, 2.6, .8, 0x7a64da, .3), 0, 2.0, -1), at(rbox(.7, 1.6, 2.6, 0x7a64da, .25), -1.5, 1.2, 0), at(rbox(.7, 1.6, 2.6, 0x7a64da, .25), 1.5, 1.2, 0)); ch.position.set(-6.4, 0, -1.6); ch.rotation.y = .5; g.add(ch); return g;
}
export function table() {
  const g = grp(at(rbox(4.0, .22, 2.1, 0xe0a860, .08), 0, 1.5, 0)); for (const x of [-1.7, 1.7]) for (const z of [-.8, .8]) g.add(at(rbox(.24, 1.5, .24, 0xb87840, .05), x, .75, z));
  for (const [x, z] of [[-1.25, .25], [1.25, .25]]) g.add(at(cyl(.46, .28, .3, 0xffffff, 24), x, 1.77, z), at(cyl(.4, .4, .04, 0xffcf7a, 24), x, 1.92, z)); g.add(at(rbox(.72, 1.05, .32, 0xff6b3d, .05), 0, 2.12, -.45), at(cyl(.18, .22, .6, 0xffffff, 16), .55, 1.9, .2), at(rbox(.5, .12, .5, 0xd99a4e, .05), 0, 1.67, .5), at(rbox(.46, .12, .46, 0xe3a85c, .05), .06, 1.79, .5)); { const p = new THREE.Mesh(new THREE.PlaneGeometry(.68, 1.0), new THREE.MeshStandardMaterial({ roughness: .5, map: canvasTex(340, 500, (c, w, h) => { c.fillStyle = '#ff6b3d'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff4dc'; c.beginPath(); c.ellipse(w / 2, 170, 158, 130, 0, 0, 7); c.fill(); textLines(c, w, 340, [['HO HO', 104, '#c0202f'], ['OHS', 112, '#c0202f']]); textLines(c, w, 860, [['now with', 46, '#fff'], ['butter', 66, '#ffe15a']]); }) })); p.position.set(0, 2.12, -.285); g.add(p); } return g;
}
export function sleigh() {
  const g = new THREE.Group(), gd = { metalness: .6, roughness: .25 }; g.add(at(rbox(2.7, 1.0, 3.4, RED, .3), 0, 1.25, 0), at(rbox(2.7, 2.0, .6, RED, .28), 0, 2.2, -1.6), at(rbox(2.7, 1.3, .5, RED, .25), 0, 1.75, 1.65), at(rbox(2.9, .2, .8, 0xffc93f, .08, gd), 0, 3.2, -1.6), at(rbox(2.9, .18, .66, 0xffc93f, .08, gd), 0, 2.42, 1.65), at(rbox(2.3, .3, 1.0, 0x7a1a24, .1), 0, 1.85, -.6));
  for (const s of [-1, 1]) { g.add(at(rbox(.18, .18, 4.6, 0xffc93f, .08, gd), s * 1.1, .15, 0)); const c = mesh(new THREE.TorusGeometry(.62, .09, 8, 20, PI), M(0xffc93f, gd)); c.position.set(s * 1.1, .77, 2.3); c.rotation.set(0, PI / 2, -PI / 2); g.add(c); for (const z of [-1.1, 1.1]) g.add(at(rbox(.14, .8, .14, 0xffc93f, .05, gd), s * 1.1, .5, z)); }
  const sk = grp(at(sph(1.25, 0x8a5a2e, { roughness: .95 }), 0, .9, 0), at(cyl(.35, .7, .7, 0x8a5a2e, 14, { roughness: .95 }), 0, 2.2, 0)); const cs = [0xff4d5e, 0x4dabf7, 0xffd43b, 0x31c46a]; for (let i = 0; i < 5; i++) { const b = rbox(.7, .7, .7, cs[i % 4], .06); b.position.set(-.9 + i * .45, 1.4 + (i % 2) * .6, .5 - (i % 3) * .3); b.rotation.set(i, i * 2, 0); sk.add(b); } sk.position.set(0, 1.7, -2.6); g.add(sk); g.sack = sk; return g;
}
export function roof() {
  const g = new THREE.Group(), br = new THREE.MeshStandardMaterial({ map: brickTex(['#b5563f', '#a84c37', '#c06149'], '#ead6c4', 1, 1.3), roughness: .9 }), sn = M(0xf4f9ff, WH);
  for (const s of [-1, 1]) { const p = rbox(26, .9, 13, 0xf4f9ff, .3, WH); p.position.set(0, -3.3, s * 5.2); p.rotation.x = s * .55; g.add(p); const u = rbox(26.4, .7, 13.2, 0x8c3a34, .1); u.position.set(0, -4.05, s * 5.2); u.rotation.x = s * .55; g.add(u); }
  for (const [x, z, w, d] of [[0, 1.6, 4, .8], [0, -1.6, 4, .8], [-1.6, 0, .8, 2.4], [1.6, 0, .8, 2.4]]) g.add(at(box(w, 5.4, d, br), x, 0, z)); const lip = (x, z, w, d) => g.add(at(rbox(w, .55, d, 0xf4f9ff, .24, WH), x, 2.85, z)); lip(0, 1.65, 4.5, 1.1); lip(0, -1.65, 4.5, 1.1); lip(-1.7, 0, 1.1, 2.6); lip(1.7, 0, 1.1, 2.6);
  g.add(at(box(2.5, .1, 2.5, M(0x120c10)), 0, 1.6, 0)); return g;
}
export function planet() {
  const t = canvasTex(1024, 512, (c) => { c.fillStyle = '#3d9be9'; c.fillRect(0, 0, 1024, 512); const r = seededRand(14); for (let i = 0; i < 16; i++) { const x = r() * 1024, y = 60 + r() * 390; for (let k = 0; k < 7; k++) { c.fillStyle = ['#5ccf6f', '#6fdc7f', '#eef8ff'][i % 5 === 4 ? 2 : k % 2]; c.beginPath(); c.arc(x + (r() - .5) * 130, y + (r() - .5) * 80, 24 + r() * 32, 0, 7); c.fill(); } } });
  return mesh(new THREE.SphereGeometry(5, 48, 34), new THREE.MeshStandardMaterial({ map: t, roughness: .7 }));
}
export function shade() { const m = new THREE.MeshStandardMaterial({ color: 0xfff0c0, emissive: 0xffb84a, emissiveIntensity: 0, side: THREE.DoubleSide, roughness: .8 }); const c = mesh(new THREE.CylinderGeometry(1.55, 2.15, 1.7, 32, 1, true), m); const g = grp(c, at(mesh(new THREE.TorusGeometry(2.15, .08, 8, 36), M(0xd8505a)), 0, -.85, 0), at(mesh(new THREE.TorusGeometry(1.55, .08, 8, 36), M(0xd8505a)), 0, .85, 0)); g.children[1].rotation.x = g.children[2].rotation.x = PI / 2; g.children[0].castShadow = false; g.mat = m; return g; }
export function costume() { const m = new THREE.MeshStandardMaterial({ map: brickTex(['#d9935a', '#cf8850', '#e09c62'], '#8a5322', 1, .8), roughness: .95 }); const g = grp(at(box(4.0, 2.6, .12, m), 0, 0, .95), at(box(.12, 2.6, 1.9, m), -2, 0, 0), at(box(.12, 2.6, 1.9, m), 2, 0, 0), at(rbox(4.5, .5, 2.4, 0xc07a42, .05), 0, 1.45, 0)); const s = sign(2.9, .85, [['CHIMNEY', 98, '#7a1a24']], { bg: '#fff4dc' }); s.position.set(0, .1, 1.1); g.add(s); return g; }
export function fan() { const g = grp(at(cyl(.7, .85, .2, 0x4dabf7, 24), 0, .1, 0), at(cyl(.1, .1, 1.5, 0xffffff), 0, .9, 0)); const b = new THREE.Group(); for (let i = 0; i < 4; i++) { const w = rbox(.42, .95, .06, 0xffd43b, .03); w.position.y = .52; const p = grp(w); p.rotation.z = i * PI / 2; b.add(p); } b.position.set(0, 2.1, .15); g.add(b); for (const r of [1.15, .75]) { const t = mesh(new THREE.TorusGeometry(r, .045, 8, 36), M(0xffffff)); t.position.set(0, 2.1, .28); g.add(t); } g.add(at(sph(.2, 0xff4d5e), 0, 2.1, .25)); g.b = b; return g; }
export function cookies() { const g = grp(at(cyl(1.3, .9, .14, 0xffffff, 32), 0, .07, 0)); const r = seededRand(3); for (let i = 0; i < 7; i++) { const c = grp(cyl(.44, .46, .16, 0xc98544, 20)); for (let k = 0; k < 5; k++) c.add(at(sph(.075, 0x3a2012, {}, 8), (r() - .5) * .55, .09, (r() - .5) * .55)); c.position.set(i < 6 ? Math.cos(i * 1.05) * .68 : 0, .24 + (i % 2) * .14 + (i === 6 ? .2 : 0), i < 6 ? Math.sin(i * 1.05) * .68 : 0); c.rotation.set(r() * .3, r() * 3, r() * .3); g.add(c); } return g; }
export function mailbox() { const g = grp(at(rbox(.24, 2.0, .24, 0x8a5322, .05), 0, 1, 0), at(rbox(1.5, 1.1, 1.7, 0x3f8efc, .4), 0, 2.4, 0), at(rbox(.12, .8, .12, 0xff4d5e, .04), .82, 2.9, 0), at(rbox(.12, .3, .5, 0xff4d5e, .04), .82, 3.2, .1)); const s = sign(1.35, .56, [['SANTA', 100]], { bg: '#ffffff' }); s.position.set(0, 2.42, .88); g.add(s); return g; }
export function envelope() { const g = grp(rbox(1.5, 1.0, .07, 0xfff8e6, .03)); const f = new THREE.Mesh(new THREE.PlaneGeometry(1.44, .94), new THREE.MeshStandardMaterial({ roughness: .9, map: canvasTex(720, 470, (c, w, h) => { c.fillStyle = '#fff8e6'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e8c9a0'; c.lineWidth = 8; c.beginPath(); c.moveTo(0, 0); c.lineTo(w / 2, h * .5); c.lineTo(w, 0); c.stroke(); c.fillStyle = '#e0313f'; c.beginPath(); c.arc(w / 2 - 34, h * .5, 42, 0, 7); c.arc(w / 2 + 34, h * .5, 42, 0, 7); c.fill(); c.beginPath(); c.moveTo(w / 2 - 74, h * .54); c.lineTo(w / 2, h * .72); c.lineTo(w / 2 + 74, h * .54); c.fill(); }) })); f.position.z = .045; g.add(f); return g; }
export function butter() { return grp(at(rbox(1.7, .12, 1.0, 0xffffff, .05), 0, .06, 0), at(rbox(1.3, .55, .7, 0xffe15a, .08, { roughness: .2 }), 0, .38, 0)); }
export function stars() { const N = 500, r = seededRand(7), a = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const u = r() * 6.283, v = r() * 1.3 - .15; a[i * 3] = Math.cos(u) * Math.cos(v) * 380; a[i * 3 + 1] = Math.sin(v) * 380; a[i * 3 + 2] = Math.sin(u) * Math.cos(v) * 380; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 2.4, fog: false })); p.frustumCulled = false; return p; }
