// What the sheep who work here have built around the lighthouse and the windmill: gardens, washing, a cart, lanterns by the way.
// Painted while baking (wilds.js calls lightYard, paint.js calls millYard). Lamplight is the only warm colour.
import { rnd, lerp, mix, vg, hg, poly, curve, N1 } from './wilds.js';
import { footGrass, bushy } from './props.js';
import { warm } from './night.js';
const clamp01 = (v) => Math.max(0, Math.min(1, v)),
  TAU = 6.2832,
  INK = '#1d2a58';
const dot = (c, x, y, r, q = r) => {
  c.beginPath();
  c.ellipse(x, y, r, q, 0, 0, TAU);
  c.fill();
};
const line = (c, col, w, ...P) => {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.lineCap = 'round';
  c.beginPath();
  P.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
  c.stroke();
};
const shade = (c, x, y, rx, ry, a = 0.4) => {
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, `rgba(4,52,62,${a})`);
  g.addColorStop(0.6, `rgba(4,52,62,${a * 0.6})`);
  g.addColorStop(1, 'rgba(4,52,62,0)');
  c.save();
  c.translate(x, y);
  c.scale(rx, ry);
  c.fillStyle = g;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
};
const glow = (c, x, y, rx, ry, a, col = '255,196,96') =>
  warm(() => {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, `rgba(${col},${a})`);
    g.addColorStop(0.35, `rgba(${col},${a * 0.45})`);
    g.addColorStop(1, `rgba(${col},0)`);
    c.save();
    c.globalCompositeOperation = 'source-atop';
    c.translate(x, y);
    c.scale(rx, ry);
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  });
// a lantern: hanging from a bracket, or on its post by the way
const lamp = (c, x, y, s) =>
  warm(() => {
    c.fillStyle = '#1b2650';
    c.beginPath();
    c.moveTo(x - 2.6 * s, y - 5 * s);
    c.lineTo(x, y - 7.6 * s);
    c.lineTo(x + 2.6 * s, y - 5 * s);
    c.fill();
    c.fillStyle = '#ffc648';
    c.fillRect(x - 1.9 * s, y - 5 * s, 3.8 * s, 5 * s);
    c.fillStyle = '#ffeaa0';
    dot(c, x, y - 2.2 * s, 0.8 * s, 1.3 * s);
    c.strokeStyle = '#1b2650';
    c.lineWidth = 0.6 * s;
    c.strokeRect(x - 1.9 * s, y - 5 * s, 3.8 * s, 5 * s);
  });
