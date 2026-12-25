// The whole mountain, a night cap whose tip droops toward the moon, more than three screens high, with the way up (baking only: layer
// "peak"). It stands behind the wood and the hill of the main layer and carries the ground on to the right end of the level.
import { mk, rnd, lerp, clamp, smooth, mix, vg, hg, poly, N1, curve, fern, boulder, soften } from './wilds.js';
import { shelf, vine, cragItems } from './crag.js';
import { rockBody } from './peak.js';
import { capLamp } from './caplamp.js';
import { warm } from './night.js';
import { clumps } from './wilds.js';
import { halo, line, drift } from './yard.js';
import { bigTree } from './bigtree.js';
import { footGrass, bushy } from './props.js';
import {
  FL,
  WALKED as P0,
  wide as H,
  BRIDGES,
  BRIDGE_BOX,
  POSTS,
  LAMP,
  HUT,
  BELL,
  TERRACE,
  RESTING,
  nearest,
  beside,
} from './climbplan.js';
const TAU = 6.2832,
  U = 6.4;
const RINGS = [
    [-2620, 8, 8480, 0],
    [-2470, 84, 8650, 0.2],
    [-2230, 178, 8880, 0.42],
    [-2000, 236, 9000, 0.54],
    [-1780, 296, 9076, 0.64],
    [-1500, 384, 9150, 0.74],
    [-1254, 470, 9200, 0.82],
    [-1115, 590, 9220, 0.88],
    [-880, 690, 9236, 0.94],
    [-690, 770, 9240, 0.99],
    [-600, 930, 9240, 1.03],
    [-380, 1040, 9236, 1.07],
    [-190, 1170, 9230, 1.1],
    [60, 1420, 9226, 1.13],
    [260, 1720, 9220, 1.16],
    [500, 2040, 9220, 1.18],
    [800, 2420, 9220, 1.2],
  ],
  RIB = [1.14, 0.78, 1.05, 0.76, 1.1, 0.84];
export const TURNS = [
  [10180, 10440, 398, 44, 51],
  [8330, 8560, -246, 42, 52],
  [9662, 10032, -738, 52, 53],
  [8780, 8960, -1286, 36, 54],
  [9320, 9480, -1650, 32, 55],
  [8800, 8930, -1972, 28, 56],
];
// the beds of the falls: over them runs the living water (climb.js)
function bed(c, f) {
  warm(() => {
    c.fillStyle = '#2f6fb6';
    poly(c, [
      [f.x - f.half, f.lip],
      [f.x + f.half, f.lip],
      [f.x + f.foot, f.pool],
      [f.x - f.foot, f.pool],
    ]);
    c.fill();
  });
}
const basin = (c, x, y, rx, sd, gap) => {
  const R = rnd(sd),
    ry = rx * 0.13;
  c.fillStyle = 'rgba(8,24,56,.5)';
  c.beginPath();
  c.ellipse(x, y + 8, rx + 14, ry + 12, 0, 0, TAU);
  c.fill();
  warm(() => {
    c.fillStyle = vg(c, [
      [y - ry, '#a6def6'],
      [y + ry, '#2f74b8'],
    ]);
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, TAU);
    c.fill();
  });
  for (let i = 0; i < 12; i++) {
    const u = -1 + i / 5.6,
      X = x + u * rx,
      w = 24 + R() * 26;
    if (Math.abs(X - gap[0]) > gap[1]) boulder(c, [X, y + ry * (0.8 + 0.5 * Math.sqrt(Math.max(0, 1 - u * u))) + 5, w, w * 0.6]);
  }
};
// the way: a ledge cut into the rock, turf hanging over its edge, a pale trail on top
function path(c0) {
  const c = c0;
  c.save();
  c.beginPath();
  c.rect(6000, -4000, 6000, 4624);
  c.clip();
  ledge(c);
  c.restore();
}
// down on the ground it is an ordinary trail in the grass
const DOWN = curve(
    [
      [9840, 598],
      [9700, 650],
      [9520, 696],
      [9330, 742],
      [9240, 806],
      [9226, 890],
      [9270, 1000],
      [9360, 1230],
    ],
    14,
  ),
  broad = (y) => 15 + Math.max(0, y - 600) * 0.1,
  nearTrail = (x, y) => Math.min(...DOWN.map((p) => Math.hypot(p[0] - x, (p[1] - y) * 1.6)));
