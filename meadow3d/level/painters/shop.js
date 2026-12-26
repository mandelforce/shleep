// The souvenir shop in the hut on the high mountain, painted once while baking (x:shop0 the room, x:shop1 what stands close to the eye,
// x:shop2 the hanging lamps, x:shop3 the postcards on their rack). Everything here carries the sleepy hat (hats.js). shoproom.js runs it.
import { rnd, clamp, mix, rgba, vg, hg, poly, curve } from '../wilds.js';
import { warm } from '../night.js';
import { RW, RH, SHOP, LAMPCELL, CARDCELL } from '../homeplan.js';
import { soft, beam, stones, planks, boards, shadow, nightSky } from './homes.js';
import { cloud } from './sky.js';
import { capLamp, iron, sprout } from './caplamp.js';
import { CLOTHS, sleepyHat, hatMark, twirl } from '../hats.js';
import { footGrass } from '../props.js';
import { stove, masonry } from './stove.js';

const TAU = Math.PI * 2,
  INK = '#1a1836',
  FL = 700;
const oval = (c, x, y, a, b = a, r = 0) => {
  c.beginPath();
  c.ellipse(x, y, a, b, r, 0, TAU);
};
const pen = (c, col, w, ...P) => {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  P.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
  c.stroke();
};
// a filled shape with a dark outline; col: one colour or [left, right]
const form = (c, P, col, w = 2.4) => {
  const xs = P.map((p) => p[0]);
  c.fillStyle = Array.isArray(col)
    ? hg(c, Math.min(...xs), Math.max(...xs), [
        [0, col[0]],
        [1, col[1]],
      ])
    : col;
  poly(c, P);
  c.fill();
  c.strokeStyle = rgba(INK, 0.75);
  c.lineWidth = w;
  c.lineJoin = 'round';
  c.stroke();
};
const box = (c, x, y, w, h, r, col, lw = 2.4) => {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = Array.isArray(col)
    ? hg(c, x, x + w, [
        [0, col[0]],
        [1, col[1]],
      ])
    : col;
  c.fill();
  if (!lw) return;
  c.strokeStyle = rgba(INK, 0.75);
  c.lineWidth = lw;
  c.stroke();
};
const put = (c, x, y, s, fn, r = 0) => {
  c.save();
  c.translate(x, y);
  c.rotate(r);
  c.scale(s, s);
  fn(c);
  c.restore();
};
const mark = (c, x, y, s, col, seam, r = 0) => put(c, x, y, s, (q) => hatMark(q, col, seam), r);

// ---- the goods. Each stands on 0,0
const mug = (c, x, y, s, col, ink) =>
  put(c, x, y, s, () => {
    shadow(c, 2, 0, 19, 3, 0.4);
    c.strokeStyle = INK;
    c.lineWidth = 8;
    oval(c, 17, -17, 8, 9);
    c.stroke();
    c.strokeStyle = mix(col, '#40306a', 0.25);
    c.lineWidth = 4.6;
    c.stroke();
    form(
      c,
      curve(
        [
          [-17, -34],
          [-16.5, -8],
          [-13, 0],
          [13, 0],
          [16.5, -8],
          [17, -34],
        ],
        5,
      ),
      [mix(col, '#ffffff', 0.35), mix(col, '#40306a', 0.4)],
    );
    c.fillStyle = mix(col, '#1a1836', 0.6);
    oval(c, 0, -34, 17, 3.6);
    c.fill();
    c.strokeStyle = mix(col, '#ffffff', 0.5);
    c.lineWidth = 1.6;
    c.stroke();
    mark(c, -1, -9, 0.42, ink);
  });
// a little woollen sheep with a hat on
const plush = (c, x, y, s, hat, flip = 1) => {
  shadow(c, x, y, 34 * s, 5 * s, 0.45);
  put(c, x, y, s, () => {
    c.scale(flip, 1);
    for (const a of [-17, -7, 9, 18]) box(c, a - 3.4, -9, 7, 10, 3, '#5a3b34', 1.6);
    const W = Array.from({ length: 15 }, (_, i) => {
        const a = (i / 14) * TAU;
        return [Math.cos(a) * 31, -29 + Math.sin(a) * 24];
      }),
      g = c.createRadialGradient(-10, -40, 3, 0, -28, 36);
    g.addColorStop(0, '#fff9ea');
    g.addColorStop(0.6, '#f0dcc0');
    g.addColorStop(1, '#bd9b92');
    form(c, curve(W, 4), g, 2);
    for (const [a, b, r] of [
      [-17, -40, 5],
      [15, -42, 5],
      [22, -24, 5],
      [-22, -23, 4.4],
      [2, -45, 4.4],
      [16, -12, 4],
      [-13, -11, 4],
    ])
      pen(c, 'rgba(196,158,136,.8)', 1.2, ...twirl(a, b, r, 1, 1.2));
    for (const q of [-1, 1]) {
      c.fillStyle = '#4c302e';
      oval(c, q * 13, -26, 7, 3.6, q * 0.6);
      c.fill();
    }
    c.fillStyle = '#5f3f36';
    oval(c, 0, -23, 10.5, 13);
    c.fill();
    for (const q of [-1, 1]) {
      c.fillStyle = '#fff';
      oval(c, q * 5.2, -31, 5, 5.4);
      c.fill();
      c.fillStyle = INK;
      oval(c, q * 4.6, -30.4, 1.9);
      c.fill();
    }
    pen(
      c,
      '#2c1a22',
      1.2,
      ...curve(
        [
          [-3.4, -16],
          [0, -14.4],
          [3.4, -16],
        ],
        4,
      ),
    );
    put(c, 0, -40, 0.62, (q) => sleepyHat(q, hat));
  });
};
const cushion = (c, x, y, s, name) =>
  put(c, x, y, s, () => {
    const [hi, mid, low, band] = CLOTHS[name];
    form(
      c,
      curve(
        [
          [-38, -60],
          [0, -55],
          [38, -60],
          [35, -30],
          [39, 0],
          [0, -4],
          [-39, 0],
          [-35, -30],
          [-38, -60],
        ],
        5,
      ),
      [hi, low],
    );
    c.setLineDash([4, 4]);
    pen(
      c,
      rgba(band, 0.7),
      1.3,
      ...curve(
        [
          [-32, -53],
          [0, -49],
          [32, -53],
          [29, -30],
          [32, -7],
          [0, -10],
          [-32, -7],
          [-29, -30],
          [-32, -53],
        ],
        5,
      ),
    );
    c.setLineDash([]);
    mark(c, 0, -17, 0.62, band, mid);
  });
