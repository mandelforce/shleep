// What the level sounds like. listen() is called with every picture and turns the ambience up and down by where the view is; everything else
// is one short sound, called by the thing that makes it. All of it does nothing until the first tap has woken audio.js.
import { ctx, wake, bus, dice, quiet } from './audio.js';
import { buffer } from './loops.js';
import { clamp, lerp, smooth } from './util.js';
export { wake } from './audio.js';

const TAU = Math.PI * 2,
  R = dice(4711);
let far, // everything out of doors goes through this: duller from inside a house, and when the eyes grow heavy
  fx, // short sounds, with some echo
  hall, // short sounds with a lot of echo: the bell, the cave, the owl
  beds = {},
  ear = { x: 0, y: 0, w: 1600, h: 941, near: 1, room: '' }, // where the view is
  drowsy = 0,
  tick = 0,
  owl = 14,
  frog = 6;

function open() {
  const A = ctx();
  if (!A || (!A.startRendering && A.state === 'suspended')) return null;
  if (!fx) {
    far = A.createBiquadFilter();
    far.type = 'lowpass';
    far.frequency.value = 9000;
    far.Q.value = 0.3;
    far.connect(bus(1, 0.06));
    fx = bus(1.5, 0.2);
    hall = bus(1.1, 0.9);
  }
  return A;
}
// ---- the ambience: name -> how it is put together. Built when first heard, unplugged when it has been silent for a while
const play = (A, name, to, v = 1, rate = 1) => {
    const s = A.createBufferSource(),
      g = A.createGain();
    s.buffer = buffer(name);
    s.loop = true;
    s.playbackRate.value = rate;
    g.gain.value = v;
    s.connect(g).connect(to);
    s.start(0, R() * s.buffer.duration);
    return { s, g };
  },
  filter = (A, type, f, q, to) => {
    const b = A.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    b.connect(to);
    return b;
  },
  // lets a value drift: two slow waves that never quite meet
  drift = (A, param, depth, hz) => {
    for (const [k, v] of [
      [1, 0.62],
      [0.37, 0.38],
    ]) {
      const o = A.createOscillator(),
        g = A.createGain();
      o.frequency.value = hz * k;
      g.gain.value = depth * v;
      o.connect(g).connect(param);
      o.start();
    }
  };
const BEDS = {
  wind: [
    1,
    (A, to) => {
      const a = play(A, 'brown', filter(A, 'bandpass', 240, 0.5, to), 0.62),
        f = filter(A, 'bandpass', 560, 2.4, to),
        b = play(A, 'pink', f, 0.17, 0.8);
      drift(A, a.g.gain, 0.34, 0.071);
      drift(A, b.g.gain, 0.13, 0.113);
      drift(A, f.frequency, 170, 0.083);
    },
  ],
  leaves: [
    1,
    (A, to) => {
      const a = play(A, 'pink', filter(A, 'highpass', 2100, 0.4, filter(A, 'lowpass', 6200, 0.4, to)), 0.14);
      drift(A, a.g.gain, 0.12, 0.17);
    },
  ],
  crickets: [
    1,
    (A, to) => {
      for (const [n, v, p] of [
        ['cricket0', 0.23, -0.55],
        ['cricket1', 0.15, 0.4],
        ['cricket2', 0.08, 0.85],
      ]) {
        const s = A.createStereoPanner();
        s.pan.value = p;
        s.connect(to);
        play(A, n, s, v);
      }
    },
  ],
  sea: [
    1,
    (A, to) => {
      play(A, 'sea', to, 0.75);
      play(A, 'brown', filter(A, 'lowpass', 190, 0.4, to), 0.2, 0.7);
    },
  ],
  brook: [
    1,
    (A, to) => {
      play(A, 'brook', to, 0.95);
      play(A, 'pink', filter(A, 'bandpass', 1500, 0.5, to), 0.06);
    },
  ],
  fall: [
    1,
    (A, to) => {
      play(A, 'brown', filter(A, 'lowpass', 520, 0.3, to), 0.8);
      const a = play(A, 'pink', filter(A, 'bandpass', 1150, 0.35, to), 0.42);
      drift(A, a.g.gain, 0.07, 0.4);
      play(A, 'brook', to, 0.16, 0.8);
    },
  ],
  fire: [0, (A, to) => play(A, 'fire', to, 0.45)],
  mill: [0, (A, to) => (beds.mill.src = play(A, 'mill', to, 0.75).s)],
  drips: [
    0,
    (A, to) => {
      play(A, 'drips', to, 0.5);
      play(A, 'drips', hall, 0.22, 0.83);
    },
  ],
  kettle: [
    0,
    (A, to) => {
      const a = play(A, 'pink', filter(A, 'highpass', 3600, 0.6, to), 0.07);
      drift(A, a.g.gain, 0.05, 0.21);
      play(A, 'brook', filter(A, 'lowpass', 600, 0.6, to), 0.16, 0.55);
    },
  ],
  // over the clouds: hardly any wind, a chord that breathes
  heaven: [
    0,
    (A, to) => {
      const f = filter(A, 'lowpass', 1200, 0.3, to);
      [174.6, 261.6, 349.2, 392, 523.3].forEach((q, i) => {
        const g = A.createGain(),
          v = 0.05 / (1 + i * 0.35);
        g.gain.value = v;
        g.connect(f);
        drift(A, g.gain, v * 0.9, 0.05 + i * 0.013);
        for (const c of [-1.7, 1.9]) {
          const o = A.createOscillator();
          o.frequency.value = q;
          o.detune.value = c * (1 + i * 0.4);
          o.connect(g);
          o.start();
        }
      });
    },
  ],
  breath: [0, (A, to) => (beds.breath.src = play(A, 'breath', to, 0.75).s)],
};
function bed(A, name, v, pan = 0, slow = 0.7) {
  let b = beds[name];
  if (!b) {
    if (v < 0.004) return;
    const [outside, build] = BEDS[name];
    b = beds[name] = { g: A.createGain(), p: A.createStereoPanner(), to: outside ? far : fx, on: false, idle: 0 };
    b.g.gain.value = 0;
    b.g.connect(b.p);
    build(A, b.g);
  }
  if (v >= 0.004) {
    if (!b.on) b.p.connect(b.to);
    b.on = true;
    b.idle = 0;
  } else if (b.on && ++b.idle > 60) {
    b.p.disconnect();
    b.on = false;
  }
  if (!b.on) return;
  b.g.gain.setTargetAtTime(v < 0.004 ? 0 : v, A.currentTime, slow);
  b.p.pan.setTargetAtTime(clamp(pan, -0.8, 0.8), A.currentTime, slow);
}
// how much of a thing at (x, y) is heard: all of it while it is in view, less and less beyond the edge
const heard = (x, y, reach) => {
  const dx = Math.max(0, Math.abs(x - ear.x) - ear.w * 0.3),
    dy = Math.max(0, Math.abs(y - ear.y) - ear.h * 0.3);
  return ear.near / (1 + (dx * dx + dy * dy) / (reach * reach));
};
const side = (x) => clamp((x - ear.x) / (ear.w * 0.7), -1, 1);
const ROOMS = ['cave', 'mill', 'light', 'shop', 'deep', 'air'];

