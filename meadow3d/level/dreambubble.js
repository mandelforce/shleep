// The fifth dream, for the night after the koi and its bubbles. Sheep float up in soap bubbles, most of them asleep; the koi has some water with it.
// A tap, and the bubble bursts: what was in it hangs in the air for a moment, looks at us, and falls softly out of the picture. Baa. Then clocks come,
// letters, phones, more and more, faster and faster. And among them one bubble in which it is day: the child's drawing from the other dreams, the three
// of them playing ball. If it is tapped it bursts as well, and comes back a little later. If it is left alone it comes near, and all the rest drifts off.
// In the end there is a shining edge all around: this is a bubble, too, and the player is in it. A very large tentacle comes, uncurls, thinks about it for a moment.
// Not a word is said. Nothing has to be done: whoever only watches sees it all the same. Called by the story: `# fx: dream bubble`.
import * as THREE from 'three';
import { Slumber, fullVert, canvas, texture } from './slumber.js';
import { Crayons, FAMILY, INK, PAPER, WAX, beachball } from './crayon.js';
import { Arm } from './kraken.js';
import { LivingSheep } from '../sheeplife.js';
import { RoundSheep } from '../sheepround.js';
import { clamp, lerp, smooth } from './util.js';
import { baa, burst, ding, lullaby, rustle, slither, splash, stamp, tock } from './sound.js';
import { quiet } from './audio.js';

// the picture is 1000 units high, its middle is 0, 0; y goes up. Seconds since the dream began:
const DAY = 15, // the family's bubble comes up
  NEAR = 9.5, // and so long it takes to come near
  STAY = 5, // how long it stays there
  LATEST = 46, // whoever bursts it again and again: from now on it can't be burst, and the end comes as soon as it is back
  AWAY = 3.2; // how long it is gone after it was burst
// after the end has begun: the edge is there, the tentacle comes, uncurls, touches, dark, over
const EDGE = 2.8,
  ARM = 2.3,
  UNCURL = 4,
  TOUCH = 5.6,
  POP = 5.85,
  OVER = 7.1;
// what comes up, in this order, and again from the fifth on. How large its bubble is, how fast it falls
const ORDER = ['sheep', 'sheep', 'koi', 'sheep', 'clock', 'sheep', 'letter', 'phone', 'koi', 'letter', 'sheep', 'clock', 'phone', 'letter'],
  KIND = { sheep: [5, 1, 1], koi: [2, 0.92, 1], clock: [3, 0.78, 1.25], letter: [4, 0.74, 0.42], phone: [3, 0.78, 1.2] };

