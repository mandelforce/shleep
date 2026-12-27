// Deep in the wood: the dark walk behind the end of the bluebell path. What is said and asked, and in which order, comes from
// the shleep story engine (story.js, built from shleep/content/dialogue/deepwood.ink); here are the scenes it calls by name
// (SCENES) and how its words are shown (play). A scene is a generator: "yield 2" waits two seconds, "yield () => x" waits until
// x is true. The clock only moves through step(dt), so tests can drive it by hand. To the level it is a room like the cave
// (class Deep at the end): it draws on the level's canvas and brings its own words, buttons and sound.
import { MIST } from './mist.js';
import { THREE, W, H, HOR, F, clamp, lerp, smooth, art, load, unload, track } from './kit.js';
import { World, STEP, HINT, LAKE, HOUSE, pathX } from './world.js';
import { Booth, HQ } from './stage.js';
import { Study } from './study.js';
import * as snd from './sound.js';
import { rustle } from '../sound.js';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const PAGE = `<div id="veil"></div><div id="cap" role="status"></div><section id="panel" hidden aria-live="polite"><h2>Helpy, your Sleep Success Friend</h2><p id="say"></p><div id="picks"></div></section>`;
const root = document.createElement('div');
root.id = 'deep';
root.innerHTML = PAGE;
{
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = new URL('./deep.css', import.meta.url);
  document.head.append(l);
  document.getElementById('c').after(root);
}
const $ = (i) => root.querySelector('#' + i);
const CORD = track([
  [350, 820],
  [420, 838],
  [500, 822],
  [548, 752],
  [530, 650],
  [478, 560],
  [470, 450],
  [520, 340],
  [530, 210],
  [500, 90],
  [500, -60],
]);
let r,
  world,
  booth,
  hq,
  study,
  stage = 'wood',
  T = 0,
  tap = null,
  at = 'start',
  high = 36,
  leave = () => {};
const o = { p: 0, base: 0, sight: 1, lamp: 1, house: 0, bob: 0, ring: null, track: CORD };

// upright, the screen shows the whole height of the drawing sheet; the wider it is, the lower and wider the cut-out. Each stage
// has its own: behind the dial, Helpy moves to the left, so that the words fit beside instead of below
let had = '',
  cuts = {};
function fit(w, h, dpr) {
  const key = [w, h, dpr].join();
  if (key === had) return;
  had = key;
  const asp = w / h,
    side = smooth(0.8, 1.25, asp),
    cut = (loss, least, most = 1e4) => {
      const t = asp > 0.62 ? Math.min(clamp(H - (asp - 0.62) * loss, least, H), most / asp) : h / Math.max(w / W, h / H);
      return { w: t * asp, h: t, x: (W - t * asp) / 2, y: (H - t) * 0.75, k: h / t };
    };
  const wood = cut(260, 830),
    b = cut(700, 600, 1430),
    q = cut(500, 880, 1900),
    d = cut(500, 640, 1600);
  b.x = lerp(b.x, 290 - 0.27 * b.w, side);
  b.y = lerp(b.y, 146, side);
  q.y = lerp(q.y, 160, side);
  d.y = lerp(d.y, 432, side);
  cuts = { wood, booth: b, hq: q, desk: d };
  wood.y = lerp(wood.y, 262, side);
  world.aim(wood, wood.k * dpr);
}

// ---- words
const veil = (col, a) => {
    const v = $('veil');
    if (col) v.style.background = col;
    v.style.opacity = a;
  },
  cap = (s, y = 40) => {
    const c = $('cap');
    if (s) {
      c.textContent = s;
      c.style.top = `max(${y}%, calc(var(--high) + env(safe-area-inset-top)))`;
    }
    c.classList.toggle('on', !!s);
  };