// blankets, folded and stacked
const folded = (c, x, y, w, names) =>
  names.forEach((n, i) => {
    const [hi, mid, low, band] = CLOTHS[n],
      b = y - i * 21,
      k = w * (1 - i * 0.03);
    box(
      c,
      x - k / 2,
      b - 21,
      k,
      21,
      8,
      vg(c, [
        [b - 21, hi],
        [b - 10, mid],
        [b, low],
      ]),
      2,
    );
    for (const q of [-0.3, 0.3]) ((c.fillStyle = rgba(band, 0.85)), c.fillRect(x + q * k - 5, b - 20, 5, 19));
    pen(c, rgba(INK, 0.4), 1.4, [x - k / 2 + 8, b - 10], [x + k / 2 - 9, b - 10]);
  });
// a hot-water bottle in a knitted coat
const bottle = (c, x, y, s, name) =>
  put(c, x, y, s, () => {
    const [hi, mid, low, band] = CLOTHS[name];
    box(c, -7, -72, 14, 12, 3, '#6a4458', 2);
    form(
      c,
      curve(
        [
          [-8, -62],
          [-9, -55],
          [-23, -48],
          [-24, -8],
          [-16, 0],
          [16, 0],
          [24, -8],
          [23, -48],
          [9, -55],
          [8, -62],
        ],
        6,
      ),
      [hi, low],
    );
    c.fillStyle = band;
    c.fillRect(-10, -60, 20, 7);
    mark(c, 0, -14, 0.52, band, mid);
  });
const sock = (c, x, y, s, name, flip = 1) =>
  put(c, x, y, s, () => {
    c.scale(flip, 1);
    const [hi, mid, low, band] = CLOTHS[name];
    form(
      c,
      curve(
        [
          [-9, 0],
          [-9, 26],
          [-10, 36],
          [0, 45],
          [20, 46],
          [24, 37],
          [14, 31],
          [9, 24],
          [9, 0],
        ],
        5,
      ),
      [hi, low],
      2,
    );
    box(c, -10.5, -3, 21, 9, 3, band, 1.6);
    pen(c, rgba(band, 0.9), 2, [-8, 14], [8, 14]);
    pen(c, rgba(mid, 0.9), 1.4, [-8, 19], [9, 19]);
  });
// a shirt on the line
const shirt = (c, x, y, s, name, r = 0) =>
  put(
    c,
    x,
    y,
    s,
    () => {
      const [hi, mid, low, band] = CLOTHS[name];
      form(
        c,
        [
          [-17, 0],
          [-8, 4],
          [8, 4],
          [17, 0],
          [38, 17],
          [27, 31],
          [20, 26],
          [21, 68],
          [-21, 68],
          [-20, 26],
          [-27, 31],
          [-38, 17],
        ],
        [mix(band, hi, 0.2), mix(band, low, 0.45)],
        2,
      );
      pen(
        c,
        mid,
        2.6,
        ...curve(
          [
            [-8, 3.4],
            [0, 8],
            [8, 3.4],
          ],
          5,
        ),
      );
      for (const [a, b, d, e] of [
        [-19, 28, -14, 44],
        [19, 28, 15, 42],
        [-9, 66, -11, 55],
        [12, 66, 13, 57],
        [-30, 20, -24, 27],
        [30, 20, 24, 27],
      ])
        pen(c, 'rgba(60,40,90,.28)', 1.6, [a, b], [d, e]);
      mark(c, 0, 49, 0.72, mid, band);
    },
    r,
  );
const jar = (c, x, y, s, col) =>
  put(c, x, y, s, () => {
    shadow(c, 2, 0, 24, 4, 0.4);
    const S = curve(
      [
        [-20, -44],
        [-23, -34],
        [-23, -6],
        [-18, 0],
        [18, 0],
        [23, -6],
        [23, -34],
        [20, -44],
      ],
      5,
    );
    c.fillStyle = 'rgba(206,226,255,.4)';
    poly(c, S);
    c.fill();
    c.save();
    c.clip();
    const R = rnd(Math.round(x));
    for (let i = 0; i < 46; i++) {
      const a = -20 + R() * 40,
        b = -4 - R() * 27;
      c.fillStyle = mix(col[i % col.length], INK, R() * 0.25);
      oval(c, a, b, 5, 4.4);
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,.65)';
      c.lineWidth = 1;
      c.beginPath();
      c.arc(a, b, 2.4, 0, 4.4);
      c.stroke();
    }
    c.restore();
    c.strokeStyle = rgba(INK, 0.7);
    c.lineWidth = 2;
    poly(c, S);
    c.stroke();
    pen(c, 'rgba(255,255,255,.7)', 2.4, [-17, -34], [-17, -12]);
    box(c, -22, -53, 44, 10, 4, ['#e0ad7e', '#8a5d50'], 2);
    box(c, -12, -27, 24, 17, 3, '#fff3d6', 1.4);
    mark(c, 0, -14, 0.2, '#a5332c');
  });

