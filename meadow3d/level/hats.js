// The sleepy hat, the sign of the mountain: a pointed cap that leans over and ends in a twirl. The lamps by the way are made in its shape
// (caplamp.js); the shop in the hut sells it as everything one can think of (shop.js). Plain canvas, for baking and for the running level.
// Own units: the middle of the brim at 0,0, y down, 32 wide, about 50 high.
import { curve } from './wilds.js';
const TAU = Math.PI * 2;
// the four ribs from the brim to the knot below the curl, left to right (in the lamp's units: its brim is at y = -45)
export const KNOT = [-5, -84],
  RIBS = [
    [[-15.5, -45], [-18, -56], [-15.5, -70], KNOT],
    [[-7, -41.5], [-11, -54], [-10.5, -70], KNOT],
    [[10, -42], [4.5, -55], [-1, -68], KNOT],
    [[16, -46], [8.5, -56], [1.5, -67], KNOT],
  ].map((P) => curve(P, 9));
// a twirl: from where the line arrives (a0 as seen from its middle), winding inward
export const twirl = (x, y, r, a0, turns, dir = 1) =>
  Array.from({ length: 27 }, (_, i) => {
    const t = i / 26,
      a = a0 + dir * t * turns * TAU,
      q = r * (1 - 0.72 * Math.pow(t, 0.85));
    return [x + Math.cos(a) * q, y + Math.sin(a) * q];
  });
const trace = (c, P) => P.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
// the whole cap in one line: up the left side, over into the twirl, back along its inner side and down the right side
const BRIM = Array.from({ length: 13 }, (_, i) => [Math.cos((Math.PI * i) / 12) * 15.8, -45 + Math.sin((Math.PI * i) / 12) * 4.4]);
const CURL = Array.from({ length: 81 }, (_, i) => {
    const t = i / 80,
      a = -2.05 + t * 1.36 * TAU,
      r = 8.6 * (1 - 0.72 * Math.pow(t, 0.85)),
      w = 4.1 - 3.1 * Math.pow(t, 0.8);
    return [8.5 + Math.cos(a) * r, -83.5 + Math.sin(a) * r, Math.cos(a) * w, Math.sin(a) * w];
  }),
  LEFT = curve(
    [
      [-15.5, -45],
      [-18, -56],
      [-16.4, -68],
      [-11.2, -80],
      [-5, -88.6],
      ...[2, 8].map((k) => [CURL[k][0] + CURL[k][2], CURL[k][1] + CURL[k][3]]),
    ],
    9,
  ),
  RIGHT = curve(
    [CURL[0].slice(0, 2).map((v, k) => v - CURL[0][k + 2]), [3.2, -81.5], [3, -73.5], [5.4, -64.5], [9.6, -55.5], [16, -46]],
    9,
  );
// the two seams run up into the neck of the twirl
const SEAMS = [
  curve(
    [
      [-7, -41.5],
      [-10.6, -54],
      [-10.6, -67],
      [-6.6, -78],
      [0.4, -88.6],
    ],
    9,
  ),
  curve(
    [
      [10, -42],
      [3.6, -55],
      [-0.6, -67],
      [-0.4, -78],
      [3, -87.6],
    ],
    9,
  ),
];
const CUFF = Array.from({ length: 31 }, (_, i) => {
  const a = Math.PI * (1 - i / 30);
  return [Math.cos(a) * 15.6, -45 + Math.sin(a) * 4.4];
});
// Two shapes of it. FLAT: as it hangs on a peg. WORN: on a head and tipped back. It leans away from us, so it looks shorter and
// narrower toward its end; the brim rises over the forehead and comes down at the temples
const back = ([x, y, a = 0, b = 0]) => {
  const h = -45 - y, // above the brim
    up = Math.max(0, h),
    mid = -7 * Math.min(1, up / 20),
    w = Math.max(7, 16 - 0.2 * up),
    q = Math.max(0, 1 - ((x - mid) / w) ** 2),
    k = Math.min(1, up / 6),
    arch = (Math.sqrt(q) * (1 - k) + q * k) * Math.max(0, 1 - up / 28),
    long = h < 24 ? h * 0.68 : 16.3 + (h - 24) * 0.9; // the cloth over the head is seen shortened, the twirl stays round
  return [x * (1.05 - 0.002 * up), -45 - long - 9.8 * arch + 5.4 * Math.max(0, 1 - up / 28), a * 0.96, b * 0.9];
};
const form = (f) => {
  const m = (P) => P.map(f),
    F = { left: m(LEFT), right: m(RIGHT), curl: m(CURL), seams: SEAMS.map(m), cuff: m(CUFF) };
  F.cap = [
    ...F.left,
    ...F.curl.slice(8).map(([x, y, a, b]) => [x + a, y + b]),
    ...F.curl.map(([x, y, a, b]) => [x - a, y - b]).reverse(),
    ...F.right,
    ...m(BRIM),
  ];
  F.wave = m(
    Array.from({ length: 61 }, (_, i) => {
      const a = Math.PI * (1 - i / 60);
      return [Math.cos(a) * 15.2, -45 + 1.5 * Math.sin((i / 60) * TAU * 7) + Math.sin(a) * 4.4];
    }),
  );
  return F;
};
const FLAT = form((p) => p),
  WORN = form(back);
