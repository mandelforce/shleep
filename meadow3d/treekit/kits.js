// Generative storybook kits, one per element family, measured from Christian's two sprite sheets
// (ref/sheets/sheet-a.png, sheet-b.png; cut-outs in ref/sheets/parts/, coverage in kit-coverage.png).
// Every kit is kit(seed, opts) -> a DrawKit document, so it opens in the editor, can be restyled and is drawn by the
// scene. The seed only moves things inside the range the sprites show (counts, proportions, colour spread); the
// shared STORY palette and the rules below keep every seed in the same storybook style.
//
// STYLE RULES (read from the sheets)
//  1. Light from the top-left. Every form is a lit-to-shade gradient: lighter at the top-left, deeper at the bottom-right.
//  2. Silhouettes are simple, rounded and closed: domes, fans, arches, flat bases where a thing sits on the ground.
//  3. Inside a form, a few borderless darker sub-forms (lumps, arches, facets) give volume; no hard inner lines.
//  4. Scenery has no dark outlines. Only small light things get a thin rim: rocks a pale edge, stars a blue line,
//     daisies a soft pale halo.
//  5. Saturated, clean colours from the STORY palette; shade by shifting hue (lime -> deep green, lilac grey -> slate
//     blue), never by adding grey or black.
//  6. Count and size stay inside the sprites' range, so any seed could sit on the sheet.
import { rng, uid, mix } from './engine.js';

export const STORY = {
  veg: { hi: '#b4ef10', lime: '#93e60f', light: '#6cd717', mid: '#4cc821', green: '#2fb92b', deep: '#16a735', base: '#05903e', teal: '#249f6c' },
  rock: { hi: '#aaa6b6', light: '#958da5', mid: '#80809c', blue: '#6d7492', deep: '#5e6687', base: '#4d547c', rim: '#c9c4d2' },
  sky: { cloudHi: '#2a86da', cloud: '#1c77d3', cloudMid: '#1269c5', cloudLo: '#0366b8' },
  house: { wall: '#123f6c', wallLo: '#0d3561', roofLit: '#1f4d7a', window: '#fbe23a', windowLo: '#f0b81c', frame: '#0b2d52' },
  light: { core: '#fffbe0', warm: '#fde14a', glow: '#fbbf11' },
  star: { fill: '#fbfcfd', line: '#3476bb', shade: '#cfdcea' },
  daisy: { petal: '#fbfaf4', petalLo: '#d8d6bd', halo: '#f2f6e0', centre: '#f8cb14', centreLo: '#e09a0c', stem: '#2a9424', leaf: '#5abb1d', leafLo: '#2a9424' },
};

// ---- shared helpers ----
const L = (name, extra) => Object.assign({ id: uid(), name, visible: true, locked: false, opacity: 1, blend: 'source-over', clip: false, fade: { top: 0, bottom: 0 }, jit: {}, shapes: [] }, extra || {});
const st = (fill, x) => Object.assign({ fill: typeof fill === 'string' ? { kind: 'solid', c: fill } : fill, bands: [], gloss: [], fade: { top: 0, bottom: 0 }, opacity: 1 }, x || {});
const lin = (stops, angle) => ({ kind: 'linear', c0: stops[0][1], c1: stops[stops.length - 1][1], angle: angle == null ? 90 : angle, a0: 1, a1: 1, stops: stops.map(([t, c, a]) => [t, c, a == null ? 1 : a]) });
const rad = (stops, x, y, r) => ({ kind: 'radial', c0: stops[0][1], c1: stops[stops.length - 1][1], a0: 1, a1: 0, x: x == null ? 0.5 : x, y: y == null ? 0.5 : y, r: r == null ? 1 : r, stops: stops.map(([t, c, a]) => [t, c, a == null ? 1 : a]) });
const E = (cx, cy, rx, ry, style, rot) => ({ id: uid(), type: 'ellipse', cx, cy, rx, ry: ry || rx, rot: rot || 0, style, jit: {} });
const B = (pts, style) => ({ id: uid(), type: 'blob', pts: pts.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]), style, jit: {} });
const doc = (name, w, h, anchor, layers) => ({ v: 1, name, w, h, anchor, bg: '#1d2b4a', stages: ['All'], layers });
const R2 = (seed, salt) => { const r = rng((seed | 0) * 7919 + salt); r.range = (a, b) => a + (b - a) * r(); r.int = (a, b) => Math.floor(a + (b - a + 1) * r()); return r; };

// outline of a union of circles, seen from (cx, cy), cut flat at y = base (null = no cut)
function union(circles, cx, cy, base, n) {
  n = n || 128; const pts = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a); let best = 0;
    for (const [x, y, r] of circles) { const ox = x - cx, oy = y - cy, b = ox * dx + oy * dy, c = ox * ox + oy * oy - r * r, d = b * b - c; if (d >= 0) best = Math.max(best, b + Math.sqrt(d)); }
    let px = cx + dx * best, py = cy + dy * best;
    if (base != null && py > base) { if (dy <= 0.001) continue; const t = (base - cy) / dy; px = cx + dx * t; py = base; }
    pts.push([px, py]);
  }
  return pts;
}
// straight-edged polygon as a blob: extra points along each edge keep the smoothed outline straight
function dense(pts, step) {
  const out = [];
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (step || 12))); for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
  return out;
}
// round off the two bottom corners of a flat-based outline (the sprites never have sharp ground corners)
function softBase(pts, base, r) {
  return pts.map(([x, y]) => { if (base - y < r) { const t = (r - (base - y)) / r; return [x, y]; } return [x, y]; });
}
// leaf / blade outline along a quadratic curve from (x0, y0) to the tip, widest at `at` (0..1) of its length
function bladePts(x0, y0, cx, cy, x1, y1, w, at, baseW, tp) {
  const n = 18, Lp = [], Rp = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t, x = u * u * x0 + 2 * u * t * cx + t * t * x1, y = u * u * y0 + 2 * u * t * cy + t * t * y1;
    const dx = 2 * u * (cx - x0) + 2 * t * (x1 - cx), dy = 2 * u * (cy - y0) + 2 * t * (y1 - cy), d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
    const k = t < at ? (baseW == null ? 0.55 : baseW) + (1 - (baseW == null ? 0.55 : baseW)) * Math.sin(Math.PI / 2 * t / at) : Math.pow((1 - t) / (1 - at), tp || 0.9);
    Lp.push([x - nx * w * 0.5 * k, y - ny * w * 0.5 * k]); Rp.push([x + nx * w * 0.5 * k, y + ny * w * 0.5 * k]);
  }
  return [...Lp, ...Rp.slice(0, -1).reverse()];
}
// the lit/shade gradient every vegetation form uses: lime at the top-left, deep green at the bottom-right
const vegFill = (top, bottom, angle) => lin([[0, top], [0.45, mix(top, bottom, 0.45)], [1, bottom]], angle == null ? 70 : angle);

