// The fifth evening: what the koi saw. It does not speak: it blows bubbles with pictures in them, and only when it is quiet. A bubble that is
// tapped bursts, and the koi patiently blows it again. Then back to the fence: the sheep are tired, and still they jump, all for the player.
// Whoever has jumped walks back through the gate on tiptoe and jumps once more. The words are in fence.ink, as always.
// A part of Story (story.js), which fetches this file together with search.js; `this` is the story.
import { paper, bell, koi, PIC, BANK, NEWS, KOI, BIG } from './search.js';
import { SEAT, GATE, POND } from './plan.js';
import { clamp, lerp, smooth } from './util.js';
import { baa, jingle, pop, splash, hinge, leap, hoof, land, murmur } from './sound.js';

const FLOAT = { x: KOI.x + 48, y: 296 }, // where a bubble comes to rest, over all heads
  R = 112, // its radius
  FOLDED = { x: -470, y: 896 }, // where News lays the bell
  UP = 0.88, // how far the koi looks out of the water
  // a lap at the fence, in seconds and units: between two sheep, how fast they run, and how fast they walk back
  GAP = 2.9,
  RUN = 430,
  TIPTOE = 215;

const FILM = /* glsl */ `uniform sampler2D map; uniform float uA, uT, uPop; varying vec2 vUv;
float h(float n){ return fract(sin(n * 91.7) * 4358.5); }
void main(){
  vec2 p = (vUv * 2. - 1.) * 1.3; float r = length(p), a = atan(p.y, p.x);
  float edge = 1. + .018 * sin(a * 3. + uT * 2.1) + .012 * sin(a * 5. - uT * 1.7);
  vec2 q = p / edge; r /= edge;
  float in1 = smoothstep(1., .975, r);
  vec4 pic = texture2D(map, clamp(q * .5 / .94 + .5 + .006 * sin(q.yx * 5. + uT * 1.4), 0., 1.)) * smoothstep(1., .9, r);
  float rim = smoothstep(.62, 1., r) * in1;
  vec3 soap = .62 + .38 * cos(6.283 * (r * .9 + a * .16 + uT * .05 + vec3(0., .33, .62)));
  vec4 c = vec4(vec3(.16, .25, .56) * .62, .62) * in1;                                  // a little night in it, so that the picture is easy to see
  c = c * (1. - pic.a) + pic;
  c += vec4(soap * .85, .7) * rim * rim;
  c += vec4(1.) * .95 * smoothstep(.05, .0, abs(r - .985)) * .75;
  float s = smoothstep(.055, .02, abs(length(q) - .80)) * smoothstep(.5, .15, abs(a - 2.25));       // the moon in it
  c += vec4(.9) * s;
  c = min(c, 1.) * (1. - step(.001, uPop));
  if (uPop > .001) {                                                                               // burst: drops that fly apart
    float n = 16., i = floor((a / 6.283 + .5) * n), f = (i + .5) / n * 6.283 - 3.1416, d = mix(.92, 1.06 + .2 * h(i), uPop);
    float o = length(p - d * vec2(cos(f), sin(f))) / mix(.10, .035, uPop) / (.6 + .7 * h(i + 7.));
    c = vec4(vec3(.86, .94, 1.), 1.) * smoothstep(1., .7, o) * (1. - uPop * uPop);
  }
  gl_FragColor = c * uA;
}`;

// ---- the pictures, 240 x 240: the koi draws only what matters
const INK = '#16204a',
  WOOL = '#fff3dc',
  FACE = '#6b4636';
