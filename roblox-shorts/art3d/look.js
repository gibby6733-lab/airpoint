// The "Roblox look" post stack, shared by town, flythrough and interior renders:
// MSAA half-float render -> soft bloom on bright lamps/windows/sky -> ACES + sRGB -> grade (richer colour, slightly cool shadows,
// warm highlights, gentle vignette, a touch of softness like a platform recording).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
const Grade = {
  uniforms: { tDiffuse: { value: null }, sat: { value: 1.28 }, con: { value: 1.08 }, vig: { value: .22 }, tint: { value: 1 }, px: { value: new THREE.Vector2(1, 1) }, soft: { value: .35 }, blur: { value: 0 }, fade: { value: 0 }, sepia: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float sat, con, vig, tint, soft, blur, fade, sepia; uniform vec2 px; varying vec2 vUv;
  void main(){
    vec3 c = texture2D(tDiffuse, vUv).rgb;
    if (blur > 0.) { // whip-pan streak: horizontal blur that spares the centre column, so the character stays sharp
      float m = smoothstep(.16, .46, abs(vUv.x - .5)); vec3 a = vec3(0.);
      for (int i = -6; i <= 6; i++) a += texture2D(tDiffuse, vUv + vec2(float(i) / 6. * blur * m, 0.)).rgb;
      c = mix(c, a / 13., min(1., m * 1.4 + .15)); }
    vec3 b = (texture2D(tDiffuse, vUv + vec2(px.x, 0.)).rgb + texture2D(tDiffuse, vUv - vec2(px.x, 0.)).rgb + texture2D(tDiffuse, vUv + vec2(0., px.y)).rgb + texture2D(tDiffuse, vUv - vec2(0., px.y)).rgb) * .25;
    c = mix(c, b, soft * .5);                                   // slight softness
    float l = dot(c, vec3(.2126, .7152, .0722));
    c = mix(vec3(l), c, sat);                                   // saturation
    c = (c - .5) * con + .5;                                    // contrast around mid grey
    c += tint * mix(vec3(-.012, -.004, .022), vec3(.02, .008, -.012), smoothstep(.2, .85, l)) * .8; // cool shadows, warm highlights
    vec2 d = vUv - .5; c *= 1. - vig * dot(d, d) * 1.6;        // vignette
    if (sepia > 0.) { float ll = dot(c, vec3(.299, .587, .114)); ll = smoothstep(.02, .95, ll); vec3 sp = mix(vec3(.16, .09, .045), vec3(1.0, .86, .6), ll) * (.55 + .6 * ll); sp = mix(sp, vec3(1., .93, .75) * ll, smoothstep(.75, 1., ll)); c = mix(c, sp, sepia); }
    c *= 1. - fade;
    gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
  }`,
};
export function makeLook(r, scene, camera, W, H, o = {}) {
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  const comp = new EffectComposer(r, rt); comp.setPixelRatio(1); comp.setSize(W, H);
  comp.addPass(new RenderPass(scene, camera));
  const dof = new BokehPass(scene, camera, { focus: 10, aperture: .0008, maxblur: .02 }); dof.enabled = false; comp.addPass(dof);
  // firefly guard: a single specular spike (very bright or NaN texel) would otherwise smear through bloom into a big white blob
  comp.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c=texture2D(tDiffuse,vUv); if(!(c.r==c.r&&c.g==c.g&&c.b==c.b)) c=vec4(0.,0.,0.,1.); gl_FragColor=vec4(min(c.rgb,vec3(6.)),c.a); }' }));
  const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), o.bloom ?? .28, .55, o.threshold ?? .82); comp.addPass(bloom);
  comp.addPass(new OutputPass());
  const gp = new ShaderPass(Grade); gp.uniforms.px.value.set(1 / W, 1 / H); if (o.sat) gp.uniforms.sat.value = o.sat; if (o.vig !== undefined) gp.uniforms.vig.value = o.vig; comp.addPass(gp);
  return { render() { comp.render(); }, bloom, setDof(o) { dof.enabled = !!o; if (o) { dof.uniforms.focus.value = o.focus; dof.uniforms.aperture.value = o.ap ?? .0008; dof.uniforms.maxblur.value = o.max ?? .02; } }, grade: gp.uniforms, setCamera(c) { comp.passes[0].camera = c; }, setScene(sc) { comp.passes[0].scene = sc; dof.scene = sc; } };
}