/* ---------------- HILLS ---------------- */
// measured on the sprites: 2-3 separate mounds that overlap, back ones first. A mound is a full, slightly lopsided
// dome on the ground with rounded toes; it does not span the whole strip. Colours (sampled): the front mound runs from
// a yellow-lime crest (#c9f916) on its upper left to green (#3cba23) at its lower right; back mounds are darker,
// either teal (#29a170 -> #19975e) or deep green (-> #048e43). Inside each mound one faint inner mound runs parallel
// to the crest; a back mound darkens softly where a front mound lies over it. No outlines; the bottom is one flat line.
const HILL = { crest: '#c9f916', lime: '#a9ee1c', light: '#86db1b', low: '#3cba23', tealHi: '#2fa877', teal: '#19975e', green: '#1fa739', deep: '#048e43' };
export function hillKit(seed, o) {
  o = o || {}; const R = R2(seed, 11), base = 600;
  const SW = R.range(680, 780), X0 = 400 - SW / 2, HM = SW * R.range(0.2, 0.26), flip = R() < 0.5;
  // three layouts, after the sprites he pinned. pL / pR shape each side of a mound: below 1 a full, round side
  // that meets the ground steeply (an end of the strip), above 1 a long tail that runs out into the ground.
  //  'pair': a big round back dome and a lower front dome whose long tail sweeps down across it
  //  'wave': a front wave that rises to a round crest, falls in an S to a low shelf and ends in a rounded lip,
  //          with a dome behind it
  //  'three': a back dome between two front domes
  const kind = o.layout || ['pair', 'wave', 'pair', 'three', 'wave', 'pair', 'wave'][((seed | 0) % 7 + 7) % 7];   // by seed: neighbouring seeds' first random draws are alike
  const spec = kind === 'pair'
    ? [{ a: R.range(0.24, 0.32), b: 1, h: 1, pk: R.range(0.42, 0.52), pL: 1.2, pR: R.range(0.5, 0.6) }, { a: 0, b: R.range(0.6, 0.68), h: R.range(0.72, 0.8), pk: R.range(0.3, 0.38), pL: R.range(0.5, 0.6), pR: R.range(1.5, 1.9) }]
    : kind === 'wave'
    ? [{ a: R.range(0.26, 0.34), b: R.range(0.86, 0.92), h: R.range(0.74, 0.84), pk: R.range(0.4, 0.5), pL: 1.0, pR: R.range(0.9, 1.1) }, { a: 0, b: 1, h: 1, pk: R.range(0.2, 0.26), pL: R.range(0.5, 0.6), pR: R.range(1.6, 2.0), shelf: R.range(0.34, 0.42), crestEnd: R.range(0.82, 0.9) }]
    : [{ a: R.range(0.14, 0.24), b: R.range(0.8, 0.9), h: 1, pk: R.range(0.4, 0.5), pL: 1.0, pR: 1.0 }, { a: 0, b: R.range(0.56, 0.64), h: R.range(0.66, 0.78), pk: R.range(0.3, 0.38), pL: 0.55, pR: 1.6 }, { a: R.range(0.44, 0.52), b: 1, h: R.range(0.52, 0.64), pk: R.range(0.45, 0.55), pL: 1.6, pR: 0.55 }];
  const backTeal = R() < 0.5;
  const smax = (a, b, k) => Math.log(Math.exp(k * a) + Math.exp(k * b)) / k;   // a smooth maximum: no kink where two curves meet
  const mounds = spec.map((m, i) => {
    let a = m.a, b = m.b, pk = m.pk, pL = m.pL, pR = m.pR; if (flip) { [a, b] = [1 - b, 1 - a]; pk = 1 - pk; [pL, pR] = [pR, pL]; }
    const x0 = X0 + a * SW, x1 = X0 + b * SW, h = HM * m.h;
    // each side is a superellipse arc from the crest: y = h (1 - t^2)^q, broad and level at the crest; q 0.5 is a
    // round end standing steeply on the ground, q above 1 a tail that runs out into it
    const side = (t, q) => Math.pow(Math.max(0, 1 - t * t), q);
    const dome = (x) => { const u = (x - x0) / (x1 - x0); return h * (u < pk ? side((pk - u) / pk, pL) : side((u - pk) / (1 - pk), pR)); };
    let yAt = dome;
    if (m.shelf) {   // the wave: the crest falls onto a low shelf that runs to the strip's end and finishes in a rounded lip
      const hs = h * m.shelf, r = hs * 1.1;
      const domeW = (x) => { const u = flip ? 1 - (x - x0) / (x1 - x0) : (x - x0) / (x1 - x0), ce = m.crestEnd, pk0 = m.pk;
        return u < pk0 ? h * side((pk0 - u) / pk0, m.pL) : u < ce ? h * side((u - pk0) / (ce - pk0), m.pR) : 0; };
      const shelf = (x) => { const u = flip ? 1 - (x - x0) / (x1 - x0) : (x - x0) / (x1 - x0), d = (1 - u) * (x1 - x0), lip = d < r ? Math.sqrt(Math.max(0, 1 - Math.pow(1 - d / r, 2))) : 1;
        return u < m.pk ? 0 : hs * (0.85 + 0.25 * (u - m.pk) / (1 - m.pk)) * lip * Math.min(1, (u - m.pk) / 0.15); };
      yAt = (x) => { const a = domeW(x), b = shelf(x); return a < 1 && b < 1 ? 0 : smax(a, b, 0.08); };
    }
    return { x0, x1, h, pk, yAt, back: i === 0, i };
  });
  const outline = (m, yf) => { const k = 90, pts = []; for (let t = 0; t <= k; t++) { const x = m.x0 + (m.x1 - m.x0) * (0.5 - 0.5 * Math.cos(Math.PI * t / k)); pts.push([x, base - yf(x)]); }
    return [pts[0], ...pts, pts[pts.length - 1], [m.x1, base + 8], [m.x1, base + 8], ...dense([[m.x1, base + 8], [m.x0, base + 8]], 8).slice(1, -1), [m.x0, base + 8], [m.x0, base + 8]]; };
  const layers = [];
  mounds.forEach((m, idx) => {
    const teal = m.back && backTeal, last = idx === mounds.length - 1;
    const top = teal ? HILL.tealHi : m.back ? mix(HILL.light, HILL.green, 0.5) : last ? HILL.crest : mix(HILL.crest, HILL.lime, 0.5);
    const mid = teal ? mix(HILL.tealHi, HILL.teal, 0.6) : m.back ? HILL.green : last ? HILL.lime : HILL.light;
    const bot = teal ? HILL.teal : m.back ? HILL.deep : HILL.low;
    const ang = 80;   // light from the top left, whichever way the mounds lie
    const ml = L(m.back ? 'Back mound' : last ? 'Front mound' : 'Middle mound');
    ml.shapes.push(B(outline(m, m.yAt), st(lin([[0, top], [0.38, mid], [0.75, mix(mid, bot, 0.6)], [1, bot]], ang), { soft: 0.6 })));
    layers.push(ml);
    // one faint inner mound parallel to the crest: a step of tone across the mound
    const inner = L(ml.name + ' · inner', { clip: 'layer' });
    for (const [sh, op] of [[R.range(0.6, 0.72), 0.6], [R.range(0.32, 0.42), 0.5]]) {   // two nested inner mounds, each a step darker
      const dx = (m.x1 - m.x0) * R.range(0.06, 0.14) * (flip ? -1 : 1);
      inner.shapes.push(B(outline({ ...m, x0: m.x0 + dx, x1: m.x1 + dx }, (x) => m.yAt(x - dx) * sh), st(lin([[0, mix(mid, top, 0.2)], [1, mix(bot, HILL.deep, 0.3)]], ang), { soft: 1.4, opacity: op })));
    }
    layers.push(inner);
    // where the next mound lies over this one: a soft darkening on this mound
    const nx = mounds[idx + 1];
    if (nx) { const sd = L(ml.name + ' · shadow', { clip: 'layer' }), off = flip ? -14 : 14;
      sd.shapes.push(B(outline({ ...nx, x0: nx.x0 + off, x1: nx.x1 + off }, (x) => nx.yAt(x - off) + 10), st(mix(bot, '#003a2a', 0.3), { soft: 10, opacity: 0.35 })));
      layers.push(sd); }
    // grass marks removed (Christian: wrong on the original too); the random draws stay so every seed keeps its hills
    if (m.back && R() < 0.35) { const g = L('Grass marks', { clip: 'layer' });
      for (let k = 0, kn = R.int(1, 2); k < kn; k++) { const gx = m.x0 + (m.x1 - m.x0) * R.range(0.55, 0.85), gy = base - m.yAt(gx) * R.range(0.25, 0.5), gh = m.h * R.range(0.38, 0.5);
        for (let j = 0; j < 7; j++) { const t = (j - 3) / 3, th = t * 0.9; g.shapes.push(B(bladePts(gx + t * gh * 0.25, gy + 2, gx + t * gh * 0.3 + Math.sin(th) * gh * 0.4, gy - Math.cos(th) * gh * 0.5, gx + Math.sin(th) * gh * (1 - 0.3 * Math.abs(t)) + t * gh * 0.2, gy - Math.cos(th) * gh * (1 - 0.3 * Math.abs(t)), gh * 0.2, 0.4, 0.85, 0.6), st(mix(HILL.deep, '#00663a', 0.3), { soft: 0.6, opacity: 0.7 }))); } }
      }
  });
  const cut = L('Ground cut', { blend: 'destination-out' }); cut.shapes.push(B(dense([[-300, base], [1100, base], [1100, base + 300], [-300, base + 300], [-300, base]], 30), st('#000')));   // far bigger than the strip: its rounded corners stay out of sight
  layers.push(cut);
  return doc('Kit · Hill #' + seed, 800, 640, [400, 600], layers);
}

/* ---------------- BUSHES ---------------- */
// one rounded mound on a flat base: a row of top lumps along an arch (biggest in the middle) merged into one outline,
// lime at the top-left to deep green at the base, then 3-6 borderless darker lumps inside for volume.
// Your bush sheet has six kinds (bush-NN refers to ref/sheets/parts):
//   Puff (01-07)     a few big round lumps, big faint lumps inside with lit top arcs
//   Cluster (08-12)  many medium lumps; inside, distinct lighter cauliflower clusters with a shadow under each
//   Twin (20)        two cluster domes side by side, the right one a little lower
//   Fan (13-16)      rounded lobes rising from the foot and fanning out, a darker crease between lobes
//   Leafy (19)       big pointed leaf lobes fanning from the foot, with darker veins
//   Soft (17-18)     long and low, soft edges, low contrast
// All are painted the same way: one body lit lime at the top-left to deep green at the foot, then translucent
// soft "dabs": darker ones low and to the right, lighter ones high and to the left, so the bush looks painted.
export const BUSH_KINDS = ['Puff', 'Cluster', 'Twin', 'Fan', 'Leafy', 'Soft'];
// width (fraction of the widest) at each height fraction, averaged over the sprites of each kind
const BUSH_PROFILE = {
  Puff: [[0, 0.68], [0.1, 0.86], [0.2, 0.93], [0.3, 0.99], [0.4, 0.97], [0.5, 0.91], [0.6, 0.83], [0.7, 0.74], [0.8, 0.58], [0.9, 0.35], [0.97, 0.19], [1, 0.05]],
  Cluster: [[0, 0.79], [0.1, 0.96], [0.2, 0.97], [0.3, 0.94], [0.4, 0.93], [0.5, 0.89], [0.6, 0.84], [0.7, 0.75], [0.8, 0.54], [0.9, 0.38], [0.97, 0.1], [1, 0.04]],
  Soft: [[0, 0.74], [0.1, 0.94], [0.2, 0.99], [0.3, 0.96], [0.4, 0.94], [0.5, 0.8], [0.6, 0.73], [0.7, 0.64], [0.8, 0.53], [0.9, 0.32], [0.97, 0.2], [1, 0.05]] };