const panel = { full: '', n: 0, picks: [], got: -1, on: false };
function say(text, picks = []) {
  panel.full = text;
  panel.n = 0;
  panel.picks = picks;
  panel.got = -1;
  panel.on = true;
  panel.done = false;
  $('panel').hidden = false;
  const P = $('picks');
  P.className = 'wait';
  P.replaceChildren(
    ...picks.map((s, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = s;
      b.onclick = () => {
        if (panel.done && panel.got < 0) {
          snd.start();
          snd.drip();
          panel.got = i;
        }
      };
      return b;
    }),
  );
  type(0);
}
function type(dt) {
  if (!panel.on || panel.done) return;
  const was = Math.floor(panel.n);
  panel.n += dt * 44;
  const n = Math.min(panel.full.length, Math.floor(panel.n)),
    p = $('say'),
    i = document.createElement('i');
  i.textContent = panel.full.slice(n);
  p.replaceChildren(panel.full.slice(0, n), i);
  if (n > was && n % 3 === 0 && panel.full[n - 1] !== ' ') {
    snd.blip(panel.full.charCodeAt(n - 1));
    if (booth) booth.talk = 0.12;
  }
  if (n >= panel.full.length) {
    panel.done = true;
    $('picks').className = '';
  }
}
const hush = () => {
  panel.on = false;
  $('panel').hidden = true;
};
function* ask(text, picks, limit = 0) {
  say(text, picks);
  if (!limit) yield () => panel.got >= 0;
  else {
    yield () => panel.done;
    for (let t = 0; panel.got < 0 && t < limit;) t += yield 0;
  }
  return panel.got;
}
function* tell(text, rest) {
  say(text);
  yield () => panel.done;
  yield rest;
}
function* ramp(d, f) {
  if (calm) d *= 0.6;
  for (let t = 0; t < d; t += yield 0) f(t / d);
  f(1);
} // f runs every frame from 0 to 1

