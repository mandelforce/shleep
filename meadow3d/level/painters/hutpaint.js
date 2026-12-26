// The hut half way up the high mountain (baking only: x:hut). Its own picture, so that the sheep can walk round behind it.
// Everything in units of the hut: 0,0 = middle of its sill. Door and window are where climb.js expects them.
import { mk, rnd, lerp, clamp, mix, vg, hg, poly, curve } from '../wilds.js';
import { HUT, HUT_BOX, CHIMNEY, SIGN } from '../climbplan.js';
import { iron, sprout } from './caplamp.js';
import { sleepyHat, twirl } from '../hats.js';
import { warm } from '../night.js';
import { line, halo } from '../yard.js';
import { footGrass, bushy } from '../props.js';
const TAU = 6.2832,
  dot = (c, x, y, a, b = a, r = 0) => {
    c.beginPath();
    c.ellipse(x, y, a, b, r, 0, TAU);
    c.fill();
  };
// one field stone, lit from the upper left
function stone(c, x, y, w, h, R) {
  const P = [],
    n = 9,
    a0 = R() * TAU;
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * TAU,
      q = 0.86 + R() * 0.2;
    P.push([x + Math.cos(a) * w * 0.5 * q, y + Math.sin(a) * h * 0.5 * q]);
  }
  P.push(P[0]);
  const S = curve(P, 4),
    t = R() * 0.35;
  c.fillStyle = '#1d3167';
  poly(
    c,
    S.map(([a, b]) => [x + (a - x) * 1.1, y + (b - y) * 1.14 + 0.5]),
  );
  c.fill();
  const g = c.createLinearGradient(x - w * 0.4, y - h * 0.5, x + w * 0.4, y + h * 0.5);
  g.addColorStop(0, mix('#cbdaf4', '#9db3dd', t));
  g.addColorStop(0.45, mix('#8fa5d3', '#6c84bb', t));
  g.addColorStop(1, '#44598f');
  c.fillStyle = g;
  poly(c, S);
  c.fill();
  c.strokeStyle = 'rgba(240,247,255,.65)';
  c.lineWidth = 0.7;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x - w * 0.34, y - h * 0.12);
  c.quadraticCurveTo(x - w * 0.24, y - h * 0.36, x + w * 0.1, y - h * 0.36);
  c.stroke();
  if (R() < 0.3) {
    c.fillStyle = 'rgba(64,150,122,.7)';
    dot(c, x - w * 0.1, y - h * 0.34, w * 0.26, h * 0.13);
  }
}
const beam = (c, x0, y0, x1, y1, w) => {
  line(c, '#27264a', w + 1.6, [x0, y0], [x1, y1]);
  line(c, '#6d5468', w, [x0, y0], [x1, y1]);
  const l = Math.hypot(x1 - x0, y1 - y0),
    nx = -(y1 - y0) / l,
    ny = (x1 - x0) / l,
    q = nx + ny > 0 ? -1 : 1;
  line(
    c,
    'rgba(216,186,176,.8)',
    w * 0.2,
    [x0 + nx * w * 0.28 * q, y0 + ny * w * 0.28 * q],
    [x1 + nx * w * 0.28 * q, y1 + ny * w * 0.28 * q],
  );
  line(
    c,
    'rgba(36,28,56,.5)',
    w * 0.14,
    [x0 - nx * w * 0.15 * q, y0 - ny * w * 0.15 * q],
    [x1 - nx * w * 0.15 * q, y1 - ny * w * 0.15 * q],
  );
};
const flower = (c, x, y, r, col) => {
  for (let i = 0; i < 5; i++) {
    const a = i * 1.2566 + x;
    c.fillStyle = col;
    dot(c, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.55, r * 0.5);
  }
  c.fillStyle = '#ffe08a';
  dot(c, x, y, r * 0.3);
};
const FLOWERS = ['#ffffff', '#dcd6ff', '#bcd2ff'];
// the roof: rows of thick turf laid over each other like tongues, from the eaves up
const RIDGE = curve(
    [
      [-94, -53],
      [-76, -72],
      [-54, -98],
      [-28, -124],
      [2, -139],
      [30, -130],
      [56, -104],
      [78, -76],
      [97, -52],
    ],
    10,
  ),
  EAVE = (x) => -50 - 13 * (1 - (x / 96) ** 2) + 1.5 * Math.sin(x * 0.2);
