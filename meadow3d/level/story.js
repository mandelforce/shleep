// The story, as far as it goes: three evenings at the fence. Until it is over the player sees nothing but the fence and does not know that
// there is a world around it. Which evening it is stays in keep.round; what the app says before each stands in title.js.
//   1  counting works, the player falls asleep
//   2  in the middle somebody comes running: Benjamin is missing. The others hush them: The Client is present
//   3  it takes longer than it should, the sheep stare, and just as the eyes fall shut something takes the sheep with the nightcap
// A part of Level (level.js). Scenes are written as generators: `yield 1.5` waits so many seconds.
import * as THREE from 'three';
import { Arm } from './kraken.js';
import { giftTex } from './gifts.js';
import { HATBOX } from './hats.js';
import { keep, save } from './keep.js';
import { clamp, lerp, smooth } from './util.js';
import { hoof, baa, slither, snatch, land } from './sound.js';
import { quiet } from './audio.js';

const NEED = { 1: 10, 2: 10, 3: 14 }; // sheep until the player sleeps
const FRONT = -2474; // where the sheep with the nightcap stands (scenery.js)
const HAT = { x: -2434, y: 850 }; // where the nightcap comes to rest
// the five that come to the nightcap: round it, in front of the fence
const ROUND = [
  [-2582, 822],
  [-2516, 786],
  [-2430, 772],
  [-2344, 794],
  [-2278, 838],
];

