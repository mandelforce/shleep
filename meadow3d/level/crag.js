// The end of the level on the right: a mountain of rock and grass standing in the forest. A waterfall comes down its face, and
// behind the water there is a cave (cave.js is its inside, fall.js the living water). World units.
import { mk, rnd, lerp, smooth, mix, rgba, vg, poly, N1, N2, curve, onLayer, fern, boulder } from './wilds.js';
import { footGrass } from './props.js';
import { FALL2 } from './cascade.js';
import { clamp } from './util.js';
const TAU = 6.2832;
export const FALL = { x: 8860, lip: 96, pool: 716, half: 58, foot: 72 }; // the waterfall: middle, top and bottom, half widths
export const MOUTH = { x: 8860, y: 716, w: 118, h: 218 }; // the cave's mouth behind it
export const BASIN = { x: 8850, y: 744, rx: 214, ry: 45 };
// higher up the water comes down in two more falls, from ledge to ledge; and one far away, down the cliff behind the hill
// (their beds are painted by highpaint.js, on the mountain itself)
export const HIGH = [{ x: 8936, lip: -252, pool: 78, half: 30, foot: 40 }];
const wet = (x, y) => Math.abs(x - FALL.x) < 74 + (y - 100) * 0.03;
// one weathered block of the rock face: moonlit from the left and above, a dark crack below it
function block(c, x, y, w, h, R, t) {
  const j = () => (R() - 0.5) * 0.2,
    P = [
      [x - w * (0.5 + j()), y - h * (0.42 + j())],
      [x - w * (0.16 + j()), y - h * (0.54 + j())],
      [x + w * (0.3 + j()), y - h * (0.5 + j())],
      [x + w * (0.52 + j()), y - h * (0.22 + j())],
      [x + w * (0.48 + j()), y + h * (0.34 + j())],
      [x + w * (0.12 + j()), y + h * (0.52 + j())],
      [x - w * (0.36 + j()), y + h * (0.46 + j())],
      [x - w * (0.54 + j()), y + h * (0.1 + j())],
    ];
  const S = curve([...P, P[0]], 3),
    g = c.createLinearGradient(x - w * 0.5, y - h * 0.6, x + w * 0.45, y + h * 0.6);
  g.addColorStop(0, mix('#8fa9cc', '#5c7aa8', t));
  g.addColorStop(0.4, mix('#6380ad', '#3f5c8c', t));
  g.addColorStop(1, mix('#36507f', '#22375f', t));
  c.fillStyle = g;
  poly(c, S);
  c.fill();
  c.strokeStyle = rgba('#c4d8f0', 0.5 * (1 - t * 0.6));
  c.lineWidth = 1.7;
  c.beginPath();
  S.slice(1, 10).forEach(([a, b], i) => (i ? c.lineTo(a + 1, b + 1.6) : c.moveTo(a + 1, b + 1.6)));
  c.stroke();
  for (let i = 0; i < 2 + w / 34; i++) {
    const a = x + (R() - 0.5) * w * 0.7,
      b = y + (R() - 0.5) * h * 0.5,
      l = h * (0.16 + R() * 0.3);
    c.strokeStyle = R() < 0.5 ? 'rgba(18,34,72,.38)' : 'rgba(178,202,232,.24)';
    c.lineWidth = 1 + R();
    c.beginPath();
    c.moveTo(a, b);
    c.lineTo(a + (R() - 0.3) * l * 0.5, b + l * 0.5);
    c.lineTo(a + (R() - 0.5) * l * 0.4, b + l);
    c.stroke();
  }
}
// a grassy shelf: turf that hangs over the rock below it in soft tongues
function shelf(c, x0, x1, y, d, seed, px, carry = true) {
  const R = rnd(seed),
    T = [],
    B = [],
    n = Math.round((x1 - x0) / 11),
    Y = (u) => y + 7 * Math.sin(u * 5 + seed) - 6 * Math.sin(Math.PI * u);
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      x = lerp(x0, x1, u),
      e = Math.pow(Math.sin(Math.PI * clamp(u, 0.02, 0.98)), 0.4);
    T.push([x, Y(u)]);
    B.unshift([x, Y(u) + 5 + d * e * (0.42 + 0.58 * N1(i * 0.62 + seed)) + (i % 2 ? 5 * R() : 0)]);
  }
  // the ledge of rock that carries it
  if (carry) {
    const m = Math.max(2, Math.round((x1 - x0) / 62)),
      s = ((x1 - x0) * 0.86) / m;
    c.save();
    c.filter = `blur(${9 * px}px)`;
    c.fillStyle = 'rgba(8,22,54,.6)';
    c.beginPath();
    c.ellipse((x0 + x1) / 2 + 6, y + d + 26, (x1 - x0) * 0.46, 20, 0, 0, TAU);
    c.fill();
    c.restore();
    for (let i = 0; i < m; i++) {
      const u = (i + 0.5) / m;
      block(
        c,
        lerp(x0, x1, 0.07 + 0.86 * u),
        y + 20 + 12 * Math.sin(Math.PI * u) + R() * 5,
        s * 1.22,
        36 + 22 * Math.sin(Math.PI * u) + R() * 8,
        rnd(seed * 13 + i),
        0.02 + R() * 0.16,
      );
    }
  }
  c.save();
  c.filter = `blur(${5 * px}px)`;
  c.fillStyle = 'rgba(8,24,56,.4)';
  poly(
    c,
    [...T, ...B].map(([a, b]) => [a + 2, b + 7]),
  );
  c.fill();
  c.restore();
  c.fillStyle = vg(c, [
    [y - 6, '#8fd050'],
    [y + d * 0.35, '#3f9a48'],
    [y + d, '#1b6650'],
  ]);
  poly(c, [...T, ...B]);
  c.fill();
  c.save();
  poly(c, [...T, ...B]);
  c.clip();
  for (let i = 0; i < ((x1 - x0) * d) / 26; i++) {
    const x = lerp(x0, x1, R()),
      v = R(),
      b = y + v * d,
      l = 4 + R() * 6;
    c.strokeStyle = R() < 0.6 - v * 0.4 ? 'rgba(196,240,110,.5)' : 'rgba(8,76,62,.42)';
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(x, b - l);
    c.quadraticCurveTo(x + (R() - 0.5) * 3, b, x + (R() - 0.5) * 6, b + l * 0.7);
    c.stroke();
  }
  c.restore();
  c.strokeStyle = 'rgba(218,250,160,.75)';
  c.lineWidth = 2;
  c.beginPath();
  T.forEach(([a, b], i) => (i ? c.lineTo(a, b + 1) : c.moveTo(a, b + 1)));
  c.stroke();
  for (let i = 0; i < n; i += 5) footGrass(c, T[i][0] + 14, T[i][1] + 5, 56, 13, 14, R);
}
// ivy and hanging moss from a ledge
function vine(c, x, y, l, R) {
  const b = (R() - 0.5) * 22;
  c.strokeStyle = '#1d6b4e';
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x + b, y + l * 0.5, x + b * 0.4, y + l);
  c.stroke();
  for (let i = 1; i < l / 7; i++) {
    const t = i / (l / 7),
      u = 2 * t * (1 - t) * b + t * t * b * 0.4,
      s = (5.4 - t * 2.6) * (0.8 + R() * 0.4),
      q = i % 2 ? 1 : -1;
    c.fillStyle = ['#7cc644', '#3f9a48', '#23704c'][Math.floor(R() * 3)];
    c.beginPath();
    c.ellipse(x + u + q * s * 0.8, y + l * t, s, s * 0.62, q * 0.6, 0, TAU);
    c.fill();
  }
}
// the mountain itself, up to its tip, stands behind all this: highpaint.js
export { shelf, vine };
export function paintCrag(c, view, px) {
  if (view[1] < 7400) return;
  onLayer(
    c,
    (k) => {
      k.save();
      // the wet, dark gully the water has cut
      k.filter = `blur(${12 * px}px)`;
      k.fillStyle = 'rgba(8,24,58,.72)';
      poly(k, [
        [FALL.x - 66, FALL.lip - 10],
        [FALL.x + 66, FALL.lip - 10],
        [FALL.x + 92, FALL.pool + 20],
        [FALL.x - 92, FALL.pool + 20],
      ]);
      k.fill();
      for (const f of HIGH) {
        poly(k, [
          [f.x - f.half * 1.3, f.lip - 8],
          [f.x + f.half * 1.3, f.lip - 8],
          [f.x + f.foot * 1.5, f.pool + 14],
          [f.x - f.foot * 1.5, f.pool + 14],
        ]);
        k.fill();
      }
      poly(k, [
        [FALL2.x - 20, FALL2.lip - 6],
        [FALL2.x + 20, FALL2.lip - 6],
        [FALL2.x + 32, FALL2.pool + 10],
        [FALL2.x - 32, FALL2.pool + 10],
      ]);
      k.fill();
      k.filter = 'none';
      // the cave's mouth: old stones round a dark way in, and far inside a little light
      {
        const { x, y, w, h } = MOUTH,
          A = (s) => {
            const L = [];
            for (let i = 0; i <= 26; i++) {
              const a = Math.PI * (1 + i / 26);
              L.push([
                x + Math.cos(a) * w * 0.5 * s * (1 + 0.05 * Math.sin(i * 1.7)),
                y - h * 0.52 + Math.sin(a) * h * 0.48 * s * (1 + 0.04 * Math.sin(i * 2.3)),
              ]);
            }
            return [[x - w * 0.5 * s, y + 20], ...L, [x + w * 0.5 * s, y + 20]];
          },
          R = rnd(66);
        for (let i = 0; i < 15; i++) {
          const a = Math.PI * (0.94 + (i / 14) * 1.12),
            q = i < 1 || i > 13;
          block(
            k,
            x + Math.cos(a) * w * 0.6,
            y - h * 0.5 + Math.sin(a) * h * 0.56 + (q ? 18 : 0),
            40 + R() * 16,
            36 + R() * 14,
            rnd(i + 9),
            0.25 + R() * 0.3,
          );
        }
        k.fillStyle = vg(k, [
          [y - h, '#0a1c40'],
          [y, '#0c2c4c'],
        ]);
        poly(k, A(1));
        k.fill();
        k.save();
        poly(k, A(1));
        k.clip();
        const g = k.createRadialGradient(x + 8, y - h * 0.3, 4, x + 8, y - h * 0.3, w * 0.7);
        for (const [q, a] of [
          [0, 0.95],
          [0.3, 0.5],
          [1, 0],
        ])
          g.addColorStop(q, `rgba(70,190,205,${a})`);
        k.fillStyle = g;
        k.fillRect(x - w, y - h * 1.2, w * 2, h * 1.4);
        k.fillStyle = '#0b2446';
        poly(
          k,
          curve(
            [
              [x - w * 0.5, y + 24],
              [x - w * 0.5, y - h * 0.5],
              [x - w * 0.34, y - h * 0.32],
              [x - w * 0.3, y - h * 0.1],
              [x - w * 0.12, y + 24],
            ],
            5,
          ),
        );
        k.fill();
        poly(
          k,
          curve(
            [
              [x + w * 0.5, y + 24],
              [x + w * 0.5, y - h * 0.62],
              [x + w * 0.36, y - h * 0.4],
              [x + w * 0.33, y - h * 0.12],
              [x + w * 0.2, y + 24],
            ],
            5,
          ),
        );
        k.fill();
        k.restore();
      }
      k.restore();
      // the ledges where the high falls land: a shallow pool each, stones holding it, and the way on to the next lip
      for (const [x, y, rx, ry, sd] of [[8898, 84, 96, 13, 1]]) {
        const R = rnd(sd * 19);
        k.save();
        k.filter = `blur(${4 * px}px)`;
        k.fillStyle = 'rgba(8,24,56,.55)';
        k.beginPath();
        k.ellipse(x, y + 5, rx + 8, ry + 7, 0, 0, TAU);
        k.fill();
        k.restore();
        k.fillStyle = vg(k, [
          [y - ry, '#9fdcf0'],
          [y, '#4aa3cc'],
          [y + ry, '#2872a4'],
        ]);
        k.beginPath();
        k.ellipse(x, y, rx, ry, 0, 0, TAU);
        k.fill();
        for (let i = 0; i < 16; i++) {
          const X = x + (R() * 1.6 - 0.8) * rx,
            Y = y + (R() * 1.4 - 0.7) * ry,
            w = 7 + R() * 18;
          k.strokeStyle = `rgba(220,246,253,${0.3 + R() * 0.4})`;
          k.lineWidth = 1;
          k.beginPath();
          k.moveTo(X - w, Y);
          k.lineTo(X + w, Y);
          k.stroke();
        }
        for (let i = 0; i < 11; i++) {
          const u = -1 + i / 5.5 + R() * 0.08,
            w = 20 + R() * 22,
            X = x + u * rx,
            over = sd === 1 ? Math.abs(X - FALL.x) < 72 : Math.abs(X - HIGH[0].x) < 44;
          if (!over) boulder(k, [X, y + ry * (0.8 + 0.5 * Math.sqrt(Math.max(0, 1 - u * u))) + 4, w, w * 0.55]);
        }
      }
      for (const f of HIGH) for (const q of [-1, 1]) boulder(k, [f.x + q * (f.half + 15), f.lip + 10, 34, 24]);
      // where the water comes over: worn stones on both sides of the notch
      for (const b of [
        [FALL.x - 88, FALL.lip + 26, 66, 46],
        [FALL.x + 90, FALL.lip + 22, 74, 50],
        [FALL.x - 132, FALL.lip + 16, 46, 28],
        [FALL2.x - 30, FALL2.lip + 12, 34, 24],
        [FALL2.x + 31, FALL2.lip + 13, 38, 26],
      ])
        boulder(k, b);
    },
    (k) => {
      k.fillStyle = vg(k, [
        [676, '#000'],
        [740, 'rgba(0,0,0,0)'],
      ]);
      k.fillRect(7200, -820, 2400, 2120);
    },
  );
  // the basin at its foot, and the brook that leaves it toward us
  const pool = (q) => {
      const L = [];
      for (let i = 0; i <= 60; i++) {
        const a = (i / 60) * TAU,
          r = 1 + 0.06 * Math.sin(a * 3 + 1) + 0.035 * Math.sin(a * 5);
        L.push([BASIN.x + Math.cos(a) * BASIN.rx * r * q, BASIN.y + Math.sin(a) * BASIN.ry * r * q]);
      }
      return L;
    },
    brook = curve(
      [
        [8800, 772],
        [8760, 812],
        [8776, 868],
        [8720, 940],
        [8640, 1030],
        [8560, 1130],
        [8520, 1230],
      ],
      8,
    ),
    bw = (y) => 26 + Math.pow(clamp((y - 772) / 440), 1.1) * 130,
    B = [
      ...brook.map(([x, y]) => [x - bw(y) * (1 + 0.1 * Math.sin(y * 0.06)), y]),
      ...brook
        .slice()
        .reverse()
        .map(([x, y]) => [x + bw(y) * (1 + 0.1 * Math.sin(y * 0.05 + 2)), y]),
    ];
  c.save();
  c.filter = `blur(${8 * px}px)`;
  c.fillStyle = 'rgba(3,28,44,.7)';
  poly(c, pool(1.07));
  c.fill();
  poly(c, B);
  c.fill();
  c.restore();
  c.fillStyle = vg(c, [
    [772, '#2a7aa4'],
    [900, '#195482'],
    [1210, '#0b2f56'],
  ]);
  poly(c, B);
  c.fill();
  c.save();
  poly(c, B);
  c.clip();
  {
    const R = rnd(12);
    for (let i = 0; i < 90; i++) {
      const q = Math.floor(R() * (brook.length - 9)),
        u = R() * 1.7 - 0.85;
      c.strokeStyle = `rgba(214,240,250,${0.14 + R() * 0.3})`;
      c.lineWidth = 0.8 + q * 0.05;
      c.beginPath();
      for (let j = 0; j < 8; j++) {
        const [x, y] = brook[q + j];
        j ? c.lineTo(x + u * bw(y), y) : c.moveTo(x + u * bw(y), y);
      }
      c.stroke();
    }
  }
  c.restore();
  c.fillStyle = vg(c, [
    [BASIN.y - BASIN.ry, '#69bcd8'],
    [BASIN.y - 6, '#2f86ad'],
    [BASIN.y + BASIN.ry, '#1a5a88'],
  ]);
  poly(c, pool(1));
  c.fill();
  c.save();
  poly(c, pool(1));
  c.clip();
  {
    const R = rnd(8);
    for (let i = 0; i < 46; i++) {
      const x = BASIN.x + (R() * 2 - 1) * BASIN.rx,
        y = BASIN.y + (R() * 2 - 1) * BASIN.ry,
        w = 14 + R() * 46;
      c.strokeStyle = `rgba(206,240,250,${0.16 + R() * 0.34})`;
      c.lineWidth = 1 + R();
      c.beginPath();
      c.moveTo(x - w, y);
      c.quadraticCurveTo(x, y - 2, x + w, y);
      c.stroke();
    }
  }
  c.restore();
  // the ground gives way to the one on the mountain's own layer (highpaint.js)
  if (view[1] > 9060) {
    c.save();
    c.globalCompositeOperation = 'destination-out';
    const g = c.createLinearGradient(9070, 0, 9180, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, '#000');
    c.fillStyle = g;
    c.fillRect(9070, -1000, 2400, 2400);
    c.restore();
  }
}
// mossy stones and ferns round the basin and the brook: sorted in with the wood's own things [foot y, draw]
// (right: the ones that reach over the edge of the main layer; highpaint.js draws those)
export function cragItems(c, seen0, right = false) {
  const seen = (x, w) => x + w * 0.55 > 9190 === right && seen0(x, w);
  const L = [],
    add = (b) => {
      if (seen(b[0], b[2])) L.push([b[1], () => boulder(c, b)]);
    },
    R = rnd(9191);
  for (const b of [
    [8622, 742, 92, 56],
    [8664, 772, 74, 40],
    [9072, 742, 104, 66],
    [9040, 776, 84, 46],
    [8700, 792, 60, 32],
    [8960, 796, 92, 46],
    [8880, 800, 66, 32],
    [8820, 806, 50, 26],
    [8726, 706, 58, 40],
    [8990, 706, 62, 44],
    [9150, 800, 150, 88],
    [8560, 792, 120, 62],
    [8664, 880, 110, 58],
    [8880, 880, 130, 66],
    [8996, 900, 180, 96],
    [8540, 960, 190, 96],
    [8860, 990, 210, 104],
    [8420, 860, 96, 46],
    [8470, 720, 60, 32],
    [8406, 756, 72, 38],
  ])
    add(b);
  for (const [x, y, h] of [
    [8590, 812, 70],
    [9100, 856, 92],
    [8930, 842, 66],
    [8470, 812, 74],
    [8640, 940, 104],
    [8960, 970, 120],
    [8420, 936, 112],
    [9180, 930, 120],
    [8700, 730, 44],
    [9022, 730, 46],
    [8760, 1080, 150],
    [9040, 1110, 170],
  ])
    if (seen(x, h * 1.6)) L.push([y, () => fern(c, x, y, h, rnd(x), clamp((760 - y) / 300))]);
  for (let i = 0; i < 260; i++) {
    const x = 8330 + R() * (right ? 1100 : 900),
      y = 690 + Math.pow(R(), 0.8) * 500,
      h = (8 + R() * 22) * (0.4 + (y - 600) / 341),
      sd = i * 7 + 5;
    if (
      !seen(x, 80) ||
      Math.hypot((x - BASIN.x) / (BASIN.rx + 20), (y - BASIN.y) / (BASIN.ry + 12)) < 1 ||
      Math.abs(x - lerp(8790, 8530, clamp((y - 780) / 440))) < 60 + (y - 780) * 0.34 ||
      (y < 730 && x > 8500)
    )
      continue;
    L.push([y, () => footGrass(c, x, y, 60, h, 12, rnd(sd))]);
  }
  return L;
}
