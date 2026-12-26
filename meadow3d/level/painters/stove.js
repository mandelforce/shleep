// The cast-iron stove in the shop (baking only), with everything round it: a wall of brick that takes the heat, a hearth of stone, the
// pipe, a kettle, the tools. shoproom.js lets the flames burn behind its glass (FIRE says where) and steam rise from the spout.
import { rnd, lerp, mix, rgba, vg, hg, poly, curve } from '../wilds.js';
import { soft, shadow } from './homes.js';
import { FIRE } from '../homeplan.js';
import { hatMark, twirl } from '../hats.js';
const TAU = Math.PI * 2,
  INK = '#14122c';
const line = (c, P, w, col) => {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  P.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
  c.stroke();
};
const oval = (c, x, y, a, b = a) => {
  c.beginPath();
  c.ellipse(x, y, a, b, 0, 0, TAU);
};
// laid stones or bricks: every one with its own tone, a lit upper edge and a shaded lower one, mortar between them
export function masonry(c, x0, x1, y0, y1, row, long, R, cols, mortar, round = 0.3) {
  c.save();
  c.beginPath();
  c.rect(x0, y0, x1 - x0, y1 - y0);
  c.clip();
  c.fillStyle = mortar;
  c.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (let y = y0, j = 0; y < y1; y += row, j++)
    for (let x = x0 - long * (j % 2 ? 0.5 : 0.05) - R() * 4; x < x1;) {
      const w = long * (0.82 + R() * 0.4),
        g = 2.2,
        k = R(),
        a = x + g / 2,
        b = y + g / 2 + R() * 0.8,
        W = w - g,
        H = row - g - R() * 0.8,
        col = mix(cols[Math.floor(R() * cols.length)], INK, k * 0.16);
      c.beginPath();
      c.roundRect(a, b, W, H, H * round * (0.6 + R() * 0.6));
      c.fillStyle = vg(c, [
        [b, mix(col, '#ffffff', 0.13)],
        [b + H * 0.4, col],
        [b + H, mix(col, INK, 0.3)],
      ]);
      c.fill();
      c.save();
      c.clip();
      for (let i = 0; i < 7; i++) {
        c.fillStyle = R() < 0.5 ? 'rgba(255,240,230,.10)' : 'rgba(20,14,50,.13)';
        oval(c, a + R() * W, b + R() * H, 1.5 + R() * 7, 0.8 + R() * 2.4);
        c.fill();
      }
      c.restore();
      line(
        c,
        [
          [a + 4, b + 1],
          [a + W - 4, b + 1],
        ],
        1,
        'rgba(255,236,224,.3)',
      );
      x += w;
    }
  c.restore();
}
// iron: nearly black, with a cold light from the left
const IRON = (c, x0, x1) =>
  hg(c, x0, x1, [
    [0, '#262b50'],
    [0.1, '#525c92'],
    [0.24, '#39416f'],
    [0.7, '#23274a'],
    [1, '#141630'],
  ]);
