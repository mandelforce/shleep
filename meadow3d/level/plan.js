// The level's plan, shared by the painter and the app: how the ground runs, where things stand. World units, y down.
import { curve, yAt } from './wilds.js';
const CX = -5016;
export const PAR = { high: 0.1, low: 0.2, mounts: 0.34, hillsb: 0.52, hillsa: 0.67, mid: 0.82, wood: 0.9, front: 1.25 }; // how fast each depth layer scrolls (main = 1)
// the skyline of the ground we walk on: cliff top, down to the fence hill, the pond's hollow, the oak hill, the village
// dip, a last knoll, the floor of the wood
export const CREST = [
  [CX + 752, 332],
  [CX + 820, 318],
  [CX + 930, 330],
  [CX + 1060, 372],
  [CX + 1200, 440],
  [CX + 1340, 520],
  [CX + 1480, 590],
  [CX + 1620, 634],
  [CX + 1760, 650],
  [-3080, 642],
  [-2820, 610],
  [-2540, 594],
  [-2280, 604],
  [-2020, 634],
  [-1780, 648],
  [-1560, 630],
  [-1360, 612],
  [-1160, 632],
  [-960, 680],
  [-740, 706],
  [-500, 702],
  [-240, 690],
  [20, 664], // the signature hill: one round knoll, the oak on its top, the smaller trees down its sides
  [240, 622],
  [460, 574],
  [660, 547],
  [820, 541],
  [980, 550],
  [1160, 584],
  [1340, 634],
  [1520, 674],
  [1720, 690],
  [1960, 676],
  [2200, 646],
  [2440, 622],
  [2660, 618],
  [2900, 636],
  [3160, 648],
  [3450, 638],
  [3800, 624],
  [4100, 612],
  [4500, 616],
  [4900, 610],
  [5160, 618],
  [5480, 632],
  [5850, 626],
  [6200, 634],
  [6560, 616],
  [6972, 618],
  [7372, 606],
  [7772, 604],
  [8372, 612],
  [9400, 612],
];
// a nearer fold of the meadow in front of it
export const FOLD = [
  [-3600, 960],
  [-3300, 890],
  [-3000, 846],
  [-2700, 850],
  [-2350, 880],
  [-2000, 862],
  [-1650, 822],
  [-1400, 818],
  [-1150, 852],
  [-800, 898],
  [-450, 858],
  [-100, 828],
  [250, 816],
  [600, 838],
  [1000, 858],
  [1400, 838],
  [1800, 818],
  [2200, 838],
  [2600, 872],
  [2950, 890],
  [3300, 930],
  [3600, 960],
];
export const POND = { x: -800, y: 832, rx: 330, ry: 47 };
// its shoreline: how far the bank lies in direction a (1 = the plain oval); the water shader uses the same sum
export const pondEdge = (a) => 0.93 + 0.055 * Math.sin(2 * a + 0.6) + 0.045 * Math.sin(3 * a + 2.1) + 0.022 * Math.sin(5 * a + 0.4);
export const MILL = { x: -1851, y: 581, h: 168 }; // the windmill on the middle hills
// one path through everything: [x, y, half width]. It leads to no house: nobody else is here
// the only village is a far one behind the hills and the mist (its own place on the layer 'hillsb')
export const VILLAGE_AT = { x: 1010, s: 0.17 };
export const PATHS = [
  [
    [CX + 944, 346, 2.6],
    [CX + 954, 362, 3.2],
    [CX + 992, 382, 4],
    [CX + 1002, 404, 5],
    [CX + 972, 430, 6.4],
    [CX + 984, 464, 8],
    [CX + 1062, 500, 9],
    [CX + 1120, 540, 10.5],
    [CX + 1160, 588, 12],
    [CX + 1236, 646, 15],
    [CX + 1330, 706, 20],
    [CX + 1450, 762, 27],
    [-3380, 800, 34],
    [-3120, 802, 36],
    [-2860, 776, 31],
    [-2620, 772, 30],
    [-2350, 796, 34],
    [-2080, 802, 35],
    [-1800, 770, 30],
    [-1560, 744, 25],
    [-1320, 742, 25],
    [-1100, 756, 26],
    [-860, 754, 24],
    [-600, 752, 25],
    [-340, 768, 28],
    [-60, 760, 28],
    [240, 736, 25],
    [560, 708, 24],
    [900, 712, 25],
    [1220, 750, 29],
    [1500, 768, 30],
    [1760, 742, 27],
    [2040, 760, 30],
    [2380, 790, 36],
    [2740, 806, 39],
    [3100, 826, 43],
    [3460, 854, 50],
    [3780, 876, 56],
    [4030, 868, 56],
    [4180, 822, 48],
    [4245, 768, 36],
    [4240, 722, 25],
    [4200, 686, 16],
    [4172, 656, 10],
    [4178, 630, 6],
    [4190, 613, 3.5],
  ],
];
// the far end of the fence: [x, foot, height, how far the foot has sunk behind the top of the hill]
const FENCE_END = [
  [-2536, 619.5, 47],
  [-2552, 612.5, 44.5],
  [-2572, 606.5, 42],
  [-2595, 601.5, 40],
  [-2621, 598.5, 38.5],
  [-2648, 599.5, 37.5, 5],
  [-2674, 601, 36.5, 13],
  [-2698, 603, 35.5, 22],
  [-2720, 604.5, 34.5, 32],
];
// the fence: its posts stand on a line to a point on the horizon; `at` = the height where the sheep cross it
export const FENCE = { vx: -2648, vy: 545, slope: 1.5, at: 690, turn: 627, near: 1230 };
export const fenceX = (y) => FENCE.vx + (y - FENCE.vy) * FENCE.slope,
  fenceH = (y) => (y - FENCE.vy) * 0.62;
