// STYLE B — cinematic 3D office. Per-scene light/grade presets, real DoF, bloom, dust.  window.renderB(shotIndex, t)
import * as THREE from 'three';
import { EffectComposer } from '/node_modules/three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '/node_modules/three/examples/jsm/postprocessing/RenderPass.js';
import { BokehPass } from '/node_modules/three/examples/jsm/postprocessing/BokehPass.js';
import { UnrealBloomPass } from '/node_modules/three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { GTAOPass } from '/node_modules/three/examples/jsm/postprocessing/GTAOPass.js';
import { ShaderPass } from '/node_modules/three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from '/node_modules/three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from '/node_modules/three/examples/jsm/environments/RoomEnvironment.js';
import { makeChar, std, box } from './rig.js';
import * as S from './sets.js';
import * as SC from './scenes.js';
import * as MO from './motion.js';
import { RBox, upgradeScene } from './look.js';
import * as ARM from './arms.js';
import * as SB_ from './scenes_batt.js';
import * as SN_ from './scenes_night.js';

const QP = new URLSearchParams(location.search), W = +(QP.get('w') || 720), H = +(QP.get('h') || 1280), canvas = document.getElementById('gl'), cap = document.getElementById('cap').getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); renderer.localClippingEnabled = true;
renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
const pm = new THREE.PMREMGenerator(renderer), envTex = pm.fromScene(new RoomEnvironment(), .04).texture;
const cam = new THREE.PerspectiveCamera(40, W / H, .1, 200);

// ---- light + grade presets (the story is told by mood) ----
const LOOK = {
  hookRed:   { bg: '#1a0805', fog: ['#3a0f06', 8, 30], hemi: ['#ff7a40', '#2a0a06', .12], key: ['#ff9055', 1.5, [-3, 4, 4]], rim: ['#ff3a20', 1.1, [3, 3, -3]], exp: 1.0, bloom: [.35, .6, 1.1], env: .05 },
  dawnClear: { bg: '#f7c79a', fog: ['#f6d9bb', 90, 420], hemi: ['#ffe9d0', '#8a7560', .45], key: ['#ffe2b8', 1.7, [16, 14, 8]], rim: ['#ffd0a0', .6, [10, 4, -10]], exp: 1.0, bloom: [.08, .4, 3.0], env: .2 },
  hall:   { bg: '#8a8f96', fog: ['#9aa0a8', 25, 90], hemi: ['#cfd8e4', '#5a5348', .5], key: ['#fff0d8', 1.5, [-4, 8, 5]], rim: ['#9ab8d8', .6, [5, 3, -4]], exp: .95, bloom: [.25, .7, 1.4], env: .12 },
  officeGold:{ bg: '#e8c88a', fog: ['#e2c086', 10, 45], hemi: ['#fff0d0', '#b88a55', .28], key: ['#ffd9a0', 1.5, [-3, 6, 5]], rim: ['#ffe8c0', .7, [4, 3, -4]], exp: .95, bloom: [.3, .7, 1.3], env: .12 },
  greyOffice:{ bg: '#aab1ba', fog: ['#b3bac4', 8, 40], hemi: ['#e8eef6', '#6a707a', .3], key: ['#f4f6fa', 1.5, [-3, 6, 5]], rim: ['#dfe8f5', .7, [4, 3, -4]], exp: .95, bloom: [.2, .7, 1.4], env: .1 },
  nightBlue: { bg: '#0c1730', fog: ['#10203f', 6, 28], hemi: ['#4a68b8', '#0b1228', .12], key: ['#7f9ee8', .45, [-4, 5, 3]], rim: ['#6d8dff', .9, [4, 3, -3]], exp: 1.05, bloom: [.4, .7, 1.0], env: .05 },
};
const scene = new THREE.Scene(); scene.environment = envTex;
const hemi = new THREE.HemisphereLight(), key = new THREE.DirectionalLight(), rim = new THREE.DirectionalLight();
key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: .5, far: 40 }); key.shadow.bias = -.0004; key.shadow.normalBias = .03; key.shadow.radius = 4;
scene.add(hemi, key, key.target, rim);
function applyLook(n, focusPos) { const L = LOOK[n]; scene.background = new THREE.Color(L.bg); scene.fog = new THREE.Fog(L.fog[0], L.fog[1], L.fog[2]); hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2]; key.color.set(L.key[0]); key.intensity = L.key[1]; key.position.set(...L.key[2]).add(focusPos); key.target.position.copy(focusPos); rim.color.set(L.rim[0]); rim.intensity = L.rim[1]; rim.position.set(...L.rim[2]).add(focusPos); rim.target = key.target; renderer.toneMappingExposure = L.exp; scene.environmentIntensity = L.env; bloom.strength = L.bloom[0]; bloom.radius = L.bloom[1]; bloom.threshold = L.bloom[2]; }

