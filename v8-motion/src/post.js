// Post pipeline: linear HDR scene (MSAA) -> SSAO -> depth-aware blur -> composite -> physical DoF -> tone map.
// Depth comes from the real scene render, so cutaway clipping planes are respected (stock GTAO/Bokeh passes re-render with an
// override material that ignores clipping).
import { THREE } from './lib.js';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const COMMON = `
  #include <packing>
  uniform sampler2D tDepth; uniform float cNear, cFar, invP00, invP11; uniform mat4 proj;
  float viewZ(vec2 uv){ return perspectiveDepthToViewZ(texture2D(tDepth, uv).x, cNear, cFar); }
  vec3 viewPos(vec2 uv){ float z = viewZ(uv); return vec3((uv * 2.0 - 1.0) * vec2(invP00, invP11) * -z, z); }
`;
const AO_FRAG = `
  ${COMMON}
  uniform vec3 kernel[16]; uniform float radius, bias, intensity;
  varying vec2 vUv;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main(){
    float d0 = texture2D(tDepth, vUv).x;
    if (d0 >= 0.99999) { gl_FragColor = vec4(1.0); return; }
    vec3 P = viewPos(vUv);
    vec3 N = normalize(cross(dFdx(P), dFdy(P))); if (dot(N, P) > 0.0) N = -N;
    float a = hash(gl_FragCoord.xy) * 6.2831853;
    vec3 rv = vec3(cos(a), sin(a), 0.0); vec3 T = normalize(rv - N * dot(rv, N)); vec3 B = cross(N, T); mat3 TBN = mat3(T, B, N);
    float occ = 0.0;
    for (int i = 0; i < 16; i++) {
      vec3 sp = P + TBN * kernel[i] * radius;
      vec4 o = proj * vec4(sp, 1.0); vec2 uv = o.xy / o.w * 0.5 + 0.5;
      float sd = viewZ(uv);
      float range = smoothstep(0.0, 1.0, radius / max(abs(P.z - sd), 1e-4));
      occ += (sd >= sp.z + bias ? 1.0 : 0.0) * range;
    }
    float ao = 1.0 - intensity * occ / 16.0;
    gl_FragColor = vec4(vec3(clamp(ao, 0.0, 1.0)), 1.0);
  }`;
const BLUR_FRAG = `
  ${COMMON}
  uniform sampler2D tAO; uniform vec2 texel; varying vec2 vUv;
  void main(){
    float z0 = viewZ(vUv); float sum = 0.0, wsum = 0.0;
    for (int x = -3; x <= 3; x++) for (int y = -3; y <= 3; y++) {
      vec2 uv = vUv + vec2(float(x), float(y)) * texel; float z = viewZ(uv);
      float w = exp(-abs(z - z0) * 18.0 / max(-z0, 0.1)) ; sum += texture2D(tAO, uv).x * w; wsum += w;
    }
    gl_FragColor = vec4(vec3(sum / wsum), 1.0);
  }`;
const COMP_FRAG = `
  uniform sampler2D tColor, tAO; uniform float aoMix; varying vec2 vUv;
  void main(){ vec4 c = texture2D(tColor, vUv); float ao = texture2D(tAO, vUv).x; gl_FragColor = vec4(c.rgb * mix(1.0, ao, aoMix), 1.0); }`;