// ---- the wood
const ease = (t) => t * t * (3 - 2 * t);
function place(z) {
  world.z = z;
  world.x = world.camX(z);
  const s = world.sh;
  s.z = z + 289;
  s.x = pathX(s.z);
  if (z > 3500) {
    s.z = z + 227;
    s.x = world.camX(HOUSE) + (14.5 * 227) / 700;
  }
}
let mist = 0; // 1..0 while the player comes out of the mist at the start
function* walk(to, d) {
  const from = world.z,
    s = world.sh,
    hops = Math.round(d / 0.42);
  let k = 0;
  s.want = 1;
  s.look = [0, 0];
  o.ring = null;
  yield* ramp(d, (q) => {
    const e = ease(q);
    place(lerp(from, to, e));
    const w = Math.sin(Math.PI * clamp(q));
    s.stride = Math.min(1, w * 1.6);
    s.step = from * 0.1 + e * (to - from) * 0.12;
    if (mist) {
      mist = 1 - smooth(0.05, 0.62, q);
      veil(MIST, mist);
    }
    const n = Math.floor(q * hops);
    if (n > k) {
      k = n;
      snd.step(n);
    }
    o.bob = calm ? 0 : Math.abs(Math.sin((q * hops * Math.PI) / 2)) * 2.6 * w;
    if (to <= LAKE) o.p = world.z < HINT ? world.z / STEP : 6;
  });
  s.stride = 0;
  s.want = 0;
  o.bob = 0;
}
const ringAhead = () => {
  const z = world.sh.z + 78;
  o.ring = [pathX(z), 1.2, z];
};
function* tapped(slow = 5) {
  tap = null;
  let t = 0;
  while (!tap) {
    t += yield 0;
    if (t > slow && !o.ring) ringAhead();
  }
  o.ring = null;
  tap = null;
}
const last = () => world.flies.filter((f) => f.on > 0.5 && f.out < 0);
// ---- the scenes, by the names the story uses (# fx: name)
function* wood() {
  // out of the mist, onto the path
  if (at === 'end') {
    hush();
    cap('');
    yield* ramp(1, (q) => veil(MIST, q));
  }
  at = 'start';
  high = 36;
  stage = 'wood';
  reset();
  gone = 0;
  veil(MIST, 1);
  snd.forest(1);
  place(-170);
  world.sh.turn = 1;
  mist = 1;
  yield 0.05;
  yield* walk(0, 3);
  ringAhead();
}
let gone = 0;
function* light() {
  yield* tapped(gone ? 4.5 : 0);
  cap('');
  high = 34;
  const i = ++gone;
  yield* walk(i * STEP, 2.7);
  const f = last().sort((a, b) => a.ph - b.ph)[i % Math.max(1, last().length)];
  if (f) f.out = 0;
  snd.lightOut(i - 1);
  snd.forest(1 - i * 0.08);
  yield 0.8;
}
function* trunks() {
  // two of the trunks were never trees
  at = 'trunks';
  yield* tapped(3.5);
  cap('');
  const K = world.k,
    s = world.sh;
  snd.creak();
  s.look = [0.9, 0.3];
  s.shake = calm ? 0 : 0.5;
  yield* ramp(3.1, (q) => {
    K.slide = q * q;
  });
  K.slide = 1;
  s.shake = 0;
  s.look = [0, 0];
  yield 0.7;
  yield* walk(LAKE, 3.6);
}
function* lake() {
  at = 'lake';
  const K = world.k,
    s = world.sh,
    f = last()[0] || world.flies[0];
  f.on = 1;
  K.slide = 1;
  K.lid = 0.95;
  K.dark = 0.92;
  K.glow = 0;
  snd.forest(0.3, 3);
  const hold = (x, y, d) => {
    const q = d / F;
    f.pin = [world.x + (x - W / 2) * q, 100 - (y - HOR) * q, LAKE + d];
  };
  yield 1.6;
  snd.drip();
  yield 1.3;
  snd.drip();
  s.look = [0, 0.6];
  yield 0.7;
  snd.rumble(8);
  snd.heart();
  yield* ramp(5.2, (q) => {
    K.up = 0.08 + 0.92 * ease(q);
    K.dark = lerp(0.92, 0.12, smooth(0.15, 1, q));
    K.glow = smooth(0.2, 0.75, q);
    K.lid = lerp(0.95, 0.42, smooth(0.45, 0.85, q));
    K.look = [Math.sin(q * 5) * 0.5, -0.4];
  });
  snd.heart();
  yield* ramp(3.2, (q) => {
    K.arms = ease(q);
    K.look = [0.0, -0.75 * ease(clamp(q * 2))];
    K.lid = lerp(0.42, 0.34, q);
    if (q > 0.3) hold(330, 850, 289);
    s.shake = calm ? 0 : 0.35 * q;
  });
  snd.heart();
  yield 1.2;
  snd.heart();
  yield* ramp(2.6, (q) => {
    K.reach = ease(q);
    K.lid = lerp(0.34, 0.5, q);
    K.look = [0.1, -0.95];
    if (q > 0.62) hold(lerp(330, 356, (q - 0.62) / 0.38), lerp(850, 838, (q - 0.62) / 0.38), 289);
  });
  yield 0.35;
  snd.snuff();
  snd.cut();
  f.on = 0;
  f.pin = null;
  veil('#000004', 1);
  s.shake = 0;
  yield 2.8;
}
function* line() {
  at = 'line';
  high = 44;
  veil('#000004', 1);
  for (const f of world.flies) f.on = 0;
  snd.hold(0.34);
  yield 2.2;
} // black, and then: hold music
function* house() {
  at = 'house';
  high = 30;
  const s = world.sh;
  Object.assign(world.k, { up: 0, arms: 0, reach: 0, slide: 1 });
  for (const f of world.flies) f.on = 0;
  place(HOUSE - 330);
  world.y = 100;
  o.p = 6;
  o.base = 1;
  o.house = 0;
  o.sight = 0.12;
  s.want = 0;
  s.turn = 0;
  s.look = [0, 0];
  world.dots.forEach((d) => {
    d.lit = 0;
  });
  snd.hold(0.2);
  yield 0.3;
  veil(null, 0);
  o.house = 0.05;
  yield 0.5;
  for (let i = 0; i < 10; i++) {
    world.dots[i].lit = 1;
    snd.key(i + 1);
    o.house = 0.08 + i * 0.03;
    yield i < 4 ? 0.26 : 0.17;
  }
  yield 0.3;
  for (const v of [0.8, 0.2, 0.9, 0.4]) {
    o.house = v;
    yield 0.09;
  }
  snd.bloom();
  s.want = 1;
  yield* ramp(1.6, (q) => {
    o.house = lerp(0.4, 1, q);
    o.sight = lerp(0.12, 1, q);
  });
  yield 0.4;
  yield* walk(HOUSE, 4.2);
  const D = world.dial;
  o.ring = [D.x, D.y, D.z - 3, 2.3];
  tap = null;
}

