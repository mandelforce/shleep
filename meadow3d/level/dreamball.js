// The second dream, after the evening on which Benjamin is missing. The child's drawing from the first dream has come alive: the three of
// them play ball. A tap at the right moment (while the ring closes round the ball) and it is caught; if not, it drops, and somebody picks it
// up. Nobody can lose. Then the child throws it to the big one with the bag, high up, and it does not come down again: the ball is missing.
// The game stops. In the dark the ball comes back, large and slow. Its colours drain, it is the moon, and something reaches round it from
// behind. The picture is cut off before it has it. Whoever does nothing sees it all the same. Called by the story: `# fx: dream ball`.
import * as THREE from 'three';
import { Slumber, fullVert, canvas, texture, FONT, crayon } from './slumber.js';
import { Arm } from './kraken.js';
import { clamp, lerp, smooth } from './util.js';
import { lullaby, rustle, tock, baa, leap, slither } from './sound.js';
import { quiet } from './audio.js';

// the picture is 1000 units high, its middle is 0, 0. On paper y goes down
const HALF = 500;
// who throws to whom: 0 = the child, 1 = the other one, 2 = the player. The last throw is the one that goes missing
const THROWS = [
  [0, 1],
  [1, 2],
  [2, 0],
  [0, 2],
  [2, 1],
  [1, 0],
  [0, 2],
];
const FIRST = 3.2, // the first throw: until then there is time to look
  FLY = 1.4, // seconds in the air
  HOLD = 0.55, // and in somebody's hands
  SOON = 0.62, // the part of the flight after which it can be caught
  LATE = 0.18; // so long after it has arrived a tap still counts
// after the ball has gone missing, in seconds: the dark, its colours, the moon, the arms, the cut, the end
const DARK = 3.3,
  DRAIN = 6,
  MOON = 7,
  ARMS = 8.3,
  CUT = 11.1,
  OVER = 12.2;
const REACH = [2.7, 0.35, -0.75, -2.5, 1.5, -1.65], // where the arms come from, as angles. All turn the same way, like the stripes of the ball
  NEAR = 2.3; // the arms are seen from so close

const paperFrag = /* glsl */ `uniform sampler2D uMap; uniform float uDim; varying vec2 vUv;
void main(){ vec3 c = texture2D(uMap, vUv).rgb * vec3(.84, .80, .90); gl_FragColor = vec4(mix(c, c * vec3(.34, .36, .62), uDim), 1.); }`;
const figFrag = /* glsl */ `uniform sampler2D uMap; uniform float uDim; varying vec2 vUv;
void main(){ vec4 c = texture2D(uMap, vUv); gl_FragColor = vec4(mix(c.rgb, c.rgb * vec3(.34, .36, .62), uDim), c.a); }`;
const nightFrag = /* glsl */ `uniform float uA, uAsp, uT; varying vec2 vUv;
void main(){
  vec2 p = (vUv - .5) * vec2(uAsp, 1.), g = p * 17., i = floor(g), f = fract(g) - .5;
  float h = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5), k = fract(h * 57.3);
  float s = step(.72, h) * smoothstep(.10, .02, length(f - .6 * (vec2(k, fract(k * 31.)) - .5))) * (.55 + .45 * sin(uT * (1. + k) + h * 40.));
  vec3 c = mix(vec3(.10, .16, .42), vec3(.035, .05, .19), smoothstep(-.5, .45, p.y));
  gl_FragColor = vec4(c + s * vec3(.55, .62, .8), uA);
}`;
const planeVert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
// the ball, and what becomes of it. The plane is 4.6 radii wide, as the picture of the moon wants it
const ballFrag = /* glsl */ `uniform sampler2D uMap, uMoon; uniform float uTurn, uDrain, uMerge, uRing; varying vec2 vUv;
void main(){
  vec2 p = (vUv - .5) * 4.6; float d = length(p), w = fwidth(d), s = sin(uTurn), c = cos(uTurn);
  vec4 b = texture2D(uMap, mat2(c, s, -s, c) * p * .47 + .5); if (d > 1.06) b.a = 0.;
  float g = dot(b.rgb, vec3(.3, .55, .15));
  b.rgb = mix(b.rgb, vec3(g) * vec3(.86, .92, 1.08), uDrain);
  b.rgb *= mix(1., .84 + .2 * smoothstep(1.4, -.6, p.x * .7 - p.y), uDrain);
  vec4 m = texture2D(uMoon, vUv);
  vec4 o = mix(vec4(b.rgb * b.a, b.a), m, uMerge);
  float r = uRing > 0. ? smoothstep(.07 + w, .07, abs(d - uRing)) * (1. - smoothstep(1.7, 2.2, uRing)) * .75 : 0.;
  o = mix(o, vec4(.98, .72, .2, 1.), r * step(1.02, d));
  gl_FragColor = o;
}`;

