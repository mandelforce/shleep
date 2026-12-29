// The fourth dream, for the night after the search for Benjamin: the way home. The player sits in a train, opposite a bench of sheep that all look
// at their phones. Only one looks out of the window. It is damp, and has a fishing rod. "Next stop: Home." There it is, a lit window, and two who
// wave; and the train goes past. Then the same house comes again, nearer. There is a button for those who want to get off: "Your wish is important
// to us." The third time a bell rings, and the train does stop. The doors stay shut. The damp sheep opens the window and is gone. It looks back once:
// is anybody coming? The night comes in. In the house somebody small draws a sheep on the pane. Nobody says who is who. Whoever does nothing sees it all the same. `# fx: dream train`.
import * as THREE from 'three';
import { Slumber, canvas, texture, FONT } from './slumber.js';
import { LivingSheep } from '../sheeplife.js';
import { RoundSheep } from '../sheepround.js';
import { clamp, lerp, smooth } from './util.js';
import { rail, brake, sash, ding, jingle, leap, squelch, tock, lullaby } from './sound.js';
import { keep } from './keep.js';

// what the display over the window says
const SAYS = {
  home: 'Next stop: Home.',
  thanks: 'Thank you for your patience, @name.',
  wish: 'Your wish is important to us.',
  again: 'Your wish is still important to us.',
  window: 'Please do not use the window.',
  soon: 'Doors open soon.',
  when: 'Soon.',
};
const words = (what) => SAYS[what].replace(', @name', keep.name ? ', ' + keep.name : '');
// the picture is 1000 units high, its middle is 0, 0; y goes up. The same house comes three times: when, and how near
const PASS = [
    { at: 4.4, k: 0.66 },
    { at: 11.8, k: 0.84 },
    { at: 19.2, k: 1.08 },
  ],
  CROSS = 4.6, // seconds from one side of the window to the other
  LINES = [[2.9, 'home'], [8.8, 'thanks'], [11.4, 'home'], [16.2, 'thanks'], [18.8, 'home']];
// after the train has stopped, in seconds: the window goes down, the leap, the display, the drawing, the last words, the end
const OPEN = 0.9,
  LEAP = 2.3,
  RULE = 4.6,
  DRAW = 7.6,
  SOON = 12,
  OVER = 16;
const AWAY = 2.2, // the way it looks: half its back to us, and one ear
  PANE = [-20, 96, 230, 196], // the lit window of the house: middle, size
  BEAT = 1.24; // of the wheels

const planeVert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const picFrag = 'uniform sampler2D uMap; uniform vec4 uTint; varying vec2 vUv; void main(){ vec4 c = texture2D(uMap, vUv); gl_FragColor = vec4(c.rgb * uTint.rgb, c.a) * uTint.a; }';
// the night outside: the meadow of the game goes by. uWin = the window (left, bottom, width, height), uX = how far the train has gone
const landFrag = /* glsl */ `uniform float uT, uX; uniform vec4 uWin; varying vec2 vUv;
float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float hill(float x, float a, float s){ return a * (.55 * sin(x * .0031 + s) + .3 * sin(x * .0073 + s * 2.) + .15 * sin(x * .0167 + s * 5.)); }
float trees(float x, float w, float s){ float i = floor(x / w), f = fract(x / w) - .5, r = h1(i + s); return r < .55 ? 0. : (.6 + .8 * h1(i * 3. + s)) * w * .62 * sqrt(max(0., .25 - f * f)) * 2.; }
void main(){
  vec2 p = vUv * uWin.zw; float H = uWin.w, y = p.y / H, x = p.x + uWin.x;
  vec3 c = mix(vec3(.19, .27, .60), vec3(.035, .075, .29), smoothstep(.3, 1., y));
  vec2 g = p / 34., i = floor(g), f = fract(g) - .5; float q = h(i), k = fract(q * 57.3);
  c += step(.80, q) * smoothstep(.11, .02, length(f - .6 * (vec2(k, fract(k * 31.)) - .5))) * (.5 + .4 * sin(uT * (1. + k) + q * 40.)) * vec3(.7, .78, 1.) * smoothstep(.4, .6, y);
  float X = x + uX * .10, e = (.50 + hill(X, .07, 1.)) * H; c = mix(c, vec3(.17, .25, .54), smoothstep(1.5, -1.5, p.y - e));
  X = x + uX * .24; e = (.41 + hill(X, .07, 4.)) * H + trees(X, 46., 3.) * .7; c = mix(c, vec3(.10, .20, .43), smoothstep(1.5, -1.5, p.y - e));
  X = x + uX * .55; e = (.33 + hill(X, .035, 2.)) * H + trees(X, 110., 8.) * .75; c = mix(c, vec3(.07, .20, .34), smoothstep(1.5, -1.5, p.y - e));
  X = x + uX; e = (.285 + hill(X, .012, 6.)) * H; float t = clamp(p.y / e, 0., 1.);
  c = mix(c, mix(vec3(.045, .19, .25), vec3(.10, .34, .36), t * t), smoothstep(1.5, -1.5, p.y - e));
  gl_FragColor = vec4(c, 1.);
}`;
// right beside the rails: grass and a fence, too fast to be seen well
const nearFrag = /* glsl */ `uniform float uX, uV; uniform vec4 uWin; varying vec2 vUv;
float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
void main(){
  vec2 p = vec2(vUv.x * uWin.z + uWin.x + uX * 1.9, vUv.y * uWin.w * .3); float s = uV * 26. + 1.;
  float a = 0.; vec3 c = vec3(0.);
  float rails = smoothstep(4.5, 3.5, abs(p.y - 58. - 2. * sin(p.x * .01))) + smoothstep(4.5, 3.5, abs(p.y - 36.));
  float f = abs(fract(p.x / 210.) - .5) * 210., post = smoothstep(8. + s, 8. - min(s, 7.), f) * step(p.y, 74.) * 8. / (8. + s * .5);
  a = clamp(max(rails, post), 0., 1.); c = mix(vec3(.17, .22, .44), vec3(.24, .30, .55), step(.5, post));
  float w = p.x / 9., blade = 14. + 15. * mix(h1(floor(w)) * (1. - abs(fract(w) - .5) * 1.6), .35, min(1., uV * 1.6)) + 5. * sin(p.x * .02);
  float g = smoothstep(1.5, -1.5, p.y - blade); c = mix(c, vec3(.025, .12, .18), g); a = max(a, g);
  gl_FragColor = vec4(c * a, a);
}`;
// the glass: a lamp of the carriage in it, and breath along its lower edge
const glassFrag = /* glsl */ `uniform vec4 uWin; varying vec2 vUv;
void main(){
  vec2 p = vUv; float x = p.x * uWin.z / uWin.w, d = fract((x + p.y * .42) * .62 + .1);
  float a = .085 * smoothstep(.0, .02, d) * smoothstep(.30, .28, d) + .05 * smoothstep(.34, .36, d) * smoothstep(.42, .40, d) + .16 * smoothstep(.22, 0., p.y) + .03;
  gl_FragColor = vec4(vec3(.70, .78, 1.) * a, a * .8);
}`;
const glowFrag = /* glsl */ `uniform vec3 uC; uniform float uA; varying vec2 vUv; void main(){ float r = length(vUv - .5) * 2.; gl_FragColor = vec4(uC * uA * exp(-r * r * 3.4) * smoothstep(1., .6, r), 0.); }`;

