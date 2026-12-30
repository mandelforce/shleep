// The fourth evening: the search for Benjamin. The view opens to the right, past the pond as far as the big oak; there the player
// taps the sheep to ask them, and at last finds a bell in the grass by the pond. The words are in fence.ink, as always.
// A part of Story (story.js), which fetches this file when the evening is near and takes over its methods; `this` is the story.
import * as THREE from 'three';
import { RoundSheep } from '../sheepround.js';
import { POND } from './plan.js';
import { plainVert } from './shaders.js';
import { premult, clamp, lerp, smooth } from './util.js';
import { baa, jingle } from './sound.js';
import { keep, save } from './keep.js';
import { mark } from './story.js';

const RIGHT = 1500, // so far the view goes: past the big oak
  BELL = { x: -600, y: 896 }, // in the grass in front of the pond
  BIG = 1.05,
  KOI = { x: -700, y: 842 }, // where it looks out of the water
  // under the oak: colleague, Dolly, Mary, Wooly, News [x, y, how large]
  OAK = [
    [276, 736, 0.96],
    [478, 758, 1.08],
    [664, 762, 1.08],
    [836, 808, 1.32],
    [372, 846, 1.28],
  ],
  // and round the pond, behind the water; News stays on the bank, on the right
  BANK = [
    [-862, 779, 1.06],
    [-754, 757, 0.98],
    [-660, 761, 0.98],
    [-528, 773, 1.1],
  ],
  NEWS = [-374, 846, 1.2];
export { BANK, NEWS, KOI, BIG };

