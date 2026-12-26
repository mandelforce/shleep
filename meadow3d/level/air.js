// The world of clouds above the high mountain. The player comes out at the tip of the sleepy hat; sheep walk over the clouds, jump
// the fence in front of the great moon and go on to the Luftschloss. Tap its gate: bedtime, one window after the other goes dark.
import { baa, bell, star } from './sound.js';
import { POSTS, LAMP, ROUTE } from './climbplan.js';
import { Curtain } from './curtain.js';
import * as THREE from 'three';
import { LivingSheep } from '../sheeplife.js';
import { starVert, starFrag } from './shaders.js';
import { clamp, lerp, smooth, picFrag, glowFrag, flatFrag, mat, prep } from './hollow.js';
import { Room } from './rooms.js';
import { bellPic } from './climb.js';
import { AIR, MOON, CASTLE, WINDOWS, DOOR, BELL2, PICS, SUMMIT } from './airplan.js';
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const skyFrag = /* glsl */ `uniform vec2 uM; uniform float uR, uDim; varying vec2 vUv; varying vec2 vW;
void main(){ float y = (-vW.y + 140.) / 1240.; vec3 a = vec3(.02, .07, .24), b = vec3(.05, .24, .56), c = vec3(.25, .54, .84); vec3 q = y < .5 ? mix(a, b, y / .5) : mix(b, c, clamp((y - .5) / .4, 0., 1.)); q *= 1. - .28 * uDim;
  float d = max(length(vW - uM) - uR * .98, 0.) / uR; q += vec3(.62, .76, 1.) * (exp(-d * 3.2) * .42 + exp(-d * .9) * .24); gl_FragColor = vec4(q + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 180., 1.); }`;
// the light in the windows: every place in the picture belongs to the window it is nearest to, and each has its own switch
const lightFrag = /* glsl */ `uniform sampler2D map; uniform vec3 uW[${WINDOWS.length}]; varying vec2 vUv; varying vec2 vW;
void main(){ float best = 1e9, on = 0.; vec2 p = vec2(vW.x, -vW.y); for (int i = 0; i < ${WINDOWS.length}; i++) { vec2 q = p - uW[i].xy; float d = dot(q, q); if (i == ${WINDOWS.length - 1}) d *= .3; if (d < best) { best = d; on = uW[i].z; } } gl_FragColor = texture2D(map, vUv) * on; }`;
const streakFrag = /* glsl */ `uniform float uA; varying vec2 vUv; void main(){ float a = vUv.x * vUv.x * smoothstep(.5, .0, abs(vUv.y - .5)) * uA; gl_FragColor = vec4(vec3(.9, .95, 1.) * a, a * .4); }`;
// where the last flight of stairs is at x
const stairAt = (x) => {
  const p = ROUTE.filter((q) => q.y < -2260).reduce((m, q) => (Math.abs(q.x - x) < Math.abs(m.x - x) ? q : m));
  return [p.x, p.y];
};
// the way over the clouds [x, y]; between the two places in LEAP the sheep is in the air
const LANE = [
    // beside the bell, down the stairs, out onto the clouds
    ...[[8748, -2417], ...[8772, 8814, 8856, 8876].map((x) => stairAt(x))].map((p) => SUMMIT.at(...p)),
    [790, 880],
    [930, 882],
    [1090, 884],
    [1590, 890],
    [1850, 886],
    [2050, 876],
    [2220, 866],
    [DOOR.x, DOOR.y - 2],
  ],
  LEAP = [1090, 1590, 300],
  PACE = 150,
  EVERY = 4.4,
  SIZE = 132;
const laneY = (x) => {
  let i = 1;
  while (i < LANE.length - 1 && LANE[i][0] < x) i++;
  const [a, b] = [LANE[i - 1], LANE[i]];
  return lerp(a[1], b[1], smooth(a[0], b[0], x));
};
const START = LANE[0][0],
  END = DOOR.x,
  RUN = (END - START) / PACE,
  HERD = 4,
  LAP = HERD * EVERY;
