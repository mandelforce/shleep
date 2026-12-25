// The moonlit clearing between the bluebell wood and the stream: what stands in it. glade(x) = how much of the clearing a
// place has (0 in the wood .. 1 in the open), used by the ground, the leaves and the plants.
import { rnd, lerp, smooth, mix, rgba, vg, hg, poly, N1, N2, curve, fern } from './wilds.js';
import { footGrass, bushy } from './props.js';
import { clamp } from './util.js';
const TAU = 6.2832;
export const GLADE = { x0: 5180, x1: 6520, mid: 5850 };
export const glade = (x) => smooth(5160, 5620, x) * (1 - smooth(6120, 6560, x));
export const RING = { x: 5900, y: 806, rx: 176, ry: 32 }; // the fairy ring
export const LOG = { x: 6330, y: 846 }; // the fallen trunk
const inRing = (x, y, k = 1) => Math.hypot((x - RING.x) / (RING.rx * k), (y - RING.y) / (RING.ry * k)) < 1;

// the clearing's far side: four rows of pines before the mountain, palest farthest away, tallest toward the edges, so that the
// middle stays open for the mountain; painted on the wood's own layer. Each tree: tiers of drooping boughs, lit from the left
export function spruces(c, floor, top) {
  const R = rnd(909);
  for (const [n, h0, h1, lit, body, deep, open] of [
    [22, 160, 60, '#6fb0cc', '#3f86a8', '#33779c', 0.55],
    [21, 190, 80, '#559fb0', '#2b728c', '#1d5f7c', 0.5],
    [15, 240, 110, '#438f8c', '#185a68', '#0e465c', 0.36],
    [10, 300, 150, '#4a9a80', '#155a62', '#0c4456', 0.16],
  ]) {
    const L = [];
    for (let i = 0; i < n; i++) {
      const x = 5200 + ((i + 0.1 + R() * 0.8) / n) * 1330,
        side = clamp(Math.abs(x - GLADE.mid) / 620),
        a = R(),
        sd = Math.floor(R() * 1e6);
      L.push([x, (h0 + a * h1) * lerp(open + 0.22, 1.12, Math.pow(side, 1.25)), sd, side]);
    }
    for (const [x, h, sd, side] of L.sort((a, b) => b[1] - a[1])) {
      if (open < 0.2 && side < 0.52) continue;
      const S = rnd(sd),
        y = floor(x) + 24,
        H = h + 24,
        m = 8 + Math.round(H / 24),
        ln = (S() - 0.5) * 7;
      c.fillStyle = deep;
      c.fillRect(x - H * 0.014, y - H * 0.3, H * 0.028, H * 0.3);
      for (let i = m; i >= 1; i--) {
        const t = i / m,
          w = H * 0.215 * Math.pow(t, 1.05) * (0.84 + S() * 0.32),
          v = y - H + H * 0.94 * t,
          u = y - H + H * 0.94 * Math.max(0, t - 2 / m),
          X = x + ln * (1 - t),
          dr = H * 0.028,
          A = [[X, u]],
          K = 5 + Math.round(t * 5);
        for (let k = 0; k <= K; k++) {
          const q = 1 - (2 * k) / K;
          A.push([X + q * w, v - Math.abs(q) * dr * 0.4 + dr * (1 - q * q) + (k % 2 ? dr * 0.55 : 0)]);
          if (k < K) A.push([X + (q - 1 / K) * w, v - dr * 0.35 + dr * 0.6 * (1 - q * q)]);
        }
        const g = c.createLinearGradient(X - w, 0, X + w, 0);
        g.addColorStop(0, mix(lit, body, 0.25 + 0.3 * t));
        g.addColorStop(0.42, body);
        g.addColorStop(1, deep);
        c.fillStyle = g;
        poly(c, A);
        c.fill();
      }
    }
    // mist between the rows
    c.save();
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = vg(c, [
      [430, 'rgba(150,214,226,0)'],
      [620, 'rgba(120,190,212,.42)'],
    ]);
    c.globalAlpha = 0.75;
    c.fillRect(5160, 430, 1400, 220);
    c.restore();
  }
}
// moonlight lying in the grass, with the ring's darker, lusher turf in it
export function gladeFloor(c, px) {
  c.save();
  const spot = (x, y, rx, ry, col, a) => {
    c.save();
    c.translate(x, y);
    c.scale(1, ry / rx);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, rgba(col, a));
    g.addColorStop(0.55, rgba(col, a * 0.5));
    g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g;
    c.fillRect(-rx, -rx, rx * 2, rx * 2);
    c.restore();
  };
  spot(5850, 745, 620, 120, '#d8f27a', 0.55);
  spot(5900, 800, 330, 64, '#f2ffc0', 0.42);
  spot(5500, 690, 260, 32, '#e6ff9a', 0.35);
  spot(6250, 700, 240, 30, '#e6ff9a', 0.3);
  spot(5650, 980, 420, 60, '#063f4a', 0.4);
  spot(6300, 1010, 460, 70, '#063f4a', 0.4);
  c.filter = `blur(${5 * px}px)`;
  c.strokeStyle = 'rgba(22,112,60,.6)';
  c.lineWidth = 17;
  c.beginPath();
  c.ellipse(RING.x, RING.y, RING.rx, RING.ry, 0, 0, TAU);
  c.stroke();
  c.restore();
}
function toadstool(c, x, y, s, R, kind) {
  // kind 0 red with dots, 1 honey, 2 pale blue
  const [a, b, d] = [
      ['#ff9f80', '#e4574b', '#8c2a4a'],
      ['#ffe3a6', '#eaa04e', '#9c5642'],
      ['#f0fbff', '#a9cfee', '#4f77b4'],
    ][kind],
    ln = (R() - 0.5) * s * 0.4,
    X = x + ln,
    Y = y - s * 1.25;
  c.fillStyle = 'rgba(4,50,50,.38)';
  c.beginPath();
  c.ellipse(x + s * 0.4, y + s * 0.05, s * 1.1, s * 0.2, 0, 0, TAU);
  c.fill();
  c.fillStyle = hg(c, x - s * 0.3, x + s * 0.3, [
    [0, '#fff8e8'],
    [0.6, '#e2d2be'],
    [1, '#9d8a9c'],
  ]);
  c.beginPath();
  c.moveTo(X - s * 0.2, Y);
  c.quadraticCurveTo(X - s * 0.16, y - s * 0.4, x - s * 0.32, y);
  c.quadraticCurveTo(x, y + s * 0.12, x + s * 0.32, y);
  c.quadraticCurveTo(X + s * 0.18, y - s * 0.4, X + s * 0.2, Y);
  c.fill();
  c.fillStyle = mix(d, '#3a2140', 0.4);
  c.beginPath();
  c.ellipse(X, Y + s * 0.02, s * 0.94, s * 0.24, 0, 0, TAU);
  c.fill();
  const g = c.createRadialGradient(X - s * 0.4, Y - s * 0.75, 0, X, Y - s * 0.2, s * 1.25);
  g.addColorStop(0, a);
  g.addColorStop(0.45, b);
  g.addColorStop(1, d);
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(X - s, Y + s * 0.04);
  c.bezierCurveTo(X - s * 0.95, Y - s * 1.12, X + s * 0.95, Y - s * 1.12, X + s, Y + s * 0.04);
  c.quadraticCurveTo(X, Y + s * 0.2, X - s, Y + s * 0.04);
  c.fill();
  if (kind === 0) {
    c.fillStyle = '#fff6e6';
    for (const [u, v, r] of [
      [-0.45, -0.3, 0.12],
      [0.02, -0.6, 0.15],
      [0.44, -0.26, 0.1],
      [-0.06, -0.16, 0.08],
      [-0.76, -0.06, 0.06],
    ]) {
      c.beginPath();
      c.ellipse(X + u * s, Y + v * s, r * s, r * s * 0.78, 0, 0, TAU);
      c.fill();
    }
  }
}
function foxglove(c, x, y, h, R, dir) {
  const [lit, mid, deep] = R() < 0.72 ? ['#ffd0ec', '#dd84cb', '#8e4aa6'] : ['#fffaf0', '#e2ddf2', '#9a97c8'],
    X = (t) => x + dir * h * 0.16 * t * t,
    Y = (t) => y - h * t;
  for (let i = 0; i < 6; i++) {
    const a = (i / 5 - 0.5) * 2.7,
      l = h * (0.2 + R() * 0.08),
      ex = x + Math.sin(a) * l * 1.25,
      ey = y - Math.cos(a) * l * 0.62;
    c.fillStyle = mix('#5fb246', '#17654a', Math.abs(a) / 1.6);
    c.beginPath();
    c.moveTo(x, y + 1);
    c.quadraticCurveTo((x + ex) / 2 - l * 0.1, (y + ey) / 2 - l * 0.3, ex, ey);
    c.quadraticCurveTo((x + ex) / 2 + l * 0.06, (y + ey) / 2 + l * 0.12, x, y + 1);
    c.fill();
  }
  c.strokeStyle = '#4f9f4a';
  c.lineWidth = Math.max(1, h * 0.022);
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x, y - h * 0.6, X(1), Y(1));
  c.stroke();
  for (let i = 15; i >= 0; i--) {
    const t = 0.36 + (i / 15) * 0.6,
      s = h * 0.075 * (1.12 - (t - 0.36) * 1.15),
      sd = (i % 3) - 1,
      u = X(t) + sd * s * 0.75,
      v = Y(t);
    if (t > 0.88) {
      c.fillStyle = '#9ccb74';
      c.beginPath();
      c.ellipse(u, v, s * 0.45, s * 0.5, 0, 0, TAU);
      c.fill();
      continue;
    }
    c.save();
    c.translate(u, v);
    c.rotate(-sd * 0.62);
    const g = c.createLinearGradient(-s, 0, s, 0);
    g.addColorStop(0, lit);
    g.addColorStop(0.55, mid);
    g.addColorStop(1, deep);
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(-s * 0.26, -s * 0.1);
    c.bezierCurveTo(-s * 0.72, s * 0.5, -s * 0.5, s * 1.1, -s * 0.78, s * 1.6);
    c.quadraticCurveTo(0, s * 2.05, s * 0.78, s * 1.6);
    c.bezierCurveTo(s * 0.5, s * 1.1, s * 0.72, s * 0.5, s * 0.26, -s * 0.1);
    c.closePath();
    c.fill();
    c.fillStyle = rgba(deep, 0.75);
    c.beginPath();
    c.ellipse(0, s * 1.62, s * 0.52, s * 0.2, 0, 0, TAU);
    c.fill();
    c.restore();
  }
}
// a fallen trunk, hollow at the near end, moss along its back, shelf mushrooms and ferns
function log(c, x, y, R, px) {
  const top = curve(
      [
        [x - 206, y - 62],
        [x - 120, y - 74],
        [x - 20, y - 82],
        [x + 90, y - 94],
        [x + 196, y - 98],
      ],
      10,
    ),
    low = curve(
      [
        [x + 206, y - 8],
        [x + 90, y + 2],
        [x - 20, y + 12],
        [x - 120, y + 16],
        [x - 206, y + 14],
      ],
      10,
    ),
    all = [...top, ...low];
  c.save();
  c.filter = `blur(${8 * px}px)`;
  c.fillStyle = 'rgba(2,34,48,.6)';
  c.beginPath();
  c.ellipse(x + 14, y + 10, 236, 22, -0.05, 0, TAU);
  c.fill();
  c.restore();
  // a broken branch on its back
  c.fillStyle = hg(c, x + 44, x + 90, [
    [0, '#b98862'],
    [1, '#4a2c42'],
  ]);
  poly(
    c,
    curve(
      [
        [x + 40, y - 78],
        [x + 50, y - 108],
        [x + 74, y - 138],
      ],
      6,
    ).concat(
      [
        [x + 79, y - 132],
        [x + 84, y - 141],
        [x + 86, y - 128],
      ],
      curve(
        [
          [x + 70, y - 104],
          [x + 68, y - 80],
        ],
        4,
      ),
    ),
  );
  c.fill();
  // the torn-up roots at the far end, earth still in them
  {
    const X = x + 208,
      Y = y - 50,
      S = rnd(77);
    for (let i = 0; i < 17; i++) {
      const a = (i / 17) * TAU + S() * 0.3,
        l = 54 + S() * 44,
        bx = X + Math.cos(a) * l * 0.62,
        by = Math.min(y + 14, Y + Math.sin(a) * l),
        w = 7 + S() * 6,
        nx = -Math.sin(a) * w,
        ny = Math.cos(a) * w;
      c.fillStyle = mix('#a06a4c', '#33203e', clamp(0.45 + Math.sin(a) * 0.35 + (S() - 0.5) * 0.3));
      c.beginPath();
      c.moveTo(X + nx, Y + ny);
      c.quadraticCurveTo(X + (bx - X) * 0.6 + nx * 1.6, Y + (by - Y) * 0.6 + ny * 0.6, bx, by);
      c.quadraticCurveTo(X + (bx - X) * 0.55 - nx, Y + (by - Y) * 0.55 - ny, X - nx, Y - ny);
      c.fill();
    }
    const g = c.createRadialGradient(X - 8, Y - 14, 4, X, Y, 60);
    g.addColorStop(0, '#80563f');
    g.addColorStop(0.6, '#543448');
    g.addColorStop(1, '#33203e');
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(X, Y, 34, 56, 0, 0, TAU);
    c.fill();
  }
  c.fillStyle = vg(c, [
    [y - 98, '#a5714f'],
    [y - 44, '#70483f'],
    [y + 14, '#33223f'],
  ]);
  poly(c, all);
  c.fill();
  c.save();
  poly(c, all);
  c.clip();
  for (let i = 0; i < 74; i++) {
    const v = R(),
      a = x - 214 + R() * 380,
      l = 40 + R() * 120,
      yy = (u) => lerp(y - 62 - (u - x + 206) * 0.09, y + 14 - (u - x + 206) * 0.05, v);
    c.strokeStyle = R() < 0.4 ? `rgba(226,166,112,${0.16 + 0.3 * (1 - v)})` : 'rgba(38,20,44,.36)';
    c.lineWidth = 1 + R() * 2.4;
    c.beginPath();
    c.moveTo(a, yy(a));
    c.quadraticCurveTo(a + l / 2, yy(a + l / 2) + (R() - 0.5) * 7, a + l, yy(a + l));
    c.stroke();
  }
  const m = [
    [x + 220, y - 150],
    [x - 220, y - 150],
  ];
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    m.push([x - 220 + u * 440, y - 44 - u * 24 + 30 * (N1(i * 0.7 + 5) - 0.5) + (i % 3 ? 0 : 12 * R())]);
  }
  c.fillStyle = vg(c, [
    [y - 98, '#b9df46'],
    [y - 66, '#5fae3c'],
    [y - 30, '#1f6d4a'],
  ]);
  poly(c, m);
  c.fill();
  for (let i = 0; i < 420; i++) {
    const u = R(),
      v = R() * R(),
      X = x - 206 + u * 404,
      Y = y - 64 - u * 32 + v * 46;
    c.fillStyle = R() < 0.6 - v * 0.6 ? 'rgba(226,250,120,.36)' : 'rgba(10,82,56,.32)';
    c.beginPath();
    c.ellipse(X, Y, 2.6, 1.5, 0, 0, TAU);
    c.fill();
  }
  c.restore();
  // the sawn-looking broken end: rings and a hollow
  c.fillStyle = '#d9a672';
  c.beginPath();
  c.ellipse(x - 206, y - 24, 21, 39, 0.05, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(126,72,58,.6)';
  c.lineWidth = 1.6;
  for (const k of [0.86, 0.7]) {
    c.beginPath();
    c.ellipse(x - 206, y - 24, 21 * k, 39 * k, 0.05, 0, TAU);
    c.stroke();
  }
  c.fillStyle = '#25163a';
  c.beginPath();
  c.ellipse(x - 204, y - 21, 11, 23, 0.05, 0, TAU);
  c.fill();
  for (const [u, v, s] of [
    [-0.3, 0.42, 19],
    [-0.22, 0.6, 14],
    [0.42, 0.44, 17],
    [0.5, 0.62, 12],
  ]) {
    const X = x + u * 206,
      Y = y - 70 + v * 70;
    c.fillStyle = '#54304e';
    c.beginPath();
    c.ellipse(X, Y + s * 0.2, s, s * 0.26, 0, 0, TAU);
    c.fill();
    c.fillStyle = hg(c, X - s, X + s, [
      [0, '#ffe8c0'],
      [0.6, '#eda468'],
      [1, '#a4584e'],
    ]);
    c.beginPath();
    c.moveTo(X - s, Y + s * 0.14);
    c.bezierCurveTo(X - s * 0.9, Y - s * 0.6, X + s * 0.9, Y - s * 0.6, X + s, Y + s * 0.14);
    c.quadraticCurveTo(X, Y + s * 0.4, X - s, Y + s * 0.14);
    c.fill();
  }
  footGrass(c, x, y + 14, 430, 20, 70, R, ['#8fcf3c', '#3f9a44', '#1b6c4a']);
}
// the far edge of the clearing: ferns, low bushes and tall grass, so that the ground goes over into the trees
function hem(c, seen, floor, items) {
  const R = rnd(808);
  for (let i = 0; i < 74; i++) {
    const x = 5210 + i * 17.6 + R() * 12,
      a = R(),
      b = R(),
      y = floor(x) + 5 + b * 9,
      sd = i * 13 + 7;
    if (!seen(x, 60)) continue;
    items.push([
      y,
      a < 0.3
        ? () => bushy(c, x, y, 11 + b * 13, 0.42, sd, sd % 4)
        : a < 0.55
          ? () => fern(c, x, y + 2, 22 + b * 20, rnd(sd), 0.35)
          : () => footGrass(c, x, y + 1, 40, 12 + b * 9, 12, rnd(sd), ['#8fcb5c', '#3f9a58', '#1c6c56']),
    ]);
  }
}
// everything that stands in the clearing: [foot y, draw], sorted in with the wood's own things
export function gladeItems(c, seen, floor, px) {
  const items = [];
  hem(c, seen, floor, items);
  const add = (x, y, r, f) => {
    if (seen(x, r)) items.push([y, f]);
  };
  {
    const R = rnd(4242);
    for (let i = 0; i < 27; i++) {
      const a = (i / 27) * TAU + (R() - 0.5) * 0.12,
        x = RING.x + Math.cos(a) * RING.rx * (0.97 + R() * 0.06),
        y = RING.y + Math.sin(a) * RING.ry * (0.97 + R() * 0.06),
        s = (9 + R() * 7) * (0.8 + (y - 770) / 160),
        k = R() < 0.62 ? 0 : R() < 0.6 ? 1 : 2,
        sd = i + 1;
      add(x, y, 60, () => toadstool(c, x, y, s, rnd(sd), k));
    }
  }
  add(LOG.x, LOG.y, 330, () => log(c, LOG.x, LOG.y, rnd(31), px));
  for (const [x, y, w] of [
    [6052, 716, 52],
    [5978, 712, 44],
    [6020, 722, 60],
  ])
    add(x, y, 60, () => footGrass(c, x, y, w, 9, 14, rnd(x), ['#b4e04a', '#6fbf3e', '#3a9444'])); // where the deer stands (deer.js)
  {
    const R = rnd(515);
    for (const [gx, gy, n, sp, h0] of [
      [5420, 716, 7, 60, 78],
      [5300, 800, 8, 76, 118],
      [6480, 748, 6, 56, 88],
      [6180, 688, 5, 46, 52],
      [5610, 684, 5, 50, 48],
      [6560, 860, 6, 70, 132],
      [5170, 716, 5, 50, 76],
    ])
      for (let i = 0; i < n; i++) {
        const x = gx + (R() - 0.5) * sp * 2,
          y = gy + (R() - 0.5) * sp * 0.4,
          h = h0 * (0.72 + R() * 0.5),
          sd = Math.floor(R() * 1e6),
          d = R() < 0.5 ? -1 : 1;
        add(x, y, 90, () => foxglove(c, x, y, h, rnd(sd), d));
      }
  }
  // starry white and yellow flowers, thickest in the light, none inside the ring
  {
    const R = rnd(616),
      L = [];
    for (let i = 0; i < 1500; i++) {
      const y = 632 + Math.pow(R(), 0.85) * 560,
        x = 5120 + R() * 1480,
        a = R(),
        b = R(),
        e = R();
      if (
        !seen(x, 40) ||
        y < floor(x) + 12 ||
        a > glade(x) * smooth(0.4, 0.72, N2(x * 0.007 + 5, y * 0.016)) * 0.9 + 0.04 * glade(x) ||
        inRing(x, y, 1.12) ||
        (Math.abs(x - LOG.x) < 240 && Math.abs(y - LOG.y + 20) < 44)
      )
        continue;
      L.push([x, y, b, e]);
    }
    for (const [x, y, b, e] of L)
      items.push([
        y,
        () => {
          const p = clamp((y - 600) / 340, 0.08, 1.7),
            r = (1.9 + p * 6.4) * (0.8 + b * 0.45),
            h = r * (1.5 + e),
            X = x + (e - 0.5) * r,
            Y = y - h,
            yel = b > 0.8;
          c.strokeStyle = 'rgba(40,128,64,.85)';
          c.lineWidth = Math.max(0.7, r * 0.15);
          c.beginPath();
          c.moveTo(x, y);
          c.quadraticCurveTo(x, y - h * 0.5, X, Y);
          c.stroke();
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * TAU + b * 4,
              dx = Math.cos(a),
              dy = Math.sin(a) * 0.7;
            c.fillStyle = yel ? mix('#fff2a4', '#e9b23c', clamp(0.4 + dy)) : mix('#ffffff', '#a9bfe6', clamp(0.35 + dy));
            c.beginPath();
            c.ellipse(X + dx * r * 0.52, Y + dy * r * 0.52, r * 0.52, r * 0.26, Math.atan2(dy, dx), 0, TAU);
            c.fill();
          }
          c.fillStyle = yel ? '#c9861e' : '#ffd75a';
          c.beginPath();
          c.ellipse(X, Y, r * 0.22, r * 0.17, 0, 0, TAU);
          c.fill();
        },
      ]);
  }
  return items;
}