// ---- behind the dial
function* counter() {
  // the player taps the dial, and it opens
  yield () => tap;
  o.ring = null;
  cap('');
  const D = world.dial,
    a = [world.x, world.y, world.z],
    c = [D.x + 4, D.y - 33, D.z - 92];
  world.sh.want = 1;
  snd.hold(0.1);
  snd.bell();
  yield* ramp(2.1, (q) => {
    const e = ease(q);
    world.x = lerp(a[0], c[0], e);
    world.y = lerp(a[1], c[1], e);
    world.z = lerp(a[2], c[2], e);
    o.noFront = q > 0.2;
    veil('#dff8ff', smooth(0.78, 1, q));
  });
  yield* open();
}
function* open() {
  at = 'counter';
  high = 44;
  yield () => ready();
  stage = 'booth';
  Object.assign(booth, { want: 0, paper: 0, face: 'happy', view: { x: W / 2, y: H / 2 + 84, k: 1 } });
  booth.wave = 9;
  snd.hold(0);
  snd.forest(0);
  yield* ramp(0.7, (q) => veil('#dff8ff', 1 - q));
}
function* capsule() {
  booth.sent = 0;
  snd.whoosh(1);
  yield 1.6;
  snd.hold(0.16);
}
function* night() {
  hush();
  yield* ramp(0.6, (q) => veil('#040b26', q * 0.86));
}
const letter = (k) =>
  function* () {
    const b = booth;
    cap('');
    snd.hold(0);
    yield* ramp(0.6, (q) => veil('#040b26', (1 - q) * 0.86));
    b.letter.pic(art.tex['letter_' + k]);
    b.look('stars');
    b.got = 0;
    snd.whoosh(0);
    yield 1.35;
    b.look('hold');
    b.want = 1;
    snd.bloom();
    yield 0.7;
  };