const stroke = (x, w, col, d) => {
  x.lineCap = x.lineJoin = 'round';
  x.lineWidth = w;
  x.strokeStyle = col;
  x.stroke(new Path2D(d));
};
const shape = (x, col, d, w = 5) => {
  const p = new Path2D(d);
  x.fillStyle = col;
  x.fill(p);
  if (!w) return;
  x.lineJoin = 'round';
  x.lineWidth = w;
  x.strokeStyle = INK;
  x.stroke(p);
};
const dot = (x, a, b, r, col) => {
  x.fillStyle = col;
  x.beginPath();
  x.arc(a, b, r, 0, 7);
  x.fill();
};
// a small sheep seen from the side; it looks to the right, or to the left with way = -1
const lamb = (x, cx, cy, k, way = 1) => {
  x.save();
  x.translate(cx, cy);
  x.scale(k * way, k);
  for (const a of [-26, -10, 14, 28]) stroke(x, 9, INK, `M${a} 24 L${a} 50`);
  let d = '';
  for (let i = 0; i < 11; i++) {
    const [a, b] = [(i / 11) * 6.283, ((i + 1) / 11) * 6.283],
      at = (t) => `${(48 * Math.cos(t)).toFixed(1)} ${(33 * Math.sin(t)).toFixed(1)}`;
    d += (i ? '' : `M${at(a)}`) + ` A14 14 0 0 1 ${at(b)}`;
  }
  shape(x, WOOL, d + 'Z');
  shape(x, FACE, 'M36 -24 C56 -30 74 -18 74 -2 C74 14 62 22 50 20 C38 18 32 4 36 -24Z');
  shape(x, FACE, 'M38 -20 C24 -22 18 -8 24 0 C32 0 38 -8 38 -20Z', 4);
  dot(x, 56, -7, 6.5, '#fff');
  dot(x, 58, -6, 3.2, INK);
  x.restore();
};
const tower = (x, lit) => {
  x.save();
  if (!lit) x.translate(-34, 0);
  const [a, b, c] = lit ? ['#fff6e2', '#ef6a4c', '#ffd75a'] : ['#93a0cf', '#6473ad', '#3a477f'];
  if (lit) {
    for (const [d, q] of [['M120 58 L-20 6 L-20 112Z', 0.5], ['M120 58 L260 6 L260 112Z', 0.5]]) {
      x.globalAlpha = q;
      shape(x, '#ffe489', d, 0);
    }
    x.globalAlpha = 1;
    dot(x, 120, 58, 36, 'rgba(255,228,137,.55)');
  }
  shape(x, lit ? '#3f9b78' : '#33507a', 'M-10 260 L-10 216 C40 192 70 186 120 186 C170 186 205 194 290 222 L290 260Z');
  shape(x, a, 'M96 82 L144 82 L156 194 L84 194Z');
  shape(x, b, 'M93 110 L147 110 L150 138 L90 138Z', 0);
  shape(x, b, 'M87 164 L153 164 L156 194 L84 194Z', 0);
  stroke(x, 5, INK, 'M96 82 L144 82 L156 194 L84 194Z');
  shape(x, c, 'M102 40 L138 40 L138 80 L102 80Z');
  shape(x, b, 'M94 42 L120 18 L146 42Z');
  stroke(x, 7, INK, 'M88 82 L152 82');
  x.restore();
};
const PICTURE = {
  // a sheep with a long stick
  rod(x) {
    stroke(x, 11, INK, 'M92 170 Q130 90 186 48');
    stroke(x, 5.5, '#f0bd72', 'M92 170 Q130 90 186 48');
    lamb(x, 92, 146, 1.12);
  },
  // the end of a line in the water. There is nothing on it, and a fish that is not afraid
  line(x) {
    shape(x, '#3d7fc4', 'M-10 104 Q20 92 50 104 T110 104 T170 104 T250 104 L250 250 L-10 250Z', 0);
    stroke(x, 4, '#bfe0ff', 'M-10 104 Q20 92 50 104 T110 104 T170 104 T250 104');
    stroke(x, 12, INK, 'M250 6 Q180 14 140 40');
    stroke(x, 6, '#f0bd72', 'M250 6 Q180 14 140 40');
    stroke(x, 4, '#fffdf4', 'M140 40 L140 146 Q140 158 145 166 T147 190'); // a loose end
    shape(x, '#fff6ea', 'M126 102 A14 14 0 0 0 154 102Z', 4);
    shape(x, '#ef5a4a', 'M126 102 A14 14 0 0 1 154 102Z', 4);
    shape(x, '#ff9a4e', 'M24 170 L6 150 L8 194 Z');
    shape(x, '#ff9a4e', 'M20 171 C36 142 74 142 92 170 C74 200 36 200 20 171Z');
    dot(x, 73, 163, 7.5, '#fff');
    dot(x, 75.5, 163, 3.8, INK);
    stroke(x, 3.5, INK, 'M80 180 Q73 185 67 180');
  },
  light: (x) => tower(x, true),
  // the same without its light, and somebody on the way there
  dark(x) {
    tower(x, false);
    stroke(x, 6, INK, 'M192 184 Q200 150 222 130');
    stroke(x, 3, '#f0bd72', 'M192 184 Q200 150 222 130');
    lamb(x, 190, 176, 0.6, -1);
  },
};