const bushBody = (top) => { const V = STORY.veg; return lin([[0, top], [0.2, mix(top, V.light, 0.25)], [0.34, V.mid], [0.48, V.green], [0.66, V.deep], [0.86, V.base]], 72); };
function domeLumps(R, cx, base, W, H, n, rmin, rmax, pk) {
  const c = [];
  for (let i = 0; i < n; i++) {
    const t = (i + R.range(-0.2, 0.2)) / (n - 1), tt = Math.min(1, Math.max(0, t)), hy = Math.sin(Math.PI * Math.pow(tt, pk));
    const r = W * R.range(rmin, rmax) * (0.75 + 0.35 * hy), x = cx + (tt - 0.5) * (W - 2 * r) * 0.94;
    c.push([x, Math.min(base - r * 0.85, base - H + r + (1 - hy) * H * 0.45 + R.range(-0.04, 0.04) * H), r]);
  }
  // the ends bulge out a little above the ground and tuck back in at the foot (the sprites sit like clouds)
  const rf = W * R.range(0.1, 0.13), rf2 = rf * R.range(0.9, 1.1);
  c.push([cx - W / 2 + rf, base - rf * 1.2, rf], [cx + W / 2 - rf2, base - rf2 * 1.2, rf2], [cx - W / 2 + rf * 1.9, base - rf * 0.85, rf * 0.85], [cx + W / 2 - rf2 * 1.9, base - rf2 * 0.85, rf2 * 0.85]);
  for (let i = 0; i < 3; i++) c.push([cx + (i - 1) * W * 0.26, base - H * 0.32, H * R.range(0.3, 0.36)]);
  return c;
}
// painted lumps inside a set of circles: each is a soft shadow just under it plus a lit cap that fades out downward
// (never a flat dot), lighter high and to the left, deeper low and to the right
function paintDabs(R, circles, base, H, light, dark, n, _nd, size, strength) {
  const V = STORY.veg, k0 = strength == null ? 1 : strength, pick = () => { const [x, y, r] = circles[R.int(0, circles.length - 1)], a = R.range(0, Math.PI * 2), d = Math.sqrt(R()) * r * 0.75; return [x + Math.cos(a) * d, y + Math.sin(a) * d]; };
  const top = Math.min(...circles.map(([, y, r]) => y - r));
  for (let i = 0; i < n; i++) {
    const [x, y0] = pick(), r = size * R.range(0.75, 1.3), y = Math.min(y0, base - r * 0.6), dep = Math.min(1, Math.max(0, (y - top) / H));
    dark.shapes.push(E(x + r * 0.1, y + r * 0.7, r * 1.2, r * 0.55, st(mix(V.green, V.base, dep), { soft: 2.6, opacity: (0.1 + 0.14 * dep) * k0 })));   // a faint band of shade under the lump
    const lc = mix(V.hi, V.green, Math.min(1, dep * 1.1));
    light.shapes.push(E(x, y, r, r * R.range(0.8, 0.95), st(lin([[0, lc, (0.75 - 0.35 * dep) * k0], [0.45, lc, 0.3 * k0], [1, lc, 0]], 90), { soft: 1.2 }), R.range(-0.3, 0.3)));
  }
}
// a cauliflower cluster: 5-7 small bumps around a centre, lit on top, with a soft shadow under it
function cauliflower(R, shade, lumps, x, y, rr, depth, col) {
  const V = STORY.veg, c = [], k = R.int(5, 7);
  for (let j = 0; j < k; j++) { const a = Math.PI * (1.1 - 1.2 * j / (k - 1)); c.push([x + Math.cos(a) * rr * 1.25, y - Math.sin(a) * rr * 0.95, rr * R.range(0.55, 0.75)]); }
  c.push([x, y + rr * 0.1, rr * 1.15]);
  const pts = union(c, x, y, null, 120), lit = col ? mix(col[0], V.light, 0.22) : mix(V.lime, V.mid, 0.45 + depth * 0.5), lo = col ? col[1] : mix(V.mid, V.green, 0.3 + depth * 0.6);   // col: the bush's own colours where the cluster sits, so it blends in
  shade.shapes.push(B(pts.map(([px, py]) => [px + rr * 0.2, py + rr * 0.3]), st(V.base, { soft: col ? 5 : 3, opacity: col ? 0.08 : 0.26 })));
  lumps.shapes.push(B(pts, st(lin([[0, lit], [0.5, mix(lit, lo, 0.5)], [1, lo]], 100), { soft: col ? 2.6 : 0.8, opacity: col ? 0.6 : 0.85 })));
}
export function bushKit(seed, o) {
  o = o || {}; const R = R2(seed, 23), V = STORY.veg, base = 600, cx = 400, kind = o.kind || BUSH_KINDS[R.int(0, BUSH_KINDS.length - 1)];
  const top = R() < 0.5 ? V.hi : V.lime, layers = [];
  const body = L('Bush'), dark = L('Shade dabs', { clip: 'stack' }), light = L('Light dabs', { clip: 'stack' }), shade = L('Cluster shade', { clip: 'stack' }), lumps = L('Clusters', { clip: 'stack' });
  if (kind === 'Puff' || kind === 'Cluster' || kind === 'Soft' || kind === 'Twin') {
    // Measured on the sprites: the whole bush is built of overlapping round lumps. A ring of lumps makes the outline
    // (sides and bottom are lumpy too, cut flat at the ground); more lumps fill the inside. They are painted from the
    // top down, so each lower lump overlaps the one above it: its lit top-left arc and a darker soft rim show on the
    // lump behind. Each lump takes its colour from where it sits (lime high on the left, deep green at the foot).
    const soft = kind === 'Soft', small = kind === 'Cluster' || kind === 'Twin', parts = [];
    if (kind === 'Twin') {
      const W = R.range(480, 560), Wl = W * R.range(0.56, 0.62), Wr = W - Wl + W * 0.2;
      parts.push([cx - W / 2 + Wl / 2, Wl, Wl * R.range(0.62, 0.72)], [cx + W / 2 - Wr / 2, Wr, Wr * R.range(0.6, 0.7)]);
    } else { const W = R.range(400, 520) * (soft ? 1.15 : 1); parts.push([cx, W, W * (soft ? R.range(0.44, 0.5) : kind === 'Puff' ? R.range(0.62, 0.68) : R.range(0.6, 0.68))]); }
    const lumpL = L('Lumps');
    const colAt = (u) => { const st2 = [[0, mix(top, V.light, 0.15)], [0.36, mix(top, V.light, 0.4)], [0.54, V.mid], [0.68, V.green], [0.83, V.deep], [0.96, V.base], [1, V.base]];
      for (let i = 1; i < st2.length; i++) if (u <= st2[i][0]) return mix(st2[i - 1][1], st2[i][1], (u - st2[i - 1][0]) / (st2[i][0] - st2[i - 1][0])); return V.base; };
    const sil = [], lumpsAll = [], fills = [], footHW = [];
    parts.forEach(([px, W, H], pi) => {
      const rO = W * (small ? R.range(0.068, 0.084) : soft ? R.range(0.075, 0.09) : R.range(0.13, 0.16)), pk = R.range(-0.08, 0.02);   // crown about centred (measured), at most a little left
      // outline from the measured width profile (width fraction at each height fraction, averaged over the sprites):
      // widest a fifth to a third of the way up, tapering steadily to a rounded crown
      const prof = BUSH_PROFILE[kind === 'Twin' ? 'Cluster' : kind], hw = (f) => { f = Math.min(1, Math.max(0, f)); for (let i = 1; i < prof.length; i++) if (f <= prof[i][0]) return prof[i - 1][1] + (prof[i][1] - prof[i - 1][1]) * (f - prof[i - 1][0]) / (prof[i][0] - prof[i - 1][0]); return prof[prof.length - 1][1]; };
      const yc = base - H * 0.5, ring = [], ph = R.range(0, Math.PI * 2), wob = (f) => 1 + 0.05 * Math.sin(ph + f * 9);
      const outl = []; for (let i = 0; i <= 60; i++) { const f = i / 60; outl.push([px + pk * W * f * f + hw(f) * wob(f) * W / 2, base - f * H]); }
      for (let i = 60; i >= 0; i--) { const f = i / 60; outl.push([px + pk * W * f * f - hw(f) * wob(f + 2) * W / 2, base - f * H]); }
      fills.push(outl.map(([x, y]) => [px + (x - px) * (1 - rO * 1.1 / (W / 2)), base - (base - y) * (1 - rO * 1.1 / H)]));   // inset outline: fills the inside behind the lumps
      // walk the outline and drop a lump every ~1.2 r, its centre set in from the edge by ~0.85 r
      let acc = 0, next = 0;
      for (let i = 1; i < outl.length; i++) {
        const [x0, y0] = outl[i - 1], [x1, y1] = outl[i], d = Math.hypot(x1 - x0, y1 - y0); acc += d;
        if (acc < next || d === 0) continue;
        const f = (base - y1) / H, r = rO * R.range(0.8, 1.2) * (1 + (small ? 0.3 : 0.15) * Math.min(f, 0.6)), nx = -(y1 - y0) / d, ny = (x1 - x0) / d;
        const sx = (x1 - px) > 0 ? 1 : -1, ox = Math.sign(nx) === sx ? nx : -nx, oy = ox === nx ? ny : -ny;   // outward normal
        if (f > 0.86) { next = acc + r * 1.2; continue; }                                   // the very top is covered by the lumps below it
        const inX = f > 0.68 ? 0.35 : 1;                                                       // near the crown, set lumps in downward rather than sideways
        ring.push([x1 - ox * r * 0.85 * inX, Math.max(base - H * 0.97 + r, Math.min(y1 - oy * r * 0.85 + (1 - inX) * r * 1.05, base - r * 0.5)), r]); next = acc + r * 1.2;
      }
      // the crown: an arch of a few lumps of about the same height, so no single lump sticks up as a bubble
      { const nC = small || soft ? R.int(4, 5) : R.int(2, 3), cw = hw(0.82) * W * 0.5, xc = px + pk * W * 0.67;
        for (let k = 0; k < nC; k++) { const t = nC === 1 ? 0 : k / (nC - 1) * 2 - 1, r = rO * (small || soft ? 1.12 : 1.15) * R.range(0.9, 1.1);
          ring.push([xc + t * (cw - r * 0.7), base - H + r * (1 + (small ? 0.7 : 0.35) * t * t) + R.range(-0.06, 0.06) * r, r]); } }
      // fill: a jittered grid of lumps inside (random spots left holes), a little smaller than the ring
      const inner = [], sp = rO * 1.35, rIn = [0.7, 1.0];
      for (let gy = base - H + rO * 1.2; gy < base - rO * 0.6; gy += sp * 0.85) for (let gx = px - W / 2 + rO; gx < px + W / 2 - rO; gx += sp) {
        const x = gx + R.range(-0.35, 0.35) * sp + ((Math.round((gy - base) / sp) & 1) ? sp / 2 : 0), y = gy + R.range(-0.3, 0.3) * sp, r = rO * R.range(rIn[0], rIn[1]);
        if (Math.abs(x - px - pk * W * ((base - y) / H) ** 2) > hw((base - y) / H) * W / 2 - r * 0.6 || y < base - H + r * 0.95) continue;
        inner.push([x, Math.min(y, base - r * 0.8), r]);
      }
      const body = [...ring, ...inner];
      sil.push(...ring.map((c) => [...c, pi]), [px, base - H * 0.35, H * 0.3, pi]);
      footHW[pi] = Math.min(W * 0.42, hw(0.03) * W / 2 - rO * (kind === 'Puff' ? 1.0 : 0.45));   // the foot is as wide as the measured base, so the lower corners round in
      for (let x = px - footHW[pi]; x <= px + footHW[pi]; x += rO * 0.8) sil.push([x, base, rO * 0.9, pi]);   // a flat foot: no notches at the ground
      lumpsAll.push(...body.map((c) => [...c, pi, W, H, px]));
    });
    // backing: every outline lump again in dark green, so the creases between lumps read dark (no union outline:
    // one smoothed outline cut straight lines across the notches between lumps)
    for (const f of fills) body.shapes.push(B(f, st(lin([[0, mix(colAt(soft ? 0.5 : 0.35), V.base, 0.1)], [1, mix(colAt(0.9), V.base, 0.1)]], 75), { soft: soft ? 3 : 1 })));
    for (const [x, y, r] of sil) body.shapes.push(E(x, Math.min(y, base - r), r * 1.02, r * 1.02, st(mix(V.green, V.base, 0.5), { soft: soft ? 3.5 : 1.2 })));
    // lumps: part by part (left part behind), each top-down with a little jitter. None hangs below the ground; the
    // front row along the ground is half-discs standing on it, so the foot is flat.
    for (let pi = 0; pi < parts.length; pi++) {
      const [px0, W0, H0] = parts[pi], rO0 = lumpsAll.find((q) => q[3] === pi)[2], foot = [];
      for (let x = px0 - footHW[pi]; x <= px0 + footHW[pi]; x += rO0 * 1.05) foot.push([x + R.range(-0.2, 0.2) * rO0, base, rO0 * R.range(0.85, 1.15), pi, W0, H0, px0, 1]);
      const list = lumpsAll.filter((q) => q[3] === pi).map((q) => [q[0], Math.min(q[1], base - q[2]), ...q.slice(2)]).concat(foot)
        .sort((p, q) => (p[1] - p[2] * 0.3 + (p[7] ? 1e4 : 0) + R.range(-6, 6)) - (q[1] - q[2] * 0.3 + (q[7] ? 1e4 : 0) + R.range(-6, 6)));
      // colour: one gradient field over the whole part (lime top-left -> deep green bottom-right); every lump samples
      // it along its own gradient line, so neighbouring lumps match and only a small local lift (lighter top-left,
      // darker lower-right) and a faint rim separate them, as in the sprites
      const ang = 62 * Math.PI / 180, gx = Math.cos(ang), gy = Math.sin(ang), lift = soft ? [0.12, 0.05, 0, -0.04, -0.08] : small ? [0.13, 0.06, 0, -0.04, -0.1] : [0.2, 0.09, 0, -0.07, -0.17];   // cluster/twin: smaller steps, so the clumps blend (board note)
      for (const [x, y, r, , W, H, px, isFoot] of list) {
        const uAt = (qx, qy) => { const u = Math.min(1, Math.max(0, (qy - (base - H)) / H * 0.95 + (qx - px) / W * (kind === 'Puff' ? 0.42 : 0.3) + 0.16)); return soft ? 0.38 + u * 0.62 : u; };
        const ry = isFoot ? r * 0.85 : r * R.range(0.9, 1.0), yy = isFoot ? base - ry * 0.92 : y, hx = r * (gx + gy);
        const stops = [0, 0.25, 0.5, 0.75, 1].map((t, i) => { const u = uAt(x + gx * hx * (2 * t - 1), yy + gy * hx * (2 * t - 1)), c = colAt(u), l = lift[i];
          return [t, l > 0 ? mix(c, u < 0.35 ? V.hi : V.light, l) : mix(c, V.base, -l)]; });
        const c0 = colAt(uAt(x, yy));
        const sty = st(lin(stops, 62), { soft: soft ? 3.5 : small ? 2.2 : 1.2, outline: soft ? null : { c: mix(c0, V.base, 0.5), w: Math.max(2, r * 0.05), a: small ? 0.12 : 0.26 } });
        lumpL.shapes.push(E(x, yy, r, ry, sty, isFoot ? 0 : R.range(-0.3, 0.3)));
      }
    }
    layers.push(lumpL);
    // light: a soft lime glow over the lit upper-left of each part
    if (small) parts.forEach(([px, W, H]) => {        // cauliflower clusters, mostly in the middle band
      for (let i = 0, m = R.int(3, 5) + (W > 400 ? 1 : 0); i < m; i++) {
        const dep = R.range(0.3, 0.68), x = px + (-0.32 + 0.64 * (i + R.range(0.2, 0.8)) / m) * W;
        const yy = base - H * (1 - dep), uu = Math.min(1, Math.max(0, (yy - (base - H)) / H * 0.95 + (x - px) / W * 0.3 + 0.16)); cauliflower(R, shade, lumps, x, yy, W * R.range(0.045, 0.06), dep, [colAt(uu), colAt(Math.min(1, uu + 0.12))]);
      }
    });
  } else {
    // Fan / Leafy: lobes rising from the foot and fanning out, drawn from the back (outer, darker) to the front
    const leafy = kind === 'Leafy', W = R.range(400, 500), H = W * (leafy ? R.range(0.5, 0.58) : R.range(0.55, 0.68)), n = leafy ? R.int(10, 13) : R.int(6, 8);
    const lobes = [];
    for (let i = 0; i < n; i++) {
      const s = (i / (n - 1) - 0.5) * 2, a = s * (leafy ? R.range(0.82, 0.95) : R.range(1.0, 1.25)) + R.range(-0.1, 0.1), len = H * (1 - (leafy ? 0.3 : 0.38) * Math.abs(s)) * R.range(0.85, 1.02) * (leafy ? 1.1 : 1);
      lobes.push({ s, a, len, x0: cx + s * W * (leafy ? 0.22 : 0.16), back: R() < 0.45 });
    }
    if (leafy) for (let i = 0, m = R.int(3, 5); i < m; i++) { const s = R.range(-0.8, 0.8); lobes.push({ s, a: s * R.range(0.85, 1.05), len: H * R.range(0.5, 0.68), x0: cx + s * W * 0.25, back: false, front: true }); }   // a row of shorter leaves in front
    lobes.sort((p, q) => ((q.back ? 1 : 0) - (p.back ? 1 : 0)) || ((p.front ? 1 : 0) - (q.front ? 1 : 0)) || (Math.abs(q.s) - Math.abs(p.s)));
    const all = [];
    for (const lb of lobes) {
      const ux = Math.sin(lb.a), uy = -Math.cos(lb.a), dep = lb.back ? 0.35 : 0, tip = mix(lb.back ? mix(V.lime, V.mid, 0.5) : (lb.s < 0.2 ? top : V.lime), V.green, Math.abs(lb.s) * 0.25);
      const fill = lin([[0, tip], [0.35, mix(tip, V.mid, 0.6)], [0.7, lb.back ? V.deep : V.green], [1, V.base]], Math.atan2(-uy, -ux) * 180 / Math.PI);
      if (leafy) {
        const x1 = lb.x0 + ux * lb.len, y1 = base + uy * lb.len, w = lb.len * R.range(0.4, 0.5);
        const pts = bladePts(lb.x0, base + 4, lb.x0 + ux * lb.len * 0.35, base + uy * lb.len * 0.6, x1, y1, w, 0.6, 0.3, 0.4);
        body.shapes.push(B(pts, st(fill, { soft: 0.6, outline: { c: V.base, w: 3, a: 0.3 } })));
        body.shapes.push(B(bladePts(lb.x0, base, lb.x0 + ux * lb.len * 0.42, base + uy * lb.len * 0.5, x1 - ux * lb.len * 0.15, y1 - uy * lb.len * 0.15, lb.len * 0.035, 0.3, 1), st(V.deep, { soft: 1, opacity: 0.45 })));   // vein
        all.push([lb.x0 + ux * lb.len * 0.55, base + uy * lb.len * 0.55, w * 0.5]);
      } else {
        // a rounded lobe: an ellipse from the foot outward, with a round lump at its tip
        const L2 = lb.len, ex = lb.x0 + ux * L2 * 0.5, ey = base + uy * L2 * 0.5, rx = L2 * R.range(0.24, 0.3);
        const c = [[ex, ey, rx], [lb.x0 + ux * L2 * 0.72, base + uy * L2 * 0.72, rx * R.range(0.9, 1.1)], [lb.x0 + ux * L2 * 0.25, base + uy * L2 * 0.25, rx * 0.9]];
        const k = R.int(1, 2); for (let j = 0; j < k; j++) { const b = lb.a + R.range(-0.6, 0.6); c.push([lb.x0 + ux * L2 * 0.72 + Math.sin(b) * rx * 0.6, base + uy * L2 * 0.72 - Math.cos(b) * rx * 0.6, rx * R.range(0.55, 0.75)]); }
        body.shapes.push(B(envelope(c, base, 3), st(fill, { soft: 0.6, outline: { c: V.base, w: 3, a: 0.28 } })));
        all.push(...c);
      }
    }
    paintDabs(R, all, base, H, light, dark, leafy ? 3 : 5, 0, W * 0.065, leafy ? 0.6 : 1);
    // the foot: one solid mass the leaves grow from, so the bottom is one line (as for the grass)
    { const fw = W * (leafy ? 0.45 : 0.36), fh = H * (leafy ? 0.3 : 0.22), fp = []; for (let i = 0; i <= 24; i++) { const a = Math.PI * i / 24; fp.push([cx - Math.cos(a) * fw, base - Math.sin(a) * fh]); }
      body.shapes.unshift(B([...fp, [cx + fw, base + 10], [cx - fw, base + 10]], st(lin([[0, V.green], [1, V.base]], 90)))); }
    const wash = L('Base', { clip: 'stack' }); wash.shapes.push(B(dense([[cx - W, base - H * 0.3], [cx + W, base - H * 0.3], [cx + W, base + 20], [cx - W, base + 20], [cx - W, base - H * 0.3]], 20), st(lin([[0, V.green, 0], [0.5, mix(V.green, V.deep, 0.5), 0.5], [0.85, V.deep, 0.9], [1, mix(V.deep, V.base, 0.3), 1]], 90))));
    layers.push(wash);
  }
  dark.opacity = 1; light.opacity = 1;
  // the ground line: everything below the base is cut away, so every bush stands on one flat line
  const cut = L('Ground cut', { blend: 'destination-out' }); cut.shapes.push(B(dense([[-300, base], [1100, base], [1100, base + 300], [-300, base + 300], [-300, base]], 30), st('#000')));
  return doc('Kit · Bush ' + kind + ' #' + seed, 800, 640, [400, 600], [body, ...layers, dark, light, shade, lumps, cut]);
}