// a ball for the beach, in wax
function beachball(R) {
  const [c, x] = canvas(512, 512),
    { wax, ring } = crayon(x, R, 5);
  x.save();
  x.beginPath();
  x.arc(256, 256, 238, 0, 7);
  x.fillStyle = '#fff6e2';
  x.fill();
  x.clip();
  ['#e0584f', null, '#4b7fd0', null, '#f5b52e', null].forEach((col, i) => {
    if (!col) return;
    const a = (i / 6) * 6.283,
      l = [];
    for (let k = 0; k <= 26; k++) {
      const r = 30 + k * 8.6,
        b = a + (k % 2 ? 0.5 : -0.5) + 0.0022 * r;
      l.push([256 + r * Math.cos(b), 256 + r * Math.sin(b)]);
    }
    wax(col, 24, l);
  });
  x.restore();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.283 - 0.523;
    wax('#3b3566', 7, [0, 0.33, 0.66, 1].map((k) => [256 + 232 * k * Math.cos(a + 0.5 * k), 256 + 232 * k * Math.sin(a + 0.5 * k)]));
  }
  wax('#3b3566', 13, ring(256, 256, 234, 234, 40));
  return texture(c);
}

export class BallDream extends Slumber {
  constructor(L) {
    super(L, 411);
    this.n = 0; // which throw
    this.at = FIRST; // when it is thrown
    this.caught = 0;
    this.lost = Infinity; // when the ball has gone missing
    this.cam = new THREE.OrthographicCamera(-1, 1, HALF, -HALF, -2000, 2000);
    this.dim = { value: 0 };
    const plane = (this.plane = new THREE.PlaneGeometry(1, 1)),
      put = (vert, frag, u, order, o = {}) => {
        const m = new THREE.Mesh(plane, this.mat(vert, frag, u, { transparent: true, depthTest: false, depthWrite: false, ...o }));
        m.frustumCulled = false;
        m.renderOrder = order;
        this.scene.add(m);
        return m;
      };
    this.bin.push(plane);
    this.paper = put(planeVert, paperFrag, { uMap: { value: null }, uDim: this.dim }, 0);
    this.figs = put(planeVert, figFrag, { uMap: { value: null }, uDim: this.dim }, 2);
    this.night = put(fullVert, nightFrag, { uA: { value: 0 } }, 5);
    this.night.geometry = new THREE.PlaneGeometry(2, 2);
    const skin = beachball(this.R);
    this.bin.push(this.night.geometry, skin);
    this.ball = put(
      planeVert,
      ballFrag,
      {
        uMap: { value: skin },
        uMoon: { value: L.X.moon },
        uTurn: { value: 0 },
        uDrain: { value: 0 },
        uMerge: { value: 0 },
        uRing: { value: 0 },
      },
      3,
      { premultipliedAlpha: true },
    );
    this.arms = REACH.map((a, i) => {
      const arm = new Arm(this.scene, { order: 9 + i * 0.01, near: 11 + i * 0.01, flip: 1 }, L.S, null, null);
      for (const m of arm.all) {
        m.visible = false;
        m.material.vertexShader = m.material.vertexShader.replace('vec4(vW,', `vec4(vW * ${NEAR},`);
        this.bin.push(m.material);
      }
      this.bin.push(arm.g);
      return arm;
    });
    this.resize();
    L.renderer.initTexture(skin);
    L.renderer.compile(this.scene, this.cam);
    L.renderer.compile(this.lens, this.flat);
  }
  // where everybody stands: upright, the other one stands farther back, between the two; sideways there is room for all in one row
  fit(a) {
    const w = (this.w = HALF * a),
      f = (this.f = smooth(0.6, 1.4, a)),
      s = Math.min(w * 0.72, 600);
    this.cam.left = -w;
    this.cam.right = w;
    this.cam.updateProjectionMatrix();
    this.who = [
      { x: -0.62 * s, y: lerp(285, 275, f), tall: lerp(165, 235, f), col: '#e0584f' },
      { x: lerp(-0.02, 0.02, f) * s, y: lerp(35, 205, f), tall: lerp(245, 370, f), col: '#3f9a76' },
      { x: lerp(0.5, 0.62, f) * s, y: lerp(300, 285, f), tall: lerp(290, 430, f), col: '#4b7fd0' },
    ].map((p) => ({ ...p, up: 0, hop: 0, bow: 0 }));
    this.pet = { x: lerp(-0.1, -0.3, f) * s, y: lerp(370, 300, f), k: lerp(0.62, 0.9, f), hop: 0 };
    this.r = lerp(27, 38, f); // the ball
    this.big = Math.min(235, w * 0.6); // the ball in the dark
    // the paper is drawn anew for this shape; the people on it are drawn all the time
    const k = (this.k = Math.min(1.25, (this.L.H * this.L.dpr) / 1000)),
      size = [Math.round(2 * w * k), Math.round(1000 * k)];
    for (const m of [this.paper, this.figs]) {
      m.material.uniforms.uMap.value?.dispose();
      const [c, x] = canvas(...size),
        map = texture(c);
      map.generateMipmaps = false;
      map.minFilter = THREE.LinearFilter;
      m.material.uniforms.uMap.value = map;
      m.scale.set(2 * w, 1000, 1);
      m.x = x;
    }
    this.background(this.paper.x);
    this.drawn = -1;
  }
  origin(x) {
    x.setTransform(this.k, 0, 0, this.k, this.w * this.k, HALF * this.k);
  }
  background(x) {
    const { w, f, R } = this,
      { wax, ring, fill } = crayon(x, R, 3);
    this.origin(x);
    x.fillStyle = '#fffaf0';
    x.fillRect(-w, -HALF, 2 * w, 1000);
    const sx = w * lerp(0.5, 0.56, f),
      sy = -215,
      sr = lerp(26, 40, f);
    wax('#f5b52e', 11, ring(sx, sy, sr), fill(sx, sy, sr * 0.85));
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7;
      wax('#f5b52e', 8, [[sx + 1.4 * sr * Math.cos(a), sy + 1.4 * sr * Math.sin(a)], [sx + 2 * sr * Math.cos(a), sy + 2 * sr * Math.sin(a)]]);
    }
    // a house, far away, with smoke
    const hx = -w * lerp(0.52, 0.2, f),
      hy = lerp(10, 130, f),
      u = lerp(46, 74, f);
    wax('#b5673f', 8, [[hx - u, hy], [hx - u, hy - u * 1.3], [hx + u, hy - u * 1.3], [hx + u, hy], [hx - u, hy]], [[hx - u * 1.25, hy - u * 1.25], [hx, hy - u * 2.2], [hx + u * 1.25, hy - u * 1.25]]);
    wax('#4b7fd0', 7, ring(hx - u * 0.4, hy - u * 0.75, u * 0.24, u * 0.24, 4));
    wax('#8d5bb5', 7, [[hx + u * 0.2, hy], [hx + u * 0.2, hy - u * 0.75], [hx + u * 0.65, hy - u * 0.75], [hx + u * 0.65, hy]]);
    wax('#9aa0bd', 6, Array.from({ length: 22 }, (_, i) => [hx + u * 0.6 + i * 2.4 + 11 * Math.cos(i * 0.9), hy - u * 2.1 - i * 5 + 11 * Math.sin(i * 0.9)]));
    // grass
    for (const [y, step] of [[lerp(60, 215, f), 30], [lerp(330, 310, f), 24], [430, 24]])
      for (let q = -w; q < w; q += step) wax('#58a55c', 8, [[q, y + 12 * Math.sin(q)], [q + 9, y - 34 - 18 * R()]]);
    // the bag stands in the grass; nobody needs it now
    const { x: bx, y: by, tall } = this.who[2],
      b = tall * 0.1,
      cx = bx + tall * lerp(0.27, 0.36, f);
    wax('#8a5a3a', 8, [[cx - b, by], [cx - b, by - b * 1.5], [cx + b, by - b * 1.5], [cx + b, by], [cx - b, by]], [[cx - b * 0.4, by - b * 1.5], [cx - b * 0.3, by - b * 1.9], [cx + b * 0.3, by - b * 1.9], [cx + b * 0.4, by - b * 1.5]]);
    x.textAlign = 'center';
    const gap = lerp(25, 46, f);
    [...'COME PLAY?'].forEach((l, i) => {
      x.save();
      x.translate((i - 4.5) * gap - lerp(0, 60, f), lerp(-345, -330, f) + R.sym(7));
      x.rotate(R.sym(0.16));
      x.font = `600 ${gap * (1.45 + 0.2 * R())}px ${FONT}`;
      x.fillStyle = ['#d2493f', '#4b7fd0', '#58a55c', '#e08a2e', '#8d5bb5'][i % 5];
      x.fillText(l, 0, 0);
      x.restore();
    });
  }
  // ---- the people. Drawn ten times a second, never quite the same: that is what makes a drawing breathe
  people() {
    const x = this.figs.x,
      { wax, ring, fill } = crayon(x, this.R, 1.7),
      gone = this.T - this.lost,
      miss = gone > 0.5;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, x.canvas.width, x.canvas.height);
    this.origin(x);
    const thin = lerp(5.5, 7.5, this.f),
      line = '#3b3566';
    {
      const { x: a, y, k, hop } = this.pet,
        b = y - 70 * k - 30 * Math.sin(Math.PI * hop);
      wax(line, thin, [[a - 34 * k, b + 34 * k], [a - 36 * k, b + 70 * k]], [[a + 34 * k, b + 34 * k], [a + 36 * k, b + 70 * k]]);
      x.fillStyle = '#fffaf0';
      x.beginPath();
      x.ellipse(a, b, 66 * k, 48 * k, 0, 0, 7);
      x.fill();
      wax('#7d88b8', thin, Array.from({ length: 49 }, (_, i) => {
        const q = (i / 48) * 6.283,
          o = 1 + 0.13 * Math.abs(Math.sin(q * 4.5));
        return [a + 62 * k * o * Math.cos(q), b + 45 * k * o * Math.sin(q)];
      }));
      const s = miss ? -16 * k : 0; // it, too, looks up
      wax('#5a3a2c', thin, ring(a + 54 * k, b - 12 * k + s, 19 * k, 24 * k), fill(a + 54 * k, b - 12 * k + s, 15 * k, 20 * k));
    }
    for (const i of [1, 0, 2]) {
      const p = this.who[i],
        { x: a, tall, col } = p,
        foot = p.y - 0.16 * tall * Math.sin(Math.PI * p.hop),
        y = foot - tall * (1 - 0.22 * p.bow),
        r = tall * 0.17,
        hip = foot - tall * 0.33,
        th = lerp(2.35, 0.62, p.up);
      wax(col, thin * 1.3, [[a, y + r * 2], [a, hip]], fill(a, y + tall * 0.51, tall * 0.13, tall * 0.18));
      wax(line, thin, [[a, hip], [a - tall * 0.12, foot]], [[a, hip], [a + tall * 0.12, foot]]);
      for (const s of [-1, 1]) wax(line, thin, [[a, y + tall * 0.42], [a + s * tall * lerp(0.36, 0.46, p.up) * Math.sin(th), y + tall * (0.42 - lerp(0.44, 0.52, p.up) * Math.cos(th))]]);
      x.fillStyle = '#fffaf0';
      x.beginPath();
      x.arc(a, y + r, r, 0, 7);
      x.fill();
      wax(line, thin, ring(a, y + r, r));
      // it looks after the ball, and when there is none, up into the sky
      const bx = miss ? 0 : clamp((this.bx - a) / 300, -1, 1) * r * 0.22,
        by = miss ? -r * 0.3 : clamp((this.by - y) / 300, -1, 1) * r * 0.2;
      for (const s of [-0.35, 0.35]) wax(line, thin * 0.95, [[a + s * r + bx, y + r * 0.78 + by], [a + s * r + bx, y + r * 0.92 + by]]);
      if (miss) wax('#d2493f', thin * 0.8, ring(a, y + r * 1.42 + by * 0.4, r * 0.13, r * 0.16, 7));
      else wax('#d2493f', thin * 0.8, [-1, -0.5, 0, 0.5, 1].map((k) => [a + k * r * 0.5, y + r * (1.45 - 0.22 * k * k)]));
    }
    this.figs.material.uniforms.uMap.value.needsUpdate = true;
  }
  // above the head, in both hands
  hands(p) {
    return [p.x, p.y - p.tall * (1.06 - 0.22 * p.bow) - this.r * 0.75 - 0.16 * p.tall * Math.sin(Math.PI * p.hop)];
  }

  // ---- the game
  grab() {
    const t = (this.T - this.at) / FLY;
    if (this.n >= THROWS.length - 1 || this.got || this.down || t < SOON || t > 1 + LATE / FLY) return false;
    this.got = this.T;
    this.from = [this.bx, this.by];
    lullaby(this.caught++, 17, 0);
    this.who[0].hop = this.pet.hop = 0.001;
    return true;
  }
  touch(x, y) {
    if (this.T < 1.5 || this.T > this.lost || this.grab()) return;
    const k = 1000 / this.L.H,
      q = this.pet;
    if (Math.hypot(x * k - this.w - q.x, y * k - HALF - q.y + 70 * q.k) < 90 * q.k) {
      q.hop = 0.001;
      baa(null, 12, 132);
    }
  }
  key() {
    this.grab();
  }
  play(T, dt) {
    const [from, to] = THROWS[this.n],
      [a, b] = [this.who[from], this.who[to]],
      last = this.n === THROWS.length - 1,
      t = (T - this.at) / FLY,
      U = this.ball.material.uniforms,
      h = this.hands(a),
      g = this.hands(b);
    let reach = [0, 0, 0],
      turn = 0;
    U.uRing.value = 0;
    if (t < 0) {
      [this.bx, this.by] = h;
      reach[from] = 1;
    } else if (this.got) {
      // caught
      const k = smooth(0, 0.12, T - this.got);
      this.bx = lerp(this.from[0], g[0], k);
      this.by = lerp(this.from[1], g[1], k);
      reach[to] = 1;
      if (T > this.got + HOLD) this.turn(T);
    } else if (t <= 1 + LATE / FLY) {
      if (!this.thrown) {
        this.thrown = true;
        leap();
      }
      const high = last ? 1500 : lerp(170, 120, this.f);
      if (last) {
        // up it goes, and does not come down
        this.bx = lerp(h[0], g[0], t * 0.4);
        this.by = h[1] - high * (1 - (1 - Math.min(t, 1)) ** 2);
        if (t > 0.9 && this.lost === Infinity) this.lost = T;
      } else {
        this.bx = lerp(h[0], g[0], t);
        this.by = lerp(h[1], g[1], t) - 4 * high * t * (1 - t);
        if (t < 1) U.uRing.value = lerp(2.2, 1.12, smooth(0.25, SOON + 0.12, t));
      }
      reach[to] = smooth(0.3, 0.7, t);
      reach[from] = 1 - smooth(0, 0.15, t);
      turn = 3.2;
    } else if (!last) {
      // nobody has caught it: it falls into the grass, and is picked up
      const d = (this.down ??= T),
        s = T - d,
        floor = b.y - this.r,
        fall = Math.min(1, s / 0.38),
        side = to === 2 ? -1 : 1;
      if (fall === 1 && !this.thud) {
        this.thud = true;
        tock(0);
      }
      const lift = smooth(1, 1.4, s);
      this.bx = lerp(g[0] + side * lerp(0, b.tall * 0.26, smooth(0.1, 0.8, s)), g[0], lift);
      this.by = lerp(lerp(g[1], floor, fall * fall) - (fall === 1 ? 46 * Math.abs(Math.sin((s - 0.38) * 8)) * Math.exp(-4 * (s - 0.38)) : 0), g[1], lift);
      turn = s < 0.8 ? 2.2 : 0;
      b.want = smooth(0.6, 0.95, s) * (1 - smooth(1.05, 1.4, s));
      reach[to] = lift;
      if (s > 1.4 + HOLD * 0.6) this.turn(T);
    }
    if (T > this.lost) {
      // the hands stay up for a while. Then they sink
      const s = T - this.lost;
      reach = [0.5 * (1 - smooth(1.6, 2.6, s)), 0, 1 - smooth(1.9, 2.9, s)];
      this.bx = 0;
      this.by = -900;
    }
    U.uTurn.value += turn * dt;
    this.who.forEach((p, i) => {
      p.up += (reach[i] - p.up) * Math.min(1, dt * 14);
      p.bow += ((p.want || 0) - p.bow) * Math.min(1, dt * 12);
      p.want = 0;
      if (p.hop) p.hop = p.hop + dt * 2.6 > 1 ? 0 : p.hop + dt * 2.6;
    });
    if (this.pet.hop) this.pet.hop = this.pet.hop + dt * 2.2 > 1 ? 0 : this.pet.hop + dt * 2.2;
  }
  // the next throw
  turn(T) {
    this.n = this.n === 2 && !this.caught ? THROWS.length - 1 : this.n + 1; // whoever only watches is not kept waiting
    this.at = T;
    this.got = this.down = this.thud = this.thrown = undefined;
  }
  // ---- and then
  dark(s, dt) {
    const U = this.ball.material.uniforms,
      { ball, big: r } = this;
    this.night.material.uniforms.uA.value = smooth(DARK - 0.9, DARK + 0.3, s);
    if (s < DARK) return;
    ball.renderOrder = 10;
    ball.visible = true;
    const k = 1 - (1 - clamp((s - DARK) / 2.4)) ** 3;
    ball.position.set(0, lerp(HALF + r * 1.2, 0, k), 0);
    ball.scale.setScalar(4.6 * r);
    U.uRing.value = 0;
    U.uTurn.value += dt * 0.5 * (1 - smooth(DRAIN, MOON + 1, s));
    U.uDrain.value = smooth(DRAIN - 0.6, MOON, s);
    U.uMerge.value = smooth(MOON - 0.2, MOON + 1.3, s);
    if (s > ARMS && !this.creep) {
      this.creep = true;
      slither();
    }
    const deep = 9000; // far above the "sea" of the arms' own space
    this.arms.forEach((arm, i) => {
      const t = s - ARMS - 0.22 * ((i * 5) % 6),
        a = REACH[i] + 0.05 * Math.sin(s * 1.3 + i),
        q = smooth(0.7, 2.6, t), // how far it has closed
        u = [Math.cos(a), -Math.sin(a)],
        o = r / NEAR,
        at = (far, side, z) => [o * (u[0] * far - u[1] * side), o * (u[1] * far + u[0] * side) - deep, z * o];
      const wave = 0.05 * Math.sin(s * 2.1 + i * 2);
      arm.set(
        [
          at(0.25, 0, -0.7),
          at(0.75, 0, -0.65),
          at(1.12, 0.02, -0.4),
          at(1.4 + wave, 0.16, 0),
          at(1.42 + wave, 0.46, 0.35),
          at(lerp(1.5, 1.16, q), lerp(0.85, 0.68, q), 0.5),
          at(lerp(1.62, 0.95, q) + wave, lerp(1.05, 0.62, q), 0.55),
          at(lerp(1.5, 0.84, q) + wave, lerp(1.2, 0.46, q), 0.55),
        ],
        null,
        0,
        smooth(0, 2, t),
        o * 0.19,
        { x: 0, y: deep },
      );
    });
  }
  frame(dt) {
    if (!(dt = this.begin(dt, 34))) return false;
    this.resize();
    const T = this.T,
      s = T - this.lost,
      u = this.u;
    if (s > OVER) {
      this.close();
      return false;
    }
    const cold = smooth(0.4, 3, s);
    this.dim.value = cold * 0.75;
    u.uClear.value = 0.8;
    u.uWob.value = this.still * lerp(0.75, 1.1, cold);
    u.uShow.value = s > CUT ? 0 : smooth(0.7, 2.6, T);
    u.uHole.value
      .copy(u.uU.value)
      .multiplyScalar(lerp(0.12, 0.93, smooth(0.7, 3, T)) * (1 - 0.1 * smooth(ARMS, CUT, s)) * (1 + 0.018 * u.uWob.value * Math.sin(T * 1.1)));
    if (s > CUT && !this.still0) {
      this.still0 = true;
      quiet(0, 0.02);
    }
    if (s > 0.9 && !this.hush) {
      this.hush = true;
      rustle(0, 0.4); // only the wind
    }
    if (!(s > DARK)) {
      this.play(T, dt);
      const f = Math.floor(T * 10);
      if (f !== this.drawn) {
        this.drawn = f;
        this.people();
      }
      this.ball.visible = !(s > 0);
      this.ball.position.set(this.bx, -this.by, 0);
      this.ball.scale.setScalar(4.6 * this.r);
    }
    if (s > 0) this.dark(s, dt);
    return this.show();
  }
  close() {
    for (const m of [this.paper, this.figs]) m.material.uniforms.uMap.value.dispose();
    super.close();
  }
}