// ---- post: render -> DoF (bokeh) -> bloom -> filmic output ----
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 })); composer.setPixelRatio(1); composer.setSize(W, H);
composer.addPass(new RenderPass(scene, cam));
// ---- opt-in render polish (see .claude/skills/render-polish): ?polish=ao,grade  &aoi=.45 &aor=.22 ----
const POL = QP.get('polish') || ''; let gtao = null; if (POL.includes('ao')) { gtao = new GTAOPass(scene, cam, W, H); gtao.output = GTAOPass.OUTPUT.Default; gtao.blendIntensity = +(QP.get('aoi')||.45); gtao.updateGtaoMaterial({ radius: +(QP.get('aor')||.22), distanceExponent: 1.4, thickness: 1.2, scale: 1.2, samples: 12, distanceFallOff: 1, screenSpaceRadius: false }); gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 }); composer.addPass(gtao); }
const bokeh = new BokehPass(scene, cam, { focus: 6, aperture: .0004, maxblur: .02 }); composer.addPass(bokeh);
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), .5, .8, .8); composer.addPass(bloom); composer.addPass(new OutputPass());
let gradeU = null; if (POL.includes('grade')) { const gp = new ShaderPass({ uniforms: { tDiffuse: { value: null }, tint: { value: new THREE.Vector3(1, 1, 1) }, sunUv: { value: new THREE.Vector2(.5, 1.2) }, rays: { value: .2 }, ca: { value: 1 }, sat: { value: 1.08 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse; uniform vec3 tint; uniform vec2 sunUv; uniform float rays, ca, sat; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  vec3 S(vec2 uv){ vec2 d=uv-.5; float k=ca*.0035*dot(d,d)*4.; return vec3(texture2D(tDiffuse,uv+d*k).r, texture2D(tDiffuse,uv).g, texture2D(tDiffuse,uv-d*k).b); }
  void main(){ vec3 c=S(vUv); float l=dot(c,vec3(.299,.587,.114)); c=mix(vec3(l),c,sat);
    c=mix(c*vec3(1.03,1.0,.96), c*vec3(.96,1.0,1.05), (1.-smoothstep(.0,.45,l))*.6); c*=tint; c=(c-.5)*1.06+.5;
    // light shafts + halation: radial streaks from bright pixels toward the light
    vec2 dl=(sunUv-vUv)/28.; vec2 uv=vUv+dl*h(vUv*vec2(1080.,1920.)+1.7); float w=1.; vec3 acc=vec3(0.); for(int i=0;i<28;i++){ uv+=dl; vec3 s=texture2D(tDiffuse,uv).rgb; float ls=dot(s,vec3(.299,.587,.114)); acc+=s*smoothstep(.86,1.,ls)*w; w*=.94; }
    c+=acc/28.*rays*.7*vec3(1.,.93,.78); c*=1.06; float hl=smoothstep(.9,1.3,dot(c,vec3(.299,.587,.114))); c+=hl*vec3(.07,.02,0.);
    vec2 q=vUv-.5; q.x*=.75; float v=smoothstep(.85,.2,length(q)); c*=mix(.8,1.,v); c+=(h(vUv*vec2(1080.,1920.))-.5)*.022; gl_FragColor=vec4(c,1.); }` }); composer.addPass(gp); gradeU = gp.uniforms; }
const LOOKGRADE = { hookRed: [[1.06, .96, .92], .1], dawnClear: [[1.04, 1.0, .95], .12], hall: [[1.0, 1.0, 1.0], .15], officeGold: [[1.05, 1.0, .93], .3], greyOffice: [[.97, 1.0, 1.04], .12], nightBlue: [[.93, .98, 1.08], .08], cabin: [[1.05, 1.0, .94], .22], storm: [[.94, .98, 1.04], .15] };

// ---- shots ----
function officeRoom(g, o = {}) {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 60), new THREE.MeshStandardMaterial({ map: S.parquet(), roughness: .32, metalness: .05, envMapIntensity: .6 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.material.map.wrapS = floor.material.map.wrapT = THREE.RepeatWrapping; floor.material.map.repeat.set(14, 21); g.add(floor);
  const gw = S.glassWall(-16, 30, 8, o.sky); if (o.sky) gw.userData.night = true; g.userData.sky = gw.children[0]; g.add(gw); { const pb = S.parisBlock(!!(o.sky && o.sky[0] < '#5')), pb2 = S.parisBlock(!!(o.sky && o.sky[0] < '#5')); pb.position.set(0, 0, -23); pb2.position.set(6, 0, -42); pb2.scale.setScalar(1.5); g.add(pb, pb2); const ef = S.eiffel(); ef.position.set(9, 0, -60); ef.scale.setScalar(2.2); g.add(ef); } S.lightStrips(g, 6, 2, 4.2, 5.4);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(40, 60), std('#d9d2c4')); ceil.rotation.x = Math.PI / 2; ceil.position.y = 5.6; g.add(ceil);
  for (let r = 0; r < 4; r++) for (const x of [-5, 0, 5]) if (!(r === 0 && x === 0)) { const d = S.desk(); d.position.set(x, 0, -3 - r * 3.4); g.add(d); const it = S.deskItems({ lamp: 0 }); it.position.set(x, d.userData.top, -3 - r * 3.4); g.add(it); g.add(S.chair(x + .2, -2.2 - r * 3.4, Math.PI)); }
  g.add(S.plant(-6.5, -2, 1.6)); g.add(S.plant(6.8, -6, 1.8)); g.add(S.plant(-7, -11, 1.5)); g.add(S.plant(3.6, 0, 1.2));
  const board = box(1.6, 1.1, .08, std('#15171c'), 6.4, 2.2, -9); g.add(board); for (let i = 0; i < 4; i++) g.add(box(.2, .2 + i * .18, .02, std('#3d7fd9', { emissive: '#1d4fa0', emissiveIntensity: .8 }), 5.95 + i * .3, 1.8 + (.2 + i * .18) / 2, -8.95));
  for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(40, 8), std('#e6dcc8', { roughness: .8 })); w.rotation.y = -sx * Math.PI / 2; w.position.set(sx * 8.2, 4, -6); g.add(w); }
  g.add(S.perfumeShelf(-4.2, -14.6, 0)); g.add(S.perfumeShelf(4.4, -14.6, 0)); g.add(S.perfumeShelf(-7.6, -8, Math.PI / 2)); g.add(S.perfumeShelf(7.6, -10, -Math.PI / 2)); for (const [x, z] of [[-2.5, -5], [2.5, -9], [-2.5, -13], [3, -3]]) g.add(S.pendant(x, 4.1, z));
  const c = S.clock(10, 8, .55); c.position.set(-3.5, 3.6, -15.5); g.add(c);
}
const SHOTS = [
  { look: 'hookRed', word: 'IMPOSSIBLE', build(g) { const f = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), std('#2a0d08', { roughness: .9 })); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; g.add(f);
      const win = new THREE.Mesh(new THREE.PlaneGeometry(30, 14), new THREE.MeshBasicMaterial({ map: S.skyline('#ff6a2a', '#7a1a0c'), fog: false, transparent: true, opacity: .9 })); win.position.set(0, 6, -12); g.add(win);
      const desk = box(7, 1.1, 2.6, std('#1e1512', { roughness: .4 }), 0, .55, 0); g.add(desk); const btn = S.bigButton(); btn.position.set(0, 1.1, .5); g.add(btn);
      const sign = new THREE.Mesh(new RBox(2.8, .9, .1), new THREE.MeshStandardMaterial({ map: S.labelTex('FIRE\nEMPLOYEE', '#e8e02a', '#c4141a', 512, 256, '900 112px "Arial Black", Impact, sans-serif'), emissive: '#aaa020', emissiveIntensity: .5, emissiveMap: null })); sign.position.set(0, .75, 1.6); sign.rotation.x = -.35; g.add(sign);
      const p = new THREE.PointLight('#ff2a10', 3.5, 9, 1.5); p.position.set(0, 2.2, 1.6); g.add(p);
      const hero = makeChar({ expr: 'worry', scale: 1 }); hero.position.set(0, 1.1, -.5); g.add(hero); g.userData.hero = hero;
      g.add(S.dust(160, [[-4, 0, -4], [4, 5, 5]], '#ffb070'));
      return { cam: { p: [.5, 2.3, 7.4], l: [0, 1.75, 0], fov: 36 }, focus: 7.9 }; } },
  { look: 'officeGold', word: 'WORK.', build(g) { officeRoom(g); const d = S.desk(3, 1.3); d.position.set(0, 0, 0); g.add(d); const it = S.deskItems({}); it.position.set(0, d.userData.top, .05); g.add(it); g.add(S.chair(0, -.9, 0));
      const hero = makeChar({ expr: 'shock' }); hero.position.set(0, 0, -.9); g.add(hero); g.userData.hero = hero;
      const mon = box(.9, .55, .04, std('#101216', { roughness: .2 }), -.9, d.userData.top + .55, -.35); g.add(mon);
      g.add(S.dust(260, [[-5, 0, -6], [5, 5, 6]], '#fff0c8'));
      return { cam: { p: [-.5, 2.1, 5.6], l: [0, 1.7, -.9], fov: 30 }, focus: 6.6 }; } },
  { look: 'nightBlue', word: 'SICK.', build(g) { officeRoom(g, { sky: ['#1a2c5a', '#0a1430'] }); const d = S.desk(3, 1.3); g.add(d); const it = S.deskItems({ lamp: 3 }); it.position.set(0, d.userData.top, .05); g.add(it); g.add(S.chair(0, -.9, 0));
      const hero = makeChar({ expr: 'sick', skin: '#dbe6f2' }); hero.position.set(0, 0, -.9); g.add(hero);
      g.add(S.dust(200, [[-5, 0, -6], [5, 5, 6]], '#9fb8ff'));
      return { cam: { p: [.9, 2.1, 5.9], l: [0, 1.65, -.9], fov: 30 }, focus: 6.9 }; } },
  { look: 'officeGold', word: '', build(g) { officeRoom(g); const d = S.desk(3, 1.3); d.position.set(0, 0, 1.5); g.add(d); const it = S.deskItems({}); it.position.set(0, d.userData.top, 1.55); g.add(it); g.add(S.chair(0, .6, 0)); g.add(S.dust(380, [[-6, 0, -14], [6, 5, 5]], '#fff0c8')); return { cam: { p: [0, 2.5, 5.2], l: [0, 1.7, -9], fov: 62 }, focus: 12, ap: .0009 }; } },
];
const built = SHOTS.map(s => { const g = new THREE.Group(); g.visible = false; scene.add(g); return { ...s, g, info: s.build(g) }; });

function caption(txt) { cap.clearRect(0, 0, W, H); cap.save(); cap.translate(W / 2, H * .66); cap.font = 'italic 900 50px "Arial Black", Impact, "DejaVu Sans", sans-serif'; cap.textAlign = 'center'; cap.textBaseline = 'middle'; cap.lineJoin = 'round'; cap.lineWidth = 11; cap.strokeStyle = '#000'; cap.fillStyle = '#fff'; cap.shadowColor = 'rgba(0,0,0,.5)'; cap.shadowBlur = 6; cap.strokeText(txt, 0, 0); cap.shadowColor = 'transparent'; cap.fillText(txt, 0, 0); cap.restore(); }
window.renderB = (i, t = 0) => {
  const s = built[i]; built.forEach(b => b.g.visible = false); s.g.visible = true; const c = s.info.cam;
  const sway = Math.sin(t * .6) * .12; cam.fov = c.fov; cam.position.set(c.p[0] + sway, c.p[1], c.p[2] - t * .05); cam.lookAt(...c.l); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  applyLook(s.look, new THREE.Vector3(...c.l)); bokeh.uniforms.focus.value = s.info.focus; bokeh.uniforms.aperture.value = window.AP ?? s.info.ap ?? .0032; bokeh.uniforms.maxblur.value = window.MB ?? .028;
  const hero = s.g.userData.hero || s.g.children.find(o => o.userData && o.userData.set); if (hero && hero.userData.set) hero.userData.set(hero.userData.expr, t);
  composer.render(); caption(s.word); return true;
};
window.ready = true;

// ---- animated clip v3: reference-style rhythm + posable arms, dialogue between characters, blurred foreground layering ----
const ease = x => x * x * (3 - 2 * x), clamp01 = x => Math.max(0, Math.min(1, x));
const clipRoom = new THREE.Group(); scene.add(clipRoom); officeRoom(clipRoom); clipRoom.visible = false;
const mk = () => { const g = new THREE.Group(); g.visible = false; scene.add(g); return g; };
const deskSet = (g) => { const d = S.desk(3, 1.3); g.add(d); const it = S.deskItems({}); it.position.set(0, d.userData.top, .05); g.add(it); g.add(S.chair(0, -.9, 0)); return d; };
const REST = [[-.58, .62, .1], [.58, .62, .1]];
const CS = [];
{ // 1: morning — hero greets a blurred coworker in the foreground
  const g = mk(); const d = deskSet(g); const lap = S.laptop(); lap.position.set(-.35, d.userData.top, -.05); g.add(lap);
  const hero = makeChar({ expr: 'happy', noLegs: true }); hero.position.set(0, .2, -.9); hero.rotation.y = -.15; g.add(hero);
  const fg = makeChar({ expr: 'smug', noLegs: true, suit: '#2e3a52', hair: '#1c120e', skin: '#f1d9b5', tie: '#8a2430', scale: 1.15 }); fg.position.set(-1.0, -.85, 2.3); fg.rotation.y = .5; g.add(fg); g.add(S.dust(240, [[-5, 0, -6], [5, 5, 6]], '#fff0c8'));
  CS.push({ g, hero, fg, look: 'officeGold', t0: 1.2, t1: 2.6, a: { p: [.5, 2.15, 6.2], l: [0, 1.95, -.9], fov: 36 }, b: { p: [.2, 2.1, 4.2], l: [-.1, 2.0, -.9], fov: 31 }, ex: () => 'happy', ap: .0032,
    arms: (lt, T) => lt < 1.2 ? [REST[0], [.78, 1.75 + Math.sin(T * 9) * .12, .25]] : [REST[0], REST[1]] }); }
{ // 2: boss unrolls the list at the hero (grey mood)
  const g = mk(); const d = deskSet(g); const hero = makeChar({ expr: 'deadpan', noLegs: true }); hero.position.set(-1.25, .2, -.5); hero.rotation.y = .5; hero.scale.setScalar(.95); g.add(hero);
  const boss = makeChar({ expr: 'grit', mustache: true, suit: '#6e1522', stripe: '#a8424f', lapel: '#4a0e16', tie: '#d9a93a', hair: '#1c120e', skin: '#f4e2c0', scale: 1.2 }); boss.position.set(1.3, 0, 1.25); boss.rotation.y = -.5; g.add(boss);
  const sc = S.scroll(.6); g.add(sc);
  CS.push({ g, hero, boss, sc, look: 'greyOffice', scT: 0, t0: 2.6, t1: 4.2, a: { p: [.5, 2.4, 10.6], l: [.35, 1.75, 0], fov: 42 }, b: { p: [.55, 2.35, 9.4], l: [.45, 1.9, 0], fov: 40 }, ex: (lt) => lt < 1.3 ? 'deadpan' : 'worry', ap: .0022,
    arms: (lt, T) => lt < 1.3 ? [REST[0], REST[1]] : [[-.12, 1.5, .62], [.15, 1.42, .6]],
    bossArms: (lt, T) => [[-.95, 1.25 + Math.sin(T * 3.2) * .12, .65], [.72, 1.55 + Math.min(1, lt / .5) * .5 + Math.sin(T * 2.4) * .04, .5]] }); }
{ // 3: punch-in on hero, deadpan -> shock, hands to cheeks
  const g = mk(); const d = deskSet(g); const lap = S.laptop(); lap.position.set(-.8, d.userData.top, -.05); g.add(lap); const hero = makeChar({ expr: 'deadpan', noLegs: true }); hero.position.set(0, .2, -.9); g.add(hero);
  const fg = makeChar({ expr: 'smug', noLegs: true, suit: '#33405a', hair: '#3b2416', skin: '#efd2ab', tie: '#2d8a5b', scale: 1.1 }); fg.position.set(1.0, -.85, 1.9); fg.rotation.y = -.5; g.add(fg); g.add(S.dust(240, [[-5, 0, -6], [5, 5, 6]], '#fff0c8'));
  CS.push({ g, hero, fg, look: 'officeGold', t0: 5.2, t1: 6.4, a: { p: [0, 2.15, 5.2], l: [0, 1.9, -.9], fov: 32 }, b: { p: [0, 2.05, 3.4], l: [0, 2.0, -.9], fov: 30 }, ex: (lt) => lt < .75 ? 'deadpan' : 'shock', ap: .0032,
    arms: (lt, T) => lt < .75 ? [REST[0], REST[1]] : [[-.74, 1.85 + Math.sin(T * 14) * .02, .3], [.74, 1.85 + Math.sin(T * 14 + 1) * .02, .3]] }); }
{ // 4: macro clock, hung from the ceiling on a cord
  const g = mk(); const clk = S.clock(9, 58, .62); clk.position.set(0, 3.1, -1.2); g.add(clk); const cord = box(.02, 5.6 - 3.72, .02, std('#222'), 0, 3.72 + (5.6 - 3.72) / 2, -1.2); g.add(cord); g.add(S.dust(200, [[-3, 1, -4], [3, 4, 1]], '#fff0c8'));
  CS.push({ g, clk, look: 'officeGold', t0: 6.4, t1: 7.4, a: { p: [0, 3.0, 4.6], l: [0, 3.1, -1.2], fov: 30 }, b: { p: [0, 3.0, 3.6], l: [0, 3.1, -1.2], fov: 27 }, ex: () => null, ap: .0032 }); }

const mkBoss = () => makeChar({ expr: 'grit', mustache: true, suit: '#6e1522', stripe: '#a8424f', lapel: '#4a0e16', tie: '#d9a93a', hair: '#1c120e', skin: '#f4e2c0', scale: 1.2 });
{ // 5: boss close-up, list open, laying down rule one
  const g = mk(); const d = deskSet(g); const boss = mkBoss(); boss.position.set(.9, 0, 1.25); boss.rotation.y = -.3; g.add(boss); const sc = S.scroll(.6); g.add(sc);
  const hero = makeChar({ expr: 'worry', noLegs: true }); hero.position.set(-1.6, .2, -1.4); hero.rotation.y = .5; g.add(hero); g.add(S.dust(200, [[-5, 0, -6], [5, 5, 6]], '#e8e8f0'));
  CS.push({ g, hero, boss, sc, scT: -3, look: 'greyOffice', t0: 7.4, t1: 8.8, a: { p: [-.2, 2.4, 6.6], l: [.55, 2.1, .4], fov: 34 }, b: { p: [0, 2.35, 5.6], l: [.6, 2.15, .4], fov: 31 }, ex: () => 'worry', ap: .003, talkTo: 1.3,
    arms: () => [REST[0], REST[1]], bossArms: (lt, T) => [[-.95, 1.45 + Math.sin(T * 4) * .15, .65], [.72, 1.9, .5]] }); }
{ // 6: macro coffee on the desk
  const g = mk(); const d = deskSet(g); g.add(S.dust(160, [[-3, 1, -3], [3, 3, 2]], '#fff0c8'));
  CS.push({ g, look: 'officeGold', t0: 9.8, t1: 11.0, a: { p: [1.5, d.userData.top + .9, 2.6], l: [.7, d.userData.top + .15, .05], fov: 30 }, b: { p: [1.1, d.userData.top + .55, 1.9], l: [.7, d.userData.top + .15, .05], fov: 24 }, ex: () => null, ap: .004 }); }
{ // 7: hero sick, blurred coworker foreground
  const g = mk(); const d = deskSet(g); const hero = makeChar({ expr: 'sick', noLegs: true }); hero.position.set(0, .2, -.9); g.add(hero);
  const fg = makeChar({ expr: 'smug', noLegs: true, suit: '#2e3a52', hair: '#1c120e', skin: '#f1d9b5', tie: '#8a2430', scale: 1.15 }); fg.position.set(-1.05, -.85, 2.2); fg.rotation.y = .5; g.add(fg); g.add(S.dust(200, [[-5, 0, -6], [5, 5, 6]], '#e8e8f0'));
  CS.push({ g, hero, fg, look: 'greyOffice', t0: 11.0, t1: 12.2, a: { p: [0, 2.1, 4.6], l: [0, 1.95, -.9], fov: 32 }, b: { p: [0, 2.0, 3.6], l: [0, 1.95, -.9], fov: 29 }, ex: (lt) => lt < .8 ? 'worry' : 'sick', ap: .0032,
    arms: (lt, T) => [[-.2, 1.1 + Math.sin(T * 5) * .03, .6], [.2, 1.1, .6]] }); }
{ // 8: wide, boss delighted, hero slumped
  const g = mk(); const d = deskSet(g); const hero = makeChar({ expr: 'sick', noLegs: true }); hero.position.set(-1.35, .2, -.6); hero.rotation.y = .45; hero.scale.setScalar(.95); g.add(hero);
  const boss = mkBoss(); boss.position.set(1.9, 0, 1.25); boss.rotation.y = -.5; g.add(boss); g.add(S.dust(200, [[-5, 0, -6], [5, 5, 6]], '#fff0c8'));
  CS.push({ g, hero, boss, bossEx: () => 'happy', talkTo: 0, look: 'officeGold', t0: 13.2, t1: 15.0, a: { p: [.6, 2.5, 11.4], l: [.5, 1.8, 0], fov: 42 }, b: { p: [.7, 2.35, 10.2], l: [.6, 1.85, 0], fov: 40 }, ex: () => 'sick', ap: .0022,
    arms: () => [REST[0], REST[1]], bossArms: (lt, T) => [[-.9, 1.9 + Math.sin(T * 6) * .1, .4], [.9, 1.9 + Math.sin(T * 6 + 1) * .1, .4]] }); }
{ // A: high wide establishing
  const g = mk(); const d = deskSet(g); const hero = makeChar({ expr: 'happy', noLegs: true }); hero.position.set(0, .2, -.9); g.add(hero);
  const ex = [[-3.2, -4], [3.4, -6], [-2.4, -8.5], [2.2, -11]].map(([x, z], i) => { const c = makeChar({ expr: 'deadpan', noLegs: true, suit: ['#2e3a52', '#3b3f4a', '#4a3a55', '#2f4a45'][i], tie: ['#8a2430', '#2d8a5b', '#d9a93a', '#8a2430'][i], hair: ['#1c120e', '#6a4a2a', '#2a1c14', '#8a8a8a'][i] }); c.position.set(x, .2, z); c.rotation.y = x < 0 ? .5 : -.5; g.add(c); return c; });
  g.add(S.dust(240, [[-5, 0, -6], [5, 5, 6]], '#fff0c8'));
  CS.push({ g, hero, extras: ex, look: 'officeGold', t0: 0, t1: 1.2, a: { p: [4.5, 6.5, 11], l: [0, 1.4, -2.5], fov: 40 }, b: { p: [3, 5.2, 8.6], l: [0, 1.6, -1.6], fov: 38 }, ex: () => 'happy', ap: .0022, arms: () => [REST[0], REST[1]] }); }
{ // D: macro scroll checklist
  const g = mk(); const sc = S.scroll(.6); sc.position.set(0, 3.3, 0); g.add(sc); g.add(S.dust(160, [[-3, 0, -3], [3, 4, 2]], '#e8e8f0'));
  CS.push({ g, sc, solo: true, look: 'greyOffice', t0: 4.2, t1: 5.2, a: { p: [.3, 2.9, 3.0], l: [0, 2.7, 0], fov: 30 }, b: { p: [.2, 1.9, 2.6], l: [0, 1.7, 0], fov: 28 }, ex: () => null, ap: .003 }); }
{ // H: two coworkers facing each other, silent
  const g = mk(); const d = deskSet(g); const hero = makeChar({ expr: 'worry', noLegs: true }); hero.position.set(-.85, .2, 0); hero.rotation.y = .95; g.add(hero);
  const fg = makeChar({ expr: 'deadpan', noLegs: true, suit: '#33405a', hair: '#3b2416', skin: '#efd2ab', tie: '#2d8a5b' }); fg.position.set(.85, .2, 0); fg.rotation.y = -.95; g.add(fg); g.add(S.dust(200, [[-5, 0, -6], [5, 5, 6]], '#e8e8f0'));
  CS.push({ g, hero, fg, look: 'greyOffice', t0: 8.8, t1: 9.8, a: { p: [0, 2.0, 5.6], l: [0, 1.9, 0], fov: 30 }, b: { p: [0, 1.95, 4.6], l: [0, 1.9, 0], fov: 28 }, ex: () => 'worry', ap: .0022, arms: (lt, T) => [[-.2, 1.0, .6], [.2, 1.0 + Math.sin(T * 6) * .03, .6]] }); }
{ // K: they quit — workers walk toward camera carrying boxes
  const g = mk(); const ex = [[-.9, -4.5], [0, -3.2], [.95, -5.8]].map(([x, z], i) => { const c = makeChar({ expr: i == 1 ? 'sick' : 'worry', noLegs: true, suit: ['#2e3a52', '#3b3f4a', '#4a3a55'][i], tie: ['#8a2430', '#2d8a5b', '#d9a93a'][i], hair: ['#1c120e', '#6a4a2a', '#2a1c14'][i] }); c.position.set(x, .2, z); c.userData.z0 = z; c.add(box(.6, .42, .4, std('#b88a52'), 0, 1.0, .5)); g.add(c); return c; });
  g.add(S.dust(200, [[-4, 0, -6], [4, 5, 3]], '#e8e8f0'));
  CS.push({ g, extras: ex, walk: true, look: 'greyOffice', t0: 12.2, t1: 13.2, a: { p: [0, 1.7, 3.2], l: [0, 1.8, -3], fov: 38 }, b: { p: [0, 1.7, 3.0], l: [0, 1.8, -3], fov: 36 }, ex: () => null, ap: .003 }); }
const CWORDS = [['MORNING.', 0, 1.2], ['NEW BOSS.', 1.2, 2.6], ['HE BRINGS', 2.6, 3.4], ['THE LIST.', 3.4, 4.2], ['REAL', 4.2, 5.2], ['WORK.', 5.2, 6.4], ['TEN', 6.4, 6.9], ["O'CLOCK.", 6.9, 7.4], ['RULE ONE:', 7.4, 8.1], ['NO TALKING.', 8.1, 8.8], ['NOT A WORD.', 8.8, 9.8], ['NO COFFEE.', 9.8, 11.0], ['BY DAY TWO', 11.0, 12.2], ['THEY QUIT.', 12.2, 13.2], ['WELCOME', 13.2, 14.0], ['ABOARD.', 14.0, 15.0]];
window.CLIP_END = 15.0;
const hv = new THREE.Vector3();
window.renderClip = (T) => {
  const s = CS.find(x => T >= x.t0 && T < x.t1) || CS.reduce((a, b) => b.t1 > a.t1 ? b : a), lt = T - s.t0, dur = s.t1 - s.t0, k = ease(clamp01(lt / (dur * .8)));
  built.forEach(b => b.g.visible = false); CS.forEach(x => x.g.visible = x === s); clipRoom.visible = true;
  const P = new THREE.Vector3(...s.a.p).lerp(new THREE.Vector3(...s.b.p), k), Lk = new THREE.Vector3(...s.a.l).lerp(new THREE.Vector3(...s.b.l), k);
  P.x += Math.sin(T * .9) * .06; P.y += Math.sin(T * 1.3) * .025; cam.fov = s.a.fov + (s.b.fov - s.a.fov) * k; cam.position.copy(P); cam.lookAt(Lk); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  applyLook(s.look, Lk); const sky = clipRoom.userData.sky; if (sky) sky.material.color.set(s.look === 'greyOffice' ? '#8f98a6' : '#ffffff');
  bokeh.uniforms.focus.value = Math.max(1, P.distanceTo(Lk)); bokeh.uniforms.aperture.value = s.ap; bokeh.uniforms.maxblur.value = .028;
  const act = (h, i, amp = 1) => { const bob = Math.sin(T * 2.2 + i) * .02 * amp; h.position.y = (h.userData.y0 ??= h.position.y) + Math.max(0, bob); h.rotation.z = Math.sin(T * 1.6 + i) * .03 * amp; h.rotation.y = (h.userData.ry0 ??= h.rotation.y) + Math.sin(T * .8 + i) * .05 * amp; const br = 1 + Math.sin(T * 2.2 + i) * .008, sc0 = (h.userData.s0 ??= h.scale.x); h.scale.set(sc0 * br, sc0 / br, sc0 * br); };
  const arms = (h, L, R) => { const bx = Math.sin(T * 2.2) * .012; h.userData.arm(0, L[0], L[1] + bx, L[2]); h.userData.arm(1, R[0], R[1] + bx, R[2]); };
  if (s.hero) { act(s.hero, 0); const ex = s.ex(lt), prev = s.hero.userData.expr; s.hero.userData.set(ex, T, 0); if (prev !== ex && lt > .1) s.hero.userData.kick = lt; const kk = s.hero.userData.kick != null ? Math.max(0, 1 - (lt - s.hero.userData.kick) / .25) : 0; if (kk > 0) { s.hero.position.y += kk * .08; s.hero.scale.multiplyScalar(1 + kk * .05); } const a = s.arms ? s.arms(lt, T) : [REST[0], REST[1]]; arms(s.hero, a[0], a[1]); }
  if (s.boss) { act(s.boss, 2, 1.4); const talk = (Math.sin(T * 17) * .5 + .5) * (lt > .15 && lt < (s.talkTo ?? 2.0) ? 1 : 0); s.boss.userData.set(s.bossEx ? s.bossEx(lt) : 'grit', T, talk); const a = s.bossArms(lt, T); arms(s.boss, a[0], a[1]); hv.set(.74, 1.98 + Math.sin(T * 2.4) * .04, .52); s.boss.localToWorld(hv); if (s.sc) s.sc.position.copy(hv); if (s.sc) { s.sc.rotation.y = s.boss.rotation.y; s.sc.userData.setLen(2.6 * ease(clamp01((lt - (s.scT ?? .35)) / 1.3))); } }
  if (s.extras) s.extras.forEach((h, i) => { act(h, i + 5); if (s.walk) { h.position.z = h.userData.z0 + lt * 2.0; h.position.y = .2 + Math.abs(Math.sin(T * 7 + i)) * .06; arms(h, [-.4, 1.0, .55], [.4, 1.0, .55]); h.userData.set(i == 1 ? 'sick' : 'worry', T, 0); } else { h.userData.set('deadpan', T, 0); arms(h, REST[0], REST[1]); } });
  if (s.solo && s.sc) s.sc.userData.setLen(1.2 + 2.8 * ease(clamp01(lt / .9)));
  if (s.fg) { act(s.fg, 4, 1.3); const nod = Math.sin(T * 4) * .04; s.fg.userData.set(s.look === 'greyOffice' ? 'deadpan' : 'smug', T, 0); s.fg.rotation.x = nod; }
  if (s.clk) { const q = 9 * 60 + 58 + lt / dur * 2.05; s.clk.userData.setTime(q / 60, q % 60, (lt * 14) % 60); s.clk.rotation.z = Math.sin(T * 2.2) * .02; }
  s.g.children.forEach(o => { if (o.isPoints) { o.position.y = Math.sin(T * .5 + o.id) * .25 + (T % 8) * .04; o.position.x = Math.sin(T * .3) * .2; } });
  composer.render(); const w = CWORDS.find(w => T >= w[1] && T < w[2]); const age = w ? T - w[1] : 0; cap.clearRect(0, 0, W, H);
  if (w) { cap.save(); const pop = age < .12 ? .8 + ease(age / .12) * .2 : 1; cap.translate(W / 2, H * .66); cap.scale(pop, pop); cap.font = 'italic 900 38px "Arial Black", Impact, "DejaVu Sans", sans-serif'; cap.textAlign = 'center'; cap.textBaseline = 'middle'; cap.lineJoin = 'round'; cap.lineWidth = 9; cap.strokeStyle = '#000'; cap.fillStyle = '#fff'; cap.shadowColor = 'rgba(0,0,0,.5)'; cap.shadowBlur = 5; cap.strokeText(w[0], 0, 0); cap.shadowColor = 'transparent'; cap.fillText(w[0], 0, 0); cap.restore(); }
  return true;
};

// ======================= STORY: THE COMET WINDOW (silent preview) =======================
// Run with FN=renderComet node renderBclip.js <dir> <a> <b>.  Cuts/captions are timed from comet/words.json (word starts).
Object.assign(LOOK, {
  dawn:   { bg: '#f7c79a', fog: ['#f3c9a2', 40, 190], hemi: ['#ffe3c4', '#8a7a6a', .38], key: ['#ffd2a0', 1.7, [-8, 6, 6]], rim: ['#ffb27a', .9, [6, 3, -5]], exp: .95, bloom: [.3, .7, 1.3], env: .12 },
  skyDay: { bg: '#8fc4f0', fog: ['#cfe6fb', 60, 260], hemi: ['#ffffff', '#9fb4cc', .5], key: ['#fff4e0', 1.9, [-6, 8, 6]], rim: ['#cfe6ff', .7, [5, 3, -5]], exp: .95, bloom: [.25, .7, 1.4], env: .14 },
  cabin:  { bg: '#cdbf9f', fog: ['#cbbd9d', 14, 70], hemi: ['#fff1d8', '#8a7458', .45], key: ['#ffe6bd', 1.3, [-1, 2.6, 3]], rim: ['#ffffff', .4, [1, 2, -3]], exp: .95, bloom: [.25, .7, 1.4], env: .12 },
  storm:  { bg: '#4a525c', fog: ['#555d68', 14, 80], hemi: ['#9aa6b4', '#3a4048', .32], key: ['#cfd8e4', 1.0, [-4, 6, 4]], rim: ['#7f8fa6', .8, [5, 3, -4]], exp: .95, bloom: [.2, .7, 1.4], env: .08 },
});
const ctex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const skyTex = (top, mid, bot) => ctex(16, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(.55, mid); g.addColorStop(1, bot); c.fillStyle = g; c.fillRect(0, 0, w, h); });
const cloudTex = ctex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.55, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
let rs = 7; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
function clouds(g, n, [x0, y0, z0], [x1, y1, z1], col = '#ffffff', sz = [8, 18], op = .92) { const grp = new THREE.Group(); for (let i = 0; i < n; i++) { const cx = x0 + rnd() * (x1 - x0), cy = y0 + rnd() * (y1 - y0), cz = z0 + rnd() * (z1 - z0), s0 = sz[0] + rnd() * (sz[1] - sz[0]); for (let k = 0; k < 5; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, color: col, transparent: true, opacity: op, fog: false, depthWrite: false })); sp.position.set(cx + (rnd() - .5) * s0 * .9, cy + (rnd() - .4) * s0 * .25, cz + (rnd() - .5) * 2); const s = s0 * (.5 + rnd() * .6); sp.scale.set(s, s * .6, 1); grp.add(sp); } } g.add(grp); return grp; }
function hat(c, col = '#3a3430') { const h = new THREE.Group(); const m = std(col, { roughness: .8 }); const cr = new THREE.Mesh(new THREE.CylinderGeometry(.36, .42, .3, 28), m), br = new THREE.Mesh(new THREE.CylinderGeometry(.74, .74, .04, 36), m), bd = new THREE.Mesh(new THREE.CylinderGeometry(.435, .435, .08, 28), std('#1a1614')); cr.position.y = .15; bd.position.y = .06; h.add(cr, br, bd); h.position.set(0, 2.5, -.02); h.rotation.x = -.16; c.add(h); c.userData.hat = h; return h; }
const person = (o = {}) => { const c = makeChar({ noLegs: true, ...o }); if (o.hat) hat(c, o.hat); return c; };
// ---- the Comet airliner (nose toward +x) ----
const fanTex = ctex(256, 256, (c, w, h) => { c.fillStyle = '#07090c'; c.fillRect(0, 0, w, h); const cx = w / 2, cy = h / 2; const rg = c.createRadialGradient(cx, cy, 10, cx, cy, 124); rg.addColorStop(0, '#3a3f48'); rg.addColorStop(.7, '#12151a'); rg.addColorStop(1, '#000'); c.fillStyle = rg; c.beginPath(); c.arc(cx, cy, 124, 0, 7); c.fill(); for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; c.save(); c.translate(cx, cy); c.rotate(a); const bg = c.createLinearGradient(0, 0, 118, 0); bg.addColorStop(0, '#8b929c'); bg.addColorStop(1, '#2a2f37'); c.fillStyle = bg; c.beginPath(); c.moveTo(14, -4); c.quadraticCurveTo(70, -26, 118, -10); c.lineTo(118, 4); c.quadraticCurveTo(70, -8, 14, 6); c.closePath(); c.fill(); c.restore(); } c.strokeStyle = '#555c66'; c.lineWidth = 6; c.beginPath(); c.arc(cx, cy, 122, 0, 7); c.stroke(); });
function comet() {
  const g = new THREE.Group();
  const WH = new THREE.Color('#f5f7f9'), SV = new THREE.Color('#a9b0b9');
  // fuselage: smooth lathe profile (tail -> nose), white top / polished silver belly
  const prof = new THREE.CatmullRomCurve3([[-6.3, .04], [-5.8, .16], [-4.8, .42], [-3.4, .7], [-1.8, .9], [0, .96], [2.4, .96], [3.7, .91], [4.6, .8], [5.25, .6], [5.65, .34], [5.8, 0.01]].map(([x, r]) => new THREE.Vector3(r, x, 0))).getPoints(90).map(v => new THREE.Vector2(Math.max(.005, v.x), v.y));
  const fg = new THREE.LatheGeometry(prof, 72); fg.rotateZ(-Math.PI / 2); const pa = fg.attributes.position, col = new Float32Array(pa.count * 3);
  for (let i = 0; i < pa.count; i++) { const y = pa.getY(i), t = THREE.MathUtils.smoothstep(y, -.5, -.18), c = SV.clone().lerp(WH, t); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; } fg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const fus = new THREE.Mesh(fg, new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: .3, roughness: .24, clearcoat: .7, clearcoatRoughness: .15 })); fus.castShadow = true; g.add(fus);
  const R = x => { let best = .9; for (let i = 0; i < prof.length - 1; i++) if (prof[i].y <= x && prof[i + 1].y >= x) { const t = (x - prof[i].y) / (prof[i + 1].y - prof[i].y); best = prof[i].x + (prof[i + 1].x - prof[i].x) * t; } return best; };
  const onSurf = (m, x, y, side, lift = .006) => { const r = R(x), zz = Math.sqrt(Math.max(.01, r * r - y * y)) + lift; m.position.set(x, y, side * zz); m.rotation.x = -side * Math.asin(THREE.MathUtils.clamp(y / r, -.95, .95)); if (side < 0) m.rotation.y = Math.PI; g.add(m); return m; };
  const curved = (w, h, mat, x0, y0, side, lift = .01, shape = null) => { const gm = shape ? new THREE.ShapeGeometry(shape, 8) : new THREE.PlaneGeometry(w, h, 28, 3); const pp = gm.attributes.position; for (let i = 0; i < pp.count; i++) { const px = pp.getX(i), py = pp.getY(i), X = x0 + (side > 0 ? px : -px), Y = y0 + py, rr0 = R(X); pp.setXYZ(i, X, Y, side * (Math.sqrt(Math.max(.01, rr0 * rr0 - Y * Y)) + lift)); } gm.computeVertexNormals(); const m = new THREE.Mesh(gm, mat); g.add(m); return m; };
  const rr = (w, h, r) => { const sh = new THREE.Shape(); sh.moveTo(-w / 2 + r, -h / 2); sh.lineTo(w / 2 - r, -h / 2); sh.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); sh.lineTo(w / 2, h / 2 - r); sh.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); sh.lineTo(-w / 2 + r, h / 2); sh.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); sh.lineTo(-w / 2, -h / 2 + r); sh.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2); return sh; };
  const winG = new THREE.ShapeGeometry(rr(.25, .29, .07)), frameG = new THREE.ShapeGeometry(rr(.31, .35, .09)), glassM = new THREE.MeshPhysicalMaterial({ color: '#14233c', roughness: .08, metalness: .2, clearcoat: 1 }), frameM = new THREE.MeshStandardMaterial({ color: '#c9ced6', metalness: .9, roughness: .25 });
  for (const side of [-1, 1]) for (let i = 0; i < 20; i++) { const x = -3.7 + i * .36; onSurf(new THREE.Mesh(frameG, frameM), x, .36, side, .004); onSurf(new THREE.Mesh(winG, glassM), x, .36, side, .008); }
  // cheatline + roof stripe following the fuselage
  const band = (y0, y1, c) => { const pts = prof.filter(v => v.y > -4.4 && v.y < 4.5).map(v => new THREE.Vector2(v.x + .006, v.y)); for (const ph of [Math.PI / 2, -Math.PI / 2]) { const bg = new THREE.LatheGeometry(pts, 40, ph - .5, 1.0); bg.rotateZ(-Math.PI / 2); const m = new THREE.Mesh(bg, new THREE.MeshPhysicalMaterial({ color: c, roughness: .3, clearcoat: .5 })); const pb = bg.attributes.position; const keep = []; g.add(m); } };
  for (const side of [-1, 1]) { curved(8.6, .14, new THREE.MeshPhysicalMaterial({ color: '#1f4f9a', roughness: .3, clearcoat: .6, side: THREE.DoubleSide }), -.2, 0, side, .01); curved(8.6, .035, new THREE.MeshBasicMaterial({ color: '#d9b24a', side: THREE.DoubleSide }), -.2, -.13, side, .011);
    curved(2.0, .46, new THREE.MeshBasicMaterial({ map: S.labelTex('COMET', '#f5f7f9', '#1f4f9a', 512, 118, '900 92px "Arial Black", Impact, sans-serif'), fog: false, side: THREE.DoubleSide }), 2.5, -.44, side, .012);
    curved(0, 0, new THREE.MeshBasicMaterial({ color: '#8d949e', transparent: true, opacity: .5, side: THREE.DoubleSide }), 4.0, .38, side, .006, rr(.7, 1.1, .1)); }
  // cockpit windshield + nose cone
  const ck = new THREE.MeshPhysicalMaterial({ color: '#0f1a2c', roughness: .06, metalness: .3, clearcoat: 1 }); for (const side of [-1, 1]) { onSurf(new THREE.Mesh(new THREE.ShapeGeometry(rr(.34, .15, .05)), ck), 4.95, .58, side, .008); onSurf(new THREE.Mesh(new THREE.ShapeGeometry(rr(.22, .13, .05)), ck), 4.55, .59, side, .008); onSurf(new THREE.Mesh(new THREE.ShapeGeometry(rr(.2, .12, .05)), ck), 5.35, .54, side, .008); }
  const front = new THREE.Mesh(new THREE.SphereGeometry(.2, 20, 16), std('#c9ced6', { roughness: .3, metalness: .6 })); front.position.set(5.72, 0, 0); front.scale.set(.8, 1, 1); g.add(front);
  // swept wings (extruded) with buried engines, flaps, wingtip tanks, nav lights
  const wsh = new THREE.Shape(); wsh.moveTo(1.5, .8); wsh.lineTo(-2.3, 6.5); wsh.lineTo(-3.05, 6.5); wsh.lineTo(-2.2, .8); wsh.closePath();
  const wg = new THREE.ExtrudeGeometry(wsh, { depth: .2, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 2, curveSegments: 4 }); wg.rotateX(Math.PI / 2); wg.translate(0, .1, 0);
  const wm = new THREE.MeshPhysicalMaterial({ color: '#c9ced6', metalness: .6, roughness: .3, clearcoat: .4, side: THREE.DoubleSide });
  for (const side of [-1, 1]) {
    const w = new THREE.Mesh(wg, wm); w.position.y = -.42; w.scale.z = side; w.rotation.x = side * .045; w.castShadow = true; g.add(w);
    for (const [zo, xo] of [[1.55, .35], [2.3, .05]]) { const nz = new THREE.Group(); nz.position.set(xo, -.5, side * zo); const body = new THREE.Mesh(new THREE.CylinderGeometry(.3, .27, 2.3, 28), std('#bfc5cd', { metalness: .75, roughness: .28 })); body.rotation.z = Math.PI / 2; nz.add(body); const lip = new THREE.Mesh(new THREE.TorusGeometry(.29, .035, 10, 28), std('#e9edf2', { metalness: .9, roughness: .15 })); lip.rotation.y = Math.PI / 2; lip.position.x = 1.15; nz.add(lip); const hole = new THREE.Mesh(new THREE.CircleGeometry(.27, 40), new THREE.MeshBasicMaterial({ map: fanTex })); hole.rotation.y = Math.PI / 2; hole.position.x = 1.152; nz.add(hole); const spin = new THREE.Mesh(new THREE.ConeGeometry(.06, .16, 16), std('#c9ced6', { metalness: .9, roughness: .2 })); spin.rotation.z = -Math.PI / 2; spin.position.x = 1.23; nz.add(spin); const cone = new THREE.Mesh(new THREE.ConeGeometry(.19, .55, 20), std('#4a4f57', { metalness: .8, roughness: .35 })); cone.rotation.z = Math.PI / 2; cone.position.x = -1.4; nz.add(cone); g.add(nz); }
    const tank = new THREE.Mesh(new THREE.CapsuleGeometry(.17, .85, 8, 16), std('#e4e8ee', { metalness: .5, roughness: .25 })); tank.rotation.z = Math.PI / 2; tank.position.set(-2.45, -.34, side * 6.5); g.add(tank);
    const nav = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), new THREE.MeshBasicMaterial({ color: side > 0 ? '#2cff6a' : '#ff3030', fog: false })); nav.position.set(-2.1, -.34, side * 6.68); g.add(nav);
    for (let k = 0; k < 2; k++) { const zf = side * (1.6 + k * 2.4), fl = box(.05, .02, 1.9, std('#4c525b'), -2.12 - (zf * 0) - Math.abs(zf) * .12 + .05, -.3, zf); fl.rotation.y = side * -.15; g.add(fl); }
    // tailplane
    const tsh = new THREE.Shape(); tsh.moveTo(-4.9, .2); tsh.lineTo(-6.1, 2.4); tsh.lineTo(-6.5, 2.4); tsh.lineTo(-6.2, .2); tsh.closePath(); const tg = new THREE.ExtrudeGeometry(tsh, { depth: .07, bevelEnabled: false }); tg.rotateX(Math.PI / 2); const tp = new THREE.Mesh(tg, wm); tp.scale.z = side; tp.position.y = .52; g.add(tp);
    // landing gear (main, twin wheels)
    const gx = -.5, gz = side * 1.9; const strut = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, .95, 10), std('#9aa0a8', { metalness: .9, roughness: .3 })); strut.position.set(gx, -.95, gz); g.add(strut); for (const dz of [-.17, .17]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .2, 22), std('#15171b', { roughness: .9 })); wh.rotation.x = Math.PI / 2; wh.position.set(gx, -1.38, gz + dz); g.add(wh); const hub = new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, .21, 14), std('#c7ccd3', { metalness: .9, roughness: .3 })); hub.rotation.x = Math.PI / 2; hub.position.set(gx, -1.38, gz + dz); g.add(hub); }
  }
  // fin (swept, blue) + dorsal
  const fsh = new THREE.Shape(); fsh.moveTo(-3.7, .75); fsh.lineTo(-5.55, 3.25); fsh.lineTo(-6.2, 3.25); fsh.lineTo(-6.1, .75); fsh.closePath(); const fgm = new THREE.ExtrudeGeometry(fsh, { depth: .12, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 1 }); fgm.translate(0, 0, -.06); const fin = new THREE.Mesh(fgm, new THREE.MeshPhysicalMaterial({ color: '#1f4f9a', roughness: .3, clearcoat: .6 })); fin.castShadow = true; g.add(fin);
  const stripe = new THREE.Mesh(new THREE.ShapeGeometry(rr(.9, .22, .05)), new THREE.MeshBasicMaterial({ color: '#f5f7f9', side: THREE.DoubleSide })); stripe.position.set(-5.0, 2.2, .07); stripe.rotation.z = .66; g.add(stripe); const s2 = stripe.clone(); s2.position.z = -.07; g.add(s2);
  // nose gear
  const ns = new THREE.Mesh(new THREE.CylinderGeometry(.045, .05, .8, 10), std('#9aa0a8', { metalness: .9, roughness: .3 })); ns.position.set(3.7, -.95, 0); g.add(ns); for (const dz of [-.12, .12]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(.24, .24, .14, 20), std('#15171b', { roughness: .9 })); wh.rotation.x = Math.PI / 2; wh.position.set(3.7, -1.4, dz); g.add(wh); }
  // beacon + antenna
  const bcn = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff2a2a', fog: false })); bcn.position.set(-1.0, .96, 0); g.add(bcn); g.add(box(.02, .22, .02, std('#222'), 1.4, 1.05, 0));
  return g;
}
window.renderPlane = (v) => {
  if (!window._plane) { const g = mkC(); apron(g); const pl = comet(); pl.position.y = .85; pl.rotation.y = -.55; g.add(pl); const cs = [[-6.5, 3.2], [7, 4.3]].map(([x, z], i) => { const c = person({ expr: 'happy', hat: '#3a3430', suit: ['#2e3a52', '#4a3a55'][i], tie: '#8a2430', hair: '#1c120e' }); c.position.set(x, -.9, z); c.rotation.y = x < 0 ? .7 : -.7; c.userData.arm(0, -.7, 1.8, .2); c.userData.arm(1, .7, 1.0, .2); g.add(c); return c; }); g.add(S.dust(120, [[-8, 0, -4], [8, 6, 8]], '#ffd8a0')); window._plane = { g, cs, look: 'dawn', bg: 'dawn', t0: 0, t1: 1, ap: .0018 }; }
  const V = [{ p: [4.5, 3.2, 27], l: [0, .8, 0], fov: 40 }, { p: [-24, 3.2, 9], l: [0, .8, 0], fov: 40 }, { p: [9, 1.1, 9], l: [.5, .5, .5], fov: 38 }][v];
  const s = window._plane; s.a = s.b = V; s.act = () => { }; drawComet(s, .5); return true;
};
function proplane() {
  const g = new THREE.Group(), m = std('#b9bcc0', { metalness: .4, roughness: .45 }), dark = std('#222a36');
  const fus = new THREE.Mesh(new THREE.CapsuleGeometry(.85, 8, 10, 28), m); fus.rotation.z = Math.PI / 2; g.add(fus);
  for (let i = 0; i < 12; i++) for (const sz of [-1, 1]) g.add(box(.2, .2, .05, dark, -3 + i * .45, .35, sz * .85));
  for (const sz of [-1, 1]) { g.add(box(2, .16, 6.4, m, 0, -.35, sz * 3.4)); for (const o of [2.2, 4.4]) { const e = new THREE.Mesh(new THREE.CylinderGeometry(.34, .3, 1.6, 16), std('#555a62')); e.rotation.z = Math.PI / 2; e.position.set(.9, -.4, sz * o); g.add(e); const pr = box(.04, 1.9, .16, dark, 1.8, -.4, sz * o); pr.userData.prop = true; g.add(pr); } g.add(box(1.2, .1, 1.8, m, -4.3, .5, sz * 1.1)); }
  g.add(box(1.5, 2, .12, std('#7a1f1f'), -4.3, 1.4, 0)); g.userData.props = g.children.filter(o => o.userData.prop); return g;
}
function apron(g) {
  const gt = ctex(512, 512, (c, w, h) => { c.fillStyle = '#6d7076'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = 90 + rnd() * 50 | 0; c.fillStyle = `rgba(${v},${v},${v + 4},.5)`; c.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 3, 2 + rnd() * 3); } c.fillStyle = '#e7e2c8'; for (let i = 0; i < 6; i++) c.fillRect(w / 2 - 6, i * 90 + 10, 12, 50); }); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(10, 10);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshStandardMaterial({ map: gt, roughness: .85 })); f.rotation.x = -Math.PI / 2; f.position.y = -.9; f.receiveShadow = true; g.add(f);
  g.add(box(34, 9, 12, std('#a79b84'), -30, 3.6, -34)); g.add(box(34, 1.2, 12.4, std('#6b4a3a'), -30, 8.6, -34));
  g.add(box(3, 16, 3, std('#cfc8b8'), 26, 7, -40)); g.add(box(7, 2.4, 7, std('#3a4a5c', { roughness: .2, metalness: .3 }), 26, 15.2, -40)); g.add(box(7.6, .4, 7.6, std('#cfc8b8'), 26, 16.6, -40));
  g.add(box(4.4, 1.8, 2, std('#7a1f1f'), 9, -.0, -8)); g.add(box(1.6, 1.4, 1.8, std('#7a1f1f'), 10.9, -.2, -8)); for (const x of [8, 10.5]) for (const z of [-7.1, -8.9]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.4, .4, .3, 16), std('#1a1a1a')); w.rotation.x = Math.PI / 2; w.position.set(x, -.5, z); g.add(w); }
  for (let i = 0; i < 4; i++) { g.add(box(1.4, .5, 2, std('#8a6a4a'), -9 + i * 1.7, -.65, -9)); g.add(box(1.3, .8, 1.5, std(['#4a6a8a', '#8a4a4a', '#5a7a4a', '#a08a4a'][i]), -9 + i * 1.7, -.2, -9)); }
}
// ---- cabin ----
const cabinWin = ctex(128, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#4f9be0'); g.addColorStop(.55, '#bfe0fa'); g.addColorStop(1, '#ffffff'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.95)'; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(rnd() * w, h * .7 + rnd() * h * .3, 20 + rnd() * 22, 0, 7); c.fill(); } });
function cabin(g, rows = 7) {
  const wall = std('#dccfb4', { roughness: .8 }); g.add(box(3.8, .1, 22, std('#5a3a30', { roughness: .95 }), 0, -.05, -8)); g.add(box(3.8, .1, 22, std('#e9e2d0'), 0, 2.7, -8)); g.add(box(.1, 2.8, 22, wall, -1.9, 1.3, -8)); g.add(box(.1, 2.8, 22, wall, 1.9, 1.3, -8)); g.add(box(3.8, 2.8, .1, wall, 0, 1.3, -17));
  for (let i = 0; i < rows; i++) { const z = 0 - i * 1.7; for (const sx of [-1, 1]) { g.add(box(.7, .45, .75, std('#2f5a8a'), sx * 1.0, .38, z)); g.add(box(.7, 1.0, .14, std('#2f5a8a'), sx * 1.0, 1.0, z - .38)); g.add(box(.5, .22, .12, std('#e9e2d0'), sx * 1.0, 1.55, z - .38)); const frame = box(.06, .6, .6, std('#2a2a30'), sx * 1.86, 1.35, z + .1); g.add(frame); const win = new THREE.Mesh(new THREE.PlaneGeometry(.46, .46), new THREE.MeshBasicMaterial({ map: cabinWin, fog: false })); win.position.set(sx * 1.82, 1.35, z + .1); win.rotation.y = -sx * Math.PI / 2; g.add(win); } }
  g.add(S.dust(120, [[-1.6, .3, -12], [1.6, 2.4, 2]], '#fff0c8'));
}
// ---- shots ----
const WORDS = await (await fetch('/comet/words.json')).json();
const CM = [], cdg = [], mkC = () => { const g = new THREE.Group(); g.visible = false; scene.add(g); return g; };
const calTex = (txt, bg = '#f3ecd8') => ctex(512, 640, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = '#b5322a'; c.fillRect(0, 0, w, 130); c.fillStyle = '#fff'; c.font = '900 70px "Arial Black", Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('MAY', w / 2, 68); c.fillStyle = '#2a2622'; c.font = '900 210px "Arial Black", Impact, serif'; c.fillText(txt, w / 2, 340); c.font = '700 40px sans-serif'; c.fillStyle = '#7a6f60'; for (let i = 0; i < 7; i++) c.fillText(['M', 'T', 'W', 'T', 'F', 'S', 'S'][i], 70 + i * 62, 520); });
const dawnSky = () => ctex(288, 512, (c, w, h) => { let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647; const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6f8fc4'); g.addColorStop(.22, '#c9a7a8'); g.addColorStop(.42, '#f4b98a'); g.addColorStop(.62, '#fbd7a8'); g.addColorStop(1, '#fdeccf'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  const sun = c.createRadialGradient(w * .78, h * .6, 0, w * .78, h * .6, h * .36); sun.addColorStop(0, 'rgba(255,240,200,.95)'); sun.addColorStop(.25, 'rgba(255,214,160,.55)'); sun.addColorStop(1, 'rgba(255,200,150,0)'); c.fillStyle = sun; c.fillRect(0, 0, w, h);
  for (let band = 0; band < 5; band++) { const y = h * (.1 + band * .1) + r() * 20; for (let i = 0; i < 26; i++) { const x = r() * w, rw = 40 + r() * 90, rh = 5 + r() * 9; const cg = c.createRadialGradient(x, y, 0, x, y, rw); const warm = band > 1; cg.addColorStop(0, warm ? 'rgba(255,230,200,.5)' : 'rgba(255,255,255,.35)'); cg.addColorStop(1, 'rgba(255,230,200,0)'); c.save(); c.translate(x, y); c.scale(1, rh / rw); c.translate(-x, -y); c.fillStyle = cg; c.beginPath(); c.arc(x, y, rw, 0, 7); c.fill(); c.restore(); } } });
const sk = { dawn: dawnSky(), day: skyTex('#3f86d6', '#8fc4f0', '#e4f1fc'), storm: skyTex('#2b3037', '#4a525c', '#6a727c'), cabin: skyTex('#cdbf9f', '#cdbf9f', '#cdbf9f') };
const T0 = (w) => WORDS.find(x => x.w.toLowerCase().replace(/[^a-z']/g, '') === w).s;
const cut = [0, 1.76, 4.12, 5.88, 8.32, 9.88, 11.6, 13.0, 15.2, 17.28];
const planeFly = (lt, T, p, roll = 0) => { p.rotation.y = -.7; p.rotation.z = roll; p.rotation.x = Math.sin(T * 1.7) * .02; p.position.y = Math.sin(T * 1.1) * .08; };
{ // A: calendar flips to 1952
  const g = mkC(); const wallM = box(14, 12, .2, std('#cdbd9a', { roughness: .9 }), 0, 0, -1); g.add(wallM); g.add(box(3.6, 4.4, .12, std('#7a5233'), 0, 0, -.6)); const pivot = new THREE.Group(); pivot.position.set(0, 2, -.5); g.add(pivot);
  const old = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 4), new THREE.MeshStandardMaterial({ map: calTex('1951', '#e8dfc6'), roughness: .9 })); old.position.set(0, -2, 0); pivot.add(old);
  const cur = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 4), new THREE.MeshStandardMaterial({ map: calTex('1952'), roughness: .9 })); cur.position.set(0, 0, -.48); g.add(cur); g.add(S.dust(160, [[-3, -2, 0], [3, 3, 4]], '#fff0c8'));
  CM.push({ g, pivot, look: 'dawn', bg: 'dawn', t0: cut[0], t1: cut[1], a: { p: [0, .2, 13], l: [0, 0, -.5], fov: 32 }, b: { p: [0, .1, 9.4], l: [0, 0, -.5], fov: 30 }, ap: .003, act: (s, lt) => { s.pivot.rotation.x = -ease(clamp01((lt - .75) / .55)) * 2.9; } }); }
{ // B: crowd cheers, the Comet revealed
  const g = mkC(); apron(g); const pl = comet(); pl.position.set(0, .8, -16); pl.rotation.y = .5; g.add(pl);
  const cs = []; [[-2.4, 3.2, '#3a3430', '#2e3a52'], [-.8, 2.2, '#4a3a2a', '#4a3a55'], [.9, 3.0, '#2a2a30', '#3b3f4a'], [2.3, 2.0, '#4a3a2a', '#2f4a45'], [-4, 1.2, '#3a3430', '#4a2f2f'], [3.9, 1.0, '#2a2a30', '#2e3a52']].forEach(([x, z, h, su], i) => { const c = person({ expr: 'happy', hat: h, suit: su, tie: ['#8a2430', '#d9a93a', '#2d8a5b'][i % 3], hair: '#1c120e', scale: i < 2 ? 1.1 : 1.0 }); c.position.set(x, -.7, z); c.rotation.y = x * -.1; g.add(c); cs.push(c); });
  const fgc = person({ expr: 'happy', hat: '#4a3a2a', suit: '#33405a', tie: '#8a2430', scale: 1.3 }); fgc.position.set(-3.1, -.9, 6.8); fgc.rotation.y = .4; g.add(fgc); cs.push(fgc); g.add(S.dust(200, [[-8, 0, -8], [8, 6, 8]], '#ffd8a0'));
  CM.push({ g, cs, pl, look: 'dawn', bg: 'dawn', t0: cut[1], t1: cut[2], a: { p: [.2, .4, 13], l: [0, 1.6, -8], fov: 44 }, b: { p: [.3, 2.6, 11.4], l: [0, 1.5, -12], fov: 42 }, ap: .0035, act: (s, lt, T) => s.cs.forEach((c, i) => { c.userData.set('happy', T, 0); const up = Math.sin(T * 6 + i * 1.7) * .15; c.userData.arm(0, -.7, 1.9 + up, .2); c.userData.arm(1, .7, 1.9 - up, .2); c.position.y = (c.userData.y0 ??= c.position.y) + Math.abs(Math.sin(T * 5 + i)) * .12; }) }); }
{ // C: macro on the COMET lettering
  const g = mkC(); apron(g); const pl = comet(); g.add(pl); g.add(S.dust(160, [[-2, -1, 0], [6, 2, 5]], '#ffd8a0'));
  CM.push({ g, pl, look: 'dawn', bg: 'dawn', t0: cut[2], t1: cut[3], a: { p: [.5, -.1, 3.4], l: [1.9, -.3, .9], fov: 26 }, b: { p: [1.6, -.15, 2.6], l: [2.9, -.35, .9], fov: 24 }, ap: .006, act: () => { } }); }
{ // D: low-angle hero shot of the plane
  const g = mkC(); apron(g); const pl = comet(); pl.position.set(0, .8, 0); pl.rotation.y = -.55; g.add(pl); const cs = [[-8.5, 7.5, 'happy'], [8.8, 8.5, 'happy'], [-9.6, 4.4, 'happy']].map(([x, z], i) => { const c = person({ expr: 'happy', hat: '#3a3430', suit: ['#2e3a52', '#4a3a55', '#2f4a45'][i], tie: '#8a2430', hair: '#1c120e' }); c.position.set(x, -.9, z); c.rotation.y = x < 0 ? .6 : -.6; g.add(c); return c; });
  CM.push({ g, pl, cs, look: 'dawn', bg: 'dawn', t0: cut[3], t1: cut[4], a: { p: [-10, .3, 15], l: [0, 1.0, 0], fov: 44 }, b: { p: [-5, .6, 17], l: [.6, 1.2, 0], fov: 42 }, ap: .0025, act: (s, lt, T) => s.cs.forEach((c, i) => { c.userData.set('happy', T, 0); c.userData.arm(0, -.7, 1.8 + Math.sin(T * 5 + i) * .15, .2); c.userData.arm(1, .7, 1.2, .2); }) }); }
{ // E: it flew faster — clouds streak past
  const g = mkC(); const pl = comet(); g.add(pl); const cl = clouds(g, 18, [-90, -12, -26], [90, 8, -8], '#ffffff', [12, 26], .85); const cl2 = clouds(g, 8, [-60, -3, 5], [60, 1, 14], '#ffffff', [6, 12], .6);
  CM.push({ g, pl, cl, cl2, look: 'skyDay', bg: 'day', t0: cut[4], t1: cut[5], a: { p: [3, .8, 26], l: [0, .2, 0], fov: 36 }, b: { p: [2, 1, 22], l: [.3, .3, 0], fov: 34 }, ap: .003, act: (s, lt, T) => { s.cl.position.x = -lt * 48 - 10; s.cl2.position.x = -lt * 90; planeFly(lt, T, s.pl, .02); } }); }
{ // F: higher — crane up above the clouds
  const g = mkC(); const pl = comet(); g.add(pl); clouds(g, 26, [-60, -9, -30], [60, -5, 10], '#ffffff', [14, 30], .95); clouds(g, 6, [-50, 6, -50], [50, 14, -30], '#ffffff', [10, 20], .5); const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, color: '#fff2c0', transparent: true, fog: false, depthWrite: false })); sun.scale.set(40, 40, 1); sun.position.set(-18, 12, -60); g.add(sun);
  CM.push({ g, pl, look: 'skyDay', bg: 'day', t0: cut[5], t1: cut[6], a: { p: [0, -5, 25], l: [0, 0, 0], fov: 38 }, b: { p: [0, 4, 23], l: [0, 1.2, 0], fov: 36 }, ap: .003, act: (s, lt, T) => planeFly(lt, T, s.pl, .16 + lt * .04) }); }
{ // G: quieter — a glass of water, perfectly still
  const g = mkC(); cabin(g); const tray = box(.7, .05, .5, std('#cfc8b8'), -1.0, 1.0, .95); g.add(tray);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(.09, .07, .22, 24), new THREE.MeshPhysicalMaterial({ color: '#dff0ff', transparent: true, opacity: .35, roughness: .05, clearcoat: 1 })); glass.position.set(-1.0, 1.14, .95); g.add(glass); const wat = new THREE.Mesh(new THREE.CylinderGeometry(.085, .068, .14, 24), new THREE.MeshStandardMaterial({ color: '#6fb6ff', transparent: true, opacity: .7 })); wat.position.set(-1.0, 1.1, .95); g.add(wat);
  const px = person({ expr: 'smug', hat: '#3a3430', suit: '#33405a', tie: '#8a2430', scale: .78 }); px.position.set(1.0, .35, -2.7); px.rotation.y = -.4; g.add(px); const py = person({ expr: 'happy', hair: '#2a1c14', suit: '#4a3a55', tie: '#d9a93a', scale: .78 }); py.position.set(-1.0, .35, -2.7); py.rotation.y = .3; g.add(py);
  CM.push({ g, px, py, wat, look: 'cabin', bg: 'cabin', t0: cut[6], t1: cut[7], a: { p: [-.1, 1.4, 2.4], l: [-1.0, 1.15, .95], fov: 26 }, b: { p: [-.35, 1.3, 1.8], l: [-1.0, 1.13, .95], fov: 22 }, ap: .02, act: (s, lt, T) => { s.px.userData.set('smug', T, 0); s.py.userData.set('happy', T, 0); s.wat.position.y = 1.1 + Math.sin(T * 40) * .0006; } }); }
{ // H: passengers float above the weather
  const g = mkC(); cabin(g); const hats = []; const spec = [[1.0, 0, 'happy', '#3a3430', '#33405a'], [-1.0, 0, 'smug', null, '#4a3a55'], [1.0, -1.7, 'happy', null, '#2f4a45'], [-1.0, -1.7, 'happy', '#4a3a2a', '#2e3a52'], [1.0, -3.4, 'smug', null, '#4a2f2f'], [-1.0, -3.4, 'happy', null, '#2e3a52']]; const ps = spec.map(([x, z, e, h, su], i) => { const c = person({ expr: e, hat: h || undefined, suit: su, tie: ['#8a2430', '#d9a93a', '#2d8a5b'][i % 3], hair: ['#1c120e', '#6a4a2a', '#2a1c14', '#8a8a8a'][i % 4], scale: .78 }); c.position.set(x, .35, z - .4); c.rotation.y = x > 0 ? -.35 : .35; g.add(c); c.userData.e0 = e; return c; });
  CM.push({ g, ps, look: 'cabin', bg: 'cabin', t0: cut[7], t1: cut[8], a: { p: [-.2, 1.7, 5.4], l: [.1, 1.4, -4], fov: 42 }, b: { p: [.1, 1.65, 4.0], l: [.3, 1.4, -4], fov: 40 }, ap: .003, act: (s, lt, T) => s.ps.forEach((c, i) => { c.userData.set(c.userData.e0, T, 0); c.position.y = .35 + Math.sin(T * 1.2 + i) * .02; if (c.userData.hat) c.userData.hat.position.y = 2.5 + (Math.sin(T * 2 + i) * .5 + .5) * .3; }) }); }
{ // I: everyone else bounces through it
  const g = mkC(); const pl = proplane(); pl.rotation.y = -.7; g.add(pl); clouds(g, 22, [-60, -8, -30], [60, 8, -10], '#6a727c', [14, 30], .9); clouds(g, 8, [-40, -4, 6], [40, 4, 12], '#59616b', [8, 16], .7);
  const rain = new THREE.Group(); { const p = []; for (let i = 0; i < 260; i++) { const x = -14 + rnd() * 28, y = rnd() * 8, z = -6 + rnd() * 18; for (const k of [0, 8, 16]) p.push(x, y + k, z, x - .12, y + k - .7, z); } const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); rain.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#c8d4e4', transparent: true, opacity: .5, fog: false }))); } g.add(rain);
  CM.push({ g, pl, rain, look: 'storm', bg: 'storm', t0: cut[8], t1: cut[9], a: { p: [3, .8, 24], l: [0, .2, 0], fov: 36 }, b: { p: [2, .6, 20], l: [.3, .3, 0], fov: 34 }, ap: .003, shake: 1, act: (s, lt, T) => { s.pl.position.y = Math.sin(T * 9) * .35 + Math.sin(T * 15) * .12; s.pl.rotation.z = Math.sin(T * 7) * .11; s.pl.rotation.y = -.7; s.pl.rotation.x = Math.sin(T * 5.3) * .1; s.pl.userData.props.forEach(p => p.rotation.x = T * 60); s.rain.position.y = -((T * 22) % 8) - 3; } }); }
// captions: 1-2 word chunks that switch exactly on their first word
const FUNC = new Set('the a an of in to and it was were they them that with at for on by as his her its is so one then while than before through about just like into from this or be'.split(' '));
const buildCaps = (WORDS) => { const out = []; let i = 0; const clean = w => w.replace(/[,]/g, '').replace(/\.$/, ''); while (i < WORDS.length) { const ch = [WORDS[i]]; i++; const end = x => /[.?!]$/.test(x.w); while (i < WORDS.length && !end(ch[ch.length - 1]) && ch.length < 3 && (FUNC.has(ch[ch.length - 1].w.toLowerCase().replace(/[^a-z']/g, '')) || (ch.length === 1 && !FUNC.has(WORDS[i].w.toLowerCase().replace(/[^a-z']/g, '')) && false))) { ch.push(WORDS[i]); i++; } if (ch.length === 1 && i < WORDS.length && !end(ch[0]) && ch[0].w.length < 5 && !/[,]$/.test(ch[0].w)) { ch.push(WORDS[i]); i++; } out.push([ch.map(x => clean(x.w)).join(' ').toUpperCase(), ch[0].s, 0]); } for (let k = 0; k < out.length; k++) out[k][2] = k + 1 < out.length ? Math.min(out[k + 1][1], out[k][1] + 1.6) : out[k][1] + 1; return out; };
const CAPS = buildCaps(WORDS); const CAPS2 = buildCaps(await (await fetch('/comet/words_short.json')).json());
window.CLIP_END_COMET = cut[cut.length - 1];
const dissolve = document.createElement('canvas'); dissolve.width = W; dissolve.height = H; const dctx = dissolve.getContext('2d');
const dissolve2 = document.createElement('canvas'); dissolve2.width = W; dissolve2.height = H; const d2ctx = dissolve2.getContext('2d');
function camPose(s, T) {
  const lt = T - s.t0, dur = s.t1 - s.t0, u = clamp01(lt / dur);
  if (s.cam) { const c = s.cam(u), P = new THREE.Vector3(...c.p), Lk = new THREE.Vector3(...c.l), h = MO.handheld(T, s.hand ?? .5, P.distanceTo(Lk)); P.x += h[0]; P.y += h[1]; Lk.x += h[0] * .5; Lk.y += h[1] * .5;
    const fd = s.rack ? s.rack[0] + (s.rack[1] - s.rack[0]) * MO.E.inOutCubic(clamp01((u - .15) / .6)) : P.distanceTo(Lk); return { P, Lk, fov: c.fov, focus: fd, lt }; }
  const k = u * .5 + ease(u) * .5, A = s.a, B = s.b;
  const P = new THREE.Vector3(...A.p).lerp(new THREE.Vector3(...B.p), k), Lk = new THREE.Vector3(...A.l).lerp(new THREE.Vector3(...B.l), k);
  if (s.shake) { P.x += Math.sin(T * 31) * .05; P.y += Math.sin(T * 27 + 1) * .05; } else { P.x += Math.sin(T * .9) * .03; }
  return { P, Lk, fov: A.fov + (B.fov - A.fov) * k, focus: P.distanceTo(Lk), lt };
}
window.camPose = (shots, T) => { const s = shots.find(x => T >= x.t0 && T < x.t1) || shots[shots.length - 1], c = camPose(s, T); return { p: c.P.toArray(), l: c.Lk.toArray(), fov: c.fov, shot: shots.indexOf(s) }; };
function drawComet(s, T) {
  built.forEach(b => b.g.visible = false); CS.forEach(x => x.g.visible = false); CM.forEach(x => x.g.visible = x === s); s.g.visible = true; clipRoom.visible = false;
  const { P, Lk, fov, focus, lt } = camPose(s, T);
  cam.fov = fov; cam.position.copy(P); cam.lookAt(Lk); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  applyLook(s.look, Lk); scene.background = sk[s.bg];
  if (s.look === 'storm') { const fl = (T % 1.7) < .09 ? 1 : 0; if (fl) { hemi.intensity += 2.2; scene.background = skyTex('#cfd6e4', '#dfe5f0', '#f0f3fa'); } }
  bokeh.uniforms.focus.value = Math.max(1, focus); bokeh.uniforms.aperture.value = s.ap; bokeh.uniforms.maxblur.value = s.mb ?? .028; bokeh.enabled = !s.sharp;
  s.act(s, Math.max(0, lt), T);
  if (gtao) gtao.enabled = !['dawn', 'day', 'storm'].includes(s.bg);   // GTAO produces blocky artefacts on open-sky backgrounds
  if (gradeU) { const g = LOOKGRADE[s.look] || [[1, 1, 1], .2]; gradeU.tint.value.set(...g[0]); gradeU.rays.value = g[1]; const sd = key.position.clone().sub(key.target.position).normalize().multiplyScalar(100).add(cam.position).project(cam); gradeU.sunUv.value.set(sd.x * .5 + .5, sd.y * .5 + .5); if (sd.z > 1) gradeU.rays.value = 0; }
  composer.render();
}
window.renderComet = (T) => {
  const END = cut[cut.length - 1]; T = Math.min(T, END - 1e-3);
  const idx = CM.findIndex(x => T >= x.t0 && T < x.t1), s = CM[Math.max(0, idx)], lt = T - s.t0, J = 4 / 30;
  cap.clearRect(0, 0, W, H);
  if (idx > 0 && lt < J) { drawComet(CM[idx - 1], T); dctx.clearRect(0, 0, W, H); dctx.drawImage(canvas, 0, 0); drawComet(s, T); cap.globalAlpha = 1 - lt / J; cap.drawImage(dissolve, 0, 0); cap.globalAlpha = 1; } else drawComet(s, T);
  const w = CAPS.find(c => T >= c[1] && T < c[2]);
  if (w) { cap.save(); cap.translate(W / 2, H * .704); cap.font = '900 49px "Arial Black", Montserrat, Impact, "DejaVu Sans", sans-serif'; cap.textAlign = 'center'; cap.textBaseline = 'middle'; cap.lineJoin = 'round'; cap.lineWidth = 8.6; cap.strokeStyle = '#000'; cap.fillStyle = '#fff'; cap.shadowColor = 'rgba(0,0,0,.6)'; cap.shadowBlur = 4; cap.shadowOffsetY = 3; cap.strokeText(w[0], 0, 0); cap.shadowColor = 'transparent'; cap.fillText(w[0], 0, 0); cap.restore(); }
  return true;
};

// ======================= CHARACTER SHOWCASE (stills) =======================
const CAST = [
  { name: 'BUSINESSMAN', o: { outfit: 'suit', suit: '#3b4a6b', stripe: '#8a9bbd', tie: '#a8262e', square: '#f4f1e8', hatType: 'fedora', hatColor: '#4a4036', hair: '#1c120e', expr: 'smug' }, arms: [[-.66, .75, .2], [.5, 1.2, .5]] },
  { name: 'ENGINEER', o: { outfit: 'lab', suit: '#eef0f3', tie: '#2d69ad', shirt: '#9ec2e8', glasses: true, hair: '#4a2f1c', expr: 'think' }, arms: [[-.66, .7, .2], [.16, 1.62, .5]] },
  { name: 'PILOT', o: { outfit: 'pilot', suit: '#1d2c4d', lapel: '#16233f', hatType: 'pilot', hatColor: '#1d2c4d', hair: '#2a1c14', expr: 'proud' }, arms: [[-.66, .7, .2], [.25, 1.12, .5]] },
  { name: 'STEWARDESS', o: { outfit: 'stew', suit: '#78a9d4', hatType: 'pill', hatColor: '#78a9d4', hair: '#6a3a1c', hairStyle: 'bun', skin: '#f1d9b5', expr: 'wink' }, arms: [[-.66, .7, .2], [.7, 1.1, .6]] },
  { name: 'MECHANIC', o: { outfit: 'overalls', suit: '#b83a30', hatType: 'flat', hatColor: '#5a4a3a', hair: '#1c120e', skin: '#e2bd92', expr: 'laugh' }, arms: [[-.7, 1.7, .25], [.7, 1.1, .3]], wrench: true },
  { name: 'THE BOSS', o: { outfit: 'suit', suit: '#6e1522', stripe: '#a8424f', lapel: '#4a0e16', tie: '#d9a93a', square: '#d9a93a', hatType: 'bowler', hatColor: '#1c1a1c', hair: '#1c120e', skin: '#f4e2c0', mustache: true, expr: 'angry', scale: 1.05 }, arms: [[-.62, .8, .3], [.62, .8, .3]] },
];
const FACES = ['happy', 'laugh', 'wink', 'proud', 'smug', 'think', 'awe', 'shock', 'scared', 'worry', 'sad', 'angry'];
const showShots = [];
const showBg = () => { const g = mkC(); const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), std('#cdbf9f', { roughness: .9 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; g.add(fl); const wl = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshStandardMaterial({ map: skyTex('#e9dcc0', '#dccfae', '#cdbf9f'), roughness: 1 })); wl.position.set(0, 9, -3.2); g.add(wl); return g; };
CAST.forEach((c, i) => { const g = showBg(); const ch = makeChar({ noLegs: false, ...c.o }); ch.rotation.y = i % 2 ? -.35 : .35; g.add(ch); ch.userData.set(c.o.expr, 0.5, 0); c.arms.forEach((a, k) => ch.userData.arm(k, ...a)); if (c.wrench) { const w = new THREE.Group(); w.add(box(.07, .5, .04, std('#a8adb5', { metalness: .9, roughness: .3 }), 0, 0, 0)); const hd = new THREE.Mesh(new THREE.TorusGeometry(.1, .04, 8, 16, 4.6), std('#a8adb5', { metalness: .9, roughness: .3 })); hd.position.set(0, .28, 0); w.add(hd); w.position.set(.7, 1.2, .3); w.rotation.z = -.4; ch.add(w); }
  showShots.push({ g, look: 'cabin', bg: 'cabin', t0: 0, t1: 1, a: { p: [0, 1.5, 7.2], l: [0, 1.28, 0], fov: 34 }, b: { p: [0, 1.5, 7.2], l: [0, 1.28, 0], fov: 34 }, ap: .0012, act: () => { }, label: c.name }); });
FACES.forEach((e, i) => { const g = showBg(); const c = CAST[i % 6].o; const ch = makeChar({ ...c, hatType: undefined, expr: e, noLegs: true, mustache: i % 6 === 5 ? true : c.mustache }); ch.rotation.y = i % 2 ? -.18 : .18; g.add(ch); ch.userData.set(e, 0.5, 0); ch.userData.arm(0, -.66, .8, .2); ch.userData.arm(1, .66, .8, .2);
  showShots.push({ g, look: 'cabin', bg: 'cabin', t0: 0, t1: 1, a: { p: [0, 2.05, 3.7], l: [0, 2.0, 0], fov: 36 }, b: { p: [0, 2.05, 3.7], l: [0, 2.0, 0], fov: 36 }, ap: .0008, act: () => { }, label: e.toUpperCase() }); });
window.renderShow = (k) => { const s = showShots[k]; cap.clearRect(0, 0, W, H); showShots.forEach(x => x.g.visible = x === s); drawComet(s, .5); cap.font = '900 54px "Arial Black", Impact, sans-serif'; cap.textAlign = 'center'; cap.fillStyle = '#fff'; cap.strokeStyle = '#000'; cap.lineWidth = 10; cap.lineJoin = 'round'; cap.strokeText(s.label, W / 2, H * .93); cap.fillText(s.label, W / 2, H * .93); return true; };

// ======================= BACKGROUND SCENE STILLS =======================
const SCN = [];
{ const stand = (o = {}) => { const { hat: hc, ...r } = o; return makeChar({ ...r, ...(hc ? { hatType: 'fedora', hatColor: hc } : {}) }); };
  const H = { THREE, std, box, ctex, clouds, cloudTex, comet, person, stand, makeChar, S };
  const add = (fn, look, bg, a, b, label) => { const g = mkC(); fn(g, H); SCN.push({ g, look, bg, t0: 0, t1: 1, a, b: b || a, ap: .0004, mb: .008, sharp: true, act: () => { }, label }); };
  const hallBg = skyTex('#8a8f96', '#8a8f96', '#8a8f96'); sk.hall = hallBg; sk.office = skyTex('#e8c88a', '#e8c88a', '#e8c88a');
  add(SC.apronScene, 'dawnClear', 'dawn', { p: [-17, 3, 26], l: [3, 3.2, -15], fov: 52 }, null, 'AIRFIELD');
  add(SC.apronScene, 'dawnClear', 'dawn', { p: [30, 3, 10], l: [-2, 3.4, -20], fov: 50 }, null, 'APRON + HANGAR');
  add(SC.cabinScene, 'cabin', 'cabin', { p: [0, 1.45, 5.5], l: [0, 1.4, -10], fov: 52 }, null, 'CABIN');
  add(SC.cabinScene, 'cabin', 'cabin', { p: [0, 1.35, 2.2], l: [0, 1.3, -15], fov: 46 }, null, 'CABIN AISLE');
  add(SC.tankHall, 'hall', 'hall', { p: [6, 3, 16], l: [0, 2, 0], fov: 50 }, null, 'TANK HALL');
  add(SC.tankHall, 'hall', 'hall', { p: [-9, 2.6, -1], l: [3, 2, -5], fov: 50 }, null, 'PRESSURE TEST');
  add(SC.draftingOffice, 'officeGold', 'office', { p: [4, 2.5, 9], l: [-1, 2.8, -3], fov: 55 }, null, 'DRAFTING OFFICE');
  add(SC.draftingOffice, 'officeGold', 'office', { p: [-5, 2.8, 6], l: [4, 3, -9], fov: 52 }, null, 'DRAWING BOARDS');
  add(SC.newsMacro, 'officeGold', 'office', { p: [.2, 4.1, 3.4], l: [0, 0, -.1], fov: 42 }, null, 'MACRO NEWS');
  add(SC.gaugeMacro, 'officeGold', 'office', { p: [0, .2, 14.5], l: [0, .1, 0], fov: 40 }, null, 'MACRO GAUGES');
  add(SC.engineMacro, 'dawnClear', 'dawn', { p: [3.3, -.45, 2.9], l: [1.4, -.5, 1.7], fov: 42 }, null, 'MACRO ENGINE');
  add(SC.skyScene, 'skyDay', 'day', { p: [3, .8, 26], l: [0, .2, 0], fov: 36 }, null, 'SKY');
  add((g, H) => SC.skyScene(g, H, { storm: true }), 'storm', 'storm', { p: [3, .8, 26], l: [0, .2, 0], fov: 36 }, null, 'STORM');
  add(SC.newsLost, 'officeGold', 'office', { p: [.2, 4.1, 3.4], l: [0, 0, -.1], fov: 42 }, null, 'NEWS LOST');
  add((g, H) => SC.skyScene(g, H, { storm: true, empty: true }), 'storm', 'storm', { p: [3, .8, 26], l: [0, .2, 0], fov: 36 }, null, 'EMPTY SKY');
  add(SC.stressMacro, 'officeGold', 'office', { p: [0, 0, 8.2], l: [0, 0, 0], fov: 50 }, null, 'STRESS');
  add(SC.windowMacro, 'cabin', 'cabin', { p: [.2, 2.15, 3.6], l: [-.3, 2.1, 0], fov: 36 }, null, 'WINDOW'); }
window.renderScene = (k) => { const s = SCN[k]; cap.clearRect(0, 0, W, H); SCN.forEach(x => x.g.visible = x === s); drawComet(s, .5); const fs = 54 * Math.min(W, H) / 720 | 0; cap.font = `900 ${fs}px "Arial Black", Impact, sans-serif`; cap.textAlign = 'center'; cap.fillStyle = '#fff'; cap.strokeStyle = '#000'; cap.lineWidth = 10 * fs / 54; cap.lineJoin = 'round'; cap.strokeText(s.label, W / 2, H * .93); cap.fillText(s.label, W / 2, H * .93); return true; };

// ======================= 15 s PREVIEW (new scenes, silent) =======================
{ // --- character animation for the preview: idle, gestures, face reactions timed to the narration
  window.TALKWORDS = (await (await fetch('/comet/words_short.json')).json()).map(w => ({ s: w.s, e: w.e }));
  const TL = {
    apron: [ [[0,'deadpan','rest'],[1.8,'think','chin'],[3.1,'awe','cheer'],[4.4,'happy','wave'],[5.0,'proud','wave']],
             [[0,'smug','rest'],[1.9,'awe','rest'],[3.1,'happy','cheer'],[4.4,'proud','wave'],[6,'laugh','cheer']],
             [[0,'think','chin'],[2.2,'awe','rest'],[3.2,'wink','cheer'],[4.5,'happy','wave']],
             [[0,'deadpan','rest'],[2.0,'awe','rest'],[3.1,'laugh','cheer'],[5.0,'proud','wave']],
             [[0,'smug','rest'],[3,'proud','rest'],[5,'happy','wave']] ],
    cabin: [ [[0,'smug','paper'],[7.0,'awe','paper'],[8.9,'happy','paper'],[10.6,'proud','paper']],
             [[0,'happy','paper'],[7.4,'awe','paper'],[9.9,'laugh','paper'],[10.6,'smug','paper']],
             [[0,'smug','paper'],[7.0,'awe','paper'],[8.6,'happy','paper'],[11.2,'proud','paper']],
             [[0,'proud','paper'],[7.4,'wink','paper'],[10.2,'happy','paper']] ],
    officeW: [ [[0,'think','chin'],[14.8,'worry','rest'],[15.6,'sad','rest']], [[0,'worry','rest'],[14.8,'shock','rest'],[15.5,'worry','chin']], [[0,'sad','rest'],[14.8,'worry','chin'],[15.7,'sad','rest']] ],
    windowP: [ [[0,'awe','rest'],[37.0,'happy','rest'],[38.2,'proud','rest']] ],
    tank: [ [[0,'think','chin'],[16.5,'awe','rest'],[20,'worry','rest'],[23.1,'shock','rest'],[24.7,'shock','rest']], [[0,'awe','rest'],[18.6,'think','chin'],[23.1,'worry','rest'],[24.7,'shock','cheer']], [[0,'worry','rest'],[17,'think','chin'],[23.1,'shock','rest'],[25,'sad','rest']] ],
    office: [ [[0,'think','chin'],[12.9,'shock','rest'],[13.4,'awe','cheer'],[14.3,'happy','cheer']],
              [[0,'worry','rest'],[12.9,'think','chin'],[13.5,'awe','rest'],[14.5,'proud','cheer']],
              [[0,'sad','rest'],[13.0,'worry','rest'],[13.7,'awe','cheer'],[14.8,'happy','cheer']] ] };
  const GE = (gk, T, i) => { const bx = Math.sin(T * 2.2 + i) * .012, w = Math.sin(T * 8 + i), w2 = Math.sin(T * 8 + i + 1.5), w3 = Math.sin(T * 9 + i), wp = window.__gait || 0;
    return { rest: [[-.47, .74 + bx, .15], [.47, .74 + bx, .15]], chin: [[-.47, .78 + bx, .15], [.16, 1.62 + bx, .5]], cheer: [[-.7, 1.65 + .18 * w, .2], [.7, 1.6 + .18 * w2, .2]], wave: [[-.47, .74 + bx, .15], [.7, 1.5 + .15 * w3, .25]], paper: [[-.3, 1 + bx, .5], [.3, 1 + bx, .5]],
      shrug: [[-.82, 1.12, .25], [.82, 1.12, .25]], point: [[-.47, .74 + bx, .15], [.78, 1.42, .75]], hips: [[-.55, .78, .12], [.55, .78, .12]], walk: [[-.5, .76, .15 + .32 * Math.sin(wp + Math.PI)], [.5, .76, .15 + .32 * Math.sin(wp)]] }[gk]; };
  // ---- QA: seated legs must never pass through seat geometry ----
// window.checkSeatLegs(sceneIdx) -> array of {leg, solid, depth} overlaps (empty = pass). Legs are tagged userData.leg by seatedLegs().
window.__SCN = SCN;
window.checkSeatLegs = (idx) => { const g = SCN[idx].g; g.updateMatrixWorld(true); const legs = [], solids = [];
  g.traverse(o => { if (!o.isMesh) return; if (o.userData.leg) legs.push(o); else { let p = o, inChar = false; while (p) { if (p.userData && p.userData.set) inChar = true; p = p.parent; } if (!inChar && o.geometry && (o.geometry.type === 'BoxGeometry' || o.geometry.type === 'RoundedBoxGeometry' || o.geometry.type === 'CapsuleGeometry') && o.visible) solids.push(o); } });
  const out = [], sh = .985; for (const l of legs) { const lb = new THREE.Box3().setFromObject(l); lb.expandByVector(lb.getSize(new THREE.Vector3()).multiplyScalar(-(1 - sh) / 2)); for (const so of solids) { const sb = new THREE.Box3().setFromObject(so); const sz = sb.getSize(new THREE.Vector3()); if (sz.x > 5 || sz.z > 5 || sz.y > 2.9) continue; if (lb.intersectsBox(sb)) { const ix = Math.min(lb.max.x, sb.max.x) - Math.max(lb.min.x, sb.min.x), iy = Math.min(lb.max.y, sb.max.y) - Math.max(lb.min.y, sb.min.y), iz = Math.min(lb.max.z, sb.max.z) - Math.max(lb.min.z, sb.min.z); const d = Math.min(ix, iy, iz); if (d > .02) out.push({ leg: l.geometry.type + '@' + l.position.toArray().map(v => v.toFixed(2)).join(','), solid: so.geometry.type + '@' + sb.min.toArray().map(v => v.toFixed(2)).join(',') + '..' + sb.max.toArray().map(v => v.toFixed(2)).join(','), depth: +d.toFixed(3) }); } } } return out; };
const c01 = x => Math.max(0, Math.min(1, x)), sm = x => x * x * (3 - 2 * x);
  // reaction beats: pure functions of seconds-since-start -> body/head modifiers
  const BEATS = {
    take:   x => ({ hy: x < .12 ? .3 * x / .12 : x < .28 ? .3 - .9 * sm((x - .12) / .16) : -.6 + .3 * sm(c01((x - .28) / .5)), lean: x < .12 ? -.08 * x / .12 : x < .35 ? .1 * Math.sin(Math.PI * (x - .12) / .23) - .08 * (1 - c01((x - .12) / .23)) : 0, dy: x > .12 && x < .3 ? .07 * Math.sin(Math.PI * (x - .12) / .18) : 0, sy: x > .12 && x < .34 ? 1 + .07 * Math.sin(Math.PI * (x - .12) / .22) : 1 }),
    shrug:  x => ({ hz: .14 * Math.sin(Math.PI * c01(x / .9)), sy: 1 - .04 * Math.sin(Math.PI * c01(x / .5)), hy: .1 * Math.sin(Math.PI * c01(x / .9)) }),
    jump:   x => { const a = c01(x / .14), air = c01((x - .14) / .4), l = c01((x - .54) / .16); return { dy: .32 * 4 * air * (1 - air), sy: x < .14 ? 1 - .13 * Math.sin(Math.PI * a / 1) : air > 0 && air < 1 ? 1 + .1 * Math.sin(Math.PI * air) : l > 0 && l < 1 ? 1 - .1 * Math.sin(Math.PI * l) : 1, hx: -.12 * Math.sin(Math.PI * air) }; },
    nod:    x => ({ hx: .16 * Math.sin(x * Math.PI * 4.4) * Math.max(0, 1 - x / .75) }),
    recoil: x => ({ lean: -.3 * Math.sin(Math.PI * c01(x / .7)), dy: -.02 * Math.sin(Math.PI * c01(x / .5)), hx: -.1 * Math.sin(Math.PI * c01(x / .5)) }),
  };
  const mouthAt = (T) => { const W_ = window.TALKWORDS || []; for (const w of W_) if (T >= w.s && T < w.e) { const x = T - w.s, tp = Math.min(1, x / .04, (w.e - T) / .05); return (.25 + .75 * Math.abs(Math.sin(x * 27))) * tp; } return 0; };
  const MOUTHY = ['deadpan', 'worry'];
  // one character, stateless: layers idle + eased gestures + beats + head turn/gaze + lip-sync + walk cycle
  const actOne = (c, tl, i, T) => { const U = c.userData; let k = 0; while (k + 1 < tl.length && tl[k + 1][0] <= T) k++; const E_ = tl[k], [t0, ex, gs] = E_, bt = E_[3] || null, op = E_[4] || {}, prev = k > 0 ? tl[k - 1] : null, pop = prev ? (prev[4] || {}) : {}, since = T - t0, ph = i * 1.7;
    const b = (U.b ??= { x: c.position.x, y: c.position.y, z: c.position.z, ry: c.rotation.y, s: c.scale.x }), br = Math.sin(T * 2.1 + ph), x = c01(since / .4);
    const bump = prev ? (x < .25 ? -.03 * Math.sin(Math.PI * x / .25) : .07 * Math.sin(Math.PI * c01((x - .25) / .75))) : 0, B = bt && BEATS[bt] ? BEATS[bt](since) : {};
    // walking: position along a path, gait phase tied to distance travelled (no foot sliding)
    const seated = (U.seated ??= (() => { let f = false; c.traverse(q => { if (q.userData && q.userData.leg) f = true; }); return f; })());   // seated characters must not slide into the seat: no x sway, quieter bob
    const wk = U.walk; let gait = null, walking = false, wy = b.ry;
    if (wk) { const u = c01((T - wk.t0) / (wk.t1 - wk.t0)), eu = u < .1 ? u * u / .18 : u > .9 ? 1 - (1 - u) * (1 - u) / .18 : (u - .05) / .9, dx = wk.to[0] - wk.from[0], dz = wk.to[1] - wk.from[1], L = Math.hypot(dx, dz); // ease ends (slope 0 at u=0/1)
      c.position.x = wk.from[0] + dx * eu; c.position.z = wk.from[1] + dz * eu; walking = u > 0 && u < 1; gait = eu * L / (wk.stride || .55) * Math.PI; wy = walking || u >= 1 ? Math.atan2(dx, dz) : b.ry; if (u >= 1 && wk.face != null) wy = Math.atan2(dx, dz) + (wk.face - Math.atan2(dx, dz)) * sm(c01((T - wk.t1) / .35)); }
    else { c.position.x = b.x + (seated ? 0 : Math.sin(T * .55 + ph) * .025 * b.s); }
    window.__gait = gait || 0; const bob = walking ? Math.abs(Math.sin(gait)) * .06 : br * (seated ? .004 : .012);
    c.position.y = b.y + bob * b.s + (bump + (B.dy || 0)) * b.s; c.rotation.x = (B.lean || 0) + (walking ? .06 : 0);
    c.rotation.z = (walking ? Math.sin(gait) * .06 : seated ? 0 : Math.sin(T * .9 + ph) * .025 + Math.sin(T * 1.7 + ph) * .01); c.rotation.y = wk ? wy : b.ry + Math.sin(T * .6 + ph * 2) * (seated ? .015 : .08);
    const sq = 1 + br * .008, sy = B.sy || 1; c.scale.set(b.s * sq / Math.sqrt(sy), b.s / sq * sy, b.s * sq / Math.sqrt(sy));
    // legs (only on characters built with legs)
    if (U.legs && U.legs.length) for (const L of U.legs) { const sw = walking ? .55 * Math.sin(gait + (L.s > 0 ? 0 : Math.PI)) : 0, lift = walking ? .1 * Math.max(0, Math.cos(gait + (L.s > 0 ? 0 : Math.PI))) : 0, hipY = .47, hz = 0, Ll = .43;
      L.l.rotation.x = -sw; L.l.position.set(L.b.l.x, hipY - Math.cos(sw) * .23 + lift * .6, Math.sin(sw) * .23); L.cuff.position.set(L.b.cuff.x, hipY - Math.cos(sw) * Ll * .96 + lift, Math.sin(sw) * Ll * .96); L.f.position.set(L.b.f.x, L.b.f.y + lift + (1 - Math.cos(sw)) * .0, L.b.f.z + Math.sin(sw) * Ll); L.sole.position.set(L.b.sole.x, lift, L.b.sole.z + Math.sin(sw) * Ll); L.f.rotation.x = -sw * .4 * (lift > 0 ? 1 : 0); L.sole.rotation.x = L.f.rotation.x; }
    // head: yaw/pitch/tilt (+ hat follows with 70 ms lag)
    const yawAt = Tq => { const kk = (() => { let q = 0; while (q + 1 < tl.length && tl[q + 1][0] <= Tq) q++; return q; })(), e2 = tl[kk], o2 = e2[4] || {}, p2 = kk > 0 ? (tl[kk - 1][4] || {}) : {}, bb = e2[3] && BEATS[e2[3]] ? BEATS[e2[3]](Tq - e2[0]) : {}; return ((p2.yaw || 0) + ((o2.yaw || 0) - (p2.yaw || 0)) * sm(c01((Tq - e2[0]) / .25))) * (o2.dir || 1) + (bb.hy || 0) * (o2.dir || 1); };
    const hy = yawAt(T), hp = (pop.pitch || 0) + ((op.pitch || 0) - (pop.pitch || 0)) * sm(c01(since / .25)), hx = hp + (B.hx || 0), hz = B.hz || 0;
    if (U.head) U.head.rotation.set(hx, hy, hz); const hat = U.hatMesh && U.hatMesh(); if (hat) { const hb = (U.hb ??= { x: hat.rotation.x }); hat.rotation.set(hb.x + hx * .9, yawAt(T - .07) * .97, hz + Math.sin(T * 3 + ph) * .01 - (hy - yawAt(T - .07)) * .4); }
    // arms: eased between gestures with overshoot
    const GP = (nm, ss) => ARM.ARMG[nm] ? ARM.pose(nm, ss) : GE(nm, T, i), a1 = GP(walking ? 'walk' : gs, since), ae = prev ? MO.E.outBack(c01(since / .34)) : 1, a0 = prev ? GP(prev[2], T - prev[0]) : a1, A = h => [0, 1, 2].map(q => a0[h][q] + (a1[h][q] - a0[h][q]) * ae);
    // relaxed-arm layer: wherever a hand is near its rest pose it gets natural idle life (opposite-phase swing, breathing lift, slow drift, per-character asymmetry) and the elbow tucks back
    [0, 1].forEach(h => { const p = A(h), rp = ARM.REST[h], dd = Math.hypot(p[0] - rp[0], p[1] - rp[1], p[2] - rp[2]), w = 1 - c01(dd / .3), sd = h ? 1 : -1, asym = (i % 2 ? 1 : -1) * sd * .02;
      U.arm(h, p[0] + w * (Math.sin(T * .7 + ph * 2 + h) * .015 + asym), p[1] + w * (Math.sin(T * 2.1 + ph + h * .6) * .014), p[2] + w * (Math.sin(T * 1.25 + ph + h * Math.PI) * .05 - .01), w * (walking ? .4 : 1)); });
    // face: expression crossfade, lip-sync (neutral/worry faces), gaze with micro-saccades
    const talk = op.talk ? mouthAt(T) : 0, legacy = (gs === 'cheer' ? .55 + .45 * Math.sin(T * 13 + i * 2) : (ex === 'awe' || ex === 'shock') ? .6 : (ex === 'laugh' ? .5 + .5 * Math.sin(T * 15 + i) : 0));
    const look = Math.max(-.08, Math.min(.08, (op.look || 0) * .07 + Math.sin(T * 7.3 + i * 3) * Math.sin(T * 1.3 + i) * .012));
    U.set(ex, T + i * 1.13, op.talk ? talk : legacy, prev ? prev[1] : null, prev ? c01(since / .15) : 1, look); };
  window.actOne = actOne;
  window.animActors = (grp, kind, T) => { const acts = grp.children.filter(c => c.userData && c.userData.set && c.userData.arm && !c.userData.custom), tls = TL[kind]; acts.forEach((c, i) => actOne(c, tls[i % tls.length], i, T)); };
}
{ const KIND = { 0: 'apron', 1: 'apron', 2: 'cabin', 3: 'cabin', 6: 'office', 7: 'office' }; const mkS = (i, t0, t1, a, b) => ({ ...SCN[i], t0, t1, a, b, act: (sh, lt, T) => window.animActors(SCN[i].g, KIND[i], T) });
  const noact = () => { };
  const mkM = (i, t0, t1, a, b, act) => ({ ...SCN[i], t0, t1, a, b, act: act || noact });
  const needles = (sh, lt, T) => SCN[9].g.userData.needles.forEach(([nd, base, i]) => { nd.rotation.z = base + Math.sin(T * 1.7 + i * 1.3) * .22 + Math.min(1, lt) * .5; });
  const PV = [
    mkS(0, 0, 1.8, { p: [-17, 3, 26], l: [3, 3.2, -15], fov: 52 }, { p: [-12, 2.8, 20], l: [3, 3.4, -15], fov: 48 }),
    mkM(8, 1.8, 4.0, { p: [.2, 4.1, 3.4], l: [0, 0, -.1], fov: 42 }, { p: [.1, 3.2, 2.5], l: [0, 0, -.6], fov: 38 }),
    mkS(1, 4.0, 5.9, { p: [30, 3, 10], l: [-2, 3.4, -20], fov: 50 }, { p: [24, 2.8, 8], l: [-2, 3.4, -20], fov: 46 }),
    mkM(10, 5.9, 7.5, { p: [3.3, -.45, 2.9], l: [1.4, -.5, 1.7], fov: 42 }, { p: [2.6, -.4, 2.5], l: [1.5, -.5, 1.6], fov: 38 }),
    mkS(2, 7.5, 9.9, { p: [0, 1.45, 7.5], l: [0, 1.4, -12], fov: 52 }, { p: [-.45, 1.55, 3.6], l: [1.2, 1.75, -4], fov: 50 }),
    mkS(3, 9.9, 11.5, { p: [0, 1.35, 2.2], l: [0, 1.3, -15], fov: 46 }, { p: [0, 1.35, 1.2], l: [0, 1.3, -15], fov: 46 }),
    mkM(9, 11.5, 12.9, { p: [0, .2, 14.5], l: [0, .1, 0], fov: 40 }, { p: [.3, .4, 12.2], l: [0, .3, 0], fov: 38 }, needles),
    mkS(6, 12.9, 14.0, { p: [4, 2.5, 9], l: [-1, 2.8, -3], fov: 55 }, { p: [2, 2.5, 6.5], l: [-1, 2.8, -3], fov: 52 }),
    mkS(7, 14.0, 15, { p: [-5, 2.8, 6], l: [4, 3, -9], fov: 52 }, { p: [-5.5, 2.8, 7.5], l: [4, 3, -9], fov: 52 }) ];
  const mkRender = (PV, DUR, CAPSX) => (T) => {
    T = Math.min(T, DUR - 1e-3); const idx = PV.findIndex(x => T >= x.t0 && T < x.t1), s = PV[Math.max(0, idx)], lt = T - s.t0, J = 4 / 30;
    SCN.forEach(x => x.g.visible = false); cap.clearRect(0, 0, W, H);
    const TD = s.tr ? (MO.TRANS[s.tr] ?? J) : J;
    if (s.tr && idx > 0 && lt < TD) { SCN.forEach(x => x.g.visible = false); drawComet(PV[idx - 1], T); dctx.clearRect(0, 0, W, H); dctx.drawImage(canvas, 0, 0); SCN.forEach(x => x.g.visible = false); drawComet(s, T); d2ctx.clearRect(0, 0, W, H); d2ctx.drawImage(canvas, 0, 0); MO.drawTransition(cap, W, H, s.tr, lt / TD, dissolve, dissolve2, s.trDir || 1); }
    else if (!s.tr && idx > 0 && lt < J) { SCN.forEach(x => x.g.visible = false); drawComet(PV[idx - 1], T); dctx.clearRect(0, 0, W, H); dctx.drawImage(canvas, 0, 0); SCN.forEach(x => x.g.visible = false); drawComet(s, T); cap.globalAlpha = 1 - lt / J; cap.drawImage(dissolve, 0, 0); cap.globalAlpha = 1; } else drawComet(s, T);
    const w = CAPSX.find(c => T >= c[1] && T < c[2]); const k = W / 720;
    if (w) { const age = T - w[1], pop = age < .1 ? .82 + (age / .1) * .18 : 1; cap.save(); cap.translate(W / 2, H * .81); cap.scale(pop, pop); cap.font = `900 ${49 * k}px "Arial Black", Montserrat, Impact, "DejaVu Sans", sans-serif`; cap.textAlign = 'center'; cap.textBaseline = 'middle'; cap.lineJoin = 'round';
      const tw = cap.measureText(w[0]).width, ph = 74 * k, pw = tw + 64 * k; cap.fillStyle = 'rgba(10,14,24,.42)'; cap.beginPath(); cap.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); cap.fill(); cap.strokeStyle = 'rgba(255,255,255,.18)'; cap.lineWidth = 2 * k; cap.stroke();
      cap.lineWidth = 8.6 * k; cap.strokeStyle = '#000'; const gr = cap.createLinearGradient(0, -26 * k, 0, 26 * k); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.55, '#fff6d8'); gr.addColorStop(1, '#ffd35a'); cap.fillStyle = gr; cap.shadowColor = 'rgba(0,0,0,.6)'; cap.shadowBlur = 4 * k; cap.shadowOffsetY = 3 * k; cap.strokeText(w[0], 0, 0); cap.shadowColor = 'transparent'; cap.fillText(w[0], 0, 0); cap.restore(); }
    // 2D info chip (top, inside safe zone) + hairline progress bar
    if (QP.get('chip')) { const [c1, c2] = QP.get('chip').split('|'); cap.save(); const x = 44 * k, y = H * .135, cw = 410 * k, chh = 78 * k; cap.fillStyle = 'rgba(14,20,34,.72)'; cap.beginPath(); cap.roundRect(x, y, cw, chh, 18 * k); cap.fill(); cap.fillStyle = '#e8c14a'; cap.beginPath(); cap.roundRect(x, y, 10 * k, chh, [18 * k, 0, 0, 18 * k]); cap.fill();
      cap.fillStyle = '#fff'; cap.font = `900 ${27 * k}px "Arial Black", Impact, sans-serif`; cap.textAlign = 'left'; cap.textBaseline = 'alphabetic'; cap.fillText(c1, x + 28 * k, y + 34 * k); cap.fillStyle = '#e8c14a'; cap.font = `700 ${19 * k}px "DejaVu Sans", Arial, sans-serif`; cap.fillText(c2 || '', x + 28 * k, y + 62 * k);
      cap.fillStyle = 'rgba(255,255,255,.22)'; cap.fillRect(0, H * .008, W, 5 * k); cap.fillStyle = '#e8c14a'; cap.fillRect(0, H * .008, W * Math.min(1, T / DUR), 5 * k); cap.restore(); }
    return true; };
  window.renderPreview = mkRender(PV, 15, CAPS);
  // ---- motion preview: planner assigns a different camera move + transition to every cut ----
  const MVspec = [
    { id: 0, anchor: { p: [-17, 3, 26], l: [3, 3.2, -15], fov: 52 }, dur: 2.0 },
    { id: 8, anchor: { p: [.2, 4.1, 3.4], l: [0, 0, -.1], fov: 42 }, dur: 1.8 },
    { id: 2, anchor: { p: [-.45, 1.55, 3.6], l: [1.2, 1.75, -4], fov: 50 }, dur: 2.0 },
    { id: 10, anchor: { p: [3.3, -.45, 2.9], l: [1.4, -.5, 1.7], fov: 42 }, dur: 1.6 },
    { id: 6, anchor: { p: [1.2, .9, 5.8], l: [-.6, 2.6, -4.4], fov: 50 }, dur: 1.8 },
    { id: 4, anchor: { p: [3.5, 6.5, 15.5], l: [0, 1.8, -3], fov: 52 }, dur: 2.0 },
    { id: 16, anchor: { p: [.15, 2.1, 9.2], l: [.1, 2, 0], fov: 40 }, dur: 1.9 },
    { id: 9, anchor: { p: [0, 5, 11], l: [0, .1, 0], fov: 40 }, dur: 1.9 } ];
  const MVK = { 0: 'apron', 2: 'cabin', 6: 'office', 4: 'tank', 16: 'windowP' };
  const MVplan = MO.planShots(MVspec), MVtr = MO.planTransitions(MVspec.length - 1); let MVt = 0;
  const MV = MVplan.shots.map((sh, n) => { const t0 = MVt; MVt += sh.dur; const base = SCN[sh.id], kind = MVK[sh.id];
    return { ...base, ...sh, t0, t1: MVt, tr: n ? MVtr[n - 1] : null, trDir: n % 2 ? 1 : -1, act: sh.id === 9 ? needles : (s2, lt, T) => { if (kind) window.animActors(base.g, kind, T); } }; });
  window.motionReport = () => ({ shots: MVplan.report, transitions: MVtr, cuts: MV.map(s => [s.t0, s.t1, s.id, s.move, s.tr]) });
  window.motionShots = MV;
  window.renderMotion = (T) => mkRender(MV, 15, [])(T);

  // ---- character-animation preview: legged walkers, lip-sync, gaze, head turns, reaction beats, staggered reactions ----
  const mkLegged = (o, pos, ry = 0) => { const c = makeChar({ noLegs: false, ...o }); c.userData.custom = true; c.position.set(...pos); c.rotation.y = ry; return c; };
  const walker = mkLegged({ outfit: 'pilot', suit: '#1d2c4d', lapel: '#16233f', hatType: 'pilot', hatColor: '#1d2c4d', hair: '#2a1c14', expr: 'proud' }, [-3.8, -.9, 1.5], 1.57);
  const greeter = mkLegged({ outfit: 'suit', suit: '#6b3b2c', stripe: '#a0654f', tie: '#e0b84a', hatType: 'fedora', hatColor: '#3d3a33', hair: '#1c120e', expr: 'deadpan' }, [.8, -.9, 1.5], 0);
  SCN[1].g.add(walker, greeter);
  walker.userData.walk = { from: [-3.8, 1.5], to: [-.8, 1.5], t0: .15, t1: 2.3, face: .5, stride: .62 };
  const IDLE = [[0, 'deadpan', 'rest']];
  const TLA = {
    apronW: [[0, 'proud', 'rest', null, {}], [2.3, 'happy', 'wave', 'nod', { yaw: -.1 }]],
    apronG: [[0, 'deadpan', 'rest', null, { talk: true, yaw: -.75, look: -1 }], [2.4, 'happy', 'point', 'nod', { talk: true, yaw: -.2 }]],
    office: [ [[3.2, 'think', 'chin', null, { yaw: .3 }], [4.2, 'shock', 'rest', 'take', { yaw: .6 }], [5.2, 'worry', 'shrug', 'shrug', {}]],
              [[3.2, 'worry', 'rest', null, { talk: true }], [4.34, 'shock', 'rest', 'take', { yaw: -.5 }], [5.3, 'sad', 'shrug', 'shrug', {}]],
              [[3.2, 'deadpan', 'paper', null, {}], [4.5, 'awe', 'rest', 'recoil', {}], [5.5, 'worry', 'chin', 'nod', {}]] ],
    cabin: [ [[6.4, 'deadpan', 'point', null, { talk: true, look: 1, yaw: .4 }], [7.6, 'worry', 'point', 'nod', { talk: true, look: -1, yaw: -.3 }], [8.7, 'happy', 'rest', 'nod', {}]],
             [[6.4, 'deadpan', 'rest', null, { yaw: -.4 }], [7.2, 'think', 'chin', 'nod', { yaw: .2 }], [8.5, 'awe', 'rest', 'recoil', {}]],
             [[6.4, 'worry', 'rest', null, { yaw: .3 }], [7.5, 'smug', 'paper', 'nod', { yaw: -.3 }], [8.9, 'happy', 'paper', 'shrug', {}]] ],
    tank: [ [[9.6, 'worry', 'rest', null, { yaw: .3 }], [10.6, 'shock', 'cheer', 'jump', {}], [11.7, 'awe', 'shrug', 'shrug', {}]],
            [[9.6, 'think', 'chin', null, { yaw: -.3 }], [10.74, 'shock', 'cheer', 'jump', {}], [11.8, 'worry', 'rest', 'recoil', {}]],
            [[9.6, 'deadpan', 'rest', null, {}], [10.9, 'shock', 'cheer', 'jump', {}], [12.0, 'awe', 'shrug', 'shrug', {}]] ],
    window: [[[12.8, 'awe', 'rest', null, { yaw: -.55, look: -1 }], [13.6, 'happy', 'rest', 'nod', { yaw: -.1 }], [14.3, 'proud', 'point', 'shrug', { yaw: .15 }]]] };
  const runTL = (grp, list, T) => grp.children.filter(c => c.userData && c.userData.set && c.userData.arm && !c.userData.custom).forEach((c, i) => actOne(c, list[i] || IDLE, i, T));
  const ASPEC = [
    { id: 1, anchor: { p: [0, .9, 9], l: [-.1, 1, 1.5], fov: 52 }, dur: 3.2, hand: .3 },
    { id: 6, anchor: { p: [2.5, 4.8, 5.5], l: [-.6, 2.2, -4.4], fov: 50 }, dur: 3.2 },
    { id: 2, anchor: { p: [-.45, 1.55, 3.6], l: [1.2, 1.75, -4], fov: 50 }, dur: 3.2 },
    { id: 4, anchor: { p: [3.4, .4, 8.5], l: [3.9, 2.4, -5], fov: 48 }, dur: 3.2 },
    { id: 16, anchor: { p: [.15, 2.1, 9.2], l: [.1, 2, 0], fov: 40 }, dur: 2.2 } ];
  const AACT = { 1: (T) => { SCN[1].g.children.forEach(c => { if (c.userData && c.userData.set && !c.userData.custom && c.position.z > 2 && c.position.x > -5 && c.position.x < 4) c.visible = false; }); actOne(walker, TLA.apronW, 0, T); actOne(greeter, TLA.apronG, 1, T); }, 6: (T) => runTL(SCN[6].g, TLA.office, T), 2: (T) => runTL(SCN[2].g, TLA.cabin, T), 4: (T) => runTL(SCN[4].g, TLA.tank, T), 16: (T) => runTL(SCN[16].g, TLA.window, T) };
  const APlan = MO.planShots(ASPEC), ATr = MO.planTransitions(ASPEC.length - 1, 2); let At = 0;
  const AV = APlan.shots.map((sh, n) => { const t0 = At; At += sh.dur; return { ...SCN[sh.id], ...sh, t0, t1: At, tr: n ? ATr[n - 1] : null, trDir: n % 2 ? 1 : -1, act: (s2, lt, T) => AACT[sh.id](T) }; });
  window.animReport = () => ({ shots: APlan.report, transitions: ATr, cuts: AV.map(s => [s.t0, s.t1, s.id, s.move, s.tr]) }); window.animShots = AV;
  window.renderAnim = (T) => mkRender(AV, 15, [])(T);

  // ======================= BATTERY VIDEO (31.6 s, NEW sets + NEW cast, authored to Todd word timings) =======================
  { const IDLE2 = [[0, 'deadpan', 'rest']]; Object.assign(LOOK, {
      lab:    { bg: '#cfd6df', fog: ['#cfd6df', 25, 80], hemi: ['#ffffff', '#9a8f80', .45], key: ['#fff6e8', 1.7, [-3, 6, 6]], rim: ['#c8e0ff', .8, [4, 3, -3]], exp: .95, bloom: [.25, .7, 1.4], env: .14 },
      bedroom: { bg: '#1a1f40', fog: ['#1a1f40', 30, 80], hemi: ['#8a9ae0', '#2a2038', .55], key: ['#ffd9a8', 1.1, [-3, 6, 6]], rim: ['#7a8cff', .9, [4, 3, -3]], exp: 1.05, bloom: [.4, .8, 1.1], env: .08 },
      cafe:    { bg: '#2a1c3a', fog: ['#2a1c3a', 30, 90], hemi: ['#ffe2c0', '#3a2a50', .55], key: ['#ffe2c0', 1.5, [-3, 7, 6]], rim: ['#c898ff', .9, [4, 3, -3]], exp: 1.0, bloom: [.35, .8, 1.1], env: .1 },
      beach:   { bg: '#a8dcf8', fog: ['#bfe4f8', 45, 120], hemi: ['#ffffff', '#e8cd8e', .75], key: ['#fff1c8', 2.3, [-4, 9, 6]], rim: ['#ffe8b0', .5, [4, 3, -3]], exp: .95, bloom: [.3, .7, 1.3], env: .2 },
      repair:  { bg: '#2f6a6a', fog: ['#2f6a6a', 30, 80], hemi: ['#fff0d8', '#6a6a58', .5], key: ['#fff0d8', 1.6, [-3, 7, 6]], rim: ['#bfe8ff', .6, [4, 3, -3]], exp: .98, bloom: [.3, .7, 1.3], env: .12 } });
    sk.lab = skyTex('#cfd6df', '#cfd6df', '#cfd6df'); sk.bedroom = skyTex('#1a1f40', '#1a1f40', '#1a1f40'); sk.cafe = skyTex('#2a1c3a', '#2a1c3a', '#2a1c3a'); sk.beach = ctex(1024, 512, (c, w, h) => { const gg = c.createLinearGradient(0, 0, 0, h); gg.addColorStop(0, '#4aa8e8'); gg.addColorStop(.55, '#a8dcf8'); gg.addColorStop(1, '#f4f0d8'); c.fillStyle = gg; c.fillRect(0, 0, w, h); let q = 91; const rr = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 90; i++) { const x = rr() * w, y = h * (.12 + rr() * .5), r = 12 + rr() * 34; c.fillStyle = `rgba(255,255,255,${.35 + rr() * .5})`; for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(x + (k - 2) * r * .8, y + (rr() - .5) * r * .4, r * (1.2 + rr() * .6), r * .55, 0, 0, 7); c.fill(); } } for (let i = 0; i < 2500; i++) { c.fillStyle = `rgba(255,255,255,${rr() * .12})`; c.fillRect(rr() * w, rr() * h, 3, 2); } }); sk.repair = skyTex('#2f6a6a', '#2f6a6a', '#2f6a6a');
    const BH = { THREE, std, box, ctex, clouds, cloudTex, comet, person, makeChar, S };
    const addB = (fn, look, bg, label) => { const g = mkC(); fn(g, BH); SCN.push({ g, look, bg, t0: 0, t1: 1, a: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, b: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, ap: .0004, mb: .008, sharp: true, act: () => { }, label }); return SCN[SCN.length - 1]; };
    const SBt = [addB(SB_.bedroom, 'bedroom', 'bedroom', 'BEDROOM'), addB(SB_.cellLab, 'lab', 'lab', 'CELL LAB'), addB(SB_.chargeCafe, 'cafe', 'cafe', 'CAFE'), addB(SB_.beach, 'beach', 'beach', 'BEACH'), addB(SB_.repairShop, 'repair', 'repair', 'REPAIR')];
    const BB = [0, 3.28, 6.4, 8.8, 12.3, 17.8, 19.25, 21.2, 23.4, 26.05, 28.2, 31.6];
    const BSC = [0, 2, 1, 1, 2, 3, 0, 3, 1, 4, 4];
    const BAN = [
      { p: [.3, 1.8, 4.2], l: [.2, 1.7, -2.4], fov: 46 },
      { p: [.5, .9, 5.5], l: [0, 3.4, -9.6], fov: 48 },
      { p: [0, 7, 19], l: [0, .5, 0], fov: 44, hand: 0 },
      { p: [0, 4.2, 9.5], l: [0, .9, .3], fov: 36, hand: 0 },
      { p: [-7, 1.2, -.5], l: [2, 1.4, -6.2], fov: 44 },
      { p: [2.2, .35, 6.4], l: [.2, 2.0, -1.8], fov: 48 },
      { p: [3, 5, 8], l: [-1, 1, -8], fov: 48 },
      { p: [-3, 5.5, 9], l: [0, 2, -4], fov: 50 },
      { p: [-1, 6, 15], l: [-.3, .8, -2.5], fov: 38, hand: 0 },
      { p: [.6, 2.0, 2.6], l: [.5, 1.8, -4.2], fov: 46 },
      { p: [-4, 1.0, 9], l: [2, 3, -9], fov: 54 } ];
    const BTL = {
      0: { sleepy: [[0, 'sad', 'rest', null, { yaw: .2 }], [1.7, 'shock', 'facepalm', 'take', { yaw: -.1 }], [2.9, 'worry', 'shrug', null, {}], [19.25, 'sad', 'rest', null, { yaw: .2 }], [20.3, 'worry', 'scratch', null, {}]] },
      2: { girl: [[3.28, 'happy', 'present', null, { yaw: .7 }], [4.9, 'think', 'think', null, { yaw: .2 }], [12.3, 'think', 'point', null, { yaw: .8 }], [14.2, 'awe', 'present', 'nod', { yaw: .7 }], [15.9, 'shock', 'stop', 'take', {}]] },
      3: { sweaty: [[17.8, 'sick', 'scratch', null, { yaw: -.1 }], [18.9, 'sick', 'cross', null, {}], [21.2, 'sick', 'facepalm', 'take', {}], [22.4, 'worry', 'shrug', null, {}]] },
      4: { tech: [[26.05, 'proud', 'hips', null, { yaw: .05 }], [28.2, 'happy', 'cheer', null, {}], [29.6, 'proud', 'salute', null, {}]] } };
    const bAct = (k) => (s2, lt, T) => { const cast = SBt[k].g.userData.cast || {}, tl = BTL[k] || {}; let i = 0; for (const key in cast) actOne(cast[key], tl[key] || IDLE2, i++, T); };
    const BPlan = MO.planShots(BAN.map((a, n) => ({ id: n, anchor: { p: a.p, l: a.l, fov: a.fov }, dur: BB[n + 1] - BB[n], hand: a.hand }))), BTr = MO.planTransitions(BAN.length - 1, 21);
    const BV = BPlan.shots.map((sh, n) => ({ ...SBt[BSC[n]], ...sh, t0: BB[n], t1: BB[n + 1], tr: n ? BTr[n - 1] : null, trDir: n % 2 ? 1 : -1, act: bAct(BSC[n]) }));
    window.battReport = () => ({ shots: BPlan.report, transitions: BTr, cuts: BV.map(s => [s.t0, s.t1, s.label, s.move, s.tr]) }); window.battShots = BV;
    const BCAP = [['WHY IS YOUR PHONE', 0, 1.25], ['BATTERY DYING', 1.25, 2.1], ['FASTER EVERY YEAR?', 2.1, 3.2], ['IT\'S WEARING OUT', 3.28, 4.7], ['ONE CHARGE', 4.7, 5.5], ['AT A TIME', 5.5, 6.3], ['LITHIUM-ION CELL', 6.5, 8.75], ['EVERY FULL CHARGE', 8.8, 10.2], ['WEARS IT DOWN A BIT', 10.2, 12.2], ['APPLE: 80% AFTER', 12.3, 15.1], ['500–1,000 CYCLES', 15.1, 17.75], ['HEAT MAKES IT WORSE', 17.8, 19.2], ['SO DOES 100%', 19.25, 21.15], ['FAST CHARGING', 21.2, 22.2], ['MORE HEAT', 22.2, 23.35], ['THE REAL REASON', 23.4, 24.5], ['NOT BROKEN', 24.5, 26.0], ['IT\'S JUST AGING', 26.05, 27.3], ['KEEP IT COOL', 27.3, 28.2], ['SWAP THE BATTERY', 28.2, 29.7], ['BEFORE THE PHONE', 29.7, 31.6]];
    window.renderBatt = (T) => mkRender(BV, 31.6, BCAP)(T); }

  // ======================= 3 AM VIDEO (35.2 s, NEW sets + NEW cast, authored to Todd word timings) =======================
  { const IDLE3 = [[0, 'deadpan', 'rest']]; Object.assign(LOOK, {
      night:   { bg: '#0a1224', fog: ['#0a1224', 30, 80], hemi: ['#6a82d0', '#1a1830', .5], key: ['#ffc890', .9, [-3, 6, 6]], rim: ['#5a78ff', 1.0, [4, 3, -3]], exp: 1.1, bloom: [.45, .8, 1.0], env: .08 },
      ctrl:    { bg: '#0e1830', fog: ['#0e1830', 30, 90], hemi: ['#a8c4ff', '#2c3a58', .85], key: ['#d8e4ff', 1.9, [-3, 7, 6]], rim: ['#ff4a3a', .9, [4, 3, -3]], exp: 1.15, bloom: [.4, .8, 1.1], env: .1 },
      stage:   { bg: '#2a0c14', fog: ['#2a0c14', 30, 90], hemi: ['#ffd8b0', '#3a1018', .32], key: ['#fff0c0', 1.15, [0, 8, 4]], rim: ['#ff8a6a', .7, [4, 3, -3]], exp: .9, bloom: [.35, .8, 1.2], env: .1 },
      archive: { bg: '#1c1810', fog: ['#1c1810', 30, 90], hemi: ['#ffe2b8', '#2a2418', .55], key: ['#ffe2b8', 1.5, [-3, 7, 6]], rim: ['#ff5a3a', .9, [4, 3, -3]], exp: 1.0, bloom: [.35, .8, 1.1], env: .1 },
      dawn:    { bg: '#f4c898', fog: ['#f4c898', 40, 110], hemi: ['#fff0d8', '#c89a70', .8], key: ['#ffd8a0', 2.0, [-4, 7, 6]], rim: ['#ffb878', .8, [4, 3, -3]], exp: .98, bloom: [.3, .7, 1.3], env: .18 } });
    sk.night = skyTex('#0a1224', '#0a1224', '#0a1224'); sk.ctrl = skyTex('#0e1830', '#0e1830', '#0e1830'); sk.stage = skyTex('#2a0c14', '#2a0c14', '#2a0c14'); sk.archive = skyTex('#1c1810', '#1c1810', '#1c1810'); sk.dawn = skyTex('#f4c898', '#f4c898', '#f4c898');
    const NH = { THREE, std, box, ctex, clouds, cloudTex, comet, person, makeChar, S };
    const addN = (fn, look, bg, label) => { const g = mkC(); fn(g, NH); SCN.push({ g, look, bg, t0: 0, t1: 1, a: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, b: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, ap: .0004, mb: .008, sharp: true, act: () => { }, label }); return SCN[SCN.length - 1]; };
    const SNt = [addN(SN_.bedroom3, 'night', 'night', 'BEDROOM 3AM'), addN(SN_.alarmRoom, 'ctrl', 'ctrl', 'ALARM CENTER'), addN(SN_.stage2012, 'stage', 'stage', 'STAGE 2012'), addN(SN_.archive, 'archive', 'archive', 'ARCHIVE'), addN(SN_.dawnDesk, 'dawn', 'dawn', 'DAWN DESK')];
    const NB = [0, 2.9, 4.08, 6.9, 9.8, 13.5, 16.3, 20.2, 24.15, 27.3, 30.1, 33.1, 35.2];
    const NSC = [0, 0, 1, 1, 2, 0, 1, 1, 3, 3, 3, 4];
    const NAN = [
      { p: [1.5, 2.2, 9], l: [-1, 1.5, -4], fov: 44 },
      { p: [-.2, 2.1, -5.5], l: [-.5, 1.95, -9], fov: 40 },
      { p: [0, 5.5, 16], l: [0, 1.5, -4], fov: 40, hand: 0 },
      { p: [.5, 3.8, 3], l: [0, 4.1, -9.6], fov: 48 },
      { p: [2.4, 2.3, 2.0], l: [.3, 2.0, -3.2], fov: 40 },
      { p: [-4, 6.5, 12], l: [0, 1.2, -3], fov: 42, hand: 0 },
      { p: [2, .8, 7], l: [-1, 4.4, -9], fov: 46 },
      { p: [-3.2, 2.8, -1.2], l: [-6.6, 3.0, -9.6], fov: 46 },
      { p: [0, 3.8, 11], l: [0, 2.2, -5], fov: 42, hand: 0 },
      { p: [2.2, 2.6, 2.0], l: [.4, 1.8, -4.5], fov: 40 },
      { p: [4.4, 3.6, 2.2], l: [6.0, 3.2, -2.6], fov: 54 },
      { p: [-1, 5.5, 9], l: [1.5, 1.6, -5], fov: 44, hand: 0 } ];
    const NTL = {
      0: { insomniac: [[0, 'worry', 'scratch', null, { yaw: .15 }], [2.9, 'shock', 'facepalm', 'take', { yaw: -.2 }], [13.5, 'sad', 'shrug', null, { yaw: .1 }], [14.6, 'shock', 'stop', 'take', {}]] },
      1: { operator: [[4.08, 'deadpan', 'chin', null, { yaw: .05 }], [6.9, 'deadpan', 'cross', null, {}], [16.3, 'shock', 'point', 'take', { yaw: .5 }], [18.9, 'worry', 'present', null, { yaw: .3 }], [20.2, 'shock', 'hide', 'take', {}], [22.0, 'sad', 'shrug', null, {}]] },
      2: { speaker: [[9.8, 'shock', 'hide', 'take', { yaw: .05 }], [11.2, 'worry', 'scratch', null, {}], [12.4, 'sad', 'facepalm', 'take', {}]] },
      3: { archivist: [[24.15, 'shock', 'stop', 'take', { yaw: -.1 }], [25.8, 'worry', 'present', null, {}], [27.3, 'smug', 'present', null, { yaw: .3 }], [28.6, 'proud', 'hips', null, {}], [30.1, 'smug', 'point', null, { yaw: .6 }], [31.7, 'happy', 'present', null, {}]] },
      4: { writer: [[33.1, 'happy', 'present', null, { yaw: .3 }], [34.0, 'happy', 'salute', null, {}]] } };
    const nAct = (k) => (s2, lt, T) => { const U = SNt[k].g.userData, cast = U.cast || {}, tl = NTL[k] || {}; let i = 0; for (const key in cast) actOne(cast[key], tl[key] || IDLE3, i++, T); if (U.calmNeedle) U.calmNeedle.rotation.z = T < 20.2 ? .9 : Math.max(.25, .9 - (T - 20.2) * .22); };
    const NPlan = MO.planShots(NAN.map((a, n) => ({ id: n, anchor: { p: a.p, l: a.l, fov: a.fov }, dur: NB[n + 1] - NB[n], hand: a.hand }))), NTr = MO.planTransitions(NAN.length - 1, 33);
    const NV = NPlan.shots.map((sh, n) => ({ ...SNt[NSC[n]], ...sh, t0: NB[n], t1: NB[n + 1], tr: n ? NTr[n - 1] : null, trDir: n % 2 ? 1 : -1, act: nAct(NSC[n]) }));
    window.nightReport = () => ({ shots: NPlan.report, transitions: NTr, cuts: NV.map(s => [s.t0, s.t1, s.label, s.move, s.tr]) }); window.nightShots = NV;
    const NCAP = [['WHY DO YOU SUDDENLY', 0, 1.2], ['REMEMBER EVERY', 1.2, 1.84], ['EMBARRASSING THING', 1.84, 2.9], ['AT 3 AM?', 2.9, 4.0], ['BECAUSE AT NIGHT', 4.08, 5.0], ['YOUR BRAIN HAS', 5.0, 5.9], ['NO DISTRACTIONS', 5.9, 6.85], ['NO PHONE', 6.9, 7.9], ['NO NOISE', 7.9, 8.9], ['NO WORK', 8.9, 9.75], ['JUST YOU', 9.8, 10.7], ['THAT AWKWARD THING', 10.7, 12.2], ['YOU SAID IN 2012', 12.2, 13.45], ['WORSE:', 13.5, 14.2], ['A TIRED BRAIN', 14.2, 15.2], ['OVERREACTS', 15.2, 16.25], ['STUDIES: SLEEP LOSS', 16.3, 17.9], ['THE AMYGDALA', 17.9, 19.0], ['ALARM CENTER', 19.0, 20.15], ['MORE REACTIVE', 20.2, 21.5], ['THE CALM PART', 21.5, 22.9], ['GETS WEAKER', 22.9, 24.1], ['AN OLD CRINGE', 24.15, 26.2], ['= EMERGENCY', 26.2, 27.25], ['THE REAL REASON', 27.3, 28.4], ['NOT PUNISHING YOU', 28.4, 30.05], ['REPLAYING OLD FILES', 30.1, 31.75], ['VOLUME UP', 31.75, 33.05], ['WRITE IT DOWN', 33.1, 34.0], ['GO BACK TO SLEEP', 34.0, 35.2]];
    window.renderNight = (T) => mkRender(NV, 35.2, NCAP)(T); }

  // ---- arm-gesture preview (10 s): every shot = one character, two library gestures, label pills ----
  const armMk = (sc, o, pos, ry) => { const c = mkLegged(o, pos, ry); SCN[sc].g.add(c); return c; };
  const PIL = { outfit: 'pilot', suit: '#1d2c4d', lapel: '#16233f', hatType: 'pilot', hatColor: '#1d2c4d', hair: '#2a1c14', expr: 'happy' };
  const SUT = { outfit: 'suit', suit: '#6b3b2c', stripe: '#a0654f', tie: '#e0b84a', hatType: 'fedora', hatColor: '#3d3a33', hair: '#1c120e', expr: 'smug' };
  const ENG = { outfit: 'lab', suit: '#eef0f3', tie: '#2d69ad', shirt: '#9ec2e8', glasses: true, hair: '#4a2f1c', expr: 'think' };
  const armCast = [ [1, PIL, [-2.5, -.9, 2.5], .35], [0, SUT, [2.6, -.9, 2.5], -.9], [1, ENG, [2.4, -.9, 3.5], -.3], [0, PIL, [-2.5, -.9, 3.2], .3], [1, SUT, [-1.6, -.9, 4], .25] ].map(([sc, o, p, ry]) => armMk(sc, o, p, ry));
  const ATL = [ [[0, 'happy', 'wave'], [1.0, 'proud', 'salute']], [[2.0, 'smug', 'point', null, { yaw: -.3, talk: true }], [3.0, 'happy', 'present', null, { yaw: .25 }]],
    [[4.0, 'think', 'think', null, { yaw: .2 }], [5.0, 'worry', 'scratch', null, { yaw: -.15 }]], [[6.0, 'happy', 'cheer'], [7.0, 'happy', 'clap']], [[8.0, 'worry', 'shrug'], [9.0, 'sad', 'facepalm']] ];
  const AMSPEC = armCast.map((c, n) => { const p = c.position; const ang = [[0, 1], [.5, 1], [-.5, 1], [.3, 1], [-.4, 1]][n]; const dist = 6.6, cy = [1.4, 3.2, .5, 1.4, 3.3][n];
    return { id: [1, 0, 1, 0, 1][n], anchor: { p: [p.x + ang[0] * 2.5, cy, p.z + dist], l: [p.x, 1.45, p.z], fov: 46 }, dur: 2.0, hand: .25 }; });
  const AMP = MO.planShots(AMSPEC), AMT = MO.planTransitions(AMSPEC.length - 1, 4); let Am = 0;
  const AM = AMP.shots.map((sh, n) => { const t0 = Am; Am += sh.dur; return { ...SCN[sh.id], ...sh, t0, t1: Am, tr: n ? AMT[n - 1] : null, trDir: n % 2 ? 1 : -1, act: (s2, lt, T) => {
    SCN[sh.id].g.children.forEach(c => { if (c.userData && c.userData.set && !c.userData.custom && c.position.z > -3 && Math.abs(c.position.x) < 8) c.visible = false; });
    armCast.forEach((c, k) => { c.visible = k === n; }); actOne(armCast[n], ATL[n], n, T); } }; });
  const ACAP = [['WAVE', 0.05, 1], ['SALUTE', 1, 2], ['POINT', 2, 3], ['PRESENT', 3, 4], ['THINK', 4, 5], ['SCRATCH HEAD', 5, 6], ['CHEER', 6, 7], ['CLAP', 7, 8], ['SHRUG', 8, 9], ['FACEPALM', 9, 10]];
  window.armReport = () => ({ shots: AMP.report, transitions: AMT, cuts: AM.map(s => [s.t0, s.t1, s.id, s.move, s.tr]) }); window.armShots = AM;
  window.renderArms = (T) => mkRender(AM, 10, ACAP)(T);

  const FV = (() => {
    const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), V3 = THREE.Vector3;
    const mkA = (i, kind, t0, t1, a, b, extra) => mkM(i, t0, t1, a, b, (sh, lt, T) => { if (kind) window.animActors(SCN[i].g, kind, T); if (extra) extra(sh, lt, T); });
    const skyAct = (i, breakAt) => (sh, lt, T) => { const U = SCN[i].g.userData, fl = U.flight; fl.rotation.set(Math.sin(T * 1.7) * .02, -.7, .02); fl.position.set(0, Math.sin(T * 1.1) * .08, 0);
      const hide = a => a.forEach(x => x.visible = false), clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
      const fallPos = (cwp, ang, sp, k, t) => [cwp.x + Math.cos(ang) * t * sp * 1.5, cwp.y + (1.4 + sp * .8) * (k % 3 === 0 ? .5 : 1) * t - 2.7 * t * t, cwp.z + Math.sin(ang * 2) * t * 1.3];
      const placeDebris = (cwp, bt, k, d, ang, sp, tr, burn) => { const on = bt > 0 && bt < 5; d.visible = on; tr.forEach(x => x.visible = false); if (!on) return; const p = fallPos(cwp, ang, sp, k, bt); d.position.set(p[0], p[1], p[2]); d.rotation.set(bt * (2 + sp * 1.4) + k, bt * (1.6 + k % 3) + k * .7, bt * (1.2 + sp)); tr.forEach((x, j) => { const tt = bt - (j + 1) * .11; if (tt <= 0) return; const q = fallPos(cwp, ang, sp, k, tt), hot = j < 2; x.visible = burn || !hot; if (!x.visible) return; x.position.set(q[0], q[1], q[2]); const a = Math.max(0, 1 - (j + 1) * .17) * Math.max(0, 1 - bt / 4.2); x.material.opacity = (hot ? .9 : .55) * a; const sc = (hot ? .7 : 1.0 + j * .35) * (d.scale.x || 1); x.scale.set(sc, sc, 1); }); };
      if (!U.fr) { // empty sky: smoke trail + wreckage still falling
        if (U.trail) U.trail.forEach((sp, k) => { sp.position.x = -7 + k * .95 + Math.sin(T * .8 + k) * .15; sp.position.y = 5.2 - k * .85 + Math.cos(T * .6 + k) * .1; });
        U.debris.forEach(([d, ang, sp], k) => { placeDebris(new V3(-3 + (k % 7) * .9, 4.6, -1 + (k % 4) * .4), lt * .9 + 1.2 + k * .18 - 1.2, k, d, ang * .2, sp * .5, U.dtrail[k], true); if (d.visible) d.position.y = Math.min(d.position.y, 4.6); }); return; }
      const cut = U.cut, bt = breakAt == null ? -1 : lt - breakAt, bb = Math.max(0, bt);
      U.fr.position.set(cut + bb * .85, bb * .7 - bb * bb * 1.0, 0); U.fr.rotation.set(bb * .5, 0, -bb * .55); U.rr.position.set(cut - bb * 1.7, -bb * bb * 2.0, bb * .9); U.rr.rotation.set(bb * .8, bb * .5, bb * 1.4); U.F.p.position.x = -cut; U.R.p.position.x = -cut; fl.updateMatrixWorld(true);
      for (const [P, sg] of [[U.F, 1], [U.R, -1]]) { const mm = P.p.matrixWorld; P.pl.setFromNormalAndCoplanarPoint(new V3(sg, 0, 0).transformDirection(mm), new V3(cut, 0, 0).applyMatrix4(mm)); }
      const cw = new V3(cut, 0, 0).applyMatrix4(fl.matrixWorld), on = bt > 0;
      // flash + shockwave ring
      U.flash.visible = on && bt < .3; if (U.flash.visible) { const a = 1 - bt / .3; U.flash.material.opacity = a; U.flash.scale.set(6 + bt * 34, 6 + bt * 34, 1); U.flash.position.set(cw.x, cw.y, cw.z + 1); }
      U.ring.visible = on && bt < .9; if (U.ring.visible) { U.ring.material.opacity = Math.max(0, .9 - bt * 1.05); const rs = 2 + bt * 30; U.ring.scale.set(rs, rs, 1); U.ring.position.set(cw.x, cw.y, cw.z + .8); }
      // fireball: layered additive puffs shifting white -> orange -> deep red
      const cA = new THREE.Color('#ffffff'), cB = new THREE.Color('#ff9a50'), cC = new THREE.Color('#7a2a14');
      U.fire.forEach((sp, k) => { const a = on ? Math.max(0, 1 - bt / (1.1 + (k % 4) * .18)) : 0; sp.visible = a > .01; if (!sp.visible) return; const age = clamp(bt / 1.3, 0, 1); sp.material.color.copy(age < .45 ? cA.clone().lerp(cB, age / .45) : cB.clone().lerp(cC, (age - .45) / .55)); sp.material.opacity = a * .6; sp.material.rotation = k * 1.3 + bt * (.5 + k % 3 * .3); const sc = (2.2 + k % 4 * .5) + bt * (5.6 + k % 3 * 1.7); sp.scale.set(sc, sc, 1); sp.position.set(cw.x + Math.cos(k * 2.4) * (.3 + bt * 1.7), cw.y + Math.sin(k * 1.9) * (.3 + bt * 1.1) + bt * .9, cw.z + .4 + k * .02); });
      // sparks: stretched streaks pointing along their velocity, plus round glints
      U.sparks.forEach((sp, k) => { const life = 1.0 + (k % 5) * .28, t = bt - (k % 4) * .02, vis = on && t > 0 && t < life; sp.visible = vis; if (!vis) return; const ang = k * 2.399, spd = 3.5 + (k % 7) * 1.2, vx = Math.cos(ang) * spd, vy = Math.sin(ang) * spd * .8 - 4.8 * t, fade = 1 - t / life; sp.material.opacity = fade; sp.material.rotation = Math.atan2(vy, vx); const sp2 = Math.hypot(vx, vy), len = clamp(sp2 * .16, .5, 2.4) * (.5 + fade * .5); sp.scale.set(len, .12 + (k % 3) * .05, 1); sp.position.set(cw.x + Math.cos(ang) * spd * t, cw.y + Math.sin(ang) * spd * t * .8 - 2.4 * t * t + .4, cw.z + Math.sin(ang * 3) * t); });
      U.glints.forEach((sp, k) => { const life = 1.6 + (k % 4) * .3, t = bt - .03 * (k % 5), vis = on && t > 0 && t < life; sp.visible = vis; if (!vis) return; const ang = k * 2.9 + 1, spd = 1.5 + (k % 6) * .9, fade = 1 - t / life; sp.material.opacity = fade; const sz = (.14 + (k % 3) * .08) * (.4 + fade); sp.scale.set(sz, sz, 1); sp.position.set(cw.x + Math.cos(ang) * spd * t, cw.y + Math.sin(ang) * spd * t - 2.2 * t * t + .3, cw.z + Math.sin(ang * 2) * t * .8); });
      // smoke: billowing dark clouds that rotate slowly and linger
      U.puffs.forEach((sp, k) => { const t0 = .12 + k * .05, t = bt - t0, vis = on && t > 0 && t < 4.4; sp.visible = vis; if (!vis) return; const warm = Math.max(0, 1 - t * 1.6); sp.material.color.setRGB(1, 1 - warm * .35, 1 - warm * .6); sp.material.opacity = Math.min(1, t * 3) * Math.max(0, 1 - t / 4.4) * .9; sp.material.rotation = k * 1.1 + t * (.12 + (k % 3) * .06); const sc = 2.8 + t * (2.6 + (k % 4) * .5); sp.scale.set(sc, sc, 1); sp.position.set(cw.x + Math.cos(k * 1.7) * (.6 + t * 1.3) - t * 1.4, cw.y + Math.sin(k * 2.3) * (.4 + t * .5) + t * (.5 + (k % 3) * .2), cw.z + .3 - k * .02); });
      // hot shards + glowing metal + orange light on the plane
      const heat = on ? Math.max(0, .55 - bt * .45) : 0; if (U.hotMat) U.hotMat.emissiveIntensity = heat; if (U.hotBlue) U.hotBlue.emissiveIntensity = heat * .8;
      U.light.position.set(cw.x, cw.y, cw.z + 3); U.light.intensity = on ? 45 * Math.max(0, 1 - bt / 1.4) : 0;
      U.shards.forEach((sh, k) => { const t = bt - .02 * (k % 6), vis = on && t > 0 && t < 3.2; sh.visible = vis; if (!vis) return; const ang = k * 2.17 + .5, spd = 2.2 + (k % 8) * .75; sh.position.set(cw.x + Math.cos(ang) * spd * t, cw.y + Math.sin(ang) * spd * t * .7 + 1.0 * t - 2.6 * t * t, cw.z + Math.sin(ang * 2.3) * t * 1.6); sh.rotation.set(t * (4 + k % 5), t * (3 + k % 3), t * (5 + k % 4)); });
      [U.fr, U.rr].forEach(gr => { if (gr.userData.cap) gr.userData.cap.visible = on; });
      // burning broken ends + trailing smoke behind each half
      const ends = [U.fr, U.rr]; U.halfFire.forEach((sp, h) => { sp.visible = on && bt < 3.2; if (!sp.visible) return; const wp = new V3(0, 0, 0).applyMatrix4(ends[h].matrixWorld); sp.position.set(wp.x, wp.y, wp.z + .6); const fl2 = 1.9 + Math.sin(T * 30 + h) * .35; sp.scale.set(fl2, fl2, 1); sp.material.opacity = Math.max(0, 1 - bt / 3.2) * .9; sp.material.rotation = T * 2 + h; });
      U.halfSmoke.forEach((sp, k) => { const h = k % 2, j = (k / 2 | 0), t = bt - j * .16, vis = on && t > 0 && t < 2.4; sp.visible = vis; if (!vis) return; const wp = new V3(0, 0, 0).applyMatrix4(ends[h].matrixWorld); sp.position.set(wp.x + (h ? -1 : 1) * .0 - t * .4, wp.y + .6 + t * .9, wp.z + .2); sp.material.opacity = Math.max(0, 1 - t / 2.4) * .7; const sc = 1.6 + t * 2.2; sp.scale.set(sc, sc, 1); });
      // wreckage
      U.debris.forEach(([d, ang, sp], k) => placeDebris(cw, bt - .05 - (k % 5) * .03, k, d, ang, sp, U.dtrail[k], true)); };
    const tankAct = (i, crackAt) => (sh, lt, T) => { const U = SCN[i].g.userData, cyc = T > 16.5 && T < 26.1 ? 1 + .045 * Math.max(0, Math.sin(T * 4.2)) : 1; U.fus.scale.set(1, cyc, cyc); U.crack.visible = T >= crackAt; };
    const needles = (sh, lt, T) => SCN[9].g.userData.needles.forEach(([nd, base, i]) => { nd.rotation.z = base + Math.sin(T * 5 + i * 1.3) * .5 + Math.min(1, lt) * .6; });
    const stress = (m, k, cr) => (sh, lt, T) => SCN[15].g.userData.draw(m(lt), k(lt), cr(lt), T);
    const ease2 = x => x * x * (3 - 2 * x);
    return [
      mkS(0, 0, 1.4, { p: [-16, 3, 30], l: [.5, 3.2, -15], fov: 54 }, { p: [-12.5, 2.9, 23.5], l: [1.5, 3.4, -15], fov: 50 }),
      mkM(8, 1.4, 2.9, { p: [0, 7.8, 1.4], l: [0, 0, 0], fov: 38 }, { p: [0, 6.9, 1.2], l: [0, 0, -.1], fov: 38 }),
      mkS(1, 2.9, 4.0, { p: [30, 3, 10], l: [-2, 3.4, -20], fov: 50 }, { p: [26, 2.8, 8.6], l: [-2, 3.4, -20], fov: 47 }),
      mkM(10, 4.0, 5.6, { p: [3.3, -.45, 2.9], l: [1.4, -.5, 1.7], fov: 42 }, { p: [2.6, -.4, 2.5], l: [1.5, -.5, 1.6], fov: 38 }),
      mkA(11, null, 5.6, 7.2, { p: [2, .8, 34], l: [.3, .2, 0], fov: 40 }, { p: [1, 1, 30], l: [.3, .3, 0], fov: 40 }, skyAct(11, null)),
      mkS(3, 7.2, 8.9, { p: [0, 1.35, 2.2], l: [0, 1.3, -15], fov: 46 }, { p: [0, 1.35, 1.2], l: [0, 1.3, -15], fov: 46 }),
      mkA(12, null, 8.9, 11.6, { p: [4, .8, 34], l: [.3, .2, 0], fov: 36 }, { p: [2, .5, 28], l: [.3, .1, 0], fov: 36 }, skyAct(12, 1.0)),
      mkM(13, 11.6, 13.3, { p: [0, 7.8, 1.4], l: [0, 0, 0], fov: 38 }, { p: [0, 6.9, 1.2], l: [0, 0, -.1], fov: 38 }),
      mkA(14, null, 13.3, 14.9, { p: [4, .8, 30], l: [0, .5, 0], fov: 36 }, { p: [2, .6, 27], l: [.3, .4, 0], fov: 36 }, skyAct(14, null)),
      mkA(6, 'officeW', 14.9, 16.5, { p: [1.6, 2.1, 5.8], l: [-.6, 2.4, -4.4], fov: 50 }, { p: [.7, 2.1, 4.8], l: [-.6, 2.4, -4.4], fov: 48 }, (sh, lt, T) => SCN[6].g.userData.qs.forEach((q, k) => { q.visible = lt > .3 + k * .25; q.position.y = 3.6 + Math.sin(T * 4 + k) * .08; })),
      mkA(4, 'tank', 16.5, 18.6, { p: [3.5, 2.6, 15.5], l: [0, 2, -3], fov: 52 }, { p: [2.2, 2.5, 13.5], l: [0, 2, -3.4], fov: 50 }, tankAct(4, 99)),
      mkA(5, 'tank', 18.6, 20.2, { p: [2, 2.4, 13], l: [2.6, 2.1, -5], fov: 48 }, { p: [1.5, 2.4, 11], l: [2.6, 2.1, -5], fov: 44 }, tankAct(5, 99)),
      mkM(9, 20.2, 21.6, { p: [0, .2, 17.5], l: [0, .1, 0], fov: 40 }, { p: [.2, .3, 15.5], l: [0, .2, 0], fov: 40 }, needles),
      mkA(4, 'tank', 21.6, 23.1, { p: [3, 2.4, 13], l: [2.4, 2.3, -4], fov: 50 }, { p: [2.6, 2.4, 11.5], l: [2.4, 2.3, -4], fov: 48 }, tankAct(4, 99)),
      mkA(5, 'tank', 23.1, 24.7, { p: [-6, 2.2, 1.5], l: [.5, 2.1, -4.5], fov: 42 }, { p: [-3.2, 2.3, .4], l: [0, 2.1, -4.4], fov: 36 }, tankAct(5, 99)),
      mkA(4, 'tank', 24.7, 26.1, { p: [-1.9, 2.5, -.2], l: [-.5, 2.2, -4.2], fov: 32 }, { p: [-1.3, 2.4, -1.4], l: [-.58, 2.17, -4.1], fov: 24 }, tankAct(4, 24.7)),
      mkM(15, 26.1, 28.7, { p: [0, 0, 8.7], l: [0, 0, 0], fov: 44 }, { p: [0, 0, 7.9], l: [0, 0, 0], fov: 44 }, stress(l => 0, l => .6, l => clamp((l - .2) / 2.0))),
      mkM(15, 28.7, 31.7, { p: [0, 0, 7.9], l: [0, 0, 0], fov: 44 }, { p: [0, 0, 6.9], l: [0, 0, 0], fov: 44 }, stress(l => 0, l => 1, l => 0)),
      mkM(15, 31.7, 33.6, { p: [0, 0, 6.9], l: [0, 0, 0], fov: 44 }, { p: [0, 0, 7.3], l: [0, 0, 0], fov: 44 }, stress(l => ease2(clamp(l / 1.1)), l => 1, l => 0)),
      mkM(15, 33.6, 34.6, { p: [0, 0, 7.3], l: [0, 0, 0], fov: 44 }, { p: [0, 0, 6.7], l: [0, 0, 0], fov: 44 }, stress(l => 1, l => 0, l => 0)),
      mkA(11, null, 34.6, 36.3, { p: [-1.5, .8, 35], l: [.3, .2, 0], fov: 40 }, { p: [-.5, .6, 31], l: [.3, .3, 0], fov: 40 }, skyAct(11, null)),
      mkA(16, 'windowP', 36.3, 39.0, { p: [.15, 2.1, 10.2], l: [.15, 2.0, 0], fov: 40 }, { p: [.1, 2.1, 9.2], l: [.1, 2.0, 0], fov: 40 }),
      mkA(11, null, 39.0, 41.2, { p: [1.5, 1, 35], l: [.3, .2, 0], fov: 40 }, { p: [.8, .8, 31], l: [.3, .3, 0], fov: 40 }, skyAct(11, null)) ];
  })();
  { const rf = mkRender(FV, 41.2, CAPS2); window.renderFull = (T) => { rf(T); const f = Math.max(0, Math.min(1, (T - 40.85) / .35)); if (f > 0) { cap.fillStyle = `rgba(0,0,0,${f})`; cap.fillRect(0, 0, W, H); } return true; }; }
  { const WP = await (await fetch('/comet/warp.json')).json(); const RX = [...WP.real, WP.realEnd], EX = [...WP.est, WP.estEnd];
    // voice-over time (t) -> storyboard time (u): piecewise-linear through word starts, so cuts/captions land on the real spoken words
    window.warpVO = (t) => { if (t <= RX[0]) return EX[0]; for (let i = 1; i < RX.length; i++) if (t <= RX[i]) { const k = (t - RX[i - 1]) / Math.max(1e-6, RX[i] - RX[i - 1]); return EX[i - 1] + k * (EX[i] - EX[i - 1]); } return Math.min(41.2, EX[EX.length - 1] + (t - RX[RX.length - 1])); };
    window.renderVO = (t) => window.renderFull(window.warpVO(t)); }
}

if (QP.get('look') !== 'off') { const _t0 = performance.now(); SCN.forEach(s => upgradeScene(s.g)); CM.forEach(s => s.g && upgradeScene(s.g)); built.forEach(s => upgradeScene(s.g)); window.__lookMs = performance.now() - _t0; }
