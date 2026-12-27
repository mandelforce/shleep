// The sheep: those that live here, those that come by to be counted, and the one that leads into the deep wood.
// A part of Level (level.js), which takes over these methods; `this` is the level.
import { LivingSheep } from '../sheeplife.js';
import { WALK } from './bounds.js';
import { SEAT, GATE } from './plan.js';
import { clamp, lerp, smooth } from './util.js';
import { woodPath } from './wilds.js';
import { hoof, leap, baa, hymn, choir } from './sound.js';
import { setOut, counted, perform, cape, isSuper } from './tricks.js';

// small differences between the sheep (approved): 1 = the big one, 3 = small and lively, 8 = shy
const LOOKS = {
  1: {},
  3: {
    pace: 1.35,
    look: {
      wide: 0.96,
      tall: 1.035,
      head: 0.97,
      eyes: [1.1, 1.1],
      ear: 0.3,
      earLen: 0.92,
      wool: [1, 0.975, 0.92],
      face: [1.1, 1.06, 1.02],
    },
  },
  8: {
    pace: 0.8,
    look: {
      wide: 1.03,
      tall: 0.97,
      head: 1.03,
      eyes: [1.05, 0.95],
      ear: 0.78,
      earLen: 1.1,
      wool: [0.985, 0.99, 1.03],
      face: [0.84, 0.84, 0.88],
    },
  },
};
export class Flock {
  sheep(s) {
    const q = new LivingSheep({
      size: s.size,
      px: s.px,
      seed: s.seed,
      face: s.face,
      leap: s.leap,
      ...(LOOKS[s.look] || {}),
      calm: s.calm,
      nap: s.nap,
    });
    if (s.wide) q.widen(s.wide);
    const order = 50 + (s.up ? 6.7 : s.y / 100) + 0.02,
      m = this.spr(q.rt.texture, s.x, s.y - q.h / 2 + q.foot, q.w, q.h, order, { fine: 0 }).m,
      sh = s.up ? null : this.shadow(s.x, s.y - 1, s.size * 0.44, s.size * 0.07, 0.55);
    return { q, m, s, sh };
  }
  moveHerd(t, dt, inView, cast, mx, my) {
    for (const l of this.living) {
      if (l.act || l.gone) continue; // it plays its part (story.js)
      if (l === this.guide && (this.back >= 0 || (this.going && this.going.deep))) {
        l.m.visible = true;
        const p = this.guideWalk(l, t, dt, (y) => [mx - l.s.x, y - 60 - my]);
        cast({ ...l.sh, y: p.y, rx: l.sh.rx / p.z, ry: l.sh.ry / p.z }, p.x, l.m.material.uniforms.uA.value);
        continue;
      }
      const { q, m, s, sh } = l,
        was = m.visible;
      m.visible = inView(s.x, s.size);
      if (!m.visible) continue;
      q.bed = this.sleep.s > 0.18 + 0.7 * ((s.seed * 0.37) % 1);
      const before = q.hopT;
      q.update(t, dt);
      if (before >= 0 && before < 0.96 && (q.hopT < 0 || q.hopT >= 0.96)) hoof([s.x, s.y], s.up ? 1 : 0);
      if (!was || !dt || q.hopT >= 0 || (s.seed & 1) === +this.odd) q.draw(this.renderer, [mx - s.x, s.y - s.size * 0.45 - my]);
      m.position.y = -(s.y - q.h / 2 + q.foot) + q.up;
      m.rotation.z = q.tilt;
      if (sh) sh.a = 0.55 * (1 - 0.5 * clamp(q.up / (s.size * 0.3)));
    }
  }
  moveJumpers(t, dt, inView, cast, mx, my) {
    // one sheep after another comes along and is counted: over the fence while the gate is shut, along the path once it stands
    // open. One that finds the gate shut in its face simply hops over it.
    // the sleepier the player, the more time they take
    this.lag = (this.lag || 0) + dt * (0.32 * this.sleep.s + 0.12 * this.story.gloom);
    t -= this.lag;
    const lap = 10.2,
      live = this.jumpers;
    let inGate = false;
    this.running = false; // is one of them in view? (level.html: no saving of frames then)
    for (const j of live) {
      if (j.act) continue;
      const { q, m, s, sh } = j;
      sh.jump = true;
      const p = (((t - j.t0) % lap) + lap) % lap;
      if (t >= j.t0 && (!j.on || p < j.p)) {
        j.walk = this.gate.isOpen && !this.story.round; // in the story they jump, even next to an open gate
        j.on = !this.sleep.asleep && !this.story.hold; // nobody new sets out when the player sleeps
        j.told = j.hopping = false;
        j.over = null;
        setOut(j);
        j.glitter = false;
      }
      j.p = p;
      const run = j.walk ? 10.1 : 5.9, // long enough to come in from outside the view and to leave it again
        on = !!j.on && p < run;
      m.visible = sh.m.visible = on;
      if (!on) {
        q.p.legs = null;
        q.back = q.wide = false;
        continue;
      }
      const span = j.walk ? 1034 : 1246,
        mid = j.walk ? GATE.x : SEAT.x,
        x = lerp(mid - span, mid + span, p / run),
        k = (x - mid + (j.walk ? 170 : 290)) / (j.walk ? 340 : 720);
      if (this.wish && k < -0.1 && inView(x, 0)) {
        this.wish = false;
        j.glitter = true;
      }
      if (j.walk && k > 0 && j.over == null) j.over = !this.gate.isOpen && this.gate.a.value < 0.9;
      const air = k > 0 && k < 1 && (!j.walk || j.over),
        top = j.walk ? 150 : 205 - 48 * this.story.gloom, // without joy they only just clear it
        step = p * (j.walk ? 9 : 13),
        mood = { s: this.sleep.s, gloom: this.story.gloom };
      j.walking = j.walk && !j.over;
      const o = perform(j, dt, k, air, top, mood),
        lift = air ? Math.sin(Math.PI * k) * top : Math.abs(Math.sin(step)) * (j.walk ? 5 : 6),
        y = j.walk ? this.pathY(x) + 9 : SEAT.y + 6 + 18 * smooth(-60, 400, x - SEAT.x),
        sc = j.walk ? 1.24 : 1;
      if (j.walk && !j.over && Math.abs(x - mid) < 150) inGate = true;
      j.pace = (j.pace || 0) + (o.step || 0) * dt;
      q.p.stride = o.step === 0 ? 0 : o.step || !air ? 1 : 0;
      q.p.step = o.step ? j.pace : step;
      if (air && !j.hopping) {
        q.hop();
        j.hopping = true;
        j.loose = 0.09;
        leap([x, y]);
      }
      if (!air && j.hopping) {
        j.hopping = false;
        hoof([x, y], 0, 1.2);
      }
      // a hat may come off in the jump, and more easily when it goes over head and heels
      if (air && j.trick && j.trick !== j.tried) {
        j.tried = j.trick;
        j.loose = ['flip', 'backflip', 'double'].includes(j.trick.name) ? 0.34 : 0.14;
      }
      if (!air && o.up < 4 && o.step !== 0 && Math.floor(step / Math.PI) !== j.foot) {
        j.foot = Math.floor(step / Math.PI);
        hoof([x, y], 0, 0.4);
      }
      const fade = Math.min(1, p / 0.4, (run - p) / 0.4);
      m.scale.setScalar(sc);
      const lean = air ? 0.3 * Math.cos(Math.PI * k) : j.walk ? 0.02 * Math.sin(step) : 0,
        turn = lean + o.rot,
        // it turns about the middle of its wool, which is not the middle of the picture when it wears a hat
        mid2 = (0.478 * s.size - q.h / 2 + q.foot) * sc;
      m.position.set(
        x + o.dx + mid2 * (Math.sin(turn) - Math.sin(lean)),
        -(y - lift - o.up - (q.h / 2 - q.foot) * sc) + mid2 * (Math.cos(lean) - Math.cos(turn)),
        0,
      );
      m.renderOrder = j.walk ? 58.15 : 50 + (x < SEAT.x + 60 ? SEAT.y : 712) / 100 + 0.02;
      m.rotation.z = turn;
      if (j.glitter) this.glitter.trail(m.position.x - 0.2 * s.size, y - lift - o.up - s.size * 0.45, s.size, dt);
      if (j.loose && air && k > 0.2 && (Math.abs(o.rot) > 2.4 || k > 0.45)) {
        const c = j.loose;
        j.loose = 0;
        if (on && !this.sleep.asleep) this.mayLose(j, c);
      }
      m.material.uniforms.uA.value = fade;
      cast({ ...sh, y: y - 1, rx: sh.rx * sc, ry: sh.ry * sc }, x + o.dx, fade * (1 - 0.55 * clamp((lift + o.up) / 205)));
      if (inView(x, 200)) {
        this.running = true;
        q.look = o.face ?? j.after ?? j.way;
        q.wide = o.wide || j.after != null;
        q.update(t, dt);
        const P = q.p;
        P.legs = o.legs;
        P.squash += o.squash;
        if (o.air != null) P.air = o.air;
        q.back = o.spin != null;
        if (q.back) {
          // round its own axis: there with the pictures of its turning, and back with the same ones mirrored
          q.m.mirror = o.spin > Math.PI;
          P.yaw = q.m.mirror ? 2 * Math.PI - o.spin : o.spin;
        }
        if (j.trick) q.tilt = turn; // the light stays where it is
        cape(j, o.cape, t);
        q.draw(this.renderer, [mx - x, y - lift - s.size * 0.45 - my]);
      }
    }
    return inGate;
  }
  // a tapped sheep answers; Super Sheep with its hymn. When three of them are asked one right after the other, they sing a chord together
  answer(l, where) {
    (isSuper(l) ? hymn : baa)(where, l.s.seed, l.s.size);
    this.joinIn(l);
  }
  joinIn(l) {
    if (this.story.round) return;
    const now = performance.now();
    this.voices = (this.voices || []).filter((v) => now - v.at < 2600 && v.l !== l);
    this.voices.push({ l, at: now });
    if (this.voices.length < 3) return;
    const all = this.voices.map((v) => v.l);
    this.voices = [];
    setTimeout(() => {
      choir(all.map((q) => [[q.m.position.x, -q.m.position.y], q.s.seed, q.s.size]));
      for (const q of all) {
        q.shake = 0; // those on their way wiggle
        if (this.living.includes(q)) q.q.hop();
      }
    }, 320);
  }
  // counting is up to the player: a tap on a sheep that comes along to jump. Each one counts once a round
  tell(j) {
    if (j.told) return false;
    j.told = true;
    this.count++;
    this.sleep.sheep();
    this.story.counted(this.sleep.n);
    baa([j.m.position.x, -j.m.position.y], j.s.seed, j.s.size);
    this.joinIn(j);
    counted(j, { s: this.sleep.s, gloom: this.story.gloom });
    return true;
  }
  // the one nearest to its jump, for whoever counts with the space bar, or with closed eyes
  tellNext() {
    let best = null,
      d = 700;
    for (const j of this.jumpers) {
      const k = Math.abs(j.m.position.x - (j.walk ? GATE.x : SEAT.x));
      if (j.m.visible && !j.told && k < d) {
        d = k;
        best = j;
      }
    }
    return !!best && this.tell(best);
  }
  // the sheep on the path: u = 0 at home .. 1 at the end, where the wood swallows it. Even steps look smaller and smaller
  guideWalk(l, t, dt, moon) {
    const g = this.going && this.going.deep ? this.going : null,
      { q, m, s, sh } = l,
      u = g ? clamp(g.t / WALK.time) : 1 - smooth(-0.2, 2.6, this.back),
      z = 1 + 13 * Math.pow(u, 1.5),
      y = 606 + (s.y - 606) / z,
      x = lerp(s.x, woodPath(Math.max(612, y)), smooth(0, 0.22, u)),
      stop = g && g.wait,
      step = t * 11,
      k = stop ? 0 : Math.min(1, u * 14);
    q.hopT = -1;
    q.bed = false;
    q.update(t, dt);
    if (k > 0.5 && Math.floor(step / Math.PI) !== l.foot) {
      l.foot = Math.floor(step / Math.PI);
      hoof(null, 0, 0.7 / z);
    }
    q.turn = (q.turn || 0) + ((g ? 1 : 0) - (q.turn || 0)) * Math.min(1, dt * 7);
    q.back = q.turn > 0.02;
    if (q.back) q.p.yaw = q.turn * Math.PI * 0.93;
    q.p.stride = k;
    q.p.step = step;
    q.draw(this.renderer, moon(y));
    q.p.stride = 0;
    const lift = (Math.abs(Math.sin(step / 2)) * 7 * k) / z;
    m.scale.setScalar(1 / z);
    m.position.set(x, -(y - lift - (q.h / 2 - q.foot) / z), 0);
    m.rotation.z = 0;
    m.renderOrder = 50 + y / 100 + 0.02;
    m.material.uniforms.uA.value = smooth(1, 0.8, u);
    sh.m.visible = true;
    sh.jump = true;
    return { x, y, z };
  }
  guideHome() {
    const { m, s, sh, q } = this.guide;
    this.back = -1;
    q.back = false;
    q.turn = 0;
    m.scale.setScalar(1);
    m.position.x = s.x;
    m.renderOrder = 50 + s.y / 100 + 0.02;
    m.material.uniforms.uA.value = 1;
    sh.jump = false;
  }
}