export class Bubbles {
  // ---- the start: the fence is empty, and the five are at the pond
  *atPond(need) {
    const L = this.L,
      Z = L.sleep;
    // the bell in the grass has done its work the evening before
    if (this.bell?.m) this.bell.m.visible = false;
    this.bell = null;
    this.laps = this.bub = null;
    this.gaze = null;
    const start = this.empty([...BANK, NEWS]),
      first = start.next();
    this.neck().visible = true;
    for (const i of [0, 1, 2, 3, 4]) this.five[i].q.look = [0.7, 0.3, -0.2, -0.7, -1][i];
    L.pond.hideUntil = L.pond.nextJump = Infinity; // it is there, but nobody sees it
    yield first.value;
    yield* start;
    Object.assign(Z, { need, n: 0, keep: true });
  }
  // the bell of News rings, on the right
  *hearPond() {
    const L = this.L,
      news = this.five[4];
    let t = 0,
      ring = 1.6;
    this.wander(true);
    yield () => {
      t += this.dt;
      if ((ring -= this.dt) < 0) {
        ring = 3.4;
        jingle(0.9);
        news.q.hop();
      }
      const v = L.view;
      // whoever does not look for them is taken there
      return v.x0 + v.w * 0.72 > POND.x + 60 || t > (Math.abs(L.cx - this.home.cx) > 60 ? 24 : 9);
    };
    yield* this.see((BANK[0][0] + NEWS[0]) / 2 + 14, this.L.asp > 1 ? Math.min(this.far, 800) : this.far, 0, 1.9);
    yield 0.4;
  }
  // everybody looks at x, and goes back to it after speaking
  watch(x) {
    this.gaze = x;
    for (const l of this.five) this.face(l);
  }
  face(l) {
    const { q, act: a } = l;
    q.stare = q.down = q.wide = false;
    q.look = this.gaze == null ? 0 : clamp((this.gaze - a.x) / 170 / (this.small || 1), -1, 1);
  }
  // who speaks looks at the player; the twins at each other
  address(who, l) {
    const { q } = l,
      [, dolly, mary] = this.five;
    if (this.laps) return;
    if (who === 'dolly' || who === 'mary') {
      dolly.q.look = 0.9;
      mary.q.look = -0.9;
    } else q.look = 0;
    let t = 1;
    this.moves.add((dt) => {
      if ((t -= dt) > 0 || q.speaking) return false;
      if (!this.laps && !q.rest) this.face(l);
      return true;
    });
  }
  *koiDives() {
    jingle();
    if (this.worn) this.moves.add(this.swing(this.worn));
    this.L.pond.splash(KOI.x, -KOI.y, 8, 1);
    this.L.pond.ripple(KOI.x, -KOI.y, this.L.pond.t);
    for (const { q } of this.five) q.wide = true;
    yield 0.5;
    this.watch(KOI.x);
    yield 0.3;
    for (const i of [0, 1, 2, 3]) this.five[i].q.look = [1, 1, 1, 0.9][i]; // and then all look at News
    this.five[4].q.look = 0;
  }
  *bellOff() {
    const L = this.L,
      news = this.five[4],
      { q, act: a } = news,
      m = L.mesh(96, 66, PIC, { map: { value: paper(96, 66, bell) }, uA: { value: 1 }, uCut: { value: 0 } }, 62);
    let t = 0;
    q.down = true;
    yield 0.35;
    this.worn.visible = false;
    jingle(0.8);
    this.moves.add((dt) => {
      t += dt;
      const k = smooth(0, 1, t);
      m.position.set(lerp(a.x, FOLDED.x, k), lerp(-(a.y - 48), -FOLDED.y, k) + 30 * Math.sin(Math.PI * k), 0);
      m.scale.setScalar(lerp(0.4, 0.55, k));
      m.rotation.z = 0.1 * Math.sin(k * 9) * (1 - k);
      if (t > 1) m.renderOrder = 58.97;
      return t > 1;
    });
    yield 1.5;
    q.down = false;
  }
  // ---- the koi
  *goQuiet() {
    const L = this.L;
    this.watch(KOI.x);
    const tex = paper(100, 80, koi),
      m = L.mesh(100, 80, PIC, { map: { value: tex }, uA: { value: 1 }, uCut: { value: 1 } }, 60.4),
      F = (this.fish = { m, up: 0, want: 0, look: 0, blow: 0, nod: -1, shake: -1, away: 0, t: 0 });
    let was = '';
    m.scale.setScalar(BIG);
    this.moves.add((dt) => {
      F.t += dt;
      if (F.away > 0 && (F.away -= dt) <= 0) F.want = UP;
      F.up += (F.want - F.up) * Math.min(1, dt * (F.want ? 3 : 9));
      let up = F.up + 0.02 * Math.sin(F.t * 1.6),
        side = 0;
      if (F.nod >= 0) {
        F.nod += dt;
        up -= 0.2 * Math.sin(F.nod * 9) ** 2 * smooth(1.05, 0.9, F.nod);
        if (F.nod > 1.05) F.nod = -1;
      }
      if (F.shake >= 0) {
        F.shake += dt;
        side = Math.sin(F.shake * 11) * smooth(1.3, 1, F.shake);
        if (F.shake > 1.3) F.shake = -1;
      }
      up = clamp(up);
      m.visible = up > 0.04;
      m.material.uniforms.uCut.value = 1 - up;
      m.position.set(KOI.x + 7 * side, -(KOI.y + 40 * BIG) + 80 * BIG * up, 0);
      const look = Math.round((F.shake >= 0 ? side : F.look) * 4) / 4,
        shut = F.t % 4.3 < 0.13 || F.nod >= 0,
        now = [look, shut, F.blow].join();
      if (now !== was) tex.paint(look, shut, F.blow);
      was = now;
      return F.gone && F.up < 0.03;
    });
    yield 2;
    L.pond.ripple(KOI.x, -KOI.y, L.pond.t);
    F.want = UP;
    yield 1.6;
    F.look = -1;
    yield 0.6;
    F.look = 1;
    yield 0.6;
    F.look = 0;
    yield 0.4;
  }
  // it blows one with a picture in it. The one before floats away
  *bubble(what, big = 0) {
    this.letGo();
    const L = this.L,
      m = L.mesh(2.6 * R, 2.6 * R, FILM, { map: { value: paper(240, 240, PICTURE[what]) }, uA: { value: 1 }, uT: { value: 0 }, uPop: { value: 0 } }, 66),
      B = (this.bub = { m, k: big ? 1.24 : 1, t: 0, pop: -1 });
    this.watch(KOI.x);
    this.moves.add((dt) => this.floats(B, dt));
    yield () => B.t > 3 && B.pop < 0;
    yield 0.5;
  }
  floats(B, dt) {
    const u = B.m.material.uniforms,
      F = this.fish;
    if (B.pop >= 0) {
      // burst. The koi is not cross about it: it takes a breath, and blows it again
      if ((B.pop += dt) < 0.32) u.uPop.value = B.pop / 0.32;
      else B.m.visible = false;
      if (B.off) return true;
      if (B.pop > 1.5 && F.up > 0.7) {
        B.pop = -1;
        B.t = 0;
        u.uPop.value = 0;
        B.m.visible = true;
      }
      return false;
    }
    u.uT.value += dt;
    const was = B.t,
      t = (B.t += dt),
      grow = smooth(0, 1.3, t),
      rise = smooth(1.2, 3, t),
      size = lerp(0.03, 0.4, grow) + 0.6 * rise,
      T = u.uT.value;
    if (!B.off) {
      F.blow = t < 1.25 ? 1 : 0;
      F.look = 0;
      if (was < 1.25 && t >= 1.25) {
        pop();
        this.gaze = FLOAT.x;
        for (const l of this.five) if (!l.q.speaking) this.face(l);
      }
    } else if ((B.off += dt) > 2.4) {
      B.m.visible = false;
      return true;
    }
    const away = B.off || 0,
      mouth = KOI.y - 28,
      r = R * size * B.k;
    B.x = lerp(KOI.x + r * 0.2, FLOAT.x, rise) + 7 * Math.sin(T * 0.9) * rise + 60 * away * away * 0.2;
    B.y = lerp(mouth - r, FLOAT.y, rise) + 6 * Math.sin(T * 1.3) * rise - 70 * away * away;
    B.r = r;
    B.m.position.set(B.x, -B.y, 0);
    B.m.scale.set(size * B.k * (1 + 0.02 * Math.sin(T * 2.3)), size * B.k * (1 - 0.02 * Math.sin(T * 2.3)), 1);
    u.uA.value = 1 - smooth(1.2, 2.4, away);
    return false;
  }
  letGo() {
    if (this.bub) this.bub.off = 0.001;
    this.bub = null;
  }
  *koiNods() {
    this.fish.look = 0;
    this.fish.nod = 0;
    yield 1.3;
  }
  *koiShakes() {
    this.fish.shake = 0;
    yield 1.5;
  }
  *silence() {
    this.letGo();
    this.watch(null);
    for (const { q } of this.five) q.rest = false;
    yield 3;
  }
  // only this one gets no jokes
  *lookHill() {
    const L = this.L;
    yield 1.6;
    for (const i of [4, 2, 3, 1, 0]) {
      const { q } = this.five[i];
      q.look = -1;
      yield 0.22;
    }
    this.gaze = -9999;
    yield* this.see(L.cx - 46, L.vh, 0, 1.2);
    yield 1;
  }
  // asleep on its feet, with its eyes open
  *woolySleeps() {
    const wooly = this.five[3],
      { q, act: a } = wooly;
    this.letGo();
    yield 1.2;
    this.five[4].q.look = -1; // is nobody coming?
    q.look = 0;
    q.stare = true;
    let t = 0;
    this.dozes = true;
    this.moves.add((dt) => {
      t += dt;
      a.tilt = this.dozes ? 0.055 * Math.sin(t * 1.7) * smooth(0, 1, t) : 0;
      return !this.dozes;
    });
    for (let i = 0; i < 3; i++) {
      this.zed(wooly, i);
      if (i === 1) for (const n of [0, 1, 2]) this.five[n].q.look = 0.9;
      yield 0.9;
    }
  }
  // a letter that comes out of a sleeper
  zed(l, i = 0) {
    const { L } = this,
      v = L.view,
      k = L.W / v.w,
      e = document.createElement('div'),
      s = l.s.size * (l.act.sc || 1);
    murmur(l.s.seed);
    e.className = 'tok';
    e.textContent = 'z';
    e.style.left = `${(l.act.x + s * (0.3 + 0.12 * i) - v.x0) * k}px`;
    e.style.top = `${(l.act.y - s * (0.75 + 0.16 * i) - v.y0) * k}px`;
    document.body.append(e);
    setTimeout(() => e.remove(), 800);
  }
  // are they paid for this? They look round at each other: you? you? Then they shake their heads
  *shakeHeads() {
    const five = this.five;
    this.dozes = false;
    for (const looks of [[1, 1, -1, -1, -1], [0.6, -1, 1, 1, -0.6], [1, 1, -1, 0.9, -1]]) {
      five.forEach(({ q }, i) => {
        q.stare = false;
        q.look = looks[i];
      });
      yield 0.85;
    }
    for (const { q } of five) q.look = 0;
    yield 0.5;
    let t = 0;
    this.moves.add((dt) => {
      t += dt;
      five.forEach(({ q }, i) => (q.look = 0.42 * Math.sin((t - 0.07 * i) * 8.5) * smooth(1.6, 1.2, t)));
      return t > 1.6;
    });
    yield 2;
  }
  // ---- back at the fence
  *toFence() {
    const { L, five } = this;
    this.letGo();
    if (this.fish) {
      this.fish.want = this.fish.away = 0;
      this.fish.gone = true;
    }
    this.dozes = false;
    L.pond.hideUntil = L.pond.nextJump = 0;
    L.gate.shut();
    for (const [n, i] of [4, 0, 1, 2, 3].entries()) {
      const l = five[i];
      l.q.stare = false;
      this.walk(l, l.act.x - 700, l.act.y + 4, 215 - 12 * n);
      yield 0.18;
    }
    yield 1.1;
    yield* this.see(this.home.cx, this.home.vh, 0, 1.7);
    this.eye = null;
    this.moves.clear();
    this.startLaps();
    yield 0.3;
  }
  // everybody waits outside the picture, on the left, until it is their turn
  startLaps() {
    const { L, five } = this,
      B = (this.laps = { slot: 0, next: 0, hold: false, line: this.reminder });
    this.reminder = null;
    this.hold = false;
    for (const l of five) {
      const { q } = l;
      Object.assign(q, { stare: false, wide: false, rest: false, graze: false, down: false, nod: false, look: 0, heading: 0 });
      l.act = { x: L.view.x0 - 400, y: SEAT.y, up: 0, tilt: 0, step: 0, go: 0, walked: 0, sc: 1, lap: true, gate: false, does: 'wait', order: null };
      this.sharp(l);
    }
    this.picking = () => this.tellLap();
    this.moves.add((dt) => {
      const slow = dt * (1 - 0.3 * L.sleep.s);
      B.slot -= slow;
      for (const l of five) this.lap(l, slow, dt);
      return this.laps !== B;
    });
  }
  // the ways: over the fence from the left; round behind it; along the path and through the gate
  lap(l, dt, real) {
    const { L, laps: B } = this,
      { q, act: a } = l,
      v = L.view,
      left = v.x0 - 130,
      right = Math.min(v.x0 + v.w + 120, SEAT.x + 720);
    if (a.does === 'wait') {
      const who = [1, 4, 3, 0, 2]; // who comes after whom
      if (B.hold || B.slot > 0 || L.sleep.asleep || a.off || this.five[who[B.next]] !== l) return;
      do B.next = (B.next + 1) % 5;
      while (this.five[who[B.next]].act.off);
      B.slot = GAP;
      if (a.floats) B.floats = l;
      Object.assign(a, { does: 'run', x: Math.min(left, SEAT.x - 430), y: SEAT.y + 6, sc: 1, told: false, hopped: false, gate: false, go: 1 });
      q.heading = 1.2;
      q.look = 1;
    } else if (a.does === 'run') {
      // whoever has a balloon (balloons.js) takes its time, and the others have to wait for it
      const slow = B.floats?.act;
      if (slow && slow !== a && slow.does === 'run' && slow.x > a.x && slow.x < SEAT.x + 330 && a.x > Math.min(SEAT.x - 330, slow.x - 170) - 9) {
        a.go = 0;
        q.look = 0.9;
        q.high = slow.up > 60;
        return;
      }
      q.high = false;
      const x = (a.x += RUN * (a.floats && a.x > SEAT.x - 290 ? 0.36 : 1) * dt),
        k = (x - SEAT.x + 290) / 720,
        air = k > 0 && k < 1;
      a.walked = RUN * dt;
      a.go = air ? 0 : 1;
      a.air = air;
      a.up = air ? Math.sin(Math.PI * k) * (a.floats ? 236 : lerp(205, 168, L.sleep.s)) : 0;
      a.tilt = air ? (a.floats ? 0.07 : 0.3) * Math.cos(Math.PI * k) - (a.flip && !a.floats ? Math.PI * 2 * smooth(0, 1, (k - a.flip) / (0.96 - a.flip)) : 0) : 0;
      a.y = SEAT.y + 6 + 18 * smooth(-60, 400, x - SEAT.x);
      a.order = 50 + (x < SEAT.x + 60 ? SEAT.y : 712) / 100 + 0.02;
      if (air && !a.hopped) {
        a.hopped = true;
        leap([x, a.y]);
      }
      if (!air) {
        if (a.hopped === true) {
          a.hopped = 1;
          hoof([x, a.y], 0, 1.2);
        }
        a.flip = 0;
        if (k > 1 && x > right) Object.assign(a, { does: 'turn', t: 0, go: 0, y0: a.y });
      }
    } else if (a.does === 'turn') {
      a.t += dt;
      q.heading = lerp(1.2, -1.2, smooth(0, 0.5, a.t));
      q.look = a.t < 0.45 ? 0 : -1; // did anybody see it?
      if (a.t > 0.7) Object.assign(a, { does: 'back', gate: true, order: null, from: a.x, still: 0 });
    } else if (a.does === 'back') this.sneak(l, dt, real, left);
  }
  // back again, on tiptoe
  sneak(l, dt, real, left) {
    const { L, laps: B } = this,
      { q, act: a } = l,
      G = L.gate,
      Z = L.sleep;
    if (a.still > 0) {
      // caught, or at the gate, or tired
      a.go = 0;
      if ((a.still -= real) > 0) return;
      a.still = 0;
      q.wide = q.stare = q.nod = false;
      q.look = -1;
      q.heading = -1.2;
      if (a.opens) {
        a.opens = false;
        if (!G.want) hinge([GATE.x, 760], G.toggle());
        a.still = 0.55;
        return;
      }
    }
    const near = a.x - GATE.x;
    if (near > 0 && near < 74 && !G.isOpen) {
      // shut. The first one just opens it. If the player has shut it again, it waits, and looks at them
      if (G.want) return void (a.go = 0);
      a.opens = true;
      a.still = B.opened ? 1.7 : 0.35;
      if (B.opened) {
        q.heading = 0;
        q.look = 0;
        q.stare = true;
      }
      B.opened = true;
      return;
    }
    if (near < 14 && near > -40 && !a.yawned && !B.hold && Z.s > 0.42 && l !== this.five[4]) {
      a.yawned = true;
      a.still = 1.5;
      q.nod = true;
      this.zed(l);
      return;
    }
    const step = TIPTOE * (B.hold ? 2.8 : 1) * dt,
      k = smooth(0, 240, a.from - a.x);
    a.x -= step;
    a.walked = step;
    a.go = 0.8;
    a.y = lerp(a.y0, L.pathY(a.x) + 9, k);
    a.sc = lerp(1, 1.18, k);
    a.up = 5 * Math.abs(Math.sin(a.x / 26));
    // a look at the player now and then
    q.look = (((a.x / 330 + l.s.seed * 0.37) % 1) + 1) % 1 < 0.28 && a.x < GATE.x + 200 ? 0 : -1;
    // the colleague is the first who has had enough
    if (l === this.five[0] && Z.n > 7 && a.x < GATE.x - 170 && a.x > L.view.x0 + 60) this.sleeps(l);
    else if (a.x < left) Object.assign(a, { does: 'wait', go: 0, up: 0, gate: false });
  }
  sleeps(l) {
    const { q, act: a } = l;
    Object.assign(a, { does: 'sleeps', off: true, go: 0, up: 0, air: false });
    Object.assign(q, { look: null, stare: false, wide: false, nod: false, rest: true, heading: 0 });
  }
  // the player counts one that comes to jump: the one that was tapped, or with the space bar the one nearest to the fence
  tellLap(l) {
    if (!l) {
      let d = 700;
      for (const f of this.five) {
        const k = Math.abs(f.act.x - SEAT.x);
        if (f.act.does === 'run' && !f.act.told && k < d) {
          d = k;
          l = f;
        }
      }
    }
    if (!l || l.act.told || this.L.sleep.n >= this.due) return;
    const a = l.act,
      k = (a.x - SEAT.x + 290) / 720;
    a.told = true;
    this.L.count++;
    this.L.sleep.sheep();
    baa([a.x, a.y], l.s.seed, l.s.size);
    l.q.bleat();
    if (k < 0.45 && this.L.sleep.s < 0.55) a.flip = Math.max(0.12, k); // there is still a little joy in it
  }
  *countLaps(n) {
    const Z = this.L.sleep;
    this.laps.hold = false;
    this.due += n;
    yield () => Z.asleep || Z.n >= this.due;
  }
  // Wooly comes, stops in front of the fence, and is asleep. The twins know what to do
  *pushWooly() {
    const { L, five, laps: B } = this,
      Z = L.sleep,
      [, dolly, mary, wooly] = five,
      three = [wooly, dolly, mary],
      narrow = L.asp < 1,
      spot = SEAT.x - 92,
      y = SEAT.y + 6;
    this.hold = B.hold = true;
    yield () => three.every((l) => l.act.does === 'wait');
    for (const l of three) Object.assign(l.act, { does: 'plays', off: true, order: 50 + y / 100, sc: 1, up: 0, tilt: 0, gate: false });
    this.eye = { cx: this.home.cx - (narrow ? 60 : 0), vh: this.home.vh, cy: 0, k: 1.6 };
    const come = (l, x, dy, speed) => {
      Object.assign(l.act, { x: L.view.x0 - 130, y: y + dy, order: 50 + (y + dy) / 100 });
      return this.walk(l, x, y + dy, speed);
    };
    yield come(wooly, spot, 0, 270);
    wooly.q.heading = 1.1;
    wooly.q.look = 1;
    yield 0.3;
    wooly.q.nod = true;
    for (let i = 0; i < 2; i++) {
      this.zed(wooly, i);
      yield 0.8;
    }
    come(mary, spot - 128, 14, 330);
    yield 0.35 + come(dolly, spot - 112, -14, 300);
    for (const l of [dolly, mary]) l.q.heading = 1.1;
    dolly.q.look = 0;
    mary.q.look = 0;
    yield 0.6;
    dolly.q.look = mary.q.look = 1;
    // one, two ... it only rocks; and over
    const w = wooly.act;
    let t = 0,
      down = false;
    leap([spot, y]);
    if (narrow) this.eye = { ...this.eye, cx: this.home.cx + 105, k: 2.2, t: 0 };
    this.moves.add((dt) => {
      t += dt;
      const push = 16 * Math.sin(Math.PI * clamp(t / 0.55)) + 44 * smooth(0.6, 0.85, t) * smooth(1.7, 1.1, t);
      dolly.act.x = spot - 112 + push;
      mary.act.x = spot - 128 + push;
      const k = clamp((t - 0.72) / 1.35);
      w.x = lerp(spot, SEAT.x + 312, k) + (t < 0.72 ? push * 0.6 : 0);
      w.up = 176 * Math.sin(Math.PI * k);
      w.tilt = -Math.PI * 2 * smooth(0.02, 0.95, k) - (t < 0.6 ? 0.1 * Math.sin(Math.PI * clamp(t / 0.55)) : 0);
      w.y = lerp(y, SEAT.y + 14, k);
      if (k > 0.3) w.order = 57.14;
      if (k >= 1 && !down) {
        down = true;
        land([w.x, w.y]);
        w.tilt = 0;
        this.sleeps(wooly); // it has not noticed anything
      }
      return down;
    });
    yield 2.5;
    if (narrow) this.eye = { ...this.eye, cx: this.home.cx - 60, t: 0 };
    for (let i = 0; i < 2; i++) {
      Z.sheep();
      L.count++;
      this.due++;
      yield 0.45;
    }
    dolly.q.look = 1;
    mary.q.look = -1;
    yield 0.6;
    dolly.q.look = mary.q.look = 0;
    dolly.q.heading = mary.q.heading = 0;
    // back to the end of the line, after the words
    let q = 2.9;
    this.moves.add((dt) => {
      if ((q -= dt) > 0) return false;
      for (const [i, l] of [dolly, mary].entries()) {
        let time = this.walk(l, L.view.x0 - 140, l.act.y, 250 - 30 * i);
        this.moves.add((d) => (time -= d) < 0 && (Object.assign(l.act, { does: 'wait', off: false, go: 0 }), true));
      }
      this.eye = { ...this.eye, cx: this.home.cx, t: 0 };
      B.slot = Math.min(B.slot, 0.4);
      return true;
    });
    this.hold = false;
  }
  // the player's eyes fall shut. News was on its way back once more, and does not get any further than the gateway
  *lastLap() {
    const { L, laps: B } = this,
      news = this.five[4],
      { act: a, q } = news;
    B.hold = true;
    this.picking = null;
    for (const l of this.five) if (l !== news && l.act.does === 'back') this.sleeps(l);
    if (!L.gate.want) L.gate.toggle();
    yield () => !(a.does === 'run' && a.x < SEAT.x + 430);
    if (a.does === 'wait') Object.assign(a, { x: L.view.x0 - 110, y: L.pathY(L.view.x0) + 9 });
    const x = GATE.x + 6,
      way = Math.abs(x - a.x);
    Object.assign(a, { does: 'plays', off: true, gate: true, order: null, up: 0, tilt: 0, sc: 1.16, air: false });
    q.stare = q.wide = q.nod = false;
    if (way > 8) yield this.walk(news, x, L.pathY(x) + 9, Math.max(190, way / 2));
    this.sleeps(news);
    yield 0.4;
  }
  // ---- a tap in the meadow
  poke(x, y) {
    const { L, bub: B, fish: F, laps } = this;
    if (B && B.pop < 0 && B.t > 0.5 && Math.hypot(x - B.x, y - B.y) < B.r * 1.1) {
      B.pop = 0;
      B.m.material.uniforms.uPop.value = 0.01;
      pop();
      splash([B.x, B.y], 0.4);
      F.blow = 0;
      F.look = 0;
      return true;
    }
    let best = null,
      d = 1;
    for (const l of this.five || []) {
      if (!l.act || !l.m.visible) continue;
      const a = l.act,
        s = l.s.size * a.sc * (laps && a.does === 'run' ? 1.5 + 0.8 * L.sleep.s : 1), // the sleepier, the more generous
        k = Math.hypot((x - a.x) / 0.62, (y - a.y + a.up + l.s.size * a.sc * 0.47) / 0.58) / s;
      if (k < d) {
        d = k;
        best = l;
      }
    }
    if (best) {
      const { q, act: a } = best;
      if (laps && a.does === 'run') this.tellLap(best);
      else if (laps && a.does === 'back') {
        // caught
        if (!a.still || a.opens !== true) a.still = Math.max(a.still, 1.9);
        q.heading = 0;
        q.look = 0;
        q.nod = false;
        q.wide = q.stare = true;
        if (laps.line && !this.talk.now) this.talk.say(best, laps.line.text, { time: 2, whisper: true });
      } else if (!laps) q.hop();
      baa([x, y], best.s.seed, best.s.size);
      return true;
    }
    if (laps && L.gate.hit(x, y)) {
      hinge([x, y], L.gate.toggle());
      return true;
    }
    if (Math.hypot((x - POND.x) / POND.rx, (y - POND.y) / (POND.ry * 1.5)) < 1) {
      // it goes under, and comes back when it is quiet again
      L.pond.ripple(x, -y, L.pond.t);
      if (F && !F.gone && F.want) {
        F.want = 0;
        F.away = 2.2;
        L.pond.splash(KOI.x, -KOI.y, 6, 1);
      }
      return true;
    }
    return false;
  }
}