function* away() {
  booth.want = 0;
}
// ---- above the trees, along the pipe, to the company
function* pipe() {
  const b = booth;
  hush();
  snd.whoosh(1);
  b.view.k = 1;
  yield* ramp(1.3, (q) => {
    const e = q * q;
    b.view = { x: lerp(W / 2, 560, e), y: lerp(H / 2 + 84, 160, e), k: 1 + 4 * e };
    veil('#0a2350', smooth(0.6, 1, q));
  });
  b.view = { x: W / 2, y: H / 2, k: 1 };
  yield* above();
}
function* above() {
  at = 'hq';
  high = 12;
  yield () => ready();
  stage = 'hq';
  const q9 = hq;
  q9.mix = 0;
  q9.lit = 0;
  q9.lidWant = q9.lid = 0.22;
  q9.flies.forEach((f) => {
    f.on = 1;
  });
  q9.view = { x: 270, y: 700, k: 1.35 };
  counted = 0;
  snd.forest(0.5);
  yield* ramp(1.1, (q) => veil('#0a2350', 1 - q));
}
function* company() {
  const q9 = hq;
  yield* ramp(6, (q) => {
    const e = ease(q);
    q9.view = { x: lerp(270, 505, e), y: lerp(700, 585, e), k: lerp(1.35, 2.3, e * e) };
    if (q > 0.7) cap('');
  });
  q9.view = { x: 300, y: 700, k: 2.3 };
  yield* ramp(1.1, (q) => {
    q9.mix = q;
  });
  snd.rumble(6);
  yield* ramp(4.6, (q) => {
    const e = ease(q);
    q9.view = { x: 301.5, y: lerp(700, H / 2, e), k: lerp(2.3, 1, e) };
  });
  snd.bloom();
  high = 6;
}
let counted = 0;
function* count() {
  const i = counted++,
    f = hq.flies[i % 7];
  f.flash = 1;
  f.on = 0.35;
  snd.count(i % 7);
  hq.look = [Math.cos(f.a) * 0.6, 0.2];
  hq.lidWant = 0.3 + i * 0.09;
}
// one window in the city is still lit. Behind it stands the player's own desk
const LIT = [401, 846];
function* lit() {
  const q9 = hq;
  cap('');
  q9.lit = 1;
  yield 1.1;
  yield* ramp(3, (q) => {
    const e = q * q * (3 - 2 * q);
    q9.view = { x: lerp(W / 2, LIT[0], Math.min(1, e * 1.6)), y: lerp(H / 2, LIT[1], Math.min(1, e * 1.6)), k: Math.pow(16, e) };
    veil('#ffdf9e', smooth(0.82, 1, q));
  });
  yield () => study;
  study.restart();
  stage = 'desk';
  high = 6;
  tap = null;
  yield* ramp(1.2, (q) => veil('#ffdf9e', 1 - q));
}
// the next draft: the first lies there already, the others come when the player takes the one above away
function* draft() {
  if (study.at >= 0) {
    tap = null;
    for (let t = 0; !tap && t < 7;) t += yield 0;
    cap('');
    rustle(0, 1);
  } else yield 0.5;
  study.next();
  yield 0.9;
}
function* back() {
  cap('');
  yield* ramp(1, (q) => veil('#0a2350', q));
  stage = 'hq';
  high = 6;
  hq.view = { x: W / 2, y: H / 2, k: 1 };
  hq.lit = 0.4;
  yield* ramp(1, (q) => veil('#0a2350', 1 - q));
}
function* closes() {
  hq.lidWant = 1;
  snd.forest(0.7);
  yield 1;
  at = 'end';
}
const SCENES = {
  wood,
  light,
  trunks,
  lake,
  hold_music: line,
  house,
  counter,
  capsule,
  night,
  letter_kraken: letter('k'),
  letter_sleep: letter('s'),
  letter_human: letter('h'),
  put_away: away,
  pipe,
  hq: company,
  count,
  window: lit,
  draft,
  window_back: back,
  eye_closes: closes,
};

// ---- the story: the engine says what comes next, one step at a time: scenes to play, then a line, a choice or the end
let story = null,
  got = null,
  talking = false;
function hear(c) {
  if (c.type === 'startConversation') talking = true;
  if (c.type === 'endConversation') talking = false;
  if (!got) return;
  if (c.type === 'playEffect')
    got.cues.push(
      SCENES[c.effect] ||
        (() => {
          console.warn('The story asks for an unknown scene:', c.effect);
          return [];
        }),
    );
  if (c.type === 'setCharacterAnimation')
    got.cues.push(() => {
      if (c.animation === 'wave') booth.wave = 3;
      else booth.look(c.animation);
      return [];
    });
  if (c.type === 'showDialogueLine') {
    const n = (key) => {
      const t = c.tags.find((s) => s.startsWith(key + ':'));
      return t && Number(t.slice(key.length + 1));
    };
    got.line = { who: c.speaker, text: c.text, hold: n('hold'), gap: n('gap') };
  }
  if (c.type === 'showChoices') got.choices = c;
  if (c.type === 'actionRejected') console.warn('The story did not go on:', c.reason);
}
const beat = (action) => {
    const b = (got = { cues: [], line: null, choices: null });
    story.dispatch(action);
    got = null;
    return b;
  },
  NEXT = { type: 'continueDialogue' };