const top = (x) => {
  for (let i = 1; i < RIDGE.length; i++)
    if (x <= RIDGE[i][0]) {
      const [a, b] = [RIDGE[i - 1], RIDGE[i]];
      return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0] || 1));
    }
  return -52;
};
function roof(c) {
  const R = rnd(808),
    body = [...RIDGE];
  for (let x = 97; x >= -94; x -= 3) body.push([x, EAVE(x) + 5]);
  c.fillStyle = '#0d3b4a';
  poly(
    c,
    body.map(([x, y]) => [x * 1.015, y + 1.5]),
  );
  c.fill();
  c.fillStyle = hg(c, -94, 97, [
    [0, '#4aa98c'],
    [0.5, '#23786c'],
    [1, '#124c58'],
  ]);
  poly(c, body);
  c.fill();
  // nothing stands out over the slope but a few tufts
  c.save();
  poly(c, [...RIDGE.map(([x, y], i) => [x * 1.01, y - 1.2 - (i % 3) * 0.9]), [130, -40], [130, 40], [-130, 40], [-130, -40]]);
  c.clip();
  const rows = 11;
  for (let r = 0; r < rows; r++) {
    const v = r / (rows - 1);
    for (let x = -96 + (r % 2) * 3.4; x < 98; x += 6.8) {
      const u = clamp((x + 94) / 191),
        yt = top(clamp(x, -93, 96)),
        ye = EAVE(x) + 5,
        y = lerp(ye, yt + 3, v);
      if (ye - yt < 8 && r > 2) continue;
      if (y - yt < -1) continue;
      const w = 4.6 + R() * 1.6,
        l = (13 + R() * 6) * (1 - v * 0.25),
        lean = (u - 0.5) * 7,
        lit = clamp(0.78 - u * 0.75 + v * 0.18 + (R() - 0.5) * 0.26);
      c.fillStyle = mix('#0f4a55', '#6fce9e', lit);
      c.beginPath();
      c.moveTo(x - w - lean * 0.4, y - l * 0.7);
      c.quadraticCurveTo(x - w, y + l * 0.05, x + lean * 0.3, y + l * 0.42);
      c.quadraticCurveTo(x + w, y + l * 0.05, x + w - lean * 0.4, y - l * 0.7);
      c.closePath();
      c.fill();
      c.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const q = ((i - 1.5) / 2) * w * 0.8;
        c.strokeStyle = i % 2 ? `rgba(196,246,212,${0.16 + lit * 0.4})` : 'rgba(6,44,58,.4)';
        c.lineWidth = 0.65;
        c.beginPath();
        c.moveTo(x + q - lean * 0.4, y - l * 0.6);
        c.lineTo(x + q * 0.7 + lean * 0.25, y + l * (0.12 + R() * 0.2));
        c.stroke();
      }
    }
  }
  c.restore();
  // light along the left slope, a braided ridge
  c.strokeStyle = 'rgba(206,255,226,.85)';
  c.lineWidth = 1.5;
  c.beginPath();
  RIDGE.filter((p) => p[0] < 6).forEach((p, i) => (i ? c.lineTo(p[0], p[1] + 0.8) : c.moveTo(p[0], p[1] + 0.8)));
  c.stroke();
  for (let x = -46; x < 48; x += 4.6) {
    const y = top(x);
    c.fillStyle = x < 2 ? '#8ad8ac' : '#3d9a86';
    dot(c, x, y + 1, 4.2, 2.6, x < 0 ? -0.9 : 0.5);
    c.strokeStyle = 'rgba(8,52,62,.6)';
    c.lineWidth = 0.6;
    c.beginPath();
    c.moveTo(x - 1.6, y + 3);
    c.lineTo(x + 1.8, y - 1);
    c.stroke();
  }
  for (let i = 0; i < 40; i++) {
    const x = -86 + R() * 172,
      y = lerp(top(x) + 4, EAVE(x), Math.pow(R(), 0.8));
    if (Math.hypot(x + 2, y + 92) < 20) continue;
    flower(c, x, y, 1.3 + R() * 1.1, FLOWERS[i % 3]);
  }
  // shade under the eaves' edge
  for (let i = 0; i < 46; i++) {
    const x = -90 + R() * 182,
      y = EAVE(x) + 7;
    line(c, i % 2 ? '#2b8674' : '#5fc29a', 0.8, [x, y], [x + (R() - 0.5) * 3, y + 3 + R() * 6]);
  }
}
// a round window under an eyebrow of turf
function dormer(c) {
  const x = -2,
    y = -91;
  c.fillStyle = 'rgba(6,40,54,.38)';
  dot(c, x + 1.5, y + 2, 16, 13.5);
  c.fillStyle = '#dfe8f8';
  dot(c, x, y, 13, 12);
  c.fillStyle = '#4b3b58';
  dot(c, x, y, 10.4);
  c.fillStyle = vg(c, [
    [y - 9, '#ffbf55'],
    [y + 9, '#fff1b8'],
  ]);
  dot(c, x, y, 8.6);
  line(c, '#4b3b58', 1.6, [x, y - 9], [x, y + 9]);
  line(c, '#4b3b58', 1.6, [x - 9, y], [x + 9, y]);
  const R = rnd(33);
  for (let i = 0; i < 17; i++) {
    const a = Math.PI * (1.02 + (0.96 * i) / 16),
      q = 14.5;
    const X = x + Math.cos(a) * q * 1.12,
      Y = y + Math.sin(a) * q;
    c.fillStyle = mix('#7fd6a8', '#1c6a68', clamp(i / 16 + (R() - 0.5) * 0.25));
    dot(c, X, Y, 4.6, 2.9, a);
  }
}
function chimney(c) {
  const R = rnd(61),
    { x, y } = CHIMNEY,
    w = 17;
  c.fillStyle = '#1f3368';
  c.fillRect(x - w / 2 - 1.5, y + 7, w + 3, 72);
  for (let j = 0; j < 9; j++)
    for (let i = 0; i < 2; i++) {
      const l = j % 2 ? 0.42 : 0.6,
        W = (i ? 1 - l : l) * w,
        X = x - w / 2 + (i ? l * w : 0) + W / 2;
      stone(c, X, y + 13 + j * 7.4, W, 7.2, R);
    }
  for (let i = 0; i < 4; i++) stone(c, x - 9 + i * 6.1, y + 6, 7.2, 5.6, R);
  c.fillStyle = hg(c, x - 6, x + 6, [
    [0, '#d79a86'],
    [0.5, '#a96a68'],
    [1, '#5c3c55'],
  ]);
  poly(c, [
    [x - 5.4, y + 4],
    [x - 6.4, y - 7],
    [x + 6.4, y - 7],
    [x + 5.4, y + 4],
  ]);
  c.fill();
  c.fillStyle = '#e6b39c';
  dot(c, x, y - 7, 6.8, 2);
  c.fillStyle = '#2b1f3c';
  dot(c, x, y - 7, 5, 1.2);
}
// a small sheep on the weather vane
function vane(c) {
  const x = 14,
    y = -138,
    D = '#2c4a9c',
    W = '#c4d6f8';
  line(c, D, 1.8, [x, y + 4], [x, y - 18]);
  line(c, D, 1.3, [x - 11, y - 8], [x + 10, y - 8]);
  c.fillStyle = D;
  poly(c, [
    [x + 9, y - 11.5],
    [x + 15, y - 8],
    [x + 9, y - 4.5],
  ]);
  c.fill();
  for (const a of [-4.4, -2, 2.4, 4.8]) line(c, D, 1.4, [x + a, y - 22], [x + a, y - 16.4]);
  c.fillStyle = W;
  for (const [a, b, r] of [
    [-5, -24, 3.6],
    [0, -27, 4.6],
    [5, -25.4, 4],
    [0, -22.6, 4],
    [6.4, -23, 3],
  ])
    dot(c, x + a, y + b, r);
  c.fillStyle = D;
  dot(c, x - 9.4, y - 25, 2.5, 3.5, 0.45);
  dot(c, x - 6.4, y - 27.4, 2.2, 1.1, -0.5);
}
function walls(c) {
  const P = curve(
      [
        [-62, 0],
        [-65, -28],
        [-62, -62],
        [62, -62],
        [65, -28],
        [62, 0],
      ],
      5,
    ),
    R = rnd(17);
  c.fillStyle = hg(c, -66, 66, [
    [0, '#f1f6ff'],
    [0.4, '#cbd8f0'],
    [0.75, '#93a7d4'],
    [1, '#5d73ab'],
  ]);
  poly(c, P);
  c.fill();
  c.save();
  poly(c, P);
  c.clip();
  for (let i = 0; i < 90; i++) {
    const x = -64 + R() * 128,
      y = -60 + R() * 58;
    c.fillStyle = R() < 0.5 ? 'rgba(255,255,255,.16)' : 'rgba(76,98,156,.13)';
    dot(c, x, y, 2 + R() * 6, 1 + R() * 2.4, (R() - 0.5) * 0.5);
  }
  for (const [x, y] of [
    [-48, -30],
    [52, -14],
    [6, -44],
  ]) {
    c.strokeStyle = 'rgba(66,84,142,.6)';
    c.lineWidth = 0.7;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + 4, y + 5);
    c.lineTo(x + 2, y + 9);
    c.lineTo(x + 6, y + 14);
    c.stroke();
  }
  // light that falls out of door and window
  halo(c, 28, -34, 34, 0.55);
  halo(c, -38, -36, 20, 0.5);
  c.fillStyle = vg(c, [
    [-64, 'rgba(22,38,92,.75)'],
    [-46, 'rgba(22,38,92,.28)'],
    [-34, 'rgba(22,38,92,0)'],
  ]);
  c.fillRect(-70, -66, 140, 40);
  c.restore();
  for (let i = 0; i < 15; i++) {
    const x = -62 + i * 8.9;
    if (x > -38 && x < 1) continue;
    stone(c, x, -4 - (i % 2), 10 + R() * 2, 9 + R() * 2, R);
    if (R() < 0.7) stone(c, x + 4, -11, 8, 6, R);
  }
  beam(c, -61, -2, -62, -58, 5.5);
  beam(c, 61, -2, 62, -58, 5.5);
  beam(c, 7, -8, 7, -56, 4.4);
  beam(c, -40, -8, -40, -56, 4.4);
  beam(c, -59, -14, -43, -44, 3.6);
  beam(c, 48, -52, 59, -28, 3.4);
  beam(c, -62, -54, 62, -54, 5);
}
function door(c) {
  const x = -17,
    w = 13.5,
    h = 47,
    A = (q, d) => {
      c.beginPath();
      c.moveTo(x - w - q, d);
      c.lineTo(x - w - q, -h + w);
      c.arc(x, -h + w, w + q, Math.PI, 0);
      c.lineTo(x + w + q, d);
      c.closePath();
    };
  const R = rnd(4);
  c.fillStyle = '#2a2748';
  A(5, 0);
  c.fill();
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (1 + i / 8);
    stone(c, x + Math.cos(a) * (w + 3), -h + w + Math.sin(a) * (w + 3), 7, 6, R);
  }
  for (const q of [-1, 1]) for (let i = 0; i < 5; i++) stone(c, x + q * (w + 3), -4 - i * 7, 6.4, 6.8, R);
  c.fillStyle = hg(c, x - w, x + w, [
    [0, '#5a74b2'],
    [1, '#2c3a70'],
  ]);
  A(0, 0);
  c.fill();
  c.save();
  A(0, 0);
  c.clip();
  for (const q of [-0.68, -0.34, 0, 0.34, 0.68]) {
    line(c, '#1a2450', 0.9, [x + q * w, 0], [x + q * w, -h]);
    line(c, 'rgba(170,196,240,.35)', 0.6, [x + q * w + 1, 0], [x + q * w + 1, -h]);
  }
  for (const y of [-9, -31]) {
    line(c, '#141c40', 2.2, [x - w, y], [x + 5, y]);
    c.fillStyle = '#8fa4d6';
    for (const a of [-9, -3, 3]) dot(c, x + a, y, 0.6);
  }
  c.restore();
  // a small heart in it with light behind, the knob
  c.fillStyle = '#ffd672';
  dot(c, x - 1.6, -36.4, 2);
  dot(c, x + 1.6, -36.4, 2);
  poly(c, [
    [x - 3.4, -35.6],
    [x + 3.4, -35.6],
    [x, -31.4],
  ]);
  c.fill();
  c.fillStyle = '#ffd766';
  dot(c, x + 8.4, -21, 1.7);
}
function windowBox(c) {
  const x = 28,
    y = -34,
    R = rnd(12);
  c.fillStyle = '#e4ecfa';
  dot(c, x, y, 18);
  c.fillStyle = '#4b3b58';
  dot(c, x, y, 16.2);
  c.fillStyle = vg(c, [
    [y - 14, '#ffc25a'],
    [y + 14, '#fff2bd'],
  ]);
  dot(c, x, y, 13.7);
  c.save();
  c.beginPath();
  c.arc(x, y, 13.7, 0, TAU);
  c.clip();
  for (const q of [-1, 1]) {
    c.fillStyle = 'rgba(255,250,232,.85)';
    c.beginPath();
    c.moveTo(x + q * 14, y - 15);
    c.lineTo(x + q * 2, y - 15);
    c.quadraticCurveTo(x + q * 5, y - 2, x + q * 13, y + 3);
    c.closePath();
    c.fill();
    line(c, 'rgba(206,150,96,.5)', 0.8, [x + q * 6, y - 13], [x + q * 9, y - 2]);
  }
  c.restore();
  line(c, '#4b3b58', 2, [x, y - 14], [x, y + 14]);
  line(c, '#4b3b58', 2, [x - 14, y], [x + 14, y]);
  c.fillStyle = '#3a2f50';
  c.fillRect(x - 19, y + 17, 38, 9);
  c.fillStyle = '#8a6a72';
  c.fillRect(x - 18, y + 17.6, 36, 7);
  line(c, 'rgba(236,206,190,.7)', 0.8, [x - 17, y + 18.6], [x + 17, y + 18.6]);
  for (let i = 0; i < 30; i++) {
    const a = x - 18 + R() * 36,
      b = y + 18 - R() * 5;
    c.fillStyle = ['#2c8a72', '#4fb48c', '#17605f'][i % 3];
    dot(c, a, b, 2.6, 1.6, R() * 3);
  }
  for (let i = 0; i < 13; i++) flower(c, x - 17 + i * 2.8, y + 14.5 - (i % 3) * 1.6, 2.2, FLOWERS[i % 3]);
}
// firewood under a little roof on the right
function wood(c) {
  const R = rnd(71);
  c.fillStyle = '#17244f';
  poly(c, [
    [65, 0],
    [66, -34],
    [97, -27],
    [96, 0],
  ]);
  c.fill();
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 4; i++) {
      const x = 70 + i * 7.4 + (j % 2) * 2.4,
        y = -4 - j * 6.3;
      if (x > 95) continue;
      const r = 3.4 + R() * 0.5;
      c.fillStyle = '#4c3850';
      dot(c, x, y, r);
      c.fillStyle = mix('#e0b795', '#b88a78', i / 4);
      dot(c, x - 0.3, y - 0.3, r * 0.76);
      c.strokeStyle = 'rgba(110,70,72,.7)';
      c.lineWidth = 0.5;
      c.beginPath();
      c.arc(x - 0.3, y - 0.3, r * 0.4, 0, TAU);
      c.stroke();
    }
  beam(c, 97, 0, 97, -28, 3);
  for (let i = 0; i < 7; i++) {
    const x = 63 + i * 6.2,
      y = -38 + i * 1.7;
    c.fillStyle = mix('#57b893', '#16565c', i / 7);
    poly(
      c,
      curve(
        [
          [x - 4, y - 3],
          [x + 5, y - 1.5],
          [x + 4, y + 8],
          [x, y + 10],
          [x - 4, y + 7],
          [x - 4, y - 3],
        ],
        3,
      ),
    );
    c.fill();
  }
}
// a bench, a milk can and a watering can on the left; a lantern by the door
function yard(c) {
  for (const x of [-93, -71]) beam(c, x, 0, x, -12, 3);
  beam(c, -98, -13, -66, -13, 4);
  beam(c, -97, -24, -67, -24, 3.4);
  for (const x of [-94, -70]) beam(c, x, -13, x, -26, 2.4);
  c.fillStyle = hg(c, -86, -75, [
    [0, '#f2f7ff'],
    [0.5, '#a6b8de'],
    [1, '#51679f'],
  ]);
  poly(
    c,
    curve(
      [
        [-85, -15],
        [-85.5, -23],
        [-83, -26],
        [-83, -29],
        [-78, -29],
        [-78, -26],
        [-75.5, -23],
        [-76, -15],
        [-85, -15],
      ],
      3,
    ),
  );
  c.fill();
  c.fillStyle = '#7387b8';
  dot(c, -80.5, -29, 3.2, 1.2);
  line(c, '#1c2750', 1.6, [-39, -46], [-49, -46]);
  line(c, '#1c2750', 1.1, [-48, -46], [-48, -42]);
  halo(c, -48, -36, 30, 0.75);
  c.fillStyle = '#22305f';
  poly(c, [
    [-53, -39],
    [-48, -43.5],
    [-43, -39],
  ]);
  c.fill();
  c.fillStyle = '#ffdc74';
  c.fillRect(-51.5, -39, 7, 8.6);
  c.fillStyle = '#fff6cf';
  dot(c, -48, -34.6, 1.8, 2.8);
  c.strokeStyle = '#22305f';
  c.lineWidth = 0.9;
  c.strokeRect(-51.5, -39, 7, 8.6);
}
// the terrace it stands on: a dry wall with turf on top, its foot straight on the rock, and steps from the door to the way
function terrace(c) {
  const R = rnd(90),
    side = (y) => 113 + y * 0.1; // it leans in a little toward the top
  // the shade at its foot
  c.save();
  c.filter = `blur(${2.4 * c.getTransform().a}px)`;
  c.fillStyle = 'rgba(8,24,66,.7)';
  dot(c, 4, 39, 122, 5);
  c.restore();
  c.fillStyle = '#1b2f66';
  poly(c, [
    [-side(1), 1],
    [side(1), 1],
    [side(38), 38.5],
    [-side(38), 38.5],
  ]);
  c.fill();
  // the lower the row, the bigger its stones; great ones at the corners
  for (let j = 0, y = 5; j < 4; j++) {
    const h = 8 + j * 1.3,
      s = side(y);
    for (let x = -s + 9; x < s - 12;) {
      const w = (11 + R() * 10) * (1 + j * 0.09);
      stone(c, x + w / 2, y + (R() - 0.5) * 0.8, w, h + R(), R);
      x += w * 0.94;
    }
    for (const q of [-1, 1]) stone(c, q * (s - 6 - (j % 2) * 3), y, 17 + (j % 2) * 6, h + 1.6, R);
    y += h + 0.9;
  }
  for (let i = 0; i < 5; i++) {
    const w = 17 + i * 3.4,
      y = 3 + i * 7.6,
      x = -17 - i * 3.6;
    c.fillStyle = '#1a2c60';
    poly(c, [
      [x - w, y],
      [x + w, y],
      [x + w, y + 9],
      [x - w, y + 9],
    ]);
    c.fill();
    c.fillStyle = vg(c, [
      [y, '#e6eefc'],
      [y + 3.4, '#a9bbe2'],
    ]);
    poly(
      c,
      curve(
        [
          [x - w, y + 1],
          [x, y - 0.8],
          [x + w, y + 1],
          [x + w - 1, y + 3.6],
          [x - w + 1, y + 3.6],
          [x - w, y + 1],
        ],
        3,
      ),
    );
    c.fill();
    c.fillStyle = '#6379b2';
    c.fillRect(x - w + 1, y + 3.4, 2 * w - 2, 3.8);
  }
}
// the wrought iron post by the steps with an arm the sign hangs from, twirls like those of the lamps
function arm(c) {
  const { x, y } = SIGN,
    px = -101;
  iron(c, 1.7, sprout([px, -30], twirl(px - 7, -36, 5.6, 0.9, 1.2, -1)));
  iron(
    c,
    3.2,
    curve(
      [
        [px, 6],
        [px + 1, -30],
        [px - 0.6, -64],
        [px, -96],
      ],
      8,
    ),
  );
  iron(
    c,
    2.6,
    curve(
      [
        [px, y - 2],
        [px - 14, y - 4.5],
        [x, y - 3],
        [x - 12, y - 2],
      ],
      6,
    ),
  );
  iron(c, 1.9, sprout([x - 11, y - 2], twirl(x - 16, y - 7, 5.4, 1.5, 1.25, 1)));
  iron(c, 1.9, sprout([px, -66], twirl(px - 9, -73, 6.4, 1.1, 1.3, -1)));
  iron(c, 2.2, [[px, -95], ...twirl(px + 6, -98, 6.2, Math.PI, 1.3, 1)]);
}
// the sign itself (x:hutsign): a round of lit parchment in an iron ring with the sleepy hat on it, a little board below. climb.js swings it
export function signPic(k) {
  const { w, h } = SIGN,
    o = mk(Math.round(w * k), Math.round(h * k)),
    c = o.getContext('2d');
  c.setTransform(k, 0, 0, k, (w / 2) * k, 0);
  warm(() => {
    for (const q of [-1, 1]) line(c, '#12183c', 1.1, [q * 1.5, 0], [q * 9, 9]);
    c.fillStyle = '#12183c';
    dot(c, 0, 1.2, 2);
    const g = c.createRadialGradient(-3, 22, 2, 0, 25, 20);
    g.addColorStop(0, '#fff6cf');
    g.addColorStop(0.6, '#ffd98a');
    g.addColorStop(1, '#ef9a4a');
    dot(c, 0, 25, 20.4);
    c.fillStyle = '#8f9cd6';
    dot(c, -0.4, 24.6, 19.4);
    c.fillStyle = '#12183c';
    dot(c, 0, 25, 18.8);
    c.fillStyle = g;
    dot(c, 0, 25, 17.6);
    c.save();
    c.translate(-0.6, 34.4);
    c.scale(0.6, 0.6);
    sleepyHat(c, 'ember');
    c.restore();
    // the board
    for (const q of [-1, 1]) line(c, '#12183c', 1.1, [q * 11, 41], [q * 12, 48]);
    c.fillStyle = '#27264a';
    c.beginPath();
    c.roundRect(-24, 46.4, 48, 15.4, 4.4);
    c.fill();
    c.fillStyle = vg(c, [
      [47, '#c99272'],
      [61, '#7d5660'],
    ]);
    c.beginPath();
    c.roundRect(-22.8, 47.5, 45.6, 13.2, 3.4);
    c.fill();
    line(c, 'rgba(255,226,196,.75)', 0.8, [-20, 48.4], [20, 48.4]);
    c.fillStyle = '#fff3d6';
    c.strokeStyle = '#3a2440';
    c.lineWidth = 2;
    c.lineJoin = 'round';
    c.textAlign = 'center';
    c.font = '700 10.5px Georgia, "DejaVu Serif", serif';
    c.strokeText('Naptime', 0, 57.8, 42);
    c.fillText('Naptime', 0, 57.8, 42);
  });
  return o;
}
export function hutPic(k) {
  const [X, Y, W, H] = HUT_BOX,
    o = mk(Math.round(W * k), Math.round(H * k)),
    c = o.getContext('2d');
  c.setTransform(k, 0, 0, k, -X * k, -Y * k);
  c.translate(HUT.x, HUT.y);
  c.scale(HUT.s, HUT.s);
  const R = rnd(202);
  warm(() => {
    c.save();
    c.filter = `blur(${7 * k}px)`;
    c.fillStyle = 'rgba(8,20,62,.5)';
    poly(c, [
      [-92, 8],
      [-88, -60],
      [6, -126],
      [104, -54],
      [112, 10],
      [70, 44],
      [-60, 44],
    ]);
    c.fill();
    c.restore();
    terrace(c);
  });
  // turf along the terrace's edge
  for (const [a, b] of [
    [-117, -37],
    [6, 119],
  ]) {
    for (let x = a; x < b; x += 2.6) {
      const h = 3 + R() * 6;
      c.fillStyle = ['#2f8a44', '#5cb23a', '#1f7046'][Math.floor(R() * 3)];
      c.beginPath();
      c.ellipse(x, 3 + h * 0.4, 2.6, h * 0.7, 0, 0, TAU);
      c.fill();
    }
    footGrass(c, (a + b) / 2, 2, b - a, 8, 60, R);
  }
  warm(() => {
    chimney(c);
    walls(c);
    door(c);
    windowBox(c);
    wood(c);
    yard(c);
    roof(c);
    dormer(c);
    vane(c);
    arm(c);
  });
  bushy(c, -57, 5, 11, 0.1, 9, 1);
  bushy(c, 66, 6, 10, 0.2, 21, 1);
  bushy(c, 108, 6, 14, 0.25, 31, 0);
  bushy(c, -110, 7, 12, 0.1, 41, 1);
  // mushrooms by the steps
  warm(() => {
    for (const [x, y, s] of [
      [14, 4, 1],
      [20, 5, 0.7],
      [-108, 4, 0],
    ]) {
      if (!s) continue;
      line(c, '#e8eefb', 2.6 * s, [x, y], [x, y - 6 * s]);
      c.fillStyle = '#b9a6ec';
      c.beginPath();
      c.ellipse(x, y - 6 * s, 5.4 * s, 4.4 * s, 0, Math.PI, 0);
      c.fill();
      c.fillStyle = '#fff';
      dot(c, x - 2 * s, y - 8 * s, 0.9 * s);
      dot(c, x + 1.8 * s, y - 7.4 * s, 0.7 * s);
    }
    // light from the lantern on the sill and the steps
    c.save();
    c.globalCompositeOperation = 'source-atop';
    const g = c.createRadialGradient(-30, 4, 2, -30, 4, 46);
    g.addColorStop(0, 'rgba(255,206,112,.42)');
    g.addColorStop(1, 'rgba(255,190,90,0)');
    c.fillStyle = g;
    c.fillRect(-90, -30, 120, 80);
    c.restore();
  });
  return o;
}