// M = the level, s = how near sleep is (0 .. 1, see sleep.js)
export function listen(M, dt, s = 0) {
  const A = open();
  if (!A) return;
  drowsy = s;
  if ((tick -= dt) > 0) return;
  tick = 0.12;
  const v = M.view,
    r = M.room,
    room = r ? ROOMS.find((n) => M[n] === r) : '',
    T = A.currentTime;
  ear = {
    x: v.x0 + v.w / 2,
    y: v.y0 + v.h / 2,
    w: v.w,
    h: v.h,
    near: lerp(0.4, 1, smooth(3000, 800, v.h)),
    room,
  };
  const out = room === 'deep' ? 0 : M.day ? smooth(9.8, 12.5, M.day.T) : 1, // by day (day.js) the meadow is not heard; the deep wood has sounds of its own
    house = room && out,
    high = smooth(100, -1900, ear.y),
    ground = (1 - high) ** 2,
    x = ear.x,
    awake = 1 - 0.65 * s;
  far.frequency.setTargetAtTime(house ? (room === 'air' ? 1600 : 520) : lerp(9000, 700, smooth(0.15, 1, s)), T, 0.6);
  const dim = out * awake * (house ? 0.35 : 1);
  bed(A, 'wind', dim * (0.12 + 0.24 * high) * Math.pow(M.wind, 0.7) * (room === 'cave' ? 0.2 : 1));
  const wood = smooth(3000, 3700, x) * smooth(6600, 6000, x);
  bed(A, 'leaves', dim * ground * (0.25 + 0.55 * wood + 0.25 * heard(800, 500, 500)) * Math.pow(M.wind, 1.3));
  bed(A, 'crickets', dim * ground * ear.near * smooth(-3900, -3200, x) * smooth(8500, 7400, x) * (1 - 0.45 * wood) * (1 - 0.5 * s));
  const shore = smooth(-2900, -4600, x) * ground;
  bed(
    A,
    'sea',
    out * lerp(1, 0.6, s) * (house ? 0.8 : 1) * (0.62 * shore + 0.05 * smooth(-1200, -2900, x)),
    -0.4 * smooth(-5600, -3300, x),
  );
  bed(A, 'brook', dim * 0.5 * heard(7552, 760, 330), side(7552));
  {
    let sum = 0,
      p = 0;
    for (const f of M.fall
      ? [{ x: 8860, pool: 760, foot: 90 }, { x: 8652, pool: 700, foot: 34 }, ...M.fall.high.map((m) => m.userData)]
      : []) {
      const w = heard(f.x, f.pool, 300) * Math.min(1, f.foot / 90);
      sum += w;
      p += w * side(f.x);
    }
    // stopped by a tap (fall.js), it is still for a moment
    const stop = M.fall && M.fall.k >= 0 ? 1 - smooth(0.2, 1.3, M.fall.k) : 1;
    bed(A, 'fall', room === 'cave' ? 0.13 : dim * stop * 0.42 * Math.min(1, sum * 0.8), sum ? p / sum : 0, 0.4);
  }
  const l = M.light,
    below = room === 'light' && l.cy > 0 ? smooth(900, 1600, l.cy) : 0;
  bed(A, 'fire', room === 'shop' ? 0.75 : room === 'light' ? 0.1 + 0.45 * below : 0, room === 'shop' ? 0.3 : 0);
  bed(A, 'kettle', room === 'shop' ? 0.5 : 0, 0.3);
  bed(A, 'mill', room === 'mill' ? 0.62 : 0);
  if (beds.mill?.src) beds.mill.src.playbackRate.setTargetAtTime((M.mill.speed ?? 0.42) / 0.42, T, 0.3);
  bed(A, 'drips', room === 'cave' ? 0.6 : 0);
  bed(A, 'heaven', room === 'air' ? 0.36 * awake : room ? 0 : 0.16 * smooth(-1900, -2600, ear.y) * awake, 0, 1.6);
  bed(A, 'breath', smooth(0.35, 0.9, s) * 0.2, 0, 1.5);
  if (beds.breath?.src) beds.breath.src.playbackRate.setTargetAtTime(lerp(1.05, 0.8, s), T, 1);
  // now and then somebody calls
  if (!room && s < 0.8 && out === 1) {
    if ((owl -= 0.12) < 0) {
      owl = 24 + R() * 40;
      if (ground > 0.6 && x > -1500 && x < 8000) hoot();
    }
    if ((frog -= 0.12) < 0) {
      frog = 7 + R() * 14;
      const k = Math.max(heard(-800, 760, 300), heard(7552, 760, 300));
      if (k > 0.35 && ground > 0.6) croak(k * 0.5, side(x < 3000 ? -800 : 7552));
    }
  }
}
// ---- building blocks for the short ones: a note, and a breath of noise
const note = (A, to, f, t, d, v, { type = 'sine', bend, soft = 0.006 } = {}) => {
  const o = A.createOscillator(),
    g = A.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (bend) o.frequency.exponentialRampToValueAtTime(bend, t + d);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + soft);
  g.gain.exponentialRampToValueAtTime(v * 0.001, t + soft + d);
  o.connect(g).connect(to);
  o.start(t);
  o.stop(t + soft + d + 0.02);
  return o;
};
const puff = (A, to, t, d, v, f, { q = 1, bend, type = 'bandpass', rise = 0.2, of = 'pink' } = {}) => {
  const s = A.createBufferSource(),
    b = A.createBiquadFilter(),
    g = A.createGain();
  s.buffer = buffer(of);
  b.type = type;
  b.Q.value = q;
  b.frequency.setValueAtTime(f, t);
  if (bend) b.frequency.exponentialRampToValueAtTime(bend, t + d);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + d * rise);
  g.gain.exponentialRampToValueAtTime(v * 0.001, t + d);
  s.connect(b).connect(g).connect(to);
  s.start(t, R() * (s.buffer.duration - d - 0.1));
  s.stop(t + d + 0.02);
};
// a place for one sound: where = [x, y] in the world, or nothing for right here
const spot = (A, where, to = fx) => {
  const g = A.createGain(),
    p = A.createStereoPanner();
  g.gain.value = where ? heard(where[0], where[1], 260) : 1;
  p.pan.value = where ? side(where[0]) * 0.8 : 0;
  g.connect(p).connect(to);
  return g;
};
const now =
  (f) =>
  (...a) => {
    const A = open();
    if (A) f(A, A.currentTime + 0.01, ...a);
  };

