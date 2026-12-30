// The evenings at the fence. What is said and what happens in which order stands in an ink script, shleep/content/dialogue/fence.ink; the
// story engine (deep/story.js) reads it. Here are the scenes it calls by name (SCENES) and the sheep that play them. Until this part of the
// story is over the player sees nothing but the fence and does not know that there is a world around it. Which evening it is stays in keep.round.
// A part of Level (level.js). Scenes are generators: `yield 1.5` waits so many seconds, `yield () => x` until x is true.
import * as THREE from 'three';
import { Arm } from './kraken.js';
import { RoundSheep, StandingSheep, STAND } from '../sheepround.js';
import { giftTex } from './gifts.js';
import { HATBOX } from './hats.js';
import { keep, save } from './keep.js';
import { clamp, lerp, smooth } from './util.js';
import { GATE } from './plan.js';
import { hoof, knock, murmur, baa, slither, snatch, fling, land } from './sound.js';
import { quiet } from './audio.js';

// where the story is right now, for the dev menu (dev/menu.js): which line of which script, and what was said last
export const now = { file: 'fence', ln: 0, scene: '', said: [], engine: null };
export function at(file, ln, words) {
  Object.assign(now, { file, ln: +ln || now.ln });
  if (now.said.push(words) > 30) now.said.shift();
}

// words on the screen know their line: whoever holds them can change them (dev/hold.js)
export const mark = (el, ln, file = 'fence') => {
  if (ln) el.dataset.ln = `${file}:${ln}`;
  else delete el.dataset.ln;
  return el;
};

const FRONT = -2474; // where the sheep with the nightcap stands (scenery.js)
const HAT = { x: -2434, y: 850 }; // where the nightcap comes to rest
// the five that come to the nightcap: round it, in front of the fence
const ROUND = [
  [-2582, 822],
  [-2516, 786],
  [-2430, 758],
  [-2344, 794],
  [-2278, 838],
];
// and when they put their heads together
const CLOSER = [
  [-2556, 818],
  [-2506, 776],
  [-2428, 734],
  [-2350, 778],
  [-2300, 822],
];

const LAST = 6; // the last evening that is written; whoever has slept after it gets it once more

// name of a scene in the script -> the method that plays it
const SCENES = {
  evening: 'evening',
  count: 'count',
  gloom: 'loseHeart',
  dream: 'dream',
  sleep: 'sleep',
  gate_open: 'gateOpen',
  colleague: 'colleague',
  all_look: 'allLook',
  back_to_work: 'backToWork',
  arm: 'takenBy',
  pull: 'pull',
  nightcap_falls: 'capFalls',
  five_come: 'gather',
  look_at_cap: 'lookAtCap',
  look_left: 'lookLeft',
  look_at_player: 'lookAtPlayer',
  huddle: 'huddle',
  step_forward: 'stepForward',
  come_close: 'comeClose',
  knock: 'knocks',
  tell_all: 'tellAll',
  look_around: 'lookAround',
  very_quiet: 'veryQuiet',
  get_up: 'getUp',
  wait: 'waits',
  lie_down: 'lieDown',
  nod_off: 'nodOff',
  begin_anew: 'anew', // from here on: search.js
  explore: 'explore',
  news_comes: 'newsComes',
  news_goes: 'newsGoes',
  report: 'report',
  to_pond: 'toPond',
  find_bell: 'findBell',
  gather_pond: 'gatherPond',
  wear_bell: 'wearBell',
  koi_peeks: 'koiPeeks',
  hear_pond: 'hearPond', // from here on: bubbles.js
  koi_dives: 'koiDives',
  bell_off: 'bellOff',
  go_quiet: 'goQuiet',
  bubble: 'bubble',
  koi_nods: 'koiNods',
  koi_shakes: 'koiShakes',
  silence: 'silence',
  look_hill: 'lookHill',
  wooly_sleeps: 'woolySleeps',
  shake_heads: 'shakeHeads',
  to_fence: 'toFence',
  count_laps: 'countLaps',
  push_wooly: 'pushWooly',
  last_lap: 'lastLap',
  hear_hill: 'hearHill', // from here on: balloons.js
  look_up: 'lookUp',
  look_round: 'lookRound',
  cart_comes: 'cartComes',
  show_balloons: 'showBalloons',
  hats: 'hats',
  give_balloon: 'giveBalloon',
  wind_takes: 'windTakes',
  tower: 'tower',
  show_cap: 'showCap',
  long_look: 'longLook',
  guard_cap: 'guardCap',
  last_balloon: 'lastBalloon',
  who_goes: 'whoGoes',
  float_up: 'floatUp',
  from_below: 'fromBelow',
  balcony: 'balcony',
  lamp_on: 'lampOn',
  over_sea: 'overSea',
  home_again: 'homeAgain',
  all_lie: 'allLie',
  light_passes: 'lightPasses',
  last_float: 'lastFloat',
};
// something that happens a little later, while the story goes on
const after = (time, f) => (dt) => (time -= dt) <= 0 && (f(), true);
const NEXT = { type: 'continueDialogue' };