const planeVert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
// uWag: the koi's tail
const picFrag = /* glsl */ `uniform sampler2D uMap; uniform float uA, uWag, uT; varying vec2 vUv;
void main(){ vec2 q = vUv; float k = 1. - q.x; q.y += uWag * k * k * .13 * sin(uT * 5. + k * 3.4); gl_FragColor = texture2D(uMap, q) * uA * step(0., q.y) * step(q.y, 1.); }`;
// the night: stars, and clouds below that everything falls into
const nightFrag = /* glsl */ `uniform float uT, uAsp, uZoom, uLow; varying vec2 vUv;
float bank(vec2 p, float w, float s){ float i = floor(p.x / w), d = 9.; for (float k = -1.; k < 2.; k++) { float h = fract(sin((i + k) * 91.7 + s) * 4358.5); d = min(d, length(p - vec2((i + k + .5 + .3 * (h - .5)) * w, 0.)) - w * (.58 + .22 * h)); } return d; }
void main(){
  vec2 p = (vUv - .5) * vec2(uAsp, 1.) / uZoom + vec2(0., uLow), g = p * 13., i = floor(g), f = fract(g) - .5;
  float h = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5), k = fract(h * 57.3);
  vec3 c = mix(vec3(.36, .33, .66), vec3(.055, .085, .30), smoothstep(-.5, .4, p.y));
  c += step(.76, h) * smoothstep(.085, .015, length(f - .6 * (vec2(k, fract(k * 31.)) - .5))) * (.55 + .4 * sin(uT * (1. + k) + h * 40.)) * vec3(.7, .76, .95);
  float a = bank(p + vec2(uT * .006, .50), .27, 3.), b = bank(p + vec2(-uT * .010, .58), .34, 8.);
  c = mix(c, mix(vec3(.47, .46, .80), vec3(.62, .60, .90), smoothstep(-.05, 0., a)), smoothstep(.004, -.004, a) * .8);
  c = mix(c, mix(vec3(.60, .59, .90), vec3(.80, .78, 1.), smoothstep(-.05, 0., b)), smoothstep(.004, -.004, b));
  gl_FragColor = vec4(c, 1.);
}`;
// a soap bubble. uPop 0..1: it has burst, drops fly apart. uWater: how high the water stands in it (-1 = none)
const filmFrag = /* glsl */ `uniform float uT, uSeed, uPop, uWater, uA; varying vec2 vUv;
float h(float n){ return fract(sin(n * 91.7) * 4358.5); }
void main(){
  vec2 p = (vUv * 2. - 1.) * 1.3; float r = length(p), a = atan(p.y, p.x), t = uT + uSeed * 7.;
  vec4 c = vec4(0.);
  if (uPop < .001) {
    float e = r / (1. + .016 * sin(a * 2. + t * 1.9) + .011 * sin(a * 3. - t * 2.6)), w = fwidth(e), in1 = smoothstep(1., 1. - 1.5 * w, e), rim = smoothstep(.55, 1., e);
    vec3 soap = .62 + .38 * cos(6.283 * (e * .8 + a * .16 + .12 * sin(a * 2. + t * .5) + t * .04 + vec3(0., .33, .62)));
    c = vec4(.035, .05, .11, .05);
    float s = uWater + .025 * sin(p.x * 5. + t * 2.4); if (uWater > -1.) { float in2 = smoothstep(.02, -.02, p.y - s); c = mix(c, vec4(.08, .22, .36, .36), in2 * .8) + vec4(.5, .6, .7, .5) * smoothstep(.028, .012, abs(p.y - s)); }
    c += vec4(soap * .9, .62) * rim * rim * rim;
    c += vec4(1.) * .8 * smoothstep(.045, 0., abs(e - .975));
    c += vec4(.9) * smoothstep(.05, .02, abs(r - .80)) * smoothstep(.42, .16, abs(a - 2.25)) + vec4(.55) * smoothstep(.035, .012, abs(r - .84)) * smoothstep(.22, .08, abs(a + .75));
    c = min(c, 1.) * in1;
  } else {
    float n = 18., i = floor((a / 6.283 + .5) * n), f = (i + .5) / n * 6.283 - 3.1416, d = mix(.94, 1.08 + .18 * h(i + uSeed), uPop);
    c = vec4(.88, .95, 1., 1.) * smoothstep(1., .7, length(p - d * vec2(cos(f), sin(f))) / mix(.10, .03, uPop) / (.6 + .7 * h(i + 7. + uSeed))) * (1. - uPop * uPop);
    c += vec4(.8, .9, 1., .7) * smoothstep(.05, .0, abs(r - mix(1., 1.22, uPop))) * .5 * (1. - uPop) * step(.35, h(floor(a * 5.) + uSeed));
  }
  gl_FragColor = c * uA;
}`;
// the bubble the player is in, seen from outside at last. uK = its size against the picture, uAt = where the arm touches it, uDent = how much it gives way
const edgeFrag = /* glsl */ `uniform float uT, uAsp, uDent; uniform vec2 uAt, uMid, uK; varying vec2 vUv;
void main(){
  vec2 p = vUv * 2. - 1. - uMid, q = p * vec2(uAsp, 1.); float a = atan(p.y, p.x), t = uT;
  float near = exp(-dot(q - uAt, q - uAt) / .035);
  vec2 k = uK * (1. + .008 * sin(a * 2. + t * 1.7) + .005 * sin(a * 3. - t * 2.3)) - uDent * near * .07;
  vec2 h = abs(p) / k; float e = pow(pow(h.x, 2.6) + pow(h.y, 2.6), 1. / 2.6);
  vec2 g = vec2(dFdx(e) / max(1e-6, abs(dFdx(q.x))), dFdy(e) / max(1e-6, abs(dFdy(q.y))));
  float d = (e - 1.) / max(length(g), .2); // from the edge, in halves of the height
  float in1 = smoothstep(.003, -.003, d), rim = exp(min(d, 0.) * 9.);
  vec3 soap = .62 + .38 * cos(6.283 * (d * 1.6 + a * .16 + .1 * sin(a * 2. + t * .4) + t * .03 + vec3(0., .33, .62)));
  vec4 c = vec4(soap, .55) * rim * .62 + vec4(1.) * .85 * smoothstep(.022, 0., abs(d + .008));
  c += vec4(.85) * smoothstep(.024, .010, abs(d + .10)) * smoothstep(.36, .12, abs(a - 2.45)) + vec4(.5) * smoothstep(.016, .006, abs(d + .08)) * smoothstep(.2, .06, abs(a + .62));
  gl_FragColor = mix(vec4(.02, .03, .11, .46), min(c, 1.), in1);
}`;

