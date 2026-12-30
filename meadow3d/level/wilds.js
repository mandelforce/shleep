// The two wild ends of the wide meadow, painted from scratch:
//   the coast (far left):  tall chalk cliffs sweeping into the distance above a bay, a beach with surf, a lighthouse
//   the wood (far right):  first a bluebell wood with a winding path, then a stream between mossy boulders and high trees
// Everything is drawn in world units (y down, 0..941). `mask` = true paints plain white wherever it isn't open sky.
// The moving parts (surf and glitter, flowing water, moonbeams, lighthouse beam) are shaders at the end of the file.
import { lightYard } from './yard.js';
import { glade, gladeFloor, gladeItems, spruces } from './clearing.js';
import { shoreX, beach, cliffFoot, reefMask } from './shore.js';
import { NOISE_GLSL } from './shaders.js';
import { bushy, lighthouse, footGrass } from './props.js';
import { bigTree, TREES } from './bigtree.js';
import { paintCrag, cragItems } from './crag.js';
import { knoll } from './colony.js';
import { FALLS, RUN_FALLS, HILL_LINE, hillWidth, hillStones, hillWater, hillMask, paintHill, FOOT, hillPath } from './cascade.js';
import { clamp, lerp, smooth } from './util.js';
export { clamp, lerp, smooth };
export const DW = 1672,
  DH = 941,
  BOT = 1210; // one screen; BOT = how far down the level is painted (seen when zoomed out)
export const mk = (w, h) => {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w);
  c.height = Math.ceil(h);
  return c;
};

export const rnd = (s) => () => {
  s = (s * 1664525 + 1013904223) >>> 0;
  return s / 4294967296;
};

export const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => {
  const p = hex(a),
    q = hex(b);
  return (
    '#' +
    p
      .map((v, i) =>
        Math.round(lerp(v, q[i], t))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
};
export const rgba = (h, a) => `rgba(${hex(h).join(',')},${a})`;
export const vg = (c, stops) => {
  const y0 = stops[0][0],
    y1 = stops[stops.length - 1][0],
    g = c.createLinearGradient(0, y0, 0, y1);
  for (const [y, col] of stops) g.addColorStop((y - y0) / (y1 - y0), col);
  return g;
};
export const hg = (c, x0, x1, stops) => {
  const g = c.createLinearGradient(x0, 0, x1, 0);
  for (const [t, col] of stops) g.addColorStop(t, col);
  return g;
};
// a smooth curve through points (Catmull-Rom), as a dense list
export const curve = (P, n = 10) => {
  const out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[Math.max(0, i - 1)],
      b = P[i],
      d = P[i + 1],
      e = P[Math.min(P.length - 1, i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n,
        t2 = t * t,
        t3 = t2 * t;
      out.push(
        [0, 1].map(
          (j) =>
            0.5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t2 + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t3),
        ),
      );
    }
  }
  out.push(P[P.length - 1]);
  return out;
};
export const poly = (c, pts) => {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
};
export const yAt = (pts, x) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++)
    if (x <= pts[i][0]) {
      const [a, b] = pts[i - 1],
        [p, q] = pts[i];
      return b + ((q - b) * (x - a)) / (p - a || 1);
    }
  return pts[pts.length - 1][1];
};
// value noise for slow variation in colour and density
export const N1 = (() => {
  const R = rnd(4711),
    t = Array.from({ length: 512 }, R);
  return (x) => {
    const i = Math.floor(x),
      f = x - i,
      s = f * f * (3 - 2 * f);
    return lerp(t[i & 511], t[(i + 1) & 511], s);
  };
})();
export const N2 = (x, y) => {
  const j = Math.floor(y),
    f = y - j,
    s = f * f * (3 - 2 * f);
  return lerp(N1(x + j * 37.7), N1(x + (j + 1) * 37.7), s);
};
// the curl of the sheep's wool, the level's signature. Used sparingly: big clouds, a few waves, smoke, the kraken's arm tips
// and one knot on a few old trunks; always nearly in the colour of what it sits on
export function curl(c, x, y, r, col, w, dir) {
  const A = [],
    B = [];
  for (let i = 0; i <= 44; i++) {
    const t = i / 44,
      a = -2.5 + t * 8.2,
      k = r * (1 - t * 0.86),
      h = w * 0.5 * (0.2 + Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.08))),
      p = (q) => [x + Math.cos(a) * q * dir, y + Math.sin(a) * q * 0.86];
    A.push(p(k + h));
    B.unshift(p(k - h));
  }
  c.fillStyle = col;
  poly(c, [...A, ...B]);
  c.fill();
}
// paint on a layer of its own (same scale and place as c), then lay it on c
// rock as a brush would leave it: what fn paints keeps its outline, but the hard edges between its planes melt a little, and
// soft strokes run down over them. blur, size: world units; melt, ink: 0..1. The strokes hang on the world, so tiles meet.
export function soften(c, fn, { blur, melt, size, ink }) {
  const T = c.getTransform(),
    k = T.a,
    pad = Math.ceil(blur * k * 3),
    W = c.canvas.width + 2 * pad,
    H = c.canvas.height + 2 * pad,
    L = mk(W, H),
    x = L.getContext('2d'),
    B = mk(W, H),
    b = B.getContext('2d');
  x.setTransform(k, 0, 0, k, T.e + pad, T.f + pad);
  fn(x);
  b.filter = `blur(${blur * k}px)`;
  b.drawImage(L, 0, 0);
  x.globalCompositeOperation = 'source-atop';
  x.save();
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.globalAlpha = melt;
  x.drawImage(B, 0, 0);
  x.restore();
  // the strokes: pointed at both ends, laid on a sheet of their own so that they can be softened too
  b.filter = 'none';
  b.clearRect(0, 0, W, H);
  b.setTransform(k, 0, 0, k, T.e + pad, T.f + pad);
  const at = (v, o) => Math.floor((v - o) / k / size),
    X0 = at(0, T.e + pad) - 2,
    X1 = at(W, T.e + pad) + 2,
    Y0 = at(0, T.f + pad) - 2,
    Y1 = at(H, T.f + pad) + 2;
  for (let j = Y0; j <= Y1; j++)
    for (let i = X0; i <= X1; i++) {
      const R = rnd(((i * 7919 + j * 104729 + 7) >>> 0) + 1);
      for (let n = 0; n < 4; n++) {
        const a = (i + R()) * size,
          d = (j + R()) * size,
          l = size * (0.7 + R() * 1.6),
          s = (R() - 0.5) * l * 0.9,
          light = N2(a / size / 5 + 31, d / size / 7 + 12) + (R() - 0.5) * 0.5 > 0.5;
        const w = size * (0.1 + 0.26 * R());
        b.fillStyle = `rgba(${light ? '176,206,248' : '20,48,112'},${ink * (0.4 + 0.6 * R())})`;
        b.beginPath();
        b.moveTo(a, d);
        b.quadraticCurveTo(a + s * 0.2 - w, d + l * 0.5, a + s, d + l);
        b.quadraticCurveTo(a + s * 0.2 + w, d + l * 0.5, a, d);
        b.fill();
      }
    }
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.filter = `blur(${blur * 0.22 * k}px)`;
  x.drawImage(B, 0, 0);
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(L, -pad, -pad);
  c.restore();
}
// what fn paints inside the box [x0, y0, x1, y1], blurred as one: far cheaper than a blur on every fill
export function softly(c, [x0, y0, x1, y1], blur, fn) {
  const T = c.getTransform(),
    k = T.a,
    pad = Math.ceil(blur * k * 3),
    // only the part that lies on this canvas
    l = Math.max(-pad, Math.floor(x0 * k + T.e) - pad),
    t = Math.max(-pad, Math.floor(y0 * k + T.f) - pad),
    r = Math.min(c.canvas.width + pad, Math.ceil(x1 * k + T.e) + pad),
    b = Math.min(c.canvas.height + pad, Math.ceil(y1 * k + T.f) + pad);
  if (r <= l || b <= t) return;
  const L = mk(r - l, b - t),
    x = L.getContext('2d');
  x.setTransform(k, 0, 0, k, T.e - l, T.f - t);
  fn(x);
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.filter = `blur(${blur * k}px)`;
  c.drawImage(L, l, t);
  c.restore();
}
export function onLayer(c, fn, after) {
  const L = mk(c.canvas.width, c.canvas.height),
    x = L.getContext('2d');
  x.setTransform(c.getTransform());
  fn(x);
  if (after) {
    x.globalCompositeOperation = 'destination-in';
    after(x);
  }
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(L, 0, 0);
  c.restore();
}

// ------------------------------------------------------------------ the coast ------------------------------------------------
export const CX = -3 * DW,
  SEA = 500; // the coast screen's left edge; the sea's horizon
const VP = [215, SEA]; // the cliffs shrink toward this point on the horizon (screen units)
// the great cliff: its top edge zigzags toward the viewer (out-in-out-in...), each outer corner has a foot on the beach
const EDGE = [
  [752, 332],
  [872, 418],
  [836, 446],
  [985, 548],
  [938, 584],
  [1100, 700],
  [1046, 742],
  [1215, 868],
  [1170, 905],
  [1318, 1012],
  [1268, 1052],
  [1420, 1160],
  [1400, 1230],
];
const FEET = [
  [672, 690],
  [716, 800],
  [806, 935],
  [915, 1080],
  [1020, 1230],
  [1130, 1380],
];
// the down behind the edge: skyline from the cliff top to the valley before the hedge hill (screen units; runs on past the screen)
const SKYLINE = [
  [752, 332],
  [820, 318],
  [930, 330],
  [1060, 372],
  [1200, 440],
  [1340, 520],
  [1480, 594],
  [1600, 636],
  [1720, 648],
];
export const COAST_CREST = curve(SKYLINE, 4)
  .map(([x, y]) => [x + CX, y])
  .filter(([x]) => x < -3330);
export const LIGHT = { x: CX + 948, y: 338, h: 186 }; // lighthouse: foot and height

