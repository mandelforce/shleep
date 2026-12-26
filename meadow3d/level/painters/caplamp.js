// The lamps by the way up the high mountain (baking only): a sleepy hat of stitched parchment in a wrought iron frame, lit from inside,
// on a stem with twirls. Made after a lamp that hangs on a real wall. Own units: the foot at 0, 0, y down, about 92 high.
import { rnd, curve } from '../wilds.js';
import { KNOT, RIBS, twirl } from '../hats.js';
import { LAMP } from '../climbplan.js';
import { warm } from '../night.js';
import { shade, glow, halo } from '../yard.js';

const IRON = '#12183c',
  EDGE = '#8f9cd6',
  TAU = Math.PI * 2;
// a twirl growing out of another bar without a kink
export const sprout = (from, P) => curve([from, ...P.filter((_, i) => i > 1 && i % 3 === 2)], 4);
const trace = (c, P) => P.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
// a bar of iron: dark, with the moon along its upper left
export const iron = (c, w, P) => {
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = IRON;
  c.lineWidth = w;
  c.beginPath();
  trace(c, P);
  c.stroke();
  c.strokeStyle = EDGE;
  c.lineWidth = w * 0.3;
  c.beginPath();
  trace(
    c,
    P.map(([x, y]) => [x - w * 0.2, y - w * 0.2]),
  );
  c.stroke();
};
// the light behind the parchment: [middle panel, outer panels]
const LIGHTS = {
  ember: [
    ['#fff3b4', '#ffd062', '#f07c34', '#b23327'],
    ['#ffd77a', '#e8713a', '#a82f2a'],
  ],
  moon: [
    ['#ffffff', '#cfe6ff', '#6ea3ee', '#3557ae'],
    ['#dcecff', '#6d9ae6', '#2f4fa0'],
  ],
  moss: [
    ['#fffbd0', '#d9f08a', '#6fb765', '#27705a'],
    ['#ecf7a0', '#69ae62', '#256552'],
  ],
  rose: [
    ['#fff6e4', '#ffd0c4', '#ee829c', '#9c3a6b'],
    ['#ffdccb', '#e67c98', '#8f3465'],
  ],
};
// hang: without its stem, on a chain that comes from this far above the foot
export function capLamp(c, x, y, s, flip = 1, { light = 'ember', hang = 0 } = {}) {
  const R = rnd(Math.round(x * 3 + y));
  if (!hang) {
    shade(c, x, y, 17 * s, 4 * s);
    glow(c, x, y, 84 * s, 24 * s, 0.4);
  }
  halo(c, x, y + LAMP.light * s, 56 * s, 0.55);
  warm(() => {
    c.save();
    c.translate(x, y);
    c.scale(s * flip, s);
    if (hang)
      for (let v = -88; v > -hang; v -= 4.6) {
        c.strokeStyle = IRON;
        c.lineWidth = 1.5;
        c.beginPath();
        c.ellipse(-2, v - 2, 1.5, 2.9, 0, 0, TAU);
        c.stroke();
      }
    else {
      // the stem, a twirl on it, two small ones for feet
      iron(c, 1.9, sprout([0, -5], twirl(6, -4.5, 4.6, Math.PI, 1.2, -1)));
      iron(c, 1.9, sprout([0, -5], twirl(-6, -4.5, 4.6, 0, 1.2, 1)));
      iron(
        c,
        3,
        curve(
          [
            [0, 0],
            [1.6, -12],
            [-1.4, -26],
            [0, -40],
          ],
          8,
        ),
      );
      iron(c, 1.7, sprout([-0.6, -20], twirl(6.4, -25, 5.2, 2.4, 1.25, 1)));
    }
    // the back of the brim
    c.strokeStyle = IRON;
    c.lineWidth = 1.5;
    c.beginPath();
    c.ellipse(0, -45, 16, 4.6, 0, 0, TAU);
    c.stroke();
    // three panels of parchment, the light behind them
    [0, 2, 1].forEach((i) => {
      const A = RIBS[i],
        B = RIBS[i + 1],
        n = A.length - 1,
        cut = Math.round(n * 0.9),
        L = [...A.slice(0, cut), ...B.slice(0, cut).reverse()],
        g = c.createRadialGradient(-3, -57, 1, -4, -60, 27);
      const [mid, side] = LIGHTS[light];
      for (const [t, col] of i === 1 ? mid.map((q, k) => [[0, 0.28, 0.62, 1][k], q]) : side.map((q, k) => [[0, 0.4, 1][k], q]))
        g.addColorStop(t, col);
      c.fillStyle = g;
      c.beginPath();
      trace(c, L);
      c.closePath();
      c.fill();
      c.save();
      c.clip();
      for (let k = 0; k < 70; k++) {
        c.fillStyle = R() < 0.6 ? 'rgba(255,240,190,.5)' : 'rgba(150,50,34,.28)';
        c.beginPath();
        c.ellipse(-16 + R() * 32, -80 + R() * 38, 0.35 + R() * 0.4, 0.5 + R() * 0.6, 0.2, 0, TAU);
        c.fill();
      }
      c.restore();
    });
    // ribs, and the thread that holds the parchment to them
    RIBS.forEach((P, i) => {
      iron(c, i === 0 || i === 3 ? 1.6 : 1.9, P);
      c.strokeStyle = IRON;
      c.lineWidth = 0.75;
      for (let k = 2; k < P.length - 5; k += 2) {
        const [a, b] = P[k],
          w = 2.6;
        c.beginPath();
        c.moveTo(a - (i === 0 ? 0.6 : w), b + 0.5);
        c.lineTo(a + (i === 3 ? 0.6 : w), b - 0.7);
        c.stroke();
      }
    });
    // the front of the brim: two hoops with a wavy wire between them
    const hoop = (d, k) =>
      Array.from({ length: 21 }, (_, i) => {
        const a = Math.PI * (1 - i / 20);
        return [Math.cos(a) * 16 * k, -45 + d + Math.sin(a) * 4.6];
      });
    c.strokeStyle = IRON;
    c.lineWidth = 0.9;
    c.beginPath();
    for (let i = 0; i <= 80; i++) {
      const t = i / 80,
        a = Math.PI * (1 - t),
        h = 2.6 + 2.1 * Math.sin(t * TAU * 8);
      c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 16, -45 + h + Math.sin(a) * 4.6);
    }
    c.stroke();
    iron(c, 1.5, hoop(0, 1));
    iron(c, 2, hoop(5, 0.97));
    // a twirl at either end of the brim, and the great one at the tip
    iron(c, 1.8, sprout([15.5, -43], twirl(20.5, -48.5, 5.2, 1.7, 1.2, -1)));
    iron(c, 1.8, sprout([-15.5, -42], twirl(-20.5, -39.5, 4.6, -0.4, 1.2, 1)));
    iron(c, 2.3, [...curve([[-9.5, -77], KNOT, [2, -90.5]], 6), ...twirl(8.5, -83.5, 8.6, -2.05, 1.35, 1)]);
    c.restore();
  });
}