// ---- painting
const LINE = '#1d1a44';
const path = (x, d, fill, w = 7, col = LINE) => {
  const p = new Path2D(d);
  if (fill) {
    x.fillStyle = fill;
    x.fill(p);
  }
  x.lineWidth = w;
  x.strokeStyle = col;
  if (w) x.stroke(p);
};
const disc = (x, a, b, r, fill, w = 0) => {
  x.fillStyle = fill;
  x.beginPath();
  x.arc(a, b, r, 0, 7);
  x.fill();
  x.lineWidth = w;
  x.strokeStyle = LINE;
  if (w) x.stroke();
};
// the App's own mark: a moon
const mark = (x, a, b, r, on, col) => {
  disc(x, a, b, r, col);
  disc(x, a + r * 0.48, b - r * 0.32, r * 0.84, on);
};
const badge = (x, a, b) => {
  disc(x, a, b, 23, '#e8504a', 6);
  path(x, `M${a - 6} ${b - 5} L${a + 2} ${b - 11} L${a + 2} ${b + 11}`, null, 5.5, '#fff');
};
// all 240 x 240
const PAINT = {
  koi(x) {
    path(x, 'M74 122 C44 92 20 84 10 92 C24 108 26 128 10 152 C26 160 52 150 74 128Z', '#ff9a4e');
    path(x, 'M116 84 C124 56 150 50 166 58 C160 70 162 80 164 88Z', '#ff9a4e');
    path(x, 'M66 124 C90 78 158 66 206 96 C228 110 230 132 210 146 C166 176 96 170 66 124Z', '#fff4e4', 0);
    x.save();
    x.clip(new Path2D('M66 124 C90 78 158 66 206 96 C228 110 230 132 210 146 C166 176 96 170 66 124Z'));
    for (const [a, b, r, q] of [
      [112, 92, 30, 24],
      [168, 84, 24, 16],
      [142, 162, 28, 14],
      [212, 96, 18, 22],
    ]) {
      x.fillStyle = '#ff8a3a';
      x.beginPath();
      x.ellipse(a, b, r, q, 0.2, 0, 7);
      x.fill();
    }
    x.restore();
    path(x, 'M66 124 C90 78 158 66 206 96 C228 110 230 132 210 146 C166 176 96 170 66 124Z');
    path(x, 'M140 134 C126 146 122 166 130 178 C146 172 156 156 156 142Z', '#ffb27a', 6);
    disc(x, 190, 112, 13, '#fff', 5);
    disc(x, 193, 113, 6, '#1b120f');
    path(x, 'M212 138 Q203 141 198 136', null, 5);
    path(x, 'M212 146 Q216 156 209 163', null, 4);
  },
  clock(x) {
    path(x, 'M82 186 L66 210 M158 186 L174 210', null, 15);
    path(x, 'M82 186 L67 208 M158 186 L173 208', null, 6, '#f2b95c');
    for (const s of [-1, 1]) {
      x.save();
      x.translate(120 + s * 44, 52);
      x.rotate(s * 0.55);
      path(x, 'M-27 12 C-27 -24 27 -24 27 12Z', '#f2b95c');
      x.restore();
    }
    path(x, 'M120 42 L120 26', null, 9);
    disc(x, 120, 124, 72, '#e8605a', 7);
    disc(x, 120, 124, 54, '#fff8ea', 6);
    for (let i = 0; i < 12; i++) {
      const t = (i / 12) * 6.283;
      disc(x, 120 + 43 * Math.sin(t), 124 - 43 * Math.cos(t), i % 3 ? 2.4 : 4.2, LINE);
    }
    path(x, 'M120 124 L98 108 M120 124 L87 132', null, 8);
    disc(x, 120, 124, 7, LINE);
  },
  letter(x) {
    path(x, 'M32 66 Q32 58 40 58 L200 58 Q208 58 208 66 L208 176 Q208 184 200 184 L40 184 Q32 184 32 176Z', '#fff8ea');
    path(x, 'M36 180 L100 122 M204 180 L140 122', null, 6);
    path(x, 'M34 62 L112 130 Q120 137 128 130 L206 62', '#ffeecb');
    badge(x, 204, 58);
  },
  phone(x) {
    path(x, 'M74 40 Q74 22 92 22 L148 22 Q166 22 166 40 L166 200 Q166 218 148 218 L92 218 Q74 218 74 200Z', '#2a2763');
    path(x, 'M86 46 Q86 36 96 36 L144 36 Q154 36 154 46 L154 194 Q154 204 144 204 L96 204 Q86 204 86 194Z', '#5d6fd0', 0);
    mark(x, 120, 92, 23, '#5d6fd0', '#ffe28a');
    for (const [y, w] of [
      [134, 48],
      [150, 36],
    ])
      path(x, `M${120 - w / 2} ${y} L${120 + w / 2} ${y}`, null, 8, 'rgba(255,255,255,.75)');
    path(x, 'M102 180 L138 180', null, 17, '#ffd070');
    badge(x, 164, 34);
  },
};
// the kraken's arm, from its root to its tip, as points [how far from the place it will touch, how far to the side]. roll 1 = rolled up, 0 = it points
const LONG = 820,
  JOINTS = 22,
  FAR = 3000; // far above the water (kraken.js)