/* ---------------- GRASS ---------------- */
// measured on the sprites: 7-10 broad leaf blades (widest ~0.15 of the tuft height at 40% of their length, long
// pointed tip), feet spread over ~0.7 of the tuft height, the middle blade tallest. Blades rise steeply and then
// arch outward (never droop or hook); the outermost lean ~60-72 degrees. Each blade runs lime-yellow at the tip to
// deep green at the foot along its own length, has a faint lit left half, and a soft dark seam against the blade behind.
export function grassKit(seed, o) {
  o = o || {}; const R = R2(seed, 31), V = STORY.veg, base = 600, n = R.int(7, 10), H = R.range(220, 300) * (o.h || 1);
  const maxLean = R.range(48, 62) * Math.PI / 180, footW = H * R.range(0.5, 0.65);
  const back = L('Back blades'), front = L('Front blades'), lit = L('Lit edges', { clip: 'stack', opacity: 0.22 });
  const order = [...Array(n).keys()].sort(() => R() - 0.5);
  for (let k = 0; k < n; k++) {
    const i = order[k], s = n === 1 ? 0 : (i / (n - 1) - 0.5) * 2 + R.range(-0.08, 0.08), isBack = k < n * 0.4;
    const th = s * maxLean * R.range(0.85, 1.08), h = H * (1 - 0.5 * Math.pow(Math.abs(s), 1.2)) * R.range(0.85, 1.05);
    const x0 = 400 + s * footW * 0.38, x1 = x0 + Math.sin(th) * h, y1 = base - Math.cos(th) * h;
    const cx = x0 + Math.sin(th * 0.5) * h * 0.5, cy = base - Math.cos(th * 0.5) * h * 0.5, w = H * R.range(0.15, 0.19) * (isBack ? 0.95 : 1);
    const phi = Math.atan2(base - y1, x0 - x1) * 180 / Math.PI;   // gradient runs from the tip to the foot
    const tip = isBack ? mix(V.lime, V.mid, 0.5) : (R() < 0.3 ? V.hi : V.lime), foot = isBack ? V.base : V.deep;
    const pts = bladePts(x0, base + H * 0.08, cx, cy, x1, y1, w, 0.42, 0.85, 0.62);   // the foot runs below the ground and is cut flat there
    (isBack ? back : front).shapes.push(B(pts, st(lin([[0, tip], [0.25, mix(tip, V.light, 0.7)], [0.5, isBack ? V.green : mix(V.mid, V.green, 0.4)], [0.78, isBack ? V.deep : V.green], [1, foot]], phi), { soft: 0.5, outline: { c: V.base, w: 2.5, a: 0.55 } })));
    if (!isBack) lit.shapes.push(B(bladePts(x0 - w * 0.18, base + H * 0.08, cx - w * 0.18, cy, x1, y1, w * 0.45, 0.42, 0.6, 0.62), st(V.hi, { soft: 1.2 })));
  }
  { // the foot: one solid cup, narrow at the flat bottom and flaring up and out along the outer blades (no box sides)
    // the bottom corners are small rounded turns onto the flat ground line: nothing pokes out sideways or below
    const fb = footW * 0.42, ft = footW * 0.62 + H * 0.12, fh = H * 0.27, rr = H * 0.035, fp = [];
    const side = (sg, t) => [400 + sg * (fb + (ft - fb) * t * t), base - rr - (fh * 0.8 - rr) * t];
    for (let i = 0; i <= 10; i++) fp.push(side(-1, i / 10));
    for (let i = 1; i < 12; i++) { const a = Math.PI * i / 12; fp.push([400 - Math.cos(a) * ft, base - fh * 0.8 - Math.sin(a) * fh * 0.25]); }
    for (let i = 10; i >= 0; i--) fp.push(side(1, i / 10));
    for (let k = 1; k <= 3; k++) { const a = Math.PI / 2 * k / 4; fp.push([400 + fb - rr + Math.cos(a) * rr, base - rr + Math.sin(a) * rr]); }
    fp.push(...dense([[400 + fb - rr, base], [400 - fb + rr, base]], 10));
    for (let k = 1; k <= 3; k++) { const a = Math.PI / 2 + Math.PI / 2 * k / 4; fp.push([400 - fb + rr + Math.cos(a) * rr, base - rr + Math.sin(a) * rr]); }
    back.shapes.unshift(B(fp, st(lin([[0, V.green], [1, V.base]], 90)))); }   // the tuft's foot is one solid mass
  // the base: one combining element. As in the sprites, the lower part of the tuft reads as a single deep-green mass:
  // a vertical wash over all the blades (clipped to them) that fades out about a quarter of the way up, so the blade
  // feet, their seams and lit edges melt into one band with a flat bottom
  const baseL = L('Base', { clip: 'stack' }), bw = footW * 0.62 + H * 0.35, bt = base - H * R.range(0.3, 0.36);
  baseL.shapes.push(B(dense([[400 - bw, bt], [400 + bw, bt], [400 + bw, base + 4], [400 - bw, base + 4], [400 - bw, bt]], 16), st(lin([[0, V.green, 0], [0.45, mix(V.green, V.deep, 0.5), 0.55], [0.8, V.deep, 0.92], [1, mix(V.deep, V.base, 0.3), 1]], 90))));
  // the ground line: everything below the base is cut away, so the bottom is one flat edge and the outer blades meet it
  // in clean corners (no feet or tips poking out sideways or below)
  const cut = L('Ground cut', { blend: 'destination-out' }); cut.shapes.push(B(dense([[-300, base], [1100, base], [1100, base + 300], [-300, base + 300], [-300, base]], 30), st('#000')));
  return doc('Kit · Grass #' + seed, 800, 640, [400, 600], [back, front, lit, baseL, cut]);
}

