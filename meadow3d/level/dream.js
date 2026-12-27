// The first dream: work, and it is the player's own: their name stands on the desk. At first it is calm. A desk in the middle of nowhere,
// a lamp, crooked towers of paper, an empty chair that waits. Whoever takes the chair (sit) goes on doing what they did all evening:
// sheep jump, the player taps (count). But now each brings a sheet of paper, every tap is a stamp, DONE, and for every one that is done
// two more come (WAVES). The last sheet comes without a sheep: a child has drawn it. The hand is already moving, and it stamps LATER.
// Then everything falls, and weighs nothing. Nobody explains it. The drawing is meant to come back on the last night (drawing()).
// Behind the desk sits the sheep with the nightcap. It ducks when a tower falls, and in the end it jumps once more, slowly and sound asleep.
// Whoever does nothing sees it all the same: after a while the chair comes by itself. The player looks at it through a hole in the clouds (Rim).
// It begins once the eyes are shut (sleep.js), lasts about half a minute, and leaves the player asleep. Called by the story: `# fx: dream`.
import * as THREE from 'three';
import { LivingSheep } from '../sheeplife.js';
import { putOn } from './gifts.js';
import { CALM } from './bounds.js';
import { clamp, lerp, smooth, rng } from './util.js';
import { dreamHum, tumble, rustle, stamp, ringing, tock, baa, lullaby, leap, seat, squelch } from './sound.js';
import { quiet } from './audio.js';
import { keep } from './keep.js';

const FLOOR = -2.4; // where the towers stand, in the mist
// the towers: [x, z, where they begin, how high]
const TOWERS = [
  [-3.1, 0.7, FLOOR, 4.5],
  [3.3, 0.3, FLOOR, 5.3],
  [-2.2, -2, FLOOR, 6.3],
  [2.4, -2.4, FLOOR, 4.7],
  [-5.2, -1.4, FLOOR, 5.6],
  [5.6, -1.8, FLOOR, 6.6],
  [-0.78, -0.22, 0, 1.45],
  [0.05, -0.38, 0, 0.75],
  [-3.5, 2.3, FLOOR, 2],
  [2.3, 2.2, FLOOR, 2.3],
];
const SHEETS = 220; // so many can be in the air
// the sheep: when each jumps, in seconds after the player sat down. One, then two, then four
const WAVES = [2.2, 4.5, 5.35, 7.3, 8.05, 8.8, 9.55],
  JUMP = 2, // seconds one jump takes
  LAST = 12.2; // the drawing comes
const ALONE = 9; // so long the chair waits; then it comes by itself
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
const solidVert = /* glsl */ `${WARP} uniform float uInk, uNear; attribute vec3 aCol; varying vec3 vP, vCol, vL;
void main(){
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
    m = m * instanceMatrix; vCol = aCol;
  #endif
  vL = position; vec3 size = vec3(length(m[0]), length(m[1]), length(m[2]));
  vec3 p = position + uInk * normalize(position + 1e-4) * vec3(1.6) / max(size, .02);
  vP = (m * vec4(p, 1.)).xyz; if (uNear < .5) vP = warp(vP);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}`;
