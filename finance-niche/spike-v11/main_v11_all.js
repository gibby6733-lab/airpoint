// STYLE B — cinematic 3D office. Per-scene light/grade presets, real DoF, bloom, dust.  window.renderB(shotIndex, t)
import * as THREE from 'three';
import { EffectComposer } from '/node_modules/three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '/node_modules/three/examples/jsm/postprocessing/RenderPass.js';
import { BokehPass } from '/node_modules/three/examples/jsm/postprocessing/BokehPass.js';
import { UnrealBloomPass } from '/node_modules/three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { GTAOPass } from '/node_modules/three/examples/jsm/postprocessing/GTAOPass.js';
import { ShaderPass } from '/node_modules/three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from '/node_modules/three/examples/jsm/postprocessing/OutputPass.js';
import { Reflector } from '/node_modules/three/examples/jsm/objects/Reflector.js'; window.__Reflector = Reflector;
import { LightProbeGenerator } from '/node_modules/three/examples/jsm/lights/LightProbeGenerator.js';
import { RoomEnvironment } from '/node_modules/three/examples/jsm/environments/RoomEnvironment.js';
import { makeChar, std, box } from './rig.js';
import * as S from './sets.js';
import * as SC from './scenes.js';
import * as MO from './motion.js';
import { RBox, upgradeScene } from './look.js';
import * as ARM from './arms.js';
import * as PC from './pacing.js';
import * as CAP from './caption.js';
import * as LT from './lighting.js';
import * as PF from './perform.js';
import * as DR from './dress.js';
import { buildWest } from './westscenes.js';
import * as DK from './scenes_dark.js';
import * as WB from './scenes_wombat.js';
import * as MB from './scenes_mummy.js';
import * as RB from './scenes_radi.js';
import * as PW from './scenes_pigwar.js';
import * as UR from './scenes_urine.js';
import * as EM from './scenes_emu.js';
import * as SY from './scenes_synod.js';
import * as DN from './scenes_dance.js';
import * as R2 from './scenes_radi2.js';
import * as PH from './scenes_prohib.js';
import * as AR from './scenes_arsenic.js';
import * as BR from './scenes_beer.js';
import * as ML from './scenes_molasses.js';
import * as PG from './scenes_pigs.js';

const QP = new URLSearchParams(location.search), W = +(QP.get('w') || 720), H = +(QP.get('h') || 1280), canvas = document.getElementById('gl'), cap = document.getElementById('cap').getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); renderer.localClippingEnabled = true;
renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
const pm = new THREE.PMREMGenerator(renderer), envTex = pm.fromScene(new RoomEnvironment(), .04).texture; window.__env = envTex;
const cam = new THREE.PerspectiveCamera(40, W / H, .1, 900);

// ---- light + grade presets (the story is told by mood) ----
const LOOK = {
  hookRed:   { bg: '#1a0805', fog: ['#3a0f06', 8, 30], hemi: ['#ff7a40', '#2a0a06', .12], key: ['#ff9055', 1.5, [-3, 4, 4]], rim: ['#ff3a20', 1.1, [3, 3, -3]], exp: 1.0, bloom: [.35, .6, 1.1], env: .05 },
  dawnClear: { bg: '#f7c79a', fog: ['#f6d9bb', 90, 420], hemi: ['#ffe9d0', '#8a7560', .45], key: ['#ffe2b8', 1.7, [16, 14, 8]], rim: ['#ffd0a0', .6, [10, 4, -10]], exp: 1.0, bloom: [.08, .4, 3.0], env: .2 },
  hall:   { bg: '#8a8f96', fog: ['#9aa0a8', 25, 90], hemi: ['#cfd8e4', '#5a5348', .5], key: ['#fff0d8', 1.5, [-4, 8, 5]], rim: ['#9ab8d8', .6, [5, 3, -4]], exp: .95, bloom: [.25, .7, 1.4], env: .12 },
  officeGold:{ bg: '#e8c88a', fog: ['#e2c086', 10, 45], hemi: ['#fff0d0', '#b88a55', .28], key: ['#ffd9a0', 1.5, [-3, 6, 5]], rim: ['#ffe8c0', .7, [4, 3, -4]], exp: .95, bloom: [.3, .7, 1.3], env: .12 },
  greyOffice:{ bg: '#aab1ba', fog: ['#b3bac4', 8, 40], hemi: ['#e8eef6', '#6a707a', .3], key: ['#f4f6fa', 1.5, [-3, 6, 5]], rim: ['#dfe8f5', .7, [4, 3, -4]], exp: .95, bloom: [.2, .7, 1.4], env: .1 },
  alcNight:  { bg: '#050a1c', fog: ['#0a1430', 70, 360], hemi: ['#5a78c0', '#0b1228', .22], key: ['#8fa8e8', .8, [-14, 18, 10]], rim: ['#6d8dff', .7, [8, 4, -6]], exp: 1.12, bloom: [.45, .6, .85], env: .06 },
  alcHall:   { bg: '#12161c', fog: ['#1a2029', 18, 70], hemi: ['#9fb0c8', '#2a2e36', .55], key: ['#d8e6fa', .85, [-4, 11, 6]], rim: ['#7a96c0', .5, [5, 4, -3]], exp: 1.05, bloom: [.3, .7, 1.1], env: .08 },
  alcCell:   { bg: '#0d1015', fog: ['#12161c', 14, 50], hemi: ['#7f93b4', '#1c2028', .26], key: ['#bcd0f0', .55, [-3, 7, 6]], rim: ['#6a88b8', .55, [4, 3, -3]], exp: 1.08, bloom: [.3, .7, 1.1], env: .06 },
  escDusk:   { bg: '#2a2038', fog: ['#7a5a64', 70, 340], hemi: ['#f0b890', '#3a3040', .55], key: ['#ffb074', 1.0, [12, 14, 12]], rim: ['#7a8ad8', .6, [-8, 4, -6]], exp: 1.1, bloom: [.4, .6, .9], env: .08 },
  escRoom:   { bg: '#241810', fog: ['#2e2018', 22, 90], hemi: ['#ffe0b8', '#3a2a20', .62], key: ['#ffe6c0', .9, [-3, 9, 7]], rim: ['#c09060', .4, [5, 4, -3]], exp: 1.08, bloom: [.35, .65, 1.0], env: .07 },
  escHill:   { bg: '#050a10', fog: ['#0a1620', 40, 240], hemi: ['#5a7a90', '#0a1018', .26], key: ['#8fb0d0', .7, [-10, 16, 10]], rim: ['#6d8dbf', .6, [8, 4, -6]], exp: 1.12, bloom: [.45, .6, .85], env: .06 },
  escForest: { bg: '#0a1418', fog: ['#16302e', 24, 130], hemi: ['#6a9a90', '#0c1c18', .75], key: ['#b0d0e0', 1.2, [-8, 16, 8]], rim: ['#6a8ab0', .9, [6, 4, -6]], exp: 1.4, bloom: [.4, .6, .9], env: .05 },
  escDawn:   { bg: '#3a3050', fog: ['#c08a90', 50, 260], hemi: ['#f4b8a8', '#3a3448', .6], key: ['#ffc890', 1.0, [14, 10, 8]], rim: ['#8a98e0', .55, [-8, 4, -6]], exp: 1.08, bloom: [.4, .6, .9], env: .08 },
  escCloister:{ bg: '#e8c890', fog: ['#e8c890', 60, 300], hemi: ['#ffe8c0', '#6a5a48', .75], key: ['#fff0c8', 1.1, [10, 14, 8]], rim: ['#c8d8f0', .4, [-8, 4, -6]], exp: 1.05, bloom: [.35, .65, 1.0], env: .08 },
  alcPipes:  { bg: '#0b0d10', fog: ['#10141a', 14, 50], hemi: ['#8fa0b0', '#20242a', .26], key: ['#ffe0b0', .5, [-3, 8, 6]], rim: ['#6a86b0', .5, [4, 3, -3]], exp: 1.08, bloom: [.35, .7, 1.1], env: .06 },
  nightBlue: { bg: '#0c1730', fog: ['#10203f', 6, 28], hemi: ['#4a68b8', '#0b1228', .12], key: ['#7f9ee8', .45, [-4, 5, 3]], rim: ['#6d8dff', .9, [4, 3, -3]], exp: 1.05, bloom: [.4, .7, 1.0], env: .05 },
};
const scene = new THREE.Scene(); scene.environment = envTex;
const hemi = new THREE.HemisphereLight(), key = new THREE.DirectionalLight(), rim = new THREE.DirectionalLight();
key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: .5, far: 40 }); key.shadow.bias = -.0004; key.shadow.normalBias = .03; key.shadow.radius = 4;
scene.add(hemi, key, key.target, rim);
const PRAC = [new THREE.PointLight(), new THREE.PointLight()]; PRAC.forEach(p => { p.intensity = 0; scene.add(p); });
function applyLook(n, focusPos, light) { const L = light ? LT.mergeLook(LOOK[n], light) : LOOK[n]; PRAC.forEach((p, i) => { const q = L.practicals && L.practicals[i]; if (q) { p.color.set(q[0]); p.intensity = q[1]; p.position.set(...q[2]).add(focusPos); p.distance = q[3]; p.decay = 1.6; } else p.intensity = 0; }); scene.background = new THREE.Color(L.bg); scene.fog = new THREE.Fog(L.fog[0], L.fog[1], L.fog[2]); hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2]; key.color.set(L.key[0]); key.intensity = L.key[1]; key.position.set(...L.key[2]).add(focusPos); key.target.position.copy(focusPos); rim.color.set(L.rim[0]); rim.intensity = L.rim[1]; rim.position.set(...L.rim[2]).add(focusPos); rim.target = key.target; renderer.toneMappingExposure = L.exp; scene.environmentIntensity = L.env * (+QP.get('envx') || 1); bloom.strength = L.bloom[0]; bloom.radius = L.bloom[1]; bloom.threshold = L.bloom[2]; }

// ---- post: render -> DoF (bokeh) -> bloom -> filmic output ----
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 })); composer.setPixelRatio(1); composer.setSize(W, H);
composer.addPass(new RenderPass(scene, cam));
// ---- opt-in render polish (see .claude/skills/render-polish): ?polish=ao,grade  &aoi=.45 &aor=.22 ----
const POL = QP.get('polish') || ''; let gtao = null; if (POL.includes('ao')) { gtao = new GTAOPass(scene, cam, W, H); gtao.output = GTAOPass.OUTPUT.Default; gtao.blendIntensity = +(QP.get('aoi')||.45); gtao.updateGtaoMaterial({ radius: +(QP.get('aor')||.22), distanceExponent: 1.4, thickness: 1.2, scale: 1.2, samples: 12, distanceFallOff: 1, screenSpaceRadius: false }); gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 }); composer.addPass(gtao); }
if (QP.get('ap')) window.AP = +QP.get('ap'); const bokeh = new BokehPass(scene, cam, { focus: 6, aperture: .0004, maxblur: .02 }); composer.addPass(bokeh);
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), .5, .8, .8); composer.addPass(bloom); composer.addPass(new OutputPass());
let gradeU = null; if (POL.includes('grade')) { const gp = new ShaderPass({ uniforms: { tDiffuse: { value: null }, tint: { value: new THREE.Vector3(1, 1, 1) }, sunUv: { value: new THREE.Vector2(.5, 1.2) }, rays: { value: .2 }, ca: { value: .35 }, sat: { value: 1.08 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse; uniform vec3 tint; uniform vec2 sunUv; uniform float rays, ca, sat; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  vec3 S(vec2 uv){ vec2 d=uv-.5; float k=ca*.0035*dot(d,d)*4.; return vec3(texture2D(tDiffuse,uv+d*k).r, texture2D(tDiffuse,uv).g, texture2D(tDiffuse,uv-d*k).b); }
  void main(){ vec3 c=S(vUv); float l=dot(c,vec3(.299,.587,.114)); c=mix(vec3(l),c,sat);
    c=mix(c*vec3(1.03,1.0,.96), c*vec3(.96,1.0,1.05), (1.-smoothstep(.0,.45,l))*.6); c*=tint; c=(c-.5)*1.06+.5;
    // light shafts + halation: radial streaks from bright pixels toward the light
    vec2 dl=(sunUv-vUv)/28.; vec2 uv=vUv+dl*h(vUv*vec2(1080.,1920.)+1.7); float w=1.; vec3 acc=vec3(0.); for(int i=0;i<28;i++){ uv+=dl; vec3 s=texture2D(tDiffuse,uv).rgb; float ls=dot(s,vec3(.299,.587,.114)); acc+=s*smoothstep(.93,1.25,ls)*w; w*=.9; }
    c+=acc/28.*rays*.7*vec3(1.,.93,.78); c*=1.06; float hl=smoothstep(.9,1.3,dot(c,vec3(.299,.587,.114))); c+=hl*vec3(.07,.02,0.);
    vec2 q=vUv-.5; q.x*=.75; float v=smoothstep(.85,.2,length(q)); c*=mix(.8,1.,v); c+=(h(vUv*vec2(1080.,1920.))-.5)*.022; gl_FragColor=vec4(c,1.); }` }); composer.addPass(gp); gradeU = gp.uniforms; }
const LOOKGRADE = { hookRed: [[1.06, .96, .92], .1], dawnClear: [[1.04, 1.0, .95], .12], hall: [[1.0, 1.0, 1.0], .15], officeGold: [[1.05, 1.0, .93], .08], greyOffice: [[.97, 1.0, 1.04], .12], nightBlue: [[.93, .98, 1.08], .08], cabin: [[1.05, 1.0, .94], .1], storm: [[.94, .98, 1.04], .15] };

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
const sk = { dawn: dawnSky(), day: skyTex('#3f86d6', '#8fc4f0', '#e4f1fc'), storm: skyTex('#2b3037', '#4a525c', '#6a727c'), cabin: skyTex('#cdbf9f', '#cdbf9f', '#cdbf9f'), dusk: skyTex('#241f52', '#c95a80', '#f7b36a'), escDusk: skyTex('#2a2a66', '#d06880', '#ffb070'), escDawn: skyTex('#4a4a8a', '#e8908a', '#ffd0a0'), escHill: skyTex('#02050a', '#06101c', '#102030'), escCloister: skyTex('#88b8e8', '#f0d8a8', '#ffe8b0'), night: skyTex('#03051a', '#091233', '#1a2a55') };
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
    const fd = s.rack ? s.rack[0] + (s.rack[1] - s.rack[0]) * MO.E.inOutCubic(clamp01((u - .15) / .6)) : P.distanceTo(Lk); return { P, Lk, fov: c.fov, focus: fd, lt, roll: c.roll || 0 }; }
  const k = u * .5 + ease(u) * .5, A = s.a, B = s.b;
  const P = new THREE.Vector3(...A.p).lerp(new THREE.Vector3(...B.p), k), Lk = new THREE.Vector3(...A.l).lerp(new THREE.Vector3(...B.l), k);
  if (s.shake) { P.x += Math.sin(T * 31) * .05; P.y += Math.sin(T * 27 + 1) * .05; } else { P.x += Math.sin(T * .9) * .03; }
  return { P, Lk, fov: A.fov + (B.fov - A.fov) * k, focus: P.distanceTo(Lk), lt, roll: (A.roll || 0) + ((B.roll || 0) - (A.roll || 0)) * k };
}
window.camPose = (shots, T) => { const s = shots.find(x => T >= x.t0 && T < x.t1) || shots[shots.length - 1], c = camPose(s, T); return { p: c.P.toArray(), l: c.Lk.toArray(), fov: c.fov, shot: shots.indexOf(s) }; };

// ---- baked indirect light: capture the lit room from its centre (cube), PMREM it, feed it back as environment (2 bounces) ----
const GIQ = QP.get('gi'); const GI_I = +(QP.get('gi') || 1), GI_HEMI = QP.has('gihemi') ? +QP.get('gihemi') : .6, GI_SAT = QP.has('gisat') ? +QP.get('gisat') : .55, GI_CON = QP.has('gicon') ? +QP.get('gicon') : 1.2, GI_WIN = QP.has('win') ? +QP.get('win') : 1, GI_COOL = (QP.get('gicool') || '.94,.99,1.08').split(',').map(Number); const giCache = new Map(), giFront = { PSHIP: 14.3, PCAMP: 14.3, PCOMPANY: 14.3, PGARDEN: 14.3, UTAX: 14.3, UFORUM: 14.3, UPALACE: 14.3, UFULLERY: 14.3, EOFFICE: 14.3, EBARN: 14.3, ECAMP: 14.3, EFIELD: 14.3, SCOUNCIL: 14.3, SJAIL: 14.3, SCRYPT: 14.3, SHALL: 14.3, DSHRINE: 14.3, DPHYS: 14.3, DSQUARE: 14.3, DSTREET: 14.3, STUDY: 14.3, SICK: 14.3, CLUB: 14.3, FACT: 14.3, DRUG: 14.3, GRNRM: 14.3, MORGUE: 14.3, OFFICE: 14.3, WARE: 14.3, PLANT: 14.3, SPEAK: 14.3, SURGERY: 14.3, GOODS: 14.3, SLAB: 14.3, TAXOFF: 14.3, INQUEST: 14.3, GILES: 14.3, BREWERY: 14.3, PUB: 14.3, MOP: 14.3, SURGE: 14.3, TANK: 14.3, NEND: 14.3, PARLOUR: 12.3, WORKSHOP: 14.3, 'PATENT OFFICE': 14.3, LAB: 14.3, GUT: 14.3, STAGE: 14.3, STUDIO: 14.3, MILL: 14.3, GALLERY: 14.3, SHOP: 14.3, TONIC: 14.3, WORKS: 14.3, WARD: 14.3, CRYPT: 14.3, STREET: 14.3, COURT: 14.3, TAVERN: 14.3 };
const giGradeMat = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { t: { value: null }, sat: { value: GI_SAT }, con: { value: GI_CON }, tint: { value: new THREE.Vector3(...GI_COOL) }, flipx: { value: +(QP.get('giflip') || 1) } }, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: 'uniform samplerCube t; uniform float sat, con, flipx; uniform vec3 tint; varying vec3 d; void main(){ vec3 c = textureCube(t, vec3(flipx*d.x, d.y, d.z)).rgb; float l = dot(c, vec3(.2126,.7152,.0722)); c = mix(vec3(l), c, sat) * tint; c = pow(max(c, 0.), vec3(con)); gl_FragColor = vec4(c, 1.); }' });
const giBox = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), giGradeMat), giScene = new THREE.Scene(); giScene.add(giBox);
function giGrade(rtc, size) { const o = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType }), c2 = new THREE.CubeCamera(.1, 10, o); giGradeMat.uniforms.t.value = rtc.texture; c2.update(renderer, giScene); return o; }
const GI_SPEC = QP.has('gispec') ? +QP.get('gispec') : 1;
async function giBake(s) {
  if (giCache.has(s.g)) return;
  const pos = s.giPos ? new THREE.Vector3(...s.giPos) : new THREE.Vector3(0, 3.0, 1.5), size = +(QP.get('gires') || 128), rtc = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType }), cc = new THREE.CubeCamera(.1, 300, rtc); cc.position.copy(pos);
  const keepEnv = scene.environment, fz = QP.get('gifront') === '0' ? null : giFront[s.label];
  s.g.traverse(o => { if (o.isSpotLight && o.userData.win) o.intensity *= GI_WIN; });
  let wall = null; if (fz) { wall = new THREE.Mesh(new THREE.PlaneGeometry(90, 40), new THREE.MeshStandardMaterial({ color: '#6a5650', roughness: 1 })); wall.rotation.y = Math.PI; wall.position.set(0, 12, fz); s.g.add(wall); }
  const hv = hemi.intensity; hemi.intensity = hv * GI_HEMI; let prev = null, probe = null;
  for (let pass = 0; pass < 2; pass++) { scene.environment = prev; scene.environmentIntensity = pass ? GI_I : 0; cc.update(renderer, scene); const g = giGrade(rtc, size), e = pm.fromCubemap(g.texture).texture; if (pass) probe = await LightProbeGenerator.fromCubeRenderTarget(renderer, g); g.dispose(); if (prev) prev.dispose(); prev = e; }
  hemi.intensity = hv; if (wall) { s.g.remove(wall); wall.geometry.dispose(); } probe.intensity = 0; scene.add(probe);
  giCache.set(s.g, { env: prev, probe }); rtc.dispose(); scene.environment = keepEnv;
}
function giApply(s) {
  const c = giCache.get(s.g); if (!c) { console.log('GI not baked for', s.label); return; }
  giCache.forEach(v => v.probe.intensity = 0); const gk = ({ PSHIP: 0.3, PCAMP: 0.3, PCOMPANY: 0.3, PGARDEN: 0.3, UTAX: 0.3, UFORUM: 0.2, UPALACE: 0.3, UFULLERY: 0.3, EOFFICE: 0.3, EBARN: 0.3, ECAMP: 0.3, EFIELD: 0.12, SCOUNCIL: 0.3, SJAIL: 0.3, SCRYPT: 0.3, SHALL: 0.3, DSHRINE: 0.3, DPHYS: 0.3, DSQUARE: 0.3, DSTREET: 0.3, STUDY: 0.15, SICK: 0.25, CLUB: 0.12, FACT: 0.3, DRUG: 0.3, GRNRM: 0.3, MORGUE: 0.3, OFFICE: 0.3, WARE: 0.3, PLANT: 0.3, SPEAK: 0.3, SURGERY: 0.3, GOODS: 0.3, SLAB: 0.3, TAXOFF: 0.3, INQUEST: 0.3, GILES: 0.3, BREWERY: 0.3, PUB: 0.3, MOP: 0.3, SURGE: 0.3, TANK: 0.3, NEND: 0.3, BUSH: .1, LAB: .3, RIDGE: .45, GARDEN: .3, GOLF: .12, TONIC: .3, WARD: .25, STREET: .3, COURT: .3, TAVERN: .3, GALLOWS: .12, PEN: .06 })[s.label] ?? 1; c.probe.intensity = GI_I * gk; scene.environment = c.env; scene.environmentIntensity = GI_SPEC * gk; hemi.intensity *= GI_HEMI;
}
window.giBake = giBake; window.giCache = giCache;
function drawComet(s, T) {
  built.forEach(b => b.g.visible = false); CS.forEach(x => x.g.visible = false); CM.forEach(x => x.g.visible = x === s); s.g.visible = true; clipRoom.visible = false;
  const { P, Lk, fov, focus, lt, roll } = camPose(s, T);
  cam.fov = fov; cam.position.copy(P); cam.lookAt(Lk); if (roll) cam.rotateZ(roll); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  applyLook(s.look, Lk, s.light); scene.background = sk[s.bg];
  if (s.look === 'storm') { const fl = (T % 1.7) < .09 ? 1 : 0; if (fl) { hemi.intensity += 2.2; scene.background = skyTex('#cfd6e4', '#dfe5f0', '#f0f3fa'); } }
  bokeh.uniforms.focus.value = Math.max(1, focus); bokeh.uniforms.aperture.value = s.ap * (+QP.get("apm") || 1); bokeh.uniforms.maxblur.value = s.mb ?? .028; bokeh.enabled = !s.sharp;
  s.act(s, Math.max(0, lt), T);
  if (GIQ) giApply(s);
  if (gtao) gtao.enabled = !['dawn', 'day', 'storm'].includes(s.bg);   // GTAO produces blocky artefacts on open-sky backgrounds
  if (gradeU) { const LS = s.light ? LT.LIGHT[s.light] : null, g = LS ? [LS.tint, LS.rays] : (LOOKGRADE[s.look] || [[1, 1, 1], .2]); gradeU.tint.value.set(...g[0]); gradeU.rays.value = g[1]; const sd = key.position.clone().sub(key.target.position).normalize().multiplyScalar(100).add(cam.position).project(cam); gradeU.sunUv.value.set(sd.x * .5 + .5, sd.y * .5 + .5); if (sd.z > 1) gradeU.rays.value = 0; }
  if (window.__noRender) return;
  composer.render();
}
window.__doRender = () => composer.render();
window.__focusHead = (nm) => { const c = window.__lus[nm], q = new THREE.Vector3(); c.userData.head.getWorldPosition(q); cam.position.set(q.x + 1.2, q.y + .1, q.z + 4.6); cam.fov = 22; cam.updateProjectionMatrix(); cam.lookAt(q); cam.updateMatrixWorld(); };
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
  { name: 'MINER (STICK STYLE)', o: { stick: true, flat: true, outfit: 'plain', suit: '#2f9a92', skin: '#dedad0', shirt: '#2f9a92', hair: '#14100e', sleeve: '#2a1d24', cuff: '#2a1d24', pants: '#2a1d24', hatType: 'beanie', hatColor: '#d9a53a', hatBand: '#b48224', expr: 'bored' }, arms: [[-.62, .78, .15], [.62, 1.1, .55]] },
  { name: 'THE BOSS', o: { outfit: 'suit', suit: '#6e1522', stripe: '#a8424f', lapel: '#4a0e16', tie: '#d9a93a', square: '#d9a93a', hatType: 'bowler', hatColor: '#1c1a1c', hair: '#1c120e', skin: '#f4e2c0', mustache: true, expr: 'angry', scale: 1.05 }, arms: [[-.62, .8, .3], [.62, .8, .3]] },
];
const FACES = ['happy', 'laugh', 'wink', 'proud', 'smug', 'think', 'awe', 'shock', 'scared', 'worry', 'sad', 'angry'];
const showShots = [];
const showBg = () => { const g = mkC(); const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), std('#cdbf9f', { roughness: .9 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; g.add(fl); const wl = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshStandardMaterial({ map: skyTex('#e9dcc0', '#dccfae', '#cdbf9f'), roughness: 1 })); wl.position.set(0, 9, -3.2); g.add(wl); return g; };
CAST.forEach((c, i) => { const g = showBg(); const ch = makeChar({ noLegs: false, ...c.o }); ch.rotation.y = i % 2 ? -.35 : .35; g.add(ch); ch.userData.set(c.o.expr, 0.5, 0); c.arms.forEach((a, k) => ch.userData.arm(k, ...a)); if (c.wrench) { const w = new THREE.Group(); w.add(box(.07, .5, .04, std('#a8adb5', { metalness: .9, roughness: .3 }), 0, 0, 0)); const hd = new THREE.Mesh(new THREE.TorusGeometry(.1, .04, 8, 16, 4.6), std('#a8adb5', { metalness: .9, roughness: .3 })); hd.position.set(0, .28, 0); w.add(hd); w.position.set(.7, 1.2, .3); w.rotation.z = -.4; ch.add(w); }
  showShots.push({ g, look: 'cabin', bg: 'cabin', t0: 0, t1: 1, a: { p: [0, c.o.stick ? 1.9 : 1.5, c.o.stick ? 9.2 : 7.2], l: [0, c.o.stick ? 1.75 : 1.28, 0], fov: 34 }, b: { p: [0, c.o.stick ? 1.9 : 1.5, c.o.stick ? 9.2 : 7.2], l: [0, c.o.stick ? 1.75 : 1.28, 0], fov: 34 }, ap: .0012, act: () => { }, label: c.name }); });
FACES.forEach((e, i) => { const g = showBg(); const c = CAST[i % 6].o; const ch = makeChar({ ...c, hatType: undefined, expr: e, noLegs: true, mustache: i % 6 === 5 ? true : c.mustache }); ch.rotation.y = i % 2 ? -.18 : .18; g.add(ch); ch.userData.set(e, 0.5, 0); ch.userData.arm(0, -.66, .8, .2); ch.userData.arm(1, .66, .8, .2);
  showShots.push({ g, look: 'cabin', bg: 'cabin', t0: 0, t1: 1, a: { p: [0, 2.05, 3.7], l: [0, 2.0, 0], fov: 36 }, b: { p: [0, 2.05, 3.7], l: [0, 2.0, 0], fov: 36 }, ap: .0008, act: () => { }, label: e.toUpperCase() }); });

// ---- stick-style mine yard: props in hands, sitting, leaning, new faces, hats, signage, light shaft + dust ----
{ const g = mkC(), rr = (() => { let q = 7; return () => (q = (q * 16807) % 2147483647) / 2147483647; })();
  const MB = (w, h, d, col, x, y, z, o) => { const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof col === 'string' ? std(col, o) : col); me.position.set(x, y, z); me.castShadow = me.receiveShadow = true; g.add(me); return me; };
  // ======== REFERENCE-GRADE BACKGROUND DETAIL (sandstone grain + seams + veins, real wood grain, joinery, small props) ========
  const noise2 = (x, y) => Math.sin(x * 1.7 + Math.sin(y * 1.3) * 2) * Math.cos(y * 1.1 + Math.sin(x * .9) * 2);
  const mkRock = (W, H, nVein, bake) => { const mk = () => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; return cv; }, cA = mk(), cB = mk(), a = cA.getContext('2d'), b = cB.getContext('2d'), k0 = W / 1024;
    a.fillStyle = '#c28650'; a.fillRect(0, 0, W, H); b.fillStyle = '#808080'; b.fillRect(0, 0, W, H);
    for (let i = 0; i < 120 * k0 * k0; i++) { const x = rr() * W, y = rr() * H, r = (60 + rr() * 190) * k0, k = .55 + rr() * .8; a.fillStyle = `rgba(${(215 * k) | 0},${(150 * k) | 0},${(88 * k) | 0},.42)`; a.beginPath(); a.ellipse(x, y, r, r * .7, rr() * 3, 0, 6.3); a.fill(); }
    const soft = (c, cell, al) => { const w = Math.ceil(W / cell), h = Math.ceil(H / cell), t = document.createElement('canvas'); t.width = w; t.height = h; const x = t.getContext('2d'), im = x.createImageData(w, h); for (let i = 0; i < w * h; i++) { const v = rr() * 255; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); c.save(); c.globalAlpha = al; c.globalCompositeOperation = 'overlay'; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(t, 0, 0, W, H); c.restore(); };
    for (const [cell, al] of [[170, .55], [64, .4], [24, .3]]) { soft(a, cell * k0, al * .8); soft(b, cell * k0, al); }
    const sm = (c, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; };
    // faceted slab seams: long jagged polylines + light edge catch
    for (let i = 0; i < 26 * k0; i++) { let x = rr() * W, y = rr() * H, pa = rr() * 6.28; const pts = [[x, y]]; for (let k = 0; k < 9; k++) { pa += (rr() - .5) * .6; x += Math.cos(pa) * 80 * k0; y += Math.sin(pa) * 80 * k0; pts.push([x, y]); } for (const [c, col, lw] of [[a, 'rgba(60,30,12,.5)', 1.8], [b, 'rgba(0,0,0,.6)', 3], [a, 'rgba(255,225,170,.28)', 1]]) { sm(c, col, lw); c.beginPath(); pts.forEach(([qx, qy], k) => k ? c.lineTo(qx + (col.includes('255,225') ? 2 : 0), qy + (col.includes('255,225') ? 2 : 0)) : c.moveTo(qx, qy)); c.stroke(); } }
    const vein = (x, y, ang, len, wd, depth) => { if (depth > 5 || len < 8) return; let px = x, py = y, pa = ang; const pts = []; for (let k = 0; k < 8; k++) { pa += (rr() - .5) * .9; px += Math.cos(pa) * len / 8; py += Math.sin(pa) * len / 8; pts.push([px, py]); } for (const [c, col, lw] of [[a, 'rgba(26,14,10,.5)', wd * .7], [b, 'rgba(0,0,0,.6)', wd]]) { sm(c, col, lw); c.beginPath(); c.moveTo(x, y); pts.forEach(([qx, qy]) => c.lineTo(qx, qy)); c.stroke(); } pts.forEach(([qx, qy], k) => { if (k % 2 === 1 && rr() < .8) vein(qx, qy, pa + (rr() < .5 ? -1 : 1) * (.5 + rr() * .6), len * .55, Math.max(1, wd * .65), depth + 1); }); };
    for (let i = 0; i < nVein * .4; i++) vein(rr() * W, rr() * H, rr() * 6.28, (170 + rr() * 140) * k0, 3 + rr() * 3, 0);
    for (let i = 0; i < 20 * k0; i++) { const x = rr() * W, y = rr() * H; a.fillStyle = '#2a170c'; a.beginPath(); a.ellipse(x, y, 5, 4, 0, 0, 6.3); a.fill(); b.fillStyle = '#000'; b.beginPath(); b.ellipse(x, y, 6, 5, 0, 0, 6.3); b.fill(); }
    if (bake) bake(a, W, H);
    const tx = c => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }; const m = tx(cA); m.colorSpace = THREE.SRGBColorSpace; return { map: m, bump: tx(cB) }; };
  // wall texture is ONE big non-tiling 2048x1024 sheet: baked dark corners, deep shadow pockets, warm pools around the lantern/candle
  const rockWall = mkRock(2048, 1024, 16, (a, W, H) => {
    for (let i = 0; i < 34; i++) { const x = rr() * W, y = rr() * H, r = 90 + rr() * 220; const g2 = a.createRadialGradient(x, y, 0, x, y, r); g2.addColorStop(0, 'rgba(25,12,5,.55)'); g2.addColorStop(1, 'rgba(25,12,5,0)'); a.fillStyle = g2; a.fillRect(x - r, y - r, r * 2, r * 2); }
    for (let i = 0; i < 20; i++) { const x = rr() * W, y = rr() * H, r = 70 + rr() * 160; const g2 = a.createRadialGradient(x, y, 0, x, y, r); g2.addColorStop(0, 'rgba(255,205,140,.32)'); g2.addColorStop(1, 'rgba(255,205,140,0)'); a.fillStyle = g2; a.fillRect(x - r, y - r, r * 2, r * 2); }
    const vg = a.createRadialGradient(W / 2, H * .62, H * .16, W / 2, H * .62, W * .62); vg.addColorStop(0, 'rgba(10,5,2,0)'); vg.addColorStop(1, 'rgba(10,5,2,.85)'); a.fillStyle = vg; a.fillRect(0, 0, W, H);
    const tp = a.createLinearGradient(0, 0, 0, H * .3); tp.addColorStop(0, 'rgba(8,4,2,.75)'); tp.addColorStop(1, 'rgba(8,4,2,0)'); a.fillStyle = tp; a.fillRect(0, 0, W, H * .3); });
  const rockSet = mkRock(1024, 1024, 7, null), rockCeil = mkRock(1024, 1024, 8, (a, W, H) => { for (let i = 0; i < 22; i++) { const x = rr() * W, y = rr() * H, r = 80 + rr() * 180; const g2 = a.createRadialGradient(x, y, 0, x, y, r); g2.addColorStop(0, 'rgba(10,5,2,.6)'); g2.addColorStop(1, 'rgba(10,5,2,0)'); a.fillStyle = g2; a.fillRect(x - r, y - r, r * 2, r * 2); } });
  
  const rockMat = (rx = 3, ry = 1.5, set = rockSet, vc = false) => { const m = set.map.clone(), b = set.bump.clone(); m.repeat.set(rx, ry); b.repeat.set(rx, ry); m.needsUpdate = b.needsUpdate = true; return std('#ffffff', { map: m, bumpMap: b, bumpScale: 3.2, roughness: 1, vertexColors: vc }); };
  const darken = (geo, f) => { const p = geo.attributes.position, col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = f(p.getX(i), p.getY(i), p.getZ(i)); col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = k; } geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); };
  // sculpted wall: displaced plane so the rock bulges instead of being flat
  { const geo = new THREE.PlaneGeometry(36, 16, 90, 40), pa = geo.attributes.position; for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i); pa.setZ(i, noise2(x * .35, y * .4) * .55 + noise2(x * .9 + 3, y * .8) * .18 + (Math.abs(x) > 10 ? (Math.abs(x) - 10) * .5 : 0)); } geo.computeVertexNormals(); darken(geo, (x, y) => Math.max(.18, 1 - Math.pow(Math.abs(x) / 17, 2.2) * .8 - Math.max(0, y - 6) * .06)); const wall = new THREE.Mesh(geo, rockMat(1, 1, rockWall, true)); wall.position.set(0, 7, -8.4); wall.receiveShadow = true; g.add(wall); }
  // ceiling: sculpted rock slab overhead with a bright skylight hole, dark corners, timber cross-beams
  { const geo = new THREE.PlaneGeometry(40, 24, 70, 40), pa = geo.attributes.position; for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i); pa.setZ(i, noise2(x * .3 + 5, y * .35) * .7 + noise2(x * .8, y * .7) * .22); } geo.computeVertexNormals(); darken(geo, (x, y) => Math.max(.12, .75 - Math.pow(Math.abs(x) / 20, 2) * .6)); const ce = new THREE.Mesh(geo, rockMat(1.4, .9, rockCeil, true)); ce.rotation.x = Math.PI / 2; ce.position.set(0, 9.9, 2.2); ce.receiveShadow = true; g.add(ce);
    const skt = ctex(256, 256, (c, w, h) => { const gr = c.createRadialGradient(128, 128, 6, 128, 128, 126); gr.addColorStop(0, 'rgba(235,246,255,1)'); gr.addColorStop(.38, 'rgba(205,228,255,.85)'); gr.addColorStop(.7, 'rgba(170,150,120,.28)'); gr.addColorStop(1, 'rgba(120,90,60,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 26; i++) { const an = i / 26 * 6.28 + Math.random() * .2, rd = 112 + Math.random() * 14; c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.ellipse(128 + Math.cos(an) * rd, 128 + Math.sin(an) * rd, 16 + Math.random() * 12, 9 + Math.random() * 8, an, 0, 6.3); c.fill(); } });
    const sk = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.6), new THREE.MeshBasicMaterial({ map: skt, transparent: true, depthWrite: false, opacity: .7, toneMapped: false })); sk.rotation.x = Math.PI / 2; sk.position.set(3.0, 8.95, -1.0); g.add(sk); const sl = new THREE.SpotLight('#cfe3ff', 30, 20, .5, .8, 1); sl.position.set(3.0, 8.9, -1.0); sl.target.position.set(1.5, 0, -1.5); g.add(sl, sl.target);
    for (const sx of [-1, 1]) { const sw = new THREE.PlaneGeometry(24, 16, 40, 24), pw = sw.attributes.position; for (let i = 0; i < pw.count; i++) pw.setZ(i, noise2(pw.getX(i) * .4 + 9, pw.getY(i) * .45) * .6); sw.computeVertexNormals(); darken(sw, (x, y) => .5); const sm = new THREE.Mesh(sw, rockMat(2, 1.1, rockSet, true)); sm.rotation.y = -sx * Math.PI / 2; sm.position.set(sx * 8.6, 7, 0); g.add(sm); } }
  // quartz crystals + loose rock chunks embedded in the wall
  const quartz = std('#f2e8cc', { roughness: .35, emissive: '#6b5a30', emissiveIntensity: .25 });
  [[-4.2, 4.1, -7.9, .6], [3.9, 6.2, -7.85, .8], [-5.4, 7.3, -7.8, .5], [5.6, 3.6, -7.85, .55], [.8, 7.9, -7.8, .7], [-1.8, 2.4, -7.88, .45]].forEach(([x, y, z, s], i) => { const q = new THREE.Mesh(new THREE.OctahedronGeometry(.5, 0), quartz); q.scale.set(s * .7, s * 1.25, s * .6); q.position.set(x, y, z); q.rotation.set(rr(), rr() * 3, rr() * .6); q.castShadow = true; g.add(q); });
  // boulders with the same grain, flanking the yard
  const boulder = (x, y, z, s, sq = .7) => { const geo = new THREE.IcosahedronGeometry(1, 2), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + (noise2(p.getX(i) * 3, p.getY(i) * 3 + p.getZ(i)) * .22 + (rr() - .5) * .14); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * sq, p.getZ(i) * k); } geo.computeVertexNormals(); const m = new THREE.Mesh(geo, rockMat(1.2, 1.2)); m.scale.setScalar(s); m.position.set(x, y, z); m.rotation.y = rr() * 6; m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  boulder(-5.6, .5, -3.2, 1.3); boulder(-4.4, .25, -1.6, .55); boulder(5.2, .55, -3.8, 1.5); boulder(4.3, .22, -1.4, .5); boulder(-3.9, .3, -4.6, .9); boulder(3.6, .18, -.2, .38, .6); boulder(-6.5, .8, -6, 2.0, .9);
  // gravel: instanced pebbles
  { const pg = new THREE.IcosahedronGeometry(1, 0), pm = rockMat(1, 1), inst = new THREE.InstancedMesh(pg, pm, 260), mx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), ps = new THREE.Vector3(); for (let i = 0; i < 700; i++) { const s = .035 + rr() * .09; ps.set((rr() - .5) * 13, s * .35, -7 + rr() * 9); e.set(rr() * 3, rr() * 3, rr() * 3); q.setFromEuler(e); sc.set(s * (1 + rr() * .6), s * .6, s); mx.compose(ps, q, sc); inst.setMatrixAt(i, mx); } inst.castShadow = inst.receiveShadow = true; g.add(inst); }
  const dirt = ctex(1024, 1024, (c, w, h) => { c.fillStyle = '#b4825a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 30; i++) { const x = rr() * w, y = rr() * h, r = 40 + rr() * 110; c.fillStyle = `rgba(${150 + rr() * 60 | 0},${100 + rr() * 40 | 0},${60 + rr() * 30 | 0},.3)`; c.beginPath(); c.ellipse(x, y, r, r * .6, rr() * 3, 0, 6.3); c.fill(); } for (let i = 0; i < 2500; i++) { const v = 70 + rr() * 150; c.fillStyle = `rgba(${v},${(v * .7) | 0},${(v * .46) | 0},.7)`; c.fillRect(rr() * w, rr() * h, 1.5 + rr() * 4, 1.5 + rr() * 3); } c.strokeStyle = 'rgba(55,32,16,.5)'; c.lineWidth = 3; for (let i = 0; i < 40; i++) { let x = rr() * w, y = rr() * h; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (rr() - .5) * 60; y += (rr() - .5) * 60; c.lineTo(x, y); } c.stroke(); } }); dirt.wrapS = dirt.wrapT = THREE.RepeatWrapping; dirt.repeat.set(4, 4);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(34, 30), std('#ffffff', { map: dirt, bumpMap: dirt, bumpScale: 2.5, roughness: 1 })); fl.rotation.x = -Math.PI / 2; fl.position.z = -2; fl.receiveShadow = true; g.add(fl);
  // ---- wood: fine grain lines, knots, plank seams, nails (pale yellow like the reference) ----
  const woodSet = (base, seams) => { const W = 512, H = 512, cA = document.createElement('canvas'), cB = document.createElement('canvas'); cA.width = cB.width = W; cA.height = cB.height = H; const a = cA.getContext('2d'), b = cB.getContext('2d'); a.fillStyle = base; a.fillRect(0, 0, W, H); b.fillStyle = '#909090'; b.fillRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) { const y0 = rr() * H, amp = 1 + rr() * 3, f = .008 + rr() * .02, ph = rr() * 6, dark = rr() < .55; a.strokeStyle = dark ? `rgba(112,70,28,${.07 + rr() * .1})` : `rgba(255,236,170,${.05 + rr() * .07})`; a.lineWidth = .6 + rr() * 1.4; b.strokeStyle = dark ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.1)'; b.lineWidth = a.lineWidth; for (const c of [a, b]) { c.beginPath(); for (let x = 0; x <= W; x += 8) { const y = y0 + Math.sin(x * f + ph) * amp; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } }
    for (let i = 0; i < 3; i++) { const x = 60 + rr() * 390, y = 40 + rr() * 430; for (let r = 14; r > 1; r -= 3) { a.strokeStyle = `rgba(95,55,20,${.5 - r * .02})`; a.lineWidth = 1.6; a.beginPath(); a.ellipse(x, y, r * 1.7, r * .7, 0, 0, 6.3); a.stroke(); b.strokeStyle = 'rgba(0,0,0,.4)'; b.beginPath(); b.ellipse(x, y, r * 1.7, r * .7, 0, 0, 6.3); b.stroke(); } }
    if (seams) for (let k = 1; k < seams; k++) { const y = k * H / seams; a.fillStyle = 'rgba(60,34,12,.75)'; a.fillRect(0, y - 2, W, 4); b.fillStyle = '#000'; b.fillRect(0, y - 3, W, 6); }
    for (let i = 0; i < 10; i++) { const x = 30 + rr() * 450, y = 20 + rr() * 470; a.fillStyle = '#5a3a1a'; a.beginPath(); a.arc(x, y, 2.4, 0, 6.3); a.fill(); b.fillStyle = '#000'; b.beginPath(); b.arc(x, y, 3, 0, 6.3); b.fill(); }
    const tx = c => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }; const m = tx(cA); m.colorSpace = THREE.SRGBColorSpace; return { map: m, bump: tx(cB) }; };
  const WOODS = woodSet('#e2b86c', 4), WOOD_PLANK = woodSet('#d9ae62', 0);
  const woodMat = (set, rx = 1, ry = 1, tint = '#ffffff') => { const m = set.map.clone(), b = set.bump.clone(); m.repeat.set(rx, ry); b.repeat.set(rx, ry); m.needsUpdate = b.needsUpdate = true; return std(tint, { map: m, bumpMap: b, bumpScale: 2.4, roughness: .8 }); };
  // per-face box materials: grain tile = 1.4 x .9 world units on EVERY face, so grain never stretches
  const boxM = (w, h, d, set, tint = '#ffffff') => [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]].map(([u, v]) => woodMat(set, u / 1.4, v / .9, tint));
  [[-5.6, .34, .42, .012], [-2.2, .3, .36, -.008], [1.6, .32, .4, .01]].forEach(([bz, th, dp, rz], i) => { const bm = new THREE.Mesh(new THREE.BoxGeometry(24, th, dp), boxM(24, th, dp, WOODS, i % 2 ? '#8e6c40' : '#9d7a4a')); bm.position.set(0, 9.55 - i * .05, bz); bm.rotation.z = rz; bm.castShadow = true; g.add(bm); for (let k = -5; k <= 5; k++) { const jo = new THREE.Mesh(new THREE.BoxGeometry(.16, .2, 1.1), boxM(.16, .2, 1.1, WOODS, '#7c5c36')); jo.position.set(k * 2.3 + (i % 2) * .7, 9.38 - i * .05, bz + .4); g.add(jo); } for (const sx of [-1, 1]) { const br = new THREE.Mesh(new THREE.BoxGeometry(.9, .14, .14), boxM(.9, .14, .14, WOODS, '#7c5c36')); br.position.set(sx * 3.4, 9.25 - i * .05, bz); br.rotation.z = sx * .6; g.add(br); } });
  // crate built from real planks + corner cleats + box-joint teeth + stencil decal
  const mkCrate = (w, h, d, lines, col = '#ffffff') => { const cr = new THREE.Group(), n = Math.max(2, Math.round(h / .3)), ph = h / n; for (let k = 0; k < n; k++) { const pl = new THREE.Mesh(new THREE.BoxGeometry(w, ph - .018, d), boxM(w, ph - .018, d, WOOD_PLANK, k % 2 ? '#f4e6c8' : col)); pl.position.y = -h / 2 + ph * (k + .5); pl.castShadow = pl.receiveShadow = true; cr.add(pl); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const cl = new THREE.Mesh(new THREE.BoxGeometry(.1, h + .02, .1), boxM(.1, h + .02, .1, WOOD_PLANK)); cl.position.set(sx * (w / 2 - .02), 0, sz * (d / 2 - .02)); cl.castShadow = true; cr.add(cl); for (let k = 0; k < n; k += 2) { const t = new THREE.Mesh(new THREE.BoxGeometry(.12, ph * .5, .12), boxM(.12, ph * .5, .12, WOOD_PLANK)); t.position.set(sx * (w / 2 + .01), -h / 2 + ph * (k + .5), sz * (d / 2 - .02)); cr.add(t); } }
    const dc = ctex(512, 256, (c, ww, hh) => { c.fillStyle = '#5e2f1a'; c.textAlign = 'center'; lines.forEach(([t, sz, y]) => { c.font = `bold ${sz}px "Georgia", serif`; c.fillText(t, ww / 2, y); }); }); const dm = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w * .82, 1.6), Math.min(w * .82, 1.6) * .5), new THREE.MeshBasicMaterial({ map: dc, transparent: true, depthWrite: false, opacity: .8 })); dm.position.set(0, 0, d / 2 + .004); cr.add(dm); return cr; };
  // crate seat for the miner (candles) + stacked powder crates behind
  const crate = mkCrate(2.2, 1.2, 1.5, [['CANDLES', 74, 120], ['40 LBS', 48, 190]]); crate.position.set(-1.55, .6, -.6); g.add(crate);
  const pc1 = mkCrate(1.7, 1.0, 1.2, [['TIMBERLINE', 54, 90], ['POWDER CO.', 54, 150], ['40%', 40, 214]]); pc1.position.set(-2.75, .5, -2.9); pc1.rotation.y = .12; g.add(pc1);
  const pc2 = mkCrate(1.7, 1.0, 1.2, [['TIMBERLINE', 54, 90], ['POWDER CO.', 54, 150], ['40%', 40, 214]]); pc2.position.set(-2.7, 1.5, -2.85); pc2.rotation.y = -.05; g.add(pc2);
  const pc3 = mkCrate(1.5, .9, 1.1, [['DANGER', 70, 110], ['EXPLOSIVES', 46, 175]]); pc3.position.set(-4.3, .45, -2.0); pc3.rotation.y = .4; g.add(pc3);
  // enamel kettle on a perforated stove, shakers, tin cup – on the powder crates
  { const sx = 2.75, sy = .94, sz = -1.35, kg = new THREE.Group(); const st = new THREE.Mesh(new THREE.CylinderGeometry(.26, .28, .26, 20), std('#2c2a2e', { roughness: .6 })); st.position.y = .13; kg.add(st); for (let i = 0; i < 12; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(.026, 8, 6), std('#ffe9a8', { emissive: '#ffcf70', emissiveIntensity: 2.2 })); const an = i / 12 * 6.28; d.position.set(Math.cos(an) * .275, .13, Math.sin(an) * .275); kg.add(d); }
    const enam = std('#8fa3b8', { roughness: .35, metalness: .15 }); const body = new THREE.Mesh(new THREE.CylinderGeometry(.22, .3, .42, 22), enam); body.position.y = .47; kg.add(body); const lid = new THREE.Mesh(new THREE.SphereGeometry(.22, 16, 8, 0, 6.3, 0, 1.1), enam); lid.position.y = .68; kg.add(lid); const kb = new THREE.Mesh(new THREE.SphereGeometry(.04, 8, 6), std('#20262e')); kb.position.y = .86; kg.add(kb); const hd = new THREE.Mesh(new THREE.TorusGeometry(.17, .022, 8, 18, 3.3), std('#20262e')); hd.position.set(.3, .5, 0); hd.rotation.z = -1.6; kg.add(hd); const sp = new THREE.Mesh(new THREE.CylinderGeometry(.03, .06, .3, 8), enam); sp.position.set(-.3, .58, 0); sp.rotation.z = .9; kg.add(sp);
    kg.position.set(sx, sy, sz); kg.scale.setScalar(1.05); g.add(kg);
    const glass = std('#e9f2f8', { roughness: .05, transparent: true, opacity: .4 }); [[2.2, '#2a2420'], [2.42, '#d9d6cc']].forEach(([x, fillc], i) => { const gl = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .34, 14), glass); gl.position.set(x, 1.11, sz + .45); g.add(gl); const fc = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, .2, 14), std(fillc)); fc.position.set(x, 1.04, sz + .45); g.add(fc); const cp = new THREE.Mesh(new THREE.CylinderGeometry(.075, .085, .06, 12), std('#c7ccd2', { metalness: .5, roughness: .4 })); cp.position.set(x, 1.31, sz + .45); g.add(cp); });
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(.13, .1, .15, 16), std('#8a9099', { metalness: .6, roughness: .35 })); cup.position.set(3.1, 1.02, sz + .5); g.add(cup); const cf = new THREE.Mesh(new THREE.CylinderGeometry(.115, .115, .01, 16), std('#1c2438')); cf.position.set(3.1, 1.095, sz + .5); g.add(cf); }
  // end-grain log stool (rings) + ore sacks
  { const ring = ctex(256, 256, (c, w, h) => { c.fillStyle = '#e2bb7a'; c.fillRect(0, 0, w, h); for (let r = 120; r > 4; r -= 11) { c.strokeStyle = `rgba(120,76,32,${.35 + rr() * .3})`; c.lineWidth = 1.5 + rr() * 2; c.beginPath(); c.ellipse(128 + (rr() - .5) * 3, 128, r, r * (.95 + rr() * .05), 0, 0, 6.3); c.stroke(); } c.strokeStyle = 'rgba(90,50,20,.5)'; c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + Math.cos(rr() * 6) * 120, 128 + Math.sin(rr() * 6) * 120); c.stroke(); } });
    const log = new THREE.Mesh(new THREE.CylinderGeometry(.45, .47, .42, 28), [std('#a8743a', { map: WOODS.map, roughness: .95 }), std('#ffffff', { map: ring, roughness: .85 }), std('#a8743a')]); log.position.set(-.35, .21, 1.0); log.castShadow = true; g.add(log);
    const sackC = ctex(256, 256, (c, w, h) => { c.fillStyle = '#b9a47c'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${100 + rr() * 80 | 0},${80 + rr() * 60 | 0},${50 + rr() * 40 | 0},.5)`; c.fillRect(rr() * w, rr() * h, rr() * 8 + 1, 1.2); } for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(${60 + rr() * 50 | 0},${60 + rr() * 40 | 0},${60 + rr() * 40 | 0},.8)`; c.fillRect(rr() * w, rr() * h, 3, 3); } });
    [[3.0, .4, -2.6, .6], [3.7, .32, -2.1, .5]].forEach(([x, y, z, s]) => { const sk = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), std('#ffffff', { map: sackC, roughness: 1 })); sk.scale.set(s, s * .85, s * .75); sk.position.set(x, y, z); sk.castShadow = true; g.add(sk); const tie = new THREE.Mesh(new THREE.TorusGeometry(s * .26, .03, 6, 14), std('#5a3a1a')); tie.position.set(x, y + s * .78, z); tie.rotation.x = Math.PI / 2; g.add(tie); }); }
  // mine entrance: timber frame with real grain, cross-brace, nails
  MB(7.4, 5.2, .3, '#0c0806', 0, 2.6, -7.6);
  const tim = (w, h, d, x, y, z) => { const vert = h > w; const L = vert ? h : w, T = vert ? w : h; const m = new THREE.Mesh(new THREE.BoxGeometry(L, T, d), boxM(L, T, d, WOODS, '#c9a46c')); if (vert) m.rotation.z = Math.PI / 2; m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  tim(.62, 5.6, .6, -3.3, 2.8, -7.2); tim(.62, 5.6, .6, 3.3, 2.8, -7.2); tim(7.8, .62, .62, 0, 5.5, -7.2); const brace = tim(2.6, .34, .3, -2.5, 4.4, -7.0); brace.rotation.z = -.78; const brace2 = tim(2.6, .34, .3, 2.5, 4.4, -7.0); brace2.rotation.z = .78;
  for (let k = 0; k < 4; k++) for (const sx of [-1, 1]) { const nl = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 6), std('#2b2622', { metalness: .6, roughness: .5 })); nl.position.set(sx * 3.3 + (k % 2 ? .13 : -.13), 1.2 + k * 1.15, -6.88); g.add(nl); }
  const sign = ctex(1024, 256, (c, w, h) => { c.fillStyle = '#7a5532'; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${40 + rr() * 40},${25 + rr() * 25},12,${.15 + rr() * .2})`; c.fillRect(rr() * w, rr() * h, 80 + rr() * 220, 1 + rr() * 2); } for (let k = 1; k < 4; k++) { c.fillStyle = 'rgba(30,16,6,.7)'; c.fillRect(0, k * 64 - 2, w, 4); } c.fillStyle = '#efe2bd'; c.strokeStyle = '#2a190c'; c.lineWidth = 8; c.textAlign = 'center'; c.font = 'bold 96px "Arial Black", Impact, sans-serif'; c.strokeText('SURE THING MINE', w / 2, 140); c.fillText('SURE THING MINE', w / 2, 140); c.font = 'bold 54px "Arial Black", Impact, sans-serif'; c.fillStyle = '#d8c9a0'; c.fillText('EST. 1899', w / 2, 218); });
  const sb = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.65, .18), [...boxM(6.6, 1.65, .18, WOODS, '#8a6238').slice(0, 4), std('#ffffff', { map: sign, roughness: .8 }), woodMat(WOODS, 4, 1.8, '#8a6238')]); sb.position.set(0, 6.5, -6.8); sb.rotation.z = .02; sb.castShadow = true; g.add(sb);
  // rails + sleepers + ballast
  for (let k = -9; k <= 9; k++) { const sl = new THREE.Mesh(new THREE.BoxGeometry(.28, .1, 2.0), boxM(.28, .1, 2.0, WOODS, '#9a7a4e')); sl.position.set(k * .9, .05, -3.7); sl.receiveShadow = true; g.add(sl); } MB(24, .09, .11, '#8a8f98', 0, .14, -3.1, { metalness: .8, roughness: .35 }); MB(24, .09, .11, '#8a8f98', 0, .14, -4.3, { metalness: .8, roughness: .35 });
  // mine cart NELLIE with plank seams + rivets
  const cartTex = ctex(512, 256, (c, w, h) => { c.fillStyle = '#d4542a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 1800; i++) { c.fillStyle = `rgba(${90 + rr() * 60 | 0},30,10,${.1 + rr() * .2})`; c.fillRect(rr() * w, rr() * h, 1 + rr() * 22, 1); } for (let k = 1; k < 5; k++) { c.fillStyle = 'rgba(70,25,10,.55)'; c.fillRect(0, k * 51, w, 4); } for (let i = 0; i < 28; i++) { c.fillStyle = 'rgba(60,20,8,.8)'; c.beginPath(); c.arc(14 + i * 18, 14, 3, 0, 6.3); c.arc(14 + i * 18, 242, 3, 0, 6.3); c.fill(); } c.fillStyle = '#f6e8d0'; c.font = 'bold 96px "Arial Black", Impact, sans-serif'; c.textAlign = 'center'; c.fillText('NELLIE', w / 2, 160); c.fillRect(150, 172, 212, 6); });
  const cart = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.5, 1.7), [std('#c24a22'), std('#c24a22'), std('#8f3a1a'), std('#8f3a1a'), std('#ffffff', { map: cartTex, roughness: .7, metalness: .2 }), std('#c24a22')]); cart.position.set(2.0, 1.0, -3.7); cart.castShadow = true; g.add(cart); [-1.1, 1.1].forEach(dx => { const wh = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, .12, 20), std('#2a2a2e')); wh.rotation.x = Math.PI / 2; wh.position.set(2.2 + dx, .34, -2.82); g.add(wh); }); 
  // floor props so the foreground is never empty
  { const hoop = std('#23201f', { metalness: .7, roughness: .45 });
    const barrel = (x, z, s) => { const b = new THREE.Group(), bw = new THREE.CylinderGeometry(.5, .5, 1.1, 18, 4); const pa = bw.attributes.position; for (let i = 0; i < pa.count; i++) { const k = 1 + .14 * (1 - Math.pow((pa.getY(i)) / .55, 2)); pa.setX(i, pa.getX(i) * k); pa.setZ(i, pa.getZ(i) * k); } bw.computeVertexNormals(); const bm = new THREE.Mesh(bw, woodMat(WOODS, 2.2, 1.1, '#b78a52')); bm.castShadow = true; b.add(bm); for (const hy of [-.42, -.16, .16, .42]) { const hp = new THREE.Mesh(new THREE.TorusGeometry(.5 * (1 + .14 * (1 - Math.pow(hy / .55, 2))), .022, 6, 22), hoop); hp.rotation.x = Math.PI / 2; hp.position.y = hy; b.add(hp); } const top = new THREE.Mesh(new THREE.CylinderGeometry(.46, .46, .02, 18), woodMat(WOODS, 1, 1, '#caa66e')); top.position.y = .55; b.add(top); b.position.set(x, .55 * s, z); b.scale.setScalar(s); g.add(b); return b; };
    barrel(2.75, -1.35, .85); barrel(3.55, -2.1, .8); barrel(-4.6, -.6, .8); barrel(-3.2, 5.0, .9); barrel(4.4, 6.2, .85);
    const pick = new THREE.Group(); const ph2 = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1.5, 8), woodMat(WOODS, .2, 1.6, '#b58a52')); pick.add(ph2); const ph = new THREE.Mesh(new THREE.TorusGeometry(.32, .035, 6, 14, 2.4), std('#6c7078', { metalness: .8, roughness: .4 })); ph.position.y = .73; ph.rotation.z = 1.9; pick.add(ph); pick.position.set(-4.0, .75, -1.2); pick.rotation.set(.1, .3, -.38); g.add(pick);
    const sh = new THREE.Group(); const sh1 = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1.4, 8), woodMat(WOODS, .2, 1.6, '#b58a52')); sh.add(sh1); const bl = new THREE.Mesh(new THREE.BoxGeometry(.3, .38, .03), std('#7b7f88', { metalness: .8, roughness: .45 })); bl.position.y = -.8; sh.add(bl); sh.position.set(-3.6, .7, -1.0); sh.rotation.set(.12, -.2, .45); g.add(sh);
    for (let k = 0; k < 5; k++) { const pl = new THREE.Mesh(new THREE.BoxGeometry(2.0, .07, .3), boxM(2.0, .07, .3, WOODS, '#d2b077')); pl.position.set(-2.9 + (rr() - .5) * .2, .05 + k * .075, 1.6 + k * .02); pl.rotation.y = (rr() - .5) * .25; pl.castShadow = pl.receiveShadow = true; g.add(pl); }
    const rope = new THREE.Mesh(new THREE.TorusGeometry(.22, .06, 8, 18), std('#9b8458', { roughness: 1 })); rope.rotation.x = Math.PI / 2; rope.position.set(3.2, .07, 1.4); g.add(rope); const rope2 = rope.clone(); rope2.scale.setScalar(.7); rope2.position.set(3.2, .17, 1.4); g.add(rope2);
    for (let i = 0; i < 40; i++) { const o = new THREE.Mesh(new THREE.IcosahedronGeometry(.1 + rr() * .1, 0), std(i % 5 === 0 ? '#e0b43a' : '#5a5148', { roughness: i % 5 === 0 ? .3 : 1, metalness: i % 5 === 0 ? .8 : 0 })); const an = rr() * 6.28, rd = rr() * .7; o.position.set(4.3 + Math.cos(an) * rd, .1 + (.7 - rd) * .35, -.8 + Math.sin(an) * rd * .7); o.rotation.set(rr() * 3, rr() * 3, rr() * 3); o.castShadow = true; g.add(o); }
    for (const zz of [-1.0, 6.0]) for (let k = 0; k < 8; k++) { const sl = new THREE.Mesh(new THREE.BoxGeometry(1.7, .08, .3), boxM(1.7, .08, .3, WOODS, '#9a7a4e')); sl.position.set(-5.2, .05, 1.2 + k * .62 - (zz > 0 ? 0 : 0)); sl.receiveShadow = true; if (zz < 0) g.add(sl); }
    const fr = (x) => { const rl = new THREE.Mesh(new THREE.BoxGeometry(.11, .09, 11), std('#8a8f98', { metalness: .8, roughness: .35 })); rl.position.set(x, .14, 3.8); g.add(rl); }; fr(-5.9); fr(-4.5);
    const fl3 = new THREE.Mesh(new THREE.CylinderGeometry(.16, .2, .5, 12), std('#fff1c8', { emissive: '#ffb347', emissiveIntensity: 1.6 })); fl3.position.set(1.9, .25, 1.2); g.add(fl3); const fc = new THREE.Mesh(new THREE.CylinderGeometry(.22, .24, .08, 12), std('#9a2a1c')); fc.position.set(1.9, .04, 1.2); g.add(fc); const fc2 = new THREE.Mesh(new THREE.CylinderGeometry(.14, .22, .08, 12), std('#9a2a1c')); fc2.position.set(1.9, .52, 1.2); g.add(fc2); }
  const FG = new THREE.Group(); g.add(FG); window.__fg = FG;
  // foreground dressing (z 1..9) so the lower third of the wide shot is full of detail + a leading line to the actors
  { for (let k = 0; k < 14; k++) { const sl = new THREE.Mesh(new THREE.BoxGeometry(1.9, .1, .3), boxM(1.9, .1, .3, WOODS, '#8c6e44')); sl.position.set(-5.2, .05, 1.6 + k * .58); sl.receiveShadow = true; g.add(sl); }
    [boulder(-6.2, .5, 6.5, 1.1), boulder(6.0, .55, 7.5, 1.2), boulder(-2.1, .22, 7.8, .5), boulder(1.4, .2, 8.6, .42), boulder(2.6, .3, 4.6, .6), boulder(-3.9, .26, 3.4, .5)].forEach(m => FG.add(m));
    for (let i = 0; i < 90; i++) { const q = new THREE.Mesh(new THREE.IcosahedronGeometry(.05 + rr() * .1, 0), rockMat(1, 1)); q.position.set((rr() - .5) * 11, .05, 1.5 + rr() * 8); q.rotation.set(rr() * 3, rr() * 3, rr() * 3); q.scale.y = .6; q.castShadow = true; g.add(q); }
    const bc = mkCrate(1.2, .8, .9, [['MINE', 70, 110], ['SUPPLY', 60, 180]]); bc.position.set(1.4, .4, 5.4); bc.rotation.y = .5; FG.add(bc); const bc2 = mkCrate(.9, .6, .7, [['FRAGILE', 54, 140]]); bc2.position.set(.5, .3, 6.5); bc2.rotation.y = -.3; bc2.rotation.z = .08; FG.add(bc2);
    const wb = new THREE.Group(); const tub = new THREE.Mesh(new THREE.CylinderGeometry(.62, .42, .45, 4, 1).rotateY(Math.PI / 4), std('#8c3a1e', { roughness: .6, metalness: .3 })); tub.scale.set(1.15, 1, .85); tub.position.y = .55; wb.add(tub); const wl = new THREE.Mesh(new THREE.CylinderGeometry(.28, .28, .1, 16), std('#222')); wl.rotation.x = Math.PI / 2; wl.position.set(-.6, .28, 0); wb.add(wl); for (const sz of [-1, 1]) { const hd = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1.1, 6), boxM(.06, 1.1, .06, WOODS, '#9a7a4e')); hd.rotation.z = 1.45; hd.position.set(.8, .55, sz * .3); wb.add(hd); } for (let i = 0; i < 12; i++) { const o = new THREE.Mesh(new THREE.IcosahedronGeometry(.1, 0), std('#5a5148')); o.position.set((rr() - .5) * .7, .85, (rr() - .5) * .5); wb.add(o); } wb.position.set(-1.3, 0, 4.4); wb.rotation.y = .6; FG.add(wb); }
  // hanging lantern: frame bars, glass, red cap/base, wall bracket + wall candle
  { const lg = new THREE.Group(), red = std('#9a2a1c', { roughness: .45 }), steel = std('#1b1b1e', { roughness: .5, metalness: .6 }); const gl = new THREE.Mesh(new THREE.CylinderGeometry(.16, .2, .5, 14), std('#fff1c8', { emissive: '#ffb347', emissiveIntensity: 1.7, transparent: true, opacity: .96 })); lg.add(gl); const b1 = new THREE.Mesh(new THREE.CylinderGeometry(.24, .22, .1, 14), red); b1.position.y = -.3; lg.add(b1); const cp = new THREE.Mesh(new THREE.CylinderGeometry(.14, .22, .1, 14), red); cp.position.y = .3; lg.add(cp); for (let i = 0; i < 4; i++) { const an = i * 1.571 + .78, bar = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .52, 5), steel); bar.position.set(Math.cos(an) * .19, 0, Math.sin(an) * .19); lg.add(bar); } const ring = new THREE.Mesh(new THREE.TorusGeometry(.1, .012, 6, 14, 3.3), steel); ring.position.y = .5; lg.add(ring); lg.position.set(-2.4, 4.4, -5.8); g.add(lg); const arm = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1.2, 6), steel); arm.rotation.z = 1.2; arm.position.set(-2.95, 5.05, -5.8); g.add(arm); const lp = new THREE.PointLight('#ffb35a', 14, 12, 1.6); lp.position.set(-2.4, 4.4, -5.4); g.add(lp);
    const can = new THREE.Group(); const cd = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .34, 10), std('#f4ead2', { roughness: .9 })); can.add(cd); const fl2 = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), std('#ffe08a', { emissive: '#ffb02e', emissiveIntensity: 3 })); fl2.scale.y = 1.7; fl2.position.y = .26; can.add(fl2); const holder = new THREE.Mesh(new THREE.TorusGeometry(.1, .014, 6, 12, 3.6), steel); holder.position.set(.08, -.12, 0); can.add(holder); can.position.set(2.9, 3.3, -7.2); g.add(can); const cl = new THREE.PointLight('#ffb45a', 3.5, 5, 1.8); cl.position.set(2.9, 3.6, -6.8); g.add(cl); }
  const shaftTex = ctex(8, 128, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,235,170,.0)'); gr.addColorStop(.25, 'rgba(255,228,150,.55)'); gr.addColorStop(1, 'rgba(255,225,140,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
  for (let k = 0; k < 3; k++) { const sh = new THREE.Mesh(new THREE.CylinderGeometry(.35 + k * .15, 1.35 + k * .2, 13, 28, 1, true), new THREE.MeshBasicMaterial({ map: shaftTex, transparent: true, opacity: .06 - k * .015, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, color: '#ffe1a0' })); sh.position.set(-3.4 + k * .8, 5.5, -2.5); sh.rotation.z = -.42; sh.rotation.x = .12; g.add(sh); }
  g.add(S.dust(260, [[-5, 0, -6], [5, 6, 3]], '#ffe6b0'));
  // actors
  const MIN = { stick: true, flat: true, outfit: 'plain', suit: '#2f9a92', skin: '#dedad0', shirt: '#2f9a92', hair: '#14100e', sleeve: '#2a1d24', cuff: '#2a1d24', pants: '#2a1d24', hatType: 'beanie', hatColor: '#d9a53a', hatBand: '#b48224', expr: 'bored' };
  const A = makeChar({ ...MIN, bodyW: 1.0, legExt: .55, cloth: 'sweater', accent: '#c4322a', hemC: '#7d6a35' }), B = makeChar({ bodyW: 1.32, legExt: .15, headS: 1.1, scale: .92, cloth: 'plaid', plaidDark: '#9c2a12', suspC: '#e3b33c',  stick: true, flat: true, outfit: 'plain', suit: '#c8552a', suit: '#e4743a',  skin: '#dedad0', shirt: '#c8552a', hair: '#4a2a1a', sleeve: '#2a1d24', cuff: '#2a1d24', pants: '#2a1d24', hatType: 'slouch', hatColor: '#7a5530', hatBand: '#2a1a10', expr: 'grin' }), C = makeChar({ bodyW: .8, legExt: .95, headS: .94, scale: 1.08, cloth: 'coat',  stick: true, flat: true, outfit: 'plain', suit: '#f4f1ea', skin: '#dedad0', shirt: '#f4f1ea', hair: '#d8d4cc', sleeve: '#2a1d24', cuff: '#2a1d24', pants: '#2a1d24', hatType: 'topHat', hatColor: '#f6f3ec', hatBand: '#1a1614', mustache: true, expr: 'squintWink' });
  [A, B, C].forEach(ch => g.add(ch));
  // A: sits on the crate, legs crossed, sandwich in the right hand, left hand at the chin
  A.position.set(-1.55, 1.2 - 1.02, -.5); A.rotation.y = .28; A.userData.setSit(true, { cross: true, lt: .58, ls: .62 }); A.userData.set('bored', .5, 0); A.userData.hold(1, 'sandwich'); A.userData.arm(0, -.16, 1.62, .55); A.userData.arm(1, .46, 1.12, .62); A.rotation.x = .1; A.scale.y = .97;
  // B: leans back on the cart, rock in the right hand, hand on hip, big stretch in the lean
  B.position.set(1.6, 0, -1.9); B.rotation.y = -.45; B.rotation.x = -.2; B.rotation.z = -.12; B.scale.set(.97, 1.05, .97); B.userData.set('grin', .5, 0); B.userData.hold(1, 'rock'); B.userData.arm(0, -.55, .78, .12); B.userData.arm(1, .62, 1.08, .62);
  // C: top hat, mustache, rose; holds the newspaper
  C.position.set(.1, 0, -.2); C.rotation.y = -.12; C.userData.set('squintWink', .5, 0); C.userData.hold(1, 'newspaper'); C.userData.arm(0, -.46, .74, .16); C.userData.arm(1, .62, 1.02, .68);
  upgradeScene(g); showShots.push({ g, look: 'cabin', bg: 'cabin', t0: 0, t1: 1, sharp: true, a: { p: [.05, 1.5, 9.8], l: [.05, 2.55, -1], fov: 52 }, b: { p: [.05, 1.5, 9.8], l: [.05, 2.55, -1], fov: 52 }, ap: .0009, act: () => { }, label: '' }); window.__stickIdx = showShots.length - 1; window.__mine = { A, B, C }; showShots.push({ g, look: 'cabin', bg: 'cabin', t0: 0, t1: 1, sharp: true, fgOn: true, a: { p: [-.4, 2.6, 12.0], l: [-.3, 2.9, -2], fov: 62 }, b: { p: [-.4, 2.6, 12.0], l: [-.3, 2.9, -2], fov: 62 }, ap: .0009, act: () => { }, label: '' }); }

window.renderShowMotion = (t) => { const k = window.__stickIdx, s = showShots[k], { A, B, C } = window.__mine, u = Math.min(1, t / 3), e = u * u * (3 - 2 * u), sn = (f, ph = 0) => Math.sin(t * 6.283 * f + ph);
  const cam = { p: [.05 + .25 * e, 1.5 + .2 * e, 9.8 - 1.5 * e], l: [.05, 2.55 + .1 * e, -1], fov: 52 - 3 * e }; s.a = cam; s.b = cam;
  A.rotation.y = .28 + .05 * sn(.4); A.userData.arm(0, -.16 + .03 * sn(.7), 1.62 + .05 * sn(.7, 1), .55); A.userData.arm(1, .46 + .03 * sn(.5), 1.12 + .06 * Math.max(0, sn(.35)), .62);
  B.rotation.z = -.12 + .03 * sn(.45); B.position.y = .02 * Math.abs(sn(.9)); B.userData.arm(0, -.55, .78 + .04 * sn(.6), .12); B.userData.arm(1, .62 + .05 * sn(.8), 1.08 + .1 * sn(.8, .8), .62);
  C.rotation.y = -.12 + .06 * sn(.3); C.userData.arm(0, -.46, .74 + .03 * sn(.6), .16); C.userData.arm(1, .62, 1.02 + .08 * sn(.5), .68);
  return window.renderShow(k); };

// ---- 15 s mine-yard animation preview: 13 character-first shots, animated poses, sharp (no DoF blur) ----
// ---- WEST: new sets + multi-scene fast-pace preview (renderMine) ----
const WEST = buildWest({ THREE, std, ctex, mkC, makeChar }); window.__WEST = WEST; window.__THREE = THREE;
const SCN_IDX = { yard: window.__stickIdx }; const SCN_ANIM = {}; const SCN_SLOTS = {};
for (const [k, sc] of Object.entries(WEST)) { /* clean authored materials: no world-space grime shader on these sets */ showShots.push({ g: sc.g, look: sc.look, bg: sc.bg, t0: 0, t1: 1, sharp: true, a: { p: [0, 2, 8], l: [0, 2, 0], fov: 45 }, b: { p: [0, 2, 8], l: [0, 2, 0], fov: 45 }, ap: .0009, act: () => { }, label: '' }); SCN_IDX[k] = showShots.length - 1; SCN_ANIM[k] = sc.anim; SCN_SLOTS[k] = sc.slots; }
SCN_SLOTS.yard = { A: [-1.55, .18, -.5, .28], B: [1.6, 0, -1.9, -.45], C: [.1, 0, -.2, -.12] };
// gold-dust burst (shotgun salting) lives in the tunnel scene
const DUST = []; { const tg = WEST.tunnel.g; for (let i = 0; i < 46; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(.045 + (i % 4) * .015, 0), new THREE.MeshStandardMaterial({ color: '#f5c93a', metalness: .85, roughness: .25, emissive: '#7a5200', emissiveIntensity: .8 })); m.visible = false; tg.add(m); DUST.push({ m, vx: -1.2 - Math.random() * 3.2, vy: 1.2 + Math.random() * 2.6, vz: .2 + Math.random() * 2.4 }); } }
const FLASH = new THREE.PointLight('#ffd890', 0, 9, 1.6); WEST.tunnel.g.add(FLASH); const FLASHM = new THREE.Mesh(new THREE.SphereGeometry(.28, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff3c0', transparent: true, opacity: .95 })); FLASHM.visible = false; WEST.tunnel.g.add(FLASHM);
window.renderMine = (t) => {
  const { A, B, C } = window.__mine, CH = { A, B, C }, S0 = Math.sin, ez = x => x * x * (3 - 2 * x), cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, u) => a + (b - a) * u;
  const pulse = (u, a, b, c2, d) => ez(cl((u - a) / (b - a))) * (1 - ez(cl((u - c2) / (d - c2))));
  const HEAD = { A: 2.55, B: 2.05, C: 3.15 };
  // shot table: scene, camera target, distance/height/azimuth (+ end values), fov, caption, action
  const SH = [
    { t: 0.0, sc: 'yard', tg: 'all', d: [9.5, 8.5], h: [-.6, -.3], an: [0, .1], f: [50, 48], cap: 'THE SALTED MINE', hold: { A: [1, 'sandwich'], B: [1, 'rock'], C: [1, 'newspaper'] }, act: (u, c) => { const q = pulse(u, .25, .4, .65, .8); c.arms.C[1] = [mix(.62, .32, q), mix(1.02, 2.75, q), mix(.68, .3, q)]; c.ex.C = ['proud', 0]; c.arms.C[0] = [.4, 1.0, .66]; } },
    { t: 1.8, sc: 'street', tg: 'C', d: [5.6, 5.6], h: [-.5, -.5], an: [1.15, 1.15], f: [40, 40], cap: 'TOWN WAS DEAD BROKE', hold: {}, act: (u, c, t) => { c.walk('C', 1.8, -2.0 + 4.0 * u, 0.0, 2.2); c.walk('B', 0, 1.2, -1.0, 0); c.ex.C = ['smugSide', 0]; c.ex.B = ['worry', 0]; c.arms.B[0] = [-.4, 1.5, .5]; } },
    { t: 3.4, sc: 'assay', tg: 'A', d: [4.4, 3.6], h: [-.2, 0], an: [-.9, .3], f: [44, 40], cap: 'BUT GOLD WAS RUMORED', hold: { A: [1, 'rock'] }, act: (u, c) => { const q = pulse(u, .15, .4, .7, .95); c.arms.A[1] = [mix(.46, .3, q), mix(1.12, 2.2, q), mix(.62, .5, q)]; c.ex.A = ['awe', Math.abs(S0(u * 20)) * .3]; c.arms.A[0] = [-.4, 1.0 + .6 * q, .4]; c.ex.C = ['think', 0]; } },
    { t: 5.2, sc: 'tunnel', tg: 'B', d: [5.6, 4.6], h: [-.3, -.1], an: [-.4, -.15], f: [46, 42], shake: .05, snap: [.45, -9], cap: 'SALT THE WALLS', hold: { B: [1, 'shotgun'] }, act: (u, c, t) => { const fire = .45, kick = pulse(u, fire, fire + .06, fire + .1, fire + .4); c.arms.B[1] = [.55, mix(1.1, 1.0, kick) + .1, .75 - .2 * kick]; c.arms.B[0] = [.1, 1.0, .85]; c.B.rotation.x = -.2 - .22 * kick; c.B.position.z += -.35 * kick; c.ex.B = [u > fire ? 'laugh' : 'grin', u > fire ? Math.abs(S0(u * 40)) : 0]; c.shot = u > fire ? (u - fire) * dur0(c) : -1; c.ex.A = ['scared', 0]; c.arms.A[0] = [-.3, 2.0, .2]; c.arms.A[1] = [.3, 2.0, .2]; } },
    { t: 6.8, sc: 'saloon', tg: 'AC', d: [6.4, 5.4], h: [-.3, -.1], an: [.9, -.2], f: [46, 44], cap: 'SPREAD THE RUMOR', hold: { A: [0, 'mug'] }, act: (u, c) => { const q = pulse(u, .2, .5, .6, .85); c.arms.A[1] = [mix(.46, .1, q), mix(1.12, 2.1, q), mix(.62, .5, q)]; c.arms.C[1] = [mix(.62, .0, q), mix(1.02, 2.1, q), mix(.68, .5, q)]; c.ex.A = ['happy', Math.abs(S0(u * 18)) * .5]; c.ex.C = ['laugh', Math.abs(S0(u * 22)) * .8]; c.A.position.y += .04 * Math.abs(S0(u * 9)); c.C.position.y += .04 * Math.abs(S0(u * 9 + 1)); } },
    { t: 8.4, sc: 'station', tg: 'all', d: [6.5, 13.5], h: [-1.2, -.3], an: [.35, .05], f: [50, 56], cap: 'BUYERS ARRIVE BY TRAIN', hold: {}, act: (u, c) => { const w = pulse(u, .1, .25, .85, 1); c.arms.A[0] = [-.4, 1.4 + 1.0 * w + .15 * S0(t * 25) * w, .3]; c.arms.B[0] = [-.4, 1.3 + .9 * w + .15 * S0(t * 25 + 1) * w, .3]; c.arms.C[0] = [-.4, 1.2 + 1.0 * w + .15 * S0(t * 25 + 2) * w, .3]; c.ex.A = c.ex.B = c.ex.C = ['happy', 0]; } },
    { t: 10.0, sc: 'street', tg: 'C', ots: 'B', d: [1.6, 1.6], h: [.1, .1], an: [.5, .5], f: [48, 44], cap: 'SMILE AND SHAKE HANDS', hold: {}, act: (u, c) => { c.ex.C = ['laugh', Math.abs(S0(u * 30)) * .9]; const sh = pulse(u, .1, .25, .8, .95); c.arms.C[1] = [.7, 1.2 + .12 * S0(u * 60), .8]; c.arms.C[0] = [-.46, .9, .3]; c.C.rotation.z = .06 * S0(u * 14); c.ex.B = ['grin', 0]; c.B.position.x = c.slot.B[0] + .55 - .3 * ez(u); c.arms.B[1] = [-.3, 1.2 + .1 * S0(u * 60), .85]; } },
    { t: 11.5, sc: 'tunnel', tg: 'A', d: [4.6, 4.2], h: [-1.3, -1.0], an: [.45, .45], f: [44, 42], cap: 'PLANT SOME ROCKS', hold: { A: [1, 'rock'] }, act: (u, c) => { const q = Math.abs(S0(u * 3.1 * 2)); c.arms.A[1] = [.5, 1.0 + .9 * q, .6]; c.ex.A = ['grin', 0]; c.A.rotation.y = c.slot.A[3] + .12 * S0(u * 9); c.ex.B = ['awe', 0]; c.arms.B[1] = [.5, 1.1 + .08 * S0(u * 12), .6]; } },
    { t: 13.0, sc: 'assay', tg: 'C', d: [3.8, 4.2], h: [-.7, .8], an: [.3, -.2], f: [40, 40], cap: 'WEIGH THE GOLD', hold: {}, act: (u, c) => { const w = pulse(u, .15, .35, .8, 1); c.arms.C[1] = [.4, 1.4 + .35 * w, .7]; c.arms.C[0] = [-.05, 1.4 + .35 * w, .7]; c.ex.C = [u < .5 ? 'squintWink' : 'awe', 0]; c.C.rotation.y = c.slot.C[3] + .08 * S0(u * 8); c.ex.A = ['proud', 0]; } },
    { t: 14.6, sc: 'street', tg: 'B', tg2: ['C', .4, .52], d: [5.4, 5.4], h: [-.4, -.4], an: [.5, .5], f: [44, 44], cap: 'SHOVE ANYONE WHO ASKS', hold: {}, act: (u, c) => { const q = pulse(u, .3, .45, .5, .7), p2 = ez(cl((u - .4) * 2.5)), r = pulse(u, .4, .55, .8, 1); c.B.position.x = c.slot.B[0] - .25 * q; c.B.rotation.y = c.slot.B[3] - .5 * q; c.arms.B[1] = [mix(.62, -.05, q), mix(1.08, 1.25, q), mix(.62, 1.0, q)]; c.C.position.x = c.slot.C[0] + .6 * p2; c.C.rotation.z = -.28 * r; c.C.rotation.y = c.slot.C[3] + .35 * r; c.ex.C = [u > .4 ? 'scared' : 'squintWink', 0]; c.ex.B = ['grin', 0]; } },
    { t: 16.2, sc: 'station', tg: 'C', d: [4.6, 4.6], h: [-.2, -.2], an: [-.4, -.4], f: [44, 44], snap: [.5, -14], cap: 'MILLIONAIRE DUE TOMORROW', hold: { C: [1, 'newspaper'] }, act: (u, c) => { c.arms.C[1] = [.62, 1.05 + .05 * S0(u * 30), .68]; c.arms.C[0] = [.38, 1.0, .66]; c.ex.C = [u < .5 ? 'awe' : 'laugh', u > .5 ? Math.abs(S0(u * 26)) * .8 : 0]; c.C.rotation.z = .05 * S0(u * 10); c.ex.A = ['happy', 0]; } },
    { t: 17.8, sc: 'tunnel', tg: 'all', d: [5.0, 9.5], h: [-.8, -.2], an: [0, 0], f: [48, 52], cap: 'THEN THEY ASK QUESTIONS', hold: {}, act: (u, c, t) => { for (const n of ['A', 'B', 'C']) c.walk(n, [0, 1, 2][['A', 'B', 'C'].indexOf(n)] * .6, c.slot[n][0] + (n === 'B' ? 0 : 0), c.slot[n][2] + 2.5 * u - 1.2, 2.4, true); c.ex.A = c.ex.B = c.ex.C = ['worry', 0]; c.arms.A[0] = [-.5, 1.4, .3]; } },
    { t: 19.4, sc: 'saloon', tg: 'AC', d: [4.6, 4.6], h: [-.1, -.1], an: [-.35, -.35], f: [44, 44], shake: .02, cap: 'SMILE AND DEFLECT', hold: {}, act: (u, c) => { c.ex.A = ['scared', Math.abs(S0(u * 30)) * .4]; c.A.rotation.x = .1 + .02 * S0(u * 40); c.arms.A[0] = [-.1, 1.3, .6]; c.arms.A[1] = [.2, 1.3, .6]; c.ex.C = ['wink', 0]; c.arms.C[1] = [.62, 1.0 + .5 * pulse(u, .3, .5, .75, .95), .68]; c.C.rotation.y = c.slot.C[3] - .15 * ez(u); } },
    { t: 21.0, sc: 'street', tg: 'all', d: [9.0, 9.0], h: [-.5, -.5], an: [1.0, 1.0], f: [50, 50], shake: .04, cap: 'VANISH BEFORE SUNSET', hold: {}, act: (u, c, t) => { c.walk('A', 0, -2.2 + 8 * u, 1.0, 3.2, true, 1.1); c.walk('B', 0, 0 + 8.5 * u, 0.2, 3.0, true, 1.1); c.walk('C', 0, 2.2 + 7.5 * u, 0.6, 3.4, true, 1.1); c.ex.A = c.ex.B = c.ex.C = ['scared', 0]; for (const n of ['A', 'B', 'C']) { c.arms[n][0] = [-.4, 1.0 + .3 * S0(t * 18), .2]; c.arms[n][1] = [.4, 1.0 + .3 * S0(t * 18 + 3), .2]; } } },
    { t: 22.6, sc: 'yard', tg: 'all', d: [6.0, 13.0], h: [-.3, .8], an: [0, 0], f: [52, 56], cap: 'SURE THING MINE', hold: { A: [1, 'sandwich'], B: [1, 'rock'], C: [1, 'newspaper'] }, sit: true, act: (u, c) => { const w = pulse(u, .15, .3, .85, 1); c.arms.A[0] = [-.4, 1.4 + 1.0 * w + .15 * S0(t * 25) * w, .3]; c.arms.B[0] = [-.4, 1.3 + .9 * w + .15 * S0(t * 25 + 1) * w, .3]; c.arms.C[0] = [-.4, 1.2 + 1.0 * w + .15 * S0(t * 25 + 2) * w, .3]; c.ex.A = c.ex.B = ['happy', 0]; c.ex.C = ['wink', 0]; } }];
  let i = SH.length - 1; while (SH[i].t > t) i--; const sh = SH[i], dur = (SH[i + 1] ? SH[i + 1].t : 25) - sh.t, u = cl((t - sh.t) / dur), e = ez(u), sn = (f, ph = 0) => S0(t * 6.283 * f + ph);
  const sc = sh.sc, k = SCN_IDX[sc], shot = showShots[k], slot = SCN_SLOTS[sc], gS = shot.g;
  const platY = 0;
  const ctx = { A, B, C, slot, ex: { A: ['bored', 0], B: ['grin', 0], C: ['squintWink', 0] }, arms: { A: [[-.16, 1.62, .55], [.46, 1.12, .62]], B: [[-.55, .78, .12], [.62, 1.08, .62]], C: [[-.46, .74, .16], [.62, 1.02, .68]] }, shot: -1, gait: {} };
  // place characters in this scene
  for (const n of ['A', 'B', 'C']) { const c = CH[n]; gS.add(c); const s = slot[n]; c.position.set(s[0], s[1] + (sc === 'yard' ? 0 : platY), s[2]); c.rotation.set(n === 'A' ? .1 : n === 'B' ? -.2 : 0, s[3] + .04 * sn(.3, n.charCodeAt(0)), n === 'B' ? -.12 + .02 * sn(.4) : 0); c.scale.set(1, n === 'A' ? .97 : n === 'B' ? 1.05 : 1, 1); if (n === 'B') c.scale.set(.97, 1.05, .97); const sat = sc === 'yard' && n === 'A'; if (sat !== c.userData._sitState) { c.userData.setSit(sat, sat ? { cross: true, lt: .58, ls: .62 } : {}); c.userData._sitState = sat; } }
  // props held this shot (default: nothing)
  const wantHold = {}; for (const [n, [h, nm]] of Object.entries(sh.hold || {})) wantHold[n] = [h, nm]; for (const n of ['A', 'B', 'C']) { const key = JSON.stringify(wantHold[n] || null); if (CH[n].userData._hold !== key) { CH[n].userData.hold(0, null); CH[n].userData.hold(1, null); if (wantHold[n]) CH[n].userData.hold(wantHold[n][0], wantHold[n][1]); CH[n].userData._hold = key; } }
  for (const [n, ar] of Object.entries(ctx.arms)) for (const h of [0, 1]) { ar[h][1] += .02 * sn(.6 + h * .1, h * 2 + n.charCodeAt(0)); ar[h][0] += .015 * sn(.5, h); }
  const arms3 = (c, n, h, v) => { c.arms[n][h] = v; };
  // walk helper: moves a character to (x,z) and swings legs; yaw faces travel when toward
  ctx.walk = (n, ph, x, z, spd, run = false, faceX = 0) => { const c = CH[n]; walkSet.add(n); gS.add(c); c.visible = true; gS.add(LS.shd[n]); LS.shd[n].visible = true; LS.shd[n].position.set(x, .012, z); LS.shd[n].scale.set(1.5, 1.5, 1); c.position.set(x, 0, z); const U = c.userData, dist = ((faceX < 0 ? -x : x) + ph * .37) / (c.scale.y || 1); c.rotation.set(0, faceX ? (faceX > 0 ? 1.45 : -1.45) : 0, 0);
    if (!window.__oldGait && U.gait && U.gait(dist, { run, k: faceX ? 1 / Math.tan(faceX > 0 ? 1.45 : -1.45) : 0 })) { const A = U.gaitArms; ctx.arms[n][0] = A[0].slice(); ctx.arms[n][1] = A[1].slice(); }
    else { const g = t * spd * 3.3 + ph, amp = run ? .8 : .55; c.rotation.z = .05 * S0(g); c.position.y += .015 * Math.abs(S0(g)); for (const L of (U.legs || [])) { const sw = amp * S0(g + (L.s > 0 ? 0 : Math.PI)), lift = .1 * Math.max(0, Math.cos(g + (L.s > 0 ? 0 : Math.PI))), ext = L.ext || 0, hipY = .47 + ext, Ll = .43 + ext; L.l.rotation.x = -sw; L.l.position.set(L.b.l.x, hipY - Math.cos(sw) * (.23 + ext / 2) + lift * .6, Math.sin(sw) * (.23 + ext / 2)); L.cuff.position.set(L.b.cuff.x, hipY - Math.cos(sw) * Ll * .96 + lift, Math.sin(sw) * Ll * .96); L.f.position.set(L.b.f.x, L.b.f.y + lift, L.b.f.z + Math.sin(sw) * Ll); L.sole.position.set(L.b.sole.x, lift, L.b.sole.z + Math.sin(sw) * Ll); } ctx.arms[n][0] = [-.5, 1.0 + .25 * S0(g), .25 + .3 * S0(g)]; ctx.arms[n][1] = [.5, 1.0 + .25 * S0(g + 3.14), .25 + .3 * S0(g + 3.14)]; }
    ctx.gait[n] = true; };
  const dur0 = () => dur; sh.act(u, ctx, t);
  // reset leg poses of anyone who is not walking this frame (stateless)
  for (const n of ['A', 'B', 'C']) if (!ctx.gait[n]) { const U = CH[n].userData; for (const L of (U.legs || [])) { if (U._sitState) break; const ext = L.ext || 0; L.l.rotation.x = 0; L.l.position.set(L.b.l.x, L.b.l.y, L.b.l.z); L.cuff.position.copy(L.b.cuff); L.f.position.copy(L.b.f); L.sole.position.copy(L.b.sole); } }
  for (const [n, c] of Object.entries(CH)) { c.userData.set(ctx.ex[n][0], .5, ctx.ex[n][1] || 0); c.userData.arm(0, ...ctx.arms[n][0]); c.userData.arm(1, ...ctx.arms[n][1]); }
  // scene animation + shotgun fx
  const loc = (t2) => t2; SCN_ANIM[sc] && SCN_ANIM[sc](t);
  DUST.forEach(p => p.m.visible = false); FLASH.intensity = 0; FLASHM.visible = false;
  if (sc === 'tunnel' && ctx.shot >= 0) { const tau = ctx.shot; if (tau < .12) { FLASH.intensity = 40 * (1 - tau / .12); FLASH.position.set(B.position.x + .8, 2.2, B.position.z + 1.0); FLASHM.visible = true; FLASHM.position.copy(FLASH.position); FLASHM.scale.setScalar(1 + tau * 8); } DUST.forEach((p, j) => { if (tau < 1.4) { p.m.visible = true; p.m.position.set(B.position.x + .9 + p.vx * tau * .6, 2.1 + p.vy * tau - 4.0 * tau * tau, B.position.z + 1.0 + p.vz * tau * .6); p.m.rotation.set(tau * 8 + j, tau * 6, 0); } }); }
  // contact shadows (grounding) under every character
  { if (!window.__shd) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), gr = x.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(0,0,0,.75)'); gr.addColorStop(.6, 'rgba(0,0,0,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); const tx = new THREE.CanvasTexture(cv); window.__shd = {}; for (const n of ['A', 'B', 'C']) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.rotation.x = -Math.PI / 2; m.renderOrder = 2; window.__shd[n] = m; } }
    const fy = sc === 'station' ? .6 : 0; for (const n of ['A', 'B', 'C']) { const c = CH[n], m = window.__shd[n]; gS.add(m); const hgt = Math.max(0, c.position.y - (sc === 'yard' && n === 'A' && sh.sit !== false ? .18 : fy)); m.position.set(c.position.x, fy + .012, c.position.z); const sz = (n === 'B' ? 1.9 : n === 'C' ? 1.3 : 1.5) * (1 + hgt * .5); m.scale.set(sz, sz, 1); m.material.opacity = Math.max(.15, 1 - hgt * 1.4); } }
  // camera from target + polar spec, plus move extras (whip target, over-shoulder, handheld shake, crash-zoom snap)
  const HP = n => { const c = CH[n]; return [c.position.x, c.position.y + HEAD[n] * (c.scale.y || 1) - .15, c.position.z]; };
  const pts = sh.tg === 'all' ? ['A', 'B', 'C'] : sh.tg.split(''); let cx = 0, cy = 0, cz = 0; pts.forEach(n => { const q = HP(n); cx += q[0]; cy += q[1]; cz += q[2]; }); cx /= pts.length; cy /= pts.length; cz /= pts.length; if (sh.tg === 'all') cy -= .4;
  if (sh.tg2) { const q = HP(sh.tg2[0]), w = ez(cl((u - sh.tg2[1]) / (sh.tg2[2] - sh.tg2[1]))); cx = mix(cx, q[0], w); cy = mix(cy, q[1], w); cz = mix(cz, q[2], w); }
  const dm = sh.tg === 'all' ? 1 : sh.tg.length === 1 ? 1.32 : 1.15, d = dm * mix(sh.d[0], sh.d[1], e), hh = mix(sh.h[0], sh.h[1], e), an = mix(sh.an[0], sh.an[1], e);
  let fov = mix(sh.f[0], sh.f[1], e); if (sh.snap) { const sn2 = ez(cl((u - sh.snap[0]) / .06)); fov += sh.snap[1] * sn2; }
  let P = [cx + Math.sin(an) * d, cy + hh, cz + Math.cos(an) * d], L = [cx, cy, cz];
  if (sh.ots) { const o = HP(sh.ots), vx = cx - o[0], vz = cz - o[2], vl = Math.hypot(vx, vz) || 1, nx = vx / vl, nz = vz / vl; P = [o[0] - nx * 1.5 - nz * 1.5, o[1] + .5, o[2] - nz * 1.5 + nx * 1.5]; L = [cx, cy, cz]; fov = mix(sh.f[0], sh.f[1], e); }
  if (sh.shake) { const a = sh.shake; P[0] += a * (S0(t * 23.1) + .6 * S0(t * 41.7)); P[1] += a * (S0(t * 19.3 + 1) + .6 * S0(t * 37.1)); L[0] += a * .7 * S0(t * 17.7 + 2); L[1] += a * .7 * S0(t * 21.9 + 3); }
  const cam = { p: P, l: L, fov }; shot.a = cam; shot.b = cam; shot.label = sh.cap; shot.fgOn = sc === 'yard' && (i === SH.length - 1); shot.sharp = !QP.get('dof'); shot.ap = +QP.get('dof') || shot.ap;
  return window.renderShow(k); };

// ======================= THE MAN WHO SOLD THE EIFFEL TOWER (Lustig) =======================
const LUS = (() => {
  const base = { stick: true, flat: true, outfit: 'plain', skin: '#dedad0', sleeve: '#2a1d24', cuff: '#2a1d24', pants: '#2a1d24', expr: 'grin' };
  const mk = o => makeChar({ ...base, ...o });
  const L = mk({ bodyW: .8, legExt: .95, headS: .94, scale: 1.08, cloth: 'coat', suit: '#1c1c26', shirt: '#1c1c26', hair: '#14100e', hatType: 'topHat', hatColor: '#15151c', hatBand: '#8a1f2c', mustache: true, pants: '#15151c' });
  const P = mk({ bodyW: 1.28, legExt: .15, headS: 1.08, scale: .94, cloth: 'suit', suit: '#7a5632', shirt: '#7a5632', accent: '#b5892f', hair: '#4a2a1a', hatType: 'bowler', hatColor: '#3a2a1c', hatBand: '#1a1410', mustache: true, pants: '#3a2a1c' });
  const D1 = mk({ bodyW: 1.0, legExt: .5, headS: 1.0, scale: 1.0, cloth: 'suit', suit: '#4c5e72', shirt: '#4c5e72', accent: '#2a3a5a', hair: '#8a8a8a', hatType: 'bowler', hatColor: '#22262c', hatBand: '#0e1012', pants: '#22262c' });
  const D2 = mk({ bodyW: .9, legExt: .75, headS: .96, scale: 1.04, cloth: 'suit', suit: '#7a7a52', shirt: '#7a7a52', accent: '#6a2a2a', hair: '#2a1a10', hatType: 'bowler', hatColor: '#8a6a44', hatBand: '#3a2a18', mustache: true, pants: '#4a4a30' });
  const D3 = mk({ bodyW: 1.12, legExt: .3, headS: 1.04, scale: .96, cloth: 'suit', suit: '#5a3a4a', shirt: '#5a3a4a', accent: '#c9a24a', hair: '#1a1410', hatType: 'bowler', hatColor: '#2a1a22', hatBand: '#0e0a0c', pants: '#2a1a22' });
  const G = mk({ bodyW: 1.05, legExt: .4, headS: 1.0, scale: 1.02, cloth: 'suit', suit: '#1f2c4a', shirt: '#1f2c4a', accent: '#c9a24a', hair: '#2a1a10', hatType: 'pill', hatColor: '#1f2c4a', mustache: true, pants: '#141c30' });
  const D4 = mk({ bodyW: .95, legExt: .6, headS: .98, scale: 1.0, cloth: 'suit', suit: '#3a6a6a', shirt: '#3a6a6a', accent: '#e8d8a8', hair: '#6a6a6a', hatType: 'bowler', hatColor: '#2a3a3a', hatBand: '#0e1a1a', pants: '#2a3a3a' });
  const D5 = mk({ bodyW: 1.08, legExt: .35, headS: 1.02, scale: .98, cloth: 'suit', suit: '#9a7a2a', shirt: '#9a7a2a', accent: '#2a2a40', hair: '#2a1a10', hatType: 'bowler', hatColor: '#5a4a2a', hatBand: '#1a140c', mustache: true, pants: '#4a3a1a' });
  const S = mk({ bodyW: .85, legExt: .7, headS: .96, scale: 1.0, cloth: 'suit', suit: '#2f4a3a', shirt: '#2f4a3a', accent: '#c9a24a', hair: '#3a2a1a', glasses: true, pants: '#1a2a20' });
  return { L, P, D1, D2, D3, D4, D5, S, G };
})();
window.__lus = LUS;
{ const names = ['L', 'P', 'D1', 'D2', 'D3', 'D4', 'D5', 'S', 'G']; for (const n of names) { LUS[n].userData._hold = 'null'; } }
const LS = {};

window.renderLustig = (t) => {
  const CH = LUS, NM = ['L', 'P', 'D1', 'D2', 'D3', 'D4', 'D5', 'S', 'G'], S0 = Math.sin, ez = x => x * x * (3 - 2 * x), cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, u) => a + (b - a) * u;
  const pulse = (u, a, b, c2, d) => ez(cl((u - a) / (b - a))) * (1 - ez(cl((u - c2) / (d - c2))));
  const HEAD = { L: 3.15, P: 2.1, D1: 2.55, D2: 2.9, D3: 2.3, D4: 2.5, D5: 2.65, S: 2.75, G: 2.7 }, DL = ['D1', 'D2', 'D3', 'D4', 'D5', 'P'], RIDE = WEST.tower.ride;
  const REST = [[-.5, .78, .14], [.5, .78, .14]];
  const DUR = (() => { const d = new URLSearchParams(location.search).get('dur'); const q = d ? d.split(',').map(Number) : null; return q && q.length === 21 ? q : [2.2, 2.0, 2.0, 2.0, 1.6, 2.2, 1.8, 1.9, 1.9, 2.3, 2.0, 1.8, 1.9, 1.7, 1.5, 2.0, 1.8, 2.0, 2.0, 2.0, 2.6]; })(), TOT = DUR.reduce((a, b) => a + b, 0);
  const crane = (u, c) => { const q = pulse(u, .15, .3, .8, .95); c.arms.L[1] = [mix(.62, .32, q), mix(1.02, 2.75, q), mix(.68, .3, q)]; c.arms.L[0] = [-.5, .9, .3]; };
  const SH = [
    { sc: 'tower', tg: 'L', d: [13, 10.5], h: [-.2, .4], an: [.15, 0], f: [52, 48], tag: 'PARIS, 1925', cap: 'THE MAN WHO SOLD THE EIFFEL TOWER', cast: { L: [0, 2.8, 0] }, act: (u, c) => { crane(u, c); c.ex.L = ['proud', 0]; } },
    { sc: 'suite', tg: 'L', d: [5.4, 4.2], h: [-.3, -.1], an: [.9, .2], f: [46, 40], cap: 'HE READ: THE TOWER COSTS A FORTUNE', cast: { L: [-2.4, -.6, .5] }, hold: { L: [1, 'paper2'] }, act: (u, c) => { c.arms.L[1] = [.62, 1.06, .68]; c.arms.L[0] = [.36, 1.0, .66]; c.ex.L = [u < .5 ? 'think' : 'smug', 0]; } },
    { sc: 'tower', tg: 'L', d: [8, 8], h: [0, 0], an: [0, 0], f: [60, 52], cap: '7,000 TONS OF IRON, COSTLY TO MAINTAIN', cast: {}, camf: (u) => { const e = ez(u); return { p: [mix(-3, 3, e), mix(1.0, 7, e), 10], l: [0, mix(9, 44, e), -13], f: mix(66, 54, e) }; }, act: () => { } },
    { sc: 'ministry', tg: 'L', d: [5.2, 5.2], h: [-.3, -.3], an: [-.9, .3], f: [44, 44], cap: 'SO HE FORGED GOVERNMENT LETTERS', cast: { L: [-.6, -1.2, 0] }, hold: { L: [1, 'letter'] }, act: (u, c) => { c.arms.L[1] = [.6, 1.25 + .05 * S0(u * 14), .7]; c.arms.L[0] = [.1, .98, .66]; c.ex.L = ['smugSide', 0]; c.L.rotation.y = -.15 + .1 * S0(u * 5); } },
    { sc: 'ministry', tg: 'L', dy: -1.5, d: [4.8, 4.2], h: [.4, .3], an: [.5, .3], f: [40, 36], kick: .46, cap: 'WITH A FAKE OFFICIAL SEAL', cast: { L: [-.6, -1.2, 0] }, hold: { L: [0, 'letter'] }, act: (u, c) => { const up = ez(cl(u / .38)), dn = ez(cl((u - .42) / .06)); c.arms.L[0] = [-.35, 1.0, .75]; c.arms.L[1] = [.4, mix(mix(.9, 2.0, up), 1.02, dn), .8]; c.ex.L = [u < .46 ? 'grit' : 'smug', 0]; c.L.rotation.y = -.1; } },
    { sc: 'suite', tg: 'all', d: [6, 15], h: [-.8, -.2], an: [.4, 0], f: [48, 54], tag: 'HOTEL DE CRILLON', cap: 'INVITED SIX SCRAP DEALERS TO A GRAND HOTEL', cast: { L: [-1.2, 1.8, .1], S: [-3.4, 1.0, .3], D1: [-3.0, -.6, .1], D2: [-1.5, -.6, 0], D3: [0, -.6, 0], D4: [1.5, -.6, 0], D5: [3.0, -.6, -.1], P: [2.9, 1.2, -.3] }, act: (u, c) => { DL.forEach((n, i) => { const q = pulse(u, .2 + .05 * i, .35 + .05 * i, .7, .85); c.arms[n][1] = [mix(.5, .3, q), mix(.78, 2.7, q), mix(.14, .3, q)]; c.ex[n] = ['happy', 0]; }); c.arms.L[1] = [.6, 1.4 + .15 * S0(u * 12), .7]; c.arms.L[0] = [-.5, 1.1, .6]; c.ex.L = ['grin', 0]; c.ex.S = ['smug', 0]; } },
    { sc: 'suite', tg: 'L', d: [3.9, 3.4], h: [-.5, -.3], an: [.3, -.2], f: [44, 40], cap: 'HE POSED AS A GOVERNMENT OFFICIAL', cast: { L: [-.6, .6, .1], D1: [-2.2, -1.2, .6], D3: [1.8, -1.0, -.5], S: [.9, -.8, -.2] }, act: (u, c) => { c.arms.L[1] = [.14, 1.9, .6]; c.arms.L[0] = [-.4, .9, .5]; c.ex.L = ['squintWink', 0]; c.ex.D1 = ['awe', 0]; c.ex.D3 = ['awe', 0]; c.ex.S = ['smug', 0]; } },
    { sc: 'ministry', tg: 'D1', tg2: ['P', .45, .62], d: [4.6, 4.6], h: [-.3, -.3], an: [.3, .3], f: [44, 44], cap: 'THE TOWER WAS SECRETLY BEING SCRAPPED', cast: { L: [-3.4, 1.6, .5], D1: [-1.6, 1.2, 0], D2: [-.3, 1.6, 0], D3: [1.0, 1.2, -.2], D4: [2.2, 1.6, -.2], P: [3.5, 1.4, -.3] }, act: (u, c) => { for (const n of DL) { c.ex[n] = ['shock', 0]; c.arms[n][0] = [-.3, 1.5, .5]; c.arms[n][1] = [.3, 1.5, .5]; } c.ex.L = ['smug', 0]; } },
    { sc: 'ministry', tg: 'P', d: [4.2, 3.4], h: [-.2, -.1], an: [.35, 0], f: [44, 40], cap: 'POISSON WAS NEW. NOBODY TOOK HIM SERIOUSLY.', cast: { P: [-.8, 1.4, .3], D2: [1.8, .6, -.5], D3: [3.2, .1, -.6] }, act: (u, c, t) => { c.ex.P = [u < .5 ? 'sad' : 'worry', 0]; c.P.rotation.x = .12 + .02 * S0(t * 3); c.arms.P[0] = [-.4, .7, .2]; c.arms.P[1] = [.4, .7, .2]; c.ex.D2 = ['laugh', Math.abs(S0(t * 9)) * .7]; c.ex.D3 = ['laugh', Math.abs(S0(t * 8 + 1)) * .7]; c.D2.rotation.z = .04 * S0(t * 9); c.D3.rotation.z = -.04 * S0(t * 8); } },
    { sc: 'tower', tg: 'L', d: [8, 8], h: [0, 0], an: [0, 0], f: [42, 42], cap: 'THEN HE DROVE THEM TO THE TOWER', cast: { L: [0, 0, 0], P: [0, 0, 0] }, camf: (u, c, t) => { const x0 = mix(-13, 9, u); return { p: [x0 - 1.0 + 2.2 * (.5 - u) + .25 * S0(t * .9), 3.9, 13.2], l: [x0 - 1.15, 3.3, 5], f: 42 }; }, act: (u, c, t) => { const x0 = mix(-13, 9, u); RIDE.set(x0, t); const bob = .03 * S0(t * 17); c.L.position.set(x0 - 1.9, .62 + bob, 5.0); c.L.rotation.y = .95; c.P.position.set(x0 - .45, .62 - bob, 5.0); c.P.rotation.y = .75; LS.shd.L.visible = LS.shd.P.visible = false; c.arms.L[1] = [.5, 1.0 + .15 * S0(t * 6), .6]; c.arms.L[0] = [-.5, .8, .3]; c.arms.P[0] = [-.5, .8, .3]; c.arms.P[1] = [.5, .8, .3]; c.ex.L = ['grin', Math.abs(S0(t * 7)) * .5]; c.ex.P = ['awe', 0]; c.L.rotation.z = .03 * S0(t * 8); } },
    { sc: 'tower', tg: 'all', d: [16, 16], h: [-.5, -.5], an: [1.1, 1.1], f: [50, 50], shake: .03, cap: 'THEN HE TOURED THEM AROUND THE TOWER', cast: {}, act: (u, c, t) => { const xs = { L: -2.4, D1: -4.6, D2: -5.8, D3: -7.0, D4: -8.2, D5: -9.4, P: -10.6 }; for (const n of Object.keys(xs)) c.walk(n, NM.indexOf(n) * .8, xs[n] + 5.8 * u, 2.4, 1.6, false, 1); c.ex.L = ['grin', 0]; for (const n of DL) c.ex[n] = ['awe', 0]; } },
    { sc: 'tower', tg: 'P', d: [4.4, 3.4], h: [-.2, 0], an: [.4, -.1], f: [44, 38], cap: 'ANDRE POISSON WANTED IT BADLY', cast: { P: [.6, 2.4, -.1], D1: [-2.4, 1.4, .4] }, act: (u, c) => { const r = S0(u * 45); c.arms.P[0] = [.14 + .04 * r, 1.0, .66]; c.arms.P[1] = [-.14 - .04 * r, 1.0, .66]; c.ex.P = ['laugh', Math.abs(S0(u * 24)) * .8]; c.P.rotation.z = .05 * S0(u * 11); c.ex.D1 = ['happy', 0]; } },
    { sc: 'ministry', tg: 'L', ots: 'P', d: [1.6, 1.6], h: [.1, .1], an: [.5, .5], f: [48, 44], cap: 'LUSTIG HINTED AT A SMALL BRIBE', cast: { L: [-.2, 1.2, .55], P: [-2.2, 2.4, -.5] }, act: (u, c) => { const q = pulse(u, .2, .4, .85, 1); c.arms.L[1] = [.55, 1.05 + .1 * q, .85]; c.arms.L[0] = [-.5, .9, .3]; c.ex.L = ['smugSide', 0]; c.ex.P = ['worry', 0]; c.P.rotation.x = .08 * q; } },
    { sc: 'suite', tg: 'LP', dy: -1.25, d: [7.5, 6.5], h: [.3, .2], an: [.1, -.1], f: [40, 36], cap: 'POISSON PAID THE BRIBE... AND THE PRICE', cast: { L: [-.72, .4, 1.25], P: [.72, .4, -1.25] }, hold: { P: [1, 'cash'] }, act: (u, c, t) => { c.arms.P[1] = [.5, .8, .3]; c.arms.P[0] = [-.5, .8, .3]; c.arms.L[0] = [-.55, .85, .5]; c.arms.L[1] = [.5, .8, .3]; c.handoff('P', 1, 'L', 0, new THREE.Vector3(0, 1.45, .78), { g0: .04, g1: .32, h0: .3, h1: .42, r0: .15, r1: .38, x: .5, x2: .64, gr0: .55, gr1: .78, rr0: .6, rr1: .92 }, u); c.ex.P = [u < .5 ? 'worry' : 'happy', 0]; c.ex.L = ['grin', Math.abs(S0(t * 20)) * .4]; } },
    { sc: 'suite', tg: 'LP', dy: -1.2, d: [7.0, 6.2], h: [.2, .15], an: [-.3, -.1], f: [40, 36], kick: .4, cap: 'A HANDSHAKE SEALED THE DEAL', cast: { L: [-.72, .4, 1.25], P: [.72, .4, -1.25] }, hold: { L: [0, 'cash'] }, act: (u, c, t) => { c.arms.P[0] = [-.5, .8, .3]; c.arms.P[1] = [.5, .8, .3]; c.arms.L[0] = [-.55, .85, .5]; c.arms.L[1] = [.5, .8, .3]; c.propScale('L', 0, .94); c.shake('L', 1, 'P', 1, new THREE.Vector3(0, 1.45, .4), { s0: .05, s1: .3, e0: .78, e1: .98, n: 3, amp: .05, off: .035 }, u); c.ex.L = ['grin', 0]; c.ex.P = ['happy', 0]; } },
    { sc: 'train', tg: 'L', d: [3.6, 7.5], h: [-.3, .1], an: [.2, -.1], f: [42, 50], tag: 'VIENNA', cap: 'LUSTIG FLED TO VIENNA', cast: { L: [.1, 1.6, 0] }, hold: { L: [0, 'suitcase'] }, act: (u, c) => { c.arms.L[0] = [-.5, .8, .3]; c.arms.L[1] = [.2 + .1 * S0(u * 16), 1.8 + .3 * S0(u * 16), .4]; c.ex.L = ['laugh', Math.abs(S0(u * 22)) * .7]; c.L.rotation.z = .05 * S0(u * 6); } },
    { sc: 'tower', tg: 'P', d: [6.0, 5.0], h: [-.4, .9], an: [.5, .2], f: [46, 46], cap: 'TOO ASHAMED TO CALL THE POLICE', cast: { P: [3.6, -1.6, -.4] }, act: (u, c) => { c.arms.P[0] = [.2, 1.85, .5]; c.arms.P[1] = [-.2, 1.85, .5]; c.ex.P = ['sad', 0]; c.P.rotation.x = .22 + .02 * S0(u * 4); } },
    { sc: 'suite', tg: 'L', d: [5.4, 5.0], h: [-.2, -.2], an: [-.4, -.4], f: [46, 46], shake: .02, cap: 'SO HE CAME BACK AND SOLD IT AGAIN', cast: { L: [-.4, 1.0, .1], D4: [-2.0, -.2, .6], D5: [1.7, -.3, -.5] }, act: (u, c) => { const w = pulse(u, .5, .62, .72, .85); c.ex.L = [u < .55 ? 'smug' : 'wink', 0]; c.arms.L[1] = [.5, 1.1, .7]; c.arms.L[0] = [-.5, .9, .3 + .3 * w]; c.ex.D4 = ['happy', 0]; c.ex.D5 = ['happy', 0]; } },
    { sc: 'ministry', tg: 'all', d: [11, 10], h: [-.6, -.4], an: [.4, -.3], f: [48, 46], cap: 'BUT THIS TIME A DEALER CALLED THE POLICE', cast: { D5: [-1.7, 1.2, .5], G: [.2, 1.0, .1], L: [2.0, 1.3, -.5], S: [3.6, .1, -.6] }, act: (u, c, t) => { c.arms.D5[1] = [.8, 1.5, .9]; c.arms.D5[0] = [-.5, .9, .4]; c.ex.D5 = ['angry', Math.abs(S0(t * 10)) * .5]; c.arms.G[0] = [-.5, .95, .45]; c.arms.G[1] = [.5, .95, .45]; c.ex.G = ['angry', 0]; c.arms.L[0] = [-.3, 1.5, .5]; c.arms.L[1] = [.3, 1.5, .5]; c.ex.L = ['scared', 0]; c.L.rotation.z = .04 * S0(t * 22); c.ex.S = ['shock', 0]; } },
    { sc: 'tower', tg: 'all', d: [9.0, 9.0], h: [-.4, -.4], an: [1.0, 1.0], f: [50, 50], shake: .04, cap: 'SO HE FLED, WITH THE POLICE BEHIND HIM', cast: {}, act: (u, c, t) => { c.walk('L', 0, -4.5 + 8.5 * u, 2.2, 3.4, true, 1); c.walk('G', 1.5, -7.6 + 8.2 * u, 2.4, 3.0, true, 1); c.ex.L = ['scared', 0]; c.ex.G = ['angry', 0]; for (const n of ['L', 'G']) { c.arms[n][0] = [-.4, 1.0 + .3 * S0(t * 18), .2]; c.arms[n][1] = [.4, 1.0 + .3 * S0(t * 18 + 3), .2]; } } },
    { sc: 'tower', tg: 'L', d: [5.0, 12.0], h: [-.9, .6], an: [0, 0], f: [50, 56], cap: 'IF A DEAL IS SECRET AND URGENT, ASK WHY', cast: { L: [0, 3.0, 0] }, act: (u, c) => { crane(u, c); c.ex.L = ['wink', 0]; } }];
  { let acc = 0; SH.forEach((s, q) => { s.t = acc; acc += DUR[q]; }); window.__lusCuts = SH.map(s => s.t); window.__lusTot = TOT; }

  let i = SH.length - 1; while (SH[i].t > t) i--; const sh = SH[i], dur = (SH[i + 1] ? SH[i + 1].t : TOT) - sh.t, u = cl((t - sh.t) / dur), e = ez(u), sn = (f, ph = 0) => S0(t * 6.283 * f + ph);
  const sc = sh.sc, k = SCN_IDX[sc], shot = showShots[k], gS = shot.g;
  window.__noAvoid = !!new URLSearchParams(location.search).get('noavoid');
  window.__oldGait = !!new URLSearchParams(location.search).get('oldgait');
  const CO = new URLSearchParams(location.search).get('chars'); if (window.__hid) window.__hid.forEach(q => q.visible = true); window.__hid = [];
  if (!sk.charbg) sk.charbg = skyTex('#a4acb5', '#a4acb5', '#a4acb5'); shot._bg0 ??= shot.bg; shot._look0 ??= shot.look; shot.bg = CO ? 'charbg' : shot._bg0; shot.look = CO ? 'hall' : shot._look0;
  if (!LS.floor) { LS.floor = new THREE.Mesh(new THREE.CircleGeometry(40, 48), new THREE.MeshBasicMaterial({ color: '#8d959e' })); LS.floor.rotation.x = -Math.PI / 2; LS.floor.position.y = -.005; }
  LS.floor.visible = !!CO; gS.add(LS.floor);
  const ctx = { ex: {}, arms: {}, gait: {} }; for (const n of NM) { ctx.ex[n] = ['bored', 0]; ctx.arms[n] = [REST[0].slice(), REST[1].slice()]; ctx[n] = CH[n]; }
  // ---- v23 interactions: world-space hand targets + deterministic prop transfer (no teleport / no duplicate / no float) ----
  ctx.reach = []; ctx.propJobs = [];
  ctx.reachHand = (n, h, P, w, hp) => { if (w > .001) ctx.reach.push({ n, h, P, w, hp }); };
  const _ws = new THREE.Vector3(), _q = new THREE.Quaternion();
  const putWorld = (obj, parent, pos, quat, wsFix) => { parent.updateWorldMatrix(true, false); if (obj.parent !== parent) parent.add(obj); const m = new THREE.Matrix4().compose(pos, quat, wsFix); const l = parent.matrixWorld.clone().invert().multiply(m); l.decompose(obj.position, obj.quaternion, obj.scale); };
  const gripWorld = (obj, parent) => { parent.updateWorldMatrix(true, false); const m = parent.matrixWorld.clone().multiply(new THREE.Matrix4().compose(obj.userData.grip.p, obj.userData.grip.q, obj.userData.grip.s)), p = new THREE.Vector3(), q = new THREE.Quaternion(); m.decompose(p, q, new THREE.Vector3()); return [p, q]; };
  // hand-to-hand object transfer. g/gh = giver + hand, r/rh = receiver + hand, M = world meeting point, T = timeline (in shot-u)
  ctx.handoff = (g, gh, r, rh, M, T, u, hpG, hpR) => {
    const e = CH[r].position.clone().sub(CH[g].position).setY(0).normalize(), off = T.off || .12, G = M.clone().addScaledVector(e, -off), R = M.clone().addScaledVector(e, off);
    const env = (a, b, c2, d) => ez(cl((u - a) / (b - a))) * (1 - ez(cl((u - c2) / (d - c2))));
    const wG = env(T.g0, T.g1, T.gr0, T.gr1), wR = env(T.r0, T.r1, T.rr0, T.rr1);
    ctx.reachHand(g, gh, G, wG, hpG || [.7, .4, .6]); ctx.reachHand(r, rh, R, wR, hpR || [.7, .4, .6]);
    ctx.propJobs.push(() => { const pg = CH[g].userData.propG[gh], pr_ = CH[r].userData.propG[rh], obj = pg.children[0] || pr_.children[0]; if (!obj) return; if (!obj.userData.grip) obj.userData.grip = { p: obj.position.clone(), q: obj.quaternion.clone(), s: obj.scale.clone() };
      CH[g].userData.syncProp(gh); CH[r].userData.syncProp(rh); CH[g].updateMatrixWorld(true); CH[r].updateMatrixWorld(true);
      const after = u >= T.x, par = after ? pr_ : pg, gw = gripWorld(obj, par); par.updateWorldMatrix(true, false); if (!ctx._wsFix) { pg.updateWorldMatrix(true, false); const sg = new THREE.Vector3(); pg.matrixWorld.decompose(new THREE.Vector3(), new THREE.Quaternion(), sg); ctx._wsFix = sg.multiply(obj.userData.grip.s); } const wsFix = ctx._wsFix; // one world size for the whole exchange
      const X = e.clone(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3().crossVectors(X, Y), hq = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
      // hold pose: prop centred on the meeting point between both hands, long axis along the hand-to-hand line
      const mid = G.clone().add(R).multiplyScalar(.5).setY(M.y); const sIn = ez(cl((u - T.h0) / (T.h1 - T.h0))), sOut = after ? ez(cl((u - T.x) / (T.x2 - T.x))) : 0;
      let pos, quat; if (!after) { pos = gw[0].clone().lerp(mid, sIn); quat = gw[1].clone().slerp(hq, sIn); } else { pos = mid.clone().lerp(gw[0], sOut); quat = hq.clone().slerp(gw[1], sOut); }
      putWorld(obj, par, pos, quat, wsFix); }); };
  // handshake: both hands to one shared world point (pumps together), separation = hand diameter so palms visibly touch
  ctx.propScale = (n, h, ws) => { const o = CH[n].userData.propG[h].children[0]; if (o) o.scale.setScalar(ws / (CH[n].scale.y || 1)); }; // keep an object's world size equal across a cut
  ctx.shake = (a, ah, b, bh, M, T, u, hp) => {
    const e = CH[b].position.clone().sub(CH[a].position).setY(0).normalize(), off = T.off || .06;
    const env = ez(cl((u - T.s0) / (T.s1 - T.s0))) * (1 - ez(cl((u - T.e0) / (T.e1 - T.e0)))), pump = u > T.s1 && u < T.e0 ? Math.sin((u - T.s1) / (T.e0 - T.s1) * Math.PI * 2 * (T.n || 3)) * (T.amp || .05) * Math.min(1, (u - T.s1) / .06, (T.e0 - u) / .06) : 0;
    const P0 = M.clone(); P0.y += pump; ctx.reachHand(a, ah, P0.clone().addScaledVector(e, -off), env, hp || [.55, .35, 0]); ctx.reachHand(b, bh, P0.clone().addScaledVector(e, off), env, hp || [.55, .35, 0]); };
  const fy = 0;
  if (!LS.shd) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), gr = x.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(0,0,0,.75)'); gr.addColorStop(.6, 'rgba(0,0,0,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); const tx = new THREE.CanvasTexture(cv); LS.shd = {}; for (const n of NM) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.rotation.x = -Math.PI / 2; m.renderOrder = 2; LS.shd[n] = m; } }
  for (const n of NM) { const c = CH[n], sp = sh.cast[n]; if (sp) { gS.add(c); c.visible = true; c.position.set(sp[0], 0, sp[1]); c.rotation.set(0, sp[2] + .03 * sn(.3, n.length), 0); gS.add(LS.shd[n]); LS.shd[n].visible = true; LS.shd[n].position.set(sp[0], .012, sp[1]); const z = n === 'P' ? 1.9 : n === 'L' ? 1.4 : 1.6; LS.shd[n].scale.set(z, z, 1); } else if (ctx.walkers && ctx.walkers.has(n)) { } else { c.visible = false; LS.shd[n].visible = false; } }
  const walkSet = new Set();
  ctx.walk = (n, ph, x, z, spd, run = false, faceX = 0) => { const c = CH[n]; walkSet.add(n); gS.add(c); c.visible = true; gS.add(LS.shd[n]); LS.shd[n].visible = true; LS.shd[n].position.set(x, .012, z); LS.shd[n].scale.set(1.5, 1.5, 1); c.position.set(x, 0, z); const U = c.userData, dist = ((faceX < 0 ? -x : x) + ph * .37) / (c.scale.y || 1); c.rotation.set(0, faceX ? (faceX > 0 ? 1.45 : -1.45) : 0, 0);
    if (!window.__oldGait && U.gait && U.gait(dist, { run, k: faceX ? 1 / Math.tan(faceX > 0 ? 1.45 : -1.45) : 0 })) { const A = U.gaitArms; ctx.arms[n][0] = A[0].slice(); ctx.arms[n][1] = A[1].slice(); }
    else { const g = t * spd * 3.3 + ph, amp = run ? .8 : .55; c.rotation.z = .05 * S0(g); c.position.y += .015 * Math.abs(S0(g)); for (const L of (U.legs || [])) { const sw = amp * S0(g + (L.s > 0 ? 0 : Math.PI)), lift = .1 * Math.max(0, Math.cos(g + (L.s > 0 ? 0 : Math.PI))), ext = L.ext || 0, hipY = .47 + ext, Ll = .43 + ext; L.l.rotation.x = -sw; L.l.position.set(L.b.l.x, hipY - Math.cos(sw) * (.23 + ext / 2) + lift * .6, Math.sin(sw) * (.23 + ext / 2)); L.cuff.position.set(L.b.cuff.x, hipY - Math.cos(sw) * Ll * .96 + lift, Math.sin(sw) * Ll * .96); L.f.position.set(L.b.f.x, L.b.f.y + lift, L.b.f.z + Math.sin(sw) * Ll); L.sole.position.set(L.b.sole.x, lift, L.b.sole.z + Math.sin(sw) * Ll); } ctx.arms[n][0] = [-.5, 1.0 + .25 * S0(g), .25 + .3 * S0(g)]; ctx.arms[n][1] = [.5, 1.0 + .25 * S0(g + 3.14), .25 + .3 * S0(g + 3.14)]; }
    ctx.gait[n] = true; };
  // held props
  for (const n of NM) { const w = (sh.hold || {})[n], key = JSON.stringify(w || null); if (CH[n].userData._hold !== key) { CH[n].userData.hold(0, null); CH[n].userData.hold(1, null); if (w) CH[n].userData.hold(w[0], w[1]); CH[n].userData._hold = key; } }
  RIDE.set(-200, t);
  sh.act(u, ctx, t);
  for (const n of NM) if (!ctx.gait[n]) { const U = CH[n].userData; if (U.legsRest) U.legsRest(); else for (const L of (U.legs || [])) { L.l.rotation.x = 0; L.l.position.set(L.b.l.x, L.b.l.y, L.b.l.z); L.cuff.position.copy(L.b.cuff); L.f.position.copy(L.b.f); L.sole.position.copy(L.b.sole); } }
  // ===== v19 "alive" layer: gestures for idle hands, independent head/neck, torso counter-motion, weight shift, blinks, emotion body language =====
  { const sm2 = x => x * x * (3 - 2 * x), back = x => { const c1 = 1.2, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
    const POSE = { rest: REST, explain: [[-.6, 1.0, .5], [.6, 1.1, .62]], emph: [[-.5, .8, .2], [.58, 1.38, .72]], emph2: [[-.58, 1.3, .66], [.5, .82, .2]], shrug: [[-.82, 1.12, .25], [.82, 1.12, .25]], hips: [[-.66, .86, -.04], [.66, .86, -.04]], chin: [[-.5, .8, .2], [.16, 1.56, .5]], cross: [[.3, .98, .52], [-.3, .92, .56]], clasp: [[-.16, .98, .56], [.16, .98, .56]], scratch: [[-.5, .8, .2], [.32, 2.05, .3]], open: [[-.78, .98, .42], [.78, .98, .42]], tuck: [[-.4, .9, .35], [.4, .9, .35]] };
    const SPK = ['explain', 'emph', 'open', 'emph2', 'shrug', 'explain', 'hips', 'emph'], LIS = ['rest', 'clasp', 'rest', 'chin', 'rest', 'cross', 'rest', 'tuck', 'rest', 'hips', 'rest', 'scratch'];
    const EMO = { laugh: { lean: -.16, hp: -.16, bob: .05, f: 14 }, grin: { lean: -.05, hp: -.06, bob: .015, f: 7 }, happy: { lean: -.03, hp: -.05, bob: .01, f: 5 }, scared: { lean: -.2, hp: -.14, shake: .02, f: 32 }, shock: { lean: -.22, hp: -.16, shake: .006, f: 38 }, awe: { lean: -.1, hp: -.2 }, sad: { lean: .16, hp: .3, hz: .06 }, worry: { lean: .07, hp: .1, hz: .07 }, angry: { lean: .12, hp: .06, shake: .007, f: 30 }, grit: { lean: .14, hp: .05, shake: .005, f: 30 }, smug: { lean: -.06, hp: -.1, hz: -.1 }, smugSide: { lean: -.05, hp: -.08, hz: .12 }, think: { lean: .04, hp: .12, hz: .08 }, wink: { hz: .1, hp: -.06 }, squintWink: { hz: .1, hp: -.06 } };
    const hsh = n => { let h = 0; for (const ch of n) h = (h * 31 + ch.charCodeAt(0)) % 997; return h / 997; };
    const focus = ['L', 'P', 'D1', 'D2', 'D3', 'D4', 'D5', 'S', 'G'].includes(sh.tg) ? sh.tg : null;
    for (const n of NM) { const c = CH[n]; if (!c.visible) continue; const U = c.userData, ph = hsh(n) * 40, tt = t + ph, walking = !!ctx.gait[n], seatless = true, speaker = focus ? n === focus : (sh.tg === 'LP' ? n === 'L' : n === 'L'), E0 = ctx.ex[n][0], emoT = EMO[E0] || {};
      const ES = (U._emo ??= { t: -9, v: {} }); { const dtm = t - ES.t, kk = dtm > 0 && dtm < .12 ? 1 - Math.exp(-dtm * 7) : 1; for (const kq of ['lean', 'hp', 'hz', 'bob', 'shake', 'f']) ES.v[kq] = (ES.v[kq] ?? 0) + ((emoT[kq] || 0) - (ES.v[kq] ?? 0)) * kk; ES.t = t; } const emo = ES.v;
      // 1) hand gestures for hands the shot script left at rest (never touches hands that hold props or were animated by the shot)
      if (!walking) { const per = speaker ? 1.5 : 2.9, lib = speaker ? SPK : LIS, ti = (tt + ph) / per, i0 = Math.floor(ti), fr = ti - i0, pa = POSE[lib[((i0 - 1) % lib.length + lib.length) % lib.length]], pb = POSE[lib[((i0) % lib.length + lib.length) % lib.length]], k = fr < .3 ? back(fr / .3) : 1, amt = cl((speaker ? 1 : .8) * (1 - .0 * fr));
        for (const h of [0, 1]) { const a = ctx.arms[n][h]; const touched = a[0] !== REST[h][0] || a[1] !== REST[h][1] || a[2] !== REST[h][2]; const hold = (sh.hold || {})[n]; if (touched || (hold && hold[0] === h)) continue; const lo = pa[h], hi = pb[h]; for (let q = 0; q < 3; q++) a[q] = lo[q] + (hi[q] - lo[q]) * k; a[1] += .03 * S0(tt * 5.3 + h) * (speaker ? 1 : .3); a[2] += .03 * S0(tt * 4.1 + h * 2) * (speaker ? 1 : .3); } }
      // 2) body: breathing, weight shift, emotion language
      const tq = U.torso, sw = S0(tt * .55) * .5 + S0(tt * .23 + 1) * .5, bf = (emo.f || 0), bob = (emo.bob || 0) * Math.abs(S0(tt * (bf || 6))), lean = (emo.lean || 0) + .015 * S0(tt * 1.3);
      if (tq) { tq.rotation.x = walking ? (U.gaitLean || 0) : lean; tq.rotation.z = walking ? (U.gaitRoll || 0) : .025 * sw + (emo.hz || 0) * .3; tq.rotation.y = walking ? (U.gaitTwist || 0) : tq.rotation.y; tq.position.x = walking ? (U.gaitShift || 0) : .03 * sw; tq.position.y = (U.legs && U.legs[0] && U.legs[0].ext ? U.legs[0].ext : 0) + (walking ? (U.hipDrop || 0) : bob) + (emo.shake ? emo.shake * S0(tt * bf) : 0); tq.scale.set(1 - .006 * S0(tt * 2.1), 1 + .012 * S0(tt * 2.1), 1 - .006 * S0(tt * 2.1)); if (!walking) { c.rotation.z += .012 * sw; c.rotation.y += .04 * S0(tt * .4); } }
      // 3) head/neck: independent of torso; torso follows the head a beat later; loose parts (hat, hair) trail
      let hyaw = 0; if (focus && n !== focus) { const f = CH[focus], dx = f.position.x - c.position.x, dz = f.position.z - c.position.z, ang = Math.atan2(dx, dz) - c.rotation.y; hyaw = Math.max(-.75, Math.min(.75, Math.atan2(Math.sin(ang), Math.cos(ang)))) * .8; }
      const nodT = !speaker ? Math.max(0, S0(tt * 1.15 + 1.3) - .86) * 7 : 0, talkEnv = speaker ? Math.max(0, S0(tt * 3.3) * S0(tt * 1.1 + 2)) : 0;
      const hd = tm => { const pitch = (emo.hp || 0) + .07 * S0(tm * .9 + ph) + nodT * .16 * S0(tm * 9) + talkEnv * .07 * S0(tm * 6.5), yaw = hyaw * sm2(cl(u * 3)) + .09 * S0(tm * .5 + ph * 2) + (E0 === 'wink' ? 0 : 0), roll = (emo.hz || 0) + .035 * S0(tm * .7 + ph); return [pitch, yaw, roll]; };
      const H0 = hd(tt), H1 = hd(tt - .08); if (U.headPose) U.headPose(H0[0], H0[1], H0[2], H1[0] * 1.2, H1[1] * 1.1, H1[2] * 1.3);
      if (tq && !walking) tq.rotation.y = hd(tt - .22)[1] * .3;
    }
  }
  for (const r of ctx.reach) { const c = CH[r.n]; c.updateMatrixWorld(true); const lp = c.userData.armG[r.h].parent.worldToLocal(r.P.clone()), a = ctx.arms[r.n][r.h]; ctx.arms[r.n][r.h] = [mix(a[0], lp.x, r.w), mix(a[1], lp.y, r.w), mix(a[2], lp.z, r.w), a[3], a[4], r.hp || a[5]]; if (r.w > .5) ctx.arms[r.n][r.h]._lk = 1; }
  for (const [ni, n] of NM.entries()) { const c = CH[n]; c.userData.set(ctx.ex[n][0], t + ni * 1.37, ctx.ex[n][1] || 0); const a = ctx.arms[n]; if (!a[0]._lk) a[0][1] += .02 * sn(.6, 1); if (!a[1]._lk) a[1][1] += .02 * sn(.7, 2); c.userData.arm(0, ...a[0]); c.userData.arm(1, ...a[1]); }
  for (const n of NM) CH[n].updateMatrixWorld(true); for (const j of ctx.propJobs) j();
  SCN_ANIM[sc] && SCN_ANIM[sc](t);
  const ids = sh.tg === 'all' ? NM.filter(n => CH[n].visible) : sh.tg === 'LP' ? ['L', 'P'] : [sh.tg];
  const HP = n => { const c = CH[n]; return [c.position.x, c.position.y + HEAD[n] * (c.scale.y || 1) - .15, c.position.z]; };
  let cx = 0, cy = 0, cz = 0; ids.forEach(n => { const q = HP(n); cx += q[0]; cy += q[1]; cz += q[2]; }); cx /= ids.length; cy /= ids.length; cz /= ids.length; if (sh.tg === 'all') cy -= .4;
  if (sh.tg2) { const q = HP(sh.tg2[0]), w = ez(cl((u - sh.tg2[1]) / (sh.tg2[2] - sh.tg2[1]))); cx = mix(cx, q[0], w); cy = mix(cy, q[1], w); cz = mix(cz, q[2], w); }
  const dm = sh.tg === 'all' ? 1 : ids.length === 1 ? 1.32 : 1.15, d = dm * mix(sh.d[0], sh.d[1], e), hh = mix(sh.h[0], sh.h[1], e), an = mix(sh.an[0], sh.an[1], e); let fov = mix(sh.f[0], sh.f[1], e);
  let P = [cx + S0(an) * d, cy + hh, cz + Math.cos(an) * d], Lk = [cx, cy, cz];
  if (sh.ots) { const o = HP(sh.ots), vx = cx - o[0], vz = cz - o[2], vl = Math.hypot(vx, vz) || 1, nx = vx / vl, nz = vz / vl; P = [o[0] - nx * 1.5 - nz * 1.5, o[1] + .5, o[2] - nz * 1.5 + nx * 1.5]; }
  if (sh.dy) { cy += sh.dy; Lk[1] = cy; P[1] = cy + hh; }
  if (sh.camf) { const r = sh.camf(u, ctx, t); P = r.p.slice(); Lk = r.l.slice(); fov = r.f; }
  if (sh.kick != null && u > sh.kick) { const a = .06 * Math.exp(-(u - sh.kick) * 14); P[0] += a * S0(t * 61); P[1] += a * S0(t * 53 + 1); }
  if (sh.shake) { const a = sh.shake; P[0] += a * (S0(t * 23.1) + .6 * S0(t * 41.7)); P[1] += a * (S0(t * 19.3 + 1) + .6 * S0(t * 37.1)); Lk[0] += a * .7 * S0(t * 17.7 + 2); Lk[1] += a * .7 * S0(t * 21.9 + 3); }
  if (CO) { gS.children.forEach(ch => { if (ch.isLight || ch.isCamera || ch === LS.floor || Object.values(CH).includes(ch) || Object.values(LS.shd).includes(ch)) return; if (ch.visible) { ch.visible = false; window.__hid.push(ch); } });
    const vs = NM.filter(n => CH[n].visible); let x0 = 1e9, x1 = -1e9, z0 = 0, top = 0; vs.forEach(n => { const c = CH[n], sc2 = c.scale.y || 1; x0 = Math.min(x0, c.position.x - 1.0); x1 = Math.max(x1, c.position.x + 1.0); z0 += c.position.z / vs.length; top = Math.max(top, c.position.y + (HEAD[n] + 1.05) * sc2); });
    const fv = 34, tn = Math.tan(fv * Math.PI / 360), asp = W / H, wd = x1 - x0, dd = 1.16 * Math.max((top + .2) / 2 / tn, wd / 2 / (tn * asp)), cxm = (x0 + x1) / 2; P = [cxm + Math.sin(.28) * dd, (top + .2) / 2 - .1, z0 + Math.cos(.28) * dd]; Lk = [cxm, (top + .2) / 2 - .1, z0]; fov = fv; }
  { const dc = new URLSearchParams(location.search).get('cam'); if (dc) { const q = dc.split(',').map(Number); P = [q[0], q[1], q[2]]; Lk = [q[3], q[4], q[5]]; fov = q[6] || 40; } } const cam = { p: P, l: Lk, fov }; shot.a = cam; shot.b = cam; const BGO = !!new URLSearchParams(location.search).get('bg'); shot.label = (CO || BGO) ? '' : sh.cap; shot.fgOn = false; shot.sharp = !QP.get('dof'); shot.ap = +QP.get('dof') || shot.ap; shot.tag = (!CO && !BGO && sh.tag) || null; shot.tagA = sh.tag ? 1 - ez(cl((u - .78) / .22)) : 0;
  // ---- v24 background-only preview (?bg=1): every character (leads, extras, held props, shadow discs) hidden; assets untouched ----
  if (new URLSearchParams(location.search).get('bg')) { scene.traverse(o => { if (o.userData && o.userData.arm && o.userData.set && o.userData.hold) o.visible = false; }); for (const n of NM) if (LS.shd[n]) LS.shd[n].visible = false; }
  return window.renderShow(k); };

// ======== v28 GEEKED STORYTIME cast (modern casual outfits, new look) ========
const GKC = (() => {
  const base = { stick: true, flat: true, outfit: 'plain', skin: '#dedad0', sleeve: '#2a2a30', cuff: '#2a2a30', pants: '#2c3e66', expr: 'grin' };
  const mk = o => makeChar({ ...base, ...o });
  const M = mk({ redEyes: true, bodyW: .82, legExt: .95, headS: .98, scale: 1.04, cloth: 'quilt', suit: '#e8742a', shirt: '#e8742a', accent: '#2a2a30', hair: '#2a1a10', hatType: 'beanie', hatColor: '#3a8a6a', pants: '#2c3e66', sleeve: '#e8742a', cuff: '#e8742a' });
  const G = mk({ bodyW: .9, legExt: .5, headS: 1.0, scale: .98, cloth: 'sweater', suit: '#d8587a', shirt: '#d8587a', accent: '#f4e4d0', hair: '#4a2a1a', pants: '#2a2f44', sleeve: '#d8587a', cuff: '#d8587a' });
  const D = mk({ bodyW: 1.25, legExt: .25, headS: 1.04, scale: 1.0, cloth: 'plaid', suit: '#8a2f2f', shirt: '#8a2f2f', accent: '#2a2a30', hair: '#6a6a6a', mustache: true, glasses: true, pants: '#3a3a3a', sleeve: '#8a2f2f', cuff: '#8a2f2f' });
  const O = mk({ bodyW: 1.02, legExt: .45, headS: 1.0, scale: .98, cloth: 'sweater', suit: '#5a8a9a', shirt: '#5a8a9a', accent: '#f4e4b0', hair: '#b08a5a', pants: '#3a3550', sleeve: '#5a8a9a', cuff: '#5a8a9a' });
  const B = mk({ bodyW: .95, legExt: .5, headS: 1.05, scale: .62, cloth: 'plaid', suit: '#3a8a4a', shirt: '#3a8a4a', accent: '#f4d040', hair: '#8a5a2a', hatType: 'beanie', hatColor: '#f4d040', pants: '#2c3e66', sleeve: '#3a8a4a', cuff: '#3a8a4a' });
  return { M, G, D, O, B };
})();
window.__gk = GKC; for (const n of ['M', 'G', 'D', 'O', 'B']) GKC[n].userData._hold = 'null';

const GL = {};

window.renderGeeked = (t) => {
  const CH = GKC, NM = ['M', 'G', 'D', 'O', 'B'], S0 = Math.sin, ez = x => x * x * (3 - 2 * x), cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, u) => a + (b - a) * u;
  const pulse = (u, a, b, c2, d) => ez(cl((u - a) / (b - a))) * (1 - ez(cl((u - c2) / (d - c2))));
  const HEAD = { M: 3.1, G: 2.65, D: 2.4, O: 2.6, B: 2.6 };
  const REST = [[-.5, .78, .14], [.5, .78, .14]];
  const DUR = (() => { const d = new URLSearchParams(location.search).get('dur'); const q = d ? d.split(',').map(Number) : null; return q && q.length === 21 ? q : [2.4,2.2,2.4,2.2,2.6,2.2,2.4,2.0,2.4,2.2,2.2,2.4,1.8,2.4,2.4,1.8,2.4,2.2,2.0,2.0,3.0]; })(), TOT = DUR.reduce((a, b) => a + b, 0);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z), jit = (t, a = 1) => a * (S0(t * 17) + .6 * S0(t * 29 + 1)), clap = (c, n, t, on) => { const k = on ? .1 + .12 * Math.abs(S0(t * 9)) : .5; c.arms[n][0] = [-k, 1.25, .7]; c.arms[n][1] = [k, 1.25, .7]; };
  const SH = [
    { sc: 'porch', tg: 'M', d: [4.4, 3.5], h: [-.3, .1], an: [.22, 0], f: [42, 36], tag: 'STORYTIME', cap: "THE TIME I MET MY GIRLFRIEND'S PARENTS GEEKED", cast: { M: [0, -2.6, 0] }, act: (u, c, t) => { c.ex.M = ['shock', 0]; c.arms.M[0] = [-.35 + .03 * jit(t), 1.85, .5]; c.arms.M[1] = [.35 + .03 * jit(t, .8), 1.85, .5]; c.M.rotation.z = .03 * jit(t, .5); } },
    { sc: 'porch', tg: 'MG', d: [6.4, 5.4], h: [-.3, -.1], an: [-.25, .1], f: [44, 40], cap: 'SHE SAID: JUST BE NORMAL', cast: { M: [-1.3, -2.8, .35], G: [1.4, -2.8, -.35] }, act: (u, c, t) => { c.ex.G = ['grit', 0]; c.ex.M = ['grin', 0]; c.arms.G[1] = [.5, 1.55 + .05 * S0(t * 5), .65]; c.arms.M[0] = [-.4 + .03 * jit(t), 1.5, .55]; } },
    { sc: 'porch', tg: 'M', d: [4.0, 3.3], h: [-.2, 0], an: [-.2, .1], f: [40, 36], cap: 'NORMAL. OKAY. I CAN DO NORMAL', cast: { M: [0, -2.6, 0] }, act: (u, c, t) => { c.ex.M = [u < .6 ? 'grin' : 'wink', 0]; c.arms.M[1] = [.6, 1.55 + .04 * jit(t, .6), .7]; c.M.rotation.z = .025 * jit(t, .6); } },
    { sc: 'porch', tg: 'D', d: [5.2, 4.4], h: [-.9, -.6], an: [.3, 0], f: [44, 40], cap: 'HER DAD OPENED THE DOOR', cast: { D: [0, -5.0, 0], M: [-2.6, -1.6, .45] }, act: (u, c, t) => { WEST.porch.g.userData.doorOpen(ez(cl(u / .4)) * .9); c.ex.D = ['grit', 0]; c.arms.D[0] = [-.5, .85, .2]; c.arms.D[1] = [.5, .85, .2]; c.ex.M = ['scared', 0]; } },
    { sc: 'living', tg: 'MD', dy: -.8, d: [9.4, 8.2], h: [.3, .2], an: [.1, -.1], f: [40, 36], cap: 'I SHOOK HIS HAND FOR 14 SECONDS', cast: { M: [-.78, -3.0, 1.25], D: [.78, -3.0, -1.25] }, act: (u, c, t) => { c.shake('M', 1, 'D', 1, V3(0, 1.45, -3.0), { s0: .05, s1: .25, e0: .88, e1: .99, n: 9, amp: .06, off: .035 }, u); c.ex.M = ['grin', 0]; c.ex.D = [u < .5 ? 'bored' : 'worry', 0]; } },
    { sc: 'living', tg: 'OMG', d: [9, 8], h: [-.2, -.1], an: [.2, -.1], f: [46, 44], cap: 'HER MOM SAID: WELCOME', cast: { O: [-3.0, -3.2, .3], M: [0, -3.0, 0], G: [2.9, -3.2, -.3] }, act: (u, c, t) => { c.ex.O = ['happy', 0]; c.ex.M = ['grin', 0]; c.ex.G = ['smug', 0]; c.arms.O[0] = [-.8, 1.3 + .04 * S0(t * 4), .65]; c.arms.O[1] = [.8, 1.3 + .04 * S0(t * 4 + 1), .65]; c.arms.M[0] = [-.1, 1.0, .7]; c.arms.M[1] = [.1, 1.0, .7]; } },
    { sc: 'living', tg: 'M', d: [4.4, 3.7], h: [-.2, 0], an: [.15, -.15], f: [42, 36], cap: "I SAID: THANK YOU FOR HAVING ME IN YOUR HOUSE", cast: { M: [0, -3.0, 0] }, act: (u, c, t) => { const b = pulse(u, .1, .3, .6, .85); c.M.rotation.x = .28 * b; c.ex.M = ['grin', 0]; c.arms.M[0] = [-.1, 1.05, .7]; c.arms.M[1] = [.1, 1.05, .7]; } },
    { sc: 'living', tg: 'MOD', d: [9, 8], h: [-.2, -.1], an: [-.2, .1], f: [46, 44], cap: 'I SAID IT THREE TIMES', cast: { O: [-3.0, -3.4, .3], M: [0, -3.0, 0], D: [3.0, -3.4, -.3] }, act: (u, c, t) => { const b = Math.max(0, S0(u * Math.PI * 6 - 1.0)); c.M.rotation.x = .3 * b; c.ex.M = ['grin', 0]; c.ex.O = ['worry', 0]; c.ex.D = ['think', 0]; c.arms.M[0] = [-.1, 1.05, .7]; c.arms.M[1] = [.1, 1.05, .7]; } },
    { sc: 'dining', tg: 'all', d: [28, 25], h: [0.15, 0.45], an: [.3, -.12], f: [50, 48], cap: 'DINNER WAS SERVED', cast: { B: [-5.4, -3.6, .25], O: [-.7, -4.3, 0], M: [1.6, -4.3, 0], G: [3.6, -4.3, 0], D: [5.8, -4.3, 0] }, act: (u, c, t) => { c.ex.M = ['grin', 0]; c.ex.D = ['bored', 0]; c.ex.O = ['happy', 0]; c.ex.B = ['grin', 0]; c.ex.G = ['smug', 0]; } },
    { sc: 'dining', tg: 'M', d: [4.6, 3.8], h: [-0.45, -0.25], an: [.5, .3], f: [42, 36], cap: 'THE FOOD LOOKED AT ME', cast: { M: [1.4, -4.3, 0] }, act: (u, c, t) => { c.ex.M = [u < .5 ? 'worry' : 'scared', 0]; c.arms.M[0] = [-.4, 1.1, .5]; c.arms.M[1] = [.4, 1.1, .5]; c.M.rotation.z = .02 * jit(t, .6); } },
    { sc: 'dining', tg: 'MD', d: [9.6, 8.4], h: [0.15, 0.35], an: [-.1, .05], f: [42, 38], cap: 'HER DAD ASKED WHAT I DO', cast: { M: [1.4, -4.3, .15], D: [4.4, -4.3, -.2] }, act: (u, c, t) => { c.ex.D = ['think', 0]; c.ex.M = ['grin', 0]; c.arms.D[1] = [.4, 1.5 + .05 * S0(t * 4), .7]; } },
    { sc: 'dining', tg: 'M', d: [4.2, 3.4], h: [0.15, 0.35], an: [-.2, .1], f: [40, 36], cap: "I SAID: I'M IN... CLOUDS", cast: { M: [1.4, -4.3, 0] }, act: (u, c, t) => { const w = pulse(u, .2, .4, .9, 1); c.ex.M = ['smug', 0]; c.arms.M[0] = [-.85 + .2 * S0(t * 5), 1.8 + .12 * S0(t * 4), .3]; c.arms.M[1] = [.85 + .2 * S0(t * 5 + 2), 1.8 + .12 * S0(t * 4 + 1), .3]; } },
    { sc: 'dining', tg: 'D', d: [4.6, 3.8], h: [0.25, 0.45], an: [.25, 0], f: [42, 36], cap: 'HE SAID: CLOUDS?', cast: { D: [5.0, -4.3, 0] }, act: (u, c, t) => { c.ex.D = [u < .5 ? 'think' : 'shock', 0]; c.arms.D[1] = [.3, 1.45, .7]; c.arms.D[0] = [-.5, .85, .2]; } },
    { sc: 'dining', tg: 'M', d: [4.6, 3.8], h: [0.25, 0.45], an: [-.25, 0], f: [42, 36], cap: "I SAID: YES. IT'S A BIG INDUSTRY", cast: { M: [1.4, -4.3, 0] }, act: (u, c, t) => { c.ex.M = ['smugSide', 0]; c.arms.M[0] = [-.9, 1.2 + .04 * S0(t * 4), .6]; c.arms.M[1] = [.9, 1.2 + .04 * S0(t * 4 + 1), .6]; } },
    { sc: 'dining', tg: 'B', d: [4.4, 3.2], h: [0.35, 0.45], an: [.2, 0], f: [42, 34], cap: 'HER LITTLE BROTHER LAUGHED SO HARD HE CHOKED', cast: { B: [-5.2, -2.6, .2] }, act: (u, c, t) => { c.ex.B = [u < .45 ? 'laugh' : 'shock', Math.abs(S0(t * 9)) * .7]; if (u > .45) { c.arms.B[0] = [-.15, 1.7, .55]; c.arms.B[1] = [.15, 1.7, .55]; c.B.rotation.z = .08 * S0(t * 24); } else { c.arms.B[0] = [-.5, .9, .3]; c.arms.B[1] = [.5, .9, .3]; c.B.rotation.z = .05 * S0(t * 10); } } },
    { sc: 'dining', tg: 'MB', d: [9, 7.5], h: [0.55, 0.45], an: [.2, .0], f: [44, 40], cap: 'I SAVED HIM. EVERYONE CLAPPED', cast: { B: [1.2, .9, 0], M: [1.2, .2, 0], O: [-1.6, -4.3, .2], G: [3.8, -4.3, -.2], D: [6.0, -4.3, -.3] }, act: (u, c, t) => { const th = u < .5 ? Math.abs(S0(u * 24)) : 0; c.arms.M[0] = [-.2, 1.2 - .08 * th, .6]; c.arms.M[1] = [.2, 1.2 - .08 * th, .6]; c.ex.M = ['grit', 0]; c.ex.B = [u < .5 ? 'shock' : 'happy', 0]; c.arms.B[0] = [-.12, 1.7, .55]; c.arms.B[1] = [.12, 1.7, .55]; const on = u > .5; for (const n of ['O', 'G', 'D']) { clap(c, n, t + n.length, on); c.ex[n] = [on ? 'happy' : 'shock', 0]; } } },
    { sc: 'dining', tg: 'M', d: [5.6, 4.8], h: [0.15, 0.35], an: [.1, -.1], f: [40, 34], cap: 'NOW I WAS A HERO. I WAS EMOTIONAL', cast: { M: [1.4, -4.3, 0] }, act: (u, c, t) => { c.ex.M = [u < .4 ? 'awe' : 'sad', 0]; c.arms.M[1] = [.15, 1.25, .55]; c.arms.M[0] = [-.55, .8, .2]; c.M.rotation.x = .08 * u; } },
    { sc: 'dining', tg: 'MG', d: [6.4, 5.2], h: [0.25, 0.35], an: [-.15, .1], f: [42, 38], cap: 'I CRIED A LITTLE AT THE TABLE', cast: { M: [1.4, -4.3, .2], G: [3.6, -4.3, -.2] }, act: (u, c, t) => { c.ex.M = ['sad', 0]; c.M.rotation.x = .2 + .03 * S0(t * 7); c.arms.M[0] = [-.1, 1.55, .5]; c.ex.G = ['worry', 0]; c.arms.G[0] = [-.45, 1.5 + .05 * S0(t * 5), .75]; } },
    { sc: 'dining', tg: 'O', d: [4.6, 3.8], h: [0.25, 0.45], an: [.25, 0], f: [42, 36], cap: "HER MOM SAID: HE'S SO SENSITIVE", cast: { O: [-.7, -4.3, 0] }, act: (u, c, t) => { c.ex.O = ['happy', 0]; c.arms.O[0] = [-.1, 1.35, .7]; c.arms.O[1] = [.1, 1.35, .7]; } },
    { sc: 'dining', tg: 'D', d: [4.6, 3.8], h: [0.25, 0.45], an: [-.2, 0], f: [42, 36], cap: "HER DAD SAID: I LIKE HIM", cast: { D: [5.0, -4.3, 0] }, act: (u, c, t) => { c.ex.D = ['grin', 0]; c.arms.D[1] = [.6, 1.55 + .03 * S0(t * 4), .7]; c.arms.D[0] = [-.5, .85, .2]; } },
    { sc: 'living', tg: 'MG', d: [9.0, 7.4], h: [-.2, -.1], an: [.0, .0], f: [46, 42], cap: "WE'RE ENGAGED NOW. NEVER TELL THEM.", cast: { M: [-1.2, -3.0, .25], G: [1.3, -3.0, -.25] }, act: (u, c, t) => { c.ex.M = ['wink', 0]; c.arms.M[1] = [.15, 1.75, .65]; c.ex.G = ['happy', 0]; c.arms.G[0] = [-.45, 1.5, .75]; c.arms.G[1] = [.5, .9, .3]; } }];
  { let acc = 0; SH.forEach((s, q) => { s.t = acc; acc += DUR[q]; }); window.__gkCuts = SH.map(s => s.t); window.__gkTot = TOT; }

  let i = SH.length - 1; while (SH[i].t > t) i--; const sh = SH[i], dur = (SH[i + 1] ? SH[i + 1].t : TOT) - sh.t, u = cl((t - sh.t) / dur), e = ez(u), sn = (f, ph = 0) => S0(t * 6.283 * f + ph);
  const sc = sh.sc, k = SCN_IDX[sc], shot = showShots[k], gS = shot.g;
  window.__noAvoid = !!new URLSearchParams(location.search).get('noavoid');
  window.__oldGait = !!new URLSearchParams(location.search).get('oldgait');
  const CO = new URLSearchParams(location.search).get('chars'); if (window.__hid) window.__hid.forEach(q => q.visible = true); window.__hid = [];
  if (!sk.charbg) sk.charbg = skyTex('#a4acb5', '#a4acb5', '#a4acb5'); shot._bg0 ??= shot.bg; shot._look0 ??= shot.look; shot.bg = CO ? 'charbg' : shot._bg0; shot.look = CO ? 'hall' : shot._look0;
  if (!GL.floor) { GL.floor = new THREE.Mesh(new THREE.CircleGeometry(40, 48), new THREE.MeshBasicMaterial({ color: '#8d959e' })); GL.floor.rotation.x = -Math.PI / 2; GL.floor.position.y = -.005; }
  GL.floor.visible = !!CO; gS.add(GL.floor);
  const ctx = { ex: {}, arms: {}, gait: {} }; for (const n of NM) { ctx.ex[n] = ['bored', 0]; ctx.arms[n] = [REST[0].slice(), REST[1].slice()]; ctx[n] = CH[n]; }
  // ---- v23 interactions: world-space hand targets + deterministic prop transfer (no teleport / no duplicate / no float) ----
  ctx.reach = []; ctx.propJobs = [];
  ctx.reachHand = (n, h, P, w, hp) => { if (w > .001) ctx.reach.push({ n, h, P, w, hp }); };
  const _ws = new THREE.Vector3(), _q = new THREE.Quaternion();
  const putWorld = (obj, parent, pos, quat, wsFix) => { parent.updateWorldMatrix(true, false); if (obj.parent !== parent) parent.add(obj); const m = new THREE.Matrix4().compose(pos, quat, wsFix); const l = parent.matrixWorld.clone().invert().multiply(m); l.decompose(obj.position, obj.quaternion, obj.scale); };
  const gripWorld = (obj, parent) => { parent.updateWorldMatrix(true, false); const m = parent.matrixWorld.clone().multiply(new THREE.Matrix4().compose(obj.userData.grip.p, obj.userData.grip.q, obj.userData.grip.s)), p = new THREE.Vector3(), q = new THREE.Quaternion(); m.decompose(p, q, new THREE.Vector3()); return [p, q]; };
  // hand-to-hand object transfer. g/gh = giver + hand, r/rh = receiver + hand, M = world meeting point, T = timeline (in shot-u)
  ctx.handoff = (g, gh, r, rh, M, T, u, hpG, hpR) => {
    const e = CH[r].position.clone().sub(CH[g].position).setY(0).normalize(), off = T.off || .12, G = M.clone().addScaledVector(e, -off), R = M.clone().addScaledVector(e, off);
    const env = (a, b, c2, d) => ez(cl((u - a) / (b - a))) * (1 - ez(cl((u - c2) / (d - c2))));
    const wG = env(T.g0, T.g1, T.gr0, T.gr1), wR = env(T.r0, T.r1, T.rr0, T.rr1);
    ctx.reachHand(g, gh, G, wG, hpG || [.7, .4, .6]); ctx.reachHand(r, rh, R, wR, hpR || [.7, .4, .6]);
    ctx.propJobs.push(() => { const pg = CH[g].userData.propG[gh], pr_ = CH[r].userData.propG[rh], obj = pg.children[0] || pr_.children[0]; if (!obj) return; if (!obj.userData.grip) obj.userData.grip = { p: obj.position.clone(), q: obj.quaternion.clone(), s: obj.scale.clone() };
      CH[g].userData.syncProp(gh); CH[r].userData.syncProp(rh); CH[g].updateMatrixWorld(true); CH[r].updateMatrixWorld(true);
      const after = u >= T.x, par = after ? pr_ : pg, gw = gripWorld(obj, par); par.updateWorldMatrix(true, false); if (!ctx._wsFix) { pg.updateWorldMatrix(true, false); const sg = new THREE.Vector3(); pg.matrixWorld.decompose(new THREE.Vector3(), new THREE.Quaternion(), sg); ctx._wsFix = sg.multiply(obj.userData.grip.s); } const wsFix = ctx._wsFix; // one world size for the whole exchange
      const X = e.clone(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3().crossVectors(X, Y), hq = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
      // hold pose: prop centred on the meeting point between both hands, long axis along the hand-to-hand line
      const mid = G.clone().add(R).multiplyScalar(.5).setY(M.y); const sIn = ez(cl((u - T.h0) / (T.h1 - T.h0))), sOut = after ? ez(cl((u - T.x) / (T.x2 - T.x))) : 0;
      let pos, quat; if (!after) { pos = gw[0].clone().lerp(mid, sIn); quat = gw[1].clone().slerp(hq, sIn); } else { pos = mid.clone().lerp(gw[0], sOut); quat = hq.clone().slerp(gw[1], sOut); }
      putWorld(obj, par, pos, quat, wsFix); }); };
  // handshake: both hands to one shared world point (pumps together), separation = hand diameter so palms visibly touch
  ctx.propScale = (n, h, ws) => { const o = CH[n].userData.propG[h].children[0]; if (o) o.scale.setScalar(ws / (CH[n].scale.y || 1)); }; // keep an object's world size equal across a cut
  ctx.shake = (a, ah, b, bh, M, T, u, hp) => {
    const e = CH[b].position.clone().sub(CH[a].position).setY(0).normalize(), off = T.off || .06;
    const env = ez(cl((u - T.s0) / (T.s1 - T.s0))) * (1 - ez(cl((u - T.e0) / (T.e1 - T.e0)))), pump = u > T.s1 && u < T.e0 ? Math.sin((u - T.s1) / (T.e0 - T.s1) * Math.PI * 2 * (T.n || 3)) * (T.amp || .05) * Math.min(1, (u - T.s1) / .06, (T.e0 - u) / .06) : 0;
    const P0 = M.clone(); P0.y += pump; ctx.reachHand(a, ah, P0.clone().addScaledVector(e, -off), env, hp || [.55, .35, 0]); ctx.reachHand(b, bh, P0.clone().addScaledVector(e, off), env, hp || [.55, .35, 0]); };
  const fy = 0;
  if (!GL.shd) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), gr = x.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(0,0,0,.75)'); gr.addColorStop(.6, 'rgba(0,0,0,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); const tx = new THREE.CanvasTexture(cv); GL.shd = {}; for (const n of NM) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.rotation.x = -Math.PI / 2; m.renderOrder = 2; GL.shd[n] = m; } }
  for (const n of NM) { const c = CH[n], sp = sh.cast[n]; if (sp) { gS.add(c); c.visible = true; c.position.set(sp[0], 0, sp[1]); c.rotation.set(0, sp[2] + .03 * sn(.3, n.length), 0); gS.add(GL.shd[n]); GL.shd[n].visible = true; GL.shd[n].position.set(sp[0], .012, sp[1]); const z = n === 'B' ? 1.0 : n === 'D' ? 1.7 : 1.5; GL.shd[n].scale.set(z, z, 1); } else if (ctx.walkers && ctx.walkers.has(n)) { } else { c.visible = false; GL.shd[n].visible = false; } }
  const walkSet = new Set();
  ctx.walk = (n, ph, x, z, spd, run = false, faceX = 0) => { const c = CH[n]; walkSet.add(n); gS.add(c); c.visible = true; gS.add(GL.shd[n]); GL.shd[n].visible = true; GL.shd[n].position.set(x, .012, z); GL.shd[n].scale.set(1.5, 1.5, 1); c.position.set(x, 0, z); const U = c.userData, dist = ((faceX < 0 ? -x : x) + ph * .37) / (c.scale.y || 1); c.rotation.set(0, faceX ? (faceX > 0 ? 1.45 : -1.45) : 0, 0);
    if (!window.__oldGait && U.gait && U.gait(dist, { run, k: faceX ? 1 / Math.tan(faceX > 0 ? 1.45 : -1.45) : 0 })) { const A = U.gaitArms; ctx.arms[n][0] = A[0].slice(); ctx.arms[n][1] = A[1].slice(); }
    else { const g = t * spd * 3.3 + ph, amp = run ? .8 : .55; c.rotation.z = .05 * S0(g); c.position.y += .015 * Math.abs(S0(g)); for (const L of (U.legs || [])) { const sw = amp * S0(g + (L.s > 0 ? 0 : Math.PI)), lift = .1 * Math.max(0, Math.cos(g + (L.s > 0 ? 0 : Math.PI))), ext = L.ext || 0, hipY = .47 + ext, Ll = .43 + ext; L.l.rotation.x = -sw; L.l.position.set(L.b.l.x, hipY - Math.cos(sw) * (.23 + ext / 2) + lift * .6, Math.sin(sw) * (.23 + ext / 2)); L.cuff.position.set(L.b.cuff.x, hipY - Math.cos(sw) * Ll * .96 + lift, Math.sin(sw) * Ll * .96); L.f.position.set(L.b.f.x, L.b.f.y + lift, L.b.f.z + Math.sin(sw) * Ll); L.sole.position.set(L.b.sole.x, lift, L.b.sole.z + Math.sin(sw) * Ll); } ctx.arms[n][0] = [-.5, 1.0 + .25 * S0(g), .25 + .3 * S0(g)]; ctx.arms[n][1] = [.5, 1.0 + .25 * S0(g + 3.14), .25 + .3 * S0(g + 3.14)]; }
    ctx.gait[n] = true; };
  // held props
  for (const n of NM) { const w = (sh.hold || {})[n], key = JSON.stringify(w || null); if (CH[n].userData._hold !== key) { CH[n].userData.hold(0, null); CH[n].userData.hold(1, null); if (w) CH[n].userData.hold(w[0], w[1]); CH[n].userData._hold = key; } }
  WEST.porch.g.userData.doorOpen(0); { const ck = WEST.dining.g.userData.chicken; if (ck) { ck.rotation.y = .12 * S0(t * 2.1); ck.position.y = 1.22 + .04 * Math.abs(S0(t * 3.3)); } }
  sh.act(u, ctx, t);
  for (const n of NM) if (!ctx.gait[n]) { const U = CH[n].userData; if (U.legsRest) U.legsRest(); else for (const L of (U.legs || [])) { L.l.rotation.x = 0; L.l.position.set(L.b.l.x, L.b.l.y, L.b.l.z); L.cuff.position.copy(L.b.cuff); L.f.position.copy(L.b.f); L.sole.position.copy(L.b.sole); } }
  // ===== v19 "alive" layer: gestures for idle hands, independent head/neck, torso counter-motion, weight shift, blinks, emotion body language =====
  { const sm2 = x => x * x * (3 - 2 * x), back = x => { const c1 = 1.2, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
    const POSE = { rest: REST, explain: [[-.6, 1.0, .5], [.6, 1.1, .62]], emph: [[-.5, .8, .2], [.58, 1.38, .72]], emph2: [[-.58, 1.3, .66], [.5, .82, .2]], shrug: [[-.82, 1.12, .25], [.82, 1.12, .25]], hips: [[-.66, .86, -.04], [.66, .86, -.04]], chin: [[-.5, .8, .2], [.16, 1.56, .5]], cross: [[.3, .98, .52], [-.3, .92, .56]], clasp: [[-.16, .98, .56], [.16, .98, .56]], scratch: [[-.5, .8, .2], [.32, 2.05, .3]], open: [[-.78, .98, .42], [.78, .98, .42]], tuck: [[-.4, .9, .35], [.4, .9, .35]] };
    const SPK = ['explain', 'emph', 'open', 'emph2', 'shrug', 'explain', 'hips', 'emph'], LIS = ['rest', 'clasp', 'rest', 'chin', 'rest', 'cross', 'rest', 'tuck', 'rest', 'hips', 'rest', 'scratch'];
    const EMO = { laugh: { lean: -.16, hp: -.16, bob: .05, f: 14 }, grin: { lean: -.05, hp: -.06, bob: .015, f: 7 }, happy: { lean: -.03, hp: -.05, bob: .01, f: 5 }, scared: { lean: -.2, hp: -.14, shake: .02, f: 32 }, shock: { lean: -.22, hp: -.16, shake: .006, f: 38 }, awe: { lean: -.1, hp: -.2 }, sad: { lean: .16, hp: .3, hz: .06 }, worry: { lean: .07, hp: .1, hz: .07 }, angry: { lean: .12, hp: .06, shake: .007, f: 30 }, grit: { lean: .14, hp: .05, shake: .005, f: 30 }, smug: { lean: -.06, hp: -.1, hz: -.1 }, smugSide: { lean: -.05, hp: -.08, hz: .12 }, think: { lean: .04, hp: .12, hz: .08 }, wink: { hz: .1, hp: -.06 }, squintWink: { hz: .1, hp: -.06 } };
    const hsh = n => { let h = 0; for (const ch of n) h = (h * 31 + ch.charCodeAt(0)) % 997; return h / 997; };
    const focus = ['M', 'G', 'D', 'O', 'B'].includes(sh.tg) ? sh.tg : null;
    for (const n of NM) { const c = CH[n]; if (!c.visible) continue; const U = c.userData, ph = hsh(n) * 40, tt = t + ph, walking = !!ctx.gait[n], seatless = true, speaker = focus ? n === focus : n === 'M', E0 = ctx.ex[n][0], emoT = EMO[E0] || {};
      const ES = (U._emo ??= { t: -9, v: {} }); { const dtm = t - ES.t, kk = dtm > 0 && dtm < .12 ? 1 - Math.exp(-dtm * 7) : 1; for (const kq of ['lean', 'hp', 'hz', 'bob', 'shake', 'f']) ES.v[kq] = (ES.v[kq] ?? 0) + ((emoT[kq] || 0) - (ES.v[kq] ?? 0)) * kk; ES.t = t; } const emo = ES.v;
      // 1) hand gestures for hands the shot script left at rest (never touches hands that hold props or were animated by the shot)
      if (!walking) { const per = speaker ? 1.5 : 2.9, lib = speaker ? SPK : LIS, ti = (tt + ph) / per, i0 = Math.floor(ti), fr = ti - i0, pa = POSE[lib[((i0 - 1) % lib.length + lib.length) % lib.length]], pb = POSE[lib[((i0) % lib.length + lib.length) % lib.length]], k = fr < .3 ? back(fr / .3) : 1, amt = cl((speaker ? 1 : .8) * (1 - .0 * fr));
        for (const h of [0, 1]) { const a = ctx.arms[n][h]; const touched = a[0] !== REST[h][0] || a[1] !== REST[h][1] || a[2] !== REST[h][2]; const hold = (sh.hold || {})[n]; if (touched || (hold && hold[0] === h)) continue; const lo = pa[h], hi = pb[h]; for (let q = 0; q < 3; q++) a[q] = lo[q] + (hi[q] - lo[q]) * k; a[1] += .03 * S0(tt * 5.3 + h) * (speaker ? 1 : .3); a[2] += .03 * S0(tt * 4.1 + h * 2) * (speaker ? 1 : .3); } }
      // 2) body: breathing, weight shift, emotion language
      const tq = U.torso, sw = S0(tt * .55) * .5 + S0(tt * .23 + 1) * .5, bf = (emo.f || 0), bob = (emo.bob || 0) * Math.abs(S0(tt * (bf || 6))), lean = (emo.lean || 0) + .015 * S0(tt * 1.3);
      if (tq) { tq.rotation.x = walking ? (U.gaitLean || 0) : lean; tq.rotation.z = walking ? (U.gaitRoll || 0) : .025 * sw + (emo.hz || 0) * .3; tq.rotation.y = walking ? (U.gaitTwist || 0) : tq.rotation.y; tq.position.x = walking ? (U.gaitShift || 0) : .03 * sw; tq.position.y = (U.legs && U.legs[0] && U.legs[0].ext ? U.legs[0].ext : 0) + (walking ? (U.hipDrop || 0) : bob) + (emo.shake ? emo.shake * S0(tt * bf) : 0); tq.scale.set(1 - .006 * S0(tt * 2.1), 1 + .012 * S0(tt * 2.1), 1 - .006 * S0(tt * 2.1)); if (!walking) { c.rotation.z += .012 * sw; c.rotation.y += .04 * S0(tt * .4); } }
      // 3) head/neck: independent of torso; torso follows the head a beat later; loose parts (hat, hair) trail
      let hyaw = 0; if (focus && n !== focus) { const f = CH[focus], dx = f.position.x - c.position.x, dz = f.position.z - c.position.z, ang = Math.atan2(dx, dz) - c.rotation.y; hyaw = Math.max(-.75, Math.min(.75, Math.atan2(Math.sin(ang), Math.cos(ang)))) * .8; }
      const nodT = !speaker ? Math.max(0, S0(tt * 1.15 + 1.3) - .86) * 7 : 0, talkEnv = speaker ? Math.max(0, S0(tt * 3.3) * S0(tt * 1.1 + 2)) : 0;
      const hd = tm => { const pitch = (emo.hp || 0) + .07 * S0(tm * .9 + ph) + nodT * .16 * S0(tm * 9) + talkEnv * .07 * S0(tm * 6.5), yaw = hyaw * sm2(cl(u * 3)) + .09 * S0(tm * .5 + ph * 2) + (E0 === 'wink' ? 0 : 0), roll = (emo.hz || 0) + .035 * S0(tm * .7 + ph); return [pitch, yaw, roll]; };
      const H0 = hd(tt), H1 = hd(tt - .08); if (U.headPose) U.headPose(H0[0], H0[1], H0[2], H1[0] * 1.2, H1[1] * 1.1, H1[2] * 1.3);
      if (tq && !walking) tq.rotation.y = hd(tt - .22)[1] * .3;
    }
  }
  for (const r of ctx.reach) { const c = CH[r.n]; c.updateMatrixWorld(true); const lp = c.userData.armG[r.h].parent.worldToLocal(r.P.clone()), a = ctx.arms[r.n][r.h]; ctx.arms[r.n][r.h] = [mix(a[0], lp.x, r.w), mix(a[1], lp.y, r.w), mix(a[2], lp.z, r.w), a[3], a[4], r.hp || a[5]]; if (r.w > .5) ctx.arms[r.n][r.h]._lk = 1; }
  for (const [ni, n] of NM.entries()) { const c = CH[n]; c.userData.set(ctx.ex[n][0], t + ni * 1.37, ctx.ex[n][1] || 0); const a = ctx.arms[n]; if (!a[0]._lk) a[0][1] += .02 * sn(.6, 1); if (!a[1]._lk) a[1][1] += .02 * sn(.7, 2); c.userData.arm(0, ...a[0]); c.userData.arm(1, ...a[1]); }
  for (const n of NM) CH[n].updateMatrixWorld(true); for (const j of ctx.propJobs) j();
  SCN_ANIM[sc] && SCN_ANIM[sc](t);
  const ids = sh.tg === 'all' ? NM.filter(n => CH[n].visible) : sh.tg.split('');
  const HP = n => { const c = CH[n]; return [c.position.x, c.position.y + HEAD[n] * (c.scale.y || 1) - .15, c.position.z]; };
  let cx = 0, cy = 0, cz = 0; ids.forEach(n => { const q = HP(n); cx += q[0]; cy += q[1]; cz += q[2]; }); cx /= ids.length; cy /= ids.length; cz /= ids.length; if (sh.tg === 'all') cy -= .4;
  if (sh.tg2) { const q = HP(sh.tg2[0]), w = ez(cl((u - sh.tg2[1]) / (sh.tg2[2] - sh.tg2[1]))); cx = mix(cx, q[0], w); cy = mix(cy, q[1], w); cz = mix(cz, q[2], w); }
  const dm = sh.tg === 'all' ? 1 : ids.length === 1 ? 1.32 : 1.15, d = dm * mix(sh.d[0], sh.d[1], e), hh = mix(sh.h[0], sh.h[1], e), an = mix(sh.an[0], sh.an[1], e); let fov = mix(sh.f[0], sh.f[1], e);
  let P = [cx + S0(an) * d, cy + hh, cz + Math.cos(an) * d], Lk = [cx, cy, cz];
  if (sh.ots) { const o = HP(sh.ots), vx = cx - o[0], vz = cz - o[2], vl = Math.hypot(vx, vz) || 1, nx = vx / vl, nz = vz / vl; P = [o[0] - nx * 1.5 - nz * 1.5, o[1] + .5, o[2] - nz * 1.5 + nx * 1.5]; }
  if (sh.dy) { cy += sh.dy; Lk[1] = cy; P[1] = cy + hh; }
  if (sh.camf) { const r = sh.camf(u, ctx, t); P = r.p.slice(); Lk = r.l.slice(); fov = r.f; }
  if (sh.kick != null && u > sh.kick) { const a = .06 * Math.exp(-(u - sh.kick) * 14); P[0] += a * S0(t * 61); P[1] += a * S0(t * 53 + 1); }
  if (sh.shake) { const a = sh.shake; P[0] += a * (S0(t * 23.1) + .6 * S0(t * 41.7)); P[1] += a * (S0(t * 19.3 + 1) + .6 * S0(t * 37.1)); Lk[0] += a * .7 * S0(t * 17.7 + 2); Lk[1] += a * .7 * S0(t * 21.9 + 3); }
  if (CO) { gS.children.forEach(ch => { if (ch.isLight || ch.isCamera || ch === GL.floor || Object.values(CH).includes(ch) || Object.values(GL.shd).includes(ch)) return; if (ch.visible) { ch.visible = false; window.__hid.push(ch); } });
    const vs = NM.filter(n => CH[n].visible); let x0 = 1e9, x1 = -1e9, z0 = 0, top = 0; vs.forEach(n => { const c = CH[n], sc2 = c.scale.y || 1; x0 = Math.min(x0, c.position.x - 1.0); x1 = Math.max(x1, c.position.x + 1.0); z0 += c.position.z / vs.length; top = Math.max(top, c.position.y + (HEAD[n] + 1.05) * sc2); });
    const fv = 34, tn = Math.tan(fv * Math.PI / 360), asp = W / H, wd = x1 - x0, dd = 1.16 * Math.max((top + .2) / 2 / tn, wd / 2 / (tn * asp)), cxm = (x0 + x1) / 2; P = [cxm + Math.sin(.28) * dd, (top + .2) / 2 - .1, z0 + Math.cos(.28) * dd]; Lk = [cxm, (top + .2) / 2 - .1, z0]; fov = fv; }
  { const dc = new URLSearchParams(location.search).get('cam'); if (dc) { const q = dc.split(',').map(Number); P = [q[0], q[1], q[2]]; Lk = [q[3], q[4], q[5]]; fov = q[6] || 40; } } const cam = { p: P, l: Lk, fov }; shot.a = cam; shot.b = cam; const BGO = !!new URLSearchParams(location.search).get('bg'); shot.label = (CO || BGO) ? '' : sh.cap; shot.fgOn = false; shot.sharp = !QP.get('dof'); shot.ap = +QP.get('dof') || shot.ap; shot.tag = (!CO && !BGO && sh.tag) || null; shot.tagA = sh.tag ? 1 - ez(cl((u - .78) / .22)) : 0;
  // ---- v24 background-only preview (?bg=1): every character (leads, extras, held props, shadow discs) hidden; assets untouched ----
  if (new URLSearchParams(location.search).get('bg')) { scene.traverse(o => { if (o.userData && o.userData.arm && o.userData.set && o.userData.hold) o.visible = false; }); for (const n of NM) if (GL.shd[n]) GL.shd[n].visible = false; }
  return window.renderShow(k); };

// ======== v29 THE LAST FRY cast: HIM (H) and HER (S) ========
const FRC = (() => {
  const base = { stick: true, flat: true, outfit: 'plain', skin: '#dedad0', sleeve: '#2a2a30', cuff: '#2a2a30', pants: '#2c3e66', expr: 'grin' };
  const mk = o => makeChar({ ...base, ...o });
  const H = mk({ bodyW: .95, legExt: .7, headS: 1.0, scale: 1.02, cloth: 'coat', suit: '#c8923a', shirt: '#f0e6d0', accent: '#5a3a1a', hair: '#2a1a10', hatType: 'flat', hatColor: '#3a3a44', pants: '#2a3a52', sleeve: '#c8923a', cuff: '#c8923a' });
  const S = mk({ bodyW: .92, legExt: .4, headS: 1.02, scale: .98, cloth: 'sweater', suit: '#8a6ac8', shirt: '#8a6ac8', accent: '#f4e4f0', hair: '#5a2a3a', hatType: 'slouch', hatColor: '#7a2a4a', pants: '#2a2f44', sleeve: '#8a6ac8', cuff: '#8a6ac8' });
  return { H, S };
})();
window.__fr = FRC; for (const n of ['H', 'S']) FRC[n].userData._hold = 'null';

const FL = {};

window.renderFry = (t) => {
  const CH = FRC, NM = ['H', 'S'], S0 = Math.sin, ez = x => x * x * (3 - 2 * x), cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, u) => a + (b - a) * u;
  const pulse = (u, a, b, c2, d) => ez(cl((u - a) / (b - a))) * (1 - ez(cl((u - c2) / (d - c2))));
  const HEAD = { H: 2.9, S: 2.55 };
  const REST = [[-.5, .78, .14], [.5, .78, .14]];
  const DUR = (() => { const d = new URLSearchParams(location.search).get('dur'); const q = d ? d.split(',').map(Number) : null; return q && q.length === 15 ? q : [2.2,2.2,2.6,2.6,2.2,2.0,2.2,2.2,2.2,2.6,2.4,2.0,2.0,2.4,3.2]; })(), TOT = DUR.reduce((a, b) => a + b, 0);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z), jit = (t, a = 1) => a * (S0(t * 17) + .6 * S0(t * 29 + 1));
  const HX = -1.7, SX = 1.7, ZB = -3.9, FRY = V3(0, 1.4, -2.2);
  const SH = [
    { sc: 'patio', tg: 'H', d: [4.6, 3.8], h: [.0, .2], an: [.25, .05], f: [42, 36], tag: 'THE LAST FRY', cap: 'HE SAID: I LOVE YOU', cast: { H: [0, ZB, 0] }, act: (u, c, t) => { c.ex.H = ['happy', 0]; c.arms.H[1] = [.15, 1.35, .6]; c.arms.H[0] = [-.15, 1.35, .6]; } },
    { sc: 'patio', tg: 'S', d: [4.6, 3.8], h: [.0, .2], an: [-.25, -.05], f: [42, 36], cap: 'SHE SAID: I LOVE YOU MORE', cast: { S: [0, ZB, 0] }, act: (u, c, t) => { c.ex.S = ['smug', 0]; c.arms.S[0] = [-.12, 1.4, .65]; c.arms.S[1] = [.12, 1.4, .65]; } },
    { sc: 'patio', tg: 'HS', d: [8.2, 7.0], h: [-2.0, -1.8], an: [.1, -.1], f: [48, 50], cap: 'HE SAID: I LOVE YOU TO THE MOON', cast: { H: [HX, ZB, .2], S: [SX, ZB, -.2] }, act: (u, c, t) => { c.ex.H = ['awe', 0]; c.ex.S = ['smug', 0]; c.arms.H[1] = [.55, 2.3 + .08 * S0(t * 4), .4]; c.arms.S[0] = [-.5, .9, .3]; } },
    { sc: 'patio', tg: 'S', d: [4.4, 3.6], h: [.0, .2], an: [.2, 0], f: [42, 36], cap: 'SHE SAID: I LOVE YOU TO THE MOON AND BACK', cast: { S: [0, ZB, 0] }, act: (u, c, t) => { c.ex.S = ['grin', 0]; const a = u * 6.28; c.arms.S[1] = [.5 + .3 * S0(a), 1.7 + .5 * Math.cos(a), .45]; c.arms.S[0] = [-.5, .9, .3]; } },
    { sc: 'patio', tg: 'H', d: [4.2, 3.4], h: [.0, .2], an: [-.2, 0], f: [40, 34], cap: "HE SAID: I'D TAKE A BULLET FOR YOU", cast: { H: [0, ZB, 0] }, act: (u, c, t) => { c.ex.H = ['grit', 0]; c.arms.H[1] = [.15, 1.3, .6]; c.arms.H[0] = [-.5, .85, .2]; c.H.rotation.x = -.05; } },
    { sc: 'patio', tg: 'S', d: [4.2, 3.4], h: [.0, .2], an: [.2, 0], f: [40, 34], cap: "SHE SAID: I'D TAKE TWO", cast: { S: [0, ZB, 0] }, act: (u, c, t) => { c.ex.S = ['smug', 0]; c.arms.S[1] = [.15, 1.3, .6]; c.arms.S[0] = [-.15, 1.2, .6]; } },
    { sc: 'patio', tg: 'H', d: [4.4, 3.6], h: [.0, .2], an: [-.15, .1], f: [42, 36], cap: "HE SAID: I'D GIVE YOU MY KIDNEY", cast: { H: [0, ZB, 0] }, act: (u, c, t) => { c.ex.H = ['awe', 0]; c.arms.H[0] = [-.5, 1.05, .5]; c.arms.H[1] = [.5, .9, .3]; } },
    { sc: 'patio', tg: 'S', d: [4.4, 3.6], h: [.0, .2], an: [.15, -.1], f: [42, 36], cap: "SHE SAID: I'D GIVE YOU BOTH", cast: { S: [0, ZB, 0] }, act: (u, c, t) => { c.ex.S = ['happy', 0]; c.arms.S[0] = [-.5, 1.1, .5]; c.arms.S[1] = [.5, 1.1, .5]; } },
    { sc: 'patio', tg: 'HS', d: [7.0, 5.4], h: [.2, .1], an: [0, 0], f: [46, 40], kick: .1, cap: 'THEN THEY SAW IT', cast: { H: [HX + .4, ZB, .35], S: [SX - .4, ZB, -.35] }, act: (u, c, t) => { c.ex.H = ['shock', 0]; c.ex.S = ['shock', 0]; c.arms.H[1] = [.5, 1.2, .5]; c.arms.S[0] = [-.5, 1.2, .5]; } },
    { sc: 'patio', tg: 'H', camf: (u, c, t) => { const e = ez(u); return { p: [mix(.6, .1, e), mix(2.4, 1.75, e), mix(3.4, .4, e)], l: [0, mix(2.0, 1.55, e), -2.2], f: mix(44, 30, e) }; }, d: [1, 1], h: [0, 0], an: [0, 0], f: [40, 40], cap: 'ONE LAST FRY', cast: { H: [HX + .4, ZB, .3], S: [SX - .4, ZB, -.3] }, act: (u, c, t) => { c.ex.H = ['worry', 0]; c.ex.S = ['worry', 0]; } },
    { sc: 'patio', tg: 'HS', d: [6.0, 4.6], h: [.1, .1], an: [0, 0], f: [44, 36], shake: .01, cap: 'THEY STARED AT EACH OTHER', cast: { H: [HX + .6, ZB, .4], S: [SX - .6, ZB, -.4] }, act: (u, c, t) => { c.ex.H = ['grit', 0]; c.ex.S = ['grit', 0]; c.H.rotation.z = .02 * jit(t, .4); c.S.rotation.z = .02 * jit(t, .4); } },
    { sc: 'patio', tg: 'H', d: [4.4, 3.6], h: [.0, .2], an: [.2, 0], f: [42, 36], cap: 'HE SAID: GO AHEAD', cast: { H: [0, ZB, 0] }, act: (u, c, t) => { c.ex.H = ['smugSide', 0]; c.arms.H[1] = [.9 + .1 * S0(t * 3), 1.2, .5]; c.arms.H[0] = [-.5, .85, .2]; } },
    { sc: 'patio', tg: 'S', d: [4.4, 3.6], h: [.0, .2], an: [-.2, 0], f: [42, 36], cap: 'SHE SAID: NO. YOU', cast: { S: [0, ZB, 0] }, act: (u, c, t) => { c.ex.S = ['smugSide', 0]; c.arms.S[0] = [-.9 - .1 * S0(t * 3), 1.2, .5]; c.arms.S[1] = [.5, .85, .2]; } },
    { sc: 'patio', tg: 'HS', d: [7.4, 6.0], h: [.1, .1], an: [-.05, .05], f: [44, 40], cap: 'HE ATE IT IMMEDIATELY', cast: { H: [HX + .5, ZB, .35], S: [SX - .5, ZB, -.35] }, act: (u, c, t) => { const w = ez(cl(u / .22)) * (1 - ez(cl((u - .3) / .12))); c.reachHand('H', 1, V3(0, 1.4, -2.2), w, [.55, .4, 0]); const m = ez(cl((u - .32) / .14)); c.arms.H[1] = [mix(.15, .12, m), mix(c.arms.H[1][1], 1.55, m), mix(.6, .6, m)]; c.ex.H = [u < .3 ? 'smug' : 'grin', 0]; c.ex.S = [u < .3 ? 'worry' : 'shock', 0]; c.arms.S[0] = [-.5, 1.4, .55]; } },
    { sc: 'patio', tg: 'HS', d: [8.0, 6.2], h: [.2, .1], an: [0, 0], f: [46, 40], cap: 'WOULD YOU SHARE YOUR LAST FRY? YES OR NO', cast: { H: [HX + .4, ZB, .3], S: [SX - .4, ZB, -.3] }, act: (u, c, t) => { c.ex.H = ['wink', 0]; c.ex.S = ['angry', 0]; c.arms.H[1] = [.15, 1.5 + .04 * S0(t * 8), .6]; c.arms.S[0] = [-.5, .9, .3]; c.arms.S[1] = [.5, .9, .3]; } }];
  { let acc = 0; SH.forEach((s, q) => { s.t = acc; acc += DUR[q]; }); window.__frCuts = SH.map(s => s.t); window.__frTot = TOT; }

  let i = SH.length - 1; while (SH[i].t > t) i--; const sh = SH[i], dur = (SH[i + 1] ? SH[i + 1].t : TOT) - sh.t, u = cl((t - sh.t) / dur), e = ez(u), sn = (f, ph = 0) => S0(t * 6.283 * f + ph);
  const sc = sh.sc, k = SCN_IDX[sc], shot = showShots[k], gS = shot.g;
  window.__noAvoid = !!new URLSearchParams(location.search).get('noavoid');
  window.__oldGait = !!new URLSearchParams(location.search).get('oldgait');
  const CO = new URLSearchParams(location.search).get('chars'); if (window.__hid) window.__hid.forEach(q => q.visible = true); window.__hid = [];
  if (!sk.charbg) sk.charbg = skyTex('#a4acb5', '#a4acb5', '#a4acb5'); shot._bg0 ??= shot.bg; shot._look0 ??= shot.look; shot.bg = CO ? 'charbg' : shot._bg0; shot.look = CO ? 'hall' : shot._look0;
  if (!FL.floor) { FL.floor = new THREE.Mesh(new THREE.CircleGeometry(40, 48), new THREE.MeshBasicMaterial({ color: '#8d959e' })); FL.floor.rotation.x = -Math.PI / 2; FL.floor.position.y = -.005; }
  FL.floor.visible = !!CO; gS.add(FL.floor);
  const ctx = { ex: {}, arms: {}, gait: {} }; for (const n of NM) { ctx.ex[n] = ['bored', 0]; ctx.arms[n] = [REST[0].slice(), REST[1].slice()]; ctx[n] = CH[n]; }
  // ---- v23 interactions: world-space hand targets + deterministic prop transfer (no teleport / no duplicate / no float) ----
  ctx.reach = []; ctx.propJobs = [];
  ctx.reachHand = (n, h, P, w, hp) => { if (w > .001) ctx.reach.push({ n, h, P, w, hp }); };
  const _ws = new THREE.Vector3(), _q = new THREE.Quaternion();
  const putWorld = (obj, parent, pos, quat, wsFix) => { parent.updateWorldMatrix(true, false); if (obj.parent !== parent) parent.add(obj); const m = new THREE.Matrix4().compose(pos, quat, wsFix); const l = parent.matrixWorld.clone().invert().multiply(m); l.decompose(obj.position, obj.quaternion, obj.scale); };
  const gripWorld = (obj, parent) => { parent.updateWorldMatrix(true, false); const m = parent.matrixWorld.clone().multiply(new THREE.Matrix4().compose(obj.userData.grip.p, obj.userData.grip.q, obj.userData.grip.s)), p = new THREE.Vector3(), q = new THREE.Quaternion(); m.decompose(p, q, new THREE.Vector3()); return [p, q]; };
  // hand-to-hand object transfer. g/gh = giver + hand, r/rh = receiver + hand, M = world meeting point, T = timeline (in shot-u)
  ctx.handoff = (g, gh, r, rh, M, T, u, hpG, hpR) => {
    const e = CH[r].position.clone().sub(CH[g].position).setY(0).normalize(), off = T.off || .12, G = M.clone().addScaledVector(e, -off), R = M.clone().addScaledVector(e, off);
    const env = (a, b, c2, d) => ez(cl((u - a) / (b - a))) * (1 - ez(cl((u - c2) / (d - c2))));
    const wG = env(T.g0, T.g1, T.gr0, T.gr1), wR = env(T.r0, T.r1, T.rr0, T.rr1);
    ctx.reachHand(g, gh, G, wG, hpG || [.7, .4, .6]); ctx.reachHand(r, rh, R, wR, hpR || [.7, .4, .6]);
    ctx.propJobs.push(() => { const pg = CH[g].userData.propG[gh], pr_ = CH[r].userData.propG[rh], obj = pg.children[0] || pr_.children[0]; if (!obj) return; if (!obj.userData.grip) obj.userData.grip = { p: obj.position.clone(), q: obj.quaternion.clone(), s: obj.scale.clone() };
      CH[g].userData.syncProp(gh); CH[r].userData.syncProp(rh); CH[g].updateMatrixWorld(true); CH[r].updateMatrixWorld(true);
      const after = u >= T.x, par = after ? pr_ : pg, gw = gripWorld(obj, par); par.updateWorldMatrix(true, false); if (!ctx._wsFix) { pg.updateWorldMatrix(true, false); const sg = new THREE.Vector3(); pg.matrixWorld.decompose(new THREE.Vector3(), new THREE.Quaternion(), sg); ctx._wsFix = sg.multiply(obj.userData.grip.s); } const wsFix = ctx._wsFix; // one world size for the whole exchange
      const X = e.clone(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3().crossVectors(X, Y), hq = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
      // hold pose: prop centred on the meeting point between both hands, long axis along the hand-to-hand line
      const mid = G.clone().add(R).multiplyScalar(.5).setY(M.y); const sIn = ez(cl((u - T.h0) / (T.h1 - T.h0))), sOut = after ? ez(cl((u - T.x) / (T.x2 - T.x))) : 0;
      let pos, quat; if (!after) { pos = gw[0].clone().lerp(mid, sIn); quat = gw[1].clone().slerp(hq, sIn); } else { pos = mid.clone().lerp(gw[0], sOut); quat = hq.clone().slerp(gw[1], sOut); }
      putWorld(obj, par, pos, quat, wsFix); }); };
  // handshake: both hands to one shared world point (pumps together), separation = hand diameter so palms visibly touch
  ctx.propScale = (n, h, ws) => { const o = CH[n].userData.propG[h].children[0]; if (o) o.scale.setScalar(ws / (CH[n].scale.y || 1)); }; // keep an object's world size equal across a cut
  ctx.shake = (a, ah, b, bh, M, T, u, hp) => {
    const e = CH[b].position.clone().sub(CH[a].position).setY(0).normalize(), off = T.off || .06;
    const env = ez(cl((u - T.s0) / (T.s1 - T.s0))) * (1 - ez(cl((u - T.e0) / (T.e1 - T.e0)))), pump = u > T.s1 && u < T.e0 ? Math.sin((u - T.s1) / (T.e0 - T.s1) * Math.PI * 2 * (T.n || 3)) * (T.amp || .05) * Math.min(1, (u - T.s1) / .06, (T.e0 - u) / .06) : 0;
    const P0 = M.clone(); P0.y += pump; ctx.reachHand(a, ah, P0.clone().addScaledVector(e, -off), env, hp || [.55, .35, 0]); ctx.reachHand(b, bh, P0.clone().addScaledVector(e, off), env, hp || [.55, .35, 0]); };
  const fy = 0;
  if (!FL.shd) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), gr = x.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(0,0,0,.75)'); gr.addColorStop(.6, 'rgba(0,0,0,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); const tx = new THREE.CanvasTexture(cv); FL.shd = {}; for (const n of NM) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.rotation.x = -Math.PI / 2; m.renderOrder = 2; FL.shd[n] = m; } }
  for (const n of NM) { const c = CH[n], sp = sh.cast[n]; if (sp) { gS.add(c); c.visible = true; c.position.set(sp[0], 0, sp[1]); c.rotation.set(0, sp[2] + .03 * sn(.3, n.length), 0); gS.add(FL.shd[n]); FL.shd[n].visible = true; FL.shd[n].position.set(sp[0], .012, sp[1]); const z = 1.5; FL.shd[n].scale.set(z, z, 1); } else if (ctx.walkers && ctx.walkers.has(n)) { } else { c.visible = false; FL.shd[n].visible = false; } }
  const walkSet = new Set();
  ctx.walk = (n, ph, x, z, spd, run = false, faceX = 0) => { const c = CH[n]; walkSet.add(n); gS.add(c); c.visible = true; gS.add(FL.shd[n]); FL.shd[n].visible = true; FL.shd[n].position.set(x, .012, z); FL.shd[n].scale.set(1.5, 1.5, 1); c.position.set(x, 0, z); const U = c.userData, dist = ((faceX < 0 ? -x : x) + ph * .37) / (c.scale.y || 1); c.rotation.set(0, faceX ? (faceX > 0 ? 1.45 : -1.45) : 0, 0);
    if (!window.__oldGait && U.gait && U.gait(dist, { run, k: faceX ? 1 / Math.tan(faceX > 0 ? 1.45 : -1.45) : 0 })) { const A = U.gaitArms; ctx.arms[n][0] = A[0].slice(); ctx.arms[n][1] = A[1].slice(); }
    else { const g = t * spd * 3.3 + ph, amp = run ? .8 : .55; c.rotation.z = .05 * S0(g); c.position.y += .015 * Math.abs(S0(g)); for (const L of (U.legs || [])) { const sw = amp * S0(g + (L.s > 0 ? 0 : Math.PI)), lift = .1 * Math.max(0, Math.cos(g + (L.s > 0 ? 0 : Math.PI))), ext = L.ext || 0, hipY = .47 + ext, Ll = .43 + ext; L.l.rotation.x = -sw; L.l.position.set(L.b.l.x, hipY - Math.cos(sw) * (.23 + ext / 2) + lift * .6, Math.sin(sw) * (.23 + ext / 2)); L.cuff.position.set(L.b.cuff.x, hipY - Math.cos(sw) * Ll * .96 + lift, Math.sin(sw) * Ll * .96); L.f.position.set(L.b.f.x, L.b.f.y + lift, L.b.f.z + Math.sin(sw) * Ll); L.sole.position.set(L.b.sole.x, lift, L.b.sole.z + Math.sin(sw) * Ll); } ctx.arms[n][0] = [-.5, 1.0 + .25 * S0(g), .25 + .3 * S0(g)]; ctx.arms[n][1] = [.5, 1.0 + .25 * S0(g + 3.14), .25 + .3 * S0(g + 3.14)]; }
    ctx.gait[n] = true; };
  // held props
  for (const n of NM) { const w = (sh.hold || {})[n], key = JSON.stringify(w || null); if (CH[n].userData._hold !== key) { CH[n].userData.hold(0, null); CH[n].userData.hold(1, null); if (w) CH[n].userData.hold(w[0], w[1]); CH[n].userData._hold = key; } }
  { const fr = WEST.patio.g.userData.fry; fr.visible = !(i >= 14 || (i === 13 && u > .3)); fr.position.y = 1.33 + .015 * S0(t * 3); }
  sh.act(u, ctx, t);
  for (const n of NM) if (!ctx.gait[n]) { const U = CH[n].userData; if (U.legsRest) U.legsRest(); else for (const L of (U.legs || [])) { L.l.rotation.x = 0; L.l.position.set(L.b.l.x, L.b.l.y, L.b.l.z); L.cuff.position.copy(L.b.cuff); L.f.position.copy(L.b.f); L.sole.position.copy(L.b.sole); } }
  // ===== v19 "alive" layer: gestures for idle hands, independent head/neck, torso counter-motion, weight shift, blinks, emotion body language =====
  { const sm2 = x => x * x * (3 - 2 * x), back = x => { const c1 = 1.2, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
    const POSE = { rest: REST, explain: [[-.6, 1.0, .5], [.6, 1.1, .62]], emph: [[-.5, .8, .2], [.58, 1.38, .72]], emph2: [[-.58, 1.3, .66], [.5, .82, .2]], shrug: [[-.82, 1.12, .25], [.82, 1.12, .25]], hips: [[-.66, .86, -.04], [.66, .86, -.04]], chin: [[-.5, .8, .2], [.16, 1.56, .5]], cross: [[.3, .98, .52], [-.3, .92, .56]], clasp: [[-.16, .98, .56], [.16, .98, .56]], scratch: [[-.5, .8, .2], [.32, 2.05, .3]], open: [[-.78, .98, .42], [.78, .98, .42]], tuck: [[-.4, .9, .35], [.4, .9, .35]] };
    const SPK = ['explain', 'emph', 'open', 'emph2', 'shrug', 'explain', 'hips', 'emph'], LIS = ['rest', 'clasp', 'rest', 'chin', 'rest', 'cross', 'rest', 'tuck', 'rest', 'hips', 'rest', 'scratch'];
    const EMO = { laugh: { lean: -.16, hp: -.16, bob: .05, f: 14 }, grin: { lean: -.05, hp: -.06, bob: .015, f: 7 }, happy: { lean: -.03, hp: -.05, bob: .01, f: 5 }, scared: { lean: -.2, hp: -.14, shake: .02, f: 32 }, shock: { lean: -.22, hp: -.16, shake: .006, f: 38 }, awe: { lean: -.1, hp: -.2 }, sad: { lean: .16, hp: .3, hz: .06 }, worry: { lean: .07, hp: .1, hz: .07 }, angry: { lean: .12, hp: .06, shake: .007, f: 30 }, grit: { lean: .14, hp: .05, shake: .005, f: 30 }, smug: { lean: -.06, hp: -.1, hz: -.1 }, smugSide: { lean: -.05, hp: -.08, hz: .12 }, think: { lean: .04, hp: .12, hz: .08 }, wink: { hz: .1, hp: -.06 }, squintWink: { hz: .1, hp: -.06 } };
    const hsh = n => { let h = 0; for (const ch of n) h = (h * 31 + ch.charCodeAt(0)) % 997; return h / 997; };
    const focus = ['H', 'S'].includes(sh.tg) ? sh.tg : null;
    for (const n of NM) { const c = CH[n]; if (!c.visible) continue; const U = c.userData, ph = hsh(n) * 40, tt = t + ph, walking = !!ctx.gait[n], seatless = true, speaker = focus ? n === focus : n === 'H', E0 = ctx.ex[n][0], emoT = EMO[E0] || {};
      const ES = (U._emo ??= { t: -9, v: {} }); { const dtm = t - ES.t, kk = dtm > 0 && dtm < .12 ? 1 - Math.exp(-dtm * 7) : 1; for (const kq of ['lean', 'hp', 'hz', 'bob', 'shake', 'f']) ES.v[kq] = (ES.v[kq] ?? 0) + ((emoT[kq] || 0) - (ES.v[kq] ?? 0)) * kk; ES.t = t; } const emo = ES.v;
      // 1) hand gestures for hands the shot script left at rest (never touches hands that hold props or were animated by the shot)
      if (!walking) { const per = speaker ? 1.5 : 2.9, lib = speaker ? SPK : LIS, ti = (tt + ph) / per, i0 = Math.floor(ti), fr = ti - i0, pa = POSE[lib[((i0 - 1) % lib.length + lib.length) % lib.length]], pb = POSE[lib[((i0) % lib.length + lib.length) % lib.length]], k = fr < .3 ? back(fr / .3) : 1, amt = cl((speaker ? 1 : .8) * (1 - .0 * fr));
        for (const h of [0, 1]) { const a = ctx.arms[n][h]; const touched = a[0] !== REST[h][0] || a[1] !== REST[h][1] || a[2] !== REST[h][2]; const hold = (sh.hold || {})[n]; if (touched || (hold && hold[0] === h)) continue; const lo = pa[h], hi = pb[h]; for (let q = 0; q < 3; q++) a[q] = lo[q] + (hi[q] - lo[q]) * k; a[1] += .03 * S0(tt * 5.3 + h) * (speaker ? 1 : .3); a[2] += .03 * S0(tt * 4.1 + h * 2) * (speaker ? 1 : .3); } }
      // 2) body: breathing, weight shift, emotion language
      const tq = U.torso, sw = S0(tt * .55) * .5 + S0(tt * .23 + 1) * .5, bf = (emo.f || 0), bob = (emo.bob || 0) * Math.abs(S0(tt * (bf || 6))), lean = (emo.lean || 0) + .015 * S0(tt * 1.3);
      if (tq) { tq.rotation.x = walking ? (U.gaitLean || 0) : lean; tq.rotation.z = walking ? (U.gaitRoll || 0) : .025 * sw + (emo.hz || 0) * .3; tq.rotation.y = walking ? (U.gaitTwist || 0) : tq.rotation.y; tq.position.x = walking ? (U.gaitShift || 0) : .03 * sw; tq.position.y = (U.legs && U.legs[0] && U.legs[0].ext ? U.legs[0].ext : 0) + (walking ? (U.hipDrop || 0) : bob) + (emo.shake ? emo.shake * S0(tt * bf) : 0); tq.scale.set(1 - .006 * S0(tt * 2.1), 1 + .012 * S0(tt * 2.1), 1 - .006 * S0(tt * 2.1)); if (!walking) { c.rotation.z += .012 * sw; c.rotation.y += .04 * S0(tt * .4); } }
      // 3) head/neck: independent of torso; torso follows the head a beat later; loose parts (hat, hair) trail
      let hyaw = 0; if (focus && n !== focus) { const f = CH[focus], dx = f.position.x - c.position.x, dz = f.position.z - c.position.z, ang = Math.atan2(dx, dz) - c.rotation.y; hyaw = Math.max(-.75, Math.min(.75, Math.atan2(Math.sin(ang), Math.cos(ang)))) * .8; }
      const nodT = !speaker ? Math.max(0, S0(tt * 1.15 + 1.3) - .86) * 7 : 0, talkEnv = speaker ? Math.max(0, S0(tt * 3.3) * S0(tt * 1.1 + 2)) : 0;
      const hd = tm => { const pitch = (emo.hp || 0) + .07 * S0(tm * .9 + ph) + nodT * .16 * S0(tm * 9) + talkEnv * .07 * S0(tm * 6.5), yaw = hyaw * sm2(cl(u * 3)) + .09 * S0(tm * .5 + ph * 2) + (E0 === 'wink' ? 0 : 0), roll = (emo.hz || 0) + .035 * S0(tm * .7 + ph); return [pitch, yaw, roll]; };
      const H0 = hd(tt), H1 = hd(tt - .08); if (U.headPose) U.headPose(H0[0], H0[1], H0[2], H1[0] * 1.2, H1[1] * 1.1, H1[2] * 1.3);
      if (tq && !walking) tq.rotation.y = hd(tt - .22)[1] * .3;
    }
  }
  for (const r of ctx.reach) { const c = CH[r.n]; c.updateMatrixWorld(true); const lp = c.userData.armG[r.h].parent.worldToLocal(r.P.clone()), a = ctx.arms[r.n][r.h]; ctx.arms[r.n][r.h] = [mix(a[0], lp.x, r.w), mix(a[1], lp.y, r.w), mix(a[2], lp.z, r.w), a[3], a[4], r.hp || a[5]]; if (r.w > .5) ctx.arms[r.n][r.h]._lk = 1; }
  for (const [ni, n] of NM.entries()) { const c = CH[n]; c.userData.set(ctx.ex[n][0], t + ni * 1.37, ctx.ex[n][1] || 0); const a = ctx.arms[n]; if (!a[0]._lk) a[0][1] += .02 * sn(.6, 1); if (!a[1]._lk) a[1][1] += .02 * sn(.7, 2); c.userData.arm(0, ...a[0]); c.userData.arm(1, ...a[1]); }
  for (const n of NM) CH[n].updateMatrixWorld(true); for (const j of ctx.propJobs) j();
  SCN_ANIM[sc] && SCN_ANIM[sc](t);
  const ids = sh.tg === 'all' ? NM.filter(n => CH[n].visible) : sh.tg.split('');
  const HP = n => { const c = CH[n]; return [c.position.x, c.position.y + HEAD[n] * (c.scale.y || 1) - .15, c.position.z]; };
  let cx = 0, cy = 0, cz = 0; ids.forEach(n => { const q = HP(n); cx += q[0]; cy += q[1]; cz += q[2]; }); cx /= ids.length; cy /= ids.length; cz /= ids.length; if (sh.tg === 'all') cy -= .4;
  if (sh.tg2) { const q = HP(sh.tg2[0]), w = ez(cl((u - sh.tg2[1]) / (sh.tg2[2] - sh.tg2[1]))); cx = mix(cx, q[0], w); cy = mix(cy, q[1], w); cz = mix(cz, q[2], w); }
  const dm = sh.tg === 'all' ? 1 : ids.length === 1 ? 1.32 : 1.15, d = dm * mix(sh.d[0], sh.d[1], e), hh = mix(sh.h[0], sh.h[1], e), an = mix(sh.an[0], sh.an[1], e); let fov = mix(sh.f[0], sh.f[1], e);
  let P = [cx + S0(an) * d, cy + hh, cz + Math.cos(an) * d], Lk = [cx, cy, cz];
  if (sh.ots) { const o = HP(sh.ots), vx = cx - o[0], vz = cz - o[2], vl = Math.hypot(vx, vz) || 1, nx = vx / vl, nz = vz / vl; P = [o[0] - nx * 1.5 - nz * 1.5, o[1] + .5, o[2] - nz * 1.5 + nx * 1.5]; }
  if (sh.dy) { cy += sh.dy; Lk[1] = cy; P[1] = cy + hh; }
  if (sh.camf) { const r = sh.camf(u, ctx, t); P = r.p.slice(); Lk = r.l.slice(); fov = r.f; }
  if (sh.kick != null && u > sh.kick) { const a = .06 * Math.exp(-(u - sh.kick) * 14); P[0] += a * S0(t * 61); P[1] += a * S0(t * 53 + 1); }
  if (sh.shake) { const a = sh.shake; P[0] += a * (S0(t * 23.1) + .6 * S0(t * 41.7)); P[1] += a * (S0(t * 19.3 + 1) + .6 * S0(t * 37.1)); Lk[0] += a * .7 * S0(t * 17.7 + 2); Lk[1] += a * .7 * S0(t * 21.9 + 3); }
  if (CO) { gS.children.forEach(ch => { if (ch.isLight || ch.isCamera || ch === FL.floor || Object.values(CH).includes(ch) || Object.values(FL.shd).includes(ch)) return; if (ch.visible) { ch.visible = false; window.__hid.push(ch); } });
    const vs = NM.filter(n => CH[n].visible); let x0 = 1e9, x1 = -1e9, z0 = 0, top = 0; vs.forEach(n => { const c = CH[n], sc2 = c.scale.y || 1; x0 = Math.min(x0, c.position.x - 1.0); x1 = Math.max(x1, c.position.x + 1.0); z0 += c.position.z / vs.length; top = Math.max(top, c.position.y + (HEAD[n] + 1.05) * sc2); });
    const fv = 34, tn = Math.tan(fv * Math.PI / 360), asp = W / H, wd = x1 - x0, dd = 1.16 * Math.max((top + .2) / 2 / tn, wd / 2 / (tn * asp)), cxm = (x0 + x1) / 2; P = [cxm + Math.sin(.28) * dd, (top + .2) / 2 - .1, z0 + Math.cos(.28) * dd]; Lk = [cxm, (top + .2) / 2 - .1, z0]; fov = fv; }
  { const dc = new URLSearchParams(location.search).get('cam'); if (dc) { const q = dc.split(',').map(Number); P = [q[0], q[1], q[2]]; Lk = [q[3], q[4], q[5]]; fov = q[6] || 40; } } const cam = { p: P, l: Lk, fov }; shot.a = cam; shot.b = cam; const BGO = !!new URLSearchParams(location.search).get('bg'); shot.label = (CO || BGO) ? '' : sh.cap; shot.fgOn = false; shot.sharp = !QP.get('dof'); shot.ap = +QP.get('dof') || shot.ap; shot.tag = (!CO && !BGO && sh.tag) || null; shot.tagA = sh.tag ? 1 - ez(cl((u - .78) / .22)) : 0;
  // ---- v24 background-only preview (?bg=1): every character (leads, extras, held props, shadow discs) hidden; assets untouched ----
  if (new URLSearchParams(location.search).get('bg')) { scene.traverse(o => { if (o.userData && o.userData.arm && o.userData.set && o.userData.hold) o.visible = false; }); for (const n of NM) if (FL.shd[n]) FL.shd[n].visible = false; }
  return window.renderShow(k); };

// ======== v30 ALCATRAZ cast: F = Frank Morris, J + C = the Anglin brothers, G = night guard, A = FBI agent ========
const ALC = (() => {
  const base = { stick: true, flat: true, outfit: 'plain', skin: '#dedad0', sleeve: '#2a2a30', cuff: '#2a2a30', pants: '#2c3e66', expr: 'bored' };
  const mk = o => makeChar({ ...base, ...o });
  const F = mk({ bodyW: .95, legExt: .6, headS: 1.0, scale: 1.0, cloth: 'sweater', suit: '#8d9fb2', shirt: '#8d9fb2', accent: '#e8e6dc', hair: '#2a2018', glasses: true, pants: '#66788c', sleeve: '#8d9fb2', cuff: '#8d9fb2' });
  const J = mk({ bodyW: .92, legExt: .8, headS: 1.0, scale: 1.04, cloth: 'sweater', suit: '#8d9fb2', shirt: '#8d9fb2', accent: '#e8e6dc', hair: '#8a6a3a', pants: '#66788c', sleeve: '#8d9fb2', cuff: '#8d9fb2' });
  const C = mk({ bodyW: 1.0, legExt: .5, headS: 1.04, scale: .96, cloth: 'sweater', suit: '#8d9fb2', shirt: '#8d9fb2', accent: '#e8e6dc', hair: '#8a6a3a', pants: '#66788c', sleeve: '#8d9fb2', cuff: '#8d9fb2' });
  const G = mk({ bodyW: 1.1, legExt: .7, headS: 1.0, scale: 1.03, cloth: 'suit', suit: '#25314a', shirt: '#e8e4d8', accent: '#c9a24a', hair: '#3a2a1c', mustache: true, hatType: 'flat', hatColor: '#1c2638', hatBand: '#c9a24a', pants: '#1c2638', sleeve: '#25314a', cuff: '#25314a' });
  const A = mk({ bodyW: 1.05, legExt: .65, headS: 1.0, scale: 1.0, cloth: 'suit', suit: '#6a5e50', shirt: '#f0ece0', accent: '#8a2f2f', hair: '#8a8a88', glasses: true, hatType: 'fedora', hatColor: '#4a4036', pants: '#4a423a', sleeve: '#6a5e50', cuff: '#6a5e50' });
  return { F, J, C, G, A };
})();
window.__al = ALC; for (const n of ['F', 'J', 'C', 'G', 'A']) ALC[n].userData._hold = 'null';

const AL = {};


window.renderAlcatraz = (t) => {
  const CH = ALC, NM = ['F', 'J', 'C', 'G', 'A'], S0 = Math.sin, ez = x => x * x * (3 - 2 * x), cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, u) => a + (b - a) * u;
  const pulse = (u, a, b, c2, d) => ez(cl((u - a) / (b - a))) * (1 - ez(cl((u - c2) / (d - c2))));
  const HEAD = { F: 2.76, J: 2.98, C: 2.65, G: 2.87, A: 2.8 };
  const REST = [[-.5, .78, .14], [.5, .78, .14]];
  const DUR = (() => { const d = new URLSearchParams(location.search).get('dur'); const q = d ? d.split(',').map(Number) : null; return q && q.length === 21 ? q : [3,2.6,2.6,2.8,2.4,2.6,2.4,2.4,2.6,2.8,2.6,2.8,2.8,2.8,2.8,3,2.6,2.2,3.2,3,3.4]; })(), TOT = DUR.reduce((a, b) => a + b, 0);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z), jit = (t, a = 1) => a * (S0(t * 17) + .6 * S0(t * 29 + 1));
  const ZB = -3.9, LX = -3.0, WC = () => WEST.alca_cell.g.userData, WB = () => WEST.alca_block.g.userData, WR = () => WEST.alca_roof.g.userData, WF = () => WEST.alca_fbi.g.userData, WP = () => WEST.alca_pipes.g.userData, WS = () => WEST.alca_shore.g.userData;
  const flAim = (F, pos, yaw, pitch) => { F.cone.position.set(pos[0], pos[1], pos[2]); F.cone.rotation.set(0, yaw, pitch); F.cone.visible = true; F.spot.intensity = 14; };
  const SH = [
    /* 1 */ { sc: 'alca_cell', tg: 'F', camf: (u, c, t) => { const e = ez(u); return { p: [mix(-1.75, -.6, e), mix(2.55, 3.0, e), mix(.3, 3.4, e)], l: [mix(-1.8, -1.0, e), mix(2.12, 2.5, e), -5.7], f: mix(28, 40, e) }; }, d: [1, 1], h: [0, 0], an: [0, 0], f: [40, 40], tag: 'ALCATRAZ, 1962', cap: 'ALCATRAZ. AN ISLAND PRISON WITH COLD WATER ALL AROUND', cast: {}, act: (u, c, t) => { } },
    /* 2 */ { sc: 'alca_ext', tg: 'F', camf: (u, c, t) => { const e = ez(u); return { p: [mix(-23, -11, e), mix(7, 11, e), mix(21, 26, e)], l: [mix(2, 0, e), mix(9, 9.5, e), -38], f: mix(54, 46, e) }; }, d: [1, 1], h: [0, 0], an: [0, 0], f: [50, 50], cap: 'THEY SAID NO ONE COULD ESCAPE', cast: {}, act: (u, c, t) => { } },
    /* 3 */ { sc: 'alca_block', tg: 'G', d: [8.2, 7.4], h: [1.3, 2.0], an: [.15, -.15], f: [52, 50], cap: 'THIRTY-SIX MEN TRIED. FOURTEEN TIMES', cast: { G: [-6, -3.0, 1.45] }, act: (u, c, t) => { c.walk('G', 0, -6 + 12 * u, -3.0, 2.0, false, 1); c.ex.G = ['bored', 0]; c.arms.G[0] = [-.5, .8, .2]; } },
    /* 4 */ { sc: 'alca_ext', tg: 'F', camf: (u, c, t) => { const e = ez(u); return { p: [mix(-9, 5, e), mix(1.6, 2.6, e), mix(12, 8, e)], l: [mix(-3, 3, e), 7.0, -38], f: mix(58, 52, e) }; }, d: [1, 1], h: [0, 0], an: [0, 0], f: [50, 50], cap: 'MOST WERE CAUGHT OR LOST. NO ONE OFFICIALLY MADE IT', cast: {}, act: (u, c, t) => { } },
    /* 5 */ { sc: 'alca_block', tg: 'FJC', d: [10.8, 9.0], h: [.3, .4], an: [.06, -.06], f: [50, 46], cap: 'THEN CAME THREE MEN IN 1962', cast: { F: [-1.9, -3.6, .1], J: [0, -3.6, 0], C: [1.9, -3.6, -.1] }, act: (u, c, t) => { c.ex.F = ['grit', 0]; c.ex.J = ['bored', 0]; c.ex.C = ['smugSide', 0]; } },
    /* 6 */ { sc: 'alca_block', tg: 'F', d: [4.4, 3.5], h: [.0, .2], an: [.25, .05], f: [42, 36], cap: 'FRANK MORRIS AND THE ANGLIN BROTHERS', cast: { F: [0, -3.4, 0], J: [-3.0, -5.0, .25], C: [3.0, -5.0, -.25] }, act: (u, c, t) => { c.ex.F = ['smugSide', 0]; c.ex.J = ['grin', 0]; c.ex.C = ['grin', 0]; c.arms.F[0] = [-.5, .85, .2]; c.arms.F[1] = [.45, .9, .3]; } },
    /* 7 */ { sc: 'alca_cell', tg: 'J', camf: (u, c, t) => { const e = ez(u); return { p: [mix(.2, .7, e), mix(2.4, 2.1, e), mix(.4, -.4, e)], l: [.6, 1.2, -4.1], f: mix(46, 40, e) }; }, d: [1, 1], h: [0, 0], an: [0, 0], f: [40, 40], cap: 'THEY HAD SPOONS', cast: { J: [-.7, -4.7, .5] }, act: (u, c, t) => { c.ex.J = ['smug', 0]; c.reachHand('J', 1, V3(.3, 1.45 + .05 * S0(t * 3), -4.1), ez(cl(u / .3)), [.6, .4, 0]); } },
    /* 8 */ { sc: 'alca_cell', tg: 'C', camf: (u, c, t) => { const e = ez(u); return { p: [mix(2.7, 2.3, e), mix(2.0, 1.7, e), mix(-.3, -1.0, e)], l: [1.75, 1.2, -3.95], f: mix(42, 36, e) }; }, d: [1, 1], h: [0, 0], an: [0, 0], f: [40, 40], cap: 'THEY HAD A HOMEMADE DRILL', cast: { C: [2.5, -5.3, -.5] }, act: (u, c, t) => { c.ex.C = ['grit', 0]; c.reachHand('C', 0, V3(1.6, 1.5, -3.9), 1, [.6, .4, 0]); const d = WC().dr; d.position.y = .06 + .012 * S0(t * 90); d.rotation.z = .02 * S0(t * 70); } },
    /* 9 */ { sc: 'alca_cell', tg: 'J', camf: (u, c, t) => { const e = ez(u); return { p: [mix(2.2, 1.9, e), mix(3.1, 2.9, e), mix(.6, -.5, e)], l: [1.4, 2.0, -6.2], f: mix(50, 44, e) }; }, d: [1, 1], h: [0, 0], an: [0, 0], f: [40, 40], cap: 'THEY DUG THROUGH THE WALLS OF THEIR CELLS', cast: { J: [.95, -5.8, Math.PI / 2] }, act: (u, c, t) => { c.ex.J = ['grit', 0]; const w = .5 + .5 * S0(t * 9); c.reachHand('J', 1, V3(1.65 + .12 * S0(t * 7), 1.8 + .12 * w, -6.5), 1, [.6, .4, 0]); c.reachHand('J', 0, V3(1.9, 1.35, -6.5), 1, [.6, .4, 0]); } },
    /* 10 */ { sc: 'alca_cell', tg: 'F', d: [4.4, 3.7], h: [.0, .1], an: [.5, .2], f: [42, 36], cap: 'THEY DID IT FOR MONTHS. AT NIGHT. QUIETLY', cast: { F: [-.7, -3.7, .3], J: [.95, -5.8, Math.PI / 2] }, act: (u, c, t) => { c.ex.F = ['worry', 0]; c.arms.F[1] = [.12, 1.52, .62]; c.arms.F[0] = [-.5, .85, .2]; c.reachHand('J', 1, V3(1.65 + .12 * S0(t * 7), 1.8, -6.5), 1, [.6, .4, 0]); c.ex.J = ['grit', 0]; } },
    /* 11 */ { sc: 'alca_cell', tg: 'C', camf: (u, c, t) => { const e = ez(u); return { p: [mix(2.6, 3.2, e), mix(2.4, 2.35, e), mix(-.8, -2.4, e)], l: [3.4, 2.15, -5.68], f: mix(32, 26, e) }; }, d: [1, 1], h: [0, 0], an: [0, 0], f: [40, 40], cap: 'THEY MADE DUMMY HEADS OUT OF PLASTER AND HAIR', cast: { C: [5.0, -4.9, -.4] }, act: (u, c, t) => { c.ex.C = ['smug', 0]; c.reachHand('C', 0, V3(3.8, 2.85 + .05 * S0(t * 4), -5.3), ez(cl(u / .3)), [.6, .4, 0]); } },
    /* 12 */ { sc: 'alca_cell', tg: 'F', camf: (u, c, t) => { const e = ez(u); return { p: [mix(-2.5, 0, e), mix(2.5, 3.6, e), mix(-.5, 6.6, e)], l: [mix(-1.8, 0, e), 2.2, -5.8], f: mix(38, 46, e) }; }, d: [1, 1], h: [0, 0], an: [0, 0], f: [40, 40], cap: 'THEY LEFT THEM ON THEIR PILLOWS', cast: {}, act: (u, c, t) => { } },
    /* 13 */ { sc: 'alca_pipes', tg: 'FJC', d: [10.5, 9.5], h: [.5, 1.0], an: [.12, .02], f: [50, 48], cap: 'THEN THEY CLIMBED THROUGH THE VENTS', cast: { F: [LX - 1.5, -5.9, Math.PI], J: [LX, -5.9, Math.PI], C: [LX + 1.5, -5.9, Math.PI] }, act: (u, c, t) => { const e = ez(u); [['F', 3.0], ['J', 1.7], ['C', .4]].forEach(([n, b], k) => { c[n].position.y = b + 2.4 * e; const ph = e * 14 + k * 1.7; c.arms[n][0] = [-.35, 1.9 + .35 * S0(ph), .5]; c.arms[n][1] = [.35, 1.9 - .35 * S0(ph), .5]; c.ex[n] = ['grit', 0]; }); } },
    /* 14 */ { sc: 'alca_pipes', tg: 'FJC', d: [11.5, 9.8], h: [.5, .4], an: [-.12, .05], f: [50, 46], cap: 'THEY SEWED RAINCOATS INTO A RAFT', cast: { F: [3.2, -4.7, -.2], J: [5.0, -4.7, 0], C: [6.8, -4.7, .2] }, act: (u, c, t) => { c.ex.F = ['grit', 0]; c.ex.J = ['think', 0]; c.ex.C = ['grit', 0]; [['F', 3.4], ['J', 5.2], ['C', 7.0]].forEach(([n, x], k) => { const a = t * 6 + k * 2; c.reachHand(n, 1, V3(x, 2.0 + .22 * Math.max(0, S0(a)), -3.4), 1, [.6, .4, 0]); c.reachHand(n, 0, V3(x - .8, 1.75, -3.3), 1, [.6, .4, 0]); }); const nd = WP().needle; nd.visible = true; nd.position.set(5.2, 2.05 + .22 * Math.max(0, S0(t * 6 + 2)), -3.4); nd.rotation.z = .5; } },
    /* 15 */ { sc: 'alca_roof', tg: 'FJC', dy: -.4, d: [9.2, 8.2], h: [1.8, 2.0], an: [.1, -.1], f: [52, 46], cap: 'THEY INFLATED IT ON THE ROOF', cast: { F: [.7, -5.2, 0], J: [-2.4, -3.5, .15], C: [3.0, -4.0, -.3] }, act: (u, c, t) => { const pu = .5 + .5 * S0(t * 9); c.ex.J = ['grit', 0]; c.ex.F = ['awe', 0]; c.ex.C = ['happy', 0]; c.reachHand('J', 1, V3(-2.5, .95 + .2 * pu, -2.4), 1, [.6, .4, 0]); c.reachHand('J', 0, V3(-2.2, .95 + .2 * pu, -2.4), 1, [.6, .4, 0]); c.reachHand('C', 1, V3(2.5, .95, -3.2), 1, [.6, .4, 0]); c.arms.F[1] = [.45, 1.9 + .08 * S0(t * 5), .5]; c.arms.F[0] = [-.45, 1.9 + .08 * S0(t * 5 + 1), .5]; } },
    /* 16 */ { sc: 'alca_block', tg: 'G', d: [7.4, 6.6], h: [.6, 1.2], an: [-.45, -.2], f: [52, 48], tag: 'JUNE 12, 1962', cap: 'JUNE 12TH. THE GUARDS CHECKED THE CELLS', cast: { G: [-5, -3.2, 1.45] }, act: (u, c, t) => { c.walk('G', 0, -5 + 9 * u, -3.2, 1.6, false, 1); c.ex.G = ['bored', 0]; c.arms.G[1] = [.35, 1.55, .75]; const gp = c.G.position; flAim(WB().fl, [gp.x + 1.05, 1.85, gp.z - .1], Math.PI / 2 + .5 * S0(t * 1.7), -.1); WB().fl.spot.target.position.set(8, 0, 0); } },
    /* 17 */ { sc: 'alca_cell', tg: 'G', camf: (u, c, t) => { const e = ez(u); return { p: [mix(-1.5, -1.7, e), mix(2.8, 2.65, e), mix(1.0, .1, e)], l: [-1.8, 2.1, -5.68], f: mix(36, 30, e) }; }, d: [1, 1], h: [0, 0], an: [0, 0], f: [40, 40], cap: 'THE HEADS WERE STILL SLEEPING', cast: { G: [-2.7, -1.0, Math.PI - .1] }, act: (u, c, t) => { c.ex.G = ['think', 0]; c.arms.G[1] = [.55, 1.6, .7]; flAim(WC().fl, [-2.0, 2.0, -1.7], 1.5 + .02 * S0(t * 2), .0); WC().fl.spot.intensity = 7; } },
    /* 18 */ { sc: 'alca_cell', tg: 'G', d: [4.6, 3.4], h: [.0, .25], an: [.3, .08], f: [42, 34], kick: .3, cap: 'THE MEN WERE GONE', cast: { G: [-1.4, -2.9, .1] }, act: (u, c, t) => { c.ex.G = [u < .3 ? 'think' : 'shock', 0]; c.arms.G[1] = [.7, 1.5, .5]; c.arms.G[0] = [-.5, 1.1, .3]; } },
    /* 19 */ { sc: 'alca_shore', tg: 'F', camf: (u, c, t) => { const e = ez(cl((u - .3) / .7)); return { p: [mix(2.2, 6, e), mix(2.6, 7.0, e), mix(14.0, 19, e)], l: [mix(.3, 1, e), mix(.3, 2.2, e), mix(5.6, -45, e)], f: mix(42, 50, e) }; }, d: [1, 1], h: [0, 0], an: [0, 0], f: [40, 40], cap: 'THE RAFT WAS FOUND ON THE SHORE. THE MEN WERE NOT', cast: {}, act: (u, c, t) => { } },
    /* 20 */ { sc: 'alca_fbi', tg: 'A', d: [8.4, 7.0], h: [-.2, .1], an: [-.55, -.3], f: [46, 40], cap: 'THE FBI SAID THEY DROWNED', cast: { A: [0, -4.45, 0] }, act: (u, c, t) => { c.ex.A = ['bored', 0]; const lf = .6 * ez(cl(u / .2)), mv = ez(cl((u - .2) / .25)), sl = ez(cl((u - .47) / .07)), up = ez(cl((u - .6) / .2)); const sx = mix(1.2, .3, mv), sz = mix(-.35, -.45, mv), sy = 1.86 + (u < .55 ? lf * (1 - sl) : .5 * up); c.reachHand('A', 1, V3(sx, sy + .47, -3.0 + sz), ez(cl(u / .12)), [.6, .4, 0]); c.arms.A[0] = [-.55, .85, .2]; WF().stamp.position.set(sx, sy, sz); WF().dk.userData.closed.visible = u > .56; } },
    /* 21 */ { sc: 'alca_cell', tg: 'F', camf: (u, c, t) => { const e = ez(u); return { p: [mix(-.6, -1.75, e), mix(3.0, 2.55, e), mix(3.4, .3, e)], l: [mix(-1.0, -1.8, e), mix(2.5, 2.12, e), -5.7], f: mix(40, 27, e) }; }, d: [1, 1], h: [0, 0], an: [0, 0], f: [40, 40], cap: 'NOBODY HAS EVER PROVEN IT', cast: {}, act: (u, c, t) => { } }];
  { let acc = 0; SH.forEach((s, q) => { s.t = acc; acc += DUR[q]; }); window.__alCuts = SH.map(s => s.t); window.__alTot = TOT; }

  let i = SH.length - 1; while (SH[i].t > t) i--; const sh = SH[i], dur = (SH[i + 1] ? SH[i + 1].t : TOT) - sh.t, u = cl((t - sh.t) / dur), e = ez(u), sn = (f, ph = 0) => S0(t * 6.283 * f + ph);
  const sc = sh.sc, k = SCN_IDX[sc], shot = showShots[k], gS = shot.g;
  window.__noAvoid = !!new URLSearchParams(location.search).get('noavoid');
  window.__oldGait = !!new URLSearchParams(location.search).get('oldgait');
  const CO = new URLSearchParams(location.search).get('chars'); if (window.__hid) window.__hid.forEach(q => q.visible = true); window.__hid = [];
  if (!sk.charbg) sk.charbg = skyTex('#a4acb5', '#a4acb5', '#a4acb5'); shot._bg0 ??= shot.bg; shot._look0 ??= shot.look; shot.bg = CO ? 'charbg' : shot._bg0; shot.look = CO ? 'hall' : shot._look0;
  if (!AL.floor) { AL.floor = new THREE.Mesh(new THREE.CircleGeometry(40, 48), new THREE.MeshBasicMaterial({ color: '#8d959e' })); AL.floor.rotation.x = -Math.PI / 2; AL.floor.position.y = -.005; }
  AL.floor.visible = !!CO; gS.add(AL.floor);
  const ctx = { ex: {}, arms: {}, gait: {} }; for (const n of NM) { ctx.ex[n] = ['bored', 0]; ctx.arms[n] = [REST[0].slice(), REST[1].slice()]; ctx[n] = CH[n]; }
  // ---- v23 interactions: world-space hand targets + deterministic prop transfer (no teleport / no duplicate / no float) ----
  ctx.reach = []; ctx.propJobs = [];
  ctx.reachHand = (n, h, P, w, hp) => { if (w > .001) ctx.reach.push({ n, h, P, w, hp }); };
  const _ws = new THREE.Vector3(), _q = new THREE.Quaternion();
  const putWorld = (obj, parent, pos, quat, wsFix) => { parent.updateWorldMatrix(true, false); if (obj.parent !== parent) parent.add(obj); const m = new THREE.Matrix4().compose(pos, quat, wsFix); const l = parent.matrixWorld.clone().invert().multiply(m); l.decompose(obj.position, obj.quaternion, obj.scale); };
  const gripWorld = (obj, parent) => { parent.updateWorldMatrix(true, false); const m = parent.matrixWorld.clone().multiply(new THREE.Matrix4().compose(obj.userData.grip.p, obj.userData.grip.q, obj.userData.grip.s)), p = new THREE.Vector3(), q = new THREE.Quaternion(); m.decompose(p, q, new THREE.Vector3()); return [p, q]; };
  // hand-to-hand object transfer. g/gh = giver + hand, r/rh = receiver + hand, M = world meeting point, T = timeline (in shot-u)
  ctx.handoff = (g, gh, r, rh, M, T, u, hpG, hpR) => {
    const e = CH[r].position.clone().sub(CH[g].position).setY(0).normalize(), off = T.off || .12, G = M.clone().addScaledVector(e, -off), R = M.clone().addScaledVector(e, off);
    const env = (a, b, c2, d) => ez(cl((u - a) / (b - a))) * (1 - ez(cl((u - c2) / (d - c2))));
    const wG = env(T.g0, T.g1, T.gr0, T.gr1), wR = env(T.r0, T.r1, T.rr0, T.rr1);
    ctx.reachHand(g, gh, G, wG, hpG || [.7, .4, .6]); ctx.reachHand(r, rh, R, wR, hpR || [.7, .4, .6]);
    ctx.propJobs.push(() => { const pg = CH[g].userData.propG[gh], pr_ = CH[r].userData.propG[rh], obj = pg.children[0] || pr_.children[0]; if (!obj) return; if (!obj.userData.grip) obj.userData.grip = { p: obj.position.clone(), q: obj.quaternion.clone(), s: obj.scale.clone() };
      CH[g].userData.syncProp(gh); CH[r].userData.syncProp(rh); CH[g].updateMatrixWorld(true); CH[r].updateMatrixWorld(true);
      const after = u >= T.x, par = after ? pr_ : pg, gw = gripWorld(obj, par); par.updateWorldMatrix(true, false); if (!ctx._wsFix) { pg.updateWorldMatrix(true, false); const sg = new THREE.Vector3(); pg.matrixWorld.decompose(new THREE.Vector3(), new THREE.Quaternion(), sg); ctx._wsFix = sg.multiply(obj.userData.grip.s); } const wsFix = ctx._wsFix; // one world size for the whole exchange
      const X = e.clone(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3().crossVectors(X, Y), hq = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
      // hold pose: prop centred on the meeting point between both hands, long axis along the hand-to-hand line
      const mid = G.clone().add(R).multiplyScalar(.5).setY(M.y); const sIn = ez(cl((u - T.h0) / (T.h1 - T.h0))), sOut = after ? ez(cl((u - T.x) / (T.x2 - T.x))) : 0;
      let pos, quat; if (!after) { pos = gw[0].clone().lerp(mid, sIn); quat = gw[1].clone().slerp(hq, sIn); } else { pos = mid.clone().lerp(gw[0], sOut); quat = hq.clone().slerp(gw[1], sOut); }
      putWorld(obj, par, pos, quat, wsFix); }); };
  // handshake: both hands to one shared world point (pumps together), separation = hand diameter so palms visibly touch
  ctx.propScale = (n, h, ws) => { const o = CH[n].userData.propG[h].children[0]; if (o) o.scale.setScalar(ws / (CH[n].scale.y || 1)); }; // keep an object's world size equal across a cut
  ctx.shake = (a, ah, b, bh, M, T, u, hp) => {
    const e = CH[b].position.clone().sub(CH[a].position).setY(0).normalize(), off = T.off || .06;
    const env = ez(cl((u - T.s0) / (T.s1 - T.s0))) * (1 - ez(cl((u - T.e0) / (T.e1 - T.e0)))), pump = u > T.s1 && u < T.e0 ? Math.sin((u - T.s1) / (T.e0 - T.s1) * Math.PI * 2 * (T.n || 3)) * (T.amp || .05) * Math.min(1, (u - T.s1) / .06, (T.e0 - u) / .06) : 0;
    const P0 = M.clone(); P0.y += pump; ctx.reachHand(a, ah, P0.clone().addScaledVector(e, -off), env, hp || [.55, .35, 0]); ctx.reachHand(b, bh, P0.clone().addScaledVector(e, off), env, hp || [.55, .35, 0]); };
  const fy = 0;
  if (!AL.shd) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), gr = x.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(0,0,0,.75)'); gr.addColorStop(.6, 'rgba(0,0,0,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); const tx = new THREE.CanvasTexture(cv); AL.shd = {}; for (const n of NM) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.rotation.x = -Math.PI / 2; m.renderOrder = 2; AL.shd[n] = m; } }
  for (const n of NM) { const c = CH[n], sp = sh.cast[n]; if (sp) { gS.add(c); c.visible = true; c.position.set(sp[0], 0, sp[1]); c.rotation.set(0, sp[2] + .03 * sn(.3, n.length), 0); gS.add(AL.shd[n]); AL.shd[n].visible = true; AL.shd[n].position.set(sp[0], .012, sp[1]); const z = 1.5; AL.shd[n].scale.set(z, z, 1); } else if (ctx.walkers && ctx.walkers.has(n)) { } else { c.visible = false; AL.shd[n].visible = false; } }
  const walkSet = new Set();
  ctx.walk = (n, ph, x, z, spd, run = false, faceX = 0) => { const c = CH[n]; walkSet.add(n); gS.add(c); c.visible = true; gS.add(AL.shd[n]); AL.shd[n].visible = true; AL.shd[n].position.set(x, .012, z); AL.shd[n].scale.set(1.5, 1.5, 1); c.position.set(x, 0, z); const U = c.userData, dist = ((faceX < 0 ? -x : x) + ph * .37) / (c.scale.y || 1); c.rotation.set(0, faceX ? (faceX > 0 ? 1.45 : -1.45) : 0, 0);
    if (!window.__oldGait && U.gait && U.gait(dist, { run, k: faceX ? 1 / Math.tan(faceX > 0 ? 1.45 : -1.45) : 0 })) { const A = U.gaitArms; ctx.arms[n][0] = A[0].slice(); ctx.arms[n][1] = A[1].slice(); }
    else { const g = t * spd * 3.3 + ph, amp = run ? .8 : .55; c.rotation.z = .05 * S0(g); c.position.y += .015 * Math.abs(S0(g)); for (const L of (U.legs || [])) { const sw = amp * S0(g + (L.s > 0 ? 0 : Math.PI)), lift = .1 * Math.max(0, Math.cos(g + (L.s > 0 ? 0 : Math.PI))), ext = L.ext || 0, hipY = .47 + ext, Ll = .43 + ext; L.l.rotation.x = -sw; L.l.position.set(L.b.l.x, hipY - Math.cos(sw) * (.23 + ext / 2) + lift * .6, Math.sin(sw) * (.23 + ext / 2)); L.cuff.position.set(L.b.cuff.x, hipY - Math.cos(sw) * Ll * .96 + lift, Math.sin(sw) * Ll * .96); L.f.position.set(L.b.f.x, L.b.f.y + lift, L.b.f.z + Math.sin(sw) * Ll); L.sole.position.set(L.b.sole.x, lift, L.b.sole.z + Math.sin(sw) * Ll); } ctx.arms[n][0] = [-.5, 1.0 + .25 * S0(g), .25 + .3 * S0(g)]; ctx.arms[n][1] = [.5, 1.0 + .25 * S0(g + 3.14), .25 + .3 * S0(g + 3.14)]; }
    ctx.gait[n] = true; };
  // held props
  for (const n of NM) { const w = (sh.hold || {})[n], key = JSON.stringify(w || null); if (CH[n].userData._hold !== key) { CH[n].userData.hold(0, null); CH[n].userData.hold(1, null); if (w) CH[n].userData.hold(w[0], w[1]); CH[n].userData._hold = key; } }
  { const wc = WEST.alca_cell.g.userData, wr = WEST.alca_roof.g.userData, wb = WEST.alca_block.g.userData, wp = WEST.alca_pipes.g.userData;
    wc.holes[1].gr.visible = !(i === 8 || i === 9); wb.fl.cone.visible = false; wb.fl.spot.intensity = 0; wc.fl.cone.visible = false; wc.fl.spot.intensity = 0; wp.needle.visible = false;
    { const rf = wr.raft; if (i === 14) { const s = ez(cl(u * 1.5)), sy = .08 + .92 * s; rf.scale.set(.55 + .45 * s, sy, .55 + .45 * s); rf.position.y = .1 + .32 * sy; wr.bel.scale.y = .6 + .4 * (.5 + .5 * S0(t * 9)); } else { rf.scale.set(1, 1, 1); rf.position.y = .42; wr.bel.scale.y = 1; } }
    wc.heads.forEach((h2, q2) => { h2.rotation.z = .02 * (q2 - 1) + (i === 20 && q2 === 1 ? .05 * ez(cl((u - .6) / .4)) : 0); }); }
  sh.act(u, ctx, t);
  for (const n of NM) if (!ctx.gait[n]) { const U = CH[n].userData; if (U.legsRest) U.legsRest(); else for (const L of (U.legs || [])) { L.l.rotation.x = 0; L.l.position.set(L.b.l.x, L.b.l.y, L.b.l.z); L.cuff.position.copy(L.b.cuff); L.f.position.copy(L.b.f); L.sole.position.copy(L.b.sole); } }
  // ===== v19 "alive" layer: gestures for idle hands, independent head/neck, torso counter-motion, weight shift, blinks, emotion body language =====
  { const sm2 = x => x * x * (3 - 2 * x), back = x => { const c1 = 1.2, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
    const POSE = { rest: REST, explain: [[-.6, 1.0, .5], [.6, 1.1, .62]], emph: [[-.5, .8, .2], [.58, 1.38, .72]], emph2: [[-.58, 1.3, .66], [.5, .82, .2]], shrug: [[-.82, 1.12, .25], [.82, 1.12, .25]], hips: [[-.66, .86, -.04], [.66, .86, -.04]], chin: [[-.5, .8, .2], [.16, 1.56, .5]], cross: [[.3, .98, .52], [-.3, .92, .56]], clasp: [[-.16, .98, .56], [.16, .98, .56]], scratch: [[-.5, .8, .2], [.32, 2.05, .3]], open: [[-.78, .98, .42], [.78, .98, .42]], tuck: [[-.4, .9, .35], [.4, .9, .35]] };
    const SPK = ['explain', 'emph', 'open', 'emph2', 'shrug', 'explain', 'hips', 'emph'], LIS = ['rest', 'clasp', 'rest', 'chin', 'rest', 'cross', 'rest', 'tuck', 'rest', 'hips', 'rest', 'scratch'];
    const EMO = { laugh: { lean: -.16, hp: -.16, bob: .05, f: 14 }, grin: { lean: -.05, hp: -.06, bob: .015, f: 7 }, happy: { lean: -.03, hp: -.05, bob: .01, f: 5 }, scared: { lean: -.2, hp: -.14, shake: .02, f: 32 }, shock: { lean: -.22, hp: -.16, shake: .006, f: 38 }, awe: { lean: -.1, hp: -.2 }, sad: { lean: .16, hp: .3, hz: .06 }, worry: { lean: .07, hp: .1, hz: .07 }, angry: { lean: .12, hp: .06, shake: .007, f: 30 }, grit: { lean: .14, hp: .05, shake: .005, f: 30 }, smug: { lean: -.06, hp: -.1, hz: -.1 }, smugSide: { lean: -.05, hp: -.08, hz: .12 }, think: { lean: .04, hp: .12, hz: .08 }, wink: { hz: .1, hp: -.06 }, squintWink: { hz: .1, hp: -.06 } };
    const hsh = n => { let h = 0; for (const ch of n) h = (h * 31 + ch.charCodeAt(0)) % 997; return h / 997; };
    const focus = ['F', 'J', 'C', 'G', 'A'].includes(sh.tg) && sh.tg.length === 1 ? sh.tg : null;
    for (const n of NM) { const c = CH[n]; if (!c.visible) continue; const U = c.userData, ph = hsh(n) * 40, tt = t + ph, walking = !!ctx.gait[n], seatless = true, speaker = focus ? n === focus : n === 'F', E0 = ctx.ex[n][0], emoT = EMO[E0] || {};
      const ES = (U._emo ??= { t: -9, v: {} }); { const dtm = t - ES.t, kk = dtm > 0 && dtm < .12 ? 1 - Math.exp(-dtm * 7) : 1; for (const kq of ['lean', 'hp', 'hz', 'bob', 'shake', 'f']) ES.v[kq] = (ES.v[kq] ?? 0) + ((emoT[kq] || 0) - (ES.v[kq] ?? 0)) * kk; ES.t = t; } const emo = ES.v;
      // 1) hand gestures for hands the shot script left at rest (never touches hands that hold props or were animated by the shot)
      if (!walking) { const per = speaker ? 1.5 : 2.9, lib = speaker ? SPK : LIS, ti = (tt + ph) / per, i0 = Math.floor(ti), fr = ti - i0, pa = POSE[lib[((i0 - 1) % lib.length + lib.length) % lib.length]], pb = POSE[lib[((i0) % lib.length + lib.length) % lib.length]], k = fr < .3 ? back(fr / .3) : 1, amt = cl((speaker ? 1 : .8) * (1 - .0 * fr));
        for (const h of [0, 1]) { const a = ctx.arms[n][h]; const touched = a[0] !== REST[h][0] || a[1] !== REST[h][1] || a[2] !== REST[h][2]; const hold = (sh.hold || {})[n]; if (touched || (hold && hold[0] === h)) continue; const lo = pa[h], hi = pb[h]; for (let q = 0; q < 3; q++) a[q] = lo[q] + (hi[q] - lo[q]) * k; a[1] += .03 * S0(tt * 5.3 + h) * (speaker ? 1 : .3); a[2] += .03 * S0(tt * 4.1 + h * 2) * (speaker ? 1 : .3); } }
      // 2) body: breathing, weight shift, emotion language
      const tq = U.torso, sw = S0(tt * .55) * .5 + S0(tt * .23 + 1) * .5, bf = (emo.f || 0), bob = (emo.bob || 0) * Math.abs(S0(tt * (bf || 6))), lean = (emo.lean || 0) + .015 * S0(tt * 1.3);
      if (tq) { tq.rotation.x = walking ? (U.gaitLean || 0) : lean; tq.rotation.z = walking ? (U.gaitRoll || 0) : .025 * sw + (emo.hz || 0) * .3; tq.rotation.y = walking ? (U.gaitTwist || 0) : tq.rotation.y; tq.position.x = walking ? (U.gaitShift || 0) : .03 * sw; tq.position.y = (U.legs && U.legs[0] && U.legs[0].ext ? U.legs[0].ext : 0) + (walking ? (U.hipDrop || 0) : bob) + (emo.shake ? emo.shake * S0(tt * bf) : 0); tq.scale.set(1 - .006 * S0(tt * 2.1), 1 + .012 * S0(tt * 2.1), 1 - .006 * S0(tt * 2.1)); if (!walking) { c.rotation.z += .012 * sw; c.rotation.y += .04 * S0(tt * .4); } }
      // 3) head/neck: independent of torso; torso follows the head a beat later; loose parts (hat, hair) trail
      let hyaw = 0; if (focus && n !== focus) { const f = CH[focus], dx = f.position.x - c.position.x, dz = f.position.z - c.position.z, ang = Math.atan2(dx, dz) - c.rotation.y; hyaw = Math.max(-.75, Math.min(.75, Math.atan2(Math.sin(ang), Math.cos(ang)))) * .8; }
      const nodT = !speaker ? Math.max(0, S0(tt * 1.15 + 1.3) - .86) * 7 : 0, talkEnv = speaker ? Math.max(0, S0(tt * 3.3) * S0(tt * 1.1 + 2)) : 0;
      const hd = tm => { const pitch = (emo.hp || 0) + .07 * S0(tm * .9 + ph) + nodT * .16 * S0(tm * 9) + talkEnv * .07 * S0(tm * 6.5), yaw = hyaw * sm2(cl(u * 3)) + .09 * S0(tm * .5 + ph * 2) + (E0 === 'wink' ? 0 : 0), roll = (emo.hz || 0) + .035 * S0(tm * .7 + ph); return [pitch, yaw, roll]; };
      const H0 = hd(tt), H1 = hd(tt - .08); if (U.headPose) U.headPose(H0[0], H0[1], H0[2], H1[0] * 1.2, H1[1] * 1.1, H1[2] * 1.3);
      if (tq && !walking) tq.rotation.y = hd(tt - .22)[1] * .3;
    }
  }
  for (const r of ctx.reach) { const c = CH[r.n]; c.updateMatrixWorld(true); const lp = c.userData.armG[r.h].parent.worldToLocal(r.P.clone()), a = ctx.arms[r.n][r.h]; ctx.arms[r.n][r.h] = [mix(a[0], lp.x, r.w), mix(a[1], lp.y, r.w), mix(a[2], lp.z, r.w), a[3], a[4], r.hp || a[5]]; if (r.w > .5) ctx.arms[r.n][r.h]._lk = 1; }
  for (const [ni, n] of NM.entries()) { const c = CH[n]; c.userData.set(ctx.ex[n][0], t + ni * 1.37, ctx.ex[n][1] || 0); const a = ctx.arms[n]; if (!a[0]._lk) a[0][1] += .02 * sn(.6, 1); if (!a[1]._lk) a[1][1] += .02 * sn(.7, 2); c.userData.arm(0, ...a[0]); c.userData.arm(1, ...a[1]); }
  for (const n of NM) CH[n].updateMatrixWorld(true); for (const j of ctx.propJobs) j();
  SCN_ANIM[sc] && SCN_ANIM[sc](t);
  const ids = sh.tg === 'all' ? NM.filter(n => CH[n].visible) : sh.tg.split('');
  const HP = n => { const c = CH[n]; return [c.position.x, c.position.y + HEAD[n] * (c.scale.y || 1) - .15, c.position.z]; };
  let cx = 0, cy = 0, cz = 0; ids.forEach(n => { const q = HP(n); cx += q[0]; cy += q[1]; cz += q[2]; }); cx /= ids.length; cy /= ids.length; cz /= ids.length; if (sh.tg === 'all') cy -= .4;
  if (sh.tg2) { const q = HP(sh.tg2[0]), w = ez(cl((u - sh.tg2[1]) / (sh.tg2[2] - sh.tg2[1]))); cx = mix(cx, q[0], w); cy = mix(cy, q[1], w); cz = mix(cz, q[2], w); }
  const dm = sh.tg === 'all' ? 1 : ids.length === 1 ? 1.32 : 1.15, d = dm * mix(sh.d[0], sh.d[1], e), hh = mix(sh.h[0], sh.h[1], e), an = mix(sh.an[0], sh.an[1], e); let fov = mix(sh.f[0], sh.f[1], e);
  let P = [cx + S0(an) * d, cy + hh, cz + Math.cos(an) * d], Lk = [cx, cy, cz];
  if (sh.ots) { const o = HP(sh.ots), vx = cx - o[0], vz = cz - o[2], vl = Math.hypot(vx, vz) || 1, nx = vx / vl, nz = vz / vl; P = [o[0] - nx * 1.5 - nz * 1.5, o[1] + .5, o[2] - nz * 1.5 + nx * 1.5]; }
  if (sh.dy) { cy += sh.dy; Lk[1] = cy; P[1] = cy + hh; }
  if (sh.camf) { const r = sh.camf(u, ctx, t); P = r.p.slice(); Lk = r.l.slice(); fov = r.f; }
  if (sh.kick != null && u > sh.kick) { const a = .06 * Math.exp(-(u - sh.kick) * 14); P[0] += a * S0(t * 61); P[1] += a * S0(t * 53 + 1); }
  if (sh.shake) { const a = sh.shake; P[0] += a * (S0(t * 23.1) + .6 * S0(t * 41.7)); P[1] += a * (S0(t * 19.3 + 1) + .6 * S0(t * 37.1)); Lk[0] += a * .7 * S0(t * 17.7 + 2); Lk[1] += a * .7 * S0(t * 21.9 + 3); }
  if (CO) { gS.children.forEach(ch => { if (ch.isLight || ch.isCamera || ch === AL.floor || Object.values(CH).includes(ch) || Object.values(AL.shd).includes(ch)) return; if (ch.visible) { ch.visible = false; window.__hid.push(ch); } });
    const vs = NM.filter(n => CH[n].visible); let x0 = 1e9, x1 = -1e9, z0 = 0, top = 0; vs.forEach(n => { const c = CH[n], sc2 = c.scale.y || 1; x0 = Math.min(x0, c.position.x - 1.0); x1 = Math.max(x1, c.position.x + 1.0); z0 += c.position.z / vs.length; top = Math.max(top, c.position.y + (HEAD[n] + 1.05) * sc2); });
    const fv = 34, tn = Math.tan(fv * Math.PI / 360), asp = W / H, wd = x1 - x0, dd = 1.16 * Math.max((top + .2) / 2 / tn, wd / 2 / (tn * asp)), cxm = (x0 + x1) / 2; P = [cxm + Math.sin(.28) * dd, (top + .2) / 2 - .1, z0 + Math.cos(.28) * dd]; Lk = [cxm, (top + .2) / 2 - .1, z0]; fov = fv; }
  { const dc = new URLSearchParams(location.search).get('cam'); if (dc) { const q = dc.split(',').map(Number); P = [q[0], q[1], q[2]]; Lk = [q[3], q[4], q[5]]; fov = q[6] || 40; } } const cam = { p: P, l: Lk, fov }; shot.a = cam; shot.b = cam; const BGO = !!new URLSearchParams(location.search).get('bg'); shot.label = (CO || BGO) ? '' : sh.cap; shot.fgOn = false; shot.sharp = !QP.get('dof'); shot.ap = +QP.get('dof') || shot.ap; shot.tag = (!CO && !BGO && sh.tag) || null; shot.tagA = sh.tag ? 1 - ez(cl((u - .78) / .22)) : 0;
  // ---- v24 background-only preview (?bg=1): every character (leads, extras, held props, shadow discs) hidden; assets untouched ----
  if (new URLSearchParams(location.search).get('bg')) { scene.traverse(o => { if (o.userData && o.userData.arm && o.userData.set && o.userData.hold) o.visible = false; }); for (const n of NM) if (AL.shd[n]) AL.shd[n].visible = false; }
  return window.renderShow(k); };
// ESCOBAR_BEGIN
const ESC = (() => {
  const base = { stick: true, flat: true, outfit: 'plain', skin: '#e2cdb0', sleeve: '#2a2a30', cuff: '#2a2a30', pants: '#2c3e66', expr: 'bored' };
  const mk = o => makeChar({ ...base, ...o });
  const P = mk({ bodyW: 1.02, legExt: .65, headS: 1.02, scale: 1.0, cloth: 'sweater', suit: '#6f8796', shirt: '#6f8796', accent: '#e8e4d4', hair: '#15100c', mustache: true, skin: '#e0c3a0', pants: '#2c3a5a', sleeve: '#6f8796', cuff: '#6f8796' });
  const O = mk({ bodyW: 1.0, legExt: .8, headS: 1.0, scale: 1.04, cloth: 'suit', suit: '#3f4a5e', shirt: '#eef0f3', accent: '#8a2a30', hair: '#8a8a88', glasses: true, pants: '#2c3444', sleeve: '#3f4a5e', cuff: '#3f4a5e' });
  const S = mk({ bodyW: 1.1, legExt: .7, headS: 1.0, scale: 1.03, cloth: 'suit', suit: '#4a5a38', shirt: '#3f4d2e', accent: '#c9b24a', hair: '#2a1c14', hatType: 'hard', hatColor: '#46563a', pants: '#3a4630', sleeve: '#4a5a38', cuff: '#4a5a38' });
  const G = mk({ bodyW: .98, legExt: .55, headS: 1.0, scale: .98, cloth: 'sweater', suit: '#b88a4a', shirt: '#b88a4a', accent: '#e8e0c8', hair: '#2a1c14', mustache: true, hatType: 'flat', hatColor: '#2a2a2e', pants: '#3a3a44', sleeve: '#b88a4a', cuff: '#b88a4a' });
  const H = mk({ bodyW: 1.08, legExt: .75, headS: 1.0, scale: 1.0, cloth: 'sweater', suit: '#8a3a3a', shirt: '#8a3a3a', accent: '#e8e0c8', hair: '#3a2418', glasses: true, pants: '#2a2a32', sleeve: '#8a3a3a', cuff: '#8a3a3a' });
  const M = mk({ bodyW: 1.12, legExt: .5, headS: 1.0, scale: 1.0, cloth: 'coat', suit: '#5a4630', shirt: '#5a4630', accent: '#d8d0b8', hair: '#7a7a78', pants: '#5a4630', sleeve: '#5a4630', cuff: '#5a4630' });
  const L = mk({ bodyW: 1.06, legExt: .7, headS: 1.0, scale: 1.02, cloth: 'suit', suit: '#2c4a3c', shirt: '#d8e0d8', accent: '#c9b24a', hair: '#2a1c14', hatType: 'flat', hatColor: '#2c4a3c', pants: '#22382e', sleeve: '#2c4a3c', cuff: '#2c4a3c' });
  return { P, O, S, G, H, M, L };
})();
window.__es = ESC; for (const n of ['P', 'O', 'S', 'G', 'H', 'M', 'L']) ESC[n].userData._hold = 'null';

const ES = {};
window.renderEscobar = (t) => {
  const CH = ESC, NM = ['P', 'O', 'S', 'G', 'H', 'M', 'L'], S0 = Math.sin, ez = x => x * x * (3 - 2 * x), cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, u) => a + (b - a) * u;
  const pulse = (u, a, b, c2, d) => ez(cl((u - a) / (b - a))) * (1 - ez(cl((u - c2) / (d - c2))));
  const HEAD = { P: 2.80, O: 2.98, S: 2.87, G: 2.70, H: 2.88, M: 2.76, L: 2.87 };
  const REST = [[-.5, .78, .14], [.5, .78, .14]];
  const DUR = (() => { const d = new URLSearchParams(location.search).get('dur'); const q = d ? d.split(',').map(Number) : null; return q && q.length === 21 ? q : [3,2.6,2.6,2.8,2.4,2.6,2.4,2.4,2.6,2.8,2.6,2.8,2.8,2.8,2.8,3,2.6,2.2,3.2,3,3.4]; })(), TOT = DUR.reduce((a, b) => a + b, 0);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z), jit = (t, a = 1) => a * (S0(t * 17) + .6 * S0(t * 29 + 1));
    const WG = () => WEST.esc_gate.g.userData, WL = () => WEST.esc_lounge.g.userData, WRm = () => WEST.esc_room.g.userData;
  const ZB = -3.9;

  const flAim = (F, pos, yaw, pitch) => { F.cone.position.set(pos[0], pos[1], pos[2]); F.cone.rotation.set(0, yaw, pitch); F.cone.visible = true; F.spot.intensity = 14; };
  const SH = [
    /* 1 */ { sc: 'esc_gate', tg: 'P', d: [4.4, 3.4], h: [.15, .1], an: [.12, -.05], f: [40, 36], tag: 'LA CATEDRAL, 1991', cap: 'IN 1991, COLOMBIA\'S MOST WANTED MAN WALKED INTO PRISON. ON PURPOSE', cast: { P: [0, -2.5, 0] }, act: (u, c, t) => { c.ex.P = ['smugSide', 0]; c.arms.P[0] = [-.4, .8, .2]; } },
    /* 2 */ { sc: 'esc_room', tg: 'PO', d: [8.6, 7.4], h: [.4, .5], an: [.1, -.1], f: [50, 46], cap: 'HIS ONE CONDITION: NEVER BE SENT TO AMERICA', cast: { P: [-1.6, -3.2, .25], O: [1.6, -3.2, -.25] }, act: (u, c, t) => { c.ex.P = ['grit', 0]; c.ex.O = ['bored', 0]; } },
    /* 3 */ { sc: 'esc_room', tg: 'P', d: [4.6, 3.7], h: [.1, .2], an: [.3, .05], f: [42, 36], cap: 'THE DEAL: SURRENDER, SERVE ABOUT FIVE YEARS, IN A PRISON HE PICKED', cast: { P: [0, -3.4, 0], O: [3.0, -4.6, -.3] }, act: (u, c, t) => { c.ex.P = ['smug', 0]; c.ex.O = ['worry', 0]; } },
    /* 4 */ { sc: 'esc_gate', tg: 'P', camf: (u, c, t) => { const e = ez(u); return { p: [mix(-8, 3, e), mix(2.2, 3.0, e), mix(11, 8.5, e)], l: [mix(-1, 1.5, e), 3.4, -6], f: mix(54, 46, e) }; }, d: [1, 1], h: [0, 0], an: [0, 0], f: [50, 50], cap: 'HE BUILT IT HIMSELF ON A MOUNTAIN ABOVE MEDELLIN. LA CATEDRAL', cast: {}, act: (u, c, t) => { } },
    /* 5 */ { sc: 'esc_gate', tg: 'GH', d: [8.0, 6.8], h: [.3, .5], an: [-.2, .1], f: [50, 44], cap: 'HIS OWN MEN WERE HIRED AS THE GUARDS', cast: { G: [-1.8, -2.6, .25], H: [1.8, -2.6, -.25] }, act: (u, c, t) => { c.ex.G = ['smugSide', 0]; c.ex.H = ['smug', 0]; c.arms.G[0] = [-.5, .9, .2]; } },
    /* 6 */ { sc: 'esc_yard', tg: 'PG', d: [11, 9.6], h: [.9, 1.3], an: [.18, -.1], f: [54, 50], cap: 'REPORTS SAY IT HAD A SOCCER FIELD, A WATERFALL AND A BAR', cast: { P: [1.0, -3.4, -.2], G: [-2.2, -4.0, .3] }, act: (u, c, t) => { c.ex.P = ['grin', 0]; c.ex.G = ['smug', 0]; } },
    /* 7 */ { sc: 'esc_lounge', tg: 'HPG', d: [9.4, 8.2], h: [.5, .6], an: [-.12, .1], f: [52, 48], cap: 'VISITORS CAME AND WENT. THE BUSINESS NEVER STOPPED', cast: { H: [-2.2, -3.2, .3], P: [.1, -3.5, 0], G: [2.3, -3.2, -.3] }, act: (u, c, t) => { c.ex.H = ['grin', 0]; c.ex.P = ['smugSide', 0]; c.ex.G = ['smug', 0]; } },
    /* 8 */ { sc: 'esc_hill', tg: 'SO', d: [8.2, 7.0], h: [.4, .6], an: [.15, -.1], f: [50, 46], cap: 'THE GOVERNMENT WATCHED. THE PRESSURE GREW', cast: { S: [-1.5, -3, .25], O: [1.6, -3, -.25] }, act: (u, c, t) => { c.ex.S = ['bored', 0]; c.ex.O = ['think', 0]; } },
    /* 9 */ { sc: 'esc_room', tg: 'O', d: [4.8, 3.8], h: [.1, .2], an: [-.3, -.05], f: [42, 36], cap: 'THIRTEEN MONTHS IN, THEY DECIDED TO MOVE HIM', cast: { O: [0, -3.4, 0] }, act: (u, c, t) => { c.ex.O = ['worry', 0]; c.arms.O[1] = [.6, 1.3, .5]; } },
    /* 10 */ { sc: 'esc_lounge', tg: 'OP', d: [7.0, 5.4], h: [.3, .4], an: [.1, -.12], f: [48, 40], kick: .3, cap: 'AN OFFICIAL CAME TO DELIVER THE NEWS. ESCOBAR DID NOT TAKE IT WELL', cast: { O: [-1.5, -3.3, .3], P: [1.5, -3.3, -.3] }, act: (u, c, t) => { c.ex.O = ['worry', 0]; c.ex.P = ['grit', 0]; const s = Math.sin(t * 14) * .06 * Math.min(1, u * 3); c.arms.P[0] = [.6 + s, 1.4, .5]; c.arms.P[1] = [.6 - s, 1.5, .4]; } },
    /* 11 */ { sc: 'esc_hill', tg: 'SL', d: [10, 8.4], h: [.7, 1.1], an: [-.15, .1], f: [54, 50], shake: .01, cap: 'THE ARMY SURROUNDED THE MOUNTAIN', cast: { S: [-1.8, -3.2, .3], L: [1.8, -3.2, -.3] }, act: (u, c, t) => { c.ex.S = ['grit', 0]; c.ex.L = ['grit', 0]; } },
    /* 12 */ { sc: 'esc_lounge', tg: 'S', d: [5.0, 4.0], h: [.0, .2], an: [.3, .05], f: [42, 36], cap: 'WHEN THEY FINALLY GOT INSIDE, HE WAS GONE', cast: { S: [-.4, -3.0, .2] }, act: (u, c, t) => { c.ex.S = [u < .3 ? 'think' : 'shock', 0]; c.arms.S[1] = [.7, 1.5, .5]; } },
    /* 13 */ { sc: 'esc_forest', tg: 'P', d: [8.4, 7.6], h: [.5, .6], an: [.2, -.1], f: [50, 46], cap: 'HE SLIPPED OUT THE BACK, INTO THE WOODS', cast: { P: [-3.2, -3.4, 1.3] }, act: (u, c, t) => { c.walk('P', 0, -3.2 + 6.4 * u, -3.4, 1.8, false, 1); c.ex.P = ['worry', 0]; } },
    /* 14 */ { sc: 'esc_gate', tg: 'P', gate: 1, camf: (u, c, t) => { const e = ez(u); return { p: [mix(.5, .2, e), mix(2.6, 2.4, e), mix(9, 3.6, e)], l: [0, 2.6, -8], f: mix(46, 40, e) }; }, d: [1, 1], h: [0, 0], an: [0, 0], f: [44, 44], cap: 'THE TOUGHEST PRISON IN COLOMBIA HAD BEEN BUILT WITH AN EXIT', cast: {}, act: (u, c, t) => { } },
    /* 15 */ { sc: 'esc_forest', tg: 'P', d: [6.4, 5.2], h: [.3, .4], an: [-.2, .1], f: [46, 40], cap: 'SIXTEEN MONTHS ON THE RUN', cast: { P: [3.2, -3.3, -1.3] }, act: (u, c, t) => { c.walk('P', 0, 3.2 - 6.4 * u, -3.3, 3.4, true, -1); c.ex.P = ['worry', 0]; } },
    /* 16 */ { sc: 'esc_roof', tg: 'LP', d: [9.2, 8.0], h: [.7, .9], an: [.12, -.1], f: [52, 48], tag: 'DECEMBER 1993', cap: 'DECEMBER 1993. POLICE FOUND HIM ON A MEDELLIN ROOFTOP', cast: { L: [-1.7, -3.1, .3], P: [1.7, -3.3, -.3] }, act: (u, c, t) => { c.ex.L = ['grit', 0]; c.ex.P = ['worry', 0]; c.arms.L[0] = [-.5, .9, .3]; } },
    /* 17 */ { sc: 'esc_roof', tg: 'P', camf: (u, c, t) => { const e = ez(u); return { p: [mix(2, 4, e), mix(2.4, 5.4, e), mix(7, 10, e)], l: [mix(-1, 1, e), mix(3, 5, e), -22], f: mix(46, 54, e) }; }, d: [1, 1], h: [0, 0], an: [0, 0], f: [50, 50], cap: 'HE WAS SHOT DEAD THE DAY AFTER HIS 44TH BIRTHDAY', cast: {}, act: (u, c, t) => { } },
    /* 18 */ { sc: 'esc_monk', tg: 'M', d: [7.0, 6.0], h: [.5, .8], an: [-.2, .1], f: [50, 44], cap: 'HIS PRISON BECAME A MONASTERY', cast: { M: [-2.6, -3.3, 1.2] }, act: (u, c, t) => { c.walk('M', 0, -2.6 + 5.2 * u, -3.3, 1.4, false, 1); c.ex.M = ['smug', 0]; c.arms.M[0] = [-.2, .6, .3]; } },
    /* 19 */ { sc: 'esc_gate', tg: 'P', camf: (u, c, t) => { const e = ez(u); return { p: [mix(-1.6, 1.0, e), mix(3.6, 3.8, e), mix(7.5, 6.0, e)], l: [0, 5.3, -6], f: mix(38, 32, e) }; }, d: [1, 1], h: [0, 0], an: [0, 0], f: [36, 36], cap: 'SO WHO WAS REALLY LOCKED INSIDE LA CATEDRAL?', cast: {}, act: (u, c, t) => { } },
    /* 20 */ { sc: 'esc_room', tg: 'OP', d: [8.2, 6.8], h: [.3, .3], an: [-.1, .1], f: [46, 42], cap: 'THE MAN... OR THE GOVERNMENT?', cast: { O: [-1.2, -3.4, .25], P: [1.2, -3.4, -.25] }, act: (u, c, t) => { c.ex.O = ['smugSide', 0]; c.ex.P = ['think', 0]; } },
    /* 21 */ { sc: 'photo_key', tg: 'G', d: [7.2, 7.2], h: [.2, .2], an: [0, 0], f: [40, 40], cast: { G: [0, -2.5, 0] }, act: (u, c, t) => { c.ex.G = ['neutral', 0]; } },
  ];
  { let acc = 0; SH.forEach((s, q) => { s.t = acc; acc += DUR[q]; }); window.__esCuts = SH.map(s => s.t); window.__esTot = TOT; }

  let i = SH.length - 1; while (SH[i].t > t) i--; const sh = SH[i], dur = (SH[i + 1] ? SH[i + 1].t : TOT) - sh.t, u = cl((t - sh.t) / dur), e = ez(u), sn = (f, ph = 0) => S0(t * 6.283 * f + ph);
  const sc = sh.sc, k = SCN_IDX[sc], shot = showShots[k], gS = shot.g;
  window.__noAvoid = !!new URLSearchParams(location.search).get('noavoid');
  window.__oldGait = !!new URLSearchParams(location.search).get('oldgait');
  const CO = new URLSearchParams(location.search).get('chars'); if (window.__hid) window.__hid.forEach(q => q.visible = true); window.__hid = [];
  if (!sk.charbg) sk.charbg = skyTex('#a4acb5', '#a4acb5', '#a4acb5'); shot._bg0 ??= shot.bg; shot._look0 ??= shot.look; shot.bg = CO ? 'charbg' : shot._bg0; shot.look = CO ? 'hall' : shot._look0;
  if (!ES.floor) { ES.floor = new THREE.Mesh(new THREE.CircleGeometry(40, 48), new THREE.MeshBasicMaterial({ color: '#8d959e' })); ES.floor.rotation.x = -Math.PI / 2; ES.floor.position.y = -.005; }
  ES.floor.visible = !!CO; gS.add(ES.floor);
  const ctx = { ex: {}, arms: {}, gait: {} }; for (const n of NM) { ctx.ex[n] = ['bored', 0]; ctx.arms[n] = [REST[0].slice(), REST[1].slice()]; ctx[n] = CH[n]; }
  // ---- v23 interactions: world-space hand targets + deterministic prop transfer (no teleport / no duplicate / no float) ----
  ctx.reach = []; ctx.propJobs = [];
  ctx.reachHand = (n, h, P, w, hp) => { if (w > .001) ctx.reach.push({ n, h, P, w, hp }); };
  const _ws = new THREE.Vector3(), _q = new THREE.Quaternion();
  const putWorld = (obj, parent, pos, quat, wsFix) => { parent.updateWorldMatrix(true, false); if (obj.parent !== parent) parent.add(obj); const m = new THREE.Matrix4().compose(pos, quat, wsFix); const l = parent.matrixWorld.clone().invert().multiply(m); l.decompose(obj.position, obj.quaternion, obj.scale); };
  const gripWorld = (obj, parent) => { parent.updateWorldMatrix(true, false); const m = parent.matrixWorld.clone().multiply(new THREE.Matrix4().compose(obj.userData.grip.p, obj.userData.grip.q, obj.userData.grip.s)), p = new THREE.Vector3(), q = new THREE.Quaternion(); m.decompose(p, q, new THREE.Vector3()); return [p, q]; };
  // hand-to-hand object transfer. g/gh = giver + hand, r/rh = receiver + hand, M = world meeting point, T = timeline (in shot-u)
  ctx.handoff = (g, gh, r, rh, M, T, u, hpG, hpR) => {
    const e = CH[r].position.clone().sub(CH[g].position).setY(0).normalize(), off = T.off || .12, G = M.clone().addScaledVector(e, -off), R = M.clone().addScaledVector(e, off);
    const env = (a, b, c2, d) => ez(cl((u - a) / (b - a))) * (1 - ez(cl((u - c2) / (d - c2))));
    const wG = env(T.g0, T.g1, T.gr0, T.gr1), wR = env(T.r0, T.r1, T.rr0, T.rr1);
    ctx.reachHand(g, gh, G, wG, hpG || [.7, .4, .6]); ctx.reachHand(r, rh, R, wR, hpR || [.7, .4, .6]);
    ctx.propJobs.push(() => { const pg = CH[g].userData.propG[gh], pr_ = CH[r].userData.propG[rh], obj = pg.children[0] || pr_.children[0]; if (!obj) return; if (!obj.userData.grip) obj.userData.grip = { p: obj.position.clone(), q: obj.quaternion.clone(), s: obj.scale.clone() };
      CH[g].userData.syncProp(gh); CH[r].userData.syncProp(rh); CH[g].updateMatrixWorld(true); CH[r].updateMatrixWorld(true);
      const after = u >= T.x, par = after ? pr_ : pg, gw = gripWorld(obj, par); par.updateWorldMatrix(true, false); if (!ctx._wsFix) { pg.updateWorldMatrix(true, false); const sg = new THREE.Vector3(); pg.matrixWorld.decompose(new THREE.Vector3(), new THREE.Quaternion(), sg); ctx._wsFix = sg.multiply(obj.userData.grip.s); } const wsFix = ctx._wsFix; // one world size for the whole exchange
      const X = e.clone(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3().crossVectors(X, Y), hq = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
      // hold pose: prop centred on the meeting point between both hands, long axis along the hand-to-hand line
      const mid = G.clone().add(R).multiplyScalar(.5).setY(M.y); const sIn = ez(cl((u - T.h0) / (T.h1 - T.h0))), sOut = after ? ez(cl((u - T.x) / (T.x2 - T.x))) : 0;
      let pos, quat; if (!after) { pos = gw[0].clone().lerp(mid, sIn); quat = gw[1].clone().slerp(hq, sIn); } else { pos = mid.clone().lerp(gw[0], sOut); quat = hq.clone().slerp(gw[1], sOut); }
      putWorld(obj, par, pos, quat, wsFix); }); };
  // handshake: both hands to one shared world point (pumps together), separation = hand diameter so palms visibly touch
  ctx.propScale = (n, h, ws) => { const o = CH[n].userData.propG[h].children[0]; if (o) o.scale.setScalar(ws / (CH[n].scale.y || 1)); }; // keep an object's world size equal across a cut
  ctx.shake = (a, ah, b, bh, M, T, u, hp) => {
    const e = CH[b].position.clone().sub(CH[a].position).setY(0).normalize(), off = T.off || .06;
    const env = ez(cl((u - T.s0) / (T.s1 - T.s0))) * (1 - ez(cl((u - T.e0) / (T.e1 - T.e0)))), pump = u > T.s1 && u < T.e0 ? Math.sin((u - T.s1) / (T.e0 - T.s1) * Math.PI * 2 * (T.n || 3)) * (T.amp || .05) * Math.min(1, (u - T.s1) / .06, (T.e0 - u) / .06) : 0;
    const P0 = M.clone(); P0.y += pump; ctx.reachHand(a, ah, P0.clone().addScaledVector(e, -off), env, hp || [.55, .35, 0]); ctx.reachHand(b, bh, P0.clone().addScaledVector(e, off), env, hp || [.55, .35, 0]); };
  const fy = 0;
  if (!ES.shd) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), gr = x.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(0,0,0,.75)'); gr.addColorStop(.6, 'rgba(0,0,0,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); const tx = new THREE.CanvasTexture(cv); ES.shd = {}; for (const n of NM) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.rotation.x = -Math.PI / 2; m.renderOrder = 2; ES.shd[n] = m; } }
  for (const n of NM) { const c = CH[n], sp = sh.cast[n]; if (sp) { gS.add(c); c.visible = true; c.position.set(sp[0], 0, sp[1]); c.rotation.set(0, sp[2] + .03 * sn(.3, n.length), 0); gS.add(ES.shd[n]); ES.shd[n].visible = true; ES.shd[n].position.set(sp[0], .012, sp[1]); const z = 1.5; ES.shd[n].scale.set(z, z, 1); } else if (ctx.walkers && ctx.walkers.has(n)) { } else { c.visible = false; ES.shd[n].visible = false; } }
  const walkSet = new Set();
  ctx.walk = (n, ph, x, z, spd, run = false, faceX = 0) => { const c = CH[n]; walkSet.add(n); gS.add(c); c.visible = true; gS.add(ES.shd[n]); ES.shd[n].visible = true; ES.shd[n].position.set(x, .012, z); ES.shd[n].scale.set(1.5, 1.5, 1); c.position.set(x, 0, z); const U = c.userData, dist = ((faceX < 0 ? -x : x) + ph * .37) / (c.scale.y || 1); c.rotation.set(0, faceX ? (faceX > 0 ? 1.45 : -1.45) : 0, 0);
    if (!window.__oldGait && U.gait && U.gait(dist, { run, k: faceX ? 1 / Math.tan(faceX > 0 ? 1.45 : -1.45) : 0 })) { const A = U.gaitArms; ctx.arms[n][0] = A[0].slice(); ctx.arms[n][1] = A[1].slice(); }
    else { const g = t * spd * 3.3 + ph, amp = run ? .8 : .55; c.rotation.z = .05 * S0(g); c.position.y += .015 * Math.abs(S0(g)); for (const L of (U.legs || [])) { const sw = amp * S0(g + (L.s > 0 ? 0 : Math.PI)), lift = .1 * Math.max(0, Math.cos(g + (L.s > 0 ? 0 : Math.PI))), ext = L.ext || 0, hipY = .47 + ext, Ll = .43 + ext; L.l.rotation.x = -sw; L.l.position.set(L.b.l.x, hipY - Math.cos(sw) * (.23 + ext / 2) + lift * .6, Math.sin(sw) * (.23 + ext / 2)); L.cuff.position.set(L.b.cuff.x, hipY - Math.cos(sw) * Ll * .96 + lift, Math.sin(sw) * Ll * .96); L.f.position.set(L.b.f.x, L.b.f.y + lift, L.b.f.z + Math.sin(sw) * Ll); L.sole.position.set(L.b.sole.x, lift, L.b.sole.z + Math.sin(sw) * Ll); } ctx.arms[n][0] = [-.5, 1.0 + .25 * S0(g), .25 + .3 * S0(g)]; ctx.arms[n][1] = [.5, 1.0 + .25 * S0(g + 3.14), .25 + .3 * S0(g + 3.14)]; }
    ctx.gait[n] = true; };
  // held props
  for (const n of NM) { const w = (sh.hold || {})[n], key = JSON.stringify(w || null); if (CH[n].userData._hold !== key) { CH[n].userData.hold(0, null); CH[n].userData.hold(1, null); if (w) CH[n].userData.hold(w[0], w[1]); CH[n].userData._hold = key; } }
  { const gg = WG(); const op = (typeof sh.gate === 'number') ? sh.gate : 0; gg.gp[0].rotation.y = -op * 1.3; gg.gp[1].rotation.y = op * 1.3; }
  sh.act(u, ctx, t);
  for (const n of NM) if (!ctx.gait[n]) { const U = CH[n].userData; if (U.legsRest) U.legsRest(); else for (const L of (U.legs || [])) { L.l.rotation.x = 0; L.l.position.set(L.b.l.x, L.b.l.y, L.b.l.z); L.cuff.position.copy(L.b.cuff); L.f.position.copy(L.b.f); L.sole.position.copy(L.b.sole); } }
  // ===== v19 "alive" layer: gestures for idle hands, independent head/neck, torso counter-motion, weight shift, blinks, emotion body language =====
  { const sm2 = x => x * x * (3 - 2 * x), back = x => { const c1 = 1.2, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
    const POSE = { rest: REST, explain: [[-.6, 1.0, .5], [.6, 1.1, .62]], emph: [[-.5, .8, .2], [.58, 1.38, .72]], emph2: [[-.58, 1.3, .66], [.5, .82, .2]], shrug: [[-.82, 1.12, .25], [.82, 1.12, .25]], hips: [[-.66, .86, -.04], [.66, .86, -.04]], chin: [[-.5, .8, .2], [.16, 1.56, .5]], cross: [[.3, .98, .52], [-.3, .92, .56]], clasp: [[-.16, .98, .56], [.16, .98, .56]], scratch: [[-.5, .8, .2], [.32, 2.05, .3]], open: [[-.78, .98, .42], [.78, .98, .42]], tuck: [[-.4, .9, .35], [.4, .9, .35]] };
    const SPK = ['explain', 'emph', 'open', 'emph2', 'shrug', 'explain', 'hips', 'emph'], LIS = ['rest', 'clasp', 'rest', 'chin', 'rest', 'cross', 'rest', 'tuck', 'rest', 'hips', 'rest', 'scratch'];
    const EMO = { laugh: { lean: -.16, hp: -.16, bob: .05, f: 14 }, grin: { lean: -.05, hp: -.06, bob: .015, f: 7 }, happy: { lean: -.03, hp: -.05, bob: .01, f: 5 }, scared: { lean: -.2, hp: -.14, shake: .02, f: 32 }, shock: { lean: -.22, hp: -.16, shake: .006, f: 38 }, awe: { lean: -.1, hp: -.2 }, sad: { lean: .16, hp: .3, hz: .06 }, worry: { lean: .07, hp: .1, hz: .07 }, angry: { lean: .12, hp: .06, shake: .007, f: 30 }, grit: { lean: .14, hp: .05, shake: .005, f: 30 }, smug: { lean: -.06, hp: -.1, hz: -.1 }, smugSide: { lean: -.05, hp: -.08, hz: .12 }, think: { lean: .04, hp: .12, hz: .08 }, wink: { hz: .1, hp: -.06 }, squintWink: { hz: .1, hp: -.06 } };
    const hsh = n => { let h = 0; for (const ch of n) h = (h * 31 + ch.charCodeAt(0)) % 997; return h / 997; };
    const focus = ['F', 'J', 'C', 'G', 'A'].includes(sh.tg) && sh.tg.length === 1 ? sh.tg : null;
    for (const n of NM) { const c = CH[n]; if (!c.visible) continue; const U = c.userData, ph = hsh(n) * 40, tt = t + ph, walking = !!ctx.gait[n], seatless = true, speaker = focus ? n === focus : n === 'F', E0 = ctx.ex[n][0], emoT = EMO[E0] || {};
      const ES = (U._emo ??= { t: -9, v: {} }); { const dtm = t - ES.t, kk = dtm > 0 && dtm < .12 ? 1 - Math.exp(-dtm * 7) : 1; for (const kq of ['lean', 'hp', 'hz', 'bob', 'shake', 'f']) ES.v[kq] = (ES.v[kq] ?? 0) + ((emoT[kq] || 0) - (ES.v[kq] ?? 0)) * kk; ES.t = t; } const emo = ES.v;
      // 1) hand gestures for hands the shot script left at rest (never touches hands that hold props or were animated by the shot)
      if (!walking) { const per = speaker ? 1.5 : 2.9, lib = speaker ? SPK : LIS, ti = (tt + ph) / per, i0 = Math.floor(ti), fr = ti - i0, pa = POSE[lib[((i0 - 1) % lib.length + lib.length) % lib.length]], pb = POSE[lib[((i0) % lib.length + lib.length) % lib.length]], k = fr < .3 ? back(fr / .3) : 1, amt = cl((speaker ? 1 : .8) * (1 - .0 * fr));
        for (const h of [0, 1]) { const a = ctx.arms[n][h]; const touched = a[0] !== REST[h][0] || a[1] !== REST[h][1] || a[2] !== REST[h][2]; const hold = (sh.hold || {})[n]; if (touched || (hold && hold[0] === h)) continue; const lo = pa[h], hi = pb[h]; for (let q = 0; q < 3; q++) a[q] = lo[q] + (hi[q] - lo[q]) * k; a[1] += .03 * S0(tt * 5.3 + h) * (speaker ? 1 : .3); a[2] += .03 * S0(tt * 4.1 + h * 2) * (speaker ? 1 : .3); } }
      // 2) body: breathing, weight shift, emotion language
      const tq = U.torso, sw = S0(tt * .55) * .5 + S0(tt * .23 + 1) * .5, bf = (emo.f || 0), bob = (emo.bob || 0) * Math.abs(S0(tt * (bf || 6))), lean = (emo.lean || 0) + .015 * S0(tt * 1.3);
      if (tq) { tq.rotation.x = walking ? (U.gaitLean || 0) : lean; tq.rotation.z = walking ? (U.gaitRoll || 0) : .025 * sw + (emo.hz || 0) * .3; tq.rotation.y = walking ? (U.gaitTwist || 0) : tq.rotation.y; tq.position.x = walking ? (U.gaitShift || 0) : .03 * sw; tq.position.y = (U.legs && U.legs[0] && U.legs[0].ext ? U.legs[0].ext : 0) + (walking ? (U.hipDrop || 0) : bob) + (emo.shake ? emo.shake * S0(tt * bf) : 0); tq.scale.set(1 - .006 * S0(tt * 2.1), 1 + .012 * S0(tt * 2.1), 1 - .006 * S0(tt * 2.1)); if (!walking) { c.rotation.z += .012 * sw; c.rotation.y += .04 * S0(tt * .4); } }
      // 3) head/neck: independent of torso; torso follows the head a beat later; loose parts (hat, hair) trail
      let hyaw = 0; if (focus && n !== focus) { const f = CH[focus], dx = f.position.x - c.position.x, dz = f.position.z - c.position.z, ang = Math.atan2(dx, dz) - c.rotation.y; hyaw = Math.max(-.75, Math.min(.75, Math.atan2(Math.sin(ang), Math.cos(ang)))) * .8; }
      const nodT = !speaker ? Math.max(0, S0(tt * 1.15 + 1.3) - .86) * 7 : 0, talkEnv = speaker ? Math.max(0, S0(tt * 3.3) * S0(tt * 1.1 + 2)) : 0;
      const hd = tm => { const pitch = (emo.hp || 0) + .07 * S0(tm * .9 + ph) + nodT * .16 * S0(tm * 9) + talkEnv * .07 * S0(tm * 6.5), yaw = hyaw * sm2(cl(u * 3)) + .09 * S0(tm * .5 + ph * 2) + (E0 === 'wink' ? 0 : 0), roll = (emo.hz || 0) + .035 * S0(tm * .7 + ph); return [pitch, yaw, roll]; };
      const H0 = hd(tt), H1 = hd(tt - .08); if (U.headPose) U.headPose(H0[0], H0[1], H0[2], H1[0] * 1.2, H1[1] * 1.1, H1[2] * 1.3);
      if (tq && !walking) tq.rotation.y = hd(tt - .22)[1] * .3;
    }
  }
  for (const r of ctx.reach) { const c = CH[r.n]; c.updateMatrixWorld(true); const lp = c.userData.armG[r.h].parent.worldToLocal(r.P.clone()), a = ctx.arms[r.n][r.h]; ctx.arms[r.n][r.h] = [mix(a[0], lp.x, r.w), mix(a[1], lp.y, r.w), mix(a[2], lp.z, r.w), a[3], a[4], r.hp || a[5]]; if (r.w > .5) ctx.arms[r.n][r.h]._lk = 1; }
  for (const [ni, n] of NM.entries()) { const c = CH[n]; c.userData.set(ctx.ex[n][0], t + ni * 1.37, ctx.ex[n][1] || 0); const a = ctx.arms[n]; if (!a[0]._lk) a[0][1] += .02 * sn(.6, 1); if (!a[1]._lk) a[1][1] += .02 * sn(.7, 2); c.userData.arm(0, ...a[0]); c.userData.arm(1, ...a[1]); }
  for (const n of NM) CH[n].updateMatrixWorld(true); for (const j of ctx.propJobs) j();
  SCN_ANIM[sc] && SCN_ANIM[sc](t);
  const ids = sh.tg === 'all' ? NM.filter(n => CH[n].visible) : sh.tg.split('');
  const HP = n => { const c = CH[n]; return [c.position.x, c.position.y + HEAD[n] * (c.scale.y || 1) - .15, c.position.z]; };
  let cx = 0, cy = 0, cz = 0; ids.forEach(n => { const q = HP(n); cx += q[0]; cy += q[1]; cz += q[2]; }); cx /= ids.length; cy /= ids.length; cz /= ids.length; if (sh.tg === 'all') cy -= .4;
  if (sh.tg2) { const q = HP(sh.tg2[0]), w = ez(cl((u - sh.tg2[1]) / (sh.tg2[2] - sh.tg2[1]))); cx = mix(cx, q[0], w); cy = mix(cy, q[1], w); cz = mix(cz, q[2], w); }
  const dm = sh.tg === 'all' ? 1 : ids.length === 1 ? 1.32 : 1.15, d = dm * mix(sh.d[0], sh.d[1], e), hh = mix(sh.h[0], sh.h[1], e), an = mix(sh.an[0], sh.an[1], e); let fov = mix(sh.f[0], sh.f[1], e);
  let P = [cx + S0(an) * d, cy + hh, cz + Math.cos(an) * d], Lk = [cx, cy, cz];
  if (sh.ots) { const o = HP(sh.ots), vx = cx - o[0], vz = cz - o[2], vl = Math.hypot(vx, vz) || 1, nx = vx / vl, nz = vz / vl; P = [o[0] - nx * 1.5 - nz * 1.5, o[1] + .5, o[2] - nz * 1.5 + nx * 1.5]; }
  if (sh.dy) { cy += sh.dy; Lk[1] = cy; P[1] = cy + hh; }
  if (sh.camf) { const r = sh.camf(u, ctx, t); P = r.p.slice(); Lk = r.l.slice(); fov = r.f; }
  if (sh.kick != null && u > sh.kick) { const a = .06 * Math.exp(-(u - sh.kick) * 14); P[0] += a * S0(t * 61); P[1] += a * S0(t * 53 + 1); }
  if (sh.shake) { const a = sh.shake; P[0] += a * (S0(t * 23.1) + .6 * S0(t * 41.7)); P[1] += a * (S0(t * 19.3 + 1) + .6 * S0(t * 37.1)); Lk[0] += a * .7 * S0(t * 17.7 + 2); Lk[1] += a * .7 * S0(t * 21.9 + 3); }
  if (CO) { gS.children.forEach(ch => { if (ch.isLight || ch.isCamera || ch === ES.floor || Object.values(CH).includes(ch) || Object.values(ES.shd).includes(ch)) return; if (ch.visible) { ch.visible = false; window.__hid.push(ch); } });
    const vs = NM.filter(n => CH[n].visible); let x0 = 1e9, x1 = -1e9, z0 = 0, top = 0; vs.forEach(n => { const c = CH[n], sc2 = c.scale.y || 1; x0 = Math.min(x0, c.position.x - 1.0); x1 = Math.max(x1, c.position.x + 1.0); z0 += c.position.z / vs.length; top = Math.max(top, c.position.y + (HEAD[n] + 1.05) * sc2); });
    const fv = 34, tn = Math.tan(fv * Math.PI / 360), asp = W / H, wd = x1 - x0, dd = 1.16 * Math.max((top + .2) / 2 / tn, wd / 2 / (tn * asp)), cxm = (x0 + x1) / 2; P = [cxm + Math.sin(.28) * dd, (top + .2) / 2 - .1, z0 + Math.cos(.28) * dd]; Lk = [cxm, (top + .2) / 2 - .1, z0]; fov = fv; }
  { const dc = new URLSearchParams(location.search).get('cam'); if (dc) { const q = dc.split(',').map(Number); P = [q[0], q[1], q[2]]; Lk = [q[3], q[4], q[5]]; fov = q[6] || 40; } } const cam = { p: P, l: Lk, fov }; shot.a = cam; shot.b = cam; const BGO = !!new URLSearchParams(location.search).get('bg'); shot.label = (CO || BGO) ? '' : sh.cap; shot.fgOn = false; shot.sharp = !QP.get('dof'); shot.ap = +QP.get('dof') || shot.ap; shot.tag = (!CO && !BGO && sh.tag) || null; shot.tagA = sh.tag ? 1 - ez(cl((u - .78) / .22)) : 0;
  // ---- v24 background-only preview (?bg=1): every character (leads, extras, held props, shadow discs) hidden; assets untouched ----
  if (new URLSearchParams(location.search).get('bg')) { scene.traverse(o => { if (o.userData && o.userData.arm && o.userData.set && o.userData.hold) o.visible = false; }); for (const n of NM) if (ES.shd[n]) ES.shd[n].visible = false; }
  return window.renderShow(k); };

// ESCOBAR_END



window.renderShow = (k) => { const s = showShots[k]; cap.clearRect(0, 0, W, H); showShots.forEach(x => x.g.visible = x === s); if (window.__fg) window.__fg.visible = !!s.fgOn; drawComet(s, .5); let fs0 = 54; cap.font = `900 ${fs0}px "Arial Black", Impact, sans-serif`; while (cap.measureText(s.label).width > W * .88 && fs0 > 40) { fs0 -= 2; cap.font = `900 ${fs0}px "Arial Black", Impact, sans-serif`; } cap.textAlign = 'center'; cap.fillStyle = '#fff'; cap.strokeStyle = '#000'; cap.lineWidth = 10; cap.lineJoin = 'round'; let lines = [s.label]; if (cap.measureText(s.label).width > W * .88) { const wd = s.label.split(' '); let bi = 1, bd = 1e9; for (let q = 1; q < wd.length; q++) { const dd = Math.abs(wd.slice(0, q).join(' ').length - wd.slice(q).join(' ').length); if (dd < bd) { bd = dd; bi = q; } } lines = [wd.slice(0, bi).join(' '), wd.slice(bi).join(' ')]; fs0 = Math.min(fs0 + 6, 50); cap.font = `900 ${fs0}px "Arial Black", Impact, sans-serif`; while (Math.max(...lines.map(l => cap.measureText(l).width)) > W * .88 && fs0 > 26) { fs0 -= 2; cap.font = `900 ${fs0}px "Arial Black", Impact, sans-serif`; } } lines.forEach((l, q) => { const yy = H * .93 - (lines.length - 1 - q) * fs0 * 1.08; cap.strokeText(l, W / 2, yy); cap.fillText(l, W / 2, yy); });
  if (s.tag && s.tagA > 0) { const fz = Math.round(W * .05); cap.save(); cap.globalAlpha = s.tagA; cap.font = `800 ${fz}px "Arial Black", Impact, sans-serif`; const tw = cap.measureText(s.tag).width + fz * 1.6, th = fz * 1.7, tx = W / 2 - tw / 2, ty = H * .07 - th / 2; cap.fillStyle = 'rgba(14,12,10,.72)'; cap.beginPath(); cap.roundRect(tx, ty, tw, th, th / 2); cap.fill(); cap.strokeStyle = '#d9b866'; cap.lineWidth = Math.max(2, fz * .07); cap.stroke(); cap.fillStyle = '#f6e8c0'; cap.textAlign = 'center'; cap.textBaseline = 'middle'; cap.fillText(s.tag, W / 2, ty + th / 2 + fz * .04); cap.restore(); } return true; };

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
  window.__TL = TL;
  const GE = (gk, T, i) => { const bx = Math.sin(T * 2.2 + i) * .012, w = Math.sin(T * 8 + i), w2 = Math.sin(T * 8 + i + 1.5), w3 = Math.sin(T * 9 + i), wp = window.__gait || 0;
    return { rest: [[-.47, .74 + bx, .15], [.47, .74 + bx, .15]], chin: [[-.47, .78 + bx, .15], [.16, 1.62 + bx, .5]], cheer: [[-.7, 1.65 + .18 * w, .2], [.7, 1.6 + .18 * w2, .2]], wave: [[-.47, .74 + bx, .15], [.7, 1.5 + .15 * w3, .25]], paper: [[-.3, 1 + bx, .5], [.3, 1 + bx, .5]],
      shrug: [[-.82, 1.12, .25], [.82, 1.12, .25]], point: [[-.47, .74 + bx, .15], [.78, 1.42, .75]], hips: [[-.55, .78, .12], [.55, .78, .12]], walk: [[-.5, .76, .15 + .32 * Math.sin(wp + Math.PI)], [.5, .76, .15 + .32 * Math.sin(wp)]] }[gk]; };
  // ---- QA: seated legs must never pass through seat geometry ----
// window.checkSeatLegs(sceneIdx) -> array of {leg, solid, depth} overlaps (empty = pass). Legs are tagged userData.leg by seatedLegs().
window.__SCN = SCN; window.__THREE = THREE;
window.checkSeatLegs = (idx) => { const g = SCN[idx].g; g.updateMatrixWorld(true); const legs = [], solids = [];
  g.traverse(o => { if (!o.isMesh) return; if (o.userData.leg) legs.push(o); else { let p = o, inChar = false; while (p) { if (p.userData && p.userData.set) inChar = true; p = p.parent; } if (!inChar && o.geometry && (o.geometry.type === 'BoxGeometry' || o.geometry.type === 'RoundedBoxGeometry' || o.geometry.type === 'CapsuleGeometry') && o.visible) solids.push(o); } });
  const out = [], sh = .985; for (const l of legs) { const lb = new THREE.Box3().setFromObject(l); lb.expandByVector(lb.getSize(new THREE.Vector3()).multiplyScalar(-(1 - sh) / 2)); for (const so of solids) { const sb = new THREE.Box3().setFromObject(so); const sz = sb.getSize(new THREE.Vector3()); if (sz.x > 5 || sz.z > 5 || sz.y > 2.9) continue; if (lb.intersectsBox(sb)) { const ix = Math.min(lb.max.x, sb.max.x) - Math.max(lb.min.x, sb.min.x), iy = Math.min(lb.max.y, sb.max.y) - Math.max(lb.min.y, sb.min.y), iz = Math.min(lb.max.z, sb.max.z) - Math.max(lb.min.z, sb.min.z); const d = Math.min(ix, iy, iz); if (d > .02) out.push({ leg: l.geometry.type + '@' + l.position.toArray().map(v => v.toFixed(2)).join(','), solid: so.geometry.type + '@' + sb.min.toArray().map(v => v.toFixed(2)).join(',') + '..' + sb.max.toArray().map(v => v.toFixed(2)).join(','), depth: +d.toFixed(3) }); } } } return out; };
const c01 = x => Math.max(0, Math.min(1, x)), sm = x => x * x * (3 - 2 * x);
  // reaction beats: pure functions of seconds-since-start -> body/head modifiers
  const BEATS = {
    shove: s => ({ lean: .5 + .06 * Math.sin(s * 6), sy: 1.06, dy: -.02, hx: .12 }), leanOn: s => ({ rz: -.2 + .01 * Math.sin(s * 1.5), ry: .1, lean: -.12 }), slumpSit: s => ({ lean: .2 + .02 * Math.sin(s * 1.3), hx: .15, sy: .97 }),
    take:   x => ({ hy: x < .12 ? .3 * x / .12 : x < .28 ? .3 - .9 * sm((x - .12) / .16) : -.6 + .3 * sm(c01((x - .28) / .5)), lean: x < .12 ? -.08 * x / .12 : x < .35 ? .1 * Math.sin(Math.PI * (x - .12) / .23) - .08 * (1 - c01((x - .12) / .23)) : 0, dy: x > .12 && x < .3 ? .07 * Math.sin(Math.PI * (x - .12) / .18) : 0, sy: x > .12 && x < .34 ? 1 + .07 * Math.sin(Math.PI * (x - .12) / .22) : 1 }),
    shrug:  x => ({ hz: .14 * Math.sin(Math.PI * c01(x / .9)), sy: 1 - .04 * Math.sin(Math.PI * c01(x / .5)), hy: .1 * Math.sin(Math.PI * c01(x / .9)) }),
    jump:   x => { const a = c01(x / .14), air = c01((x - .14) / .4), l = c01((x - .54) / .16); return { dy: .32 * 4 * air * (1 - air), sy: x < .14 ? 1 - .13 * Math.sin(Math.PI * a / 1) : air > 0 && air < 1 ? 1 + .1 * Math.sin(Math.PI * air) : l > 0 && l < 1 ? 1 - .1 * Math.sin(Math.PI * l) : 1, hx: -.12 * Math.sin(Math.PI * air) }; },
    nod:    x => ({ hx: .16 * Math.sin(x * Math.PI * 4.4) * Math.max(0, 1 - x / .75) }),
    recoil: x => ({ lean: -.3 * Math.sin(Math.PI * c01(x / .7)), dy: -.02 * Math.sin(Math.PI * c01(x / .5)), hx: -.1 * Math.sin(Math.PI * c01(x / .5)) }),
    // ---- library v2 whole-body beats (dx lateral, ry body yaw, rz roll; seated characters get these at 15 %) ----
    shake:  x => ({ hy: .55 * Math.sin(x * 14) * Math.max(0, 1 - x / .9) }),
    bow:    x => { const k = x < .45 ? sm(x / .45) : x < .85 ? 1 : 1 - sm(c01((x - .85) / .45)); return { lean: .5 * k, hx: .3 * k, dy: -.03 * k }; },
    spin:   x => ({ ry: Math.PI * 2 * sm(c01(x / .75)), dy: .07 * Math.sin(Math.PI * c01(x / .75)) }),
    tremble: x => ({ dx: .012 * Math.sin(x * 60), hz: .05 * Math.sin(x * 41), sy: 1 + .01 * Math.sin(x * 50) }),
    laughBend: x => { const e = c01(x / .2) * (1 - c01((x - 1.4) / .4)); return { lean: .28 * e * (.55 + .45 * Math.sin(x * 14)), sy: 1 - .03 * e * Math.sin(x * 14), hx: .2 * e, dy: -.01 * e }; },
    stumble: x => ({ lean: -.28 * Math.sin(Math.PI * c01(x / .55)), dx: .14 * sm(c01(x / .35)) - .14 * sm(c01((x - .55) / .45)), dy: x < .7 ? .03 * Math.abs(Math.sin(x * 20)) : 0, rz: .12 * Math.sin(Math.PI * c01(x / .6)) }),
    hop:    x => ({ dy: x < 1.05 ? .13 * Math.abs(Math.sin(x * Math.PI * 3)) : 0, sy: x < 1.05 ? 1 + .06 * Math.cos(x * Math.PI * 6) : 1 }),
    dance:  x => ({ dx: .1 * Math.sin(x * 7), rz: .12 * Math.sin(x * 7), dy: .05 * Math.abs(Math.sin(x * 7)), ry: .4 * Math.sin(x * 3.5), hz: .1 * Math.sin(x * 7) }),
    faint:  x => ({ lean: -.85 * sm(c01(x / .5)) * (1 - sm(c01((x - 1.2) / .6))), dy: -.1 * sm(c01((x - .2) / .4)) * (1 - sm(c01((x - 1.2) / .6))), hx: -.2 * sm(c01(x / .4)) }),
    lookAround: x => ({ hy: .7 * Math.sin(x * 3.2) * Math.min(1, x / .3), hx: .05 * Math.sin(x * 6.4) }),
    peek:   x => ({ rz: .22 * Math.sin(Math.PI * c01(x / 1.2)), dx: .1 * Math.sin(Math.PI * c01(x / 1.2)), hz: .18 * Math.sin(Math.PI * c01(x / 1.2)) }),
    stretch: x => ({ sy: 1 + .06 * Math.sin(Math.PI * c01(x / 1.0)), lean: -.12 * Math.sin(Math.PI * c01(x / 1.0)), hx: -.25 * Math.sin(Math.PI * c01(x / 1.0)) }),
  };
  const mouthAt = (T) => { const W_ = window.TALKWORDS || []; for (const w of W_) if (T >= w.s && T < w.e) { const x = T - w.s, tp = Math.min(1, x / .04, (w.e - T) / .05); return (.25 + .75 * Math.abs(Math.sin(x * 27))) * tp; } return 0; };
  const MOUTHY = ['deadpan', 'worry'];
  // one character, stateless: layers idle + eased gestures + beats + head turn/gaze + lip-sync + walk cycle
  const HPS = { open: [.08, .55, 0], relaxed: [.45, .25, 0], fist: [1, .15, 0], point: [.95, .1, 1], thumbsUp: [1, 1, 0], flat: [.12, .05, 0], pinch: [.6, .4, .5], phone: [.85, .85, 0], loose: [.65, .3, 0] };
  const HPMAP = { wave: 'open', bigWave: 'open', stop: 'open', highFive: 'open', cheer: 'open', present: 'open', shield: 'open', hide: 'open', facepalm: 'open', wipeBrow: 'open', point: 'point', pointUp: 'point', shush: 'point', fistPump: 'fist', throw: 'fist', thumbsUp: 'thumbsUp', clap: 'flat', clasp: 'flat', pray: 'flat', salute: 'flat', tipHat: 'flat', write: 'pinch', typing: 'loose', binoculars: 'loose', call: 'phone', cross: 'loose', hips: 'loose', dance: 'open', scratch: 'loose', shrug: 'open', think: 'loose', nervous: 'loose' };
  const hpOf = nm => HPS[HPMAP[nm] || 'relaxed'];
  const actOne = (c, tl, i, T) => { const U = c.userData; let k = 0; while (k + 1 < tl.length && tl[k + 1][0] <= T) k++; const E_ = tl[k], [t0, ex, gs] = E_, bt = E_[3] || null, op = E_[4] || {}, prev = k > 0 ? tl[k - 1] : null, pop = prev ? (prev[4] || {}) : {}, since = T - t0, ph = i * 1.7;
    const b = (U.b ??= { x: c.position.x, y: c.position.y, z: c.position.z, ry: c.rotation.y, s: c.scale.x }), br = Math.sin(T * 2.1 + ph), x = c01(since / .4);
    const bump = prev ? (x < .25 ? -.03 * Math.sin(Math.PI * x / .25) : .07 * Math.sin(Math.PI * c01((x - .25) / .75))) : 0, B = bt && BEATS[bt] ? BEATS[bt](since) : {};
    // walking: position along a path, gait phase tied to distance travelled (no foot sliding)
    const seated = (U.seated ??= (() => { let f = false; c.traverse(q => { if (q.userData && q.userData.leg) f = true; }); return f; })());   // seated characters must not slide into the seat: no x sway, quieter bob
    const sf = seated ? .15 : 1, wk = U.walk; let gait = null, walking = false, wy = b.ry;
    if (wk) { const u = c01((T - wk.t0) / (wk.t1 - wk.t0)), eu = u < .1 ? u * u / .18 : u > .9 ? 1 - (1 - u) * (1 - u) / .18 : (u - .05) / .9, dx = wk.to[0] - wk.from[0], dz = wk.to[1] - wk.from[1], L = Math.hypot(dx, dz); // ease ends (slope 0 at u=0/1)
      c.position.x = wk.from[0] + dx * eu; c.position.z = wk.from[1] + dz * eu; walking = u > 0 && u < 1; gait = eu * L / (wk.stride || .55) * Math.PI; wy = walking || u >= 1 ? Math.atan2(dx, dz) : b.ry; if (u >= 1 && wk.face != null) wy = Math.atan2(dx, dz) + (wk.face - Math.atan2(dx, dz)) * sm(c01((T - wk.t1) / .35)); }
    else { c.position.x = b.x + (seated ? 0 : Math.sin(T * .55 + ph) * .025 * b.s); c.position.z = b.z; }
    c.position.x += (B.dx || 0) * sf;
    window.__gait = gait || 0; const bob = walking ? Math.abs(Math.sin(gait)) * .06 : br * (seated ? .004 : .012);
    c.position.y = b.y + bob * b.s + (bump + (B.dy || 0) * sf) * b.s; c.rotation.x = (B.lean || 0) * sf + (walking ? .06 : 0);
    c.rotation.z = (walking ? Math.sin(gait) * .06 : seated ? 0 : Math.sin(T * .9 + ph) * .025 + Math.sin(T * 1.7 + ph) * .01) + (B.rz || 0) * sf; c.rotation.y = (wk ? wy : b.ry + Math.sin(T * .6 + ph * 2) * (seated ? .015 : .08)) + (B.ry || 0) * sf;
    const sq = 1 + br * .008, sy = B.sy || 1; c.scale.set(b.s * sq / Math.sqrt(sy), b.s / sq * sy, b.s * sq / Math.sqrt(sy));
    // legs (only on characters built with legs)
    if (U.setSit) { if (U.sit) { U.setSit(true, U.sit); U._sat = true; } else if (U._sat) { U.setSit(false); U._sat = false; } }
    if (U.legs && U.legs.length && !U.sit) for (const L of U.legs) { const sw = walking ? .55 * Math.sin(gait + (L.s > 0 ? 0 : Math.PI)) : 0, lift = walking ? .1 * Math.max(0, Math.cos(gait + (L.s > 0 ? 0 : Math.PI))) : 0, ext = L.ext || 0, hipY = .47 + ext, hz = 0, Ll = .43 + ext;
      L.l.rotation.x = -sw; L.l.position.set(L.b.l.x, hipY - Math.cos(sw) * (.23 + ext / 2) + lift * .6, Math.sin(sw) * (.23 + ext / 2)); L.cuff.position.set(L.b.cuff.x, hipY - Math.cos(sw) * Ll * .96 + lift, Math.sin(sw) * Ll * .96); L.f.position.set(L.b.f.x, L.b.f.y + lift + (1 - Math.cos(sw)) * .0, L.b.f.z + Math.sin(sw) * Ll); L.sole.position.set(L.b.sole.x, lift, L.b.sole.z + Math.sin(sw) * Ll); L.f.rotation.x = -sw * .4 * (lift > 0 ? 1 : 0); L.sole.rotation.x = L.f.rotation.x; }
    // head: yaw/pitch/tilt (+ hat follows with 70 ms lag)
    const yawAt = Tq => { const kk = (() => { let q = 0; while (q + 1 < tl.length && tl[q + 1][0] <= Tq) q++; return q; })(), e2 = tl[kk], o2 = e2[4] || {}, p2 = kk > 0 ? (tl[kk - 1][4] || {}) : {}, bb = e2[3] && BEATS[e2[3]] ? BEATS[e2[3]](Tq - e2[0]) : {}; return ((p2.yaw || 0) + ((o2.yaw || 0) - (p2.yaw || 0)) * sm(c01((Tq - e2[0]) / .25))) * (o2.dir || 1) + (bb.hy || 0) * (o2.dir || 1); };
    const hy = yawAt(T), hp = (pop.pitch || 0) + ((op.pitch || 0) - (pop.pitch || 0)) * sm(c01(since / .25)), hx = hp + (B.hx || 0), hz = B.hz || 0;
    if (U.head) U.head.rotation.set(hx, hy, hz); const hat = U.hatMesh && U.hatMesh(); if (hat) { const hb = (U.hb ??= { x: hat.rotation.x }); hat.rotation.set(hb.x + hx * .9, yawAt(T - .07) * .97, hz + Math.sin(T * 3 + ph) * .01 - (hy - yawAt(T - .07)) * .4); }
    // arms v2: eased between gestures with overshoot; HAND trails the target (lag + per-hand offset), ELBOW leads it (follow-through / whip); idle + body-reaction layer; hand poses
    const GPq = (nm, ss, Tq) => ARM.ARMG[nm] ? ARM.pose(nm, ss) : GE(nm, Tq, i), armAt = Tq => { let kq = 0; while (kq + 1 < tl.length && tl[kq + 1][0] <= Tq) kq++; const Eq = tl[kq], sq = Tq - Eq[0], pq = kq > 0 ? tl[kq - 1] : null, gn = walking ? 'walk' : Eq[2], g1 = GPq(gn, sq, Tq), aeq = pq ? MO.E.outBack(c01(sq / .34)) : 1, g0 = pq ? GPq(pq[2], Tq - pq[0], Tq) : g1;
      return { P: h => [0, 1, 2].map(q => g0[h][q] + (g1[h][q] - g0[h][q]) * aeq), gn, pn: pq ? pq[2] : gn, k: c01(sq / .3) }; };
    const lagS = .075 + (i % 3) * .012, aNow = armAt(T), aLead = armAt(T + .035), tk0 = op.talk ? mouthAt(T) : 0;
    [0, 1].forEach(h => { const aL = armAt(T - lagS - h * .022), p = aL.P(h), pe = aLead.P(h), rp = ARM.REST[h], dd = Math.hypot(p[0] - rp[0], p[1] - rp[1], p[2] - rp[2]), w = 1 - c01(dd / .3), w2 = .35 + .65 * w, sd = h ? 1 : -1, asym = (i % 2 ? 1 : -1) * sd * .02;
      // idle life: opposite-phase swing, breathing, slow drift, per-character asymmetry; stronger when relaxed, still present (w2) during gestures
      const idle = [w * (Math.sin(T * .7 + ph * 2 + h) * .015 + asym) + w2 * Math.sin(T * 1.1 + ph + h * 2.1) * .012, w * Math.sin(T * 2.1 + ph + h * .6) * .014 + w2 * Math.sin(T * 2.1 + ph) * .008, w * (Math.sin(T * 1.25 + ph + h * Math.PI) * .05 - .01)];
      // body reaction: arms drag behind the torso (lean / bounce / sway / turn) and emphasise speech
      const react = [-(B.rz || 0) * sf * .35 - (B.ry || 0) * sf * .12 * sd, -(B.dy || 0) * sf * .45 + (B.sy ? (1 - B.sy) * .5 : 0) + tk0 * .035 * Math.sin(T * 9 + h * 2 + i), -(B.lean || 0) * sf * .45 + tk0 * .03 * Math.sin(T * 7 + h * 1.7)];
      const Pf = [0, 1, 2].map(q => p[q] + idle[q] + react[q] * (.5 + .5 * w)), Pe = [0, 1, 2].map(q => pe[q] + idle[q] * .6 + react[q] * .5);
      const HP = hpOf(aNow.gn), HPp = hpOf(aNow.pn), hk = aNow.k, hpp = [0, 1, 2].map(q => HPp[q] + (HP[q] - HPp[q]) * hk);
      U.arm(h, Pf[0], Pf[1], Pf[2], w * (walking ? .4 : 1), Pe, hpp); });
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

  // ---- camera-variety preview: framing by subject size (wide / medium / mcu / close), seeded move planner, mixed amplitudes + eases ----
  const CVspec = [
    { id: 1, frame: { at: [-6, .8, 6.5], H: 4, size: 'wide', az: 24, el: 8, fov: 46 }, dur: 2.6, kind: 'apron' },
    { id: 6, frame: { at: [0, 1.3, -4.4], H: 2.6, size: 'medium', az: -32, el: 6, fov: 44 }, dur: 1.8, kind: 'office' },
    { id: 2, frame: { at: [.6, 1.0, -3.9], H: 1.7, size: 'mcu', az: -12, el: 2, fov: 44 }, dur: 2.2, kind: 'cabin' },
    { id: 4, frame: { at: [2.5, 1.3, 2.2], H: 6.5, size: 'medium', az: -38, el: 20, fov: 46 }, dur: 1.6, kind: 'tank' },
    { id: 16, frame: { at: [.7, 1.45, -.1], H: 2.4, size: 'close', az: -24, el: 3, fov: 42 }, dur: 2.4, kind: 'windowP' },
    { id: 0, frame: { at: [12, .5, -5], H: 4.2, size: 'wide', az: -42, el: 4, fov: 46 }, dur: 1.8, kind: 'apron' },
    { id: 6, frame: { at: [3.6, 1.3, -4.9], H: 2.6, size: 'medium', az: 55, el: 4, fov: 44 }, dur: 2.6, kind: 'office' } ];
  const CVP = MO.planShots(CVspec, { seed: 7 }), CVT = MO.planTransitions(CVspec.length - 1, 5); let Cvt = 0;
  const CV = CVP.shots.map((sh, n) => { const t0 = Cvt; Cvt += sh.dur; return { ...SCN[sh.id], ...sh, t0, t1: Cvt, tr: n ? CVT[n - 1] : null, trDir: n % 2 ? 1 : -1, act: (s2, lt, T) => { SCN[sh.id].g.children.forEach(c => { if (c.userData && c.userData.set && c.userData.custom) c.visible = sh.id === 1; }); window.animActors(SCN[sh.id].g, sh.kind, T); } }; });
  window.camReport = () => ({ shots: CVP.report, global: CVP.global, usage: CVP.usage, transitions: CVT, cuts: CV.map(s => [s.t0, s.t1, s.id, s.move, s.tr]) }); window.camShots = CV;
  window.renderCam = (T) => mkRender(CV, 15, [])(T);

  // ---- production-kit preview: pacing curve + lighting setups + set dressing + directed acting + caption motion + brand/end card ----
  const PKw = (await (await fetch('/comet/words_short.json')).json()).filter(w => w.s < 15), PKch = CAP.buildChunks(PKw, { keywords: ['Comet', 'future', 'first', 'jet', 'world\'s'] });
  const PKtitle = QP.get('title') || 'The Future That Fell', PKbpm = 112, PKd = PC.snapToBeat(PC.planPacing(15, { n: 7, seed: 11 }), PKbpm, 2);
  const PKspec = [
    { id: 6, light: 'practical', theme: 'office', frame: { at: [0, 1.3, -4.4], H: 2.6, size: 'medium', az: -32, el: 6, fov: 44 }, kind: 'office' },
    { id: 1, light: 'goldenHour', theme: 'airfield', frame: { at: [-6, .8, 6.5], H: 4, size: 'wide', az: 24, el: 8, fov: 46 }, kind: 'apron' },
    { id: 2, light: 'threePoint', frame: { at: [.6, 1.0, -3.9], H: 1.7, size: 'mcu', az: -12, el: 2, fov: 44 }, kind: 'cabin' },
    { id: 4, light: 'rimBack', frame: { at: [2.5, 1.3, 2.2], H: 6.5, size: 'medium', az: -38, el: 20, fov: 46 }, kind: 'tank' },
    { id: 16, light: 'goldenHour', frame: { at: [.7, 1.55, -.1], H: 4.4, size: 'close', az: -24, el: 3, fov: 42 }, kind: 'windowP' },
    { id: 0, light: 'goldenHour', theme: 'airfield', frame: { at: [12, .5, -5], H: 4.2, size: 'wide', az: -42, el: 4, fov: 46 }, kind: 'apron' },
    { id: 6, light: 'practical', theme: 'office', frame: { at: [3.6, 1.3, -4.9], H: 2.6, size: 'medium', az: 55, el: 4, fov: 44 }, kind: 'office' } ].map((x, i) => ({ ...x, dur: PKd[i] }));
  const PKP = MO.planShots(PKspec, { seed: 7 }), PKT = MO.planTransitions(PKspec.length - 1, 4); let PKt = 0;
  const sentenceAt = (t) => { let i = PKw.findIndex(w => w.s <= t && t < (w.e ?? w.s + .3)); if (i < 0) i = PKw.findIndex(w => w.s > t); if (i < 0) i = PKw.length - 1; let a = i, b = i; while (a > 0 && !/[.?!]$/.test(PKw[a - 1].w)) a--; while (b < PKw.length - 1 && !/[.?!]$/.test(PKw[b].w)) b++; return PKw.slice(a, b + 1).map(w => w.w).join(' '); };
  const PKdress = new Set(); const PKinfo = [];
  const PK = PKP.shots.map((sh, n) => { const t0 = PKt; PKt += sh.dur; const line = sentenceAt(t0 + .2), perf = PF.directLine(line); window.__TL['pk' + n] = PF.crowd(perf, t0 + .15, 5, .14); PKinfo.push({ shot: n, line, perf });
    if (sh.theme && !PKdress.has(sh.id) && sh.id !== 16) { PKdress.add(sh.id); DR.dressSet(THREE, SCN[sh.id].g, { seed: 40 + sh.id, theme: sh.theme, density: 1 }); }
    return { ...SCN[sh.id], ...sh, t0, t1: PKt, tr: n ? PKT[n - 1] : null, trDir: n % 2 ? 1 : -1, act: (s2, lt, T) => { SCN[sh.id].g.children.forEach(c => { if (c.userData && c.userData.set && c.userData.custom) c.visible = sh.id === 1; }); window.animActors(SCN[sh.id].g, 'pk' + n, T); DR.animateDress(SCN[sh.id].g, T); } }; });
  window.kitShots = PK; window.kitReport = () => ({ bpm: PKbpm, cover: { title: PKtitle, hold: 1.1 }, shots: PKP.report, global: PKP.global, usage: PKP.usage, transitions: PKT, durations: PKd, cuts: PK.map(s => [s.t0, s.t1, s.id, s.move, s.tr]), light: PK.map((s, i) => ({ shot: i, scene: s.id, light: s.light, mood: LT.LIGHT[s.light].mood, keyDir: LT.keyDir(LT.LIGHT[s.light]) })), acting: PKinfo, captions: PKch.map(c => [c.t, +c.s.toFixed(2), +c.e.toFixed(2)]), keywords: PKch.flatMap(c => c.words.filter(w => w.key).map(w => [w.w, +w.s.toFixed(2)])) });
  { const rk = mkRender(PK, 15, []); window.renderKit = (T) => { rk(T); CAP.drawCaption(cap, W, H, T, PKch, { style: QP.get('capstyle') || 'karaoke' }); CAP.drawBrand(cap, W, H, T, 15); CAP.drawCover(cap, W, H, T, { title: PKtitle, hold: 1.1 }); return true; }; }

  // ---- fast-pace preview: 13 shots in 15 s, 11 different scenes, aerial / fly-through / micro-inserts / dutch / crash zoom, hard cuts on micro shots, beat-snapped ----
  const FPbpm = 128, FPw = [1.4, .6, 1.0, 1.3, .6, 1.0, 1.0, 1.0, .6, 1.0, 1.0];
  const FPd = PC.snapToBeat(PC.planPacing(15, { n: 13, seed: 5, hook: 1.3, endHold: 1.7, min: .45, max: 2.2, weights: FPw }), FPbpm, 2);
  // RULES: every shot's subject is a CHARACTER (subject:'character'), camera faces them at eye level (el <= 14 deg), only ONE aerial (low drone orbit, el <= 25) per 15 s, zooms always end on a face.
  const FPspec = [
    { id: 6, light: 'practical', theme: 'office', kind: 'office', frame: { at: [0, 1.3, -4.4], H: 2.6, size: 'medium', az: -32, el: 6, fov: 44 } },
    { id: 1, light: 'goldenHour', theme: 'airfield', kind: 'apron', move: 'droneOrbit', amp: .55, frame: { at: [-5, .3, 6], H: 4.6, size: 'medium', az: -8, el: 22, fov: 46 } },
    { id: 2, light: 'threePoint', kind: 'cabin', frame: { at: [.6, 1.0, -3.9], H: 1.8, size: 'mcu', az: -12, el: 2, fov: 44 } },
    { id: 4, light: 'rimBack', kind: 'tank', frame: { at: [2.5, 1.3, 2.2], H: 6.5, size: 'medium', az: -38, el: 12, fov: 46 } },
    { id: 0, light: 'goldenHour', theme: 'airfield', kind: 'apron', move: 'flythrough', frame: { at: [-5, .3, 6], H: 2.9, size: 'wide', az: 6, el: 3, fov: 48 } },
    { id: 7, light: 'practical', kind: 'office', frame: { at: [0, 1.3, -4.4], H: 2.6, size: 'medium', az: 28, el: 4, fov: 44 } },
    { id: 5, light: 'rimBack', kind: 'tank', frame: { at: [2.5, 1.3, 2.2], H: 6.5, size: 'medium', az: -30, el: 8, fov: 46 } },
    { id: 6, light: 'practical', kind: 'office', frame: { at: [3.6, 1.3, -4.9], H: 2.6, size: 'medium', az: -22, el: 5, fov: 44 } },
    { id: 3, light: 'threePoint', kind: 'cabin', move: 'dutch', frame: { at: [.6, 1.0, -3.9], H: 1.9, size: 'mcu', az: -16, el: 2, fov: 44 } },
    { id: 16, light: 'goldenHour', kind: 'windowP', move: 'crash', frame: { at: [.7, 1.55, -.1], H: 4.4, size: 'close', az: -24, el: 3, fov: 42 } },
    { id: 4, light: 'rimBack', kind: 'tank', frame: { at: [-2.5, 1.3, 2.2], H: 3.2, size: 'medium', az: 20, el: 5, fov: 44 } },
    { id: 1, light: 'goldenHour', kind: 'apron', frame: { at: [-4.6, .4, 5.2], H: 3.4, size: 'medium', az: 22, el: 2, fov: 44 } },
    { id: 0, light: 'goldenHour', kind: 'apron', frame: { at: [-5, .3, 6], H: 3.1, size: 'wide', az: -18, el: 5, fov: 46 } } ].map((x, i) => ({ subject: 'character', ...x, dur: FPd[i] }));
  const FPP = MO.planShots(FPspec, { seed: 21, wideDiv: 6 }), FPmem = {}, FPanim = [], FPacts = id => SCN[id].g.children.filter(c => c.userData && c.userData.set && c.userData.arm && !c.userData.custom);
  const FPT = MO.limitTransitions(MO.planTransitions(12, 6), FPd); let FPt = 0;
  const FP = FPP.shots.map((sh, n) => { const t0 = FPt; FPt += sh.dur; const line = sentenceAt(t0 + .2), acts = FPacts(sh.id), at = sh.frame.at, dist = c => Math.hypot(c.position.x - at[0], c.position.z - at[2]), order = acts.map((c, i) => i).sort((a, b) => dist(acts[a]) - dist(acts[b])); const ens = PF.ensemble(line, { t0: t0 + .06, n: Math.max(1, acts.length), lead: order[0] || 0, second: order[1] || 0, seed: 21 + n, memory: (FPmem[sh.id] ??= []), speed: 1.7, avoid: FPanim.slice(-3).flatMap(a => [a.lead, a.second]) }); window.__TL['fp' + n] = ens.tls;
    const vis = [order[0] || 0, order[1] || 0].map(i => ens.tls[i]).flat(), walkers = []; if (!acts.some(c => c.userData.leg || (() => { let f = false; c.traverse(q => { if (q.userData && q.userData.leg) f = true; }); return f; })())) order.slice(2, 4).forEach((ai, k) => { const c = acts[ai]; if (c && c.userData.legs && c.userData.legs.length) { const dx = (k ? -1 : 1) * (2.2 + k * .9); (c.userData.walks ??= []).push({ t0, t1: t0 + sh.dur + .25, from: [c.position.x, c.position.z], to: [c.position.x + dx, c.position.z - .6], stride: .55 }); walkers.push(ai); } });
    FPanim.push({ shot: n, lead: ens.names[order[0] || 0], second: ens.names[order[1] || 0], all: ens.names, gestures: [...new Set(vis.map(e => e[2]))], beats: [...new Set(vis.map(e => e[3]).filter(Boolean))], walkers });
    if (sh.theme && !PKdress.has(sh.id)) { PKdress.add(sh.id); DR.dressSet(THREE, SCN[sh.id].g, { seed: 40 + sh.id, theme: sh.theme, density: 1 }); }
    return { ...SCN[sh.id], ...sh, t0, t1: FPt, tr: n ? FPT[n - 1] : null, trDir: n % 2 ? 1 : -1, hand: sh.cls.size === 'wide' && ['aerial'].includes(MO.MOVES[sh.move].group) ? 0 : sh.hand, act: (s2, lt, T) => { SCN[sh.id].g.children.forEach(c => { if (c.userData && c.userData.set && c.userData.custom) c.visible = sh.id === 1; }); FPacts(sh.id).forEach(c => { c.userData.walk = (c.userData.walks || []).find(w => T >= w.t0 && T <= w.t1) || null; }); window.animActors(SCN[sh.id].g, 'fp' + n, T); DR.animateDress(SCN[sh.id].g, T); } }; });
  window.fastShots = FP;
  window.fastReport = () => ({ bpm: FPbpm, profile: 'fast', cover: { title: PKtitle, hold: 1.1 }, shots: FPP.report, global: FPP.global, usage: FPP.usage, transitions: FPT, durations: FPd, cuts: FP.map(s => [s.t0, s.t1, s.id, s.move, s.tr]), light: FP.map((s, i) => ({ shot: i, scene: s.id, light: s.light || 'base', mood: s.light ? LT.LIGHT[s.light].mood : 'scene look', keyDir: s.light ? LT.keyDir(LT.LIGHT[s.light]) : [-.5, .7, .5] })), acting: FPanim.map(a => ({ shot: a.shot, perf: a.lead })), anim: FPanim, captions: PKch.map(c => [c.t, +c.s.toFixed(2), +c.e.toFixed(2)]), keywords: PKch.flatMap(c => c.words.filter(w => w.key).map(w => [w.w, +w.s.toFixed(2)])), aerial: FP.filter(s => MO.MOVES[s.move].group === 'aerial').map(s => s.move), framing: FP.map(s => ({ el: s.frame ? s.frame.el : 0, size: s.cls.size, subject: s.subject })), scenes: [...new Set(FP.map(s => s.id))].length });
  { const rf2 = mkRender(FP, 15, []); window.renderFast = (T) => { rf2(T); CAP.drawCaption(cap, W, H, T, PKch, { style: QP.get('capstyle') || 'karaoke' }); CAP.drawBrand(cap, W, H, T, 15); CAP.drawCover(cap, W, H, T, { title: PKtitle, hold: 1.1 }); return true; }; }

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

  // ======================= DARK COMEDY: safety coffins (38 s, NEW sets + NEW cast, Todd word timings) =======================
  if (QP.get('story') !== 'wombat' && QP.get('story') !== 'mummy' && QP.get('story') !== 'radi' && QP.get('story') !== 'pigs') { const IDLE3 = [[0, 'deadpan', 'rest']]; Object.assign(LOOK, {
      parl:  { bg: '#1a0a10', fog: ['#1a0a10', 34, 90], hemi: ['#ffd0a0', '#2a1014', .55], key: ['#ffd090', 1.5, [-3, 7, 6]], rim: ['#ff6a4a', .8, [4, 3, -3]], exp: 1.05, bloom: [.4, .8, 1.1], env: .1 },
      work:  { bg: '#1c140c', fog: ['#1c140c', 34, 90], hemi: ['#ffe0b0', '#2a1c10', .6], key: ['#ffd8a0', 1.6, [-3, 7, 6]], rim: ['#ff8a4a', .8, [4, 3, -3]], exp: 1.05, bloom: [.4, .8, 1.1], env: .1 },
      grave: { bg: '#0a1224', fog: ['#0a1224', 40, 110], hemi: ['#8aa4e0', '#1a2230', .75], key: ['#c8d8ff', 1.5, [-4, 8, 8]], rim: ['#5a78ff', 1.0, [4, 3, -3]], exp: 1.1, bloom: [.45, .8, 1.0], env: .1 },
      pat:   { bg: '#12201a', fog: ['#12201a', 34, 90], hemi: ['#e8ffe0', '#1c2a20', .65], key: ['#ffe8b8', 1.6, [-3, 7, 6]], rim: ['#ffb060', .8, [4, 3, -3]], exp: 1.05, bloom: [.35, .8, 1.1], env: .1 },
      step:  { bg: '#0a1020', fog: ['#0a1020', 30, 80], hemi: ['#8aa0e0', '#1a1830', .6], key: ['#ffd9a0', 1.4, [-3, 6, 6]], rim: ['#5a78ff', 1.0, [4, 3, -3]], exp: 1.1, bloom: [.45, .8, 1.0], env: .1 } });
    sk.parl = skyTex('#1a0a10', '#1a0a10', '#1a0a10'); sk.work = skyTex('#1c140c', '#1c140c', '#1c140c'); sk.grave = skyTex('#050a1c', '#0a1430', '#1a2a50'); sk.pat = skyTex('#12201a', '#12201a', '#12201a'); sk.step = skyTex('#050a1c', '#0a1430', '#1a2a50');
    const NH = { THREE, std, ctex, clouds, cloudTex, comet, person, makeChar, S, box };
    const addN = (fn, look, bg, label) => { const g = mkC(); fn(g, NH); if (QP.get('bg')) { Object.values(g.userData.cast || {}).forEach(c => c.visible = false); (g.userData.hide || []).forEach(o => o.visible = false); } SCN.push({ g, up: { bump: QP.has('bump') ? +QP.get('bump') : .5, grime: QP.has('grime') ? +QP.get('grime') : .1 }, look, bg, t0: 0, t1: 1, a: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, b: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, ap: .0004, mb: .008, sharp: true, act: () => { }, label }); return SCN[SCN.length - 1]; };
    const SNt = [addN(DK.parlour, 'parl', 'parl', 'PARLOUR'), addN(DK.workshop, 'work', 'work', 'WORKSHOP'), addN(DK.graveyard, 'grave', 'grave', 'GRAVEYARD'), addN(DK.patentOffice, 'pat', 'pat', 'PATENT OFFICE'), addN(DK.doorstep, 'step', 'step', 'DOORSTEP')];
    const NB = [0, 2.0, 3.9, 6.0, 7.1, 9.3, 11.5, 13.8, 15.9, 17.25, 19.9, 22.7, 24.8, 27.4, 29.4, 32.9, 35.2, 38.0];
    const NSC = [0, 0, 2, 2, 1, 3, 3, 2, 2, 1, 1, 3, 2, 0, 3, 0, 4];
    const NAN = [
      { p: [0, 3.6, 13], l: [0, 2, -5], fov: 46, hand: 0 },
      { p: [-.6, 2.3, 1.2], l: [-1.6, 2.0, -2.4], fov: 40 },
      { p: [0, -.4, 16], l: [0, -1.8, 0], fov: 46, hand: 0 },
      { p: [3, -3, 7], l: [.3, -4.0, 1], fov: 38 },
      { p: [-3, 3, 5], l: [-2.5, 2.4, -6.6], fov: 44 },
      { p: [0, 5, 14], l: [0, 2.5, -5], fov: 44, hand: 0 },
      { p: [2, 2.4, -.5], l: [.4, 2.1, -3.8], fov: 38 },
      { p: [-3, 3.5, 8], l: [0, .5, 1.2], fov: 44 },
      { p: [4, 6, 10], l: [0, -1, 1], fov: 46, hand: 0 },
      { p: [-5, 3.6, 1], l: [-6.6, 4.0, -9.7], fov: 46 },
      { p: [3.6, 2.4, 0], l: [1.2, 2.0, -3.8], fov: 40 },
      { p: [-2, 3.2, 3], l: [.4, 2.1, -3.8], fov: 44 },
      { p: [-4, 1.5, 6], l: [0, -2.5, 1], fov: 48 },
      { p: [-4, 2.2, 2], l: [-1.6, 2.0, -2.4], fov: 40 },
      { p: [.4, 5, 7], l: [.4, 2, -4], fov: 40, hand: 0 },
      { p: [4.2, 2.4, 0], l: [2.6, 2.2, -3], fov: 38 },
      { p: [.9, 2.9, 8.0], l: [.9, 2.4, -4.5], fov: 46 } ];
    const NTL = {
      0: { undertaker: [[0, 'smug', 'present', null, { yaw: -.4 }], [2.0, 'deadpan', 'point', null, {}], [27.4, 'worry', 'shrug', null, {}], [32.9, 'smug', 'hips', null, { yaw: .2 }], [34.0, 'proud', 'present', null, {}]],
           client: [[0, 'worry', 'scratch', null, { yaw: .3 }], [2.0, 'scared', 'hide', 'take', {}], [27.4, 'shock', 'stop', 'take', {}], [28.6, 'scared', 'hide', null, {}], [32.9, 'worry', 'shrug', null, {}]] },
      1: { inventor: [[7.1, 'proud', 'present', null, { yaw: .2 }], [8.2, 'happy', 'cheer', null, {}], [17.25, 'proud', 'point', null, { yaw: .4 }], [19.9, 'smug', 'present', null, {}], [21.0, 'proud', 'salute', null, {}], [22.7, 'worry', 'scratch', null, {}]] },
      3: { clerk: [[9.3, 'deadpan', 'chin', null, { yaw: .1 }], [11.5, 'think', 'think', null, {}], [22.7, 'worry', 'point', 'take', { yaw: .3 }], [29.4, 'deadpan', 'cross', null, {}], [31.0, 'sad', 'shrug', null, {}]] },
      4: { neighbor: [[35.2, 'worry', 'scratch', null, { yaw: .1 }], [36.4, 'scared', 'hide', 'take', {}], [37.2, 'shock', 'stop', 'take', {}]] } };
    const nAct = (k) => (s2, lt, T) => { const U = SNt[k].g.userData, cast = U.cast || {}, tl = NTL[k] || {}; let i = 0; for (const key in cast) actOne(cast[key], tl[key] || IDLE3, i++, T);
      if (U.bell) { const amp = T > 24.8 && T < 29.4 ? .5 : T > 13.8 && T < 17.3 ? .18 : .03; U.bell.rotation.z = Math.sin(T * (amp > .3 ? 14 : 6)) * amp; } };
    const NPlan = MO.planShots(NAN.map((a, n) => ({ id: n, anchor: { p: a.p, l: a.l, fov: a.fov }, dur: NB[n + 1] - NB[n], hand: a.hand }))), NTr = MO.planTransitions(NAN.length - 1, 33);
    const NV = NPlan.shots.map((sh, n) => ({ ...SNt[NSC[n]], ...sh, t0: NB[n], t1: NB[n + 1], tr: n ? NTr[n - 1] : null, trDir: n % 2 ? 1 : -1, act: nAct(NSC[n]) }));
    window.darkReport = () => ({ shots: NPlan.report, transitions: NTr, cuts: NV.map(s => [s.t0, s.t1, s.label, s.move, s.tr]) }); window.darkShots = NV;
    const NCAP = [['WHY DID RICH', 0, .84], ['VICTORIANS PAY', .84, 1.88], ['EXTRA TO BE BURIED', 1.88, 2.94], ['WITH A DOORBELL?', 2.94, 3.9], ['BECAUSE THEY WERE', 3.9, 4.62], ['TERRIFIED OF', 4.62, 5.34], ['WAKING UP', 5.34, 6.0], ['UNDERGROUND', 6.0, 7.1], ['SO INVENTORS', 7.1, 8.2], ['WENT TO WORK', 8.2, 9.3], ['IN THE 1800s', 9.3, 10.5], ['GERMANY ALONE', 10.5, 11.5], ['PATENTED OVER 30', 11.5, 12.7], ['DESIGNS', 12.7, 13.8], ['MOST HAD A STRING', 13.8, 14.9], ['TIED TO THE BODY', 14.9, 15.7], ['BELL ABOVE GROUND', 15.7, 17.25], ['FRANZ VESTER, 1868', 17.25, 19.2], ['COFFIN + LADDER', 19.2, 21.0], ['VERY REASSURING', 21.0, 22.7], ['ONE LATER DESIGN', 22.7, 23.9], ['HAD A FLAW', 23.9, 24.8], ['CRITICS WARNED', 24.8, 25.6], ['A SWELLING BODY', 25.6, 26.5], ['COULD SET IT OFF', 26.5, 27.4], ['FALSE ALARM.', 27.4, 29.4], ['NO DOCUMENTED', 29.4, 30.9], ['CASE OF ANYONE', 30.9, 31.9], ['EVER SAVED', 31.9, 32.9], ['THE REAL REASON:', 32.9, 34.0], ['FEAR SELLS', 34.0, 35.2], ['HEAR A BELL?', 35.2, 36.4], ["DON'T ANSWER", 36.4, 38.0]];
    window.renderDark = (T) => mkRender(NV, 38.0, NCAP)(T);
    window.giPrebakeAll = async () => { if (!GIQ) return; for (const s of SNt) { SCN.forEach(x => x.g.visible = x === s.g || false); SCN.forEach(x => x.g.visible = x === s); applyLook(s.look, new THREE.Vector3(0, 2, -3), s.light); scene.background = sk[s.bg]; await giBake(s); } return true; };
    window.bgViews = (k, v) => { const pl = MO.planShots([{ id: 0, anchor: { p: v.p, l: v.l, fov: v.fov }, dur: 1 }]).shots[0]; const sh = { ...SNt[k], ...pl, t0: 0, t1: 1, tr: null, act: () => { } }; mkRender([sh], 1, [])(.5); return true; }; }

  // ======================= DARK COMEDY #2: wombat cubes (32 s, NEW sets + NEW cast, Todd word timings) =======================
  if (QP.get('story') === 'mummy') { const IDLE3 = [[0, 'deadpan', 'rest']]; Object.assign(LOOK, {
      studio:  { bg: '#1c2428', fog: ['#1c2428', 40, 110], hemi: ['#dfeaff', '#2a2420', .6], key: ['#ffd9a0', 1.3, [4, 6, 8]], rim: ['#9ab8ff', .9, [-4, 3, -3]], exp: 1.06, bloom: [.35, .8, 1.1], env: .1 },
      mill:    { bg: '#140e08', fog: ['#140e08', 34, 90], hemi: ['#ffd8a0', '#2a1c10', .55], key: ['#ffcf90', 1.3, [-3, 7, 6]], rim: ['#ff8a4a', .9, [4, 3, -3]], exp: 1.08, bloom: [.45, .8, 1.1], env: .1 },
      gallery: { bg: '#0c1614', fog: ['#0c1614', 34, 90], hemi: ['#ffe8c0', '#1c2a24', .55], key: ['#ffe0a8', 1.3, [-3, 7, 6]], rim: ['#7ab8a0', .8, [4, 3, -3]], exp: 1.05, bloom: [.35, .8, 1.1], env: .1 },
      garden:  { bg: '#0e1a24', fog: ['#0e1a24', 36, 100], hemi: ['#a8c0e8', '#1c2a20', .6], key: ['#b8cdf0', 1.4, [-6, 8, 8]], rim: ['#ffa060', .9, [4, 3, -3]], exp: 1.08, bloom: [.4, .8, 1.0], env: .1 },
      shop:    { bg: '#1a1408', fog: ['#1a1408', 34, 90], hemi: ['#fff0c8', '#2a2010', .55], key: ['#ffe0a8', 1.3, [-3, 7, 6]], rim: ['#ffb060', .8, [4, 3, -3]], exp: 1.06, bloom: [.4, .8, 1.1], env: .1 } });
    sk.studio = skyTex('#1c2428', '#1c2428', '#1c2428'); sk.mill = skyTex('#140e08', '#140e08', '#140e08'); sk.gallery = skyTex('#0c1614', '#0c1614', '#0c1614'); sk.garden = skyTex('#0e1a24', '#2a4a5a', '#8a6a5a'); sk.shop = skyTex('#1a1408', '#1a1408', '#1a1408');
    const NH = { THREE, std, ctex, clouds, cloudTex, comet, person, makeChar, S, box };
    const addN = (fn, look, bg, label) => { const g = mkC(); fn(g, NH); if (QP.get('bg')) { Object.values(g.userData.cast || {}).forEach(c => c.visible = false); } SCN.push({ g, up: { bump: QP.has('bump') ? +QP.get('bump') : .5, grime: QP.has('grime') ? +QP.get('grime') : .1 }, look, bg, t0: 0, t1: 1, a: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, b: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, ap: .0004, mb: .008, sharp: true, act: () => { }, label }); return SCN[SCN.length - 1]; };
    const SNt = [addN(MB.studio, 'studio', 'studio', 'STUDIO'), addN(MB.mill, 'mill', 'mill', 'MILL'), addN(MB.gallery, 'gallery', 'gallery', 'GALLERY'), addN(MB.garden, 'garden', 'garden', 'GARDEN'), addN(MB.shop, 'shop', 'shop', 'SHOP')];
    const NB = [0, 3.0, 5.8, 8.1, 10.8, 13.0, 15.2, 18.9, 21.3, 23.0, 26.7, 29.0, 32.0];
    const NSC = [0, 0, 1, 1, 2, 2, 0, 3, 4, 4, 1, 0];
    const NAN = JSON.parse(QP.get('nan') || 'null') || window.__NAN || [
      { p: [-.5, 2.6, 8], l: [-.7, 2.2, -3], fov: 42, hand: 0 },
      { p: [-1.6, 3.6, -1.2], l: [-4.6, 2.5, -5.3], fov: 34 },
      { p: [1.5, 3.2, 9], l: [-1, 2.6, -4], fov: 44 },
      { p: [3.6, 4.2, 5.5], l: [3.6, 1.3, -5], fov: 44 },
      { p: [0, 3.4, 7], l: [0, 3, -5], fov: 46, hand: 0 },
      { p: [-1, 3.4, -1], l: [-.5, 4.6, -9.7], fov: 34 },
      { p: [-3, 2.8, 4], l: [-1.4, 2.7, -2.2], fov: 34 },
      { p: [-1, 2.6, 3.8], l: [2.2, 1.8, -5], fov: 42, hand: 0 },
      { p: [3, 3.6, 5], l: [1.5, 2.8, -5], fov: 42 },
      { p: [6, 3.4, 2], l: [8, 4.8, -9], fov: 34 },
      { p: [-1.5, 3.2, 2], l: [-4.8, 2.4, -6.2], fov: 40 },
      { p: [-2.0, 4.6, -1.0], l: [-3.1, 2.4, -5.3], fov: 38 } ];
    const NTL = {
      0: { rossi: [[0, 'happy', 'present', null, { yaw: .1 }], [3.0, 'proud', 'point', null, {}], [15.2, 'happy', 'present', null, {}], [29.0, 'smug', 'present', null, {}]],
           burne: [[0, 'think', 'chin', null, { yaw: -.1 }], [15.2, 'shock', 'stop', 'take', {}], [16.6, 'scared', 'stop', null, {}], [29.0, 'deadpan', 'cross', null, {}]] },
      1: { miller: [[0, 'grit', 'present', null, {}], [8.1, 'grit', 'point', null, {}], [26.7, 'deadpan', 'cross', null, {}]] },
      2: { lady: [[0, 'awe', 'present', null, { yaw: .1 }], [13.0, 'happy', 'cheer', null, {}]], crit: [[0, 'smug', 'cross', null, {}], [13.0, 'proud', 'point', null, {}]] },
      3: { burne: [[0, 'worry', 'present', null, {}], [20.3, 'sad', 'rest', null, {}]] },
      4: { clerk: [[0, 'smug', 'present', null, {}], [23.0, 'proud', 'point', null, {}], [24.8, 'smug', 'present', null, {}]] } };
    const c01_ = (x) => Math.max(0, Math.min(1, x));
    const nAct = (k) => (s2, lt, T) => { const U = SNt[k].g.userData, cast = U.cast || {}, tl = NTL[k] || {}; let i = 0; for (const key in cast) actOne(cast[key], tl[key] || IDLE3, i++, T);
      if (k === 1 && U.arm) U.arm.rotation.y = T * .9;
      if (k === 0 && U.palMummy) U.palMummy.visible = T > 29.6;
      };
    const NPlan = MO.planShots(NAN.map((a, n) => ({ id: n, anchor: { p: a.p, l: a.l, fov: a.fov }, dur: NB[n + 1] - NB[n], hand: a.hand }))), NTr = MO.planTransitions(NAN.length - 1, 33).map(t => t === 'flash' ? 'dissolve' : t);
    const NAN2 = [{"a": {"p": [4.26, 3.38, 12.9], "l": [1.28, 0.7, -3.97], "fov": 60}, "b": {"p": [-2.2, 1.78, 9.86], "l": [-0.47, 0.53, -2.46], "fov": 40}}, {"a": {"p": [-7.8, 4.42, -0.52], "l": [-5.09, 2.29, -5.21], "fov": 40}, "b": {"p": [0.8, 5.72, 5.98], "l": [-3.8, 1.74, -5.4], "fov": 44}}, {"a": {"p": [-1.92, 3.25, 5.35], "l": [-4.8, 0.86, -6.18], "fov": 56}, "b": {"p": [-8.68, 3.88, 3.78], "l": [-5.07, 1.59, -6.13], "fov": 46}}, {"a": {"p": [9.06, 7.16, 6.72], "l": [3.6, -0.01, -5], "fov": 58}, "b": {"p": [0.76, 2.84, 3.66], "l": [4.8, 0.83, -5], "fov": 42}}, {"a": {"p": [2.32, 3.96, 10.57], "l": [0.06, 1.89, -5.56], "fov": 54}, "b": {"p": [-3.47, 0.88, 9.96], "l": [0.06, 0.54, -2.34], "fov": 38}}, {"a": {"p": [-4.15, 5, -0.38], "l": [0, 4.4, -9.7], "fov": 36}, "b": {"p": [0.9, 4.85, -1.16], "l": [0, 4.89, -9.7], "fov": 30}}, {"a": {"p": [-5.89, 2.2, 8.56], "l": [-0.7, 1.05, -2.08], "fov": 38}, "b": {"p": [-0.36, 2.54, 3.61], "l": [-1.6, 2.56, -2.2], "fov": 30}}, {"a": {"p": [-5.31, 2.65, 7.65], "l": [2.28, 0.02, -3.6], "fov": 52}, "b": {"p": [3.4, 1.66, 8.91], "l": [1.64, 0.35, -3.6], "fov": 42}}, {"a": {"p": [-0.75, 1.31, 4.73], "l": [2.07, 0.58, -3.93], "fov": 42}, "b": {"p": [4.45, 1.66, 5.62], "l": [2.07, 0.7, -3.93], "fov": 38}}, {"a": {"p": [4.73, 1.95, 5.33], "l": [2.11, 0.62, -3.83], "fov": 42}, "b": {"p": [6.75, 5.11, -0.29], "l": [8, 4.21, -9.2], "fov": 40}}, {"a": {"p": [-9.41, 3.62, 4.62], "l": [-5.07, 1.6, -6.13], "fov": 42}, "b": {"p": [-1.36, 5.85, 5.3], "l": [-5.07, 1.58, -6.13], "fov": 40}}, {"a": {"p": [-1.36, 6.45, 3.27], "l": [-3.2, 1.69, -5.4], "fov": 50}, "b": {"p": [-4.31, 5.05, -1.07], "l": [-3.3, 2.4, -5.1], "fov": 32}}]; NPlan.shots.forEach((sh, n) => { if (NAN2[n]) { sh.a = NAN2[n].a; sh.b = NAN2[n].b; sh.ease = MO.E.inOutSine; sh.path = null; sh.rack = null; } });
    const NV = NPlan.shots.map((sh, n) => ({ ...SNt[NSC[n]], ...sh, t0: NB[n], t1: NB[n + 1], tr: n ? NTr[n - 1] : null, trDir: n % 2 ? 1 : -1, act: nAct(NSC[n]) }));
    window.darkReport = () => ({ shots: NPlan.report, transitions: NTr, cuts: NV.map(s => [s.t0, s.t1, s.label, s.move, s.tr]) }); window.darkShots = NV; window.__SNt = SNt; window.__NSC = NSC; window.__NB = NB; window.__cam = cam;
    const NCAP = [["WHY DID VICTORIAN",0,1.12],["PAINTERS PAINT",1.12,2.0],["WITH MUMMIES?",2.0,3.28],["A POPULAR BROWN",3.28,4.32],["PAINT CALLED",4.32,5.04],["MUMMY BROWN",5.04,5.84],["WAS MADE FROM",5.84,6.56],["REAL EGYPTIAN MUMMIES,",6.56,8.24],["GROUND UP AND",8.24,8.88],["MIXED WITH PITCH",8.88,9.68],["AND MYRRH.",9.68,10.8],["ARTISTS LOVED",10.8,11.72],["THE RICH COLOUR,",11.72,12.76],["AND THE",12.76,12.96],["PRE-RAPHAELITES",12.96,13.84],["MADE IT A FAVOURITE.",13.84,15.28],["THEN THE PAINTER",15.28,16.08],["EDWARD BURNE-JONES",16.08,17.28],["LEARNED WHAT WAS",17.28,17.88],["IN HIS TUBE.",17.88,18.96],["HE REPORTEDLY",18.96,19.76],["BURIED IT IN",19.76,20.24],["HIS GARDEN.",20.24,21.32],["THE PAINT KEPT",21.32,21.92],["SELLING ANYWAY.",21.92,23.04],["ONE ART SUPPLIER",23.04,23.88],["WAS STILL LISTING IT",23.88,24.8],["IN 1933.",24.8,26.72],["MUMMIES WAITED",26.72,27.6],["THOUSANDS OF YEARS",27.6,28.64],["FOR ETERNITY.",28.64,29.84],["THEN SOMEBODY",29.84,30.8],["PUT THEM ON",30.8,31.16],["A PALETTE.",31.16,32]];
    window.renderDark = (T) => mkRender(NV, 32.0, NCAP)(T);
    window.giPrebakeAll = async () => { if (!GIQ) return; for (const s of SNt) { SCN.forEach(x => x.g.visible = x === s); applyLook(s.look, new THREE.Vector3(0, 2, -3), s.light); scene.background = sk[s.bg]; await giBake(s); } return true; };
    window.bgViews = (k, v) => { const pl = MO.planShots([{ id: 0, anchor: { p: v.p, l: v.l, fov: v.fov }, dur: 1 }]).shots[0]; const sh = { ...SNt[k], ...pl, t0: 0, t1: 1, tr: null, act: () => { } }; mkRender([sh], 1, [])(.5); return true; }; }

  if (QP.get('story') === 'radi') { const IDLE3 = [[0, 'deadpan', 'rest']]; Object.assign(LOOK, {
      tonic: { bg: '#12201a', fog: ['#12201a', 34, 90], hemi: ['#e8ffe0', '#1c2a20', .35], key: ['#ffe8b8', 1.0, [-3, 7, 6]], rim: ['#8dff9a', .7, [4, 3, -3]], exp: .8, bloom: [.2, .8, 1.3], env: .1 },
      works: { bg: '#10140f', fog: ['#10140f', 34, 90], hemi: ['#e0f0e0', '#1c2420', .55], key: ['#ffe0b0', 1.3, [-3, 7, 6]], rim: ['#7affa0', .9, [4, 3, -3]], exp: 1.06, bloom: [.45, .8, 1.1], env: .1 },
      golf:  { bg: '#9ac8f0', fog: ['#9ac8f0', 50, 140], hemi: ['#ffffff', '#5a7a4a', .4], key: ['#fff0c8', .7, [6, 10, 8]], rim: ['#ffd8a0', .5, [-4, 3, -3]], exp: .68, bloom: [.15, .8, 1.3], env: .15 },
      ward:  { bg: '#101a20', fog: ['#101a20', 34, 90], hemi: ['#e8fff8', '#1c2c30', .35], key: ['#d8fff0', .7, [3, 7, 7]], rim: ['#7affc0', .6, [-4, 3, -3]], exp: .7, bloom: [.2, .8, 1.3], env: .1 },
      crypt: { bg: '#050806', fog: ['#050806', 30, 80], hemi: ['#60ff90', '#0a1410', .3], key: ['#70ffa0', 1.0, [-3, 6, 6]], rim: ['#40e090', 1.3, [4, 3, -3]], exp: 1.15, bloom: [.7, .8, 1.0], env: .08 } });
    sk.tonic = skyTex('#12201a', '#12201a', '#12201a'); sk.works = skyTex('#10140f', '#10140f', '#10140f'); sk.golf = skyTex('#4a8ae0', '#9ac8f0', '#e0eef8'); sk.ward = skyTex('#101a20', '#101a20', '#101a20'); sk.crypt = skyTex('#050806', '#050806', '#050806');
    const NH = { THREE, std, ctex, clouds, cloudTex, comet, person, makeChar, S, box };
    const addN = (fn, look, bg, label) => { const g = mkC(); fn(g, NH); if (QP.get('bg')) { Object.values(g.userData.cast || {}).forEach(c => c.visible = false); } SCN.push({ g, up: { bump: QP.has('bump') ? +QP.get('bump') : .5, grime: QP.has('grime') ? +QP.get('grime') : .1 }, look, bg, t0: 0, t1: 1, a: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, b: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, ap: .0004, mb: .008, sharp: true, act: () => { }, label }); return SCN[SCN.length - 1]; };
    const SNt = [addN(RB.tonic, 'tonic', 'tonic', 'TONIC'), addN(RB.works, 'works', 'works', 'WORKS'), addN(RB.golf, 'golf', 'golf', 'GOLF'), addN(RB.ward, 'ward', 'ward', 'WARD'), addN(RB.crypt, 'crypt', 'crypt', 'CRYPT')];
    const NB = [0, 3.8, 7.7, 12.5, 17.2, 22.8, 28.3, 30.0, 34.5];
    const NSC = [0, 0, 0, 1, 2, 3, 0, 4];
    const NAN = JSON.parse(QP.get('nan') || 'null') || window.__NAN || [
      { p: [0, 3.4, 9], l: [0, 2.6, -4], fov: 46 }, { p: [1, 2.8, 6], l: [1, 2.2, -3], fov: 40 }, { p: [-2, 3, 5], l: [-2.2, 2.2, -5.6], fov: 38 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 },
      { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3.4, 9], l: [0, 2.6, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 } ];
    const NTL = {
      0: { bailey: [[0, 'smug', 'present', null, { yaw: -.1 }], [7.2, 'proud', 'point', null, {}], [28.3, 'sad', 'rest', null, {}]], cust: [[0, 'awe', 'present', null, {}], [10.2, 'happy', 'cheer', null, {}], [28.3, 'deadpan', 'rest', null, {}]] },
      1: { bailey: [[0, 'smug', 'present', null, {}], [14.4, 'proud', 'point', null, {}]], wr: [[0, 'grit', 'present', null, {}], [15.0, 'happy', 'cheer', null, {}]] },
      2: { byers: [[0, 'proud', 'present', null, {}], [19.3, 'happy', 'cheer', null, {}], [21.9, 'smug', 'present', null, {}]], caddy: [[0, 'worry', 'rest', null, {}], [20.1, 'shock', 'stop', null, {}]] },
      3: { byers: [[0, 'sad', 'rest', null, {}], [24.0, 'sad', 'rest', null, {}]], doctor: [[0, 'worry', 'present', null, {}], [26.2, 'shock', 'stop', null, {}]] },
      4: { tech: [[0, 'deadpan', 'present', null, {}], [32.4, 'smug', 'point', null, {}], [33.5, 'deadpan', 'cross', null, {}]] } };
    const nAct = (k) => (s2, lt, T) => { const U = SNt[k].g.userData, cast = U.cast || {}, tl = NTL[k] || {}; let i = 0; for (const key in cast) actOne(cast[key], tl[key] || IDLE3, i++, T);
      if (k === 4 && U.skel) U.skel.rotation.y = -.3 + Math.sin(T * .8) * .12;
      };
    const NPlan = MO.planShots(NAN.map((a, n) => ({ id: n, anchor: { p: a.p, l: a.l, fov: a.fov }, dur: NB[n + 1] - NB[n], hand: a.hand }))), NTr = MO.planTransitions(NAN.length - 1, 41).map(t => t === 'flash' ? 'dissolve' : t);
    const NAN2 = window.__NAN2 || [{"a": {"p": [4.77, 3.17, 12.52], "l": [1.24, 0.66, -4.08], "fov": 56}, "b": {"p": [-2.43, 1.88, 10.44], "l": [-0.13, 0.55, -2.6], "fov": 40}}, {"a": {"p": [-0.72, 1.68, 4.48], "l": [1.07, 0.88, -2.7], "fov": 44}, "b": {"p": [2.96, 2.05, 6.18], "l": [1.07, 0.88, -2.7], "fov": 36}}, {"a": {"p": [-4.75, 2.91, 0.68], "l": [-2.46, 1.84, -5.63], "fov": 34}, "b": {"p": [0.84, 1.93, 11.18], "l": [-0.74, 0.08, -3.82], "fov": 52}}, {"a": {"p": [3.31, 5.09, 13.26], "l": [0, 2.1, -5.52], "fov": 60}, "b": {"p": [-2.52, 4.72, 12.44], "l": [0, 2.12, -5.52], "fov": 62}}, {"a": {"p": [-4.16, 1.83, 9.09], "l": [-1.3, 0.51, -2.4], "fov": 46}, "b": {"p": [6.5, 2.6, 13.8], "l": [1.45, -0.2, -3.08], "fov": 64}}, {"a": {"p": [2.59, 1.72, 8.45], "l": [0.29, 0.49, -2.36], "fov": 46}, "b": {"p": [-1.17, 3.48, 13.05], "l": [1.43, 1.69, -5.47], "fov": 56}}, {"a": {"p": [-2.5, 2.17, 7.99], "l": [-0.25, 0.5, -2.59], "fov": 50}, "b": {"p": [3.47, 4.02, 12.31], "l": [1.17, 0.63, -4.04], "fov": 58}}, {"a": {"p": [2.14, 2.43, 12.78], "l": [-2.13, -0.02, -4.39], "fov": 60}, "b": {"p": [-0.77, 1.33, 7.34], "l": [1.19, 1.18, -6.57], "fov": 28}}]; if (NAN2) NPlan.shots.forEach((sh, n) => { if (NAN2[n]) { sh.a = NAN2[n].a; sh.b = NAN2[n].b; sh.ease = MO.E.inOutSine; sh.path = null; sh.rack = null; } });
    const NV = NPlan.shots.map((sh, n) => ({ ...SNt[NSC[n]], ...sh, t0: NB[n], t1: NB[n + 1], tr: n ? NTr[n - 1] : null, trDir: n % 2 ? 1 : -1, act: nAct(NSC[n]) }));
    window.darkReport = () => ({ shots: NPlan.report, transitions: NTr, cuts: NV.map(s => [s.t0, s.t1, s.label, s.move, s.tr]) }); window.darkShots = NV; window.__SNt = SNt; window.__NSC = NSC; window.__NB = NB; window.__cam = cam;
    const NCAP = [["WHY DID AMERICANS", 0, 1.08], ["DRINK RADIOACTIVE", 1.08, 1.8], ["WATER", 1.8, 2.52], ["FOR THEIR HEALTH?", 2.52, 3.8], ["IN THE NINETEEN", 3.8, 4.4], ["TWENTIES", 4.4, 5.0], ["A MAN CALLING", 5.0, 5.68], ["HIMSELF DOCTOR", 5.68, 6.44], ["BAILEY", 6.44, 7.2], ["SOLD RADITHOR", 7.2, 8.64], ["RADIUM DISSOLVED", 8.64, 9.08], ["IN", 9.08, 9.52], ["WATER", 9.52, 10.24], ["AS A CURE", 10.24, 10.8], ["FOR ALMOST", 10.8, 11.68], ["EVERYTHING.", 11.68, 12.56], ["HE WAS NOT", 12.56, 13.36], ["A DOCTOR.", 13.36, 14.4], ["HE SOLD AROUND", 14.4, 15.2], ["FOUR HUNDRED", 15.2, 15.78], ["THOUSAND", 15.78, 16.36], ["BOTTLES.", 16.36, 17.28], ["A WEALTHY GOLFER", 17.28, 18.24], ["NAMED EBEN BYERS", 18.24, 19.32], ["DRANK MORE THAN", 19.32, 19.92], ["A THOUSAND OF", 19.92, 20.64], ["THEM", 20.64, 21.12], ["SURE IT MADE", 21.12, 21.68], ["HIM STRONGER.", 21.68, 22.8], ["IN NINETEEN", 22.8, 23.44], ["THIRTY-TWO", 23.44, 24.08], ["HE DIED OF", 24.08, 24.8], ["RADIUM POISONING", 24.8, 25.88], ["AND HIS JAW", 25.88, 26.56], ["HAD TO BE", 26.56, 26.88], ["REMOVED FIRST.", 26.88, 28.32], ["THE FAD DIED", 28.32, 29.2], ["WITH HIM.", 29.2, 30.08], ["BYERS WANTED TO", 30.08, 30.96], ["GLOW WITH HEALTH.", 30.96, 32.4], ["SADLY", 32.4, 33.24], ["ONLY HIS BONES", 33.24, 34.04], ["DID.", 34.04, 34.5]];
    window.renderDark = (T) => mkRender(NV, 34.5, NCAP)(T);
    window.giPrebakeAll = async () => { if (!GIQ) return; for (const s of SNt) { SCN.forEach(x => x.g.visible = x === s); applyLook(s.look, new THREE.Vector3(0, 2, -3), s.light); scene.background = sk[s.bg]; await giBake(s); } return true; };
    window.bgViews = (k, v) => { const pl = MO.planShots([{ id: 0, anchor: { p: v.p, l: v.l, fov: v.fov }, dur: 1 }]).shots[0]; const sh = { ...SNt[k], ...pl, t0: 0, t1: 1, tr: null, act: () => { } }; mkRender([sh], 1, [])(.5); return true; }; }
  if (QP.get('story') === 'pigs') { const IDLE3 = [[0, 'deadpan', 'rest']]; Object.assign(LOOK, {
      street: { bg: '#1c1610', fog: ['#1c1610', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.85, bloom: [.3, .8, 1.2], env: .1 },
      court: { bg: '#141010', fog: ['#141010', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.85, bloom: [.3, .8, 1.2], env: .1 },
      gallows: { bg: '#a8b8c8', fog: ['#a8b8c8', 50, 140], hemi: ['#ffffff', '#6a7a4a', .4], key: ['#fff0c8', .7, [6, 10, 8]], rim: ['#ffd8a0', .5, [-4, 3, -3]], exp: 0.66, bloom: [.15, .8, 1.3], env: .1 },
      pen: { bg: '#9ac8f0', fog: ['#9ac8f0', 50, 140], hemi: ['#ffffff', '#6a7a4a', .26], key: ['#fff0c8', .42, [6, 10, 8]], rim: ['#ffd8a0', .3, [-4, 3, -3]], exp: .66, bloom: [.1, .8, 1.3], env: .08 },
      tavern: { bg: '#1a100a', fog: ['#1a100a', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.85, bloom: [.3, .8, 1.2], env: .1 } });
    sk.street = skyTex('#1c1610', '#1c1610', '#1c1610'); sk.court = skyTex('#141010', '#141010', '#141010'); sk.gallows = skyTex('#7a8aa0', '#b0bcc8', '#d8dce0'); sk.pen = skyTex('#4a8ae0', '#9ac8f0', '#e0eef8'); sk.tavern = skyTex('#1a100a', '#1a100a', '#1a100a');
    const NH = { THREE, std, ctex, clouds, cloudTex, comet, person, makeChar, S, box };
    const addN = (fn, look, bg, label) => { const g = mkC(); fn(g, NH); if (QP.get('bg')) { Object.values(g.userData.cast || {}).forEach(c => c.visible = false); } SCN.push({ g, up: { bump: QP.has('bump') ? +QP.get('bump') : .5, grime: QP.has('grime') ? +QP.get('grime') : .1 }, look, bg, t0: 0, t1: 1, a: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, b: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, ap: .0004, mb: .008, sharp: true, act: () => { }, label }); return SCN[SCN.length - 1]; };
    const SNt = [addN(PG.street, 'street', 'street', 'STREET'), addN(PG.court, 'court', 'court', 'COURT'), addN(PG.gallows, 'gallows', 'gallows', 'GALLOWS'), addN(PG.pen, 'pen', 'pen', 'PEN'), addN(PG.tavern, 'tavern', 'tavern', 'TAVERN')];
    const NB = [0, 3.1, 7.6, 11.9, 15.0, 20.4, 24.5, 28.5, 33.0];
    const NSC = [0, 0, 1, 2, 3, 2, 1, 4];
    const NAN = JSON.parse(QP.get('nan') || 'null') || window.__NAN || [
      { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 } ];
    const NTL = {
      0: { vil: [[0, 'worry', 'present', null, { yaw: .1 }], [5.4, 'shock', 'stop', null, {}]], baker: [[0, 'awe', 'present', null, {}], [3.1, 'smug', 'point', null, {}]] },
      1: { judge: [[0, 'proud', 'present', null, { yaw: -.1 }], [9.0, 'smug', 'point', null, {}], [25.5, 'proud', 'point', null, {}]], clerk: [[0, 'deadpan', 'present', null, {}], [10.2, 'worry', 'rest', null, {}], [27.5, 'smug', 'present', null, {}]] },
      2: { exec: [[0, 'deadpan', 'present', null, {}], [13.0, 'smug', 'point', null, {}], [21.0, 'deadpan', 'cross', null, {}]], monk: [[0, 'worry', 'rest', null, {}], [12.0, 'shock', 'stop', null, {}], [22.6, 'sad', 'rest', null, {}]] },
      3: { lawyer: [[0, 'proud', 'present', null, {}], [17.7, 'smug', 'point', null, {}]], farmer: [[0, 'worry', 'rest', null, {}], [18.5, 'shock', 'stop', null, {}]] },
      4: { cook: [[0, 'proud', 'present', null, {}], [30.8, 'happy', 'cheer', null, {}]], diner: [[0, 'smug', 'present', null, {}], [29.7, 'proud', 'point', null, {}], [32.1, 'deadpan', 'cross', null, {}]] },
    };
    const nAct = (k) => (s2, lt, T) => { const U = SNt[k].g.userData, cast = U.cast || {}, tl = NTL[k] || {}; let i = 0; for (const key in cast) actOne(cast[key], tl[key] || IDLE3, i++, T);
      
      };
    const NPlan = MO.planShots(NAN.map((a, n) => ({ id: n, anchor: { p: a.p, l: a.l, fov: a.fov }, dur: NB[n + 1] - NB[n], hand: a.hand }))), NTr = MO.planTransitions(NAN.length - 1, 41).map(t => t === 'flash' ? 'dissolve' : t);
    const NAN2 = window.__NAN2 || [{"a": {"p": [3.06, 4.81, 11.83], "l": [0, 2.19, -5.53], "fov": 56}, "b": {"p": [0.04, 1.81, 7.81], "l": [1.99, 0.47, -3.26], "fov": 50}}, {"a": {"p": [-1, 2.02, 9.31], "l": [-2.29, 0.47, -2.95], "fov": 44}, "b": {"p": [-3.2, 1.89, 10.84], "l": [-0.35, 0.51, -2.6], "fov": 40}}, {"a": {"p": [2.45, 5.06, 11.84], "l": [0, 2.38, -5.57], "fov": 58}, "b": {"p": [-2.01, 1.9, 10.7], "l": [-0.14, 0.5, -2.61], "fov": 42}}, {"a": {"p": [6.22, 3.63, 10], "l": [2.77, 1.52, -3.81], "fov": 56}, "b": {"p": [-2.66, 2.14, 11.49], "l": [-0.21, 0.68, -2.39], "fov": 42}}, {"a": {"p": [-5.85, 2.79, 10.37], "l": [-2.69, -0.3, -7.58], "fov": 66}, "b": {"p": [6.11, 1.85, 10.6], "l": [3.1, 0.08, -3.53], "fov": 52}}, {"a": {"p": [1.23, 2.15, 11.56], "l": [-0.25, 0.73, -2.5], "fov": 40}, "b": {"p": [-2.71, 2.07, 9.08], "l": [-0.25, 0.7, -2.5], "fov": 48}}, {"a": {"p": [-1.67, 2.2, 11.87], "l": [-0.15, 0.49, -2.58], "fov": 40}, "b": {"p": [2.62, 1.91, 10.47], "l": [-0.15, 0.47, -2.58], "fov": 44}}, {"a": {"p": [3.2, 5.15, 12.62], "l": [0, 2.42, -5.53], "fov": 56}, "b": {"p": [-2.28, 2.01, 12], "l": [-0.24, 0.59, -2.55], "fov": 38}}]; if (NAN2) NPlan.shots.forEach((sh, n) => { if (NAN2[n]) { sh.a = NAN2[n].a; sh.b = NAN2[n].b; sh.ease = MO.E.inOutSine; sh.path = null; sh.rack = null; } });
    const NV = NPlan.shots.map((sh, n) => ({ ...SNt[NSC[n]], ...sh, t0: NB[n], t1: NB[n + 1], tr: n ? NTr[n - 1] : null, trDir: n % 2 ? 1 : -1, act: nAct(NSC[n]) }));
    window.darkReport = () => ({ shots: NPlan.report, transitions: NTr, cuts: NV.map(s => [s.t0, s.t1, s.label, s.move, s.tr]) }); window.darkShots = NV; window.__SNt = SNt; window.__NSC = NSC; window.__NB = NB; window.__cam = cam;
    const NCAP = [["WHY DID MEDIEVAL", 0, 1.0], ["FRANCE PUT PIGS", 1.0, 2.08], ["ON TRIAL?", 2.08, 3.24], ["PIGS ROAMED TOWN", 3.24, 4.26], ["STREETS FREELY", 4.26, 5.36], ["AND SOMETIMES", 5.36, 6.42], ["THEY KILLED", 6.42, 6.9], ["PEOPLE", 6.9, 7.78], ["IN 1386", 7.78, 9.02], ["A SOW IN", 9.02, 9.58], ["FALAISE WAS", 9.58, 10.2], ["CONVICTED OF", 10.2, 10.88], ["KILLING A BABY", 10.88, 11.72], ["AND HANGED", 11.72, 12.68], ["AND THE", 12.68, 12.9], ["EXECUTIONER WAS", 12.9, 13.82], ["PAID FOR THE", 13.82, 14.34], ["JOB", 14.34, 15.16], ["IN 1457", 15.16, 16.62], ["A SOW AND", 16.62, 17.14], ["HER SIX PIGLETS", 17.14, 18.24], ["STOOD TRIAL FOR", 18.24, 19.02], ["MURDER AT", 19.02, 19.52], ["SAVIGNY", 19.52, 20.5], ["THE MOTHER WAS", 20.5, 21.22], ["EXECUTED", 21.22, 22.16], ["THE PIGLETS WERE", 22.16, 22.88], ["SPARED BECAUSE", 22.88, 23.54], ["THEY WERE TOO", 23.54, 24.0], ["YOUNG", 24.0, 24.82], ["MEDIEVAL COURTS", 24.82, 25.58], ["GAVE PIGS REAL", 25.58, 26.6], ["TRIALS WITH REAL", 26.6, 27.74], ["VERDICTS", 27.74, 28.64], ["THE PIGS GOT", 28.64, 29.48], ["DUE PROCESS", 29.48, 30.74], ["THE BACON", 30.74, 31.42], ["OF COURSE", 31.42, 32.12], ["DID NOT", 32.12, 33.0]];
    window.renderDark = (T) => mkRender(NV, 33.0, NCAP)(T);
    window.giPrebakeAll = async () => { if (!GIQ) return; for (const s of SNt) { SCN.forEach(x => x.g.visible = x === s); applyLook(s.look, new THREE.Vector3(0, 2, -3), s.light); scene.background = sk[s.bg]; await giBake(s); } return true; };
    window.bgViews = (k, v) => { const pl = MO.planShots([{ id: 0, anchor: { p: v.p, l: v.l, fov: v.fov }, dur: 1 }]).shots[0]; const sh = { ...SNt[k], ...pl, t0: 0, t1: 1, tr: null, act: () => { } }; mkRender([sh], 1, [])(.5); return true; }; }
  if (QP.get('story') === 'molasses') { const IDLE3 = [[0, 'deadpan', 'rest']]; Object.assign(LOOK, {
      nend: { bg: '#1c1610', fog: ['#1c1610', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.85, bloom: [.3, .8, 1.2], env: .1 },
      tank: { bg: '#16120e', fog: ['#16120e', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.85, bloom: [.3, .8, 1.2], env: .1 },
      surge: { bg: '#1a1410', fog: ['#1a1410', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.85, bloom: [.3, .8, 1.2], env: .1 },
      mop: { bg: '#1a1612', fog: ['#1a1612', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.85, bloom: [.3, .8, 1.2], env: .1 } });
    sk.nend = skyTex('#1c1610', '#1c1610', '#1c1610'); sk.tank = skyTex('#16120e', '#16120e', '#16120e'); sk.surge = skyTex('#1a1410', '#1a1410', '#1a1410'); sk.mop = skyTex('#1a1612', '#1a1612', '#1a1612');
    const NH = { THREE, std, ctex, clouds, cloudTex, comet, person, makeChar, S, box };
    const addN = (fn, look, bg, label) => { const g = mkC(); fn(g, NH); if (QP.get('bg')) { Object.values(g.userData.cast || {}).forEach(c => c.visible = false); } SCN.push({ g, up: { bump: QP.has('bump') ? +QP.get('bump') : .5, grime: QP.has('grime') ? +QP.get('grime') : .1 }, look, bg, t0: 0, t1: 1, a: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, b: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, ap: .0004, mb: .008, sharp: true, act: () => { }, label }); return SCN[SCN.length - 1]; };
    const SNt = [addN(ML.nend, 'nend', 'nend', 'NEND'), addN(ML.tank, 'tank', 'tank', 'TANK'), addN(ML.surge, 'surge', 'surge', 'SURGE'), addN(ML.mop, 'mop', 'mop', 'MOP')];
    const NB = [0, 3.4, 9.2, 13.2, 17.7, 21.4, 23.2, 27.9];
    const NSC = [0, 1, 2, 2, 0, 3, 2];
    const NAN = JSON.parse(QP.get('nan') || 'null') || window.__NAN || [
      { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 } ];
    const NTL = {
      0: { newsboy: [[0, 'awe', 'present', null, {}], [17.7, 'sad', 'rest', null, {}]], woman: [[0, 'worry', 'rest', null, {}], [17.7, 'sad', 'rest', null, {}]] },
      1: { foreman: [[3.4, 'proud', 'present', null, {}]], worker: [[3.4, 'worry', 'rest', null, {}]] },
      2: { runner: [[9.2, 'shock', 'stop', null, {}], [13.2, 'shock', 'stop', null, {}], [23.2, 'shock', 'stop', null, {}]], runnerW: [[9.2, 'shock', 'stop', null, {}], [13.2, 'worry', 'rest', null, {}], [23.2, 'deadpan', 'cross', null, {}]] },
      3: { mopper: [[21.4, 'grit', 'present', null, {}]], boss: [[21.4, 'deadpan', 'cross', null, {}]] },
    };
    const nAct = (k) => (s2, lt, T) => { const U = SNt[k].g.userData, cast = U.cast || {}, tl = NTL[k] || {}; let i = 0; for (const key in cast) actOne(cast[key], tl[key] || IDLE3, i++, T);
      
      };
    const NPlan = MO.planShots(NAN.map((a, n) => ({ id: n, anchor: { p: a.p, l: a.l, fov: a.fov }, dur: NB[n + 1] - NB[n], hand: a.hand }))), NTr = MO.planTransitions(NAN.length - 1, 41).map(t => t === 'flash' ? 'dissolve' : t);
    const NAN2 = window.__NAN2 || [{"a": {"p": [3.09, 5.12, 11.9], "l": [0, 2.41, -5.61], "fov": 58}, "b": {"p": [-2.43, 1.82, 10.06], "l": [-0.2, 0.48, -2.63], "fov": 42}}, {"a": {"p": [1.7, 3.58, 10.18], "l": [0, 1.67, -1.88], "fov": 60}, "b": {"p": [-2.09, 2.02, 13.37], "l": [0, 0.51, -1.47], "fov": 40}}, {"a": {"p": [3.53, 3.95, 14.2], "l": [0, 0.68, -5.82], "fov": 62}, "b": {"p": [-2.86, 1.93, 9.79], "l": [-0.27, 0.58, -2.43], "fov": 44}}, {"a": {"p": [-2.08, 1.94, 10.08], "l": [-0.32, 0.58, -2.44], "fov": 44}, "b": {"p": [4.29, 3.97, 14.37], "l": [0, 0.66, -5.8], "fov": 62}}, {"a": {"p": [1.14, 1.82, 10.22], "l": [-0.22, 0.52, -2.65], "fov": 40}, "b": {"p": [-1.72, 1.87, 11.62], "l": [-0.22, 0.53, -2.65], "fov": 36}}, {"a": {"p": [3.1, 5.07, 12.11], "l": [0, 2.35, -5.49], "fov": 58}, "b": {"p": [-2.1, 1.97, 10.75], "l": [-0.25, 0.59, -2.41], "fov": 42}}, {"a": {"p": [2.07, 1.96, 10.71], "l": [-0.25, 0.57, -2.43], "fov": 42}, "b": {"p": [-3.62, 3.98, 14.68], "l": [0, 0.71, -5.87], "fov": 60}}]; if (NAN2) NPlan.shots.forEach((sh, n) => { if (NAN2[n]) { sh.a = NAN2[n].a; sh.b = NAN2[n].b; sh.ease = MO.E.inOutSine; sh.path = null; sh.rack = null; } });
    const NV = NPlan.shots.map((sh, n) => ({ ...SNt[NSC[n]], ...sh, t0: NB[n], t1: NB[n + 1], tr: n ? NTr[n - 1] : null, trDir: n % 2 ? 1 : -1, act: nAct(NSC[n]) }));
    window.darkReport = () => ({ shots: NPlan.report, transitions: NTr, cuts: NV.map(s => [s.t0, s.t1, s.label, s.move, s.tr]) }); window.darkShots = NV; window.__SNt = SNt; window.__NSC = NSC; window.__NB = NB; window.__cam = cam;
    const NCAP = [["WHY DID A", 0, 0.56], ["WAVE OF MOLASSES", 0.56, 1.76], ["KILL PEOPLE IN", 1.76, 2.48], ["BOSTON?", 2.48, 3.6], ["ON JANUARY", 3.6, 4.24], ["FIFTEENTH", 4.24, 4.92], ["NINETEEN", 4.92, 5.28], ["NINETEEN", 5.28, 6.16], ["A GIANT STORAGE", 6.16, 7.2], ["TANK IN THE", 7.2, 7.6], ["NORTH END BURST", 7.6, 9.28], ["MORE THAN TWO", 9.28, 10.16], ["MILLION GALLONS", 10.16, 11.0], ["OF MOLASSES", 11.0, 11.84], ["RUSHED DOWN THE", 11.84, 12.48], ["STREET IN A", 12.48, 13.16], ["WAVE ABOUT", 13.16, 13.76], ["TWENTY-FIVE FEET", 13.76, 14.56], ["HIGH", 14.56, 15.24], ["MOVING AROUND", 15.24, 15.76], ["THIRTY-FIVE", 15.76, 16.4], ["MILES AN HOUR", 16.4, 17.76], ["TWENTY-ONE", 17.76, 18.24], ["PEOPLE DIED AND", 18.24, 19.2], ["ABOUT A HUNDRED", 19.2, 19.8], ["AND FIFTY WERE", 19.8, 20.44], ["HURT", 20.44, 21.44], ["CLEANUP TOOK", 21.44, 22.08], ["WEEKS", 22.08, 23.24], ["BOSTONIANS TRIED", 23.24, 24.0], ["TO RUN", 24.0, 25.0], ["MOLASSES", 25.0, 26.04], ["SADLY", 26.04, 26.72], ["WAS FASTER", 26.72, 27.9]];
    window.renderDark = (T) => mkRender(NV, 27.9, NCAP)(T);
    window.giPrebakeAll = async () => { if (!GIQ) return; for (const s of SNt) { SCN.forEach(x => x.g.visible = x === s); applyLook(s.look, new THREE.Vector3(0, 2, -3), s.light); scene.background = sk[s.bg]; await giBake(s); } return true; };
    window.bgViews = (k, v) => { const pl = MO.planShots([{ id: 0, anchor: { p: v.p, l: v.l, fov: v.fov }, dur: 1 }]).shots[0]; const sh = { ...SNt[k], ...pl, t0: 0, t1: 1, tr: null, act: () => { } }; mkRender([sh], 1, [])(.5); return true; }; }
  if (QP.get('story') === 'beer') { const IDLE3 = [[0, 'deadpan', 'rest']]; Object.assign(LOOK, {
      pub: { bg: '#1a100a', fog: ['#1a100a', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.85, bloom: [.3, .8, 1.2], env: .1 },
      brewery: { bg: '#18100a', fog: ['#18100a', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.85, bloom: [.3, .8, 1.2], env: .1 },
      giles: { bg: '#1a1410', fog: ['#1a1410', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.85, bloom: [.3, .8, 1.2], env: .1 },
      inquest: { bg: '#141010', fog: ['#141010', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.85, bloom: [.3, .8, 1.2], env: .1 },
      taxoff: { bg: '#141812', fog: ['#141812', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.85, bloom: [.3, .8, 1.2], env: .1 } });
    sk.pub = skyTex('#1a100a', '#1a100a', '#1a100a'); sk.brewery = skyTex('#18100a', '#18100a', '#18100a'); sk.giles = skyTex('#1a1410', '#1a1410', '#1a1410'); sk.inquest = skyTex('#141010', '#141010', '#141010'); sk.taxoff = skyTex('#141812', '#141812', '#141812');
    const NH = { THREE, std, ctex, clouds, cloudTex, comet, person, makeChar, S, box };
    const addN = (fn, look, bg, label) => { const g = mkC(); fn(g, NH); if (QP.get('bg')) { Object.values(g.userData.cast || {}).forEach(c => c.visible = false); } SCN.push({ g, up: { bump: QP.has('bump') ? +QP.get('bump') : .5, grime: QP.has('grime') ? +QP.get('grime') : .1 }, look, bg, t0: 0, t1: 1, a: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, b: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, ap: .0004, mb: .008, sharp: true, act: () => { }, label }); return SCN[SCN.length - 1]; };
    const SNt = [addN(BR.pub, 'pub', 'pub', 'PUB'), addN(BR.brewery, 'brewery', 'brewery', 'BREWERY'), addN(BR.giles, 'giles', 'giles', 'GILES'), addN(BR.inquest, 'inquest', 'inquest', 'INQUEST'), addN(BR.taxoff, 'taxoff', 'taxoff', 'TAXOFF')];
    const NB = [0, 2.9, 10.2, 14.4, 17.9, 20.9, 24.0, 28.8];
    const NSC = [0, 1, 2, 2, 3, 4, 0];
    const NAN = JSON.parse(QP.get('nan') || 'null') || window.__NAN || [
      { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 } ];
    const NTL = {
      0: { barmaid: [[0, 'proud', 'present', null, {}], [24.0, 'happy', 'cheer', null, {}]], drinker: [[0, 'smug', 'point', null, {}], [24.0, 'proud', 'present', null, {}]] },
      1: { brewer: [[2.9, 'worry', 'rest', null, {}]], owner: [[2.9, 'smug', 'point', null, {}]] },
      2: { woman: [[10.2, 'shock', 'stop', null, {}], [14.4, 'shock', 'stop', null, {}]], man: [[10.2, 'shock', 'stop', null, {}], [14.4, 'sad', 'rest', null, {}]] },
      3: { coroner: [[17.9, 'deadpan', 'cross', null, {}]], juror: [[17.9, 'worry', 'rest', null, {}]] },
      4: { clerk: [[20.9, 'deadpan', 'cross', null, {}]], brewerO: [[20.9, 'smug', 'point', null, {}]] },
    };
    const nAct = (k) => (s2, lt, T) => { const U = SNt[k].g.userData, cast = U.cast || {}, tl = NTL[k] || {}; let i = 0; for (const key in cast) actOne(cast[key], tl[key] || IDLE3, i++, T);
      
      };
    const NPlan = MO.planShots(NAN.map((a, n) => ({ id: n, anchor: { p: a.p, l: a.l, fov: a.fov }, dur: NB[n + 1] - NB[n], hand: a.hand }))), NTr = MO.planTransitions(NAN.length - 1, 41).map(t => t === 'flash' ? 'dissolve' : t);
    const NAN2 = window.__NAN2 || [{"a": {"p": [2.88, 5.15, 12.67], "l": [0, 2.42, -5.53], "fov": 56}, "b": {"p": [-2.49, 1.99, 11.45], "l": [-0.27, 0.56, -2.57], "fov": 40}}, {"a": {"p": [-2.23, 2.19, 10.55], "l": [-0.18, 0.49, -2.42], "fov": 46}, "b": {"p": [2.18, 2.02, 12.49], "l": [-0.18, 0.51, -2.42], "fov": 40}}, {"a": {"p": [1.69, 2.05, 9.37], "l": [-0.21, 0.49, -2.61], "fov": 46}, "b": {"p": [-2.39, 1.9, 11.16], "l": [-0.21, 0.5, -2.61], "fov": 40}}, {"a": {"p": [-1.8, 1.94, 7.2], "l": [-0.26, 0.47, -2.56], "fov": 56}, "b": {"p": [1.92, 1.9, 11.2], "l": [-0.26, 0.5, -2.56], "fov": 40}}, {"a": {"p": [1.82, 2.09, 9.83], "l": [-0.15, 0.47, -2.6], "fov": 46}, "b": {"p": [-2.42, 1.94, 11.72], "l": [-0.15, 0.48, -2.6], "fov": 40}}, {"a": {"p": [-2.16, 2.13, 9.52], "l": [-0.26, 0.57, -2.47], "fov": 46}, "b": {"p": [1.92, 1.98, 11.3], "l": [-0.26, 0.58, -2.47], "fov": 40}}, {"a": {"p": [1.34, 2, 7.12], "l": [-0.2, 0.54, -2.6], "fov": 56}, "b": {"p": [-2.36, 1.97, 11.08], "l": [-0.2, 0.58, -2.6], "fov": 40}}]; if (NAN2) NPlan.shots.forEach((sh, n) => { if (NAN2[n]) { sh.a = NAN2[n].a; sh.b = NAN2[n].b; sh.ease = MO.E.inOutSine; sh.path = null; sh.rack = null; } });
    const NV = NPlan.shots.map((sh, n) => ({ ...SNt[NSC[n]], ...sh, t0: NB[n], t1: NB[n + 1], tr: n ? NTr[n - 1] : null, trDir: n % 2 ? 1 : -1, act: nAct(NSC[n]) }));
    window.darkReport = () => ({ shots: NPlan.report, transitions: NTr, cuts: NV.map(s => [s.t0, s.t1, s.label, s.move, s.tr]) }); window.darkShots = NV; window.__SNt = SNt; window.__NSC = NSC; window.__NB = NB; window.__cam = cam;
    const NCAP = [["WHY DID LONDON", 0, 1.04], ["ONCE DROWN IN", 1.04, 2.0], ["BEER?", 2.0, 2.88], ["ON OCTOBER", 2.88, 3.44], ["SEVENTEENTH", 3.44, 4.28], ["EIGHTEEN", 4.28, 4.72], ["FOURTEEN", 4.72, 5.52], ["A HUGE WOODEN", 5.52, 6.48], ["VAT OF PORTER", 6.48, 7.44], ["BURST AT A", 7.44, 8.12], ["BREWERY NEAR", 8.12, 8.72], ["TOTTENHAM COURT", 8.72, 9.44], ["ROAD", 9.44, 10.32], ["IT BROKE OTHER", 10.32, 11.04], ["VATS", 11.04, 11.64], ["AND WELL OVER", 11.64, 12.32], ["A HUNDRED", 12.32, 13.04], ["THOUSAND GALLONS", 13.04, 13.84], ["OF BEER FLOODED", 13.84, 14.76], ["THE STREETS OF", 14.76, 15.28], ["ST GILES", 15.28, 16.56], ["EIGHT PEOPLE", 16.56, 17.2], ["DIED", 17.2, 18.24], ["THE INQUEST", 18.24, 18.88], ["RULED IT AN", 18.88, 19.52], ["ACT OF GOD", 19.52, 20.64], ["AND THE BREWERY", 20.64, 21.48], ["REPORTEDLY GOT", 21.48, 22.16], ["ITS TAX BACK", 22.16, 22.84], ["ON THE LOST", 22.84, 23.36], ["BEER", 23.36, 24.24], ["LONDONERS WANTED", 24.24, 24.96], ["A DRINK", 24.96, 25.84], ["THEY GOT ONE", 25.84, 26.88], ["JUST NOT LIKE", 26.88, 27.96], ["THAT", 27.96, 28.8]];
    window.renderDark = (T) => mkRender(NV, 28.8, NCAP)(T);
    window.giPrebakeAll = async () => { if (!GIQ) return; for (const s of SNt) { SCN.forEach(x => x.g.visible = x === s); applyLook(s.look, new THREE.Vector3(0, 2, -3), s.light); scene.background = sk[s.bg]; await giBake(s); } return true; };
    window.bgViews = (k, v) => { const pl = MO.planShots([{ id: 0, anchor: { p: v.p, l: v.l, fov: v.fov }, dur: 1 }]).shots[0]; const sh = { ...SNt[k], ...pl, t0: 0, t1: 1, tr: null, act: () => { } }; mkRender([sh], 1, [])(.5); return true; }; }
  if (QP.get('story') === 'arsenic') { const IDLE3 = [[0, 'deadpan', 'rest']]; Object.assign(LOOK, {
      parlour: { bg: '#1a1610', fog: ['#1a1610', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.85, bloom: [.3, .8, 1.2], env: .1 },
      slab: { bg: '#14100c', fog: ['#14100c', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.85, bloom: [.3, .8, 1.2], env: .1 },
      goods: { bg: '#1a1812', fog: ['#1a1812', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.85, bloom: [.3, .8, 1.2], env: .1 },
      surgery: { bg: '#101a18', fog: ['#101a18', 34, 90], hemi: ['#e8fff8', '#1c2c30', .4], key: ['#d8fff0', .8, [3, 7, 7]], rim: ['#7affc0', .5, [-4, 3, -3]], exp: 0.85, bloom: [.2, .8, 1.3], env: .1 } });
    sk.parlour = skyTex('#1a1610', '#1a1610', '#1a1610'); sk.slab = skyTex('#14100c', '#14100c', '#14100c'); sk.goods = skyTex('#1a1812', '#1a1812', '#1a1812'); sk.surgery = skyTex('#101a18', '#101a18', '#101a18');
    const NH = { THREE, std, ctex, clouds, cloudTex, comet, person, makeChar, S, box };
    const addN = (fn, look, bg, label) => { const g = mkC(); fn(g, NH); if (QP.get('bg')) { Object.values(g.userData.cast || {}).forEach(c => c.visible = false); } SCN.push({ g, up: { bump: QP.has('bump') ? +QP.get('bump') : .5, grime: QP.has('grime') ? +QP.get('grime') : .1 }, look, bg, t0: 0, t1: 1, a: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, b: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, ap: .0004, mb: .008, sharp: true, act: () => { }, label }); return SCN[SCN.length - 1]; };
    const SNt = [addN(AR.parlour, 'parlour', 'parlour', 'GRNRM'), addN(AR.slab, 'slab', 'slab', 'SLAB'), addN(AR.goods, 'goods', 'goods', 'GOODS'), addN(AR.surgery, 'surgery', 'surgery', 'SURGERY')];
    const NB = [0, 3.3, 9.8, 15.0, 19.6, 25.3, 30.3];
    const NSC = [0, 1, 2, 3, 0, 3];
    const NAN = JSON.parse(QP.get('nan') || 'null') || window.__NAN || [
      { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 } ];
    const NTL = {
      0: { lady: [[0, 'proud', 'present', null, {}], [19.6, 'smug', 'point', null, {}]], lord: [[0, 'smug', 'point', null, {}], [19.6, 'proud', 'present', null, {}]] },
      1: { scheele: [[3.3, 'proud', 'present', null, {}]], assistant: [[3.3, 'awe', 'present', null, {}]] },
      2: { shopkeeper: [[9.8, 'proud', 'present', null, {}]], customer: [[9.8, 'awe', 'present', null, {}]] },
      3: { doctor: [[15.0, 'worry', 'rest', null, {}], [25.3, 'worry', 'rest', null, {}]], patient: [[15.0, 'sad', 'rest', null, {}], [25.3, 'sad', 'rest', null, {}]] },
    };
    const nAct = (k) => (s2, lt, T) => { const U = SNt[k].g.userData, cast = U.cast || {}, tl = NTL[k] || {}; let i = 0; for (const key in cast) actOne(cast[key], tl[key] || IDLE3, i++, T);
      
      };
    const NPlan = MO.planShots(NAN.map((a, n) => ({ id: n, anchor: { p: a.p, l: a.l, fov: a.fov }, dur: NB[n + 1] - NB[n], hand: a.hand }))), NTr = MO.planTransitions(NAN.length - 1, 41).map(t => t === 'flash' ? 'dissolve' : t);
    const NAN2 = window.__NAN2 || [{"a": {"p": [1.32, 2.02, 7.39], "l": [-0.26, 0.53, -2.57], "fov": 56}, "b": {"p": [-2.48, 1.99, 11.45], "l": [-0.26, 0.56, -2.57], "fov": 40}}, {"a": {"p": [-2.12, 1.97, 9.51], "l": [-0.21, 0.4, -2.52], "fov": 46}, "b": {"p": [1.98, 1.82, 11.3], "l": [-0.21, 0.42, -2.52], "fov": 40}}, {"a": {"p": [1.8, 2.15, 9.8], "l": [-0.15, 0.54, -2.53], "fov": 46}, "b": {"p": [-2.39, 2, 11.64], "l": [-0.15, 0.56, -2.53], "fov": 40}}, {"a": {"p": [-1.77, 1.89, 7.32], "l": [-0.2, 0.41, -2.55], "fov": 56}, "b": {"p": [2, 1.85, 11.37], "l": [-0.2, 0.44, -2.55], "fov": 40}}, {"a": {"p": [1.68, 2.15, 9.7], "l": [-0.26, 0.54, -2.58], "fov": 46}, "b": {"p": [-2.5, 1.99, 11.54], "l": [-0.26, 0.56, -2.58], "fov": 40}}, {"a": {"p": [-2.17, 2.02, 9.79], "l": [-0.22, 0.41, -2.54], "fov": 46}, "b": {"p": [2.02, 1.87, 11.63], "l": [-0.22, 0.43, -2.54], "fov": 40}}]; if (NAN2) NPlan.shots.forEach((sh, n) => { if (NAN2[n]) { sh.a = NAN2[n].a; sh.b = NAN2[n].b; sh.ease = MO.E.inOutSine; sh.path = null; sh.rack = null; } });
    const NV = NPlan.shots.map((sh, n) => ({ ...SNt[NSC[n]], ...sh, t0: NB[n], t1: NB[n + 1], tr: n ? NTr[n - 1] : null, trDir: n % 2 ? 1 : -1, act: nAct(NSC[n]) }));
    window.darkReport = () => ({ shots: NPlan.report, transitions: NTr, cuts: NV.map(s => [s.t0, s.t1, s.label, s.move, s.tr]) }); window.darkShots = NV; window.__SNt = SNt; window.__NSC = NSC; window.__NB = NB; window.__cam = cam;
    const NCAP = [["WHY DID", 0, 0.56], ["VICTORIANS COVER", 0.56, 1.44], ["THEIR WALLS IN", 1.44, 2.24], ["POISON?", 2.24, 3.36], ["IN THE LATE", 3.36, 3.84], ["SEVENTEEN", 3.84, 4.24], ["HUNDREDS", 4.24, 4.96], ["SWEDISH CHEMIST", 4.96, 5.76], ["CARL SCHEELE", 5.76, 6.64], ["CREATED A BRIGHT", 6.64, 7.6], ["GREEN PIGMENT", 7.6, 8.4], ["MADE WITH", 8.4, 8.84], ["ARSENIC", 8.84, 9.84], ["BY THE EIGHTEEN", 9.84, 10.48], ["HUNDREDS", 10.48, 11.04], ["IT COLORED", 11.04, 11.52], ["WALLPAPER", 11.52, 12.36], ["DRESSES", 12.36, 13.08], ["CANDLES", 13.08, 13.72], ["AND EVEN TOYS", 13.72, 15.12], ["DOCTORS BEGAN", 15.12, 15.84], ["WARNING THAT", 15.84, 16.48], ["DAMP ROOMS WITH", 16.48, 17.28], ["GREEN WALLS", 17.28, 18.0], ["COULD MAKE", 18.0, 18.4], ["PEOPLE SICK", 18.4, 19.68], ["STILL", 19.68, 20.4], ["EVERYONE WANTED", 20.4, 21.28], ["THAT SHADE", 21.28, 22.12], ["AND IT ONLY", 22.12, 22.64], ["FADED FROM USE", 22.64, 23.48], ["BY THE EARLY", 23.48, 24.08], ["NINETEEN", 24.08, 24.48], ["HUNDREDS", 24.48, 25.44], ["VICTORIANS", 25.44, 26.2], ["WANTED WALLS TO", 26.2, 27.04], ["DIE FOR", 27.04, 28.16], ["DOCTORS SAID", 28.16, 29.12], ["SOME DID", 29.12, 30.3]];
    window.renderDark = (T) => mkRender(NV, 30.3, NCAP)(T);
    window.giPrebakeAll = async () => { if (!GIQ) return; for (const s of SNt) { SCN.forEach(x => x.g.visible = x === s); applyLook(s.look, new THREE.Vector3(0, 2, -3), s.light); scene.background = sk[s.bg]; await giBake(s); } return true; };
    window.bgViews = (k, v) => { const pl = MO.planShots([{ id: 0, anchor: { p: v.p, l: v.l, fov: v.fov }, dur: 1 }]).shots[0]; const sh = { ...SNt[k], ...pl, t0: 0, t1: 1, tr: null, act: () => { } }; mkRender([sh], 1, [])(.5); return true; }; }
  if (QP.get('story') === 'prohib') { const IDLE3 = [[0, 'deadpan', 'rest']]; Object.assign(LOOK, {
      speak: { bg: '#140c0a', fog: ['#140c0a', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.85, bloom: [.3, .8, 1.2], env: .1 },
      plant: { bg: '#101614', fog: ['#101614', 34, 90], hemi: ['#e8fff8', '#1c2c30', .4], key: ['#d8fff0', .8, [3, 7, 7]], rim: ['#7affc0', .5, [-4, 3, -3]], exp: 0.85, bloom: [.2, .8, 1.3], env: .1 },
      ware: { bg: '#0a0c12', fog: ['#0a0c12', 34, 90], hemi: ['#c8d8ff', '#101420', .3], key: ['#c8d8ff', .8, [-3, 7, 6]], rim: ['#ffb060', .6, [4, 3, -3]], exp: 1.2, bloom: [.4, .8, 1.1], env: .1 },
      office: { bg: '#14140e', fog: ['#14140e', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.85, bloom: [.3, .8, 1.2], env: .1 },
      morgue: { bg: '#10181a', fog: ['#10181a', 34, 90], hemi: ['#e8fff8', '#1c2c30', .4], key: ['#d8fff0', .8, [3, 7, 7]], rim: ['#7affc0', .5, [-4, 3, -3]], exp: 0.85, bloom: [.2, .8, 1.3], env: .1 } });
    sk.speak = skyTex('#140c0a', '#140c0a', '#140c0a'); sk.plant = skyTex('#101614', '#101614', '#101614'); sk.ware = skyTex('#0a0c12', '#0a0c12', '#0a0c12'); sk.office = skyTex('#14140e', '#14140e', '#14140e'); sk.morgue = skyTex('#10181a', '#10181a', '#10181a');
    const NH = { THREE, std, ctex, clouds, cloudTex, comet, person, makeChar, S, box };
    const addN = (fn, look, bg, label) => { const g = mkC(); fn(g, NH); if (QP.get('bg')) { Object.values(g.userData.cast || {}).forEach(c => c.visible = false); } SCN.push({ g, up: { bump: QP.has('bump') ? +QP.get('bump') : .5, grime: QP.has('grime') ? +QP.get('grime') : .1 }, look, bg, t0: 0, t1: 1, a: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, b: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, ap: .0004, mb: .008, sharp: true, act: () => { }, label }); return SCN[SCN.length - 1]; };
    const SNt = [addN(PH.speak, 'speak', 'speak', 'SPEAK'), addN(PH.plant, 'plant', 'plant', 'PLANT'), addN(PH.ware, 'ware', 'ware', 'WARE'), addN(PH.office, 'office', 'office', 'OFFICE'), addN(PH.morgue, 'morgue', 'morgue', 'MORGUE')];
    const NB = [0, 3.9, 8.5, 12.0, 15.3, 21.1, 24.5, 28.7];
    const NSC = [3, 1, 2, 3, 4, 4, 0];
    const NAN = JSON.parse(QP.get('nan') || 'null') || window.__NAN || [
      { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 } ];
    const NTL = {
      3: { official: [[0, 'smug', 'point', null, {}], [12.0, 'smug', 'point', null, {}]], agent: [[0, 'deadpan', 'cross', null, {}], [12.0, 'deadpan', 'cross', null, {}]] },
      1: { chemist: [[3.9, 'proud', 'present', null, {}]], workerP: [[3.9, 'deadpan', 'cross', null, {}]] },
      2: { boss: [[8.5, 'smug', 'point', null, {}]], runnerB: [[8.5, 'grit', 'present', null, {}]] },
      4: { norris: [[15.3, 'grit', 'present', null, {}], [21.1, 'grit', 'present', null, {}]], assistantM: [[15.3, 'worry', 'rest', null, {}], [21.1, 'sad', 'rest', null, {}]] },
      0: { flapper: [[24.5, 'smug', 'point', null, {}]], guy: [[24.5, 'worry', 'rest', null, {}]] },
    };
    const nAct = (k) => (s2, lt, T) => { const U = SNt[k].g.userData, cast = U.cast || {}, tl = NTL[k] || {}; let i = 0; for (const key in cast) actOne(cast[key], tl[key] || IDLE3, i++, T);
      
      };
    const NPlan = MO.planShots(NAN.map((a, n) => ({ id: n, anchor: { p: a.p, l: a.l, fov: a.fov }, dur: NB[n + 1] - NB[n], hand: a.hand }))), NTr = MO.planTransitions(NAN.length - 1, 41).map(t => t === 'flash' ? 'dissolve' : t);
    const NAN2 = window.__NAN2 || [{"a": {"p": [1.31, 2.01, 7.3], "l": [-0.23, 0.55, -2.47], "fov": 56}, "b": {"p": [-2.41, 1.98, 11.25], "l": [-0.23, 0.58, -2.47], "fov": 40}}, {"a": {"p": [-2.18, 2.01, 10.06], "l": [-0.2, 0.38, -2.47], "fov": 46}, "b": {"p": [2.09, 1.86, 11.99], "l": [-0.2, 0.39, -2.47], "fov": 40}}, {"a": {"p": [1.71, 2.12, 9.43], "l": [-0.18, 0.56, -2.5], "fov": 46}, "b": {"p": [-2.36, 1.97, 11.22], "l": [-0.18, 0.58, -2.5], "fov": 40}}, {"a": {"p": [-1.83, 2.03, 7.62], "l": [-0.23, 0.52, -2.44], "fov": 56}, "b": {"p": [2.01, 1.99, 11.72], "l": [-0.23, 0.55, -2.44], "fov": 40}}, {"a": {"p": [1.77, 2.07, 9.89], "l": [-0.19, 0.46, -2.49], "fov": 46}, "b": {"p": [-2.45, 1.92, 11.77], "l": [-0.19, 0.47, -2.49], "fov": 40}}, {"a": {"p": [-2.07, 2.06, 9.59], "l": [-0.15, 0.48, -2.49], "fov": 46}, "b": {"p": [2.04, 1.91, 11.38], "l": [-0.15, 0.5, -2.49], "fov": 40}}, {"a": {"p": [1.24, 1.99, 6.92], "l": [-0.26, 0.56, -2.59], "fov": 56}, "b": {"p": [-2.38, 1.96, 10.78], "l": [-0.26, 0.6, -2.59], "fov": 40}}]; if (NAN2) NPlan.shots.forEach((sh, n) => { if (NAN2[n]) { sh.a = NAN2[n].a; sh.b = NAN2[n].b; sh.ease = MO.E.inOutSine; sh.path = null; sh.rack = null; } });
    const NV = NPlan.shots.map((sh, n) => ({ ...SNt[NSC[n]], ...sh, t0: NB[n], t1: NB[n + 1], tr: n ? NTr[n - 1] : null, trDir: n % 2 ? 1 : -1, act: nAct(NSC[n]) }));
    window.darkReport = () => ({ shots: NPlan.report, transitions: NTr, cuts: NV.map(s => [s.t0, s.t1, s.label, s.move, s.tr]) }); window.darkShots = NV; window.__SNt = SNt; window.__NSC = NSC; window.__NB = NB; window.__cam = cam;
    const NCAP = [["WHY DID THE", 0, 0.56], ["U.S", 0.56, 0.88], ["GOVERNMENT", 0.88, 1.36], ["POISON ALCOHOL", 1.36, 2.52], ["DURING", 2.52, 2.72], ["PROHIBITION?", 2.72, 3.92], ["INDUSTRIAL", 3.92, 4.48], ["ALCOHOL WAS", 4.48, 5.28], ["ALREADY TREATED", 5.28, 6.0], ["WITH CHEMICALS", 6.0, 6.8], ["SO NOBODY COULD", 6.8, 7.6], ["DRINK IT", 7.6, 8.56], ["BOOTLEGGERS", 8.56, 9.28], ["STOLE IT AND", 9.28, 10.0], ["CLEANED IT UP", 10.0, 10.88], ["SO IN THE", 10.88, 11.36], ["NINETEEN", 11.36, 11.68], ["TWENTIES THE", 11.68, 12.56], ["GOVERNMENT MADE", 12.56, 13.12], ["THE MIX EVEN", 13.12, 14.0], ["MORE TOXIC", 14.0, 15.36], ["NEW YORK'S", 15.36, 15.92], ["MEDICAL", 15.92, 16.2], ["EXAMINER", 16.2, 16.72], ["CHARLES NORRIS", 16.72, 17.92], ["CALLED IT A", 17.92, 18.44], ["NOBLE EXPERIMENT", 18.44, 19.52], ["IN", 19.52, 19.6], ["EXTERMINATION", 19.6, 21.16], ["ESTIMATES SAY", 21.16, 22.0], ["ABOUT TEN", 22.0, 22.56], ["THOUSAND PEOPLE", 22.56, 23.36], ["DIED", 23.36, 24.28], ["THE LAW SAID", 24.28, 25.2], ["DON'T DRINK", 25.2, 26.24], ["THE GOVERNMENT", 26.24, 26.8], ["ADDED", 26.8, 27.44], ["OR ELSE", 27.44, 28.7]];
    window.renderDark = (T) => mkRender(NV, 28.7, NCAP)(T);
    window.giPrebakeAll = async () => { if (!GIQ) return; for (const s of SNt) { SCN.forEach(x => x.g.visible = x === s); applyLook(s.look, new THREE.Vector3(0, 2, -3), s.light); scene.background = sk[s.bg]; await giBake(s); } return true; };
    window.bgViews = (k, v) => { const pl = MO.planShots([{ id: 0, anchor: { p: v.p, l: v.l, fov: v.fov }, dur: 1 }]).shots[0]; const sh = { ...SNt[k], ...pl, t0: 0, t1: 1, tr: null, act: () => { } }; mkRender([sh], 1, [])(.5); return true; }; }
  if (QP.get('story') === 'radi2') { const IDLE3 = [[0, 'deadpan', 'rest']]; Object.assign(LOOK, {
      drug: { bg: '#16140e', fog: ['#16140e', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: .62, bloom: [.3, .8, 1.2], env: .1 },
      fact: { bg: '#14120e', fog: ['#14120e', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.9, bloom: [.3, .8, 1.2], env: .1 },
      club: { bg: '#9ac8f0', fog: ['#9ac8f0', 50, 140], hemi: ['#ffffff', '#5a7a4a', .4], key: ['#fff0c8', .7, [6, 10, 8]], rim: ['#ffd8a0', .5, [-4, 3, -3]], exp: 0.68, bloom: [.15, .8, 1.3], env: .1 },
      sick: { bg: '#101a20', fog: ['#101a20', 34, 90], hemi: ['#e8fff8', '#1c2c30', .4], key: ['#d8fff0', .8, [3, 7, 7]], rim: ['#7affc0', .5, [-4, 3, -3]], exp: 0.75, bloom: [.2, .8, 1.3], env: .1 },
      study: { bg: '#080c0a', fog: ['#080c0a', 34, 90], hemi: ['#c8d8ff', '#101420', .3], key: ['#c8d8ff', .8, [-3, 7, 6]], rim: ['#ffb060', .6, [4, 3, -3]], exp: 1.15, bloom: [.4, .8, 1.1], env: .1 } });
    sk.drug = skyTex('#16140e', '#16140e', '#16140e'); sk.fact = skyTex('#14120e', '#14120e', '#14120e'); sk.club = skyTex('#9ac8f0', '#9ac8f0', '#9ac8f0'); sk.sick = skyTex('#101a20', '#101a20', '#101a20'); sk.study = skyTex('#080c0a', '#080c0a', '#080c0a');
    const NH = { THREE, std, ctex, clouds, cloudTex, comet, person, makeChar, S, box };
    const addN = (fn, look, bg, label) => { const g = mkC(); fn(g, NH); if (QP.get('bg')) { Object.values(g.userData.cast || {}).forEach(c => c.visible = false); } SCN.push({ g, up: { bump: QP.has('bump') ? +QP.get('bump') : .5, grime: QP.has('grime') ? +QP.get('grime') : .1 }, look, bg, t0: 0, t1: 1, a: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, b: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, ap: .0004, mb: .008, sharp: true, act: () => { }, label }); return SCN[SCN.length - 1]; };
    const SNt = [addN(R2.drug, 'drug', 'drug', 'DRUG'), addN(R2.fact, 'fact', 'fact', 'FACT'), addN(R2.club, 'club', 'club', 'CLUB'), addN(R2.sick, 'sick', 'sick', 'SICK'), addN(R2.study, 'study', 'study', 'STUDY')];
    const NB = [0, 2.6, 5.0, 8.6, 12.6, 14.4, 17.3, 21.1, 22.8, 26.0, 28.3, 30.1, 32.4, 34.5];
    const NSC = [0, 0, 0, 1, 0, 1, 2, 2, 3, 3, 3, 2, 4];
    const NAN = JSON.parse(QP.get('nan') || 'null') || window.__NAN || [
      { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 } ];
    const NTL = {
      0: { bailey: [[0, 'proud', 'present', null, {}], [2.6, 'proud', 'present', null, {}], [5.0, 'smug', 'point', null, {}], [12.6, 'deadpan', 'cross', null, {}]], cust: [[0, 'awe', 'present', null, {}], [2.6, 'awe', 'present', null, {}], [5.0, 'awe', 'present', null, {}], [12.6, 'worry', 'rest', null, {}]] },
      1: { bailey: [[8.6, 'proud', 'present', null, {}], [14.4, 'smug', 'point', null, {}]], wr: [[8.6, 'grit', 'present', null, {}], [14.4, 'grit', 'present', null, {}]] },
      2: { byers: [[17.3, 'proud', 'present', null, {}], [21.1, 'proud', 'present', null, {}], [30.1, 'proud', 'present', null, {}]], caddy: [[17.3, 'worry', 'rest', null, {}], [21.1, 'shock', 'stop', null, {}], [30.1, 'worry', 'rest', null, {}]] },
      3: { byers: [[22.8, 'sad', 'rest', null, {}], [26.0, 'sad', 'rest', null, {}], [28.3, 'sad', 'rest', null, {}]], doctor: [[22.8, 'worry', 'rest', null, {}], [26.0, 'shock', 'stop', null, {}], [28.3, 'deadpan', 'cross', null, {}]] },
      4: { },
    };
    const nAct = (k) => (s2, lt, T) => { const U = SNt[k].g.userData, cast = U.cast || {}, tl = NTL[k] || {}; let i = 0; for (const key in cast) actOne(cast[key], tl[key] || IDLE3, i++, T);
      
      };
    const NPlan = MO.planShots(NAN.map((a, n) => ({ id: n, anchor: { p: a.p, l: a.l, fov: a.fov }, dur: NB[n + 1] - NB[n], hand: a.hand }))), NTr = MO.planTransitions(NAN.length - 1, 41).map(t => t === 'flash' ? 'dissolve' : t);
    const NAN2 = window.__NAN2 || [{"a": {"p": [1.05, 2.3, 1.97], "l": [-0.2, 2.05, -3.9], "fov": 26}, "b": {"p": [0.27, 2.3, 5.14], "l": [-0.2, 2.06, -3.9], "fov": 17}}, {"a": {"p": [4.11, 5.72, 13.72], "l": [0, 2.44, -5.6], "fov": 56}, "b": {"p": [-0.94, 2.29, 11.32], "l": [0.04, 0.53, -2.67], "fov": 44}}, {"a": {"p": [1.93, 0.06, 11.4], "l": [-0.05, 0.51, -2.63], "fov": 44}, "b": {"p": [0.37, 0.16, 7.27], "l": [1.41, 1.04, -2.63], "fov": 32}}, {"a": {"p": [1.87, 6.35, 9.1], "l": [-0.19, 0.48, -2.59], "fov": 50, "roll": 0}, "b": {"p": [-2.22, 5.18, 11.83], "l": [-0.19, 0.52, -2.59], "fov": 42}}, {"a": {"p": [2.2, 1.56, 7.69], "l": [1.46, 1.02, -2.79], "fov": 32}, "b": {"p": [1.46, 1.56, 12.21], "l": [1.46, 1.03, -2.79], "fov": 22}}, {"a": {"p": [-2.26, 7.61, 8.67], "l": [-0.29, 0.47, -2.55], "fov": 50}, "b": {"p": [-1.61, 6.22, 6.03], "l": [-1.61, 0.81, -2.41], "fov": 34}}, {"a": {"p": [0.97, 1.89, 9.18], "l": [-1.08, 0.58, -2.44], "fov": 46}, "b": {"p": [-2.96, 1.95, 10.97], "l": [-1.08, 0.59, -2.44], "fov": 40}}, {"a": {"p": [1.05, 0.95, 7.58], "l": [-0.03, 0.99, -2.7], "fov": 30}, "b": {"p": [-0.03, 1, 11.25], "l": [-0.03, 1, -2.7], "fov": 22}}, {"a": {"p": [2.05, 2.09, 9.67], "l": [0.35, 0.56, -2.39], "fov": 44, "roll": 0.15}, "b": {"p": [-1.52, 2.15, 10.91], "l": [0.35, 0.57, -2.39], "fov": 40, "roll": 0.15}}, {"a": {"p": [-1.11, 6.33, 7.6], "l": [0.29, 0.55, -2.32], "fov": 48}, "b": {"p": [-0.77, 6.11, 5.67], "l": [-0.77, 0.81, -2.6], "fov": 34}}, {"a": {"p": [3.52, 4.44, 12.62], "l": [1.6, 1.65, -5.61], "fov": 58}, "b": {"p": [-0.42, 1.95, 7.26], "l": [0.25, 0.59, -2.4], "fov": 52}}, {"a": {"p": [3.03, 2.67, 5.44], "l": [4.8, 1.04, -4.6], "fov": 34}, "b": {"p": [4.21, 1.59, 3.86], "l": [4.8, 0.67, -4.6], "fov": 24}}, {"a": {"p": [0, 2.99, 5.79], "l": [0, 1.87, -5.4], "fov": 40}, "b": {"p": [0, 2.99, 5.79], "l": [0, 1.87, -5.4], "fov": 40}}]; if (NAN2) NPlan.shots.forEach((sh, n) => { if (NAN2[n]) { sh.a = NAN2[n].a; sh.b = NAN2[n].b; sh.ease = MO.E.inOutSine; sh.path = null; sh.rack = null; } }); const SHK = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0]; NPlan.shots.forEach((sh, n) => { if (SHK[n]) sh.shake = true; });
    const NV = NPlan.shots.map((sh, n) => ({ ...SNt[NSC[n]], ...sh, t0: NB[n], t1: NB[n + 1], tr: n ? NTr[n - 1] : null, trDir: n % 2 ? 1 : -1, act: nAct(NSC[n]) }));
    window.darkReport = () => ({ shots: NPlan.report, transitions: NTr, cuts: NV.map(s => [s.t0, s.t1, s.label, s.move, s.tr]) }); window.darkShots = NV; window.__SNt = SNt; window.__NSC = NSC; window.__NB = NB; window.__cam = cam;
    const NCAP = [["WHY DID AMERICANS", 0, 1.08], ["DRINK RADIOACTIVE", 1.08, 1.8], ["WATER", 1.8, 2.52], ["FOR THEIR HEALTH?", 2.52, 3.8], ["IN THE NINETEEN", 3.8, 4.4], ["TWENTIES", 4.4, 5.0], ["A MAN CALLING", 5.0, 5.68], ["HIMSELF DOCTOR", 5.68, 6.44], ["BAILEY", 6.44, 7.2], ["SOLD RADITHOR", 7.2, 8.64], ["RADIUM DISSOLVED", 8.64, 9.08], ["IN", 9.08, 9.52], ["WATER", 9.52, 10.24], ["AS A CURE", 10.24, 10.8], ["FOR ALMOST", 10.8, 11.68], ["EVERYTHING.", 11.68, 12.56], ["HE WAS NOT", 12.56, 13.36], ["A DOCTOR.", 13.36, 14.4], ["HE SOLD AROUND", 14.4, 15.2], ["FOUR HUNDRED", 15.2, 15.78], ["THOUSAND", 15.78, 16.36], ["BOTTLES.", 16.36, 17.28], ["A WEALTHY GOLFER", 17.28, 18.24], ["NAMED EBEN BYERS", 18.24, 19.32], ["DRANK MORE THAN", 19.32, 19.92], ["A THOUSAND OF", 19.92, 20.64], ["THEM", 20.64, 21.12], ["SURE IT MADE", 21.12, 21.68], ["HIM STRONGER.", 21.68, 22.8], ["IN NINETEEN", 22.8, 23.44], ["THIRTY-TWO", 23.44, 24.08], ["HE DIED OF", 24.08, 24.8], ["RADIUM POISONING", 24.8, 25.88], ["AND HIS JAW", 25.88, 26.56], ["HAD TO BE", 26.56, 26.88], ["REMOVED FIRST.", 26.88, 28.32], ["THE FAD DIED", 28.32, 29.2], ["WITH HIM.", 29.2, 30.08], ["BYERS WANTED TO", 30.08, 30.96], ["GLOW WITH HEALTH.", 30.96, 32.4], ["SADLY", 32.4, 33.24], ["ONLY HIS BONES", 33.24, 34.04], ["DID.", 34.04, 34.5]];
    window.renderDark = (T) => mkRender(NV, 34.5, NCAP)(T);
    window.giPrebakeAll = async () => { if (!GIQ) return; for (const s of SNt) { SCN.forEach(x => x.g.visible = x === s); applyLook(s.look, new THREE.Vector3(0, 2, -3), s.light); scene.background = sk[s.bg]; await giBake(s); } return true; };
    window.bgViews = (k, v) => { const pl = MO.planShots([{ id: 0, anchor: { p: v.p, l: v.l, fov: v.fov }, dur: 1 }]).shots[0]; const sh = { ...SNt[k], ...pl, t0: 0, t1: 1, tr: null, act: () => { } }; mkRender([sh], 1, [])(.5); return true; }; }
  if (QP.get('story') === 'dance') { const IDLE3 = [[0, 'deadpan', 'rest']]; Object.assign(LOOK, {
      dstreet: { bg: '#1c1610', fog: ['#1c1610', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.85, bloom: [.3, .8, 1.2], env: .1 },
      dsquare: { bg: '#1a1410', fog: ['#1a1410', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.85, bloom: [.3, .8, 1.2], env: .1 },
      dphys: { bg: '#16120e', fog: ['#16120e', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.85, bloom: [.3, .8, 1.2], env: .1 },
      dshrine: { bg: '#161412', fog: ['#161412', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.85, bloom: [.3, .8, 1.2], env: .1 } });
    sk.dstreet = skyTex('#1c1610', '#1c1610', '#1c1610'); sk.dsquare = skyTex('#1a1410', '#1a1410', '#1a1410'); sk.dphys = skyTex('#16120e', '#16120e', '#16120e'); sk.dshrine = skyTex('#161412', '#161412', '#161412');
    const NH = { THREE, std, ctex, clouds, cloudTex, comet, person, makeChar, S, box };
    const addN = (fn, look, bg, label) => { const g = mkC(); fn(g, NH); if (QP.get('bg')) { Object.values(g.userData.cast || {}).forEach(c => c.visible = false); } SCN.push({ g, up: { bump: QP.has('bump') ? +QP.get('bump') : .5, grime: QP.has('grime') ? +QP.get('grime') : .1 }, look, bg, t0: 0, t1: 1, a: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, b: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, ap: .0004, mb: .008, sharp: true, act: () => { }, label }); return SCN[SCN.length - 1]; };
    const SNt = [addN(DN.dstreet, 'dstreet', 'dstreet', 'DSTREET'), addN(DN.dsquare, 'dsquare', 'dsquare', 'DSQUARE'), addN(DN.dphys, 'dphys', 'dphys', 'DPHYS'), addN(DN.dshrine, 'dshrine', 'dshrine', 'DSHRINE')];
    const NB = [0, 2.8, 6.0, 9.6, 12.8, 16.0, 19.5, 21.0, 25.7, 28.2, 30.7, 33.0];
    const NSC = [1, 0, 0, 1, 2, 1, 1, 0, 2, 3, 1];
    const NAN = JSON.parse(QP.get('nan') || 'null') || window.__NAN || [
      { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 } ];
    const NTL = {
      1: { dancerA: [[0, 'awe', 'present', null, {}], [9.6, 'shock', 'stop', null, {}], [16.0, 'deadpan', 'cross', null, {}], [19.5, 'shock', 'stop', null, {}], [30.7, 'deadpan', 'cross', null, {}]], musician: [[0, 'shock', 'stop', null, {}], [9.6, 'shock', 'stop', null, {}], [16.0, 'sad', 'rest', null, {}], [19.5, 'sad', 'rest', null, {}], [30.7, 'sad', 'rest', null, {}]] },
      0: { troff: [[2.8, 'happy', 'cheer', null, {}], [6.0, 'happy', 'cheer', null, {}], [21.0, 'sad', 'rest', null, {}]], burgher: [[2.8, 'worry', 'rest', null, {}], [6.0, 'shock', 'stop', null, {}], [21.0, 'shock', 'stop', null, {}]] },
      2: { doctor: [[12.8, 'smug', 'point', null, {}], [25.7, 'smug', 'point', null, {}]], clerk: [[12.8, 'worry', 'rest', null, {}], [25.7, 'worry', 'rest', null, {}]] },
      3: { monk: [[28.2, 'deadpan', 'cross', null, {}]], dancerB: [[28.2, 'sad', 'rest', null, {}]] },
    };
    const nAct = (k) => (s2, lt, T) => { const U = SNt[k].g.userData, cast = U.cast || {}, tl = NTL[k] || {}; let i = 0; for (const key in cast) actOne(cast[key], tl[key] || IDLE3, i++, T);
      
      };
    const NPlan = MO.planShots(NAN.map((a, n) => ({ id: n, anchor: { p: a.p, l: a.l, fov: a.fov }, dur: NB[n + 1] - NB[n], hand: a.hand }))), NTr = MO.planTransitions(NAN.length - 1, 41).map(t => t === 'flash' ? 'dissolve' : t);
    const NAN2 = window.__NAN2 || [{"a": {"p": [4.16, 5.83, 14.02], "l": [0, 2.35, -5.54], "fov": 60}, "b": {"p": [-1.16, 2.2, 10.88], "l": [-0.21, 0.4, -2.67], "fov": 48}}, {"a": {"p": [1.82, 1.59, 8.36], "l": [0.18, 1.79, -3.31], "fov": 52}, "b": {"p": [-1.34, 0.79, 11.12], "l": [0.18, 1.82, -3.31], "fov": 42}}, {"a": {"p": [0.5, 1.72, 7.51], "l": [-1.26, 0.88, -2.48], "fov": 30}, "b": {"p": [-2.13, 1.8, 9.93], "l": [-1.26, 0.89, -2.48], "fov": 24}}, {"a": {"p": [-2.13, 4.74, 8.47], "l": [-0.16, 0.36, -2.7], "fov": 56}, "b": {"p": [0.77, 4.31, 10.57], "l": [-0.16, 0.4, -2.7], "fov": 48}}, {"a": {"p": [1.49, 1.99, 8.2], "l": [0, 0.59, -2.44], "fov": 56}, "b": {"p": [0, 1.86, 11.61], "l": [0, 0.64, -2.44], "fov": 42}}, {"a": {"p": [2.19, 0.77, 10.79], "l": [-0.18, 0.44, -2.68], "fov": 46}, "b": {"p": [-1.55, 0.67, 12.89], "l": [-0.18, 0.46, -2.68], "fov": 40}}, {"a": {"p": [-0.1, 1.67, 7.33], "l": [-1.83, 0.85, -2.46], "fov": 30}, "b": {"p": [-2.68, 1.75, 9.7], "l": [-1.83, 0.86, -2.46], "fov": 24}}, {"a": {"p": [2.23, 2.1, 6.96], "l": [0.18, 0.38, -2.7], "fov": 60}, "b": {"p": [-0.68, 2.05, 9.61], "l": [0.18, 0.42, -2.7], "fov": 48}}, {"a": {"p": [3.53, 2.04, 9.44], "l": [1.44, 1.04, -2.42], "fov": 30}, "b": {"p": [0.41, 2.13, 12.33], "l": [1.44, 1.05, -2.42], "fov": 24}}, {"a": {"p": [1.42, 1.78, 8.24], "l": [-0.1, 0.36, -2.55], "fov": 56}, "b": {"p": [-0.1, 1.65, 11.7], "l": [-0.1, 0.42, -2.55], "fov": 42}}, {"a": {"p": [-0.16, 1.49, 10.02], "l": [-0.16, 0.42, -2.68], "fov": 50}, "b": {"p": [-0.16, 1.49, 10.02], "l": [-0.16, 0.42, -2.68], "fov": 50}}]; if (NAN2) NPlan.shots.forEach((sh, n) => { if (NAN2[n]) { sh.a = NAN2[n].a; sh.b = NAN2[n].b; sh.ease = MO.E.inOutSine; sh.path = null; sh.rack = null; } }); const SHK = [false, false, false, false, false, false, true, false, false, false, false]; NPlan.shots.forEach((sh, n) => { if (SHK[n]) sh.shake = true; });
    const NV = NPlan.shots.map((sh, n) => ({ ...SNt[NSC[n]], ...sh, t0: NB[n], t1: NB[n + 1], tr: n ? NTr[n - 1] : null, trDir: n % 2 ? 1 : -1, act: nAct(NSC[n]) }));
    window.darkReport = () => ({ shots: NPlan.report, transitions: NTr, cuts: NV.map(s => [s.t0, s.t1, s.label, s.move, s.tr]) }); window.darkShots = NV; window.__SNt = SNt; window.__NSC = NSC; window.__NB = NB; window.__cam = cam;
    const NCAP = [["WHY DID A", 0, 0.56], ["WHOLE CITY DANCE", 0.56, 1.84], ["UNTIL IT", 1.84, 2.24], ["DROPPED?", 2.24, 2.88], ["IN JULY FIFTEEN", 2.88, 4.48], ["EIGHTEEN", 4.48, 5.24], ["A WOMAN IN", 5.24, 5.68], ["STRASBOURG BEGAN", 5.68, 6.8], ["DANCING IN THE", 6.8, 7.36], ["STREET AND COULD", 7.36, 8.32], ["NOT STOP", 8.32, 9.6], ["WITHIN WEEKS", 9.6, 10.56], ["DOZENS JOINED", 10.56, 11.28], ["HER", 11.28, 11.8], ["PERHAPS", 11.8, 12.08], ["HUNDREDS", 12.08, 13.2], ["DOCTORS BLAMED", 13.2, 14.08], ["HOT BLOOD", 14.08, 15.04], ["SO THE CITY", 15.04, 15.68], ["BUILT A STAGE", 15.68, 16.4], ["AND HIRED", 16.4, 16.92], ["MUSICIANS TO", 16.92, 17.52], ["HELP EVERYONE", 17.52, 18.32], ["DANCE IT OUT", 18.32, 19.52], ["IT DID NOT", 19.52, 20.24], ["HELP", 20.24, 21.04], ["SOME DANCERS", 21.04, 21.76], ["REPORTEDLY", 21.76, 22.44], ["COLLAPSED FROM", 22.44, 22.88], ["EXHAUSTION", 22.88, 23.8], ["THOUGH THE DEATH", 23.8, 24.32], ["TOLL IS", 24.32, 24.72], ["DISPUTED", 24.72, 25.76], ["HISTORIANS", 25.76, 26.44], ["SUSPECT MASS", 26.44, 27.25], ["HYSTERIA", 27.25, 28.24], ["THE CURE WAS", 28.24, 28.92], ["A TRIP TO", 28.92, 29.36], ["A MOUNTAIN", 29.36, 29.84], ["SHRINE", 29.84, 30.8], ["NOBODY ASKED FOR", 30.8, 31.52], ["A REFUND ON", 31.52, 32.2], ["THE BAND", 32.2, 33.0]];
    window.renderDark = (T) => mkRender(NV, 33.0, NCAP)(T);
    window.giPrebakeAll = async () => { if (!GIQ) return; for (const s of SNt) { SCN.forEach(x => x.g.visible = x === s); applyLook(s.look, new THREE.Vector3(0, 2, -3), s.light); scene.background = sk[s.bg]; await giBake(s); } return true; };
    window.bgViews = (k, v) => { const pl = MO.planShots([{ id: 0, anchor: { p: v.p, l: v.l, fov: v.fov }, dur: 1 }]).shots[0]; const sh = { ...SNt[k], ...pl, t0: 0, t1: 1, tr: null, act: () => { } }; mkRender([sh], 1, [])(.5); return true; }; }
  if (QP.get('story') === 'synod') { const IDLE3 = [[0, 'deadpan', 'rest']]; Object.assign(LOOK, {
      shall: { bg: '#1c1610', fog: ['#1c1610', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.85, bloom: [.3, .8, 1.2], env: .1 },
      scrypt: { bg: '#14110c', fog: ['#14110c', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.85, bloom: [.3, .8, 1.2], env: .1 },
      sjail: { bg: '#0c0e14', fog: ['#0c0e14', 34, 90], hemi: ['#c8d8ff', '#101420', .3], key: ['#c8d8ff', .8, [-3, 7, 6]], rim: ['#ffb060', .6, [4, 3, -3]], exp: 1.1, bloom: [.4, .8, 1.1], env: .1 },
      scouncil: { bg: '#1a1610', fog: ['#1a1610', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.85, bloom: [.3, .8, 1.2], env: .1 } });
    sk.shall = skyTex('#1c1610', '#1c1610', '#1c1610'); sk.scrypt = skyTex('#14110c', '#14110c', '#14110c'); sk.sjail = skyTex('#0c0e14', '#0c0e14', '#0c0e14'); sk.scouncil = skyTex('#1a1610', '#1a1610', '#1a1610');
    const NH = { THREE, std, ctex, clouds, cloudTex, comet, person, makeChar, S, box };
    const addN = (fn, look, bg, label) => { const g = mkC(); fn(g, NH); if (QP.get('bg')) { Object.values(g.userData.cast || {}).forEach(c => c.visible = false); } SCN.push({ g, up: { bump: QP.has('bump') ? +QP.get('bump') : .5, grime: QP.has('grime') ? +QP.get('grime') : .1 }, look, bg, t0: 0, t1: 1, a: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, b: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, ap: .0004, mb: .008, sharp: true, act: () => { }, label }); return SCN[SCN.length - 1]; };
    const SNt = [addN(SY.shall, 'shall', 'shall', 'SHALL'), addN(SY.scrypt, 'scrypt', 'scrypt', 'SCRYPT'), addN(SY.sjail, 'sjail', 'sjail', 'SJAIL'), addN(SY.scouncil, 'scouncil', 'scouncil', 'SCOUNCIL')];
    const NB = [0, 3.3, 6.4, 9.2, 12.9, 15.2, 18.9, 22.2, 25.4, 30.0, 32.15];
    const NSC = [0, 1, 1, 0, 0, 0, 0, 2, 3, 3];
    const NAN = JSON.parse(QP.get('nan') || 'null') || window.__NAN || [
      { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 } ];
    const NTL = {
      0: { stephen: [[0, 'smug', 'point', null, {}], [9.2, 'smug', 'point', null, {}], [12.9, 'worry', 'rest', null, {}], [15.2, 'smug', 'point', null, {}], [18.9, 'deadpan', 'cross', null, {}]], deacon: [[0, 'worry', 'rest', null, {}], [9.2, 'worry', 'rest', null, {}], [12.9, 'worry', 'rest', null, {}], [15.2, 'worry', 'rest', null, {}], [18.9, 'worry', 'rest', null, {}]] },
      1: { stephen: [[3.3, 'grit', 'present', null, {}], [6.4, 'grit', 'present', null, {}]], digger: [[3.3, 'shock', 'stop', null, {}], [6.4, 'shock', 'stop', null, {}]] },
      2: { stephenJ: [[22.2, 'sad', 'rest', null, {}]], jailer: [[22.2, 'deadpan', 'cross', null, {}]] },
      3: { pope2: [[25.4, 'proud', 'present', null, {}], [30.0, 'proud', 'present', null, {}]], pope3: [[25.4, 'smug', 'point', null, {}], [30.0, 'smug', 'point', null, {}]] },
    };
    const nAct = (k) => (s2, lt, T) => { const U = SNt[k].g.userData, cast = U.cast || {}, tl = NTL[k] || {}; let i = 0; for (const key in cast) actOne(cast[key], tl[key] || IDLE3, i++, T);
      
      };
    const NPlan = MO.planShots(NAN.map((a, n) => ({ id: n, anchor: { p: a.p, l: a.l, fov: a.fov }, dur: NB[n + 1] - NB[n], hand: a.hand }))), NTr = MO.planTransitions(NAN.length - 1, 41).map(t => t === 'flash' ? 'dissolve' : t);
    const NAN2 = window.__NAN2 || [{"a": {"p": [3.84, 3.63, 10.8], "l": [0.59, 0.9, -4.52], "fov": 60}, "b": {"p": [-0.67, 3.48, 13.41], "l": [0.59, 1.09, -4.52], "fov": 48}}, {"a": {"p": [1.93, 1.47, 9.59], "l": [0.13, 1.69, -3.26], "fov": 52}, "b": {"p": [-1.55, 0.59, 12.65], "l": [0.13, 1.72, -3.26], "fov": 42}}, {"a": {"p": [3.26, 0.9, 9.16], "l": [0, 0.25, -6.2], "fov": 26}, "b": {"p": [0.99, 0.9, 12.72], "l": [0, 0.39, -6.2], "fov": 17}}, {"a": {"p": [3.16, 2.83, 9.5], "l": [1.19, 0.98, -4.5], "fov": 56}, "b": {"p": [1.19, 2.62, 11.84], "l": [1.19, 1.2, -4.5], "fov": 42}}, {"a": {"p": [-0.14, 1.45, 6.23], "l": [-1.64, 0.73, -2.28], "fov": 30}, "b": {"p": [-2.38, 1.52, 8.29], "l": [-1.64, 0.75, -2.28], "fov": 24}}, {"a": {"p": [2.76, 0.9, 9.84], "l": [0.59, 0.31, -2.45], "fov": 58}, "b": {"p": [-0.64, 0.82, 11.58], "l": [0.59, 0.32, -2.45], "fov": 52}}, {"a": {"p": [-1.65, 5.24, 10.12], "l": [0.58, 0.28, -2.52], "fov": 56}, "b": {"p": [1.64, 4.8, 12.7], "l": [0.58, 0.31, -2.52], "fov": 48}}, {"a": {"p": [2.05, 1.49, 9.35], "l": [0.28, 1.71, -3.3], "fov": 52}, "b": {"p": [-1.37, 0.62, 12.36], "l": [0.28, 1.74, -3.3], "fov": 42}}, {"a": {"p": [2.2, 2.25, 7.72], "l": [0.03, 0.43, -2.53], "fov": 60}, "b": {"p": [-0.89, 2.21, 10.52], "l": [0.03, 0.47, -2.53], "fov": 48}}, {"a": {"p": [0.05, 1.52, 9.34], "l": [0.05, 0.52, -2.56], "fov": 50}, "b": {"p": [0.05, 1.52, 9.34], "l": [0.05, 0.52, -2.56], "fov": 50}}]; if (NAN2) NPlan.shots.forEach((sh, n) => { if (NAN2[n]) { sh.a = NAN2[n].a; sh.b = NAN2[n].b; sh.ease = MO.E.inOutSine; sh.path = null; sh.rack = null; } }); const SHK = [false, false, false, true, false, false, false, false, false, false]; NPlan.shots.forEach((sh, n) => { if (SHK[n]) sh.shake = true; });
    const NV = NPlan.shots.map((sh, n) => ({ ...SNt[NSC[n]], ...sh, t0: NB[n], t1: NB[n + 1], tr: n ? NTr[n - 1] : null, trDir: n % 2 ? 1 : -1, act: nAct(NSC[n]) }));
    window.darkReport = () => ({ shots: NPlan.report, transitions: NTr, cuts: NV.map(s => [s.t0, s.t1, s.label, s.move, s.tr]) }); window.darkShots = NV; window.__SNt = SNt; window.__NSC = NSC; window.__NB = NB; window.__cam = cam;
    const NCAP = [["WHY DID A", 0, 0.64], ["POPE PUT A", 0.64, 1.52], ["DEAD POPE ON", 1.52, 2.48], ["TRIAL?", 2.48, 3.36], ["IN EIGHT", 3.36, 3.64], ["NINETY-SEVEN", 3.64, 4.48], ["POPE STEPHEN THE", 4.48, 5.28], ["SIXTH DUG UP", 5.28, 6.12], ["HIS PREDECESSOR", 6.12, 6.88], ["FORMOSUS", 6.88, 7.96], ["DEAD FOR MONTHS", 7.96, 9.16], ["DRESSED THE", 9.16, 9.72], ["CORPSE IN PAPAL", 9.72, 10.48], ["ROBES", 10.48, 11.2], ["AND SAT HIM", 11.2, 11.64], ["ON A THRONE", 11.64, 12.91], ["A DEACON WAS", 12.91, 13.64], ["APPOINTED TO", 13.64, 14.08], ["ANSWER FOR HIM", 14.08, 15.23], ["THE CHARGES WERE", 15.23, 16.04], ["PERJURY AND", 16.04, 16.8], ["ILLEGALLY", 16.8, 17.4], ["SEIZING THE", 17.4, 17.84], ["PAPACY", 17.84, 18.91], ["THE CORPSE WAS", 18.91, 19.52], ["FOUND GUILTY", 19.52, 20.64], ["IT DID NOT", 20.64, 21.12], ["OBJECT", 21.12, 22.21], ["MONTHS LATER", 22.21, 23.01], ["STEPHEN WAS", 23.01, 23.48], ["THROWN IN PRISON", 23.48, 24.24], ["AND STRANGLED", 24.24, 25.39], ["THE NEXT POPES", 25.39, 26.28], ["CANCELLED THE", 26.28, 26.84], ["TRIAL", 26.84, 27.17], ["AND A LATER", 27.17, 27.68], ["ONE BANNED", 27.68, 28.36], ["PUTTING THE DEAD", 28.36, 28.96], ["ON TRIAL", 28.96, 30.0], ["JUSTICE FINALLY", 30.0, 31.04], ["CAUGHT UP WITH", 31.04, 31.48], ["THE LIVING", 31.48, 32.15]];
    window.renderDark = (T) => mkRender(NV, 32.15, NCAP)(T);
    window.giPrebakeAll = async () => { if (!GIQ) return; for (const s of SNt) { SCN.forEach(x => x.g.visible = x === s); applyLook(s.look, new THREE.Vector3(0, 2, -3), s.light); scene.background = sk[s.bg]; await giBake(s); } return true; };
    window.bgViews = (k, v) => { const pl = MO.planShots([{ id: 0, anchor: { p: v.p, l: v.l, fov: v.fov }, dur: 1 }]).shots[0]; const sh = { ...SNt[k], ...pl, t0: 0, t1: 1, tr: null, act: () => { } }; mkRender([sh], 1, [])(.5); return true; }; }
  if (QP.get('story') === 'emu') { const IDLE3 = [[0, 'deadpan', 'rest']]; Object.assign(LOOK, {
      efield: { bg: '#16120a', fog: ['#16120a', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.62, bloom: [.3, .8, 1.2], env: .1 },
      ecamp: { bg: '#16160c', fog: ['#16160c', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.85, bloom: [.3, .8, 1.2], env: .1 },
      ebarn: { bg: '#1a1208', fog: ['#1a1208', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.85, bloom: [.3, .8, 1.2], env: .1 },
      eoffice: { bg: '#14140e', fog: ['#14140e', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.85, bloom: [.3, .8, 1.2], env: .1 } });
    sk.efield = skyTex('#16120a', '#16120a', '#16120a'); sk.ecamp = skyTex('#16160c', '#16160c', '#16160c'); sk.ebarn = skyTex('#1a1208', '#1a1208', '#1a1208'); sk.eoffice = skyTex('#14140e', '#14140e', '#14140e');
    const NH = { THREE, std, ctex, clouds, cloudTex, comet, person, makeChar, S, box };
    const addN = (fn, look, bg, label) => { const g = mkC(); fn(g, NH); if (QP.get('bg')) { Object.values(g.userData.cast || {}).forEach(c => c.visible = false); } SCN.push({ g, up: { bump: QP.has('bump') ? +QP.get('bump') : .5, grime: QP.has('grime') ? +QP.get('grime') : .1 }, look, bg, t0: 0, t1: 1, a: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, b: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, ap: .0004, mb: .008, sharp: true, act: () => { }, label }); return SCN[SCN.length - 1]; };
    const SNt = [addN(EM.efield, 'efield', 'efield', 'EFIELD'), addN(EM.ecamp, 'ecamp', 'ecamp', 'ECAMP'), addN(EM.ebarn, 'ebarn', 'ebarn', 'EBARN'), addN(EM.eoffice, 'eoffice', 'eoffice', 'EOFFICE')];
    const NB = [0, 3.3, 7.2, 11.2, 15.6, 19.5, 23.8, 28.0, 29.6, 32.9];
    const NSC = [0, 1, 2, 0, 3, 3, 1, 2, 0];
    const NAN = JSON.parse(QP.get('nan') || 'null') || window.__NAN || [
      { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 } ];
    const NTL = {
      0: { gunnerF: [[0, 'grit', 'present', null, {}], [11.2, 'shock', 'stop', null, {}], [29.6, 'grit', 'present', null, {}]], farmerF: [[0, 'shock', 'stop', null, {}], [11.2, 'worry', 'rest', null, {}], [29.6, 'worry', 'rest', null, {}]] },
      1: { meredith: [[3.3, 'proud', 'present', null, {}], [23.8, 'proud', 'present', null, {}]], gunner: [[3.3, 'shock', 'stop', null, {}], [23.8, 'shock', 'stop', null, {}]] },
      2: { farmer: [[7.2, 'worry', 'rest', null, {}], [28.0, 'worry', 'rest', null, {}]], sergeant: [[7.2, 'worry', 'rest', null, {}], [28.0, 'grit', 'present', null, {}]] },
      3: { minister: [[15.6, 'deadpan', 'cross', null, {}], [19.5, 'deadpan', 'cross', null, {}]], clerk: [[15.6, 'worry', 'rest', null, {}], [19.5, 'worry', 'rest', null, {}]] },
    };
    const nAct = (k) => (s2, lt, T) => { const U = SNt[k].g.userData, cast = U.cast || {}, tl = NTL[k] || {}; let i = 0; for (const key in cast) actOne(cast[key], tl[key] || IDLE3, i++, T);
      
      };
    const NPlan = MO.planShots(NAN.map((a, n) => ({ id: n, anchor: { p: a.p, l: a.l, fov: a.fov }, dur: NB[n + 1] - NB[n], hand: a.hand }))), NTr = MO.planTransitions(NAN.length - 1, 41).map(t => t === 'flash' ? 'dissolve' : t);
    const NAN2 = window.__NAN2 || [{"a": {"p": [2.12, 2.19, 7.26], "l": [0.01, 0.43, -2.64], "fov": 60}, "b": {"p": [-0.87, 2.15, 9.96], "l": [0.01, 0.47, -2.64], "fov": 48}}, {"a": {"p": [1.61, 2, 8.41], "l": [0.06, 0.55, -2.58], "fov": 56}, "b": {"p": [0.06, 1.87, 11.97], "l": [0.06, 0.61, -2.58], "fov": 42}}, {"a": {"p": [1.6, 1.55, 8.88], "l": [-0.11, 1.76, -3.23], "fov": 52}, "b": {"p": [-1.68, 0.73, 11.69], "l": [-0.11, 1.79, -3.23], "fov": 42}}, {"a": {"p": [2.26, 0.81, 9.96], "l": [0.03, 0.5, -2.68], "fov": 46}, "b": {"p": [-1.25, 0.72, 11.95], "l": [0.03, 0.52, -2.68], "fov": 40}}, {"a": {"p": [-1.89, 4.66, 8.03], "l": [-0.02, 0.5, -2.57], "fov": 56}, "b": {"p": [0.86, 4.25, 10.01], "l": [-0.02, 0.53, -2.57], "fov": 48}}, {"a": {"p": [3.36, 1.97, 8.56], "l": [1.37, 1.02, -2.71], "fov": 30}, "b": {"p": [0.39, 2.06, 11.3], "l": [1.37, 1.03, -2.71], "fov": 24}}, {"a": {"p": [2.22, 2.34, 7.52], "l": [0.08, 0.54, -2.58], "fov": 60}, "b": {"p": [-0.83, 2.29, 10.37], "l": [0.08, 0.57, -2.58], "fov": 48}}, {"a": {"p": [3.22, 1.89, 8.27], "l": [1.28, 0.96, -2.71], "fov": 30}, "b": {"p": [0.33, 1.98, 10.9], "l": [1.28, 0.98, -2.71], "fov": 24}}, {"a": {"p": [0.04, 1.49, 9.25], "l": [0.04, 0.49, -2.65], "fov": 50}, "b": {"p": [0.04, 1.49, 9.25], "l": [0.04, 0.49, -2.65], "fov": 50}}]; if (NAN2) NPlan.shots.forEach((sh, n) => { if (NAN2[n]) { sh.a = NAN2[n].a; sh.b = NAN2[n].b; sh.ease = MO.E.inOutSine; sh.path = null; sh.rack = null; } }); const SHK = [false, false, false, false, false, false, true, false, false]; NPlan.shots.forEach((sh, n) => { if (SHK[n]) sh.shake = true; });
    const NV = NPlan.shots.map((sh, n) => ({ ...SNt[NSC[n]], ...sh, t0: NB[n], t1: NB[n + 1], tr: n ? NTr[n - 1] : null, trDir: n % 2 ? 1 : -1, act: nAct(NSC[n]) }));
    window.darkReport = () => ({ shots: NPlan.report, transitions: NTr, cuts: NV.map(s => [s.t0, s.t1, s.label, s.move, s.tr]) }); window.darkShots = NV; window.__SNt = SNt; window.__NSC = NSC; window.__NB = NB; window.__cam = cam;
    const NCAP = [["WHY DID THE", 0, 0.48], ["AUSTRALIAN ARMY", 0.48, 1.6], ["LOSE A WAR", 1.6, 2.32], ["TO BIRDS?", 2.32, 3.76], ["IN NOVEMBER", 3.76, 4.32], ["NINETEEN", 4.32, 4.8], ["THIRTY-TWO", 4.8, 5.76], ["SOLDIERS WITH", 5.76, 6.32], ["MACHINE GUNS", 6.32, 7.04], ["WERE SENT TO", 7.04, 7.68], ["WESTERN", 7.68, 8.12], ["AUSTRALIA TO", 8.12, 8.72], ["STOP EMUS", 8.72, 9.6], ["TRAMPLING", 9.6, 10.08], ["FARMERS' WHEAT", 10.08, 11.28], ["THE BIRDS SPLIT", 11.28, 12.0], ["INTO SMALL", 12.0, 12.56], ["GROUPS", 12.56, 13.24], ["OUTRAN THE", 13.24, 13.76], ["TRUCKS", 13.76, 14.28], ["AND SHRUGGED OFF", 14.28, 15.2], ["HITS", 15.2, 15.92], ["THE COMMANDER", 15.92, 16.4], ["REPORTED NINE", 16.4, 17.28], ["HUNDRED", 17.28, 17.68], ["EIGHTY-SIX EMUS", 17.68, 18.72], ["KILLED", 18.72, 19.36], ["USING NINE", 19.36, 20.0], ["THOUSAND EIGHT", 20.0, 20.64], ["HUNDRED SIXTY", 20.64, 21.44], ["ROUNDS", 21.44, 22.32], ["TEN BULLETS", 22.32, 23.12], ["EACH", 23.12, 23.92], ["THE OPERATION", 23.92, 24.56], ["WAS CALLED OFF", 24.56, 25.2], ["WITHIN WEEKS", 25.2, 26.2], ["AND THE EMUS", 26.2, 27.04], ["KEPT EATING", 27.04, 28.16], ["BOUNTIES CAME", 28.16, 28.96], ["LATER", 28.96, 29.76], ["THE ARMY HAD", 29.76, 30.36], ["A PLAN", 30.36, 31.28], ["THE EMUS HAD", 31.28, 32.32], ["WHEAT", 32.32, 32.9]];
    window.renderDark = (T) => mkRender(NV, 32.9, NCAP)(T);
    window.giPrebakeAll = async () => { if (!GIQ) return; for (const s of SNt) { SCN.forEach(x => x.g.visible = x === s); applyLook(s.look, new THREE.Vector3(0, 2, -3), s.light); scene.background = sk[s.bg]; await giBake(s); } return true; };
    window.bgViews = (k, v) => { const pl = MO.planShots([{ id: 0, anchor: { p: v.p, l: v.l, fov: v.fov }, dur: 1 }]).shots[0]; const sh = { ...SNt[k], ...pl, t0: 0, t1: 1, tr: null, act: () => { } }; mkRender([sh], 1, [])(.5); return true; }; }
  if (QP.get('story') === 'urine') { const IDLE3 = [[0, 'deadpan', 'rest']]; Object.assign(LOOK, {
      ufullery: { bg: '#1a140e', fog: ['#1a140e', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.85, bloom: [.3, .8, 1.2], env: .1 },
      upalace: { bg: '#18120e', fog: ['#18120e', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.58, bloom: [.3, .8, 1.2], env: .1 },
      uforum: { bg: '#1a1610', fog: ['#1a1610', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.7, bloom: [.3, .8, 1.2], env: .1 },
      utax: { bg: '#16120c', fog: ['#16120c', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.85, bloom: [.3, .8, 1.2], env: .1 } });
    sk.ufullery = skyTex('#1a140e', '#1a140e', '#1a140e'); sk.upalace = skyTex('#18120e', '#18120e', '#18120e'); sk.uforum = skyTex('#1a1610', '#1a1610', '#1a1610'); sk.utax = skyTex('#16120c', '#16120c', '#16120c');
    const NH = { THREE, std, ctex, clouds, cloudTex, comet, person, makeChar, S, box };
    const addN = (fn, look, bg, label) => { const g = mkC(); fn(g, NH); if (QP.get('bg')) { Object.values(g.userData.cast || {}).forEach(c => c.visible = false); } SCN.push({ g, up: { bump: QP.has('bump') ? +QP.get('bump') : .5, grime: QP.has('grime') ? +QP.get('grime') : .1 }, look, bg, t0: 0, t1: 1, a: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, b: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, ap: .0004, mb: .008, sharp: true, act: () => { }, label }); return SCN[SCN.length - 1]; };
    const SNt = [addN(UR.ufullery, 'ufullery', 'ufullery', 'UFULLERY'), addN(UR.upalace, 'upalace', 'upalace', 'UPALACE'), addN(UR.uforum, 'uforum', 'uforum', 'UFORUM'), addN(UR.utax, 'utax', 'utax', 'UTAX')];
    const NB = [0, 2.9, 6.6, 10.4, 13.8, 17.4, 20.4, 25.0, 28.4, 31.2, 33.45];
    const NSC = [0, 0, 0, 1, 1, 1, 1, 2, 3, 3];
    const NAN = JSON.parse(QP.get('nan') || 'null') || window.__NAN || [
      { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 } ];
    const NTL = {
      0: { fuller: [[0, 'proud', 'present', null, {}], [2.9, 'proud', 'present', null, {}], [6.6, 'proud', 'present', null, {}]], tanner: [[0, 'smug', 'point', null, {}], [2.9, 'smug', 'point', null, {}], [6.6, 'smug', 'point', null, {}]] },
      1: { vesp: [[10.4, 'smug', 'point', null, {}], [13.8, 'smug', 'point', null, {}], [17.4, 'smug', 'point', null, {}], [20.4, 'smug', 'point', null, {}]], titus: [[10.4, 'shock', 'stop', null, {}], [13.8, 'shock', 'stop', null, {}], [17.4, 'shock', 'stop', null, {}], [20.4, 'shock', 'stop', null, {}]] },
      2: { citizen: [[25.0, 'worry', 'rest', null, {}]], senator: [[25.0, 'deadpan', 'cross', null, {}]] },
      3: { collector: [[28.4, 'smug', 'point', null, {}], [31.2, 'smug', 'point', null, {}]], payer: [[28.4, 'sad', 'rest', null, {}], [31.2, 'sad', 'rest', null, {}]] },
    };
    const nAct = (k) => (s2, lt, T) => { const U = SNt[k].g.userData, cast = U.cast || {}, tl = NTL[k] || {}; let i = 0; for (const key in cast) actOne(cast[key], tl[key] || IDLE3, i++, T);
      
      };
    const NPlan = MO.planShots(NAN.map((a, n) => ({ id: n, anchor: { p: a.p, l: a.l, fov: a.fov }, dur: NB[n + 1] - NB[n], hand: a.hand }))), NTr = MO.planTransitions(NAN.length - 1, 41).map(t => t === 'flash' ? 'dissolve' : t);
    const NAN2 = window.__NAN2 || [{"a": {"p": [1.99, 2.18, 7.09], "l": [-0.06, 0.46, -2.57], "fov": 60}, "b": {"p": [-0.92, 2.13, 9.73], "l": [-0.06, 0.5, -2.57], "fov": 48}}, {"a": {"p": [1.67, 1.52, 9.12], "l": [-0.07, 1.73, -3.24], "fov": 52}, "b": {"p": [-1.67, 0.68, 12.03], "l": [-0.07, 1.76, -3.24], "fov": 42}}, {"a": {"p": [0.11, 1.6, 7], "l": [-1.53, 0.82, -2.3], "fov": 30}, "b": {"p": [-2.34, 1.68, 9.21], "l": [-1.53, 0.83, -2.3], "fov": 24}}, {"a": {"p": [1.6, 1.86, 8.52], "l": [0.05, 0.4, -2.52], "fov": 56}, "b": {"p": [0.05, 1.73, 12.08], "l": [0.05, 0.46, -2.52], "fov": 42}}, {"a": {"p": [2.37, 0.76, 10.91], "l": [0, 0.43, -2.56], "fov": 46}, "b": {"p": [-1.36, 0.66, 12.96], "l": [0, 0.45, -2.56], "fov": 40}}, {"a": {"p": [3.45, 1.86, 8.44], "l": [1.51, 0.93, -2.53], "fov": 30}, "b": {"p": [0.56, 1.95, 11.02], "l": [1.51, 0.95, -2.53], "fov": 24}}, {"a": {"p": [0, 1.47, 9.45], "l": [0, 0.47, -2.55], "fov": 50}, "b": {"p": [0, 1.47, 9.45], "l": [0, 0.47, -2.55], "fov": 50}}, {"a": {"p": [-1.86, 4.43, 7.73], "l": [-0.03, 0.36, -2.63], "fov": 56}, "b": {"p": [0.83, 4.03, 9.66], "l": [-0.03, 0.4, -2.63], "fov": 48}}, {"a": {"p": [2.04, 2.13, 7.33], "l": [-0.07, 0.36, -2.58], "fov": 60}, "b": {"p": [-0.95, 2.08, 10.03], "l": [-0.07, 0.41, -2.58], "fov": 48}}, {"a": {"p": [0, 1.42, 9.34], "l": [0, 0.42, -2.51], "fov": 50}, "b": {"p": [0, 1.42, 9.34], "l": [0, 0.42, -2.51], "fov": 50}}]; if (NAN2) NPlan.shots.forEach((sh, n) => { if (NAN2[n]) { sh.a = NAN2[n].a; sh.b = NAN2[n].b; sh.ease = MO.E.inOutSine; sh.path = null; sh.rack = null; } }); const SHK = [false, false, false, false, false, false, true, false, false, false]; NPlan.shots.forEach((sh, n) => { if (SHK[n]) sh.shake = true; });
    const NV = NPlan.shots.map((sh, n) => ({ ...SNt[NSC[n]], ...sh, t0: NB[n], t1: NB[n + 1], tr: n ? NTr[n - 1] : null, trDir: n % 2 ? 1 : -1, act: nAct(NSC[n]) }));
    window.darkReport = () => ({ shots: NPlan.report, transitions: NTr, cuts: NV.map(s => [s.t0, s.t1, s.label, s.move, s.tr]) }); window.darkShots = NV; window.__SNt = SNt; window.__NSC = NSC; window.__NB = NB; window.__cam = cam;
    const NCAP = [["WHY DID ANCIENT", 0, 0.96], ["ROME TAX PEE?", 0.96, 2.88], ["ROMAN LAUNDERERS", 2.88, 3.92], ["USED URINE TO", 3.92, 4.8], ["CLEAN AND WHITEN", 4.8, 5.76], ["WOOL TOGAS", 5.76, 6.8], ["AND TANNERS USED", 6.8, 7.64], ["IT TO SOFTEN", 7.64, 8.24], ["LEATHER", 8.24, 8.92], ["SO IT WAS", 8.92, 9.52], ["VALUABLE", 9.52, 10.48], ["EMPEROR", 10.48, 10.88], ["VESPASIAN", 10.88, 11.72], ["WHO NEEDED CASH", 11.72, 12.8], ["TAXED IT", 12.8, 13.76], ["WHEN HIS SON", 13.76, 14.32], ["TITUS COMPLAINED", 14.32, 15.16], ["IT WAS", 15.16, 15.52], ["DISGUSTING", 15.52, 16.48], ["THE STORY GOES", 16.48, 17.2], ["THAT VESPASIAN", 17.2, 18.0], ["HELD UP A", 18.0, 18.48], ["COIN AND ASKED", 18.48, 19.32], ["IF IT SMELLED", 19.32, 20.4], ["IT DID NOT", 20.4, 21.6], ["THAT IS WHERE", 21.6, 22.2], ["THE SAYING MONEY", 22.2, 23.2], ["DOES NOT STINK", 23.2, 24.08], ["COMES FROM", 24.08, 25.04], ["ITALIANS STILL", 25.04, 25.92], ["CALL PUBLIC", 25.92, 26.56], ["URINALS", 26.56, 27.12], ["VESPASIANI", 27.12, 28.4], ["HISTORIANS ARGUE", 28.4, 29.48], ["OVER WHO REALLY", 29.48, 30.4], ["PAID", 30.4, 31.2], ["ROME HAD FOUND", 31.2, 31.88], ["A TAX FOR", 31.88, 32.72], ["EVERYTHING", 32.72, 33.45]];
    window.renderDark = (T) => mkRender(NV, 33.45, NCAP)(T);
    window.giPrebakeAll = async () => { if (!GIQ) return; for (const s of SNt) { SCN.forEach(x => x.g.visible = x === s); applyLook(s.look, new THREE.Vector3(0, 2, -3), s.light); scene.background = sk[s.bg]; await giBake(s); } return true; };
    window.bgViews = (k, v) => { const pl = MO.planShots([{ id: 0, anchor: { p: v.p, l: v.l, fov: v.fov }, dur: 1 }]).shots[0]; const sh = { ...SNt[k], ...pl, t0: 0, t1: 1, tr: null, act: () => { } }; mkRender([sh], 1, [])(.5); return true; }; }
  if (QP.get('story') === 'pigwar') { const IDLE3 = [[0, 'deadpan', 'rest']]; Object.assign(LOOK, {
      pgarden: { bg: '#16120c', fog: ['#16120c', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.85, bloom: [.3, .8, 1.2], env: .1 },
      pcompany: { bg: '#1a1008', fog: ['#1a1008', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.85, bloom: [.3, .8, 1.2], env: .1 },
      pcamp: { bg: '#12140e', fog: ['#12140e', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.85, bloom: [.3, .8, 1.2], env: .1 },
      pship: { bg: '#14100a', fog: ['#14100a', 34, 90], hemi: ['#fff0d8', '#2a2018', .4], key: ['#ffe8c0', 1.0, [-3, 7, 6]], rim: ['#ffb070', .6, [4, 3, -3]], exp: 0.85, bloom: [.3, .8, 1.2], env: .1 } });
    sk.pgarden = skyTex('#16120c', '#16120c', '#16120c'); sk.pcompany = skyTex('#1a1008', '#1a1008', '#1a1008'); sk.pcamp = skyTex('#12140e', '#12140e', '#12140e'); sk.pship = skyTex('#14100a', '#14100a', '#14100a');
    const NH = { THREE, std, ctex, clouds, cloudTex, comet, person, makeChar, S, box };
    const addN = (fn, look, bg, label) => { const g = mkC(); fn(g, NH); if (QP.get('bg')) { Object.values(g.userData.cast || {}).forEach(c => c.visible = false); } SCN.push({ g, up: { bump: QP.has('bump') ? +QP.get('bump') : .5, grime: QP.has('grime') ? +QP.get('grime') : .1 }, look, bg, t0: 0, t1: 1, a: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, b: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, ap: .0004, mb: .008, sharp: true, act: () => { }, label }); return SCN[SCN.length - 1]; };
    const SNt = [addN(PW.pgarden, 'pgarden', 'pgarden', 'PGARDEN'), addN(PW.pcompany, 'pcompany', 'pcompany', 'PCOMPANY'), addN(PW.pcamp, 'pcamp', 'pcamp', 'PCAMP'), addN(PW.pship, 'pship', 'pship', 'PSHIP')];
    const NB = [0, 3.9, 7.2, 10.6, 13.0, 16.3, 19.0, 21.8, 24.3, 27.9, 31.0, 33.0];
    const NSC = [0, 0, 0, 1, 1, 2, 3, 2, 3, 0, 0];
    const NAN = JSON.parse(QP.get('nan') || 'null') || window.__NAN || [
      { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }, { p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 } ];
    const NTL = {
      0: { cutlar: [[0, 'awe', 'present', null, {}], [3.9, 'grit', 'present', null, {}], [7.2, 'grit', 'present', null, {}], [27.9, 'sad', 'rest', null, {}], [31.0, 'sad', 'rest', null, {}]], griffin: [[0, 'shock', 'stop', null, {}], [3.9, 'shock', 'stop', null, {}], [7.2, 'shock', 'stop', null, {}], [27.9, 'shock', 'stop', null, {}], [31.0, 'shock', 'stop', null, {}]] },
      1: { griffinC: [[10.6, 'grit', 'present', null, {}], [13.0, 'grit', 'present', null, {}]], clerkC: [[10.6, 'worry', 'rest', null, {}], [13.0, 'worry', 'rest', null, {}]] },
      2: { pickett: [[16.3, 'grit', 'present', null, {}], [21.8, 'grit', 'present', null, {}]], soldier: [[16.3, 'shock', 'stop', null, {}], [21.8, 'shock', 'stop', null, {}]] },
      3: { captain: [[19.0, 'smug', 'point', null, {}], [24.3, 'smug', 'point', null, {}]], sailor: [[19.0, 'worry', 'rest', null, {}], [24.3, 'worry', 'rest', null, {}]] },
    };
    const nAct = (k) => (s2, lt, T) => { const U = SNt[k].g.userData, cast = U.cast || {}, tl = NTL[k] || {}; let i = 0; for (const key in cast) actOne(cast[key], tl[key] || IDLE3, i++, T);
      
      };
    const NPlan = MO.planShots(NAN.map((a, n) => ({ id: n, anchor: { p: a.p, l: a.l, fov: a.fov }, dur: NB[n + 1] - NB[n], hand: a.hand }))), NTr = MO.planTransitions(NAN.length - 1, 41).map(t => t === 'flash' ? 'dissolve' : t);
    const NAN2 = window.__NAN2 || [{"a": {"p": [2.19, 2.24, 7.49], "l": [0.04, 0.44, -2.61], "fov": 60}, "b": {"p": [-0.86, 2.2, 10.29], "l": [0.04, 0.48, -2.61], "fov": 48}}, {"a": {"p": [1.75, 1.54, 8.93], "l": [0.03, 1.74, -3.28], "fov": 52}, "b": {"p": [-1.55, 0.7, 11.79], "l": [0.03, 1.77, -3.28], "fov": 42}}, {"a": {"p": [-3.46, 1.1, 7.91], "l": [-6.2, 0.55, -5], "fov": 26}, "b": {"p": [-5.31, 1.1, 12.03], "l": [-6.2, 0.64, -5], "fov": 17}}, {"a": {"p": [1.53, 1.96, 8.12], "l": [0.03, 0.55, -2.57], "fov": 56}, "b": {"p": [0.03, 1.83, 11.58], "l": [0.03, 0.61, -2.57], "fov": 42}}, {"a": {"p": [2.28, 0.89, 10.57], "l": [-0.03, 0.56, -2.56], "fov": 46}, "b": {"p": [-1.36, 0.79, 12.61], "l": [-0.03, 0.59, -2.56], "fov": 40}}, {"a": {"p": [-1.87, 4.7, 8.32], "l": [0.05, 0.43, -2.57], "fov": 56}, "b": {"p": [0.95, 4.28, 10.36], "l": [0.05, 0.47, -2.57], "fov": 48}}, {"a": {"p": [2.19, 2.34, 7.62], "l": [0.03, 0.54, -2.53], "fov": 60}, "b": {"p": [-0.87, 2.3, 10.37], "l": [0.03, 0.58, -2.53], "fov": 48}}, {"a": {"p": [0.09, 1.63, 7.04], "l": [-1.56, 0.84, -2.31], "fov": 30}, "b": {"p": [-2.38, 1.7, 9.36], "l": [-1.56, 0.85, -2.31], "fov": 24}}, {"a": {"p": [1.87, 1.47, 9.65], "l": [0.06, 1.68, -3.2], "fov": 52}, "b": {"p": [-1.6, 0.59, 12.65], "l": [0.06, 1.72, -3.2], "fov": 42}}, {"a": {"p": [-3.46, 1.1, 7.91], "l": [-6.2, 0.55, -5], "fov": 26}, "b": {"p": [-5.31, 1.1, 12.03], "l": [-6.2, 0.64, -5], "fov": 17}}, {"a": {"p": [0.07, 1.52, 9.47], "l": [0.07, 0.51, -2.63], "fov": 50}, "b": {"p": [0.07, 1.52, 9.47], "l": [0.07, 0.51, -2.63], "fov": 50}}]; if (NAN2) NPlan.shots.forEach((sh, n) => { if (NAN2[n]) { sh.a = NAN2[n].a; sh.b = NAN2[n].b; sh.ease = MO.E.inOutSine; sh.path = null; sh.rack = null; } }); const SHK = [false, false, false, false, false, false, false, true, false, false, false]; NPlan.shots.forEach((sh, n) => { if (SHK[n]) sh.shake = true; });
    const NV = NPlan.shots.map((sh, n) => ({ ...SNt[NSC[n]], ...sh, t0: NB[n], t1: NB[n + 1], tr: n ? NTr[n - 1] : null, trDir: n % 2 ? 1 : -1, act: nAct(NSC[n]) }));
    window.darkReport = () => ({ shots: NPlan.report, transitions: NTr, cuts: NV.map(s => [s.t0, s.t1, s.label, s.move, s.tr]) }); window.darkShots = NV; window.__SNt = SNt; window.__NSC = NSC; window.__NB = NB; window.__cam = cam;
    const NCAP = [["WHY DID TWO", 0, 0.88], ["EMPIRES NEARLY", 0.88, 1.88], ["GO TO WAR", 1.88, 2.64], ["OVER A PIG?", 2.64, 4.16], ["IN JUNE EIGHTEEN", 4.16, 5.04], ["FIFTY-NINE", 5.04, 5.88], ["AN AMERICAN", 5.88, 6.48], ["FARMER ON SAN", 6.48, 7.36], ["JUAN ISLAND SHOT", 7.36, 8.4], ["A PIG THAT", 8.4, 8.96], ["WAS EATING HIS", 8.96, 9.64], ["POTATOES", 9.64, 10.72], ["THE PIG BELONGED", 10.72, 11.56], ["TO A BRITISH", 11.56, 12.28], ["COMPANY", 12.28, 13.04], ["BRITAIN", 13.04, 13.44], ["THREATENED TO", 13.44, 13.92], ["ARREST HIM", 13.92, 14.72], ["AMERICAN", 14.72, 15.2], ["SOLDIERS LANDED", 15.2, 16.32], ["AND SOON", 16.32, 16.96], ["WARSHIPS AND", 16.96, 17.84], ["HUNDREDS OF", 17.84, 18.4], ["TROOPS WERE", 18.4, 19.07], ["FACING OFF OVER", 19.07, 20.12], ["ONE DEAD PIG", 20.12, 21.8], ["THANKFULLY", 21.8, 22.48], ["NOBODY FIRED AT", 22.48, 23.28], ["A PERSON", 23.28, 24.32], ["THE STANDOFF", 24.32, 25.0], ["TURNED INTO", 25.0, 25.56], ["TWELVE YEARS OF", 25.56, 26.56], ["SHARED", 26.56, 26.8], ["OCCUPATION", 26.8, 27.92], ["THE ONLY", 27.92, 28.36], ["CASUALTY OF THE", 28.36, 29.01], ["PIG WAR WAS", 29.01, 29.92], ["THE PIG", 29.92, 30.96], ["NEVER TOUCH", 30.96, 31.68], ["ANOTHER MAN'S", 31.68, 32.4], ["BACON", 32.4, 33.0]];
    window.renderDark = (T) => mkRender(NV, 33.0, NCAP)(T);
    window.giPrebakeAll = async () => { if (!GIQ) return; for (const s of SNt) { SCN.forEach(x => x.g.visible = x === s); applyLook(s.look, new THREE.Vector3(0, 2, -3), s.light); scene.background = sk[s.bg]; await giBake(s); } return true; };
    window.bgViews = (k, v) => { const pl = MO.planShots([{ id: 0, anchor: { p: v.p, l: v.l, fov: v.fov }, dur: 1 }]).shots[0]; const sh = { ...SNt[k], ...pl, t0: 0, t1: 1, tr: null, act: () => { } }; mkRender([sh], 1, [])(.5); return true; }; }
  if (QP.get('story') === 'wombat') { const IDLE3 = [[0, 'deadpan', 'rest']]; Object.assign(LOOK, {
      bush:  { bg: '#2a1424', fog: ['#2a1424', 40, 110], hemi: ['#ffc890', '#3a2438', .7], key: ['#ffb070', 1.5, [-6, 5, 8]], rim: ['#ff7a4a', .9, [4, 3, -3]], exp: 1.08, bloom: [.4, .8, 1.1], env: .1 },
      lab:   { bg: '#0e1a1c', fog: ['#0e1a1c', 34, 90], hemi: ['#e8fbff', '#1c2a2c', .45], key: ['#f2fbff', 1.0, [-3, 7, 6]], rim: ['#7ad0ff', .8, [4, 3, -3]], exp: 1.05, bloom: [.3, .8, 1.1], env: .1 },
      gut:   { bg: '#070c1c', fog: ['#070c1c', 34, 90], hemi: ['#a8c0ff', '#1a2038', .6], key: ['#ffe9c0', 1.5, [-3, 7, 6]], rim: ['#5a78ff', .9, [4, 3, -3]], exp: 1.05, bloom: [.4, .8, 1.1], env: .1 },
      ridge: { bg: '#0a1024', fog: ['#0a1024', 40, 110], hemi: ['#8aa4e0', '#1a2030', .75], key: ['#c8d8ff', 1.5, [-4, 8, 8]], rim: ['#5a78ff', 1.0, [4, 3, -3]], exp: 1.1, bloom: [.45, .8, 1.0], env: .1 },
      stage: { bg: '#10060a', fog: ['#10060a', 34, 90], hemi: ['#ffd0a0', '#2a1014', .55], key: ['#fff0cc', 1.5, [-3, 7, 6]], rim: ['#ff6a4a', .8, [4, 3, -3]], exp: 1.05, bloom: [.45, .8, 1.1], env: .1 } });
    sk.bush = skyTex('#2a1424', '#7a3a3c', '#e0803c'); sk.lab = skyTex('#0e1a1c', '#0e1a1c', '#0e1a1c'); sk.gut = skyTex('#070c1c', '#070c1c', '#070c1c'); sk.ridge = skyTex('#050a1c', '#0a1430', '#1a2a50'); sk.stage = skyTex('#10060a', '#10060a', '#10060a');
    const NH = { THREE, std, ctex, clouds, cloudTex, comet, person, makeChar, S, box };
    const addN = (fn, look, bg, label) => { const g = mkC(); fn(g, NH); if (QP.get('bg')) { Object.values(g.userData.cast || {}).forEach(c => c.visible = false); [g.userData.wom, g.userData.wom2].forEach(o => o && (o.visible = false)); } SCN.push({ g, up: { bump: QP.has('bump') ? +QP.get('bump') : .5, grime: QP.has('grime') ? +QP.get('grime') : .1 }, look, bg, t0: 0, t1: 1, a: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, b: { p: [0, 2, 8], l: [0, 2, 0], fov: 50 }, ap: .0004, mb: .008, sharp: true, act: () => { }, label }); return SCN[SCN.length - 1]; };
    const SNt = [addN(WB.bush, 'bush', 'bush', 'BUSH'), addN(WB.lab, 'lab', 'lab', 'LAB'), addN(WB.gutRoom, 'gut', 'gut', 'GUT'), addN(WB.ridge, 'ridge', 'ridge', 'RIDGE'), addN(WB.stage, 'stage', 'stage', 'STAGE')];
    const NB = [0, 3.04, 5.52, 7.9, 9.84, 13.1, 16.5, 19.4, 21.7, 23.4, 25.2, 27.0, 28.8, 32.0];
    const NSC = [0, 1, 1, 1, 2, 2, 0, 3, 3, 3, 4, 4, 0];
    const NAN = [
      { p: [-1.5, 2.2, 8], l: [.6, 1.0, -2.8], fov: 42, hand: 0 },
      { p: [0, 2.9, 5.2], l: [0, 2.4, -2.6], fov: 42 },
      { p: [4.5, 3.4, -1.2], l: [-.5, 2.0, -5.4], fov: 36 },
      { p: [3.6, 3.2, -.4], l: [.6, 2.05, -4.8], fov: 30 },
      { p: [-3.2, 3.2, 3.8], l: [-3.4, 2.5, -6], fov: 44, hand: 0 },
      { p: [11.5, 3.2, -2.5], l: [8.8, 2.6, -6], fov: 36 },
      { p: [-.6, 1.9, 7.8], l: [-.6, .7, -3.0], fov: 40 },
      { p: [0, 4.0, 5.5], l: [0, 2.2, -7], fov: 48, hand: 0 },
      { p: [4.5, 2.6, 1.2], l: [-.4, 1.2, -3.2], fov: 44 },
      { p: [-1.5, 3.0, -3.0], l: [0, 2.3, -5.4], fov: 34 },
      { p: [0, 3.4, 6.5], l: [.6, 2.4, -4], fov: 44, hand: 0 },
      { p: [2.6, 3.6, 1.5], l: [3.1, 2.6, -5], fov: 36 },
      { p: [-1, 1.7, 5.2], l: [.6, 1.2, -2.4], fov: 40 } ];
    const NTL = {
      1: { yang: [[3.04, 'think', 'chin', null, { yaw: .1 }], [5.52, 'proud', 'point', null, {}], [7.9, 'happy', 'cheer', null, {}]],
           hu: [[3.04, 'deadpan', 'cross', null, { yaw: -.1 }], [5.52, 'smug', 'present', null, {}], [8.6, 'shock', 'stop', 'take', {}]] },
      2: { teacher: [[9.84, 'proud', 'point', null, { yaw: .3 }], [11.8, 'smug', 'present', null, {}], [13.1, 'proud', 'point', null, {}]] },
      4: { winner: [[25.2, 'shock', 'stop', 'take', { yaw: -.2 }], [27.0, 'proud', 'cheer', null, {}]], host: [[25.2, 'smug', 'present', null, { yaw: .3 }], [27.0, 'deadpan', 'cross', null, {}]] } };
    const c01_ = (x) => Math.max(0, Math.min(1, x));
    const nAct = (k) => (s2, lt, T) => { const U = SNt[k].g.userData, cast = U.cast || {}, tl = NTL[k] || {}; let i = 0; for (const key in cast) actOne(cast[key], tl[key] || IDLE3, i++, T);
      if (k === 0 && U.wom) U.wom.rotation.y = (T > 16.4 && T < 19.5) ? 1.2 : (T > 28.7 ? 0 : .25);
      for (const w of [U.wom, U.wom2]) if (w) { const hd = w.userData.head, ph = w === U.wom ? 0 : 1.3; hd.rotation.x = Math.sin(T * 1.6 + ph) * .06; hd.rotation.y = Math.sin(T * .8 + ph) * .12; w.userData.body.scale.y = .8 + Math.sin(T * 2.2 + ph) * .012; if (k === 0 && w === U.wom && T > 28.8) { const u = c01_((T - 28.8) / .6); hd.rotation.x = -.35 * u; hd.position.y = 1.05 + .18 * u; w.scale.setScalar(1.05 * (1 + .06 * Math.sin(Math.PI * u))); } }
      if (k === 0 && U.drops) U.drops.forEach((c, j) => { const t0 = 16.9 + j * .32, u = T - t0; c.visible = T > 15.5 && (u >= 0 || T > 28.7); const uu = T > 28.7 ? 5 : Math.max(0, u); c.position.y = Math.max(.13, 1.0 - 4.9 * uu * uu); });
      if (k === 1) { if (U.bal) { const q = c01_((T - 5.5) / 4.3); U.bal.scale.setScalar(.5 + .5 * q); } if (U.needle) U.needle.rotation.z = -.2 - 1.9 * c01_((T - 5.5) / 4.3) + Math.sin(T * 9) * .02; }
      if (k === 2 && U.segs) { U.segs.forEach((m, j) => { if (j % 2) { const q = 1 + (T > 13.0 && T < 16.4 ? .16 * Math.sin((T - 13.0) * 6 - j * .9) : .05 * Math.sin(T * 2 + j)); m.scale.set(1, q, q); } }); if (U.cube) { const q = c01_((T - 13.4) / 2.4); U.cube.position.x = 7.7 + 2.2 * q; U.cube.rotation.y = q * 1.2; U.cube.visible = T > 13.3; } }
      if (k === 3 && U.balls) U.balls.forEach((b, j) => { const u = T - (21.7 + j * .12); if (u < 0) { b.position.set(b.userData.x0, b.userData.y0, b.userData.z0); return; } const s = 3 * u * u, y = b.userData.y0 - s * .37, z = b.userData.z0 + s * .93; if (y > .34) b.position.set(b.userData.x0, y, z); else { const s0 = (b.userData.y0 - .34) / .37, u0 = Math.sqrt(s0 / 3), z0 = b.userData.z0 + s0 * .93; b.position.set(b.userData.x0 + (j % 2 ? .4 : -.3) * (u - u0), .34, z0 + 9 * (1 - Math.exp(-1.2 * (u - u0))) / 1.2); } });
      if (k === 4 && U.trophy) U.trophy.rotation.y = T * .8; };
    const NPlan = MO.planShots(NAN.map((a, n) => ({ id: n, anchor: { p: a.p, l: a.l, fov: a.fov }, dur: NB[n + 1] - NB[n], hand: a.hand }))), NTr = MO.planTransitions(NAN.length - 1, 33);
    const NV = NPlan.shots.map((sh, n) => ({ ...SNt[NSC[n]], ...sh, t0: NB[n], t1: NB[n + 1], tr: n ? NTr[n - 1] : null, trDir: n % 2 ? 1 : -1, act: nAct(NSC[n]) }));
    window.darkReport = () => ({ shots: NPlan.report, transitions: NTr, cuts: NV.map(s => [s.t0, s.t1, s.label, s.move, s.tr]) }); window.darkShots = NV;
    const NCAP = [["WHY DO WOMBATS",0,1.12],["POOP PERFECT CUBES?",1.12,3.04],["SCIENTISTS REALLY",3.04,4.2],["WANTED TO KNOW,",4.2,5.12],["SO ENGINEERS AT",5.12,6.16],["GEORGIA TECH INFLATED",6.16,7.52],["WOMBAT INTESTINES",7.52,8.56],["LIKE BALLOONS.",8.56,9.84],["THE WALLS ARE",9.84,10.56],["STIFF IN SOME",10.56,11.32],["SPOTS AND STRETCHY",11.32,12.32],["IN OTHERS,",12.32,13.12],["SO THE SQUEEZE",13.12,13.92],["CARVES FLAT SIDES",13.92,15.08],["AND SHARP CORNERS.",15.08,16.56],["A WOMBAT CAN",16.56,17.32],["DROP UP TO",17.32,17.84],["A HUNDRED CUBES",17.84,18.72],["A DAY,",18.72,19.48],["AND IT USES",19.48,20.08],["THEM TO MARK",20.08,20.56],["ITS TERRITORY.",20.56,21.76],["ROUND POOP WOULD",21.76,22.56],["ROLL AWAY.",22.56,23.52],["CUBES STAY PUT.",23.52,25.28],["THE TEAM WON",25.28,25.84],["THE IG NOBEL",25.84,26.48],["PRIZE IN PHYSICS",26.48,27.36],["IN TWENTY NINETEEN.",27.36,28.8],["SOMEWHERE,",28.8,29.48],["A WOMBAT IS",29.48,30.4],["VERY PROUD OF",30.4,31.07],["ITS STACK.",31.07,32]];
    window.renderDark = (T) => mkRender(NV, 32.0, NCAP)(T);
    window.giPrebakeAll = async () => { if (!GIQ) return; for (const s of SNt) { SCN.forEach(x => x.g.visible = x === s); applyLook(s.look, new THREE.Vector3(0, 2, -3), s.light); scene.background = sk[s.bg]; await giBake(s); } return true; };
    window.bgViews = (k, v) => { const pl = MO.planShots([{ id: 0, anchor: { p: v.p, l: v.l, fov: v.fov }, dur: 1 }]).shots[0]; const sh = { ...SNt[k], ...pl, t0: 0, t1: 1, tr: null, act: () => { } }; mkRender([sh], 1, [])(.5); return true; }; }

}

if (QP.get('look') !== 'off') { const _t0 = performance.now(); SCN.forEach(s => upgradeScene(s.g, s.up || {})); CM.forEach(s => s.g && upgradeScene(s.g)); built.forEach(s => upgradeScene(s.g)); window.__lookMs = performance.now() - _t0; }