// the cliffs across the bay, farthest first: [size, how it is drawn]. Same chalk as the great cliff, but each has its own edge,
// its own down behind it and its own buttresses (at = where they stand between this cliff and the next). The tops stay high.
const FAR = [
  [
    0.075,
    {
      next: 0.13,
      haze: 0.82,
      seed: 31,
      tall: 0.92,
      at: [0, 0.45, 0.8, 1.2],
      edge: [
        [752, 356],
        [980, 340],
        [930, 362],
        [1130, 344],
        [1090, 366],
        [1330, 340],
        [1290, 360],
        [1500, 350],
        [1460, 370],
      ],
      sky: [
        [752, 356],
        [860, 326],
        [1000, 306],
        [1150, 300],
        [1300, 290],
        [1500, 300],
      ],
    },
  ],
  [
    0.13,
    {
      next: 0.235,
      haze: 0.74,
      seed: 3,
      tall: 1.1,
      at: [0, 0.35, 0.95],
      edge: [
        [752, 338],
        [900, 352],
        [862, 372],
        [1110, 366],
        [1070, 384],
        [1260, 372],
        [1220, 390],
      ],
      sky: [
        [752, 338],
        [830, 314],
        [960, 306],
        [1100, 326],
        [1250, 330],
        [1400, 340],
      ],
    },
  ],
  [
    0.235,
    {
      next: 0.38,
      haze: 0.58,
      seed: 5,
      tall: 0.9,
      at: [0, 0.5, 0.72, 1.1],
      edge: [
        [752, 392],
        [925, 398],
        [893, 416],
        [980, 390],
        [955, 406],
        [1090, 372],
        [1062, 388],
        [1170, 366],
        [1140, 380],
      ],
      sky: [
        [752, 392],
        [830, 374],
        [920, 376],
        [1000, 354],
        [1100, 330],
        [1250, 322],
        [1400, 330],
      ],
    },
  ],
  [
    0.38,
    {
      next: 0.6,
      haze: 0.4,
      seed: 8,
      tall: 1.12,
      at: [0, 0.38, 0.6, 1, 1.22],
      edge: [
        [752, 362],
        [880, 342],
        [852, 362],
        [935, 344],
        [910, 360],
        [1040, 384],
        [1015, 402],
        [1100, 404],
        [1070, 420],
        [1160, 430],
        [1130, 446],
      ],
      sky: [
        [752, 362],
        [850, 320],
        [950, 312],
        [1050, 336],
        [1160, 366],
        [1340, 390],
      ],
    },
  ],
  [
    0.6,
    {
      next: 1,
      haze: 0.2,
      seed: 12,
      tall: 0.9,
      at: [0, 0.3, 0.45, 0.8, 1.05],
      edge: [
        [752, 342],
        [852, 378],
        [826, 396],
        [908, 404],
        [884, 422],
        [1012, 440],
        [985, 460],
        [1094, 478],
        [1066, 496],
        [1180, 530],
        [1150, 550],
      ],
      sky: [
        [752, 342],
        [830, 310],
        [950, 294],
        [1080, 306],
        [1200, 340],
        [1340, 400],
      ],
    },
  ],
];
// the other side of the bay, pale with distance: a long green back with a chalk wall along its foot
function farSide(c, mask) {
  const top = curve(
      [
        [-352, 501],
        [-318, 494],
        [-270, 489],
        [-215, 481],
        [-150, 474],
        [-88, 466],
        [-30, 463],
        [20, 466],
        [58, 474],
        [84, 476],
        [112, 484],
        [130, 492],
        [138, 501],
      ],
      8,
    ),
    brow = curve(
      [
        [-352, 501],
        [-300, 497],
        [-232, 492],
        [-170, 488],
        [-120, 480],
        [-64, 477],
        [-20, 479],
        [22, 476],
        [58, 482],
        [88, 482],
        [114, 488],
        [130, 494],
        [138, 501],
      ],
      8,
    ).map(([x, y], i) => [x, y + (N1(i * 0.8) - 0.5) * 3]);
  if (mask) {
    c.fillStyle = '#fff';
    poly(c, top);
    c.fill();
    return;
  }
  c.fillStyle = vg(c, [
    [462, '#86bfb0'],
    [494, '#6aa2ac'],
  ]);
  poly(c, top);
  c.fill();
  c.save();
  poly(c, [...brow, [138, 503], [-352, 503]]);
  c.clip();
  c.fillStyle = vg(c, [
    [474, '#dfe8f6'],
    [502, '#a3bbe0'],
  ]);
  c.fillRect(-360, 460, 520, 44);
  const R = rnd(271);
  for (let x = -350; x < 138;) {
    const w = 5 + R() * R() * 26,
      d = R();
    c.fillStyle = d < 0.4 ? `rgba(255,255,255,${0.25 + R() * 0.3})` : `rgba(96,126,190,${0.12 + R() * 0.26})`;
    poly(c, [
      [x, 470],
      [x + w, 470],
      [x + w * 0.8 - 3, 504],
      [x - 4, 504],
    ]);
    c.fill();
    x += w * (0.6 + R() * 0.7);
  }
  c.fillStyle = vg(c, [
    [474, 'rgba(120,158,214,.34)'],
    [502, 'rgba(120,160,216,.6)'],
  ]);
  c.fillRect(-360, 460, 520, 44);
  c.restore();
  c.strokeStyle = '#5f9aa0';
  c.lineWidth = 1.2;
  c.beginPath();
  brow.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
}
// where the near coast ends: the last down slopes into the sea, with three small stacks standing off its point
function lastPoint(c, mask) {
  const top = curve(
      [
        [203, 502],
        [208, 496],
        [215, 493],
        [226, 491],
        [240, 487],
        [256, 485],
        [290, 482],
        [330, 480],
      ],
      6,
    ),
    brow = curve(
      [
        [203, 502],
        [209, 498],
        [218, 496],
        [232, 494],
        [244, 491],
        [258, 489],
        [290, 487],
        [330, 486],
      ],
      6,
    ),
    base = [
      [330, 548],
      [262, 520.5],
      [240, 511.4],
      [215, 503],
    ],
    rocks = [
      [193, 501.6, 6.4, 7.6],
      [183.5, 501.4, 4.6, 4.4],
      [176, 501.2, 3.4, 2.2],
    ];
  const rock = ([x, y, w, h]) => [
    [x - w / 2, y],
    [x - w * 0.4, y - h * 0.5],
    [x - w * 0.22, y - h * 0.68],
    [x - w * 0.12, y - h],
    [x + w * 0.1, y - h * 0.94],
    [x + w * 0.2, y - h * 0.62],
    [x + w * 0.36, y - h * 0.5],
    [x + w / 2, y],
  ];
  if (mask) {
    c.fillStyle = '#fff';
    poly(c, [...top, ...base]);
    c.fill();
    for (const r of rocks) {
      poly(c, rock(r));
      c.fill();
    }
    return;
  }
  c.fillStyle = '#74aaa8';
  poly(c, [...top, ...base]);
  c.fill();
  const wall = () => poly(c, [...brow, ...base]);
  c.fillStyle = hg(c, 203, 330, [
    [0, '#dde7f6'],
    [0.4, '#bccde9'],
    [1, '#a9bfe2'],
  ]);
  wall();
  c.fill();
  c.save();
  wall();
  c.clip();
  const R = rnd(88);
  for (let x = 206; x < 300;) {
    const w = 1.6 + R() * 5;
    c.fillStyle = R() < 0.45 ? `rgba(255,255,255,${0.25 + R() * 0.3})` : `rgba(92,122,188,${0.14 + R() * 0.26})`;
    poly(c, [
      [x, 482],
      [x + w, 482],
      [x + w - 5, 540],
      [x - 6, 540],
    ]);
    c.fill();
    x += w * (0.7 + R() * 0.6);
  }
  c.fillStyle = 'rgba(120,158,214,.4)';
  c.fillRect(200, 470, 140, 90);
  c.restore();
  for (const r of rocks) {
    const [x, y, w] = r;
    c.fillStyle = hg(c, x - w / 2, x + w / 2, [
      [0, '#c9d8ef'],
      [0.5, '#a3bade'],
      [1, '#7f9acb'],
    ]);
    poly(c, rock(r));
    c.fill();
  }
  c.lineCap = 'round';
  c.strokeStyle = 'rgba(226,242,255,.6)';
  c.lineWidth = 0.8;
  for (const [x, y, l] of [
    [194, 502.2, 5],
    [184.5, 502, 3.4],
    [177, 501.8, 2.4],
    [208, 503, 6],
  ]) {
    c.beginPath();
    c.moveTo(x - l, y);
    c.lineTo(x + l, y);
    c.stroke();
  }
}
const farCliffs = (c, mask) => {
  for (const [s, o] of FAR) headland(c, s, o, mask);
};
function headland(c, s, o, mask) {
  // one chalk headland = the great cliff's shape shrunk by s toward the vanishing point; haze pales it with distance
  const T = ([x, y]) => [VP[0] + (x - VP[0]) * s + (o.dx || 0), VP[1] + (y - VP[1]) * s * (y < SEA ? o.tall || 1 : 1)],
    hz = o.haze,
    R = rnd(o.seed);
  const H = (col, k = 1) => mix(col, '#6f97cf', clamp(hz * k));
  const ray = (k) => [VP[0] + 457 * k, VP[1] + 190 * k]; // all the cliffs stand on one line toward the horizon
  const at = o.at || [],
    E = (o.edge || EDGE).map(T),
    F = o.full ? FEET.map(T) : at.map((k) => ray(lerp(s, o.next, k))),
    sky = curve(o.sky || SKYLINE, 6).map(T);
  // the ragged top edge
  const segs = [];
  for (let i = 0; i < E.length - 1; i++) {
    const a = E[i],
      b = E[i + 1],
      n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9)),
      pts = [];
    for (let k = 0; k <= n; k++) {
      const t = k / n,
        e = k && k < n ? 1 : 0;
      pts.push([
        lerp(a[0], b[0], t) + e * (R() - 0.5) * 15 * s,
        lerp(a[1], b[1], t) + e * (R() - 0.5) * 7 * s - Math.sin(t * Math.PI) * 9 * s,
      ]);
    }
    segs.push(pts);
  }
  c.save();
  if (!o.full) {
    const e = ray(1.02);
    poly(c, [[VP[0] - 40, 0], [VP[0] - 40, VP[1] + 1], [VP[0], VP[1] + 1], e, [1700, e[1]], [1700, 0]]);
    c.clip();
  }
  const buttresses = [];
  for (let i = 0; i < F.length; i++) {
    const top = segs[i * 2];
    if (top)
      buttresses.push({
        top,
        foot: F[i],
        next:
          F[i + 1] || (o.full ? [F[i][0] + 130 * s, F[i][1] + 140 * s] : ray(lerp(s, o.next, i + 1 < at.length ? at[i + 1] : at[i] + 0.3))),
      });
  }
  // each buttress: a face from its outer corner back into the notch, farther ones first
  for (const b of buttresses) {
    const A = b.top[0],
      B = b.top[b.top.length - 1],
      fa = b.foot,
      fb = o.full ? [lerp(fa[0], b.next[0], 1.15) + 50 * s, b.next[1] + 60 * s] : [b.next[0] + 60 * s, b.next[1] + 40 * s];
    const side = curve(
      [
        A,
        [lerp(A[0], fa[0], 0.22) + 7 * s, lerp(A[1], fa[1], 0.3)],
        [lerp(A[0], fa[0], 0.5) - 5 * s, lerp(A[1], fa[1], 0.62)],
        [lerp(A[0], fa[0], 0.8) - 3 * s, lerp(A[1], fa[1], 0.88)],
        fa,
      ],
      6,
    );
    const shape = [...b.top, [B[0] + 34 * s, B[1] + 40 * s], fb, ...side.slice().reverse()];
    if (mask) {
      c.fillStyle = '#fff';
      poly(c, shape);
      c.fill();
      continue;
    }
    c.save();
    c.shadowColor = `rgba(24,40,96,${0.55 * (1 - hz)})`;
    c.shadowBlur = 40 * s * c.getTransform().a;
    c.shadowOffsetX = -7 * s * c.getTransform().a; // it shades the face behind it
    c.fillStyle = hg(c, fa[0] - 10 * s, B[0] + 20 * s, [
      [0, H('#fffdf2')],
      [0.24, H('#eef0f3')],
      [0.5, H('#dfe6f1')],
      [0.8, H('#aebcdd')],
      [1, H('#8193c6')],
    ]);
    poly(c, shape);
    c.fill();
    c.restore();
    c.save();
    poly(c, shape);
    c.clip();
    const at = (u, v) => {
      const k = u * (b.top.length - 1),
        i = Math.min(b.top.length - 2, Math.floor(k)),
        f = k - i,
        p = [lerp(b.top[i][0], b.top[i + 1][0], f), lerp(b.top[i][1], b.top[i + 1][1], f)],
        q = [lerp(fa[0], fb[0], u), lerp(fa[1], fb[1], u)];
      const m = Math.sin(v * Math.PI) * (6 - 12 * N1(u * 9 + o.seed)) * s;
      return [lerp(p[0], q[0], v) + m, lerp(p[1], q[1], v)];
    };
    // gullies and ribs running down the chalk: broad soft ones first, then finer ones
    for (const [cnt, w0, w1, a0, blur] of [
      [9, 16, 34, 0.3, 5],
      [22, 5, 13, 0.34, 1.6],
      [46, 1.4, 4, 0.36, 0],
    ]) {
      c.filter = blur * s > 0.4 ? `blur(${blur * s * c.getTransform().a}px)` : 'none';
      for (let i = 0; i < cnt; i++) {
        const u = (i + R()) / cnt,
          w = lerp(w0, w1, R()) * s,
          v0 = R() < 0.6 ? 0 : R() * 0.4,
          v1 = Math.min(1, v0 + 0.3 + R() * 0.75),
          lit = R() < 0.42;
        const L = [],
          Q = [];
        for (let k = 0; k <= 9; k++) {
          const t = k / 9,
            v = lerp(v0, v1, t),
            p = at(u, v),
            ww = w * Math.sin(Math.PI * Math.min(1, t * 0.82 + 0.16));
          L.push([p[0] - ww / 2, p[1]]);
          Q.unshift([p[0] + ww / 2, p[1]]);
        }
        c.fillStyle = lit
          ? `rgba(255,253,240,${a0 * (0.8 + R() * 0.7) * (1 - hz * 0.6)})`
          : rgba(R() < 0.75 ? '#6d82bd' : '#8f8fb4', a0 * (0.42 + R() * 0.6) * (1 - hz * 0.7));
        poly(c, [...L, ...Q]);
        c.fill();
      }
    }
    c.filter = 'none';
    // thin flint bands, following the beds of the chalk
    for (let i = 0; i < 9; i++) {
      const v = 0.07 + i * 0.1 + R() * 0.03;
      c.strokeStyle = `rgba(84,100,156,${(0.09 + R() * 0.09) * (1 - hz)})`;
      c.lineWidth = (0.9 + R() * 1.3) * s;
      c.setLineDash([(20 + R() * 40) * s, (8 + R() * 26) * s]);
      c.beginPath();
      for (let u = 0; u <= 1.001; u += 0.05) {
        const p = at(u, v + 0.012 * N1(u * 12 + i));
        u ? c.lineTo(...p) : c.moveTo(...p);
      }
      c.stroke();
    }
    c.setLineDash([]);
    // grass that has found a hold on the ledges
    if (o.full)
      for (let i = 0; i < 22; i++) {
        const u = 0.42 + R() * 0.5,
          v = 0.3 + R() * 0.55,
          p = at(u, v),
          l = (6 + R() * 13) * s,
          S = rnd(i * 71 + 5);
        if (N2(u * 6 + o.seed, v * 5) < 0.6) continue;
        c.fillStyle = 'rgba(60,82,140,.35)';
        c.beginPath();
        c.ellipse(p[0] + 2, p[1] + 3 * s, l * 0.6, 2.6 * s, 0.1, 0, 7);
        c.fill();
        footGrass(c, p[0], p[1] + 2 * s, l, 5.5 * s, Math.round(8 + l), S, ['#a9d63e', '#4f9a4a', '#2f7a55']);
      }
    // the cool foot of the wall, and the shadow right under the turf
    const g = c.createLinearGradient(0, lerp(A[1], fa[1], 0.55), 0, fa[1] + 70 * s);
    g.addColorStop(0, 'rgba(56,80,150,0)');
    g.addColorStop(1, `rgba(56,80,150,${0.5 * (1 - hz * 0.5)})`);
    c.fillStyle = g;
    c.fillRect(fa[0] - 80 * s, A[1], 900 * s, 900 * s);
    c.strokeStyle = `rgba(52,66,120,${0.5 * (1 - hz)})`;
    c.lineWidth = 11 * s;
    c.filter = `blur(${2.4 * s * c.getTransform().a}px)`;
    c.beginPath();
    b.top.forEach((p, i) => (i ? c.lineTo(p[0], p[1] + 5 * s) : c.moveTo(p[0], p[1] + 5 * s)));
    c.stroke();
    // the moonlit outer corner
    c.filter = `blur(${2 * s * c.getTransform().a}px)`;
    c.strokeStyle = `rgba(255,255,248,${0.9 * (1 - hz * 0.6)})`;
    c.lineWidth = 8 * s;
    c.beginPath();
    side.forEach((p, i) => (i ? c.lineTo(p[0] + 4 * s, p[1]) : c.moveTo(p[0] + 4 * s, p[1])));
    c.stroke();
    c.restore();
  }
  // the turf: from the edge up to the skyline and away to the right
  const edge = segs.flat(),
    land = [
      ...edge,
      [E[E.length - 1][0] + 900 * s, E[E.length - 1][1] + 200 * s],
      [sky[sky.length - 1][0] + 40 * s, 1200],
      ...sky.slice().reverse(),
    ];
  if (o.full) land.splice(edge.length, 2, [1400, 1300], [1760, 1300], [1760, SKYLINE[SKYLINE.length - 1][1]]);
  if (mask) {
    c.fillStyle = '#fff';
    poly(c, land);
    c.fill();
    c.restore();
    return { edge, sky };
  }
  if (o.turf) o.turf(edge);
  else {
    c.save();
    poly(c, land);
    c.fillStyle = o.full
      ? vg(c, [
          [318, '#b9e436'],
          [400, '#8fd02c'],
          [500, '#63b830'],
          [640, '#3f9f3c'],
          [780, '#238548'],
          [DH, '#0f6450'],
        ])
      : vg(c, [
          [sky[4][1] - 4, H('#9fd53a', 0.8)],
          [E[5][1], H('#3f9550', 0.8)],
        ]);
    c.fill();
    if (!o.full) {
      c.clip();
      c.filter = `blur(${16 * s * c.getTransform().a}px)`;
      c.strokeStyle = `rgba(14,72,70,${0.4 * (1 - hz)})`;
      c.lineWidth = 34 * s;
      c.beginPath();
      edge.forEach(([x, y], i) => (i ? c.lineTo(x + 26 * s, y - 6 * s) : c.moveTo(x + 26 * s, y - 6 * s)));
      c.stroke();
      c.strokeStyle = `rgba(214,246,150,${0.4 * (1 - hz)})`;
      c.lineWidth = 16 * s;
      c.beginPath();
      sky.forEach(([x, y], i) => (i ? c.lineTo(x, y + 7 * s) : c.moveTo(x, y + 7 * s)));
      c.stroke();
      c.filter = 'none';
    }
    c.restore();
  }
  // turf lip: a bright line along the ragged edge, hanging over a little
  c.save();
  c.lineJoin = 'round';
  c.strokeStyle = H('#2c7d3c', 0.8);
  c.lineWidth = 5.5 * s;
  c.beginPath();
  edge.forEach(([x, y], i) => (i ? c.lineTo(x, y + 1.5 * s) : c.moveTo(x, y + 1.5 * s)));
  c.stroke();
  c.strokeStyle = H('#a9dc4c', 0.8);
  c.lineWidth = 1.9 * s;
  c.beginPath();
  edge.forEach(([x, y], i) => (i ? c.lineTo(x + 1.5 * s, y - 1.5 * s) : c.moveTo(x + 1.5 * s, y - 1.5 * s)));
  c.stroke();
  if (o.full) {
    const G = rnd(404);
    for (let i = 1; i < edge.length; i++) {
      const [x, y] = edge[i],
        q = clamp((y - 280) / 560, 0.16, 1.5);
      for (let n = 0; n < 7; n++) {
        const u = x + (G() - 0.35) * 13,
          v = y + (G() - 0.5) * 7,
          h = (7 + G() * 13) * q,
          dn = G() < 0.45,
          t = G();
        c.strokeStyle = t < 0.35 ? '#b4e04c' : t < 0.7 ? '#62b63a' : '#2c8a42';
        c.lineWidth = (0.9 + G()) * q + 0.4;
        c.beginPath();
        c.moveTo(u, v);
        if (dn) c.quadraticCurveTo(u - h * 0.6, v - h * 0.2, u - h * 0.75, v + h * 0.75);
        else c.quadraticCurveTo(u - h * 0.1, v - h * 0.6, u + (G() - 0.6) * h, v - h);
        c.stroke();
      }
    }
  }
  c.restore();
  c.restore();
  return { edge, sky, land };
}
export function paintCoast(c, mask, turf) {
  const R = rnd(77),
    px = c.getTransform().a;
  c.save();
  c.translate(CX, 0);
  const land = () => {
    // across the bay on the left: a low white headland; then the row of cliffs, farthest first
    farSide(c, mask);
    lastPoint(c, mask);
    farCliffs(c, mask);
  };
  // the sea
  c.fillStyle = mask
    ? '#fff'
    : vg(c, [
        [SEA, '#7fb0e4'],
        [SEA + 14, '#4d8ccc'],
        [SEA + 60, '#2468ad'],
        [660, '#164c90'],
        [800, '#0e3670'],
        [DH, '#0a2756'],
        [BOT, '#071c44'],
      ]);
  c.fillRect(-2700, SEA, 4002, BOT - SEA + 2);
  if (!mask) {
    // a moonlit haze over the horizon
    const g = c.createLinearGradient(0, SEA - 90, 0, SEA + 6);
    g.addColorStop(0, 'rgba(130,180,240,0)');
    g.addColorStop(1, 'rgba(150,196,246,.55)');
    c.fillStyle = g;
    c.fillRect(-2700, SEA - 90, 3500, 96);
    // swell: long flat strokes, bigger toward the viewer
    for (let q = -28; q < 10; q++) {
      const S = rnd(((q + 60) * 7919 + 77) >>> 0);
      for (let i = 0; i < 64; i++) {
        const d = Math.pow((i + S()) / 64, 1.6) * 1.55,
          y = SEA + 5 + d * (DH - SEA),
          w = 14 + d * 150 * (0.4 + S()),
          x = q * 100 + S() * 100,
          h = 0.7 + d * 4.2,
          a = S(),
          b = S();
        if (x > 945) continue;
        c.fillStyle = a < 0.55 ? `rgba(150,200,250,${0.05 + b * 0.12})` : `rgba(4,26,70,${0.06 + b * 0.14})`;
        c.beginPath();
        c.moveTo(x - w, y);
        c.quadraticCurveTo(x - w * 0.3, y - h * 2.2, x + w, y);
        c.quadraticCurveTo(x + w * 0.1, y + h * 1.1, x - w, y);
        c.fill();
      }
    }
  }
  land();
  if (!mask) beach(c); // shore.js
  const L = headland(c, 1, { haze: 0, seed: 21, full: true, turf }, mask);
  if (!mask) {
    cliffFoot(c);
    // gorse and thorn bushes in drifts, small far away, round and full up close
    const B = rnd(63),
      bs = [];
    for (const [bx, by, n, sp] of [
      [1100, 398, 9, 46],
      [1230, 474, 10, 60],
      [1400, 580, 12, 84],
      [1560, 660, 12, 90],
      [1210, 566, 5, 34],
      [1560, 742, 6, 50],
    ])
      for (let i = 0; i < n; i++) {
        const y = by + (B() - 0.5) * sp * 0.35,
          x = bx + (B() - 0.5) * sp * 2;
        bs.push([x, y, (5 + (y - 330) * 0.043) * (0.7 + B() * 0.7)]);
      }
    bs.sort((a, b) => a[1] - b[1]);
    for (const [x, y, r] of bs) bushy(c, x, y + r * 0.6, r * 1.2, 0.08, Math.round(x * 3 + y), ((x * 7) | 0) % 3 ? 4 : 1);
    // sea pinks along the edge near the viewer
    const S = rnd(19);
    for (const [x, y] of L.edge) {
      if (y < 520) continue;
      const p = (y - 380) / 520;
      for (let i = 0; i < 5; i++)
        if (S() < 0.6) {
          const u = x + 8 + S() * 46 * p,
            v = y + (S() - 0.25) * 16 * p,
            h = (7 + S() * 9) * p,
            r = (2.2 + S() * 2.4) * p;
          if (u < x + 5) continue;
          c.strokeStyle = 'rgba(60,130,50,.9)';
          c.lineWidth = 1.2 * p;
          c.beginPath();
          c.moveTo(u, v);
          c.lineTo(u + 1, v - h);
          c.stroke();
          c.fillStyle = S() < 0.5 ? '#f5a6cf' : '#ffc9e2';
          c.beginPath();
          c.arc(u + 1, v - h, r, 0, 7);
          c.fill();
          c.fillStyle = 'rgba(255,240,248,.8)';
          c.beginPath();
          c.arc(u + 1 - r * 0.3, v - h - r * 0.35, r * 0.4, 0, 7);
          c.fill();
        }
    }
  }
  c.restore();
  paintLighthouse(c, mask);
}
export const paintLighthouse = (c, mask) => {
  lighthouse(c, LIGHT, mask);
  if (!mask) lightYard(c, LIGHT);
};
// the sea for the shader: red = open water, green = distance from the waterline (perspective units / 255)
export function seaMask() {
  const w = 836,
    h = 600,
    m = mk(w, h),
    x = m.getContext('2d', { willReadFrequently: true });
  x.setTransform(0.5, 0, 0, 0.5, -CX * 0.5, 0);
  x.fillStyle = '#fff';
  x.fillRect(CX, SEA + 1, 930, BOT);
  const land = mk(w, h),
    lx = land.getContext('2d', { willReadFrequently: true });
  lx.setTransform(0.5, 0, 0, 0.5, 0, 0);
  farSide(lx, true);
  lastPoint(lx, true);
  farCliffs(lx, true);
  headland(lx, 1, { haze: 0, seed: 21, full: true }, true);
  reefMask(lx);
  const a = x.getImageData(0, 0, w, h),
    b = lx.getImageData(0, 0, w, h).data,
    p = a.data;
  for (let j = 0; j < h; j++) {
    const y = j * 2,
      k = Math.max(0.02, (y - SEA) / (DH - SEA)),
      sx = shoreX(y);
    for (let i = 0; i < w; i++) {
      const n = (j * w + i) * 4,
        d = (sx - i * 2) / k;
      p[n] = y > SEA && i < 440 && b[n + 3] < 90 ? 255 : 0;
      p[n + 1] = clamp(128 + d / 4, 0, 255);
      p[n + 2] = 0;
      p[n + 3] = 255;
    }
  }
  x.putImageData(a, 0, 0);
  return m;
}