function trail(c) {
  const L = (q, d) => {
    const A = [],
      B = [];
    DOWN.forEach(([x, y], i) => {
      const a = DOWN[Math.max(0, i - 1)],
        b = DOWN[Math.min(DOWN.length - 1, i + 1)],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        nx = -(b[1] - a[1]) / l,
        ny = (b[0] - a[0]) / l,
        w = broad(y) * q * (1 + 0.16 * (N1(i * 0.6) - 0.5));
      A.push([x + nx * w, y + ny * w * 0.6 + d]);
      B.unshift([x - nx * w, y - ny * w * 0.6 + d]);
    });
    return [...A, ...B];
  };
  c.save();
  c.filter = `blur(${3 * c.getTransform().a}px)`;
  c.fillStyle = 'rgba(6,50,66,.55)';
  poly(c, L(1.25, 5));
  c.fill();
  c.restore();
  warm(() => {
    c.fillStyle = vg(c, [
      [600, '#c3d2ee'],
      [760, '#9fb4dc'],
      [1000, '#5f7db4'],
      [1210, '#2f4f88'],
    ]);
    poly(c, L(1, 0));
    c.fill();
    const R = rnd(31);
    for (let i = 0; i < 215; i++) {
      const [x, y] = DOWN[Math.floor(R() * DOWN.length)],
        w = broad(y);
      c.fillStyle = R() < 0.5 ? 'rgba(80,106,166,.5)' : 'rgba(226,236,255,.45)';
      c.beginPath();
      c.ellipse(x + (R() - 0.5) * w * 1.5, y + (R() - 0.5) * w, w * 0.14 + R() * 4, w * 0.07 + R() * 2, 0, 0, TAU);
      c.fill();
    }
  });
  const R = rnd(99);
  for (let i = 0; i < DOWN.length; i += 2)
    for (const q of [-1, 1])
      footGrass(c, DOWN[i][0] + q * broad(DOWN[i][1]) * 1.3, DOWN[i][1] + 3, 22, 7 + (DOWN[i][1] - 600) * 0.03, 6, R);
}
function ledge(c) {
  const n = P0.length,
    tang = (i) => {
      const a = P0[Math.max(0, i - 1)],
        b = P0[Math.min(n - 1, i + 1)],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    };
  const band = (a, b) => [...P0.map(([x, y], i) => [x, y + a(i) * H(y)]), ...P0.map(([x, y], i) => [x, y + b(i) * H(y)]).reverse()];
  const st = (w, col, dy) => {
    c.strokeStyle = col;
    c.lineCap = c.lineJoin = 'round';
    for (let i = 1; i < n; i++) {
      const h = H(P0[i][1]);
      c.lineWidth = w * h;
      c.beginPath();
      c.moveTo(P0[i - 1][0], P0[i - 1][1] + dy * h);
      c.lineTo(P0[i][0], P0[i][1] + dy * h);
      c.stroke();
    }
  };
  warm(() => {
    st(74, 'rgba(12,30,86,.10)', 44);
    st(56, '#142b63', 26);
  });
  st(40, '#1b6650', 14);
  {
    const R = rnd(808);
    for (let i = 1; i < n; i++)
      for (let k = 0; k < 4; k++) {
        const u = R(),
          x = lerp(P0[i - 1][0], P0[i][0], u),
          y = lerp(P0[i - 1][1], P0[i][1], u),
          h = H(y);
        c.fillStyle = R() < 0.5 ? '#1b6650' : '#23785a';
        c.beginPath();
        c.ellipse(x, y + 32 * h, (7 + R() * 9) * h, (10 + R() * 18) * h, 0, 0, TAU);
        c.fill();
      }
  }
  st(36, '#56ac50', 4);
  warm(() => {
    st(24, '#8fa5cf', 1);
    st(20, '#c3d2ee', -1);
  });
  {
    const R = rnd(909);
    warm(() => {
      for (let i = 1; i < n; i++)
        for (let k = 0; k < 3; k++) {
          const x = lerp(P0[i - 1][0], P0[i][0], R()),
            y = lerp(P0[i - 1][1], P0[i][1], R()),
            h = H(y);
          c.fillStyle = R() < 0.5 ? 'rgba(112,136,188,.7)' : 'rgba(238,244,255,.8)';
          c.beginPath();
          c.ellipse(x + (R() - 0.5) * 8, y + (R() - 0.5) * 12 * h, (3 + R() * 4) * h, (1.6 + R() * 1.6) * h, 0, 0, TAU);
          c.fill();
        }
    });
  }
  // steps where it gets steep
  warm(() => {
    for (let i = 2; i < n - 1; i += 1) {
      const [tx, ty] = tang(i);
      if (Math.abs(ty) < 0.5) continue;
      const [x, y] = P0[i],
        h = H(y);
      for (const o of [0, 0.5]) {
        const X = x + (P0[i + 1][0] - x) * o,
          Y = y + (P0[i + 1][1] - y) * o;
        c.strokeStyle = '#4f659c';
        c.lineWidth = 3.4 * h;
        c.beginPath();
        c.moveTo(X - 13 * h, Y + 4 * h);
        c.lineTo(X + 13 * h, Y + 4 * h);
        c.stroke();
        c.strokeStyle = '#eef4ff';
        c.lineWidth = 1.6 * h;
        c.beginPath();
        c.moveTo(X - 13 * h, Y);
        c.lineTo(X + 13 * h, Y);
        c.stroke();
      }
    }
  });
  const R = rnd(77);
  for (let i = 3; i < n - 3; i += 2) {
    const [x, y] = P0[i];
    if (Math.abs(tang(i)[1]) < 0.62) footGrass(c, x, y + 20 * H(y), 60, 13, 7, R); // on steep stretches it would hide the steps
    // a vine now and then, where it doesn't hang over the next turn of the way
    const over = P0.some(([a, b]) => Math.abs(a - x) < 26 && b > y + 24 && b < y + 150);
    if (R() < 0.16 && !over) vine(c, x, y + 26, 40 + R() * 60, R);
    if (R() < 0.1 && Math.abs(tang(i)[1]) < 0.5) drift(c, x, y + 18, 34, 5, 9, 1.9, R);
  }
}
// turf hanging over its edge, from the left end to u (-1 .. 1)
function lip(c, to) {
  const { x, y, rx, ry } = TERRACE,
    R = rnd(2416);
  for (let i = 0; i < 46; i++) {
    const u = -1 + (i / 45) * 2;
    if (u > to) break;
    c.fillStyle = R() < 0.5 ? '#1b6650' : '#23785a';
    c.beginPath();
    c.ellipse(x + u * rx * 0.97, y + 9 + ry * 1.3 * Math.sqrt(1 - u * u * 0.98), 4 + R() * 5, 5 + R() * 11, 0, 0, TAU);
    c.fill();
  }
}
// the terrace at the very top: a round of turf on a thick lip of rock, where the bell stands. The stairs come up over its edge
function terrace(c) {
  const { x, y, rx, ry } = TERRACE,
    R = rnd(2417),
    disc = (col, a, b, d) => {
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(x, y + d, a, b, 0, 0, TAU);
      c.fill();
    };
  warm(() => {
    disc('rgba(12,30,86,.16)', rx * 0.98, ry * 3, 26);
    disc('#142b63', rx * 0.95, ry * 1.9, 17);
  });
  disc('#1b6650', rx, ry * 1.35, 9);
  lip(c, 1);
  disc('#56ac50', rx, ry * 1.1, 1);
  for (let i = 0; i < 90; i++) {
    const a = R() * Math.PI * 2;
    footGrass(c, x + Math.cos(a) * rx * 0.94, y + 3 + Math.sin(a) * ry * 0.95, 10, 4 + R() * 5, 1, R);
  }
}
// trodden ground from the top step to the bell, over the end of the stairs
function landing(c) {
  const { x, y, rx, ry } = TERRACE,
    R = rnd(2418);
  lip(c, 0.5);
  warm(() => {
    for (const [col, a, b, d] of [
      ['#8fa5cf', rx * 0.79, ry * 0.72, 1.5],
      ['#c3d2ee', rx * 0.77, ry * 0.64, 0],
    ]) {
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(x + 3, y + d, a, b, 0, 0, TAU);
      c.fill();
    }
    for (let i = 0; i < 34; i++) {
      const a = R() * TAU,
        d = Math.sqrt(R());
      c.fillStyle = R() < 0.5 ? 'rgba(112,136,188,.6)' : 'rgba(238,244,255,.8)';
      c.beginPath();
      c.ellipse(x + 3 + Math.cos(a) * d * rx * 0.72, y + Math.sin(a) * d * ry * 0.55, 2 + R() * 3, 1 + R(), 0, 0, TAU);
      c.fill();
    }
  });
  bushy(c, x - rx * 0.86, y + 4, 17, 0.2, 2417, 1);
  footGrass(c, x - rx * 0.4, y + ry + 3, 70, 9, 9, R);
  vine(c, x - rx * 0.55, y + ry + 6, 52, R);
  vine(c, x - rx * 0.1, y + ry + 8, 34, R);
}
// a hanging bridge of planks over a fall
function bridge(c, [x0, y0, x1, y1]) {
  const S = (u, d) => [lerp(x0, x1, u), lerp(y0, y1, u) + 26 * Math.sin(Math.PI * u) + d],
    n = Math.round((x1 - x0) / 11);
  for (let i = 0; i <= n; i++) {
    const [x, y] = S(i / n, 0);
    warm(() => {
      c.fillStyle = i % 3 ? '#8b6b58' : '#a5836a';
      c.fillRect(x - 5, y - 4, 9, 11);
      c.fillStyle = 'rgba(255,226,186,.5)';
      c.fillRect(x - 5, y - 4, 9, 2.4);
      c.fillStyle = '#3a2f4c';
      c.fillRect(x - 5, y + 7, 9, 3);
    });
  }
  for (const d of [-40, -20]) {
    const L = [];
    for (let i = 0; i <= 20; i++) L.push(S(i / 20, d));
    line(c, '#caa888', 3, ...L);
  }
  for (let i = 0; i <= n; i += 3) line(c, '#caa888', 2, S(i / n, 0), S(i / n, -40));
  for (const u of [0, 1]) {
    const [x, y] = S(u, 0);
    warm(() => {
      line(c, '#4a3546', 11, [x, y + 14], [x, y - 54]);
      line(c, '#a07a68', 5, [x - 2, y + 12], [x - 2, y - 53]);
    });
  }
}
// where the bell hangs, at the very top under the tip (the bell itself swings: climb.js)
const bell = (c, x, y, s) =>
  warm(() => {
    line(c, '#4a3546', 9 * s, [x - 30 * s, y], [x - 30 * s, y - 88 * s]);
    line(c, '#4a3546', 9 * s, [x + 30 * s, y], [x + 30 * s, y - 88 * s]);
    line(c, '#6b5062', 10 * s, [x - 44 * s, y - 86 * s], [x + 44 * s, y - 92 * s]);
    halo(c, x, y - 58 * s, 90 * s, 0.4);
  });