const plate = (c, x0, y0, w, h, r = 3) => {
  c.beginPath();
  c.roundRect(x0, y0, w, h, r);
  c.fillStyle = IRON(c, x0, x0 + w);
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.stroke();
  line(
    c,
    [
      [x0 + 4, y0 + 1.8],
      [x0 + w - 4, y0 + 1.8],
    ],
    1.5,
    'rgba(170,186,236,.6)',
  );
};
export function stove(c, x, y) {
  const R = rnd(4711),
    P = x - 14; // the pipe goes up a little left of the middle
  // the wall behind it
  shadow(c, x, 560, 124, 180, 0.3);
  masonry(c, x - 101, x + 130, 404, 712, 22, 46, rnd(12), ['#9c6664', '#8d5a62', '#a8716a', '#7e5262'], '#4a3850', 0.12);
  soft(c, P, 470, 60, 110, '#1a1430', 0.45);
  c.fillStyle = vg(c, [
    [390, '#c6cbe6'],
    [408, '#7d86b4'],
  ]);
  c.beginPath();
  c.roundRect(x - 107, 390, 251, 17, 4);
  c.fill();
  c.strokeStyle = rgba(INK, 0.8);
  c.lineWidth = 2;
  c.stroke();
  for (const u of [-40, 36, 104])
    line(
      c,
      [
        [x + u, 392],
        [x + u + 1, 405],
      ],
      1.4,
      rgba(INK, 0.5),
    );
  // the hearth: slabs one looks down on a little, and their front edge
  const B = 704,
    F = y + 14,
    top = [
      [x - 112, B],
      [x + 150, B],
      [x + 150, F],
      [x - 130, F],
    ];
  shadow(c, x, F + 20, 150, 13, 0.55);
  c.fillStyle = vg(c, [
    [B, '#6d749f'],
    [F, '#a9b0d2'],
  ]);
  poly(c, top);
  c.fill();
  c.save();
  poly(c, top);
  c.clip();
  for (let i = 0; i < 90; i++) {
    c.fillStyle = i % 2 ? 'rgba(236,240,255,.13)' : 'rgba(24,20,60,.12)';
    oval(c, x - 130 + R() * 290, B + R() * (F - B), 3 + R() * 14, 1 + R() * 3);
    c.fill();
  }
  for (const u of [-0.56, 0.02, 0.6])
    line(
      c,
      [
        [x + u * 118, B],
        [x + u * 134, F],
      ],
      2,
      rgba(INK, 0.45),
    );
  line(
    c,
    [
      [x - 124, (B + F) / 2 - 3],
      [x + 150, (B + F) / 2 - 3],
    ],
    2,
    rgba(INK, 0.4),
  );
  c.restore();
  masonry(c, x - 130, x + 150, F, F + 21, 21, 74, rnd(5), ['#8a92bc', '#7a82ae'], '#2c2c54', 0.2);
  line(
    c,
    [
      [x - 130, F],
      [x + 150, F],
    ],
    2.4,
    '#d3d9f0',
  );
  c.strokeStyle = rgba(INK, 0.7);
  c.lineWidth = 2;
  poly(c, [
    [x - 112, B],
    [x + 150, B],
    [x + 150, F + 21],
    [x - 130, F + 21],
    [x - 130, F],
  ]);
  c.stroke();

  // the pipe: rolled sheets, riveted rings, a key for the draught
  const pipe = (x0, y0, w, h) => {
    c.fillStyle = hg(c, x0, x0 + w, [
      [0, '#1d2146'],
      [0.2, '#6673ae'],
      [0.3, '#8c9ad0'],
      [0.44, '#454f86'],
      [0.8, '#20244a'],
      [1, '#343c6c'],
    ]);
    c.fillRect(x0, y0, w, h);
    line(
      c,
      [
        [x0, y0],
        [x0, y0 + h],
      ],
      2,
      INK,
    );
    line(
      c,
      [
        [x0 + w, y0],
        [x0 + w, y0 + h],
      ],
      2,
      INK,
    );
  };
  shadow(c, P + 16, 300, 16, 260, 0.35);
  pipe(P - 18, 40, 36, 446);
  for (const b of [168, 318]) {
    pipe(P - 21, b, 42, 13);
    line(
      c,
      [
        [P - 21, b],
        [P + 21, b],
      ],
      1.8,
      INK,
    );
    line(
      c,
      [
        [P - 21, b + 13],
        [P + 21, b + 13],
      ],
      1.8,
      INK,
    );
    for (const u of [-14, 0, 14]) {
      c.fillStyle = '#a9b6e4';
      oval(c, P + u, b + 6.5, 1.7);
      c.fill();
    }
  }
  line(
    c,
    [
      [P + 18, 432],
      [P + 34, 432],
    ],
    5,
    INK,
  );
  c.strokeStyle = INK;
  c.lineWidth = 6;
  oval(c, P + 41, 432, 7);
  c.stroke();
  c.strokeStyle = '#c98f5c';
  c.lineWidth = 2.8;
  c.stroke();

  // legs like a cat's, standing on the stone
  shadow(c, x + 4, y - 4, 104, 10, 0.75);
  for (const q of [-1, 1]) {
    const L = curve(
      [
        [x + q * 50, y - 56],
        [x + q * 82, y - 56],
        [x + q * 84, y - 38],
        [x + q * 74, y - 18],
        [x + q * 86, y - 3],
        [x + q * 86, y],
        [x + q * 66, y],
        [x + q * 63, y - 18],
        [x + q * 62, y - 36],
        [x + q * 50, y - 44],
      ],
      6,
    );
    c.fillStyle = IRON(c, Math.min(x + q * 50, x + q * 86), Math.max(x + q * 50, x + q * 86));
    poly(c, L);
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 2.2;
    c.stroke();
  }
  // the body between its base and its top
  const T = y - 250,
    H = 196;
  plate(c, x - 78, T, 156, H, 4);
  // the light of the hearth on its lower part, sand in the casting
  c.save();
  c.beginPath();
  c.rect(x - 77, T, 154, H);
  c.clip();
  for (let i = 0; i < 420; i++) {
    c.fillStyle = i % 2 ? 'rgba(190,204,255,.06)' : 'rgba(6,4,24,.14)';
    oval(c, x - 77 + R() * 154, T + R() * H, 0.8 + R() * 1.6);
    c.fill();
  }
  c.restore();
  // raised frames of the side panels
  plate(c, x - 86, y - 66, 172, 15, 4);
  // the frieze: the sleepy hat between two twirls, cast in relief
  const relief = (fn) => {
    for (const [d, col] of [
      [1.6, '#0d0e24'],
      [-0.9, '#aab8ec'],
      [0, '#5d69a2'],
    ]) {
      c.save();
      c.translate(d * 0.7, d);
      fn(col);
      c.restore();
    }
  };
  relief((col) => {
    c.save();
    c.translate(x - 1, T + 41);
    c.scale(0.56, 0.56);
    hatMark(c, col);
    c.restore();
    for (const q of [-1, 1]) {
      line(c, [[x + q * 20, T + 34], ...twirl(x + q * 40, T + 27, 9, q > 0 ? 2.4 : 0.74, 1.3, q)], 2.6, col);
      line(c, [[x + q * 48, T + 34], ...twirl(x + q * 63, T + 28, 6, q > 0 ? 2.4 : 0.74, 1.2, q)], 2.2, col);
    }
  });

  // the door
  const cy = y + FIRE.dy,
    w = FIRE.w,
    h = FIRE.h,
    arch = (d) => {
      c.beginPath();
      c.moveTo(x - w / 2 - d, cy + h / 2 + d);
      c.lineTo(x - w / 2 - d, cy - h / 2 + 12 - d * 0.7);
      c.quadraticCurveTo(x, cy - h / 2 - 14 - d * 1.3, x + w / 2 + d, cy - h / 2 + 12 - d * 0.7);
      c.lineTo(x + w / 2 + d, cy + h / 2 + d);
      c.closePath();
    };
  c.lineJoin = 'round';
  arch(15);
  c.fillStyle = 'rgba(6,4,24,.55)';
  c.fill();
  arch(12);
  c.fillStyle = hg(c, x - 62, x + 62, [
    [0, '#6a76b0'],
    [0.3, '#454e84'],
    [1, '#20244a'],
  ]);
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.stroke();
  arch(9.4);
  c.strokeStyle = 'rgba(178,194,240,.55)';
  c.lineWidth = 1.2;
  c.stroke();
  // inside: soot, embers, logs
  c.save();
  arch(0);
  c.clip();
  c.fillStyle = vg(c, [
    [cy - h / 2, '#23101c'],
    [cy + 6, '#6b2419'],
    [cy + h / 2, '#d8602a'],
  ]);
  c.fillRect(x - w, cy - h, w * 2, h * 2);
  soft(c, x, cy + 24, 62, 40, '#ffb347', 0.9);
  for (let i = 0; i < 70; i++) {
    const a = x - w / 2 + R() * w,
      b = cy + h / 2 - R() * 9;
    c.fillStyle = ['#ffd36a', '#ff9238', '#c43f22', '#4a1a1c'][Math.floor(R() * 4)];
    oval(c, a, b, 2 + R() * 4, 1.4 + R() * 2);
    c.fill();
  }
  const log = (x0, y0, x1, y1, r) => {
    line(
      c,
      [
        [x0, y0],
        [x1, y1],
      ],
      r * 2 + 2.6,
      '#1d0d16',
    );
    line(
      c,
      [
        [x0, y0],
        [x1, y1],
      ],
      r * 2,
      '#4c2a2a',
    );
    line(
      c,
      [
        [x0, y0 + r * 0.55],
        [x1, y1 + r * 0.55],
      ],
      r * 0.75,
      '#ff8a34',
    );
    line(
      c,
      [
        [x0 + 2, y0 - r * 0.5],
        [x1 - 2, y1 - r * 0.5],
      ],
      r * 0.4,
      '#7d4a3c',
    );
    for (let u = 0.12; u < 0.95; u += 0.13)
      line(
        c,
        [
          [lerp(x0, x1, u), lerp(y0, y1, u) - r * 0.2],
          [lerp(x0, x1, u + 0.05), lerp(y0, y1, u + 0.05) + r * 0.3],
        ],
        1.2,
        '#1d0d16',
      );
    c.fillStyle = '#c98a5a';
    oval(c, x1, y1, r * 0.55, r * 0.92);
    c.fill();
    c.strokeStyle = '#5a2f28';
    c.lineWidth = 1;
    oval(c, x1, y1, r * 0.28, r * 0.5);
    c.stroke();
  };
  log(x - 38, cy + 27, x + 18, cy + 29, 7);
  log(x - 12, cy + 29, x + 36, cy + 26, 7);
  log(x - 28, cy + 15, x + 26, cy + 19, 6.4);
  c.restore();
  arch(0);
  c.strokeStyle = INK;
  c.lineWidth = 4;
  c.stroke();
  arch(-1.6);
  c.strokeStyle = 'rgba(255,170,90,.6)';
  c.lineWidth = 1.4;
  c.stroke();
  // screws, hinges on the left, the latch with its wooden grip on the right
  for (const [a, b] of [
    [-54, -28],
    [54, -28],
    [-54, 44],
    [54, 44],
  ]) {
    c.fillStyle = INK;
    oval(c, x + a, cy + b + 0.8, 2.8);
    c.fill();
    c.fillStyle = '#93a1d8';
    oval(c, x + a - 0.4, cy + b, 2);
    c.fill();
  }
  for (const b of [-16, 26]) plate(c, x - 72, cy + b - 7, 15, 14, 3);
  plate(c, x + 56, cy + 1, 14, 9, 3);
  line(
    c,
    [
      [x + 66, cy + 5],
      [x + 66, cy + 32],
    ],
    9,
    INK,
  );
  line(
    c,
    [
      [x + 66, cy + 8],
      [x + 66, cy + 31],
    ],
    6,
    '#a3694a',
  );
  line(
    c,
    [
      [x + 64.8, cy + 9],
      [x + 64.8, cy + 28],
    ],
    1.6,
    '#e8b888',
  );
  // below it slits for the air with the glow behind them, and the drawer for the ash
  for (let i = -3; i <= 3; i++) {
    line(
      c,
      [
        [x + i * 13 - 3.5, y - 87],
        [x + i * 13 + 3.5, y - 87],
      ],
      5.6,
      INK,
    );
    line(
      c,
      [
        [x + i * 13 - 3, y - 86.6],
        [x + i * 13 + 3, y - 86.6],
      ],
      2.6,
      '#f08038',
    );
  }
  plate(c, x - 40, y - 80, 80, 12, 2);
  c.fillStyle = INK;
  oval(c, x, y - 73, 5);
  c.fill();
  c.fillStyle = '#c9975e';
  oval(c, x, y - 74, 3.8);
  c.fill();
  c.fillStyle = '#ffe2b4';
  oval(c, x - 1.2, y - 75.2, 1.2);
  c.fill();
  // the top: a thick plate one sees from a little above, two rings to cook on
  const tp = [
    [x - 78, T - 20],
    [x + 78, T - 20],
    [x + 92, T],
    [x - 92, T],
  ];
  c.fillStyle = hg(c, x - 92, x + 92, [
    [0, '#6b78b2'],
    [0.4, '#4a5389'],
    [1, '#23284e'],
  ]);
  poly(c, tp);
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.stroke();
  for (const u of [44, -52]) {
    c.strokeStyle = rgba(INK, 0.8);
    c.lineWidth = 1.6;
    oval(c, x + u, T - 9.6, 29, 6.6);
    c.stroke();
    oval(c, x + u, T - 9.6, 18, 4);
    c.stroke();
  }
  // the pipe's collar
  c.fillStyle = '#12142c';
  oval(c, P + 2, T - 15, 27, 5);
  c.fill();
  pipe(P - 23, T - 29, 46, 13);
  c.fillStyle = '#5f6ca6';
  oval(c, P, T - 29, 23, 3.6);
  c.fill();
  pipe(P - 18, T - 60, 36, 31.5);
  plate(c, x - 94, T - 1, 188, 12, 4);

  kettle(c, x + 44, T - 8);
  // poker and brush on their hooks
  for (const [a, kind] of [
    [-94, 0],
    [98, 1],
  ]) {
    const X = x + a;
    line(
      c,
      [
        [X - 6, 440],
        [X + 6, 440],
      ],
      6,
      INK,
    );
    c.strokeStyle = INK;
    c.lineWidth = 4.4;
    oval(c, X, 451, 5.6);
    c.stroke();
    line(
      c,
      [
        [X, 458],
        [X, 580],
      ],
      6,
      INK,
    );
    line(
      c,
      [
        [X - 0.8, 458],
        [X - 0.8, 578],
      ],
      1.8,
      '#8c9ad0',
    );
    line(
      c,
      [
        [X, 462],
        [X, 492],
      ],
      7,
      '#8d5a48',
    );
    line(
      c,
      [
        [X - 1.4, 463],
        [X - 1.4, 490],
      ],
      1.8,
      '#e0ac80',
    );
    if (kind) {
      c.fillStyle = vg(c, [
        [576, '#c79a68'],
        [612, '#6a4648'],
      ]);
      poly(c, [
        [X - 7, 576],
        [X + 7, 576],
        [X + 12, 612],
        [X - 12, 612],
      ]);
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2;
      c.stroke();
      for (let i = -3; i <= 3; i++)
        line(
          c,
          [
            [X + i * 1.8, 582],
            [X + i * 3, 610],
          ],
          1,
          rgba(INK, 0.5),
        );
    } else
      line(
        c,
        curve(
          [
            [X, 578],
            [X + 1, 596],
            [X + 11, 600],
            [X + 14, 590],
          ],
          6,
        ),
        5,
        INK,
      );
  }
  // firelight on what is near
  c.save();
  c.globalCompositeOperation = 'soft-light';
  soft(c, x, y - 60, 170, 150, '#ffa04a', 0.75);
  c.restore();
  soft(c, x, y + 2, 120, 16, '#ff9a4a', 0.5);
  soft(c, x - 10, F + 44, 190, 34, '#ff9a4a', 0.3);
}
// an enamel kettle, its foot at x, y
function kettle(c, x, y) {
  shadow(c, x + 2, y + 1, 33, 4.5, 0.75);
  const body = curve(
      [
        [x - 25, y],
        [x - 31, y - 9],
        [x - 28, y - 25],
        [x - 13, y - 35],
        [x + 13, y - 35],
        [x + 28, y - 25],
        [x + 31, y - 9],
        [x + 25, y],
      ],
      7,
    ),
    spout = [
      ...curve(
        [
          [x + 24, y - 10],
          [x + 36, y - 17],
          [x + 36, y - 30],
          [x + 45, y - 37],
        ],
        7,
      ),
      ...curve(
        [
          [x + 38, y - 40],
          [x + 27, y - 33],
          [x + 26, y - 26],
          [x + 20, y - 24],
        ],
        7,
      ),
    ];
  const g = c.createRadialGradient(x - 12, y - 25, 2, x, y - 14, 38);
  g.addColorStop(0, '#ffc59a');
  g.addColorStop(0.35, '#d9694a');
  g.addColorStop(1, '#6d2436');
  // the bail behind the lid
  const bail = curve(
    [
      [x - 23, y - 30],
      [x - 21, y - 52],
      [x, y - 62],
      [x + 21, y - 52],
      [x + 23, y - 30],
    ],
    8,
  );
  line(c, bail, 4.4, INK);
  line(c, bail, 1.8, '#a9b6e4');
  line(c, bail.slice(11, 22), 8.4, INK);
  line(c, bail.slice(11, 22), 5.4, '#a3694a');
  for (const P of [spout, body]) {
    c.fillStyle = g;
    poly(c, P);
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 2.2;
    c.lineJoin = 'round';
    c.stroke();
  }
  line(
    c,
    [
      [x + 38.4, y - 39],
      [x + 44.6, y - 36.4],
    ],
    2.6,
    '#ffe3cc',
  );
  c.fillStyle = '#b84a40';
  oval(c, x, y - 35, 15, 4.4);
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 1.8;
  c.stroke();
  c.fillStyle = INK;
  oval(c, x, y - 41, 4.4);
  c.fill();
  c.fillStyle = '#e8b888';
  oval(c, x - 0.6, y - 41.6, 2.8);
  c.fill();
  line(
    c,
    curve(
      [
        [x - 24, y - 12],
        [x - 22, y - 22],
        [x - 14, y - 29],
      ],
      6,
    ),
    3,
    'rgba(255,240,226,.8)',
  );
  line(
    c,
    [
      [x - 25, y - 1.6],
      [x + 25, y - 1.6],
    ],
    2,
    rgba(INK, 0.6),
  );
}