const zPic = () => {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const q = c.getContext('2d');
  q.strokeStyle = '#eaf3ff';
  q.lineWidth = 11;
  q.lineCap = q.lineJoin = 'round';
  q.beginPath();
  q.moveTo(22, 24);
  q.lineTo(72, 22);
  q.lineTo(24, 74);
  q.lineTo(76, 72);
  q.stroke();
  const t = new THREE.CanvasTexture(c);
  t.premultiplyAlpha = true;
  return t;
};

export class Air extends Room {
  get door() {
    return false; // no door to creak: clouds
  }
  get files() {
    return Object.keys(PICS);
  }
  *steps(T) {
    this.begin();
    const { S, X } = this,
      vert = this.pic(T.air0)
        .vertexShader.replace('void main(){', 'varying vec2 vW; void main(){')
        .replace(/gl_Position/, 'vec4 ww = modelMatrix * vec4(position, 1.); vW = ww.xy; gl_Position'),
      own = (frag, u, add) => {
        const m = mat(frag, u, add);
        m.vertexShader = vert;
        return m;
      };
    this.slide = [];
    const strip = (n, o, m) => {
      const [x, y, w, h, , p] = PICS[n],
        q = this.put(w, h, m || this.pic(T[n]), x + w / 2, y + h / 2, o);
      if (p !== 1) this.slide.push([q, x + w / 2, p]);
      return q;
    };
    this.sky = this.put(1, 1, own(skyFrag, { uM: { value: new THREE.Vector2() }, uR: { value: MOON.r }, uDim: { value: 0 } }), 0, 0, 0);
    this.sky.frustumCulled = false;
    {
      const n = 260,
        g = new THREE.BufferGeometry(),
        h = (i, a) => {
          const v = Math.sin(i * 127.1 + a * 311.7) * 43758.5453;
          return v - Math.floor(v);
        },
        P = new Float32Array(n * 3),
        s = new Float32Array(n),
        f = new Float32Array(n),
        x = new Float32Array(n),
        c = new Float32Array(n * 3).fill(0.96);
      for (let i = 0; i < n; i++) {
        P.set([lerp(-700, 3700, h(i, 1)), -lerp(-420, 640, Math.pow(h(i, 2), 1.15)), 0], i * 3);
        s[i] = i < 16 ? 3.4 + h(i, 3) * 1.6 : 1.1 + h(i, 3) * h(i, 5) * 2.6;
        f[i] = i * 3.7;
      }
      for (const [k, a, z] of [
        ['position', P, 3],
        ['aSize', s, 1],
        ['aPh', f, 1],
        ['aX', x, 1],
        ['aCol', c, 3],
      ])
        g.setAttribute(k, new THREE.BufferAttribute(a, z));
      this.starry = new THREE.Points(g, mat(starFrag, { uTime: S.uTime, uPx: { value: 1 }, uSkyOn: { value: 1 }, uFade: { value: 0.9 } }));
      this.starry.material.vertexShader = starVert;
      this.starry.frustumCulled = false;
      this.starry.renderOrder = 1;
      this.scene.add(this.starry);
    }
    this.moon = this.put(MOON.r * 4.6, MOON.r * 4.6, this.pic(X.moon), MOON.x, MOON.y, 2);
    this.fallen = this.put(300, 5, mat(streakFrag, { uA: { value: 0 } }, true), 0, 0, 1.5);
    this.shoot = -1;
    this.nextShoot = 7;
    this.wisps = [
      [700, 190, 1, 1],
      [1980, 150, 1.15, 2],
      [2860, 250, 0.9, 0],
      [120, 330, 1.05, 3],
    ].map(([x, y, k, i]) => {
      const t = X['cloud' + i],
        m = this.put((t.image.width / 1.55) * k, (t.image.height / 1.55) * k, this.pic(t, 0.75), x, y, 3);
      return { m, x, y, w: x * 0.01 };
    });
    strip('air0', 4);
    yield prep(this.r, this.scene, this.cam);
    this.keep = new THREE.Group();
    this.scene.add(this.keep);
    this.house = strip('air1', 5);
    const W = (this.W2 = WINDOWS.map(
      ([x, y, , h], i) => new THREE.Vector3(CASTLE.x + x * CASTLE.s, CASTLE.y + (y - h * 0.4) * CASTLE.s, 1),
    ));
    this.lit = strip('air2', 5.1, own(lightFrag, { map: { value: T.air2 }, uW: { value: W } }));
    strip('air3', 6);
    strip('air4', 20);
    strip('air5', 30);
    const [lx, ly] = POSTS[POSTS.length - 1];
    this.lamp = this.glow(...SUMMIT.at(lx, ly + LAMP.light * LAMP.s), 190, 190, [1, 0.72, 0.3], 0.5, 6.2);
    yield prep(this.r, this.scene, this.cam);
    {
      const b = BELL2,
        w = 66 * b.s;
      this.bell = this.put(w, (w * 170) / 160, this.pic(bellPic()), b.x, b.y - 86 * b.s, 6.3);
      this.bell.geometry.translate(0, -w * 0.44, 0);
      this.shine = this.glow(b.x, b.y - 50 * b.s, 300, 300, [1, 0.82, 0.45], 0.28, 6.25);
      this.ding = -1;
    }
    this.zs = [0, 1, 2].map(() => this.put(46, 46, this.pic(zPic(), 0), 0, 0, 7));
    yield prep(this.r, this.scene, this.cam);
    // the sheep, each with a bit of cloud under its feet
    this.herd = [];
    for (let i = 0; i < HERD; i++) {
      const q = new LivingSheep({
        size: SIZE,
        px: this.px,
        seed: 81 + i,
        face: 1,
        leap: 0.3,
        calm: true,
        nap: false,
        look: [
          {},
          { wide: 0.96, tall: 1.035, eyes: [1.1, 1.1], ear: 0.3, wool: [1, 0.975, 0.92] },
          { wide: 1.03, tall: 0.97, head: 1.03, ear: 0.78, face: [0.84, 0.84, 0.88] },
          { wide: 1.02, ear: 0.5, wool: [1.0, 0.98, 1.04] },
        ][i],
      });
      yield;
      const t = X['cloud' + i],
        m = this.put(q.w, q.h, this.pic(q.rt.texture), 0, 0, 10 + i * 0.01),
        glow = this.put(
          SIZE * 2,
          SIZE * 1.8,
          mat(glowFrag, { uA: { value: 0 }, uC: { value: new THREE.Vector3(0.75, 0.86, 1) } }, true),
          0,
          0,
          9,
        ),
        puff = this.put(SIZE * 1.35, SIZE * 0.42, this.pic(t, 0.8), 0, 0, 12);
      this.herd.push({ q, m, glow, puff, on: false, went: -1 });
      yield prep(this.r, this.scene, this.cam);
    }
    this.q = { dispose: () => this.herd.forEach((h) => h.q.dispose()) };
    this.cover();
    this.curtain = new Curtain(this.scene, X, 100);
    this.shade.material.uniforms.uC.value.set(0.56, 0.72, 0.94, 1);
    this.cx = 900;
    this.cy = 500;
    for (const h of this.herd) {
      h.q.draw(this.r, null);
      yield prep(this.r, this.scene, this.cam);
    }
    yield prep(this.r, this.scene, this.cam);
    this.state = 2;
  }
  enter() {
    super.enter();
    this.clock = 0;
    this.bed = -1;
    this.up = -1;
    this.hands = false;
    this.ding = 0;
    this.first = 0;
    for (const h of this.herd) {
      h.on = false;
      h.went = -1;
    }
    for (const w of this.W2) w.z = 1;
    const [w] = this.size(this.asp || 1);
    this.cx = w / 2 + AIR.x0 + 60;
    this.cy = 1e4;
  }
  get gone() {
    return CALM ? super.gone : [0.6, 1.3, 1.4];
  }
  size(asp) {
    const h = asp < 1 ? 1200 : 1080,
      w = Math.min(h * asp, AIR.x1 - AIR.x0);
    return [w, w / asp];
  }
  pan(dx, dy) {
    this.hands = true;
    this.cx -= dx;
    this.cy -= dy;
    this.v = this.vy = 0;
  }
  glide(v, w) {
    this.hands = true;
    super.glide(v, w);
  }
  tap(px, py) {
    const [x, y] = this.at(px, py);
    if (
      (Math.abs(x - DOOR.x) < 210 && y > DOOR.y - 330 && y < DOOR.y + 40) ||
      (Math.abs(x - CASTLE.x) < 440 && y > 200 && y < DOOR.y + 20)
    ) {
      this.sleep();
      return;
    }
    if (Math.abs(x - BELL2.x) < 70 && y > BELL2.y - 120 && y < BELL2.y + 30) {
      this.ding = 0;
      bell();
      return;
    }
    for (const h of this.herd)
      if (h.on && Math.hypot(x - h.x, y - h.y + SIZE * 0.45) < SIZE * 0.85) {
        this.tell(h);
        return;
      }
    if (y < 700 && this.shoot < 0) {
      this.shoot = 0;
      this.from = [x, y];
      star();
    }
  }
  // the player counts the sheep on their way to the castle, each of them once
  tell(h) {
    baa(null, h.q.o.seed, SIZE);
    if (h.told) {
      h.q.hop();
      return false;
    }
    h.told = true;
    const [w, hh] = this.wh;
    this.onCount && this.onCount((h.x - this.cam.left) / w, (h.y - SIZE + this.cam.top) / hh);
    return true;
  }
  tellNext() {
    const h = this.herd.filter((o) => o.on && o.m.visible && !o.told).sort((a, b) => b.x - a.x)[0];
    return !!h && this.tell(h);
  }
  // bedtime: nobody new sets out, window after window goes dark; another tap and the castle wakes up again
  sleep(on = this.bed < 0) {
    if (on === this.bed >= 0) return;
    if (!on) {
      if (this.bed < 1.5) return;
      this.bed = -1;
      this.up = 0;
      this.clock = 0;
      for (const h of this.herd) h.went = h.on ? 0 : -1;
    } else {
      this.bed = 0;
      this.up = -1;
    }
  }
  frame(t, dt, asp, W, H, dpr) {
    if (!this.tick(t, dt, asp, W, H, dpr)) return;
    const [w0, h0] = this.size(asp);
    // on an upright screen the view wanders from the tip to the fence by itself, until a finger takes over
    if (!this.hands && this.t > 1.6 && this.t < 14 && !CALM) {
      const goal = Math.min(asp < 1 ? 1330 : AIR.mid, AIR.x1 - w0 / 2 - 20);
      if (goal > this.cx) this.cx += Math.min(230, (goal - this.cx) * 0.9) * dt * smooth(1.6, 3.2, this.t);
    }
    this.cx = clamp(this.cx, AIR.x0 + w0 / 2 + 10, AIR.x1 - w0 / 2 - 10);
    if (w0 > AIR.x1 - AIR.x0 - 20) this.cx = (AIR.x0 + AIR.x1) / 2;
    this.cy = clamp(this.cy, AIR.y0 + h0 / 2, AIR.y1 - h0 / 2);
    const w = w0 * this.zoom,
      h = h0 * this.zoom,
      rise = 260 * Math.pow(1 - smooth(0, 2.4, this.t), 2) * (CALM ? 0 : 1),
      y0 = this.cy - h / 2 + Math.min(rise, AIR.y1 - this.cy - h / 2 + 1e-6 > 0 ? AIR.y1 - this.cy - h / 2 : 0);
    this.look(this.cx - w / 2, y0, w, h);
    // the clouds that carried the player up sink away; they come again when it goes back down
    if (!CALM) this.curtain.update(this.out >= 0 ? smooth(0, 1.2, this.out) : 1 - smooth(0, 1.9, this.t), this.cx - w / 2, y0, w, h);
    const off = this.cx - AIR.mid;
    for (const [m, x, p] of this.slide) m.position.x = x + off * (1 - p);
    const mx = MOON.x + off * 0.72 + (asp < 1 ? 0 : 0),
      my = MOON.y + 5 * Math.sin(t * 0.1);
    this.moon.position.set(mx, -my, 0);
    this.starry.position.x = off * 0.86;
    this.starry.material.uniforms.uPx.value = dpr;
    this.sky.position.set(this.cx, -(y0 + h / 2), 0);
    this.sky.scale.set(w * 1.05, h * 1.05, 1);
    this.sky.material.uniforms.uM.value.set(mx, -my);
    for (const c of this.wisps)
      c.m.position.set(c.x + off * 0.62 + 60 * Math.sin(t * 0.03 + c.w), -(c.y + 8 * Math.sin(t * 0.06 + c.w)), 0);
    // the castle floats a little
    {
      const f = 3.2 * Math.sin(t * 0.45),
        [, y, , hh] = PICS.air1;
      this.house.position.y = this.lit.position.y = -(y + hh / 2 + f);
    }
    // sheep set out one after the other
    this.clock += dt;
    const c = this.clock;
    this.herd.forEach((o, i) => {
      if (!o.on && this.bed < 0 && c > i * EVERY + 0.6 && Math.floor((c - i * EVERY - 0.6) / LAP) > o.went) {
        o.went = Math.floor((c - i * EVERY - 0.6) / LAP);
        o.on = true;
        o.s = this.t < 1 || !this.first ? [900, 560, 200, 0][i] * (i ? 1 : 1) : 0;
        o.told = false;
        o.hop = false;
        if (i === HERD - 1) this.first = 1;
      }
      o.m.visible = o.glow.visible = o.puff.visible = o.on;
      if (!o.on) return;
      o.s += dt * PACE;
      const x = (o.x = START + o.s);
      if (x >= END) {
        o.on = false;
        o.m.visible = o.glow.visible = o.puff.visible = false;
        this.W2[WINDOWS.length - 1].z = Math.max(this.W2[WINDOWS.length - 1].z, this.bed < 0 ? 1.35 : 1);
        return;
      }
      const u = (x - LEAP[0]) / (LEAP[1] - LEAP[0]),
        air = u > 0 && u < 1,
        base = laneY(x),
        step = o.s * 0.085,
        lift = air ? 4 * u * (1 - u) * LEAP[2] : x < LANE[4][0] ? Math.abs(Math.sin(step * 0.5)) * 15 : Math.abs(Math.sin(step)) * 6, // hops down the stairs
        y = (o.y = base - lift),
        k = lerp(1, 0.56, smooth(1640, END, x)),
        { q, m } = o,
        a = smooth(0, 46, o.s) * smooth(END, END - 46, x);
      if (air && !o.hop) {
        q.hop();
        o.hop = true;
      }
      if (!air) o.hop = false;
      const see = x > this.cx - w / 2 - 140 && x < this.cx + w / 2 + 140;
      m.visible = o.glow.visible = o.puff.visible = see;
      if (!see) return;
      q.nextLook = 1e9;
      q.face = 1;
      q.update(t, dt);
      q.p.stride = air ? 0 : 1;
      q.p.step = step;
      q.draw(this.r, [mx - x, y - SIZE * 0.45 - my]);
      const up = air ? 0 : q.up * k;
      m.scale.setScalar(k);
      m.position.set(x, -(y - up - (q.h / 2 - q.foot) * k), 0);
      m.rotation.z = air ? 0.32 * Math.cos(Math.PI * u) : 0.02 * Math.sin(step);
      m.material.uniforms.uA.value = a;
      o.glow.position.set(x, -(y - SIZE * 0.45 * k), 0);
      o.glow.scale.setScalar(k);
      o.glow.material.uniforms.uA.value = 0.34 * a;
      o.puff.position.set(x + 4, -(base + 16 * k), 0);
      o.puff.scale.setScalar(k * (air ? 1 - 0.5 * Math.sin(Math.PI * u) : 1));
      // no cloud under its feet while it is still on the stairs
      o.puff.material.uniforms.uA.value = 0.85 * a * smooth(LANE[4][0] - 40, LANE[4][0] + 60, x) * (air ? 1 - Math.sin(Math.PI * u) : 1);
    });
    // windows
    {
      const n = WINDOWS.length;
      if (this.bed >= 0) this.bed += dt;
      if (this.up >= 0) this.up += dt;
      const late = this.herd.some((o) => o.on);
      this.W2.forEach((q, i) => {
        const gate = i === n - 1;
        let want = 1;
        if (this.bed >= 0) want = gate ? (late || this.bed < n * 0.85 ? 1 : 0.1) : this.bed > 0.25 + i * 0.85 ? 0 : 1;
        else if (this.up >= 0) want = this.up > (n - 1 - i) * 0.22 ? 1 : q.z;
        q.z += (want - q.z) * Math.min(1, dt * (gate ? 1.6 : 3));
      });
      const dark = this.W2.reduce((a, q) => a + (1 - Math.min(1, q.z)), 0) / n;
      this.sky.material.uniforms.uDim.value = smooth(0.2, 0.95, dark);
      const z = this.bed > n * 0.85 && !late ? smooth(0.6, 0.95, dark) : 0;
      this.zs.forEach((m, i) => {
        const u = (t * 0.16 + i / 3) % 1;
        m.visible = z > 0.01;
        m.position.set(CASTLE.x + 50 + 30 * Math.sin(u * 5 + i) + u * 90, -(330 - u * 200), 0);
        m.scale.setScalar(0.6 + u * 0.9);
        m.material.uniforms.uA.value = z * smooth(0, 0.2, u) * smooth(1, 0.7, u) * 0.85;
      });
    }
    if (this.ding >= 0) {
      this.ding += dt;
      if (this.ding > 6) this.ding = -1;
    }
    {
      const d = this.ding,
        a = d >= 0 ? Math.exp(-d * 0.75) : 0;
      this.bell.rotation.z = Math.sin(d * 5.2) * 0.62 * a + 0.025 * Math.sin(t * 0.8);
      this.shine.material.uniforms.uA.value = 0.28 + a * 0.7;
    }
    // now and then a star falls, also when the sky is tapped
    if (this.shoot < 0 && t > this.nextShoot) {
      this.shoot = 0;
      this.from = [this.cx + Math.sin(t * 7) * 0.4 * w, y0 + h * 0.16];
    }
    if (this.shoot >= 0) {
      this.shoot += dt;
      this.nextShoot = t + 9 + 6 * Math.abs(Math.sin(t));
      const u = this.shoot / 0.9;
      if (u > 1) this.shoot = -1;
    }
    this.fallen.visible = this.shoot >= 0;
    if (this.fallen.visible) {
      const u = this.shoot / 0.9,
        [fx, fy] = this.from;
      this.fallen.rotation.z = -0.42;
      this.fallen.position.set(fx + u * 420, -(fy + u * 188), 0);
      this.fallen.material.uniforms.uA.value = Math.sin(Math.PI * u);
    }
    this.r.render(this.scene, this.cam);
  }
}
