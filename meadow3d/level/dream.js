// The first dream: work. A desk on far too long legs in the middle of nowhere, round it crooked towers of paper. Touched, they tip over
// and the sheets fly; one comes close and says DECLINED, the next one URGENT. What fell grows back. The clock knows only nine and five
// and runs the wrong way, the phone rings and hops away from whoever wants to answer. In the end everything falls, and then weighs nothing.
// Behind the desk sits the sheep with the nightcap. It ducks when a tower falls, and in the end it jumps once more, slowly and sound asleep.
// Whoever does nothing sees it all the same: the towers tip by themselves. The player looks at it through a hole in the clouds (Rim).
// It begins once the eyes are shut (sleep.js), lasts about twenty seconds, and leaves the player asleep. Called by the story: `# fx: dream`.
import * as THREE from 'three';
import { LivingSheep } from '../sheeplife.js';
import { putOn } from './gifts.js';
import { CALM } from './bounds.js';
import { clamp, lerp, smooth, rng } from './util.js';
import { dreamHum, tumble, rustle, stamp, ringing, tock, baa, lullaby, leap } from './sound.js';
import { quiet } from './audio.js';

const FLOOR = -2.4; // where the towers stand, in the mist
// the towers: [x, z, where they begin, how high]
const TOWERS = [
  [-3.1, 0.7, FLOOR, 4.5],
  [3.3, 0.3, FLOOR, 5.3],
  [-2.2, -2, FLOOR, 6.3],
  [2.4, -2.4, FLOOR, 4.7],
  [-5.2, -1.4, FLOOR, 5.6],
  [5.6, -1.8, FLOOR, 6.6],
  [-0.78, 0.05, 0, 1.45],
  [0.05, -0.35, 0, 0.75],
  [-1.7, 2.3, FLOOR, 2],
  [2.1, 2.2, FLOOR, 2.3],
];
const SHEETS = 220; // so many can be in the air
const WORDS = [
  ['DECLINED', '#c2414b'],
  ['URGENT', '#d9702b'],
];
const READ = 3.7; // seconds one of them takes from its tower past the player
const END = 6; // seconds the last part takes
const PAPER = [0.98, 0.94, 0.85],
  COVERS = [
    [0.76, 0.33, 0.36],
    [0.3, 0.45, 0.76],
    [0.87, 0.65, 0.34],
    [0.4, 0.58, 0.53],
  ];
// where the sheep comes up behind the desk, one after the other: beside the lamp, and over the high pile
const SEATS = [
  [0.08, 1.3],
  [-0.74, 2.08],
];
const rgb = (h) => new THREE.Vector3(...[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255));

// ---- shaders. Colours are what the screen gets, as everywhere in the level
const WARP = /* glsl */ `uniform float uT, uWob;
vec3 warp(vec3 p){ // nothing in here is quite straight, and nothing keeps still
  p.x += (sin(p.y * .95 + uT * .8 + p.z * .6) * .09 + sin(p.y * .4 - uT * .5) * .07) * uWob;
  p.y += sin(p.x * .9 + uT * .6) * .05 * uWob;
  return p;
}`;
const LIGHT = /* glsl */ `uniform vec3 uLamp; uniform float uGlow; varying vec3 vP;
vec3 flatN(){ vec3 n = normalize(cross(dFdx(vP), dFdy(vP))); return dot(n, cameraPosition - vP) < 0. ? -n : n; }
vec3 lit(vec3 base, vec3 n){
  vec3 l = uLamp - vP; float d2 = dot(l, l); l /= sqrt(d2);
  float lamp = max(0., dot(n, l) * .7 + .3) / (1. + .13 * d2), moon = max(0., dot(n, normalize(vec3(-.4, .75, .5))));
  return base * (vec3(.27, .25, .50) + vec3(.27, .30, .50) * moon + vec3(1.25, .82, .42) * lamp * uGlow);
}
vec3 mist(vec3 c){
  c = mix(c, vec3(.23, .19, .47), smoothstep(8., 20., distance(cameraPosition, vP)) * .8);
  return mix(c, vec3(.30, .25, .56), smoothstep(-.5, -2.5, vP.y) * .94);
}`;
const solidVert = /* glsl */ `${WARP} uniform float uInk; attribute vec3 aCol; varying vec3 vP, vCol, vL;
void main(){
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
    m = m * instanceMatrix; vCol = aCol;
  #endif
  vL = position; vec3 size = vec3(length(m[0]), length(m[1]), length(m[2]));
  vec3 p = position + uInk * normalize(position + 1e-4) * vec3(1.6) / max(size, .02);
  vP = warp((m * vec4(p, 1.)).xyz);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}`;
const solidFrag = /* glsl */ `${LIGHT} uniform vec3 uCol; uniform float uInk, uPile; varying vec3 vCol, vL;
void main(){
  if (uInk > 0.) { gl_FragColor = vec4(mist(vec3(.075, .06, .20)), 1.); return; }
  vec3 n = flatN(), c = uCol;
  if (uPile > 0.) { // a bundle of paper, some of them in a coloured cover: the pages show at the sides
    c = vCol;
    if (abs(vL.y) < .495) { c = vec3(.95, .90, .80) * (.80 + .20 * step(.45, fract(vL.y * 3.))); if (vCol.b < .8 && abs(vL.y) > .3) c = vCol; }
  }
  gl_FragColor = vec4(mist(lit(c, n)), 1.);
}`;
// a sheet in the air: bent, and it flutters
const BEND = /* glsl */ `vec3 bend(vec3 p, float k, float ph){
  float u = p.x * .8 + p.y * .6;
  p.z += k * (u * u - .15) + .07 * sin(uT * 5. + ph + p.y * 4.) * (.4 + abs(p.y));
  return p;
}`;
const sheetVert = /* glsl */ `${WARP} ${BEND} attribute vec2 aFly; attribute vec3 aCol; varying vec3 vP, vCol; varying vec2 vUv; varying float vPh;
void main(){
  vUv = uv; vCol = aCol; vPh = aFly.y;
  vP = (instanceMatrix * vec4(bend(position, aFly.x, aFly.y), 1.)).xyz;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}`;
