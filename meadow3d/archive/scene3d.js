// The night meadow on the GPU with three.js. The art is still the drawkit kits (flat storybook sprites, baked once
// to textures). three.js stacks them as flat layers and adds what Canvas 2D can't do cheaply every frame:
// a breeze that bends grass, bushes and trees, drifting mist between the hills, fireflies and lanterns that warm
// whatever they are near, gentle moonlight, parallax, clouds that dim the moon, and bloom.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { elementSprite, rng, mix } from './lib/engine.js';
import { moonKit, MOON_PHASES } from './lib/kits.js';
import { layout, SCENE_H, HORIZON } from './layout.js';
import { Extras } from '../fx.js';
import { Pond } from './pond.js';

export { MOON_PHASES };
THREE.ColorManagement.enabled = false;   // the kits are painted in sRGB: keep every colour exactly as drawn

export const NL = 24;                 // warm lights the shaders know about (lanterns first, then fireflies)
const MARGIN = 60;             // scene units of extra art on each side, for parallax
const PARALLAX = 46;           // how far (scene units) the nearest layer slides

export const LIGHTS_GLSL = /* glsl */`
uniform vec4 uL[${NL}];        // x, y (world), radius, strength
uniform vec3 uWarmC;
float warmAt(vec2 p){ float w = 0.; for (int i = 0; i < ${NL}; i++){ vec4 L = uL[i]; vec2 d = (p - L.xy) / L.z; w += L.w * exp(-dot(d, d) * 2.2); } return w; }`;

export const NOISE_GLSL = /* glsl */`
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++){ s += a * vnoise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= .5; } return s; }`;

// ---------- shaders ----------
export const itemVert = /* glsl */`
uniform float uTime, uSway, uPh, uWind;
varying vec2 vUv; varying vec2 vW;
void main(){
  vUv = uv;
  vec3 p = position;
  vec4 w0 = modelMatrix * vec4(p, 1.);
  float h = uv.y * uv.y;                                    // the base stays put, the top bends most
  float flutter = sin(uTime * 1.3 + uPh + w0.x * .006) * .7 + sin(uTime * 2.9 + uPh * 1.7 + w0.x * .017) * .3;
  float gust = .5 + .5 * sin(uTime * .45 - w0.x * .003);    // slow waves of wind rolling across the meadow
  p.x += uSway * h * uWind * (.35 * flutter + .9 * gust * gust);
  vec4 w = modelMatrix * vec4(p, 1.);
  vW = w.xy;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const itemFrag = /* glsl */`
