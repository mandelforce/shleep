// The sixth evening: three balloons. The lighthouse is dark and locked, a small door high up stands open, and a merchant comes up the hill.
// Three small games, none of which can be lost: silly hats for the sheep, a tower of sheep, and Wooly's way up, which the player steers.
// Then the light goes round over the sea. Back at the fence Wooly floats over, and the others wait. The words are in fence.ink, as always.
// A part of Story (story.js), which fetches this file together with search.js and bubbles.js; `this` is the story.
import * as THREE from 'three';
import { RoundSheep } from '../sheepround.js';
import { paper, PIC } from './search.js';
import { ARMS, HOME, idle } from './kraken.js';
import { keep } from './keep.js';
import { mark } from './story.js';
import { SEAT } from './plan.js';
import { plainVert } from './shaders.js';
import { clamp, lerp, premult, smooth } from './util.js';
import { LIGHT } from './wilds.js';
import { CART, SILLY, SILLYBOX, balloon, cart, duck, hatch, rod } from './merch.js';
import { baa, click, cloth, glow, gust, hoof, jingle, leap, pop, quack, tumble } from './sound.js';

const X = LIGHT.x,
  W = LIGHT.h * 0.135, // the measures of the tower, as in props.js
  GALLERY = LIGHT.y - LIGHT.h * 0.735 - 1,
  // the hill is far away: the sheep are small there, and smaller further up
  size = (y) => 0.225 + Math.max(0, y - 372) * 0.0016,
  // colleague, Dolly, Mary, Wooly, News [x, y]
  HILL = [
    [X - 58, 380],
    [X - 31, 372],
    [X - 4, 373],
    [X + 28, 379],
    [X - 9, 391],
  ].map(([x, y]) => [x, y, size(y)]),
  // the merchant's way up the path, and where the cart comes to a stand
  WAY = [
    [-3790, 566],
    [-3908, 522],
    [-3975, 490],
    [-4022, 458],
    [-4018, 420],
    [X + 63, 392],
  ],
  STAND = [X + 96, 397],
  ROOF = { x: X - 52, y: 291 }, // the chimney of the hut: the second balloon hangs there
  STACK = { x: X - 58, y: 357 }, // and there they climb up
  PITCH = 17.2, // from one back to the next
  COLOURS = [
    ['#ffb3a6', '#f0604f', '#a83250'],
    ['#fff0b0', '#ffc93f', '#d98a2c'],
    ['#b9f0d6', '#3fbf95', '#1f7f7c'],
  ],
  BALL = [80, 100, 0.235]; // a balloon's picture, and its size on the hill

const PANE = /* glsl */ `uniform vec3 uBox; uniform float uA, uOn; varying vec2 vUv;
void main(){ vec2 p = (vUv - .5) * uBox.xy; vec2 q = vec2(p.x, p.y - (uBox.y * .5 - uBox.z)); if (uBox.z > 0. && q.y > 0. && length(q) > uBox.z) discard;
  float a = .9 * (1. - uOn) * uA; vec3 c = mix(vec3(.07, .11, .28), vec3(.16, .23, .47), smoothstep(-.2, 1., vUv.x * .5 + vUv.y - .4)); gl_FragColor = vec4(c * a, a); }`;
// night over the sea, and the beam that goes through it. uBand = the light that passes over the meadow
const SWEEP = /* glsl */ `uniform vec2 uLamp, uSpot; uniform float uDark, uFade, uBeam, uBand, uBandA; varying vec2 vW;
void main(){
  vec2 p = vec2(vW.x, -vW.y), d = (p - uSpot) / vec2(300., 170.), ax = uSpot - uLamp; float L = max(1., length(ax)); ax /= L;
  vec2 q = p - uLamp; float al = dot(q, ax), ac = abs(q.x * ax.y - q.y * ax.x), w = 12. + max(al, 0.) * .055;
  float spot = exp(-dot(d, d)) * uBeam, cone = smoothstep(0., 60., al) * exp(-ac * ac / (w * w)) * smoothstep(L * 1.02, L * .7, al) * uBeam;
  float a = uDark * (1. - spot) * (1. - .6 * cone), x = (p.x - uBand + (p.y - 600.) * .3) / 230., b = uBandA * exp(-x * x);
  vec3 c = vec3(.010, .024, .072) * a + vec3(1., .86, .56) * (uDark * (.13 * spot + .26 * cone) + b);
  gl_FragColor = vec4(mix(c, vec3(.010, .024, .072), uFade), mix(a + b * .3, 1., uFade)); }`;
const THREAD = 'uniform float uA; varying vec2 vUv; void main(){ float a = uA * smoothstep(0., .3, vUv.x) * smoothstep(1., .7, vUv.x); gl_FragColor = vec4(vec3(.98, .96, .88) * a, a); }';