// ------------------------------------------------------------------- the wood -------------------------------------------------
export const WOOD0 = 2950,
  WOOD1 = 5 * DW; // where the wood starts to rise, and its end
const TOPS = curve(
  [
    [2820, 700],
    [2960, 600],
    [3090, 470],
    [3230, 330],
    [3390, 205],
    [3560, 120],
    [3800, 96],
    [3990, 190],
    [4180, 285],
    [4380, 190],
    [4580, 80],
    [4850, 70],
    [5060, 96],
    [5230, 190],
    [5390, 390],
    [5590, 520],
    [5850, 566],
    [6110, 524],
    [6300, 392],
    [6460, 200],
    [6620, 100],
    [6752, 110],
    [7002, 80],
    [7232, 150],
    [7472, 262],
    [7662, 270],
    [7822, 160],
    [8022, 70],
    [8372, 60],
    [8800, 130],
    [9400, 80],
  ],
  10,
);
const WOOD_FLOOR = curve(
  [
    [2820, 640],
    [2950, 652],
    [3100, 682],
    [3344, 690],
    [3560, 652],
    [3800, 626],
    [4100, 612],
    [4500, 618],
    [4900, 610],
    [5300, 622],
    [5700, 606],
    [6100, 604],
    [6700, 616],
  ],
  8,
);
const PATH = curve(
  [
    [3990, 965],
    [4085, 880],
    [4190, 810],
    [4245, 762],
    [4240, 720],
    [4200, 684],
    [4172, 654],
    [4178, 628],
    [4190, 608],
  ],
  12,
);
const pathW = (y) => 3 + Math.pow(clamp((y - 606) / 335), 1.25) * 105,
  pathX = (() => {
    const P = PATH.map(([x, y]) => [y, x]).sort((a, b) => a[0] - b[0]);
    return (y) => yAt(P, y);
  })();
