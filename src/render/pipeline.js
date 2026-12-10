/* The renderer: the scene is drawn into an HDR buffer at the render scale (renderScale) times the game's own resolution
   (480x270, the art-pixel grid: sprites and textures keep one art pixel per 480x270 pixel, drawn as an s x s block, so
   they stay hard-edged while light, fog and blur get s times finer). The bloom and out-of-focus copies stay at half and
   quarter of 480x270 at every scale (they're blurred anyway), and the result is scaled up to the page with hard pixels.
     scene (HDR, with depth) -> bright pass -> blur (half and quarter size) = bloom
     scene -> blur (half size) = the out-of-focus copy for tilt-shift
     composite: focus blend by depth and by height on the screen (a stage's tilt-shift band), bloom, a stage's grade, exposure, tone curve, saturation, vignette, then colour levels with
     ordered (Bayer 4x4) dithering, so gradients band like pixel art instead of smearing
     blit: nearest-neighbour to the canvas, letterboxed */
import * as THREE from 'three';
import { T } from '../tuning.js';

/* the art-pixel grid: 480 x 270 for a 16:9 picture; a picture of another shape (full screen on a 16:10 or ultrawide
   screen) keeps 270 high and grows wider, or keeps 480 wide and grows taller, so pixel art is the same size on any screen
   and nothing is cut off. W and H are live: other modules read the current values */
export let W = 480, H = 270;
const BASE = 16 / 9;
/* a camera framed for the picture's shape: a wider picture shows more at the sides; a taller one keeps the 16:9 width
   in view and shows more above and below. fov is the camera's own (16:9) vertical field of view */
