// Paints the world of clouds above the mountain and the Luftschloss in it (baking only: x:air0 ... x:air5). Places: airplan.js.
import { mk, rnd, lerp, clamp, mix, vg, hg, poly, N1, curve, curl, soften } from './wilds.js';
import { rockBody } from './peak.js';
import { warm } from './night.js';
import { cloud } from './sky.js';
import { post, halo, line } from './yard.js';
import { shelf } from './crag.js';
import { CASTLE, WINDOWS, BELL2, FENCE2, PICS } from './airplan.js';
const TAU = 6.2832;
const P = [
  // the sea of clouds from back to front
  { rim: '#9cc3f3', lit: '#4a82d0', body: '#2f66b8', low: '#2860b0', deep: '#1c4b96' },
  { rim: '#bcd8fb', lit: '#6096e0', body: '#3c76c8', low: '#346dbf', deep: '#2459a6' },
  { rim: '#d6e8fe', lit: '#7eaeec', body: '#5088d6', low: '#457dcc', deep: '#2c62b0' },
  { rim: '#e6f1ff', lit: '#8fb9f0', body: '#5f95de', low: '#4d85d2', deep: '#2a5ba6' },
];
const rg = (h, a) => `rgba(${[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join()},${a})`;
// clouds side by side, their feet lost in mist
const row = (c, i, y, h, w, sd, k = 1) => {
  const R = rnd(sd);
  for (let x = -700; x < 3900; x += w * (0.5 + R() * 0.34))
    cloud(c, x, y + R() * 16, w * (0.85 + R() * 0.5), h * (0.6 + R() * 0.8), Math.floor(R() * 1e6), P[i], k);
  c.fillStyle = vg(c, [
    [y - h * 0.42, rg(P[i].body, 0)],
    [y - h * 0.02, rg(P[i].body, 0.92)],
    [y + 34, P[i].low],
    [1300, P[i].deep],
  ]);
  c.fillRect(-900, y - h * 0.42, 5000, 1400);
};
const lens = (c, x, y, rx, ry, col, a) => {
  c.save();
  c.translate(x, y);
  c.scale(rx, ry);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, `rgba(${col},${a})`);
  g.addColorStop(0.5, `rgba(${col},${a * 0.4})`);
  g.addColorStop(1, `rgba(${col},0)`);
  c.fillStyle = g;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
};
// a window: its frame and the dark behind it, or (lit) only the light in it
const pane = (c, [x, y, w, h], lit) => {
  if (lit) lens(c, x, y - h * 0.4, w * 2.6, h * 1.7, '255,196,96', 0.42);
  const A = (q) => {
    c.beginPath();
    c.moveTo(x - w * q, y);
    c.lineTo(x - w * q, y - h * 0.55);
    c.quadraticCurveTo(x - w * q, y - h * (0.4 + 0.6 * q), x, y - h * (0.4 + 0.6 * q) - 2);
    c.quadraticCurveTo(x + w * q, y - h * (0.4 + 0.6 * q), x + w * q, y - h * 0.55);
    c.lineTo(x + w * q, y);
    c.closePath();
  };
  if (!lit) {
    c.fillStyle = '#4c7ac6';
    A(0.72);
    c.fill();
  }
  c.fillStyle = lit
    ? vg(c, [
        [y - h, '#ffcf66'],
        [y, '#fff0b8'],
      ])
    : vg(c, [
        [y - h, '#1c3f86'],
        [y, '#2f5cae'],
      ]);
  A(0.5);
  c.fill();
  line(c, '#4c7ac6', w * 0.1, [x, y], [x, y - h * 0.86]);
  line(c, '#4c7ac6', w * 0.1, [x - w * 0.5, y - h * 0.42], [x + w * 0.5, y - h * 0.42]);
};
// a round tower of cloud: soft walls, a collar of puffs, a roof like a little sleepy hat
function tower(c, x, base, w, top, roof, sd, dir = -1) {
  const R = rnd(sd),
    h = base - top,
    e = (v) => 6 * Math.sin(v * 9 + sd),
    L = [],
    Q = [];
  for (let i = 0; i <= 14; i++) {
    const v = i / 14;
    L.push([x - w / 2 - v * v * w * 0.1 + e(v), top + v * h]);
    Q.unshift([x + w / 2 + v * v * w * 0.1 + e(v + 3), top + v * h]);
  }
  c.fillStyle = hg(c, x - w * 0.55, x + w * 0.55, [
    [0, '#eef6ff'],
    [0.2, '#bcd7fa'],
    [0.6, '#759fe2'],
    [1, '#3a68ba'],
  ]);
  poly(c, [...curve(L, 3), ...curve(Q, 3)]);
  c.fill();
  c.save();
  c.clip();
  for (let y = top + 34, r = 0; y < base; y += 30, r++)
    for (let i = 0; i < 4; i++) {
      const u = ((i + (r % 2) * 0.5 + R() * 0.3) / 4) * 2 - 1,
        X = x + u * w * 0.5,
        rr = 12 + R() * 12;
      c.strokeStyle = u < 0 ? 'rgba(130,172,232,.5)' : 'rgba(214,232,255,.38)';
      c.lineWidth = 2;
      c.lineCap = 'round';
      c.beginPath();
      c.arc(X, y, rr, Math.PI * 1.08, Math.PI * 1.85);
      c.stroke();
    }
  c.restore();
  c.strokeStyle = 'rgba(255,255,255,.95)';
  c.lineWidth = 3;
  c.beginPath();
  curve(L, 3).forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
  c.stroke();
  if (roof) {
    // the roof: a cap whose tip nods
    const H = roof,
      ty = top - H,
      tx = x + dir * w * 0.42,
      A = curve(
        [
          [x - w * 0.68, top + 6],
          [x - w * 0.42, top - H * 0.34],
          [lerp(x, tx, 0.45) - w * 0.13, top - H * 0.78],
          [tx + (dir < 0 ? 0 : -6), ty + (dir < 0 ? H * 0.12 : -4)],
        ],
        10,
      ),
      B = curve(
        [
          [tx + (dir < 0 ? 4 : 0), ty + (dir < 0 ? -2 : H * 0.12)],
          [lerp(x, tx, 0.3) + w * 0.18, top - H * 0.74],
          [x + w * 0.46, top - H * 0.3],
          [x + w * 0.68, top + 6],
        ],
        10,
      );
    c.fillStyle = hg(c, x - w * 0.68, x + w * 0.68, [
      [0, '#6d9fec'],
      [0.35, '#3567c0'],
      [1, '#163a82'],
    ]);
    poly(c, [...A, ...B]);
    c.fill();
    c.save();
    c.clip();
    for (let i = 1; i < 6; i++) {
      const v = i / 6,
        y = lerp(top + 20, ty, v),
        ww = w * 0.8 * (1 - v * 0.8),
        cx = lerp(x, tx, v * v);
      c.strokeStyle = i % 2 ? 'rgba(220,236,255,.55)' : 'rgba(24,62,138,.4)';
      c.lineWidth = 5 - v * 3;
      c.beginPath();
      c.moveTo(cx - ww, y - 12);
      c.quadraticCurveTo(cx, y + 34 * (1 - v * 0.5), cx + ww, y - 30);
      c.stroke();
    }
    c.restore();
    c.strokeStyle = 'rgba(244,250,255,.95)';
    c.lineWidth = 2.6;
    c.beginPath();
    A.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
    c.stroke();
    {
      const bx = tx + dir * 3,
        by = ty + H * 0.07,
        r = Math.max(9, w * 0.13);
      c.fillStyle = '#86b4f0';
      for (let i = 0; i < 7; i++) {
        c.beginPath();
        c.arc(bx + Math.cos(i * 0.9) * r * 0.55, by + Math.sin(i * 0.9) * r * 0.55, r * 0.62, 0, TAU);
        c.fill();
      }
      c.fillStyle = '#f6faff';
      for (let i = 0; i < 6; i++) {
        c.beginPath();
        c.arc(bx - r * 0.16 + Math.cos(i * 1.05) * r * 0.42, by - r * 0.18 + Math.sin(i * 1.05) * r * 0.42, r * 0.5, 0, TAU);
        c.fill();
      }
    }
  }
  // the collar of puffs
  const n = Math.max(5, Math.round(w / 20));
  for (const [col, dy, q] of [
    ['#6d9fe6', 9, 1.06],
    ['#a9cbf8', 3, 1],
    ['#f4f9ff', -4, 0.8],
  ])
    for (let i = 0; i <= n; i++) {
      const u = (i / n) * 2 - 1,
        r = (w / n) * (0.62 + 0.2 * Math.sin(i * 2.4 + sd)) * q;
      c.fillStyle = u > 0.35 && q < 1 ? '#c4dcfb' : col;
      c.beginPath();
      c.arc(x + u * w * 0.62 - (q < 1 ? 3 : 0), top + 4 + dy + 6 * (1 - u * u), r, 0, TAU);
      c.fill();
    }
}
// the gate, open; (lit) only the light that falls out of it
function gate(c, [gx, gy], lit) {
  const G = (r, h) => {
    c.beginPath();
    c.moveTo(gx - r, gy);
    c.lineTo(gx - r, gy - h);
    c.arc(gx, gy - h, r, Math.PI, 0);
    c.lineTo(gx + r, gy);
    c.closePath();
  };
  if (lit) {
    lens(c, gx, gy - 60, 190, 170, '255,190,90', 0.55);
    c.fillStyle = vg(c, [
      [gy - 130, '#f2a94a'],
      [gy, '#fff0b8'],
    ]);
    G(52, 78);
    c.fill();
    lens(c, gx, gy + 8, 210, 46, '255,206,120', 0.75);
    return;
  }
  c.fillStyle = '#5a88d2';
  G(70, 80);
  c.fill();
  for (let i = 0; i < 11; i++) {
    const a = Math.PI * (1 + i / 10);
    c.fillStyle = i % 2 ? '#dcebfe' : '#f8fbff';
    c.beginPath();
    c.arc(gx + Math.cos(a) * 68, gy - 80 + Math.sin(a) * 68, 17, 0, TAU);
    c.fill();
  }
  c.fillStyle = vg(c, [
    [gy - 130, '#16357a'],
    [gy, '#2c57a8'],
  ]);
  G(52, 78);
  c.fill();
}
function castle(c, lit) {
  c.save();
  c.translate(CASTLE.x, CASTLE.y);
  c.scale(CASTLE.s, CASTLE.s);
  const W = WINDOWS;
  warm(() => {
    if (lit) {
      W.slice(0, -1).forEach((w) => pane(c, w, true));
      gate(c, W[W.length - 1], true);
      return;
    }
    tower(c, -60, 40, 120, -640, 190, 11);
    tower(c, 176, 40, 96, -500, 160, 13, 1);
    tower(c, -300, 40, 100, -440, 160, 17);
    W.slice(0, 4).forEach((w) => pane(c, w));
    tower(c, 40, 60, 300, -330, 0, 19);
    tower(c, -170, 60, 190, -270, 0, 23);
    tower(c, 232, 60, 180, -236, 0, 29);
    W.slice(4, 8).forEach((w) => pane(c, w));
    c.fillStyle = vg(c, [
      [-90, rg(P[1].lit, 0)],
      [70, rg(P[1].lit, 0.75)],
    ]);
    c.fillRect(-300, -90, 640, 170);
    tower(c, -410, 80, 120, -210, 170, 31);
    tower(c, 372, 80, 116, -180, 160, 37, 1);
    W.slice(8, 10).forEach((w) => pane(c, w));
    gate(c, W[10]);
    curl(c, -96, -40, 34, '#c9dffb', 8, 1);
    curl(c, 270, -20, 28, '#c9dffb', 7, -1);
  });
  c.restore();
}
// small clouds to step on
const steps = (c, L) => {
  for (const [x, y, w, sd] of L) cloud(c, x, y, w, w * 0.34, sd, P[3], 1);
};
function fence(c, x, y, s) {
  const R = rnd(5),
    pt = (i) => [x + i * 120 * s, y + i * 26 * s],
    bar = (a, b, h, w) => {
      const n = curve(
          [
            [a[0], a[1] - h],
            [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - h + 3 * (R() - 0.5)],
            [b[0], b[1] - h],
          ],
          6,
        ),
        g = vg(c, [
          [a[1] - h - w, '#c7d3ea'],
          [b[1] - h + w, '#5a6a9c'],
        ]);
      c.strokeStyle = '#2f3f74';
      c.lineWidth = w + 5 * s;
      c.lineCap = 'round';
      c.beginPath();
      n.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
      c.stroke();
      c.strokeStyle = g;
      c.lineWidth = w;
      c.stroke();
      c.strokeStyle = 'rgba(250,252,255,.85)';
      c.lineWidth = w * 0.18;
      c.beginPath();
      n.forEach((p, i) => (i ? c.lineTo(p[0], p[1] - w * 0.32) : c.moveTo(p[0], p[1] - w * 0.32)));
      c.stroke();
    };
  warm(() => {
    for (const i of [0, 2]) {
      const p = pt(i);
      bar([p[0], p[1] + 40 * s], [p[0] + 0.1, p[1] - 128 * s], 0, 22 * s);
    }
    const a = pt(-0.35),
      b = pt(2.35);
    bar(a, b, 96 * s, 19 * s);
    bar(a, b, 46 * s, 19 * s);
  });
}
// the tip of the sleepy hat: here the path from below comes out
function tip(c) {
  const k = c.getTransform().a;
  {
    const S = 6.4;
    warm(() => {
      soften(
        c,
        (q) => {
          q.save();
          q.scale(S, S);
          const L = [
            [430, 5, 190],
            [486, 46, 276],
            [580, 104, 380],
            [700, 160, 452],
            [840, 212, 500],
            [1060, 270, 530],
          ];
          rockBody(
            q,
            L.map(([y, r, x], i) => [y / S, r / S, x / S, i * 0.2]),
            14,
            [1.1, 0.8, 1.05, 0.78],
            77,
            0.4,
          );
          q.restore();
        },
        { blur: 6, melt: 0.78, size: 46, ink: 0.14 },
      );
    });
    shelf(c, 330, 560, 742, 30, 5, k, false);
    const w = curve(
      [
        [620, 1000],
        [560, 930],
        [440, 870],
        [400, 820],
        [450, 775],
        [500, 742],
      ],
      9,
    );
    warm(() => {
      for (const [col, lw, dy] of [
        ['#142b63', 34, 10],
        ['#23785a', 27, 5],
        ['#c3d2ee', 17, 0],
      ]) {
        c.strokeStyle = col;
        c.lineWidth = lw;
        c.lineCap = c.lineJoin = 'round';
        c.beginPath();
        w.forEach((p, i) => (i ? c.lineTo(p[0], p[1] + dy) : c.moveTo(p[0], p[1] + dy)));
        c.stroke();
      }
      for (let i = 1; i < w.length; i += 1.5) {
        const p = w[Math.floor(i)];
        line(c, '#7288bd', 2.4, [p[0] - 10, p[1] + 1], [p[0] + 10, p[1] + 1]);
      }
    });
    post(c, 540, 744, 3.6);
    warm(() => {
      const x = 430,
        y = 740,
        s = 0.95;
      for (const q of [-32, 32]) line(c, '#4a3546', 9 * s, [x + q * s, y], [x + q * s, y - 92 * s]);
      line(c, '#7a5a62', 10 * s, [x - 46 * s, y - 90 * s], [x + 46 * s, y - 94 * s]);
      halo(c, x, y - 58 * s, 100 * s, 0.5);
    });
  }
}
const PAINT = {
  air0: (c) =>
    warm(() => {
      row(c, 0, 760, 210, 700, 3, 0.8);
      lens(c, 1400, 740, 1000, 160, '214,234,255', 0.45);
      row(c, 1, 815, 150, 640, 8, 0.8);
    }),
  air1: (c) => castle(c),
  air2: (c) => castle(c, true),
  // the clouds one walks on
  air3: (c) => {
    warm(() => {
      c.fillStyle = vg(c, [
        [770, rg(P[1].body, 0)],
        [830, rg(P[1].low, 0.95)],
        [1300, P[1].deep],
      ]);
      c.fillRect(-300, 770, 3800, 600);
      for (const [x, y, w, h, q] of [
        [1880, 852, 330, 90, 4],
        [2110, 862, 230, 64, 5],
        [2620, 856, 260, 80, 9],
        [2830, 862, 330, 110, 7],
        [3060, 866, 300, 90, 17],
        [1500, 862, 420, 70, 12],
        [980, 860, 380, 80, 15],
        [120, 850, 380, 90, 18],
      ])
        cloud(c, x, y, w, h, q, P[1], 0.8);
    });
    tip(c);
    warm(() => {
      row(c, 2, 936, 62, 430, 90, 0.85);
    });
    warm(() =>
      steps(c, [
        [640, 812, 200, 3],
        [790, 858, 190, 6],
      ]),
    );
  },
  air4: (c) => fence(c, FENCE2.x, FENCE2.y, FENCE2.s),
  air5: (c) =>
    warm(() => {
      row(c, 2, 968, 96, 620, 33, 0.9);
      row(c, 3, 1090, 150, 760, 71, 0.9);
      lens(c, 1480, 1180, 3000, 170, '6,26,80', 0.7);
    }),
};
export function airPic(n) {
  const [x, y, w, h, k] = PICS[n],
    o = mk(Math.round(w * k), Math.round(h * k)),
    c = o.getContext('2d');
  c.setTransform(k, 0, 0, k, -x * k, -y * k);
  PAINT[n](c);
  return o;
}