uniform sampler2D map; uniform float uK, uIl, uLit, uCx, uWarmK, uTime; uniform vec2 uMoon;
uniform float uHaze, uDepthOn, uDew, uDewOn, uFocusOn; uniform vec3 uHazeC, uFocus;
varying vec2 vUv; varying vec2 vW;
${LIGHTS_GLSL}
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  vec4 c = texture2D(map, vUv);                    // premultiplied
  if (c.a < .002) discard;
  vec3 col = c.rgb;
  col = mix(col, col * vec3(.8, .88, 1.05), uK * .5);                      // night grade, gentle
  float side = sign(uMoon.x - uCx) * (vUv.x - .5) * 2.;
  float lit = clamp(.55 * vUv.y + .35 * side + .1, 0., 1.);
  col += col * vec3(.5, .64, 1.) * lit * uK * uIl * uLit * .5;            // the side facing the moon
  float w = warmAt(vW) * uWarmK;
  col += col * uWarmC * w * 1.25 + uWarmC * w * .05 * c.a;                // warm pools from lanterns and fireflies
  col = mix(col, uHazeC * c.a, uHaze * uDepthOn);                          // depth: far layers fade toward the sky
  vec2 fd = (vW - uFocus.xy) / uFocus.z;
  col += col * vec3(.75, .85, 1.) * exp(-dot(fd, fd)) * .3 * uFocusOn;     // focal pool around the near sheep
  if (uDew * uDewOn > 0.) {                                                 // dew: tiny moonlit sparkles on the tips
    vec2 cell = floor(vW / 4.), f = fract(vW / 4.) - .5; float hh = h21(cell);
    float tw = pow(max(0., sin(uTime * (1.2 + hh * 2.) + hh * 60.)), 10.);
    col += vec3(.85, .93, 1.) * step(.9, hh) * smoothstep(.32, .08, length(f)) * tw * smoothstep(.45, .85, vUv.y) * step(.6, c.a) * (.6 + .9 * uIl) * uDew * uDewOn;
  }
  gl_FragColor = vec4(col, c.a);
}`;
export const mistFrag = /* glsl */`
uniform float uTime, uDen, uSpeed, uScale, uIl, uWarmK;
varying vec2 vUv; varying vec2 vW;
${LIGHTS_GLSL}
${NOISE_GLSL}
void main(){
  vec2 p = vec2(vW.x * .0032, vW.y * .011) / uScale;
  float t = uTime * .02 * uSpeed;
  vec2 q = vec2(fbm(p + vec2(t, 0.)), fbm(p + vec2(-t * .7, 3.1)));     // domain warp: the wisps curl and waver
  float n = fbm(p * 1.3 + q * 1.7 + vec2(t * 1.6, -t * .35));
  float band = smoothstep(0., .5, vUv.y) * smoothstep(1., .55, vUv.y);
  float a = smoothstep(.36, .8, n) * band * uDen * .62;
  vec3 col = mix(vec3(.5, .62, .86), vec3(.84, .89, 1.), smoothstep(.4, .9, n)) * (.72 + .38 * uIl);
  col += uWarmC * warmAt(vW) * uWarmK * .8;
  gl_FragColor = vec4(col * a, a);
}`;
const skyFrag = /* glsl */`
uniform vec3 uTop, uMid, uHor; uniform vec2 uMoon; uniform float uIl, uSkyOn, uW;
varying vec2 vUv; varying vec2 vW;
${NOISE_GLSL}
void main(){
  float y = clamp(-vW.y / ${HORIZON}.0, 0., 1.);
  vec3 col = y < .6 ? mix(uTop, uMid, y / .6) : mix(uMid, uHor, (y - .6) / .4);
  float r = length(vW - uMoon);
  float halo = (.08 + .4 * uIl) * smoothstep(130. + 260. * uIl, 50., r);
  col += vec3(.78, .84, 1.) * halo * halo * 1.4 + vec3(.55, .68, .95) * halo * .25;
  float rim = max(r - 60., 0.);                               // a soft glow hugging the moon's edge (the face is never bloomed)
  col += vec3(.75, .82, 1.) * (.12 + .28 * uIl) * (exp(-rim / 22.) * .8 + exp(-rim / 70.) * .35);
  if (uSkyOn > 0.) {                                   // a faint Milky Way: a cloudy band with darker dust lanes
    vec2 dir = normalize(vec2(1., .5)), c0 = vec2(uW * .42, -330.), q = vW - c0;
    float across = dot(q, vec2(-dir.y, dir.x)), along = dot(q, dir);
    float n = fbm(vec2(along * .004, across * .012)), n2 = fbm(vec2(along * .011, across * .035) + 7.);
    float band = exp(-across * across / 14000.) * (.35 + .9 * n) * smoothstep(1., .55, y);
    float dust = smoothstep(.45, .72, n2) * exp(-across * across / 1800.);
    col += vec3(.62, .6, .86) * band * .2 * (1. - .6 * uIl) * uSkyOn;
    col *= 1. - dust * .22 * uSkyOn * smoothstep(1., .55, y);
  }
  gl_FragColor = vec4(col, 1.);
}`;
export const plainVert = /* glsl */`
varying vec2 vUv; varying vec2 vW;
void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }`;
const moonFrag = /* glsl */`
uniform sampler2D map; uniform float uOp; varying vec2 vUv;
void main(){ gl_FragColor = texture2D(map, vUv) * uOp; }`;
export const glowFrag = /* glsl */`
uniform float uA; uniform vec3 uC; varying vec2 vUv;
void main(){ float r = length(vUv - .5) * 2.; float a = uA * (exp(-r * r * 9.) * .9 + exp(-r * r * 2.5) * .35) * smoothstep(1., .8, r);
  gl_FragColor = vec4(uC * a, a * .4); }`;
export const starVert = /* glsl */`
attribute float aSize; attribute float aPh; attribute vec3 aCol; attribute float aX; uniform float uTime, uPx, uSkyOn; varying float vA; varying float vBig; varying vec3 vCol;
void main(){ vA = (.55 + .45 * sin(uTime * (1.2 + fract(aPh * 7.3) * 2.) + aPh)) * mix(1. - aX, 1., uSkyOn); vCol = mix(vec3(.93, .95, 1.), aCol, uSkyOn);
  vBig = step(3.2, aSize); gl_PointSize = aSize * uPx * (vBig > .5 ? 4. : 2.); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }`;
export const starFrag = /* glsl */`
uniform float uFade; varying float vA; varying float vBig; varying vec3 vCol;
void main(){ vec2 d = gl_PointCoord - .5; float r = length(d) * 2.;
  float a = smoothstep(1., .3, r * (vBig > .5 ? 4. : 1.4));
  if (vBig > .5) a += (smoothstep(.06, 0., abs(d.x)) + smoothstep(.06, 0., abs(d.y))) * smoothstep(1., 0., r) * .6;
  a *= vA * uFade; gl_FragColor = vec4(vCol * a, a); }`;
export const flyVert = /* glsl */`
attribute float aB; uniform float uPx; varying float vB;
void main(){ vB = aB; gl_PointSize = 34. * uPx; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }`;
export const flyFrag = /* glsl */`
varying float vB;
void main(){ float r = length(gl_PointCoord - .5) * 2.; if (vB < .01) discard;
  float core = smoothstep(.16, .05, r), glow = exp(-r * r * 6.) * .75;
  vec3 col = vec3(1., .98, .82) * core + vec3(.95, .9, .35) * glow;
  float a = (core + glow * .5) * vB; gl_FragColor = vec4(col * vB, a); }`;
export const finishFrag = /* glsl */`
uniform sampler2D tDiffuse, tBloom; uniform float uTime, uPal, uPaper, uFocusOn, uVig; uniform vec2 uRes; varying vec2 vUv;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main(){ vec4 c = texture2D(tDiffuse, vUv);
  if (uPal > 0.) {      // limited palette: deep teal shadows, lavender mids, pale moonlit highlights; warm golds kept as they are
    float l = dot(c.rgb, vec3(.299, .587, .114));
    vec3 tone = l < .5 ? mix(vec3(.03, .16, .22), vec3(.52, .52, .8), l * 2.) : mix(vec3(.52, .52, .8), vec3(.95, .95, 1.), (l - .5) * 2.);
    vec3 g = mix(c.rgb, tone * (.75 + .5 * l) + c.rgb * .25, .4);
    float warm = smoothstep(.12, .35, c.r - c.b) * smoothstep(-.05, .1, c.r - c.g);
    c.rgb = mix(c.rgb, mix(g, c.rgb, warm), uPal * (1. - smoothstep(.6, .82, l)));
  }
  c.rgb += texture2D(tBloom, vUv).rgb;
  if (uPaper > 0.) {    // paper: fine tooth, fibres and soft gouache blotches that stay put
    vec2 pp = vUv * uRes;
    float tooth = vn(pp * .45) * .5 + vn(pp * .13) * .3 + vn(vec2(pp.x * .03, pp.y * .5)) * .2;
    float blot = vn(vUv * vec2(7., 4.5)) * .6 + vn(vUv * vec2(19., 13.)) * .4;
    c.rgb *= mix(1., (.93 + .12 * tooth) * (.95 + .09 * blot), uPaper);
  }
  vec2 d = vUv - .5; float lv = dot(c.rgb, vec3(.299, .587, .114));   // with uVig < 1 bright things (the moon) also keep out of the vignette
  c.rgb *= 1. - dot(d, d) * (.5 + .9 * uFocusOn) * uVig * (1. - (1. - uVig) * smoothstep(.62, .9, lv));
  c.rgb += (h(vUv * uRes + fract(uTime) * 91.) - .5) * .018; gl_FragColor = vec4(c.rgb, 1.); }`;

const premult = (m) => Object.assign(m, { transparent: true, depthTest: false, depthWrite: false, premultipliedAlpha: true });
const hex = (s) => new THREE.Color(s);

export class Meadow3D {
  constructor(canvas) {
    this.canvas = canvas; this.seed = 1; this.phase = 4; this.k = 0.35; this.mist = 1; this.wind = 1; this.glow = 0.6; this.fireflies = true;
    this.moon = null; this.cam = 0; this.cover = 0; this.pointerT = null; this.time = 0;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.shared = { uTime: { value: 0 }, uWind: { value: 1 }, uK: { value: this.k }, uIl: { value: 1 }, uMoon: { value: new THREE.Vector2() },
      uL: { value: Array.from({ length: NL }, () => new THREE.Vector4(0, 0, 1, 0)) }, uWarmC: { value: new THREE.Vector3(1, 0.62, 0.26) }, uWarmK: { value: 1 },
      uHazeC: { value: new THREE.Color() }, uTopC: { value: new THREE.Color() }, uFocus: { value: new THREE.Vector3(0, 0, 1) },
      uDepthOn: { value: 1 }, uFocusOn: { value: 1 }, uDewOn: { value: 1 }, uSkyOn: { value: 1 } };
    this.fx = { outline: false, depth: true, palette: true, focus: true, paper: true, reflect: true, life: true, sky: true };
  }

  get illum() { return (1 - Math.cos(2 * Math.PI * this.phase / 8)) / 2; }

  async build(onProgress) {
    const r = this.renderer, cv = this.canvas, dpr = Math.min(2, window.devicePixelRatio || 1);
    const cssW = cv.clientWidth, cssH = cv.clientHeight;
    r.setPixelRatio(dpr); r.setSize(cssW, cssH, false);
    const unit = cssH * dpr / SCENE_H, W = cssW / cssH * SCENE_H;
    this.unit = unit; this.W = W; this.pxPerUnit = unit;
    if (!this.moon) this.moon = { x: W * 0.68, y: 170 };
    this.moon.x = Math.min(this.moon.x, W - 60);
    if (this.scene) this.dispose();
    const scene = this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(0, W, 0, -SCENE_H, -10, 10);
    const S = this.shared, { items, lights, mists, pond } = layout(W, this.seed, MARGIN);
    let pondOrder = 0, treeInfo = null, focusMesh = null;
    let order = 0;

    // sky + moon halo, stars, the moon
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(W + 2 * MARGIN + 200, SCENE_H), new THREE.ShaderMaterial({ vertexShader: plainVert, fragmentShader: skyFrag, depthTest: false, depthWrite: false,
      uniforms: { uTop: { value: hex('#040b22') }, uMid: { value: hex('#071838') }, uHor: { value: hex('#0b2552') }, uMoon: S.uMoon, uIl: S.uIl, uSkyOn: S.uSkyOn, uW: { value: W } } }));
    sky.position.set(W / 2, -SCENE_H / 2, 0); sky.renderOrder = order++; scene.add(sky); this.sky = sky;
    // stars: the base set, plus (night sky on) a fine dust of faint ones; colours range from blue-white to warm
    const R = rng(this.seed * 3 + 1), n0 = Math.round(W * 0.16), ns = Math.round(W * 0.34), sp = new Float32Array(ns * 3), ss = new Float32Array(ns), sph = new Float32Array(ns), sc = new Float32Array(ns * 3), sx = new Float32Array(ns);
    const tints = [[0.93, 0.95, 1], [0.78, 0.86, 1], [1, 0.93, 0.78], [1, 0.84, 0.66], [0.9, 0.9, 1]];
    for (let i = 0; i < ns; i++) {
      const extra = i >= n0; sp[i * 3] = -MARGIN + R() * (W + 2 * MARGIN); sp[i * 3 + 1] = -R() * HORIZON * 0.97;
      ss[i] = extra ? 0.5 + R() * 0.6 : R() < 0.06 ? 3.5 + R() * 2 : R() < 0.3 ? 1.8 + R() * 1.2 : 0.8 + R() * 1.1; sph[i] = R() * 100; sx[i] = extra ? 1 : 0;
      const tc = tints[Math.floor(R() * tints.length)]; sc.set(tc, i * 3);
    }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('aSize', new THREE.BufferAttribute(ss, 1)); sg.setAttribute('aPh', new THREE.BufferAttribute(sph, 1));
    sg.setAttribute('aCol', new THREE.BufferAttribute(sc, 3)); sg.setAttribute('aX', new THREE.BufferAttribute(sx, 1));
    this.stars = new THREE.Points(sg, premult(new THREE.ShaderMaterial({ vertexShader: starVert, fragmentShader: starFrag, blending: THREE.AdditiveBlending, uniforms: { uTime: S.uTime, uPx: { value: unit }, uFade: { value: 1 }, uSkyOn: S.uSkyOn } })));
    this.stars.renderOrder = order++; this.stars.userData.depth = 0.02; scene.add(this.stars);
    const skyOrder = order++;
    this.moonMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), premult(new THREE.ShaderMaterial({ vertexShader: plainVert, fragmentShader: moonFrag, uniforms: { map: { value: null }, uOp: { value: 1 } } })));
    this.moonMesh.renderOrder = order++; scene.add(this.moonMesh); this.setPhase(this.phase);

    // the kit sprites, back to front, with mist bands slotted between them
    this.items = []; this.mists = []; this.glows = []; this.flyPts = null; this.extras = null; this.finish = null;
    const mistAt = new Map(mists.map((m) => [m.at, m]));
    for (let i = 0; i <= items.length; i++) {
      if (pond && pond.at === i) { pondOrder = order; order += 3; }
      const m = mistAt.get(i);
      if (m) {
        const g = new THREE.PlaneGeometry(W + 2 * MARGIN + 120, m.h * 2);
        const mat = premult(new THREE.ShaderMaterial({ vertexShader: plainVert, fragmentShader: mistFrag,
          uniforms: { uTime: S.uTime, uIl: S.uIl, uL: S.uL, uWarmC: S.uWarmC, uWarmK: S.uWarmK, uDen: { value: m.density * this.mist }, uSpeed: { value: m.speed }, uScale: { value: m.scale } } }));
        const mesh = new THREE.Mesh(g, mat); mesh.position.set(W / 2, -m.y, 0); mesh.renderOrder = order++;
        mesh.userData = { depth: m.depth, bx: W / 2, density: m.density }; scene.add(mesh); this.mists.push(mesh);
      }
      if (i === items.length) break;
      const o = items[i], spr = elementSprite(o.doc, 0, o.size * unit), an = o.doc.anchor || [o.doc.w / 2, o.doc.h];
      const w = spr.canvas.width / unit, h = spr.canvas.height / unit, left = -an[0] * o.size - spr.ox / unit, top = -an[1] * o.size - spr.oy / unit;
      const g = new THREE.PlaneGeometry(w, h, 1, o.sway ? 10 : 1); g.translate(left + w / 2, -(top + h / 2), 0);
      const tex = new THREE.CanvasTexture(spr.canvas); tex.premultiplyAlpha = true; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
      const mat = premult(new THREE.ShaderMaterial({ vertexShader: itemVert, fragmentShader: itemFrag, uniforms: {
        map: { value: tex }, uTime: S.uTime, uWind: S.uWind, uK: S.uK, uIl: S.uIl, uMoon: S.uMoon, uL: S.uL, uWarmC: S.uWarmC, uWarmK: S.uWarmK,
        uSway: { value: o.sway }, uPh: { value: o.ph }, uLit: { value: o.kind === 'band' ? 0.5 : o.kind === 'cloud' ? 1.4 : 1 }, uCx: { value: o.x + left + w / 2 },
        uHaze: { value: o.kind === 'cloud' ? 0.12 : Math.max(0, (0.5 - o.depth) / 0.4) ** 1.2 * 0.5 }, uHazeC: S.uHazeC, uDepthOn: S.uDepthOn, uFocus: S.uFocus, uFocusOn: S.uFocusOn,
        uDew: { value: o.kind === 'grass' ? 1 : o.kind === 'flower' || o.kind === 'bush' ? 0.6 : 0 }, uDewOn: S.uDewOn } }));
      const mesh = new THREE.Mesh(g, mat); mesh.position.set(o.x, -o.y, 0); mesh.renderOrder = order++;
      mesh.userData = { depth: o.depth, bx: o.x, kind: o.kind, breathe: o.breathe, ph: o.ph, drift: o.drift || 0, w, cx: left + w / 2, cy: -(top + h / 2), hw: w / 2, hh: h / 2 };
      scene.add(mesh); this.items.push(mesh);
      if (o.focus) focusMesh = mesh;
      if (o.kind === 'tree') treeInfo = { order: order++, x: o.x + left + w * 0.58, y: -o.y - top - 6, depth: o.depth };
      // a lantern's glowing bulb sits right on top of its own plant
      for (const L of lights) if (L.item === i) {
        const gm = new THREE.Mesh(new THREE.PlaneGeometry(L.bulb * 2, L.bulb * 2), premult(new THREE.ShaderMaterial({ vertexShader: plainVert, fragmentShader: glowFrag,
          blending: THREE.AdditiveBlending, uniforms: { uA: { value: 1 }, uC: { value: new THREE.Vector3(1, 0.86, 0.5) } } })));
        gm.position.set(L.x, -L.y, 0); gm.renderOrder = order++; gm.userData = { depth: L.depth, bx: L.x, L }; scene.add(gm); this.glows.push(gm);
      }
      if (onProgress && i % 4 === 3) { onProgress((i + 1) / items.length); await new Promise((res) => requestAnimationFrame(res)); }
    }
    this.lights = lights;

    // fireflies
    const F = rng(this.seed * 5 + 3), nf = Math.round(W / 80);
    this.flies = Array.from({ length: nf }, () => ({ x: F() * W, y: 600 + F() * 360, p: F() * 100, sp: 0.4 + F() * 0.6, ph: F() * 6.28 }));
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nf * 3), 3)); fg.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(nf), 1));
    this.flyPts = new THREE.Points(fg, premult(new THREE.ShaderMaterial({ vertexShader: flyVert, fragmentShader: flyFrag, blending: THREE.AdditiveBlending, uniforms: { uPx: { value: unit } } })));
    const frontOrder = order++;
    this.flyPts.renderOrder = order++; this.flyPts.frustumCulled = false; scene.add(this.flyPts);
    this.focusMesh = focusMesh;
    this.extras = new Extras(scene, S, W, unit, this.seed, { Pond, pond: pond && { ...pond, order: pondOrder }, tree: treeInfo, frontOrder, skyOrder, firstShoot: this.firstShoot, firstKoi: this.firstKoi });

    // post: bloom only on what glows (moon, lantern bulbs, fireflies, the big stars): those objects are also on
    // layer 1, rendered alone into their own target and blurred, then added over the meadow. The meadow's bright
    // greens never bloom.
    for (const o of [this.stars, this.flyPts, ...this.glows]) o.layers.enable(1);
    const bc = this.bloomComposer = new EffectComposer(r);
    bc.renderToScreen = false; bc.setPixelRatio(dpr); bc.setSize(cssW, cssH);
    bc.addPass(new RenderPass(scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(cssW * dpr, cssH * dpr), this.glow, 0.7, 0);
    bc.addPass(this.bloom);
    const comp = this.composer = new EffectComposer(r);
    comp.setPixelRatio(dpr); comp.setSize(cssW, cssH);
    comp.addPass(new RenderPass(scene, this.camera));
    this.finish = new ShaderPass({ uniforms: { tDiffuse: { value: null }, tBloom: { value: bc.renderTarget2.texture }, uTime: { value: 0 }, uPal: { value: 1 }, uPaper: { value: 1 }, uVig: { value: 1 }, uFocusOn: S.uFocusOn, uRes: { value: new THREE.Vector2(cssW * dpr, cssH * dpr) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: finishFrag });
    comp.addPass(this.finish);
    this.applySettings();
  }

  setPhase(i) {
    this.phase = i;
    const spr = elementSprite(moonKit(3, { phase: MOON_PHASES[i], outline: this.fx.outline }), 0, 0.2 * this.unit), u = this.unit;
    const tex = new THREE.CanvasTexture(spr.canvas); tex.premultiplyAlpha = true; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
    const m = this.moonMesh, w = spr.canvas.width / u, h = spr.canvas.height / u;
    const mu = m.material.uniforms.map; if (mu.value) mu.value.dispose(); mu.value = tex;
    m.geometry.dispose(); m.geometry = new THREE.PlaneGeometry(w, h); m.geometry.translate(-80 - spr.ox / u + w / 2, -(-80 - spr.oy / u + h / 2), 0);
    this.applySettings();
  }

  applySettings() {
    if (!this.extras || !this.finish) return;
    const S = this.shared, il = this.illum, il2 = il + (1 - il) * (1 - this.k) * 0.7;
    S.uK.value = this.k; S.uWind.value = this.wind; S.uWarmK.value = 0.6 + 0.4 * this.k;
    const u = this.sky.material.uniforms;
    u.uTop.value.set(mix('#040b22', '#0f2a62', il2 * 0.8)); u.uMid.value.set(mix('#071838', '#1a4488', il2 * 0.8)); u.uHor.value.set(mix('#0b2552', '#2e64b0', il2 * 0.75));
    this.stars.material.uniforms.uFade.value = 1 - 0.6 * il;
    for (const m of this.mists) m.material.uniforms.uDen.value = m.userData.density * this.mist;
    this.bloom.strength = this.glow;
    this.flyPts.visible = this.fireflies;
    S.uHazeC.value.set(mix(mix('#0b2552', '#2e64b0', il2 * 0.75), '#7a98d0', 0.3)); S.uTopC.value.set(u.uTop.value);
    const fx = this.fx; S.uDepthOn.value = +fx.depth; S.uFocusOn.value = +fx.focus; S.uDewOn.value = +fx.reflect; S.uSkyOn.value = +fx.sky;
    this.finish.uniforms.uPal.value = +fx.palette; this.finish.uniforms.uPaper.value = +fx.paper;
    this.extras.set({ pond: fx.reflect, life: fx.life });
  }

  // one frame at time t (seconds)
  frame(t, dt) {
    const S = this.shared, W = this.W;
    S.uTime.value = t;
    // parallax: follow the pointer if there is one, otherwise drift slowly on its own
    const target = this.pointerT != null ? this.pointerT : 0.55 * Math.sin(t * 0.07);
    this.cam += (target - this.cam) * Math.min(1, dt * 1.8);
    const shift = (d) => -this.cam * d * PARALLAX;
    // clouds drift across, wrapping round; how much they cover the moon dims the moonlight
    let cover = 0; const mx = this.moon.x, my = -this.moon.y;
    for (const m of this.items) {
      const d = m.userData;
      if (d.drift) { const span = W + 2 * MARGIN + 2 * d.hw; d.bx = ((d.bx + d.drift * dt + MARGIN + d.hw) % span + span) % span - MARGIN - d.hw; }
      m.position.x = d.bx + shift(d.depth);
      if (d.breathe) m.scale.set(1 + 0.006 * Math.sin(t * 1.5 + d.ph), 1 + 0.014 * Math.sin(t * 1.5 + d.ph), 1);
      if (d.kind === 'cloud') {
        const cx = m.position.x + d.cx, cy = m.position.y + d.cy, ax = Math.abs(mx - cx) / (d.hw * 0.8), ay = Math.abs(my - cy) / (d.hh * 0.8);
        cover = Math.max(cover, Math.max(0, 1 - ax) ** 0.7 * Math.max(0, 1 - ay) ** 0.7);
      }
    }
    this.cover += (cover - this.cover) * Math.min(1, dt * 2);
    const il = this.illum * (1 - 0.55 * this.cover);
    S.uIl.value = il;
    this.stars.position.x = shift(0.02);
    this.moonMesh.position.set(mx + shift(0.03), my, 0); S.uMoon.value.set(mx + shift(0.03), my);
    for (const m of this.mists) m.position.x = m.userData.bx + shift(m.userData.depth);
    // lanterns flicker; fireflies wander and blink; all of them warm what is near
    let n = 0; const L = S.uL.value;
    for (const g of this.glows) {
      const l = g.userData.L, cur = 0.86 + 0.08 * Math.sin(t * 7 + l.flick) + 0.06 * Math.sin(t * 13.7 + l.flick * 2);
      g.position.x = l.x + shift(l.depth); g.material.uniforms.uA.value = cur;
      L[n++].set(g.position.x, -l.y + l.r * 0.15, l.r, l.a * cur * (1 - 0.35 * il));
    }
    const pos = this.flyPts.geometry.attributes.position, br = this.flyPts.geometry.attributes.aB, fs = shift(0.7);
    for (let i = 0; i < this.flies.length; i++) {
      const f = this.flies[i], tt = t * f.sp + f.p;
      const x = f.x + Math.sin(tt * 0.7) * 60 + Math.sin(tt * 1.9 + f.ph) * 18 + fs, y = f.y + Math.sin(tt * 0.9 + f.ph) * 35 + Math.cos(tt * 2.3) * 10;
      const b = this.fireflies ? Math.max(0, Math.sin(tt * 1.6 + f.ph)) ** 1.5 : 0;
      pos.setXYZ(i, x, -y, 0); br.setX(i, b);
      if (n < NL && b > 0.02) L[n++].set(x, -y, 50, 0.5 * b * (1 - 0.35 * il));
    }
    pos.needsUpdate = true; br.needsUpdate = true;
    for (; n < NL; n++) L[n].w = 0;
    if (this.focusMesh) { const f = this.focusMesh, d = f.userData; S.uFocus.value.set(f.position.x + d.cx, f.position.y + d.cy, 190); }
    this.extras.update(t, dt, shift, this.wind);
    this.finish.uniforms.uTime.value = t;
    // bloom pass: only layer 1 (bulbs, fireflies, stars), on black. The moon is left out so its face stays crisp.
    const cam = this.camera;
    cam.layers.set(1); this.bloomComposer.render(dt); cam.layers.set(0);
    this.finish.uniforms.tBloom.value = this.bloomComposer.readBuffer.texture;
    this.composer.render(dt);
  }

  // scene coordinates of a pointer event (for dragging the moon)
  toScene(e) { const r = this.canvas.getBoundingClientRect(), k = SCENE_H / r.height; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; }

  dispose() {
    this.scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); const u = o.material.uniforms; if (u && u.map && u.map.value) u.map.value.dispose(); o.material.dispose(); } });
    if (this.composer) this.composer.dispose();
    if (this.bloomComposer) this.bloomComposer.dispose();
  }
}
