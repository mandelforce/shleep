// The size of the world, the line of the ground, and the places the code keeps coming back to. World units, y down.
import { curve, yAt } from './wilds.js';
import { CREST } from './plan.js';
import { MIST } from './deep/mist.js';

export const L0 = -7524,
  R1 = 10868,
  WW = R1 - L0,
  VH = 941,
  FLOOR = 1190,
  HORIZON = 600;

export const crestPts = curve(CREST, 10),
  crest = (x) => yAt(crestPts, x);
// the way into the deep wood: where the sheep waits, where the ring lies on the path, how long the walk to its end takes
export const WALK = { x: 4150, y: 828, ring: 704, time: 2.8 },
  CALM = matchMedia('(prefers-reduced-motion: reduce)').matches,
  HAZE = [1, 3, 5].map((i) => parseInt(MIST.slice(i, i + 2), 16) / 255);
export const CLOUD = [0.56, 0.72, 0.94]; // the white that closes in on the way up into the clouds