/* ---------------- FLOWERS ---------------- */
// daisies: 1-3 heads on straight, slightly curved stems, two lanceolate leaves at the foot. A head = 8 oval petals
// (white, cream-grey toward the bottom-right), a golden centre with a darker rim; no halo around the petals.
function daisyHeadKit(layer, x, y, r, R) {
  const D = STORY.daisy, n = R.int(7, 9), a0 = R.range(0, Math.PI / 4);
  // no glow around the head (the sprites have one, but he wants it gone)
  for (let k = 0; k < n; k++) {
    // separate oval petals with a little dark gap between neighbours (measured on the sprites: broad round-ended petals, small gaps)
    const a = a0 + k * Math.PI * 2 / n + R.range(-0.06, 0.06), d = r * R.range(0.6, 0.66), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
    const w = Math.min(r * 0.3, Math.PI * 2 * r * 0.7 / n * 0.45);
    layer.shapes.push(E(px, py, r * R.range(0.34, 0.38), w, st(lin([[0, D.petal], [0.5, D.petal], [1, D.petalLo]], 60), { soft: 0.4, outline: { c: '#c9c8ae', w: r * 0.03, a: 0.7 } }), a));
  }
  layer.shapes.push(E(x, y, r * 0.42, r * 0.4, st(rad([[0, '#ffe46a'], [0.6, D.centre], [1, D.centreLo]], 0.4, 0.38, 1.1), { soft: 0.4, outline: { c: '#e8900c', w: r * 0.03, a: 0.8 } })));
}
export function flowerKit(seed, o) {
  o = o || {}; const R = R2(seed, 41), D = STORY.daisy, base = 600, heads = o.heads || (R() < 0.55 ? 1 : R.int(2, 3));
  const stems = L('Stems and leaves'), petals = L('Flowers'), r0 = R.range(56, 70), H0 = r0 * R.range(3.3, 3.7);   // measured: the head is as wide as the plant and half its height
  const list = [{ x: 400, top: base - H0, r: r0, lean: R.range(-10, 10) }];
  for (let i = 1; i < heads; i++) { const side = i % 2 ? -1 : 1; list.push({ x: 400 + side * 8, top: base - H0 * R.range(0.6, 0.8), r: r0 * R.range(0.6, 0.75), lean: side * r0 * R.range(0.9, 1.25) }); }
  for (const f of list) {
    const tx = f.x + f.lean, mid = [f.x + f.lean * 0.3, (base + f.top) / 2];
    stems.shapes.push(B(bladePts(f.x, base + 2, mid[0], mid[1], tx, f.top + f.r * 0.3, r0 * 0.3 * (f.r / r0 * 0.5 + 0.5), 0.5, 1, 0.2), st(lin([[0, mix(D.stem, '#9be33a', 0.45)], [0.45, mix(D.stem, D.leaf, 0.4)], [1, D.stem]], 0), { soft: 0.4 })));
  }
  const lf = r0 * R.range(1.7, 2.0), ly = base - H0 * R.range(0.28, 0.36);                  // two broad leaves from the lower stem, pointing up and out
  for (const side of [-1, 1]) {
    const x0 = 400 + side * 4, x1 = x0 + side * lf * 0.66, y1 = ly - lf * 0.78, cx = x0 + side * lf * 0.5, cy = ly - lf * 0.15;
    stems.shapes.push(B(bladePts(x0, ly + lf * 0.12, cx, cy, x1, y1, lf * 0.46, 0.5, 0.12, 0.75), st(lin([[0, mix(D.leaf, '#9be33a', side < 0 ? 0.4 : 0.15)], [0.5, D.leafLo], [1, '#0b7f37']], side < 0 ? 45 : 135), { soft: 0.4 })));
    stems.shapes.push(B(bladePts(x0, ly + lf * 0.1, cx, cy + lf * 0.02, x1 - side * lf * 0.12, y1 + lf * 0.1, lf * 0.04, 0.3, 1), st(D.leafLo, { soft: 0.8, opacity: 0.5 })));   // midrib
  }
  [...list].sort((a, b) => a.r - b.r).forEach((f) => daisyHeadKit(petals, f.x + f.lean, f.top, f.r, R));
  return doc('Kit · Daisy #' + seed, 800, 640, [400, 600], [stems, petals]);
}