function bend(roll, sway = () => 0) {
  const P = [
    [LONG + 420, 0], // and on, out of the picture
    [LONG, 0],
  ];
  for (let i = 0; i < JOINTS; i++) {
    const t = (i + 0.5) / JOINTS,
      h = 0.42 * Math.sin(TAU * t) + 7.2 * roll * clamp((t - 0.42) / 0.58) ** 1.25 + sway(t),
      [x, y] = P[i + 1];
    P.push([x - (Math.cos(h) * LONG) / JOINTS, y + (Math.sin(h) * LONG) / JOINTS]);
  }
  return P;
}
const TAU = Math.PI * 2,
  TIP = bend(0).at(-1); // where its tip is when it points

export class Dream extends Slumber {
  constructor(L) {
    super(L, 611);
    this.cam = new THREE.OrthographicCamera(-1, 1, 500, -500, -2000, 2000);
    this.n = 0; // how many have come up
    this.next = 0;
    this.burst = 0; // how many were burst
    this.end = Infinity; // when the end begins
    this.zoom = { value: 1 };
    this.low = { value: 0 };
    const plane = (this.plane = new THREE.PlaneGeometry(1, 1)),
      put = (order, vert, frag, u = {}) => {
        const m = new THREE.Mesh(
          plane,
          this.mat(vert, frag, u, { transparent: true, depthTest: false, depthWrite: false, premultipliedAlpha: true }),
        );
        m.frustumCulled = false;
        m.renderOrder = order;
        this.scene.add(m);
        return m;
      },
      pic = (order, map, wag = 0) => put(order, planeVert, picFrag, { uMap: { value: map }, uA: { value: 1 }, uWag: { value: wag } }),
      film = (order, water = -1) =>
        put(order, planeVert, filmFrag, { uSeed: { value: this.R() }, uPop: { value: 0 }, uWater: { value: water }, uA: { value: 1 } }),
      square = new THREE.PlaneGeometry(2, 2);
    this.bin.push(plane, square);
    this.night = put(0, fullVert, nightFrag, { uZoom: this.zoom, uLow: this.low });
    this.moon = pic(1, L.X.moon);
    this.edge = put(30, fullVert, edgeFrag, {
      uK: { value: new THREE.Vector2(2, 2) },
      uDent: { value: 0 },
      uMid: { value: new THREE.Vector2() },
      uAt: { value: new THREE.Vector2(9, 9) },
    });
    this.night.geometry = this.edge.geometry = square;
    this.edge.visible = false;
    // everything there is of each kind. It is used again once it is out of the picture
    this.things = [];
    let i = 0;
    for (const kind in KIND) {
      const map = kind !== 'sheep' && this.paint(240, 240, PAINT[kind], 1.4);
      for (let k = 0; k < KIND[kind][0]; k++, i++) {
        const o = {
          kind,
          i,
          k,
          state: 'gone',
          m: pic(4 + i * 0.1, map || null, kind === 'koi' ? 1 : 0),
          film: film((kind === 'koi' ? 3.95 : 4.05) + i * 0.1, /* the water is behind it */ kind === 'koi' ? 0.3 : -1),
        };
        if (kind === 'sheep') {
          const q = (o.q = new LivingSheep({
            size: 132,
            px: 2,
            seed: 23 + k * 13,
            face: 0,
            look: k % 4,
            leap: 0.2,
            calm: true,
            nap: false,
          }));
          q.become(new RoundSheep(k % 4));
          this.bin.push({ dispose: () => q.dispose() });
        }
        o.m.visible = o.film.visible = false;
        this.things.push(o);
      }
    }
    // the bubble in which it is day
    [this.dayC, this.dayX] = canvas(512, 512);
    this.wax = new Crayons(this.dayX, [0, 0, 512, 512], 0.8);
    this.ballC = beachball();
    this.home = { kind: 'home', state: 'gone', age: 0, back: DAY, x: 0, y: 0, m: pic(20, this.soft(this.dayC)), film: film(20.1) };
    this.home.m.visible = this.home.film.visible = false;
    this.who = [
      { x: 118, y: 372, tall: 128 },
      { x: 244, y: 356, tall: 196 },
      { x: 384, y: 372, tall: 226 },
    ].map((p, j) => ({ ...FAMILY[j], ...p, wide: 5.6, up: 0, hop: 0, bow: 0 }));
    // the same arm as out at sea, only much nearer
    this.size = { value: 1 };
    this.arm = new Arm(this.scene, { order: 40, flip: 1 }, L.S, null, null);
    for (const m of this.arm.all) {
      m.visible = false;
      m.material.vertexShader = 'uniform float uZoom; ' + m.material.vertexShader.replace('vec4(vW,', 'vec4(vW * uZoom,');
      m.material.uniforms.uZoom = this.size;
      this.bin.push(m.material);
    }
    this.bin.push(this.arm.g);
    this.family(0);
    this.resize();
    for (const o of this.things)
      if (o.q) {
        o.q.update(0, 0.02);
        o.q.draw(L.renderer);
      }
    L.renderer.compile(this.scene, this.cam);
    L.renderer.compile(this.lens, this.flat);
    // two are already on their way when the eyes close
    this.send(-0.12, -250);
    this.send(0.55, -560);
  }
  soft(c) {
    const t = texture(c);
    t.premultiplyAlpha = true;
    this.bin.push(t);
    return t;
  }
  paint(w, h, f, k = 1) {
    const [c, x] = canvas(w * k, h * k);
    x.scale(k, k);
    x.lineCap = x.lineJoin = 'round';
    f(x);
    return this.soft(c);
  }
  fit(a) {
    this.w = 500 * a;
    const f = (this.f = smooth(0.6, 1.5, a));
    this.R0 = lerp(84, 128, f); // a bubble
    this.big = Math.min(this.w * 0.8, 300); // the family's bubble when it is near
    this.most = Math.round(lerp(8, 13, f)); // so many at once
    for (const o of this.things)
      if (o.q) {
        o.q.detail(Math.min(4, (((this.R0 * 1.3) / 132) * this.L.H * this.L.dpr) / 1000));
        o.m.material.uniforms.uMap.value = o.q.rt.texture;
      }
    this.moon.position.set(this.w * lerp(-0.5, -0.62, f), lerp(330, 270, f), 0);
    this.moon.scale.setScalar(lerp(190, 270, f));
    this.look(1);
  }
  look(z, y = 0) {
    this.zoom.value = z;
    this.low.value = y / 1000;
    Object.assign(this.cam, { left: -this.w / z, right: this.w / z, top: y + 500 / z, bottom: y - 500 / z });
    this.cam.updateProjectionMatrix();
  }