// ---- painting
const box = (x, a, b, w, h, r, col) => {
  x.fillStyle = col;
  x.beginPath();
  x.roundRect(a, b, w, h, r);
  x.fill();
};
const fade = (x, y0, y1, ...cols) => {
  const g = x.createLinearGradient(0, y0, 0, y1);
  cols.forEach((c, i) => g.addColorStop(i / (cols.length - 1), c));
  return g;
};
// the house, 600 x 560, its foot at the lower edge. The pane itself is drawn all the time (pane())
function cottage(x) {
  const line = '#1a1740';
  x.lineJoin = x.lineCap = 'round';
  x.strokeStyle = line;
  x.lineWidth = 9;
  const path = (d, col) => {
    const p = new Path2D(d);
    x.fillStyle = col;
    x.fill(p);
    x.stroke(p);
  };
  path('M418 40 L472 40 L470 180 L420 180Z', '#6d5590');
  path('M408 26 L482 26 L480 48 L410 48Z', '#8a6cab');
  path('M92 250 C94 360 90 470 96 552 L508 552 C512 450 506 350 510 250Z', fade(x, 250, 552, '#b9a7d6', '#8f82c0'));
  path('M36 268 C110 190 180 120 262 62 Q300 40 338 62 C420 122 490 190 566 268 Q560 292 536 288 L66 288 Q42 292 36 268Z', fade(x, 50, 290, '#7d5aa0', '#51407f'));
  x.strokeStyle = 'rgba(26,23,64,.35)';
  x.lineWidth = 6;
  for (const [y, a, b] of [[230, 120, 480], [178, 180, 420], [126, 238, 362]]) {
    x.beginPath();
    for (let q = a; q < b; q += 40) x.arc(q + 20, y, 20, Math.PI, 0, true);
    x.stroke();
  }
  // a door, with a small pair of boots beside it
  x.strokeStyle = line;
  x.lineWidth = 8;
  path('M420 552 L420 410 Q420 366 456 366 Q492 366 492 410 L492 552Z', '#5c4687');
  box(x, 430, 470, 11, 11, 6, '#ffd98a');
  for (const a of [372, 394]) path(`M${a} 520 L${a + 13} 520 L${a + 13} 538 L${a + 20} 552 L${a - 2} 552Z`, '#e2504a');
  // round the window
  const [a, b, w, h] = PANE,
    l = 300 + a - w / 2,
    t = 560 - 20 - b - h / 2 - 20;
  box(x, l - 17, t - 17, w + 34, h + 34, 16, line);
  box(x, l - 10, t - 10, w + 20, h + 20, 12, '#efe6fb');
  path(`M${l - 26} ${t + h + 10} L${l + w + 26} ${t + h + 10} L${l + w + 18} ${t + h + 30} L${l - 18} ${t + h + 30}Z`, '#d6c8ee');
}
const PANE_Y = 560 - (560 - 20 - PANE[1] - PANE[3] / 2 - 20) - PANE[3] / 2; // the middle of the pane over the foot of the house

// a rod, 240 x 420, with a line and a red float
function rod(x) {
  x.lineCap = 'round';
  for (const [col, w] of [['#1a1740', 14], ['#e9b56c', 8]]) {
    x.strokeStyle = col;
    x.lineWidth = w;
    x.beginPath();
    x.moveTo(40, 408);
    x.quadraticCurveTo(110, 190, 206, 18);
    x.stroke();
  }
  box(x, 52, 330, 26, 26, 13, '#1a1740');
  box(x, 58, 336, 14, 14, 7, '#b9c4e8');
}
// the float hangs from the tip and swings: 60 x 220
function hook(x) {
  x.strokeStyle = 'rgba(225,232,255,.85)';
  x.lineWidth = 2.5;
  x.beginPath();
  x.moveTo(30, 0);
  x.lineTo(30, 180);
  x.stroke();
  x.fillStyle = '#1a1740';
  x.beginPath();
  x.arc(30, 190, 19, 0, 7);
  x.fill();
  x.fillStyle = '#fff6ea';
  x.beginPath();
  x.arc(30, 190, 14, 0, 7);
  x.fill();
  x.fillStyle = '#e2504a';
  x.beginPath();
  x.arc(30, 190, 14, Math.PI, 0);
  x.fill();
}
// a phone from behind, held by two hooves: 200 x 200. All have the same App
function phone(x) {
  box(x, 52, 14, 96, 168, 20, '#120f33');
  box(x, 59, 21, 82, 154, 15, '#39407f');
  x.fillStyle = '#ffe9b0';
  x.beginPath();
  x.arc(100, 92, 20, 0, 7);
  x.fill();
  x.fillStyle = '#39407f';
  x.beginPath();
  x.arc(110, 85, 17, 0, 7);
  x.fill();
  for (const s of [0, 1]) {
    x.save();
    x.translate(s ? 150 : 50, 142);
    x.rotate(s ? 0.35 : -0.35);
    box(x, -22, -24, 44, 58, 20, '#241317');
    box(x, -17, -19, 34, 48, 16, '#5d4034');
    x.restore();
  }
}
const puddle = (x) => {
  x.fillStyle = 'rgba(150,200,255,.55)';
  x.beginPath();
  x.ellipse(120, 30, 104, 15, 0, 0, 7);
  x.ellipse(226, 37, 13, 5, 0, 0, 7);
  x.fill();
  x.fillStyle = 'rgba(235,246,255,.8)';
  x.beginPath();
  x.ellipse(86, 25, 34, 4, -0.06, 0, 7);
  x.fill();
};