/* ---------------- ROCKS ---------------- */
// measured on the sprites: a rounded bell (slightly pointed top set left of centre, toward the light), H/W 0.55-0.75,
// steep sides that turn in at round bottom corners onto a flat base (no flared lip). Purple rocks: one soft lit cap
// and a few faint planes; grey rocks: more, crisper planes. A thin pale rim; pebbles are half-domes in front.
// width profile measured on the rock sprites (fraction of height -> fraction of the widest width): the base tucks
// in, the rock is widest ~30% up, and the top is a broad rounded point
// (re-measured Dec 20: the sprites are widest just above the ground, with small round corners, no tuck at the base)
const ROCK_PROFILE = [[0, 0.72], [0.03, 0.85], [0.07, 0.93], [0.13, 0.98], [0.22, 1], [0.35, 0.96], [0.5, 0.87], [0.65, 0.74], [0.8, 0.57], [0.9, 0.42], [0.95, 0.31], [0.98, 0.2], [1, 0.05]];
function domePts(cx, base, w, h, skew) {
  const R = [], Lf = [], n = 40, hw = (f) => { for (let i = 1; i < ROCK_PROFILE.length; i++) { const [f1, v1] = ROCK_PROFILE[i], [f0, v0] = ROCK_PROFILE[i - 1]; if (f <= f1) return v0 + (v1 - v0) * (f - f0) / (f1 - f0); } return 0; };
  for (let i = 0; i <= n; i++) { const f = i / n, c = cx + skew * 0.06 * w * f, x = hw(f) * w / 2; R.push([c + x, base - f * h]); Lf.push([c - x, base - f * h]); }
  return R.concat(Lf.reverse(), dense([[cx - w * 0.36, base], [cx + w * 0.36, base]], 12).slice(1, -1));
}
// split a convex polygon by the line through p with direction d
function splitPoly(poly, p, d) {
  const side = ([x, y]) => (x - p[0]) * d[1] - (y - p[1]) * d[0], A = [], Bp = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], sa = side(a), sb = side(b);
    (sa >= 0 ? A : Bp).push(a);
    if (sa * sb < 0) { const t = sa / (sa - sb), q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; A.push(q); Bp.push(q); }
  }
  return [A, Bp].filter((q) => q.length >= 3);
}
function rockShapes(layer, facets, cx, base, w, h, R, purple) {
  const K = STORY.rock, out = domePts(cx, base, w, h, R.range(-0.4, 1));
  const hi = purple ? '#aa96aa' : '#a6a5b4', mid = purple ? '#887ca2' : '#78809b', lo = purple ? '#50557f' : '#55637f';   // sampled from the sprites
  layer.shapes.push(B(out, st(lin([[0, hi], [0.45, mid], [1, lo]], 62), { soft: 0.8, outline: { c: mix(lo, '#2c3260', 0.3), w: Math.max(1.5, w * 0.01), a: 0.45 } })));   // a faint darker edge, not a pale rim
  // the lit cap: a big soft curved plane over the upper-left of the dome
  facets.shapes.push(E(cx - w * 0.14, base - h * 0.95, w * 0.42, h * 0.5, st(hi, { opacity: purple ? 0.5 : 0.4, soft: purple ? 7 : 4 }), R.range(-0.35, -0.15)));
  // planes: cut the rock's box by straight lines; each plane is lit by where its centre sits (top-left light)
  let polys = [[[cx - w, base - h * 1.2], [cx + w, base - h * 1.2], [cx + w, base + 10], [cx - w, base + 10]]];
  const cuts = purple ? R.int(2, 3) : R.int(3, 5);
  for (let k = 0; k < cuts; k++) {
    const p = [cx + R.range(-0.35, 0.35) * w, base - R.range(0.15, 0.8) * h], a = R.range(0, Math.PI), d = [Math.cos(a), Math.sin(a)];
    polys = polys.flatMap((q) => splitPoly(q, p, d));
  }
  for (const q of polys) {
    const mx = q.reduce((s2, v) => s2 + v[0], 0) / q.length, my = q.reduce((s2, v) => s2 + v[1], 0) / q.length;
    const lit = (-(mx - cx) / w * 1.1 - (my - (base - h * 0.5)) / h * 1.2) + R.range(-0.3, 0.3);
    const c = lit > 0 ? mix(mid, hi, Math.min(1, lit)) : mix(mid, lo, Math.min(1, -lit));
    facets.shapes.push(B(dense(q, 10), st(c, purple ? { opacity: R.range(0.2, 0.32), soft: 5 } : { opacity: R.range(0.45, 0.62), soft: 1.2 })));   // soft, low-contrast planes, as in the sprites
  }
}
export function rockKit(seed, o) {
  o = o || {}; const R = R2(seed, 53), base = 600, layers = [], purple = o.purple != null ? o.purple : R() < 0.4;
  const W = R.range(300, 400), H = W * R.range(0.5, 0.64), cx = 400 + (R() < 0.5 ? -1 : 1) * R.range(0, 40);
  const items = [[cx, W, H, 0, R()]];
  if (R() < 0.5) { const w2 = W * R.range(0.55, 0.72), sd = R() < 0.65 ? 1 : -1; items.push([cx + sd * (W * 0.45 + w2 * 0.35), w2, w2 * R.range(0.6, 0.78), 0, R()]); }
  const peb = R() < 0.4 ? 0 : R.int(1, 2);
  for (let i = 0; i < peb; i++) { const w3 = W * R.range(0.24, 0.34); items.push([cx + (i ? 1 : -1) * R.range(0.05, 0.5) * W, w3, w3 * R.range(0.45, 0.55), 1, 0]); }
  items.sort((a, b) => a[3] - b[3] || a[4] - b[4]);      // pebbles in front; the two rocks in either order
  items.forEach(([x, w, h, isPeb], i) => {
    const l = L(isPeb ? 'Pebble ' + i : 'Rock ' + (i + 1)), f = L('Planes ' + (i + 1), { clip: 'layer' });
    rockShapes(l, f, x, base + (isPeb ? 8 : 0), w, h, R, purple); layers.push(l, f);
  });
  const cut = L('Ground cut', { blend: 'destination-out' }); cut.shapes.push(B(dense([[-300, base], [1100, base], [1100, base + 300], [-300, base + 300], [-300, base]], 30), st('#000')));
  return doc('Kit · Rock #' + seed, 800, 640, [400, 600], [...layers, cut]);
}

/* ---------------- CLOUDS ---------------- */
// measured on the sprites: a flat-based bank ~0.38 W tall; one big crown puff off-centre, two smaller puffs stepping
// down on each side, small round end puffs sitting on the ground. Sky blue, lighter on top. Inside, a row of soft,
// slightly darker puffs along the lower part (some with a smaller one nested), so the bank reads as stacked puffs.
function envelope(circles, base, step, flat) {
  // outline of a union of circles cut flat at the base: the top runs along the highest circle at each x, the bottom
  // along the lowest circle edge but never below the base
  const x0 = Math.min(...circles.map(([x, , r]) => x - r)), x1 = Math.max(...circles.map(([x, , r]) => x + r)), n = Math.ceil((x1 - x0) / (step || 4));
  const top = [], bot = [];
  for (let i = 0; i <= n; i++) {
    const x = x0 + (x1 - x0) * (0.5 - 0.5 * Math.cos(Math.PI * i / n)); let t = Infinity, b = -Infinity;
    for (const [cx, cy, r] of circles) { const d = r * r - (x - cx) * (x - cx); if (d >= 0) { const h = Math.sqrt(d); t = Math.min(t, cy - h); b = Math.max(b, cy + h); } }
    if (t < Infinity) { top.push([x, Math.min(t, base)]); bot.push([x, flat && x >= flat[0] && x <= flat[1] ? base : Math.min(b, base)]); }   // flat: between these x the bottom is the ground line (no notches)
  }
  return [...top, ...bot.reverse()];
}
export function cloudKit(seed, o) {
  o = o || {}; const R = R2(seed, 67), S = STORY.sky, base = 560, W = R.range(560, 740) * (o.w || 1), cx = 400, X0 = cx - W / 2;
  const pk = R.range(0.4, 0.6), H = W * R.range(0.34, 0.4), rc = W * R.range(0.15, 0.18), pxc = X0 + W * pk, c = [[pxc, base - H + rc, rc]];
  for (const sd of [-1, 1]) {
    const room = sd < 0 ? W * pk : W * (1 - pk), re = W * R.range(0.065, 0.085);
    c.push([sd < 0 ? X0 + re : X0 + W - re, base - re, re]);                                       // end puff on the ground
    const r1 = W * R.range(0.11, 0.135), r2 = W * R.range(0.08, 0.1);
    c.push([pxc + sd * room * R.range(0.42, 0.52), base - H * R.range(0.66, 0.78) + r1, r1]);      // first step down
    c.push([pxc + sd * room * R.range(0.7, 0.8), base - H * R.range(0.42, 0.52) + r2, r2]);        // second step down
  }
  c.push([cx, base - H * 0.3, W * 0.2], [X0 + W * 0.25, base - H * 0.25, H * 0.3], [X0 + W * 0.75, base - H * 0.25, H * 0.3]);   // body, so no gaps
  const bank = L('Cloud'), inner = L('Inner puffs', { clip: 'layer' });
  bank.shapes.push(B(envelope(c, base, 4, [c[1][0], c[4][0]]), st(lin([[0, '#2d8ce0'], [0.55, '#2380d8'], [1, S.cloud]], 90), { soft: 0.6 })));
  // inner puffs (measured): one big darker arch under the crown rising to ~60% of the height, two smaller ones on each
  // side under the stepped puffs, tiny ones at the ends; soft-edged, a nested darker one inside the big arch
  const arch = [[pxc + W * R.range(-0.03, 0.03), W * R.range(0.14, 0.17)]];
  for (const sd of [-1, 1]) { const room = sd < 0 ? W * pk : W * (1 - pk); arch.push([pxc + sd * room * R.range(0.45, 0.55), W * R.range(0.085, 0.11)], [pxc + sd * room * R.range(0.78, 0.86), W * R.range(0.05, 0.065)]); }
  for (const [x, r] of arch) inner.shapes.push(E(x, base - r * 0.2, r, r, st(lin([[0, '#1f71ce'], [1, S.cloudMid]], 90), { soft: 0.9, opacity: 0.9 })));
  // the bottom: one solid darker band under the inner puffs, so the base reads as a single line with no lighter gaps
  // between the puffs (no nested 'target' rings either)
  const bandH = H * R.range(0.13, 0.17);
  inner.shapes.unshift(B(dense([[c[1][0], base - bandH], [c[4][0], base - bandH], [c[4][0], base + 20], [c[1][0], base + 20], [c[1][0], base - bandH]], 24), st(lin([[0, '#1d6fcd'], [1, S.cloudMid]], 90), { soft: 6, opacity: 0.85 })));
  return doc('Kit · Cloud #' + seed, 800, 600, [400, 560], [bank, inner]);
}