  // ---- what floats
  send(at, y = -620) {
    const free = (kind) => this.things.find((o) => o.kind === kind && o.state === 'gone');
    let o;
    for (let i = 0; i < 6 && !o; i++) {
      const n = this.n++;
      o = free(ORDER[n < ORDER.length ? n : 4 + ((n - 4) % (ORDER.length - 4))]);
    }
    if (!o) return;
    const { R } = this;
    if (at == null) {
      // where there is most room
      let best = -1;
      for (let i = 0; i < 6; i++) {
        const u = R.sym(0.82),
          d = Math.min(...this.things.map((b) => (b.state === 'float' ? Math.hypot(b.x - u * this.w, b.y - y) : 999)));
        if (d > best) [best, at] = [d, u];
      }
    }
    o.r = this.R0 * KIND[o.kind][1] * (0.9 + 0.2 * R());
    Object.assign(o, {
      state: 'float',
      x: at * (this.w - o.r * 0.7),
      y,
      vx: 0,
      vy: 0,
      a: R.sym(0.3),
      va: 0,
      side: R() < 0.5 ? -1 : 1,
      seed: R() * 9,
      quick: 0.85 + 0.3 * R(),
    });
    o.film.material.uniforms.uPop.value = 0;
    o.m.renderOrder = 4 + o.i * 0.1;
    if (o.q) {
      o.q.nod = o.k !== 1; // asleep
      o.q.wide = o.q.stare = false;
      o.q.heading = (0.35 + 0.5 * R()) * o.side;
    }
  }
  // o = a bubble; it bursts
  pop(o) {
    o.state = 'hang';
    o.t = 0;
    if (o !== this.home) o.m.renderOrder = 10 + o.i * 0.1; // it falls in front of the other bubbles
    this.burst++;
    const p = clamp(o.x / this.w, -1, 1);
    burst(this.burst, p);
    if (o.kind === 'koi') splash(null, 0.7);
    if (o.q) {
      o.q.nod = false;
      o.q.stare = o.q.wide = true;
      o.q.heading = 0;
    }
  }
  touch(px, py) {
    const { cam } = this,
      x = lerp(cam.left, cam.right, px / this.L.W),
      y = lerp(cam.top, cam.bottom, py / this.L.H);
    if (this.T < 1 || this.T > this.end) return;
    let best = null,
      near = 1.22;
    for (const o of [this.home, ...this.things]) {
      if (o.state !== 'float' || (o === this.home && this.T > LATEST)) continue;
      const d = Math.hypot(x - o.x, y - o.y) / o.r;
      if (d < near) [best, near] = [o, d];
      if (o === this.home && d < 1) break; // it is in front of the others
    }
    if (best) this.pop(best);
  }
  // without a finger: the one that is nearest to the middle
  key() {
    if (this.T < 1 || this.T > this.end) return;
    const l = this.things
      .filter((o) => o.state === 'float' && Math.abs(o.y) < 480)
      .sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
    if (l[0]) this.pop(l[0]);
  }
  drift(T, dt) {
    const h = this.home,
      close = h.state === 'float' ? smooth(NEAR * 0.4, NEAR, h.age) : 0,
      pace = lerp(1, 2.1, smooth(5, 20, T)) * (1 + 0.8 * close),
      up = this.things.filter((o) => o.state === 'float');
    if (T > this.next && up.length < this.most && close < 0.05 && T < this.end) {
      this.send();
      this.next = T + 1.9 / pace ** 2;
    }
    for (const o of this.things) {
      if (o.state === 'gone') continue;
      const [, , heavy] = KIND[o.kind];
      if (o.state === 'float') {
        let ax = 0,
          ay = 0;
        // they push each other aside, softly
        for (const b of h.state === 'float' ? [...up, h] : up) {
          if (b === o) continue;
          const dx = o.x - b.x,
            dy = o.y - b.y,
            d = Math.hypot(dx, dy) || 1,
            in_ = (o.r + b.r) * 1.04 - d;
          if (in_ > 0) {
            ax += (dx / d) * in_ * 5;
            ay += (dy / d) * in_ * 5;
          }
        }
        // the day comes near: make room
        const out = Math.sign(o.x - h.x || o.side) * 330 * close;
        o.vx +=
          (out +
            26 * Math.sin(T * 0.8 + o.seed) +
            clamp(ax, -260, 260) -
            (close ? 0 : 1.2 * Math.max(0, Math.abs(o.x) + o.r - this.w) * Math.sign(o.x)) -
            o.vx) *
          Math.min(1, dt * 2.5);
        o.vy += (92 * pace * o.quick + clamp(ay, -120, 200) - o.vy) * Math.min(1, dt * 2.5);
        o.a = 0.22 * Math.sin(T * 0.6 + o.seed * 2);
        if (o.y > 520 + o.r || (Math.abs(o.x) > this.w + o.r * 1.4 && o.y > -400)) o.state = 'gone';
      } else {
        o.t += dt;
        const hang = o.q ? 0.55 : 0.12; // it should not have looked down
        if (o.state === 'hang') {
          o.vx *= Math.exp(-dt * 6);
          o.vy *= Math.exp(-dt * 9);
          if (o.t > hang) {
            o.state = 'fall';
            if (o.q) baa(null, 5 + o.k * 6, 110 + o.k * 14);
            else if (o.kind === 'clock') ding();
            else if (o.kind === 'letter') rustle(clamp(o.x / this.w, -0.8, 0.8), 0.35);
            else if (o.kind === 'phone') tock(1);
          }
        } else {
          const most = -560 * heavy;
          o.vy = Math.max(most, o.vy - 760 * heavy * dt);
          if (o.kind === 'letter') {
            o.vx = 190 * Math.cos(o.t * 3.4) * o.side;
            o.a = 0.55 * Math.sin(o.t * 3.4) * -o.side;
          } else if (o.q) o.a += (0.16 * Math.sin(o.t * 7) - o.a) * Math.min(1, dt * 5);
          else o.a += dt * o.side * (o.kind === 'koi' ? 1.1 : 2.2);
        }
        if (o.y < -520 - o.r * 1.5) o.state = 'gone';
      }
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      this.set(o, T, dt);
    }
  }
  set(o, T, dt) {
    const on = o.state !== 'gone',
      U = o.film.material.uniforms,
      since = o.state === 'float' ? 0 : clamp(o.t / 0.42);
    o.m.visible = on;
    o.film.visible = on && since < 1;
    if (!on) return;
    U.uPop.value = since;
    if (!since) o.film.position.set(o.x, o.y, 0);
    o.film.scale.setScalar(2.6 * o.r);
    if (o.q) {
      const { q } = o,
        k = (o.r * 1.24) / 132,
        air = o.state !== 'float';
      q.update(T, dt);
      q.p.air = air ? 1 : 0.7 + 0.1 * Math.sin(T * 1.3 + o.seed);
      q.p.step += dt * (o.state === 'hang' ? 0 : air ? 13 : 1.2); // in vain
      q.p.stride = air ? 0.8 : 0.25;
      q.draw(this.L.renderer);
      o.m.scale.set(q.w * k, q.h * k, 1);
      const c = (q.h / 2 - q.foot - 56) * k; // turned round its own middle
      o.m.position.set(o.x - Math.sin(o.a) * c, o.y + Math.cos(o.a) * c, 0);
    } else {
      const k = o.kind === 'koi' ? 1.5 : 1.45;
      o.m.scale.set(o.r * k * (o.kind === 'koi' ? o.side : 1), o.r * k, 1);
      const water = o.kind === 'koi' && !since ? 0.08 * o.r * Math.sin(T * 1.6 + o.seed) - 0.12 * o.r : 0,
        ring = o.kind === 'clock' && since ? 0.12 * Math.sin(o.t * 60) * Math.exp(-o.t * 2) : 0;
      o.m.position.set(o.x, o.y + water, 0);
      o.m.rotation.z = o.a + ring;
      return;
    }
    o.m.rotation.z = o.a;
  }

