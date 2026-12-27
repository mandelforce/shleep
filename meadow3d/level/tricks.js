// What a sheep does when it is counted (flock.js). It always says baa and wiggles; often it shows a trick as well, and which one depends on
// where it is just then:
//   on its way to the fence   something big, begun at the take-off. Counted well ahead: a double somersault, a flight. Far ahead: maybe a roll at once
//   right at the take-off     the perfect moment: always a flight with a cape
//   on its way up             a somersault, forward or backward
//   at the top                a flight, a run on nothing, a twirl
//   on its way down           all fours out, and flat on the belly
//   after it has landed       a roll, a pirouette, little bounces, a moonwalk
// Now and then one runs along looking back to where it came from. Such a sheep nearly always shows something, counted or not.
// Whoever wears the red scarf is Super Sheep: it nearly always flies. A flight takes the colour of the scarf for its cape.
// The next one in line may try the same trick, and gets it slightly wrong. One with stars behind it (glitter.js) always shows something.
// The sleepier the player, the calmer the sheep; when they lose heart (story.js) nobody is in the mood.
import * as THREE from 'three';
import { CALM } from './bounds.js';
import { CLOTHS } from './hats.js';
import { clamp, smooth } from './util.js';
import { cloth, hymn, land } from './sound.js';

const TAU = Math.PI * 2;
const ease = (u) => u * u * (3 - 2 * u),
  env = (u, a = 0.18, b = 0.82) => smooth(0, a, u) * smooth(1, b, u);
// [turn, to the side, up] for each leg: front left, front right, hind left, hind right, in the sheep's own units (sheep2d.js)
const FLY = [
    [-1.25, -70, 4],
    [1.72, 158, 96],
    [-1.5, -78, 62],
    [-1.38, -236, 8],
  ],
  SPREAD = [
    [-1.0, -70, 10],
    [1.0, 70, 10],
    [-1.75, -82, 96],
    [1.75, 82, 96],
  ];
const legs = (L, k) => L.map((l) => l.map((v) => v * k));

// In the air u runs from the beginning of the trick to the landing, on the ground (len, seconds) to its end.
// o = what it changes: rot (turns it), up, dx, spin (round its own axis), legs, face, step, air, wide, cape, squash
const TRICKS = {
  flip: (u, o) => (o.rot = -TAU * ease(Math.min(1, u * 1.08))),
  backflip: (u, o) => (o.rot = TAU * ease(Math.min(1, u * 1.08))),
  double(u, o) {
    o.rot = -2 * TAU * ease(Math.min(1, u * 1.05));
    o.up = 26 * Math.sin(Math.PI * u);
  },
  twirl(u, o) {
    o.spin = TAU * ease(u);
    o.up = 14 * Math.sin(Math.PI * u);
  },
  superSheep(u, o, k) {
    const e = env(u, 0.14, 0.84);
    o.rot = e * (0.1 - 0.3 * Math.cos(Math.PI * k) + 0.03 * Math.sin(u * 22)); // level, whatever the jump does
    o.up = 34 * e;
    o.legs = legs(FLY, e);
    o.air = 0;
    o.face = 1;
    o.cape = e;
  },
  // it runs on, and there is nothing under it. It should not have looked down
  coyote(u, o, k, k0, top) {
    const high = Math.sin(Math.PI * Math.max(0.5, k0)),
      natural = Math.sin(Math.PI * k),
      fall = clamp((k - 0.83) / 0.17);
    if (k > 0.5) o.up = top * (high * (1 - fall * fall) - natural);
    o.rot = k > 0.5 ? -0.3 * Math.cos(Math.PI * k) * (1 - fall) : 0;
    o.air = 0;
    o.step = k < 0.7 ? 30 : 0;
    o.face = k > 0.66 ? 0 : 1;
    o.wide = k > 0.68;
    if (fall > 0) o.legs = legs(SPREAD, smooth(0, 0.5, fall));
  },
  star(u, o) {
    const e = smooth(0, 0.3, u);
    o.legs = legs(SPREAD, e);
    o.air = 0;
    o.rot = 0.12 * Math.sin(u * 19) * e;
    o.face = 0;
    o.wide = true;
  },
  roll(u, o) {
    const e = env(u, 0.12, 0.88);
    o.rot = -TAU * (0.35 * u + 0.65 * ease(u));
    o.up = -16 * e; // it rolls on its wool
    o.legs = legs(
      [
        [0, 0, 40],
        [0, 0, 40],
        [0, 0, 34],
        [0, 0, 34],
      ],
      e,
    );
    o.step = 0;
  },
  pirouette(u, o) {
    o.spin = TAU * ease(u);
    o.up = 22 * Math.sin(Math.PI * u);
    o.step = 0;
  },
  bounce(u, o) {
    const w = (u * 3) % 1;
    o.up = 4 * w * (1 - w) * (58 - 14 * Math.floor(u * 3));
    o.squash = 0.12 * Math.cos(w * TAU) * -1;
    o.rot = 0.1 * Math.sin(u * 3 * Math.PI);
    o.air = 0.7;
    o.face = 0;
  },
  // backward, with an easy step, and then it has to hurry
  moonwalk(u, o) {
    o.dx = -250 * Math.sin(Math.PI * u) ** 2;
    o.face = u < 0.62 ? -1 : 1;
    o.rot = 0.09 * env(u, 0.2, 0.6);
    o.step = u < 0.55 ? -8 : 22;
  },
};
const LEN = { roll: 0.95, pirouette: 0.85, bounce: 1.25, moonwalk: 1.5 };

