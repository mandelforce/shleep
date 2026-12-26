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
// the point it names: F a walk, S a climb, T planks on struts, B a hanging bridge over a fall. ROUTE rounds all of it into one line.
export const LEGS = [
  [
    ['F', 9330, 742],
    ['F', 9700, 650],
    ['F', 9800, 606],
    ['F', 9860, 598],
    ['S', 10000, 500],
    ['F', 10160, 490],
    ['S', 10296, 402],
    ['F', 10380, 392],
  ],
  [
    ['S', 10240, 288],
    ['T', 10070, 279],
    ['S', 9915, 170],
    ['F', 9700, 158],
    ['T', 9530, 151],
    ['S', 9365, 42],
    ['F', 9245, 32],
    ['S', 9084, -78],
    ['F', 9056, -82],
    ['B', 8824, -92],
    ['F', 8780, -94],
    ['S', 8620, -204],
    ['F', 8440, -222],
  ],
  [
    ['S', 8574, -326],
    ['F', 8724, -336],
    ['S', 8870, -453],
    ['F', 8890, -455],
    ['B', 9110, -465],
    ['F', 9172, -468],
    ['S', 9322, -584],
    ['T', 9500, -594],
    ['S', 9662, -720],
    ['F', 9704, -728],
  ],
  [
    ['S', 9548, -841],
    ['F', 9474, -846],
    ['S', 9326, -957],
    ['F', 9250, -962],
    ['S', 9100, -1072],
    ['T', 8955, -1081],
    ['S', 8850, -1166],
    ['F', 8790, -1170],
  ],
  [
    ['S', 8955, -1270],
    ['T', 9120, -1278],
    ['S', 9270, -1414],
    ['F', 9392, -1424],
  ],
  [
    ['S', 9250, -1538],
    ['F', 9150, -1543],
    ['S', 9040, -1632],
    ['T', 8920, -1639],
    ['S', 8868, -1682],
    ['F', 8812, -1684],
  ],
  [
    ['S', 8990, -1790],
    ['T', 9110, -1797],
    ['S', 9190, -1876],
    ['F', 9240, -1881],
  ],
  [
    ['S', 9095, -1976],
    ['F', 8995, -1982],
    ['S', 8852, -2090],
    ['F', 8823, -2094],
  ],
  [
    ['S', 8990, -2222],
    ['F', 9016, -2225],
  ],
  [
    ['S', 8918, -2302],
    ['F', 8868, -2307],
    ['S', 8766, -2409],
    ['F', 8756, -2415], // on the terrace, beside the bell
  ],
];
// all of it as one line in short steps, each step with the piece it belongs to
export const PIECES = LEGS.flatMap((L, leg) =>
  L.map(([kind, x, y], i) => {
    const [, x0, y0] = i ? L[i - 1] : leg ? LEGS[leg - 1][LEGS[leg - 1].length - 1] : L[0];
    return { kind, leg, end: i === L.length - 1, x0, y0, x1: x, y1: y };
  }),
).slice(1);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  smooth = (a, b, v) => {
    const t = clamp((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
// the way as it runs: the legs above, rounded, a point every few units with the kind of piece it is on, its leg, which way it goes
// (dir) and how far along it is (s). Hanging bridges stay straight, planks nearly so; corners become bends and walks rise gently
export const ROUTE = (() => {
  const STEP = 6,
    raw = [];
  for (const { kind, end, x0, y0, x1, y1 } of PIECES) {
    const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / STEP));
    for (let i = raw.length ? 1 : 0; i <= n; i++)
      raw.push({ kind, x: x0 + ((x1 - x0) * i) / n, y: y0 + ((y1 - y0) * i) / n, corner: end && i === n });
  }
  // the walks take over some of the height, so that the flights between them are lower and less steep
  for (let i = 0; i < raw.length;) {
    const on = (p) => 'FS'.includes(p.kind) && p.y <= 600;
    let j = i;
    while (j < raw.length && on(raw[j]) && !(j > i && raw[j - 1].corner)) j++;
    if (j - i > 2) {
      const a = raw[Math.max(0, i - 1)],
        b = raw[j - 1],
        [ax, ay, bx, by] = [a.x, a.y, b.x, b.y];
      for (let k = i; k < j; k++) raw[k].y += (ay + ((by - ay) * (raw[k].x - ax)) / (bx - ax) - raw[k].y) * (raw[k].y > -600 ? 0.1 : 0.24);
    }
    i = Math.max(j, i + 1);
  }
  const n = raw.length,
    reach = raw.map((_, i) => Math.min(i, n - 1 - i) * 0.5);
  for (const [at, least, grow] of [
    [(p) => p.kind === 'B', 0, 0.55],
    [(p) => p.kind === 'T', 4, 0.5],
    [(p) => p.corner, 2.4, 0.4], // the bends are tight, there is a place to turn on
  ])
    for (const q of [1, -1]) {
      let far = 1e3;
      for (let i = q > 0 ? 0 : n - 1; i >= 0 && i < n; i += q) {
        far = at(raw[i]) ? 0 : far + 1;
        reach[i] = Math.min(reach[i], least + far * grow);
      }
    }
  const out = raw.map(({ kind }, i) => {
    const r = Math.min(6.5, reach[i]);
    let x = 0,
      y = 0,
      w = 0;
    for (let d = -Math.ceil(r * 2.6); d <= r * 2.6; d++) {
      const p = raw[clamp(i + d, 0, n - 1)],
        g = r > 0.2 ? Math.exp((-d * d) / (2 * r * r)) : 1;
      x += p.x * g;
      y += p.y * g;
      w += g;
    }
    return { kind, x: x / w, y: y / w };
  });
  let s = 0,
    leg = 0,
    dir = 1;
  out.forEach((p, i) => {
    if (i) s += Math.hypot(p.x - out[i - 1].x, p.y - out[i - 1].y);
    const d = i < n - 1 ? out[i + 1].x - p.x : 0;
    if (Math.abs(d) > 0.05 && Math.sign(d) !== dir) {
      dir = Math.sign(d);
      leg++;
      p.turn = true;
    }
    Object.assign(p, { s, leg, dir });
  });
  // where it climbs: steps are needed, unless it is only a short bit
  out.forEach((p, i) => {
    const a = out[Math.max(0, i - 3)],
      b = out[Math.min(n - 1, i + 3)];
    p.steep = (a.y - b.y) / Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
    if (p.kind === 'F' || p.kind === 'S') p.kind = p.steep > 0.36 && p.y < 612 ? 'S' : 'F';
  });
  for (const q of out.filter((p) => p.turn)) for (const p of out) if (Math.abs(p.s - q.s) < 22 && p.kind === 'S') p.kind = 'F';
  for (let i = 0; i < n;) {
    let j = i;
    while (j < n && out[j].kind === out[i].kind) j++;
    if (j - i < 5 && i && j < n && 'FS'.includes(out[i].kind))
      for (let k = i; k < j; k++) out[k].kind = out[i - 1].kind === 'S' || out[j].kind === 'S' ? 'S' : 'F';
    i = j;
  }
  return out;
})();
// the bends where one leg passes into the next
export const TURNS = ROUTE.filter((p) => p.turn);
export const WALKED = ROUTE.filter((p, i) => i % 3 === 0 || i === ROUTE.length - 1).map((p) => [p.x, p.y]),
  // the place on the way nearest to this one where a sheep can lie: on a walk or on planks
  nearest = (x, y) => {
    const far = (q) => Math.hypot(q.x - x, q.y - y),
      p = ROUTE.filter((q) => q.kind === 'F' || q.kind === 'T').reduce((m, q) => (far(q) < far(m) ? q : m));
    return [p.x, p.y];
  };
export const wide = (y) => 1 - 0.3 * Math.max(0, Math.min(1, (300 - y) / 2700)); // the way grows narrower the higher it gets
// the direction square to the way at its i-th point, pointing to the upper side (for steep stretches: to the side)
export const beside = (i) => {
  const a = WALKED[Math.max(0, i - 1)],
    b = WALKED[Math.min(WALKED.length - 1, i + 1)],
    l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
    n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
  return n[1] > 0 ? [-n[0], -n[1]] : n;
};
// the flights of steps: at = the front edge of every step from the foot to the top (all of one height), s how far along the way it is
export const STAIRS = (() => {
  const out = [];
  for (let i = 0; i < ROUTE.length;) {
    let j = i;
    while (j < ROUTE.length && ROUTE[j].kind === ROUTE[i].kind && ROUTE[j].leg === ROUTE[i].leg) j++;
    if (ROUTE[i].kind === 'S') {
      const L = ROUTE.slice(Math.max(0, i - 1), Math.min(ROUTE.length, j + 1)),
        a = L[0],
        b = L[L.length - 1],
        h = wide((a.y + b.y) / 2),
        n = Math.max(1, Math.round((a.y - b.y) / (18.5 * h))),
        at = [];
      for (let k = 0, m = 1; k <= n; k++) {
        const y = a.y + ((b.y - a.y) * k) / n;
        while (m < L.length - 1 && L[m].y > y) m++;
        const [p, q] = [L[m - 1], L[m]],
          t = clamp((p.y - y) / (p.y - q.y || 1));
        at.push({ x: p.x + (q.x - p.x) * t, y, s: p.s + (q.s - p.s) * t });
      }
      out.push({ dir: ROUTE[i].dir, leg: ROUTE[i].leg, h, at });
    }
    i = j;
  }
  return out;
})();
// How the water of a fall comes down: a and b, the two ledges it breaks on (0 at the lip .. 1 at the pool), where the middle of the
// water is above, between and below them, and the stone that parts it on one of them [across, ledge, size], all in half widths of its foot.
// The painted rock (highpaint.js) and the living water (fall.js) both go by it
export const ledges = (x, lip) => {
  const r = (n) => {
    const v = Math.sin(x * 0.713 + lip * 0.377 + n * 12.99) * 43758.5;
    return v - Math.floor(v);
  };
  const side = r(1) < 0.5 ? -1 : 1;
  return {
    a: 0.24 + 0.1 * r(2),
    b: 0.58 + 0.1 * r(3),
    way: [0, side * (0.1 + 0.12 * r(4)), -side * (0.04 + 0.12 * r(5))],
    stone: [-side * (0.05 + 0.25 * r(6)), r(7) < 0.5 ? 0 : 1, 0.26 + 0.1 * r(8)],
  };
};
// the hanging bridges [x0, y0, x1, y1], how far they sag, and the picture they are painted in [left, top, width, height]
export const BRIDGES = PIECES.filter((p) => p.kind === 'B').map((p) => (p.x0 < p.x1 ? [p.x0, p.y0, p.x1, p.y1] : [p.x1, p.y1, p.x0, p.y0])),
  SAG = 11,
  BRIDGE_BOX = [8790, -580, 350, 550];
// the feet of the lamps: outside the bends, or on the rock behind a walk
const outside = (y) => {
    const t = TURNS.reduce((m, p) => (Math.abs(p.y - y) < Math.abs(m.y - y) ? p : m));
    return [t.x - t.dir * 50, t.y + 1, 1];
  },
  behind = (x, y) => {
    const p = ROUTE.reduce((m, q) => (Math.hypot(q.x - x, (q.y - y) * 2) < Math.hypot(m.x - x, (m.y - y) * 2) ? q : m));
    return [x, p.y - 27 * wide(p.y)];
  };
export const POSTS = [
    [9530, 646],
    outside(392),
    behind(9730, 158),
    behind(9290, 36),
    outside(-222),
    behind(8716, -336),
    behind(9510, -846),
    outside(-1170),
    outside(-1424),
    behind(9200, -1543),
    outside(-1684),
    outside(-1881),
    outside(-2094),
    outside(-2206),
    [8886, -2354, 1],
  ],
  LAMP = { s: 0.92, light: -62 }; // how large the lamps are, and where their light is above the foot (caplamp.js)
// the hut, the picture it is painted in, and its chimney's mouth in the hut's own units
export const HUT_BOX = [9650, -1000, 370, 290],
  CHIMNEY = { x: 50, y: -146 };
// the shop's sign hangs from an iron arm beside the hut [x, y of its hook in the hut's units]; the picture is this large, the hook in its middle at the top
export const SIGN = { x: -125, y: -88, w: 60, h: 66 };
export const HUT = { x: 9852, y: -782, s: 1.24 },
  BELL = { x: 8690, y: -2422, s: 0.85 },
  TERRACE = { x: 8708, y: -2417, rx: 100, ry: 13 }; // the level ground the stairs end on
// sheep that rest on the way, each a little off the nearest lamp [x, y, size, looks to]
export const RESTING = [
  [10082, 494, 120, 1],
  [9846, 166, 112, -1],
  [8606, -330, 104, 1],
  [9050, -1275, 98, -1],
  [9003, -1992, 94, 1],
];