export class Story {
  constructor(L) {
    this.L = L;
    this.round = 0; // 0 = no story: the player is free to look at the whole world
    this.run = null; // the scene that plays
    this.wait = 0;
    this.gloom = 0; // 0 .. 1: how much the sheep have lost heart
    this.hold = false; // no new sheep set out to jump
    this.over = false;
    this.moves = new Set(); // whatever is on its way: functions of dt that return true when they have arrived
    const px = Math.min(2, ((L.H * L.dpr) / 941) * 1.1);
    this.front = L.living.find((l) => l.s.x === FRONT);
    // two more sheep, hidden until they are needed: the one with the news, and one more that hushes
    this.extra = [
      [57, 3, 128],
      [43, 1, 132],
    ].map(([seed, look, size]) => {
      const l = L.sheep({ x: FRONT, y: 780, size, seed, face: 0, look, px, calm: true, nap: false, leap: 0.3 });
      l.m.visible = l.sh.m.visible = false;
      l.sh.jump = true;
      return l;
    });
    this.arm = new Arm(L.scene, { order: 58.55, near: 58.65, flip: 1 }, L.S, null, null);
    for (const m of this.arm.all) m.visible = false;
    this.cap = L.spr(giftTex('hat:night', true), 0, 0, HATBOX.w, HATBOX.h, 58.72, { fine: 0 }).m;
    this.cap.visible = false;
    this.capShade = L.shadow(HAT.x, HAT.y, 30, 7, 0);
    this.capShade.jump = true;
    this.capShade.m.visible = false;
  }
  get talk() {
    return this.L.talk;
  }
  begin(round) {
    const L = this.L,
      f = this.front;
    this.round = round;
    this.run = null;
    this.hold = false;
    this.gloom = round === 3 ? 0.35 : 0;
    L.sleep.need = NEED[round];
    L.sleep.n = 0;
    L.dressUp(f, 'hat:night');
    f.q.murmur = false;
    f.q.stare = false;
    for (const l of L.jumpers) l.q.stare = l.q.sad = false;
  }
  // the n-th sheep of this evening was counted
  counted(n) {
    if (this.round === 2 && n === 5) this.play(this.benjamin());
    if (this.round === 3) {
      this.gloom = clamp(0.35 + n / 12);
      if (n === 4) this.front.q.stare = true;
    }
  }
  slept() {
    if (this.round === 3) return this.play(this.taken());
    keep.round = this.round + 1; // whoever sleeps on goes on with the next evening
    save();
  }
  play(scene) {
    this.run = scene;
    this.wait = 0;
  }
  update(t, dt, inView, cast, mx, my) {
    if (!this.round) return;
    if (this.run) this.L.sleep.since = this.L.sleep.blink = 0; // nobody wakes up because of a scene, and nobody misses it
    if (this.run && (this.wait -= dt) <= 0) {
      const n = this.run.next();
      if (n.done) this.run = null;
      else this.wait = n.value || 0;
    }
    for (const m of this.moves) if (m(dt)) this.moves.delete(m);
    for (const j of this.L.jumpers) {
      j.q.sad = this.gloom > 0;
      j.q.stare = this.gloom > 0.65;
    }
    for (const l of this.actors || []) this.draw(l, t, dt, cast, mx, my);
  }
  // ---- sheep that act: a = { x, y, up, tilt, sc, step, go }
  take(l, x, y) {
    l.act = { x, y, up: 0, tilt: 0, step: 0, go: 0 };
    l.sh.jump = true;
    l.q.hopT = l.q.nap = -1;
    (this.actors ??= []).push(l);
    return l;
  }
  dismiss(l) {
    l.act = null;
    l.m.visible = l.sh.m.visible = false;
    this.actors = this.actors.filter((a) => a !== l);
  }
  draw(l, t, dt, cast, mx, my) {
    const { q, m, s, sh, act: a } = l,
      sc = a.sc ?? 1;
    a.step += dt * 13 * a.go;
    q.p.stride = a.go;
    q.p.step = a.step;
    q.update(t, dt);
    q.draw(this.L.renderer, [mx - a.x, a.y - s.size * 0.45 - my]);
    const up = a.up + q.up + Math.abs(Math.sin(a.step)) * 6 * a.go;
    m.visible = sh.m.visible = true;
    m.material.uniforms.uA.value = 1;
    m.scale.setScalar(sc);
    m.position.set(a.x, -(a.y - up - (q.h / 2 - q.foot) * sc), 0);
    m.rotation.z = a.tilt + q.tilt;
    m.renderOrder = l === this.front ? 58.6 : 58.32 + (a.y - 740) / 600; // all in front of the fence
    cast({ ...sh, y: a.y - 1 }, a.x, 1 - 0.7 * clamp(up / 120));
    if (a.go > 0.3 && Math.floor(a.step / Math.PI) !== a.foot) {
      a.foot = Math.floor(a.step / Math.PI);
      hoof([a.x, a.y], 0, 0.5);
    }
  }
  walk(l, x, y, speed = 300) {
    const a = l.act,
      x0 = a.x,
      y0 = a.y,
      time = Math.hypot(x - x0, y - y0) / speed;
    let u = 0;
    l.q.look = Math.sign(x - x0) || 0;
    this.moves.add((dt) => {
      u = Math.min(1, u + dt / time);
      a.x = lerp(x0, x, u);
      a.y = lerp(y0, y, u);
      a.go = Math.min(1, u * 8, (1 - u) * 8 + 0.02) * clamp(speed / 200, 0.55, 1);
      if (u >= 1) a.go = 0;
      return u >= 1;
    });
    return time;
  }
  // ---- 2: Benjamin
  *benjamin() {
    const [news, other] = this.extra,
      f = this.front,
      edge = this.L.view.x0 - 110,
      say = (l, s, time, how) => {
        this.talk.say(l, s, { time, ...how });
        baa([l.act ? l.act.x : l.s.x, 800], l.s.seed, how?.shout ? 86 : 150);
        return time + 0.15;
      };
    this.hold = true;
    this.take(news, edge, 778);
    news.q.wide = true;
    const time = this.walk(news, -2330, 800, 460);
    yield time * 0.6;
    f.q.stir = 30; // it was nearly asleep
    f.q.look = 1;
    yield time * 0.4;
    news.q.look = -1;
    news.q.hop();
    yield say(news, 'Benjamin is missing!', 2.3, { shout: true });
    this.take(other, edge, 742);
    this.walk(other, Math.max(edge + 165, -2660), 748, 330);
    yield say(f, 'Shh! We’re working.', 2.2, { whisper: true });
    news.q.hop();
    yield say(news, 'But Benjamin is GONE!', 2.2, { shout: true });
    yield say(other, 'Shhh!', 1.2, { whisper: true });
    yield say(f, 'Not in front of The Client.', 2.6, { whisper: true });
    // and only now do they all look at the player
    news.q.look = f.q.look = other.q.look = 0;
    news.q.stare = other.q.stare = f.q.stare = true;
    news.q.wide = false;
    yield 1.5;
    yield say(news, 'Baa.', 1.7);
    f.q.stare = other.q.stare = news.q.stare = false;
    yield say(f, 'Never break character.', 2.1, { whisper: true });
    const back = this.walk(news, edge, 778, 210);
    this.walk(other, edge, 742, 170);
    yield 0.8;
    f.q.look = null;
    this.hold = false;
    yield back;
    this.dismiss(news);
    this.dismiss(other);
  }
  // ---- 3: the arm
  *taken() {
    const L = this.L,
      f = this.front,
      size = f.s.size;
    this.hold = true;
    this.over = true;
    yield 4.9; // good night was said, the eyes are falling shut
    this.take(f, f.s.x, f.s.y);
    const A = (this.reach = { up: 0, grip: 0, t: 0 });
    slither([L.view.x0, 850]);
    this.moves.add((dt) => {
      A.t += dt;
      A.up = smooth(0, 1.35, A.t);
      A.grip = smooth(1.15, 1.45, A.t);
      this.bend();
      return A.gone;
    });
    yield 0.95;
    L.sleep.startle();
    this.onStartle && this.onStartle();
    f.q.look = -1;
    f.q.stare = false;
    f.q.wide = true;
    yield 0.4;
    snatch([f.s.x, 800]);
    f.q.look = 0;
    this.talk.say(f, 'Baa!', { time: 0.95, shout: true });
    baa([f.s.x, 800], f.s.seed, 86);
    f.act.up = 0;
    let u = 0;
    this.moves.add((dt) => {
      u += dt;
      f.q.p.air = 1; // the legs kick
      f.act.up = 34 * smooth(0, 0.5, u);
      f.act.tilt = 0.1 * Math.sin(u * 21) * smooth(0, 0.3, u);
      return u > 0.95;
    });
    yield 0.95;
    // it is pulled out of the picture so fast that the nightcap does not notice at first
    this.capOff();
    const from = f.act.x;
    let p = 0;
    this.moves.add((dt) => {
      p += dt / 0.62;
      const k = p * p * (1.6 * p + 0.4);
      f.act.x = from - k * 330 - k * (from - L.view.x0) * 0.6;
      f.act.tilt = 0.32 * smooth(0, 0.4, p);
      f.act.up = 34 + 14 * p;
      if (f.act.x > L.view.x0 - size * 2.6) return false;
      A.gone = true;
      for (const m of this.arm.all) m.visible = false;
      this.dismiss(f);
      f.gone = true;
      return true;
    });
    quiet(0.22, 0.5);
    yield 0.95; // it hangs in the air ...
    let w = 0;
    const c = this.cap,
      [x0, y0] = [c.position.x, -c.position.y],
      lie = HAT.y - 17;
    this.moves.add((dt) => {
      // ... and sails down like a leaf
      w = Math.min(1, w + dt / 2.7);
      const k = w * w * (3 - 2 * w) * 0.5 + w * 0.5,
        sway = Math.sin(w * 9.5) * (1 - w);
      c.position.set(lerp(x0, HAT.x, k) + 34 * sway, -(lerp(y0, lie, k) - 9 * Math.abs(sway)), 0);
      c.rotation.z = 0.34 * Math.cos(w * 9.5) * (1 - w) * smooth(0, 0.1, w) - 1.18 * smooth(0.72, 1, w);
      this.shade(0.6 * w * w);
      if (w >= 1) land([HAT.x, HAT.y]);
      return w >= 1;
    });
    yield 4.3;
    yield* this.gather();
  }
  // the others do not jump any more. Five of them come, slowly
  *gather() {
    const L = this.L,
      edge = L.view.x0 - 100,
      five = [this.extra[0], ...L.jumpers, this.extra[1]].slice(0, 5),
      come = [
        [2, 742, 0],
        [1, 752, 0.9],
        [3, 736, 1.5],
        [0, 800, 2.6],
        [4, 748, 0.6],
      ];
    let longest = 0,
      gone = 0;
    for (const [i, y, wait] of come) {
      yield wait;
      gone += wait;
      const l = this.take(five[i], edge, y);
      l.q.sad = true;
      l.q.wide = l.q.stare = false;
      l.act.sc = 1.03;
      longest = Math.max(longest, gone + this.walk(l, ...ROUND[i], 105 + 14 * i));
    }
    yield longest - gone + 0.3;
    // they look at the nightcap, and then, one after the other, at the player
    five.forEach((l) => (l.q.look = Math.abs(l.act.x - HAT.x) < 50 ? 0 : Math.sign(HAT.x - l.act.x)));
    yield 2.6;
    for (const i of [2, 0, 4, 1, 3]) {
      five[i].q.look = 0;
      five[i].q.stare = true;
      yield 0.45;
    }
    // what happens next is not written yet
    this.onEnd && this.onEnd();
  }
  // the arm: along the ground from outside the picture, once and a half round the sheep. The sheep moves, the arm goes with it
  bend() {
    const A = this.reach,
      f = this.front;
    if (A.gone) return;
    const a = f.act,
      base = 1300, // far above the "sea" of the arm's own space
      cx = a.x,
      cy = a.y - a.up - f.s.size * 0.4 - base,
      rx = f.s.size * lerp(0.78, 0.56, A.grip),
      rz = f.s.size * 0.42,
      x0 = Math.min(this.L.view.x0 - 170, cx - 330),
      low = 862 - base,
      P = [
        [x0, low + 60, 0],
        [x0 + 120, low + 8, 6],
        [lerp(x0 + 120, cx - rx, 0.5), low - 26 - 12 * Math.sin(A.t * 5), 14],
      ];
    for (let i = 0; i <= 13; i++) {
      const th = Math.PI * (0.94 - (i / 13) * 2.85);
      P.push([cx + rx * Math.cos(th), cy + 26 - 13 * (i / 13), rz * Math.sin(th)]);
    }
    this.arm.set(P, null, 0, A.up, 46, { x: 0, y: base });
  }
  // the nightcap leaves the head and stays where it was
  capOff() {
    const L = this.L,
      l = this.front,
      { q, m } = l,
      h = l.wears.hat,
      at = new THREE.Vector3(),
      sc = new THREE.Vector3();
    q.scene.updateMatrixWorld(true);
    h.getWorldPosition(at);
    h.getWorldScale(sc);
    const c = this.cap,
      k = (h.geometry.parameters.width / HATBOX.w) * sc.x;
    c.position.set(m.position.x + at.x, m.position.y - (q.h / 2 - q.foot) + at.y, 0);
    c.scale.setScalar(k);
    c.rotation.z = 0;
    c.visible = true;
    L.undress(l, 'hat');
  }
  shade(a) {
    const s = this.capShade;
    s.jump = false;
    s.a = a;
  }
}