// ---- sheep
// on: 0 grass, 1 stone, 2 planks
export const hoof = now((A, t, where, on = 0, v = 1) => {
  const g = spot(A, where),
    k = 0.92 + 0.16 * R();
  if (g.gain.value * v < 0.06) return;
  if (on === 0) {
    puff(A, g, t, 0.09, 0.32 * v, 300 * k, { rise: 0.08, q: 0.8 });
    note(A, g, 105 * k, t, 0.07, 0.16 * v, { bend: 62 });
  } else if (on === 1) {
    note(A, g, 640 * k, t, 0.035, 0.09 * v, { bend: 480 * k });
    note(A, g, 236 * k, t, 0.06, 0.14 * v);
    puff(A, g, t, 0.03, 0.14 * v, 1700 * k, { rise: 0.05 });
  } else {
    note(A, g, 172 * k, t, 0.12, 0.26 * v);
    note(A, g, 418 * k, t, 0.06, 0.1 * v);
  }
});
// every sheep has a voice of its own: the small ones speak higher. A soft "meh", through the shape of a mouth
export const baa = now((A, t, where, seed = 1, size = 132) => {
  const g = spot(A, where),
    q = dice(seed * 911 + 7),
    f = clamp(41000 / size, 190, 460) * (0.92 + 0.16 * q()),
    d = (0.42 + 0.2 * q()) * (1 + 0.4 * drowsy) * (0.9 + 0.2 * R()),
    o = A.createOscillator(),
    v = A.createGain(),
    wob = A.createOscillator(),
    deep = A.createGain(),
    shake = A.createGain();
  if (g.gain.value < 0.08) return;
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(f * 0.94, t);
  o.frequency.linearRampToValueAtTime(f * 1.05, t + d * 0.25);
  o.frequency.linearRampToValueAtTime(f * 0.84, t + d);
  wob.frequency.value = 8.5 + 2 * q();
  deep.gain.value = f * 0.022;
  shake.gain.value = 0.3;
  wob.connect(deep).connect(o.frequency);
  const am = A.createGain();
  am.gain.value = 0.7;
  wob.connect(shake).connect(am.gain);
  v.gain.setValueAtTime(0, t);
  v.gain.linearRampToValueAtTime(0.42 * (1 - 0.4 * drowsy), t + 0.07);
  v.gain.setValueAtTime(0.42 * (1 - 0.4 * drowsy), t + d * 0.55);
  v.gain.linearRampToValueAtTime(0, t + d);
  for (const [c, w, Q] of [
    [620 + 90 * q(), 1, 5],
    [1180 + 160 * q(), 0.5, 7],
    [2500, 0.13, 6],
  ]) {
    const b = filter(A, 'bandpass', c, Q, am),
      u = A.createGain();
    u.gain.value = w;
    o.connect(u).connect(b);
  }
  am.connect(v).connect(g);
  o.start(t);
  wob.start(t);
  o.stop(t + d + 0.02);
  wob.stop(t + d + 0.02);
});
export const leap = now((A, t, where) => puff(A, spot(A, where), t, 0.42, 0.13, 380, { bend: 900, rise: 0.5, q: 0.9 }));

