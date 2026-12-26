// The hill behind the mossy stream: the water comes down it from pool to pool, over many small falls, and goes on through the
// wood as the stream in front (wilds.js). Everything is in world units; the wood floor meets the hill's foot near y 612.
import { knoll } from './colony.js';
import { rnd, lerp, smooth, mix, rgba, vg, poly, N1, N2, curve, onLayer, fern, boulder } from './wilds.js';
import { clamp } from './util.js';

export const FOOT = 622; // above this line the water belongs to the hill
// the falls on the hill, top to bottom: x of the lip, its y, drop, half width of the water there
export const STEPS = [
  [7616, 318, 20, 10],
  [7576, 358, 20, 14],
  [7622, 400, 28, 17],
  [7666, 450, 20, 20],
  [7612, 494, 32, 25],
  [7552, 552, 20, 29],
  [7584, 598, 22, 37],
];
// narrower falls beside them, out of the same pool into the next: [which step, side, half width, how much higher it starts]
const SIDE = [
  [2, 1, 6, 3],
  [3, -1, 8, 2],
  [4, -1, 9, 4],
  [4, 1, 6, -3],
  [5, 1, 12, 2],
  [6, -1, 13, 3],
];
export const FALLS = [
  ...STEPS.map(([x, y, d, w]) => ({ x, y, d, w })),
  ...SIDE.map(([i, q, w, up]) => {
    const [x, y, d, W] = STEPS[i];
    return { x: x + q * (W + w + 9 + i * 2), y: y - up, d: d + up, w };
  }),
].sort((a, b) => a.y + a.d - b.y - b.d);
// the pools: level water from the foot of one fall to the lip of the next, wide enough for everything that falls into them
export const POOLS_H = STEPS.map(([x, y, d, w], i) => {
  const n = STEPS[i + 1] || [7584, 650, 0, 46],
    a = y + d - 4,
    b = n[1] + 5,
    xs = [
      x - w,
      x + w,
      n[0] - n[3],
      n[0] + n[3],
      ...FALLS.filter((f) => f.y + f.d === y + d || Math.abs(f.y - n[1]) < 6).flatMap((f) => [f.x - f.w, f.x + f.w]),
    ],
    l = Math.min(...xs) - 5 - i,
    r = Math.max(...xs) + 5 + i;
  return { x: (l + r) / 2, y: (a + b) / 2, rx: (r - l) / 2, ry: (b - a) / 2 };
});
// the middle of the water: straight down in a fall, across to the next lip in the pool
export const HILL_LINE = [
  [7612, 306],
  ...STEPS.flatMap(([x, y, d]) => [
    [x, y - 2],
    [x, y + d],
  ]),
];
export const hillWidth = (y) => {
  for (const p of POOLS_H) if (Math.abs(y - p.y) < p.ry) return p.rx;
  for (const [, a, d, w] of STEPS) if (y < a + d) return w * 1.3;
  return 46;
};
const pool = (c, p, k = 0) => {
  c.beginPath();
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * 6.2832,
      q = 1 + 0.045 * Math.sin(a * 3 + p.x) + 0.03 * Math.sin(a * 5 + p.y);
    const X = p.x + Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.7) * (p.rx + k) * q,
      Y = p.y + Math.sin(a) * (p.ry + k * 0.5);
    i ? c.lineTo(X, Y) : c.moveTo(X, Y);
  }
  c.closePath();
};
const curtain = (c, f, k = 0) => {
  const n = 8,
    A = [],
    B = [];
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * 2 - 1;
    A.push([f.x + u * (f.w + k), f.y - 1.5 * (1 - u * u) - k * 0.5 + 1.2 * Math.sin(u * 7 + f.x)]);
    B.unshift([f.x + u * (f.w * 1.12 + k), f.y + f.d + 2.5 * (1 - u * u)]);
  }
  poly(c, [...A, ...B]);
};
export function hillMask(c, k = 0) {
  for (const p of RUN) {
    pool(c, p, k);
    c.fill();
  }
  for (const f of RUN_FALLS) {
    curtain(c, f, k);
    c.fill();
  }
  for (const p of POOLS_H) {
    pool(c, p, k);
    c.fill();
  }
  for (const f of FALLS) {
    curtain(c, f, k);
    c.fill();
  }
}
// calm, deep pools with a lit far rim, and bright curtains that break into strands
export function hillWater(c, px) {
  c.save();
  c.filter = `blur(${5 * px}px)`;
  c.fillStyle = 'rgba(3,28,44,.72)';
  hillMask(c, 7);
  c.restore();
  STEPS.forEach((s, i) => {
    const p = POOLS_H[i],
      R = rnd(60 + i);
    c.fillStyle = vg(c, [
      [p.y - p.ry, '#5cb4d2'],
      [p.y - p.ry * 0.1, '#2f86ad'],
      [p.y + p.ry, '#1c5f8c'],
    ]);
    pool(c, p);
    c.fill();
    c.save();
    pool(c, p);
    c.clip();
    for (let k = 0; k < 7 + i; k++) {
      const y = p.y + (R() * 1.6 - 0.6) * p.ry,
        x = p.x + (R() * 1.7 - 0.85) * p.rx,
        w = p.rx * (0.12 + R() * 0.28);
      c.strokeStyle = `rgba(206,240,250,${0.25 + R() * 0.35})`;
      c.lineWidth = 0.7 + i * 0.09;
      c.beginPath();
      c.moveTo(x - w, y);
      c.quadraticCurveTo(x, y - 1.4, x + w, y);
      c.stroke();
    }
    c.restore();
  });
  for (const f of FALLS) {
    const R = rnd(Math.round(f.x * 3 + f.y));
    c.fillStyle = vg(c, [
      [f.y - 2, '#7cc4dd'],
      [f.y + f.d * 0.14, '#ffffff'],
      [f.y + f.d * 0.6, '#d3ecf6'],
      [f.y + f.d, '#f2fbff'],
    ]);
    curtain(c, f);
    c.fill();
    c.save();
    curtain(c, f);
    c.clip();
    for (let k = 0; k < 5 + f.w * 0.75; k++) {
      const u = R() * 2 - 1,
        x = f.x + u * f.w,
        w = 0.6 + R() * f.w * 0.075;
      c.fillStyle = R() < 0.62 ? 'rgba(58,134,176,.62)' : 'rgba(255,255,255,.9)';
      c.beginPath();
      c.moveTo(x - w, f.y + f.d * (0.02 + R() * 0.3));
      c.lineTo(x + w, f.y + f.d * 0.05);
      c.lineTo(x + w * 0.7 + u, f.y + f.d * (0.7 + R() * 0.35));
      c.closePath();
      c.fill();
    }
    c.restore();
    c.save();
    c.filter = `blur(${1.6 * px}px)`;
    c.fillStyle = 'rgba(244,252,255,.92)';
    const n = 4 + Math.round(f.w / 3);
    for (let k = 0; k <= n; k++) {
      const u = (k / n) * 2 - 1;
      c.beginPath();
      c.ellipse(
        f.x + u * f.w * 1.12,
        f.y + f.d + 2.2 * (1 - u * u) + R() * 1.5,
        2.2 + f.w * 0.09 + R() * 2,
        1.5 + f.w * 0.05 + R(),
        0,
        0,
        7,
      );
      c.fill();
    }
    c.filter = `blur(${5 * px}px)`;
    c.fillStyle = 'rgba(220,244,255,.3)';
    c.beginPath();
    c.ellipse(f.x, f.y + f.d - 2, f.w * 1.3, 4 + f.d * 0.2, 0, 0, 7);
    c.fill();
    c.restore();
  }
}
// the brook that feeds the hill: a second waterfall on the rocky mountain (FALL2) fills the first pool, and the water runs left
// along the slope from pool to pool, over a few low sills, to the first fall on the hill
export const FALL2 = { x: 8652, lip: 14, pool: 240, half: 15, foot: 21 };
const SILLS = [
  [8452, 263, 16, 30],
  [8258, 286, 14, 32],
  [8036, 304, 10, 32],
];
export const RUN_FALLS = SILLS.map(([x, y, d, w]) => ({ x, y, d, w }));
const RUN = [
  [8566, 251, 134, 18],
  [8356, 281, 124, 14],
  [8148, 301, 130, 12],
  [7822, 315, 228, 12],
].map(([x, y, rx, ry]) => ({ x, y, rx, ry }));
function brook(c, px) {
  c.save();
  c.filter = `blur(${5 * px}px)`;
  c.fillStyle = 'rgba(3,40,54,.42)';
  for (const p of RUN) {
    pool(c, p, 7);
    c.fill();
  }
  c.restore();
  RUN.forEach((p, i) => {
    const R = rnd(160 + i);
    c.fillStyle = vg(c, [
      [p.y - p.ry, '#9fe0f2'],
      [p.y - p.ry * 0.3, '#4aa9d0'],
      [p.y + p.ry, '#2473a6'],
    ]);
    pool(c, p);
    c.fill();
    c.strokeStyle = 'rgba(214,244,252,.34)';
    c.lineWidth = 1.2;
    c.stroke();
    c.save();
    pool(c, p);
    c.clip();
    for (let k = 0; k < p.rx * 0.3; k++) {
      const x = p.x + (R() * 2 - 1) * p.rx,
        y = p.y + (R() * 2 - 1) * p.ry,
        w = 7 + R() * 24;
      c.strokeStyle = `rgba(214,244,252,${0.25 + R() * 0.45})`;
      c.lineWidth = 0.7 + R() * 0.7;
      c.beginPath();
      c.moveTo(x - w, y);
      c.quadraticCurveTo(x, y - 1.2, x + w, y + 0.6);
      c.stroke();
    }
    c.restore();
  });
  for (const f of RUN_FALLS) {
    const R = rnd(Math.round(f.x));
    c.fillStyle = vg(c, [
      [f.y - 2, '#7cc4dd'],
      [f.y + f.d * 0.2, '#ffffff'],
      [f.y + f.d, '#e6f5fb'],
    ]);
    curtain(c, f);
    c.fill();
    c.save();
    curtain(c, f);
    c.clip();
    for (let k = 0; k < 16; k++) {
      const x = f.x + (R() * 2 - 1) * f.w;
      c.fillStyle = R() < 0.6 ? 'rgba(58,134,176,.6)' : 'rgba(255,255,255,.9)';
      c.fillRect(x, f.y + R() * 4, 0.7 + R(), f.d * (0.5 + R() * 0.5));
    }
    c.restore();
    c.save();
    c.filter = `blur(${1.5 * px}px)`;
    c.fillStyle = 'rgba(244,252,255,.92)';
    for (let k = 0; k <= 9; k++) {
      c.beginPath();
      c.ellipse(f.x + (k / 4.5 - 1) * f.w * 1.15, f.y + f.d + 1 + R() * 2, 3 + R() * 2, 2 + R(), 0, 0, 7);
      c.fill();
    }
    c.restore();
  }
}
const onRun = (x, y, m) =>
  RUN.some((p) => Math.abs(x - p.x) < p.rx + m && Math.abs(y - p.y) < p.ry + m * 0.5) ||
  RUN_FALLS.some((f) => Math.abs(x - f.x) < f.w + m && y > f.y - 8 && y < f.y + f.d + m * 0.5);
