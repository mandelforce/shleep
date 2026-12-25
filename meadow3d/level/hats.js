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
const TIP = [...curve([[-9.5, -77], KNOT, [2, -90.5]], 6), ...twirl(8.5, -83.5, 8.6, -2.05, 1.35, 1)];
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
  const outer = [...RIBS[0], ...[...RIBS[3]].reverse()];
  taper(c, TIP, 9.4, 3.6, thread);
  c.strokeStyle = thread;
  c.lineWidth = 2.4;
  c.beginPath();
  trace(c, outer);
  c.closePath();
  c.stroke();
  [0, 2, 1].forEach((i) => {
    const g = c.createLinearGradient(-14 + i * 5, -72, 4 + i * 9, -46);
    g.addColorStop(0, i === 2 ? mid : hi);
    g.addColorStop(0.55, i === 2 ? low : mid);
    g.addColorStop(1, i === 0 ? mid : low);
    c.fillStyle = g;
    c.beginPath();
    trace(c, [...RIBS[i], ...[...RIBS[i + 1]].reverse()]);
    c.closePath();
    c.fill();
  });
  taper(c, TIP, 7.4, 2.2, mid);
  taper(
    c,
    TIP.map(([x, y]) => [x - 0.7, y - 0.9]),
    2.6,
    0.7,
    hi,
  );
  // the seams, sewn with big stitches
  c.strokeStyle = thread;
  for (const P of [RIBS[1], RIBS[2]]) {
    c.lineWidth = 0.55;
    c.beginPath();
    trace(c, P);
    c.stroke();
    c.lineWidth = 0.8;
    for (let k = 2; k < P.length - 5; k += 3) {
      c.beginPath();
      c.moveTo(P[k][0] - 1.7, P[k][1] + 0.5);
      c.lineTo(P[k][0] + 1.7, P[k][1] - 0.6);
      c.stroke();
    }
  }
  // the cuff, a wave sewn on it
  if (cuff) {
    const arc = (d, w = 17.4) =>
      Array.from({ length: 21 }, (_, i) => {
        const a = Math.PI * (1 - i / 20);
        return [Math.cos(a) * w, -47 + d + Math.sin(a) * 4.4];
      });
    c.fillStyle = band;
    c.strokeStyle = thread;
    c.lineWidth = 1.2;
    c.beginPath();
    trace(c, [...arc(-1.5), ...arc(6, 16.6).reverse()]);
    c.closePath();
    c.fill();
    c.stroke();
    c.strokeStyle = mid;
    c.lineWidth = 0.9;
    c.beginPath();
    for (let i = 0; i <= 60; i++) {
      const t = i / 60,
        a = Math.PI * (1 - t);
      c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 15.6, -44.7 + 1.5 * Math.sin(t * TAU * 7) + Math.sin(a) * 4.4);
    }
    c.stroke();
  }
  c.restore();
}
// only its sign, in one colour: printed on mugs, sewn on cushions, burnt into wood
export function hatMark(c, col, seam) {
  c.save();
  c.translate(0, 45);
  c.lineJoin = c.lineCap = 'round';
  taper(c, TIP, 6.4, 1.8, col);
  c.fillStyle = col;
  c.beginPath();
  trace(c, [...RIBS[0], ...[...RIBS[3]].reverse()]);
  c.closePath();
  c.fill();
  c.strokeStyle = col;
  // the cuff, a little apart from the cap
  c.lineWidth = 6.6;
  c.beginPath();
  c.ellipse(0, -41.4, 15.4, 4.4, 0, 0.12, Math.PI - 0.12);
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