// ---- counting: every sheep counted plays the next bar of Brahms' lullaby (1868), slower and softer the sleepier the player is.
// [half tones over the key note, beat, length]
const LULLABY = [
    [0, [0, 0, 1], [7, 1, 1], [4, 2, 0.5], [4, 2.5, 0.5]],
    [0, [7, 0, 1.5], [4, 1.5, 0.5], [4, 2, 1]],
    [0, [7, 0, 2], [4, 2, 0.5], [7, 2.5, 0.5]],
    [5, [12, 0, 1], [11, 1, 1.5], [9, 2.5, 0.5]],
    [0, [9, 0, 1], [7, 1, 1], [2, 2, 0.5], [4, 2.5, 0.5]],
    [7, [5, 0, 1], [2, 1, 1], [2, 2, 0.5], [4, 2.5, 0.5]],
    [7, [5, 0, 2], [2, 2, 0.5], [5, 2.5, 0.5]],
    [7, [11, 0, 0.5], [9, 0.5, 0.5], [7, 1, 1], [11, 2, 1]],
    [0, [12, 0, 2], [0, 2, 0.5], [0, 2.5, 0.5]],
    [5, [12, 0, 2], [9, 2, 0.5], [5, 2.5, 0.5]],
    [0, [7, 0, 2], [4, 2, 0.5], [0, 2.5, 0.5]],
    [7, [5, 0, 1], [7, 1, 1], [9, 2, 1]],
    [0, [7, 0, 2], [0, 2, 0.5], [0, 2.5, 0.5]],
    [5, [12, 0, 2], [9, 2, 0.5], [5, 2.5, 0.5]],
    [0, [7, 0, 2], [4, 2, 0.5], [0, 2.5, 0.5]],
    [7, [5, 0, 1], [4, 1, 1], [2, 2, 1]],
    [0, [0, 0, 3]],
  ],
  KEY = 349.23;
// Whatever number of sheep it takes, the last one gets the last bar. A shorter night leaves out whole phrases, so it still sounds like the song;
// a longer one starts with the end of a verse before
const ALL = LULLABY.map((_, i) => i),
  TUNES = [
    ALL,
    ALL.filter((i) => i < 3 || i > 5),
    ALL.filter((i) => i < 9 || i > 12),
    ALL.filter((i) => (i < 3 || i > 5) && (i < 9 || i > 12)),
  ];
export const barOf = (i, need) => {
  const T = TUNES.find((t) => t.length <= need) || TUNES[3],
    left = Math.max(1, need - i); // bars to go, this one too
  return left <= T.length ? T[T.length - left] : ALL.at(-1 - ((left - T.length - 1) % ALL.length));
};
const pitch = (h) => KEY * Math.pow(2, h / 12);
// a music box: a plucked tongue of steel and its two high partials
const box = (A, to, f, t, v, d = 1.9) => {
  note(A, to, f, t, d, v, { soft: 0.004 });
  note(A, to, f * 2.005, t, d * 0.5, v * 0.24, { soft: 0.003 });
  note(A, to, f * 5.4, t, 0.12, v * 0.05, { soft: 0.002 });
};
// the i-th of `need` sheep
// off = how far it is out of tune, in half tones: only in dreams
export const lullaby = now((A, t, i, need, s = 0, off = 0) => {
  const [root, ...notes] = LULLABY[barOf(i, need)],
    beat = lerp(0.92, 1.3, s),
    v = lerp(0.17, 0.1, s);
  for (const [h, b, d] of notes) box(A, hall, pitch(h - off * (b % 2 ? 1 : 0.4)), t + b * beat, v * (b ? 0.8 : 1), 1.1 + d * beat);
  // below it, hardly there: the chord
  for (const [h, k] of [
    [root - 24, 1],
    [root - 12, 0.55],
    [root - 12 + (root === 7 ? 10 : 7), 0.4],
  ])
    note(A, fx, pitch(h), t, beat * 3.1, 0.085 * k, { soft: 0.3 });
});

