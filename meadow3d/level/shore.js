// The foot of the chalk cliffs, after the photos of Dover and Birling Gap: fans of fallen chalk leaning against the wall, a
// pale shingle beach with tide lines and a wet edge, and dark reefs reaching out into the shallows.
// Screen units of the coast (x from CX). q = how near a place is: 0 at the horizon .. 1 at the bottom of the resting view.
import { rnd, lerp, clamp, smooth, mix, rgba, vg, poly, curve, yAt, N1, N2, onLayer } from './wilds.js';
import { footGrass } from './props.js';
const SEA = 500,
  Q = (y) => (y - SEA) / 441;
let S = null,
  F = null;
// the waterline: coves between the reefs, their bends growing toward the viewer
export function shoreX(y) {
  S =
    S ||
    curve(
      [
        [222, 505],
        [272, 532],
        [322, 560],
        [438, 620],
        [514, 662],
        [566, 710],
        [604, 800],
        [650, 935],
        [674, 980],
        [716, 1080],
        [772, 1220],
      ].map(([x, y]) => [y, x]),
      6,
    );
  const q = clamp(Q(y), 0, 1.7),
    u = Math.log(q + 0.1);
  const open = yAt(S, y) + q * (30 * Math.sin(u * 8.5 + 0.9) + 11 * Math.sin(u * 21 + 2) + 5 * Math.sin(u * 47));
  return lerp(footX(y) + 3, open, smooth(508, 552, y)); // far off the beach thins out and the wall stands in the sea
}
// where the wall stands on the beach
const footX = (y) => {
  F =
    F ||
    curve(
      [
        [215, 500],
        [444, 595],
        [672, 690],
        [716, 800],
        [806, 935],
        [915, 1080],
        [1020, 1230],
        [1130, 1380],
      ].map(([x, y]) => [y, x]),
      6,
    );
  const q = Q(y),
    k = q * smooth(0.4, 0.3, q),
    u = Math.log(Math.max(q, 0) + 0.05);
  return yAt(F, y) + k * (26 * Math.sin(u * 15) + 12 * Math.sin(u * 37 + 1));
};

