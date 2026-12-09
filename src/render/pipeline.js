/* The renderer: the scene is drawn at the game's own resolution (480x270) into an HDR buffer, then post effects run at
   that size or below, and the result is scaled up to the page with hard pixels.
     scene (HDR, with depth) -> bright pass -> blur (half and quarter size) = bloom
     scene -> blur (half size) = the out-of-focus copy for tilt-shift
     composite: focus blend by depth, bloom, exposure, tone curve, saturation, vignette, then colour levels with
     ordered (Bayer 4x4) dithering, so gradients band like pixel art instead of smearing
     blit: nearest-neighbour to the canvas, letterboxed */
import * as THREE from 'three';
import { T } from '../tuning.js';

export const W = 480, H = 270;

const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const BRIGHT = `uniform sampler2D tSrc; uniform float uThresh; varying vec2 vUv;
void main(){ vec3 c = texture2D(tSrc, vUv).rgb; float l = dot(c, vec3(.2126,.7152,.0722));
  float k = max(l - uThresh, 0.0) / max(l, 1e-4); gl_FragColor = vec4(c * k, 1.0); }`;

const BLUR = `uniform sampler2D tSrc; uniform vec2 uDir; varying vec2 vUv;
void main(){ vec3 s = texture2D(tSrc, vUv).rgb * .227027;
  s += texture2D(tSrc, vUv + uDir * 1.3846).rgb * .316216; s += texture2D(tSrc, vUv - uDir * 1.3846).rgb * .316216;
  s += texture2D(tSrc, vUv + uDir * 3.2308).rgb * .070270; s += texture2D(tSrc, vUv - uDir * 3.2308).rgb * .070270;
  gl_FragColor = vec4(s, 1.0); }`;

const COMPOSITE = `uniform sampler2D tScene, tDepth, tBlur, tBloomA, tBloomB;
uniform float uNear, uFar, uFocus, uRange, uDof, uBloom, uExposure, uSat, uVig, uLevels; uniform vec2 uRes;
varying vec2 vUv;
float bayer(vec2 p){ int x = int(mod(p.x, 4.0)), y = int(mod(p.y, 4.0)); int i = x + y * 4;
  int b[16]; b[0]=0;b[1]=8;b[2]=2;b[3]=10;b[4]=12;b[5]=4;b[6]=14;b[7]=6;b[8]=3;b[9]=11;b[10]=1;b[11]=9;b[12]=15;b[13]=7;b[14]=13;b[15]=5;
  for (int k = 0; k < 16; k++) if (k == i) return (float(b[k]) + .5) / 16.0; return .5; }
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0.0, 1.0); }
vec3 toSRGB(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - .055, step(.0031308, c)); }
void main(){
  float d = texture2D(tDepth, vUv).r; float z = d * 2.0 - 1.0;
  float lin = (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear));
  float coc = smoothstep(uRange * .45, uRange, abs(lin - uFocus)) * uDof;
  vec3 c = mix(texture2D(tScene, vUv).rgb, texture2D(tBlur, vUv).rgb, coc);
  c += (texture2D(tBloomA, vUv).rgb + texture2D(tBloomB, vUv).rgb * 1.3) * uBloom;
  c = aces(c * uExposure);
  float l = dot(c, vec3(.2126,.7152,.0722)); c = mix(vec3(l), c, uSat);
  vec2 q = vUv - .5; c *= 1.0 - uVig * smoothstep(.25, .85, dot(q * vec2(1.25, 1.0), q * vec2(1.25, 1.0)) * 2.2);
  c = toSRGB(clamp(c, 0.0, 1.0));
  if (uLevels < 255.0) c = floor(c * (uLevels - 1.0) + bayer(gl_FragCoord.xy)) / (uLevels - 1.0);
  gl_FragColor = vec4(c, 1.0); }`;

const BLIT = `uniform sampler2D tSrc; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(tSrc, vUv).rgb, 1.0); }`;

