// Where everything is in the two rooms (windmill, lighthouse): the painter (homes.js) and the living scenes (rooms.js) both go by this.
export const RW = 1672,
  RH = 941;
// The mill's drive, in the order the power takes: the sails turn on the wind shaft (hub), the great wheel sits on the same shaft
// inside, its pegs push the staves of the lantern pinion below it, whose upright shaft turns the upper stone (4 times as fast:
// 36 pegs on 9 staves). On its other side the great wheel drives a small one (16 pegs) with the bucket lift on its axle: grain goes
// up out of the chest, over the drum, down the chute into the hopper, through the shaking shoe into the eye of the stone; the flour
// leaves the tub on the right. HUB.. are used by the painter and the living scene alike.
const HX = 1133,
  HY = 170,
  PR = 168,
  NB = 36,
  NS = 16,
  NL = 9,
  LR = (PR * NS) / NB,
  PHI = Math.PI + 0.5; // PHI: where the two wheels meet (y up)
export const DRIVE = { NB, NS, NL, PR, LR, PHI, drum: 30, chest: 744 };
export const MILLROOM = {
  door: { x: 176, y: 716, w: 168, h: 330 },
  win: { x: 590, y: 556, w: 396, h: 456 },
  hub: [HX, HY],
  wheel: [HX, HY, PR],
  small: [HX + (PR + LR) * Math.cos(PHI), HY - (PR + LR) * Math.sin(PHI), LR],
  pinion: [HX, 356, (PR * NL) / NB],
  vat: [HX, 640, 172, 40],
  spout: [1311, 716],
  lantern: [1368, 262],
  candle: [392, 566],
  miller: [700, 834],
};
export const VIEW = { w: 620, h: 620 };
export const WING = { w: 720, h: 190 };
// one tall drawing: the keeper's room (floor y 2720), four flights of stairs, the lamp room (floor y 880), all in one set of units
export const TX0 = 286,
  TX1 = 1386,
  TY1 = 2830,
  LAMP_H = 960;
// the lamp room is wider than one screen: its left half looks over the sea, its right half over the land. A pillar stands between them
export const LAMP_W = 3072,
  PILLAR = 1536,
  BAYS = [836, 2236];
export const FLIGHTS = [
  [500, 2720, 1170, 2260],
  [1170, 2260, 500, 1800],
  [500, 1800, 1170, 1340],
  [1170, 1340, 500, 880],
];
// the keeper's way: from the hearth over every landing to the telescope
export const WAY = [
  [640, 2752],
  [470, 2746],
  ...FLIGHTS.flatMap(([a, b, e, d], i) => [[a, b], [e, d], ...(i < 3 ? [[e + (e > a ? 78 : -78), d + 2]] : [])]),
  [404, 872],
  [420, 842],
  [700, 842],
  [960, 872],
  [1068, 774],
];
export const TOWER = {
  door: { x: 388, y: 2726, w: 132, h: 250 },
  stove: [842, 2650],
  lens: [1262, 446, 98, 148],
  scope: [896, 640],
  scope2: [2470, 640],
  crate: [1068, 774],
  lamps: [
    [1118, 2448, 300],
    [330, 1950, 260],
    [700, 1960, 200],
    [880, 1640, 260],
    [1338, 1500, 240],
    [700, 1090, 240],
    [1000, 2596, 170],
  ],
};
// what is seen from up there, drawn from the level's map: to the left the Kraken's boat, the arch and the stacks, straight on the far coast,
// the hills and the misty city, to the right fence, windmill, pond, oak, bluebell wood, clearing and the mountain with its falls.
// Heights of things on the ground follow from their distance on the map: far(x) = how low they stand under the horizon
export const EYE = -4085,
  PANO = {
    x: -80,
    y: -40,
    w: 3160,
    half: 1580,
    h: 900,
    hor: 436,
    moon: [452, 206, 74],
    boat: [566, 548],
    kraken: { x: 306, y: 584, k: 0.29 },
  };
PANO.millAt = [-1851, 1500];
PANO.mill = [1628.1, 576.4, 108];
// the high mountain's falls as they stand in the view: middle, lip, pool, half width above and below
PANO.peakX = 62; // the whole mountain stands this much further left than drawn
PANO.falls = [
  [2773, 268, 312, 5, 7.4],
  [2747, 316, 412, 9.5, 14],
  [2662, 335, 412, 2.2, 3.6],
]; // the last two end behind the treetops
