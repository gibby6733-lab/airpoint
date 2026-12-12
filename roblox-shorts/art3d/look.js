// The "Roblox look" post stack, shared by town, flythrough and interior renders:
// MSAA half-float render -> soft bloom on bright lamps/windows/sky -> ACES + sRGB -> grade (richer colour, slightly cool shadows,
// warm highlights, gentle vignette, a touch of softness like a platform recording).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
const Grade = {
  uniforms: { tDiffuse: { value: null }, sat: { value: 1.28 }, con: { value: 1.08 }, vig: { value: .22 }, tint: { value: 1 }, px: { value: new THREE.Vector2(1, 1) }, soft: { value: .35 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float sat, con, vig, tint, soft; uniform vec2 px; varying vec2 vUv;
  void main(){
    vec3 c = texture2D(tDiffuse, vUv).rgb;
    vec3 b = (texture2D(tDiffuse, vUv + vec2(px.x, 0.)).rgb + texture2D(tDiffuse, vUv - vec2(px.x, 0.)).rgb + texture2D(tDiffuse, vUv + vec2(0., px.y)).rgb + texture2D(tDiffuse, vUv - vec2(0., px.y)).rgb) * .25;
    c = mix(c, b, soft * .5);                                   // slight softness
    float l = dot(c, vec3(.2126, .7152, .0722));
    c = mix(vec3(l), c, sat);                                   // saturation
    c = (c - .5) * con + .5;                                    // contrast around mid grey
    c += tint * mix(vec3(-.012, -.004, .022), vec3(.02, .008, -.012), smoothstep(.2, .85, l)) * .8; // cool shadows, warm highlights
    vec2 d = vUv - .5; c *= 1. - vig * dot(d, d) * 1.6;        // vignette
    gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
  }`,
};
export function makeLook(r, scene, camera, W, H, o = {}) {
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  const comp = new EffectComposer(r, rt); comp.setPixelRatio(1); comp.setSize(W, H);
  comp.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), o.bloom ?? .28, .55, o.threshold ?? .82); comp.addPass(bloom);
  comp.addPass(new OutputPass());
  const gp = new ShaderPass(Grade); gp.uniforms.px.value.set(1 / W, 1 / H); if (o.sat) gp.uniforms.sat.value = o.sat; if (o.vig !== undefined) gp.uniforms.vig.value = o.vig; comp.addPass(gp);
  return { render() { comp.render(); }, bloom, grade: gp.uniforms, setCamera(c) { comp.passes[0].camera = c; } };
}
