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
  ),
  CAP = [
    ...LEFT,
    ...CURL.slice(8).map(([x, y, a, b]) => [x + a, y + b]),
    ...CURL.map(([x, y, a, b]) => [x - a, y - b]).reverse(),
    ...RIGHT,
    ...BRIM,
  ];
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
  snow: ['#ffffff', '#cfdcf4', '#8799c8', '#ffd98c', '#3c4a80'],
};
// a picture that holds the whole hat, and where the middle of that picture is as seen from the middle of the brim
export const HATBOX = { x: -26, y: -58, w: 56, h: 68, mx: 2, my: -24 };
// the hat of cloth
export function sleepyHat(c, name = 'ember', { cuff = true } = {}) {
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
    trace(c, CAP);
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
  // the side away from the light: its shade thins out toward the twirl
  g = c.createLinearGradient(0, -86, 0, -56);
  g.addColorStop(0, low + '00');
  g.addColorStop(1, low);
  c.fillStyle = g;
  c.beginPath();
  trace(c, [...SEAMS[1], ...RIGHT]);
  c.closePath();
  c.fill();
  // light along the outer side, from the cap on into the twirl
  taper(
    c,
    [...LEFT.slice(1).map(([x, y]) => [x + 2.6, y + 1.8]), ...CURL.slice(4).map(([x, y, a, b]) => [x + a * 0.35, y + b * 0.35])],
    2.7,
    0.6,
    hi,
  );
  c.restore();
  // where the twirl lies on itself
  taper(
    c,
    CURL.slice(54).map(([x, y, a, b]) => [x + a, y + b]),
    0.4,
    1.1,
    thread,
  );
  // the seams, sewn with big stitches
  for (const P of SEAMS) {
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
    line(CUFF, 9.6, thread);
    line(CUFF, 7.3, band);
    line(
      Array.from({ length: 61 }, (_, i) => {
        const a = Math.PI * (1 - i / 60);
        return [Math.cos(a) * 15.2, -45 + 1.5 * Math.sin((i / 60) * TAU * 7) + Math.sin(a) * 4.4];
      }),
      0.9,
      mid,
    );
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
  trace(c, CAP);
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
