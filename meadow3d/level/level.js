// The level: one world, drawn once (paint.js -> tiles/), looked at through a camera that wanders and zooms.
// Layers are real layers with their own scroll speed; the moon is behind all of them. Living things (sheep, swaying trees,
// pond, water, mist, fireflies) stand on the main layer, sorted by where their feet are.
import * as THREE from 'three';
import { LivingSheep, loadSheep } from '../sheeplife.js';
import { Pond } from './pond.js';
import { Gate } from './gate.js';
import { HAND, REACH, strokeTexture, blankStroke, paperFrag } from './hand.js';
import { Meadowgrass, Birds, Waves, boatCanvas, boatRefl, BOAT } from './life.js';
import { Kraken } from './kraken.js';
import { HUB } from './props.js';
import { Extras } from '../fx.js';
import { NOISE_GLSL, plainVert, glowFrag, flyVert, flyFrag } from './shaders.js';
import { Keeper } from './keeper.js';
import { Fall } from './fall.js';
import { MILLER } from './keeper.js';
import { Deer } from './deer.js';
import { Hollow } from './hollow.js';
import { Mill, Lighthouse } from './rooms.js';
import { Deep, MIST } from './deep/deep.js';
import { Climb } from './climb.js';
import { Air } from './air.js';
import { HIGHEST } from './climbplan.js';
import { curve, yAt, seaFrag, streamFrag, beamFrag, lampFrag, LIGHT, CX, DW, woodPath } from './wilds.js';
import { PAR, CREST, POND, FENCE, SEAT, GATE, MILL, VILLAGE_AT, PATHS, FENCE_BOX, midLine } from './plan.js';
import { clamp, lerp, smooth, premult } from './util.js';

export const L0 = -7524,
  R1 = 10868,
  WW = R1 - L0,
  VH = 941,
  FLOOR = 1190,
  HORIZON = 600;

const rnd = (s) => () => {
  s = (s * 1664525 + 1013904223) >>> 0;
  return s / 4294967296;
};

const crestPts = curve(CREST, 10),
  crest = (x) => yAt(crestPts, x);
// small differences between the sheep (approved): 1 = the big one, 3 = small and lively, 8 = shy
const LOOKS = {
  1: {},
  3: {
    pace: 1.35,
    look: {
      wide: 0.96,
      tall: 1.035,
      head: 0.97,
      eyes: [1.1, 1.1],
      ear: 0.3,
      earLen: 0.92,
      wool: [1, 0.975, 0.92],
      face: [1.1, 1.06, 1.02],
    },
  },
  8: {
    pace: 0.8,
    look: {
      wide: 1.03,
      tall: 0.97,
      head: 1.03,
      eyes: [1.05, 0.95],
      ear: 0.78,
      earLen: 1.1,
      wool: [0.985, 0.99, 1.03],
      face: [0.84, 0.84, 0.88],
    },
  },
};
// kit sprites: picture box in the units they were baked in, and the foot point
const KIT = {
  right: [[1208.54, 289.85, 343.92, 387.69], 1332.5, 640],
  left: [[15.26, 368.69, 358.48, 333.17], 171.1, 672],
  big: [[565.9, 70.775, 637.2, 548.98], 889.3, 586],
  tallgrass: [[153, 490.2, 224.4, 215.6], 265, 693],
  tuft: [[925.46, 527.32, 101.51, 80.16], 980, 597],
};

const vertSway = /* glsl */ `
uniform float uTime, uWind, uSway, uPh; varying vec2 vUv; varying vec2 vW;
void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); float h = uv.y * uv.y;
  w.x += (sin(uTime * .9 + uPh) + .45 * sin(uTime * 2.1 + uPh * 2.3)) * uSway * uWind * h; vW = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }`;
const sprFrag = /* glsl */ `
uniform sampler2D map, uMapR; uniform float uA, uSide, uDual; varying vec2 vUv;
${HAND}
void main(){ float k, k2; vec4 c = painted(map, vUv, k); if (uDual > .5) c = mix(c, painted(uMapR, vUv, k2), uSide); gl_FragColor = vec4(min(c.rgb * k, vec3(c.a)), c.a) * uA; }`;
const tileFrag = /* glsl */ `uniform sampler2D map; varying vec2 vUv; void main(){ gl_FragColor = texture2D(map, vUv); }`;
const paintFrag = /* glsl */ `uniform sampler2D map; varying vec2 vUv;
${HAND}
void main(){ float k; vec4 c = painted(map, vUv, k); gl_FragColor = vec4(min(c.rgb * k, vec3(c.a)), c.a); }`;
// the distance takes the moonlight: silver on whatever hangs near the moon, blue dusk away from it
const farFrag = /* glsl */ `uniform sampler2D map; uniform vec2 uMoon; uniform float uIl, uR, uK, uSide, uDual, uA; varying vec2 vUv; varying vec2 vW;
${HAND}
void main(){ float dab; vec4 c = painted(map, vUv, dab); if (c.a < .004) discard; c.rgb = min(c.rgb * dab, vec3(c.a)); float d = length((vW - uMoon) * vec2(1., 1.3)) / uR, g = exp(-d * .42), w = exp(-d * .16), l = dot(c.rgb, vec3(.2, .5, .3)) / c.a;
  vec3 k = c.rgb * mix(1. - .30 * uK, 1.06, w); k += (vec3(.72, .78, .92) * smoothstep(.22, .8, l) * g * 1.25 + vec3(.10, .17, .28) * g) * uK * uIl * c.a; gl_FragColor = vec4(min(k, vec3(c.a)), c.a) * uA; }`;
// the painted cloud banks breathe: every place in them wanders a little round the spot where it was painted, slowly and out of step
// with its neighbours, the two rows in opposite ways. It is a function of the place in the painting, so tiles never part and
// the arrangement always comes back. uAir: middle of the tile, how far it drifts, phase, on
// what lies below uCut is hidden by the ground in front, so it is not drawn at all
const tileVert = /* glsl */ `uniform float uCut, uTileH; varying vec2 vUv; varying vec2 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); if (w.y < uCut) { vUv.y += (uCut - w.y) / uTileH; w.y = uCut; } vW = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }`;
const airVert = /* glsl */ `uniform vec4 uAir; uniform float uTime, uCut, uTileH; varying vec2 vUv; varying vec2 vW;
void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vec2 q = vec2(position.x + uAir.x, w.y); float t = uTime + uAir.z * 9.;
  float free = smoothstep(-585., -500., q.y); vec2 d = vec2(uAir.y * sin(t * .071 + uAir.z) + 7. * sin(q.x * .0052 + t * .11) + 3.5 * sin(q.x * .0113 - t * .083 + q.y * .006), 4.5 * sin(q.x * .0061 - t * .097 + 1.) + 2.5 * sin(q.x * .0127 + t * .127));
  w.xy += d * vec2(1., free) * uAir.w; if (w.y < uCut) { vUv.y += (uCut - w.y) / uTileH; w.y = uCut; } vW = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }`;
// the mist that keeps the far village out of reach: thick at its foot, thinning over the roofs, always slowly on the move
const veilFrag = /* glsl */ `uniform float uTime, uDen; varying vec2 vUv; varying vec2 vW;
${NOISE_GLSL}
void main(){ vec2 e = (vUv - .5) * 2.; float side = smoothstep(1., .35, abs(e.x)), t = uTime * .012; vec2 p = vec2(vUv.x * 3.4, vUv.y * 2.2); float n = fbm(p + vec2(t, 0.) + vnoise(p * 1.7 - t * 1.4) * .8), up = smoothstep(1., .18, vUv.y + (n - .5) * .7), down = smoothstep(0., .22, vUv.y);
  float a = side * up * down * (.38 + .62 * smoothstep(.25, .75, n)) * uDen; a = min(a, .92); gl_FragColor = vec4(mix(vec3(.40, .60, .86), vec3(.60, .78, .95), n) * a, a); }`;
const shadeFrag = /* glsl */ `
uniform vec4 uE; uniform vec4 uTop; uniform float uA, uDap;
${NOISE_GLSL} varying vec2 vUv; varying vec2 vW;
void main(){ float s = vUv.x * 3., top = s < 1. ? mix(uTop.x, uTop.y, s) : s < 2. ? mix(uTop.y, uTop.z, s - 1.) : mix(uTop.z, uTop.w, s - 2.); float r = length((vUv - .5) * 2.); float a = smoothstep(1., .25, r) * uA * smoothstep(0., 16., -vW.y - top - 1.);
  if (uDap > .5) { float n = vnoise(vec2(vW.x * .045, vW.y * .16)) * .65 + vnoise(vec2(vW.x * .11, vW.y * .34)) * .35; a *= mix(1.12, .25, smoothstep(.5, .74, n) * smoothstep(.1, .5, r)); } gl_FragColor = vec4(vec3(.01, .2, .2) * a, a); }`;