export const woodPath = pathX; // the bluebell path: where it runs at height y
const ST = 1672; // the stream's screen begins this far right of the bluebells
const STREAM = curve(
  [
    [5170, 1230],
    [5290, 1090],
    [5450, 978],
    [5590, 908],
    [5745, 848],
    [5852, 795],
    [5893, 745],
    [5880, 702],
    [5890, 668],
    [5910, 640],
  ].map(([x, y]) => [x + ST, y]),
  12,
).concat(HILL_LINE.slice().reverse());
const streamX = (() => {
    const P = STREAM.map(([x, y]) => [y, x]).sort((a, b) => a[0] - b[0]);
    return (y) => yAt(P, y);
  })(),
  streamW = (y) => (y < 626 ? hillWidth(y) : 42 + Math.pow(clamp((y - 640) / 301), 1.15) * 155);
const sag = (u, d) => d * (0.75 * u * u + 0.14 * Math.sin(u * 9 + d)); // u -1..1 across the stream: the lip bows, its ends lower
export const LEDGES = [
  [654, 16],
  [704, 24],
  [774, 36],
  [858, 48],
]; // little falls: top y, drop
const inStream = (x, y, k = 1) => Math.abs(x - streamX(y)) < streamW(y) * k;
// pools of moonlight on the wood floor
const POOLS = [
  [3980, 720, 210, 30],
  [4420, 690, 190, 22],
  [4560, 820, 260, 44],
  [3700, 830, 210, 40],
  [7072, 740, 200, 30],
  [7902, 700, 200, 26],
  [7792, 840, 220, 40],
];
const poolAt = (x, y) => {
  let m = 0;
  for (const [a, b, rx, ry] of POOLS) m = Math.max(m, 1 - Math.hypot((x - a) / rx, (y - b) / (ry * 1.7)));
  return clamp(m * 1.6);
};

