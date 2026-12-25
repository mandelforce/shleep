// The way up the high mountain (baking only). It is cut into the rock: a wall behind it under an overhang, a chipped edge in front, hewn
// steps where it is steep. Where the rock falls away it runs on planks, on posts and braces that are let into the rock.
import { rnd, lerp, clamp, smooth, poly, N1, soften } from './wilds.js';
import { warm } from './night.js';
import { WALKED, wide, beside, POSTS, TERRACE, TIMBER } from './climbplan.js';
import { footGrass } from './props.js';
import { fringe } from './colony.js';

const TAU = Math.PI * 2,
  STEP = 6;
// the way in even steps: place, direction, the side toward the rock, its scale, and how much of it is timber there
const Q = (() => {
  const out = [];
  let left = 0,
    s = 0;
  for (let i = 1; i < WALKED.length; i++) {
    const [ax, ay] = WALKED[i - 1],
      [bx, by] = WALKED[i],
      l = Math.hypot(bx - ax, by - ay);
    let d = left;
    for (; d < l; d += STEP) {
      const u = d / l,
        [nx, ny] = beside(u < 0.5 ? i - 1 : i),
        y = lerp(ay, by, u);
      out.push({ x: lerp(ax, bx, u), y, nx, ny, h: wide(y), s: s + d, steep: Math.abs(nx) });
    }
    left = d - l;
    s += l;
  }
  return out.filter((q) => q.y < 640);
})();
for (const q of Q) q.wood = TIMBER.some(([a, b]) => q.y < a && q.y > b);
// how high the wall stands behind the way; low where a lamp stands on it, gone at the terrace and down in the grass
const wall = (q) => {
  const lamp = Math.min(...POSTS.map(([x, y]) => Math.hypot(x - q.x, y - q.y)));
  return (
    q.h *
    lerp(20, 24 + 40 * N1(q.s / 74 + 3) + 9 * N1(q.s / 15 + 60), smooth(40, 100, lamp)) *
    smooth(TERRACE.y + 30, TERRACE.y + 110, q.y) *
    (1 - smooth(520, 610, q.y))
  );
};
const drop = (q) => q.h * (30 + 46 * N1(q.s / 60 + 200) + 8 * N1(q.s / 13)) * (1 - smooth(560, 620, q.y));
const inner = (q, w = 13) => [q.x + q.nx * w * q.h, q.y + q.ny * w * q.h];
const outer = (q, w = 14) => [
  q.x - q.nx * (w + 3 * (N1(q.s / 11 + 90) - 0.5)) * q.h,
  q.y - q.ny * (w + 5 * (N1(q.s / 14 + 30) - 0.5)) * q.h,
];
// runs of the way that keep to one side of the rock
const runs = (keep) => {
  const out = [];
  let run = [];
  Q.forEach((q, i) => {
    const turned = i && q.nx * Q[i - 1].nx < 0 && q.steep > 0.5;
    if (!keep(q) || turned) {
      if (run.length > 2) out.push(run);
      run = [];
    }
    if (keep(q)) run.push(q);
  });
  if (run.length > 2) out.push(run);
  return out;
};
const stroke = (c, P, w, col, d = 0) => {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  P.forEach(([x, y], i) => (i ? c.lineTo(x, y + d) : c.moveTo(x, y + d)));
  c.stroke();
};
// a run in pieces of uneven length: the planes a chisel leaves
const planes = (run, R, fn) => {
  for (let i = 0; i < run.length - 1;) {
    const n = Math.min(run.length - 1 - i, 2 + Math.floor(R() * 6));
    fn(run.slice(i, i + n + 1));
    i += n;
  }
};
const DARK = ['#21418a', '#294d9b', '#1c397c', '#3159a8', '#254690'],
  LIGHT = ['#7ba3e4', '#5f8ad6', '#4e79c8', '#6d97dd', '#4269b8'];
const alpha = (hex, a) => `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',')},${a})`;