const skyFrag = /* glsl */ `
uniform vec2 uMoon; uniform float uHor, uTopY, uR, uMw, uIl, uAsp, uHand; uniform sampler2D uStroke; varying vec2 vUv; varying vec2 vW;
${NOISE_GLSL}
void main(){
  float t = clamp((uHor + vW.y) / (uHor - uTopY), 0., 1.);                       // 0 at the horizon .. 1 at the top of the view
  vec3 a = vec3(.05, .36, .67), b = vec3(.008, .2, .45), c = vec3(.004, .115, .3), d = vec3(0., .06, .2);
  vec3 col = t < .25 ? mix(a, b, t / .25) : t < .6 ? mix(b, c, (t - .25) / .35) : mix(c, d, (t - .6) / .4);
  if (uMw > .01) { vec2 q = (vUv - vec2(.55, .66)) * vec2(uAsp, 1.); vec2 dir = normalize(vec2(1., .42)); float ac = dot(q, vec2(-dir.y, dir.x)), al = dot(q, dir);
    float n = fbm(vec2(al * 5., ac * 14.)), n2 = fbm(vec2(al * 13., ac * 34.) + 7.), band = exp(-ac * ac * 60.) * (.3 + .95 * n) * smoothstep(.1, .5, t);
    col += vec3(.42, .5, .86) * band * .36 * uMw; col *= 1. - smoothstep(.45, .72, n2) * exp(-ac * ac * 420.) * .35 * uMw; }
  if (uHand > .01) col *= 1. + (texture2D(uStroke, vUv * vec2(uAsp, 1.) * .8).b - .5) * .32 * uHand;
  float r = length(vW - uMoon), rim = max(r - uR * .98, 0.) / uR;
  col += vec3(.62, .74, 1.) * (exp(-rim * 5.) * .3 + exp(-rim * 1.3) * .16) * uIl;
  gl_FragColor = vec4(col + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 180., 1.);
}`;
const starVert = /* glsl */ `
attribute vec3 aS; attribute vec3 aCol; uniform float uTime, uPx, uCam, uHorS; varying float vA, vBig; varying vec3 vC;
void main(){ float x = fract(position.x - uCam * (.4 + .6 * aS.x / 3.)), y = position.y; vBig = step(2.7, aS.x); vC = aCol;
  vA = (.6 + .4 * sin(uTime * (1. + fract(aS.y * 7.3) * 2.) + aS.y)) * aS.z * smoothstep(1., .55, y);
  gl_PointSize = aS.x * uPx * (vBig > .5 ? 7. : 2.); gl_Position = vec4(x * 2.04 - 1.02, 1. - y * uHorS * 2., 0., 1.); }`;
const starFrag = /* glsl */ `
varying float vA, vBig; varying vec3 vC;
void main(){ vec2 d = abs(gl_PointCoord - .5) * 2.; float r = length(d), a;
  if (vBig > .5) { float s = pow(max(0., 1. - pow(d.x, .62) - pow(d.y, .62)), 1.) * 3.; a = clamp(s, 0., 1.) + exp(-r * r * 9.) * .22; } else a = smoothstep(1., .35, r);
  a *= vA; gl_FragColor = vec4(vC * a, a); }`;
const mistFrag = /* glsl */ `
uniform float uTime, uDen; varying vec2 vUv; varying vec2 vW;
${NOISE_GLSL}
void main(){ float band = smoothstep(0., .45, vUv.y) * smoothstep(1., .5, vUv.y); if (uDen * band < .01) discard; vec2 p = vec2(vW.x * .0026, vW.y * .011); float t = uTime * .018;
  float n = fbm(p + vec2(t, 0.) + vnoise(p * 2. - t) * .7), a = smoothstep(.36, .85, n) * band * uDen * smoothstep(-4000., -3500., vW.x);
  gl_FragColor = vec4(mix(vec3(.45, .68, .86), vec3(.8, .92, 1.), n) * a, a); }`;

// moonlight on the land: a wide pool of light under the moon, the land away from it sinking into blue
const washFrag = /* glsl */ `
uniform vec2 uMoon; uniform float uIl, uW, uHigh; varying vec2 vUv; varying vec2 vW;
${NOISE_GLSL}
void main(){ float d = (vW.x - uMoon.x) / uW, n = fbm(vW * vec2(.0011, .005) + 3.), g = exp(-d * d * 2.2) * (.55 + .9 * n) * uIl * (.45 + .55 * uHigh), top = smoothstep(1., .86, vUv.y), low = smoothstep(.62, .1, vUv.y);
  float dark = clamp((1. - g) * (.10 + .22 * low) + smoothstep(.45, .8, 1. - n) * .16, 0., .42) * top; vec3 lit = vec3(.60, .90, .88) * g * .15 * top * (1. - low * .6);
  gl_FragColor = vec4(vec3(.012, .10, .25) * dark + lit, dark); }`;
const bitmap = async (url) => {
  let b = url;
  if (!(url instanceof Blob)) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(url);
    b = await r.blob();
  }
  return createImageBitmap(b, { premultiplyAlpha: 'premultiply', imageOrientation: 'flipY', colorSpaceConversion: 'none' });
};
const texFrom = (bmp) => {
  const t = new THREE.Texture(bmp);
  t.flipY = false;
  t.generateMipmaps = false;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
};
const loadTex = async (url) => texFrom(await bitmap(url));
// the way into the deep wood: where the sheep waits, where the ring lies on the path, how long the walk to its end takes
const WALK = { x: 4150, y: 828, ring: 704, time: 2.8 },
  CALM = matchMedia('(prefers-reduced-motion: reduce)').matches,
  HAZE = [1, 3, 5].map((i) => parseInt(MIST.slice(i, i + 2), 16) / 255);
const CLOUD = [0.56, 0.72, 0.94]; // the white that closes in on the way up into the clouds
const ringFrag =
  'uniform float uTime, uA; varying vec2 vUv; void main(){ float r = length(vUv - .5) * 2., p = fract(uTime * .45), a = smoothstep(.09, .0, abs(r - .42)) + smoothstep(.06, .0, abs(r - .42 - p * .5)) * (1. - p) * .8 + smoothstep(.42, .0, r) * .16; gl_FragColor = vec4(vec3(1., .93, .72) * a * uA, 0.); }';
// a tile's picture goes to the graphics card in strips, a few each frame: one big picture at once would hold up the drawing
const STRIP = 256,
  BUDGET = 3.2e6; // rows per strip, bytes per frame
class Feeder {
  constructor(renderer) {
    this.r = renderer;
    this.gl = renderer.getContext();
    this.list = [];
    this.jobs = [];
  }
  // o: late = after everything else that waits; mips, wrapS, wrapT, aniso = how the picture is read
  async load(url, done, fail, o = {}) {
    try {
      const b = await bitmap(url),
        q = { b, y: 0, done, tex: null, o };
      if (o.late) this.list.push(q);
      else {
        let i = this.list.findIndex((e) => e.o.late && !e.tex);
        if (i < 0) i = this.list.length;
        this.list.splice(i, 0, q);
      }
    } catch (e) {
      fail(e);
    }
  }
  // budget: how many bytes may go over now
  feed(budget) {
    const j = this.jobs[0];
    if (j && j.next().done) this.jobs.shift();
    const gl = this.gl,
      st = this.r.state;
    if (!this.list.length) return;
    st.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    st.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    st.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    while (this.list.length && budget > 0) {
      const q = this.list[0],
        { b } = q;
      if (!q.tex) {
        q.w = b.width;
        q.h = b.height;
        q.tex = gl.createTexture();
        st.bindTexture(gl.TEXTURE_2D, q.tex);
        for (const [k, v] of [
          [gl.TEXTURE_MIN_FILTER, q.o.mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR],
          [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
          [gl.TEXTURE_WRAP_S, gl[q.o.wrapS || 'CLAMP_TO_EDGE']],
          [gl.TEXTURE_WRAP_T, gl[q.o.wrapT || 'CLAMP_TO_EDGE']],
        ])
          gl.texParameteri(gl.TEXTURE_2D, k, v);
        const af = q.o.aniso > 1 && gl.getExtension('EXT_texture_filter_anisotropic');
        if (af)
          gl.texParameteri(
            gl.TEXTURE_2D,
            af.TEXTURE_MAX_ANISOTROPY_EXT,
            Math.min(q.o.aniso, gl.getParameter(af.MAX_TEXTURE_MAX_ANISOTROPY_EXT)),
          );
        gl.texStorage2D(gl.TEXTURE_2D, q.o.mips ? 1 + Math.floor(Math.log2(Math.max(q.w, q.h))) : 1, gl.RGBA8, q.w, q.h);
      }
      const n = Math.min(STRIP, q.h - q.y);
      st.bindTexture(gl.TEXTURE_2D, q.tex);
      st.pixelStorei(gl.UNPACK_SKIP_ROWS, q.y);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, q.y, q.w, n, gl.RGBA, gl.UNSIGNED_BYTE, b);
      st.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
      q.y += n;
      budget -= q.w * n * 4;
      if (q.y >= q.h) {
        this.list.shift();
        if (q.o.mips) gl.generateMipmap(gl.TEXTURE_2D);
        b.close && b.close();
        const t = new THREE.ExternalTexture(q.tex);
        t.image = { width: q.w, height: q.h };
        t.free = () => {
          t.dispose();
          gl.deleteTexture(q.tex);
        };
        q.done(t);
      }
    }
  }
}