// an angular block of chalk, three faces: top, moonlit left, shaded right
function block(c, x, y, r, R, dark = 0) {
  c.lineJoin = 'round';
  const f = (P, col) => {
    c.fillStyle = c.strokeStyle = col;
    c.lineWidth = r * 0.16;
    poly(c, P);
    c.fill();
    c.stroke();
  };
  const h = r * (0.62 + R() * 0.5),
    a = r * (0.8 + R() * 0.35),
    b = r * (0.75 + R() * 0.45),
    m = (R() - 0.5) * r * 0.7,
    k = R() * 0.25,
    C = (h) => mix(h, '#35527c', dark),
    T = [
      [x - a * 0.72, y - h * (0.72 + k)],
      [x + m - r * 0.1, y - h * 1.12],
      [x + b * 0.74, y - h * (0.8 - k)],
      [x + m * 0.6 + r * 0.08, y - h * 0.5],
    ];
  c.fillStyle = 'rgba(24,42,92,.34)';
  c.beginPath();
  c.ellipse(x + r * 0.32, y + r * 0.05, r * 1.12, r * 0.24, 0, 0, 7);
  c.fill();
  f([T[0], T[3], [x + m * 0.5, y + r * 0.1], [x - a * 0.7, y + r * 0.05], [x - a, y - r * 0.12]], C('#cdd8ec'));
  f([T[3], T[2], [x + b, y - r * 0.14], [x + b * 0.7, y + r * 0.05], [x + m * 0.5, y + r * 0.1]], C('#8c9fca'));
  f(T, C('#f4f7fb'));
}
// a heap of rockfall leaning on the wall at (x, y): low and broad, its head fading into the chalk it fell from, coarse below
function fan(o, x, y, w, h, seed) {
  const R = rnd(seed),
    px = o.getTransform().a,
    n = 26,
    A = [],
    sx = footX(y + 6) - footX(y - 6),
    sl = Math.hypot(sx, 12),
    ux = sx / sl,
    uy = 12 / sl; // it spreads along the foot of the wall and out over the beach, never across the wall
  const foot = (e) => [footX(y + e * uy) + (x - footX(y)) + 3, y + e * uy],
    P0 = foot(-w * 0.5),
    P1 = foot(w * 0.5),
    ap = [lerp(P0[0], P1[0], 0.5) + w * 0.03, lerp(P0[1], P1[1], 0.42) - h],
    out = w * (0.2 + 0.16 * uy);
  const low = (u) => {
    const b = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.9)), 0.8) * (1 + (N1(u * 4 + seed) - 0.5) * 0.5) * out;
    return [lerp(P0[0], P1[0], u) - b * 0.93, lerp(P0[1], P1[1], u) + b * 0.3];
  };
  const hw = 0.13 + R() * 0.1,
    hp = (t) => [
      ap[0] + (t - 0.5) * 2 * hw * w,
      ap[1] + Math.pow(Math.abs(t - 0.5) * 2, 2) * h * 0.2 + ((t - 0.5) * 2 * hw * w * 0.6 * uy) / Math.max(ux, 0.4),
    ]; // a wide, worn head instead of a tip
  const side = (u, e, f, p) => {
    const [a, b] = low(u),
      [X, Y] = hp(e);
    for (let i = 0; i <= n; i++) {
      const t = f ? i / n : 1 - i / n;
      A.push([
        lerp(X, a, t) + Math.sin(t * 8 + seed) * w * 0.012,
        lerp(Y, b, Math.pow(t, p)) + (N1(t * 5 + seed) - 0.5) * h * 0.13 * Math.sin(Math.PI * t),
      ]);
    }
  };
  side(0, 0, false, 0.82);
  for (let i = 1; i < 8; i++) {
    const [a, b] = hp(i / 8);
    A.push([a, b + (N1(i + seed) - 0.5) * h * 0.1]);
  }
  side(1, 1, true, 0.9);
  for (let i = n - 1; i > 0; i--) {
    const [a, b] = low(i / n);
    A.push([a, b + (R() - 0.5) * h * 0.09]);
  }
  onLayer(
    o,
    (c) => {
      c.save();
      c.filter = `blur(${h * 0.09 * px}px)`;
      c.fillStyle = 'rgba(26,44,98,.45)';
      poly(
        c,
        A.map(([a, b]) => [a + w * 0.05, b + h * 0.07]),
      );
      c.fill();
      c.restore();
      const g = c.createLinearGradient(x - w * 0.5, y - h * 0.4, x + w * 0.45, y + h * 0.5);
      g.addColorStop(0, '#f6f9fd');
      g.addColorStop(0.4, '#ccd7ea');
      g.addColorStop(0.78, '#94a7cf');
      g.addColorStop(1, '#6f83b4');
      c.fillStyle = g;
      poly(c, A);
      c.fill();
      c.save();
      poly(c, A);
      c.clip();
      c.filter = `blur(${h * 0.03 * px}px)`;
      for (let i = 0; i < 16; i++) {
        const u = R(),
          [X, Y] = low(u),
          e = w * (0.02 + R() * 0.04);
        c.fillStyle = R() < 0.6 - u * 0.5 ? 'rgba(255,255,255,.2)' : 'rgba(70,92,150,.13)';
        c.beginPath();
        c.moveTo(ap[0], ap[1]);
        c.quadraticCurveTo(lerp(ap[0], X, 0.4) - e, lerp(ap[1], Y, 0.6), X - e, Y);
        c.lineTo(X + e, Y);
        c.quadraticCurveTo(lerp(ap[0], X, 0.4) + e * 0.6, lerp(ap[1], Y, 0.6), ap[0], ap[1]);
        c.fill();
      }
      c.filter = 'none';
      // rubble: small near the head, growing downhill
      const G = [];
      for (let i = 0; i < 150; i++) {
        const t = 0.16 + 0.86 * Math.pow(R(), 0.75),
          u = R(),
          [X, Y] = low(u);
        G.push([lerp(hp(u)[0], X, Math.pow(t, 0.9)), lerp(ap[1], Y, t), h * (0.018 + 0.075 * t * t * R())]);
      }
      G.sort((a, b) => a[1] - b[1]);
      for (const [X, Y, r] of G) block(c, X, Y, r, R, R() < 0.25 ? 0.25 : 0);
      c.restore();
    },
    (c) => {
      const m = low(0.5),
        M = [(P0[0] + P1[0]) / 2, (P0[1] + P1[1]) / 2],
        cl = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]),
        nx = (P1[1] - P0[1]) / cl,
        ny = (P0[0] - P1[0]) / cl,
        d = Math.max(h * 0.4, (ap[0] - M[0]) * nx + (ap[1] - M[1]) * ny),
        g = c.createLinearGradient(M[0] - nx * d * 0.3, M[1] - ny * d * 0.3, M[0] + nx * d * 0.95, M[1] + ny * d * 0.95);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.55, 'rgba(0,0,0,.6)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.fillRect(m[0] - w * 3, m[1] - w * 3, w * 6, w * 6);
    },
  ); // fades up the wall, measured from its foot
  const K = [];
  for (let i = 0; i < 18; i++) {
    const u = R(),
      [X, Y] = low(u);
    K.push([X + (R() - 0.6) * w * 0.14, Y + (R() - 0.35) * h * 0.34, h * (0.03 + R() * R() * 0.15)]);
  }
  K.sort((a, b) => a[1] - b[1]);
  for (const [X, Y, r] of K) block(o, X, Y, r, R);
  if (h > 40) {
    const T = rnd(seed + 5);
    for (let i = 0; i < 4; i++) {
      const [X, Y] = low(0.2 + i * 0.18 + T() * 0.08),
        t = 0.3 + T() * 0.25;
      footGrass(o, lerp(hp(0.2 + i * 0.2)[0], X, t), lerp(ap[1], Y, t), w * (0.03 + T() * 0.04), h * 0.1, 12, T, [
        '#a9d63e',
        '#5cae3c',
        '#2f8a4c',
      ]);
    }
  }
}

