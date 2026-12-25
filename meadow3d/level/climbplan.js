// The high mountain at the right end of the level, in world units: where the way up runs, where its falls, bridges, hut and bell are.
// highpaint.js paints it, climb.js brings it to life.
export const TIP = { x: 8480, y: -2620 },
  HIGHEST = 2960; // how far the view may go up there
// the two falls above the ones in crag.js
export const FL = [
  { x: 9070, lip: -992, pool: -676, half: 20, foot: 29 },
  { x: 9000, lip: -640, pool: -268, half: 26, foot: 35 },
];
// The way up, leg by leg; every leg runs to one side and ends on a landing, where the next one sets off the other way. Each piece leads to
// the point it names: F a walk, S a flight of stairs, T planks on struts, B a hanging bridge over a fall. Only stairs gain height;
// everything else is level or nearly so.
export const LEGS = [
  [
    ['F', 9330, 742],
    ['F', 9700, 650],
    ['F', 9800, 606],
    ['F', 9860, 598],
    ['S', 10008, 488],
    ['F', 10134, 480],
    ['S', 10240, 398],
    ['F', 10330, 394],
  ],
  [
    ['S', 10206, 300],
    ['T', 9970, 290],
    ['S', 9808, 168],
    ['F', 9690, 162],
    ['T', 9500, 152],
    ['S', 9350, 40],
    ['F', 9236, 34],
    ['S', 9086, -80],
    ['F', 9056, -82],
    ['B', 8824, -92],
    ['F', 8780, -94],
    ['S', 8620, -216],
    ['F', 8440, -226],
  ],
  [
    ['S', 8576, -330],
    ['F', 8690, -336],
    ['S', 8842, -452],
    ['F', 8890, -455],
    ['B', 9110, -465],
    ['F', 9172, -468],
    ['S', 9322, -584],
    ['T', 9500, -594],
    ['S', 9662, -720],
    ['F', 9704, -728],
  ],
  [
    ['S', 9540, -856],
    ['F', 9440, -862],
    ['S', 9270, -994],
    ['F', 9240, -996],
    ['S', 9140, -1076],
    ['T', 8950, -1086],
    ['S', 8850, -1166],
    ['F', 8790, -1170],
  ],
  [
    ['S', 8930, -1282],
    ['T', 9110, -1292],
    ['S', 9270, -1418],
    ['F', 9392, -1424],
  ],
  [
    ['S', 9250, -1538],
    ['F', 9150, -1543],
    ['S', 9040, -1632],
    ['T', 8920, -1639],
    ['S', 8868, -1682],
    ['F', 8836, -1684],
  ],
  [
    ['S', 8970, -1804],
    ['T', 9090, -1811],
    ['S', 9166, -1879],
    ['F', 9200, -1881],
  ],
  [
    ['S', 9062, -2008],
    ['F', 8976, -2013],
    ['S', 8890, -2092],
    ['F', 8858, -2094],
  ],
  [
    ['S', 8974, -2204],
    ['F', 9000, -2206],
  ],
  [
    ['S', 8905, -2298],
    ['F', 8876, -2300],
    ['S', 8766, -2409],
    ['F', 8756, -2415], // on the terrace, beside the bell
  ],
];
// all of it as one line in short steps, each step with the piece it belongs to
export const PIECES = LEGS.flatMap((L, leg) =>
  L.map(([kind, x, y], i) => {
    const [, x0, y0] = i ? L[i - 1] : leg ? LEGS[leg - 1][LEGS[leg - 1].length - 1] : L[0];
    return { kind, leg, x0, y0, x1: x, y1: y };
  }),
).slice(1);
export const WALKED = [
    [PIECES[0].x0, PIECES[0].y0],
    ...PIECES.flatMap(({ x0, y0, x1, y1 }) => {
      const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 18));
      return Array.from({ length: n }, (_, k) => [x0 + ((x1 - x0) * (k + 1)) / n, y0 + ((y1 - y0) * (k + 1)) / n]);
    }),
  ],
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
// the hanging bridges [x0, y0, x1, y1], how far they sag, and the picture they are painted in [left, top, width, height]
export const BRIDGES = PIECES.filter((p) => p.kind === 'B').map((p) => (p.x0 < p.x1 ? [p.x0, p.y0, p.x1, p.y1] : [p.x1, p.y1, p.x0, p.y0])),
  SAG = 11,
  BRIDGE_BOX = [8790, -580, 350, 550];
// the feet of the lamps: on the landings, a little beyond the end of the way [.., .., 1], or on the rock behind a walk
export const POSTS = [
    [9530, 646],
    [10378, 392, 1],
    [9750, 134],
    [9290, 8],
    [8396, -228, 1],
    [8640, -363],
    [9490, -888],
    [8748, -1172, 1],
    [9432, -1426, 1],
    [9200, -1568],
    [8806, -1686, 1],
    [9230, -1883, 1],
    [8828, -2096, 1],
    [9029, -2208, 1],
    [8848, -2366, 1],
  ],
  LAMP = { s: 0.92, light: -62 }; // how large the lamps are, and where their light is above the foot (caplamp.js)
// the hut, the picture it is painted in, and its chimney's mouth in the hut's own units
export const HUT_BOX = [9690, -1000, 330, 290],
  CHIMNEY = { x: 50, y: -146 };
export const HUT = { x: 9852, y: -782, s: 1.24 },
  BELL = { x: 8690, y: -2422, s: 0.85 },
  TERRACE = { x: 8708, y: -2417, rx: 100, ry: 13 }; // the level ground the stairs end on
// sheep that rest beside the way [height on the way, size, looks to]
export const RESTING = [
  [484, 120, 1],
  [37, 112, -1],
  [-333, 104, 1],
  [-1421, 98, -1],
  [-2010, 94, 1],
];
