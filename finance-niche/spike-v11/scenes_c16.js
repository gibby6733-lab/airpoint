// shared helpers for videos 16-20
export const rot = (m, ax, v) => { m.rotation[ax] = v; return m; };
export const lights = (g, L, pc, pi, pp, sc, si, sp, t = [0, 2, -4]) => { const { THREE } = L; const pl = new THREE.PointLight(pc, pi, 18, 2); pl.position.set(...pp); g.add(pl); const s = new THREE.SpotLight(sc, si, 50, .8, .9, 2); s.position.set(...sp); s.target.position.set(...t); s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -.0004; g.add(s, s.target); };
export const banner = (L, g, txt, w, h, bg, fg, y, bar = '#7a5a2a', x = 0) => { const { K, B } = L; const sg = K.sign(txt, w, h, bg, fg, false, 100); sg.position.set(x, y, -9.5); g.add(sg); g.add(B(w + .4, h + .4, .14, bar, x, y, -9.6, { roughness: .4, metalness: .5 })); };
export const timber = (L, g, x, z, w, h, col = '#d8c8a0') => { const { B } = L; g.add(B(w, h, 1.6, col, x, h / 2, z, { roughness: .9 })); for (let i = 0; i <= 4; i++) g.add(B(.18, h, 1.66, '#3a2412', x - w / 2 + i * w / 4, h / 2, z)); for (const y of [h * .33, h * .66]) g.add(B(w, .18, 1.66, '#3a2412', x, y, z)); g.add(B(w + .6, .3, 2.0, '#4a2a1a', x, h + .15, z)); };
export const lamp = (L, g, x, y, z, col = '#ffd890') => { const { THREE, mk, K } = L; g.add(mk(new THREE.SphereGeometry(.26, 12, 10), K.glow(col, .9), null, x, y, z)); };
export const add = (g, m) => (g.add(m), m);
