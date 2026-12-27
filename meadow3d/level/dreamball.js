// The second dream, after the evening on which Benjamin is missing. The child's drawing from the first dream has come alive: the three of
// them play ball. A tap at the right moment (while the ring closes round the ball) and it is caught; if not, it drops, and somebody picks it
// up. Nobody can lose. Then the child throws it to the big one with the bag, high up, and it does not come down again: the ball is missing.
// The game stops. In the dark the ball comes back, large and slow. Its colours drain, it is the moon, and something reaches round it from
// behind. The picture is cut off before it has it. Whoever does nothing sees it all the same. Called by the story: `# fx: dream ball`.
import * as THREE from 'three';
import { Slumber, fullVert, canvas, texture } from './slumber.js';
import { Crayons, FAMILY, INK, PAPER, WAX } from './crayon.js';
import { Arm, ARMS as KRAKEN, idle } from './kraken.js';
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
  ARMS = 7.7,
  CUT = 11.6,
  OVER = 12.7;
// where the arms come from, as angles, and which of the kraken's own arms it is
const POSES = KRAKEN.filter((o) => o.wave),
  REACH = [[2.6, 0], [0.5, 1], [-0.55, 0], [-2.65, 1], [1.55, 1], [-1.6, 0]],
  ROOT = 8, // where such an arm leaves the water (SEA0)
  FAR = 3000; // far above that water