/* ---------------- STARS AND GLOWS ---------------- */
// four-point star with concave sides, white with a pale inner shade and a blue line; glow = bright core + tight halo
// variations seen on the star sprites: plump, slim, wide (side arms longer than the top and bottom), soft (blurred,
// with a glow) and dot (a round light in a blue ring). Picked by seed in turn unless o.kind names one.
export const STAR_KINDS = ['Plump', 'Slim', 'Wide', 'Soft'];   // the round 'Dot' kind was dropped (board note)
export function starKit(seed, o) {
  o = o || {}; const R = R2(seed, 71), T = STORY.star, kind = o.kind || STAR_KINDS[((seed | 0) % 4 + 4) % 4], r = R.range(180, 240), l = L('Star');
  if (kind === 'Dot') {
    l.shapes.push(E(400, 400, r * 0.95, r * 0.95, st(rad([[0, '#9fc0e2', 0.55], [0.6, '#5d8fd0', 0.45], [1, '#3a6fbf', 0]]), { soft: 6 })));
    l.shapes.push(E(400, 400, r * 0.62, r * 0.62, st(rad([[0, T.fill], [0.5, T.fill], [0.8, T.shade], [1, '#bcd3ee']]), { soft: 6, outline: { c: T.line, w: r * 0.1, a: 0.7 } })));
    return doc('Kit · Star ' + kind + ' #' + seed, 800, 800, [400, 400], [l]);
  }
  const p = kind === 'Slim' ? R.range(4.4, 4.8) : kind === 'Plump' ? R.range(3.5, 3.85) : kind === 'Wide' ? R.range(3.7, 4.0) : R.range(3.9, 4.3);
  const ax = kind === 'Wide' ? R.range(1.08, 1.16) : 1, ay = kind === 'Wide' ? 1 : R.range(1.1, 1.25), tilt = R.range(-0.08, 0.08);
  const pts = []; for (let i = 0; i < 96; i++) { const t = i / 96 * Math.PI * 2, c = Math.cos(t), s2 = Math.sin(t), x = Math.sign(c) * Math.abs(c) ** p * r * ax, y = Math.sign(s2) * Math.abs(s2) ** p * r * ay;
    pts.push([400 + x * Math.cos(tilt) - y * Math.sin(tilt), 400 + x * Math.sin(tilt) + y * Math.cos(tilt)]); }   // concave four-point star, tilted a little
  const soft = kind === 'Soft';
  if (soft) l.shapes.push(E(400, 400, r * 0.8, r * 0.8, st(rad([[0, '#cfe0f4', 0.7], [0.5, '#7fa8de', 0.35], [1, '#3a6fbf', 0]]), { soft: 8 })));
  l.shapes.push(B(pts, st(rad([[0, T.fill], [0.6, T.fill], [1, T.shade]], 0.45, 0.45, 0.9), { soft: soft ? 7 : 0.5, outline: { c: T.line, w: r * (kind === 'Slim' ? 0.055 : 0.065), a: soft ? 0.6 : 0.95 }, rim: { c: '#9fc0e2', a: 0.6, w: 0.12, soft: 1 } })));
  return doc('Kit · Star ' + kind + ' #' + seed, 800, 800, [400, 400], [l]);
}
export function glowKit(seed, o) {
  // only three glows are needed: small, medium and large, picked by seed (seed 0, 1, 2, then they repeat)
  o = o || {}; const G = STORY.light, size = o.size != null ? o.size : ((seed | 0) % 3 + 3) % 3, r = [120, 160, 200][size], l = L('Glow');
  // sampled from the glow sprites (fractions of the radius): white core to 0.15, cream, lemon, gold, an orange ring at 0.6, then a long fade
  const k = 1 / 1.2, sp = [[0, '#fefefc', 1], [0.15, '#fefefb', 1], [0.2, '#fefbcd', 1], [0.3, '#fef481', 1], [0.4, '#fce43b', 1], [0.5, '#fdd61f', 1], [0.6, '#fcb80b', 0.93], [0.7, '#fbbb20', 0.6], [0.85, '#fac02b', 0.4], [1, '#f9c22f', 0.22], [1.2, '#f9c22f', 0]];
  l.shapes.push(E(400, 400, r * 1.2, r * 1.2, st(rad(sp.map(([t, c, a]) => [t * k, c, a])))));
  return doc('Kit · Glow ' + ['small', 'medium', 'large'][size], 800, 800, [400, 400], [l]);
}