let TOP;
const top = () =>
  TOP ||
  (TOP = curve(
    [
      [6830, 640],
      [6960, 606],
      [7090, 556],
      [7210, 490],
      [7320, 414],
      [7420, 354],
      [7510, 312],
      [7580, 290],
      [7660, 280],
      [7780, 282],
      [7900, 276],
      [8030, 262],
      [8160, 252],
      [8290, 236],
      [8400, 216],
      [8490, 204],
      [8580, 210],
      [8700, 222],
      [8760, 230],
    ],
    10,
  ));
// the slope ends beside the cave's waterfall in a steep, stony shoulder: x of its edge at height y
const EDGE = [
    [215, 8690],
    [250, 8736],
    [330, 8752],
    [430, 8734],
    [540, 8696],
    [640, 8652],
    [720, 8630],
  ],
  edgeX = (y) => {
    for (let i = 1; i < EDGE.length; i++)
      if (y <= EDGE[i][0])
        return lerp(EDGE[i - 1][1], EDGE[i][1], clamp((y - EDGE[i - 1][0]) / (EDGE[i][0] - EDGE[i - 1][0]))) + 5 * (N1(y * 0.05) - 0.5);
    return 8630;
  };
export const hillTop = (x) => {
  const P = top();
  if (x <= P[0][0]) return 660;
  for (let i = 1; i < P.length; i++)
    if (x <= P[i][0]) {
      const [a, b] = [P[i - 1], P[i]];
      return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])) + 7 * (N1(x * 0.03) - 0.5);
    }
  return 660;
};
// mossy stones: a pair holding every lip, some in the water, the rest strewn over the slope [x, foot y, width, height]
export const hillStones = () => {
  const R = rnd(7117),
    L = [],
    free = (x, y, w) => FALLS.every((f) => Math.abs(x - f.x) > f.w + w * 0.4 || y < f.y - 3 || y > f.y + f.d + 14);
  for (const f of FALLS)
    for (const q of [-1, 1]) {
      const s = 0.6 + (f.y - 318) / 420,
        a = (25 + R() * 14) * s * (f.w < 14 && f.y > 380 ? 0.8 : 1),
        x = f.x + q * (f.w + a * 0.42);
      if (free(x, f.y + f.d - 2, a)) L.push([x, f.y + f.d - 1, a, Math.min(a * 0.92, f.d * 0.86 + 5 * s)]);
    }
  POOLS_H.forEach((p, i) => {
    const s = 0.62 + i * 0.12;
    for (const q of [-1, 1]) {
      const a = (40 + R() * 22) * s;
      L.push([p.x + q * (p.rx + a * 0.3), p.y + p.ry * 0.5, a, a * 0.52]);
      const b = (30 + R() * 18) * s;
      L.push([p.x + q * (p.rx + a * 0.62 + b * 0.3), p.y + p.ry + 7 * s, b, b * 0.55]);
    }
    for (let k = 0; k < 9; k++) {
      const u = -0.86 + k * 0.215 + (R() - 0.5) * 0.08,
        w = (11 + R() * 9) * s,
        x = p.x + u * p.rx,
        y = p.y + p.ry * (0.72 + 0.34 * Math.sqrt(1 - u * u)) + 2,
        e = R();
      if (e < 0.8 && free(x, y + 4, w * 1.3) && i < 6) L.push([x, y, w, w * 0.5]);
    }
  });
  for (let i = 0; i < 86; i++) {
    const x = 6930 + R() * 1360,
      u = R(),
      v = R(),
      t = hillTop(x),
      y = lerp(t + 14, 618, Math.pow(u, 0.8));
    const w = (13 + v * v * 62) * lerp(0.5, 1.05, clamp((y - 310) / 300));
    if (t > 596 || Math.abs(x - lineX(y)) < hillWidth(y) + 30 + w * 0.5) continue;
    L.push([x, y, w, w * (0.46 + R() * 0.12)]);
  }
  // the new slope to the right: stones that hold the brook's sills and its lower bank, then bigger ones down the shoulder
  const N = L.filter(([x, y]) => x < 7790 || y < 0),
    Q = rnd(8119);
  for (const f of RUN_FALLS)
    for (const q of [-1, 1]) {
      const a = 30 + Q() * 12;
      N.push([f.x + q * (f.w + a * 0.42), f.y + f.d, a, a * 0.62]);
    }
  RUN.forEach((p, i) => {
    for (let x = p.x - p.rx * 0.94; x < p.x + p.rx * 0.94;) {
      const w = 12 + Q() * 26,
        u = (x + w / 2 - p.x) / p.rx,
        y = p.y + p.ry * (0.75 + 0.35 * Math.sqrt(Math.max(0, 1 - u * u))) + 4 + w * 0.1;
      if (Q() < 0.72 && !RUN_FALLS.some((f) => Math.abs(x + w / 2 - f.x) < f.w + w * 0.6) && Math.abs(x - 7616) > 40)
        N.push([x + w / 2, y, w, w * 0.52]);
      x += w * (0.8 + Q() * 1.1);
    }
  });
  for (let i = 0; i < 120; i++) {
    const y = 330 + Q() * 292,
      x = 7760 + Q() * (edgeX(y) - 7790),
      v = Q(),
      w = (15 + v * v * 70) * lerp(0.6, 1.1, clamp((y - 330) / 280));
    if (N.some((b) => Math.hypot(b[0] - x, (b[1] - y) * 1.6) < (b[2] + w) * 0.42)) continue;
    N.push([x, y, w, w * (0.48 + Q() * 0.14)]);
  }
  for (const [x, y, w, h] of [
    [8722, 268, 54, 34],
    [8742, 336, 62, 44],
    [8716, 420, 84, 56],
    [8690, 512, 96, 62],
    [8646, 606, 110, 66],
    [8588, 236, 34, 20],
    [8702, 244, 44, 28],
  ])
    N.push([x, y, w, h]);
  return N.sort((a, b) => a[1] - b[1]);
};
const lineX = (y) => {
  const P = HILL_LINE;
  if (y <= P[0][1]) return P[0][0];
  for (let i = 1; i < P.length; i++) if (y <= P[i][1]) return lerp(P[i - 1][0], P[i][0], (y - P[i - 1][1]) / (P[i][1] - P[i - 1][1]));
  return P[P.length - 1][0];
};
// the hill's outline alone (what stands in front of the high cliff's waterfall)
export const hillPath = (k) => {
  k.beginPath();
  for (let x = 6830; x <= 8690; x += 8) k.lineTo(x, hillTop(x));
  k.lineTo(8690, 760);
  k.lineTo(6830, 760);
  k.closePath();
};
// the hill with its own water and stones, veiled in the moonlit mist toward the top
export function paintHill(c, view, px) {
  if (view[1] < 6800 || view[0] > 8900) return;
  onLayer(
    c,
    (k) => {
      const P = [];
      for (let x = 6830; x <= 8690; x += 8) P.push([x, hillTop(x)]);
      const shape = () => {
        k.beginPath();
        P.forEach(([x, y], i) => (i ? k.lineTo(x, y) : k.moveTo(x, y)));
        for (let y = 222; y <= 760; y += 8) k.lineTo(edgeX(y), y);
        k.lineTo(6830, 760);
        k.closePath();
      };
      k.fillStyle = vg(k, [
        [310, '#5fa85c'],
        [430, '#2f8a55'],
        [600, '#1f7552'],
      ]);
      shape();
      k.fill();
      k.save();
      shape();
      k.clip();
      // folds of the slope: soft terraces of light and shade falling away from the water
      const R = rnd(313);
      k.filter = `blur(${7 * px}px)`;
      for (let i = 0; i < 40; i++) {
        const x = 6900 + R() * 1400,
          y = lerp(hillTop(x), 620, 0.08 + R() * 0.9),
          w = 60 + R() * 130,
          s = x < 7600 ? -1 : 1;
        k.fillStyle = R() < 0.5 ? 'rgba(178,230,96,.32)' : 'rgba(6,60,62,.4)';
        k.save();
        k.translate(x, y);
        k.rotate(s * 0.42);
        k.beginPath();
        k.ellipse(0, 0, w, 7 + R() * 9, 0, 0, 7);
        k.fill();
        k.restore();
      }
      {
        const Q = rnd(717);
        for (let i = 0; i < 46; i++) {
          const x = 7760 + Q() * 960,
            y = lerp(hillTop(x) + 40, 630, Q()),
            w = 50 + Q() * 120;
          k.fillStyle = Q() < 0.5 ? 'rgba(178,230,96,.3)' : 'rgba(6,60,62,.42)';
          k.save();
          k.translate(x, y);
          k.rotate(-0.1 + 0.5 * smooth(8350, 8720, x));
          k.beginPath();
          k.ellipse(0, 0, w, 7 + Q() * 10, 0, 0, 7);
          k.fill();
          k.restore();
        }
        k.filter = `blur(${20 * px}px)`;
        k.strokeStyle = 'rgba(6,44,66,.55)';
        k.lineWidth = 56;
        k.beginPath();
        for (let y = 280; y <= 700; y += 20) {
          const x = edgeX(y) - 6;
          y === 280 ? k.moveTo(x, y) : k.lineTo(x, y);
        }
        k.stroke();
      }
      k.filter = `blur(${12 * px}px)`;
      k.strokeStyle = 'rgba(4,48,58,.6)';
      k.lineWidth = 74;
      k.beginPath();
      HILL_LINE.forEach(([x, y], i) => (i ? k.lineTo(x, y + 8) : k.moveTo(x, y + 8)));
      k.stroke();
      k.filter = 'none';
      for (let i = 0; i < 3600; i++) {
        const x = 6860 + R() * 1490,
          u = R(),
          y = lerp(hillTop(x), 640, u),
          q = R(),
          h = lerp(2, 6, u) * (0.7 + R());
        k.strokeStyle = q < 0.55 ? `rgba(176,228,96,${0.1 + 0.3 * N2(x * 0.014, y * 0.03)})` : 'rgba(6,66,60,.3)';
        k.lineWidth = 0.9 + u;
        k.beginPath();
        k.moveTo(x, y);
        k.quadraticCurveTo(x, y - h * 0.6, x + (q - 0.4) * h, y - h);
        k.stroke();
      }
      {
        const Q = rnd(718);
        for (let i = 0; i < 2300; i++) {
          const x = 7800 + Q() * 960,
            u = Q(),
            y = lerp(hillTop(x), 640, u),
            q = Q(),
            h = lerp(2.4, 6.5, u) * (0.7 + Q());
          k.strokeStyle = q < 0.55 ? `rgba(176,228,96,${0.12 + 0.32 * N2(x * 0.014, y * 0.03)})` : 'rgba(6,66,60,.3)';
          k.lineWidth = 0.9 + u;
          k.beginPath();
          k.moveTo(x, y);
          k.quadraticCurveTo(x, y - h * 0.6, x + (q - 0.4) * h, y - h);
          k.stroke();
        }
      }
      k.restore();
      k.strokeStyle = 'rgba(214,250,160,.7)';
      k.lineWidth = 2;
      k.beginPath();
      P.forEach(([x, y], i) => (i ? k.lineTo(x, y + 1) : k.moveTo(x, y + 1)));
      k.stroke();
      hillWater(k, px);
      const F = rnd(99),
        items = [],
        late = hillStones()
          .map((b) => [b[1], b])
          .filter(([y, b]) => {
            const n = b[0] > 7660 && RUN.some((p) => Math.abs(b[0] - p.x) < p.rx + 10 && Math.abs(y - p.y) < p.ry + 24);
            if (!n) items.push([y, () => (b[0] > 7800 ? knoll : boulder)(k, b)]);
            return n;
          });
      for (let i = 0; i < 44; i++) {
        const x = 6960 + F() * 1300,
          y = lerp(hillTop(x) + 20, 616, F()),
          h = lerp(16, 40, clamp((y - 330) / 280)) * (0.8 + F() * 0.5),
          sd = i * 17 + 3;
        if (hillTop(x) > 590 || x > 7790 || Math.abs(x - lineX(y)) < hillWidth(y) + h * 0.7) continue;
        items.push([y, () => fern(k, x, y, h, rnd(sd), 0.12)]);
      }
      {
        const Q = rnd(719);
        for (let i = 0; i < 60; i++) {
          const y = 310 + Q() * 306,
            x = 7790 + Q() * (edgeX(y) - 7820),
            h = lerp(17, 42, clamp((y - 330) / 280)) * (0.8 + Q() * 0.5),
            sd = i * 13 + 5;
          if (y < hillTop(x) + 30 || onRun(x, y, h * 0.6)) continue;
          items.push([y, () => fern(k, x, y, h, rnd(sd), 0.12)]);
        }
      }
      items.sort((a, b) => a[0] - b[0]).forEach((f) => f[1]());
      k.save();
      k.globalCompositeOperation = 'source-atop';
      k.fillStyle = vg(k, [
        [250, 'rgba(112,196,214,.62)'],
        [400, 'rgba(104,188,206,.36)'],
        [540, 'rgba(100,190,200,.16)'],
        [622, 'rgba(100,190,200,0)'],
      ]);
      k.fillRect(6700, 100, 2200, 640);
      k.restore();
      // the brook lies clear of the mist, with the stones along it
      onLayer(
        k,
        (b) => {
          brook(b, px);
          late.forEach(([, s]) => (s[0] > 7800 ? knoll : boulder)(b, s));
          b.save();
          b.globalCompositeOperation = 'source-atop';
          b.fillStyle = 'rgba(104,188,206,.24)';
          b.fillRect(6700, 100, 2200, 640);
          b.restore();
        },
        (b) => {
          b.fillStyle = '#000';
          b.fillRect(6700, -420, 2200, 1700);
        },
      );
    },
    (k) => {
      // it fades into the floor, lower down on the right where the mountain's foot is
      const m = document.createElement('canvas');
      m.width = 1100;
      m.height = 850;
      const q = m.getContext('2d');
      q.setTransform(0.5, 0, 0, 0.5, -3350, 210);
      for (let x = 6700; x < 8900; x += 4) {
        const d = 70 * smooth(8300, 8460, x);
        q.fillStyle = vg(q, [
          [600 + d, '#000'],
          [650 + d, 'rgba(0,0,0,0)'],
        ]);
        q.fillRect(x, -420, 4, 1700);
      }
      k.drawImage(m, 6700, -420, 2200, 1700);
    },
  );
}