export class Story {
  constructor(L) {
    this.L = L;
    this.round = 0; // 0 = no story: the player is free to look at the whole world
    this.run = null; // the scene that plays
    this.wait = 0;
    this.skip = null; // { ln, picks, asks }: the way to a line of the script, played unseen (dev/jump.js)
    this.gloom = 0; // 0 .. 1: how much the sheep have lost heart
    this.hold = false; // no new sheep set out to jump
    this.over = false;
    this.clock = 0;
    this.roam = this.eye = null; // how far the player may look about; where the view goes by itself (search.js)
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
  // ---- the script. start = 'first' (nobody has a name yet) or the evening
  open(engine, start, page) {
    this.engine = engine;
    this.page = page; // the start screen (title.js)
    this.round = +String(start).replace('day_', '') || 1;
    if (this.round > 3) this.fetch();
    engine.subscribe((c) => this.hear(c));
    engine.dispatch({ type: 'leaveConversation' }); // whatever was going on when the page was closed
    this.run = this.all(start);
  }
  *all(start) {
    yield* this.tell(this.beat({ type: 'goTo', location: `fence_${start}` }));
    // the script is over: the app is opened anew, with the last evening
    const u = new URL(location);
    u.searchParams.delete('day');
    u.searchParams.delete('at');
    if (u.href === location.href) location.reload();
    else location.replace(u);
    yield () => false;
  }
  // the fourth evening has a file of its own (search.js), and the fifth and sixth, which build on it (bubbles.js, balloons.js)
  fetch() {
    const take = (C) => {
      const { constructor, ...own } = Object.getOwnPropertyDescriptors(C.prototype);
      Object.defineProperties(Story.prototype, own);
    };
    this.more ??= Promise.all([import('./search.js'), import('./bubbles.js'), import('./balloons.js')]).then(([{ Search }, { Bubbles }, { Balloons }]) => {
      take(Search);
      take(Bubbles);
      take(Balloons);
      this.ready = true;
    });
  }
  hear(c) {
    const b = this.got;
    if (!b) return;
    if (c.type === 'playEffect') b.scenes.push(c.effect);
    if (c.type === 'showDialogueLine')
      b.line = {
        who: c.speaker,
        text: this.fill(c.text),
        tags: Object.fromEntries(c.tags.map((t) => [...t.split(/:\s*(.*)/), '']) /* a tag without a value is still a tag */),
      };
    if (c.type === 'showChoices') b.choices = c.choices.map((q) => ({ ...q, text: this.fill(q.text), ln: q.tags?.find((t) => t.startsWith('ln:'))?.slice(3).trim() }));
    if (c.type === 'actionRejected') console.warn('The story did not go on:', c.reason);
  }
  fill(text) {
    return text.replaceAll('@name', keep.name).replaceAll('@n…', keep.name.slice(0, Math.ceil(keep.name.length / 2)) + '…');
  }
  // one step of the script: scenes, then a line or a question
  beat(action) {
    const b = (this.got = { scenes: [], line: null, choices: null });
    this.engine.dispatch(action);
    this.got = null;
    return b;
  }
  plays(scene) {
    return scene in SCENES;
  }
  // is this where the dev menu wanted to go?
  there({ line, choices }) {
    const { ln, picks, asks } = this.skip;
    return !picks.length && (asks ? !!choices : +line?.tags.ln === ln);
  }
  *tell(b) {
    let page = [];
    while (b.line || b.choices) {
      if (this.skip && this.there(b)) this.skip = null;
      if (b.line) at('fence', b.line.tags.ln, `${b.line.who}: ${b.line.text}`);
      for (const f of b.scenes) {
        const [name, ...args] = f.split(' ');
        if (this.round > 3) yield () => this.ready;
        now.scene = f;
        if (SCENES[name]) yield* this[SCENES[name]](...args.map((a) => (isNaN(a) ? a : +a)));
        else console.warn('The story asks for an unknown scene:', f);
      }
      if (b.choices) {
        let n = -1;
        const asked = page.length > 0 && page[0].tags.pop == null,
          known = this.skip?.picks.shift(); // on the way to a line the answer is given
        // (Name): the player taps this sheep
        if (b.choices[0].text[0] === '(') {
          b = this.beat({ type: 'chooseDialogueOption', index: yield* this.pick(b.choices, known) });
          continue;
        }
        if (known != null) n = known;
        else if (page.length && !asked) this.card(page, b.choices, (i) => (n = i));
        else if (asked) this.page.show(page, b.choices, (i) => (n = i));
        else this.talk.ask(b.choices, (i) => (n = i));
        page = [];
        yield () => n >= 0;
        this.asked = true;
        at('fence', 0, `> ${b.choices[n].text}`);
        b = this.beat({ type: 'chooseDialogueOption', index: b.choices[n].index });
        if (asked && b.line?.who !== 'app') this.page.leave();
        continue;
      }
      const { who, text, tags } = b.line;
      if (tags.push != null) this.push = { text, at: tags.at }; // it comes at the end of the day
      else if (tags.remind != null) this.reminder = b.line; // a scene may need it
      else if (tags.note != null) {
        if (!this.skip) yield* this.readNote(text, tags.ln);
      }
      else if (who === 'app') page.push(b.line);
      else if (who !== 'narrator') {
        yield this.say(who, text, tags);
        this.talk.release();
      }
      b = this.beat(NEXT);
    }
  }
  // how long it takes to read, unless the script knows better
  say(who, text, { hold, shout, whisper, mood, pose, ln }) {
    const [, dolly, mary, wooly] = this.five || [],
      l = { nightcap: this.front, news: this.extra[0], colleague: this.extra[1], dolly, mary, wooly, merchant: this.merchant, sheep: this.last }[who],
      time = hold == null ? Math.max(1.3, 1.05 + 0.052 * text.length) : +hold;
    if (shout != null && l === this.extra[0] && !(l.act?.sc > 2)) l.q.hop(); // not right in front of the screen
    if (this.round > 4) this.address(who, l);
    else if (this.round > 3) this.turnTo(who, l);
    if (pose != null) l.q.hold(pose);
    if (this.skip) return time + 0.1; // the scenes count on it
    this.talk.say(l, text, {
      ln,
      time: hold == null ? Infinity : time || 9,
      within: time || 9,
      shout: shout != null,
      whisper: whisper != null,
      mood,
    });
    if (time) baa([l.act ? l.act.x : l.s.x, 800], l.s.seed, shout != null ? 86 : 150);
    return time + 0.1;
  }

  // ---- every evening
  *evening(round, need) {
    const L = this.L,
      f = this.front;
    this.round = keep.round = round;
    save();
    this.due = this.gloom = 0;
    this.gloomy = false;
    if (round > 3) {
      import('./day.js').catch(() => {});
      if (round > 5) return yield* this.onHill(need);
      if (round > 4) {
        import('./dreambubble.js').catch(() => {});
        return yield* this.atPond(need);
      }
      import('./dreamtrain.js').catch(() => {});
      return yield* this.empty();
    }
    if (round === 3) this.fetch();
    this.hold = false;
    import('./day.js').catch(() => {});
    [null, () => import('./dream.js'), () => import('./dreammist.js'), () => import('./dreamball.js')][round]().catch(() => {}); // it will be needed soon
    this.gate = false; // may the player swing the gate? Only on the second evening, once News has flung it open
    if (round === 3) this.mould();
    L.sleep.need = need;
    L.sleep.n = 0;
    L.sleep.keep = true;
    L.gate.shut();
    L.dressUp(f, 'hat:night');
    f.q.murmur = f.q.stare = false;
    f.q.look = null;
    for (const l of L.jumpers) l.q.stare = l.q.sad = false;
  }
  // the five that come to the nightcap are round sheep (sheepround.js). They are made now, while nothing moves yet
  mould() {
    const R = this.L.renderer,
      five = (this.five = [this.extra[1], ...this.L.jumpers, this.extra[0]]);
    this.round3 ??= five.map((l, i) => new (i === 4 ? StandingSheep : RoundSheep)(l.q.o.look));
    R.setRenderTarget(five[0].q.rt);
    for (const m of [this.round3[0], this.round3[4]]) R.compile(m.root, five[0].q.cam);
    R.setRenderTarget(null);
  }
  // the layer in the meadow gets the size of the sheep's own picture
  cut(l) {
    l.m.geometry.dispose();
    l.m.geometry = new THREE.PlaneGeometry(l.q.w, l.q.h, 1, 8);
  }
  *count(n) {
    const Z = this.L.sleep;
    this.due += n;
    yield () => Z.asleep || (Z.n >= this.due && Z.n < Z.need);
    if (Z.asleep) this.front.q.murmur = true;
  }
  // it waits until the eyes are shut, then it has the screen (Level.frame); the script goes on when the player wakes up
  *dream(which) {
    this.night = this.L.startDream(which);
  }
  *sleep() {
    keep.round = Math.min(LAST, this.round + 1); // whoever sleeps on goes on with the next evening
    save();
    this.engine.keep(); // whoever closes the app now has said what was said
    const { L } = this,
      Z = L.sleep;
    if (!Z.asleep) {
      // straight to the day (?day=1)
      Z.deep = 9;
      Z.shut = Z.s = Z.goal = 1;
      Z.onSleep();
    }
    Z.held = true;
    let dreamt = false,
      way = -1;
    Promise.resolve(this.night).then(() => (dreamt = true));
    yield () => dreamt && !L.dream && Z.dark;
    yield 1.4;
    this.page.wait(); // the view is up in the sky, as on the start screen
    L.startDay(this.push, (w) => (way = w)).catch((e) => {
      console.warn('a night without a day after it:', e);
      Z.rise();
      way = 0.36;
    });
    yield () => way >= 0;
    this.page.moon(way);
  }
  *loseHeart() {
    this.gloomy = true;
    this.gloom = 0.35;
  }
  // the n-th sheep of this evening was counted
  counted(n) {
    if (!this.gloomy) return;
    this.gloom = clamp(0.35 + n / 12);
    if (n === 4) this.front.q.stare = true;
  }
  // the script goes on, also while the player sleeps
  step(dt) {
    if (!this.run) return;
    const w = this.wait;
    if (typeof w === 'function' ? w() : (this.wait -= dt) <= 0) {
      const n = this.run.next();
      if (n.done) this.run = null;
      else this.wait = n.value ?? 0;
    }
  }
  update(t, dt, inView, cast, mx, my) {
    if (!this.round) return;
    this.dt = dt;
    this.clock += dt;
    this.inView = inView;
    if (this.eye) {
      const { L, eye: E } = this,
        k = 1 - Math.exp(-dt * E.k * Math.min(1, (E.t = (E.t || 0) + dt) * 2));
      L.cx += (E.cx - L.cx) * k;
      L.vh += (E.vh - L.vh) * k;
      L.cy += (E.cy - L.cy) * k;
    }
    if (this.hold) this.L.sleep.since = this.L.sleep.blink = 0; // nobody wakes up because of a scene, and nobody misses it
    this.step(dt);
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
    if (q.m.round && a.walked != null) {
      a.step += a.walked / (22 * (s.size / 410) * sc);
      a.walked = 0;
    } else a.step += dt * 13 * a.go;
    q.p.stride = a.go;
    q.p.step = a.step;
    q.update(t, dt);
    if (a.air) q.p.air = 1; // the legs kick
    if ((a.plain || a.lap) && !this.inView(a.x, s.size * sc)) {
      m.visible = sh.m.visible = false;
      return;
    }
    q.draw(this.L.renderer, [mx - a.x, a.y - s.size * 0.45 - my]);
    const up = a.up + q.up * Math.min(1, sc) + (q.m.round ? 0 : Math.abs(Math.sin(a.step)) * 6 * a.go);
    m.visible = sh.m.visible = true;
    m.material.uniforms.uA.value = 1;
    m.scale.setScalar(sc);
    m.position.set(a.x, -(a.y - up - (q.h / 2 - q.foot) * sc), 0);
    m.rotation.z = a.tilt + q.tilt;
    // all in front of the fence; whoever is still beyond the gate, behind its near post
    m.renderOrder = a.order ?? (a.plain && sc < 1.7 ? 50.02 + a.y / 100 : l === this.front ? 58.6 : a.sc > 1.3 ? 70 : a.gate && a.x > GATE.x - 40 ? 58.15 : 58.32 + (a.y - 740) / 600);
    cast({ ...sh, y: a.y - 1, rx: sh.rx * sc, ry: sh.ry * sc }, a.x, 1 - 0.7 * clamp(up / 120));
    if (a.go > 0.3 && Math.floor(a.step / Math.PI) !== a.foot) {
      a.foot = Math.floor(a.step / Math.PI);
      hoof([a.x, a.y], 0, 0.5);
    }
  }
  walk(l, x, y, speed = 300) {
    if (l.q.m.round) return this.stroll(l, x, y, speed);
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
  // a round sheep faces where it goes, sets off and stops gently, and its legs keep pace with the ground
  stroll(l, x, y, speed) {
    const { act: a, q } = l,
      x0 = a.x,
      y0 = a.y,
      far = Math.hypot(x - x0, y - y0),
      soft = clamp(28 / far, 0.05, 0.45), // the part of the way on which it gets faster, and slower again
      time = far / speed / (1 - soft),
      bow = (y0 < y ? 1 : -1) * Math.min(14, far * 0.04); // nobody walks along a ruler
    let u = 0;
    q.heading = clamp(Math.atan2(x - x0, (y - y0) * 1.6), -1.35, 1.35);
    q.look = Math.abs(x - x0) > 20 ? Math.sign(x - x0) : 0;
    this.moves.add((dt) => {
      u = Math.min(1, u + dt / time);
      const k =
          u < soft
            ? (u * u) / 2 / soft / (1 - soft)
            : u > 1 - soft
              ? 1 - (1 - u) ** 2 / 2 / soft / (1 - soft)
              : (u - soft / 2) / (1 - soft),
        [px, py] = [a.x, a.y];
      a.x = lerp(x0, x, k);
      a.y = lerp(y0, y, k) + bow * Math.sin(k * Math.PI);
      a.walked = Math.hypot(a.x - px, a.y - py);
      a.go = Math.min(1, u / soft, (1 - u) / soft);
      if (u > 1 - soft) q.heading = this.toCap(x); // the last steps turn it to the nightcap
      return u >= 1;
    });
    return time;
  }
  toCap(x) {
    return clamp((HAT.x - x) / 150, -1, 1) * 0.7;
  }
  // ---- 2: Benjamin
  // the worried one comes running along the path from the right, and does not wait for anybody to open the gate
  *gateOpen() {
    const L = this.L,
      [news] = this.extra,
      f = this.front,
      v = L.view,
      from = Math.max(v.x0 + v.w + 120, GATE.x + 420),
      y = L.pathY(GATE.x) + 6;
    this.hold = true;
    this.take(news, from, L.pathY(from) + 9);
    news.act.sc = 1.1;
    news.act.gate = true;
    news.q.wide = true;
    const time = this.walk(news, GATE.x + 34, y, 640);
    yield Math.max(0, time - 0.55);
    f.q.look = 1; // it was nearly asleep, and hears the hooves
    yield Math.min(time, 0.55);
    L.gate.fling();
    fling([GATE.x, y]);
    f.q.hop();
    f.q.wide = true;
    yield this.walk(news, -2336, 806, 520);
    news.q.look = -1;
    yield 0.25;
    f.q.wide = false;
  }
  *colleague() {
    const l = this.extra[1],
      edge = this.L.view.x0 - 110;
    this.take(l, edge, 742);
    this.walk(l, Math.max(edge + 165, -2660), 748, 330);
  }
  // a silence, and three pairs of eyes
  *allLook() {
    for (const l of [...this.extra, this.front]) {
      l.q.look = 0;
      l.q.stare = true;
      l.q.wide = false;
    }
    yield 1.5;
  }
  *backToWork() {
    const [news, other] = this.extra,
      L = this.L;
    for (const l of [news, other, this.front]) l.q.stare = false;
    const out = this.walk(news, GATE.x + 34, L.pathY(GATE.x) + 6, 190);
    this.walk(other, L.view.x0 - 110, 742, 170);
    yield out;
    this.front.q.look = null;
    this.hold = false;
    this.gate = true;
    const x = L.view.x0 + L.view.w + 120;
    yield this.walk(news, x, L.pathY(x) + 9, 230);
    this.dismiss(news);
    this.dismiss(other);
  }
  // ---- 3: the arm
  *takenBy() {
    const L = this.L,
      f = this.front;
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
    f.act.up = 0;
    let u = 0;
    this.moves.add((dt) => {
      u += dt;
      f.q.p.air = 1; // the legs kick
      f.act.up = 34 * smooth(0, 0.5, u);
      f.act.tilt = 0.1 * Math.sin(u * 21) * smooth(0, 0.3, u);
      return u > 1.05;
    });
  }
  // it is pulled out of the picture so fast that the nightcap does not notice at first
  *pull() {
    const L = this.L,
      A = this.reach,
      f = this.front;
    this.capOff();
    const from = f.act.x;
    let p = 0;
    this.moves.add((dt) => {
      p += dt / 0.62;
      const k = p * p * (1.6 * p + 0.4);
      f.act.x = from - k * 330 - k * (from - L.view.x0) * 0.6;
      f.act.tilt = 0.32 * smooth(0, 0.4, p);
      f.act.up = 34 + 14 * p;
      if (f.act.x > L.view.x0 - f.s.size * 2.6) return false;
      A.gone = true;
      for (const m of this.arm.all) m.visible = false;
      this.dismiss(f);
      f.gone = true;
      return true;
    });
    quiet(0.22, 0.5);
    yield 0.95; // it hangs in the air ...
  }
  *capFalls() {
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
  }
  // the others do not jump any more. Five of them come, slowly
  *gather() {
    const L = this.L,
      edge = L.view.x0 - 100,
      five = this.five,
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
      l.q.become(this.round3[i]);
      this.cut(l);
      l.q.sad = true;
      l.q.wide = l.q.stare = false;
      l.act.sc = 1.03;
      longest = Math.max(longest, gone + this.walk(l, ...ROUND[i], 96 + 8 * i));
    }
    yield longest - gone + 0.3;
  }
  // nobody says a word. They look ...
  *lookAtCap() {
    for (const l of this.five) {
      l.q.look = clamp((HAT.x - l.act.x) / 190, -1, 1); // the outer ones turn their heads more
      l.q.sad = l.q.stare = false;
      l.q.down = true;
      yield 0.12;
    }
    yield 2.2;
  }
  *lookLeft() {
    for (const i of [0, 2, 1, 3, 4]) {
      this.five[i].q.down = false;
      this.five[i].q.look = -1;
      yield 0.16;
    }
    yield 2;
  }
  *lookAtPlayer() {
    for (const i of [2, 0, 4, 1, 3]) {
      this.five[i].q.look = 0;
      this.five[i].q.down = false;
      this.five[i].q.stare = true;
      yield 0.4;
    }
    yield 1.4;
  }
  // heads together, and whispering that nobody understands. Now and then somebody looks over
  *huddle() {
    const F = this.five,
      inward = (i) => (F[i].q.look = [0.9, 0.5, 0, -0.5, -0.9][i]);
    let longest = 0;
    F.forEach((l, i) => {
      l.q.stare = false;
      longest = Math.max(longest, this.walk(l, ...CLOSER[i], 60));
      inward(i);
    });
    yield longest + 0.2;
    for (const [i, turn] of [[1, 1], [3, -1], [0], [4], [2, -0.4], [3], [1]]) {
      this.talk.say(F[i], '', { time: 0.5, whisper: true });
      murmur(F[i].s.seed);
      if (i === 2) F[2].q.look = turn;
      if (i === 0) {
        F[3].q.look = 0;
        F[3].q.stare = true;
      }
      yield 0.72;
      F[3].q.stare = false;
      inward(3);
    }
    // it is decided who has to go
    F.slice(0, 4).forEach((l, i) => (l.q.look = [0.9, 0.75, 0.3, 0.55][i]));
    F[4].q.look = -1;
    yield 0.9;
    F[4].q.look = 0;
    yield 0.6;
  }
  // toward the screen: everything about it grows evenly, its place too, as when somebody really comes nearer
  near(l, to, time, ease = smooth) {
    const a = l.act,
      N = (this.way ??= this.nearest(l)),
      from = a.sc;
    let t = 0;
    this.moves.add((dt) => {
      t += dt;
      a.sc = lerp(from, to, ease(0, time, t));
      const k = (a.sc - N.s0) / (N.s1 - N.s0);
      a.x = lerp(N.x0, N.x1, k);
      a.y = lerp(N.y0, N.y1, k);
      a.go = t < time ? 0.75 : 0;
      a.walked = null; // it hardly moves over the picture, but its legs do
      return t >= time;
    });
    return time;
  }
  // where it ends up: the face on the right, at eye level, as large as the picture allows
  nearest(l) {
    const v = this.L.view,
      u = l.s.size / 410, // the sheep's own units (sheep2d.js)
      s1 = Math.min((v.w * 0.52) / (150 * u), (v.h * 0.44) / (200 * u)),
      face = { x: v.x0 + v.w * 0.69, y: v.y0 + Math.max(v.h * 0.48, v.h - 330 * u * s1), r: 100 * u * s1 };
    return { s0: l.act.sc, x0: l.act.x, y0: l.act.y, s1, x1: face.x, y1: face.y + STAND * u * s1, face };
  }
  *stepForward() {
    const l = this.five[4],
      { q } = l;
    q.nap = -1;
    q.sad = false;
    q.heading = 0;
    yield this.near(l, 1.26, 1.1);
    yield 0.5;
    // shy: to the one side, to the other
    q.look = -1;
    yield 0.9;
    q.look = 1;
    yield 0.9;
    q.look = 0;
    yield 0.4;
    yield this.near(l, 1.6, 1.2);
    yield 0.6;
  }
  *comeClose() {
    const L = this.L,
      l = this.five[4],
      { q, act: a } = l,
      N = this.way;
    q.widen(1.3); // room for its elbows
    // its picture gets as many pixels as the screen can show
    q.grow();
    this.cut(l);
    const fine = (sc) => q.detail(Math.min((sc * L.W * L.dpr) / L.view.w, 1780 / q.w));
    fine(2.6);
    yield this.near(l, Math.min(2.6, N.s1 * 0.55), 1.9);
    yield 0.35;
    fine(N.s1);
    a.face = N.face;
    q.stare = true; // eye to eye
    q.p.paw = [1, 1];
    q.p.stand = 0.001;
    const time = this.near(l, N.s1, 1.5);
    let t = 0;
    this.moves.add((dt) => {
      t += dt;
      q.p.stand = clamp(smooth(0.25, 1.2, t) + 0.05 * Math.sin(Math.max(0, t - 1.2) * 9) * Math.exp(-Math.max(0, t - 1.2) * 4), 0.001, 1.1);
      q.p.paw[1] = 1 - smooth(1.1, 1.45, t);
      return t > 2.6;
    });
    yield time + 0.7;
  }
  // three times with the left hoof on the glass
  *knocks() {
    const l = this.five[4],
      { q } = l,
      N = this.way,
      v = this.L.view,
      k = this.L.W / v.w;
    for (let i = 0; i < 3; i++) {
      let t = 0;
      this.moves.add((dt) => {
        t += dt;
        q.p.paw[0] = t < 0.09 ? 1 - smooth(0, 0.09, t) : 0.75 * smooth(0.12, 0.26, t);
        return t > 0.3;
      });
      yield 0.09;
      knock();
      const e = document.createElement('div');
      e.className = 'tok';
      e.textContent = 'tok';
      e.style.left = `${(N.face.x - N.face.r * (1.25 + 0.14 * i) - v.x0) * k}px`;
      e.style.top = `${(N.face.y - N.face.r * (0.55 + 0.3 * i) - v.y0) * k}px`;
      document.body.append(e);
      setTimeout(() => e.remove(), 800);
      yield 0.24;
    }
    yield 1.3;
  }
  // ---- after "hello?": News talks to the player
  // it calls to the others over its shoulder, and they all stare at the player
  *tellAll() {
    const news = this.five[4];
    news.q.stare = false;
    news.q.look = -1;
    yield 0.35;
    this.moves.add(after(0.5, () => this.stare(4)));
    this.moves.add(after(2.4, () => this.stare(5)));
  }
  // the first n of them look the player in the eye
  stare(n) {
    for (const { q } of this.five.slice(0, n)) {
      q.look = 0;
      q.sad = q.down = false;
      q.stare = true;
    }
  }
  // back to the others, left, right, and to the player: nobody else may hear it
  *lookAround() {
    const { q } = this.five[4];
    q.stare = false;
    for (const [look, time] of [[-1, 0.8], [0, 0.35], [-1, 0.6], [1, 0.9], [0, 0.4]]) {
      q.look = look;
      yield time;
    }
    q.stare = true;
  }
  // the four lie down, News shuts its eyes where it stands. It lasts too long; then it peeps
  *veryQuiet() {
    const { q } = this.five[4];
    q.stare = false;
    q.sad = true;
    yield* this.lieDown(0.25);
    q.nod = true;
    yield 3.6;
    q.nod = q.sad = false;
    q.stare = true;
    yield 0.7;
  }
  *getUp() {
    for (const i of [2, 0, 3, 1]) {
      this.five[i].q.rest = false;
      yield 0.25;
    }
    yield 0.5;
    this.stare(5);
  }
  // nobody moves
  *waits() {
    this.stare(5);
    yield 2.6;
  }
  *lieDown(pause = 0.7) {
    for (const i of [0, 3, 1, 2]) {
      const { q } = this.five[i];
      q.look = null;
      q.stare = q.sad = q.down = false;
      q.rest = true;
      yield pause;
    }
    yield 1;
  }
  // News gets down from the glass and goes back to where it came from
  *climbDown() {
    const l = this.five[4],
      { q } = l,
      from = q.p.stand;
    let t = 0;
    q.stare = false;
    q.look = 0;
    q.hold(null);
    this.moves.add((dt) => {
      t += dt;
      q.p.paw = [0, 1].map((i) => Math.max(q.p.paw[i], smooth(0, 0.3, t)));
      q.p.stand = from * (1 - smooth(0.2, 1, t));
      return t > 1;
    });
    yield 0.8;
    yield this.near(l, this.way.s0, 2.6);
  }
  // it lies down by the nightcap, and the eyes of the player fall shut
  *nodOff() {
    const { q } = this.five[4];
    yield* this.climbDown();
    q.down = true;
    yield 0.9;
    q.down = false;
    q.look = null;
    q.rest = true;
    yield 1.2;
    this.L.sleep.fall();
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
  // as it came to rest the evening before
  capLies() {
    this.L.dressUp(this.front, 'hat:night');
    this.capOff();
    this.cap.position.set(HAT.x, -(HAT.y - 17), 0);
    this.cap.rotation.z = -1.18;
    this.shade(0.6);
  }
  shade(a) {
    const s = this.capShade;
    s.jump = false;
    s.a = a;
  }
}