const sheetFrag = /* glsl */ `${LIGHT} varying vec3 vCol; varying vec2 vUv; varying float vPh;
void main(){
  vec2 e = min(vUv, 1. - vUv) * vec2(1., 1.35);
  float row = vUv.y * 15., k = floor(row), len = .55 + .33 * fract(sin(k * 12.9 + floor(vPh * 7.)) * 437.5);
  float line = step(.62, fract(row)) * step(.12, vUv.x) * step(vUv.x, len) * step(1.5, k) * step(k, 12.5);
  vec3 c = lit(vCol, flatN()) + vCol * .10;
  c = mix(c, vec3(.33, .33, .55), line * .45);
  c = mix(vec3(.10, .08, .25), c, smoothstep(.012, .028, min(e.x, e.y)));
  gl_FragColor = vec4(mist(c), 1.);
}`;
// the one that can be read hangs in front of the eyes
const pageVert = /* glsl */ `uniform float uT, uK, uFl; varying vec2 vUv; varying float vS;
void main(){
  vUv = uv; vec3 p = position;
  float u = p.x * .75 + p.y * .66, w = uT * 3.2 + p.y * 3.;
  p.z += uK * (u * u - .15) + uFl * sin(w) * (.3 + abs(p.y));
  vS = uK * u * 1.3 + uFl * cos(w) * 1.6;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`;
const pageFrag = /* glsl */ `uniform sampler2D uMap; uniform float uA; varying vec2 vUv; varying float vS;
void main(){
  vec2 q = gl_FrontFacing ? vUv : vec2(1. - vUv.x, vUv.y);
  vec3 c = gl_FrontFacing ? texture2D(uMap, q).rgb : vec3(.80, .76, .78);
  c *= vec3(.90, .87, .95) + vec3(.16, .13, .06) * clamp(vS * 1.4, -1.6, .7);
  vec2 e = min(vUv, 1. - vUv) * vec2(1., 1.35);
  c = mix(vec3(.10, .08, .25), c, smoothstep(.004, .010, min(e.x, e.y)));
  gl_FragColor = vec4(c, uA);
}`;
const skyFrag = /* glsl */ `uniform float uT, uAsp; varying vec2 vUv;
void main(){
  vec2 p = (vUv - .5) * vec2(uAsp, 1.);
  float s = 0., a = .5; vec2 q = p * 2.2;
  for (int i = 0; i < 4; i++) { s += a * sin(q.x + uT * .16 + 1.7 * sin(q.y * 1.3 - uT * .11 + float(i))); q = mat2(1.5, 1.1, -1.1, 1.5) * q; a *= .5; }
  vec3 c = mix(vec3(.30, .25, .56), vec3(.085, .07, .25), smoothstep(-.35, .5, p.y));
  gl_FragColor = vec4(c + vec3(.055, .04, .085) * s, 1.);
}`;
const fullVert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
// the picture as a sleeper sees it: it swims, glows, and is only sharp where one looks
const lensFrag = /* glsl */ `uniform sampler2D uPic; uniform vec2 uU, uHole; uniform float uT, uWob, uShow; varying vec2 vUv;
void main(){
  vec2 p = vUv * 2. - 1.; float r = length(p);
  vec2 uv = vUv + uWob * vec2(sin(vUv.y * 7. + uT * .9), cos(vUv.x * 6. + uT * .7)) * .0045 * (.4 + r);
  float blur = smoothstep(.45, 1.15, r) * 3. + (1. - uShow) * 4.5;
  vec2 ca = p * .0045 * r;
  vec3 c = vec3(textureLod(uPic, uv + ca, blur).r, textureLod(uPic, uv, blur).g, textureLod(uPic, uv - ca, blur).b);
  vec3 ghost = textureLod(uPic, uv + uWob * vec2(sin(uT * .5), cos(uT * .37)) * .016, blur + 2.5).rgb;
  c = mix(c, ghost, .14 + .25 * smoothstep(.4, 1., r));
  vec3 glow = textureLod(uPic, uv, 5.).rgb;
  c = 1. - (1. - c) * (1. - glow * glow * .42);
  // beyond the hole there is only night
  vec2 h = p * uU / uHole; float e = pow(pow(abs(h.x), 2.6) + pow(abs(h.y), 2.6), 1. / 2.6);
  c = mix(c, vec3(.23, .19, .47), smoothstep(.55, 1.05, e) * .55);
  c = mix(c, vec3(.010, .024, .072), max(smoothstep(1., 1.3, e), 1. - uShow));
  gl_FragColor = vec4(c, 1.);
}`;
// the clouds round the hole: balls, the inner ones first, each with a bright rim towards the light of the dream
const rimVert = /* glsl */ `uniform vec2 uU, uHole; uniform float uT, uWob; attribute vec4 aPuff; varying vec2 vQ, vN; varying float vLay;
void main(){ // aPuff = where on the edge, which row, size, chance
  float a = aPuff.x + .05 * uWob * sin(uT * .23 + aPuff.w * 9.) * (aPuff.y - .5), c = cos(a), s = sin(a);
  vec2 d = vec2(sign(c) * pow(abs(c), .77), sign(s) * pow(abs(s), .77));
  float r = aPuff.z * (1. + .06 * uWob * sin(uT * .6 + aPuff.w * 20.));
  vN = normalize(d * uHole.yx + 1e-5); vQ = position.xy; vLay = aPuff.y;
  vec2 at = d * uHole + vN * (r * .66 + aPuff.y * .15 + .03 * uWob * sin(uT * .45 + aPuff.w * 30.));
  gl_Position = vec4((at + position.xy * r) / uU, 0., 1.);
}`;
const rimFrag = /* glsl */ `uniform float uShow; varying vec2 vQ, vN; varying float vLay;
void main(){
  if (dot(vQ, vQ) > 1.) discard;
  float d = length(vQ), w = fwidth(d), t = dot(vQ, vN) * .5 + .5, in_ = max(0., -dot(vQ, vN) / max(d, .01));
  vec3 c = mix(mix(vec3(.52, .45, .80), vec3(.20, .17, .44), smoothstep(0., .8, t)), vec3(.010, .024, .072), clamp(vLay * .42 + t * .35, 0., 1.));
  c += vec3(.40, .35, .38) * smoothstep(.86, .95, d) * in_ * max(0., 1. - .5 * vLay);
  float a = 1. - smoothstep(vLay > 1.5 ? .5 : 1. - 2. * w, 1., d); // the last ones melt into the night
  gl_FragColor = vec4(mix(vec3(.010, .024, .072), c, uShow), a);
}`;

