// The world of clouds above the high mountain: what is where, in its own units (airpaint.js paints it, air.js shows it).
import { BELL } from './climbplan.js';
export const AIR = { x0: -200, x1: 3160, y0: -140, y1: 1100, mid: 1480 },
  MOON = { x: 1330, y: 400, r: 330 };
// the Luftschloss: its foot, how large, and its windows [x, y, width, height] in its own units; the last one is the gate
export const CASTLE = { x: 2330, y: 800, s: 0.92 };
export const WINDOWS = [
  [-62, -540, 26, 56],
  [176, -410, 20, 44],
  [-58, -420, 22, 48],
  [-300, -350, 20, 46],
  [104, -210, 26, 60],
  [-20, -210, 26, 60],
  [236, -130, 24, 52],
  [-196, -150, 24, 52],
  [372, -84, 22, 50],
  [-412, -110, 24, 52],
  [42, 66, 104, 130],
];
export const DOOR = { x: CASTLE.x + 42 * CASTLE.s, y: CASTLE.y + 66 * CASTLE.s };
// the summit in the clouds is the summit of the high mountain, painted by the same painter: this puts its places (climbplan.js) into
// this picture, a little larger
const K = 0.95 / BELL.s;
export const SUMMIT = { x: 430, y: 740, k: K, at: (x, y) => [430 + (x - BELL.x) * K, 740 + (y - BELL.y) * K] };
export const BELL2 = { x: 430, y: 740, s: 0.95 },
  FENCE2 = { x: 1230, y: 884, s: 1.05 };
// the pictures: [left, top, width, height, pixels per unit, how fast it scrolls]
export const PICS = {
  air0: [-160, 470, 3420, 640, 1.15, 0.6],
  air1: [1780, 10, 1100, 900, 1.5, 1],
  air2: [1780, 10, 1100, 900, 0.9, 1],
  air3: [-200, 380, 3360, 730, 1.2, 1],
  air4: [1150, 720, 420, 330, 1.8, 1],
  air5: [-620, 830, 4300, 280, 0.9, 1.12],
};