export const paper = (w, h, draw) => {
  const c = document.createElement('canvas'),
    k = 3;
  c.width = w * k;
  c.height = h * k;
  const x = c.getContext('2d'),
    t = new THREE.CanvasTexture(c);
  t.premultiplyAlpha = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; // it is seen small
  t.paint = (...a) => {
    x.setTransform(k, 0, 0, k, 0, 0);
    x.clearRect(0, 0, w, h);
    draw(x, ...a);
    t.needsUpdate = true;
  };
  t.paint();
  return t;
};
const INK = '#2a1a16';
// a small brass bell on a blue ribbon. lies: the ribbon is folded neatly beside it; otherwise it goes round a neck
export const bell = (x, lies = true) => {
  const blue = (w) => {
    x.strokeStyle = INK;
    x.lineWidth = w + 4;
    x.stroke();
    x.strokeStyle = '#5d8fe0';
    x.lineWidth = w;
    x.stroke();
  };
  x.lineJoin = x.lineCap = 'round';
  if (lies)
    for (const [y, l] of [[56, 0], [49, 2], [42, 0]]) {
      x.beginPath();
      x.moveTo(62 + l, y);
      x.lineTo(92 - l, y);
      blue(5);
    }
  else {
    x.beginPath();
    x.moveTo(4, 6);
    x.quadraticCurveTo(48, 26, 92, 6);
    blue(8);
  }
  x.save();
  if (!lies) x.translate(14, 8);
  x.strokeStyle = INK;
  x.lineWidth = 3;
  x.beginPath();
  x.arc(34, 14, 5, 0, 7);
  x.stroke();
  x.beginPath();
  x.arc(34, 57, 5.5, 0, 7);
  x.fillStyle = '#a96c1c';
  x.fill();
  x.stroke();
  const g = x.createLinearGradient(14, 0, 54, 0);
  g.addColorStop(0, '#fff0a6');
  g.addColorStop(0.35, '#ffd04a');
  g.addColorStop(1, '#c98a22');
  x.beginPath();
  x.moveTo(12, 54);
  x.bezierCurveTo(20, 46, 16, 19, 34, 18);
  x.bezierCurveTo(52, 19, 48, 46, 56, 54);
  x.closePath();
  x.fillStyle = g;
  x.fill();
  x.stroke();
  x.strokeStyle = 'rgba(255,255,255,.85)';
  x.lineWidth = 3.4;
  x.beginPath();
  x.moveTo(25, 42);
  x.quadraticCurveTo(25, 28, 31, 25);
  x.stroke();
  x.restore();
};
// the koi as far as the water: look -1..1 to the side, shut = it blinks, blow 0..1 = a round mouth
export const koi = (x, look = 0, shut = false, blow = 0) => {
  x.lineJoin = x.lineCap = 'round';
  x.strokeStyle = INK;
  x.lineWidth = 2.6;
  x.fillStyle = '#fff4e4';
  x.beginPath();
  x.moveTo(16, 80);
  x.bezierCurveTo(8, 34, 28, 8, 50, 8);
  x.bezierCurveTo(72, 8, 92, 34, 84, 80);
  x.fill();
  x.save();
  x.clip();
  x.fillStyle = '#ff8a3a';
  for (const [a, b, r, q] of [[46, 14, 24, 15], [84, 56, 15, 24], [16, 72, 12, 16]]) {
    x.beginPath();
    x.ellipse(a, b, r, q, 0.2, 0, 7);
    x.fill();
  }
  x.restore();
  x.stroke();
  for (const e of [-1, 1]) {
    const a = 50 + e * 17;
    x.fillStyle = shut ? '#ffb27a' : '#fff';
    x.beginPath();
    x.arc(a, 38, 12.5, 0, 7);
    x.fill();
    x.stroke();
    if (shut) {
      x.beginPath();
      x.arc(a, 35, 9, 0.5, 2.6);
      x.stroke();
    } else {
      x.fillStyle = '#1b120f';
      x.beginPath();
      x.arc(a + look * 5.5, 39 + Math.abs(look) * 2, 5.4, 0, 7);
      x.fill();
    }
    // the barbels
    x.beginPath();
    x.moveTo(50 + e * 11, 61);
    x.quadraticCurveTo(50 + e * 21, 63, 50 + e * 23, 72);
    x.stroke();
  }
  x.fillStyle = '#c4572a';
  x.beginPath();
  x.ellipse(50, 60 - blow, 6 + 1.5 * blow, 4.2 + 4 * blow, 0, 0, 7);
  x.fill();
  x.stroke();
};
export const PIC = 'uniform sampler2D map; uniform float uA, uCut; varying vec2 vUv; void main(){ gl_FragColor = vUv.y < uCut ? vec4(0.) : texture2D(map, vUv) * uA; }',
  GLINT = `uniform float uA; varying vec2 vUv; void main(){ vec2 p = abs(vUv * 2. - 1.); float d = p.x + p.y;
    float a = clamp(.035 / (p.x * p.y * 6. + .012) * (1. - max(p.x, p.y)) * .5, 0., 1.) * smoothstep(1., .2, d) + .55 * smoothstep(.5, 0., length(p));
    a = min(1., a) * uA; gl_FragColor = vec4(vec3(1., .95, .72) * a, a); }`;