// a tall trunk with root flare, lit along its left side; haze 0 near .. 1 far; moss 0..1
// leaf clumps (the trees' round, lit style); tone 0 = near and bright .. 1 = far and dark
export function clumps(c, list, tone, mask, seed = 1) {
  const R = rnd(seed);
  for (const [x, y, r] of list) {
    if (mask) {
      c.fillStyle = '#fff';
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
      continue;
    }
    const v = R() * 0.25,
      a = mix('#b4e23a', '#1c7d84', clamp(tone + v)),
      m = mix('#47a63a', '#125f74', clamp(tone + v)),
      d = mix('#0c5a4c', '#0b3f5e', clamp(tone + v)),
      g = c.createLinearGradient(x - r * 0.7, y - r * 0.8, x + r * 0.6, y + r * 0.9);
    g.addColorStop(0, a);
    g.addColorStop(0.42, m);
    g.addColorStop(1, d);
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
    leafCoat(c, x, y, r, a, m, d, Math.round(x * 7 + y * 13 + r));
  }
}
// painted leaves over one clump, in the clump's own light and shade, a few of them breaking its outline
function leafCoat(c, x, y, r, a, m, d, sd) {
  if (r < 15) return;
  const R = rnd(sd >>> 0),
    l = clamp(r * 0.115, 3.4, 9),
    n = Math.round(1.05 * (r / l) * (r / l)),
    L = [];
  for (let i = 0; i < n; i++) {
    const q = Math.sqrt(R()) * 1.04,
      b = R() * 6.283;
    L.push([Math.cos(b) * q, Math.sin(b) * q, R(), R()]);
  }
  L.sort((p, q) => q[1] - p[1]);
  for (const [u, v, e, g] of L) {
    const t = clamp((u * 0.7 + v * 0.8) * 0.5 + 0.42 + (e - 0.5) * 0.66),
      s = l * (0.65 + g * 0.55);
    c.fillStyle = t < 0.42 ? mix(a, m, t / 0.42) : mix(m, d, (t - 0.42) / 0.58);
    c.save();
    c.translate(x + u * r, y + v * r);
    c.rotate(1.5708 + u * 0.8 + (g - 0.5) * 1.5);
    c.beginPath();
    c.moveTo(-s, 0);
    c.quadraticCurveTo(-s * 0.2, -s * 0.62, s, 0);
    c.quadraticCurveTo(-s * 0.2, s * 0.62, -s, 0);
    c.fill();
    c.restore();
  }
}
const leaves = (c, x, y, n, sp, s, cols, R) => {
  for (let i = 0; i < n; i++) {
    const a = R() * 6.28,
      d = Math.sqrt(R()) * sp,
      u = x + Math.cos(a) * d,
      v = y + Math.sin(a) * d * 0.7;
    c.save();
    c.translate(u, v);
    c.rotate(0.6 + R() * 1.6);
    c.fillStyle = cols[Math.floor(R() * cols.length)];
    const l = s * (0.7 + R() * 0.7);
    c.beginPath();
    c.moveTo(-l, 0);
    c.quadraticCurveTo(0, -l * 0.55, l, 0);
    c.quadraticCurveTo(0, l * 0.55, -l, 0);
    c.fill();
    c.restore();
  }
};
// the roof of leaves along the top: bottom edge at hang(x), overlapping rows from dark to bright
export function canopy(c, x0, x1, hang, seed, tone, mask, size = 1, roof) {
  if (roof) {
    const R = rnd(seed + 77),
      L = [];
    for (let j = 6; j >= 0; j--)
      for (let x = 3150; x < 9480; x += 44 + R() * 40) {
        const r = 54 + R() * 48,
          v = R(),
          y0 = roof(x),
          y1 = hang(x) - 60;
        if (x < x0 - 60 || x > x1 + 60 || y1 < y0) continue;
        L.push([x, lerp(y0, y1, (j + v * 0.6) / 6.6) + r * 0.3, r]);
      }
    clumps(c, L.sort((a, b) => b[1] - a[1]).reverse(), tone + 0.1, mask, seed + 5);
  }
  const R = rnd(seed);
  for (const [off, r0, r1, t] of [
    [0, 46, 70, 0.55],
    [-34, 44, 72, 0.32],
    [-84, 50, 84, 0.12],
    [-150, 60, 90, 0.05],
  ]) {
    const L = [];
    for (let x = x0 - 40; x < x1 + 40; x += (30 + R() * 34) * size) {
      const y = hang(x) + (off + (R() - 0.5) * 50) * size,
        r = lerp(r0, r1, R()) * size;
      if (y > -r - 40) L.push([x, y - r, r]);
    }
    clumps(c, L, clamp(tone + t), mask, seed + off);
  }
  if (!mask) {
    const S = rnd(seed + 9);
    for (let x = x0; x < x1; x += 46 * size) {
      const y = hang(x);
      if (y < 10) continue;
      leaves(
        c,
        x,
        y - 4 * size,
        6,
        30 * size,
        9 * size,
        [mix('#cdf05a', '#1c7d84', tone), mix('#6fc23a', '#125f74', tone), mix('#2c8a48', '#0b3f5e', tone)],
        S,
      );
    }
  }
}
// one bluebell: an arching stem with nodding bells
function bluebell(c, x, y, h, dir, R, lum) {
  const tip = [x + dir * h * 0.34, y - h * 0.9];
  c.strokeStyle = x < 3300 ? '#a5d865' : '#3f9a4c';
  c.lineWidth = Math.max(0.9, h * 0.04);
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x + dir * h * 0.02, y - h * 0.8, ...tip);
  c.stroke();
  for (let i = 0; i < 6; i++) {
    const t = 0.5 + i * 0.1,
      u = (1 - t) * (1 - t) * x + 2 * t * (1 - t) * (x + dir * h * 0.02) + t * t * tip[0],
      v = (1 - t) * (1 - t) * y + 2 * t * (1 - t) * (y - h * 0.8) + t * t * tip[1],
      s = h * (0.115 - i * 0.008),
      sd = i % 2 ? dir : -dir * 0.5;
    const g = c.createLinearGradient(u - s, v, u + s, v + s * 1.8);
    g.addColorStop(0, mix('#8f9dff', '#dfe4ff', lum));
    g.addColorStop(1, mix('#3c3fc4', '#6f78ee', lum));
    c.fillStyle = g;
    c.beginPath();
    const X = u + sd * s * 0.9;
    c.moveTo(X - s * 0.5, v);
    c.quadraticCurveTo(X - s * 0.7, v + s * 1.2, X - s * 0.95, v + s * 1.75);
    c.lineTo(X - s * 0.3, v + s * 1.5);
    c.lineTo(X, v + s * 1.85);
    c.lineTo(X + s * 0.35, v + s * 1.5);
    c.lineTo(X + s * 0.95, v + s * 1.75);
    c.quadraticCurveTo(X + s * 0.7, v + s * 1.1, X + s * 0.5, v);
    c.quadraticCurveTo(X, v - s * 0.5, X - s * 0.5, v);
    c.fill();
  }
}
export function fern(c, x, y, h, R, dark = 0) {
  for (let i = 0; i < 7; i++) {
    const a = -1.35 + i * 0.45 + (R() - 0.5) * 0.15,
      l = h * (1 - Math.abs(a) * 0.16) * (0.85 + R() * 0.25),
      P = [];
    for (let k = 0; k <= 14; k++) {
      const t = k / 14;
      P.push([x + Math.sin(a) * l * t, y - Math.cos(a) * l * t * (1 - 0.24 * t * Math.abs(a)) + t * t * l * 0.2 * Math.abs(a)]);
    }
    const col = mix(mix('#a6dc3c', '#2c8b46', Math.abs(i - 2) / 5), '#0b3f4e', dark);
    c.strokeStyle = col;
    c.lineWidth = Math.max(0.8, h * 0.014);
    c.beginPath();
    P.forEach((p, k) => (k ? c.lineTo(...p) : c.moveTo(...p)));
    c.stroke();
    c.fillStyle = col;
    for (let k = 2; k <= 14; k++) {
      const [u, v] = P[k],
        [p, q] = P[k - 1],
        A = Math.atan2(v - q, u - p),
        s = l * 0.17 * Math.sin(Math.PI * Math.min(1, 0.2 + (14 - k) / 15));
      for (const sd of [-1, 1]) {
        const b = A + sd * 1.05,
          ex = u + Math.cos(b) * s,
          ey = v + Math.sin(b) * s;
        c.beginPath();
        c.moveTo(u, v);
        c.quadraticCurveTo((u + ex) / 2 + Math.cos(A) * s * 0.3, (v + ey) / 2 + Math.sin(A) * s * 0.3, ex, ey);
        c.quadraticCurveTo((u + ex) / 2 - Math.cos(A) * s * 0.12, (v + ey) / 2 - Math.sin(A) * s * 0.12, u, v);
        c.fill();
      }
    }
  }
}
// a boulder in a thick coat of moss: x, foot y, width, height
export function boulder(c, [x, y, w, h], mask) {
  const R = rnd(Math.round(x * 7 + y)),
    px = c.getTransform().a,
    n = 16,
    P = [];
  for (let i = 0; i <= n; i++) {
    const a = Math.PI * (1 + i / n),
      k = 1 + (R() - 0.5) * 0.09;
    P.push([
      x + Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.86) * w * 0.5 * k,
      y + Math.sin(a) * h * k * (0.93 + 0.07 * Math.sin(a * 3 + x)),
    ]);
  }
  const base = curve(
      [
        [x + w * 0.5, y],
        [x + w * 0.4, y + h * 0.12],
        [x + w * 0.05, y + h * 0.17],
        [x - w * 0.38, y + h * 0.13],
        [x - w * 0.5, y],
      ],
      5,
    ),
    shape = [...curve(P, 4), ...base];
  if (mask) {
    c.fillStyle = '#fff';
    poly(c, shape);
    c.fill();
    return;
  }
  c.save();
  c.filter = `blur(${h * 0.06 * px}px)`;
  c.fillStyle = 'rgba(2,16,40,.55)';
  c.beginPath();
  c.ellipse(x + w * 0.06, y + h * 0.12, w * 0.56, h * 0.17, 0, 0, 7);
  c.fill();
  c.restore();
  c.fillStyle = vg(c, [
    [y - h, '#50727c'],
    [y - h * 0.2, '#2b4358'],
    [y + h * 0.17, '#20385a'],
  ]);
  poly(c, shape);
  c.fill();
  c.save();
  poly(c, shape);
  c.clip();
  c.fillStyle = 'rgba(150,190,206,.28)';
  for (let i = 0; i < 9; i++) {
    const u = R() - 0.5;
    c.beginPath();
    c.ellipse(x + u * w, y - h * 0.05 + R() * h * 0.2, w * 0.05, h * 0.03, u, 0, 7);
    c.fill();
  }
  // moss: over the top and down the sides, its lower edge ragged
  const m = [
    [x - w * 0.6, y - h * 1.2],
    [x + w * 0.6, y - h * 1.2],
  ];
  for (let i = 0; i <= 22; i++) {
    const t = 1 - i / 22;
    m.push([x + (t - 0.5) * w * 1.1, y + h * (0.17 - 0.08 * Math.abs(t - 0.4) - 0.2 * N1(i * 0.8 + x))]);
  }
  const g = c.createRadialGradient(x - w * 0.2, y - h * 0.9, h * 0.08, x - w * 0.02, y - h * 0.4, w * 0.62);
  g.addColorStop(0, '#c4e444');
  g.addColorStop(0.26, '#79b934');
  g.addColorStop(0.58, '#2f8240');
  g.addColorStop(1, '#0d4640');
  c.fillStyle = g;
  poly(c, m);
  c.fill();
  const k = Math.min(900, 60 + w * h * 0.03);
  for (let i = 0; i < k; i++) {
    const u = R(),
      v = Math.pow(R(), 0.8),
      X = x + (u - 0.5) * w,
      Y = y - h * (1 - v * 0.9),
      lit = (1 - u) * 0.6 + (1 - v) * 0.7,
      r = (0.7 + R() * 1.5) * Math.sqrt(w) * 0.1;
    c.fillStyle = R() < lit * 0.8 ? `rgba(222,250,104,${0.1 + R() * 0.24})` : `rgba(8,74,56,${0.1 + R() * 0.24})`;
    c.beginPath();
    c.ellipse(X, Y, r * 1.3, r * 0.8, 0, 0, 7);
    c.fill();
  }
  c.filter = `blur(${(2 * px * w) / 200}px)`;
  c.strokeStyle = 'rgba(236,255,150,.75)';
  c.lineWidth = Math.max(1.4, w * 0.014);
  c.beginPath();
  curve(P, 4)
    .slice(6, 44)
    .forEach(([a, b], i) => (i ? c.lineTo(a + 1, b + 2) : c.moveTo(a + 1, b + 2)));
  c.stroke();
  c.restore();
  if (w > 30 && !inStream(x, y, 0.8))
    footGrass(c, x, y + h * 0.17, w * 0.98, Math.max(4, h * 0.2), Math.round(8 + w * 0.2), R, ['#7fc23c', '#2f8a48', '#17604a']);
}
export const BOULDERS = (() => {
  // both banks of the stream, a few stones in the water, and mossy stones all over the floor (x, foot y, width, height)
  const R = rnd(2024),
    L = [],
    at = (Q) => Q.forEach(([x, ...q]) => L.push([x + ST, ...q]));
  for (const [y, a, b] of [
    [628, 34, 40],
    [650, 50, 44],
    [676, 58, 70],
    [706, 88, 72],
    [738, 96, 116],
    [772, 136, 112],
    [812, 128, 150],
    [862, 176, 140],
    [925, 170, 210],
  ]) {
    L.push([streamX(y) - streamW(y) * 1.02 - a * 0.4, y + R() * 6, a, a * (0.5 + R() * 0.1)]);
    L.push([streamX(y) + streamW(y) * 1.02 + b * 0.4, y - 4 + R() * 6, b, b * (0.48 + R() * 0.12)]);
  }
  at([
    [5000, 1100, 250, 120],
    [5560, 1120, 230, 112],
    [5880, 1040, 170, 84],
    [6240, 1010, 210, 100],
    [6560, 1090, 260, 124],
    [5838, 800, 62, 28],
    [5640, 884, 74, 32],
    [5905, 742, 34, 15],
  ]);
  for (const [x, y, w] of [
    [5060, 930, 230],
    [5180, 836, 130],
    [5360, 800, 150],
    [5500, 752, 84],
    [5620, 700, 60],
    [6130, 716, 74],
    [6330, 806, 170],
    [6540, 880, 230],
    [6470, 750, 90],
    [6240, 880, 120],
    [6640, 756, 100],
    [5290, 720, 58],
    [4930, 792, 90],
    [6060, 660, 40],
    [5700, 652, 36],
    [5420, 676, 40],
    [6390, 688, 44],
    [6590, 700, 52],
    [5140, 712, 50],
  ])
    L.push([x + ST, y, w, w * (0.46 + R() * 0.12)]);
  L.push(...hillStones());
  for (let i = 0; i < 46; i++) {
    const y = 630 + R() * 300,
      x = 5120 + ST + R() * 1580,
      p = (y - 600) / 341,
      w = (12 + R() * 44) * (0.5 + p);
    if (!inStream(x, y, 1.1)) L.push([x, y, w, w * 0.52]);
  }
  return L;
})();
// the underside and the top of the wood's roof of leaves
const hang = (x) =>
  -960 * smooth(5190, 5480, x) * (1 - smooth(6260, 6530, x)) +
  40 +
  215 * smooth(3110, 3300, x) -
  175 * Math.exp(-Math.pow((x - 4190) / 250, 2)) -
  175 * Math.exp(-Math.pow((x - 5890 - ST) / 250, 2)) +
  34 * Math.sin(x * 0.011) +
  20 * Math.sin(x * 0.029) -
  165 * smooth(7640, 7800, x);