// ---- pictures
const canvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
};
const texture = (c) => {
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
};
// a form nobody can read, and across it the stamp
function page(word, ink, R) {
  const W = 760,
    H = 1026,
    [c, x] = canvas(W, H);
  x.fillStyle = '#fbf3df';
  x.fillRect(0, 0, W, H);
  x.strokeStyle = x.fillStyle = '#7a7fa8';
  x.lineCap = 'round';
  x.globalAlpha = 0.75;
  x.fillRect(70, 74, 250, 26);
  x.fillRect(70, 118, 150, 12);
  x.lineWidth = 5;
  x.strokeRect(560, 66, 130, 84);
  x.lineWidth = 7;
  for (let y = 215; y < 930; y += 46) {
    if (R() < 0.12) continue;
    // handwriting that means nothing
    const to = 70 + 610 * (0.6 + 0.4 * R());
    x.beginPath();
    x.moveTo(70, y);
    for (let u = 70; u < to; u += 13) {
      if (R() < 0.13) x.moveTo((u += 16), y);
      else x.quadraticCurveTo(u + 3, y - 7 - 17 * R(), u + 13, y + 3 * R());
    }
    x.stroke();
  }
  // the ring of a cup
  x.strokeStyle = '#a5794e';
  x.globalAlpha = 0.25;
  x.lineWidth = 11;
  x.beginPath();
  x.arc(585, 850, 88, 0.4, 5.9);
  x.stroke();
  // the stamp
  const [s, y] = canvas(W, 330);
  y.font = '600 150px Fredoka, ui-rounded, system-ui, sans-serif';
  const k = Math.min(1.12, 560 / y.measureText(word).width);
  y.translate(W / 2, 165);
  y.strokeStyle = y.fillStyle = ink;
  y.textAlign = 'center';
  y.textBaseline = 'middle';
  y.save();
  y.scale(k, k * 1.12);
  y.fillText(word, 0, 8);
  y.restore();
  y.lineWidth = 15;
  y.beginPath();
  y.roundRect(-330, -108, 660, 216, 30);
  y.stroke();
  y.globalCompositeOperation = 'destination-out'; // worn rubber
  for (let i = 0; i < 260; i++) {
    y.globalAlpha = 0.25 + 0.6 * R();
    y.beginPath();
    y.arc(R.sym(350), R.sym(130), 0.8 + 3.2 * R() * R(), 0, 7);
    y.fill();
  }
  x.translate(W / 2, H * 0.47);
  x.rotate(-0.2);
  x.globalAlpha = 0.9;
  x.fillStyle = '#fbf3df';
  x.beginPath();
  x.roundRect(-330, -108, 660, 216, 30);
  x.fill();
  x.globalAlpha = 1;
  x.drawImage(s, -W / 2, -165);
  return texture(c);
}
// the moon is a clock. It knows only two hours
function dial() {
  const [c, x] = canvas(512, 512),
    g = x.createRadialGradient(200, 190, 40, 256, 256, 250);
  g.addColorStop(0, '#fff6da');
  g.addColorStop(1, '#d9c9c0');
  x.fillStyle = g;
  x.beginPath();
  x.arc(256, 256, 248, 0, 7);
  x.fill();
  x.fillStyle = 'rgba(150,135,165,.22)';
  for (const [a, b, r] of [
    [170, 170, 46],
    [330, 130, 26],
    [350, 330, 58],
    [190, 350, 34],
    [250, 235, 20],
  ]) {
    x.beginPath();
    x.arc(a, b, r, 0, 7);
    x.fill();
  }
  x.lineWidth = 12;
  x.strokeStyle = x.fillStyle = '#2a2358';
  x.beginPath();
  x.arc(256, 256, 246, 0, 7);
  x.stroke();
  x.font = '600 62px Fredoka, ui-rounded, system-ui, sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 2 * Math.PI;
    x.save();
    x.translate(256 + 194 * Math.sin(a), 256 - 194 * Math.cos(a));
    x.rotate(0.35 * Math.sin(i * 2.3));
    x.fillText(i % 2 ? '5' : '9', 0, 4);
    x.restore();
  }
  return texture(c);
}

const M4 = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler(),
  V = new THREE.Vector3(),
  S = new THREE.Vector3(),
  NONE = new THREE.Matrix4().makeScale(0, 0, 0);