export function createPipeline(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;      // the composite encodes to sRGB itself
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter, depthBuffer: false, ...o });
  const depthTexture = new THREE.DepthTexture(W, H); depthTexture.type = THREE.UnsignedIntType;
  const sceneRT = rt(W, H, { depthBuffer: true, depthTexture });
  const hw = W / 2, hh = Math.ceil(H / 2), qw = W / 4, qh = Math.ceil(H / 4);
  const bloomA = [rt(hw, hh), rt(hw, hh)], bloomB = [rt(qw, qh), rt(qw, qh)], blur = [rt(hw, hh), rt(hw, hh)];
  const outRT = new THREE.WebGLRenderTarget(W, H, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });

  const mat = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });
  const mBright = mat(BRIGHT, { tSrc: { value: null }, uThresh: { value: 1 } });
  const mBlur = mat(BLUR, { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } });
  const mComp = mat(COMPOSITE, { tScene: { value: sceneRT.texture }, tDepth: { value: depthTexture }, tBlur: { value: blur[0].texture },
    tBloomA: { value: bloomA[0].texture }, tBloomB: { value: bloomB[0].texture }, uNear: { value: .1 }, uFar: { value: 100 },
    uFocus: { value: 8 }, uRange: { value: 3 }, uDof: { value: 1 }, uBloom: { value: 1 }, uExposure: { value: 1 }, uSat: { value: 1 },
    uVig: { value: .4 }, uLevels: { value: 48 }, uRes: { value: new THREE.Vector2(W, H) } });
  const mBlit = mat(BLIT, { tSrc: { value: outRT.texture } });
  const quadScene = new THREE.Scene(), quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mBright); quad.frustumCulled = false; quadScene.add(quad);
  const pass = (m, target) => { quad.material = m; renderer.setRenderTarget(target); renderer.render(quadScene, quadCam); };
  const blur2 = (src, pair, w, h, spread = 1) => {     // separable blur: src -> pair[1] (across) -> pair[0] (down)
    mBlur.uniforms.tSrc.value = src; mBlur.uniforms.uDir.value.set(spread / w, 0); pass(mBlur, pair[1]);
    mBlur.uniforms.tSrc.value = pair[1].texture; mBlur.uniforms.uDir.value.set(0, spread / h); pass(mBlur, pair[0]);
  };

  let view = { x: 0, y: 0, w: W, h: H };
  function resize() {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(1, Math.round(r.width * dpr)), ch = Math.max(1, Math.round(r.height * dpr));
    renderer.setSize(cw, ch, false);
    let s = Math.min(cw / W, ch / H);
    if (s >= 2 && Math.floor(s) / s > .85) s = Math.floor(s);    // whole-number scale when it costs little room: even pixels
    const w = Math.round(W * s), h = Math.round(H * s);
    view = { x: Math.floor((cw - w) / 2), y: Math.floor((ch - h) / 2), w, h };
  }

  /* o: per-scene overrides of the Post rack (the menu's night road uses its own depth of field and range) */
  function render(scene, camera, focusDist, o = {}) {
    renderer.setRenderTarget(sceneRT); renderer.render(scene, camera);
    mBright.uniforms.tSrc.value = sceneRT.texture; mBright.uniforms.uThresh.value = T.bloomThresh; pass(mBright, bloomA[1]);
    blur2(bloomA[1].texture, bloomA, hw, hh);
    blur2(bloomA[0].texture, bloomB, qw, qh, 1.5);
    blur2(sceneRT.texture, blur, hw, hh, 1.2);
    const u = mComp.uniforms;
    u.uNear.value = camera.near; u.uFar.value = camera.far; u.uFocus.value = focusDist; u.uRange.value = o.dofRange ?? T.dofRange;
    u.uDof.value = o.dof ?? T.dof; u.uBloom.value = T.bloom; u.uExposure.value = T.exposure; u.uSat.value = T.saturation;
    u.uVig.value = T.vignette; u.uLevels.value = T.levels;
    pass(mComp, outRT);
    renderer.setRenderTarget(null);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, renderer.domElement.width, renderer.domElement.height);
    renderer.setClearColor(0x050407, 1); renderer.clear();
    renderer.setViewport(view.x, view.y, view.w, view.h);
    quad.material = mBlit; renderer.render(quadScene, quadCam);
  }

  resize();
  return { renderer, render, resize, get view() { return view; } };
}