export class Balloons {
  // ---- the start: the fence is empty, and the five are on the hill
  *onHill(need) {
    const L = this.L,
      Z = L.sleep;
    if (this.bell?.m) this.bell.m.visible = false;
    if (this.worn) this.worn.visible = true;
    this.bell = this.laps = this.bub = this.gaze = this.fish = null;
    this.small = 0.24;
    const start = this.empty(HILL),
      first = start.next();
    for (const l of L.living)
      if (!l.act && l.s.x < -2600) {
        l.gone = true;
        l.m.visible = false;
        if (l.sh) l.sh.jump = !(l.sh.m.visible = false);
      }
    this.neck().visible = true;
    this.cap.visible = false; // the nightcap does not lie in the meadow any more
    this.capShade.jump = true;
    this.capShade.m.visible = false;
    L.pond.hideUntil = L.pond.nextJump = Infinity;
    this.stage();
    this.five.forEach((l, i) => {
      l.q.look = [0.6, 0.4, -0.3, -0.6, 0][i];
      l.q.high = false;
      this.sharp(l, 260);
    });
    yield first.value;
    yield* start;
    Object.assign(Z, { need, n: 0, keep: true });
  }
  // the things of this evening: the dark panes, the open door up there, the rod, the cart, the balloons, the merchant
  stage() {
    if (this.dark) return;
    const L = this.L,
      { y, h } = LIGHT,
      dark = (this.dark = { value: 0 }), // 1 = the lamp burns
      pic = (w, hh, draw, order, ...a) => L.mesh(w, hh, PIC, { map: { value: paper(w, hh, (x) => draw(x, ...a)) }, uA: { value: 1 }, uCut: { value: 0 } }, order),
      H = h * 0.735,
      C = X - W * 1.25 - h * 0.42,
      B = y + h * 0.035,
      pane = (x, bottom, w, hh, round, on) =>
        L.mesh(w, hh, PANE, { uBox: { value: new THREE.Vector3(w, hh, round ? w / 2 : 0) }, uA: { value: 1 }, uOn: on }, round ? 40.62 : 41.22).position.set(x, -(bottom - hh / 2), 0);
    L.keeper.away = true;
    L.beam.visible = false;
    pane(X, y - H - h * 0.012, W * 1.12, h * 0.145, 0, dark);
    for (const [u, t] of [[0.2, 0.9], [-0.16, 0.5], [-0.1, 0.27]]) pane(X + u * W, y - H * t, W * 0.24, W * 0.42, 1, dark);
    const out = { value: 0 }; // nobody is at home in the hut
    for (const u of [0.84, 0.2]) pane(C + h * 0.42 * u, B - h * 0.04, h * 0.036, h * 0.05, 1, out);
    pane(C + h * 0.42 * 0.32, B - h * 0.144, h * 0.03, h * 0.036, 1, out);
    this.hatch = pic(60, 90, hatch, 41.24);
    this.hatch.scale.setScalar(0.2);
    this.hatch.position.set(X + 5, -(GALLERY - 9.5), 0);
    this.rod = pic(60, 130, rod, 41.3);
    this.rod.scale.setScalar(0.2);
    this.rod.position.set(X + 24, -(GALLERY - 12.5), 0);
    this.cart = { m: pic(CART.w, CART.h, cart, 53.9), sh: L.shadow(0, 0, 14, 2.6, 0.5), x: WAY[0][0], y: WAY[0][1] };
    this.cart.sh.jump = true;
    this.show(this.cart, false);
    this.balls = COLOURS.map((c, i) => {
      const m = pic(80, 100, balloon, 55, c),
        s = L.mesh(1, 1, THREAD, { uA: { value: 0.9 } }, 54.9);
      m.visible = s.visible = false;
      return { m, s, i, x: 0, y: 0, vx: 0, vy: 0, long: [40, 52, 43][i], k: 1, at: null, on: false };
    });
    this.night = this.night || null;
    this.sweep = L.mesh(1, 1, SWEEP, {
      uLamp: { value: new THREE.Vector2(X, y - h * 0.845) }, uSpot: { value: new THREE.Vector2(X - 400, 700) }, uDark: { value: 0 }, uFade: { value: 0 }, uBeam: { value: 0 }, uBand: { value: 0 }, uBandA: { value: 0 },
    }, 90);
    this.sweep.frustumCulled = false;
    this.sweep.visible = false;
    // the merchant is the shopkeeper of the shop on the mountain, and wears what it wears there
    const l = (this.merchant = L.sheep({ x: WAY[0][0], y: WAY[0][1], size: 134, seed: 47, face: 0, look: 0, px: 1, calm: true, nap: false, leap: 0.34 }));
    l.sh.jump = true;
    l.q.become(new RoundSheep({ head: 1.02, eyes: [1.08, 1.08], ear: 0.55, wool: [1.03, 1.01, 0.98] }));
    L.dressUp(l, keep.stock?.worn || 'hat:ember');
    this.cut(l);
    l.m.visible = l.sh.m.visible = false;
    this.steady();
  }
  // whatever goes on as long as the evening lasts
  steady() {
    this.held = 0;
    this.moves.add((dt) => {
      this.float(dt);
      return false;
    });
  }
  show(c, on) {
    c.m.visible = c.sh.m.visible = on;
    c.on = on;
  }
  // ---- the view: so that at least w x h around (cx, y) is seen
  frame(cx, y, w, h) {
    const vh = Math.max(h, w / this.L.asp);
    return { cx, vh, cy: Math.max(0, this.L.bottom(vh) - vh / 2 - y) };
  }
  *go(cx, y, w, h, k = 2) {
    const v = this.frame(cx, y, w, h);
    for (const l of this.actors) this.sharp(l, v.vh);
    yield* this.see(v.cx, v.vh, v.cy, k);
  }
  // for a jump of the view in the dark
  jump(v) {
    const L = this.L;
    this.eye = { ...v, k: 2, t: 9 };
    Object.assign(L, { cx: v.cx, vh: v.vh, cy: v.cy });
  }
  // after a jump: it stays dark until the pictures of the new place are there
  *sharpView() {
    let t = 0;
    yield 0.15;
    yield () => (t += this.dt) > 3 || !(this.L.queue.length || this.L.run?.length);
  }
  // to = 1: dark, 0: light again
  *dim(to, time = 0.7) {
    const u = this.sweep.material.uniforms.uFade,
      from = u.value;
    let t = 0;
    this.moves.add((dt) => {
      u.value = lerp(from, to, smooth(0, time, (t += dt)));
      return t >= time;
    });
    yield time + 0.05;
  }
  // all five and the merchant look at x
  eyesOn(x) {
    this.watch(x);
    if (this.merchant.act) this.face(this.merchant);
  }
  // ---- 1: the hill
  *hearHill() {
    const L = this.L,
      news = this.five[4];
    let t = 0,
      ring = 1.2;
    this.wander(true);
    this.roam = { l: X - 330, r: this.home.l + this.home.vh * L.asp };
    yield () => {
      t += this.dt;
      if ((ring -= this.dt) < 0) {
        ring = 3.4;
        jingle(0.9);
        news.q.hop();
      }
      // whoever does not look for them is taken there
      return L.view.x0 + L.view.w * 0.3 < X + 90 || t > (Math.abs(L.cx - this.home.cx) > 60 ? 24 : 9);
    };
    yield* this.go(X - 14, 306, 178, 236, 1.7);
    yield 0.5;
  }
  // a slip of paper that the player reads, too
  *readNote(text, ln) {
    const p = document.createElement('div');
    p.className = 'slip';
    p.setAttribute('role', 'status');
    p.textContent = text;
    document.body.append(mark(p, ln));
    cloth();
    this.slip = p;
    yield 2.4;
  }
  *lookUp() {
    const p = this.slip;
    p?.classList.add('off');
    setTimeout(() => p?.remove(), 500);
    this.slip = null;
    for (const i of [4, 0, 3, 1, 2]) {
      this.five[i].q.high = true;
      this.five[i].q.look = clamp((X - this.five[i].act.x) / 60, -0.7, 0.7);
      yield 0.14;
    }
    yield* this.go(X, 222, 116, 150, 1.5);
    yield 1.1;
    yield* this.go(X - 14, 282, 178, 264, 1.8);
  }
  // you? you?
  *lookRound() {
    for (const { q } of this.five) q.high = false;
    for (const looks of [[1, 1, -1, -1, -1], [0.8, -1, 1, -1, 1], [1, 0.8, 1, -1, -0.8]]) {
      this.five.forEach(({ q }, i) => (q.look = looks[i]));
      yield 0.8;
    }
    for (const { q } of this.five) q.look = 0;
    yield 0.4;
  }
  // ---- 2: the merchant
  *cartComes() {
    const L = this.L,
      l = this.merchant,
      c = this.cart;
    this.take(l, ...WAY[0]);
    this.sharp(l, 260);
    const a = Object.assign(l.act, { plain: true, sc: size(WAY[0][1]) });
    this.setCart(c);
    this.show(c, true);
    this.balls.forEach((b, i) => {
      b.on = true;
      b.who = null;
      b.at = () => [c.x + c.sc * (i * 26 + 8), c.y - c.sc * 148];
      const [x, y] = b.at();
      Object.assign(b, { x, y: y - b.long, order: 53 });
    });
    // how far along its way, and how far along the cart is, which it pulls behind it
    const far = [0];
    for (let i = 1; i < WAY.length; i++) far.push(far[i - 1] + Math.hypot(WAY[i][0] - WAY[i - 1][0], WAY[i][1] - WAY[i - 1][1]));
    const total = far.at(-1),
      at = (d) => {
        d = clamp(d, 0, total);
        const i = Math.max(1, far.findIndex((f) => f >= d)),
          k = (d - far[i - 1]) / (far[i] - far[i - 1]);
        return [lerp(WAY[i - 1][0], WAY[i][0], k), lerp(WAY[i - 1][1], WAY[i][1], k)];
      };
    let t = 0,
      ring = 0;
    const time = 7.6;
    this.moves.add((dt) => {
      t += dt;
      if ((ring -= dt) < 0 && t < time) {
        ring = 0.62;
        jingle(0.6);
      }
      const u = smooth(0, time, t) * 0.55 + clamp(t / time) * 0.45,
        d = total * u,
        [x, y] = at(d),
        go = clamp((time - t) * 2);
      a.walked = Math.hypot(x - a.x, y - a.y);
      l.q.heading = t < time - 0.3 ? clamp((x - a.x) / Math.max(0.01, a.walked) , -1, 1) * 1.1 : 0;
      l.q.look = t < time - 0.3 ? Math.sign(x - a.x) : 0;
      Object.assign(a, { x, y, sc: size(y), go: t < time ? go : 0 });
      const [p, q] = at(d - 128 * a.sc),
        k = smooth(0.8, 1, u);
      c.x = lerp(p, STAND[0], k);
      c.y = lerp(q, STAND[1], k);
      c.wob = 0.03 * Math.sin(t * 9) * go;
      this.setCart(c);
      return t > time + 0.3;
    });
    // everybody follows the cart with their eyes
    this.moves.add(() => {
      this.gaze = a.x;
      for (const f of this.five) if (!f.q.speaking) this.face(f);
      return t > time;
    });
    yield* this.go(X + 20, 316, 216, 260, 1.3);
    yield () => t > time;
    yield 0.3;
    this.moves.add(this.bob(l, 1));
  }
  // where the cart stands, and as large as it is there
  setCart(c) {
    c.sc = size(c.y) * 1.25;
    c.m.scale.setScalar(c.sc);
    c.m.position.set(c.x, -(c.y - (CART.foot - CART.h / 2) * c.sc), 0);
    c.m.rotation.z = c.wob || 0;
    c.m.renderOrder = 50 + c.y / 100;
    const s = c.sh;
    Object.assign(s, { x: c.x, y: c.y - 1, rx: 60 * c.sc, ry: 7 * c.sc });
    s.jump = false;
  }
  bob(l) {
    l.q.hop();
    return () => true;
  }
  *showBalloons() {
    this.merchant.q.look = 1;
    for (const b of this.balls) {
      b.vy -= 34;
      b.vx += 14 * (b.i - 1);
      pop();
      yield 0.28;
    }
    this.merchant.q.look = 0;
    yield 0.3;
  }
  // ---- 3: hats, the sillier the better
  *hats() {
    const M = this.merchant,
      note = this.reminder,
      wears = [null, null, null, null, null];
    let n = 0,
      still = 0,
      card = null;
    this.reminder = null;
    this.gaze = null;
    for (const { q } of this.five) q.look = q.heading = 0;
    yield* this.go(X + 20, 330, 208, 176, 2);
    const put = (l) => {
      const i = this.five.indexOf(l);
      let next = ((wears[i] ?? i * 3 + n - 1) + 1) % SILLY.length;
      while (wears.includes(next)) next = (next + 1) % SILLY.length;
      wears[i] = next;
      n++;
      still = 0;
      this.wear(l, next);
      if (card) card = card();
      // the merchant gets happier and happier
      M.q.look = -1;
      M.q.wide = n > 2;
      M.q.hop();
      M.q.speak(null);
      for (const f of this.five) if (f !== l && n > 3) f.q.look = clamp((l.act.x - f.act.x) / 30, -1, 1);
      l.q.look = 0;
    };
    this.prod = (x, y) => {
      const l = this.under(x, y);
      if (l) put(l);
      return !!l;
    };
    this.picking = () => put(this.five[wears.indexOf(null) < 0 ? n % 5 : wears.indexOf(null)]);
    if (note) card = this.card([note]);
    yield () => {
      if ((still += this.dt) > 7) {
        still = 0;
        this.five[Math.max(0, wears.indexOf(null))].q.hop();
      }
      return n >= 8 && !wears.includes(null);
    };
    this.prod = this.picking = null;
    if (card) card();
    yield 0.9;
    M.q.hop();
    M.q.look = 0;
    jingle();
    yield 0.5;
  }
  // the sheep under the finger
  under(x, y) {
    let best = null,
      d = 1.15;
    for (const l of this.five) {
      const s = l.s.size * l.act.sc,
        k = Math.hypot((x - l.act.x) / 0.6, (y - l.act.y + l.act.up + s * 0.6) / 0.78) / s;
      if (k < d) {
        d = k;
        best = l;
      }
    }
    return best;
  }
  wear(l, i) {
    const { q } = l,
      B = SILLYBOX,
      tex = ((this.silly ??= [])[i] ??= paper(B.w, B.h, SILLY[i]));
    if (!l.silly) {
      l.silly = new THREE.Mesh(
        new THREE.PlaneGeometry(B.w, B.h),
        premult(new THREE.ShaderMaterial({ vertexShader: plainVert, fragmentShader: PIC, uniforms: { map: { value: tex }, uA: { value: 1 }, uCut: { value: 0 } } })),
      );
      l.silly.renderOrder = 6;
      q.m.headG.add(l.silly);
      q.grow();
      this.sharp(l);
      this.cut(l);
    }
    l.silly.visible = true;
    l.silly.material.uniforms.map.value = tex;
    const y = 62 + (B.brim - B.h / 2);
    let t = 0;
    this.moves.add((dt) => {
      // it drops onto the head
      t += dt;
      const k = smooth(0, 0.22, t);
      l.silly.position.set(0, y + 60 * (1 - k), 42); // not far in front: when the head turns, the hat has to stay on it
      l.silly.rotation.z = 0.5 * (1 - k) + 0.12 * Math.sin(t * 17) * Math.exp(-t * 5) * k;
      return t > 1;
    });
    pop();
    q.bleat();
    baa([l.act.x, 800], l.s.seed, l.s.size);
    q.down = false;
  }
  // ---- the balloons: each on its thread, light, and a little late. b.at() = where the thread is held
  float(dt) {
    const L = this.L,
      T = this.clock,
      v = L.view;
    if (this.sweep.visible) {
      // over all that is seen
      this.sweep.position.set(v.x0 + v.w / 2, -(v.y0 + v.h / 2), 0);
      this.sweep.scale.set(v.w * 1.5, v.h * 1.5, 1);
    }
    if (dt <= 0) return;
    for (const b of this.balls) {
      b.m.visible = b.s.visible = b.on;
      if (!b.on) continue;
      const [ax, ay] = b.at(),
        long = b.long * b.k,
        n = Math.max(1, Math.ceil(dt / 0.02)),
        h = dt / n,
        lean = (b.lean || 0) + 0.12 * Math.sin(T * 0.9 + b.i * 2.1);
      for (let i = 0; i < n; i++) {
        const tx = ax + long * Math.sin(lean + (b.i - 1) * 0.34 * (b.who ? 1 : 0.4)),
          ty = ay - long * Math.cos(lean);
        b.vx += ((tx - b.x) * 26 - b.vx * 5.2) * h;
        b.vy += ((ty - b.y) * 34 - b.vy * 6) * h;
        b.x += b.vx * h;
        b.y += b.vy * h;
      }
      // (x, y) is its knot
      const dx = b.x - ax,
        dy = b.y - ay,
        far = Math.hypot(dx, dy),
        k = BALL[2] * b.k,
        order = b.who ? b.who.m.renderOrder - 0.004 - b.i * 0.0006 : (b.order ?? 53);
      const turn = clamp(-dx / long, -0.7, 0.7) * 0.6;
      b.m.scale.setScalar(k);
      b.m.position.set(b.x + Math.sin(-turn) * 44 * k, -b.y + 44 * k * Math.cos(turn), 0);
      b.m.rotation.z = turn;
      b.m.renderOrder = order + 0.0003;
      b.s.renderOrder = order;
      b.s.position.set(ax + dx / 2, -(ay + dy / 2), 0);
      b.s.scale.set(1.5 * b.k ** 0.5 * clamp(L.vh / 260, 1, 3), far, 1);
      b.s.rotation.z = Math.atan2(-dy, dx) - Math.PI / 2;
    }
    // how high Wooly floats: tiptoe, a hand's breadth, off
    const w = this.five?.[3];
    if (w?.act && !this.laps && !this.flight) {
      const a = w.act,
        up = [0, 0.9, 3.4, 9][this.held];
      this.airy = (this.airy ?? 0) + (up - (this.airy ?? 0)) * Math.min(1, dt * 1.6);
      a.up = this.airy * (1 + 0.24 * Math.sin(T * (this.held === 1 ? 5 : 1.8)));
      a.tilt = this.held > 1 ? 0.05 * Math.sin(T * 1.3) : 0;
      a.air = this.held > 1;
    }
  }
  // the thread goes over Wooly's back, behind the head
  back(l) {
    return () => {
      const { act: a, s } = l,
        k = s.size * (a.sc || 1);
      return [a.x - 0.02 * k, a.y - a.up - 0.72 * k];
    };
  }
  // from hand to hand
  pass(b, l, time = 0.9) {
    const from = b.at,
      to = this.back(l),
      long = b.long;
    let t = 0;
    b.at = () => {
      const k = smooth(0, time, t),
        [x0, y0] = from(),
        [x1, y1] = to();
      return [lerp(x0, x1, k), lerp(y0, y1, k) - 9 * Math.sin(Math.PI * k)];
    };
    this.moves.add((dt) => {
      b.long = lerp(long, [27, 36, 29][b.i], clamp((t += dt) / time)); // a shorter thread than on the cart
      if (t < time) return false;
      b.at = to;
      b.who = l;
      return true;
    });
  }
  *giveBalloon() {
    const b = this.balls[this.held],
      wooly = this.five[3];
    this.merchant.q.look = -1;
    this.eyesOn(wooly.act.x);
    wooly.q.look = 0;
    if (this.held) yield* this.go(X + 14, 316, 200, 214, 1.7);
    cloth();
    this.pass(b, wooly);
    yield 0.9;
    this.held++;
    wooly.q.wide = true;
    jingle(0.5);
    pop();
    yield 1.3;
    wooly.q.wide = false;
  }
  // ---- 4: the wind, and a tower
  *windTakes() {
    const b = this.balls[1],
      M = this.merchant;
    this.gaze = null;
    M.q.look = 1;
    yield 0.5;
    gust();
    const from = b.at();
    let t = 0;
    b.order = 55;
    b.at = () => {
      const k = smooth(0, 2.5, t);
      return [lerp(from[0], ROOF.x, k) + 16 * Math.sin(k * 7) * (1 - k), lerp(from[1], ROOF.y, k) - 46 * Math.sin(Math.PI * k ** 0.8)];
    };
    // a gust for everybody
    this.moves.add((dt) => {
      t += dt;
      b.long = lerp(52, 30, clamp(t / 2.5));
      const g = 0.16 * smooth(0, 0.4, t) * smooth(2, 0.9, t) * (1 + 0.4 * Math.sin(t * 15));
      for (const l of [...this.five, M]) if (l !== this.five[3]) l.act.tilt = g;
      for (const c of this.balls) c.lean = -4.5 * g;
      this.gaze = b.x;
      for (const l of this.five) {
        this.face(l);
        l.q.high = t > 0.5;
      }
      if (t > 0.3) M.q.look = -1;
      M.q.wide = t > 0.4;
      return t > 2.7;
    });
    yield* this.go(X - 26, 302, 200, 236, 1.5);
    yield () => t > 2.7;
    pop();
    b.lean = 0;
    yield 0.8;
    for (const { q } of this.five) q.high = false;
    M.q.wide = false;
  }
  *tower() {
    const [colleague, dolly, mary, , news] = this.five,
      four = [dolly, mary, colleague, news], // from the bottom to the top
      b = this.balls[1],
      note = this.reminder,
      base = STACK.x,
      S = { t: 0, sway: 0, tries: 0, hit: false };
    let card = null;
    this.reminder = null;
    this.gaze = null;
    yield* this.go(base + 6, 292, 150, 204, 1.8);
    this.eyesOn(base);
    const place = (i) => {
        const w = S.sway * 15 * Math.sin(S.t * 1.45) * (i / 3) ** 1.7;
        return [base + w, i * PITCH, -0.028 * w * (i / 3)];
      },
      up = [];
    // they stand on each other as long as they are in `up`
    this.moves.add((dt) => {
      S.t += dt;
      S.sway += ((up.length === 4 ? 1 : 0.35 * (up.length / 4)) - S.sway) * Math.min(1, dt * 1.4);
      up.forEach((l, i) => {
        const [x, h, tilt] = place(i);
        Object.assign(l.act, { x, y: STACK.y, up: h, tilt, order: 53.6 + i * 0.01, sc: size(STACK.y) });
      });
      return S.over;
    });
    for (;;) {
      // up they go, one after the other
      for (const [i, l] of four.entries()) {
        const a = l.act,
          wait = this.walk(l, base + (i ? 27 : 0) * (i % 2 ? 1 : -1), STACK.y + (i ? 5 : 0), 74);
        yield wait;
        Object.assign(l.q, { heading: 0, look: 0, high: false });
        if (i) {
          const from = [a.x, a.y];
          let t = 0;
          leap([a.x, 800]);
          this.moves.add((dt) => {
            t += dt;
            const k = clamp(t / 0.55),
              [x, h] = place(i);
            Object.assign(a, { x: lerp(from[0], x, k), y: lerp(from[1], STACK.y, k), up: h * k + 15 * Math.sin(Math.PI * k), air: k < 1, order: 53.6 + i * 0.01 });
            return k >= 1;
          });
          yield 0.58;
          a.air = false;
          hoof([a.x, 800], 0, 0.8);
        }
        up.push(l);
        l.q.wide = i > 1;
        yield 0.12;
      }
      dolly.q.sad = true;
      news.q.look = 0.8;
      news.q.high = true;
      S.t = 0;
      if (note && !card && !S.tries) card = this.card([note]);
      // now! Whoever is not sure what to do gets it done for them in the end
      let t = 0,
        pressed = false;
      const tap = () => (pressed = true);
      this.prod = tap;
      this.picking = tap;
      const reach = 5.5 + 3.5 * S.tries,
        off = () => Math.abs(news.act.x + 3 - b.at()[0]);
      yield () => {
        t += this.dt;
        if (t > 16 && off() < 2.5) pressed = true;
        return pressed;
      };
      this.prod = this.picking = null;
      if (card) card = card();
      if (off() < reach || S.tries > 2) break;
      // not quite. They come down softly, all over each other
      S.tries++;
      const fall = up.splice(0);
      cloth();
      fall.forEach((l, i) => {
        const a = l.act,
          x0 = a.x,
          h0 = a.up,
          to = base + [-6, 24, -30, 16][i] * (S.tries % 2 ? 1 : -1),
          y1 = STACK.y + [0, 8, 6, 16][i];
        let t = -0.07 * (3 - i),
          down = false;
        l.q.wide = true;
        this.moves.add((dt) => {
          t += dt;
          const time = 0.42 + 0.12 * i,
            k = clamp(t / time);
          a.x = lerp(x0, to, k);
          a.y = lerp(STACK.y, y1, k);
          a.order = 50 + a.y / 100;
          a.air = k < 1;
          a.up = h0 * (1 - k * k) + 9 * Math.sin(Math.PI * k);
          a.tilt = (i ? 1 : 0.2) * Math.PI * 2 * k * (to > base ? -1 : 1);
          if (k < 1) return false;
          a.up = a.tilt = 0;
          if (!down) {
            down = true;
            tumble(0, 0.6);
            baa([a.x, 800], l.s.seed, l.s.size);
            l.q.bleat();
            l.q.rest = true;
            l.q.p.lie = 0.5;
          }
          return true;
        });
      });
      yield 1.9;
      for (const l of fall) {
        Object.assign(l.q, { rest: false, wide: false, sad: false });
        yield 0.12;
      }
      yield 0.6;
    }
    // got it. The top one comes down with it like a feather, the others hop off
    jingle();
    pop();
    this.pass(b, news, 0.25);
    news.q.wide = true;
    yield 0.5;
    news.q.hop();
    this.merchant.q.hop();
    yield 0.9;
    S.over = true;
    dolly.q.sad = false;
    const h0 = news.act.up,
      x0 = news.act.x;
    let t = 0;
    this.moves.add((dt) => {
      t += dt;
      const k = smooth(0, 2.6, t);
      Object.assign(news.act, { x: lerp(x0, HILL[4][0] - 10, k) + 7 * Math.sin(k * 8) * (1 - k), y: lerp(STACK.y, HILL[4][1], k), up: h0 * (1 - k), tilt: 0.12 * Math.sin(k * 8) * (1 - k), air: k < 0.98, sc: size(lerp(STACK.y, HILL[4][1], k)), order: 54 });
      return t > 2.6;
    });
    for (const [i, l] of [colleague, mary, dolly].entries()) {
      const a = l.act,
        n = this.five.indexOf(l),
        up0 = a.up;
      let u = 0;
      this.moves.add((dt) => {
        u += dt / 0.5;
        const k = clamp(u);
        a.up = up0 * (1 - k) + 8 * Math.sin(Math.PI * k);
        a.x = base + [-16, 14, 0][i] * k;
        a.tilt = 0;
        if (k < 1) return false;
        a.up = 0;
        a.order = null;
        l.q.wide = false;
        this.walk(l, HILL[n][0], HILL[n][1], 52);
        a.sc = HILL[n][2];
        return true;
      });
      yield 0.5;
    }
    yield 1.9;
    for (const l of this.five) Object.assign(l.q, { heading: 0, high: false, wide: false });
    news.act.order = null;
    news.act.air = false;
    this.walk(news, HILL[4][0], HILL[4][1], 40);
    yield 0.4;
    news.q.heading = 0;
  }
  // ---- 5: the nightcap
  *showCap() {
    const w = this.five[3],
      c = this.cap,
      a = w.act,
      k = a.sc,
      M = this.merchant;
    this.gaze = null;
    yield* this.go(X + 40, 330, 156, 170, 1.8);
    w.q.down = true;
    c.renderOrder = 57;
    const from = [a.x, a.y - 14];
    this.capAt = [a.x + 7, a.y + 15];
    c.visible = true;
    cloth(false);
    let t = 0;
    this.moves.add((dt) => {
      t += dt;
      const u = smooth(0, 0.8, t);
      c.scale.setScalar(k * (0.4 + 0.95 * u));
      c.position.set(lerp(from[0], this.capAt[0], u), -(lerp(from[1], this.capAt[1] - 17 * k, u) - 12 * Math.sin(Math.PI * u)), 0);
      c.rotation.z = -1.18 * u;
      return t > 0.8;
    });
    yield 0.6;
    this.eyesOn(this.capAt[0]);
    for (const l of this.five) l.q.down = l !== w;
    yield 0.6;
    M.q.wide = true;
    M.q.down = false;
    yield this.walk(M, this.capAt[0] + 25, this.capAt[1] - 4, 26);
    Object.assign(M.q, { heading: 0, look: -0.8, down: true });
    yield 0.7;
    M.q.down = false;
  }
  *longLook() {
    this.watch(null);
    for (const l of [...this.five, this.merchant]) {
      Object.assign(l.q, { down: false, wide: false, look: 0, stare: true });
      yield 0.1;
    }
    yield 3.2;
    for (const l of [...this.five, this.merchant]) l.q.stare = false;
  }
  *guardCap() {
    const w = this.five[3],
      M = this.merchant;
    this.watch(w.act.x);
    M.q.look = -0.8;
    yield this.walk(w, this.capAt[0] - 3, this.capAt[1] - 6, 24);
    w.act.order = 57;
    this.cap.renderOrder = 57.3; // between its front feet
    w.q.heading = 0;
    w.q.look = 0.7;
    w.q.stare = false;
    yield 0.5;
  }
  *lastBalloon() {
    const M = this.merchant,
      wooly = this.five[3],
      b = this.balls[2];
    // for a while nobody says anything
    M.q.wide = false;
    M.q.stare = true;
    yield 1.3;
    M.q.stare = false;
    M.q.down = true;
    yield 1.1;
    M.q.down = false;
    yield this.walk(M, WAY.at(-1)[0] + 6, WAY.at(-1)[1], 26);
    M.q.look = 1;
    M.q.heading = 0;
    yield 0.7;
    cloth();
    M.q.look = -0.8;
    this.pass(b, wooly, 1.3);
    yield 1.3;
    this.held = 3;
    jingle(0.5);
    yield 1;
    wooly.q.look = 0;
  }
  // ---- 6: up
  *whoGoes() {
    const wooly = this.five[3];
    this.gaze = null;
    for (const looks of [[1, -1, 1, -1, -1], [0.7, 1, -1, 0, 1]]) {
      this.five.forEach(({ q }, i) => (q.look = looks[i]));
      yield 0.75;
    }
    // one after the other they see it
    this.gaze = wooly.act.x;
    for (const i of [2, 4, 1, 0]) {
      const l = this.five[i];
      this.face(l);
      l.q.high = true;
      l.q.wide = true;
      yield 0.35;
    }
    this.face(this.merchant);
    this.merchant.q.high = true;
    wooly.q.look = 0;
    yield 0.9;
    for (const { q } of this.five) q.wide = false;
    yield* this.go(X + 24, 316, 176, 200, 1.6);
  }
  *floatUp() {
    const L = this.L,
      l = this.five[3],
      { act: a, q } = l,
      note = this.reminder,
      F = (this.flight = { x: a.x, h: a.up, v: 0, to: null, t: 0, done: false, wide: 0 }),
      top = a.y - GALLERY + 15; // so high the feet have to get
    let card = note ? this.card([note]) : null;
    this.reminder = null;
    // the finger (or the mouse, or the arrow keys) says where to
    const c = L.canvas,
      steer = (e) => (F.to = L.view.x0 + ((e.clientX - c.getBoundingClientRect().left) / L.W) * L.view.w),
      move = (e) => (e.buttons || e.pointerType === 'mouse') && steer(e),
      key = (e) => {
        const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (d) F.to = clamp((F.to ?? F.x) + d * 14, X - 72, X + 72);
      };
    this.prod = () => true;
    c.addEventListener('pointerdown', steer);
    c.addEventListener('pointermove', move);
    addEventListener('keydown', key);
    // three small clouds on the way, soft enough to bump into
    const puffs = [
        [70, 1, 0],
        [108, -1, 1],
        [146, 1, 2],
      ].map(([h, side, i]) => {
        const m = L.cloudMesh(i, 56, 0.6),
          k = 46 / m.geometry.parameters.width;
        m.scale.setScalar(k);
        return { m, h: a.y - h - 12, side, x: X + side * 150, k, hit: 0, r: 20 };
      }),
      D = { up: [-1, -0.2, 0.7, 0.2].map((u) => paper(120, 90, (x) => duck(x, u))), x: X + 190, on: false, t: 0 };
    D.m = L.mesh(120, 90, PIC, { map: { value: D.up[0] }, uA: { value: 1 }, uCut: { value: 0 } }, 57.5);
    D.m.visible = false;
    D.m.scale.set(-0.21, 0.21, 1);
    D.m.material.side = THREE.DoubleSide;
    a.order = 56.5;
    a.tilt = 0;
    q.look = 0;
    let bumped = 0;
    this.moves.add((dt) => {
      if (F.over) {
        for (const p of puffs) p.m.visible = false;
        D.m.visible = false;
        return true;
      }
      F.t += dt;
      const near = smooth(top, top - 14, F.h), // at the top it waits
        rise = 11.5 * smooth(0, 2, F.t) * near - 26 * bumped;
      bumped = Math.max(0, bumped - dt * 1.6);
      F.h = clamp(F.h + rise * dt, 0, top);
      const wind = 13 * Math.sin(F.t * 0.62) + 7 * Math.sin(F.t * 1.31 + 1),
        help = F.h > top - 16 ? smooth(3, 9, (F.late = (F.late || 0) + dt)) : 0,
        to = F.to == null ? (F.h > top - 16 ? X - 12 : F.x) : lerp(F.to, X - 12, help),
        pull = clamp((to - F.x) * 1.1, -26, 26);
      F.v += (pull + wind * 0.6 * (1 - help) - F.v) * Math.min(1, dt * 1.7);
      F.x = clamp(F.x + F.v * dt, X - 74, X + 74);
      const k = clamp(F.h / top);
      Object.assign(a, { x: F.x, up: F.h + 0.9 * Math.sin(F.t * 1.8), tilt: clamp(-F.v * 0.011, -0.3, 0.3) + 0.04 * Math.sin(F.t * 1.4), sc: lerp(size(a.y), 0.165, k), air: true });
      for (const b of this.balls) b.k = lerp(1, 0.78, k);
      if (Math.abs(F.v) > 7 && !q.speaking) q.look = Math.sign(F.v) * 0.7;
      const fy = a.y - a.up - 11;
      for (const p of puffs) {
        p.on ||= Math.abs(p.h - fy) < 75;
        p.x -= p.side * (p.on ? 9 + 5 * p.hit : 0) * dt;
        p.hit = Math.max(0, p.hit - dt * 1.3);
        const s = p.k * (1 + 0.14 * Math.sin(p.hit * 9) * p.hit);
        p.m.position.set(p.x, -p.h, 0);
        p.m.scale.set(s, s * (1 - 0.2 * p.hit), 1);
        const dx = F.x - p.x;
        if (p.hit <= 0 && Math.abs(dx) < p.r + 6 && Math.abs(fy - p.h) < 14) {
          p.hit = 1;
          bumped = 1;
          F.v += 34 * Math.sign(dx || 1);
          cloth(false);
          q.wide = true;
          this.moves.add(this.later(0.9, () => (q.wide = false)));
        }
      }
      // the duck. It needs no balloon
      if (!D.on && F.h > 100) {
        D.on = true;
        D.y = fy + 4;
        quack();
        q.look = 1;
      }
      if (D.on) {
        D.t += dt;
        D.x -= 34 * dt;
        D.y += (fy + 3 - D.y) * Math.min(1, dt * 1.5);
        D.m.visible = D.x > X - 260;
        D.m.position.set(D.x, -(D.y - 3 * Math.sin(D.t * 2)), 0);
        D.m.material.uniforms.map.value = D.up[Math.floor(D.t * 11) % 4];
        if (!D.said && D.x < F.x + 12) {
          D.said = true;
          quack();
          q.look = -1;
        }
      }
      // the others follow it with their eyes
      for (const f of this.five) if (f !== l) Object.assign(f.q, { high: true, look: clamp((F.x - f.act.x) / 60, -0.9, 0.9) });
      const v = this.frame(lerp(F.x, X, 0.65) - 70 * F.wide, a.y - F.h - 22 + 6 * k, 150 + 170 * F.wide, 176 + 120 * F.wide);
      this.eye = Object.assign(this.eye || {}, v, { k: 2.4 });
      return false;
    });
    this.eye = null;
    yield () => {
      if (card && (F.to != null || F.t > 7)) card = card();
      return F.h > top - 1.5 && Math.abs(F.x - X) < 34;
    };
    this.prod = null;
    c.removeEventListener('pointerdown', steer);
    c.removeEventListener('pointermove', move);
    removeEventListener('keydown', key);
    if (card) card();
    // up there, over the sea
    F.to = X - 12;
    F.late = 9;
    let t = 0;
    this.moves.add((dt) => (F.wide = smooth(0, 2.6, (t += dt))) >= 1);
    q.look = -1;
    yield 3.2;
  }
  later(time, f) {
    return (dt) => (time -= dt) <= 0 && (f(), true);
  }
  *fromBelow() {
    jingle(0.5);
    yield 0.2;
  }
  *balcony() {
    const F = this.flight,
      l = this.five[3],
      { act: a, q } = l;
    q.look = 0;
    F.over = true;
    yield* this.go(X, 214, 108, 124, 1.6);
    const from = { x: a.x, h: a.up },
      feet = a.y - GALLERY;
    let t = 0;
    this.moves.add((dt) => {
      const k = smooth(0, 1.9, (t += dt));
      Object.assign(a, { x: lerp(from.x, X - 14, k), up: lerp(from.h, feet, k), tilt: a.tilt * (1 - k), air: k < 0.97, sc: lerp(a.sc, 0.15, k) });
      return k >= 1;
    });
    yield 2;
    // the balloons wait at the railing
    this.held = 0;
    a.air = false;
    a.tilt = 0;
    for (const b of this.balls) {
      const x = X - 25 + b.i * 2;
      b.who = null;
      b.order = 41.1;
      b.at = () => [x, GALLERY - 5];
    }
    // now on its own feet
    Object.assign(a, { y: GALLERY, up: 0, order: 53 });
    q.look = 1;
    yield 0.6;
    yield this.walk(l, X + 11, GALLERY, 14);
    q.heading = 0.5;
    q.look = 1;
    yield 0.5;
    q.down = true;
    yield 1.6;
    q.down = false;
    q.look = 0;
    yield 1.1;
  }
  *lampOn() {
    const L = this.L,
      l = this.five[3],
      { act: a, q } = l;
    yield this.walk(l, X + 5, GALLERY - 1, 12);
    a.order = 41.21; // behind the panes
    a.sc = 0.13;
    yield this.walk(l, X - 3, GALLERY - 2, 12);
    q.heading = q.look = 0;
    yield 0.9;
    click();
    let t = 0;
    this.moves.add((dt) => {
      t += dt;
      this.dark.value = t < 0.12 ? 0.7 : t < 0.5 ? 0.15 : t < 0.62 ? 0.8 : t < 0.8 ? 0.4 : smooth(0.8, 1.6, t) * 0.6 + 0.4;
      return t > 1.6;
    });
    yield 0.8;
    // its beam, on a clock of its own
    this.turns = { value: 0 };
    L.beam.material.uniforms.uTime = this.turns;
    L.beam.visible = true;
    this.moves.add((dt) => {
      this.turns.value += dt;
      return this.steadyLight;
    });
    glow(0);
    glow(2);
    yield* this.go(X - 20, 262, 220, 300, 1.2);
    for (const f of this.five) if (f !== l) f.q.hop();
    yield 1.6;
  }
  // ---- 7: the light goes round over the sea
  *overSea() {
    const L = this.L,
      K = L.kraken,
      u = this.sweep.material.uniforms,
      A = ARMS[0],
      o = { ...A, at: [0, 0], wave: A.wave.map(([x, y]) => [x * 0.9, y * 0.95]) },
      w = Math.max(660, L.asp * 760),
      vh = w / L.asp > 1250 ? 1250 : Math.max(760, w / L.asp),
      far = { cx: HOME.x - 20, vh, cy: Math.max(0, L.bottom(vh) - vh / 2 - 640) },
      place = { cx: X - 330, vh, cy: far.cy };
    let t = 0,
      empty = false,
      over = false;
    const spot = u.uSpot.value;
    spot.set(X - 330, 700);
    this.sweep.visible = true;
    // nothing but the boat: whoever lives there does not show itself
    this.moves.add((dt) => {
      if (over) {
        for (const m of this.arm.all) m.visible = false;
        K.only = null;
        for (const m of K.meshes) m.visible = K.on;
        return true;
      }
      t += dt;
      K.p = 8.6;
      K.only = empty ? 'nothing' : 'boat';
      const up = empty ? 0 : smooth(6.5, 7.35, t) * smooth(9, 8.3, t);
      this.arm.set(idle(o, t * 1.4, 1, 0), null, 0, up, 17, { x: HOME.x - 236, y: HOME.y + 12 });
      return false;
    });
    this.moves.add((dt) => {
      u.uDark.value = Math.min(0.86, u.uDark.value + dt * 0.6);
      u.uBeam.value = Math.min(1, u.uBeam.value + dt * 0.8);
      return over || u.uBeam.value >= 1;
    });
    // the light goes ahead, the view follows it
    const along = (x0, x1, time, y0 = 690, y1 = 690) => {
      let s = 0;
      this.moves.add((dt) => {
        const k = clamp((s += dt) / time);
        spot.set(lerp(x0, x1, k * k * (3 - 2 * k)), lerp(y0, y1, k));
        return over || k >= 1;
      });
      return time;
    };
    this.eye = { ...place, k: 1.5 };
    yield 1;
    let m = 0;
    const time = along(X - 330, HOME.x + 60, 5);
    this.moves.add((dt) => {
      m += dt;
      const k = clamp(m / 5.4);
      this.eye = { ...far, cx: lerp(place.cx, far.cx, k * k * (3 - 2 * k)), k: 3.4, t: 9 };
      return over || k >= 1;
    });
    yield time;
    yield along(HOME.x + 60, HOME.x - 110, 2.2);
    // on it goes; it gets dark, and it comes round again
    yield along(HOME.x - 110, HOME.x - 1500, 1.9);
    u.uBeam.value = 0;
    empty = true;
    yield 1.5;
    this.moves.add((dt) => (u.uBeam.value = Math.min(1, u.uBeam.value + dt)) >= 1);
    yield along(HOME.x + 1300, HOME.x + 20, 2.4);
    yield along(HOME.x + 20, HOME.x - 140, 2.6);
    yield 0.5;
    yield* this.dim(1);
    over = true;
    u.uDark.value = u.uBeam.value = 0;
    const l = this.five[3];
    Object.assign(l.act, { x: X - 13, order: 53, sc: 0.15, y: GALLERY });
    Object.assign(l.q, { look: -1, wide: true, heading: 0 });
    this.jump(this.frame(X - 8, 212, 112, 130));
    yield* this.sharpView();
    yield* this.dim(0);
    yield 1;
    l.q.look = 0;
    yield 0.3;
  }
  // ---- 8: back at the fence
  *homeAgain() {
    const { L, five } = this,
      { home } = this,
      wooly = five[3];
    yield* this.dim(1, 0.9);
    this.moves.clear();
    this.steadyLight = true;
    this.flight = null;
    this.held = 0;
    this.gaze = null;
    this.dismiss(this.merchant);
    this.show(this.cart, false);
    this.cart.sh.jump = true;
    this.small = 0;
    L.beam.material.uniforms.uTime = L.S.uTime;
    // the nightcap is back in its place, too
    this.capLies();
    this.cap.scale.setScalar(1);
    this.cap.renderOrder = 58.72;
    L.pond.hideUntil = L.pond.nextJump = 0;
    L.gate.shut();
    for (const { q } of five) Object.assign(q, { high: false, sad: false });
    this.jump({ cx: home.cx, vh: home.vh, cy: 0 });
    this.eye = null;
    this.startLaps();
    Object.assign(wooly.act, { floats: true });
    this.balls.forEach((b) => {
      b.on = b.i === 0;
      b.k = 4.3;
    });
    const b = this.balls[0];
    b.long = 25;
    b.who = wooly;
    b.at = this.back(wooly);
    [b.x, b.y] = b.at();
    b.vx = b.vy = 0;
    this.steady();
    // now and then the light comes by
    let t = 3;
    this.moves.add((dt) => {
      if ((t -= dt) > 0 || this.passing) return false;
      t = 9.5;
      this.moves.add(this.passes(0.15));
      return false;
    });
    this.sweep.visible = true;
    yield* this.sharpView();
    yield* this.dim(0, 0.9);
  }
  // the beam goes over the meadow from the left to the right
  passes(a, time = 3.4) {
    const u = this.sweep.material.uniforms,
      v = this.L.view;
    let t = 0;
    return (dt) => {
      const k = (t += dt) / time;
      u.uBand.value = lerp(v.x0 - 500, v.x0 + v.w + 500, k);
      u.uBandA.value = k < 1 ? a : 0;
      return k >= 1;
    };
  }
  *allLie() {
    const { L, five, laps: B } = this,
      wooly = five[3];
    this.hold = B.hold = true;
    yield () => five.every(({ act: a }) => a.does === 'wait' || a.does === 'sleeps');
    this.passing = true;
    // the four that have done their work come once more and lie down in front of the fence
    const v = L.view,
      left = v.x0 - 120,
      room = Math.min(v.w * 0.36, 460);
    let longest = 0;
    for (const [n, i] of [2, 1, 0, 4].entries()) {
      const l = five[i],
        a = l.act,
        x = SEAT.x - room + (room * 1.45 * n) / 3,
        y = [842, 806, 850, 822][n];
      Object.assign(a, { does: 'plays', off: true, x: left - 60 * n, y, order: null, plain: false, up: 0, tilt: 0, sc: 1.05, air: false, gate: false });
      Object.assign(l.q, { rest: false, look: 1, wide: false, stare: false, nod: false });
      l.q.p.lie = 0;
      longest = Math.max(longest, this.walk(l, x, y, 250 + 40 * n));
    }
    yield longest + 0.2;
    for (const i of [2, 1, 0, 4]) {
      const { q } = five[i];
      Object.assign(q, { heading: 0, look: i === 4 || !i ? -0.7 : null, rest: i !== 4 && i !== 0 });
      yield 0.3;
    }
    // Wooly sets out alone
    const a = wooly.act,
      F = (this.final = { t: 0, told: false });
    Object.assign(a, { does: 'plays', off: true, x: left, y: SEAT.y + 6, order: 50 + SEAT.y / 100, sc: 1, gate: false });
    Object.assign(wooly.q, { heading: 0.7, look: 0.6, rest: false, nod: false });
    wooly.q.p.lie = 0;
    const from = left,
      over = SEAT.x + 40;
    this.moves.add((dt) => {
      // slower and slower; over the fence it hangs, until it is counted
      F.t += dt;
      const k = 1 - Math.exp(-F.t / 5.2);
      F.on = (F.on || 0) + (F.told ? dt : 0);
      a.x = lerp(from, over, k) + 46 * F.on;
      a.up = 232 * smooth(0, 0.8, k) * (1 - 0.5 * smooth(0, 7, F.on)) + 7 * Math.sin(F.t * 1.5);
      a.tilt = 0.05 * Math.sin(F.t * 1.1);
      a.air = true;
      return a.x > over + 700;
    });
    yield 3;
  }
  *lightPasses() {
    const { q } = this.five[3];
    this.moves.add(this.passes(0.34, 4));
    yield 1.6;
    for (const i of [4, 0]) this.five[i].q.look = 0.7;
    q.look = 0;
    q.heading = 0;
    yield 1.4;
  }
  *lastFloat() {
    const { L, five } = this,
      wooly = five[3],
      F = this.final;
    let tapped = false,
      t = 0;
    this.picking = () => (tapped = true);
    this.prod = (x, y) => {
      const a = wooly.act,
        r = wooly.s.size * 1.7;
      if (Math.hypot(x - a.x, y - a.y + a.up + wooly.s.size * 0.6) < r) tapped = true;
      return tapped;
    };
    yield () => {
      if ((t += this.dt) > 7) {
        t = 0;
        wooly.q.bleat();
        baa([wooly.act.x, 700], wooly.s.seed, wooly.s.size);
      }
      return tapped;
    };
    this.picking = this.prod = null;
    F.told = true;
    wooly.q.heading = 1;
    baa([wooly.act.x, 700], wooly.s.seed, wooly.s.size);
    wooly.q.bleat();
    L.count++;
    this.due++;
    L.sleep.sheep();
    this.five[0].q.look = null;
    this.five[0].q.rest = true;
    yield 1.6;
  }
}
