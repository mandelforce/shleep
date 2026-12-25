// The way up the high mountain (baking only). It is cut into the rock: a wall behind it under an overhang, a chipped edge in front, hewn
// steps where it is steep. Where the rock falls away it runs on planks, on posts and braces that are let into the rock.
import { rnd, lerp, clamp, smooth, poly, N1, soften, softly } from './wilds.js';
import { warm } from './night.js';
import { ROUTE, STAIRS, TURNS, wide, POSTS, TERRACE } from './climbplan.js';
import { footGrass } from './props.js';
import { fringe } from './colony.js';

const TAU = Math.PI * 2,
  STEP = 6,
  LEGS = ROUTE[ROUTE.length - 1].leg + 1;
// the way in even steps: place, the side toward the rock (up, and a little on in the direction of the climb), its scale, its piece
const Q = ROUTE.filter((p) => p.y < 640).map((p) => ({
  ...p,
  nx: 0.36 * p.dir,
  ny: -0.82,
  h: wide(p.y),
  bend: Math.min(...TURNS.map((t) => Math.abs(t.s - p.s))) < 40 * wide(p.y), // on the ground of a bend
}));
const is = (kinds) => (q) => kinds.includes(q.kind);
// how much room there is over each place until the leg above
for (const q of Q) {
  const over = Q.filter((w) => w.leg === q.leg + 1 && Math.abs(w.x - q.x) < STEP);
  q.room = over.length ? q.y - Math.max(...over.map((w) => w.y)) : 1e3;
}
// how high the wall stands behind the way; low where a lamp stands on it, gone at the terrace and down in the grass
const wall = (q) => {
  const lamp = Math.min(...POSTS.map(([x, y]) => Math.hypot(x - q.x, y - q.y)));
  return Math.min(
    clamp(q.room - 58, 0, 1e3),
    q.h *
      lerp(20, 24 + 40 * N1(q.s / 74 + 3) + 9 * N1(q.s / 15 + 60), smooth(40, 100, lamp)) *
      smooth(TERRACE.y + 20, TERRACE.y + 90, q.y) *
      (1 - smooth(520, 610, q.y)),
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
    const turned = i && q.leg !== Q[i - 1].leg;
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

const onStone = (q) => 'FS'.includes(q.kind) && !q.bend;
// the rock left standing in front of the way: its upper edge, uneven. On stairs it hides the ends of the steps, more here, less there
const kerb = (q) => {
  const n = N1(q.s / 31 + 70),
    m = N1(q.s / 9 + 15),
    up = q.kind === 'S' ? 2 + 7 * n + 2.5 * m : -1.5 + 3.5 * n + 2 * m;
  return [q.x - q.nx * 13 * q.h, q.y + (10.7 - up) * q.h];
};
// ---- the rock that was cut
function cut(c) {
  const R = rnd(5150),
    all = runs(() => true);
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
      if (!onStone(a) || !onStone(b)) continue;
      const e = N1(b.s / 19 + 40);
      if (e > 0.3)
        stroke(c, [kerb(a), kerb(b)], (1 + 2.6 * e) * b.h, `rgba(${e > 0.5 ? '206,222,252' : '150,180,234'},${0.3 + 0.6 * e})`, 1);
      // now and then a crack running down from the edge, no two alike
      const R = rnd(Math.round(b.s));
      if (i % 5 === 2 && R() < 0.3) {
        const [x, y] = kerb(b),
          d = drop(b) * (0.35 + 0.6 * R()),
          m = 3 + Math.floor(R() * 3),
          L = [[x, y + 3]];
        for (let k = 1; k <= m; k++) L.push([L[k - 1][0] + (R() - 0.5) * 9, y + 3 + (d * k) / m]);
        for (let k = 1; k <= m; k++) stroke(c, [L[k - 1], L[k]], (1.9 - (1.3 * k) / m) * b.h, 'rgba(24,48,112,.55)');
      }
    }
}
// ---- the trodden ground and the steps
function walk(c, leg) {
  const R = rnd(909 + leg);
  for (const run of runs((q) => q.kind === 'F' && q.leg === leg)) {
    c.fillStyle = c.strokeStyle = '#a3b6de';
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
  }
  // flat stones where it is not steep: rough slabs as they came out of the rock, sand and a little moss between them
  for (const run of runs((q) => q.kind === 'F' && q.leg === leg)) {
    let i = 0,
      skew = 0;
    while (i < run.length - 1) {
      const k = Math.min(run.length - 1 - i, 2 + Math.floor(Math.pow(R(), 1.4) * 5)),
        next = i + k >= run.length - 1 ? 0 : (R() - 0.5) * 11,
        on = (m, w, d) => [m.x + m.nx * w * m.h + d * Math.abs(m.ny) * Math.sign(run[run.length - 1].x - run[0].x), m.y + m.ny * w * m.h],
        [m0, m1] = [run[i], run[i + k]],
        split = (R() - 0.5) * 14,
        rows =
          R() < 0.42
            ? [
                [11, split + 1],
                [split - 1, -13],
              ]
            : [[11 - R() * 2, -13 + R() * 2]];
      for (const [a, b] of rows) {
        // the joints run askew across the way
        const s0 = (w) => skew * (w / 12),
          s1 = (w) => next * (w / 12),
          P = [
            on(m0, a, s0(a)),
            on(run[i + (k >> 1)], a + (R() - 0.3) * 2.4, 0),
            on(m1, a - R() * 2.5, s1(a)),
            on(m1, b + R() * 2.5, s1(b)),
            on(run[i + (k >> 1)], b - (R() - 0.3) * 2.4, 0),
            on(m0, b + R() * 2, s0(b)),
          ],
          mx = P.reduce((t, v) => t + v[0], 0) / 6,
          my = P.reduce((t, v) => t + v[1], 0) / 6,
          slab = P.map(([x, y]) => [
            mx + (x - mx) * (1 - 3.2 / (8 + Math.abs(x - mx))),
            my + (y - my) * (1 - 2.6 / (7 + Math.abs(y - my))),
          ]),
          tone = R();
        c.lineJoin = 'round';
        c.lineWidth = 3;
        for (const [col, d] of [
          ['#8198cc', 1.7],
          [tone < 0.4 ? '#c6d4f0' : tone < 0.8 ? '#cedbf5' : '#bccceb', 0],
        ]) {
          c.fillStyle = c.strokeStyle = col;
          poly(
            c,
            slab.map(([x, y]) => [x, y + d]),
          );
          c.fill();
          c.stroke();
        }
        // worn pale where most feet go
        c.fillStyle = 'rgba(238,244,255,.4)';
        c.beginPath();
        c.ellipse(mx - 1, my - 1, Math.min(9, k * 2.2), 2.6 * m0.h, Math.atan2(m1.y - m0.y, m1.x - m0.x), 0, TAU);
        c.fill();
      }
      i += k;
      skew = next;
    }
  }
}
// a flight of steps hewn out of the rock. They lie in a trench: the wall behind them throws its shade on them, and in front the rock
// was left standing (front, below). at: the edge of every step (climbplan.js)
const STONE = ['#9cbaeb', '#90b0e6', '#a6c2ef', '#8aabe2'];
function stairs(c, { at, dir, h }) {
  const R = rnd(Math.round(at[0].x * 3 + at[0].y)),
    n = at.length - 1,
    F = [-4.9 * dir * h, 12.5 * h], // from the line one walks on to the front of the way, and to the back
    B = [5.4 * dir * h, -12.6 * h];
  // the trench
  c.fillStyle = '#27468f';
  poly(c, [...at.map(({ x, y }) => [x + B[0], y + B[1] - 5 * h]), ...at.map(({ x, y }) => [x + F[0], y + F[1] + 5 * h]).reverse()]);
  c.fill();
  // from the top down, so that the lower steps stand before the upper ones
  for (let i = n - 1; i >= 0; i--) {
    const a = at[i].x,
      b = at[i + 1].x,
      w = b - a,
      y = at[i + 1].y,
      low = at[i].y,
      j = () => (R() - 0.5) * 2.2 * h,
      col = STONE[Math.floor(R() * STONE.length)],
      nose = 1.6 * dir * h, // the edge of the step is worn round and stands out a little
      f0 = [a + F[0] + j() * 0.6, y + F[1] + j() * 0.3],
      b0 = [a + B[0] + j() * 0.6, y + B[1]],
      mid = [(f0[0] + b0[0]) / 2 - nose + j() * 0.6, (f0[1] + b0[1]) / 2 + 1.2 * h],
      tread = () => {
        c.beginPath();
        c.moveTo(...f0);
        c.quadraticCurveTo(...mid, ...b0);
        c.lineTo(b + B[0] + 2 * dir, y + B[1]);
        c.lineTo(b + F[0] + 2 * dir, y + F[1]);
        c.closePath();
      };
    // the face of the step, in its own shade
    let g = c.createLinearGradient(0, y + B[1], 0, low + F[1]);
    g.addColorStop(0, '#1f3a80');
    g.addColorStop(1, '#40619f');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(...f0);
    c.quadraticCurveTo(...mid, ...b0);
    c.lineTo(b0[0], low + B[1]);
    c.quadraticCurveTo(mid[0] + nose * 0.4, (low * 2 + B[1] + F[1]) / 2, f0[0], low + F[1]);
    c.closePath();
    c.fill();
    // where one treads: the same rock, lit from above; dark at the back under the wall, dark where the next step rises
    c.fillStyle = col;
    tread();
    c.fill();
    c.save();
    tread();
    c.clip();
    g = c.createLinearGradient(0, y + B[1], 0, y + F[1]);
    g.addColorStop(0, 'rgba(18,40,104,.6)');
    g.addColorStop(0.42, 'rgba(24,50,120,.12)');
    g.addColorStop(1, 'rgba(24,50,120,0)');
    c.fillStyle = g;
    c.fillRect(Math.min(a, b) - 20, y - 20, Math.abs(w) + 40, 40);
    g = c.createLinearGradient(b, 0, b - w * 0.55, 0);
    g.addColorStop(0, 'rgba(22,46,112,.42)');
    g.addColorStop(1, 'rgba(22,46,112,0)');
    c.fillStyle = g;
    c.fillRect(Math.min(a, b) - 20, y - 20, Math.abs(w) + 40, 40);
    // hollowed by many feet: pale in the middle, toward the edge
    g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, 'rgba(226,238,255,.75)');
    g.addColorStop(1, 'rgba(226,238,255,0)');
    c.save();
    c.translate(a + w * 0.3, y + 2.5 * h);
    c.scale(Math.abs(w) * 0.62, 7.5 * h);
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
    c.restore();
    // light on the worn edge, stronger toward the front
    g = c.createLinearGradient(0, b0[1], 0, f0[1]);
    g.addColorStop(0, 'rgba(210,226,253,.12)');
    g.addColorStop(0.5, `rgba(226,237,255,${0.6 + 0.35 * R()})`);
    g.addColorStop(1, 'rgba(226,237,255,.75)');
    c.strokeStyle = g;
    c.lineCap = 'round';
    c.lineWidth = (1.7 + 0.8 * R()) * h;
    c.beginPath();
    c.moveTo(...f0);
    c.quadraticCurveTo(...mid, ...b0);
    c.stroke();
  }
}
// the rock in front of the way: chiselled planes that rise a little over its edge and pass into the mountain further down
function front(c) {
  const R = rnd(6161);
  // round the outside of the bends
  for (const t of TURNS) {
    const h = wide(t.y),
      x = t.x + t.dir * 13 * h,
      P = Array.from({ length: 10 }, (_, i) => {
        const a = lerp(1.04, 0.36, i / 9) * Math.PI;
        return [x + t.dir * Math.cos(a) * 43 * h, t.y + Math.sin(a) * 14 * h - 1 - 3 * R()];
      });
    for (let i = 0; i < 9; i += 1 + Math.round(R())) {
      const [a, b] = [P[i], P[Math.min(9, i + 2)]],
        y = Math.min(a[1], b[1]),
        d = (26 + 34 * Math.sin((Math.PI * (i + 1)) / 11) + 12 * R()) * h,
        col = LIGHT[Math.floor(R() * LIGHT.length)],
        g = c.createLinearGradient(0, y, 0, y + d + 8);
      g.addColorStop(0, alpha(col, 0.95));
      g.addColorStop(0.35, alpha(col, 0.65));
      g.addColorStop(1, alpha(col, 0));
      c.fillStyle = g;
      poly(c, [a, b, [b[0] + 5 * t.dir, b[1] + d], [a[0] + 5 * t.dir, a[1] + d]]);
      c.fill();
    }
    for (let i = 1; i < 10; i++) stroke(c, [P[i - 1], P[i]], (1.4 + 2 * R()) * h, `rgba(206,222,252,${0.35 + 0.5 * R()})`);
  }
  for (const run of runs(onStone)) {
    planes(run, R, (L) => {
      const col = LIGHT[Math.floor(R() * LIGHT.length)],
        m = L[L.length >> 1],
        y = Math.min(...L.map((q) => kerb(q)[1])),
        d = drop(m) * (m.kind === 'S' ? 1.25 : 1),
        lean = (R() - 0.5) * 16,
        g = c.createLinearGradient(0, y, 0, y + d + 14);
      g.addColorStop(0, alpha(col, 0.95));
      g.addColorStop(0.3, alpha(col, 0.72));
      g.addColorStop(1, alpha(col, 0));
      c.fillStyle = g;
      poly(c, [...L.map(kerb), ...L.map((q) => [kerb(q)[0] + lean, kerb(q)[1] + d]).reverse()]);
      c.fill();
    });
  }
}
// the ground of a bend, wide enough to turn round on
function bend(c, t) {
  const h = wide(t.y),
    x = t.x + t.dir * 15 * h,
    R = rnd(Math.round(t.y));
  for (const [col, a, b, d] of [
    ['#5b7cc0', 41, 14.5, 2.5],
    ['#a3b6de', 40, 13.5, 0],
  ]) {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(x, t.y + d, a * h, b * h, 0, 0, TAU);
    c.fill();
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + R() * 0.4;
    c.fillStyle = ['#c6d4f0', '#cedbf5', '#bccceb'][i % 3];
    c.beginPath();
    c.ellipse(x + Math.cos(a) * 26 * h, t.y + Math.sin(a) * 8.4 * h, (8 + 4 * R()) * h, (3.4 + R()) * h, 0, 0, TAU);
    c.fill();
  }
  c.fillStyle = '#d3dff7';
  c.beginPath();
  c.ellipse(x, t.y, 13 * h, 4.6 * h, 0, 0, TAU);
  c.fill();
}
function ground(c) {
  // the legs from the top down: where two of them meet, the lower one lies in front
  for (let leg = LEGS - 1; leg >= 0; leg--) {
    walk(c, leg);
    for (const t of TURNS) if (t.leg === leg) bend(c, t);
    for (const p of STAIRS) if (p.leg === leg) stairs(c, p);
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
// under the planks the rock steps back: dark close to them, coming forward again further down. Chiselled like the wall above
function hollow(c, run, h, R) {
  const n = run.length - 1,
    deep = (i) => (34 + 40 * Math.pow(Math.sin(Math.PI * clamp((i + 1) / (n + 2))), 0.6)) * h;
  const ys = run.map((q) => q.y),
    xs = run.map((q) => q.x);
  c.save();
  c.globalCompositeOperation = 'source-atop';
  softly(c, [Math.min(...xs) - 30, Math.min(...ys) - 10, Math.max(...xs) + 30, Math.max(...ys) + 130], 3, (g0) => {
    // one shade over all of it, so that no light shows between the planes
    for (const [q, a] of [
      [0.55, 0.6],
      [0.9, 0.35],
    ]) {
      g0.fillStyle = `rgba(16,34,94,${a})`;
      poly(g0, [...run.map((m) => outer(m, 4)), ...run.map((m, i) => [m.x, outer(m, 8)[1] + deep(i) * q]).reverse()]);
      g0.fill();
    }
    for (let i = 0; i < n;) {
      const k = Math.min(n - i, 2 + Math.floor(R() * 4)),
        L = run.slice(i, i + k + 1),
        y = outer(L[0], 8)[1],
        d = deep(i + k / 2) * (0.9 + 0.3 * R()),
        lean = (R() - 0.5) * 8,
        tone = R() < 0.5 ? '14,30,86' : '22,44,108',
        g = g0.createLinearGradient(0, y, 0, y + d + 10 * h);
      g.addColorStop(0, `rgba(${tone},.7)`);
      g.addColorStop(0.5, `rgba(${tone},.4)`);
      g.addColorStop(1, `rgba(${tone},0)`);
      g0.fillStyle = g;
      poly(g0, [...L.map((q) => outer(q, 4)), ...L.map((q) => [q.x + lean, outer(q, 8)[1] + d + 10 * h]).reverse()]);
      g0.fill();
      i += k;
    }
  });
  c.restore();
}
// a strut from the outer edge of the planks back and down into the rock: it grows thinner and darker, and ends in a notch
function strut(c, [x, y], [u, v], h) {
  const l = Math.hypot(u - x, v - y),
    nx = (v - y) / l,
    ny = -(u - x) / l,
    bar = (w0, w1) => [
      [x + nx * w0, y + ny * w0],
      [u + nx * w1, v + ny * w1],
      [u - nx * w1, v - ny * w1],
      [x - nx * w0, y - ny * w0],
    ],
    // no two notches alike
    R = rnd(Math.round(u * 3 + v)),
    rim = Array.from({ length: 9 }, (_, i) => {
      const t = (i / 9) * TAU,
        q = 0.72 + 0.5 * R();
      return [Math.cos(t) * 7.2 * q, Math.sin(t) * 5 * q - 0.5];
    }),
    notch = (k, d) => rim.map(([p, q]) => [u + p * k * h, v + (q * k + d) * h]);
  // its shade on the rock beside it
  c.save();
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = 'rgba(10,22,70,.4)';
  poly(c, [
    [x + 12 * h, y],
    [u + 2 * h, v],
    [u - 3 * h, v],
    [x + 4 * h, y],
  ]);
  c.fill();
  // the notch: a hole with a lit lower lip
  c.fillStyle = 'rgba(134,168,228,.6)';
  poly(c, notch(1.04, 1.5));
  c.fill();
  c.fillStyle = '#0b1846';
  poly(c, notch(1, 0));
  c.fill();
  c.restore();
  c.fillStyle = '#2b2443';
  poly(c, bar(4.3 * h, 3.1 * h));
  c.fill();
  let g = c.createLinearGradient(x, y, u, v);
  g.addColorStop(0, '#7d6058');
  g.addColorStop(0.6, '#614a4e');
  g.addColorStop(1, '#30284a');
  c.fillStyle = g;
  poly(c, bar(3.4 * h, 2.3 * h));
  c.fill();
  g = c.createLinearGradient(x, y, u, v);
  g.addColorStop(0, 'rgba(236,200,164,.6)');
  g.addColorStop(0.85, 'rgba(236,200,164,0)');
  c.strokeStyle = g;
  c.lineWidth = 1.5 * h;
  c.beginPath();
  c.moveTo(x - nx * 2 * h, y - ny * 2 * h);
  c.lineTo(u - nx * 1.4 * h, v - ny * 1.4 * h);
  c.stroke();
}
function scaffold(c) {
  for (const run of runs(is('B'))) hollow(c, run, run[0].h * 1.25, rnd(Math.round(run[0].x)));
  for (const run of runs(is('T'))) {
    const R = rnd(Math.round(run[0].x)),
      h = run[0].h,
      n = Math.max(2, Math.round((run.length * STEP) / (46 * h))),
      at = (u) => run[clamp(Math.round(u * (run.length - 1)), 0, run.length - 1)];
    hollow(c, run, h, R);
    // the struts all lean the same way: back under the higher end, against the pull of the slope
    const up = Math.sign(run[run.length - 1].x - run[0].x);
    for (let i = 0; i <= n; i++) {
      const u = (i + 0.62) / (n + 0.8),
        [x, y] = outer(at(u), 10);
      strut(c, [x, y + 6 * h], [x + up * (23 + R() * 4) * h, y + (43 + 9 * Math.sin(Math.PI * u) + R() * 5) * h], h);
    }
    // the long beam under the planks
    const rim = run.map((q) => outer(q, 11));
    stroke(c, rim, 9 * h, '#2b2443', 7 * h);
    stroke(c, rim, 6 * h, '#6d5250', 6.4 * h);
    // the ends of the cross beams that come out of the rock
    for (let i = 0; i <= n; i++) {
      const [x, y] = outer(at((i + 0.62) / (n + 0.8)), 11);
      c.fillStyle = '#2b2443';
      c.fillRect(x - 5 * h, y + 2.5 * h, 10 * h, 10.5 * h);
      c.fillStyle = '#b08d72';
      c.fillRect(x - 3.8 * h, y + 3.6 * h, 7.6 * h, 8 * h);
      c.fillStyle = 'rgba(90,64,66,.7)';
      c.fillRect(x - 1.6 * h, y + 6 * h, 3.4 * h, 3.4 * h);
    }
    // the planks, each a little askew
    for (let i = 0; i < run.length; i += 1.45) {
      const q = run[Math.floor(i)],
        x = q.x + (i % 1) * STEP * q.dir,
        y = q.y,
        w = 7.4,
        a = 10.5 + R() * 1.8,
        b = 10.5 + R() * 2.5,
        sk = 4.7 * q.dir * h + (R() - 0.5) * 1.6;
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
function turfOver(c) {
  runs(() => true).forEach((run, k) => {
    const over = run.filter((q) => wall(q) > 12 && !q.bend);
    if (over.length < 4) return;
    fringe(
      c,
      over.map((q) => [inner(q)[0], inner(q)[1] - wall(q) + 1]),
      (i) => smooth(0.5, 0.84, N1(over[i].s / 60 + 400)),
      k + 70,
      { size: 5, hang: 0.3, high: 12 },
    );
  });
}
function turf(c) {
  // over the edge in front
  runs(onStone).forEach((run, k) =>
    fringe(
      c,
      run.map((q) => kerb(q)),
      (i) => smooth(run[i].kind === 'S' ? 0.62 : 0.42, 0.86, N1(run[i].s / 70 + 300)) * (run[i].kind === 'S' ? 0.6 : 1),
      k + 20,
      { size: 5.4, hang: 0.7, high: 7 },
    ),
  );
  // moss in the corner between the wall and the way
  runs(is('F')).forEach((run, k) =>
    fringe(
      c,
      run.map((q) => inner(q, 13)),
      (i) => 0.6 * smooth(0.5, 0.84, N1(run[i].s / 70 + 520)),
      k + 40,
      { size: 3.6, hang: 0, high: 9 },
    ),
  );
}
export const offRock = (x, y) => Q.some((q) => (q.kind === 'T' || q.kind === 'B') && Math.hypot(q.x - x, q.y - y) < 34);
// plants(c) paints what else grows by the way; it all lies under the steps, so that these stay clear
export function ledge(c, plants) {
  const onRock = (fn) => {
    c.save();
    c.globalCompositeOperation = 'source-atop';
    fn();
    c.restore();
  };
  onRock(() => warm(() => soften(c, cut, { blur: 3.5, melt: 0.5, size: 40, ink: 0.16 })));
  onRock(() => {
    turfOver(c);
    plants(c);
  });
  onRock(() =>
    warm(() => {
      ground(c);
      soften(c, front, { blur: 1.6, melt: 0.5, size: 34, ink: 0.16 });
      edges(c);
    }),
  );
  onRock(() => turf(c));
  warm(() => scaffold(c));
  // a little grass over the edge
  runs(is('F')).forEach((run, k) => {
    const R = rnd(k + 90);
    for (const q of run) if (N1(q.s / 85 + 300) > 0.6 && R() < 0.4) footGrass(c, ...outer(q, 16), 10, 9, 2, R);
  });
}
// struts of timber that carry the terrace at the top
export function struts(c) {
  const { x, y, rx } = TERRACE;
  warm(() => {
    for (const a of [-0.66, -0.2, 0.26]) strut(c, [x + a * rx, y + 24], [x + a * rx + 22, y + 82], 0.95);
    beam(c, 5, [x - 0.8 * rx, y + 27], [x + 0.62 * rx, y + 27], '#7d6058');
  });
}