export class Dream {
  constructor(L) {
    this.L = L;
    this.R = rng(905);
    this.T = -1; // seconds since it began; -1 = the eyes are not shut yet
    this.end = Infinity; // when the last part begins
    this.fell = 0; // towers that have fallen
    this.words = 0; // sheets that have come close
    this.pages = [];
    this.free = 0; // the next sheet to throw
    this.bin = []; // what has to be thrown away afterwards
    const wob = CALM ? 0.25 : 1;
    this.u = {
      uT: { value: 0 },
      uWob: { value: wob },
      uLamp: { value: new THREE.Vector3(0.62, 1.25, 0.35) },
      uGlow: { value: 1 },
      uAsp: { value: 1 },
      uU: { value: new THREE.Vector2(1, 1) },
      uHole: { value: new THREE.Vector2(1, 1) },
      uShow: { value: 0 },
      uPic: { value: null },
    };
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
    this.scene.add(this.cam);
    this.flat = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1);
    this.lens = new THREE.Scene();
    this.lens.add(this.full(lensFrag));
    const sky = this.full(skyFrag);
    sky.renderOrder = -1;
    this.scene.add(sky);
    this.resize();
    this.furnish();
    this.pile();
    this.air();
    this.print();
    this.visitor();
    L.renderer.compile(this.scene, this.cam);
    L.renderer.compile(this.lens, this.flat);
  }
  mat(vertexShader, fragmentShader, uniforms = {}, o = {}) {
    const m = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...this.u, ...uniforms }, ...o });
    this.bin.push(m);
    return m;
  }
  full(frag) {
    const g = new THREE.PlaneGeometry(2, 2),
      m = new THREE.Mesh(g, this.mat(fullVert, frag, {}, { depthTest: false, depthWrite: false }));
    this.bin.push(g);
    m.frustumCulled = false;
    return m;
  }
  resize() {
    const { W, H, dpr } = this.L,
      w = Math.round(W * dpr),
      h = Math.round(H * dpr);
    if (this.rt?.width === w && this.rt.height === h) return;
    this.rt?.dispose();
    this.rt = new THREE.WebGLRenderTarget(w, h, {
      samples: 4,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
    this.u.uPic.value = this.rt.texture;
    const a = W / H;
    this.u.uAsp.value = this.cam.aspect = a;
    this.cam.fov = lerp(60, 42, smooth(0.6, 1.5, a));
    this.cam.updateProjectionMatrix();
    this.tan = Math.tan((this.cam.fov * Math.PI) / 360);
    this.wide = clamp((this.tan * a) / 0.68, 0.42, 1.2); // an upright screen: everything moves closer together
    this.u.uU.value.set(a, 1).divideScalar(Math.min(a, 1)); // half the screen; its short side is 1
    this.rim();
  }
  // the balls lie evenly round the hole, whatever the shape of the screen
  rim() {
    const U = this.u.uU.value,
      R = rng(31),
      N = 400,
      len = [0];
    const p = (i) => {
      const a = (i / N) * 2 * Math.PI,
        f = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.77);
      return [f(Math.cos(a)) * U.x, f(Math.sin(a)) * U.y];
    };
    for (let i = 1; i <= N; i++) {
      const a = p(i - 1),
        b = p(i);
      len.push(len[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
    const puffs = [];
    for (const [row, size] of [
      [0, 0.2],
      [1, 0.27],
      [2, 0.38],
    ]) {
      let n = Math.round(len[N] / (size * 0.95));
      const step = 5;
      if (n % step === 0) n++;
      for (let j = 0; j < n; j++) {
        const i = (j * step) % n, // not one after the other: that would look like the scales of a fish
          at = ((i + 0.5 * (row % 2) + 0.35 * R()) / n) * len[N],
          k = len.findIndex((l) => l >= at);
        puffs.push(((k < 0 ? N : k) / N) * 2 * Math.PI, row, size * (0.62 + 0.75 * R()), R());
      }
    }
    if (this.puffs) {
      this.lens.remove(this.puffs);
      this.puffs.geometry.dispose();
    }
    const g = new THREE.InstancedBufferGeometry(),
      q = new THREE.PlaneGeometry(2, 2);
    g.index = q.index;
    g.setAttribute('position', q.getAttribute('position'));
    g.setAttribute('aPuff', new THREE.InstancedBufferAttribute(new Float32Array(puffs), 4));
    g.instanceCount = puffs.length / 4;
    this.puffs = new THREE.Mesh(g, (this.puffM ??= this.mat(rimVert, rimFrag, {}, { transparent: true, depthTest: false, depthWrite: false })));
    this.puffs.frustumCulled = false;
    this.puffs.renderOrder = 1;
    this.lens.add(this.puffs);
  }

  // ---- what stands there
  // a thing of one colour with a dark outline
  thing(g, col, to, [x, y, z] = [0, 0, 0], [a, b, c] = [0, 0, 0], [sx, sy, sz] = [1, 1, 1]) {
    const o = new THREE.Group();
    this.bin.push(g);
    for (const ink of [0, 0.014]) {
      const m = new THREE.Mesh(
        g,
        this.mat(
          solidVert,
          solidFrag,
          { uCol: { value: rgb(col) }, uInk: { value: ink }, uPile: { value: 0 } },
          { side: ink ? THREE.BackSide : THREE.DoubleSide },
        ),
      );
      m.frustumCulled = false;
      o.add(m);
    }
    o.position.set(x, y, z);
    o.rotation.set(a, b, c);
    o.scale.set(sx, sy, sz);
    to.add(o);
    return o;
  }
  furnish() {
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d, 1, h > 2 ? 14 : 1, 1),
      can = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n),
      desk = (this.desk = new THREE.Group());
    this.scene.add(desk);
    this.thing(box(2.7, 0.11, 1.5), '#9a6a4a', desk, [0, -0.06, 0], [0, 0, 0.02]);
    this.thing(box(0.9, 0.3, 1.2), '#7d5340', desk, [0.8, -0.26, 0.03]);
    this.thing(box(0.22, 0.05, 0.05), '#e8c06a', desk, [0.8, -0.26, 0.66]);
    for (const [x, z, c] of [
      [-1.22, 0.62, 0.05],
      [1.22, 0.62, -0.06],
      [-1.22, -0.62, -0.04],
      [1.22, -0.62, 0.05],
    ])
      this.thing(box(0.09, 5, 0.09), '#7d5340', desk, [x + c * 2.4, -2.6, z], [0, 0, c]);
    // the lamp
    const lamp = new THREE.Group();
    lamp.position.set(1.12, 0, -0.35);
    desk.add(lamp);
    this.thing(can(0.17, 0.2, 0.06), '#3f7f78', lamp, [0, 0.03, 0]);
    this.thing(can(0.025, 0.025, 0.85, 8), '#c9a25c', lamp, [0.09, 0.44, 0], [0, 0, -0.22]);
    this.thing(can(0.025, 0.025, 0.7, 8), '#c9a25c', lamp, [-0.06, 1.02, 0.1], [0.3, 0, 0.88]);
    this.thing(can(0.07, 0.29, 0.3), '#3f7f78', lamp, [-0.38, 1.2, 0.22], [0.25, 0, -0.42]);
    this.glow = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 4.2),
      this.mat(
        'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        'uniform float uGlow; varying vec2 vUv; void main(){ float d = 1. - min(1., length(vUv * 2. - 1.)); gl_FragColor = vec4(vec3(1., .74, .40) * (d * d * .42 + pow(d, 9.) * .7) * uGlow, 1.); }',
        {},
        { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false },
      ),
    );
    this.bin.push(this.glow.geometry);
    this.glow.position.set(0.7, 1.08, 0.05);
    this.glow.renderOrder = 5;
    desk.add(this.glow);
    this.thing(can(0.1, 0.085, 0.2), '#d9dcf0', desk, [-0.12, 0.1, 0.5]);
    this.thing(new THREE.TorusGeometry(0.06, 0.018, 6, 12), '#d9dcf0', desk, [-0.24, 0.1, 0.5]);
    // the phone
    const tel = (this.tel = new THREE.Group());
    tel.userData = { home: new THREE.Vector3(0.52, 0, 0.42), hop: 0, x: 0, z: 0, next: 4.2 };
    tel.rotation.y = -0.25;
    desk.add(tel);
    this.thing(can(0.15, 0.27, 0.19, 4), '#b8434a', tel, [0, 0.1, 0], [0, Math.PI / 4, 0]);
    this.thing(can(0.095, 0.095, 0.03), '#f6ead0', tel, [0, 0.13, 0.14], [0.95, 0, 0]);
    this.ear = new THREE.Group();
    tel.add(this.ear);
    this.thing(can(0.035, 0.035, 0.4, 8), '#b8434a', this.ear, [0, 0.28, 0], [0, 0, Math.PI / 2]);
    for (const s of [-1, 1]) this.thing(can(0.075, 0.06, 0.09, 12), '#b8434a', this.ear, [0.2 * s, 0.25, 0]);
    // the clock
    const clock = (this.clock = new THREE.Group()),
      tex = dial(),
      face = new THREE.Mesh(
        new THREE.CircleGeometry(1, 48),
        this.mat(
          'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
          'uniform sampler2D uMap; varying vec2 vUv; void main(){ gl_FragColor = vec4(mix(texture2D(uMap, vUv).rgb, vec3(.55, .48, .78), .16), 1.); }',
          { uMap: { value: tex } },
        ),
      );
    this.bin.push(tex, face.geometry);
    clock.add(face);
    this.hands = [
      [0.055, 0.78],
      [0.085, 0.5],
    ].map(([w, l], i) => {
      const h = new THREE.Group(),
        m = new THREE.Mesh(
          new THREE.PlaneGeometry(w, l),
          this.mat(
            'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
            'void main(){ gl_FragColor = vec4(.165, .137, .345, 1.); }',
          ),
        );
      this.bin.push(m.geometry);
      m.position.y = l * 0.42;
      h.position.z = 0.02 + 0.02 * i;
      h.add(m);
      clock.add(h);
      return h;
    });
    this.scene.add(clock);
  }
  // the towers: every bundle is one instance of a box
  pile() {
    const R = this.R,
      col = [];
    let n = 0;
    this.towers = TOWERS.map(([x, z, y, h], k) => {
      const b = [],
        small = y === 0 ? 0.72 : 1;
      for (let at = 0; at < h; ) {
        const cover = R() < 0.2,
          t = (cover ? 0.1 + 0.06 * R() : 0.06 + 0.09 * R() * R() * 2) * (y === 0 ? 0.8 : 1);
        b.push({
          i: n++,
          y: at + t / 2,
          t,
          w: small * (1.02 + 0.2 * R()),
          d: small * (1.3 + 0.2 * R()),
          x: R.sym(0.11) + small * (0.2 * Math.sin(at * 1.35 + k) + 0.1 * Math.sin(at * 3.1 + k * 2)),
          z: R.sym(0.08) + 0.1 * Math.sin(at * 1.7 + k * 3),
          a: R.sym(0.24) + 0.4 * Math.sin(at * 0.8 + k * 2),
          up: 1, // 1 = it lies there, 0 = it is gone
        });
        const c = cover ? COVERS[Math.floor(R() * 4)] : PAPER.map((v) => v * (0.93 + 0.07 * R()));
        b.at(-1).c = c;
        col.push(...c);
        at += t;
      }
      // sway: how it leans right now and how fast that changes; fall: seconds since it began to tip
      return { x, z, y, h, b, bow: (k % 2 ? 1 : -1) * (0.12 + 0.16 * R()), lean: 0, v: 0, fall: -1, dir: x < 0 ? 1 : -1, ph: R() * 6 };
    });
    const g = new THREE.BoxGeometry(1, 1, 1);
    g.setAttribute('aCol', new THREE.InstancedBufferAttribute(new Float32Array(col), 3));
    this.bin.push(g);
    this.boxes = [0, 0.011].map((ink) => {
      const m = new THREE.InstancedMesh(
        g,
        this.mat(
          solidVert,
          solidFrag,
          { uCol: { value: rgb('#ffffff') }, uInk: { value: ink }, uPile: { value: 1 } },
          { side: ink ? THREE.BackSide : THREE.FrontSide },
        ),
        n,
      );
      m.frustumCulled = false;
      this.scene.add(m);
      this.bin.push(m);
      return m;
    });
    this.boxes[1].instanceMatrix = this.boxes[0].instanceMatrix;
  }
  // the sheets in the air
  air() {
    const g = new THREE.PlaneGeometry(1, 1.35, 4, 5);
    this.fly = new THREE.InstancedBufferAttribute(new Float32Array(SHEETS * 2), 2);
    this.tint = new THREE.InstancedBufferAttribute(new Float32Array(SHEETS * 3), 3);
    g.setAttribute('aFly', this.fly);
    g.setAttribute('aCol', this.tint);
    this.sheets = new THREE.InstancedMesh(g, this.mat(sheetVert, sheetFrag, {}, { side: THREE.DoubleSide }), SHEETS);
    this.sheets.frustumCulled = false;
    this.scene.add(this.sheets);
    this.bin.push(g, this.sheets);
    this.leaves = Array.from({ length: SHEETS }, () => ({
      on: false,
      p: new THREE.Vector3(),
      v: new THREE.Vector3(),
      r: new THREE.Euler(),
      w: new THREE.Vector3(),
      s: 1,
      age: 0,
    }));
    for (let i = 0; i < SHEETS; i++) this.sheets.setMatrixAt(i, NONE);
  }
  print() {
    const g = new THREE.PlaneGeometry(1, 1.35, 14, 18);
    this.bin.push(g);
    for (const [word, ink] of WORDS) {
      const map = page(word, ink, this.R),
        m = new THREE.Mesh(
          g,
          this.mat(
            pageVert,
            pageFrag,
            { uMap: { value: map }, uK: { value: 0 }, uFl: { value: 0 }, uA: { value: 1 } },
            { side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false },
          ),
        );
      this.L.renderer.initTexture(map);
      this.bin.push(map);
      m.visible = false;
      m.frustumCulled = false;
      m.renderOrder = 10 + this.pages.length;
      this.cam.add(m);
      this.pages.push({ m, t: -1, from: new THREE.Vector3() });
    }
  }

  // the sheep that has just said good night
  visitor() {
    const q = new LivingSheep({ size: 132, px: 5, seed: 12, face: 0, look: 0, leap: 0.3, calm: true, nap: false });
    putOn(q, 'hat:night');
    q.grow();
    const g = new THREE.PlaneGeometry(q.w, q.h),
      m = new THREE.Mesh(
        g,
        this.mat(
          'varying vec2 vUv; varying float vY; void main(){ vUv = uv; vY = (modelMatrix * vec4(position, 1.)).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
          // nothing of it shows below the desk
          'uniform sampler2D uMap; uniform float uCut; varying vec2 vUv; varying float vY; void main(){ if (vY < uCut) discard; vec4 c = texture2D(uMap, vUv); gl_FragColor = vec4(c.rgb * vec3(.93, .84, 1.), c.a); }',
          { uMap: { value: q.rt.texture }, uCut: { value: 0 } },
          { transparent: true, premultipliedAlpha: true, depthWrite: false },
        ),
      );
    m.frustumCulled = false;
    this.scene.add(m);
    this.bin.push(g, q);
    this.guest = { q, m, up: 0, seat: 1, duck: -9 };
  }

  // ---- what happens
  tip(s, dir) {
    if (s.fall >= 0) return;
    s.fall = 0;
    s.dir = dir || s.dir;
    s.flown = false;
    this.fell++;
    this.last = this.T;
    tumble(s.x / 6, s.h / 6);
    this.guest.side = Math.sign(s.x);
    this.scare(0.75);
    if (this.words < this.pages.length && this.end === Infinity) {
      const p = this.pages[this.words++];
      // not before the one in front of it has gone
      p.at = Math.max(this.T + 1.15, (this.pages[this.words - 2]?.at ?? -9) + READ - 0.35);
      p.tower = s;
      if (this.words === this.pages.length) this.end = p.at + READ + 0.2;
    }
  }
  // the sheep stares at what is coming down, and after `wait` seconds it is gone
  scare(wait) {
    const G = this.guest;
    if (this.T > G.duck + 1.7) G.duck = this.T + wait;
  }
  throw(p, v, c, s = 1) {
    const i = this.free,
      l = this.leaves[i],
      R = this.R;
    this.free = (i + 1) % SHEETS;
    l.on = true;
    l.p.copy(p);
    l.v.copy(v);
    l.r.set(-1.5 + R.sym(0.4), R.sym(0.5), R.sym(3));
    l.w.set(R.sym(2.4), R.sym(2), R.sym(1.6));
    l.s = s;
    l.age = 0;
    this.fly.setXY(i, R.sym(0.5), R() * 40);
    this.tint.setXYZ(i, ...c);
    this.fly.needsUpdate = this.tint.needsUpdate = true;
  }
  // a finger at (x, y) on the screen: a tower tips away from it, the phone flees, sheets in the air are blown aside
  touch(x, y) {
    if (this.T < 2.2) return;
    const { W, H } = this.L,
      on = (v) => {
        const d = v.applyMatrix4(this.cam.matrixWorldInverse).z;
        v.applyMatrix4(this.cam.projectionMatrix);
        return { x: ((v.x + 1) / 2) * W, y: ((1 - v.y) / 2) * H, k: H / (2 * this.tan * -d), d: -d };
      };
    for (const l of this.leaves) {
      if (!l.on) continue;
      const q = on(V.copy(l.p)),
        dx = q.x - x,
        dy = q.y - y,
        r = Math.hypot(dx, dy) + 1;
      if (r < 150) l.v.add(V.set(dx / r, -dy / r + 0.3, -0.4).multiplyScalar(2.4 * (1 - r / 150)));
    }
    const G = this.guest,
      it = on(V.copy(G.m.position));
    if (G.m.visible && Math.hypot(it.x - x, it.y - y) < 0.6 * it.k * G.size) {
      baa(null, 12, 132);
      if (this.T < this.end) {
        G.side = 0;
        this.scare(0.35);
      }
      return;
    }
    const tel = on(this.tel.getWorldPosition(V));
    if (Math.hypot(tel.x - x, tel.y - 0.17 * tel.k - y) < Math.max(28, 0.32 * tel.k)) {
      const u = this.tel.userData;
      u.hop = 1;
      u.x = clamp(u.x + (tel.x < x ? -0.3 : 0.3), -0.55, 0.5);
      if (Math.abs(u.x) > 0.45) u.x *= -0.4;
      ringing();
      u.next = this.T + 2.2;
      return;
    }
    let hit = null;
    for (const s of this.towers) {
      if (s.fall >= 0) continue;
      for (let i = 0; i < s.b.length; i += 3) {
        const b = s.b[i],
          q = on(V.set(b.px ?? s.x, b.py ?? s.y, b.pz ?? s.z));
        if (q.d > 0 && Math.abs(q.y - y) < Math.max(14, 0.35 * q.k) && Math.abs(q.x - x) < Math.max(26, 0.68 * q.k) && q.d < (hit?.d ?? 1e9))
          hit = { s, d: q.d, dir: Math.abs(q.x - x) < 3 ? 0 : Math.sign(q.x - x) };
      }
    }
    if (hit) this.tip(hit.s, hit.dir);
    else for (const s of this.towers) s.v += this.R.sym(0.5); // it goes through everything
  }
  // the keyboard: the next tower
  key() {
    if (this.T >= 2.2) this.tip(this.next());
  }
  next() {
    const up = this.towers.filter((s) => s.fall < 0 && s.z < 2 && Math.abs(this.across(s)) < this.tan * this.cam.aspect * (7.2 - s.z) - 0.6); // in view
    return up[this.fell % 2] || this.towers[0];
  }

  // true = the dream has the screen
  frame(dt) {
    const Z = this.L.sleep;
    if (this.over) return false;
    if (this.T < 0) {
      if (!Z.dark) return false;
      this.T = 0;
      this.L.talk?.hush();
      quiet(0.6, 1.2);
      dreamHum();
    }
    if (CALM) dt *= 4; // the page slows all motion down (level.html); a dream that lasts minutes helps nobody
    const T = (this.T += Math.min(dt, 0.1));
    dt = Math.min(dt, 0.1);
    const e = T - this.end; // seconds since the last part began
    if (e > END) {
      this.close();
      return false;
    }
    this.resize();
    const u = this.u,
      show = smooth(0.7, 2.6, T) * smooth(END - 0.7, END - 2.6, e);
    u.uT.value = T;
    u.uShow.value = show;
    // the hole breathes; it opens at the beginning, and the clouds close over it in the end
    const open = lerp(0.12, 0.9, smooth(0.7, 3.2, T)) * lerp(1, 0.05, smooth(1.8, END - 0.6, e)) * (1 + 0.018 * u.uWob.value * Math.sin(T * 1.1));
    u.uHole.value.copy(u.uU.value).multiplyScalar(open);
    u.uGlow.value = (1 - 0.75 * smooth(1.5, 4.5, e)) * (1 + 0.05 * Math.sin(T * 7) * Math.sin(T * 2.3));

    // nobody does anything? Then it does itself
    if (this.words === 0 ? T > 6 : this.words < this.pages.length && T > this.last + 4.2) this.tip(this.next());
    if (e > 0) {
      const n = Math.floor(e / 0.22);
      if (n < this.towers.length) this.tip(this.towers[(n * 7) % this.towers.length]);
    }
    this.look(T, e);
    this.moveTowers(T, dt, e);
    this.moveLeaves(T, dt, e);
    this.moveThings(T, dt, e);
    this.movePages(T);
    this.moveGuest(T, dt, e);

    const r = this.L.renderer;
    r.setRenderTarget(this.rt);
    r.clear();
    r.render(this.scene, this.cam);
    r.setRenderTarget(null);
    r.render(this.lens, this.flat);
    return true;
  }
  look(T, e) {
    const c = this.cam,
      w = this.u.uWob.value,
      off = Math.max(0, e);
    c.position.set(0.35 * Math.sin(T * 0.31) * w, 1.75 + 0.16 * Math.sin(T * 0.43) * w + 0.12 * off, 8.6 - 1.5 * smooth(0.5, 9, T) + 0.1 * off);
    c.lookAt(0.1 * Math.sin(T * 0.23), 0.95 + 0.16 * off, 0);
    c.rotateZ((0.05 * Math.sin(T * 0.37 + 0.6) + 0.02 * off) * w);
    c.updateMatrixWorld();
  }
  // on an upright screen the towers stand closer, but never in front of the desk
  across(s) {
    return s.y === 0 ? s.x : Math.sign(s.x) * Math.max(Math.abs(s.x) * this.wide, s.z > 2 ? 1.5 : s.z > 0 ? 1.85 : 0.9);
  }
  moveTowers(T, dt, e) {
    const w = this.u.uWob.value,
      m = this.boxes[0];
    for (const s of this.towers) {
      const X = this.across(s);
      // it sways like something on a boat
      s.v += (-s.lean * 5 - s.v * 1.1) * dt;
      s.lean += s.v * dt;
      let lean = s.lean + s.bow + w * (0.17 * Math.sin(T * 0.9 + s.ph) + 0.06 * Math.sin(T * 1.7 + s.ph * 2));
      let hold = 0;
      if (s.fall >= 0) {
        const f = (s.fall += dt);
        // first it leans back, as if it could still be saved
        hold = -0.16 * Math.sin(Math.PI * clamp(f / 0.7)) + 2.1 * Math.pow(Math.max(0, f - 0.45), 2.2);
        lean = lerp(lean, 0, smooth(1.2, 2, f)) + s.dir * hold * (1 - smooth(1.5, 2.2, f));
        if (f > 2) lean = lerp(0, s.bow, smooth(2.6, 4.6, f)) + w * (0.17 * Math.sin(T * 0.9 + s.ph) + 0.06 * Math.sin(T * 1.7 + s.ph * 2)) * smooth(2.6, 4.6, f);
        if (!s.flown && f > 0.95) {
          s.flown = true;
          rustle(clamp(X / 5, -1, 1));
        }
      }
      for (const b of s.b) {
        const h = b.y / s.h,
          hh = Math.pow(h, 1.5) * Math.min(s.h, 4.5) * 0.42,
          x = X + b.x + lean * hh,
          y = s.y + b.y - Math.abs(lean) * hh * 0.3 * Math.min(1, Math.abs(lean)),
          z = s.z + b.z + 0.12 * lean * hh;
        if (s.fall >= 0 && b.up === 1 && h > 0.16 && s.fall > 0.86 + (1 - h) * 0.55 && s.fall < 2) {
          b.up = 0;
          const near = this.R() < 0.3 ? 2.6 : 0;
          for (let i = 0; i < (CALM ? 1 : 2); i++) {
            V.set(x, y + 0.05 * i, z);
            S.set(s.dir * (0.7 + 2.3 * h * this.R()) + this.R.sym(0.9), 0.5 + 1.7 * this.R(), this.R.sym(0.8) + near * this.R());
            this.throw(V, S, i ? PAPER : b.c, b.w * 0.92);
          }
        }
        // the pile that never gets smaller: it grows back from below
        if (b.up < 1 && s.fall > 2.6 + 1.6 * h && e < 0) b.up = Math.min(0.999, b.up + dt * 5);
        b.px = x;
        b.py = y;
        b.pz = z;
        const k = b.up;
        if (k <= 0) m.setMatrixAt(b.i, NONE);
        else {
          E.set(0, b.a, -lean * 0.42 * Math.pow(h, 0.5));
          m.setMatrixAt(b.i, M4.compose(V.set(x, y - 0.25 * (1 - k), z), Q.setFromEuler(E), S.set(b.w * k, b.t, b.d * k)));
        }
      }
      if (s.fall > 4.6 && e < 0) {
        s.fall = -1;
        for (const b of s.b) b.up = 1;
        s.lean = s.v = 0;
      }
    }
    m.instanceMatrix.needsUpdate = true;
  }
  moveLeaves(T, dt, e) {
    const m = this.sheets,
      light = smooth(0.8, 2.6, e), // in the end nothing falls any more
      drag = Math.exp(-dt * lerp(0.95, 1.5, light));
    this.leaves.forEach((l, i) => {
      if (!l.on) return;
      l.age += dt;
      const { p, v } = l;
      v.x += (0.9 * Math.sin(p.y * 1.3 + T * 0.9 + i) - light * p.z * 0.25) * dt;
      v.y += (lerp(-1.15, 0.5, light) + 0.8 * Math.sin(T * 1.6 + i * 1.7)) * dt;
      v.z += (0.7 * Math.cos(p.x * 1.1 - T * 0.7 + i) + light * p.x * 0.25) * dt;
      if (this.guest.flown) {
        // the sheep that jumps makes its way through the paper
        const g = this.guest.m.position,
          dx = p.x - g.x,
          dy = p.y - g.y,
          r = Math.hypot(dx, dy) + 0.01;
        if (r < 1.7 && p.z > g.z - 0.6) {
          v.x += (dx / r) * (1.7 - r) * 9 * dt;
          v.y += (dy / r) * (1.7 - r) * 9 * dt;
        }
      }
      v.multiplyScalar(drag);
      p.addScaledVector(v, dt);
      const spin = lerp(1, 0.25, light);
      l.r.x += l.w.x * dt * spin;
      l.r.y += l.w.y * dt * spin;
      l.r.z += l.w.z * dt * spin;
      if (p.y < -3.4 || p.z > 6.6) l.on = false;
      const k = l.s * Math.min(1, 0.6 + l.age * 2) * smooth(-3.4, -2.5, p.y);
      m.setMatrixAt(i, l.on ? M4.compose(p, Q.setFromEuler(l.r), S.setScalar(k)) : NONE);
    });
    m.instanceMatrix.needsUpdate = true;
  }
  moveThings(T, dt, e) {
    const w = this.u.uWob.value,
      sink = smooth(1, 5.5, e);
    this.desk.position.y = -0.9 * sink;
    this.desk.rotation.z = 0.035 * Math.sin(T * 0.7) * w + 0.16 * sink;
    this.glow.quaternion.copy(this.cam.quaternion);
    // the phone rings, and nobody can get hold of it
    const tel = this.tel,
      u = tel.userData;
    if (T > u.next && e < 0.5) {
      u.next = T + 3.1;
      ringing();
      u.ring = T;
    }
    const r = T - (u.ring ?? -9) < 0.95 ? 1 : 0;
    u.hop = Math.max(0, u.hop - dt * 1.9);
    u.now = lerp(u.now ?? 0, u.x, Math.min(1, dt * 6));
    tel.position.set(u.home.x + u.now, 0.55 * Math.sin(Math.PI * u.hop), u.home.z);
    tel.rotation.z = 0.05 * r * Math.sin(T * 47) * w;
    this.ear.position.y = r * (0.05 + 0.03 * Math.sin(T * 41));
    this.ear.rotation.z = 0.16 * r * Math.sin(T * 38) * w;
    // the clock: backwards, by fits and starts, faster and faster
    const s = 1 + 0.035 * Math.sin(T * 1.3) * w,
      n = T * (0.8 + 0.05 * T);
    this.clock.position.set(1.7 * this.wide - 0.15, lerp(4.7, 3.55, smooth(0.6, 1.5, this.cam.aspect)) - 0.4 * sink, -5.5);
    this.clock.scale.set(1.35 * s, 1.35 / s, 1);
    this.clock.rotation.z = 0.08 * Math.sin(T * 0.5) * w;
    const step = Math.floor(n) + smooth(0.7, 1, n % 1);
    this.hands[0].rotation.z = step * 0.9 + 0.4;
    this.hands[1].rotation.z = step * 0.21 - 1.2;
    if (Math.floor(n) !== this.beat) {
      this.beat = Math.floor(n);
      if (T > 1.5 && e < 2) tock(this.beat);
    }
  }
  moveGuest(T, dt, e) {
    const G = this.guest,
      { q, m } = G,
      fly = clamp((e - 1) / 3.4);
    m.visible = true;
    if (fly > 0) {
      // the last sheep of the night
      if (!G.flown) {
        G.flown = true;
        lullaby(0, 17, 1);
        leap();
      }
      const w = this.tan * this.cam.aspect * 6.2 + 0.9;
      G.size = 1.9;
      m.renderOrder = 6; // in front of the lamplight
      m.material.uniforms.uCut.value = -99;
      q.look = 1;
      q.stare = q.wide = false;
      m.position.set(lerp(-w, w, fly), 0.35 + 1.5 * Math.sin(Math.PI * fly), 1.7);
      m.rotation.set(0, 0, 0.26 * Math.cos(Math.PI * fly));
      m.visible = fly < 1;
    } else {
      const since = T - G.duck, // since it ducked
        up = T > 3 && !(since > 0 && since < 1.7) && e < 0.3 ? 1 : 0;
      if (up && G.up < 0.02) G.seat = (G.seat + 1) % SEATS.length;
      G.up += (up - G.up) * Math.min(1, dt * (up ? 2.6 : 11));
      G.size = 1.45;
      const seen = since < 0 && since > -1;
      q.look = seen && G.side ? G.side : null;
      q.stare = !q.look;
      q.wide = seen;
      const [x, y] = SEATS[G.seat];
      m.position.set(x, lerp(-1.1, y, G.up) + 0.03 * Math.sin(T * 1.3), -1.05);
      m.rotation.set(0, 0, 0.05 * Math.sin(T * 0.8));
      m.visible = G.up > 0.02;
    }
    if (!m.visible) return;
    m.scale.setScalar(G.size / 132);
    q.update(T, dt);
    if (fly > 0) {
      q.p.air = Math.sin(Math.PI * fly) ** 0.6;
      q.p.shut = 1;
    }
    q.draw(this.L.renderer, fly > 0 ? [-0.3, 1] : [1.12 - 0.4 - m.position.x, 0.6]);
  }
  // from its tower up to the eyes, a moment to read it, and past the ear
  movePages(T) {
    const a = this.cam.aspect,
      d = Math.max(1.35 / (2 * this.tan * 0.8), 1 / (2 * this.tan * a * 0.84)); // so far away it fits
    this.pages.forEach(({ m, ...p }, i) => {
      const t = T - (p.at ?? Infinity),
        q = this.pages[i];
      m.visible = t >= 0 && t < READ;
      if (!m.visible) return;
      if (q.t < 0) {
        q.t = 0;
        const s = p.tower;
        q.from.set(this.across(s) + s.dir * 0.8, s.y + s.h * 0.6, s.z);
        this.cam.worldToLocal(q.from);
        rustle(0, 1.3);
      }
      if (t > 0.95 && !q.said) {
        q.said = true;
        stamp();
      }
      const side = i % 2 ? -1 : 1,
        come = 1 - Math.pow(1 - clamp(t / 1.15), 3),
        go = Math.pow(clamp((t - 2.75) / (READ - 2.75)), 2.2),
        rest = t - 1.1,
        w = this.u.uWob.value;
      m.position.set(
        lerp(q.from.x, 0, come) + side * (0.02 * rest + go * d * this.tan * a * 2.6) + 0.35 * side * Math.sin(Math.PI * come) * (1 - come),
        lerp(q.from.y, 0, come) + 0.03 * Math.sin(t * 2.1) * w + go * 0.5,
        lerp(q.from.z, -d, come) + 0.03 * rest + go * d * 0.42,
      );
      const whirl = CALM ? 0.4 : 1;
      m.rotation.set(
        (1 - come) * 4.2 * whirl + 0.07 * Math.sin(t * 1.9) * w - go * 0.5,
        side * ((1 - come) * 3.1 * whirl - go * 1.1) + 0.1 * Math.sin(t * 1.4 + 1) * w,
        side * ((1 - come) * 1.6 * whirl + 0.05 + 0.03 * rest - go * 0.7),
      );
      const U = m.material.uniforms;
      U.uK.value = 0.12 + 0.5 * (1 - come) + 0.7 * go;
      U.uFl.value = 0.025 + 0.07 * (1 - come) + 0.08 * go;
      U.uA.value = smooth(0, 0.15, t) * smooth(READ, READ - 0.3, t);
    });
  }
  // back to the dark, where nobody is there to look
  close() {
    this.over = true;
    quiet(0.28, 2);
    this.rt.dispose();
    this.puffs.geometry.dispose();
    for (const o of this.bin) o.dispose();
    if (this.L.dream === this) this.L.dream = null;
  }
}