export function paintHighMountain(c, [X0, X1]) {
  const k = c.getTransform().a,
    R = rnd(31);
  // the mountain
  warm(() => {
    c.fillStyle = '#1f4690';
    poly(c, [
      ...RINGS.slice(1, 9)
        .reverse()
        .map(([y, r, x]) => [x - r * 0.93, y]),
      ...RINGS.slice(1, 9).map(([y, r, x]) => [x + r * 0.8, y]),
    ]);
    c.fill();
  });
  warm(() =>
    soften(
      c,
      (q) => {
        // two ridges near the tip don't quite meet: rock behind the gap
        q.fillStyle = '#5c8bd2';
        poly(q, [
          [8640, -2390],
          [8688, -2229],
          [8740, -2210],
          [8705, -2310],
        ]);
        q.fill();
        q.save();
        q.scale(U, U);
        rockBody(
          q,
          RINGS.map(([y, r, x, t]) => [y / U, r / U, x / U, t]),
          18,
          RIB,
          77,
          0.42,
        );
        q.restore();
        // it sinks into the blue of the wood at its foot, most of all on the side that looks out behind the stream
        q.globalCompositeOperation = 'source-atop';
        q.fillStyle = vg(q, [
          [-1000, 'rgba(18,56,116,0)'],
          [-150, 'rgba(18,60,116,.5)'],
          [500, 'rgba(18,70,116,.76)'],
          [760, 'rgba(26,96,130,.8)'],
        ]);
        q.fillRect(6000, -1000, 7000, 2400);
        q.globalCompositeOperation = 'source-over';
      },
      { blur: 11, melt: 0.78, size: 74, ink: 0.14 },
    ),
  );
  // the dark gully of the water
  c.save();
  c.filter = `blur(${26 * k}px)`;
  warm(() => {
    c.fillStyle = 'rgba(10,26,78,.6)';
    for (const f of FL) {
      poly(c, [
        [f.x - f.half * 1.5, f.lip - 14],
        [f.x + f.half * 1.5, f.lip - 14],
        [f.x + f.foot * 1.8, f.pool + 10],
        [f.x - f.foot * 1.8, f.pool + 10],
      ]);
      c.fill();
    }
  });
  c.restore();
  for (const [x0, x1, y, d, s] of [
    [8960, 9150, -2030, 26, 1],
    [9210, 9390, -1430, 30, 2],
    [8790, 8900, -1560, 24, 3],
    [9420, 9620, -1170, 32, 4],
    [8680, 8880, -900, 34, 5],
    [9400, 9600, -770, 32, 6],
    [8300, 8520, -520, 38, 7],
    [9700, 9960, -470, 40, 8],
    [9240, 9440, -330, 36, 9],
    [10020, 10280, -170, 40, 10],
    [8060, 8300, -60, 38, 11],
    [9500, 9760, -60, 38, 12],
    [10420, 10700, 130, 40, 13],
    [9080, 9240, 330, 36, 14],
    [9700, 9950, 420, 38, 15],
    [10660, 10960, 420, 42, 16],
  ]) {
    shelf(c, x0, x1, y, d, s, k, false);
    for (let i = 0; i < 3; i++) vine(c, lerp(x0 + 14, x1 - 14, R()), y + d * 0.5, 40 + R() * 70, R);
    fern(c, lerp(x0 + 30, x1 - 30, R()), y + 8, 40 + R() * 24, rnd(s), 0.1);
  }
  for (const [x, y, q] of [
    [9320, -325, 46],
    [9610, -1165, 40],
    [9880, -465, 54],
    [8400, -515, 50],
    [10560, 135, 60],
    [10180, -165, 52],
    [10820, 425, 64],
    [9270, -1425, 34],
    [8840, -1555, 30],
    [8760, -895, 44],
    [9480, -765, 40],
    [9620, -55, 50],
    [9790, 425, 56],
  ]) {
    bushy(c, x, y, q, 0.2, Math.round(x * 3), 1);
    bushy(c, x + q * 1.1, y + 4, q * 0.66, 0.35, Math.round(x * 7), 0);
  }
  for (const [x0, x1, y, d, q] of TURNS) shelf(c, x0, x1, y, d, q, k, false);
  terrace(c);
  path(c);
  landing(c);
  // flat stones from the way to the steps of the hut
  warm(() => {
    const Q = rnd(12);
    for (const [x, y, w] of [
      [9716, -727, 15],
      [9741, -722, 14],
      [9765, -724, 15],
      [9790, -719, 14],
      [9812, -724, 24],
    ]) {
      c.fillStyle = '#1c3a6c';
      c.beginPath();
      c.ellipse(x, y + 2.6, w * 0.98, 6.6, 0, 0, TAU);
      c.fill();
      c.fillStyle = mix('#dfe9fb', '#a9bde4', Q());
      c.beginPath();
      c.ellipse(x, y, w * 0.94, 5.6, 0, 0, TAU);
      c.fill();
    }
  });
  {
    const B = rnd(4004);
    for (let i = 6; i < P0.length - 4; i += 5) {
      const [x, y] = P0[i],
        w = 16 + B() * 26,
        hut = Math.hypot(x - HUT.x, y - HUT.y) < 150;
      if (Math.abs(x - 8960) < 130 && y > -700 && y < 0) continue;
      // stones on the lower side, bushes on the upper one, both clear of the steps; none where the stairs reach the terrace
      const [nx, ny] = beside(i),
        along = (d) => [-ny * d, nx * d],
        far = Math.abs(nx),
        [sx, sy] = along((B() - 0.5) * 60 * (1 - far)),
        d = 26 + far * w * 0.6,
        top = y < -2300;
      if (!hut && !top) boulder(c, [x - nx * d + sx, y - ny * d + sy + far * w * 0.2, w, w * 0.62]);
      if (B() < 0.35) {
        const r = 18 + B() * 14,
          [bx, by] = along((B() - 0.5) * 80 * (1 - far)),
          e = 14 + far * r * 1.3;
        if (!hut && !top) bushy(c, x + nx * e + bx, y + ny * e + by, r, 0.3, i, i % 3);
      }
    }
  }
  basin(c, 9040, -668, 120, 3, [9000, 42]);
  basin(c, 8970, -262, 128, 4, [8936, 50]);
  bed(c, FL[0]);
  bed(c, FL[1]);
  // the notch where the water comes out of the rock
  for (const q of [-1, 1]) boulder(c, [FL[0].x + q * 44, FL[0].lip + 12, 58, 40]);
  // ground to the right of what exists today
  const gy = (x) => 606 + 14 * N1(x * 0.004);
  {
    const L = [[8980, 1300]];
    for (let x = 8980; x <= 11700; x += 12) L.push([x, gy(x)]);
    L.push([11700, 1300]);
    c.fillStyle = vg(c, [
      [600, '#3f8f58'],
      [720, '#2a7a52'],
      [960, '#0f5048'],
      [1210, '#08323c'],
    ]);
    poly(c, L);
    c.fill();
  }
  trail(c);
  // a hem of bushes and stones where the rock comes out of the ground, a little mist over it
  {
    const Q = rnd(5077);
    for (let x = 9080; x < 11000; x += 34 + Q() * 40) {
      const y = gy(x) + 4 + Q() * 12,
        near = Math.abs(x - 9860) < 90;
      if (Q() < 0.62 && !near) bushy(c, x, y, 26 + Q() * 34, 0.35, Math.round(x), Q() < 0.3 ? 1 : 0);
      else boulder(c, [x, y + 6, 46 + Q() * 60, 30 + Q() * 26]);
    }
    c.fillStyle = vg(c, [
      [480, 'rgba(120,200,214,0)'],
      [610, 'rgba(120,200,214,.2)'],
      [720, 'rgba(120,200,214,0)'],
    ]);
    c.fillRect(8980, 480, 2700, 240);
  }
  const S = rnd(616),
    it = cragItems(c, () => true, true);
  for (let i = 0; i < 74; i++) {
    const y = 660 + Math.pow(S(), 0.9) * 400,
      w = 50 + S() * 90 + (y - 640) * 0.3,
      x = 9230 + S() * 2300,
      f = S() < 0.68,
      d = nearTrail(x, y);
    if (d < 60 + w * 0.6 || (y < 800 && x < 9420)) continue;
    it.push([y, () => (f ? boulder(c, [x, y, w, w * 0.55]) : fern(c, x, y, w * 0.8, rnd(i), 0.2))]);
  }
  for (let i = 0; i < 420; i++) {
    const x = 9190 + S() * 2300,
      y = 640 + Math.pow(S(), 0.8) * 540,
      h = (8 + S() * 20) * (0.4 + (y - 600) / 341);
    if (nearTrail(x, y) < 26 + broad(y) * 1.5) continue;
    it.push([y, () => footGrass(c, x, y, 60, h, 12, rnd(i * 7 + 5))]);
  }
  it.sort((a, b) => a[0] - b[0]).forEach((q) => q[1]());

  for (const [x, f, w] of [
    [10500, 760, 70],
    [10880, 700, 50],
    [11180, 860, 84],
  ]) {
    const top = -40 + (x % 7) * 14;
    bigTree(c, { x, foot: f, w, lean: 40, top, leaf: 0.3, seed: x % 89, haze: f < 720 ? 0.6 : 0.15, fog: '#2b7a96' });
    const Q = rnd(x),
      L = [];
    for (let i = 0; i < 40; i++) {
      const a = Q() * TAU,
        d = Math.sqrt(Q());
      L.push([x + 40 + Math.cos(a) * d * 270, top + 20 + Math.sin(a) * d * 130, 44 + Q() * 46]);
    }
    L.sort((a, b) => b[1] - a[1]);
    clumps(c, L, f < 720 ? 0.5 : 0.25, false, x % 91);
  }
  // stops on the way
  bell(c, BELL.x, BELL.y, BELL.s);
  for (const [i, [x, y]] of POSTS.entries()) {
    // each on a small tuft of its own
    if (y < 500)
      for (const [col, a, b, d] of [
        ['#1b6650', 19, 8, 4],
        ['#56ac50', 17, 5, 0],
      ]) {
        c.fillStyle = col;
        c.beginPath();
        c.ellipse(x, y + d, a, b, 0, 0, TAU);
        c.fill();
      }
    footGrass(c, x, y + 4, 30, 8, 7, rnd(i + 40));
    capLamp(c, x, y, LAMP.s, i % 2 ? 1 : -1); // the top one nods to the right, away from the bell
  }
  // soft shade under the sheep that rest here
  for (const [y0, w] of RESTING) {
    const [x, y] = nearest(y0);
    c.save();
    c.translate(x, y + 5);
    c.scale(w * 0.44, w * 0.075);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, 'rgba(8,30,70,.55)');
    g.addColorStop(1, 'rgba(8,30,70,0)');
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
}
export function bridgePic(k = 2) {
  const [x, y, w, h] = BRIDGE_BOX,
    o = mk(w * k, h * k),
    c = o.getContext('2d');
  c.setTransform(k, 0, 0, k, -x * k, -y * k);
  for (const b of BRIDGES) bridge(c, b);
  return o;
}