const post = (c, x, y, s) => {
  shade(c, x + s, y, 7 * s, 2 * s);
  glow(c, x + 3 * s, y, 30 * s, 9 * s, 0.42);
  halo(c, x + 4 * s, y - 11 * s, 17 * s, 0.6);
  line(c, '#1f2c5c', 2.2 * s, [x, y], [x, y - 17 * s], [x + 4 * s, y - 17 * s]);
  line(c, '#b9a7b4', 1.1 * s, [x - 0.3 * s, y], [x - 0.3 * s, y - 17 * s], [x + 4 * s, y - 17.2 * s]);
  lamp(c, x + 4 * s, y - 8.6 * s, s * 1.1);
};
const halo = (c, x, y, r, a) =>
  warm(() => {
    c.save();
    c.globalCompositeOperation = 'screen';
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255,196,92,${a})`);
    g.addColorStop(0.4, `rgba(220,140,52,${a * 0.35})`);
    g.addColorStop(1, 'rgba(120,70,20,0)');
    c.fillStyle = g;
    dot(c, x, y, r);
    c.restore();
  });
// flowers in loose drifts; n heads round x, y
const FLOWER = ['#ffffff', '#cfe0ff', '#b9b4f2', '#e9e4ff'];
const drift = (c, x, y, rx, ry, n, s, R) => {
  for (let i = 0; i < n; i++) {
    const a = R() * TAU,
      d = Math.sqrt(R()),
      X = x + Math.cos(a) * d * rx,
      Y = y + Math.sin(a) * d * ry,
      h = (2.5 + R() * 4) * s,
      r = (0.7 + R() * 0.8) * s;
    line(c, '#2f8a68', 0.45 * s, [X, Y], [X + 0.4 * s, Y - h]);
    warm(() => {
      c.fillStyle = FLOWER[(R() * 4) | 0];
      for (let k = 0; k < 4; k++)
        dot(c, X + 0.4 * s + Math.cos(k * 1.57 + a) * r * 0.62, Y - h + Math.sin(k * 1.57 + a) * r * 0.5, r * 0.55);
    });
  }
};
const tuft = (c, x, y, s, R) => {
  shade(c, x, y, 7 * s, 1.8 * s, 0.35);
  for (let i = 0; i < 11; i++) {
    const a = (R() - 0.5) * 1.7,
      l = (4 + R() * 5) * s;
    c.strokeStyle = ['#7ccf70', '#3f9f58', '#237a52'][i % 3];
    c.lineWidth = 0.8 * s;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x + (i - 5) * 0.5 * s, y);
    c.quadraticCurveTo(x + (i - 5) * 0.5 * s + a * l * 0.3, y - l * 0.6, x + (i - 5) * 0.5 * s + a * l, y - l);
    c.stroke();
  }
};
const rock = (c, x, y, w, h, R) => {
  const S = curve(
    [
      [x - w, y],
      [x - w * 0.86, y - h * (0.5 + R() * 0.3)],
      [x - w * 0.3, y - h],
      [x + w * 0.35, y - h * (0.86 + R() * 0.14)],
      [x + w * 0.9, y - h * 0.4],
      [x + w, y],
      [x, y + h * 0.16],
      [x - w, y],
    ],
    6,
  );
  c.fillStyle = vg(c, [
    [y - h, '#eef2fa'],
    [y - h * 0.4, '#a9b8da'],
    [y + 1, '#5b70a6'],
  ]);
  poly(c, S);
  c.fill();
  c.save();
  poly(c, S);
  c.clip();
  c.fillStyle = 'rgba(48,66,124,.36)';
  poly(c, [
    [x + w * 0.1, y - h],
    [x + w * 1.1, y - h],
    [x + w * 1.1, y + h],
    [x + w * 0.3, y + h],
    [x + w * 0.42, y - h * 0.4],
  ]);
  c.fill();
  c.fillStyle = 'rgba(106,190,130,.5)';
  dot(c, x - w * 0.3, y - h * 0.98, w * 0.42, h * 0.16);
  c.restore();
};
// leaves climbing a wall, with small white roses
const climber = (c, P, n, spread, s, R, bloom = 0.25) => {
  const Q = curve(P, 10);
  line(c, '#3d4f56', 0.7 * s, ...Q);
  for (let i = 0; i < n; i++) {
    const p = Q[(R() * Q.length) | 0],
      x = p[0] + (R() - 0.5) * spread,
      y = p[1] + (R() - 0.5) * spread,
      r = (0.9 + R() * 1.1) * s;
    c.fillStyle = ['#2c7a4a', '#4fa35c', '#7cc874', '#1d5f48'][(R() * 4) | 0];
    c.beginPath();
    c.ellipse(x, y, r * 1.2, r * 0.8, R() * 3, 0, TAU);
    c.fill();
    if (R() < bloom) {
      warm(() => {
        c.fillStyle = '#f7f4ff';
        dot(c, x, y, r * 0.8);
        c.fillStyle = '#c9d4fb';
        dot(c, x + r * 0.2, y + r * 0.2, r * 0.34);
      });
    }
  }
};
const sackAt = (c, x, y, s) => {
  c.fillStyle = hg(c, x - 5 * s, x + 5 * s, [
    [0, '#fff6e2'],
    [0.5, '#d8cbb8'],
    [1, '#8a7c96'],
  ]);
  poly(
    c,
    curve(
      [
        [x - 4.4 * s, y],
        [x - 5 * s, y - 5 * s],
        [x - 1.4 * s, y - 9 * s],
        [x - 2.6 * s, y - 11.4 * s],
        [x + 2.4 * s, y - 11 * s],
        [x + 1.4 * s, y - 9 * s],
        [x + 5 * s, y - 5 * s],
        [x + 4.4 * s, y],
        [x - 4.4 * s, y],
      ],
      5,
    ),
  );
  c.fill();
  c.strokeStyle = 'rgba(52,44,86,.5)';
  c.lineWidth = 0.5 * s;
  c.stroke();
  line(c, '#a9743f', 0.8 * s, [x - 1.6 * s, y - 9 * s], [x + 1.6 * s, y - 9 * s]);
};

// ================================ round the lighthouse; L = where it stands
export function lightYard(c, { x: X, y: Y, h: H }) {
  const R = rnd(515),
    at = (u, v) => [X + u, Y + v],
    w = H * 0.135;
  // soft rises and hollows in the turf
  for (const [u, v, a, b, k, lit] of [
    [-70, 52, 60, 9, 0.24, 0],
    [-86, 40, 52, 8, 0.26, 1],
    [44, 58, 70, 10, 0.24, 1],
    [70, 78, 90, 12, 0.26, 0],
    [-20, 88, 60, 9, 0.2, 1],
    [-14, 104, 70, 10, 0.22, 0],
    [120, 100, 80, 12, 0.2, 1],
  ]) {
    c.save();
    c.translate(...at(u, v));
    c.rotate(u > 30 ? 0.25 : 0.02);
    c.scale(a, b);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1),
      q = lit ? '170,232,170' : '10,84,80';
    g.addColorStop(0, `rgba(${q},${k * 1.4})`);
    g.addColorStop(1, `rgba(${q},0)`);
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  // the rock's foot: boulders sunk into the grass instead of a straight edge
  for (const [u, v, a, b] of [
    [-62, 17, 9, 7],
    [-47, 21, 13, 9],
    [-28, 22, 10, 6],
    [30, 21, 11, 7],
    [50, 21, 14, 9],
    [68, 20, 8, 6],
    [80, 25, 5, 3.4],
    [-73, 21, 5, 3],
  ]) {
    shade(c, X + u + 2, Y + v, a * 1.5, 3.4);
    rock(c, X + u, Y + v, a, b, R);
  }
  for (const [u, v, s] of [
    [-68, 21, 0.9],
    [-54, 24, 1.1],
    [-37, 25, 0.9],
    [-19, 24, 1],
    [20, 24, 0.9],
    [40, 25, 1.1],
    [60, 26, 1],
    [75, 26, 0.8],
    [90, 29, 0.8],
  ])
    tuft(c, X + u, Y + v, s, R);
  // ---- the cottage: roses over the door, a dormer with light, flower boxes, a lantern, firewood
  const C = X - w * 1.25 - H * 0.42,
    W = H * 0.42,
    B = Y + H * 0.035;
  {
    const x = C + W * 0.32,
      y = B - H * 0.165,
      s = H * 0.03;
    c.fillStyle = '#4a5a94';
    poly(c, [
      [x - s * 1.5, y + s * 0.1],
      [x, y - s * 1.7],
      [x + s * 1.5, y + s * 0.1],
    ]);
    c.fill();
    c.fillStyle = '#e4eaf6';
    poly(c, [
      [x - s, y + s],
      [x - s, y - s * 0.3],
      [x, y - s * 1.2],
      [x + s, y - s * 0.3],
      [x + s, y + s],
    ]);
    c.fill();
    warm(() => {
      c.fillStyle = '#ffd978';
      c.beginPath();
      c.roundRect(x - s * 0.5, y - s * 0.5, s, s * 1.2, [s * 0.5, s * 0.5, 0, 0]);
      c.fill();
      c.strokeStyle = '#24345f';
      c.lineWidth = s * 0.16;
      c.stroke();
      line(c, '#24345f', s * 0.14, [x, y - s * 0.5], [x, y + s * 0.7]);
    });
    line(c, '#8fa3d6', s * 0.3, [x - s * 1.55, y + s * 0.1], [x, y - s * 1.75], [x + s * 1.55, y + s * 0.1]);
  }
  climber(
    c,
    [
      [C + W * 0.43, B],
      [C + W * 0.42, B - H * 0.06],
      [C + W * 0.46, B - H * 0.108],
      [C + W * 0.56, B - H * 0.112],
      [C + W * 0.62, B - H * 0.085],
      [C + W * 0.63, B - H * 0.03],
    ],
    90,
    5,
    0.9,
    R,
    0.3,
  );
  climber(
    c,
    [
      [C + W * 0.02, B],
      [C + W * 0.03, B - H * 0.08],
      [C + W * 0.1, B - H * 0.125],
      [C + W * 0.22, B - H * 0.135],
    ],
    70,
    6,
    0.9,
    R,
    0.16,
  );
  for (const u of [0.2, 0.84]) {
    const x = C + W * u,
      y = B - H * 0.032;
    c.fillStyle = '#7d5a5e';
    c.fillRect(x - 5, y, 10, 2.4);
    for (let i = 0; i < 12; i++) {
      c.fillStyle = i % 2 ? '#3f9a5c' : '#79c66e';
      dot(c, x - 5 + R() * 10, y - R() * 2, 1.1);
    }
    warm(() => {
      for (let i = 0; i < 7; i++) {
        c.fillStyle = FLOWER[i % 4];
        dot(c, x - 4.6 + i * 1.5, y - 0.8 - R() * 2, 0.75);
      }
    });
  }
  {
    const x = C + W * 0.7,
      y = B - H * 0.07;
    line(c, '#2a3866', 0.7, [x - 1.6, y - 5], [x + 1, y - 5]);
    lamp(c, x + 1, y + 1, 0.72);
    glow(c, x, B - 3, 20, 14, 0.5);
  }
  {
    const x = C + W * 1.02,
      y = B + 1;
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 6 - j; i++) {
        c.fillStyle = mix('#d9b28e', '#8a6470', (i + j) / 9);
        dot(c, x + i * 2.7 + j * 1.35, y - 1.3 - j * 2.3, 1.35);
        c.fillStyle = 'rgba(90,60,70,.5)';
        dot(c, x + i * 2.7 + j * 1.35, y - 1.3 - j * 2.3, 0.6);
      }
  }
  // ---- the tower: a lantern by the door, ivy up its right side, a lifebuoy
  {
    const x = X + w * 0.42,
      y = Y - H * 0.115;
    line(c, '#2a3866', 0.8, [x - 2, y - 6.4], [x + 1.6, y - 6.4]);
    lamp(c, x + 1.6, y, 0.95);
    glow(c, X, Y - 4, 34, 24, 0.42);
  }
  climber(
    c,
    [
      [X + w * 0.98, Y + 2],
      [X + w * 0.86, Y - H * 0.1],
      [X + w * 0.76, Y - H * 0.2],
      [X + w * 0.5, Y - H * 0.27],
    ],
    150,
    9,
    1,
    R,
    0.05,
  );
  climber(
    c,
    [
      [X + w * 0.9, Y],
      [X + w * 0.6, Y - H * 0.09],
      [X + w * 0.62, Y - H * 0.15],
    ],
    70,
    8,
    1,
    R,
    0.05,
  );
  {
    const x = X - w * 0.68,
      y = Y - H * 0.09;
    for (const [r, col] of [
      [5, '#ffffff'],
      [5, '#5f82cc'],
    ]) {
      c.strokeStyle = col;
      c.lineWidth = 2.2;
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.arc(x, y, r - 1.4, i * 1.571 + (col === '#ffffff' ? 0 : 0.785), i * 1.571 + 0.79 + (col === '#ffffff' ? 0 : 0.785));
        c.stroke();
      }
    }
  }
  // ---- washing day: a striped jersey, a quilt, and four socks, because the keeper has four feet
  {
    const a = at(88, 33),
      b = at(150, 53),
      top = 27;
    for (const p of [a, b]) {
      shade(c, p[0] + 1, p[1], 6, 1.6);
      line(c, '#a48a90', 1.5, p, [p[0], p[1] - top]);
      line(c, '#a48a90', 1.2, [p[0] - 3.4, p[1] - top + 1.4], [p[0] + 3.4, p[1] - top + 1.4]);
    }
    const P = (t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - top + 1.4 + Math.sin(Math.PI * t) * 4];
    line(c, '#d7dcec', 0.6, ...Array.from({ length: 21 }, (_, i) => P(i / 20)));
    const item = (t, f) => {
      const [x, y] = P(t);
      c.save();
      c.translate(x, y);
      c.rotate(0.31);
      f();
      c.restore();
    };
    const cloth = (P, col) => {
      c.fillStyle = col;
      poly(c, curve([...P, P[0]], 4));
      c.fill();
      c.strokeStyle = 'rgba(30,40,90,.35)';
      c.lineWidth = 0.4;
      c.stroke();
    };
    item(0.17, () => {
      c.save();
      poly(c, [
        [-5, 0],
        [5, 0],
        [9, 5],
        [6.6, 7],
        [4.6, 5],
        [5, 14],
        [-4.4, 14.6],
        [-4.6, 5],
        [-7, 7.4],
        [-9, 5],
      ]);
      c.fillStyle = '#f6f7fd';
      c.fill();
      c.clip();
      c.fillStyle = '#5b7cc6';
      for (let i = 1; i < 6; i++) c.fillRect(-10, i * 2.7, 20, 1.3);
      c.restore();
    });
    item(0.45, () => {
      const S = [
        [-7, 0],
        [7, 0],
        [7.6, 15],
        [0, 16],
        [-6.6, 15],
      ];
      cloth(S, '#dfe4f6');
      c.save();
      poly(c, S);
      c.clip();
      const K = ['#7f9ad8', '#a79fdc', '#c4d3f2', '#5fa59c'];
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          c.fillStyle = K[(i + j * 3) % 4];
          c.fillRect(-7 + i * 3.7, j * 4, 3.2, 3.5);
        }
      c.restore();
    });
    for (let i = 0; i < 4; i++)
      item(0.68 + i * 0.066, () => {
        cloth(
          [
            [-1.3, 0],
            [1.3, 0],
            [1.4, 5.2],
            [3.4, 6.6],
            [3, 8],
            [-1.2, 8],
          ],
          i % 2 ? '#eef1fb' : '#d2dcf5',
        );
        c.fillStyle = '#6d8cd4';
        c.fillRect(-1.3, 0.6, 2.6, 1);
      });
  }
  // ---- cabbages in rows behind a low stick fence
  {
    const g = (u, v) => at(66 + u * 56 + v * 14, 82 + u * 16 + v * 28);
    c.fillStyle = 'rgba(38,92,96,.55)';
    poly(c, curve([g(-0.04, -0.04), g(1.04, -0.06), g(1.05, 1.05), g(-0.04, 1.06), g(-0.04, -0.04)], 5));
    c.fill();
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < 9; i++) {
        const [x, y] = g((i + 0.5) / 9, (j + 0.4) / 4),
          s = 2 + j * 0.35;
        shade(c, x + 0.6, y + 0.6, s * 1.5, s * 0.6, 0.5);
        if (j === 1) {
          for (let k = 0; k < 5; k++) line(c, k % 2 ? '#84cc7a' : '#4aa05e', 0.8, [x, y], [x + (k - 2) * 1.5, y - 4.4 + Math.abs(k - 2)]);
          continue;
        }
        for (const [r, col] of [
          [1, '#3c8f63'],
          [0.76, '#6cbc83'],
          [0.46, '#b4e6b4'],
        ]) {
          c.fillStyle = col;
          for (let k = 0; k < 6; k++)
            dot(
              c,
              x + Math.cos(k * 1.05 + j) * s * r * 0.55,
              y - s * 0.4 + Math.sin(k * 1.05 + j) * s * r * 0.36,
              s * r * 0.55,
              s * r * 0.45,
            );
        }
      }
    }
    const F = [g(-0.08, 1.12), g(1.1, 1.12), g(1.1, -0.1)];
    for (let q = 0; q < 2; q++) {
      const n = q ? 6 : 12,
        p = (t, d) => [lerp(F[q][0], F[q + 1][0], t), lerp(F[q][1], F[q + 1][1], t) - d];
      for (const d of [2.4, 5]) line(c, '#9a8894', 0.7, p(0, d), p(1, d));
      for (let i = 0; i <= n; i++) line(c, '#b9a4a4', 1.1, p(i / n, 0), p(i / n, 6.6 + (i % 3) * 0.6));
    }
    // somebody's straw hat on a stick keeps the birds away
    {
      const [x, y] = g(0.86, 0.1);
      line(c, '#a48a90', 1.1, [x, y], [x, y - 17]);
      line(c, '#a48a90', 1, [x - 6, y - 11], [x + 6, y - 11]);
      c.fillStyle = '#7f97d2';
      poly(c, [
        [x - 5, y - 12],
        [x + 5, y - 12],
        [x + 4, y - 4],
        [x, y - 5],
        [x - 4, y - 4],
      ]);
      c.fill();
      c.fillStyle = '#e9dcc6';
      dot(c, x, y - 16.4, 5.4, 1.3);
      dot(c, x, y - 17.8, 2.7, 2.1);
    }
  }
  // ---- a bench to look at the sea from, and an old rowing boat turned over in the grass
  {
    const [x, y] = at(-98, 30);
    shade(c, x, y, 13, 2.6);
    for (const u of [-8, 8]) line(c, '#6f5a70', 1.4, [x + u, y], [x + u, y - 9]);
    line(c, '#c9a690', 2, [x - 10, y - 4.4], [x + 10, y - 4.4]);
    line(c, '#c9a690', 1.6, [x - 10, y - 8.6], [x + 10, y - 8.6]);
  }
  {
    const [x, y] = at(-62, 58);
    shade(c, x + 2, y + 1, 27, 5);
    c.fillStyle = vg(c, [
      [y - 13, '#ffffff'],
      [y - 8, '#cbdaf0'],
      [y - 3, '#8aa4d2'],
      [y + 1, '#4a669e'],
    ]);
    const S = curve(
      [
        [x - 23, y],
        [x - 17, y - 8],
        [x - 3, y - 13],
        [x + 13, y - 10],
        [x + 24, y - 1],
        [x + 8, y + 2],
        [x - 12, y + 2.4],
        [x - 23, y],
      ],
      7,
    );
    poly(c, S);
    c.fill();
    c.save();
    poly(c, S);
    c.clip();
    c.strokeStyle = 'rgba(28,44,96,.5)';
    c.lineWidth = 0.8;
    for (const v of [3.4, 6.8]) {
      c.beginPath();
      c.moveTo(x - 24, y - v + 4);
      c.quadraticCurveTo(x, y - v * 1.9, x + 25, y - v + 5);
      c.stroke();
    }
    c.restore();
    c.strokeStyle = '#2d4f94';
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(x - 23, y - 0.6);
    c.quadraticCurveTo(x, y + 2.4, x + 23, y - 1.4);
    c.stroke();
    line(c, '#8a7284', 1.8, [x - 17, y - 8], [x - 3, y - 13], [x + 13, y - 10]);
    line(c, '#b9a4a4', 1.1, [x + 20, y + 4], [x - 16, y + 5.4]);
    c.fillStyle = '#c9b6b0';
    dot(c, x + 21, y + 4, 3.4, 1.2);
    tuft(c, x - 20, y + 3, 0.8, R);
    tuft(c, x + 12, y + 4, 0.7, R);
  }
  // ---- lanterns by the way down, flowers and tufts everywhere, gorse against the wall
  for (const [u, v, s] of [
    [25, 30, 0.8],
    [68, 62, 1.02],
    [12, 98, 1.25],
  ])
    post(c, X + u, Y + v, s);
  for (const [u, v, a, b, n, s] of [
    [-108, 44, 26, 5, 34, 0.8],
    [-32, 44, 22, 4, 26, 0.8],
    [-10, 74, 26, 6, 32, 0.95],
    [40, 88, 16, 5, 20, 1],
    [44, 128, 26, 7, 30, 1.15],
    [-40, 92, 18, 5, 22, 1],
    [170, 92, 24, 6, 26, 1],
    [66, 36, 12, 3, 14, 0.75],
  ])
    drift(c, X + u, Y + v, a, b, n, s, R);
  for (let i = 0; i < 46; i++) {
    const v = 34 + Math.pow(R(), 0.8) * 96,
      u = -96 + v * 0.75 + R() * 230;
    tuft(c, X + u, Y + v, 0.55 + v * 0.006, R);
  }
  bushy(c, X - 128, Y + 12, 9, 0.08, 71, 1);
  bushy(c, X - 118, Y + 13, 6, 0.08, 72, 4);
}

// ================================ round the windmill; m = its foot, ground(x) = the hill's edge
export function millYard(c, m, ground) {
  const R = rnd(616),
    { x: X, h: H } = m,
    g = (u, v) => [X + u, ground(X + u) + v];
  // a mown field on the right with sheaves standing in rows, smaller toward the crest
  {
    c.save();
    const L = [];
    for (let u = 52; u <= 210; u += 8) L.push(g(u, 5));
    for (let u = 230; u >= 78; u -= 8) L.push(g(u, 62 + 5 * Math.sin(u * 0.05)));
    poly(c, curve([...L, L[0]], 3));
    c.fillStyle = 'rgba(190,226,190,.2)';
    c.fill();
    c.clip();
    for (let i = 0; i < 26; i++) {
      const a = g(44 + i * 7.4, 4),
        b = g(30 + i * 10.4, 66);
      line(c, i % 2 ? 'rgba(210,240,206,.22)' : 'rgba(8,76,84,.2)', 1.6, a, b);
    }
    c.restore();
  }
  // few, uneven, some leaning on each other in pairs
  for (const [u, v, s0] of [
    [98, 13, 0.62],
    [146, 14, 0.66],
    [186, 13, 0.6],
    [80, 31, 0.86],
    [89, 33, 0.8],
    [134, 30, 0.84],
    [183, 32, 0.9],
    [106, 52, 1.12],
    [160, 50, 1.02],
    [170, 53, 1.1],
  ]) {
    const s = s0 * (0.94 + R() * 0.12),
      [x, y] = g(u, v),
      q = 8.4 * s;
    shade(c, x + 2 * s, y, q * 1.2, q * 0.3, 0.5);
    // a sheaf: stalks spread at the foot, tied at the waist, heavy ears nodding over the top
    for (let k = 0; k < 34; k++) {
      const t = ((k % 17) / 16) * 2 - 1,
        d = k < 17,
        b = (R() - 0.5) * 0.12,
        foot = [x + (t + b) * q * 0.62, y - (1 - t * t) * -0.6 * s],
        tie = [x + t * q * 0.2, y - q * 1.05],
        top = [x + (t + b) * q * 0.56, y - q * (1.62 + 0.5 * (1 - t * t) + R() * 0.18)],
        col = mix(d ? '#a88f62' : '#ecd08c', '#66608a', clamp01((t + 1) * 0.42 + (d ? 0.12 : -0.08)));
      c.strokeStyle = col;
      c.lineCap = 'round';
      c.lineWidth = q * 0.1;
      c.beginPath();
      c.moveTo(...foot);
      c.quadraticCurveTo(x + t * q * 0.24, y - q * 0.6, ...tie);
      c.quadraticCurveTo(x + t * q * 0.3, y - q * 1.45, ...top);
      c.stroke();
      c.save();
      c.translate(...top);
      c.rotate(t * 0.9);
      c.fillStyle = mix(col, '#ffffff', 0.2);
      dot(c, 0, -q * 0.08, q * 0.075, q * 0.17);
      c.restore();
    }
    line(c, '#5f5684', 1.6 * s, [x - q * 0.22, y - q * 1.04], [x + q * 0.22, y - q * 1.07]);
    line(c, '#cbb8b8', 0.6 * s, [x - q * 0.2, y - q * 1.07], [x + q * 0.1, y - q * 1.09]);
  }
  // the way from the door: narrow at the step, winding down and away to the left
  {
    const P = curve([g(-4, 2), g(-6, 10), g(-22, 19), g(-46, 28), g(-50, 40), g(-30, 54), g(-24, 72), g(-50, 96)], 10),
      wd = (i) => 2.4 + Math.pow(i / P.length, 1.3) * 11,
      A = P.map(([x, y], i) => [x - wd(i), y]),
      B = P.map(([x, y], i) => [x + wd(i), y]).reverse();
    c.fillStyle = 'rgba(8,74,82,.35)';
    poly(c, [...A.map(([x, y]) => [x - 1.4, y + 1]), ...B.map(([x, y]) => [x + 1.4, y + 1])]);
    c.fill();
    c.fillStyle = vg(c, [
      [P[0][1], '#cfd9ea'],
      [P[0][1] + 90, '#93b2c8'],
    ]);
    poly(c, [...A, ...B]);
    c.fill();
    for (let i = 3; i < P.length; i++)
      for (let k = 0; k < 2; k++) {
        const w = wd(i);
        c.fillStyle = R() < 0.5 ? 'rgba(255,255,255,.35)' : 'rgba(64,96,140,.3)';
        dot(c, P[i][0] + (R() - 0.5) * w * 1.5, P[i][1] + R() * 2, w * 0.18, w * 0.08);
      }
    for (let i = 2; i < P.length; i += 2)
      for (const s of [-1, 1]) if (R() < 0.6) tuft(c, P[i][0] + s * wd(i) * 1.1, P[i][1] + 1, 0.3 + wd(i) * 0.05, R);
  }
  // the cart, two sacks on it and two still to load
  {
    const [x, y] = g(-66, 13);
    shade(c, x, y + 1, 27, 4.4, 0.5);
    for (const u of [-7, 2]) sackAt(c, x + u, y - 9.4, 1);
    line(c, '#8f7280', 1.6, [x + 14, y - 8.6], [x + 33, y - 1]);
    c.fillStyle = vg(c, [
      [y - 15, '#d8b39c'],
      [y - 7, '#7c5e74'],
    ]);
    poly(c, [
      [x - 17, y - 15],
      [x + 13, y - 14],
      [x + 15, y - 8],
      [x - 15, y - 8],
    ]);
    c.fill();
    for (const v of [10.4, 12.6]) line(c, 'rgba(46,34,74,.45)', 0.5, [x - 16, y - v], [x + 14, y - v + 0.6]);
    c.strokeStyle = '#4c3b5e';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(x - 3, y - 6, 6.6, 0, TAU);
    c.stroke();
    c.strokeStyle = '#c3a49c';
    c.lineWidth = 1;
    c.stroke();
    for (let i = 0; i < 4; i++)
      line(
        c,
        '#b4949a',
        0.9,
        [x - 3 + Math.cos(i * 0.785 + 0.2) * 6, y - 6 + Math.sin(i * 0.785 + 0.2) * 6],
        [x - 3 - Math.cos(i * 0.785 + 0.2) * 6, y - 6 - Math.sin(i * 0.785 + 0.2) * 6],
      );
    c.fillStyle = '#4c3b5e';
    dot(c, x - 3, y - 6, 1.5);
  }
  for (const [u, v, s] of [
    [17, 7, 0.95],
    [25, 8, 0.85],
  ]) {
    const [x, y] = g(u, v);
    shade(c, x + 1, y, 7, 1.6);
    sackAt(c, x, y, s);
  }
  // a lantern at the door, its light on the ground and the wall, two more by the way
  {
    const [x, y] = g(9, -24);
    line(c, '#2a3866', 0.7, [x - 2.4, y - 5.8], [x + 0.6, y - 5.8]);
    lamp(c, x + 0.6, y, 0.85);
    glow(c, X, ground(X) - 6, 34, 24, 0.5);
    glow(c, X - 2, ground(X) + 9, 44, 11, 0.45);
  }
  for (const [u, v, s] of [
    [-37, 38, 1],
    [-6, 62, 1.25],
  ])
    post(c, ...g(u, v), s);
  // a low wall of field stones to the left, flowers along it
  {
    for (let r = 0; r < 3; r++)
      for (let i = r * 2; i < 26 - r; i++) {
        if (r && N1(i * 0.31 + 5) < 0.2 + r * 0.12) continue;
        const [x, y] = g(-104 - i * 6.2 - (r % 2) * 3, 9 - r * 3.1),
          t = R();
        c.fillStyle = mix('#a9b9da', '#4d6399', 0.2 + t * 0.6 + r * -0.05);
        c.beginPath();
        c.roundRect(x - 3, y - 3, 5.8, 3, 1.1);
        c.fill();
        c.strokeStyle = 'rgba(28,44,96,.35)';
        c.lineWidth = 0.4;
        c.stroke();
      }
    footGrass(c, X - 180, ground(X - 180) + 11, 160, 6, 70, R, ['#6fc79a', '#3fa184', '#247f78']);
  }
  for (const [u, v, a, b, n, s] of [
    [-140, 18, 44, 4, 40, 0.8],
    [-84, 44, 22, 6, 26, 1],
    [16, 34, 18, 6, 22, 0.9],
    [-120, 60, 40, 8, 34, 1.15],
    [34, 74, 26, 6, 26, 1.2],
  ])
    drift(c, ...g(u, v), a, b, n, s, R);
  for (let i = 0; i < 26; i++) {
    const v = 14 + R() * 70;
    tuft(c, ...g(-190 + R() * 240, v), 0.5 + v * 0.008, R);
  }
}
// what belongs to the mill itself: the pole that turns its cap, roses, light on the stage
export function millTrim(c, { x, y, h }) {
  const R = rnd(626),
    w = h * 0.2;
  line(c, '#6b5272', 2.2, [x + w * 0.5, y - h * 0.8], [x + w * 1.62, y - h * 0.02]);
  line(c, '#b596a0', 0.8, [x + w * 0.5 - 0.7, y - h * 0.8], [x + w * 1.62 - 0.7, y - h * 0.02]);
  climber(
    c,
    [
      [x - w * 0.98, y],
      [x - w * 0.9, y - h * 0.09],
      [x - w * 0.7, y - h * 0.17],
      [x - w * 0.42, y - h * 0.2],
    ],
    120,
    8,
    0.95,
    R,
    0.22,
  );
  climber(
    c,
    [
      [x - w * 0.4, y],
      [x - w * 0.42, y - h * 0.13],
      [x - w * 0.12, y - h * 0.2],
      [x + w * 0.16, y - h * 0.15],
    ],
    60,
    4,
    0.8,
    R,
    0.26,
  );
}
export { shade, glow, lamp, post, halo, drift, tuft, rock, line };