const solidFrag = /* glsl */ `${LIGHT} uniform vec3 uCol; uniform float uInk, uPile, uNear; varying vec3 vCol, vL;
void main(){ // uNear: held before the eyes, where there is no mist
  if (uInk > 0.) { vec3 k = vec3(.075, .06, .20); gl_FragColor = vec4(uNear > 0. ? k : mist(k), 1.); return; }
  vec3 n = flatN(), c = uCol;
  if (uPile > 0.) { // a bundle of paper, some of them in a coloured cover: the pages show at the sides
    c = vCol;
    if (abs(vL.y) < .495) { c = vec3(.95, .90, .80) * (.80 + .20 * step(.45, fract(vL.y * 3.))); if (vCol.b < .8 && abs(vL.y) > .3) c = vCol; }
  }
  c = lit(c, n); gl_FragColor = vec4(uNear > 0. ? c : mist(c), 1.);
}`;
// a thing with a picture on it, in the same light
const printVert = /* glsl */ `${WARP} varying vec3 vP; varying vec2 vUv;
void main(){ vUv = uv; vP = warp((modelMatrix * vec4(position, 1.)).xyz); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`;
const printFrag = /* glsl */ `${LIGHT} uniform sampler2D uMap; varying vec2 vUv;
void main(){ vec3 c = texture2D(uMap, vUv).rgb; gl_FragColor = vec4(mist(lit(c, flatN()) + c * .12), 1.); }`;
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
const pageFrag = /* glsl */ `uniform sampler2D uMap, uMark; uniform float uA, uOn; varying vec2 vUv; varying float vS;
void main(){
  vec2 q = gl_FrontFacing ? vUv : vec2(1. - vUv.x, vUv.y);
  vec3 c = gl_FrontFacing ? texture2D(uMap, q).rgb : vec3(.80, .76, .78);
  if (uOn > 0. && gl_FrontFacing) { vec4 k = texture2D(uMark, q); c = mix(c, k.rgb, k.a * uOn); }
  c *= vec3(.90, .87, .95) + vec3(.16, .13, .06) * clamp(vS * 1.4, -1.6, .7);
  vec2 e = min(vUv, 1. - vUv) * vec2(1., 1.35);
  c = mix(vec3(.10, .08, .25), c, smoothstep(.004, .010, min(e.x, e.y)));
  gl_FragColor = vec4(c, uA);
}`;
const skyFrag = /* glsl */ `uniform float uT, uAsp, uHeat; varying vec2 vUv;
void main(){
  vec2 p = (vUv - .5) * vec2(uAsp, 1.);
  float s = 0., a = .5; vec2 q = p * 2.2;
  for (int i = 0; i < 4; i++) { s += a * sin(q.x + uT * .16 + 1.7 * sin(q.y * 1.3 - uT * .11 + float(i))); q = mat2(1.5, 1.1, -1.1, 1.5) * q; a *= .5; }
  vec3 c = mix(vec3(.30, .25, .56), vec3(.085, .07, .25), smoothstep(-.35, .5, p.y));
  c = mix(c, mix(vec3(.50, .20, .40), vec3(.19, .05, .20), smoothstep(-.35, .5, p.y)), uHeat * .8);
  gl_FragColor = vec4(c + vec3(.055, .04, .085) * s, 1.);
}`;
const fullVert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
// the picture as a sleeper sees it: it swims, glows, and is only sharp where one looks
const lensFrag = /* glsl */ `uniform sampler2D uPic; uniform vec2 uU, uHole; uniform float uT, uWob, uShow, uClear; varying vec2 vUv;
void main(){ // uClear: at work, what has to be read is sharp up to the clouds
  vec2 p = vUv * 2. - 1.; float r = length(p);
  vec2 uv = vUv + uWob * vec2(sin(vUv.y * 7. + uT * .9), cos(vUv.x * 6. + uT * .7)) * .0045 * (.4 + r);
  float blur = smoothstep(.45 + .4 * uClear, 1.15 + .25 * uClear, r) * 3. + (1. - uShow) * 4.5;
  vec2 ca = p * .0045 * r;
  vec3 c = vec3(textureLod(uPic, uv + ca, blur).r, textureLod(uPic, uv, blur).g, textureLod(uPic, uv - ca, blur).b);
  vec3 ghost = textureLod(uPic, uv + uWob * vec2(sin(uT * .5), cos(uT * .37)) * .016, blur + 2.5).rgb;
  c = mix(c, ghost, (.14 + .25 * smoothstep(.4, 1., r)) * (1. - .75 * uClear));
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
const rimFrag = /* glsl */ `uniform float uShow, uHeat; varying vec2 vQ, vN; varying float vLay;
void main(){
  if (dot(vQ, vQ) > 1.) discard;
  float d = length(vQ), w = fwidth(d), t = dot(vQ, vN) * .5 + .5, in_ = max(0., -dot(vQ, vN) / max(d, .01));
  vec3 c = mix(mix(mix(vec3(.52, .45, .80), vec3(.64, .36, .62), uHeat), vec3(.20, .17, .44), smoothstep(0., .8, t)), vec3(.010, .024, .072), clamp(vLay * .42 + t * .35, 0., 1.));
  c += vec3(.40, .35, .38) * mix(vec3(1.), vec3(1.15, .75, .85), uHeat) * smoothstep(.86, .95, d) * in_ * max(0., 1. - .5 * vLay);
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
const FONT = 'Fredoka, ui-rounded, system-ui, sans-serif';
// text that never gets wider than w
const write = (x, text, px, py, size, w, font = FONT) => {
  x.font = `600 ${size}px ${font}`;
  x.font = `600 ${Math.min(size, (size * w) / x.measureText(text).width)}px ${font}`;
  x.fillText(text, px, py);
};
// a stamp, worn. bare: without paper under it
function press(x, word, ink, [px, py, turn], R, bare) {
  const [s, y] = canvas(760, 330);
  y.font = `600 150px ${FONT}`;
  const k = Math.min(1.12, 560 / y.measureText(word).width);
  y.translate(380, 165);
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
  y.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 260; i++) {
    y.globalAlpha = 0.25 + 0.6 * R();
    y.beginPath();
    y.arc(R.sym(350), R.sym(130), 0.8 + 3.2 * R() * R(), 0, 7);
    y.fill();
  }
  x.save();
  x.translate(px, py);
  x.rotate(turn);
  x.globalAlpha = 0.9;
  x.fillStyle = '#fbf3df';
  x.beginPath();
  x.roundRect(-330, -108, 660, 216, 30);
  if (!bare) x.fill();
  x.globalAlpha = 1;
  x.drawImage(s, -380, -165);
  x.restore();
}
// what a stamp leaves on a sheet
const SMALL = 0.75;
function mark(word, ink, y, R) {
  const [c, x] = canvas(760 * SMALL, 1026 * SMALL);
  x.scale(SMALL, SMALL);
  press(x, word, ink, [380, y, -0.12], R);
  return texture(c);
}
// a form: boxes to fill in, and handwriting that means nothing
function form(R) {
  const [c, x] = canvas(760 * SMALL, 1026 * SMALL);
  x.scale(SMALL, SMALL);
  x.fillStyle = '#fbf3df';
  x.fillRect(0, 0, 760, 1026);
  x.fillStyle = '#7a7fa8';
  x.fillRect(62, 70, 330 + 120 * R(), 34);
  x.fillRect(62, 132, 636, 5);
  x.strokeStyle = '#8b8fb5';
  x.lineWidth = 6;
  for (let y = 200; y < 960; y += 78) {
    x.strokeRect(62, y - 30, 34, 34);
    x.beginPath();
    x.moveTo(126, y);
    for (let p = 126, end = 420 + 270 * R(); p < end; p += 13) x.lineTo(p, y - 24 * R() * (R() < 0.15 ? 0 : 1));
    x.stroke();
  }
  return texture(c);
}
// a child has drawn it, with wax crayons: the sun, a small one and a sheep, and a big one with a bag, who is just leaving or just coming home
function drawing(R) {
  const [c, x] = canvas(760, 1026);
  x.fillStyle = '#fffaf0';
  x.fillRect(0, 0, 760, 1026);
  x.lineCap = x.lineJoin = 'round';
  // every line is drawn three times, and never quite in the same place
  const wax = (col, wide, ...lines) => {
    x.strokeStyle = col;
    for (const l of lines)
      for (let k = 0; k < 3; k++) {
        x.globalAlpha = 0.55;
        x.lineWidth = wide * (0.7 + 0.5 * R());
        x.beginPath();
        l.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a + R.sym(4), b + R.sym(4)));
        x.stroke();
      }
    x.globalAlpha = 1;
  };
  const ring = (a, b, r, q = r, n = 16) => Array.from({ length: n + 2 }, (_, i) => [a + r * Math.cos((i / n) * 6.28), b + q * Math.sin((i / n) * 6.28)]),
    fill = (a, b, r, q = r) => {
      // to and fro, over the edge here and there
      const l = [];
      for (let i = 0; i <= 14; i++) {
        const v = -1 + i / 7,
          u = Math.sqrt(Math.max(0, 1 - v * v)) * (i % 2 ? 1 : -1);
        l.push([a + r * u * 1.05, b + q * v]);
      }
      return l;
    };
  wax('#f5b52e', 13, ring(655, 330, 48), fill(655, 330, 42));
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7;
    wax('#f5b52e', 10, [[655 + 68 * Math.cos(a), 330 + 68 * Math.sin(a)], [655 + 100 * Math.cos(a), 330 + 100 * Math.sin(a)]]);
  }
  for (let i = 0; i < 30; i++) wax('#58a55c', 10, [[10 + i * 25.5, 960 + 14 * Math.sin(i)], [20 + i * 25.5, 890 + 22 * R()]]);
  // somebody: feet at (a, 905), so tall, in this colour, arms from the shoulders to there
  const body = (a, tall, col, ...arms) => {
    const y = 905 - tall,
      r = tall * 0.17;
    wax(col, 11, [[a, y + r * 2], [a, 905 - tall * 0.32]], fill(a, y + tall * 0.51, tall * 0.13, tall * 0.18));
    wax('#3b3566', 11, [[a, 905 - tall * 0.33], [a - tall * 0.12, 905]], [[a, 905 - tall * 0.33], [a + tall * 0.12, 905]]);
    for (const [u, v] of arms) wax('#3b3566', 11, [[a, y + tall * 0.42], [a + u, 905 - v]]);
    wax('#3b3566', 9, ring(a, y + r, r));
    wax('#3b3566', 9, [[a - r * 0.35, y + r * 0.8], [a - r * 0.35, y + r * 0.9]], [[a + r * 0.35, y + r * 0.8], [a + r * 0.35, y + r * 0.9]]);
    wax('#d2493f', 8, [-1, -0.5, 0, 0.5, 1].map((k) => [a + k * r * 0.5, y + r * (1.45 - 0.2 * k * k)]));
  };
  body(335, 235, '#e0584f', [-78, 200], [84, 196]);
  body(585, 440, '#4b7fd0', [-104, 226], [82, 190]);
  wax('#8a5a3a', 11, [[640, 716], [724, 716], [724, 782], [640, 782], [640, 716]], [[664, 714], [668, 698], [698, 698], [700, 714]]);
  // the sheep
  wax('#3b3566', 11, [[110, 850], [108, 905]], [[190, 850], [192, 905]]);
  x.fillStyle = '#fffaf0';
  x.beginPath();
  x.ellipse(150, 800, 84, 62, 0, 0, 7);
  x.fill();
  wax('#7d88b8', 9, Array.from({ length: 73 }, (_, i) => {
    const a = (i / 72) * 6.28,
      k = 1 + 0.13 * Math.abs(Math.sin(a * 4.5));
    return [150 + 80 * k * Math.cos(a), 800 + 58 * k * Math.sin(a)];
  }));
  wax('#5a3a2c', 10, ring(218, 784, 24, 30), fill(218, 784, 20, 26));
  // what it says, every letter for itself
  x.textAlign = 'center';
  [...'COME PLAY?'].forEach((l, i) => {
    x.save();
    x.translate(92 + i * 64, 178 + R.sym(15));
    x.rotate(R.sym(0.16));
    x.font = `600 ${94 + 16 * R()}px ${FONT}`;
    x.fillStyle = ['#d2493f', '#4b7fd0', '#58a55c', '#e08a2e', '#8d5bb5'][i % 5];
    x.fillText(l, 0, 0);
    x.restore();
  });
  return texture(c);
}
// the photo in the frame: one big, one small, and something white between them. More cannot be made out yet
function photo() {
  const [a, x] = canvas(22, 28),
    [c, y] = canvas(220, 280);
  const g = x.createLinearGradient(0, 0, 0, 28);
  g.addColorStop(0, '#8fc4e8');
  g.addColorStop(0.6, '#f2dcae');
  g.addColorStop(1, '#7fae7c');
  x.fillStyle = g;
  x.fillRect(0, 0, 22, 28);
  const spot = (px, py, rx, ry, col) => {
    x.fillStyle = col;
    x.beginPath();
    x.ellipse(px, py, rx, ry, 0, 0, 7);
    x.fill();
  };
  spot(7, 20, 3.4, 7, '#3c5a94');
  spot(7, 10.5, 2.4, 2.7, '#d9a482');
  spot(15.5, 22, 2.5, 5, '#d8565c');
  spot(15.5, 15.6, 2, 2.2, '#e0ad8a');
  spot(11.6, 22.5, 1.8, 1.5, '#ffffff');
  y.imageSmoothingQuality = 'high';
  y.drawImage(a, 0, 0, 220, 280);
  return texture(c);
}
// the sign on the desk
function sign() {
  const [c, x] = canvas(640, 150),
    g = x.createLinearGradient(0, 0, 640, 150);
  g.addColorStop(0, '#f4d48a');
  g.addColorStop(0.5, '#fff0c0');
  g.addColorStop(1, '#d9a95a');
  x.fillStyle = g;
  x.fillRect(0, 0, 640, 150);
  x.strokeStyle = '#7a5226';
  x.lineWidth = 7;
  x.strokeRect(13, 13, 614, 124);
  x.fillStyle = '#33205a';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  write(x, keep.name || 'Your name', 320, 80, 92, 560);
  return texture(c);
}
// the mug. There are n marks on it, round and wet, as if something held it that has no hands
function mugged(x, n) {
  x.fillStyle = '#dfe3f6';
  x.fillRect(0, 0, 1024, 330);
  for (let i = 0; i < n; i++) {
    const u = i / 9,
      r = 62 * (1 - 0.6 * u),
      px = 350 + 420 * u,
      py = 200 - 100 * u + 14 * Math.sin(u * 5) + (i % 2 ? -1.08 : 1.08) * r;
    x.fillStyle = 'rgba(120,70,150,.38)';
    x.strokeStyle = '#6b3b8c';
    x.lineWidth = 0.24 * r;
    x.beginPath();
    x.arc(px, py, r * 0.82, 0, 7);
    x.fill();
    x.stroke();
    x.fillStyle = '#4d2a70';
    x.beginPath();
    x.arc(px, py, r * 0.24, 0, 7);
    x.fill();
    x.strokeStyle = 'rgba(255,255,255,.8)';
    x.lineWidth = 0.1 * r;
    x.beginPath();
    x.arc(px, py, r * 0.62, 3.5, 4.7);
    x.stroke();
  }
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
    this.sat = Infinity; // when the player took the chair
    this.free = 0; // the next sheet to throw
    this.bin = []; // what has to be thrown away afterwards
    this.none = { value: 0 };
    this.done = 0; // sheets stamped
    this.still = CALM ? 0.25 : 1;
    this.u = {
      uT: { value: 0 },
      uWob: { value: this.still },
      uLamp: { value: new THREE.Vector3(0.62, 1.25, 0.35) },
      uGlow: { value: 1 },
      uClear: { value: 0 },
      uHeat: { value: 0 }, // 0 = calm, 1 = work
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
    this.tools();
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
          { uCol: { value: rgb(col) }, uInk: { value: ink }, uPile: { value: 0 }, uNear: this.none },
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
    const mug = (this.mug = new THREE.Group());
    mug.position.set(0.62, 0, 0.5);
    mug.userData = { rock: 0 };
    desk.add(mug);
    this.thing(can(0.147, 0.127, 0.31, 20), '#6a4632', mug, [0, 0.157, 0]);
    this.thing(new THREE.TorusGeometry(0.085, 0.024, 8, 16), '#dfe3f6', mug, [0.19, 0.16, 0]);
    const [mc, mx] = canvas(1024, 330);
    mugged(mx, 4);
    this.print3(new THREE.CylinderGeometry(0.152, 0.132, 0.32, 24, 1, true), texture(mc), mug, [0, 0.16, 0], [0, Math.PI, 0]);
    // whose desk it is
    const plate = (this.plate = new THREE.Group());
    plate.position.set(0.06, 0, 0.6);
    plate.userData = { rock: 0 };
    desk.add(plate);
    this.thing(box(0.86, 0.22, 0.07), '#5b3a2c', plate, [0, 0.12, 0], [-0.25, 0, 0]);
    this.print3(new THREE.PlaneGeometry(0.8, 0.185), sign(), plate, [0, 0.13, 0.044], [-0.25, 0, 0]);
    // a picture frame. It lies on its face
    const frame = (this.frameG = new THREE.Group());
    frame.position.set(-0.62, 0.03, 0.26);
    frame.userData = { up: 0, till: -1 };
    desk.add(frame);
    this.thing(box(0.4, 0.5, 0.035), '#c08a4a', frame, [0, 0.25, 0]);
    this.print3(new THREE.PlaneGeometry(0.31, 0.41), photo(), frame, [0, 0.25, 0.021], [0, 0, 0]);
    this.stool();
    // the phone
    const tel = (this.tel = new THREE.Group());
    tel.userData = { home: new THREE.Vector3(1.03, 0, 0.42), hop: 0, x: 0 };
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
  // a picture on a thing
  print3(g, map, to, [x, y, z], [a, b, c]) {
    const m = new THREE.Mesh(g, this.mat(printVert, printFrag, { uMap: { value: map } }));
    m.position.set(x, y, z);
    m.rotation.set(a, b, c);
    m.frustumCulled = false;
    to.add(m);
    this.bin.push(g, map);
  }
  // the chair. It hangs a little over the mist, turned to the player
  stool() {
    const c = (this.chair = new THREE.Group()),
      pad = (w, h, d) => new THREE.CapsuleGeometry(0.5, 0.001, 6, 18).scale(w, h, d),
      can = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);
    this.scene.add(c);
    this.thing(pad(0.84, 0.17, 0.78), '#ffc95e', c, [0, 0, 0]);
    this.thing(pad(0.74, 0.8, 0.17), '#ffc95e', c, [0, 0.62, -0.36], [-0.12, 0, 0]);
    this.thing(can(0.035, 0.035, 0.42), '#4a4470', c, [0, 0.14, -0.4], [-0.1, 0, 0]);
    this.thing(can(0.045, 0.045, 0.5), '#4a4470', c, [0, -0.3, 0]);
    for (const s of [-1, 1]) this.thing(new THREE.BoxGeometry(0.07, 0.05, 0.42), '#4a4470', c, [0.45 * s, 0.26, -0.05]);
    for (const s of [-1, 1]) this.thing(can(0.022, 0.022, 0.28, 6), '#4a4470', c, [0.45 * s, 0.12, -0.05]);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 2 * Math.PI;
      this.thing(new THREE.BoxGeometry(0.42, 0.05, 0.07), '#4a4470', c, [0.21 * Math.cos(a), -0.55, -0.21 * Math.sin(a)], [0, a, 0]);
      this.thing(new THREE.SphereGeometry(0.055, 8, 6), '#4a4470', c, [0.42 * Math.cos(a), -0.62, -0.42 * Math.sin(a)]);
    }
    // the lamp is behind it: without this it would be dark
    c.traverse((m) => m.isMesh && m.material.uniforms.uCol.value.multiplyScalar(1.5));
    // a light that asks somebody to sit down
    this.ask = new THREE.Mesh(
      new THREE.PlaneGeometry(2.7, 2.7),
      this.mat(
        'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        'uniform float uAsk; varying vec2 vUv; void main(){ float d = 1. - min(1., length(vUv * 2. - 1.)); gl_FragColor = vec4(vec3(1., .78, .46) * d * d * uAsk, 1.); }',
        { uAsk: { value: 0 } },
        { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false },
      ),
    );
    this.bin.push(this.ask.geometry);
    this.scene.add(this.ask);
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
          { uCol: { value: rgb('#ffffff') }, uInk: { value: ink }, uPile: { value: 1 }, uNear: this.none },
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
  tools() {
    const g = new THREE.PlaneGeometry(1, 1.35, 14, 18),
      forms = [form(this.R), form(this.R)],
      done = mark('DONE', '#2f8a5f', 560, this.R);
    this.later = mark('LATER', '#c2414b', 425, this.R);
    const own = drawing(this.R);
    this.bin.push(g);
    for (const map of [...forms, done, this.later, own]) {
      this.bin.push(map);
      this.L.renderer.initTexture(map);
    }
    const sheet = (map, sign) => {
      const m = new THREE.Mesh(
        g,
        this.mat(
          pageVert,
          pageFrag,
          { uMap: { value: map }, uMark: { value: sign }, uOn: { value: 0 }, uK: { value: 0 }, uFl: { value: 0 }, uA: { value: 1 } },
          { side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false },
        ),
      );
      m.visible = m.frustumCulled = false;
      m.renderOrder = 12;
      this.cam.add(m);
      return m;
    };
    // one jump: who, and with which sheet
    this.jumps = WAVES.map((at, i) => ({ at, i, page: sheet(forms[i % 2], done), hit: Infinity, from: new THREE.Vector3() }));
    this.own = sheet(own, this.later);
    // the stamp, close to the eyes, where there is no mist
    const near = { value: 1 },
      tool = (this.tool = new THREE.Group());
    this.thing(new THREE.BoxGeometry(0.9, 0.26, 0.5), '#d23c4c', tool, [0, 0.13, 0]);
    this.thing(new THREE.CylinderGeometry(0.07, 0.2, 0.42, 18), '#e9b44c', tool, [0, 0.46, 0]);
    this.thing(new THREE.SphereGeometry(0.19, 16, 12), '#e9b44c', tool, [0, 0.78, 0]);
    tool.traverse((m) => {
      if (!m.isMesh) return;
      const u = m.material.uniforms;
      u.uCol.value.multiplyScalar(1.7);
      u.uNear = near;
      if (u.uInk.value) u.uInk.value = 0.007;
      m.material.transparent = true; // drawn after the sheets, which lie farther away
      m.renderOrder = 20;
    });
    tool.visible = false;
    this.cam.add(tool);
  }
  // a sheep in here is a picture on a plane
  sheep(o, order = 0) {
    const q = new LivingSheep({ size: 132, px: 5, face: 0, look: 0, leap: 0.3, calm: true, nap: false, ...o });
    if (o.hat) {
      putOn(q, o.hat);
      q.grow();
    }
    const g = new THREE.PlaneGeometry(q.w, q.h),
      m = new THREE.Mesh(
        g,
        this.mat(
          'varying vec2 vUv; varying float vY; void main(){ vUv = uv; vY = (modelMatrix * vec4(position, 1.)).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
          // nothing of it shows below uCut
          'uniform sampler2D uMap; uniform float uCut; varying vec2 vUv; varying float vY; void main(){ if (vY < uCut) discard; vec4 c = texture2D(uMap, vUv); gl_FragColor = vec4(c.rgb * vec3(.93, .84, 1.), c.a); }',
          { uMap: { value: q.rt.texture }, uCut: { value: order ? -99 : 0 } },
          { transparent: true, premultipliedAlpha: true, depthWrite: false },
        ),
      );
    m.frustumCulled = m.visible = false;
    m.renderOrder = order;
    this.scene.add(m);
    this.bin.push(g, q);
    return { q, m };
  }
  // the sheep that has just said good night
  visitor() {
    this.guest = { ...this.sheep({ seed: 12, hat: 'hat:night' }), up: 0, seat: 1, duck: -9 };
    // and those that jump; never more than three are in the air
    this.flock = [0, 1, 2].map((i) => this.sheep({ seed: 3 + 4 * i, look: i, px: 4 }, 7));
  }

  // ---- what happens
  // the player sits down to work
  sit() {
    if (this.sat < Infinity) return;
    this.sat = this.T;
    this.tel.userData.next = this.T + 0.9;
    seat();
  }
  // a tap, as all evening: the sheep that has been in the air longest is counted. But here it is a stamp
  count() {
    const w = this.T - this.sat,
      j = this.jumps.find((j) => j.hit === Infinity && w > j.at + 0.12 * JUMP && w < j.at + JUMP);
    if (j) this.struck(j);
    else if (w > LAST && this.job !== 'later') this.soon = true;
    return !!j || w > LAST;
  }
  struck(j) {
    j.hit = this.T;
    j.from.copy(j.page.position);
    j.page.material.uniforms.uOn.value = 1;
    this.hit = this.T;
    // the lullaby plays on, and each time it is a little more out of tune
    lullaby(this.done, 17, 0, 0.09 * this.done);
    this.done++;
    stamp(0.95);
    // done; two more
    for (const k of [-1, 1]) {
      V.set(k * (0.5 + this.R()) * this.wide, 2.6 + this.R(), 0.2 + this.R());
      this.throw(V, S.set(this.R.sym(0.7), -0.6, this.R.sym(0.4)), PAPER, 0.7);
    }
    for (const s of this.towers) s.v += this.R.sym(0.5);
  }
  tip(s, dir) {
    if (s.fall >= 0) return;
    s.fall = 0;
    s.dir = dir || s.dir;
    s.flown = false;
    this.fell++;
    tumble(s.x / 6, s.h / 6);
    this.guest.side = Math.sign(s.x);
    this.scare(0.75);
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
  // a finger at (x, y) on the screen: it counts; and if there is nothing to count, a tower tips away from it, the phone flees, sheets in the air are blown aside
  touch(x, y) {
    if (this.T < 2.2) return;
    const { W, H } = this.L,
      on = (v) => {
        const d = v.applyMatrix4(this.cam.matrixWorldInverse).z;
        v.applyMatrix4(this.cam.projectionMatrix);
        return { x: ((v.x + 1) / 2) * W, y: ((1 - v.y) / 2) * H, k: H / (2 * this.tan * -d), d: -d };
      };
    if (this.count()) return;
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
    const near = (o, h, r) => {
      const q = on(o.getWorldPosition(V));
      return Math.hypot(q.x - x, q.y - h * q.k - y) < Math.max(26, r * q.k);
    };
    if (this.sat === Infinity && near(this.chair, 0.35, 0.72)) return this.sit();
    if (near(this.mug, 0.16, 0.24)) {
      this.mug.userData.rock = 1;
      return squelch();
    }
    if (near(this.frameG, 0.1, 0.26)) {
      this.frameG.userData.till = this.T + 3.4;
      return tock(1);
    }
    if (near(this.plate, 0.12, 0.3)) {
      this.plate.userData.rock = 1;
      return tock(0);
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
    if (hit && this.sat === Infinity) {
      // nobody works here yet: it only sways, and one sheet comes down
      const { s, dir } = hit,
        b = s.b.at(-1);
      s.v += (dir || 1) * 0.9;
      this.throw(V.set(b.px, b.py + 0.1, b.pz), S.set((dir || 1) * 1.3, 0.7, 0.9), PAPER, b.w * 0.9);
      rustle(clamp(s.x / 5, -1, 1), 0.5);
    } else if (hit) this.tip(hit.s, hit.dir);
    else for (const s of this.towers) s.v += this.R.sym(0.5); // it goes through everything
  }
  // the space bar
  key() {
    if (this.T < 2.2) return;
    if (this.sat === Infinity) this.sit();
    else this.count();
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
    const w = T - this.sat, // seconds at work
      done = 0.25 + 0.75 * (this.done / WAVES.length);
    this.zeal = (this.zeal ?? 0) + (done - (this.zeal ?? 0)) * Math.min(1, dt * 0.9);
    const heat = smooth(0, 3, w) * this.zeal * (1 - 0.6 * smooth(LAST - 1, LAST + 0.5, w)) * (1 - smooth(0.6, 3.2, e));
    this.heat = heat;
    const u = this.u,
      show = smooth(0.7, 2.6, T) * smooth(END - 0.7, END - 2.6, e);
    u.uT.value = T;
    u.uHeat.value = 0.72 * heat;
    u.uClear.value = smooth(1, 3, w) * (1 - smooth(0, 1.5, e));
    u.uWob.value = this.still * lerp(0.6, 1.35, heat);
    u.uShow.value = show;
    // the hole breathes; it opens at the beginning, and the clouds close over it in the end
    const open = lerp(0.12, 0.92 - 0.07 * heat, smooth(0.7, 3.2, T)) * lerp(1, 0.05, smooth(1.8, END - 0.6, e)) * (1 + 0.018 * u.uWob.value * Math.sin(T * 1.1));
    u.uHole.value.copy(u.uU.value).multiplyScalar(open);
    u.uGlow.value = (1 - 0.75 * smooth(1.5, 4.5, e)) * (1 - 0.5 * this.gloom()) * (1 + (0.02 + 0.12 * heat) * Math.sin(T * 7) * Math.sin(T * 2.3));

    // nobody does anything? Then it does itself
    if (this.sat === Infinity && T > ALONE) this.sit();
    if (e > 0) {
      const n = Math.floor(e / 0.22);
      if (n < this.towers.length) this.tip(this.towers[(n * 7) % this.towers.length]);
    }
    this.look(T, e);
    this.moveTowers(T, dt, e);
    this.moveLeaves(T, dt, e);
    this.moveThings(T, dt, e);
    this.moveGuest(T, dt, e);
    this.moveFlock(T, dt, w, e);
    this.moveOwn(T, dt, w, e);

    const r = this.L.renderer;
    r.setRenderTarget(this.rt);
    r.clear();
    r.render(this.scene, this.cam);
    r.setRenderTarget(null);
    r.render(this.lens, this.flat);
    return true;
  }
  // the light sinks once it says LATER
  gloom() {
    return smooth(0.2, 1.4, this.T - (this.put ?? Infinity)) * (1 - smooth(0, 0.8, this.T - this.end));
  }
  look(T, e) {
    const at = smooth(0.1, 1.8, T - this.sat) * (1 - smooth(0.2, 2.6, e)), // on the chair, close to the desk
      jolt = 0.05 * Math.exp(-7 * Math.max(0, T - (this.hit ?? -9))) * Math.sin(T * 60) * this.still,
      c = this.cam,
      w = this.u.uWob.value,
      off = Math.max(0, e);
    c.position.set(
      0.35 * Math.sin(T * 0.31) * w * (1 - 0.6 * at),
      lerp(1.75, 1.45, at) + 0.16 * Math.sin(T * 0.43) * w * (1 - 0.6 * at) + 0.12 * off + jolt,
      lerp(8.6 - 1.5 * smooth(0.5, 9, T), lerp(5.3, 4.5, smooth(0.6, 1.5, c.aspect)), at) + 0.1 * off,
    );
    c.lookAt(0.1 * Math.sin(T * 0.23), lerp(0.95, lerp(0.45, 0.8, smooth(0.6, 1.5, c.aspect)), at) + 0.16 * off + jolt, 0);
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
    const taller = 1 + 0.32 * this.heat;
    for (const s of this.towers) {
      const X = this.across(s) * (s.y === 0 ? 1 : 1 - 0.07 * this.heat);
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
          y = s.y + b.y * (s.y === 0 ? 1 : taller) - Math.abs(lean) * hh * 0.3 * Math.min(1, Math.abs(lean)),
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
          m.setMatrixAt(b.i, M4.compose(V.set(x, y - 0.25 * (1 - k), z), Q.setFromEuler(E), S.set(b.w * k, b.t * (s.y === 0 ? 1 : taller), b.d * k)));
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
      if (p.y < -3.4 || p.z > this.cam.position.z - 0.7) l.on = false;
      const k = l.s * Math.min(1, 0.6 + l.age * 2) * smooth(-3.4, -2.5, p.y) * smooth(0.7, 1.5, this.cam.position.z - p.z);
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
    if (T > (u.next ?? Infinity) && e < 0.5) {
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
    for (const [o, side] of [
      [this.mug, 0.35],
      [this.plate, 0.12],
    ]) {
      o.userData.rock *= Math.exp(-dt * 3);
      o.rotation.z = side * o.userData.rock * Math.sin(T * 13);
    }
    {
      const f = this.frameG,
        d = f.userData;
      d.up += ((T < d.till ? 1 : 0) - d.up) * Math.min(1, dt * (T < d.till ? 5 : 9));
      f.rotation.x = lerp(Math.PI / 2, -0.2, d.up);
      f.rotation.y = 0.25 * d.up;
    }
    // the chair turns to the player and waits; then it rolls under them
    const on = smooth(0, 0.8, T - this.sat),
      wait = smooth(2.6, 4.5, T) * (1 - on);
    this.chair.position.set(
      lerp(-0.72 - 0.45 * smooth(0.6, 1.5, this.cam.aspect), 0, on),
      -0.62 + 0.035 * Math.sin(T * 1.2) * w - 1.5 * smooth(0.5, 1.5, T - this.sat),
      lerp(1.75, 3.4, on),
    );
    this.chair.rotation.y = 0.45 + 0.32 * Math.sin(T * 0.75) * w * (1 - on) + 2.7 * on;
    this.chair.visible = T - this.sat < 1.6;
    this.ask.position.copy(this.chair.position).add(V.set(0, 0.35, -0.55));
    this.ask.material.uniforms.uAsk.value = wait * (0.75 + 0.3 * Math.sin(T * 2.4));
    // the clock: it takes its time. Then backwards, by fits and starts, faster and faster
    const s = 1 + 0.035 * Math.sin(T * 1.3) * w;
    this.time = (this.time ?? 3) + dt * (this.sat === Infinity ? -0.5 : 0.6 + 2.2 * this.heat);
    const n = this.time;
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
      q.stare = q.wide = q.down = q.sad = false;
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
      q.look = seen && G.side ? G.side : this.sat === Infinity && T > 4.6 && T % 3.4 < 1.9 ? -1 : null; // to the tower, or to the empty chair
      q.stare = !q.look;
      q.wide = seen;
      const own = T - this.sat - LAST;
      if (own > 0 && !seen) {
        // it has seen the drawing, too
        q.stare = false;
        q.look = 0;
        q.sad = T > (this.put ?? Infinity);
      }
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
  // the sheep jump over the desk, one after the other, each with a sheet in its mouth
  moveFlock(T, dt, w, e) {
    for (const f of this.flock) f.m.visible = false;
    const half = this.tan * this.cam.aspect * 3.9 + 0.9, // half as wide as what can be seen where they jump, and a bit
      size = lerp(1.15, 1.45, smooth(0.5, 1.4, this.cam.aspect)),
      face = this.cam.aspect * this.tan, // half the picture, one step away
      d = Math.max(1.35 / (2 * this.tan * 0.56), 1 / (2 * face * 0.62)); // so far away a stamped sheet can be read
    for (const j of this.jumps) {
      const t = (w - j.at) / JUMP,
        f = this.flock[j.i % 3],
        { page } = j,
        U = page.material.uniforms,
        hit = T - j.hit;
      if (t > 0 && !j.up) {
        j.up = true;
        leap();
      }
      if (t > 0 && t < 1) {
        const { q, m } = f;
        // nobody taps? The hand has done it so often that it does it alone
        if (t > 0.62 && j.hit === Infinity) this.struck(j);
        m.visible = true;
        m.scale.setScalar(size / 132);
        m.position.set(lerp(-half, half, t), 0.2 + 1.05 * Math.sin(Math.PI * t), 0.9);
        m.rotation.z = 0.3 * Math.cos(Math.PI * t);
        q.look = 1;
        q.wide = hit > 0 && hit < 0.5;
        q.sad = j.i > 2;
        q.update(T, dt);
        q.p.air = Math.sin(Math.PI * t) ** 0.6;
        q.draw(this.L.renderer, [-0.3, 1]);
        if (!(hit > 0)) {
          this.cam.worldToLocal(page.position.set(m.position.x + 0.5 * size, m.position.y - 0.12 * size, 0.95));
          page.scale.setScalar(0.5 * size);
          page.rotation.set(0, -0.2, m.rotation.z - 0.1 + 0.08 * Math.sin(T * 9));
          U.uK.value = 0.12;
          U.uFl.value = 0.05;
        }
      }
      page.visible = t > 0 && !(hit > 1.05);
      if (hit >= 0 && page.visible) {
        // it comes up to the eyes, and is swept away
        const k = 1 - Math.pow(1 - clamp(hit / 0.16), 3),
          go = Math.pow(clamp((hit - 0.5) / 0.55), 2);
        page.position.set(
          lerp(j.from.x, 0, 0.75 * k) + go * (j.i % 2 ? -1 : 1) * d * face * 2.4,
          lerp(j.from.y, -0.02 * d, k) + go * 0.7,
          lerp(j.from.z, -d, k) - 0.12 * Math.exp(-14 * hit),
        );
        page.scale.setScalar(lerp(0.5 * size, 1, k));
        page.rotation.set(-0.4 * go, go * (j.i % 2 ? 0.9 : -0.9), (j.i % 2 ? 0.05 : -0.05) + go * 0.8);
        U.uK.value = 0.08 + 0.6 * go;
        U.uFl.value = 0.01 + 0.06 * go;
        page.renderOrder = 12 + j.i * 0.1;
      }
    }
    if (e > 0) for (const j of this.jumps) j.page.visible = false;
  }
  // the last sheet: down it comes like a leaf, there is time to see what it is, and then the hand moves
  moveOwn(T, dt, w, e) {
    const { own, tool } = this,
      t = w - LAST,
      U = own.material.uniforms,
      A = this.tan * this.cam.aspect,
      d = Math.max(1.35 / (2 * this.tan * 0.7), 1 / (2 * A * 0.72)),
      D = 2.1,
      size = Math.min(0.42 * this.tan, 0.62 * A) * D,
      SLOW = 0.75; // so long the hand needs for this one
    if (t > 0 && !this.came) {
      this.came = true;
      rustle(0, 0.7);
    }
    if (this.hand === undefined && t > (this.soon ? 2.4 : 3.2)) this.hand = T;
    if (this.put === undefined && T > this.hand + SLOW) {
      this.put = this.hit = T;
      this.job = 'later';
      U.uOn.value = 1;
      stamp(1.15);
    }
    if (this.end === Infinity && T > this.put + 2.1) this.end = T;
    own.visible = t > 0 && e < 1.6;
    if (own.visible) {
      const k = smooth(0, 1.5, t),
        go = Math.max(0, e) ** 2,
        kick = Math.exp(-10 * Math.max(0, T - (this.put ?? Infinity))) || 0;
      own.position.set(0.5 * (1 - k) * Math.sin(t * 3.4) * A * d, lerp(1.7, 0.03, k) * this.tan * d - go * 1.1, -d - 0.12 * (this.put ? kick : 0));
      own.rotation.set(-0.5 * (1 - k) - 0.3 * go, 0.05 * Math.sin(T * 0.9), 0.4 * (1 - k) * Math.cos(t * 3.4) - 0.03 + 0.14 * go);
      U.uK.value = 0.07 + 0.35 * (1 - k);
      U.uFl.value = 0.006 + 0.04 * (1 - k);
      U.uA.value = smooth(0, 0.3, t) * smooth(1.6, 0.9, e);
    }
    // the stamp: in its place below, or on the paper
    const show = smooth(1, 1.9, w) * (1 - smooth(0.9, 1.6, T - (this.put ?? Infinity)));
    tool.visible = show > 0.01;
    if (!tool.visible) return;
    const last = this.jumps.findLast((j) => j.hit < Infinity),
      h = T - (last?.hit ?? -9);
    let k = 1 - smooth(0.06, 0.3, h),
      y = -0.02 * d;
    if (this.hand !== undefined) {
      const q = clamp((T - this.hand) / SLOW);
      k = this.put === undefined ? q * q : 1 - smooth(0.35, 0.95, T - this.put);
      y = 0.03 * this.tan * d + 0.1; // over the big one's face; the small one goes on waving
    }
    tool.position.set(0.1 * size * (1 - k), lerp(-0.84 * this.tan * D - (1 - show) * 2 * size, (y * D) / d - 0.15 * size, k), -D + 0.1 * k);
    tool.rotation.set(0.3, 0.12 * (1 - k), 0.04 * Math.sin(T * 1.7) * (1 - k));
    tool.scale.setScalar(size);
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
