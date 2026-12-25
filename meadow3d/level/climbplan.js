// The high mountain at the right end of the level, in world units: where the way up runs, where its falls, bridges, hut and bell are.
// highpaint.js paints it, climb.js brings it to life.
import { curve } from './wilds.js';
export const TIP = { x: 8480, y: -2620 },
  HIGHEST = 2960; // how far the view may go up there
// the two falls above the ones in crag.js
export const FL = [
  { x: 9070, lip: -1060, pool: -676, half: 20, foot: 29 },
  { x: 9000, lip: -640, pool: -268, half: 26, foot: 35 },
];
export const WAY = [
  [9330, 742],
  [9700, 650],
  [10180, 470],
  [10330, 392],
  [10120, 300],
  [9640, 170],
  [9180, -40],
  [8936, -112],
  [8640, -190],
  [8420, -252],
  [8560, -350],
  [8800, -430],
  [9000, -470],
  [9370, -560],
  [9590, -650],
  [9690, -738],
  [9610, -845],
  [9420, -980],
  [9200, -1130],
  [8980, -1210],
  [8850, -1290],
  [8960, -1390],
  [9180, -1500],
  [9400, -1610],
  [9420, -1690],
  [9260, -1790],
  [9020, -1890],
  [8860, -1970],
  [8900, -2060],
  [9010, -2150],
  [8960, -2250],
  [8834, -2330],
  [8804, -2380],
  [8768, -2417], // on the terrace, beside the bell
];
export const WALKED = curve(WAY, 12),
  nearest = (y) => WALKED.reduce((m, p) => (Math.abs(p[1] - y) < Math.abs(m[1] - y) ? p : m));
export const wide = (y) => 1 - 0.3 * Math.max(0, Math.min(1, (300 - y) / 2700)); // the way grows narrower the higher it gets
// the direction square to the way at its i-th point, pointing to the upper side (for steep stretches: to the side)
export const beside = (i) => {
  const a = WALKED[Math.max(0, i - 1)],
    b = WALKED[Math.min(WALKED.length - 1, i + 1)],
    l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
    n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
  return n[1] > 0 ? [-n[0], -n[1]] : n;
};
// where the way runs on timber instead of rock, between two heights [lower end, upper end]
export const TIMBER = [
  [290, 222],
  [150, 88],
  [-505, -552],
  [-1010, -1085],
  [-1425, -1482],
  [-1826, -1884],
];
// hanging bridges [x0, y0, x1, y1] and the picture they are painted in [left, top, width, height]
export const BRIDGES = [
    [8824, -146, 9056, -82],
    [8890, -458, 9110, -494],
  ],
  BRIDGE_BOX = [8790, -580, 350, 550];
export const POSTS = [690, 392, 166, -172, -256, -560, -640, -992, -1294, -1512, -1800, -1974, -2150, -2352].map((y) => {
    // beside the way, never on it: clear of the trodden part and its turf, on the upper side
    const p = nearest(y),
      i = WALKED.indexOf(p),
      n = beside(i),
      // in a bend: outside it, away from the way's next turn
      q = [WALKED[Math.max(0, i - 7)], WALKED[Math.min(WALKED.length - 1, i + 7)]],
      turns = (p[0] - q[0][0]) * (p[0] - q[1][0]) > 0,
      out = turns && Math.abs(n[0]) > 0.6 && n[0] * (2 * p[0] - q[0][0] - q[1][0]) < 0 ? -1 : 1,
      [a, b] = [n[0] * out, n[1] * out],
      d = y > 500 ? 46 : 31 * wide(y) + 17 * Math.abs(a);
    return [p[0] + a * d, p[1] + b * d];
  }),
  LAMP = { s: 0.92, light: -62 }; // how large the lamps are, and where their light is above the foot (caplamp.js)
// the hut, the picture it is painted in, and its chimney's mouth in the hut's own units
export const HUT_BOX = [9690, -1000, 330, 290],
  CHIMNEY = { x: 50, y: -146 };
export const HUT = { x: 9852, y: -782, s: 1.24 },
  BELL = { x: 8690, y: -2422, s: 0.85 },
  TERRACE = { x: 8708, y: -2417, rx: 100, ry: 13 }; // the level ground the stairs end on
// sheep that rest beside the way [height on the way, size, looks to]
export const RESTING = [
  [540, 120, 1],
  [40, 112, -1],
  [-600, 104, -1],
  [-1590, 98, -1],
  [-1930, 94, 1],
];