// ---- places and things
export const bell = now((A, t, where, v = 1) => {
  const g = spot(A, where, hall);
  g.gain.value *= 0.42 * v;
  for (const [r, a, d] of [
    [0.5, 0.5, 6.5],
    [1, 0.85, 5],
    [1.19, 0.42, 3.8],
    [1.5, 0.28, 2.9],
    [2, 0.4, 2.3],
    [2.74, 0.18, 1.2],
    [4.07, 0.09, 0.6],
  ])
    note(A, g, 415.3 * r * (1 + (R() - 0.5) * 0.002), t, d, a, { soft: 0.003 });
  puff(A, g, t, 0.03, 0.5, 2600, { rise: 0.02 });
});
const hoot = now((A, t) => {
  const g = A.createGain(),
    p = A.createStereoPanner();
  g.gain.value = 0.075;
  p.pan.value = R() * 1.4 - 0.7;
  g.connect(p).connect(hall);
  for (const [at, d, f] of [
    [0, 0.5, 372],
    [1.25, 0.16, 372],
    [1.5, 0.85, 380],
  ]) {
    note(A, g, f, t + at + d * 0.5, d * 0.9, 1, { soft: d * 0.45, bend: f * 0.9 });
    note(A, g, f * 2, t + at + d * 0.5, d * 0.6, 0.12, { soft: d * 0.45, bend: f * 1.8 });
  }
});
const croak = now((A, t, v = 0.5, pan = 0) => {
  const g = A.createGain(),
    p = A.createStereoPanner(),
    b = filter(A, 'bandpass', 520, 3, g);
  g.gain.value = 0.5 * v;
  p.pan.value = pan;
  g.connect(p).connect(fx);
  for (let k = 0; k < 2 + Math.floor(R() * 2); k++)
    for (let i = 0; i < 9; i++)
      note(A, b, 150 + i * 4, t + k * 0.55 + i * 0.024, 0.02, 0.5 * Math.sin((Math.PI * (i + 1)) / 10), { type: 'triangle', soft: 0.003 });
});
export const croaks = () => croak(1);
export const splash = now((A, t, where, v = 1) => {
  const g = spot(A, where);
  puff(A, g, t, 0.5, 0.2 * v, 900, { bend: 2300, rise: 0.06, q: 0.6 });
  for (let i = 0; i < 5; i++) note(A, g, 420 + 500 * R(), t + 0.03 + i * 0.05 + R() * 0.03, 0.07, 0.07 * v, { bend: 900 + 700 * R() });
});
// hinges: a dry whine that wavers. up: it opens
export const hinge = now((A, t, where, up = true) => {
  const g = spot(A, where),
    f = up ? 260 : 330,
    b = filter(A, 'bandpass', 900, 2, g);
  for (let i = 0; i < 15; i++) {
    const u = i / 14,
      q = f * (1 + (up ? 0.35 : -0.25) * u + 0.05 * Math.sin(i * 2.1));
    note(A, b, q, t + 0.05 + u * 0.75 + R() * 0.012, 0.045, 0.16 * Math.sin(Math.PI * (0.1 + 0.8 * u)), { type: 'triangle' });
  }
  note(A, g, up ? 130 : 105, t + (up ? 0 : 0.85), 0.1, 0.3);
});
export const click = now((A, t, on = true) => {
  note(A, fx, on ? 1500 : 1100, t, 0.02, 0.1, { type: 'triangle' });
  note(A, fx, 240, t + 0.012, 0.03, 0.1);
});
// something bright: a glow, a gem, a gift. i chooses the note, n how many follow
export const chime = now((A, t, i = 0, n = 1) => {
  for (let k = 0; k < n; k++) box(A, hall, pitch([12, 16, 19, 21, 24, 28][(i + k) % 6]), t + k * 0.11, 0.075, 1.4);
});
export const cloth = now((A, t, up = true) => puff(A, fx, t, 0.38, 0.2, up ? 700 : 1500, { bend: up ? 1900 : 600, rise: 0.4, q: 0.7 }));
export const till = now((A, t) => {
  note(A, fx, 190, t, 0.07, 0.25);
  puff(A, fx, t + 0.05, 0.16, 0.16, 2400, { rise: 0.1 });
  box(A, hall, 2093, t + 0.17, 0.09, 1.3);
  box(A, hall, 2637, t + 0.21, 0.06, 1.2);
});
export const ratchet = now((A, t) => {
  for (let i = 0; i < 15; i++)
    note(A, fx, 900 + 60 * (i % 2), t + 0.05 * i + 0.006 * i * i, 0.018, 0.05 * (1 - i / 17), { type: 'triangle' });
});
export const snow = now((A, t) => {
  for (let i = 0; i < 12; i++)
    box(A, hall, pitch([24, 28, 31, 33, 36][Math.floor(R() * 5)]), t + i * 0.13 + R() * 0.09, 0.028 * (1 - i / 14), 0.9);
});
export const crackle = now((A, t) => {
  for (let i = 0; i < 9; i++) puff(A, fx, t + R() * 0.5, 0.02 + 0.02 * R(), 0.4 * R(), 1500 + 2500 * R(), { rise: 0.05 });
  puff(A, fx, t, 0.7, 0.3, 240, { of: 'brown', type: 'lowpass' });
});
// far below: it comes up out of the bay, bubbles run ahead of it
export const kraken = now((A, t, where) => {
  const g = spot(A, where);
  note(A, g, 41, t, 5, 0.5, { bend: 58, soft: 1.4 });
  note(A, g, 62, t + 0.4, 4, 0.2, { bend: 47, soft: 1.2, type: 'triangle' });
  puff(A, g, t, 5, 0.6, 130, { bend: 420, type: 'lowpass', rise: 0.55, of: 'brown' });
  for (let i = 0; i < 24; i++) note(A, g, 160 + 260 * R(), t + 0.3 + R() * 3.6, 0.09, 0.09, { bend: 420 + 300 * R() });
});
export const star = now((A, t) => {
  puff(A, hall, t, 1.1, 0.06, 5200, { bend: 1700, q: 2, rise: 0.15 });
  chime(3);
});
export const rise = now((A, t) => {
  puff(A, fx, t, 2.4, 0.3, 260, { bend: 1300, rise: 0.6, q: 0.6 });
  [0, 7, 12, 16, 19].forEach((h, i) => note(A, hall, pitch(h), t + 0.25 * i, 1.8, 0.04, { soft: 0.35 }));
});
// a goose takes off (geese.js): soft beats of its wings, quick at first, then calmer and further away
export const flutter = now((A, t, where) => {
  const g = spot(A, where),
    k = 0.9 + 0.2 * R();
  for (let i = 0, at = t; i < 9; i++) {
    const v = 0.27 * (1 - i / 9.5);
    puff(A, g, at, 0.13, v, 430 * k, { bend: 240, rise: 0.35, q: 0.7 });
    puff(A, g, at + 0.02, 0.07, v * 0.3, 1700 * k, { rise: 0.4, q: 0.8 });
    at += 0.1 + 0.011 * i + 0.012 * R();
  }
});
// and says so, not loudly: a low half that breaks into a higher one, through the nose
export const honk = now((A, t, where, seed = 1) => {
  const g = spot(A, where),
    q = dice(seed * 733 + 5),
    f = 265 + 60 * q(),
    nose = filter(A, 'bandpass', 820 + 120 * q(), 1.1, g);
  note(A, nose, f, t, 0.1, 0.21, { type: 'sawtooth', bend: f * 1.12, soft: 0.02 });
  note(A, nose, f * 1.48, t + 0.09, 0.26, 0.27, { type: 'sawtooth', bend: f * 1.26, soft: 0.025 });
  note(A, g, f * 1.48, t + 0.09, 0.22, 0.055, { bend: f * 1.26, soft: 0.03 });
});
// a duck says so (balloons.js)
export const quack = now((A, t) => {
  for (const d of [0, 0.24]) {
    const g = A.createBiquadFilter();
    g.type = 'bandpass';
    g.frequency.value = 1100;
    g.Q.value = 2.2;
    g.connect(fx);
    note(A, g, 330, t + d, 0.15, 0.34, { type: 'sawtooth', bend: 215, soft: 0.012 });
  }
});
// the wind takes something along
export const gust = now((A, t) => puff(A, fx, t, 1.9, 0.42, 300, { bend: 1150, rise: 0.45, q: 0.7 }));
export const pop = now((A, t) => note(A, fx, 420, t, 0.07, 0.08, { bend: 760 }));
// a soap bubble bursts (dreambubble.js). i = how many before it: each a step on, up and down; big = the last one
const STEPS = [0, 4, 7, 9, 12, 9, 7, 4];
export const burst = now((A, t, i = 0, p = 0, big = 0) => {
  const g = from(A, p, 1);
  puff(A, g, t, big ? 0.3 : 0.07, big ? 0.6 : 0.34, big ? 700 : 1300, { bend: big ? 260 : 700, rise: 0.02, q: 0.6 });
  note(A, g, big ? 190 : 520, t, big ? 0.16 : 0.06, big ? 0.4 : 0.16, { bend: big ? 420 : 980 });
  if (!big) box(A, hall, pitch(12 + STEPS[i % 8]), t + 0.03, 0.07, 1.2);
});
// asleep: everything sinks away. Awake again: it comes back with the first light
export const nod = now((A, t) => {
  [12, 7, 4, 0].forEach((h, i) => box(A, hall, pitch(h), t + i * 0.75, 0.075 * (1 - i * 0.12), 3));
  quiet(0.28, 5);
});
export const morning = now((A, t) => {
  quiet(1, 0.9);
  [0, 4, 7, 12].forEach((h, i) => box(A, hall, pitch(h), t + i * 0.2, 0.07, 1.8));
});