export function fitCamera(camera, fov) {
  const a = W / H; camera.aspect = a;
  camera.fov = a < BASE ? THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fov) / 2) * BASE / a)) : fov;
  camera.updateProjectionMatrix();
}
export const RES = { s: 1 };                          // the render scale now: the scene is W*s x H*s buffer pixels
export const PIX = { value: 1 };                      // the same, as a uniform: point sizes are in art pixels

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
uniform float uNear, uFar, uFocus, uRange, uDof, uBloom, uExposure, uSat, uVig, uLevels, uTilt, uBand, uMid; uniform vec2 uRes;
uniform vec3 uGrade, uLift;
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
  coc = max(coc, smoothstep(uBand, uBand + .24, abs(vUv.y - uMid)) * uTilt);     // tilt-shift: soft above and below a band
  vec3 c = mix(texture2D(tScene, vUv).rgb, texture2D(tBlur, vUv).rgb, coc);
  c += (texture2D(tBloomA, vUv).rgb + texture2D(tBloomB, vUv).rgb * 1.3) * uBloom;
  c = aces(c * uGrade * uExposure);
  float l = dot(c, vec3(.2126,.7152,.0722)); c = mix(vec3(l), c, uSat);
  c += uLift * (1.0 - l);                                // the grade's colour in the shadows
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
  let sceneRT = null, outRT = null, depthTexture = null;
  let hw = W / 2, hh = Math.ceil(H / 2), qw = W / 4, qh = Math.ceil(H / 4);
  const bloomA = [rt(hw, hh), rt(hw, hh)], bloomB = [rt(qw, qh), rt(qw, qh)], blur = [rt(hw, hh), rt(hw, hh)];
  /* the scene's buffers at scale s (made again when the scale changes) */
  function build(s) {
    if (sceneRT) { sceneRT.dispose(); outRT.dispose(); depthTexture.dispose(); }
    depthTexture = new THREE.DepthTexture(W * s, H * s); depthTexture.type = THREE.UnsignedIntType;
    sceneRT = rt(W * s, H * s, { depthBuffer: true, depthTexture });
    outRT = new THREE.WebGLRenderTarget(W * s, H * s, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
    RES.s = PIX.value = s;
    if (mComp) { mComp.uniforms.tScene.value = sceneRT.texture; mComp.uniforms.tDepth.value = depthTexture; mComp.uniforms.uRes.value.set(W * s, H * s); mBlit.uniforms.tSrc.value = outRT.texture; }
  }
  let mComp = null, mBlit = null; build(1);

  const mat = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });
  const mBright = mat(BRIGHT, { tSrc: { value: null }, uThresh: { value: 1 } });
  const mBlur = mat(BLUR, { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } });
  mComp = mat(COMPOSITE, { tScene: { value: sceneRT.texture }, tDepth: { value: depthTexture }, tBlur: { value: blur[0].texture },
    tBloomA: { value: bloomA[0].texture }, tBloomB: { value: bloomB[0].texture }, uNear: { value: .1 }, uFar: { value: 100 },
    uFocus: { value: 8 }, uRange: { value: 3 }, uDof: { value: 1 }, uBloom: { value: 1 }, uExposure: { value: 1 }, uSat: { value: 1 },
    uVig: { value: .4 }, uLevels: { value: 48 }, uRes: { value: new THREE.Vector2(W, H) },
    uTilt: { value: 0 }, uBand: { value: .2 }, uMid: { value: .45 }, uGrade: { value: new THREE.Vector3(1, 1, 1) }, uLift: { value: new THREE.Vector3() } });
  mBlit = mat(BLIT, { tSrc: { value: outRT.texture } });
  const quadScene = new THREE.Scene(), quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mBright); quad.frustumCulled = false; quadScene.add(quad);
  const pass = (m, target) => { quad.material = m; renderer.setRenderTarget(target); renderer.render(quadScene, quadCam); };
  const blur2 = (src, pair, w, h, spread = 1) => {     // separable blur: src -> pair[1] (across) -> pair[0] (down)
    mBlur.uniforms.tSrc.value = src; mBlur.uniforms.uDir.value.set(spread / w, 0); pass(mBlur, pair[1]);
    mBlur.uniforms.tSrc.value = pair[1].texture; mBlur.uniforms.uDir.value.set(0, spread / h); pass(mBlur, pair[0]);
  };

  let view = { x: 0, y: 0, w: W, h: H };
  /* the canvas's size on the page: the grid takes its shape (see W, H) and the picture fills it edge to edge */
  function resize() {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (r.width < 2 || r.height < 2) return;
    const cw = Math.max(1, Math.round(r.width * dpr)), ch = Math.max(1, Math.round(r.height * dpr)), a = cw / ch;
    renderer.setSize(cw, ch, false);
    const w = Math.abs(a - BASE) < .01 ? 480 : a > BASE ? Math.round(270 * a) : 480, h = Math.abs(a - BASE) < .01 ? 270 : a > BASE ? 270 : Math.round(480 / a);
    if (w !== W || h !== H) {
      W = w; H = h; hw = W / 2; hh = Math.ceil(H / 2); qw = W / 4; qh = Math.ceil(H / 4);
      for (const t of [...bloomA, ...blur]) t.setSize(hw, hh); for (const t of bloomB) t.setSize(qw, qh);
      build(RES.s);
    }
    view = { x: 0, y: 0, w: cw, h: ch };
  }

  /* the render scale: renderScale, or (0) as many whole times 480x270 as the picture on the page has, up to 4 */
  const scaleWanted = () => Math.max(1, Math.min(4, T.renderScale > 0 ? Math.round(T.renderScale) : Math.floor(view.w / W) || 1));
  /* o: per-scene overrides of the Post rack (the menu's night road uses its own depth of field and range), and a stage's
     look: tilt (tilt-shift strength), band (half-height of the sharp band), mid (its centre, 0 bottom .. 1 top),
     grade ([r, g, b] multiplier) and lift ([r, g, b] added in the shadows) */
  function render(scene, camera, focusDist, o = {}) {
    const s = scaleWanted(); if (s !== RES.s) build(s);
    if (Math.abs(camera.aspect - W / H) > 1e-3) fitCamera(camera, camera.userData.fov0 ?? (camera.userData.fov0 = camera.fov));   // a camera nobody frames each frame (the menu's)
    renderer.setRenderTarget(sceneRT); renderer.render(scene, camera);
    mBright.uniforms.tSrc.value = sceneRT.texture; mBright.uniforms.uThresh.value = T.bloomThresh; pass(mBright, bloomA[1]);
    blur2(bloomA[1].texture, bloomA, hw, hh);
    blur2(bloomA[0].texture, bloomB, qw, qh, 1.5);
    blur2(sceneRT.texture, blur, hw, hh, 1.2);
    const u = mComp.uniforms;
    u.uNear.value = camera.near; u.uFar.value = camera.far; u.uFocus.value = focusDist; u.uRange.value = o.dofRange ?? T.dofRange;
    u.uDof.value = o.dof ?? T.dof; u.uBloom.value = T.bloom; u.uExposure.value = T.exposure; u.uSat.value = T.saturation * (o.satMul ?? 1);
    u.uVig.value = T.vignette; u.uLevels.value = T.levels;
    u.uTilt.value = (o.tilt || 0) * T.tiltShift; u.uBand.value = o.band ?? .2; u.uMid.value = o.mid ?? .45;
    u.uGrade.value.fromArray(o.grade || [1, 1, 1]); u.uLift.value.fromArray(o.lift || [0, 0, 0]);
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