// ---- the reefs: tongues of dark, weedy rock running out from the coves' points, thick at the beach and breaking up seaward
const REEFS = [
  [560, 120, 9],
  [596, 210, 14],
  [662, 260, 20],
  [776, 190, 14],
  [868, 330, 26],
  [1010, 220, 16],
  [1130, 330, 24],
];
let ROCKS = null;
const rocks = () =>
  ROCKS ||
  (ROCKS = REEFS.flatMap(([y0, len, n], i) => {
    const R = rnd(i * 131 + 17),
      q0 = Q(y0),
      L = [];
    for (let k = 0; k < n; k++) {
      const t = Math.pow(R(), 1.25),
        y = y0 + ((R() - 0.5) * 46 * (1 - t * 0.55) + t * 14) * q0,
        q = Q(y),
        w = (52 + R() * 46) * (1.08 - t * 0.78) * q;
      L.push([shoreX(y) + (16 - t * len) * q, y, w, w * (0.13 + R() * 0.12), Math.floor(R() * 1e6)]);
    }
    return L;
  }).sort((a, b) => a[1] - b[1]));
const rockShape = ([x, y, w, h, sd]) => {
  const R = rnd(sd),
    T = [],
    n = 9;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    T.push([x + (t - 0.5) * w, y - h * Math.pow(Math.sin(Math.PI * clamp(0.04 + t * 0.92)), 0.55) * (0.6 + R() * 0.55)]);
  }
  return curve([...T, [x + w * 0.4, y + h * 0.28], [x, y + h * 0.38], [x - w * 0.42, y + h * 0.26], T[0]], 3);
};
export function reefMask(c) {
  c.fillStyle = '#fff';
  for (const r of rocks()) {
    poly(c, rockShape(r));
    c.fill();
  }
}
function weedRock(c, r, wet = 1) {
  const [x, y, w, h, sd] = r,
    R = rnd(sd + 3),
    S = rockShape(r),
    q = Q(y);
  if (wet) {
    c.strokeStyle = 'rgba(224,243,252,.7)';
    c.lineWidth = 1.8 * q;
    c.beginPath();
    c.ellipse(x + w * 0.02, y + h * 0.2, w * 0.56, h * 0.34, 0, 0.1, 3.3);
    c.stroke();
    c.strokeStyle = 'rgba(224,243,252,.3)';
    c.lineWidth = 1.2 * q;
    c.beginPath();
    c.ellipse(x - w * 0.04, y + h * 0.3, w * 0.68, h * 0.5, 0, 0.5, 2.8);
    c.stroke();
  }
  c.fillStyle = vg(c, [
    [y - h, '#5b8290'],
    [y - h * 0.35, '#2f5268'],
    [y + h * 0.4, '#13294a'],
  ]);
  poly(c, S);
  c.fill();
  c.save();
  poly(c, S);
  c.clip();
  for (let i = 0; i < 12; i++) {
    const X = x + (R() - 0.5) * w,
      Y = y - h * (0.95 - R() * 0.9),
      e = w * (0.05 + R() * 0.09);
    c.fillStyle = R() < 0.6 ? rgba('#3f9a62', 0.35 + R() * 0.35) : 'rgba(10,26,54,.4)';
    c.beginPath();
    c.ellipse(X, Y, e, h * (0.08 + R() * 0.1), 0.1, 0, 7);
    c.fill();
  }
  c.strokeStyle = 'rgba(186,224,232,.75)';
  c.lineWidth = 1.8 * q;
  c.beginPath();
  S.slice(3, 20).forEach(([a, b], i) => (i ? c.lineTo(a, b + 0.5 * q) : c.moveTo(a, b + 0.5 * q)));
  c.stroke();
  c.restore();
}
function reefs(c) {
  const px = c.getTransform().a;
  for (const [x, y, w, h] of rocks()) {
    c.save();
    c.filter = `blur(${h * 0.5 * px}px)`;
    c.fillStyle = 'rgba(8,40,80,.5)';
    c.beginPath();
    c.ellipse(x, y + h * 0.3, w * 0.62, h * 0.7, 0, 0, 7);
    c.fill();
    c.restore();
  }
  for (const r of rocks()) weedRock(c, r);
}
// where a reef meets the beach: its last rocks lie whole on the sand, a thin green film between them, a few strands farther up
function ashore(c) {
  const px = c.getTransform().a;
  REEFS.forEach(([y0], i) => {
    if (y0 < 580) return;
    const R = rnd(i * 57 + 5),
      q0 = Q(y0),
      film = [];
    c.filter = `blur(${1.6 * q0 * px}px)`;
    for (let k = 0; k < 26; k++) {
      const t = R() * R(),
        y = y0 + ((R() - 0.5) * 44 * (1 - t * 0.6) + 6) * q0,
        q = Q(y);
      film.push([shoreX(y) + (t * 58 - 6) * q, y, (5 + R() * 13) * (1 - t * 0.6) * q, t]);
    }
    for (const [x, y, e, t] of film) {
      c.fillStyle = rgba(R() < 0.5 ? '#2f7a55' : '#25586a', 0.5 * (1 - t * 0.7));
      c.beginPath();
      c.ellipse(x, y, e, e * 0.26, 0.12, 0, 7);
      c.fill();
    }
    c.filter = 'none';
    c.lineCap = 'round';
    for (let k = 0; k < 16; k++) {
      const t = 0.15 + R() * 0.85,
        y = y0 + (R() - 0.4) * 46 * q0,
        q = Q(y),
        x = shoreX(y) + t * 62 * q,
        l = (5 + R() * 9) * q;
      c.strokeStyle = rgba(R() < 0.5 ? '#3f9a62' : '#1f5a58', 0.75 - t * 0.35);
      c.lineWidth = (0.8 + R()) * q;
      c.beginPath();
      c.moveTo(x - l, y);
      c.quadraticCurveTo(x - l * 0.2, y - l * 0.35 * R(), x + l * 0.3, y + l * 0.1);
      c.quadraticCurveTo(x + l * 0.7, y + l * 0.3, x + l, y - l * 0.05);
      c.stroke();
    }
    const L = rocks()
      .filter(([x, y, w]) => Math.abs(y - y0) < 50 * q0 && x + w * 0.5 > shoreX(y) - 2)
      .map((r) => [r, 0]);
    for (let k = 0; k < 6; k++) {
      const t = R(),
        y = y0 + (R() - 0.35) * 40 * q0,
        q = Q(y),
        w = (24 - t * 15) * (0.7 + R() * 0.6) * q;
      L.push([[shoreX(y) + (8 + t * 34) * q, y, w, w * (0.2 + R() * 0.12), Math.floor(R() * 1e6)], 0]);
    }
    L.sort((a, b) => a[0][1] - b[0][1]);
    for (const [r] of L) {
      const [x, y, w, h] = r;
      c.fillStyle = 'rgba(20,40,84,.35)';
      c.beginPath();
      c.ellipse(x + w * 0.05, y + h * 0.3, w * 0.52, h * 0.3, 0, 0, 7);
      c.fill();
      weedRock(c, r, 0);
    }
  });
}