const pick = (j, names) => {
  const l = names.filter((n) => n !== j.last);
  return (j.last = l[Math.floor(Math.random() * l.length)]);
};
export const isSuper = (l) => l.wears?.scarf?.userData.id === 'scarf:red';
let seen = null; // the trick the next in line has just watched
const begin = (j, name, clumsy = false) => {
  j.trick = { name, k0: LEN[name] ? 0 : Math.max(0, j.k), t: 0, clumsy };
  if (j.told && !LEN[name] && !clumsy) seen = { name, by: j };
  if (name === 'superSheep') {
    cloth();
    hymn([j.m.position.x, -j.m.position.y], j.s.seed, j.s.size, clumsy ? 2.4 : 0);
  }
};
const landed = (j, s) => begin(j, pick(j, s > 0.6 ? ['roll', 'pirouette'] : ['roll', 'pirouette', 'bounce', 'moonwalk']));

// a new sheep sets out: where does it look? Mostly ahead, sometimes to us, rarely back
export function setOut(j) {
  const r = j.q.R(); // its own dice, so that tools/check.mjs sees the same picture every time
  j.way = r < 0.07 && j.way !== -1 ? -1 : r < 0.36 ? 0 : 1;
  j.trick = j.plan = j.copy = null;
  if (seen && seen.by !== j) {
    if (Math.random() < 0.55) j.copy = seen.name;
    seen = null;
  }
  j.encore = false;
  j.shake = 9;
}
// it is counted now. mood: s = how near sleep is, gloom = how sad they are
export function counted(j, { s, gloom }) {
  j.shake = 0;
  if (gloom > 0 || CALM) return;
  const k = j.k,
    perfect = !j.walking && Math.abs(k) < 0.07;
  const hero = isSuper(j);
  if (!perfect && Math.random() > (hero || j.glitter ? 1 : j.way < 0 ? 0.96 : 0.66 - 0.24 * s)) return;
  if (j.trick)
    j.encore = true; // it is busy: one more after the landing
  else if (j.walking) landed(j, s);
  else if (perfect) {
    j.last = 'superSheep';
    if (k > 0) begin(j, 'superSheep');
    else j.plan = 'superSheep';
  } else if (hero && k < 0.6 && Math.random() < 0.85) {
    if (k < 0) j.plan = 'superSheep';
    else begin(j, 'superSheep');
  } else if (k < 0) {
    if (k < -0.75 && Math.random() < 0.4) begin(j, pick(j, ['roll', 'pirouette']));
    else j.plan = pick(j, k < -0.3 && s < 0.7 ? ['double', 'superSheep', 'coyote'] : ['flip', 'backflip', 'twirl', 'superSheep']);
  } else if (k < 0.36) begin(j, pick(j, ['flip', 'backflip', 'flip', 'twirl']));
  else if (k < 0.6) begin(j, pick(j, ['superSheep', 'coyote', 'twirl', 'flip']));
  else if (k < 0.86) begin(j, 'star');
  else if (k < 1) j.encore = true;
  else landed(j, s);
}
// every picture: what is different about it just now, or null. k: 0 take-off .. 1 landing
export function perform(j, dt, k, air, top, mood) {
  const was = j.k;
  j.k = k;
  j.shake += dt;
  if (was < 0 && k >= 0 && !j.walking && !j.trick) {
    // the one that looks back does something in any case
    if (!j.plan && j.way < 0 && !CALM && !mood.gloom && Math.random() < 0.85)
      j.plan = pick(j, ['backflip', 'twirl', 'coyote', 'superSheep']);
    if (!j.plan && !CALM && !mood.gloom) {
      if (j.glitter) j.plan = pick(j, ['double', 'twirl', 'flip']);
      else if (isSuper(j) && Math.random() < 0.3) j.plan = 'superSheep';
    }
    if (j.plan) begin(j, j.plan);
    else if (j.copy && !CALM && !mood.gloom) begin(j, j.copy, true);
    j.plan = j.copy = null;
  }
  const o = { rot: 0, up: 0, dx: 0, squash: 0, spin: null, legs: null, face: null, step: null, air: null, wide: false, cape: 0 },
    T = j.trick;
  if (T) {
    T.t += dt;
    const len = LEN[T.name];
    let u = len ? T.t / len : (k - T.k0) / (1 - T.k0);
    if (u >= 1 || (!len && !air)) {
      j.trick = null;
      if (T.name === 'star' || T.name === 'coyote' || T.clumsy) {
        j.flat = 0;
        land([j.m.position.x, -j.m.position.y]);
      }
    } else {
      // the copy: it hesitates, has to hurry, paddles with all fours, and comes down flat
      if (T.clumsy && T.name !== 'coyote') u = clamp((u - 0.16) / 0.84);
      TRICKS[T.name](u, o, k, T.k0, top);
      if (T.clumsy) {
        const e = env(u, 0.1, 0.95);
        o.rot += 0.3 * Math.sin(u * 27) * e;
        o.up -= 26 * e;
        o.legs = legs(SPREAD, (0.55 + 0.45 * Math.sin(u * 38)) * e);
        o.air = 0;
        o.cape = 0; // it has none
        o.wide = u > 0.12;
      }
    }
  }
  if (j.encore && !j.trick && k >= 1 && !(j.flat < 0.5)) {
    j.encore = false;
    landed(j, mood.s);
  }
  // flat on the belly, and up again
  if (j.flat != null && (j.flat += dt) < 1) {
    o.squash -= 0.5 * Math.cos(j.flat * 13) * Math.exp(-j.flat * 5.5);
    if (j.flat < 0.3) o.wide = true;
  }
  // counted: a wiggle
  if (j.shake < 1.3) {
    const e = Math.exp(-j.shake * 3.4) * (CALM ? 0.3 : 1);
    if (!j.trick) o.rot += 0.2 * Math.sin(j.shake * 24) * e;
    o.squash += 0.11 * Math.sin(j.shake * 19) * e;
    if (o.face == null && j.shake < 0.75) o.face = 0; // was that you?
  }
  return o;
}