export const fencePosts = () => {
  const L = [];
  let i = 0;
  for (let z = 0.965; ; z += 0.62, i++) {
    const y = FENCE.vy + 660 / z;
    if (y < FENCE.turn) break;
    L.push({ i, x: fenceX(y), y, h: fenceH(y), gate: false });
  }
  // far away it swings to the left with the curve of the hill, crosses the top and goes down the other side
  for (const [x, y, h, sunk] of FENCE_END) L.push({ i: i++, x, y: sunk == null ? y : y + sunk, h, gate: false, over: sunk != null });
  L.reverse();
  return gate(L);
};
function gate(L) {
  for (let k = 0; k < L.length - 1; k++)
    if (L[k].y < 797 && L[k + 1].y >= 797) {
      L[k].gate = L[k + 1].gate = true;
    }
  return L;
}
// the fence stands on real ground: a point X to the side, H up and z away is seen at (vx + X / z, vy + (660 - H) / z). The gate
// hangs on the farther post (z 2.825) and closes on the nearer one (z 2.205).
export const GATE = { X: 990, z0: 2.825, z1: 2.205, eye: 660, len: 566, high: 352, x: -2262, y: 803 };
export const SEAT = { x: FENCE.vx + (FENCE.at - FENCE.vy) * FENCE.slope, y: FENCE.at };
export const FENCE_BOX = { fencea: [-2480, 560, 250, 250], fenceb: [-2240, 590, 670, 645] }; // the two halves that stand in front of the jumping sheep
// the nearest of the middle hills (in its own layer's units); the windmill and the village stand on it
export const midLine = (() => {
  const p = PAR.mid,
    C = curve(
      [
        [-6000, 640],
        [-4300, 660],
        [-3700, 660],
        [-3300, 612],
        [-2900, 578],
        [-2450, 556],
        [-2000, 566],
        [-1600, 590],
        [-1200, 574],
        [-800, 590],
        [-350, 604],
        [50, 618], // low behind the signature hill, so that it stands free against the distance
        [500, 628],
        [950, 630],
        [1300, 632],
        [1620, 624],
        [2000, 600],
        [2350, 572],
        [2800, 590],
        [3300, 600],
        [9800, 600],
      ],
      10,
    );
  return (x) => yAt(C, x / p);
})();