const paperFrag = /* glsl */ `uniform sampler2D uMap; uniform float uDim; varying vec2 vUv;
void main(){ vec3 c = texture2D(uMap, vUv).rgb * vec3(.95, .92, .97); gl_FragColor = vec4(mix(c, c * vec3(.34, .36, .62), uDim), 1.); }`;
const figFrag = /* glsl */ `uniform sampler2D uMap; uniform float uDim; varying vec2 vUv;
void main(){ vec4 c = texture2D(uMap, vUv); c.rgb *= vec3(.95, .92, .97); gl_FragColor = vec4(mix(c.rgb, c.rgb * vec3(.34, .36, .62), uDim), c.a); }`;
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
function beachball() {
  const [c, x] = canvas(512, 512),
    W = new Crayons(x, [0, 0, 512, 512], 1.6),
    at = (r, a) => [256 + r * Math.cos(a), 256 + r * Math.sin(a)],
    seam = (i, r) => at(r, (i / 6) * 6.283 + 0.0022 * r); // the stripes are a little twisted
  x.beginPath();
  x.arc(256, 256, 236, 0, 7);
  x.clip();
  [WAX.red, null, WAX.blue, null, WAX.yellow, null].forEach((col, i) => {
    const side = (k) => [30, 100, 170, 236].map((r) => seam(i + k, r));
    if (col) for (const n of [13, 11]) W.scribble(col, 21, side(0), side(1), n, { over: 0.01 });
  });
  for (let i = 0; i < 6; i++) W.line(INK, 11, [6, 80, 160, 232].map((r) => seam(i, r)));
  W.line(INK, 17, W.round(256, 256, 224, 224, -1.9, 1.03), { j: 1 });
  W.done();
  x.globalCompositeOperation = 'destination-over';
  x.fillStyle = PAPER;
  x.fillRect(0, 0, 512, 512);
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
    const skin = beachball();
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
    // the kraken's own arms: the same model, the same light, the same way to curl. What is nearer than the moon is drawn once more before it
    this.zoom = { value: 1 };
    this.arms = REACH.map(([, k], i) => {
      const o = POSES[k],
        arm = new Arm(this.scene, { order: 9 + i * 0.01, near: 11 + i * 0.01, flip: 1 }, L.S, null, null);
      Object.assign(arm.o, { grip: true, to: () => [0, -FAR, 0] });
      arm.pose = { ...o, at: [0, 0], wave: o.wave.map(([x, y]) => [x * o.flip, y]) }; // all curl the same way
      for (const m of arm.all) {
        m.visible = false;
        m.material.vertexShader = 'uniform float uZoom; ' + m.material.vertexShader.replace('vec4(vW,', 'vec4(vW * uZoom,');
        m.material.uniforms.uZoom = this.zoom;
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
      { x: -0.62 * s, y: lerp(285, 275, f), tall: lerp(165, 235, f) },
      { x: lerp(-0.02, 0.02, f) * s, y: lerp(35, 205, f), tall: lerp(245, 370, f) },
      { x: lerp(0.5, 0.62, f) * s, y: lerp(300, 285, f), tall: lerp(290, 430, f) },
    ].map((p, i) => ({ ...FAMILY[i], ...p, wide: lerp(6, 7.5, f), up: 0, hop: 0, bow: 0 }));
    this.pet = { x: lerp(-0.1, -0.3, f) * s, y: lerp(370, 300, f), k: lerp(0.62, 0.9, f), hop: 0 };
    this.r = lerp(44, 64, f); // the ball
    this.big = Math.min(190, w * 0.58); // the ball in the dark
    this.zoom.value = this.big / 125;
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
      m.wax = new Crayons(x, [-w, -HALF, 2 * w, 1000]);
    }
    this.background();
    this.drawn = -1;
  }
  origin(x) {
    x.setTransform(this.k, 0, 0, this.k, this.w * this.k, HALF * this.k);
  }
  background() {
    const { w, f } = this,
      W = this.paper.wax,
      { x } = W;
    this.origin(x);
    W.sun(w * lerp(0.5, 0.56, f), -215, lerp(27, 44, f), 6.5);
    W.cloud(-w * lerp(0.45, 0.6, f), lerp(-235, -170, f), lerp(42, 66, f), 5.5);
    if (f > 0.5) W.cloud(w * 0.3, -160, 46, 5.5);
    W.house(-w * lerp(0.52, 0.2, f), lerp(10, 130, f), lerp(44, 66, f), 6);
    for (const [y, h] of [[lerp(66, 222, f), 34], [lerp(338, 318, f), 38], [436, 36]]) W.grass(-w, w, y, h, 7);
    for (const [u, v] of [[-0.7, 0.8], [-0.42, 0.74], [0.1, 0.77], [0.36, 0.72], [0.62, 0.79]]) W.flower(u * w, v * HALF, 15);
    // the bag stands in the grass; nobody needs it now
    const { x: a, y: b, tall } = this.who[2];
    W.bag(a + tall * lerp(0.27, 0.38, f), b, tall * 0.085, 6);
    W.words('COME PLAY?', -lerp(0, 40, f), -345, lerp(37, 64, f), lerp(7, 9, f));
    W.done();
    x.globalCompositeOperation = 'destination-over';
    x.fillStyle = PAPER;
    x.fillRect(-w, -HALF, 2 * w, 1000);
  }
  // ---- the people. Drawn eight times a second, in one of four versions: that is what makes a drawing breathe
  people() {
    const W = this.figs.wax,
      { x } = W,
      miss = this.T - this.lost > 0.5; // there is no ball: all look up into the sky, the sheep, too
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, x.canvas.width, x.canvas.height);
    this.origin(x);
    W.tick = this.drawn % 4;
    const wide = this.who[0].wide;
    for (const i of [1, 0, 2]) {
      const p = this.who[i];
      W.person(p, { look: miss ? [0.1, -1.1] : [clamp((this.bx - p.x) / 260, -1, 1), clamp((this.by - p.y + p.tall * 0.85) / 200, -1, 1)], oh: miss });
    }
    W.sheep(this.pet.x, this.pet.y, this.pet.k, { hop: this.pet.hop, up: miss ? 1 : 0, wide: wide * 0.85 });
    W.done();
    this.figs.material.uniforms.uMap.value.needsUpdate = true;
  }
  // above the head, in both hands
  hands(p) {
    return [p.x, p.y - p.tall * (1.06 - 0.22 * p.bow) - this.r * 0.85 - 0.16 * p.tall * Math.sin(Math.PI * p.hop)];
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
    const o = r / this.zoom.value;
    this.arms.forEach((arm, i) => {
      const t = s - ARMS - 0.13 * ((i * 5) % 6),
        a = REACH[i][0],
        q = 0.86 * smooth(1.3, 3.7, t), // how far it has closed. It never gets there
        [c, n] = [Math.sin(a), Math.cos(a)], // turns "up" into the way the arm comes out
        out = 0.55 * o, // it grows out from behind the moon
        W = idle(arm.pose, s, i * 1.7, q).map(([x, y, z], j) => {
          const v = y - ROOT - out;
          return [x * c - v * n, x * n + v * c - FAR, z - 40 + j];
        }),
        at = (far, off, z) => [o * (n * far + c * off), o * (-c * far + n * off) - FAR, z * o],
        G = [W[0], W[1], at(0.95, 0, -0.35), at(1.32, 0.03, -0.1), at(1.46, 0.16, 0.2), at(1.34, 0.34, 0.45), at(1.06, 0.42, 0.6), at(0.8, 0.36, 0.68), at(0.68, 0.18, 0.7), at(0.78, 0.04, 0.7), at(0.93, 0.1, 0.7), at(0.92, 0.23, 0.7)];
      arm.set(W, G, q, smooth(0, 1.7, t), arm.pose.wid, { x: 0, y: FAR });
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
    u.uClear.value = 1;
    u.uPure.value = lerp(0.6, 1, smooth(DARK - 1, DARK, s)); // the drawing keeps its colours, and the bad part is as clear as day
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
      const f = Math.floor(T * 8);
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