/* ---------------- MOON ---------------- */
// measured from the two moon sprites: a pale cream disc, blue-lavender on the left limb, a thin blue line round the
// whole disc, flat soft craters (many small ones on the blue side, a few big warm ones on the cream side).
// Phases: the lit part = the limb half-circle plus a half-ellipse terminator (x = cx + k r cos t, k = cos 2 pi f).
// The unlit part stays a faint blue disc inside the same line, so a new moon or a thin crescent still reads as the moon.
export const MOON_PHASES = ['New', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
export function moonKit(seed, o) {
  o = o || {}; const R = R2(seed, 97), phase = o.phase || MOON_PHASES[((seed | 0) % 8 + 8) % 8], cx = 400, cy = 400, r = 300;
  const f = MOON_PHASES.indexOf(phase) / 8, waning = f > 0.5, k = Math.cos(2 * Math.PI * f), sx = waning ? -1 : 1;   // sx: side of the lit limb
  const M = { line: '#3c6f9d', blue: '#93acd8', lav: '#c3c9dc', mid: '#e9e2d8', cream: '#fbf0d6', hi: '#fef8e4', dark: '#2f5288', darkLo: '#22406f' };
  const disc = L('Dark side'), lit = L('Lit'), craters = L('Craters', { clip: 'layer' });
  // unlit disc (also carries the blue line all round)
  disc.shapes.push(E(cx, cy, r * 1.022, r * 1.022, st(M.line, { opacity: 0.95 })));   // the line: a slightly bigger disc behind (stays inside the bounds)
  disc.shapes.push(E(cx, cy, r, r, st(lin([[0, mix(M.dark, '#1d2b4a', 0.45)], [1, mix(M.darkLo, '#1d2b4a', 0.45)]], 60))));
  if (phase === 'New') for (let i = 0; i < 9; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * 0.75 * r, rr = R.range(0.05, 0.16) * r; disc.shapes.push(E(cx + Math.cos(a) * d, cy + Math.sin(a) * d, rr, rr, st(M.darkLo, { opacity: 0.25, soft: 2 }))); }
  if (phase !== 'New') {
    const pts = [], n = 48;
    for (let i = 0; i <= n; i++) { const t = -Math.PI / 2 + Math.PI * i / n; pts.push([cx + sx * r * Math.cos(t), cy + r * Math.sin(t)]); }       // limb, top to bottom
    for (let i = 1; i < n; i++) { const t = Math.PI / 2 - Math.PI * i / n; pts.push([cx + sx * k * r * Math.cos(t), cy + r * Math.sin(t)]); }  // terminator, bottom to top
    pts.splice(n + 1, 0, pts[n]); pts.unshift(pts[0]);          // doubled cusp points keep the horns sharp
    // colour runs from the shade side (blue) to the lit limb (cream), with a little lift toward the top
    lit.shapes.push(B(pts, st(lin([[0, M.blue], [0.22, M.lav], [0.5, M.mid], [0.78, M.cream], [1, M.hi]], waning ? 200 : -20), { soft: 0.8 })));
    // craters: flat soft discs, cool on the shade side, warm tan on the lit side
    const cr = [], tries = 400, nSmall = R.int(36, 46), nBig = R.int(3, 5);
    const place = (rmin, rmax, cnt, biasLit) => { for (let t = 0, c = 0; t < tries && c < cnt; t++) {
      const a = R() * Math.PI * 2, d = Math.sqrt(R()) * 0.9, x = cx + Math.cos(a) * d * r, y = cy + Math.sin(a) * d * r, cr0 = R.range(rmin, rmax) * r;
      const u = (sx * (x - cx) / r + 1) / 2; if (biasLit ? u < 0.55 : R() < u * 0.8) continue;   // big ones on the lit side, small ones mostly on the shade side
      if (Math.hypot(x - cx, y - cy) + cr0 > r * 0.96) continue;
      if (cr.some(([X, Y, Rr]) => Math.hypot(X - x, Y - y) < (Rr + cr0) * 0.9)) continue;
      cr.push([x, y, cr0, u]); c++; } };
    place(0.13, 0.2, nBig, true); place(0.035, 0.1, nSmall, false);
    for (const [x, y, rr, u] of cr) craters.shapes.push(E(x, y, rr, rr * R.range(0.92, 1), st(mix('#7f93c4', '#e3c48a', Math.min(1, Math.max(0, u * 1.15 - 0.05))), { opacity: R.range(0.22, 0.34), soft: 1.5 + rr * 0.04 }), R.range(-0.4, 0.4)));
  }
  return doc('Kit · Moon ' + phase + ' #' + seed, 800, 800, [400, 400], phase === 'New' ? [disc] : [disc, lit, craters]);
}

/* ---------------- CITY ---------------- */
// measured from the eleven house sprites (house-01..11): navy-blue walls and roofs of almost the same blue, the gable
// face a touch lighter at the top, a thick roof edge with a dark shadow line under it, eaves that overhang the wall,
// small chimneys, towers with a steep pointed roof. Big warm windows: bright yellow, rounded top corners, four panes
// split by thin olive bars, a soft yellow glow. Soft painted edges; every building stands on one flat ground line.
export const CITY_KINDS = ['Cottage', 'Wing', 'Tower house', 'Tower pair', 'Row'];
const CITY = { wall: '#11477a', wallLo: '#0d3e6a', face: '#185084', roof: '#104373', roofHi: '#1a548a', edge: '#0c335b', side: '#0d3c66', door: '#0b3459',
  win: "#fff200", winLo: "#f3c806", bar: "#b0821a", frame: "#24445c" };
function rectPts(x0, y0, x1, y1, r) {   // rectangle with slightly rounded corners (r) as dense blob points
  const q = []; const arc = (cx, cy, a0) => { for (let i = 0; i <= 3; i++) { const a = a0 + i / 3 * Math.PI / 2; q.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
  arc(x1 - r, y1 - r, 0); arc(x0 + r, y1 - r, Math.PI / 2); arc(x0 + r, y0 + r, Math.PI); arc(x1 - r, y0 + r, Math.PI * 1.5);
  return dense(q, 10);
}
function cityWindow(l, x, y, w, h, R) {     // x, y = top-left
  const rt = w * R.range(0.28, 0.4), pts = [];
  pts.push([x, y + h], [x, y + rt]); for (let i = 1; i < 6; i++) { const a = Math.PI + i / 6 * Math.PI / 2; pts.push([x + rt + Math.cos(a) * rt, y + rt + Math.sin(a) * rt]); }
  pts.push([x + rt, y], [x + w - rt, y]); for (let i = 1; i < 6; i++) { const a = -Math.PI / 2 + i / 6 * Math.PI / 2; pts.push([x + w - rt + Math.cos(a) * rt, y + rt + Math.sin(a) * rt]); }
  pts.push([x + w, y + rt], [x + w, y + h], [x + w, y + h], [x, y + h]);
  l.shapes.push(B(dense(pts, 8), st(rad([[0, '#fffbb0'], [0.35, CITY.win], [1, CITY.winLo]], 0.4, 0.4, 1), { soft: 1, outline: { c: CITY.frame, w: Math.max(2, w * 0.06), a: 0.75 }, glow: { c: '#ffd800', a: 0.4, r: 0.35 } })));
  const bw = Math.max(2.5, w * 0.1);
  l.shapes.push(B(rectPts(x + w / 2 - bw / 2, y + 1, x + w / 2 + bw / 2, y + h - 1, bw * 0.4), st(CITY.bar, { opacity: 0.85, soft: 0.6 })));
  l.shapes.push(B(rectPts(x + 1, y + h * 0.5 - bw / 2, x + w - 1, y + h * 0.5 + bw / 2, bw * 0.4), st(CITY.bar, { opacity: 0.85, soft: 0.6 })));
}
// one gabled building: wall from (cx - w/2) to (cx + w/2), eaves at base - h, apex roofH above; windows in rows
function gable(body, wins, R, cx, base, w, h, roofH, o) {
  o = o || {}; const ov = w * 0.1, ye = base - h, ya = ye - roofH, th = Math.max(8, w * 0.07);
  if (o.side) {   // seen a little from the side (most sprites): a darker side wall and the long roof face behind the gable
    const sw = w * o.side;
    body.shapes.push(B(rectPts(cx + w / 2 - 4, ye, cx + w / 2 + sw, base, 3), st(lin([[0, CITY.wallLo], [1, mix(CITY.side, '#0a2f52', 0.3)]], 90), { soft: 1.2 })));
    body.shapes.push(B(dense([[cx, ya + th * 0.5], [cx + sw * 0.9, ya + th * 0.5], [cx + w / 2 + ov + sw, ye + th * 0.3], [cx + w / 2 + ov, ye + th * 0.3]], 10), st(lin([[0, CITY.roof], [1, CITY.side]], 70), { soft: 1.2 })));
    body.shapes.push(B(dense([[cx + w / 2, ye + th * 0.3], [cx + w / 2 + sw, ye + th * 0.3], [cx + w / 2 + sw, ye + th * 1.2], [cx + w / 2, ye + th * 1.2]], 8), st(CITY.edge, { soft: 3, opacity: 0.8 })));
  }
  body.shapes.push(B(rectPts(cx - w / 2, ye - 2, cx + w / 2, base, 3), st(lin([[0, CITY.face], [0.45, CITY.wall], [1, CITY.wallLo]], 90), { soft: 1.2 })));   // wall
  body.shapes.push(B(dense([[cx - w / 2 + 2, ye + 1], [cx, ya + th * 1.4], [cx + w / 2 - 2, ye + 1]], 10), st(lin([[0, CITY.face], [1, CITY.wall]], 90), { soft: 1.2 })));   // gable face
  if (o.chimney) { const chx = cx + w * (o.chimney > 0 ? 0.24 : -0.3), chy = ya + (ye - ya) * 0.42; body.shapes.push(B(rectPts(chx - w * 0.05, chy - roofH * 0.42, chx + w * 0.05, chy + 10, 2), st(lin([[0, CITY.roofHi], [1, CITY.side]], 0), { soft: 1.2 }))); }
  // roof: two thick boards meeting at the apex, lit on the left slope, with a dark shadow line under each
  const slope = (x0, y0, x1, y1, c, sh) => { const dx = x1 - x0, dy = y1 - y0, L0 = Math.hypot(dx, dy), nx = -dy / L0, ny = dx / L0, sg = ny < 0 ? -1 : 1;
    body.shapes.push(B(dense([[x0, y0], [x1, y1], [x1 + nx * sg * th * 0.9, y1 + ny * sg * th * 0.9], [x0 + nx * sg * th * 0.9, y0 + ny * sg * th * 0.9]], 8), st(sh, { soft: 2.5, opacity: 0.85 })));   // shadow under the board
    body.shapes.push(B(dense([[x0, y0], [x1, y1], [x1 - nx * sg * th, y1 - ny * sg * th], [x0 - nx * sg * th, y0 - ny * sg * th]], 8), st(c, { soft: 1 }))); };
  slope(cx - w / 2 - ov, ye + th * 0.3, cx, ya + th * 0.5, lin([[0, CITY.roofHi], [1, CITY.roof]], 0), CITY.edge);
  slope(cx + w / 2 + ov, ye + th * 0.3, cx, ya + th * 0.5, lin([[0, CITY.roof], [1, CITY.side]], 0), CITY.edge);
  for (const [fx, fy, fw, fh] of o.windows || []) cityWindow(wins, cx - w / 2 + fx * w, base - fy * h, fw * w, fh * w, R);
}
// a side wing with a hipped roof (house-07): lower wall to the right of a gable, roof a trapezoid sloping back
function wing(body, wins, R, x0, base, w, h, roofH, o) {
  const ye = base - h; o = o || {};
  body.shapes.push(B(rectPts(x0, ye, x0 + w, base, 3), st(lin([[0, CITY.wall], [1, CITY.wallLo]], 90), { soft: 1.2 })));
  body.shapes.push(B(dense([[x0 - 4, ye + 4], [x0 + w * 0.15, ye - roofH], [x0 + w * 0.8, ye - roofH], [x0 + w + w * 0.12, ye + 4]], 10), st(lin([[0, CITY.roofHi], [0.5, CITY.roof], [1, CITY.side]], 70), { soft: 1.2 })));
  body.shapes.push(B(dense([[x0, ye + 2], [x0 + w + w * 0.1, ye + 2], [x0 + w + w * 0.1, ye + 10], [x0, ye + 10]], 8), st(CITY.edge, { soft: 3, opacity: 0.8 })));
  for (const [fx, fy, fw, fh] of o.windows || []) cityWindow(wins, x0 + fx * w, base - fy * h, fw * w, fh * w, R);
}
// a tower: tall narrow wall, steep pyramid roof with a thick edge, stacked windows
function tower(body, wins, R, cx, base, w, h, roofH, nWin) {
  const ye = base - h, ya = ye - roofH, ov = w * 0.14;
  body.shapes.push(B(rectPts(cx - w / 2, ye, cx + w / 2, base, 3), st(lin([[0, CITY.face], [0.3, CITY.wall], [1, CITY.wallLo]], 90), { soft: 1.2 })));
  body.shapes.push(B(dense([[cx - w / 2 - ov, ye + 6], [cx, ya], [cx + w / 2 + ov, ye + 6]], 10), st(lin([[0, CITY.roofHi], [0.55, CITY.roof], [1, CITY.side]], 0), { soft: 1.2 })));
  body.shapes.push(B(dense([[cx - w / 2, ye + 4], [cx + w / 2, ye + 4], [cx + w / 2, ye + 12], [cx - w / 2, ye + 12]], 8), st(CITY.edge, { soft: 3, opacity: 0.8 })));
  const ww = w * 0.38, wh = ww * 1.35, gap = (h - 40) / Math.max(1, nWin);
  for (let i = 0; i < nWin; i++) cityWindow(wins, cx - ww / 2, ye + 22 + gap * i + (gap - wh) * 0.3, ww, wh, R);
}
export function cityKit(seed, o) {
  o = o || {}; const R = R2(seed, 131), kind = o.kind || CITY_KINDS[((seed | 0) % 5 + 5) % 5], base = 760, cx = 400;
  const back = L('Back buildings'), backWin = L('Back windows'), body = L('Buildings'), wins = L('Windows');
  const W = R.range(300, 360), Hh = W * R.range(0.62, 0.72), rh = W * R.range(0.42, 0.5);
  const two = [[0.12, 0.72, 0.22, 0.27], [0.62, 0.72, 0.22, 0.27]], one = [[0.33, 0.78, 0.34, 0.38]];
  if (kind === 'Cottage') gable(body, wins, R, cx - W * 0.12, base, W * 0.8, Hh, rh * 0.85, { side: R.range(0.25, 0.4), chimney: R() < 0.5 ? 1 : -1, windows: R() < 0.6 ? one : two });
  else if (kind === 'Wing') {
    const gw = W * 0.82; wing(back, backWin, R, cx - gw * 0.15, base, W * 0.85, Hh * 0.95, rh * 0.5, { windows: [[0.45, 0.72, 0.26, 0.3]] });
    gable(body, wins, R, cx - gw * 0.55, base, gw, Hh * 1.05, rh, { windows: [[0.25, 0.8, 0.42, 0.48]] });
  } else if (kind === 'Tower house') {
    tower(back, backWin, R, cx + W * 0.32, base, W * 0.34, Hh * 1.9, W * 0.34, 2);
    gable(body, wins, R, cx - W * 0.14, base, W * 0.72, Hh * 1.0, rh * 0.9, { windows: [[0.15, 0.6, 0.24, 0.32], [0.6, 0.6, 0.24, 0.32]] });
  } else if (kind === 'Tower pair') {
    tower(back, backWin, R, cx + W * 0.26, base, W * 0.3, Hh * 2.1, W * 0.36, 2);
    wing(body, wins, R, cx - W * 0.62, base, W * 0.42, Hh * 0.62, rh * 0.32, { windows: [[0.3, 0.62, 0.36, 0.42]] });
    gable(body, wins, R, cx - W * 0.1, base, W * 0.42, Hh * 0.95, rh * 0.65, { windows: [[0.3, 0.65, 0.4, 0.52]] });
  } else {   // Row: three gables of different heights, the middle one in front
    gable(back, backWin, R, cx - W * 0.42, base, W * 0.5, Hh * 0.8, rh * 0.6, { windows: [[0.3, 0.7, 0.4, 0.45]] });
    gable(back, backWin, R, cx + W * 0.38, base, W * 0.46, Hh * 0.9, rh * 0.62, { side: 0.3, chimney: 1, windows: [[0.3, 0.7, 0.4, 0.45]] });
    gable(body, wins, R, cx, base, W * 0.6, Hh * 1.1, rh * 0.75, { windows: [[0.14, 0.7, 0.28, 0.34], [0.58, 0.7, 0.28, 0.34]] });
  }
  const shade = L('Back shade', { clip: 'layer' }); shade.shapes.push(B(rectPts(0, 0, 800, 800, 4), st(CITY.wallLo, { opacity: 0.35 })));   // buildings behind sit a step darker
  const cut = L('Ground cut', { blend: 'destination-out' }); cut.shapes.push(B(dense([[-300, base], [1100, base], [1100, base + 300], [-300, base + 300], [-300, base]], 30), st('#000')));
  return doc('Kit · City ' + kind + ' #' + seed, 800, 800, [400, base], [back, shade, backWin, body, wins, cut]);
}

export const KITS = { Hill: hillKit, Bush: bushKit, Grass: grassKit, Daisy: flowerKit, Rock: rockKit, Cloud: cloudKit, Star: starKit, Glow: glowKit, Moon: moonKit, City: cityKit };