export class Level {
  constructor(canvas, base = './') {
    this.base = base;
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x04122e, 1);
    this.renderer.autoClear = true;
    this.feeder = new Feeder(this.renderer);
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
    this.scene = new THREE.Scene();
    this.cx = SEAT.x;
    this.cy = 0;
    this.vh = VH;
    this.view = { x0: 0, y0: 0, w: 1, h: VH };
    this.moonS = null; // moonS = where a finger holds the moon (0..1 of the screen)
    this.arc = { on: true, p: 0.27, period: 90 };
    this.mw = { x: 0, y: 0, r: 100 };
    this.count = 0;
    this.wind = 1;
    this.mist = 1;
    this.flies = true;
    this.S = {
      uTime: { value: 0 },
      uMoon: { value: new THREE.Vector2() },
      uWind: { value: 1 },
      uIl: { value: 1 },
      uR: { value: 100 },
      uCam: { value: 0 },
      uHand: { value: 0 },
      uStroke: { value: blankStroke() },
      uCut: { value: -9999 },
      uTopC: { value: new THREE.Color(0.02, 0.12, 0.33) },
      uHazeC: { value: new THREE.Color(0.1, 0.38, 0.68) },
    };
    this.sprites = [];
    this.shadows = [];
    this.living = [];
    this.jumpers = [];
    this.glows = [];
    this.queue = [];
    this.busy = 0;
  }
  resize() {
    const w = this.canvas.clientWidth || innerWidth,
      h = this.canvas.clientHeight || innerHeight,
      dpr = Math.min(devicePixelRatio || 1, 2) * (this.res || 1);
    this.W = w;
    this.H = h;
    this.dpr = dpr;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.asp = w / h;
    this.maxVh = Math.max(2600, WW / this.asp);
    this.minVh = 420;
    this.vh = Math.min(this.vh, this.maxVh);
    this.clampCam();
  }
  // ---- camera: cx = middle of the view, cy = how far it is moved up from its resting height, vh = how much height it shows
  bottom(vh = this.vh) {
    return vh > VH ? Math.min(FLOOR, VH + (vh - VH) * 0.34) : VH;
  }
  clampCam() {
    const w = this.vh * this.asp;
    this.cx = w >= WW ? (L0 + R1) / 2 : clamp(this.cx, L0 + w / 2, R1 - w / 2);
    this.cy = clamp(this.cy, 0, Math.max(0, VH - this.vh + HIGHEST * smooth(7400, 8500, this.cx)));
  }
  setView() {
    const v = this.view,
      S = this.S;
    v.w = this.vh * this.asp;
    v.h = this.vh;
    v.x0 = this.cx - v.w / 2;
    v.y0 = this.bottom() - this.cy - v.h - (this.lift || 0);
    const c = this.cam;
    c.left = v.x0;
    c.right = v.x0 + v.w;
    c.top = -v.y0;
    c.bottom = -(v.y0 + v.h);
    c.updateProjectionMatrix();
    this.upx = (this.H * this.dpr) / this.vh; // device pixels per world unit
  }
  toWorld(px, py) {
    const v = this.view;
    return [v.x0 + (px / this.W) * v.w, v.y0 + (py / this.H) * v.h];
  }
  // zoom to show height vh, keeping the world point under the screen point (px, py) in place
  zoomTo(vh, px = this.W / 2, py = this.H / 2) {
    const [wx, wy] = this.toWorld(px, py);
    this.vh = clamp(vh, this.minVh, this.maxVh);
    const w = this.vh * this.asp;
    this.cx = wx - (px / this.W - 0.5) * w;
    this.cy = this.bottom() - this.vh - (wy - (py / this.H) * this.vh);
    this.clampCam();
    this.setView();
  }

  // brush marks and paper grain (hand.js), on or off; the texture is made the first time it is wanted
  setHand(on, now) {
    this.hand = on;
    if (on && !this.strokes) {
      this.strokes = strokeTexture();
      this.S.uStroke.value = this.strokes;
    }
    if (now) this.S.uHand.value = on ? 1 : 0;
  }
  brush(x, y, w, h, fine = 1) {
    return { uHand: this.S.uHand, uStroke: this.S.uStroke, uBox: { value: new THREE.Vector4(x, y, w, h) }, uFine: { value: fine } };
  }
  mesh(w, h, frag, uniforms, order, o = {}) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h, 1, o.segs || 1),
      premult(
        new THREE.ShaderMaterial({
          vertexShader: o.vert || plainVert,
          fragmentShader: frag,
          uniforms,
          ...(o.add ? { blending: THREE.AdditiveBlending } : {}),
        }),
      ),
    );
    m.renderOrder = order;
    m.frustumCulled = !o.vert;
    this.scene.add(m);
    return m;
  }
  async build(progress = () => {}) {
    const S = this.S,
      T = this.base + 'level/tiles/',
      K = this.base + 'treekit/baked/';
    this.resize();
    this.setView();
    const kit = ['moon'],
      ext = [
        'tuft',
        'sea',
        'stream',
        'bridges',
        'hut',
        'fencea',
        'fenceb',
        'cloud0',
        'cloud1',
        'cloud2',
        'cloud3',
        'sails',
        'wreck',
        'stack0',
        'stack1',
        'stack2',
        'tree-big',
        'tree-big-r',
        'tree-left',
        'tree-left-r',
        'tree-right',
        'tree-right-r',
      ],
      X = {};
    let done = 0,
      total = kit.length + ext.length + 25;
    const tick = () => progress(Math.min(1, ++done / total));
    const idx = await (await fetch(T + 'index.json')).json();
    await Promise.all([
      loadSheep().then(tick),
      ...kit.map(async (n) => {
        X[n] = await loadTex(K + n + '.webp');
        tick();
      }),
      ...ext.map(async (n) => {
        X[n] = await loadTex(T + n + '.webp');
        tick();
      }),
    ]);
    this.X = X;
    // sky, stars, moon
    this.sky = this.mesh(
      1,
      1,
      skyFrag,
      {
        uMoon: S.uMoon,
        uHor: { value: HORIZON },
        uTopY: { value: 0 },
        uR: { value: 100 },
        uMw: { value: 0 },
        uIl: S.uIl,
        uAsp: { value: 1 },
        uHand: S.uHand,
        uStroke: S.uStroke,
      },
      0,
    );
    this.sky.frustumCulled = false;
    this.sky.material.transparent = false;
    {
      const R = rnd(91),
        n = 520,
        g = new THREE.BufferGeometry(),
        p = new Float32Array(n * 3),
        s = new Float32Array(n * 3),
        c = new Float32Array(n * 3),
        tint = [
          [0.93, 0.95, 1],
          [0.78, 0.86, 1],
          [1, 0.93, 0.78],
          [1, 0.86, 0.7],
          [0.9, 0.92, 1],
        ];
      for (let i = 0; i < n; i++) {
        const big = i < 12;
        p.set([R(), Math.pow(R(), 0.9) * 0.98, 0], i * 3);
        s.set([big ? 2.8 + R() * 1.1 : 0.5 + R() * R() * 1.6, i * 3.7, big ? 0.95 : 0.35 + R() * 0.65], i * 3);
        c.set(tint[i % 5], i * 3);
      }
      g.setAttribute('position', new THREE.BufferAttribute(p, 3));
      g.setAttribute('aS', new THREE.BufferAttribute(s, 3));
      g.setAttribute('aCol', new THREE.BufferAttribute(c, 3));
      this.stars = new THREE.Points(
        g,
        premult(
          new THREE.ShaderMaterial({
            vertexShader: starVert,
            fragmentShader: starFrag,
            uniforms: { uTime: S.uTime, uPx: { value: this.dpr }, uCam: { value: 0 }, uHorS: { value: 0.6 } },
          }),
        ),
      );
      this.stars.frustumCulled = false;
      this.stars.renderOrder = 1;
      this.scene.add(this.stars);
    }
    this.moon = this.mesh(4.6, 4.6, tileFrag, { map: { value: X.moon } }, 2);
    // drifting clouds between the moon and the cloud banks
    const CR = rnd(17);
    this.cloudMesh = (i, order, k = 0.35) => {
      const t = X['cloud' + i],
        w = t.image.width / 1.55,
        h = t.image.height / 1.55;
      return this.mesh(
        w,
        h,
        farFrag,
        {
          map: { value: t },
          uA: { value: 0.92 },
          uMoon: S.uMoon,
          uIl: S.uIl,
          uR: S.uR,
          uK: { value: k },
          ...this.brush(i * 700, 0, w, h, 0.6),
        },
        order,
      );
    };
    this.clouds = Array.from({ length: 4 }, (_, i) => {
      const t = X['cloud' + (i % 4)],
        w = t.image.width / 1.55,
        h = t.image.height / 1.55,
        m = this.mesh(
          w,
          h,
          farFrag,
          {
            map: { value: t },
            uA: { value: 0.95 },
            uMoon: S.uMoon,
            uIl: S.uIl,
            uR: S.uR,
            uK: { value: 1 },
            ...this.brush(i * 700, 0, w, h, 0.6),
          },
          7.5,
        );
      return { m, u: (i + 0.58 + CR() * 0.3) / 4, y: 0.12 + CR() * 0.2, s: 0.0016 + CR() * 0.0014, w, h };
    });
    this.sails = this.mesh(
      MILL.h * 1.36,
      MILL.h * 1.36,
      farFrag,
      {
        map: { value: X.sails },
        uA: { value: 1 },
        uMoon: S.uMoon,
        uIl: S.uIl,
        uR: S.uR,
        uK: { value: 0.3 },
        ...this.brush(0, 0, MILL.h * 1.36, MILL.h * 1.36, 0.2),
      },
      21,
    );
    this.wash = this.mesh(1, 1, washFrag, { uMoon: S.uMoon, uIl: S.uIl, uW: { value: 900 }, uHigh: { value: 1 } }, 48);
    this.wash.frustumCulled = false;
    // the drawing's tiles
    this.layers = Object.entries(idx).map(([name, l]) => {
      const order = { high: 7, low: 8, mounts: 10, hillsb: 14, hillsa: 17, mid: 20, wood: 30, peak: 39, main: 40, front: 70 }[name],
        fine = { high: 0.7, low: 0.7, mounts: 0.45, hillsb: 0.4, hillsa: 0.45, mid: 0.4, wood: 0.7 }[name] || 1,
        silver = { high: 1, low: 1, mounts: 0.45, hillsb: 0.6, hillsa: 0.55, mid: 0.55 }[name],
        W = l.w;
      return {
        name,
        p: l.p,
        k: l.k,
        w: W,
        tiles: l.tiles.map((t) => {
          const air = name === 'high' || name === 'low',
            g = new THREE.PlaneGeometry(W, t.h, air ? 34 : 1, air ? Math.ceil(t.h / 48) : 1),
            m = 8,
            uv = g.attributes.uv;
          for (let i = 0; i < uv.count; i++)
            uv.setXY(i, lerp(m / (W + 2 * m), 1 - m / (W + 2 * m), uv.getX(i)), lerp(m / (t.h + 2 * m), 1 - m / (t.h + 2 * m), uv.getY(i)));
          const q = new THREE.Mesh(
            g,
            premult(
              new THREE.ShaderMaterial({
                vertexShader: air ? airVert : name === 'main' || name === 'front' || name === 'peak' ? plainVert : tileVert,
                fragmentShader: silver ? farFrag : paintFrag,
                uniforms: {
                  map: { value: null },
                  uCut: S.uCut,
                  uTileH: { value: t.h + 16 },
                  uTime: S.uTime,
                  uAir: {
                    value: new THREE.Vector4(
                      t.x + W / 2,
                      name === 'high' ? 11 : -17,
                      name === 'high' ? 0 : 2.1,
                      matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1,
                    ),
                  },
                  uA: { value: 1 },
                  uMoon: S.uMoon,
                  uIl: S.uIl,
                  uR: S.uR,
                  uK: { value: silver || 0 },
                  ...this.brush(t.x - m, -(t.y + t.h) - m, W + 2 * m, t.h + 2 * m, fine),
                },
              }),
            ),
          );
          q.renderOrder = order;
          q.visible = false;
          q.position.y = -(t.y + t.h / 2);
          this.scene.add(q);
          return { ...t, m: q, url: T + name + '-' + t.i + '-', tex: [], state: [0, 0, 0], seen: 0, name };
        }),
      };
    });
    // water, light beams
    const over = (frag, x, y, w, h, u, o) => {
      const m = this.mesh(w, h, frag, { uTime: S.uTime, uMoon: S.uMoon, uCam: S.uCam, ...u }, o);
      m.position.set(x, -y, 0);
      return m;
    };
    over(seaFrag, CX + DW / 2, 600, DW, 1200, { uMask: { value: X.sea } }, 41);
    {
      const t = new THREE.DataTexture(new Uint8Array([255, 255, 0, 255]), 1, 1);
      t.needsUpdate = true;
      over(seaFrag, (L0 + CX) / 2, 600, CX - L0, 1200, { uMask: { value: t } }, 41);
    }
    over(streamFrag, 4.5 * DW, 600, DW, 1200, { uMask: { value: X.stream } }, 41);
    over(lampFrag, LIGHT.x, LIGHT.y - LIGHT.h * 0.8, 1700, 700, { uSize: { value: new THREE.Vector2(1700, 700) } }, 41);
    for (const [x, k] of [
      [4190, 0.32],
      [5850, 0.12],
      [7577, 0.32],
    ])
      over(beamFrag, x, VH / 2, 1600, VH, { uAt: { value: new THREE.Vector2(x, 0) }, uK: { value: k } }, 42);
    this.mists = [
      [12, 590, 120, 0.3],
      [25, 610, 210, 0.5],
      [45, 742, 250, 0.2],
    ].map(([o, y, h, d]) => {
      const m = this.mesh(1, h, mistFrag, { uTime: S.uTime, uDen: { value: d } }, o);
      m.frustumCulled = false;
      m.userData = { y, d };
      return m;
    });
    this.veils = [
      [15, 940, 190, -14, 1.15],
      [11.5, 760, 200, -44, 0.7],
    ].map(([o, w, h, dy, d]) => {
      const m = this.mesh(w, h, veilFrag, { uTime: S.uTime, uDen: { value: d } }, o);
      m.userData = { d, dy };
      return m;
    });
    this.dress();
    this.need = total;
    for (const L of this.layers) for (const t of L.tiles) this.want(t, 2, L.name === 'peak' ? 4 : 3);
    this.tiles(true);
    await new Promise((res) => {
      const w = () => {
        tick();
        this.feeder.feed(6e7);
        if (this.queue.every((q) => q.pri > 1) && !this.active(1)) res();
        else setTimeout(w, 40);
      };
      w();
    });
    this.warm();
    progress(1);
  }
  // behind the loading screen: draw every single thing once, so that no shader has to be built and no picture sent while playing
  warm() {
    const R = this.renderer,
      was = [];
    this.frame(0, 0);
    this.scene.traverse((o) => {
      if (!o.isMesh && !o.isPoints) return;
      was.push([o, o.visible, o.frustumCulled]);
      o.visible = true;
      o.frustumCulled = false;
    });
    const groups = [];
    this.scene.traverse((o) => {
      if (!o.isMesh && !o.isPoints && !o.visible) {
        groups.push(o);
        o.visible = true;
      }
    });
    for (const l of [...this.living, ...this.jumpers, this.keeper, this.miller, this.climb.l, this.climb.host]) l.q.draw(R, null);
    R.setViewport(0, 0, 4, 4);
    R.render(this.scene, this.cam);
    R.setViewport(0, 0, this.W, this.H);
    for (const [o, v, f] of was) {
      o.visible = v;
      o.frustumCulled = f;
    }
    for (const g of groups) g.visible = false;
  }
  // ---- everything that stands on the ground
  spr(tex, x, y, w, h, order, o = {}) {
    const g = {
        map: { value: tex },
        uMapR: { value: o.r || null },
        uDual: { value: o.r ? 1 : 0 },
        uSide: { value: 0 },
        uA: { value: 1 },
        uTime: this.S.uTime,
        uWind: this.S.uWind,
        uSway: { value: o.sway || 0 },
        uPh: { value: x * 0.01 },
        ...this.brush(x, -y, w, h, o.fine ?? 0.55),
      },
      m = this.mesh(w, h, sprFrag, g, order, { vert: vertSway, segs: 8 });
    m.position.set(x, -y, 0);
    if (o.flip) {
      m.scale.x = -1;
      m.material.side = THREE.DoubleSide;
    }
    const s = { m, x, y, w, h, flip: o.flip };
    this.sprites.push(s);
    return s;
  }
  place(name, X, Y, s, flip, sway = 0) {
    let [[bx, by, w, h], cx, base] = KIT[name];
    const T = this.X;
    if (T['tree-' + name]) {
      name = 'tree-' + name;
      bx -= 16;
      by -= 16;
      w += 32;
      h += 32;
    }
    const dual = T[name + '-r'],
      ox = (bx + w / 2 - cx) * s * (flip ? -1 : 1),
      oy = (by + h / 2 - base) * s;
    const a = flip && dual ? dual : T[name],
      b = dual ? (flip ? T[name] : dual) : null;
    return this.spr(a, X + ox, Y + oy, w * s, h * s, 50 + Y / 100, { r: b, flip, sway });
  }
  shadow(x, y, rx, ry, a) {
    const m = this.mesh(
      1,
      1,
      shadeFrag,
      { uE: { value: new THREE.Vector4() }, uTop: { value: new THREE.Vector4() }, uA: { value: a }, uDap: { value: 0 } },
      49,
    );
    this.shadows.push({ m, x, y, rx, ry, a });
    return this.shadows[this.shadows.length - 1];
  }
  dress() {
    const X = this.X,
      S = this.S,
      scene = this.scene,
      tree = (n, x, dy, s, flip) => {
        const y = crest(x) + dy;
        this.place(n, x, y, s, flip, { big: 5, left: 4, right: 4 }[n] * s);
        this.shadow(
          x,
          y + { big: 16, left: 9, right: 10 }[n] * s,
          { big: 290, left: 150, right: 160 }[n] * s,
          { big: 40, left: 23, right: 24 }[n] * s,
          0.62,
        ).m.material.uniforms.uDap.value = 1;
        for (const [d, k] of [
          [-0.42, 0.62],
          [0.46, 0.54],
        ])
          this.place('tuft', x + d * { big: 190, left: 72, right: 84 }[n] * s, y + 7, k * (0.55 + 0.45 * s), d > 0, 2.2);
        return [x, y];
      };
    const tuft = (n, x, y, s, flip) => this.place(n, x, y, s, flip, 2.4);
    tree('left', -1300, 20, 1, true);
    tree('left', -1505, 34, 0.6, false);
    tuft('tuft', -1240, 650, 0.8);
    const lt = tree('left', 70, 22, 1.08, false);
    tree('big', 800, 22, 1.14, false);
    const rt = tree('right', 1310, 30, 1.05, false);
    tuft('tuft', 905, 610, 0.9);
    tuft('tuft', 1370, 650, 0.8, true);
    tuft('tuft', 18, 652, 0.8, true);
    tree('left', 2240, 30, 0.62, true);
    tree('big', 2640, 28, 0.6, true);
    tree('right', 2935, 34, 0.66, true);
    tuft('tuft', 2700, 660, 0.7);
    // the near half of the fence stands in front of the jumping sheep
    for (const [n, o] of [
      ['fencea', 50 + FENCE.at / 100 + 0.05],
      ['fenceb', 58.3],
    ]) {
      const [x, y, w, h] = FENCE_BOX[n];
      this.spr(X[n], x + w / 2, y + h / 2, w, h, o);
    }
    this.gate = new Gate(scene, S, 58.1);
    if (this.gateOpen) {
      this.gate.want = true;
      this.gate.a.value = 1.36;
    }
    this.pathY = (
      (P) => (x) =>
        yAt(P, x)
    )(curve(PATHS[0].map((p) => [p[0], p[1]]).slice(7, 22), 8));
    {
      const c = document.createElement('canvas');
      c.width = 96;
      c.height = 150;
      const q = c.getContext('2d');
      q.lineWidth = 6;
      q.strokeStyle = '#20284a';
      q.beginPath();
      q.arc(48, 34, 20, Math.PI, 0);
      q.stroke();
      q.fillStyle = '#2a335c';
      q.beginPath();
      q.moveTo(20, 58);
      q.quadraticCurveTo(48, 22, 76, 58);
      q.fill();
      const g = q.createRadialGradient(48, 92, 4, 48, 92, 38);
      g.addColorStop(0, '#fffbe0');
      g.addColorStop(0.5, '#ffd766');
      g.addColorStop(1, '#f0993a');
      q.fillStyle = g;
      q.beginPath();
      q.roundRect(25, 58, 46, 68, 8);
      q.fill();
      q.strokeStyle = '#2a335c';
      q.lineWidth = 5;
      for (const x of [25, 48, 71]) {
        q.beginPath();
        q.moveTo(x, 58);
        q.lineTo(x, 126);
        q.stroke();
      }
      q.fillStyle = '#20284a';
      q.beginPath();
      q.roundRect(17, 122, 62, 14, 5);
      q.fill();
      const t = new THREE.CanvasTexture(c);
      t.premultiplyAlpha = true;
      t.generateMipmaps = false;
      t.minFilter = THREE.LinearFilter;
      const lx = -2199,
        ly = 844 - 186 * 1.14 - 21;
      this.spr(t, lx, ly, 32, 50, 58.35, { fine: 0.15 });
      for (const [w, h, y, a] of [
        [230, 230, ly + 6, 0.5],
        [520, 120, 838, 0.3],
      ]) {
        const m = this.mesh(w, h, glowFrag, { uA: { value: a }, uC: { value: new THREE.Vector3(1, 0.7, 0.26) } }, y > 800 ? 57.2 : 58.4, {
          add: true,
        });
        m.position.set(lx, -y, 0);
        this.glows.push({ g: m, a, ph: 2 });
      }
    }
    if (this.asp < 1) this.clouds[1].u = 0.93; // on a phone the one cloud starts clear of the moon
    this.pond = new Pond(
      scene,
      S,
      { x: POND.x, y: POND.y, rx: POND.rx, ry: POND.ry, depth: 0, order: 58 },
      Math.min(2, (this.H * this.dpr) / VH),
      3,
      this.firstKoi,
    );
    // sheep: on the cliff, at the pond, around the oak, on the knoll, in the wood, by the stream
    const px = Math.min(2, ((this.H * this.dpr) / VH) * 1.1),
      calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.herd = [
      [-3560, 690, 112, 27, -1, 3],
      [-420, 806, 150, 11, -1, 8],
      [440, 800, 196, 1, 1, 1],
      [600, 612, 118, 8, 0, 8],
      [rt[0] + 50, rt[1] - 326, 108, 3, -1, 3, 1],
      [2090, 716, 138, 13, 1, 3],
      [4150, 828, 122, 17, 1, 8],
      [5610, 806, 128, 23, 1, 3],
      [7912, 838, 116, 19, -1, 1],
    ];
    for (const [x, y, size, seed, face, look, up] of this.herd)
      this.living.push(this.sheep({ x, y, size, seed, face, look, up, leap: up ? 0.2 : 0.3, px, calm }));
    for (let i = 0; i < 3; i++)
      this.jumpers.push({
        ...this.sheep({
          x: SEAT.x,
          y: SEAT.y,
          size: 132,
          seed: 21 + i,
          face: 1,
          look: [1, 3, 8][i],
          px: px * 1.3,
          calm: true,
          nap: false,
          leap: 0.3,
        }),
        t0: i * 3.4 + 0.6,
      });
    // lantern plants and their warm pools of light
    const F = [
        [-3300, 720, 10],
        [-2900, 700, 10],
        [-1620, 700, 10],
        [-1010, 716, 9],
        [-160, 724, 11],
        [330, 660, 10],
        [1130, 690, 11],
        [1560, 720, 10],
        [1880, 712, 10],
        [2540, 712, 10],
        [2830, 700, 11],
        [3240, 752, 11],
        [3900, 740, 10],
        [4500, 742, 9],
        [4960, 800, 11],
        [5330, 742, 9],
        [6490, 756, 10],
        [6690, 800, 11],
        [7272, 772, 10],
        [7972, 792, 11],
      ],
      R = rnd(5);
    for (const [x, y, r] of F) {
      const h = r * 5.4,
        c = document.createElement('canvas'),
        k = 2;
      c.width = r * 5 * k;
      c.height = (h + r * 2.4) * k;
      const q = c.getContext('2d');
      q.scale(k, k);
      const mx = r * 2.5,
        my = r * 1.2;
      q.strokeStyle = '#2f8a7a';
      q.lineWidth = 2.2;
      q.beginPath();
      q.moveTo(mx, my);
      q.quadraticCurveTo(mx - 5, my + h * 0.5, mx, my + h);
      q.stroke();
      q.fillStyle = '#3a9a86';
      q.beginPath();
      q.ellipse(mx + 7, my + h * 0.72, 8, 3, -0.5, 0, 7);
      q.ellipse(mx - 7, my + h * 0.84, 8, 3, 0.5, 0, 7);
      q.fill();
      q.fillStyle = '#ffd84a';
      q.beginPath();
      q.arc(mx, my, r * 1.05, 0, 7);
      q.fill();
      q.fillStyle = '#fff0a0';
      q.beginPath();
      q.arc(mx - r * 0.2, my - r * 0.2, r * 0.5, 0, 7);
      q.fill();
      const t = new THREE.CanvasTexture(c);
      t.premultiplyAlpha = true;
      t.generateMipmaps = false;
      t.minFilter = THREE.LinearFilter;
      this.spr(t, x, y - h / 2 + r * 0, r * 5, h + r * 2.4, 50 + y / 100, { sway: 1.5, fine: 0.15 });
      const ty = y - h;
      for (const [w, hh, yy, a] of [
        [r * 9, r * 9, ty, 0.6],
        [r * 30, r * 9, y, 0.24],
      ]) {
        const g = this.mesh(w, hh, glowFrag, { uA: { value: a }, uC: { value: new THREE.Vector3(1, 0.72, 0.22) } }, 50 + y / 100 + 0.01, {
          add: true,
        });
        g.position.set(x, -yy, 0);
        this.glows.push({ g, a, ph: R() * 6 });
      }
    }
    // things that live and move
    this.waves = new Waves(scene, S);
    this.paper = this.mesh(1, 1, paperFrag, { uHand: S.uHand, uStroke: S.uStroke, uDpr: { value: 1 } }, 90);
    this.paper.frustumCulled = false;
    this.grass = new Meadowgrass(scene, S);
    this.birds = new Birds(scene, S, 4);

    {
      const t = new THREE.CanvasTexture(boatCanvas(5));
      t.premultiplyAlpha = true;
      t.generateMipmaps = false;
      t.minFilter = THREE.LinearFilter;
      this.boatRefl = this.mesh(BOAT.w, 70, boatRefl, { map: { value: t }, uTime: S.uTime }, 42.4);
      this.boat = this.mesh(BOAT.w, BOAT.h, tileFrag, { map: { value: t } }, 42.5);
      const g = (this.boatGlow = this.mesh(
        90,
        90,
        glowFrag,
        { uA: { value: 0.55 }, uC: { value: new THREE.Vector3(1, 0.72, 0.3) } },
        42.6,
        { add: true },
      ));
      this.glows.push({ g, a: 0.55, ph: 1 });
    }
    {
      const n = 7,
        g = new THREE.BufferGeometry();
      this.moth = Array.from({ length: n }, () => ({ a: R() * 6.28, s: 0.7 + R() * 0.9, r: 22 + R() * 40, k: R() * 6.28 }));
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      g.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(n).fill(0.5), 1));
      this.mothPts = new THREE.Points(
        g,
        premult(new THREE.ShaderMaterial({ vertexShader: flyVert, fragmentShader: flyFrag, uniforms: { uPx: { value: 1 } } })),
      );
      this.mothPts.frustumCulled = false;
      this.mothPts.renderOrder = 58.45;
      scene.add(this.mothPts);
    }
    // fireflies: a swarm that lives wherever you look (never over the sea)
    {
      const n = 30,
        g = new THREE.BufferGeometry();
      this.fly = Array.from({ length: n }, () => ({ u: R(), y: 590 + R() * 290, ph: R() * 6.28, s: 0.3 + R() * 0.5 }));
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      g.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(n), 1));
      this.flyPts = new THREE.Points(
        g,
        premult(new THREE.ShaderMaterial({ vertexShader: flyVert, fragmentShader: flyFrag, uniforms: { uPx: { value: 1 } } })),
      );
      this.flyPts.frustumCulled = false;
      this.flyPts.renderOrder = 64;
      scene.add(this.flyPts);
    }
    this.kraken = new Kraken(scene, S, X, this.krakenAt);
    this.fall = new Fall(scene, S);
    this.cave = new Hollow(this.renderer, this.feeder, S, this.base);
    for (const [n, C] of [
      ['mill', Mill],
      ['light', Lighthouse],
    ]) {
      const room = (this[n] = new C(this.renderer, this.feeder, S, this.base, X));
      room.onOut = () => {
        this.reopen = 0;
        const w = n === 'mill' ? this.miller : this.keeper;
        w.k = 9.6;
        w.guest = 0;
        this.onRoom && this.onRoom('out', n);
      };
      room.onUp = (u) => this.onUp && this.onUp(u);
    }
    this.deep = new Deep(this.renderer, this.feeder, S, this.base);
    this.deep.onOut = () => {
      this.reopen = 0;
      this.back = 0;
      this.onRoom && this.onRoom('out', 'deep');
    };
    this.air = new Air(this.renderer, this.feeder, S, this.base, X);
    this.air.onOut = () => {
      this.reopen = 0;
      this.onRoom && this.onRoom('out', 'air');
    };
    this.air.onCount = () => {
      this.count++;
    };
    this.climb = new Climb(this);
    this.guide = this.living.find((l) => l.s.x === WALK.x && l.s.y === WALK.y);
    this.back = -1;
    this.ring = this.mesh(92, 27, ringFrag, { uTime: S.uTime, uA: { value: 0 } }, 56.95);
    this.ring.position.set(woodPath(WALK.ring), -WALK.ring, 0);
    this.reopen = -1;
    this.fall.ready = () => {
      this.cave.load(this.cavePx());
      return this.cave.state === 2;
    };
    this.fall.onOpen = () => this.onCave && this.onCave('open');
    this.fall.onIn = () => {
      this.cave.enter();
      this.onCave && this.onCave('in');
    };
    this.cave.onOut = () => {
      this.fall.come();
      this.onCave && this.onCave('out');
    };
    this.deer = new Deer(scene, 57.0, 88);
    this.deerShade = this.shadow(6012, 703, 58, 8, 0.6);
    this.keeper = new Keeper(scene, S, 5, this.keeperAt);
    this.miller = new Keeper(scene, S, 9, this.millerAt, MILLER());
    this.ex = new Extras(scene, S, 8360 + 3516, Math.min(2, (this.H * this.dpr) / VH), 7, {
      x0: -3516,
      tree: { x: lt[0] - 6, y: -(lt[1] - 306), order: 57, depth: 0 },
      frontOrder: 65,
      skyOrder: 3,
      firstShoot: this.firstShoot,
    });
    this.ex.set({ pond: false, life: true });
  }
  sheep(s) {
    const q = new LivingSheep({
        size: s.size,
        px: s.px,
        seed: s.seed,
        face: s.face,
        leap: s.leap,
        ...(LOOKS[s.look] || {}),
        calm: s.calm,
        nap: s.nap,
      }),
      order = 50 + (s.up ? 6.7 : s.y / 100) + 0.02,
      m = this.spr(q.rt.texture, s.x, s.y - q.h / 2 + q.foot, q.w, q.h, order, { fine: 0 }).m,
      sh = s.up ? null : this.shadow(s.x, s.y - 1, s.size * 0.44, s.size * 0.07, 0.55);
    return { q, m, s, sh };
  }
  tap(x, y) {
    if (this.kraken.tap(x, y) || this.house('light', this.keeper, x, y) || this.fall.tap(x, y)) return true;
    if (this.deer.tap(x, y)) return true;
    if (this.gate.hit(x, y)) {
      this.gate.toggle();
      return true;
    }
    for (const l of this.living) {
      const s = l.s;
      if (Math.hypot((x - s.x) / 0.55, (y - (s.y - s.size * 0.47)) / 0.5) < s.size) {
        l.q.hop();
        return true;
      }
    }
    return this.climb.tap(x, y) || this.pathTap(x, y) || this.house('mill', this.miller, x, y);
  }
  // the bluebell path: the first tap moves closer, the next one leads the sheep into the deep wood
  pathTap(x, y) {
    if (y < 560 || y > 800 || Math.abs(x - woodPath(Math.max(612, y))) > 26 + Math.max(0, y - 612) * 0.32) return false;
    if (!(this.onLook && this.onLook('deep'))) this.goDeep();
    else this.deep.load();
    return true;
  }
  goDeep() {
    if (this.busyIn || this.room || this.back >= 0) return;
    const room = this.deep;
    room.load();
    room.wake();
    this.back = -1;
    this.guide.q.nap = -1;
    this.going = { name: 'deep', deep: true, room, t: 0 };
    this.onRoom && this.onRoom('open', 'deep');
  }
  // from the tip of the mountain up into the clouds
  airPx() {
    return Math.min(3, ((this.H * this.dpr) / (this.asp < 1 ? 1080 : 900)) * 1.15);
  }
  goUp() {
    if (this.busyIn || this.room) return;
    const room = this.air;
    room.load(this.airPx());
    this.climb.walking = this.climb.follow = false;
    this.going = { name: 'air', air: true, room, t: 0 };
    this.onRoom && this.onRoom('open', 'air');
  }
  // the sheep on the path: u = 0 at home .. 1 at the end, where the wood swallows it. Even steps look smaller and smaller
  guideWalk(l, t, dt, moon) {
    const g = this.going && this.going.deep ? this.going : null,
      { q, m, s, sh } = l,
      u = g ? clamp(g.t / WALK.time) : 1 - smooth(-0.2, 2.6, this.back),
      z = 1 + 13 * Math.pow(u, 1.5),
      y = 606 + (s.y - 606) / z,
      x = lerp(s.x, woodPath(Math.max(612, y)), smooth(0, 0.22, u)),
      stop = g && g.wait,
      step = t * 11,
      k = stop ? 0 : Math.min(1, u * 14);
    q.hopT = -1;
    q.update(t, dt);
    q.turn = (q.turn || 0) + ((g ? 1 : 0) - (q.turn || 0)) * Math.min(1, dt * 7);
    q.back = q.turn > 0.02;
    if (q.back) q.p.yaw = q.turn * Math.PI * 0.93;
    q.p.stride = k;
    q.p.step = step;
    q.draw(this.renderer, moon(y));
    q.p.stride = 0;
    const lift = (Math.abs(Math.sin(step / 2)) * 7 * k) / z;
    m.scale.setScalar(1 / z);
    m.position.set(x, -(y - lift - (q.h / 2 - q.foot) / z), 0);
    m.rotation.z = 0;
    m.renderOrder = 50 + y / 100 + 0.02;
    m.material.uniforms.uA.value = smooth(1, 0.8, u);
    sh.m.visible = true;
    sh.jump = true;
    return { x, y, z };
  }
  guideHome() {
    const { m, s, sh, q } = this.guide;
    this.back = -1;
    q.back = false;
    q.turn = 0;
    m.scale.setScalar(1);
    m.position.x = s.x;
    m.renderOrder = 50 + s.y / 100 + 0.02;
    m.material.uniforms.uA.value = 1;
    sh.jump = false;
  }
  // the first tap on a building only moves closer (onLook says so), the next one calls whoever works there
  house(name, who, x, y) {
    if (!who.hit(x, y)) return false;
    if (who.k < 0 && this.onLook && this.onLook(name)) {
      if (this[name].state === 0) this[name].load(this.roomPx());
      return true;
    }
    if (who.k > 0.7 && this.goIn(name)) return true;
    return who.tap(x, y);
  }
  // ---- the inside of the two buildings: the view goes up to the open door, it gets dark, and the room opens
  get room() {
    return [this.cave, this.mill, this.light, this.deep, this.air].find((r) => r && r.on);
  }
  get busyIn() {
    return this.fall.k >= 0 || !!this.going;
  }
  goIn(name) {
    const room = this[name];
    if (this.going || this.busyIn) return false;
    if (room.state === 0) room.load(this.roomPx());
    this.going = { name, room, t: 0, who: name === 'mill' ? this.miller : this.keeper };
    this.onRoom && this.onRoom('open', name);
    return true;
  }
  roomPx() {
    return Math.min(3, (this.H * this.dpr) / (this.asp < 1 ? 930 : 600));
  }
  // dark = how far the view has closed: 0 open .. 1 black
  threshold(dt) {
    const g = this.going;
    if (this.back >= 0) {
      this.back += dt * (CALM ? 3 : 1);
      if (this.back > 2.7) this.guideHome();
    }
    if (this.deep.state === 2 && Math.abs(this.cx - WALK.x) > 2600) this.deep.free();
    if (g && g.deep) {
      // as long as the deep wood isn't there yet, the sheep waits on the path
      g.wait = g.room.state !== 2 && g.t >= WALK.time * 0.55;
      if (!g.wait) g.t += dt * (CALM ? 3 : 1);
      g.dark = smooth(WALK.time * 0.62, WALK.time, g.t);
      if (g.room.state === 0) {
        this.going = null;
        this.back = 2.6 - 2.6 * clamp(g.t / WALK.time);
        this.onRoom && this.onRoom('no', 'deep');
      } else if (g.dark >= 1) {
        this.going = null;
        g.room.enter();
        this.onRoom && this.onRoom('in', 'deep');
        return true;
      }
    } else if (g && g.air) {
      g.t += dt;
      g.dark = smooth(1.1, 2.3, g.t);
      if (g.room.state === 0) {
        this.going = null;
        this.reopen = 0;
        this.onRoom && this.onRoom('no', 'air');
      } else if (g.dark >= 1 && g.room.state === 2) {
        this.going = null;
        g.room.enter();
        this.onRoom && this.onRoom('in', 'air');
        return true;
      }
    } else if (g) {
      g.t += dt;
      g.who.k = clamp(g.who.k, 1.3, 5);
      g.who.guest = g.t;
      g.dark = smooth(0.75, 1.35, g.t);
      if (g.room.state === 0) {
        this.going = null;
        g.who.guest = 0;
        this.onRoom && this.onRoom('no', g.name);
        this.reopen = 0;
      } else if (g.dark >= 1 && g.room.state === 2) {
        this.going = null;
        g.room.enter();
        this.onRoom && this.onRoom('in', g.name);
        return true;
      }
    } else
      for (const [r, x, p] of [
        [this.light, LIGHT.x, 1],
        [this.mill, MILL.x, PAR.mid],
      ]) {
        const far = Math.abs(this.cx - x);
        if (r.state === 2 && far > 2600) r.free();
      }
    if (!g && this.air) {
      if (this.air.state === 2 && (this.view.y0 > -700 || this.cx < 7600)) {
        if (!this.climb.walking) this.air.free();
      } else if (this.air.state === 0 && this.view.y0 < -1500) this.air.load(this.airPx());
    }
    if (this.reopen >= 0) {
      this.reopen += dt;
      if (this.reopen > 0.7) this.reopen = -1;
    }
    return false;
  }
  shut() {
    return this.going ? this.going.dark || 0 : this.reopen >= 0 ? 1 - smooth(0, 0.65, this.reopen) : 0;
  }

  cavePx() {
    const [, h] = this.cave.size(this.asp);
    return Math.min(3, (this.H * this.dpr) / h);
  }
  // ---- tiles: three sizes of each; the smallest is always there, sharper ones come and go with the view
  want(t, lod, pri) {
    if (t.state[lod]) {
      const q = this.queue.find((q) => q.t === t && q.lod === lod);
      if (q) q.pri = Math.min(q.pri, pri);
      return;
    }
    t.state[lod] = 1;
    this.queue.push({ t, lod, pri });
    this.pump();
  }
  active(pri) {
    return (this.run || []).some((q) => q.pri <= pri);
  }
  pump() {
    this.run = this.run || [];
    while (this.run.length < 5 && this.queue.length) {
      let b = 0;
      this.queue.forEach((q, i) => {
        if (q.pri < this.queue[b].pri) b = i;
      });
      const q = this.queue.splice(b, 1)[0];
      this.run.push(q);
      const end = () => {
        this.run.splice(this.run.indexOf(q), 1);
        this.pump();
      };
      this.feeder.load(
        q.t.url + q.lod + '.webp',
        (x) => {
          q.t.tex[q.lod] = x;
          q.t.state[q.lod] = 2;
          end();
        },
        () => {
          q.t.state[q.lod] = 0;
          end();
        },
      );
    }
  }
  tiles(first) {
    {
      const v = this.view;
      let c = 0;
      for (let i = 0; i <= 24; i++) c = Math.max(c, crest(v.x0 + (v.w * i) / 24));
      this.S.uCut.value = v.x0 > -3300 ? -(c + 40) : -9999;
    }
    const v = this.view,
      now = performance.now();
    let miss = 0;
    for (const L of this.layers) {
      const sh = this.cx * (1 - L.p);
      let lod = 0;
      while (lod < 2 && L.k / 2 ** (lod + 1) >= this.upx * 0.78) lod++;
      for (const t of L.tiles) {
        const a = t.x + sh,
          b = a + L.w,
          seen = b > v.x0 && a < v.x0 + v.w && t.y < v.y0 + v.h && t.y + t.h > v.y0,
          near = b > v.x0 - 420 && a < v.x0 + v.w + 420 && (L.name !== 'peak' || (t.y < v.y0 + v.h + 420 && t.y + t.h > v.y0 - 420));
        t.m.position.x = a + L.w / 2;
        if (seen) this.want(t, lod, 1);
        else if (near) this.want(t, lod, 2);
        if (near) t.seen = now;
        let u = t.state[lod] === 2 ? lod : [0, 1, 2].find((i) => t.state[i] === 2);
        if (u == null) {
          if (seen) miss++;
          t.m.visible = false;
          continue;
        }
        t.m.visible = seen || (near && u === lod);
        t.m.material.uniforms.map.value = t.tex[u];
        for (let i = 0; i < 2; i++)
          if (i !== u && t.state[i] === 2 && (now - t.seen > 1500 || (u !== i && t.state[lod] === 2 && i !== lod))) {
            t.tex[i].free();
            t.tex[i] = null;
            t.state[i] = 0;
          }
        if (!near && u !== 2 && t.state[2] === 2 && now - t.seen > 1500) {
          t.m.material.uniforms.map.value = t.tex[2];
          t.tex[u].free();
          t.tex[u] = null;
          t.state[u] = 0;
        }
      }
    }
    return miss;
  }
  // the dark that closes over the view on the way into the cave, and opens again outside
  veil(v) {
    const w = Math.max(this.shut(), this.fall.k >= 0 ? this.fall.dark : this.fall.back >= 0 ? 1 - smooth(0, 0.6, this.fall.back) : 0);
    if (!this.dusk) {
      this.dusk = this.mesh(
        1,
        1,
        'uniform float uA; uniform vec3 uC; void main(){ gl_FragColor = vec4(uC * uA, uA); }',
        { uA: { value: 0 }, uC: { value: new THREE.Vector3() } },
        95,
      );
      this.dusk.frustumCulled = false;
    }
    this.dusk.visible = w > 0;
    {
      const g = this.going;
      if (g) this.misty = g.deep ? HAZE : g.air ? CLOUD : null;
      if (this.fall.k >= 0) this.misty = null;
      this.dusk.material.uniforms.uC.value.set(...(this.misty || [0.015, 0.05, 0.13]));
    }
    this.dusk.material.uniforms.uA.value = w;
    this.dusk.position.set(v.x0 + v.w / 2, -(v.y0 + v.h / 2), 0);
    this.dusk.scale.set(v.w, v.h, 1);
  }
  get mb() {
    let b = 0;
    for (const L of this.layers || [])
      for (const t of L.tiles)
        t.tex.forEach((x) => {
          if (x) b += x.image.width * x.image.height * 4;
        });
    return b / 1048576;
  }

  frame(t, dt) {
    if (this.light && this.threshold(dt)) {
      this.feeder.feed(BUDGET);
    }
    {
      const room = this.room;
      if (room) {
        this.feeder.feed(BUDGET);
        room.frame(t, dt, this.asp, this.W, this.H, this.dpr);
        if (room.on) return;
      }
    }
    const S = this.S,
      v = this.view;
    this.clampCam();
    this.setView();
    S.uTime.value = t;
    {
      const h = S.uHand,
        to = this.hand ? 1 : 0;
      h.value = Math.abs(to - h.value) < 0.01 ? to : h.value + (to - h.value) * Math.min(1, dt * 5);
      const p = this.paper;
      p.visible = h.value > 0.01;
      if (p.visible) {
        p.position.set(v.x0 + v.w / 2, -(v.y0 + v.h / 2), 0);
        p.scale.set(v.w, v.h, 1);
        p.material.uniforms.uDpr.value = this.dpr;
      }
    }
    S.uWind.value = this.wind;
    const inView = (x, r) => x + r > v.x0 && x - r < v.x0 + v.w;
    // the moon rides its arch across the screen, always behind everything; it shrinks a little as you zoom out
    const A = this.arc,
      hor = clamp((HORIZON - 40 - v.y0) / v.h, 0.3, 1.2),
      Rp = Math.min(0.125 * this.H, 0.2 * this.W) * Math.pow(VH / this.vh, 0.3),
      rs = Rp / this.H;
    if (this.moonS) {
      this.ms = { ...this.moonS };
    } else {
      if (A.on) A.p = (A.p + dt / A.period) % 1;
      const p = A.p,
        tx = lerp(-0.04, 1.04, p),
        ty = lerp(hor + rs * 1.2, Math.max(rs + 0.045, 0.13), Math.pow(Math.sin(Math.PI * p), 0.62));
      if (!this.ms || !dt || Math.abs(this.ms.x - tx) > 0.9) this.ms = { x: tx, y: ty };
      const k = Math.min(1, dt * 1.6);
      this.ms.x += (tx - this.ms.x) * (this.settled ? 1 : k);
      this.ms.y += (ty - this.ms.y) * (this.settled ? 1 : k);
      if (Math.hypot(this.ms.x - tx, this.ms.y - ty) < 0.002) this.settled = true;
    }
    const mx = v.x0 + this.ms.x * v.w,
      my = v.y0 + this.ms.y * v.h,
      mr = rs * v.h;
    this.mw = { x: mx, y: my, r: mr };
    S.uMoon.value.set(mx, -my);
    S.uR.value = mr;
    this.moon.position.set(mx, -my, 0);
    this.moon.scale.setScalar(mr);
    const sk = this.sky;
    sk.position.set(v.x0 + v.w / 2, -(v.y0 + v.h / 2), 0);
    sk.scale.set(v.w, v.h, 1);
    const U = sk.material.uniforms;
    U.uTopY.value = Math.min(v.y0, 200);
    U.uR.value = mr;
    U.uMw.value = smooth(1100, 2400, this.vh);
    U.uAsp.value = this.asp;
    const su = this.stars.material.uniforms;
    su.uCam.value = this.cx * 0.00002;
    su.uHorS.value = clamp((HORIZON - v.y0) / v.h, 0.2, 1.4);
    su.uPx.value = this.dpr;
    let cover = 0;
    const cs = Math.pow(this.vh / VH, 0.75) * (this.asp < 1 ? 0.75 : 1);
    for (const c of this.clouds) {
      const few = this.asp < 1 && this.vh < 1500 && this.clouds.indexOf(c) !== 1;
      c.m.visible = !few;
      if (few) continue;
      c.u = (c.u + c.s * dt) % 1;
      const u = (((c.u - this.cx * 0.00003) % 1) + 1) % 1,
        hw = (c.w / 2) * cs,
        x = v.x0 - hw + u * (v.w + 2 * hw),
        y = v.y0 + c.y * Math.min(HORIZON - v.y0, v.h * 1.6);
      c.m.position.set(x, -y, 0);
      c.m.scale.setScalar(cs);
      cover = Math.max(cover, Math.max(0, 1 - Math.abs(mx - x) / hw) * Math.max(0, 1 - Math.abs(my - y) / (c.h * cs * 0.6)));
    }
    S.uIl.value +=
      ((1 - 0.5 * Math.min(1, cover * 1.6)) * smooth(hor + 0.12, hor - 0.25, this.ms.y) * 0.8 + 0.2 - S.uIl.value) *
      Math.min(1, dt * 2 + (dt ? 0 : 1));
    this.feeder.feed(BUDGET);
    this.tiles();
    this.odd = !this.odd;
    {
      const w = this.wash,
        u = w.material.uniforms;
      w.position.set(v.x0 + v.w / 2, -900, 0);
      w.scale.set(v.w, 720, 1);
      u.uW.value = Math.max(560, Math.min(v.w * 0.5, 1500));
      u.uHigh.value = clamp((HORIZON - my) / 420);
    }
    {
      const x = MILL.x * PAR.mid + this.cx * (1 - PAR.mid);
      this.sails.position.set(x, -(this.hubY ?? (this.hubY = midLine(MILL.x * PAR.mid) + 7 - MILL.h * HUB)), 0);
      {
        const g = this.miller.k;
        this.whirl = (this.whirl ?? 0) + ((g > 0.4 && g < 11 ? 1 : 0) - (this.whirl ?? 0)) * Math.min(1, dt * 1.3);
        this.turn = (this.turn ?? 0) + dt * 0.32 * (0.4 + 0.6 * this.wind) * (1 + 3.2 * this.whirl);
        this.sails.rotation.z = -this.turn;
      }
      this.sails.visible = inView(x, 160);
    }
    this.climb.update(t, dt, [mx, my]);
    for (const m of this.veils) {
      m.position.set(VILLAGE_AT.x + 54 + this.cx * (1 - PAR.hillsb), -(522 + m.userData.dy), 0);
      m.material.uniforms.uDen.value = m.userData.d;
    }
    for (const m of this.mists) {
      m.position.set(v.x0 + v.w / 2, -m.userData.y, 0);
      m.scale.x = v.w;
      m.material.uniforms.uDen.value = m.userData.d * this.mist;
    }
    const side = (x) => clamp((mx - x) / 620, -1, 1),
      high = clamp((HORIZON - my) / 480);
    for (const s of this.sprites) {
      const q = side(s.x);
      s.m.material.uniforms.uSide.value = smooth(-0.55, 0.55, q);
    }
    const cast = (s, x = s.x, k = 1) => {
      const q = side(x),
        st = 1 + (1 - high) * 0.9,
        w = s.rx * (1 + Math.abs(q) * 0.5 * st) * 2,
        h = s.ry * 2.3,
        X = x - q * s.rx * 0.75 * st,
        m = s.m,
        u = m.material.uniforms;
      m.position.set(X, -s.y - 1, 0);
      m.scale.set(w, h, 1);
      u.uTop.value.set(crest(X - w / 2), crest(X - w / 6), crest(X + w / 6), crest(X + w / 2));
      u.uA.value = s.a * k * (0.35 + 0.65 * S.uIl.value);
    };
    for (const s of this.shadows)
      if (!s.jump) {
        s.m.visible = inView(s.x, 600);
        if (s.m.visible) cast(s);
      }
    {
      const near = inView(this.ring.position.x, 60) && this.vh < 1500 && !this.going && this.back < 0,
        a = this.ring.material.uniforms.uA;
      a.value += ((near ? 1 : 0) - a.value) * Math.min(1, dt * 3);
      this.ring.visible = a.value > 0.01;
    }
    for (const l of this.living) {
      if (l === this.guide && (this.back >= 0 || (this.going && this.going.deep))) {
        l.m.visible = true;
        const p = this.guideWalk(l, t, dt, (y) => [mx - l.s.x, y - 60 - my]);
        cast({ ...l.sh, y: p.y, rx: l.sh.rx / p.z, ry: l.sh.ry / p.z }, p.x, l.m.material.uniforms.uA.value);
        continue;
      }
      const { q, m, s, sh } = l,
        was = m.visible;
      m.visible = inView(s.x, s.size);
      if (!m.visible) continue;
      q.update(t, dt);
      if (!was || !dt || q.hopT >= 0 || (s.seed & 1) === +this.odd) q.draw(this.renderer, [mx - s.x, s.y - s.size * 0.45 - my]);
      m.position.y = -(s.y - q.h / 2 + q.foot) + q.up;
      m.rotation.z = q.tilt;
      if (sh) sh.a = 0.55 * (1 - 0.5 * clamp(q.up / (s.size * 0.3)));
    }
    // one sheep after another comes along and is counted: over the fence while the gate is shut, along the path once it stands
    // open. One that finds the gate shut in its face simply hops over it.
    const lap = 10.2,
      live = this.jumpers;
    let inGate = false;
    for (const j of live) {
      const { q, m, s, sh } = j;
      sh.jump = true;
      const p = (((t - j.t0) % lap) + lap) % lap;
      if (t >= j.t0 && (!j.on || p < j.p)) {
        j.walk = this.gate.isOpen;
        j.on = true;
        j.counted = j.hopping = false;
        j.over = null;
      }
      j.p = p;
      const run = j.walk ? 8.4 : 3.6,
        on = !!j.on && p < run;
      m.visible = sh.m.visible = on;
      if (!on) {
        j.counted = false;
        continue;
      }
      const span = j.walk ? 860 : 760,
        mid = j.walk ? GATE.x : SEAT.x,
        x = lerp(mid - span, mid + span, p / run),
        k = (x - mid + (j.walk ? 170 : 290)) / (j.walk ? 340 : 720);
      if (j.walk && k > 0 && j.over == null) j.over = !this.gate.isOpen && this.gate.a.value < 0.9;
      const air = k > 0 && k < 1 && (!j.walk || j.over),
        top = j.walk ? 150 : 205,
        step = p * (j.walk ? 9 : 13),
        lift = air ? Math.sin(Math.PI * k) * top : Math.abs(Math.sin(step)) * (j.walk ? 5 : 6),
        y = j.walk ? this.pathY(x) + 9 : SEAT.y + 6 + 18 * smooth(-60, 400, x - SEAT.x),
        sc = j.walk ? 1.24 : 1;
      if (j.walk && !j.over && Math.abs(x - mid) < 150) inGate = true;
      q.p.stride = air ? 0 : 1;
      q.p.step = step;
      if (air && !j.hopping) {
        q.hop();
        j.hopping = true;
      }
      if (!air) j.hopping = false;
      if (k >= 0.5 && !j.counted) {
        j.counted = true;
        this.count++;
      }
      const fade = Math.min(1, p / 0.4, (run - p) / 0.4);
      m.scale.setScalar(sc);
      m.position.set(x, -(y - lift - (q.h / 2 - q.foot) * sc), 0);
      m.renderOrder = j.walk ? 58.15 : 50 + (x < SEAT.x + 60 ? SEAT.y : 712) / 100 + 0.02;
      m.rotation.z = air ? 0.3 * Math.cos(Math.PI * k) : j.walk ? 0.02 * Math.sin(step) : 0;
      m.material.uniforms.uA.value = fade;
      cast({ ...sh, y: y - 1, rx: sh.rx * sc, ry: sh.ry * sc }, x, fade * (1 - 0.55 * clamp(lift / 205)));
      if (inView(x, 200)) {
        q.update(t, dt);
        q.draw(this.renderer, [mx - x, y - lift - s.size * 0.45 - my]);
      }
    }
    this.gate.update(dt, inGate);
    {
      const on = inView(POND.x, 470);
      if (on !== this.pondOn) {
        this.pondOn = on;
        this.pond.setVisible(on);
      }
      if (on) this.pond.update(t, dt, () => 0);
    }
    this.birds.update(t, dt, v, this.wind);
    this.grass.m.visible = v.x0 < 3100 && v.x0 + v.w > -3500 && this.vh < 2600;
    {
      const d = this.deer,
        h = this.deerShade;
      d.update(t, dt, inView(d.x, 130));
      h.x = d.x + 6;
      h.y = d.y + 1;
      h.rx = 58 * d.sc;
    }
    this.fall.update(dt, inView(8860, 170), inView(8652, 70), (f) => inView(f.x, f.foot * 3) && f.pool + 40 > v.y0 && f.lip < v.y0 + v.h);
    if (this.cave.state === 0 && v.x0 + v.w > 7700 && this.vh < 1500) this.cave.load(this.cavePx());
    this.veil(v);
    this.miller.shift(this.cx * (1 - PAR.mid));
    this.miller.update(t, dt, this.renderer, inView(MILL.x * PAR.mid + this.cx * (1 - PAR.mid), 160), [mx - MILL.x, 560 - my]);
    this.keeper.update(t, dt, this.renderer, inView(LIGHT.x, 160), [mx - LIGHT.x, LIGHT.y - 20 - my]);
    this.kraken.update(t, dt, v, [mx, my], Math.min(this.upx, 2 * this.dpr));
    {
      const u = 0.5 - 0.5 * Math.cos(t * 0.03 + 0.9),
        x = lerp(-5010, -4790, u),
        y = 556 + Math.sin(t * 0.9) * 1.6;
      const v = Math.sin(t * 0.03 + 0.9),
        f = (v < 0 ? -1 : 1) * Math.min(1, Math.max(0.3, Math.abs(v) * 7)),
        K = 0.86;
      this.boat.scale.set(f * K, K, 1);
      this.boatRefl.scale.set(f * K, K, 1);
      this.boat.position.set(x, -y + (BOAT.line - BOAT.h / 2) * K, 0);
      this.boat.rotation.z = Math.sin(t * 0.8) * 0.025;
      this.boatRefl.position.set(x, -y - 35 * K, 0);
      this.boatGlow.position.set(x + (BOAT.lamp[0] - BOAT.w / 2) * f * K, -y + (BOAT.line - BOAT.lamp[1]) * K, 0);
    }
    {
      const P = this.mothPts.geometry.attributes.position;
      this.mothPts.material.uniforms.uPx.value = Math.min(this.upx, 1.9 * this.dpr) * 0.55;
      this.moth.forEach((m, i) => {
        const a = m.a + t * m.s * 1.7,
          r = m.r * (0.7 + 0.3 * Math.sin(t * 1.3 * m.s + m.k));
        P.setXYZ(i, -2199 + Math.cos(a) * r, -(606 + Math.sin(a * 1.6 + m.k) * r * 0.55 + Math.sin(t * 9 + m.k) * 2), 0);
      });
      P.needsUpdate = true;
    }
    for (const g of this.glows) g.g.material.uniforms.uA.value = g.a * (0.86 + 0.14 * Math.sin(t * 1.7 + g.ph));
    this.flyPts.visible = this.flies;
    {
      const P = this.flyPts.geometry.attributes.position,
        B = this.flyPts.geometry.attributes.aB,
        w = v.w * 1.2;
      this.flyPts.material.uniforms.uPx.value = Math.min(this.upx, 1.9 * this.dpr);
      this.fly.forEach((f, i) => {
        const X = f.u * 5000 + Math.sin(t * 0.3 * f.s + f.ph) * 50,
          o = v.x0 - v.w * 0.1,
          x = o + ((((X - o) % w) + w) % w);
        P.setXYZ(i, x, -(f.y + Math.sin(t * 0.5 * f.s + f.ph * 2) * 26), 0);
        B.setX(
          i,
          x < -3600 ? 0 : Math.max(0, Math.sin(t * (0.6 + f.s) + f.ph)) * 0.8 * smooth(0, 0.08, (x - o) / w) * smooth(1, 0.92, (x - o) / w),
        );
      });
      P.needsUpdate = B.needsUpdate = true;
    }
    this.ex.seedPts.material.uniforms.uPx.value = Math.min(this.upx, 2);
    this.ex.view = { x0: v.x0, w: v.w };
    this.ex.update(t, dt, () => 0, this.wind);
    this.renderer.render(this.scene, this.cam);
  }
}