// before the great cliff is drawn: milky shallows, reefs, the beach
export function beach(c) {
  const px = c.getTransform().a,
    line = (off, y0 = 514, y1 = 1216, st = 5) => {
      const A = [];
      for (let y = y0; y <= y1; y += st) A.push([shoreX(y) + off * Q(y), y]);
      return A;
    },
    band = (a, b) => [...line(a), ...line(b).reverse()];
  // chalk in the water: pale near the edge, turquoise farther out
  c.filter = `blur(${26 * px}px)`;
  for (const [a, b, col] of [
    [-250, 40, 'rgba(38,150,178,.42)'],
    [-120, 40, 'rgba(92,196,208,.42)'],
    [-46, 30, 'rgba(190,226,232,.42)'],
  ]) {
    c.fillStyle = col;
    poly(c, band(a, b));
    c.fill();
  }
  c.filter = 'none';
  reefs(c);
  const R0 = (y) => Math.max(shoreX(y) + 30 * Q(y), footX(y) + 40 * Q(y) + 14 * smooth(514, 560, y)),
    land = [...line(0)];
  for (let y = 1216; y >= 514; y -= 6) land.push([R0(y), y + 4 * smooth(514, 560, y)]);
  const o = c;
  o.save();
  poly(o, land);
  o.fillStyle = vg(o, [
    [508, '#a9bfe0'],
    [640, '#b9c6de'],
    [900, '#aebbd6'],
    [1216, '#8293ba'],
  ]);
  o.fill();
  o.clip();
  // dry above, damp in the middle, wet and shining at the edge
  o.filter = `blur(${5 * px}px)`;
  for (const [b, col] of [
    [74, 'rgba(96,116,164,.38)'],
    [44, 'rgba(66,92,146,.5)'],
    [20, 'rgba(38,78,132,.6)'],
  ]) {
    o.fillStyle = col;
    poly(o, band(-20, b));
    o.fill();
  }
  o.filter = 'none';
  // tide lines, each a little different from the waterline
  const R = rnd(31);
  for (const [off, w, col] of [
    [13, 1.6, 'rgba(216,238,250,.6)'],
    [31, 1.2, 'rgba(226,238,250,.32)'],
    [52, 3.6, 'rgba(36,62,96,.42)'],
    [55, 1.2, 'rgba(62,120,110,.5)'],
    [80, 1.6, 'rgba(255,255,255,.4)'],
    [104, 2, 'rgba(82,102,152,.3)'],
  ]) {
    const A = line(0).map(([x, y]) => {
      const q = Q(y),
        u = Math.log(q + 0.1);
      return [x + q * (off + 6 * Math.sin(u * 31 + off) + 3 * Math.sin(u * 73 + off * 2)), y];
    });
    o.strokeStyle = col;
    for (let i = 1; i < A.length; i++) {
      if (N1(i * 0.23 + off) < 0.24) continue;
      o.lineWidth = Math.max(0.35, w * Q(A[i][1]));
      o.beginPath();
      o.moveTo(...A[i - 1]);
      o.lineTo(...A[i]);
      o.stroke();
    }
  }
  // shingle: small stones lying in drifts along the tide lines
  for (let i = 0; i < 3600; i++) {
    const y = 540 + Math.pow(R(), 0.75) * 676,
      q = Q(y),
      off = 10 + R() * 190,
      a = R(),
      b = R(),
      d = N2(off * 0.045, Math.log(q + 0.1) * 5);
    if (a > 0.12 + smooth(0.42, 0.72, d)) continue;
    const x = shoreX(y) + off * q,
      r = (0.9 + b * b * 2.6) * q;
    o.fillStyle = b < 0.45 ? 'rgba(248,251,255,.75)' : a < 0.3 ? 'rgba(70,90,144,.55)' : 'rgba(132,150,192,.7)';
    o.beginPath();
    o.ellipse(x, y, r * 1.5, r * 0.8, 0, 0, 7);
    o.fill();
  }
  // the wall's own shadow on the beach
  o.filter = `blur(${10 * px}px)`;
  o.fillStyle = 'rgba(40,60,116,.5)';
  const A = [],
    B = [];
  for (let y = 508; y <= 1216; y += 10) {
    const q = Q(y);
    A.push([footX(y) - 24 * q, y]);
    B.unshift([footX(y) + 140, y]);
  }
  poly(o, [...A, ...B]);
  o.fill();
  o.filter = 'none';
  o.restore();
  ashore(c);
}
// after it: the damp, weedy foot of the wall, fallen chalk along all of it, and the fans between the buttresses
export function cliffFoot(c) {
  const px = c.getTransform().a,
    R = rnd(808);
  const L = [];
  let y = 512;
  while (y < 1210) {
    const q = Q(y);
    for (let i = 0; i < 3; i++) {
      const v = R(),
        r = (1.3 + Math.pow(R(), 4) * 13) * q;
      L.push([y + (v - 0.4) * 16 * q, () => block(c, footX(y0) + (10 - v * 46) * q0, y1, r, R2), 0]);
      const y0 = y,
        q0 = q,
        y1 = y + (v - 0.4) * 16 * q,
        R2 = rnd(Math.floor(R() * 1e6));
    }
    y += 0.8 + 6.5 * q;
  }
  // fans at uneven places; [y on the foot line, width, height, shift]
  [
    [536, 260, 56, 0],
    [566, 150, 30, 0],
    [598, 330, 84, 0],
    [614, 170, 40, 0],
    [655, 260, 58, 0],
    [738, 300, 104, 0],
    [806, 230, 84, 0],
    [850, 150, 44, 0],
    [962, 330, 104, 0],
    [1040, 190, 56, 0],
    [1150, 300, 90, 0],
  ].forEach(([y, w, h, dx], i) => {
    const q = Q(y);
    L.push([y + h * q * 0.2, () => fan(c, footX(y) + dx * q, y, w * q, h * q, 71 + i * 13)]);
  });
  L.sort((a, b) => a[0] - b[0]);
  for (const [, f] of L) f();
  // a few great blocks the tide has carried down the beach
  const K = rnd(99),
    G = [];
  for (let i = 0; i < 24; i++) {
    const y = 610 + K() * 590,
      q = Q(y);
    G.push([shoreX(y) + (14 + K() * 90) * q, y, (4 + K() * K() * 13) * q, K()]);
  }
  G.sort((a, b) => a[1] - b[1]);
  for (const [x, y, r, d] of G) block(c, x, y, r, K, d < 0.4 ? 0.45 : 0.1);
}