// a line that grows thinner toward its end
const taper = (c, P, w0, w1, col) => {
  c.strokeStyle = col;
  c.lineCap = 'round';
  for (let i = 1; i < P.length; i++) {
    c.lineWidth = w0 + ((w1 - w0) * i) / P.length;
    c.beginPath();
    c.moveTo(...P[i - 1]);
    c.lineTo(...P[i]);
    c.stroke();
  }
};
// colours: light, middle, shade, cuff, thread
export const CLOTHS = {
  ember: ['#ffb45e', '#e8713a', '#a5332c', '#fff0cf', '#5a2333'],
  night: ['#8fb6f6', '#4a72c4', '#25407f', '#eef4ff', '#16234f'],
  plum: ['#d3a6ee', '#8f5fbd', '#532f7e', '#fbe9ff', '#33194f'],
  moss: ['#a9dc86', '#4f9f63', '#22604f', '#f3ffe2', '#143d38'],
  rose: ['#ffc0cf', '#e27896', '#9a3e66', '#fff3ee', '#5a2040'],
  red: ['#ff7a66', '#dc3a34', '#8c1a2b', '#ffe3a8', '#4a0f22'], // only as a scarf: the cape of Super Sheep (tricks.js)
  snow: ['#ffffff', '#cfdcf4', '#8799c8', '#ffd98c', '#3c4a80'],
};
// a picture that holds the whole hat, and where the middle of that picture is as seen from the middle of the brim
export const HATBOX = { x: -26, y: -58, w: 56, h: 68, mx: 2, my: -24 };
// what can be printed on the cloth
export const PATTERNS = ['stars', 'stripes', 'dots', 'moons', 'checks'];
const SPOTS = [
  [-9, -52, 3.1],
  [2.5, -50.5, 2.7],
  [10.5, -52, 2.3],
  [-12.5, -62, 2.5],
  [-3.5, -61.5, 3.2],
  [4.5, -61, 2.3],
  [-8, -71.5, 2.9],
  [0.4, -71, 2.2],
  [-3, -80.5, 2.3],
  [4.6, -90, 1.9],
  [13, -90, 1.6],
];
function figure(c, pattern, col) {
  c.save();
  c.fillStyle = c.strokeStyle = col;
  c.globalAlpha = 0.92;
  if (pattern === 'stripes') {
    c.lineWidth = 3.6;
    for (let y = -40; y > -100; y -= 9.6) {
      c.beginPath();
      c.moveTo(-24, y - 1);
      c.quadraticCurveTo(0, y + 7, 26, y - 5);
      c.stroke();
    }
  } else if (pattern === 'checks') {
    c.globalAlpha = 0.42;
    c.lineWidth = 3.2;
    for (let k = -5; k < 7; k++) {
      c.beginPath();
      c.moveTo(-24, k * 8 - 66);
      c.lineTo(26, k * 8 - 48);
      c.moveTo(k * 8 - 14, -100);
      c.lineTo(k * 8 - 22, -40);
      c.stroke();
    }
  } else
    for (const [x, y, r] of SPOTS) {
      c.beginPath();
      if (pattern === 'dots') c.arc(x, y, r * 0.8, 0, 7);
      else if (pattern === 'stars')
        for (let i = 0; i < 10; i++) {
          const a = (i * Math.PI) / 5 - 1.4 + x,
            q = r * (i % 2 ? 0.52 : 1.15);
          c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
        }
      else {
        c.arc(x, y, r, 0.9, 5.0);
        c.quadraticCurveTo(x - r * 0.35, y + r * 0.1, x + Math.cos(0.9) * r, y + Math.sin(0.9) * r);
      }
      c.fill();
    }
  c.restore();
}
// a scarf of the same cloths: once round the neck, a knot, two ends with a fringe. The middle of the neck line at 0,0
export const SCARFBOX = { x: -40, y: -18, w: 80, h: 64, mx: 0, my: 14 };
export function scarf(c, name = 'ember') {
  const [hi, mid, low, band, thread] = CLOTHS[name];
  c.save();
  c.lineJoin = c.lineCap = 'round';
  const end = (x0, y0, x1, y1, w) => {
    const a = Math.atan2(y1 - y0, x1 - x0),
      nx = -Math.sin(a) * w,
      ny = Math.cos(a) * w,
      shape = () => {
        c.beginPath();
        c.moveTo(x0 + nx * 0.7, y0 + ny * 0.7);
        c.lineTo(x1 + nx, y1 + ny);
        c.lineTo(x1 - nx, y1 - ny);
        c.lineTo(x0 - nx * 0.7, y0 - ny * 0.7);
        c.closePath();
      };
    for (const [lw, col] of [
      [3.6, thread],
      [1.7, band],
    ]) {
      c.strokeStyle = col;
      c.lineWidth = lw;
      for (let i = -2; i <= 2; i++) {
        c.beginPath();
        c.moveTo(x1 + (nx * i) / 2.2, y1 + (ny * i) / 2.2);
        c.lineTo(x1 + (nx * i) / 2 + Math.cos(a) * 5.5, y1 + (ny * i) / 2 + Math.sin(a) * 5.5);
        c.stroke();
      }
    }
    shape();
    c.strokeStyle = thread;
    c.lineWidth = 2.4;
    c.stroke();
    const g = c.createLinearGradient(x0 - w, y0, x0 + w, y0);
    g.addColorStop(0, hi);
    g.addColorStop(0.5, mid);
    g.addColorStop(1, low);
    c.fillStyle = g;
    c.fill();
    c.save();
    c.clip();
    c.strokeStyle = band;
    c.lineWidth = 2.6;
    for (const u of [0.55, 0.78]) {
      const x = x0 + (x1 - x0) * u,
        y = y0 + (y1 - y0) * u;
      c.beginPath();
      c.moveTo(x + nx * 1.2, y + ny * 1.2);
      c.lineTo(x - nx * 1.2, y - ny * 1.2);
      c.stroke();
    }
    c.restore();
  };
  end(12, 9, 7, 26, 4.6);
  end(14, 9, 19, 29, 5);
  const line = (w, col, dy = 0) => {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(-27, -13 + dy);
    c.bezierCurveTo(-21, 11 + dy, 19, 12 + dy, 27, -13 + dy);
    c.stroke();
  };
  line(12.6, thread);
  line(10.2, low);
  line(7.6, mid, -1);
  line(2.2, hi, -3.4);
  // stripes across it
  for (const u of [0.08, 0.2, 0.33, 0.46, 0.84, 0.95]) {
    const v = 1 - u,
      x = v * v * v * -27 + 3 * v * v * u * -21 + 3 * v * u * u * 19 + u * u * u * 27,
      y = v * v * v * -13 + 3 * v * v * u * 11 + 3 * v * u * u * 12 + u * u * u * -13,
      a = (u - 0.5) * -2.7;
    c.strokeStyle = band;
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(x - Math.sin(-a) * 4.4, y - Math.cos(a) * 4.4);
    c.lineTo(x + Math.sin(-a) * 4.4, y + Math.cos(a) * 4.4);
    c.stroke();
  }
  // the knot
  c.beginPath();
  c.ellipse(13, 7, 7.6, 7, 0.3, 0, 7);
  c.fillStyle = mid;
  c.strokeStyle = thread;
  c.lineWidth = 2.4;
  c.stroke();
  c.fill();
  c.strokeStyle = hi;
  c.lineWidth = 2;
  c.beginPath();
  c.arc(12.4, 6.6, 4, 3.3, 4.9);
  c.stroke();
  c.restore();
}
// the hat of cloth
export function sleepyHat(c, name = 'ember', { cuff = true, pattern, worn } = {}) {
  const F = worn ? WORN : FLAT;
  const [hi, mid, low, band, thread] = CLOTHS[name];
  c.save();
  c.translate(0, 45);
  c.lineJoin = c.lineCap = 'round';
  const line = (P, w, col) => {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath();
    trace(c, P);
    c.stroke();
  };
  const cap = () => {
    c.beginPath();
    trace(c, F.cap);
    c.closePath();
  };
  cap();
  c.strokeStyle = thread;
  c.lineWidth = 2.4;
  c.stroke();
  let g = c.createLinearGradient(-17, -78, 8, -50);
  g.addColorStop(0, hi);
  g.addColorStop(0.75, mid);
  c.fillStyle = g;
  cap();
  c.fill();
  c.save();
  c.clip();
  if (pattern) figure(c, pattern, band);
  // the side away from the light: its shade thins out toward the twirl
  g = c.createLinearGradient(0, -86, 0, -56);
  g.addColorStop(0, low + '00');
  g.addColorStop(1, low);
  c.fillStyle = g;
  c.beginPath();
  trace(c, [...F.seams[1], ...F.right]);
  c.closePath();
  c.fill();
  // light along the outer side, from the cap on into the twirl
  taper(
    c,
    [...F.left.slice(1).map(([x, y]) => [x + 2.6, y + 1.8]), ...F.curl.slice(4).map(([x, y, a, b]) => [x + a * 0.35, y + b * 0.35])],
    2.7,
    0.6,
    hi,
  );
  c.restore();
  // where the twirl lies on itself
  taper(
    c,
    F.curl.slice(54).map(([x, y, a, b]) => [x + a, y + b]),
    0.4,
    1.1,
    thread,
  );
  // the seams, sewn with big stitches
  for (const P of F.seams) {
    taper(c, P, 0.8, 0.15, thread);
    for (let k = 3; k < P.length - 8; k += 4) {
      const f = 1 - (0.5 * k) / P.length;
      line(
        [
          [P[k][0] - 1.8 * f, P[k][1] + 0.6 * f],
          [P[k][0] + 1.8 * f, P[k][1] - 0.6 * f],
        ],
        0.8,
        thread,
      );
    }
  }
  // the cuff, soft and round, a wave sewn on it
  if (cuff) {
    line(F.cuff, 9.6, thread);
    line(F.cuff, 7.3, band);
    line(F.wave, 0.9, mid);
  }
  c.restore();
}
// only its sign, in one colour: printed on mugs, sewn on cushions, burnt into wood
export function hatMark(c, col, seam) {
  c.save();
  c.translate(0, 45);
  c.lineJoin = c.lineCap = 'round';
  c.fillStyle = col;
  c.beginPath();
  trace(c, FLAT.cap);
  c.closePath();
  c.fill();
  c.strokeStyle = col;
  // the cuff, a little apart from the cap
  c.lineWidth = 5.6;
  c.beginPath();
  c.ellipse(0, -39.9, 15.4, 4.4, 0, 0.12, Math.PI - 0.12);
  c.stroke();
  // cap and cuff are parted by a thin line, two patches are sewn on
  if (seam) {
    c.strokeStyle = seam;
    c.lineWidth = 1.7;
    c.beginPath();
    c.ellipse(0, -45, 16.6, 4.2, 0, 0, Math.PI);
    c.stroke();
    c.lineWidth = 1.3;
    for (const [x, y] of [
      [-10, -54],
      [-8.6, -62],
      [-8, -70],
      [3.6, -53],
      [1, -61],
    ]) {
      c.beginPath();
      c.moveTo(x - 2.4, y + 0.8);
      c.lineTo(x + 2.4, y - 0.8);
      c.stroke();
    }
  }
  c.restore();
}