  // ---- the day in its bubble
  family(T) {
    const { wax: W, dayX: x, home: h } = this,
      throws = [
        [0, 2],
        [2, 1],
        [1, 0],
      ],
      t = T / 1.7,
      [from, to] = throws[Math.floor(t) % 3],
      u = clamp(((t % 1) - 0.28) / 0.72),
      hold = (p) => [p.x, p.y - p.tall * 1.06 - 24],
      a = hold(this.who[from]),
      b = hold(this.who[to]),
      ball = [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - 190 * u * (1 - u)],
      up = this.T > this.end + ARM + 0.7, // there is something in the sky
      oh = up || (h && h.state !== 'float' && h.state !== 'gone');
    x.clearRect(0, 0, 512, 512);
    W.tick = Math.floor(T * 8) % 4;
    W.sun(92, 150, 21, 5);
    W.grass(20, 492, 392, 26, 6);
    W.grass(60, 452, 430, 26, 6);
    W.flower(196, 424, 10);
    W.flower(318, 436, 10);
    this.who.forEach((p, i) => {
      p.up = i === from ? 1 - smooth(0.1, 0.5, u) : i === to ? smooth(0.35, 0.8, u) : p.up * 0.6;
      p.hop = i === 0 && to === 0 ? u : 0;
      W.person(p, {
        look: up ? [1, -1.1] : [clamp((ball[0] - p.x) / 130, -1, 1), clamp((ball[1] - p.y + p.tall * 0.85) / 100, -1, 1)],
        oh,
      });
    });
    W.done();
    // it is day in there
    x.globalCompositeOperation = 'destination-in';
    x.beginPath();
    x.arc(256, 256, 250, 0, 7);
    x.fill();
    x.globalCompositeOperation = 'destination-over';
    x.fillStyle = PAPER;
    x.beginPath();
    x.arc(256, 256, 250, 0, 7);
    x.fill();
    x.globalCompositeOperation = 'source-over';
    x.save();
    x.translate(...ball);
    x.rotate(T * 2.4);
    x.drawImage(this.ballC, -23, -23, 46, 46);
    x.restore();
    if (h) h.m.material.uniforms.uMap.value.needsUpdate = true;
  }
  day(T, dt) {
    const h = this.home;
    if (h.state === 'gone') {
      h.m.visible = h.film.visible = false;
      if (T < h.back || T > this.end) return;
      h.age = 0;
      h.state = 'float';
      h.film.material.uniforms.uPop.value = 0;
      h.from = this.R.sym(0.5) * this.w;
      this.came = (this.came || 0) + 1;
    }
    const f = Math.floor(T * 8);
    if (f !== this.drawn) {
      this.drawn = f;
      this.family(T);
    }
    let a = 0.07 * Math.sin(T * 0.7),
      turn = 1;
    if (h.state === 'float') {
      h.age += dt;
      const k = smooth(0, NEAR, h.age);
      h.r = lerp(this.R0 * 0.62, this.big, k ** 1.4) * (1 + 0.012 * Math.sin(T * 1.8));
      h.x = lerp(h.from, 0, smooth(0.1, 0.9, k)) + 24 * Math.sin(T * 0.7) * (1 - 0.6 * k);
      h.y = lerp(-600, -10, 1 - (1 - clamp(h.age / NEAR)) ** 2.4) + 9 * Math.sin(T * 0.9);
      h.film.position.set(h.x, h.y, 0);
      if (k > 0.6 && !h.sung) {
        h.sung = true;
        lullaby(0, 17, 0);
      }
    } else {
      // a sheet of paper: it sails down
      h.t += dt;
      if (h.state === 'hang' && h.t > 0.45) {
        h.state = 'fall';
        h.back = T + AWAY;
        rustle(0, 0.5);
      }
      if (h.state === 'fall') {
        const s = h.t - 0.45,
          g = smooth(0, 0.8, s);
        h.y -= dt * 330 * g;
        h.x += dt * 240 * Math.cos(s * 2.6) * g;
        a = 0.42 * Math.sin(s * 2.6) * g;
        turn = 1 - 0.35 * g * Math.abs(Math.sin(s * 2.6));
        if (h.y < -520 - h.r * 1.2) h.state = 'gone';
      }
    }
    const since = h.state === 'float' ? 0 : clamp(h.t / 0.45);
    h.film.material.uniforms.uPop.value = since;
    h.m.visible = h.state !== 'gone';
    h.film.visible = h.m.visible && since < 1;
    h.m.position.set(h.x, h.y, 0);
    h.m.scale.set(2.02 * h.r, 2.02 * h.r * turn, 1);
    h.m.rotation.z = a;
    h.film.scale.setScalar(2.6 * h.r);
    if (this.end === Infinity && h.state === 'float' && h.age > (T > LATEST ? 2.5 : NEAR + STAY)) this.end = T;
  }