function* choose(text, c) {
  const n = yield* ask(
    text,
    c.choices.map((q) => q.text),
    c.defaultIndex === undefined ? 0 : c.timeoutSeconds,
  );
  return beat(n < 0 ? { type: 'choiceTimedOut' } : { type: 'chooseDialogueOption', index: c.choices[n].index });
}
function* play(b) {
  while (true) {
    for (const scene of b.cues) yield* scene();
    if (!b.line && !b.choices) break;
    if (!b.line) {
      b = yield* choose('', b.choices);
      continue;
    }
    const { who, text, hold, gap } = b.line,
      next = beat(NEXT),
      pick = next.choices && !next.line; // known before the line is shown, so that the answers come with their question
    if (pick) b = yield* choose(text, next.choices);
    else if (who === 'helpy') {
      yield* tell(text, hold ?? 1.4);
      b = next;
    } else {
      cap(text, high);
      yield hold ?? 0.9;
      if (gap !== undefined) {
        cap('');
        yield gap;
      }
      b = next;
    }
  }
  hush();
  cap('');
  leave();
  yield () => false;
}
const ready = () => booth && hq;
function reset() {
  Object.assign(o, { p: 0, base: 0, sight: 1, lamp: 1, house: 0, ring: null, noFront: false });
  world.y = 100;
  place(0);
  const s = world.sh;
  s.want = s.turn = 0;
  s.look = [0, 0];
  s.shake = 0;
  world.flies.forEach((f) => {
    f.on = 1;
    f.out = -1;
    f.pin = null;
    f.p = [0, 0, 0];
  });
  Object.assign(world.k, { up: 0, arms: 0, reach: 0, lid: 0.95, slide: 0, glow: 0, dark: 1 });
  world.plants.forEach((p, i) => {
    p.want = p.on = i < 2 ? 1 : 0;
  });
  mist = 0;
  if (booth) booth.view = { x: W / 2, y: H / 2, k: 1 };
  hush();
  cap('');
}

// ---- running
let run = null,
  wait = 0;