// ---- the story: something wet and heavy comes over the grass, closes, and a nightcap lands
// a gate thrown open: the knock against it, the hinges, and the bang when it hits its stop
export const fling = now((A, t, where) => {
  const g = spot(A, where);
  note(A, g, 150, t, 0.12, 0.4, { bend: 80 });
  puff(A, g, t, 0.07, 0.3, 900, { rise: 0.04 });
  for (let i = 0; i < 5; i++) note(A, g, 300 + 60 * i, t + 0.02 + 0.025 * i, 0.04, 0.08, { type: 'triangle' });
  note(A, g, 104, t + 0.13, 0.2, 0.5, { bend: 60 });
  puff(A, g, t + 0.13, 0.08, 0.4, 700, { rise: 0.03 });
});
export const slither = now((A, t, where) => {
  const g = spot(A, where);
  puff(A, g, t, 1.5, 0.5, 240, { bend: 520, rise: 0.75, q: 1.6 });
  for (let i = 0; i < 7; i++) note(A, g, 150 + 50 * R(), t + 0.35 + i * 0.15 + 0.05 * R(), 0.07, 0.07, { bend: 260 });
  note(A, g, 46, t, 1.7, 0.3, { soft: 0.6, bend: 62 });
});
export const snatch = now((A, t, where) => {
  const g = spot(A, where);
  note(A, g, 74, t, 0.32, 0.6, { bend: 38 });
  puff(A, g, t, 0.16, 0.5, 700, { rise: 0.05, bend: 240 });
  puff(A, g, t + 0.95, 0.6, 0.55, 500, { bend: 1900, rise: 0.55, q: 0.9 });
});
export const land = now((A, t, where) => {
  puff(A, spot(A, where), t, 0.16, 0.22, 420, { rise: 0.15 });
  // the last tone of the lullaby, a little too low
  box(A, hall, pitch(-1), t + 0.7, 0.09, 4);
});
// a hoof on the glass
export const knock = now((A, t) => {
  const k = 0.95 + 0.1 * R();
  note(A, fx, 1850 * k, t, 0.05, 0.12, { bend: 1500 });
  note(A, fx, 520 * k, t, 0.09, 0.26, { bend: 380 });
  puff(A, fx, t, 0.03, 0.2, 2600, { rise: 0.02 });
});
export const murmur = now((A, t, seed) => {
  const q = dice(seed * 311 + 5);
  for (let i = 0; i < 4; i++)
    note(A, fx, 190 + 90 * q() + 30 * R(), t + i * 0.13 + 0.03 * R(), 0.1, 0.045, { type: 'triangle', bend: 170 + 80 * q(), soft: 0.02 });
});