  // ---- and this one?
  outside(s) {
    const k = smooth(0, EDGE, s),
      f = this.f,
      kx = lerp(0.84, 0.64, f), // how large the player's own bubble is then, against the picture
      ky = lerp(0.52, 0.64, f),
      z = lerp(1, 0.67, k),
      sink = lerp(135, 125, f) * k, // it lies low, to leave room for what comes from above
      U = this.edge.material.uniforms;
    this.look(z, sink / z);
    this.edge.visible = true;
    U.uK.value.set(lerp(1.45, kx, k), lerp(1.45, ky, k));
    U.uMid.value.set(0, -sink / 500);
    // where it will touch: up on the right. The middle of the bubble is 0, 0
    const u = lerp(0.36, 0.44, f),
      at = [u * this.w * kx, (1 - u ** 2.6) ** (1 / 2.6) * 500 * ky],
      come = smooth(ARM, ARM + 1.5, s),
      open = smooth(UNCURL, UNCURL + 1, s),
      think = clamp((s - UNCURL - 0.75) / 0.6),
      lean = lerp(0.3, 0.72, f),
      [dx, dy] = [Math.sin(lean), Math.cos(lean)], // where it comes from
      big = lerp(0.74, 1, f),
      calm = 1 - smooth(TOUCH - 0.5, TOUCH, s),
      zoom = (this.size.value = (6.8 * big) / z),
      P = bend(1 - open, (t) => this.still * calm * 0.14 * t * Math.sin(s * 2.2 - t * 4)).map(([a, b]) => {
        const along = (a - TIP[0]) * big,
          side = (TIP[1] - b) * big; // it rolls up towards the middle, where there is room to see it
        return [dx * along + dy * side, dy * along - dx * side];
      }),
      // it comes, rolled up, points, draws back a little; then. Whatever its shape is: so far above the bubble is its lowest point
      gap =
        lerp(lerp(560, 44, come) + 30 * Math.sin(Math.PI * think), -10, smooth(TOUCH - 0.2, TOUCH, s)) - 32 * smooth(TOUCH - 0.08, POP, s),
      low = Math.min(...P.map(([, y], i) => y - 125 * big * (1 - i / (JOINTS + 1)) ** 0.6 * (1 - open))),
      far = (gap - low) / dy;
    if (s > ARM && !this.creep) {
      this.creep = true;
      slither();
    }
    this.arm.set(
      P.map(([x, y]) => [(at[0] + x + dx * far) / z / zoom, -(at[1] + y + dy * far) / z / zoom - FAR, 0]),
      null,
      0,
      s > ARM ? 1 : 0,
      24,
      { x: 0, y: FAR },
    );
    U.uAt.value.set(at[0] / 500, at[1] / 500);
    U.uDent.value = smooth(TOUCH - 0.08, POP, s);
    if (s > POP && !this.done) {
      this.done = true;
      burst(0, 0.3, 1);
      stamp(0.5);
      quiet(0, 0.05);
    }
  }
  frame(dt) {
    if (!(dt = this.begin(dt, 42))) return false;
    this.resize();
    const T = this.T,
      u = this.u,
      s = T - this.end;
    if (s > OVER) {
      this.close();
      return false;
    }
    this.drift(T, dt);
    this.day(T, dt);
    if (s > 0) this.outside(s);
    const clear = smooth(0, EDGE, s);
    this.moon.material.uniforms.uA.value = 1 - smooth(0, 0.7, clear);
    u.uClear.value = lerp(0.75, 1, clear);
    u.uPure.value = lerp(0.5, 1, clear);
    u.uWob.value = this.still * lerp(0.9, 0.5, clear);
    u.uShow.value = s > POP ? 0 : smooth(0.6, 2.4, T);
    // the clouds round the dream make way: beyond them is something else
    u.uHole.value
      .copy(u.uU.value)
      .multiplyScalar(lerp(0.12, 0.94, smooth(0.6, 2.8, T)) * (1 + 0.016 * u.uWob.value * Math.sin(T * 1.1)) + 1.1 * clear);
    return this.show();
  }
}