// for tests: the story from a later scene on; what comes before is skipped, always with the last answer
const one = (z) => () => {
  reset();
  place(z);
  o.p = 6;
  world.flies.forEach((f, i) => {
    f.on = i ? 0 : 1;
  });
  veil(null, 0);
};
const PARTS = {
  start: {},
  trunks: { at: trunks, set: one(HINT) },
  lake: { at: lake, set: one(LAKE) },
  line: { at: line, set: reset },
  house: { at: house, set: reset },
  counter: {
    at: counter,
    first: open,
    set() {
      reset();
      veil('#dff8ff', 1);
    },
  },
  hq: {
    at: pipe,
    first: above,
    set() {
      reset();
      veil('#0a2350', 1);
    },
  },
};
PARTS.end = PARTS.hq;
const go = (name = 'start') => {
  const P = PARTS[name];
  stop();
  wait = 0;
  tap = null;
  at = '';
  let b = beat({ type: 'goTo', location: 'deep_wood' });
  if (P.at) {
    while (!b.cues.includes(P.at)) b = beat(b.choices ? { type: 'chooseDialogueOption', index: b.choices.choices.at(-1).index } : NEXT);
    b.cues = b.cues.slice(b.cues.indexOf(P.at));
    if (P.first) b.cues[0] = P.first;
    P.set();
  }
  run = play(b);
};
const stop = () => {
  run = null;
  if (talking) story.dispatch({ type: 'leaveConversation' });
};
function advance(dt) {
  if (!run) return;
  if (typeof wait === 'function') {
    if (!wait()) return;
  } else if (wait > 0) {
    wait -= dt;
    if (wait > 0) return;
  }
  wait = run.next(dt).value ?? 0;
}
function step(dt) {
  T += dt;
  type(dt);
  advance(dt);
  if (stage === 'wood') world.update(dt, o);
  else ({ booth, hq, desk: study })[stage].update(dt);
}
function draw() {
  if (stage === 'wood') world.render();
  else {
    const s = { booth, hq, desk: study }[stage];
    s.aim(cuts[stage]);
    r.render(s.scene, s.cam);
  }
}
function press(x, y) {
  snd.start();
  if (panel.on && !panel.done) {
    panel.n = 1e4;
    return;
  }
  if (stage === 'booth') {
    const h = booth.hit(x, y),
      b = booth;
    if (h === 'bell') {
      b.ding = 1;
      snd.bell();
      if (b.face === 'happy') b.wave = 2;
    }
    if (h === 'sign') {
      b.shake = 1;
      b.starT = 0;
      snd.stars();
    }
    if (h === 'bot') {
      b.pop = 0;
      b.wave = 2;
      snd.blip(3);
      snd.blip(1);
    }
    if (h === 'letter') snd.drip();
    return;
  }
  if (stage === 'desk') tap = [x, y];
  if (stage !== 'wood') return;
  // small things first: plants, eyes, the sheep
  if (world.z < 3000) {
    for (const p of world.plants) {
      const [u, v, d] = world.see(p.x, 26, p.z);
      if (d > 60 && p.want < 0.5 && Math.hypot(u - x, v - y) < Math.max(24, 9000 / d)) {
        p.want = 1;
        snd.bloom();
        return;
      }
    }
    for (const e of world.eyes) {
      const m = e.m,
        [u, v, d] = world.see(m.position.x, m.position.y, m.z);
      if (e.a > 0.3 && d > 60 && Math.hypot(u - x, v - y) < 26) {
        e.gone = 1;
        snd.drip();
        return;
      }
    }
  }
  const s = world.sh,
    [u, v] = world.see(s.x, 18, s.z);
  if (Math.hypot(u - x, v - y) < 52 && s.stride < 0.05) {
    s.hop = s.hop < 0 ? 0 : s.hop;
    snd.step(1);
    return;
  }
  tap = [x, y];
}
// ---- the room: what the level asks of every place inside it (see hollow.js, rooms.js)
export class Deep {
  constructor(renderer, feeder, S, base) {
    Object.assign(this, { r: renderer, feeder, base });
    this.state = 0;
    this.on = false;
    this.out = -1;
    this.wh = [1, 1];
    r = renderer;
    leave = () => this.leave();
    addEventListener('keydown', (e) => {
      if (this.on && !e.target.closest('button') && [' ', 'Enter', 'ArrowUp'].includes(e.key)) {
        e.preventDefault();
        press(301, 600);
      }
    });
  }
  // first the wood, so that the walk can begin; the counter and HQ follow while the player walks
  load() {
    if (this.state) return;
    this.state = 1;
    const tale = story
      ? 0
      : import('./story.js').then((m) => {
          story = m.openStory();
          story.subscribe(hear);
        });
    Promise.all([load(this.feeder, this.base, 'wood'), tale]).then(
      () => {
        if (this.state === 1) this.feeder.jobs.push(this.steps());
      },
      () => {
        if (this.state === 1) {
          unload();
          this.state = 0;
        }
      },
    );
  }
  *steps() {
    const w = new World(this.r);
    yield;
    yield* w.build();
    for (const k of [w.sh, w.kh, w.kb, w.kf]) yield* this.ready(k.scene, k.cam, k.rt);
    yield* this.ready(w.scene, w.cam);
    world = w;
    had = '';
    fit(innerWidth, innerHeight, 1);
    yield;
    // draw every part once into a corner that the level then paints over, so that nothing is new to the graphics card when the player gets there
    const small = () => {
      r.setViewport(0, 0, 4, 4);
      r.render(world.scene, world.cam);
      r.setViewport(0, 0, innerWidth, innerHeight);
    };
    for (const [z, p] of [
      [0, 0],
      [HINT, 6],
      [LAKE, 6],
      [HOUSE, 6],
    ]) {
      reset();
      place(z);
      o.p = p;
      o.house = z > 3000 ? 1 : 0;
      if (z === LAKE) Object.assign(world.k, { up: 1, arms: 1, glow: 1, dark: 0 });
      const [c, a] = this.clear();
      world.update(0.02, o);
      r.setClearColor(c, a);
      yield;
      small();
      r.setClearColor(c, a);
      yield;
    }
    had = '';
    this.state = 2;
  }
  clear() {
    return [r.getClearColor(new THREE.Color()), r.getClearAlpha()];
  }
  // ask for the shaders, then leave the graphics card some frames to build them
  *ready(scene, cam, target = null) {
    let done = false;
    this.r.setRenderTarget(target);
    const p = this.r.compileAsync(scene, cam);
    this.r.setRenderTarget(null);
    p.then(
      () => {
        done = true;
      },
      () => {
        done = true;
      },
    );
    while (!done) yield;
  }
  more() {
    if (booth || this.late) return;
    this.late = true;
    const run = world;
    Promise.all([load(this.feeder, this.base, 'house'), document.fonts.load('600 40px Caveat').catch(() => {})]).then(
      () => {
        if (world !== run) return;
        const self = this;
        this.feeder.jobs.push(
          (function* () {
            const b = new Booth();
            yield;
            const q = new HQ();
            yield;
            yield* self.ready(b.scene, b.cam);
            yield* self.ready(q.scene, q.cam);
            const d = new Study();
            for (const t of d.maps) {
              yield;
              r.initTexture(t);
            }
            yield* self.ready(d.scene, d.cam);
            if (world === run) {
              booth = b;
              hq = q;
              study = d;
            }
            self.late = false;
          })(),
        );
      },
      () => {
        this.late = false;
        if (world === run) setTimeout(() => this.on && this.more(), 3000);
      },
    );
  }
  wake() {
    snd.start();
  } // called from a tap: only then may a page make sound
  enter() {
    veil(MIST, 1);
    this.on = true;
    this.out = -1;
    had = '';
    document.body.classList.add('indeep');
    go(this.first || 'start');
    this.more();
  }
  leave() {
    if (!this.on || this.out >= 0) return;
    this.out = 0;
    stop();
    hush();
    cap('');
    snd.forest(0, 0.5);
    snd.hold(0);
  }
  pan() {}
  glide() {}
  tap(px, py) {
    if (this.out < 0) {
      const c = cuts[stage];
      press(c.x + px / c.k, c.y + py / c.k + (stage === 'booth' ? 84 : 0));
    }
  }
  frame(t, dt, asp, w, h, dpr) {
    if (calm) dt *= 4;
    dt = Math.min(0.05, dt);
    this.wh = [w, h];
    fit(w, h, dpr);
    const [c, a] = this.clear(),
      v = $('veil');
    if (root.dataset.stage !== stage) root.dataset.stage = stage;
    if (this.out >= 0) {
      if (!this.out) this.was = [+v.style.opacity || 0, v.style.background];
      this.out += dt;
      const k = smooth(0, 0.6, this.out);
      if (this.was[0] < 0.5) veil(MIST, Math.max(k, this.was[0]));
      else {
        v.style.transition = 'background .5s';
        veil(MIST, Math.max(k, this.was[0]));
      }
      if (this.out > 0.7) {
        this.on = false;
        v.style.transition = '';
        veil(null, 0);
        document.body.classList.remove('indeep');
        this.onOut && this.onOut();
        return;
      }
    }
    step(dt);
    r.setClearColor(0x02060f, 1);
    draw();
    r.setClearColor(c, a);
  }
  // far away again: give the graphics card its room back
  free() {
    if (this.state !== 2 || this.on || this.late) return;
    this.state = 0;
    const S = [
      world.scene,
      world.sh.scene,
      ...[world.kb, world.kf, world.kh].map((k) => k.scene),
      booth && booth.scene,
      hq && hq.scene,
      study && study.scene,
    ].filter(Boolean);
    for (const c of S)
      c.traverse((q) => {
        if (q.geometry) q.geometry.dispose();
        if (q.material) q.material.dispose();
      });
    for (const k of [world.sh, world.kb, world.kf, world.kh]) k.rt.dispose();
    if (study) study.free();
    world = booth = hq = study = null;
    unload();
  }
}
export const test = {
  step,
  draw,
  press,
  go,
  o,
  panel,
  snd,
  get world() {
    return world;
  },
  get booth() {
    return booth;
  },
  get hq() {
    return hq;
  },
  get study() {
    return study;
  },
  get story() {
    return story;
  },
  get at() {
    return at;
  },
};