// the cape: two bands of cloth behind the wool, seen only during the flight
const red = (r, g, b) =>
  new THREE.MeshBasicMaterial({
    color: new THREE.Color(r, g, b),
    side: THREE.DoubleSide,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
const N = 9;
export function cape(j, k, t) {
  const root = j.q.m.root;
  if (!k) {
    if (j.cape) j.cape.visible = false;
    return;
  }
  if (!j.cape) {
    j.cape = new THREE.Group();
    [red(0.35, 0.1, 0.16), red(0.86, 0.24, 0.2)].forEach((m, i) => {
      const g = new THREE.BufferGeometry(),
        idx = [];
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3).setUsage(THREE.DynamicDrawUsage));
      for (let a = 0; a < (N - 1) * 2; a += 2) idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
      g.setIndex(idx);
      const q = new THREE.Mesh(g, m);
      q.renderOrder = i - 2;
      q.frustumCulled = false;
      j.cape.add(q);
    });
  }
  if (j.cape.parent !== root) root.add(j.cape);
  // it is the scarf, if it wears one
  const c = CLOTHS[j.wears?.scarf?.userData.id.split(':')[1]] || CLOTHS.red;
  j.cape.children.forEach((m, i) => m.material.color.set(c[i ? 1 : 4]).convertLinearToSRGB());
  j.cape.visible = true;
  j.cape.children.forEach((m, i) => {
    const P = m.geometry.attributes.position,
      grow = i ? 0 : 7;
    for (let c = 0; c < N; c++) {
      const u = c / (N - 1),
        wave = 17 * u * Math.sin(t * 15 - u * 5),
        x = -30 - (330 * u + (c === N - 1 ? grow : 0)) * k;
      P.setXYZ(c * 2, x, 318 - 26 * u + wave + grow, 0);
      P.setXYZ(c * 2 + 1, x + 12 * u, 250 - 108 * u + wave - grow, 0);
    }
    P.needsUpdate = true;
  });
}