const roof = (x) =>
  -150 -
  70 * Math.sin(x * 0.0061 + 1) -
  46 * Math.sin(x * 0.0173) +
  330 * (1 - smooth(3080, 3400, x)) +
  120 * Math.exp(-Math.pow((x - 4190) / 170, 2)) +
  120 * Math.exp(-Math.pow((x - 5890 - ST) / 170, 2)) +
  240 * smooth(5130, 5400, x) * (1 - smooth(6320, 6600, x));
const frontHang = (x) => hang(x) - 92 - 200 * (1 - smooth(3180, 3320, x));
export function paintWood(c, part, view, G) {
  const WEND = part === 'back' ? 9400 : WOOD1 + 90,
    mask = false,
    crest = G.crest,
    onP = G.onPath;
  const [v0, v1] = view,
    R = rnd(404),
    px = c.getTransform().a,
    seen = (x, r) => x + r > v0 && x - r < v1;
  const top = (x) => yAt(TOPS, x),
    floor = crest;
  if (part === 'back') {
    // three walls of leaves, the farthest palest in the moonlit mist
    const walls = [
      [-26, 40, '#3f97b0', '#1f6f92', 7],
      [46, 46, '#22789a', '#125578', 11],
      [128, 52, '#17627e', '#0b4263', 13],
    ];
    walls.forEach(([dy, r, lit, body, sd], wi) => {
      const Q = rnd(sd),
        P = [];
      for (let x = 2820; x < WEND; x += 12)
        if (x > 2960) P.push([x, Math.min(floor(x) + 4, top(x) + dy * smooth(2900, 3500, x) * (1 - 0.35 * glade(x)) + 40)]);
      for (const pass of mask ? [1] : [0, 1]) {
        const S = rnd(sd + 100);
        c.fillStyle = mask
          ? '#fff'
          : pass
            ? vg(c, [
                [60, body],
                [420, mix(body, '#2f8aa2', 0.35)],
                [640, mix(body, '#54aab4', 0.5)],
              ])
            : lit;
        c.beginPath();
        P.forEach(([x, y], i) => (i ? c.lineTo(x, y + (pass ? 6 : 0)) : c.moveTo(x, y)));
        for (let i = P.length - 1; i >= 0; i--) c.lineTo(P[i][0], floor(P[i][0]) + 70);
        c.closePath();
        c.fill();
        for (let x = 3000; x < WEND;) {
          const q = r * (0.55 + S() * 0.75) * (0.5 + 0.5 * smooth(2850, 3300, x));
          c.beginPath();
          c.arc(x + (pass ? 2 : 0), yAt(P, x) + q * 0.45 + (pass ? 5 : 0), q, 0, 7);
          c.fill();
          x += q * (0.9 + S() * 0.5);
        }
      }
    });
    if (!mask) {
      const Q = rnd(29);
      for (const [n, w0, col, up, al] of [
        [330, 6, '#2f86a4', 150, 0.75],
        [226, 10, '#1a6486', 60, 0.85],
        [104, 15, '#124e70', 150, 0.9],
      ])
        for (let i = 0; i < n; i++) {
          const x = 3200 + Q() * 6150,
            w = w0 * (0.6 + Q() * 0.8),
            y0 = top(x) + up,
            d = (Q() - 0.5) * 30,
            f = floor(x) + 40;
          if (w0 > 6 && glade(x) > 0.3) {
            Q();
            continue;
          }
          c.fillStyle = rgba(col, al * smooth(3150, 3500, x) * (1 - 0.35 * glade(x)));
          poly(c, [
            [x + d - w * 0.35, y0],
            [x + d + w * 0.35, y0],
            [x + w * 0.45, f - 40],
            [x + w * 0.9, f],
            [x - w * 0.9, f],
            [x - w * 0.45, f - 40],
          ]);
          c.fill();
          if (Q() < 0.4) {
            const y = lerp(y0, f, 0.2 + Q() * 0.4),
              q = Q() < 0.5 ? -1 : 1;
            c.strokeStyle = c.fillStyle;
            c.lineWidth = w * 0.28;
            c.beginPath();
            c.moveTo(x + d * 0.5, y);
            c.quadraticCurveTo(x + d * 0.5 + q * 18, y - 8, x + q * 44, y - 44);
            c.stroke();
          }
        }
    }
    if (!mask) {
      if (v1 > 5100 && v0 < 6700) spruces(c, floor, top);
      // moonlit mist between the stems, brightest where the path and the stream come out of the wood
      for (const [x, y, rx, ry, a] of [
        [4190, 520, 520, 330, 0.62],
        [4190, 600, 760, 90, 0.5],
        [5850, 560, 640, 170, 0.3],
        [5850, 606, 900, 80, 0.36],
        [7577, 510, 500, 330, 0.62],
        [7577, 600, 720, 90, 0.5],
        [3640, 606, 460, 80, 0.4],
        [5040, 600, 560, 80, 0.42],
        [6712, 600, 560, 80, 0.42],
        [8232, 606, 400, 80, 0.4],
        [9000, 606, 500, 90, 0.4],
      ]) {
        c.save();
        c.translate(x, y);
        c.scale(1, ry / rx);
        const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
        g.addColorStop(0, `rgba(176,240,236,${a})`);
        g.addColorStop(0.35, `rgba(150,222,228,${a * 0.6})`);
        g.addColorStop(0.7, `rgba(120,196,216,${a * 0.18})`);
        g.addColorStop(1, 'rgba(120,196,216,0)');
        c.fillStyle = g;
        c.fillRect(-rx, -rx, rx * 2, rx * 2);
        c.restore();
      }
    }
    // the roof of leaves: back part, behind the trunks
    canopy(c, 3190, WEND, (x) => hang(x) - 200 * (1 - smooth(3160, 3300, x)), 0, 0.36, mask, 1, roof);
    return;
  }
  const edgeBushes = () => {
    const Q = rnd(616),
      L = [];
    for (const [n, dy, r0, r1] of [
      [16, -8, 40, 74],
      [15, 12, 26, 52],
    ])
      for (let i = 0; i < n; i++) {
        const x = 2930 + ((i + Q() * 0.8) / n) * 470,
          r = lerp(r0, r1, Q()) * (0.45 + 0.55 * smooth(2920, 3180, x));
        L.push([x, floor(x) + dy - r * 0.55 + (dy > 0 ? 10 : 0), r]);
      }
    L.sort((a, b) => a[1] + a[2] * 0.55 - b[1] - b[2] * 0.55);
    for (const [x, y, r] of L)
      bushy(c, x, y + r * 0.62, r * 0.92, 0.12 + 0.3 * smooth(3000, 3400, x), Math.round(x * 3), [0, 1, 0, 3, 0, 2][Math.round(x) % 6]);
  };
  // the floor
  const F = [];
  for (let x = 2500; x <= 9400; x += 14) F.push([x, floor(x)]);
  const fl = (k) => {
    k.beginPath();
    k.moveTo(2500, BOT + 4);
    for (const [x, y] of F) k.lineTo(x, y);
    k.lineTo(9400, BOT + 4);
    k.closePath();
  };
  if (mask) {
    c.fillStyle = '#fff';
    fl(c);
    c.fill();
  } else
    onLayer(
      c,
      (k) => {
        k.save();
        fl(k);
        k.clip();
        // under the bluebells a blue-violet ground, under the moss a green one
        k.fillStyle = hg(k, 3200, 5200, [
          [0, 'rgba(62,72,206,0)'],
          [0.2, 'rgba(62,72,206,.72)'],
          [0.8, 'rgba(62,72,206,.72)'],
          [1, 'rgba(62,72,206,0)'],
        ]);
        k.fillRect(3200, 590, 2000, 640);
        k.filter = `blur(${20 * px}px)`;
        for (const [x, y, rx, ry] of POOLS) {
          k.fillStyle = x < 5000 ? 'rgba(170,184,255,.7)' : 'rgba(176,228,84,.6)';
          k.beginPath();
          k.ellipse(x, y, rx, ry, 0, 0, 7);
          k.fill();
        }
        const D = rnd(5);
        for (let i = 0; i < 88; i++) {
          const x = 3300 + D() * 5000,
            y = 640 + D() * 560;
          if (glade(x) > 0.25) continue;
          k.fillStyle = x < 5050 ? 'rgba(26,24,110,.34)' : D() < 0.5 ? 'rgba(4,44,48,.4)' : 'rgba(96,170,54,.34)';
          k.beginPath();
          k.ellipse(x, y, 100 + D() * 120, 9 + (y - 600) * 0.09, 0, 0, 7);
          k.fill();
        }
        k.filter = 'none';
        k.restore();
      },
      (k) => {
        k.fillStyle = hg(k, 2900, 3420, [
          [0, 'rgba(0,0,0,0)'],
          [1, '#000'],
        ]);
        k.fillRect(2800, 0, 6700, BOT + 10);
      },
    );
  edgeBushes();
  paintCrag(c, [v0, v1], px);
  paintHill(c, [v0, v1], px);
  if (!mask) {
    const D = rnd(321);
    for (let i = 0; i < 8600; i++) {
      const y = 612 + Math.pow(D(), 0.75) * 590,
        x = 6300 + D() * 2080,
        p = (y - 600) / 341,
        r = (1.2 + D() * 4) * (0.35 + p),
        n = N2(x * 0.012, y * 0.03),
        l = D(),
        a = smooth(6340, 6740, x);
      if (!seen(x, 60)) continue;
      c.fillStyle =
        l < 0.05
          ? `rgba(224,140,70,${0.75 * a})`
          : n > 0.5
            ? `rgba(150,210,74,${(0.1 + 0.4 * (n - 0.5) + 0.4 * poolAt(x, y)) * a})`
            : `rgba(4,50,58,${0.34 * a})`;
      c.beginPath();
      c.ellipse(x, y, r * 2.1, r * 0.8, l < 0.05 ? l * 60 : 0, 0, 7);
      c.fill();
    }
    if (v1 > 4900 && v0 < 6900) gladeFloor(c, px);
    G.path(c);
    if (v1 > 6500) {
      c.save();
      c.beginPath();
      c.rect(6600, FOOT, 1900, BOT);
      c.clip();
      paintStream(c, px);
      hillWater(c, px);
      c.restore();
    }
  }
  // everything that stands on the floor, from the back to the front: stems, flowers, stones, ferns
  const items = [];
  for (const t of TREES)
    if (seen(t.x, 620)) items.push([t.foot, () => bigTree(c, { ...t, haze: clamp((745 - t.foot) / 105, 0, 0.78), fog: '#2b7a96' }, mask)]);
  for (const b of BOULDERS)
    if (b[1] > FOOT && seen(b[0], b[2])) items.push([b[1], () => (b[0] > 7800 && !mask ? knoll(c, b) : boulder(c, b, mask))]);
  if (v1 > 4900 && v0 < 6900) items.push(...gladeItems(c, seen, floor, px));
  if (v1 > 8200) items.push(...cragItems(c, seen));
  if (!mask) {
    // flowers in rows; colour and thickness drift, brighter in the pools of light
    const Q = rnd(1234);
    for (let y = 612; y < BOT + 20;) {
      const p = clamp((y - 600) / 341),
        row = y,
        step = lerp(3.4, 27, p);
      const list = [];
      for (let x = 2500; x < 5420; x += step * (0.5 + Q())) {
        const a = Q(),
          b = Q(),
          d = Q();
        const yy = row + (b - 0.5) * step * 0.7;
        if (!seen(x, 140) || yy < floor(x) + 3) continue;
        const ed = (0.12 * smooth(2500, 2900, x) + 0.88 * smooth(2850, 3500, x)) * (1 - smooth(4880, 5400, x)),
          pt = onP(x, yy);
        if (x < 3250 && (yy - 600) / 341 < 0.27 * (1 - smooth(2950, 3250, x)) + b * 0.03) continue;
        if (a > ed * (0.55 + 0.6 * N2(x * 0.006, yy * 0.013)) + 0.04 * ed || pt < 1.08 + b * 0.25) continue;
        list.push([x, yy, d, b]);
      }
      items.push([
        row,
        () => {
          const S = rnd(Math.round(row * 13));
          for (const [x, yy, d, b] of list) {
            const lum = clamp(0.08 + (0.5 + 0.42 * Math.min(1, p * 2)) * poolAt(x, yy) + 0.3 * (N2(x * 0.011, yy * 0.02) - 0.5)),
              h = lerp(5, 62, Math.pow(p, 1.15)) * (0.8 + d * 0.45);
            if (p > 0.2) {
              c.strokeStyle = `rgba(${lum > 0.5 ? '96,178,84' : '32,112,84'},.8)`;
              c.lineWidth = h * 0.045;
              for (const q of [-0.35, 0.28]) {
                c.beginPath();
                c.moveTo(x, yy);
                c.quadraticCurveTo(x + q * h * 0.5, yy - h * 0.4, x + q * h * 1.3, yy - h * 0.42);
                c.stroke();
              }
              bluebell(c, x, yy, h, d < 0.5 ? 1 : -1, S, lum);
            } else {
              c.strokeStyle = 'rgba(40,130,92,.7)';
              c.lineWidth = Math.max(0.6, h * 0.08);
              c.beginPath();
              c.moveTo(x, yy);
              c.lineTo(x, yy - h * 0.6);
              c.stroke();
              for (let i = 0; i < 3; i++) {
                c.fillStyle = mix(['#4a50d8', '#6d78f2', '#3a3bb8'][i], '#d6dcff', lum * (0.5 + i * 0.2));
                c.beginPath();
                c.ellipse(x + (i - 1) * h * 0.15, yy - h * (0.42 + i * 0.17), h * 0.17, h * 0.2, 0, 0, 7);
                c.fill();
              }
            }
          }
        },
      ]);
      y += step * 0.62;
    }
    // grass and ferns
    const gp = onP,
      G = rnd(88);
    for (let i = 0; i < 690; i++) {
      const y = 625 + Math.pow(G(), 0.8) * 570,
        x = 3260 + G() * 5110,
        p = (y - 600) / 341;
      if (!seen(x, 140) || inStream(x, y, 1.05) || gp(x, y) < 1.1) continue;
      items.push([
        y,
        () => {
          const S = rnd(i * 7 + 3);
          for (let k = 0; k < 6; k++) {
            const h = (7 + S() * 22) * (0.4 + p),
              dx = (S() - 0.5) * h;
            c.strokeStyle = S() < 0.5 ? 'rgba(140,208,72,.75)' : 'rgba(30,116,76,.85)';
            c.lineWidth = 0.8 + p * 2;
            c.beginPath();
            c.moveTo(x + k * 3 * p, y);
            c.quadraticCurveTo(x + k * 3 * p, y - h * 0.6, x + k * 3 * p + dx, y - h);
            c.stroke();
          }
        },
      ]);
    }
    for (const [x, y, h] of [
      [6882, 800, 74],
      [6992, 742, 46],
      [7147, 768, 60],
      [7272, 735, 42],
      [7340, 832, 84],
      [7732, 742, 44],
      [7932, 790, 74],
      [8032, 760, 54],
      [7972, 900, 128],
      [6962, 930, 128],
      [8252, 850, 104],
      [8132, 790, 66],
      [6712, 850, 84],
      [4900, 790, 54],
      [5040, 850, 84],
      [3560, 790, 60],
      [7522, 902, 60],
      [6822, 1080, 170],
      [8172, 1100, 180],
      [7722, 1130, 150],
      [5230, 744, 60],
      [5150, 940, 110],
      [5390, 1090, 150],
      [6420, 716, 52],
      [6640, 800, 86],
      [6540, 872, 96],
      [6120, 872, 54],
      [6470, 1080, 150],
      [5480, 868, 66],
    ])
      if (seen(x, h * 1.6)) items.push([y, () => fern(c, x, y, h, rnd(x), clamp((760 - y) / 300))]);
  }
  items.sort((a, b) => a[0] - b[0]);
  for (const it of items) it[1]();
  // the roof of leaves: front part, over the trunks, open above the path and the stream so the moon can look in
  canopy(c, 3200, WEND + 30, frontHang, 50, 0.04, mask, 1, roof);
}
function oldPath(c, px) {
  const L = [],
    Q = [];
  for (let y = 610; y <= DH + 6; y += 5) {
    const w = pathW(y),
      j = (N1(y * 0.11) - 0.5) * w * 0.3;
    L.push([pathX(y) - w + j, y]);
    Q.unshift([pathX(y) + w + (N1(y * 0.13 + 40) - 0.5) * w * 0.3, y]);
  }
  c.save();
  c.filter = `blur(${7 * px}px)`;
  c.fillStyle = 'rgba(28,104,70,.85)';
  poly(c, [...L.map(([x, y]) => [x - pathW(y) * 0.2, y]), ...Q.map(([x, y]) => [x + pathW(y) * 0.2, y])]);
  c.fill();
  c.restore();
  c.fillStyle = vg(c, [
    [610, '#e8c9a4'],
    [680, '#c08d63'],
    [800, '#93603f'],
    [DH, '#5f3a37'],
  ]);
  poly(c, [...L, ...Q]);
  c.fill();
  c.save();
  poly(c, [...L, ...Q]);
  c.clip();
  const R = rnd(71);
  c.filter = `blur(${10 * px}px)`;
  for (const [x, y, rx, ry] of [
    [4240, 712, 120, 14],
    [4300, 780, 110, 20],
    [4120, 880, 120, 24],
  ]) {
    c.fillStyle = 'rgba(255,226,176,.5)';
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, 7);
    c.fill();
  }
  c.filter = 'none';
  for (let i = 0; i < 620; i++) {
    const y = 616 + Math.pow(R(), 0.7) * 330,
      p = (y - 600) / 341,
      x = pathX(y) + (R() * 2 - 1) * pathW(y),
      r = (1 + R() * 5) * p + 0.4;
    c.fillStyle = ['rgba(240,178,96,.7)', 'rgba(86,46,46,.55)', 'rgba(206,116,58,.65)', 'rgba(255,224,170,.5)'][Math.floor(R() * 4)];
    c.beginPath();
    c.ellipse(x, y, r * 1.5, r * 0.62, R() * 3, 0, 7);
    c.fill();
  }
  c.restore();
}
function streamShape(k = 1) {
  const L = [],
    Q = [];
  for (let y = 630; y <= BOT + 8; y += 5) {
    const w = streamW(y) * k;
    L.push([streamX(y) - w * (1 + 0.16 * Math.sin(y * 0.07)), y]);
    Q.unshift([streamX(y) + w * (1 + 0.16 * Math.sin(y * 0.09 + 2)), y]);
  }
  return [...L, ...Q];
}
function paintStream(c, px) {
  c.save();
  c.filter = `blur(${6 * px}px)`;
  c.fillStyle = 'rgba(4,28,40,.75)';
  poly(c, streamShape(1.12));
  c.fill();
  c.restore();
  c.fillStyle = vg(c, [
    [630, '#2f86ad'],
    [650, '#2a7aa4'],
    [720, '#27698f'],
    [820, '#12456c'],
    [DH, '#0a2c50'],
    [BOT, '#071f3e'],
  ]);
  poly(c, streamShape());
  c.fill();
  c.save();
  poly(c, streamShape());
  c.clip();
  const R = rnd(17);
  for (const [y, d] of LEDGES) {
    const w = streamW(y + d) * 1.3,
      x = streamX(y + d * 0.5);
    const slab = (a, b) => {
      const A = [],
        B = [];
      for (let i = -20; i <= 20; i++) {
        const v = i / 20,
          k = sag(v * 1.3, d);
        A.push([x + v * w, y + a + k]);
        B.unshift([x + v * w, y + b + k]);
      }
      poly(c, [...A, ...B]);
      c.fill();
    };
    c.fillStyle = 'rgba(6,24,52,.55)';
    slab(-4, 2);
    c.fillStyle = vg(c, [
      [y, 'rgba(236,250,255,.96)'],
      [y + d * 1.9, 'rgba(150,208,232,.72)'],
    ]);
    slab(0, d);
    for (let i = 0; i < 46; i++) {
      const v = R() * 2 - 1,
        u = x + v * w,
        k = sag(v * 1.3, d);
      c.fillStyle = R() < 0.5 ? 'rgba(255,255,255,.55)' : 'rgba(40,104,150,.4)';
      c.fillRect(u, y + k, 0.8 + R() * d * 0.12, d * (0.7 + R() * 0.3));
    }
    c.filter = `blur(${d * 0.12 * px}px)`;
    c.fillStyle = 'rgba(244,252,255,.8)';
    for (let i = 0; i < 18; i++) {
      const v = R() * 2 - 1;
      c.beginPath();
      c.ellipse(x + v * w, y + d + sag(v * 1.3, d) + R() * d * 0.3, d * (0.4 + R() * 0.6), d * 0.16, 0, 0, 7);
      c.fill();
    }
    c.filter = 'none';
  }
  // silky lines following the current
  for (let i = 0; i < 150; i++) {
    const y0 = 632 + R() * 560,
      u = R() * 1.8 - 0.9,
      n = 10;
    c.strokeStyle = `rgba(214,240,250,${0.1 + R() * 0.25})`;
    c.lineWidth = 0.6 + (y0 - 600) * 0.008;
    c.beginPath();
    for (let k = 0; k <= n; k++) {
      const y = y0 + k * (3 + (y0 - 600) * 0.02);
      const x = streamX(y) + u * streamW(y);
      k ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.stroke();
  }
  c.restore();
}
// the stream for the shader: red = water, green = place across it (0..1)
// leaves, trunks and hill in front of the far waterfall (fall.js cuts the living water with it)
export function streamMask(X0) {
  const w = 836,
    h = 600,
    m = mk(w, h),
    x = m.getContext('2d', { willReadFrequently: true });
  x.setTransform(0.5, 0, 0, 0.5, -X0 * 0.5, 0);
  x.fillStyle = '#fff';
  poly(x, streamShape(0.98));
  x.fill();
  hillMask(x);
  x.globalCompositeOperation = 'destination-out';
  for (const b of BOULDERS) boulder(x, b, true);
  for (const t of TREES) if (t.x > X0 - 100) bigTree(x, t, true);
  const a = x.getImageData(0, 0, w, h),
    p = a.data;
  for (let j = 0; j < h; j++) {
    const y = j * 2;
    for (let i = 0; i < w; i++) {
      const n = (j * w + i) * 4;
      p[n] = p[n + 3];
      p[n + 1] = clamp(0.5 + ((X0 + i * 2 - streamX(y)) / streamW(y)) * 0.4) * 255;
      p[n + 2] = 0;
      p[n + 3] = 255;
    }
  }
  x.putImageData(a, 0, 0);
  return m;
}

// ------------------------------------------------------------------ the moving parts -----------------------------------------
// sea: a glittering road under the moon, slow swell, and surf rolling up the beach
export const seaFrag = /* glsl */ `
uniform sampler2D uMask; uniform float uCam; uniform vec2 uMoon; uniform float uTime, uUp; varying vec2 vUv; varying vec2 vW;
${NOISE_GLSL}
void main(){
  float d0 = clamp((-vW.y - 430.) / 511., .02, 1.); vec4 mk = texture2D(uMask, vUv + vec2(uCam * d0, 0.)); if (mk.r < .02 || -vW.y < ${SEA + 1}.) discard;
  float dy = max(0., -vW.y - ${SEA}.), p = dy / ${DH - SEA}.;
  float w = 30. + dy * .42, near = exp(-pow((vW.x - uMoon.x) / w, 2.)) * uUp, wide = exp(-pow((vW.x - uMoon.x) / (w * 3.2), 2.)) * uUp;
  float k = 1. / (.05 + p);                                                   // ripples shrink toward the horizon
  float n = 0.; if (wide > .006) n = vnoise(vec2(vW.x * .012 * k, log(dy + 6.) * 30. - uTime * .55)) * .6 + vnoise(vec2(vW.x * .03 * k + 9., log(dy + 6.) * 52. + uTime * .4)) * .4;
  float a = smoothstep(.5, .72, n) * near * .95 + smoothstep(.62, .8, n) * wide * .4 + near * .1;
  float d = (mk.g - .5) * 1024.;                                             // distance from the waterline
  // foam is the dear part and only shows near the waterline: the open sea and the dry beach skip it. The outermost crest and its
  // lace end before d = 400; whoever lets the waves start further out (the 260. below) must raise that too
  float foam = 0.; if (d > -90. && d < 400.) {
  float wob = (vnoise(vec2(dy * .03, uTime * .12)) - .5) * 46. + (vnoise(vec2(uTime * .06, log(p + .1) * 9.)) - .5) * 16.;
  // foam: thin rolling crests, each trailing a net of lace that thins out behind it
  float al0 = log(p + .1) * 11.; vec2 fq = vec2(d * .034, al0 * 1.5); fq += (vec2(vnoise(fq * 1.3 + uTime * .05), vnoise(fq * 1.3 + 31. - uTime * .04)) - .5) * 1.5;
  float net = smoothstep(.2, .02, abs(vnoise(fq * 1.6) - .5)) * .42 + smoothstep(.18, .0, abs(vnoise(fq * 3.4 + 9.) - .5)) * .3;
  for (int i = 0; i < 3; i++) {
    float ph = fract(uTime * .05 + float(i) / 3.), at = mix(260., -8., ph) + wob * .7, q = d - at, amp = smoothstep(0., .3, ph) * smoothstep(1., .88, ph);
    float br = smoothstep(.22, .6, vnoise(vec2(al0 * 1.7 + float(i) * 13., ph * 2.)));             // a crest breaks here and not there
    float cw = (5. + 20. * ph) * mix(.35, 1., br), crest = smoothstep(-2.5, 0., q) * smoothstep(cw, 0., q) * mix(.25, .8, br) * (.75 + .5 * vnoise(vec2(d * .16, al0 * 6.)));   // clean toward the beach, feathering out to sea
    foam = max(foam, (crest * .9 + net * smoothstep(-2., 6., q) * smoothstep(26. + 80. * ph, 0., q) * ph * mix(.3, .9, br)) * amp);
  }
  foam *= smoothstep(-24., -4., d) * smoothstep(.0, .06, p);
  float edge = d + wob * .2 + 5. * sin(uTime * .5 + al0); foam = max(foam, (smoothstep(5., 0., abs(edge)) * .8 + net * smoothstep(0., 3., edge) * smoothstep(34., 0., edge) * .55) * smoothstep(0., .05, p)); }
  a *= smoothstep(-4., 14., d);                                               // no glitter on the beach
  float al = clamp(a + foam * .9, 0., 1.) * mk.r;
  gl_FragColor = vec4(mix(vec3(1., .97, .86), vec3(.93, .98, 1.), step(a, foam)) * al, al);
}`;
// stream: silky water sliding down, white where it falls over the ledges
export const streamFrag = /* glsl */ `
uniform sampler2D uMask; uniform float uCam; uniform float uTime; varying vec2 vUv; varying vec2 vW;
${NOISE_GLSL}
void main(){
  float d0 = clamp((-vW.y - 430.) / 511., .02, 1.); vec4 mk = texture2D(uMask, vUv + vec2(uCam * d0, 0.)); if (mk.r < .02) discard;
  float y = -vW.y, p = (y - 600.) / 341., u = mk.g, s = y < 640. ? y * .021 - 9.5 : log(max(y - 588., 4.));
  float slow = vnoise(vec2(u * 16., s * 9. - uTime * .9)) * .6 + vnoise(vec2(u * 34. + 5., s * 15. - uTime * 1.5)) * .4;
  float a = smoothstep(.52, .8, slow) * .42;
  ${LEDGES.map(([y, d]) => `{ float v = (u - .5) * 2.5, yy = y - ${d.toFixed(1)} * (.75 * v * v + .14 * sin(v * 9. + ${d.toFixed(1)})); float f = smoothstep(${(y - 2).toFixed(1)}, ${(y + 3).toFixed(1)}, yy) * smoothstep(${(y + d * 1.7).toFixed(1)}, ${(y + d * 0.9).toFixed(1)}, yy); a = max(a, f * (.25 + .75 * vnoise(vec2(u * 60., y * .05 - uTime * 3.2)))); a += smoothstep(${(d * 0.7).toFixed(1)}, 0., abs(yy - ${(y + d * 1.15).toFixed(1)})) * .5 * vnoise(vec2(u * 26. + uTime * .5, y * .1 - uTime)); }`).join('\n  ')}
  // on the hill: strands running down each little fall, the pools almost still
  if (y < 640.) a *= .35;
  // the brook on the slope runs to the left
  if (y < 322. && vW.x > 7640.) a = smoothstep(.55, .85, vnoise(vec2(vW.x * .035 + uTime * .55, y * .5))) * .6;
  ${[...FALLS, ...RUN_FALLS].map((f) => `if (abs(vW.x - ${f.x.toFixed(1)}) < ${(f.w * 1.12).toFixed(1)} && y > ${(f.y - 1).toFixed(1)} && y < ${(f.y + f.d + 5).toFixed(1)}) a = smoothstep(.42, .8, vnoise(vec2(vW.x * .55, y * .11 - uTime * 2.6))) * .85;`).join('\n  ')}
  a = clamp(a, 0., .92) * mk.r; gl_FragColor = vec4(vec3(.9, .98, 1.) * a, a);
}`;
// moonbeams falling through the gap in the leaves: they fan out from the moon's side of the sky
export const beamFrag = /* glsl */ `
uniform vec2 uMoon, uAt; uniform float uTime, uK, uUp; varying vec2 vUv; varying vec2 vW;
${NOISE_GLSL}
void main(){
  vec2 o = vec2(uAt.x + clamp(uMoon.x - uAt.x, -500., 500.) * .55, 330.), d = vW - o; float a = d.x / -d.y;
  float b = smoothstep(.42, .85, vnoise(vec2(a * 15. + 40., uTime * .05))) * .7 + smoothstep(.5, .9, vnoise(vec2(a * 38. + 11., uTime * .08 + 5.))) * .35;
  float x = (vW.x - uAt.x) / 520.; float y = -vW.y;
  float f = exp(-x * x * 2.2) * smoothstep(170., 420., y) * smoothstep(880., 520., y);
  a = b * f * uK * uUp; gl_FragColor = vec4(vec3(.72, .92, 1.) * a, a * .25);
}`;
// lighthouse: two soft beams turning slowly
// the lamp as seen from the side: two soft arms of light swing round, long when they point left or right, short toward and away from
// the eye; while one passes the eye the whole lamp flares. uSize = the picture's size in world units
export const lampFrag = /* glsl */ `
uniform float uTime; uniform vec2 uSize; varying vec2 vUv;
void main(){
  vec2 p = (vUv - .5) * uSize; float r = length(p), t = uTime * .34, a = 0.;
  for (int i = 0; i < 2; i++) { float s = sin(t + float(i) * 3.14159), z = cos(t + float(i) * 3.14159), L = 780. * abs(s) + 1., x = p.x * sign(s), hw = 6. + x * mix(.17, .075, abs(s)); if (x < 0.) continue; float y = p.y + x * .012; a += exp(-pow(y / hw, 2.) * 1.6) * pow(max(0., 1. - x / L), 1.25) * smoothstep(0., .25, abs(s)) * (.42 + .16 * z) * (1. + .5 * exp(-x / 60.)); }
  float flash = pow(abs(cos(t)), 18.); a += exp(-r * r / 260.) * .8 + exp(-r / 26.) * (.42 + .5 * flash) + exp(-r / 90.) * (.10 + .20 * flash);
  a *= smoothstep(.5, .36, abs(vUv.x - .5)) * smoothstep(.5, .3, abs(vUv.y - .5)); gl_FragColor = vec4(vec3(1., .89, .62) * a, a * .4);
}`;