// ---- the dream (dream.js). It is heard through a pillow: nothing in it may be loud enough to wake anybody
let pillow = null;
const deaf = (A) => (pillow ??= filter(A, 'lowpass', 1500, 0.4, hall));
const from = (A, p, v = 1) => {
  const g = A.createGain(),
    s = A.createStereoPanner();
  g.gain.value = v;
  s.pan.value = clamp(p, -0.8, 0.8);
  g.connect(s).connect(deaf(A));
  return g;
};
// a chord that cannot decide, sinking all the time
export const dreamHum = now((A, t, d = 36) => {
  [-24, -17, -12.15, -9, -4.9].forEach((h, i) =>
    note(A, deaf(A), pitch(h), t + 0.4 + i * 0.7, d, 0.11 / (1 + i * 0.3), { soft: 3.5, bend: pitch(h - 0.8), type: i ? 'sine' : 'triangle' }),
  );
});
// a tower tips: it creaks, hangs, and the bundles come down
export const tumble = now((A, t, p = 0, v = 1) => {
  const g = from(A, p, 0.55 + 0.35 * v);
  for (let i = 0; i < 6; i++) note(A, g, 170 - 9 * i + 20 * R(), t + 0.1 * i + 0.03 * R(), 0.06, 0.06, { type: 'triangle' });
  for (let i = 0; i < 9; i++) {
    const at = t + 0.95 + 0.085 * i + 0.05 * R();
    puff(A, g, at, 0.14, 0.24 * (1 - i / 14), 260 + 180 * R(), { rise: 0.06, q: 0.7 });
    note(A, g, 92 - 4 * i + 12 * R(), at, 0.1, 0.13, { bend: 52 });
  }
});
// paper in the air
export const rustle = now((A, t, p = 0, v = 1) => {
  const g = from(A, p, 0.5 * v);
  puff(A, g, t, 1.5, 0.22, 900, { bend: 420, rise: 0.25, q: 0.5 });
  for (let i = 0; i < 16; i++) puff(A, g, t + 0.07 * i + 0.08 * R(), 0.06 + 0.05 * R(), 0.2 * (1 - i / 20), 1100 + 1300 * R(), { rise: 0.4, q: 1.2 });
});
export const stamp = now((A, t, v = 1) => {
  const g = from(A, 0, 0.8 * v);
  note(A, g, 118, t, 0.2, 0.42, { bend: 50 });
  puff(A, g, t, 0.07, 0.3, 700, { rise: 0.05 });
});
// what a thing from home sounds like, through the wall (dreammist.js): small feet, a cup, a key in the door, a crayon
export const trace = now((A, t, what, p = 0) => {
  const g = from(A, p, 0.9);
  if (what === 'shoe')
    for (let i = 0; i < 9; i++) {
      const at = t + 0.17 * i + 0.02 * R();
      note(A, g, 128 + 14 * (i % 2), at, 0.09, 0.26 * (1 - i / 11), { bend: 70 });
      puff(A, g, at, 0.05, 0.12 * (1 - i / 11), 500, { rise: 0.1 });
    }
  else if (what === 'cup') for (const [d, f, v] of [[0, 1240, 0.12], [0.16, 1390, 0.08], [0.55, 1180, 0.06]]) box(A, g, f, t + d, v, 0.8);
  else if (what === 'key') {
    for (let i = 0; i < 6; i++) box(A, g, 1050 + 420 * R(), t + 0.07 * i + 0.03 * R(), 0.05, 0.4);
    note(A, g, 240, t + 0.75, 0.06, 0.26, { bend: 140 });
    puff(A, g, t + 0.75, 0.03, 0.3, 1200, { rise: 0.05 });
    note(A, g, 170, t + 0.98, 0.09, 0.26, { bend: 90 });
  } else for (let i = 0; i < 9; i++) puff(A, g, t + 0.13 * i, 0.12, 0.3, i % 2 ? 1150 : 850, { rise: 0.4, q: 1.4 });
});
// the round glow, when it is touched: a soft tone, and each time a little nearer to the lullaby
export const glow = now((A, t, i) => note(A, deaf(A), pitch([12, 7, 4, 0][i % 4]), t, 2.2, 0.12, { soft: 0.35 }));
// a small bell on a sheep, somewhere in the mist
export const jingle = now((A, t, v = 1) => {
  const g = from(A, 0.1, v);
  for (const [d, k] of [[0, 1], [0.21, 0.55], [0.5, 0.75], [0.7, 0.35]]) for (const [f, a] of [[1108, 0.13], [1662, 0.06], [2960, 0.02]]) note(A, g, f, t + d, 1.5, a * k, { soft: 0.003 });
});
// ---- the day (day.js): what is heard of it with half an ear
export const birds = now((A, t) => {
  for (const [d, f, n, p] of [
    [0, 2500, 4, -0.5],
    [0.9, 3100, 3, 0.45],
    [1.7, 2650, 5, -0.2],
    [2.9, 3300, 3, 0.6],
    [3.6, 2500, 4, -0.6],
  ]) {
    const s = A.createStereoPanner();
    s.pan.value = p;
    s.connect(hall);
    for (let i = 0; i < n; i++) note(A, s, f * (1 + 0.06 * (i % 2)), t + d + 0.13 * i, 0.08, 0.022, { bend: f * (i % 2 ? 0.86 : 1.2), soft: 0.02 });
  }
});
// wheels over the joints of the rails: near, and gone
export const train = now((A, t) => {
  for (let i = 0; i < 7; i++) {
    const v = Math.sin((Math.PI * (i + 0.7)) / 7.6),
      g = from(A, -0.7 + 0.2 * i, 0.75 * v);
    for (const d of [0, 0.13, 0.3, 0.43]) {
      note(A, g, 96, t + i * 0.62 + d, 0.09, 0.2, { bend: 62 });
      puff(A, g, t + i * 0.62 + d, 0.05, 0.12, 620, { rise: 0.1 });
    }
  }
  puff(A, from(A, 0, 0.6), t, 4.4, 0.14, 210, { rise: 0.5, q: 0.6 });
});
export const cup = () => trace('cup', 0.3);
export const typing = now((A, t) => {
  const g = from(A, -0.2, 0.7);
  for (let i = 0, d = 0; i < 26; i++) {
    d += 0.07 + 0.07 * R() + (i % 8 === 7 ? 0.22 : 0);
    puff(A, g, t + d, 0.03, 0.16 * (0.6 + 0.4 * R()), 1000 + 500 * R(), { rise: 0.05, q: 1.4 });
    note(A, g, 210 + 40 * R(), t + d, 0.03, 0.04);
  }
});
// the message
export const ding = now((A, t) => [7, 12].forEach((h, i) => box(A, hall, pitch(h), t + i * 0.13, 0.07, 1.3)));
// ---- the train of the fourth dream: two axles over a joint; it slows down; the window goes down, and there is the night
export const rail = now((A, t, v = 1) => {
  const g = from(A, -0.15, 0.7 * v);
  for (const [d, k] of [[0, 1], [0.13, 0.8], [0.42, 0.6], [0.55, 0.5]]) {
    note(A, g, 92, t + d, 0.1, 0.2 * k, { bend: 58 });
    puff(A, g, t + d, 0.05, 0.11 * k, 560, { rise: 0.1 });
  }
  puff(A, g, t, 1.5, 0.1, 190, { rise: 0.5, q: 0.5 });
});
export const brake = now((A, t) => {
  const g = from(A, 0.2, 0.5);
  note(A, g, 1180, t + 0.6, 3.4, 0.012, { soft: 1.2, bend: 940 });
  puff(A, g, t, 4.6, 0.12, 700, { bend: 240, rise: 0.4, q: 0.6 });
  puff(A, g, t + 4.9, 0.9, 0.2, 2200, { bend: 900, rise: 0.08, q: 0.5 });
});
export const sash = now((A, t) => {
  const g = from(A, 0, 0.7);
  puff(A, g, t, 0.7, 0.2, 480, { bend: 260, rise: 0.4 });
  note(A, g, 120, t + 0.74, 0.12, 0.25, { bend: 70 });
  puff(A, g, t + 0.6, 7, 0.07, 1400, { bend: 900, rise: 0.3, q: 0.4 });
  for (let i = 0; i < 16; i++) note(A, g, 4100 + 60 * (i % 2), t + 1.2 + 0.34 * i + (i % 4 > 1 ? 0.08 : 0), 0.05, 0.012, { soft: 0.01 });
});
// a phone, two rooms and forty years away
export const ringing = now((A, t) => {
  const g = from(A, 0.2, 0.32);
  for (let i = 0; i < 18; i++) note(A, g, (i % 2 ? 932 : 740) * (1 - i * 0.0012), t + i * 0.05, 0.09, 0.09, { soft: 0.004 });
});
export const tock = now((A, t, i) => {
  const g = from(A, 0.35, 0.5);
  note(A, g, i % 2 ? 610 : 480, t, 0.05, 0.09, { type: 'triangle' });
  puff(A, g, t, 0.02, 0.1, 1300, { rise: 0.1 });
});
// somebody sits down: leather, a spring, castors
export const seat = now((A, t) => {
  const g = from(A, 0, 0.8);
  puff(A, g, t, 0.5, 0.25, 420, { bend: 200, rise: 0.2, q: 0.6 });
  for (let i = 0; i < 7; i++) note(A, g, 330 - 18 * i + 14 * R(), t + 0.12 + 0.05 * i, 0.05, 0.05, { type: 'triangle' });
  for (let i = 0; i < 12; i++) note(A, g, 150 + 20 * R(), t + 0.45 + 0.055 * i, 0.04, 0.05 * (1 - i / 15));
  note(A, g, 96, t + 1.15, 0.18, 0.3, { bend: 58 });
});
// a mug that something has held with suckers
export const squelch = now((A, t) => {
  const g = from(A, -0.3, 0.8);
  for (let i = 0; i < 4; i++) note(A, g, 210 + 40 * i + 30 * R(), t + 0.09 * i, 0.07, 0.13, { bend: 520 + 60 * i });
  note(A, g, 880, t, 0.25, 0.04, { type: 'triangle' });
});