const DOF_FRAG = `
  ${COMMON}
  uniform sampler2D tColor; uniform vec2 texel; uniform float focusMM, cocK, maxCoC;
  varying vec2 vUv;
  float coc(vec2 uv){ float z = -viewZ(uv) * 100.0; if (texture2D(tDepth, uv).x >= 0.99999) z = 1.0e6; return min(cocK * abs(z - focusMM) / z, maxCoC); }
  void main(){
    float c0 = coc(vUv); vec3 acc = texture2D(tColor, vUv).rgb; float wsum = 1.0;
    float cmax = maxCoC;
    for (int i = 1; i <= 48; i++) {
      float fi = float(i); float r = sqrt(fi / 48.0) * cmax; float th = fi * 2.39996323;
      vec2 off = vec2(cos(th), sin(th)) * r; vec2 uv = vUv + off * texel;
      float cs = coc(uv);
      float w = clamp(cs - r + 1.0, 0.0, 1.0);
      // a sharp pixel is not smeared by far/near neighbours that lie in front of it (limits halos)
      w *= mix(1.0, clamp(cs / max(c0, 0.5), 0.0, 1.0), step(c0 + 0.0, 0.0) * 0.0);
      acc += texture2D(tColor, uv).rgb * w; wsum += w;
    }
    vec3 col = acc / wsum;
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export function createPost(renderer, W, H) {
  const depth = new THREE.DepthTexture(W, H); depth.type = THREE.UnsignedIntType;
  const mkRT = (opts = {}) => new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...opts });
  const sceneRT = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4, depthTexture: depth, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const aoRT = mkRT(), aoBlurRT = mkRT(), compRT = mkRT();
  const rng = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const kernel = []; for (let i = 0; i < 16; i++) { const v = new THREE.Vector3(rng() * 2 - 1, rng() * 2 - 1, rng()).normalize(); const sc = 0.15 + 0.85 * Math.pow(i / 16, 2); kernel.push(v.multiplyScalar(sc * (0.4 + 0.6 * rng()))); }
  const common = () => ({ tDepth: { value: depth }, cNear: { value: 0.1 }, cFar: { value: 200 }, invP00: { value: 1 }, invP11: { value: 1 }, proj: { value: new THREE.Matrix4() } });
  const mat = (frag, extra) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms: { ...common(), ...extra }, depthTest: false, depthWrite: false });
  const aoM = mat(AO_FRAG, { kernel: { value: kernel }, radius: { value: 0.28 }, bias: { value: 0.012 }, intensity: { value: 1.25 } });
  const blurM = mat(BLUR_FRAG, { tAO: { value: aoRT.texture }, texel: { value: new THREE.Vector2(1 / W, 1 / H) } });
  const compM = mat(COMP_FRAG, { tColor: { value: sceneRT.texture }, tAO: { value: aoBlurRT.texture }, aoMix: { value: 0.9 } });
  const dofM = mat(DOF_FRAG, { tColor: { value: compRT.texture }, texel: { value: new THREE.Vector2(1 / W, 1 / H) }, focusMM: { value: 3000 }, cocK: { value: 0 }, maxCoC: { value: 7 } });
  const quad = new FullScreenQuad(aoM);
  const run = (m, target) => { quad.material = m; renderer.setRenderTarget(target); quad.render(renderer); };
  const sensorPx = 36 / H; // portrait sensor height 36 mm over H pixels
  return {
    render(scene, cam, { fNumber = 5.6, focusMM = 3000, lensMM = 65, ao = true, dof = true, aoRadius = 0.28 } = {}) {
      renderer.setRenderTarget(sceneRT); renderer.clear(); renderer.render(scene, cam);
      for (const m of [aoM, blurM, dofM]) { const u = m.uniforms; u.cNear.value = cam.near; u.cFar.value = cam.far; u.invP00.value = 1 / cam.projectionMatrix.elements[0]; u.invP11.value = 1 / cam.projectionMatrix.elements[5]; u.proj.value.copy(cam.projectionMatrix); }
      aoM.uniforms.radius.value = aoRadius;
      if (ao) { run(aoM, aoRT); run(blurM, aoBlurRT); compM.uniforms.aoMix.value = 0.9; } else compM.uniforms.aoMix.value = 0;
      run(compM, compRT);
      // thin lens: CoC(mm on sensor) = f^2 / (N (S - f)) * |z - S| / z   -> px
      dofM.uniforms.focusMM.value = focusMM; dofM.uniforms.cocK.value = dof ? (lensMM * lensMM) / (fNumber * (focusMM - lensMM)) / sensorPx : 0;
      run(dofM, null);
    },
  };
}