// ---- small pictures of the level: postcards and magnets. About 40 across, middle at 0,0
const MOTIF = {
  hat: (c) => put(c, -1, 15, 0.68, (q) => sleepyHat(q, 'ember')),
  moon(c) {
    c.fillStyle = '#fff1c8';
    c.beginPath();
    c.arc(0, 0, 16, 0.6, 5.2);
    c.bezierCurveTo(-7, -6, -7, 8, 13, 9);
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 1.8;
    c.stroke();
    pen(
      c,
      INK,
      1.4,
      ...curve(
        [
          [-11, 0],
          [-8, 2.4],
          [-5, 0],
        ],
        4,
      ),
    );
  },
  sheep: (c) => put(c, 0, 17, 0.66, (q) => plush(q, 0, 0, 0.98, 'night')),
  bell(c) {
    form(
      c,
      curve(
        [
          [-3, -15],
          [-10, -8],
          [-10, 4],
          [-15, 11],
          [15, 11],
          [10, 4],
          [10, -8],
          [3, -15],
        ],
        5,
      ),
      ['#ffe39a', '#c98438'],
      1.8,
    );
    c.fillStyle = '#a5642e';
    oval(c, 0, 14, 4);
    c.fill();
  },
  light(c) {
    form(
      c,
      [
        [-6, -9],
        [6, -9],
        [9, 18],
        [-9, 18],
      ],
      ['#ffffff', '#a9b8de'],
      1.8,
    );
    for (const [y, w] of [
      [-3, 6.8],
      [7, 8],
    ])
      ((c.fillStyle = '#d8574e'), c.fillRect(-w, y, w * 2, 5));
    box(c, -6, -16, 12, 8, 1, '#ffdf7a', 1.6);
    form(
      c,
      [
        [-8, -16],
        [0, -22],
        [8, -16],
      ],
      '#d8574e',
      1.6,
    );
  },
  mill(c) {
    form(
      c,
      [
        [-7, -7],
        [7, -7],
        [11, 18],
        [-11, 18],
      ],
      ['#fff4e2', '#b6a4bc'],
      1.8,
    );
    form(
      c,
      [
        [-9, -7],
        [0, -15],
        [9, -7],
      ],
      '#8f5fbd',
      1.6,
    );
    for (let i = 0; i < 4; i++) put(c, 0, -5, 1, () => box(c, 1, -3, 17, 6, 1, '#fff', 1.3), 0.5 + (i * TAU) / 4);
  },
  peak(c) {
    form(
      c,
      [
        [2, 17],
        [12, -4],
        [20, 17],
      ],
      ['#7fa4e8', '#2f4f9c'],
      1.6,
    );
    form(
      c,
      [
        [-19, 17],
        [-9, -3],
        [-3, -17],
        [4, -7],
        [13, 17],
      ],
      ['#a9c6f6', '#3f64b4'],
      1.8,
    );
    form(
      c,
      [
        [-7.4, -7],
        [-3, -17],
        [4, -7],
        [1, -4],
        [-2, -7.4],
        [-5, -3.6],
      ],
      '#ffffff',
      1.3,
    );
    pen(
      c,
      '#f2f6ff',
      1.7,
      ...curve(
        [
          [8, 14],
          [-6, 10],
          [3, 5],
          [-4, 1],
        ],
        5,
      ),
    );
  },
  kraken(c) {
    form(
      c,
      curve(
        [
          [-13, 12],
          [-14, -6],
          [0, -17],
          [14, -6],
          [13, 12],
          [8, 6],
          [4, 14],
          [0, 7],
          [-4, 14],
          [-8, 6],
          [-13, 12],
        ],
        5,
      ),
      ['#d59be0', '#6d4aa5'],
      1.8,
    );
    for (const q of [-1, 1]) {
      c.fillStyle = '#fff';
      oval(c, q * 5, -4, 4);
      c.fill();
      c.fillStyle = INK;
      oval(c, q * 5, -3.4, 1.7);
      c.fill();
    }
  },
  star(c) {
    form(
      c,
      Array.from({ length: 10 }, (_, i) => {
        const a = -Math.PI / 2 + (i * TAU) / 10,
          r = i % 2 ? 7.4 : 16;
        return [Math.cos(a) * r, Math.sin(a) * r];
      }),
      ['#fff0b0', '#efa94a'],
      1.8,
    );
  },
  cloud(c) {
    c.fillStyle = INK;
    const D = [
      [-10, 3, 8],
      [0, -3, 11],
      [11, 3, 8],
    ];
    for (const [x, y, r] of D) (oval(c, x, y, r + 1.4), c.fill());
    c.fillStyle = '#eef4ff';
    for (const [x, y, r] of D) (oval(c, x, y, r), c.fill());
    pen(c, '#a9bfe8', 1.5, ...twirl(1, -3, 5, 1, 1.2));
  },
};
const card = (c, x, y, w, h, name, tint) => {
  box(c, x - w / 2, y - h / 2, w, h, 2, '#fffaf0', 1.4);
  c.save();
  c.beginPath();
  c.rect(x - w / 2 + 3, y - h / 2 + 3, w - 6, h - 6);
  c.clip();
  c.fillStyle = vg(c, [
    [y - h / 2, tint[0]],
    [y + h / 2, tint[1]],
  ]);
  c.fillRect(x - w / 2, y - h / 2, w, h);
  c.fillStyle = 'rgba(255,255,255,.8)';
  for (let i = 0; i < 6; i++) (oval(c, x + (((i * 37) % 17) / 17 - 0.5) * w, y - ((i * 29) % 11) * h * 0.04, 0.8), c.fill());
  c.fillStyle = tint[2];
  oval(c, x - w * 0.1, y + h * 0.62, w * 0.7, h * 0.34);
  c.fill();
  put(c, x, y, Math.min(w, h) / 46, MOTIF[name]);
  c.restore();
};
const SKIES = [
  ['#143a80', '#5fa2d8', '#2f8a78'],
  ['#3a2a74', '#e88fa0', '#5a3f86'],
  ['#0e2c66', '#3f7cc4', '#dfe9fb'],
  ['#1b5a78', '#a6dcd0', '#2a7a52'],
];

const PUFF = { rim: '#dbeafe', lit: '#86b6f2', body: '#4f8edf', low: '#4180d2', deep: '#2f69ba' },
  puff = (c, x, y, w, h, s) => cloud(c, x, y, w, h, s, PUFF, 0.8);