// ---- the rock that was cut
function cut(c) {
  const R = rnd(5150),
    all = runs(() => true);
  // in front: the edge, and below it the face of the rock, which passes into the mountain
  for (const run of runs((q) => !q.wood))
    planes(run, R, (L) => {
      const col = LIGHT[Math.floor(R() * LIGHT.length)],
        m = L[L.length >> 1],
        [, y] = outer(m),
        d = drop(m),
        lean = (R() - 0.5) * 16,
        g = c.createLinearGradient(0, y, 0, y + d);
      g.addColorStop(0, alpha(col, 0.95));
      g.addColorStop(0.4, alpha(col, 0.6));
      g.addColorStop(1, alpha(col, 0));
      c.fillStyle = g;
      poly(c, [
        ...L.map((q) => outer(q, 8)),
        ...L.map((q) => {
          const [a, b] = outer(q);
          return [a + lean, b + d * 1.05];
        }).reverse(),
      ]);
      c.fill();
    });
  // behind: the wall
  for (const run of all) {
    planes(run, R, (L) => {
      const lean = (R() - 0.5) * 10,
        rise = 0.86 + R() * 0.28;
      c.fillStyle = c.strokeStyle = DARK[Math.floor(R() * DARK.length)];
      c.lineWidth = 0.8;
      poly(c, [
        ...L.map((q) => inner(q, 6)),
        ...L.map((q, i) => {
          const [a, b] = inner(q);
          return [a + (i === 0 || i === L.length - 1 ? 0 : lean * 0.3), b - wall(q) * (i === 0 || i === L.length - 1 ? 1 : rise)];
        }).reverse(),
      ]);
      c.fill();
      c.stroke();
    });
    const top = (f) => run.map((q) => [inner(q)[0], inner(q)[1] - wall(q) * f]);
    // deep shade under the overhang, light coming back up from the pale way
    for (const [f, w, a] of [
      [0.86, 15, 0.2],
      [0.92, 8, 0.3],
    ])
      stroke(c, top(f), w, `rgba(10,24,76,${a})`);
    stroke(
      c,
      run.map((q) => inner(q, 15)),
      7,
      'rgba(120,156,222,.22)',
      -3,
    );
  }
}
// the bright edge of the rock over the wall and in front of the way; broken here and there
function edges(c) {
  for (const run of runs(() => true))
    for (let i = 1; i < run.length; i++) {
      const a = run[i - 1],
        b = run[i],
        k = N1(b.s / 23 + 11);
      if (wall(b) > 8 && k > 0.24)
        stroke(
          c,
          [a, b].map((q) => [inner(q)[0], inner(q)[1] - wall(q)]),
          (1.2 + 2.6 * k) * b.h,
          `rgba(178,206,250,${0.25 + 0.6 * k})`,
        );
      if (b.wood || a.wood) continue;
      const e = N1(b.s / 19 + 40);
      stroke(c, [outer(a), outer(b)], (2.4 + 2.4 * e) * b.h, `rgba(${e > 0.4 ? '214,228,253' : '140,170,226'},${0.5 + 0.45 * e})`, 1.5);
      // a crack running down from the edge
      if (i % 9 === 4 && e < 0.62) {
        const [x, y] = outer(b),
          d = drop(b) * 0.6;
        stroke(
          c,
          [
            [x, y + 3],
            [x + 3, y + d * 0.4],
            [x - 2, y + d * 0.65],
            [x + 1, y + d],
          ],
          1.4 * b.h,
          'rgba(24,48,112,.6)',
        );
      }
    }
}
// ---- the trodden ground and the steps
function ground(c) {
  const R = rnd(909);
  for (const run of runs((q) => !q.wood)) {
    c.fillStyle = c.strokeStyle = '#b4c5e7';
    c.lineWidth = 3;
    c.lineJoin = 'round';
    poly(c, [...run.map((q) => inner(q, 12)), ...run.map((q) => outer(q, 12)).reverse()]);
    c.fill();
    c.stroke();
    stroke(
      c,
      run.map((q) => inner(q, 11)),
      5,
      'rgba(70,96,164,.5)',
    ); // where the wall meets it
    stroke(
      c,
      run.map((q) => outer(q, 6)),
      7,
      'rgba(222,233,254,.5)',
    );
  }
  for (const q of Q) {
    if (q.wood || q.steep > 0.5) continue;
    for (let k = 0; k < 2; k++) {
      const [x, y] = inner(q, (R() - 0.5) * 20);
      c.fillStyle = R() < 0.5 ? 'rgba(112,136,188,.6)' : 'rgba(240,246,255,.8)';
      c.beginPath();
      c.ellipse(x + (R() - 0.5) * 8, y, (2 + R() * 4) * q.h, (1.2 + R() * 1.5) * q.h, 0, 0, TAU);
      c.fill();
    }
  }
  // steps: each a block of its own, its front in shade, its tread worn pale. The upper ones first, the lower ones stand before them
  let last = 1e9;
  const steps = [];
  for (const q of Q) {
    const high = 10.5 * q.h;
    if (q.wood || q.steep < 0.42 || last - q.y < high) continue;
    last = q.y;
    steps.push(q);
  }
  for (const q of steps.reverse()) {
    const h = q.h,
      high = 10.5 * h,
      // across the way as seen on a level line
      half = Math.min(27, 14.5 / Math.max(0.5, q.steep)) * h,
      x = q.x + (R() - 0.5) * 3,
      a = x - half - R() * 2.5,
      b = x + half + R() * 2.5,
      t = R();
    c.fillStyle = t < 0.5 ? '#5470b0' : '#6480bd';
    poly(c, [
      [a, q.y],
      [b, q.y],
      [b - 0.6, q.y + high * 0.9],
      [a + 0.6, q.y + high * 0.9],
    ]);
    c.fill();
    c.fillStyle = 'rgba(28,50,116,.6)';
    c.fillRect(a, q.y + high * 0.62, b - a, high * 0.32);
    c.fillStyle = t < 0.3 ? '#cad8f3' : t < 0.7 ? '#dbe6fb' : '#bccdee';
    poly(c, [
      [a + 2, q.y - high * 0.34],
      [b - 2, q.y - high * 0.3],
      [b + 0.8, q.y + high * 0.16],
      [lerp(a, b, 0.4 + 0.3 * R()), q.y + high * 0.25],
      [a - 0.8, q.y + high * 0.14],
    ]);
    c.fill();
  }
}
// ---- the timber
const beam = (c, w, a, b, col = '#6d5250') => {
  stroke(c, [a, b], w + 1.8, '#2b2443');
  stroke(c, [a, b], w, col);
  stroke(
    c,
    [a, b].map(([x, y]) => [x - w * 0.22, y]),
    w * 0.28,
    'rgba(236,200,164,.5)',
  );
};
function scaffold(c) {
  for (const run of runs((q) => q.wood)) {
    const R = rnd(Math.round(run[0].x)),
      h = run[0].h,
      n = Math.max(2, Math.round((run.length * STEP) / (46 * h))),
      at = (u) => run[clamp(Math.round(u * (run.length - 1)), 0, run.length - 1)];
    // the hollow under it
    c.save();
    c.filter = `blur(${9 * c.getTransform().a}px)`;
    c.fillStyle = 'rgba(12,28,82,.62)';
    poly(c, [
      ...run.map((q) => [q.x, q.y]),
      ...run.map((q, i) => [q.x, q.y + (30 + 42 * Math.sin((Math.PI * i) / run.length)) * h]).reverse(),
    ]);
    c.fill();
    c.restore();
    // posts down to the rock, braces between them
    const feet = [];
    for (let i = 0; i <= n; i++) {
      const q = at(i / n),
        [x, y] = outer(q, 9),
        long = (46 + 26 * Math.sin((Math.PI * i) / n) + R() * 10) * h;
      feet.push([x, y, x + (R() - 0.5) * 5, y + long]);
    }
    for (let i = 0; i < n; i++) {
      const [x0, y0, u0, v0] = feet[i],
        [x1, y1, u1, v1] = feet[i + 1];
      if (i % 2) beam(c, 3.6 * h, [x0, y0 + 10 * h], [u1, v1 - 10 * h], '#574351');
      else beam(c, 3.6 * h, [u0, v0 - 10 * h], [x1, y1 + 10 * h], '#574351');
    }
    for (const [x, y, u, v] of feet) {
      // a socket in the rock
      c.fillStyle = 'rgba(12,26,76,.75)';
      c.beginPath();
      c.ellipse(u, v + 1, 9 * h, 4.4 * h, 0, 0, TAU);
      c.fill();
      beam(c, 6 * h, [x, y], [u, v]);
      stroke(
        c,
        [
          [u - 8 * h, v + 3 * h],
          [u, v + 5 * h],
          [u + 8 * h, v + 3 * h],
        ],
        2.6 * h,
        '#8fb0ea',
      );
    }
    // the long beam under the planks
    const rim = run.map((q) => outer(q, 11));
    stroke(c, rim, 9 * h, '#2b2443', 7 * h);
    stroke(c, rim, 6 * h, '#6d5250', 6.4 * h);
    // the planks, each a little askew
    for (let i = 0; i < run.length; i += 1.45) {
      const q = run[Math.floor(i)],
        f = (i % 1) * STEP,
        tx = -q.ny * Math.sign(-q.ny || 1),
        x = q.x + f * (run[run.length - 1].x > run[0].x ? 1 : -1) * Math.abs(tx),
        y = q.y - f * q.steep,
        w = 7.4,
        a = 13.5 + R() * 2.5,
        b = 14 + R() * 3.5,
        sk = (R() - 0.5) * 2.4;
      c.fillStyle = '#33294a';
      poly(c, [
        [x - w / 2 + sk, y - a * h],
        [x + w / 2 + sk, y - a * h],
        [x + w / 2 - sk, y + (b + 4) * h],
        [x - w / 2 - sk, y + (b + 4) * h],
      ]);
      c.fill();
      c.fillStyle = ['#a5836a', '#8b6b58', '#b8957a', '#97765f'][Math.floor(R() * 4)];
      poly(c, [
        [x - w / 2 + 0.6 + sk, y - a * h],
        [x + w / 2 - 0.6 + sk, y - a * h],
        [x + w / 2 - 0.6 - sk, y + b * h],
        [x - w / 2 + 0.6 - sk, y + b * h],
      ]);
      c.fill();
      c.fillStyle = 'rgba(255,228,190,.35)';
      c.fillRect(x - w / 2 + 1 - sk, y + (b - 2.4) * h, w - 2, 2 * h);
      c.fillStyle = 'rgba(40,30,66,.35)';
      c.fillRect(x - w / 2 + 0.6 + sk, y - a * h, w - 1.2, 6 * h);
    }
    // a rope to hold on to, from ring to ring along the wall
    const ring = [];
    for (let i = 0; i <= n; i++) {
      const q = at(i / n),
        [x, y] = inner(q, 13);
      ring.push([x, y - 20 * h]);
    }
    for (let i = 0; i < n; i++) {
      const [a, b] = [ring[i], ring[i + 1]],
        L = Array.from({ length: 9 }, (_, k) => [lerp(a[0], b[0], k / 8), lerp(a[1], b[1], k / 8) + 7 * h * Math.sin((Math.PI * k) / 8)]);
      stroke(c, L, 2.6 * h, '#2b2443', 1);
      stroke(c, L, 1.8 * h, '#caa888');
    }
    for (const [x, y] of ring) {
      c.strokeStyle = '#12183c';
      c.lineWidth = 1.8 * h;
      c.beginPath();
      c.arc(x, y, 3 * h, 0, TAU);
      c.stroke();
    }
  }
}
// ---- what grows on it: on the edge in front, and on the rock over the wall; thick in some places, nothing in others
function turf(c) {
  runs((q) => !q.wood).forEach((run, k) => {
    const lush = (o, a) => (i) => smooth(a, a + 0.34, N1(run[i].s / 85 + o)) * (1 - 0.8 * smooth(0.55, 0.8, run[i].steep));
    const over = run.filter((q) => wall(q) > 12);
    fringe(
      c,
      over.map((q) => [inner(q)[0], inner(q)[1] - wall(q) + 1]),
      (i) => smooth(0.5, 0.84, N1(over[i].s / 60 + 400)),
      k + 70,
      { size: 5, hang: 0.3, high: 12 },
    );
    fringe(
      c,
      run.map((q) => outer(q, 14)),
      lush(300, 0.46),
      k + 20,
      { size: 6.4, hang: 0.55 },
    );
    // moss in the corner between the wall and the way
    fringe(
      c,
      run.map((q) => inner(q, 13)),
      (i) => 0.6 * lush(520, 0.55)(i),
      k + 40,
      { size: 3.6, hang: 0, high: 9 },
    );
  });
}
export const isTimber = (y) => TIMBER.some(([a, b]) => y < a + 14 && y > b - 14);
// plants(c) paints what else grows by the way; it all lies under the steps, so that these stay clear
export function ledge(c, plants) {
  const onRock = (fn) => {
    c.save();
    c.globalCompositeOperation = 'source-atop';
    fn();
    c.restore();
  };
  onRock(() =>
    warm(() => {
      soften(c, cut, { blur: 3.5, melt: 0.5, size: 40, ink: 0.16 });
      edges(c);
    }),
  );
  onRock(() => {
    turf(c);
    plants(c);
  });
  warm(() => {
    ground(c);
    scaffold(c);
  });
  // a little grass over the edge
  runs((q) => !q.wood && q.steep < 0.7).forEach((run, k) => {
    const R = rnd(k + 90);
    for (const q of run) if (N1(q.s / 85 + 300) > 0.6 && R() < 0.4) footGrass(c, ...outer(q, 16), 10, 9, 2, R);
  });
}
// struts of timber that carry the terrace at the top
export function struts(c) {
  const { x, y, rx } = TERRACE;
  warm(() => {
    for (const [a, b, d] of [
      [-0.62, -0.3, 74],
      [-0.12, 0.06, 82],
      [0.4, 0.36, 70],
    ]) {
      c.fillStyle = 'rgba(12,26,76,.7)';
      c.beginPath();
      c.ellipse(x + b * rx, y + d, 9, 5, 0, 0, TAU);
      c.fill();
      beam(c, 5.4, [x + a * rx, y + 16], [x + b * rx, y + d]);
    }
    beam(c, 5, [x - 0.8 * rx, y + 27], [x + 0.62 * rx, y + 27], '#7d6058');
  });
}
