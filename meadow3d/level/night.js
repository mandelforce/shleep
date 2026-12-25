// The level's palette. The night is blue and green; warm gold belongs to what is alive or safe: windows, lanterns, eyes.
// Painters may use any colour they like: night() moves it into the palette (greens turn to moonlit sea-green, browns and
// reds to slate blue, pinks to pale blue), keeping how light it is. Whatever is painted inside warm(() => ...) stays as it is.
const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)),
  gam = (v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
const LIN = Float64Array.from({ length: 256 }, (_, i) => lin(i));
// hue (OKLCH degrees) -> [new hue, chroma factor, lightness factor]
const MAP = [
  [0, 268, 0.42, 0.95],
  [30, 262, 0.42, 0.93],
  [60, 258, 0.4, 0.93],
  [88, 232, 0.36, 0.95],
  [104, 186, 0.42, 0.93],
  [116, 172, 0.5, 0.92],
  [130, 171, 0.55, 0.88],
  [145, 176, 0.62, 0.86],
  [160, 184, 0.78, 0.9],
  [180, 196, 0.92, 0.95],
  [215, 225, 1, 1],
  [250, 252, 1, 1],
  [275, 270, 0.95, 1],
  [300, 274, 0.72, 0.98],
  [330, 272, 0.5, 0.96],
  [360, 268, 0.42, 0.95],
];
export function night(r, g, b) {
  const R = LIN[r | 0],
    G = LIN[g | 0],
    B = LIN[b | 0],
    l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B),
    m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B),
    s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  let L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    q = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    C = Math.hypot(a, q),
    h = (Math.atan2(q, a) * 57.29578 + 360) % 360;
  let i = 1;
  while (MAP[i][0] < h) i++;
  const p = MAP[i - 1],
    n = MAP[i],
    t = (h - p[0]) / (n[0] - p[0]),
    H = (p[1] + (n[1] - p[1]) * t) / 57.29578,
    k = Math.min(1, C / 0.05);
  let c = C * (p[2] + (n[2] - p[2]) * t);
  L *= 1 + (p[3] + (n[3] - p[3]) * t - 1) * k;
  const w = Math.min(1, C / 0.012) * Math.max(0, Math.cos((h - 78) / 57.29578)) * 0.034; // greys that were browns lean to blue
  let A = c * Math.cos(H) - w * 0.25,
    Q = c * Math.sin(H) - w;
  const grey = Math.max(0, Math.min(1, (A + 0.035) / 0.02)) * Math.max(0, Math.min(1, (0.98 - L) / 0.12)),
    cool = -0.022 * grey;
  if (grey > 0 && Q > cool) Q += (cool - Q) * grey;
  const x = (L + 0.3963377774 * A + 0.2158037573 * Q) ** 3,
    y = (L - 0.1055613458 * A - 0.0638541728 * Q) ** 3,
    z = (L - 0.0894841775 * A - 1.291485548 * Q) ** 3;
  return [
    4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z,
    -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z,
    -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z,
  ].map((v) => Math.round(Math.max(0, Math.min(255, gam(Math.max(0, v))))));
}
let keep = 0,
  lamps = 0;
export const warm = (fn) => {
  keep++;
  try {
    return fn();
  } finally {
    keep--;
  }
};
export const cool = (fn) => {
  const k = keep;
  keep = 0;
  try {
    return fn();
  } finally {
    keep = k;
  }
}; // back to the night inside warm()
// inside lamplit(() => ...) only bright yellow (lit windows) stays, everything else moves
const isLamp = (r, g, b) => r > 225 && g > 150 && b < 175 && r - b > 70;
export const lamplit = (fn) => {
  lamps++;
  try {
    return fn();
  } finally {
    lamps--;
  }
};
const memo = new Map();
export function tone(s) {
  if (keep || typeof s !== 'string') return s;
  let v = lamps ? null : memo.get(s);
  if (v) return v;
  let c;
  if (s[0] === '#') {
    const h = s.length === 4 ? s.slice(1).replace(/./g, '$&$&') : s.slice(1);
    c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  } else {
    const m = s.match(/[\d.]+/g);
    if (!m || m.length < 3 || !s.startsWith('rgb')) return s;
    c = m.map(Number);
  }
  if (lamps && isLamp(c[0], c[1], c[2])) return s;
  const n = night(Math.min(255, c[0]), Math.min(255, c[1]), Math.min(255, c[2]));
  v = c.length > 3 ? `rgba(${n},${c[3]})` : `rgb(${n})`;
  if (memo.size > 60000) memo.clear();
  memo.set(s, v);
  return v;
}
// make a canvas context (or all of them: pass the prototype) paint in the palette
export function dusk(x) {
  const P =
      x === OffscreenCanvasRenderingContext2D.prototype || x instanceof OffscreenCanvasRenderingContext2D
        ? OffscreenCanvasRenderingContext2D.prototype
        : CanvasRenderingContext2D.prototype,
    own = (n) => Object.getOwnPropertyDescriptor(P, n);
  for (const n of ['fillStyle', 'strokeStyle', 'shadowColor']) {
    const d = own(n);
    if (d.set.dusk) continue;
    const set = function (v) {
      d.set.call(this, tone(v));
    };
    if (x === P) set.dusk = true;
    Object.defineProperty(x, n, { configurable: true, get: d.get, set });
  }
  for (const n of ['createLinearGradient', 'createRadialGradient']) {
    const f = P[n];
    if (f.dusk) continue;
    const g = function (...a) {
      const o = f.apply(this, a),
        add = o.addColorStop;
      o.addColorStop = (t, c) => add.call(o, t, tone(c));
      return o;
    };
    if (x === P) g.dusk = true;
    x[n] = g;
  }
  return x;
}
// the same for a finished picture; gold(r, g, b) says which pixels are lamplight and stay
export function duskPixels(c, gold = () => false) {
  const x = c.getContext('2d'),
    I = x.getImageData(0, 0, c.width, c.height),
    D = I.data;
  for (let i = 0; i < D.length; i += 4)
    if (D[i + 3] && !gold(D[i], D[i + 1], D[i + 2])) {
      const n = night(D[i], D[i + 1], D[i + 2]);
      D[i] = n[0];
      D[i + 1] = n[1];
      D[i + 2] = n[2];
    }
  x.putImageData(I, 0, 0);
  return c;
}