// ---- the room
function shelf(c, x0, x1, y, R) {
  shadow(c, (x0 + x1) / 2, y + 16, (x1 - x0) / 2, 7, 0.4);
  for (const x of [x0 + 18, x1 - 18])
    (pen(c, '#12183c', 4, [x, y + 6], [x, y + 28]), pen(c, '#12183c', 3, ...twirl(x + 7, y + 17, 6, Math.PI, 1.1, 1)));
  beam(c, [x0, y + 4], [x1, y + 4], 13, R);
}
// a wooden label with a word on it
const label = (c, x, y, text, w) => {
  box(
    c,
    x - w / 2,
    y - 15,
    w,
    30,
    9,
    vg(c, [
      [y - 15, '#e0ad7e'],
      [y + 15, '#94665a'],
    ]),
  );
  c.fillStyle = '#fff3d6';
  c.strokeStyle = '#4a2c40';
  c.lineWidth = 3.4;
  c.lineJoin = 'round';
  c.textAlign = 'center';
  c.font = '700 19px Georgia, "DejaVu Serif", serif';
  c.strokeText(text, x, y + 6.5);
  c.fillText(text, x, y + 6.5);
};
export function paintShop(c) {
  warm(() => {
    const R = rnd(515),
      { door: D, win: W, counter: K, board: B, stove: S } = SHOP;
    // whitewashed walls, warm in the middle, blue where the lamps do not reach
    c.fillStyle = hg(c, 0, RW, [
      [0, '#3b3866'],
      [0.2, '#8a7ea2'],
      [0.5, '#b3a0a2'],
      [0.78, '#8c7c98'],
      [1, '#3d3560'],
    ]);
    c.fillRect(0, 0, RW, RH);
    // the plasterer's strokes, small and close together
    for (let i = 0; i < 1500; i++) {
      const x = R() * RW,
        y = 60 + R() * 540,
        l = 8 + R() * 26,
        a = (R() - 0.5) * 0.9;
      pen(c, R() < 0.5 ? 'rgba(255,238,222,.055)' : 'rgba(44,34,84,.06)', 2 + R() * 6, [x, y], [x + l * Math.cos(a), y + l * Math.sin(a)]);
    }
    // field stones at the foot of the wall with a ledge of wood on them, a panel of boards for the hats
    masonry(c, 0, RW, 596, FL + 8, 28, 62, rnd(3), ['#8c93bd', '#787fae', '#9aa0c4', '#6b72a2'], '#3a3860', 0.42);
    c.fillStyle = vg(c, [
      [596, 'rgba(20,16,50,.45)'],
      [616, 'rgba(20,16,50,0)'],
      [670, 'rgba(20,16,50,0)'],
      [FL, 'rgba(20,16,50,.5)'],
    ]);
    c.fillRect(0, 596, RW, FL - 596);
    beam(c, [-20, 594], [RW + 20, 594], 13, R);
    planks(c, 312, 616, 128, 560, 38, R, '#a5776a', '#5b4058');
    beam(c, [304, 128], [624, 128], 16, R);
    beam(c, [304, 560], [624, 560], 16, R);
    boards(c, 0, RW, FL, RH, 836, R, '#b0836b', '#40304c', 24);
    c.fillStyle = rgba(INK, 0.35);
    c.fillRect(0, FL - 4, RW, 11);
    for (const x of [286, 640, 1160, 1690]) {
      shadow(c, x + 20, 380, 12, 320, 0.25);
      beam(c, [x, 60], [x, FL + 6], 36, R);
    }
    beam(c, [1160, 230], [1060, 84], 22, R);
    beam(c, [640, 230], [740, 84], 22, R);

    // the open door, the mountain's night outside
    {
      const { x, y, w, h } = D,
        P = (q = 0) => {
          c.beginPath();
          c.moveTo(x - w / 2 - q, y);
          c.lineTo(x - w / 2 - q, y - h + w / 2);
          c.arc(x, y - h + w / 2, w / 2 + q, Math.PI, 0);
          c.lineTo(x + w / 2 + q, y);
          c.closePath();
        };
      c.fillStyle = '#2a2748';
      P(38);
      c.fill();
      for (let i = 0; i < 10; i++) {
        const a = Math.PI * (1 + (i + 0.5) / 10);
        put(
          c,
          x + Math.cos(a) * (w / 2 + 20),
          y - h + w / 2 + Math.sin(a) * (w / 2 + 20),
          1,
          () => box(c, -14, -17, 28, 34, 8, mix('#b9c2e2', '#59609a', R() * 0.7), 1.6),
          a + Math.PI / 2,
        );
      }
      for (let i = 0; i < 6; i++)
        for (const q of [-1, 1])
          box(c, x + q * (w / 2 + 20) - 17, y - 42 * (i + 1) + 2, 34, 39, 8, mix('#b9c2e2', '#59609a', R() * 0.7), 1.6);
      c.save();
      P();
      c.clip();
      nightSky(c, x - w / 2, x + w / 2, y - h, y, 50, 9);
      soft(c, x - 26, y - 236, 60, 60, '#dcebff', 0.5);
      puff(c, x + 40, y - 96, 120, 46, 5);
      puff(c, x - 50, y - 62, 150, 50, 8);
      // the ledge, the flat stones, the lamp by the way
      c.fillStyle = '#23785a';
      oval(c, x, y + 26, 150, 62);
      c.fill();
      footGrass(c, x, y - 28, 170, 16, 40, R, ['#5cb23a', '#2f8a44', '#3f9a40']);
      for (const [a, b, q] of [
        [-14, -14, 40],
        [14, -30, 28],
        [-6, 6, 60],
      ]) {
        c.fillStyle = '#6f86ba';
        oval(c, x + a, y + b + 3, q, q * 0.2);
        c.fill();
        c.fillStyle = '#cfdcf4';
        oval(c, x + a, y + b, q, q * 0.19);
        c.fill();
      }
      capLamp(c, x + 46, y - 26, 1.05, 1);
      c.restore();
      c.strokeStyle = '#6d4a50';
      c.lineWidth = 11;
      P();
      c.stroke();
      c.strokeStyle = '#c08a64';
      c.lineWidth = 2.6;
      c.stroke();
      // its leaf swung inward, a heart in it
      const e = x + w / 2,
        L = curve(
          [
            [e, y - h + w * 0.42],
            [e + 26, y - h + 26],
            [e + 52, y - h + 46],
          ],
          5,
        );
      form(c, [[e, y + 2], ...L, [e + 52, y + 32]], ['#6f8ccc', '#33457f'], 3);
      for (const u of [13, 26, 39]) pen(c, rgba(INK, 0.45), 2, [e + u, y - h + 54 + u * 0.1], [e + u, y + 2 + u * 0.56]);
      for (const b of [0.24, 0.76]) pen(c, '#1b2650', 7, [e + 2, y - h * b], [e + 48, y - h * b + (0.5 - b) * -46]);
      c.fillStyle = '#ffd672';
      put(c, e + 27, y - 212, 1, () => {
        oval(c, -4, 0, 5, 6);
        c.fill();
        oval(c, 4, 0, 5, 6);
        c.fill();
        poly(c, [
          [-8.6, 2],
          [8.6, 2],
          [0, 14],
        ]);
        c.fill();
      });
      soft(c, x, y + 44, 170, 40, '#8fc0ff', 0.32);
    }

    // the round window behind the counter: the moon over a sea of clouds
    {
      const { x, y, r } = W;
      shadow(c, x + 6, y + 10, r + 34, r + 34, 0.35);
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * TAU;
        put(
          c,
          x + Math.cos(a) * (r + 23),
          y + Math.sin(a) * (r + 23),
          1,
          () => box(c, -20, -15, 40, 31, 8, mix('#c3cbe8', '#646ba4', clamp(0.35 + 0.35 * Math.cos(a) + R() * 0.3)), 1.6),
          a + Math.PI / 2,
        );
      }
      c.save();
      oval(c, x, y, r);
      c.clip();
      nightSky(c, x - r, x + r, y - r, y + r, 80, 21);
      soft(c, x + 46, y - 44, 120, 120, '#dcebff', 0.6);
      const g = c.createRadialGradient(x + 36, y - 54, 4, x + 46, y - 44, 38);
      g.addColorStop(0, '#fffdf0');
      g.addColorStop(1, '#e6ddc8');
      c.fillStyle = g;
      oval(c, x + 46, y - 44, 36);
      c.fill();
      c.fillStyle = 'rgba(160,166,190,.35)';
      for (const [a, b, q] of [
        [-12, -8, 8],
        [10, 6, 10],
        [-4, 16, 6],
        [14, -16, 5],
      ])
        (oval(c, x + 46 + a, y - 44 + b, q, q * 0.8), c.fill());
      for (const [a, b, w, h, s] of [
        [-80, 40, 170, 60, 3],
        [70, 58, 200, 70, 6],
        [-30, 92, 240, 80, 11],
        [90, 110, 220, 80, 14],
        [-110, 112, 200, 80, 17],
      ])
        puff(c, x + a, y + b, w, h, s);
      c.restore();
      c.strokeStyle = '#4b3246';
      c.lineWidth = 15;
      oval(c, x, y, r);
      c.stroke();
      c.strokeStyle = '#b07d60';
      c.lineWidth = 7;
      c.stroke();
      for (const P of [
        [
          [x, y - r],
          [x, y + r],
        ],
        [
          [x - r, y],
          [x + r, y],
        ],
      ])
        (pen(c, '#4b3246', 11, ...P), pen(c, '#b07d60', 5, ...P));
    }

    // ---- the wall of hats: pegs, a label, and below it a bench full of soft things
    label(c, 464, 128, 'Sleepy hats', 150);
    for (const [x, y] of SHOP.pegs) {
      pen(c, '#12183c', 7, [x, y - 28], [x, y - 14]);
      pen(c, '#8f9cd6', 2.4, [x - 1.4, y - 28], [x - 1.4, y - 16]);
      c.fillStyle = '#c99272';
      oval(c, x, y - 14, 6.4);
      c.fill();
      c.strokeStyle = rgba(INK, 0.7);
      c.lineWidth = 2;
      c.stroke();
    }
    // a line with socks across the panel's lower end
    pen(
      c,
      '#e8d9c8',
      2.2,
      ...curve(
        [
          [318, 438],
          [464, 452],
          [612, 438],
        ],
        8,
      ),
    );
    [
      ['rose', 344],
      ['night', 384],
      ['moss', 424],
      ['ember', 505],
      ['plum', 545],
      ['snow', 585],
    ].forEach(([n, x], i) => {
      const y = 438 + 13 * (1 - ((x - 464) / 146) ** 2);
      sock(c, x, y + 4, 1.02, n, i % 2 ? 1 : -1);
      box(c, x - 3, y - 7, 6, 14, 2, '#e0ad7e', 1.4);
    });
    // the bench
    shadow(c, 470, 772, 180, 16, 0.5);
    beam(c, [336, 690], [336, 770], 18, R);
    beam(c, [604, 690], [604, 770], 18, R);
    beam(c, [308, 684], [630, 684], 26, R);
    folded(c, 368, 672, 104, ['night', 'rose', 'snow', 'plum']);
    cushion(c, 470, 672, 1.12, 'ember');
    cushion(c, 545, 673, 0.98, 'night');
    plush(c, 470, 772, 1.02, 'moss');
    plush(c, 402, 776, 0.86, 'rose', -1);
    plush(c, 541, 777, 0.8, 'plum');

    // ---- shelves on both sides of the window
    for (const [x0, x1, y] of [
      [664, 758, 392],
      [664, 758, 496],
      [1044, 1140, 392],
      [1044, 1140, 496],
    ])
      shelf(c, x0, x1, y, R);
    mug(c, 688, 390, 0.98, '#e8713a', '#fff0cf');
    mug(c, 730, 390, 0.98, '#4a72c4', '#eef4ff');
    mug(c, 688, 494, 0.98, '#eef0fa', '#a5332c');
    mug(c, 730, 494, 0.98, '#4f9f63', '#f3ffe2');
    capLamp(c, 1094, 390, 0.92, 1, { light: 'ember' });
    bottle(c, 1068, 494, 0.96, 'rose');
    bottle(c, 1115, 494, 0.96, 'night');

    stove(c, S.x, S.y); // the one that the chimney belongs to
    // ---- magnets on an iron sheet
    {
      const { x, y, w, h } = B;
      shadow(c, x + 8, y + 10, w / 2, h / 2, 0.35);
      box(
        c,
        x - w / 2,
        y - h / 2,
        w,
        h,
        12,
        vg(c, [
          [y - h / 2, '#5a6ba8'],
          [y + h / 2, '#2c3a72'],
        ]),
        0,
      );
      c.strokeStyle = '#12183c';
      c.lineWidth = 9;
      c.stroke();
      c.strokeStyle = '#8f9cd6';
      c.lineWidth = 2;
      c.stroke();
      for (const q of [-1, 1])
        for (const v of [-1, 1]) {
          c.fillStyle = '#c3cbe8';
          oval(c, x + q * (w / 2 - 11), y + v * (h / 2 - 11), 3.4);
          c.fill();
        }
      ['hat', 'moon', 'sheep', 'bell', 'light', 'peak', 'star', 'kraken', 'hat', 'mill', 'cloud', 'hat'].forEach((n, i) => {
        const a = x - 88 + (i % 4) * 59 + (R() - 0.5) * 12,
          b = y - 58 + Math.floor(i / 4) * 60 + (R() - 0.5) * 9;
        put(c, a + 2, b + 4, 1.1, () => {
          c.fillStyle = 'rgba(10,14,48,.4)';
          oval(c, 0, 2, 18, 17);
          c.fill();
        });
        put(
          c,
          a,
          b,
          1.14,
          n === 'hat'
            ? (q) => put(q, -1, 15, 0.68, (z) => sleepyHat(z, ['ember', '', '', '', '', '', '', '', 'rose', '', '', 'moss'][i]))
            : MOTIF[n],
          (R() - 0.5) * 0.3,
        );
      });
      label(c, x, y - h / 2 - 3, 'Magnets', 112);
    }
    // a chest below it: snow globes to take home, books, a table lamp
    {
      c.save();
      c.translate(-18, 0);
      const x0 = 1204,
        x1 = 1456,
        y = 560;
      shadow(c, 1330, 722, 146, 15, 0.65);
      for (const x of [x0 + 24, x1 - 24]) box(c, x - 11, 700, 22, 24, 5, ['#8a5b50', '#3c2740'], 2);
      planks(c, x0 + 8, x1 - 8, y, 708, 62, R, '#8f6256', '#472e44');
      // drawers: a dark gap round each, the front of one board, a ring of iron
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 2; j++) {
          const a = x0 + 20 + i * 109,
            b = y + 14 + j * 66;
          box(c, a - 2, b - 2, 107, 60, 4, '#1d1432', 0);
          c.save();
          c.beginPath();
          c.roundRect(a + 1, b + 1, 101, 54, 3);
          c.clip();
          beam(c, [a - 6, b + 28], [a + 110, b + 28], 66, R, { hi: '#d09a76', body: '#a06c56', lo: '#5a3c4a' });
          c.restore();
          c.strokeStyle = 'rgba(38,24,54,.55)';
          c.lineWidth = 2;
          c.strokeRect(a + 9, b + 9, 85, 38);
          c.strokeStyle = 'rgba(255,214,170,.35)';
          c.lineWidth = 1.2;
          c.strokeRect(a + 10.6, b + 10.8, 85, 38);
          c.fillStyle = '#12183c';
          oval(c, a + 51, b + 23, 5);
          c.fill();
          c.fillStyle = '#8f9cd6';
          oval(c, a + 50.4, b + 22.2, 2.6);
          c.fill();
          c.strokeStyle = '#12183c';
          c.lineWidth = 4.4;
          oval(c, a + 51, b + 32, 8.4, 8);
          c.stroke();
          c.strokeStyle = '#8f9cd6';
          c.lineWidth = 1.5;
          c.stroke();
        }
      // its top, seen a little from above
      form(
        c,
        [
          [x0 + 12, y - 20],
          [x1 - 12, y - 20],
          [x1 + 2, y],
          [x0 - 2, y],
        ],
        vg(c, [
          [y - 20, '#8a5f58'],
          [y, '#cf9973'],
        ]),
        2,
      );
      beam(c, [x0 - 4, y + 5], [x1 + 4, y + 5], 13, R, { hi: '#e6b48a', body: '#a87355', lo: '#5a3a4a' });
      capLamp(c, 1246, 548, 1.2, -1, { light: 'rose' });
      for (const [x, s, h] of [
        [1312, 0.62, 'hat'],
        [1364, 0.62, 'peak'],
      ])
        globe(c, x, 548 - 47 * s, 37 * s, h);
      [
        ['#8f5fbd', 34],
        ['#4f9f63', 40],
        ['#e8713a', 36],
      ].forEach(([col, h], i) => box(c, 1398 + i * 14, 549 - h, 13, h, 2, [mix(col, '#ffffff', 0.3), mix(col, INK, 0.35)], 1.8));
      c.restore();
    }

    // shirts on a line, high up between two beams
    pen(
      c,
      '#e8d9c8',
      2.2,
      ...curve(
        [
          [1176, 116],
          [1330, 128],
          [1450, 114],
        ],
        8,
      ),
    );
    [
      ['ember', 1290, 0.04],
      ['night', 1378, -0.03],
    ].forEach(([n, x, r]) => {
      shirt(c, x, 124, 0.86, n, r);
      for (const q of [-12, 12]) box(c, x + q - 3, 116, 6, 15, 2, '#e0ad7e', 1.4);
    });

    // ---- the counter
    {
      const { x0, x1, top, front, foot } = K;
      shadow(c, (x0 + x1) / 2, foot + 4, (x1 - x0) / 2 + 26, 18, 0.6);
      planks(c, x0 + 14, x1 - 14, front, foot, 47, R, '#b5836a', '#55394f');
      for (const x of [x0 + 14, x1 - 32]) beam(c, [x + 9, front], [x + 9, foot], 26, R);
      beam(c, [x0 + 8, foot - 8], [x1 - 8, foot - 8], 20, R);
      // the top, seen a little from above
      form(
        c,
        [
          [x0 + 22, top - 6],
          [x1 - 22, top - 6],
          [x1 + 6, front],
          [x0 - 6, front],
        ],
        vg(c, [
          [top - 6, '#8a5f58'],
          [front, '#d8a27a'],
        ]),
        2,
      );
      beam(c, [x0 - 8, front + 5], [x1 + 8, front + 5], 17, R, { hi: '#e6b48a', body: '#a87355', lo: '#5a3a4a' });
      // the sign of the house in the middle, a twirl to each side
      const x = (x0 + x1) / 2,
        y = 716;
      c.fillStyle = '#12183c';
      oval(c, x, y, 58);
      c.fill();
      c.fillStyle = '#8f9cd6';
      oval(c, x - 0.8, y - 1, 55);
      c.fill();
      c.fillStyle = '#12183c';
      oval(c, x, y, 53);
      c.fill();
      const g = c.createRadialGradient(x - 10, y - 14, 6, x, y, 54);
      g.addColorStop(0, '#fff6cf');
      g.addColorStop(0.6, '#ffd98a');
      g.addColorStop(1, '#e98f45');
      c.fillStyle = g;
      oval(c, x, y, 49);
      c.fill();
      put(c, x - 2, y + 27, 1.62, (q) => sleepyHat(q, 'ember'));
      for (const q of [-1, 1]) {
        iron(c, 5, sprout([x + q * 62, y + 6], twirl(x + q * 118, y - 14, 25, q > 0 ? 2.4 : 0.74, 1.35, q)));
        iron(c, 4, sprout([x + q * 62, y + 12], twirl(x + q * 96, y + 34, 17, q > 0 ? 3.6 : -0.46, 1.25, -q)));
      }
    }
    till(c, SHOP.till[0], SHOP.till[1] + 14, R);
    globe(c, SHOP.globe[0], SHOP.globe[1], SHOP.globe[2], 'peak');
    jar(c, 1052, 610, 0.86, ['#ffb45e', '#ffc0cf', '#a9dc86']);
    // cards in a little box beside the till
    for (let i = 0; i < 4; i++)
      put(c, 776 - i * 4, 594 - i * 3, 1, () => card(c, 0, 0, 34, 26, ['light', 'moon', 'kraken', 'hat'][i], SKIES[i % 4]), -0.06);
    box(c, 750, 598, 48, 15, 3, ['#c99272', '#6d4a58'], 2);

    // ---- a rug braided from strips of old hats, a twirl in its middle
    c.save();
    c.translate(900, 878);
    c.scale(1, 0.2);
    c.fillStyle = 'rgba(16,12,40,.5)';
    oval(c, 5, 34, 262);
    c.fill();
    [
      '#6b3a63',
      '#e2a36c',
      '#a5445a',
      '#c25f5a',
      '#a5445a',
      '#e8c79a',
      '#4a62a4',
      '#5b78bc',
      '#4a62a4',
      '#3f5594',
      '#4a62a4',
      '#5b78bc',
      '#4a62a4',
      '#3f5594',
      '#4a62a4',
      '#5b78bc',
    ].forEach((col, i) => {
      const r = 250 - i * 16;
      c.fillStyle = mix(col, INK, 0.45);
      oval(c, 0, 0, r + 1);
      c.fill();
      c.strokeStyle = col;
      c.lineWidth = 12;
      oval(c, 0, 0, r - 7);
      c.stroke();
      // the plaits
      const n = Math.round(r * 0.36);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * TAU + i,
          d = 9 / r;
        c.strokeStyle = k % 2 ? mix(col, '#ffffff', 0.28) : mix(col, INK, 0.38);
        c.lineWidth = 3.4;
        c.beginPath();
        c.moveTo(Math.cos(a) * (r - 1.6), Math.sin(a) * (r - 1.6));
        c.lineTo(Math.cos(a + d) * (r - 12.6), Math.sin(a + d) * (r - 12.6));
        c.stroke();
      }
    });
    c.strokeStyle = '#ffe3b4';
    c.lineWidth = 15;
    c.lineCap = 'round';
    c.beginPath();
    curve(twirl(0, 0, 122, 0.4, 2.1), 6).forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
    c.stroke();
    c.restore();

    // the ceiling: a heavy beam, joists, the corners in the dark
    c.fillStyle = vg(c, [
      [0, '#120f28'],
      [66, '#2c2142'],
    ]);
    c.fillRect(0, 0, RW, 58);
    beam(c, [-20, 62], [RW + 20, 62], 46, R);
    for (const [x, y, rx, ry, a] of [
      [0, 480, 260, 620, 0.5],
      [RW, 460, 220, 620, 0.42],
    ])
      soft(c, x, y, rx, ry, '#14123a', a);
    c.fillStyle = vg(c, [
      [760, 'rgba(18,14,44,0)'],
      [RH, 'rgba(18,14,44,.6)'],
    ]);
    c.fillRect(0, 760, RW, RH - 760);
    // lamplight on the walls
    for (const [x, y, r, a] of [
      [464, 300, 330, 0.18],
      [900, 520, 520, 0.2],
      [1330, 420, 330, 0.18],
      [1566, 640, 260, 0.22],
    ]) {
      c.save();
      c.globalCompositeOperation = 'soft-light';
      soft(c, x, y, r, r * 0.8, '#ffc074', a * 2.4);
      c.restore();
    }
  });
}
// a snow globe; what is in it: the mountain or the hat. The snow in the big one falls for real (shoproom.js)
function globe(c, x, y, r, what) {
  shadow(c, x + 2, y + r * 1.34, r * 1.05, r * 0.16, 0.45);
  const g = c.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, '#7db4ee');
  g.addColorStop(1, '#173a80');
  c.fillStyle = g;
  oval(c, x, y, r);
  c.fill();
  c.save();
  oval(c, x, y, r);
  c.clip();
  if (what === 'peak') {
    put(c, x + r * 0.1, y + r * 0.12, r / 24, MOTIF.peak);
    put(c, x - r * 0.42, y + r * 0.74, r / 88, (q) => plush(q, 0, 0, 1, 'ember'));
  } else put(c, x, y + r * 0.5, r / 34, (q) => sleepyHat(q, 'ember'));
  c.fillStyle = '#eef4ff';
  oval(c, x, y + r * 1.02, r, r * 0.34);
  c.fill();
  c.restore();
  c.strokeStyle = 'rgba(230,242,255,.85)';
  c.lineWidth = Math.max(1.4, r * 0.05);
  oval(c, x, y, r);
  c.stroke();
  c.lineWidth = r * 0.1;
  c.lineCap = 'round';
  c.beginPath();
  c.arc(x, y, r * 0.8, Math.PI * 1.08, Math.PI * 1.42);
  c.stroke();
  // a turned stand of wood with a ring of brass
  const L = Math.max(1.2, r * 0.055),
    t = y + r;
  box(c, x - r * 0.86, t - r * 0.2, r * 1.72, r * 0.2, r * 0.09, ['#ffe0a0', '#a5683c'], L);
  form(
    c,
    curve(
      [
        [x - r * 0.7, t],
        [x - r * 0.62, t + r * 0.1],
        [x - r * 0.9, t + r * 0.2],
        [x + r * 0.9, t + r * 0.2],
        [x + r * 0.62, t + r * 0.1],
        [x + r * 0.7, t],
      ],
      5,
    ),
    ['#b57a58', '#4d3040'],
    L,
  );
  box(c, x - r * 0.98, t + r * 0.17, r * 1.96, r * 0.17, r * 0.07, ['#c98f68', '#5a3a46'], L);
  pen(c, 'rgba(255,232,200,.7)', L * 0.8, [x - r * 0.88, t + r * 0.215], [x + r * 0.3, t + r * 0.215]);
}
// the old till with its bell
function till(c, x, y, R) {
  shadow(c, x + 4, y + 1, 50, 7, 0.5);
  form(
    c,
    curve(
      [
        [x - 44, y],
        [x - 44, y - 34],
        [x - 36, y - 46],
        [x - 32, y - 78],
        [x + 32, y - 78],
        [x + 36, y - 46],
        [x + 44, y - 34],
        [x + 44, y],
      ],
      3,
    ),
    ['#f3c76e', '#8d5434'],
  );
  box(c, x - 26, y - 98, 52, 23, 5, ['#e0a552', '#83492f']);
  box(c, x - 21, y - 94, 42, 14, 2, '#fff6dc', 1.4);
  c.fillStyle = '#4a2c40';
  c.textAlign = 'center';
  c.font = '700 11px Georgia, "DejaVu Serif", serif';
  c.fillText('zzz', x, y - 83.5);
  pen(c, '#7a452f', 2, ...twirl(x - 24, y - 64, 7, 0, 1.2));
  pen(c, '#7a452f', 2, ...twirl(x + 24, y - 64, 7, Math.PI, 1.2, -1));
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 6; i++) {
      c.fillStyle = INK;
      oval(c, x - 26 + i * 10.4, y - 44 + j * 9.4 + 1, 4.2, 3.6);
      c.fill();
      c.fillStyle = R() < 0.2 ? '#e8713a' : '#fff3d6';
      oval(c, x - 26 + i * 10.4, y - 45 + j * 9.4, 3.4, 2.8);
      c.fill();
    }
  box(c, x - 40, y - 15, 80, 13, 2, ['#d9984c', '#7a452f'], 1.6);
  c.fillStyle = '#12183c';
  oval(c, x, y - 8.6, 3);
  c.fill();
}
// close to the eye, dark and out of the light: a beam, a basket of rolled blankets, a barrel of umbrellas
export function paintShopFront(c) {
  warm(() => {
    const R = rnd(67),
      Q = { hi: '#4a3550', body: '#2c2040', lo: '#17122c' };
    beam(c, [-40, 10], [RW + 40, 2], 58, R, Q);
    beam(c, [-26, -20], [-10, RH + 20], 80, R, Q);
    beam(c, [RW + 24, -20], [RW + 10, RH + 20], 80, R, Q);
    // umbrellas in a barrel, low enough to leave the stove in sight
    c.save();
    c.translate(1372, 916);
    c.scale(0.84, 0.84);
    c.translate(-1586, -900);
    [
      [-34, -0.22, '#5a3560'],
      [4, 0.03, '#2f4880'],
      [40, 0.2, '#7a3a48'],
    ].forEach(([a, r, col]) =>
      put(
        c,
        1586 + a,
        860,
        1,
        () => {
          form(
            c,
            [
              [-4, -190],
              [4, -190],
              [17, 0],
              [-17, 0],
            ],
            [mix(col, '#8f86b8', 0.35), mix(col, INK, 0.5)],
            2.6,
          );
          pen(c, '#1d1838', 7, [0, -184], [0, -207], ...twirl(11, -207, 11, Math.PI, 0.56, 1).slice(1, 14));
          pen(c, '#a3694a', 3, [0, -200], [0, -207]);
          mark(c, 0, -44, 0.42, '#b9a4c8');
        },
        r,
      ),
    );
    form(
      c,
      curve(
        [
          [1516, 826],
          [1504, 890],
          [1520, 970],
          [1656, 970],
          [1670, 890],
          [1658, 826],
        ],
        5,
      ),
      ['#5d4560', '#1f1838'],
      3,
    );
    for (const y of [850, 918])
      pen(
        c,
        '#12183c',
        9,
        ...curve(
          [
            [1512, y],
            [1587, y + 9],
            [1664, y],
          ],
          6,
        ),
      );
    c.restore();
    // blankets in a basket on the left
    [
      ['plum', 84],
      ['night', 150],
      ['ember', 214],
    ].forEach(([n, x], i) => {
      const [, mid, low] = CLOTHS[n];
      box(c, x - 34, 806 - i * 6, 68, 130, 30, [mix(mid, '#2c2040', 0.5), mix(low, '#17122c', 0.6)], 3);
      pen(c, 'rgba(200,180,220,.45)', 4, ...twirl(x, 836 - i * 6, 20, 0.6, 1.6));
    });
    form(
      c,
      curve(
        [
          [26, 866],
          [40, 975],
          [262, 975],
          [278, 866],
        ],
        5,
      ),
      ['#5d4560', '#1f1838'],
      3,
    );
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 11; i++)
        pen(c, (i + j) % 2 ? 'rgba(20,16,44,.8)' : 'rgba(150,120,140,.5)', 5, [38 + i * 22, 886 + j * 24], [52 + i * 22, 886 + j * 24]);
    box(c, 18, 854, 268, 17, 8, ['#7a5c70', '#2c2040'], 3);
  });
}
// the lamps that hang over the counter, side by side (x:shop2)
export function paintShopLamps(c) {
  ['ember', 'moon', 'moss', 'rose'].forEach((light, i) => {
    c.save();
    c.beginPath();
    c.rect(i * LAMPCELL.w, 0, LAMPCELL.w, LAMPCELL.h);
    c.clip();
    capLamp(c, i * LAMPCELL.w + LAMPCELL.w / 2 + 2 * 1.75, 250, 1.75, 1, { light, hang: 144 });
    c.restore();
  });
}
// the four sides of the postcard rack (x:shop3)
export function paintShopCards(c) {
  const N = ['light', 'moon', 'peak', 'mill', 'sheep', 'kraken', 'bell', 'hat', 'cloud', 'star'],
    { w, h, n } = CARDCELL;
  warm(() => {
    for (let i = 0; i < n; i++) {
      box(c, i * w + 2, 2, w - 4, h - 4, 7, ['#3c4a86', '#202a58'], 2);
      pen(c, '#8f9cd6', 1.5, [i * w + 7, 7], [i * w + w - 8, 7]);
      for (let k = 0; k < 6; k++)
        card(
          c,
          i * w + w * (0.28 + 0.45 * (k % 2)),
          42 + Math.floor(k / 2) * 72,
          45,
          60,
          N[(i * 6 + k * 1 + i) % N.length],
          SKIES[(i + k) % 4],
        );
      for (let j = 0; j < 3; j++) pen(c, '#8f9cd6', 2.4, [i * w + 6, 70 + j * 72], [i * w + w - 6, 70 + j * 72]);
    }
  });
}
export const SHOP_ART = {
  shop0: [RW, RH, 1.5, paintShop],
  shop1: [RW, RH, 0.6, paintShopFront],
  shop2: [LAMPCELL.w * LAMPCELL.n, LAMPCELL.h, 1.6, paintShopLamps],
  shop3: [CARDCELL.w * CARDCELL.n, CARDCELL.h, 1.8, paintShopCards],
};