export class Search {
  // ---- the start: an empty fence
  *empty(places = OAK) {
    const L = this.L,
      S = this;
    S.hold = S.over = true; // nobody jumps tonight
    L.sleep.keep = false;
    L.gate.shut();
    for (const l of L.living)
      if (l.s.x > -2700 && l.s.x < RIGHT + 200) {
        l.gone = true;
        l.m.visible = false;
        if (l.sh) {
          l.sh.jump = true;
          l.sh.m.visible = false;
        }
      }
    if (!S.cap.visible) S.capLies();
    if (!S.five) S.mould();
    // the twins are of one look; the others are those of the evening before
    S.twin ??= new RoundSheep(S.five[2].q.o.look);
    S.round3[1] = S.twin;
    S.five.forEach((l, i) => {
      if (l.act) S.dismiss(l);
      const { q } = l,
        [x, y, sc] = places[i];
      S.take(l, x, y);
      Object.assign(l.act, { sc, plain: true });
      q.become(S.round3[i]);
      q.widen(1.6);
      Object.assign(q, { rest: false, down: false, sad: false, stare: false, wide: false, nod: false, graze: false, murmur: false, bed: false, look: 0, heading: 0 });
      Object.assign(q.p, { lie: 0, stand: 0, air: 0, legs: null });
      S.sharp(l);
      S.cut(l);
    });
    S.attend([0.8, 0.5, -0.5, -0.8, 0.3]);
    S.home = { cx: L.cx, vh: L.vh, l: L.cx - (L.vh * L.asp) / 2 };
    yield () => !L.lift;
    yield 2.2;
  }
  *anew() {
    Object.assign(keep, { name: '', round: 1 });
    save();
    this.engine.forget();
    location.reload();
    yield () => false;
  }
  // each looks where it is told: -1 .. 1
  attend(to) {
    this.five.forEach((l, i) => (l.q.look = to[i]));
  }
  // as many pixels as this view needs
  sharp(l, vh = this.L.vh) {
    const L = this.L;
    l.q.detail(Math.min(((l.act.sc || 1) * L.H * L.dpr) / vh, 1536 / l.q.w, 4));
  }
  // ---- the card of the App: over the meadow, not in the sky
  card(lines, choices, done) {
    const el = document.createElement('div'),
      box = document.createElement('div');
    el.className = 'card' + (choices ? '' : ' note');
    box.setAttribute('role', choices ? 'dialog' : 'status');
    if (choices) box.setAttribute('aria-label', 'A message from shleep');
    for (const { text, tags } of lines) {
      const p = document.createElement(tags.as === 'head' ? 'h2' : 'p');
      p.textContent = text;
      mark(p, tags.ln);
      if (tags.as === 'tip') p.className = 'tip';
      box.append(p);
    }
    const close = () => {
      el.classList.add('off');
      setTimeout(() => el.remove(), 500);
    };
    (choices || []).forEach((c, i) => {
      const b = document.createElement('button');
      b.textContent = c.text;
      mark(b, c.ln);
      b.onclick = () => {
        if (el.classList.contains('off')) return;
        close();
        done(i);
      };
      box.append(b);
    });
    el.append(box);
    document.body.append(el);
    box.querySelector('button')?.focus({ preventScroll: true });
    return close;
  }
  // ---- the view
  // may the player look about? Only between the fence and the oak
  wander(on) {
    this.roam = on ? { l: this.home.l, r: RIGHT } : null;
    if (on) this.eye = null;
    document.body.classList.toggle('roam', on);
  }
  // the view goes there by itself
  *see(cx, vh, cy = 0, k = 2.6) {
    this.wander(false);
    const L = this.L;
    let t = 0;
    this.eye = { cx, vh, cy, k };
    yield () => (t += this.dt) > 4 || Math.abs(L.cx - cx) + Math.abs(L.vh - vh) + Math.abs(L.cy - cy) < 9;
  }
  // close to one or two sheep; y = the middle of their faces
  *closer(cx, y, wide = 330) {
    const L = this.L,
      vh = Math.min(this.far, Math.max(470, wide / L.asp));
    yield* this.see(cx, vh, Math.max(0, L.bottom(vh) - 0.42 * vh - y));
  }
  // all of the meadow's height, on an upright screen a little more, so that the five fit in
  get far() {
    return Math.max(this.home.vh, Math.min(1250, 580 / this.L.asp));
  }
  // ---- the player looks for them
  *explore() {
    const L = this.L,
      P = L.pond,
      note = this.reminder;
    let t = 0,
      close = null,
      seen = false;
    this.reminder = null;
    this.wander(true);
    yield () => {
      t += this.dt;
      const v = L.view,
        moved = Math.abs(L.cx - this.home.cx) > 60;
      if (!moved && !close && t > 11 && note) close = this.card([note]);
      if (moved && close) close = close();
      if (!seen && v.x0 + v.w > POND.x + 120 && v.x0 < POND.x + 200) {
        seen = true; // it does not keep whoever passes waiting
        P.nextJump = Math.min(P.nextJump, P.t + 1.6);
      }
      return v.x0 + v.w * 0.72 > 370;
    };
    if (close) close();
    yield* this.see(560, this.far, 0, 1.8);
    yield 0.4;
  }
  *newsComes() {
    const news = this.five[4],
      { q } = news;
    q.look = 0;
    q.wide = true;
    q.hop();
    baa([news.act.x, 800], news.s.seed, 86);
    q.bleat();
    yield 1;
    for (const i of [2, 0, 3, 1]) {
      this.five[i].q.look = 0;
      this.five[i].q.stare = true;
      yield 0.15;
    }
    q.wide = false;
    this.way = this.nearest(news);
    yield* this.comeClose();
  }
  *newsGoes() {
    yield* this.climbDown();
    this.sharp(this.five[4]);
    this.mind();
    yield 0.5;
  }
  // everybody does what they do best: one keeps watch, two argue, one eats, one listens
  mind() {
    for (const { q } of this.five) q.stare = q.down = q.wide = q.sad = false;
    this.attend([-1, 1, -1, 0, 0.6]);
    this.five[3].q.graze = true;
  }
  // ---- asking: the choices are the sheep themselves
  // known = the answer is given already, on the way to a line of the script (dev/jump.js)
  *pick(choices, known) {
    const L = this.L,
      [colleague, dolly, mary, wooly, news] = this.five,
      who = { Colleague: [colleague], Twins: [dolly, mary], Wooly: [wooly], News: [news] },
      at = new Map();
    let n = -1,
      t = 0;
    this.met ??= new Set([news]);
    for (const c of choices) for (const l of who[c.text.slice(1, -1)]) at.set(l, c.index);
    this.mind();
    if (this.eye) yield* this.see(clamp(L.cx, 380, 700), this.far);
    this.wander(true);
    this.picking = (l) => {
      if (!l) l = [...at.keys()].find((q) => !this.met.has(q)) || wooly; // the space bar
      this.last = l;
      n = at.get(l);
    };
    if (known != null) {
      this.picking([...at.keys()].find((l) => at.get(l) === known));
      this.picking = null; // nobody else may tap now
    }
    yield () => {
      // whoever has not been asked yet hops now and then
      if ((t += this.dt) > 9 && n < 0) {
        const left = [...at.keys()].filter((l) => !this.met.has(l));
        t = 0;
        left[Math.floor(this.clock) % left.length]?.q.hop();
      }
      return n >= 0;
    };
    this.picking = null;
    const l = this.last,
      two = l === dolly || l === mary,
      again = this.met.has(l);
    this.met.add(l);
    if (two) this.met.add(dolly).add(mary);
    l.q.hop();
    baa([l.act.x, 800], l.s.seed, l.s.size);
    l.q.bleat();
    if (again) l.q.look = 0;
    this.asked = false;
    const mid = two && !again ? (dolly.act.x + mary.act.x) / 2 : l.act.x;
    yield* this.closer(mid, l.act.y - l.s.size * l.act.sc * 0.5, two && !again ? 380 : 300);
    return n;
  }
  // who looks where while they talk
  turnTo(who, l) {
    const { q } = l,
      [, dolly, mary] = this.five;
    if (who === 'wooly') {
      q.graze = false;
      // it eats on, but not while it speaks
      let t = 2.6;
      this.moves.add((dt) => {
        if ((t -= dt) > 0 || q.speaking) return false;
        q.graze = !this.bell;
        return true;
      });
    } else if (who === 'dolly' || who === 'mary') {
      dolly.q.look = 0.9;
      mary.q.look = -0.9;
      if (this.asked) q.look = 0;
    } else if (l !== this.five[4]) q.look = 0;
    if (who === 'sheep') q.stare = true;
  }
  // a tap in the meadow
  touch(x, y) {
    if (this.bell?.wait && Math.hypot(x - BELL.x, y - BELL.y) < Math.max(70, 0.09 * this.L.view.w)) {
      this.bell.wait = false;
      return true;
    }
    if (this.picking) {
      let best = null,
        d = 1;
      for (const l of this.five) {
        const s = l.s.size * l.act.sc,
          k = Math.hypot((x - l.act.x) / 0.62, (y - l.act.y + s * 0.47) / 0.58) / s;
        if (k < d) {
          d = k;
          best = l;
        }
      }
      if (best) {
        this.picking(best);
        return true;
      }
    }
    if (Math.hypot((x - POND.x) / POND.rx, (y - POND.y) / (POND.ry * 1.5)) < 1) {
      this.L.pond.shy(x, y);
      return true;
    }
    return false;
  }
  // ---- what they said, put together
  *report() {
    const news = this.five[4],
      { act: a } = news;
    this.five.forEach(({ q }, i) => {
      q.graze = q.stare = false;
      q.look = [0.6, -0.4, -0.7, -0.9, 0][i];
    });
    yield* this.closer(a.x + 30, a.y - news.s.size * a.sc * 0.5);
    news.q.stare = true;
  }
  // ---- back to the pond
  *toPond() {
    const L = this.L,
      news = this.five[4],
      { q, act: a } = news,
      call = this.reminder,
      from = { x: a.x, sc: a.sc };
    this.reminder = null;
    this.layBell();
    L.pond.hideUntil = Infinity; // it saw them coming
    L.pond.nextJump = Infinity;
    q.stare = false;
    const time = this.walk(news, NEWS[0], NEWS[1], 380);
    this.moves.add(() => {
      a.sc = lerp(from.sc, NEWS[2], clamp((from.x - a.x) / (from.x - NEWS[0])));
      return a.x <= NEWS[0] + 0.5;
    });
    yield* this.see(clamp(L.cx, 300, 560), this.far, 0, 3);
    this.wander(true);
    let t = -time;
    yield () => {
      if ((t += this.dt) > 7 && call) {
        t = 0;
        this.talk.say(news, call.text, { time: 3, shout: true });
        baa([a.x, 800], news.s.seed, 86);
      }
      return t > 0.4 - time && L.cx < -240 && L.view.x0 < BELL.x - 60;
    };
    yield () => a.x <= NEWS[0] + 1;
    q.heading = 0;
    q.look = -1;
    q.down = true;
    yield 0.9;
  }
  layBell() {
    const L = this.L,
      m = L.mesh(96, 66, PIC, { map: { value: paper(96, 66, bell) }, uA: { value: 1 }, uCut: { value: 0 } }, 58.97),
      g = L.mesh(120, 120, GLINT, { uA: { value: 0 } }, 59.6, { add: true });
    m.position.set(BELL.x, -BELL.y, 0);
    m.scale.setScalar(0.42);
    m.rotation.z = 0.12;
    g.position.set(BELL.x - 8, -BELL.y + 8, 0);
    this.bell = { m, g, wait: false, t: 0 };
    this.moves.add((dt) => {
      const B = this.bell,
        u = (B.t += dt) % 2.3;
      B.g.material.uniforms.uA.value = B.taken ? 0 : smooth(0, 0.25, u) * smooth(1.1, 0.35, u);
      B.g.rotation.z = 0.5 * u;
      B.g.scale.setScalar(0.7 + 0.5 * smooth(0, 0.3, u));
      return B.taken;
    });
  }
  *findBell() {
    const L = this.L,
      B = this.bell,
      news = this.five[4];
    let t = 0;
    B.wait = true;
    this.wander(true);
    this.picking = () => (B.wait = false); // the space bar, or a tap on News
    yield () => {
      if ((t += this.dt) > 10) {
        t = 0;
        news.q.hop();
      }
      return !B.wait;
    };
    this.picking = null;
    B.taken = true;
    B.g.visible = false;
    jingle();
    let u = 0;
    B.m.renderOrder = 62;
    this.moves.add((dt) => {
      u += dt;
      const k = smooth(0, 0.5, u);
      B.m.scale.setScalar(lerp(0.42, 0.95, k));
      B.m.position.set(BELL.x + 26 * k, -(BELL.y - 34 * k - 16 * Math.sin(Math.PI * k)), 0);
      B.m.rotation.z = 0.12 * (1 - k) + 0.3 * Math.sin(u * 13) * Math.exp(-u * 2.4);
      return u > 2.5;
    });
    news.q.wide = true;
    yield 0.7;
    // a little lower than usual: the answers must not cover the bell
    const vh = Math.min(this.far, Math.max(560, 390 / L.asp));
    yield* this.see((BELL.x + NEWS[0]) / 2 + 20, vh, L.asp < 1 ? 0 : -60);
    news.q.wide = false;
  }
  // ---- good night at the pond
  *gatherPond() {
    const L = this.L,
      cx = (BANK[0][0] + NEWS[0]) / 2 + 14;
    this.five[4].q.down = false;
    yield* this.see(cx, this.far, 0, 1.8);
    this.five[4].q.look = 1;
    let longest = 0;
    [3, 2, 1, 0].forEach((i, n) => {
      const l = this.five[i],
        [x, y, sc] = BANK[i];
      l.q.graze = l.q.stare = l.q.down = false;
      l.act.x = L.view.x0 + L.view.w + 90 + 120 * n;
      l.act.y = y;
      l.act.sc = sc;
      longest = Math.max(longest, this.walk(l, x, y, 210 + 22 * n));
    });
    yield longest + 0.2;
    this.five.slice(0, 4).forEach((l, i) => {
      l.q.heading = 0;
      l.q.look = [0.9, 0.7, 0.6, 0.8][i];
    });
    this.five[4].q.look = 0;
  }
  *wearBell() {
    const news = this.five[4],
      { q, act: a } = news,
      { m } = this.bell,
      from = m.position.clone(),
      size = m.scale.x;
    let t = 0;
    q.look = -0.6;
    this.moves.add((dt) => {
      t += dt;
      const k = smooth(0, 0.8, t);
      m.position.set(lerp(from.x, a.x, k), lerp(from.y, -(a.y - 48), k) + 40 * Math.sin(Math.PI * k), 0);
      m.scale.setScalar(lerp(size, 0.4, k));
      return t >= 0.8;
    });
    yield 0.8;
    m.visible = false;
    const on = this.neck();
    jingle();
    q.look = 0;
    yield 0.9;
    // a few proud steps
    for (const x of [a.x + 34, a.x - 6]) {
      const time = this.walk(news, x, a.y, 70);
      for (let i = 0; i < 2; i++) {
        jingle(0.7);
        this.moves.add(this.swing(on));
        yield time / 2;
      }
    }
    q.heading = 0;
    q.look = 0;
    this.five[0].q.stare = true;
  }
  // the bell round the neck of News, right under the face, where it goes with the head
  neck() {
    if (this.worn) return this.worn;
    const on = new THREE.Mesh(
      new THREE.PlaneGeometry(96, 66),
      premult(
        new THREE.ShaderMaterial({
          vertexShader: plainVert,
          fragmentShader: PIC,
          uniforms: { map: { value: paper(96, 66, (x) => bell(x, false)) }, uA: { value: 1 }, uCut: { value: 0 } },
        }),
      ),
    );
    on.position.set(0, -84, 82);
    on.scale.setScalar(1.15);
    on.renderOrder = 9;
    this.five[4].q.m.headG.add(on);
    return (this.worn = on);
  }
  swing(m) {
    let t = 0;
    return (dt) => {
      t += dt;
      m.rotation.z = 0.22 * Math.sin(t * 15) * Math.exp(-t * 3);
      return t > 1.4;
    };
  }
  *koiPeeks() {
    const L = this.L,
      { q } = this.five[4],
      tex = paper(100, 80, koi),
      m = L.mesh(100, 80, PIC, { map: { value: tex }, uA: { value: 1 }, uCut: { value: 0 } }, 60.4),
      set = (up) => {
        // it comes out of the water: what is below stays unseen
        m.material.uniforms.uCut.value = 1 - up;
        m.position.y = -(KOI.y + 40 * BIG) + 80 * BIG * up;
      };
    m.scale.setScalar(BIG);
    m.position.x = KOI.x;
    set(0);
    q.stare = false;
    q.look = null;
    q.rest = true;
    yield 1.6;
    L.sleep.fall();
    L.pond.ripple(KOI.x, -KOI.y, L.pond.t);
    let t = 0,
      was = '';
    this.moves.add((dt) => {
      t += dt;
      set(0.88 * smooth(0.4, 1.5, t) * smooth(4.9, 4.65, t));
      const look = t < 1.7 ? 0 : t < 2.9 ? 1 : 0,
        shut = Math.abs(t - 3.7) < 0.1,
        now = look + '/' + shut;
      if (now !== was) tex.paint(look, shut);
      was = now;
      if (t < 4.95) return false;
      L.pond.ripple(KOI.x, -KOI.y, L.pond.t);
      m.visible = false;
      return true;
    });
    yield 6.6;
    jingle(0.8);
  }
}
