// The rock round the falls (baking only): the cleft a fall has worn, the two ledges it breaks on, the stone that parts it, and the
// rim of a pool. The living water (fall.js) runs over all of it and goes by the same places: ledges() in climbplan.js.
import { rnd, lerp, poly, N1, softly } from './wilds.js';
import { warm } from './night.js';
import { ledges } from './climbplan.js';
import { clamp, smooth } from './util.js';
const TONES = [
  ['#9dbbee', '#5b7fc6', '#28478f'],
  ['#8bade6', '#4f73ba', '#233f84'],
  ['#a9c4f1', '#6488cc', '#2c4c96'],
];
// a stone with a few flat sides, lit from the left and above; (x, y) is the middle of its foot
export function stone(c, x, y, w, h, R) {
  const [hi, mid, low] = TONES[Math.floor(R() * TONES.length)],
    j = (a) => 1 + (R() - 0.5) * a,
    P = [
      [-0.5, 0.04],
      [-0.47 * j(0.12), -0.46 * j(0.3)],
      [-0.27 * j(0.3), -0.86 * j(0.12)],
      [0.1 * j(0.8), -1 * j(0.08)],
      [0.36 * j(0.2), -0.8 * j(0.16)],
      [0.5 * j(0.08), -0.36 * j(0.4)],
      [0.47, 0.04],
      [0.02, 0.14],
    ].map(([a, b]) => [x + a * w, y + b * h]),
    crown = [x + 0.05 * w * j(1), y - 0.58 * h * j(0.16)],
    heel = [x + 0.12 * w * j(0.8), y - 0.1 * h],
    face = (L, col) => {
      c.fillStyle = c.strokeStyle = col;
      c.lineWidth = 0.7;
      poly(c, L);
      c.fill();
      c.stroke();
    };
  c.lineJoin = c.lineCap = 'round';
  c.fillStyle = low;
  poly(c, P);
  c.fill();
  face([P[1], P[2], P[3], crown], hi);
  face([P[0], P[1], crown, heel, P[7]], mid);
  face([P[3], P[4], crown], mid);
  face([P[4], P[5], P[6], P[7], heel, crown], low);
  c.strokeStyle = 'rgba(220,234,255,.75)';
  c.lineWidth = Math.min(2.2, 0.8 + w * 0.02);
  c.beginPath();
  c.moveTo(...P[1]);
  c.lineTo(...P[2]);
  c.lineTo(...P[3]);
  c.stroke();
}
// the bed of a fall f { x, lip, pool, half, foot }
export function cleft(c, f) {
  const L = ledges(f.x, f.lip),
    len = f.pool - f.lip,
    W = f.foot,
    R = rnd(Math.round(f.x + f.lip * 3)),
    step = (at, v) => smooth(at - 0.01, at + 34 / len, v),
    middle = (v) => f.x + W * lerp(L.way[0], lerp(L.way[1], L.way[2], step(L.b, v)), step(L.a, v)) * smooth(0, 0.12, v),
    half = (v) => lerp(lerp(f.half * 0.9, lerp(f.half, W, 0.55), step(L.a, v)), W, step(L.b, v)),
    Y = (v) => f.lip + v * len;
  warm(() => {
    // worn deep and wet: dark, a little lighter toward the foot
    softly(c, [f.x - W * 3, f.lip - 20, f.x + W * 3, f.pool + 20], 5, (q) => {
      const g = q.createLinearGradient(0, f.lip, 0, f.pool);
      g.addColorStop(0, '#142c68');
      g.addColorStop(1, '#1d3f86');
      q.fillStyle = g;
      const E = Array.from({ length: 25 }, (_, i) => i / 24);
      poly(q, [...E.map((v) => [middle(v) - half(v) * 1.16, Y(v)]), ...E.map((v) => [middle(v) + half(v) * 1.16, Y(v)]).reverse()]);
      q.fill();
    });
    // its two sides: broken rock, wide in some places and narrow in others. The right one looks into the light, the left one lies in shade
    for (const side of [-1, 1]) {
      const big = clamp(W / 34, 0.6, 1.5),
        at = (v) => {
          const wild = N1(v * len * 0.013 + side * 40 + f.x),
            out = (5 + 44 * wild * wild + 9 * N1(v * len * 0.06 + side)) * big * smooth(1.04, 0.9, v) * smooth(-0.04, 0.06, v);
          return [middle(v) + side * half(v) * 0.94, Y(v), out];
        },
        edge = [];
      for (let v = 0; v < 1;) {
        const u = Math.min(1, v + (10 + 50 * R() * R()) / len),
          [a, b, o] = at(v),
          [a1, b1, o1] = at(u),
          tilt = (R() - 0.3) * 14,
          col =
            side > 0
              ? ['66,100,176', '84,120,196', '52,84,158'][Math.floor(R() * 3)]
              : ['22,44,104', '32,58,126', '16,34,88'][Math.floor(R() * 3)],
          g = c.createLinearGradient(a, 0, a + side * (Math.max(o, o1) + 2), 0);
        g.addColorStop(0, 'rgba(18,38,94,.9)');
        g.addColorStop(0.3, `rgba(${col},.85)`);
        g.addColorStop(1, `rgba(${col},.6)`);
        c.fillStyle = g;
        poly(c, [
          [a, b - 1],
          [a + side * o, b - 1 - tilt * 0.4],
          [a1 + side * o1, b1 - tilt * 0.4],
          [a1, b1],
        ]);
        c.fill();
        edge.push([a + side * o, b - tilt * 0.4]);
        v = u;
      }
      // the light on the edge breaks off again and again, and fades away over the rock beside it
      c.lineCap = 'round';
      for (let i = 1; i < edge.length; i++) {
        const [p, q] = [edge[i - 1], edge[i]],
          k = N1(i * 0.83 + side * 5 + f.x) * (side > 0 ? 0.75 : 1),
          g = c.createLinearGradient(p[0], 0, p[0] + side * 26 * big, 0);
        g.addColorStop(0, `rgba(150,184,242,${0.34 * k})`);
        g.addColorStop(1, 'rgba(150,184,242,0)');
        c.fillStyle = g;
        poly(c, [p, q, [q[0] + side * 26 * big, q[1] + 6], [p[0] + side * 26 * big, p[1] + 6]]);
        c.fill();
        if (k < 0.42) continue;
        c.strokeStyle = `rgba(190,214,252,${0.9 * k})`;
        c.lineWidth = 0.6 + 1.6 * k;
        c.beginPath();
        c.moveTo(...p);
        c.lineTo(...q);
        c.stroke();
      }
    }
    // the ledges: stones the water spreads over; at the sides they stay dry
    for (const [v, k] of [
      [L.a, 0],
      [L.b, 1],
    ]) {
      const x = middle(v + 34 / len),
        w = half(v + 34 / len),
        n = 5;
      for (const i of [2, 1, 3, 0, 4]) {
        const u = (i / (n - 1) - 0.5) * 2,
          dry = Math.abs(u) === 1, // no two sides alike
          s = (W * (0.42 + 0.3 * R()) + 6) * (dry ? 0.55 + 0.85 * R() : 1);
        stone(c, x + u * w * 1.02, Y(v) + s * 0.62 + (dry ? (R() - 0.5) * 16 : 0) + Math.abs(u) * 3, s, s * (0.62 + 0.14 * Math.abs(u)), R);
      }
      if (L.stone[1] === k) {
        const r = L.stone[2] * W;
        stone(c, f.x + W * (L.way[k + 1] + L.stone[0]), Y(v) + r * 0.5, r * 2.1, r * 1.85, R);
      }
    }
    // where it comes out
    for (const q of [-1, 1]) {
      const s = 15 + f.half * 0.42;
      stone(c, f.x + q * (f.half + s * 0.62), f.lip + s * 0.72, s * 1.7, s * 1.15, R);
      stone(c, f.x + q * (f.half + s * 1.62), f.lip + s * 0.8, s * 1.2, s * 0.7, R);
    }
  });
}
// stones along the front of a pool and round its ends; open where the water leaves it (gap: middle, half width)
export function rim(c, x, y, rx, ry, gap, seed) {
  const R = rnd(seed * 131 + 7),
    all = [];
  for (let a = -0.12; a < 1.12;) {
    const w = (17 + 19 * R()) * clamp(rx / 110, 0.7, 1.6),
      X = x - Math.cos(a * Math.PI) * (rx + 3),
      Y = y + Math.sin(a * Math.PI) * (ry + 2);
    if (Math.abs(X - gap[0]) > gap[1] + w * 0.4 || a < 0) all.push([X, Y + w * 0.3, w * 1.25, w * (0.5 + 0.22 * R())]);
    a += (w * 0.86) / (rx * Math.PI * Math.max(0.3, Math.sin(clamp(a, 0.06, 0.94) * Math.PI)) * 0.7);
  }
  all.sort((a, b) => a[1] - b[1]);
  warm(() => {
    for (const [X, Y, w, h] of all) stone(c, X, Y, w, h, R);
  });
}