export class Dream extends Slumber {
  constructor(L) {
    super(L, 505);
    this.cam = new THREE.OrthographicCamera(-1, 1, 500, -500, -10, 10);
    this.X = 0; // how far the train has gone
    this.v = 1; // how fast it goes: 1 = as always
    this.pass = -1;
    this.stop = Infinity; // when it stood still
    this.next = 0; // which line of LINES
    this.wishes = 0;
    this.wished = -9;
    this.beat = 0;
    const plane = (this.plane = new THREE.PlaneGeometry(1, 1));
    this.bin.push(plane);
    this.win = { value: new THREE.Vector4() };
    const put = (order, frag, u = {}, o = {}) => {
        const m = new THREE.Mesh(plane, this.mat(planeVert, frag, u, { transparent: true, depthTest: false, depthWrite: false, premultipliedAlpha: true, ...o }));
        m.frustumCulled = false;
        m.renderOrder = order;
        this.scene.add(m);
        return m;
      },
      pic = (order, map) => put(order, picFrag, { uMap: { value: map }, uTint: { value: new THREE.Vector4(1, 1, 1, 1) } }),
      paint = (w, h, f, k = 1) => {
        const [c, x] = canvas(w * k, h * k);
        x.scale(k, k);
        f(x);
        return this.soft(c);
      };
    this.land = put(0, landFrag, { uX: { value: 0 }, uWin: this.win });
    this.moon = pic(1, L.X.moon);
    this.lamp = put(2, glowFrag, { uC: { value: new THREE.Vector3(1, 0.72, 0.36) }, uA: { value: 0.5 } });
    this.house = pic(3, paint(600, 560, cottage, 1.4));
    [this.paneC, this.paneX] = canvas(PANE[2] * 2, PANE[3] * 2);
    this.pane = pic(3.1, this.soft(this.paneC));
    this.near = put(5, nearFrag, { uX: { value: 0 }, uV: { value: 1 }, uWin: this.win });
    this.glass = put(6, glassFrag, { uWin: this.win });
    this.wall = pic(7, null);
    this.bar = pic(6.5, paint(16, 16, (x) => box(x, 0, 0, 16, 16, 0, '#c9cdf0')));
    [this.signC, this.signX] = canvas(1024, 224);
    this.sign = pic(8, this.soft(this.signC));
    this.pool = pic(8.5, paint(240, 60, puddle));
    this.button = pic(12, null);
    this.halo = put(11.9, glowFrag, { uC: { value: new THREE.Vector3(1, 0.5, 0.35) }, uA: { value: 0 } });
    // the ones on the bench. The third is the one that looks out
    const phoneT = paint(200, 200, phone),
      glow = { value: new THREE.Vector3(0.42, 0.62, 1) };
    this.five = [31, 44, 58, 67].map((seed, i) => {
      const damp = i === 2,
        q = new LivingSheep({ size: 132, px: 2, seed, face: 0, look: [0, 2, 1, 3][i], leap: 0.2, calm: true, nap: false });
      q.become(new RoundSheep([0, 2, 1, 3][i]));
      q.m.root.position.y = 0;
      this.bin.push({ dispose: () => q.dispose() });
      const o = { q, damp, m: pic(damp ? 9.5 : 9, null), up: 0, look: 0 };
      if (damp) {
        for (const e of q.m.eyes) e.g.visible = false; // they would peep out at the side
        q.heading = q.p.turn = AWAY;
        o.m.material.uniforms.uTint.value.set(0.84, 0.9, 1, 1);
      } else {
        q.down = true;
        o.phone = pic(10, phoneT);
        o.glow = put(10.5, glowFrag, { uC: glow, uA: { value: 0 } }, { blending: THREE.AdditiveBlending });
      }
      return o;
    });
    this.damp = this.five[2];
    this.rod = pic(9.4, paint(240, 420, rod));
    this.hook = pic(9.45, paint(60, 220, hook));
    this.drops = [0, 1, 2].map(() => pic(9.6, paint(12, 18, (x) => ((x.fillStyle = '#bfe0ff'), x.beginPath(), x.moveTo(6, 0), x.quadraticCurveTo(15, 17, 6, 17), x.quadraticCurveTo(-3, 17, 6, 0), x.fill()))));
    // straps to hold on to. They hang from the ceiling and show what the train does
    const strap = paint(80, 220, (x) => {
      box(x, 33, 0, 14, 150, 0, '#1f1c50');
      box(x, 36, 0, 8, 150, 0, '#d7a4c6');
      for (const [col, w] of [['#1f1c50', 19], ['#f2b95c', 11]]) {
        x.strokeStyle = col;
        x.lineWidth = w;
        x.beginPath();
        x.arc(40, 178, 27, 0, 7);
        x.stroke();
      }
    });
    this.straps = [-0.88, -0.63, 0.88].map((at) => ({ at, m: pic(7.5, strap) }));
    // glow-worms, once the window is open
    this.flies = Array.from({ length: 7 }, (_, i) => ({ i, m: put(12.5, glowFrag, { uC: { value: new THREE.Vector3(0.85, 1, 0.45) }, uA: { value: 0 } }) }));
    this.say('');
    this.resize();
    for (const o of this.five) {
      o.q.update(0, 0.02);
      o.q.draw(L.renderer);
    }
    L.renderer.compile(this.scene, this.cam);
    L.renderer.compile(this.lens, this.flat);
  }
  soft(c) {
    const t = texture(c);
    t.premultiplyAlpha = true;
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
    this.bin.push(t);
    return t;
  }
  // wide: four on the bench under a long window. Upright: three, and the window is as high as it can be
  fit(a) {
    const w = (this.w = 500 * a),
      f = (this.f = smooth(0.62, 1.4, a)),
      W = Math.min(w * lerp(0.83, 0.75, f), 760),
      low = lerp(-70, -95, f),
      high = lerp(270, 262, f);
    this.W = W;
    this.box = [-W, low, 2 * W, high - low];
    this.win.value.set(...this.box);
    this.seat = lerp(-262, -300, f);
    this.big = Math.min(lerp(168, 262, f), w * 0.78); // how wide a sheep is
    const at = f > 0.35 ? [-0.81, -0.4, 0.05, 0.86] : [-0.74, 9, -0.04, 0.8];
    this.five.forEach((o, i) => {
      o.x = at[i] * W;
      o.on = at[i] < 9;
      for (const m of [o.m, o.phone, o.glow]) if (m) m.visible = o.on;
      o.q.detail(Math.min(4, ((this.big / 132) * this.L.H * this.L.dpr) / 1000));
      o.m.material.uniforms.uMap.value = o.q.rt.texture;
    });
    this.at = f > 0.35 ? [0.59 * W, -56, 46] : [0.52 * W, low - 24, 33]; // the button: where, how large
    const [x, y, W2, H2] = this.box,
      size = (m, a, b, c, d) => (m.position.set(a, b, 0), m.scale.set(c, d, 1));
    for (const m of [this.land, this.glass]) size(m, x + W2 / 2, y + H2 / 2, W2, H2);
    size(this.near, x + W2 / 2, y + H2 * 0.15, W2, H2 * 0.3);
    const r = lerp(48, 58, f);
    size(this.moon, W * lerp(0.5, 0.62, f), high - lerp(74, 92, f), r * 4.6 * 0.9, r * 4.6 * 0.9);
    this.signAt = [0, high + lerp(76, 88, f), Math.min(2 * W * 0.98, 540)];
    size(this.sign, this.signAt[0], this.signAt[1], this.signAt[2], (this.signAt[2] * 224) / 1024);
    for (const o of this.straps) o.m.visible = f > 0.75;
    this.inside();
  }
  // nearer to the window, in the end: k 0..1
  lean(k) {
    const { w, f, cam } = this,
      z = lerp(1, lerp(1.05, 1.13, f), k),
      x = lerp(0, 0.02, f) * this.W * k,
      y = lerp(30, 48, f) * k;
    Object.assign(cam, { left: x - w / z, right: x + w / z, top: y + 500 / z, bottom: y - 500 / z });
    cam.updateProjectionMatrix();
  }
  // the carriage: a wall with a hole in it, and the bench. Painted anew for each shape of the screen
  inside() {
    const { w, f, box: B, seat, big } = this,
      k = Math.min(1.4, (this.L.H * this.L.dpr) / 1000),
      [c, x] = canvas(2 * w * k, 1000 * k),
      top = B[1] + B[3],
      soft = lerp(38, 52, f);
    x.setTransform(k, 0, 0, k, w * k, 500 * k);
    // y goes down here
    x.fillStyle = fade(x, -500, 500, '#4d4a8f', '#5d5aa5', '#3d3a7c');
    x.fillRect(-w, -500, 2 * w, 1000);
    // panels
    x.strokeStyle = 'rgba(30,26,78,.35)';
    x.lineWidth = 5;
    x.beginPath();
    for (const a of [-1, 1]) {
      x.moveTo(a * (this.W + 46), -500);
      x.lineTo(a * (this.W + 46), 500);
    }
    x.moveTo(-w, -B[1] + 44);
    x.lineTo(w, -B[1] + 44);
    x.stroke();
    // a lamp along the ceiling
    x.fillStyle = fade(x, -500, -380, 'rgba(255,226,170,.55)', 'rgba(255,226,170,0)');
    x.fillRect(-w, -500, 2 * w, 120);
    // the window's frame, and the hole
    box(x, B[0] - 27, -top - 27, B[2] + 54, B[3] + 54, soft + 24, '#1f1c50');
    box(x, B[0] - 19, -top - 19, B[2] + 38, B[3] + 38, soft + 17, fade(x, -top, -B[1], '#b7bbe6', '#8c8fcb'));
    box(x, B[0] - 6, -top - 6, B[2] + 12, B[3] + 12, soft + 5, '#2a2763');
    x.globalCompositeOperation = 'destination-out';
    box(x, B[0], -top, B[2], B[3], soft, '#000');
    x.globalCompositeOperation = 'source-over';
    // the box of the display
    const [, sy, sw] = this.signAt,
      sh = (sw * 224) / 1024;
    box(x, -sw / 2 - 14, -sy - sh / 2 - 14, sw + 28, sh + 28, 24, '#1f1c50');
    // the bench: back, seat, what is under it
    const W = Math.min(w + 20, this.W + 130),
      back = -seat - big * 0.62,
      under = -seat + 74;
    box(x, -W, back, 2 * W, big * 0.62 + 60, 40, '#1f1c50');
    box(x, -W + 8, back + 8, 2 * W - 16, big * 0.62 + 50, 34, fade(x, back, -seat + 40, '#a5629a', '#7f4488'));
    // a pattern for seats: swirls like those of the wool
    x.save();
    x.beginPath();
    x.roundRect(-W + 8, back + 8, 2 * W - 16, big * 0.62 + 50, 34);
    x.clip();
    x.lineWidth = 5;
    for (let i = 0, b = back + 34; b < under; b += 58, i++)
      for (let a = -W + (i % 2 ? 44 : 84); a < W; a += 84) {
        x.strokeStyle = (i + Math.round(a / 84)) % 3 ? 'rgba(255,196,214,.20)' : 'rgba(255,224,150,.26)';
        x.beginPath();
        for (let t = 0; t <= 9; t += 0.4) x.lineTo(a + (3 + 1.5 * t) * Math.cos(t), b + (3 + 1.5 * t) * Math.sin(t));
        x.stroke();
      }
    x.restore();
    box(x, -W - 8, -seat - 12, 2 * W + 16, 92, 30, '#1f1c50');
    box(x, -W, -seat - 4, 2 * W, 76, 24, fade(x, -seat, under, '#b7709f', '#8a4a8d'));
    x.fillStyle = fade(x, under, 500, '#1f1c50', '#2c2a66');
    x.fillRect(-W + 24, under + 6, 2 * W - 48, 500);
    // floor
    const fl = Math.max(under + 60, 440 - 40 * (1 - f));
    x.fillStyle = fade(x, fl, 500, '#4a4788', '#353272');
    x.fillRect(-w, fl, 2 * w, 500);
    // the pole with the button
    const [bx, by, br] = this.at;
    box(x, bx - 13, -by, 26, 1000, 0, '#1f1c50');
    x.fillStyle = '#f2b95c';
    x.fillRect(bx - 8, -by, 16, 1000);
    x.fillStyle = '#ffe2a0';
    x.fillRect(bx - 5, -by, 4, 1000);
    const U = this.wall.material.uniforms;
    U.uMap.value?.dispose();
    U.uMap.value = this.soft(c);
    this.wall.scale.set(2 * w, 1000, 1);
    // the button itself
    const [d, y] = canvas(256, 256);
    y.scale(256 / 200, 256 / 200);
    box(y, 14, 14, 172, 172, 52, '#1f1c50');
    box(y, 23, 23, 154, 154, 44, '#ffd070');
    y.fillStyle = '#8f2430';
    y.beginPath();
    y.arc(100, 100, 62, 0, 7);
    y.fill();
    y.fillStyle = '#e8564c';
    y.beginPath();
    y.arc(100, 95, 58, 0, 7);
    y.fill();
    y.fillStyle = '#fff6ea';
    y.textAlign = 'center';
    y.textBaseline = 'middle';
    y.font = `600 38px ${FONT}`;
    y.fillText('STOP', 100, 98);
    const V = this.button.material.uniforms;
    V.uMap.value?.dispose();
    V.uMap.value = this.soft(d);
    this.button.position.set(bx, by, 0);
    this.button.scale.set(br * 2.3, br * 2.3, 1);
    this.halo.position.set(bx, by, 0);
    this.halo.scale.set(br * 7, br * 7, 1);
  }
  // ---- the display: small lamps
  say(text) {
    if (text === this.told) return;
    this.told = text;
    const x = this.signX;
    x.setTransform(1, 0, 0, 1, 0, 0);
    box(x, 0, 0, 1024, 224, 24, '#0d0b2a');
    x.fillStyle = '#ffc45e';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    // on a phone the letters have to be large: two lines
    const words = text.split(' '),
      half = words.length > 3 && Math.ceil(words.length / 2),
      lines = half ? [words.slice(0, half).join(' '), words.slice(half).join(' ')] : [text],
      size = half ? 92 : 112;
    x.font = `600 ${size}px ${FONT}`;
    const k = Math.min(1, (this.f < 0.5 ? 850 : 950) / Math.max(1, ...lines.map((l) => x.measureText(l).width)));
    x.font = `600 ${size * k}px ${FONT}`;
    lines.forEach((l, i) => x.fillText(l, 512, 118 + (i - (lines.length - 1) / 2) * 96));
    x.globalCompositeOperation = 'destination-out';
    x.fillStyle = 'rgba(0,0,0,.34)';
    for (let i = 0; i < 1024; i += 8) x.fillRect(i, 0, 2, 224);
    for (let i = 0; i < 224; i += 8) x.fillRect(0, i, 1024, 2);
    x.globalCompositeOperation = 'destination-over';
    x.fillStyle = '#0d0b2a';
    x.fillRect(0, 0, 1024, 224);
    x.globalCompositeOperation = 'source-over';
    this.sign.material.uniforms.uMap.value.needsUpdate = true;
  }
  tell(what) {
    this.line = words(what);
    ding();
  }
  // ---- who is at home: a tall one and a small one, seen against the light. draw 0..1 = how much of the sheep is on the pane
  home(T, wave, draw) {
    const x = this.paneX,
      [, , w, h] = PANE,
      dark = '#4b2a4e',
      g = x.createRadialGradient(w * 0.45, h * 0.3, 10, w * 0.5, h * 0.5, w * 0.75);
    x.setTransform(2, 0, 0, 2, 0, 0);
    g.addColorStop(0, '#fff3c0');
    g.addColorStop(0.6, '#ffd070');
    g.addColorStop(1, '#f59a45');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    x.lineCap = x.lineJoin = 'round';
    const limb = (wide, ...P) => {
        x.strokeStyle = dark;
        x.lineWidth = wide;
        x.beginPath();
        x.moveTo(P[0], P[1]);
        x.quadraticCurveTo(...P.slice(2));
        x.stroke();
      },
      somebody = (a, b, s, wild, arm) => {
        // b = where the head is
        x.fillStyle = dark;
        x.beginPath();
        x.arc(a, b, 22 * s, 0, 7);
        x.fill();
        x.beginPath();
        x.moveTo(a - 27 * s, h + 9);
        x.quadraticCurveTo(a - 31 * s, b + 27 * s, a, b + 24 * s);
        x.quadraticCurveTo(a + 31 * s, b + 27 * s, a + 27 * s, h + 9);
        x.fill();
        // hair as in the drawing: the small one's stands up, the other one's hangs over the forehead
        for (let i = -3; i <= 3; i++) {
          const t = (i / 3) * 1.35;
          if (wild) limb(5 * s, a + 17 * s * Math.sin(t), b - 17 * s * Math.cos(t), a + 26 * s * Math.sin(t), b - 26 * s * Math.cos(t), a + (33 + 3 * (i % 2)) * s * Math.sin(t + 0.1), b - (33 + 3 * (i % 2)) * s * Math.cos(t + 0.1));
          else limb(11 * s, a + 18 * s * Math.sin(t), b - 19 * s * Math.cos(t), a + 24 * s * Math.sin(t), b - 24 * s * Math.cos(t), a + 26 * s * Math.sin(t * 1.2), b - 21 * s * Math.cos(t * 1.2));
        }
        limb(12 * s, a + arm[0] * 22 * s, b + 40 * s, a + arm[0] * 46 * s, b + 34 * s, a + arm[1], b + arm[2]);
      };
    const hi = Math.sin(T * 7.5) * wave,
      busy = draw > 0 && draw < 1,
      jump = wave * 9 * Math.abs(Math.sin(T * 5)) * (busy ? 0 : 1);
    // the sheep: one line. Where the finger is, there is the hand
    const S = this.lines(w * 0.72, h * 0.36);
    let tip = null;
    if (draw > 0) {
      // breath on the glass first
      const m = x.createRadialGradient(w * 0.72, h * 0.36, 8, w * 0.72, h * 0.36, 66);
      m.addColorStop(0, `rgba(255,255,255,${0.75 * smooth(0, 0.08, draw)})`);
      m.addColorStop(0.7, `rgba(255,255,255,${0.6 * smooth(0, 0.08, draw)})`);
      m.addColorStop(1, 'rgba(255,255,255,0)');
      const n = S.reduce((s, l) => s + l.length, 0) * smooth(0.06, 1, draw);
      let c = 0;
      this.path = S.map((l) => l.filter(() => c++ < n)).filter((l) => l.length > 1);
      tip = this.path.at(-1)?.at(-1);
      x.fillStyle = m;
      x.fillRect(0, 0, w, h);
    }
    somebody(w * 0.25, h * 0.36, 1.18, false, [-1, -30 + 10 * hi, 0 - 34 * wave + 30 * (1 - wave)]);
    const cx = w * 0.53,
      cy = h * 0.68 - jump;
    somebody(cx, cy, 0.92, true, busy && tip ? [1, tip[0] - cx, tip[1] - cy] : [1, 38 + 11 * hi, lerp(34, -32, wave)]);
    if (draw > 0) {
      x.strokeStyle = '#a3482c';
      x.lineWidth = 4.6;
      for (const l of this.path) {
        x.beginPath();
        for (const p of l) x.lineTo(...p);
        x.stroke();
      }
    }
    // the bars of the window
    x.fillStyle = '#efe6fb';
    x.fillRect(w * 0.42 - 3, 0, 6, h);
    this.pane.material.uniforms.uMap.value.needsUpdate = true;
  }
  // a small hand draws a sheep: the wool, the face, four legs
  lines(a, b) {
    if (this.sheepy) return this.sheepy;
    const wool = [],
      face = [];
    for (let i = 0; i <= 90; i++) {
      const t = (i / 90) * 6.4 + 0.5,
        z = i * 0.63;
      wool.push([a - 5 + (29 * Math.cos(t) + 6 * Math.cos(z)) * 1, b - 4 + (19 * Math.sin(t) + 6 * Math.sin(z))]);
    }
    for (let i = 0; i <= 24; i++) face.push([a + 31 + 11 * Math.cos(i * 0.27 + 2), b - 6 + 14 * Math.sin(i * 0.27 + 2)]);
    const leg = (u) => Array.from({ length: 8 }, (_, i) => [a + u + 0.3 * i, b + 20 + 2.6 * i]),
      eye = (u) => [[a + u, b - 10], [a + u, b - 7], [a + u, b - 5]];
    return (this.sheepy = [wool, face, leg(-24), leg(-12), leg(6), leg(17), eye(28), eye(35)]);
  }
  // ---- what the player may do
  touch(px, py) {
    const { cam } = this,
      x = lerp(cam.left, cam.right, px / this.L.W),
      y = lerp(cam.top, cam.bottom, py / this.L.H),
      [a, b, r] = this.at;
    if (this.T < 1.5) return;
    if (Math.hypot(x - a, y - b) < r * 1.9) return this.wish();
    for (const o of this.five) {
      if (!o.on || Math.abs(x - o.x) > this.big * 0.5 || y < this.seat - 40 || y > this.seat + this.big) continue;
      if (o.damp) {
        if (this.T < this.stop) {
          this.shake = this.T;
          squelch();
        }
      } else {
        o.look = this.T + 1.7; // it looks up, and down again
        tock(1);
      }
      return;
    }
    // out of the window, too? One gets a little nearer, and is told
    if (this.T > this.stop + RULE + 1 && y > this.box[1] && y < this.signAt[1]) {
      this.wished = this.T;
      this.aside = SAYS.window;
      this.want = 1;
      ding();
    }
  }
  key() {
    if (this.T > 1.5) this.wish();
  }
  // whoever wants to get off
  wish() {
    if (this.T - this.wished < 1.2) return;
    this.wished = this.T;
    const s = this.T - this.stop;
    if (s > OPEN && s < RULE + 1.5) return tock(0);
    this.aside = SAYS[s > SOON ? 'when' : this.wishes++ ? 'again' : 'wish'];
    ding();
  }
  // ---- what happens
  ride(T, dt) {
    const { W } = this,
      wide = (k) => 300 * k * 0.95,
      way = 2 * W + 600,
      full = way / CROSS;
    while (this.next < LINES.length && T > LINES[this.next][0]) this.tell(LINES[this.next++][1]);
    const p = PASS[this.pass + 1];
    if (p && T > p.at) {
      this.pass++;
      this.k = p.k * lerp(0.7, 1, this.f);
      this.goal = this.X + W + wide(this.k); // it stands there, on the way
      if (this.pass === 2) {
        this.rest = lerp(-0.4, -0.24, this.f) * W + 20 * this.k; // here it comes to a stand
        this.brakes = W + wide(this.k) - this.rest;
      }
    }
    if (this.pass === 2 && this.stop === Infinity) {
      const left = this.goal - this.X - this.rest;
      this.v = Math.sqrt(clamp(left / this.brakes)); // evenly slower
      if (T > PASS[2].at + 0.5 && !this.rung) {
        this.rung = true;
        jingle(0.8);
      }
      if (T > PASS[2].at + 1.1 && !this.squeal) {
        this.squeal = true;
        brake();
      }
      if (left < 1.5) {
        this.v = 0;
        this.stop = T;
      }
    }
    this.X += Math.max(this.v, this.stop < Infinity ? 0 : 0.02) * full * dt;
    // wheels over the joints of the rails
    this.beat += dt * this.v;
    if (this.beat > BEAT) {
      this.beat -= BEAT;
      rail(0.35 + 0.65 * this.v);
      this.jolt = T;
    }
    this.land.material.uniforms.uX.value = this.near.material.uniforms.uX.value = this.X;
    this.near.material.uniforms.uV.value = this.v;
    const show = this.pass >= 0 && this.goal - this.X > -W - wide(this.k);
    for (const m of [this.house, this.pane, this.lamp]) m.visible = show;
    if (!show) return;
    const x = this.goal - this.X,
      { k } = this,
      foot = this.box[1] + this.box[3] * lerp(0.2, 0.06, smooth(0.6, 1.1, k));
    this.house.position.set(x, foot + 280 * k, 0);
    this.house.scale.set(600 * k, 560 * k, 1);
    this.pane.position.set(x + PANE[0] * k, foot + PANE_Y * k, 0);
    this.pane.scale.set(PANE[2] * k, PANE[3] * k, 1);
    this.lamp.position.copy(this.pane.position);
    this.lamp.scale.setScalar(900 * k);
    const f = Math.floor(T * 12),
      s = T - this.stop;
    if (f !== this.drawn) {
      this.drawn = f;
      const near = 1 - smooth(0.5, 0.9, Math.abs(x) / W);
      this.home(T, s > 0 ? (s < DRAW - 0.6 ? 1 - smooth(DRAW - 1.4, DRAW - 0.6, s) : smooth(DRAW + 3, DRAW + 3.6, s)) : near, s > 0 ? clamp((s - DRAW) / 2.8) : 0);
    }
  }
  bench(T, dt) {
    const s = T - this.stop,
      { big, seat } = this,
      unit = big / 132,
      jolt = (this.jolt ? Math.exp(-(T - this.jolt) * 7) * Math.sin((T - this.jolt) * 26) : 0) * 3.4 * this.still,
      sway = Math.sin(T * 1.7) * 1.6 * this.still * this.v,
      // it slows down: everybody leans, and swings back when it stands
      pull = (s > 0 ? Math.exp(-s * 2.2) * Math.cos(s * 7) : this.pass === 2 ? smooth(0.2, 1.6, T - PASS[2].at) : 0) * this.still;
    this.pull = pull;
    this.five.forEach((o, i) => {
      if (!o.on || o.damp) return;
      const { q } = o,
        // one of them notices, in the end, that the air is different
        up = o.look > T || (i === 3 && s > DRAW + 3.6);
      q.look = i === 3 && s > DRAW + 3.6 ? -0.55 : 0;
      q.down = !up;
      q.stare = o.look > T;
      q.update(T, dt);
      q.p.lie = 1;
      // eyes on the screen, hardly a blink; the second one will soon fall asleep over it
      q.p.shut = up ? 0 : i === 1 ? 0.6 : (T * 0.23 + i * 0.4) % 1 < 0.035 ? 1 : 0;
      q.draw(this.L.renderer);
      o.lift = lerp(o.lift ?? 0, up ? 1 : 0, Math.min(1, dt * 8));
      const y = seat + 12 + jolt * (0.7 + 0.3 * (i % 2)),
        n = 0.5 + 0.5 * Math.sin((this.beat / BEAT) * 12.566 + i * 0.4), // all scroll with the wheels
        U = o.glow.material.uniforms;
      o.m.scale.set(q.w * unit, q.h * unit, 1);
      o.m.position.set(o.x + sway - 9 * pull * (big / 200), y + (q.h / 2 - q.foot) * unit, 0);
      o.m.rotation.z = 0.055 * pull;
      o.phone.scale.setScalar(big * 0.36);
      o.phone.position.set(o.x + sway, y + big * (0.035 - 0.03 * o.lift) + 2.5 * n, 0);
      o.glow.scale.setScalar(big * 0.85);
      o.glow.position.set(o.x + sway, y + big * 0.24, 0);
      U.uA.value = (0.24 + 0.09 * n + 0.05 * Math.sin(T * 9 + i * 7) * Math.sin(T * 2.3 + i)) * (1 - 0.6 * o.lift);
    });
    for (const { at, m } of this.straps) {
      const a = (0.05 * Math.sin(T * 2.1 + at) * this.v + 0.012 * jolt) * this.still + 0.32 * pull,
        h = 250;
      m.scale.set(91, h, 1);
      m.rotation.z = a;
      m.position.set(at * this.W + Math.sin(a) * h * 0.5, 545 - Math.cos(a) * h * 0.5, 0);
    }
    this.night(T, s);
    this.leave(T, dt, s, unit, jolt, sway);
  }
  // what comes in at the open window. One of them goes to the sheep that then looks up
  night(T, s) {
    const { box: B, big, seat } = this;
    this.flies.forEach(({ i, m }) => {
      const t = s - DRAW + 3 - i * 0.55,
        k = 1 - Math.exp(-Math.max(0, t) * 0.42),
        a = i * 2.4,
        from = [(0.36 + 0.07 * i) * this.W, B[1] + B[3] * (0.16 + 0.07 * (i % 4))],
        to = i === 0 ? [this.five[3].x - big * 0.52, seat + big * 0.68] : [(((i * 5) % 7) / 3.4 - 0.98) * this.W, seat + big * (0.42 + 0.19 * (i % 3))];
      m.visible = t > 0;
      if (!m.visible) return;
      const wide = (i ? 34 : 14) * this.still;
      m.position.set(lerp(from[0], to[0], k) + wide * Math.sin(T * 0.9 + a), lerp(from[1], to[1], k) + 24 * Math.sin(Math.PI * k) + wide * 0.7 * Math.sin(T * 1.3 + a * 2), 0);
      m.scale.setScalar(lerp(34, 56, k) * lerp(0.72, 1, this.f));
      m.material.uniforms.uA.value = smooth(0, 0.8, t) * (0.72 + 0.28 * Math.sin(T * 2.6 + a));
    });
  }
  // the one that looks out: hears the bell, opens the window, and goes
  leave(T, dt, s, unit, jolt, sway) {
    const o = this.damp,
      { q, m } = o,
      { box: B, seat, big, f } = this,
      j = s - LEAP,
      fly = clamp(j / 0.95),
      g = Math.max(0, j - 1.25), // and so long it walks
      go = smooth(0, 0.5, g),
      far = clamp(g / 7),
      heard = this.pass === 2 ? smooth(PASS[2].at + 0.6, PASS[2].at + 0.9, T) : 0,
      shake = this.shake != null && T - this.shake < 0.7 ? Math.sin((T - this.shake) * 42) * (1 - (T - this.shake) / 0.7) : 0,
      open = smooth(OPEN, OPEN + 0.8, s);
    // the window: the pane goes down
    const top = B[1] + B[3],
      down = open * B[3] * 0.93;
    this.glass.scale.y = B[3] - down;
    this.glass.position.y = B[1] + (B[3] - down) / 2;
    this.bar.visible = open > 0;
    this.bar.scale.set(B[2] + 6, 13, 1);
    this.bar.position.set(0, top - down, 0);
    if (s > OPEN && !this.slid) {
      this.slid = true;
      sash();
    }
    if (j > 0 && !this.leapt) {
      this.leapt = true;
      leap();
    }
    q.update(T, dt);
    // out there it stops once more and turns round to the player: is anybody coming?
    const back = smooth(1.15, 1.75, g) * (1 - smooth(3.5, 4.1, g));
    q.p.turn = lerp(AWAY + 0.05 * Math.sin(T * 0.7) + 0.2 * go, 0.5, back);
    for (const e of q.m.eyes) e.g.visible = q.p.turn < 1.5;
    q.p.shut = Math.abs(g - 2.75) < 0.09 ? 1 : 0;
    q.p.gaze = 0.45 * heard * (1 - smooth(-0.4, 0, j)) - 0.5 * back; // it pricks up its ears at the bell
    q.p.lie = 0; // it stands on the bench, to see better
    const pause = smooth(1, 1.25, g) * (1 - smooth(3.9, 4.2, g)),
      walk = go * (1 - pause);
    this.gait = (this.gait || 0) + dt * 7 * walk;
    this.walked = (this.walked || 0) + dt * walk;
    q.p.step = this.gait;
    q.p.stride = walk;
    q.p.air = Math.sin(Math.PI * fly) ** 0.7;
    q.p.squash = 0.03 * shake + (j > -0.25 && j < 0 ? -0.14 * Math.sin(((j + 0.25) / 0.25) * Math.PI) : 0) - 0.12 * Math.exp(-7 * Math.max(0, j - 0.95)) * (j > 0.95 ? 1 : 0);
    q.draw(this.L.renderer);
    const out = B[1] + B[3] * 0.1, // where it lands, in the grass
      w = clamp(this.walked / 4.4),
      ease = 1 - (1 - w) ** 1.5,
      home = seat + 12 + jolt,
      x = j < 0 ? o.x + sway + 3 * shake : lerp(o.x, o.x + 0.1 * this.W, fly) + ease * (lerp(0.8, 0.88, f) * this.W - o.x),
      y = j < 0 ? home : fly < 1 ? lerp(home, out, fly) + 4 * lerp(120, 150, f) * fly * (1 - fly) : lerp(out, B[1] + B[3] * 0.3, ease),
      z = lerp(1, 0.74, fly) * lerp(1, lerp(0.42, 0.3, f), ease),
      u = unit * z;
    // once its feet are over the sill it is outside
    const outside = fly > 0.45;
    m.renderOrder = outside ? 4.5 : 9.5;
    this.rod.renderOrder = outside ? 4.4 : 9.4;
    this.hook.renderOrder = outside ? 4.45 : 9.45;
    m.scale.set(q.w * u, q.h * u, 1);
    m.position.set(x, y + (q.h / 2 - q.foot) * u + 4 * z * Math.abs(Math.sin(this.gait)) * walk, 0);
    const dim = 1 - 0.35 * far;
    m.material.uniforms.uTint.value.set(0.84 * dim, 0.9 * dim, dim, 1 - smooth(0.93, 1, w));
    this.rod.material.uniforms.uTint.value.w = this.hook.material.uniforms.uTint.value.w = 1 - smooth(0.93, 1, w);
    // the rod leans on its shoulder
    const L = big * z * 1.5,
      a = -0.1 + 0.02 * Math.sin(T * 1.7) * this.v + 0.08 * Math.sin(this.gait) * walk + 0.25 * Math.sin(Math.PI * fly) * (j > 0 ? 1 : 0),
      hx = x + big * z * 0.2,
      hy = y + big * z * 0.08,
      turn = ([u, v]) => [hx + u * Math.cos(a) - v * Math.sin(a), hy + u * Math.sin(a) + v * Math.cos(a)],
      sc = L / 420;
    const [rx, ry] = turn([(120 - 40) * sc, 198 * sc]),
      [tx, ty] = turn([(206 - 40) * sc, 390 * sc]);
    this.rod.scale.set(240 * sc, L, 1);
    this.rod.position.set(rx, ry, 0);
    this.rod.rotation.z = a;
    const swing = (0.1 * Math.sin(T * 2.6) * (0.4 + this.v) + 0.25 * Math.sin(T * 5) * (walk + (fly > 0 && fly < 1 ? 1 : 0)) * 0.6) * this.still;
    this.hook.scale.set(60 * sc, 220 * sc, 1);
    this.hook.position.set(tx + Math.sin(swing) * 110 * sc, ty - Math.cos(swing) * 110 * sc, 0);
    this.hook.rotation.z = swing;
    // it drips. What is left of it is a puddle
    this.pool.scale.set(big * lerp(0.85, 1.02, smooth(0, 20, T)), big * 0.24, 1);
    this.pool.position.set(o.x, seat + 8, 0);
    this.drops.forEach((d, i) => {
      const t = (T * 0.55 + i * 0.37) % 1;
      d.visible = j < 0 && t < 0.5;
      d.scale.set(9 * (big / 200), 14 * (big / 200), 1);
      d.position.set(o.x + (i - 1) * big * 0.27, seat - 6 - 260 * t * t, 0);
    });
  }
  frame(dt) {
    if (!(dt = this.begin(dt, 42))) return false;
    this.resize();
    const T = this.T,
      u = this.u;
    this.ride(T, dt);
    const s = T - this.stop;
    if (s > OVER) {
      this.close();
      return false;
    }
    this.bench(T, dt);
    this.want = Math.max(0, (this.want || 0) - dt * 0.4);
    this.lean(smooth(DRAW - 1.6, DRAW + 3.4, s) + 0.35 * smooth(0, 1, this.want) * smooth(0, 0.3, T - this.wished));
    // from the house, or from very long ago: the lullaby
    if (s > DRAW + 0.1 + 2.76 * (this.bars ?? 0) && (this.bars ?? 0) < 3) lullaby((this.bars = (this.bars ?? 0) + 1) - 1, 17);
    if (s > RULE && !this.ruled) {
      this.ruled = true;
      this.tell('window');
    }
    if (s > SOON && !this.last) {
      this.last = true;
      this.tell('soon');
    }
    if (s > SOON + 1.6 && !this.far) {
      this.far = true;
      jingle(0.3); // somebody is waiting for it
    }
    // the answer to a wish stays for a while; then it goes on as before
    const wish = T - this.wished;
    this.say((wish < 2.8 && this.aside) || this.line || '');
    if (wish >= 2.8) this.aside = '';
    const press = wish < 0.18 ? 0.9 : 1,
      calls = this.wishes || s > 0 ? 0 : smooth(8.8, 9.6, T) * (0.5 + 0.5 * Math.sin(T * 3.4));
    this.button.scale.setScalar(this.at[2] * 2.3 * press * (1 + 0.05 * calls));
    this.halo.material.uniforms.uA.value = Math.max(0.55 * calls, wish < 2.8 ? 0.8 * (1 - smooth(1.8, 2.8, wish)) : 0);
    u.uClear.value = 1;
    u.uPure.value = 0.7;
    u.uWob.value = this.still * 0.6;
    u.uShow.value = smooth(0.6, 2.4, T) * (1 - smooth(OVER - 1.7, OVER - 0.3, s));
    u.uHole.value.copy(u.uU.value).multiplyScalar(lerp(0.12, 0.96, smooth(0.6, 2.9, T)) * (1 + 0.012 * u.uWob.value * Math.sin(T * 0.8)));
    return this.show();
  }
}
