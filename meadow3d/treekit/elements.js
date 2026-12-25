// The other meadow elements, drawn from the reference sheets (meadow/sheet/parts-sheet.png, elements.png) as layered
// shapes built in stages: big dark shapes first, smaller brighter ones on top, light from the top-left.
// Every function returns a DrawKit document; seed variation comes from each shape's jit.
import { rng, uid, mix, clone, storybookStyle } from './engine.js';
import { strandTrunk } from './strandtrunk.js';
import LEFT_TRUNK from './trunk-left.js';
import RIGHT_TRUNK from './trunk-right.js';
import { KITS, BUSH_KINDS, STAR_KINDS, MOON_PHASES, CITY_KINDS } from './kits.js';

const L = (name, stage, extra) => Object.assign({ id: uid(), name, stage, visible: true, locked: false, opacity: 1, blend: 'source-over', clip: false, fade: { top: 0, bottom: 0 }, jit: {}, shapes: [] }, extra || {});
const st = (fill, x) => Object.assign({ fill: typeof fill === 'string' ? { kind: 'solid', c: fill } : fill, bands: [], gloss: [], fade: { top: 0, bottom: 0 }, opacity: 1 }, x || {});
const lin = (c0, c1, angle, a0, a1) => ({ kind: 'linear', c0, c1, angle: angle == null ? 90 : angle, a0: a0 == null ? 1 : a0, a1: a1 == null ? 1 : a1 });
const rad = (c0, c1, a0, a1, x, y, r) => ({ kind: 'radial', c0, c1, a0: a0 == null ? 1 : a0, a1: a1 == null ? 0 : a1, x: x == null ? 0.5 : x, y: y == null ? 0.5 : y, r: r == null ? 1 : r });
const E = (cx, cy, rx, ry, style, rot, jit) => ({ id: uid(), type: 'ellipse', cx, cy, rx, ry: ry || rx, rot: rot || 0, style, jit: jit || { p: 3, s: 0.05, l: 0.02 } });
const B = (pts, style, jit) => ({ id: uid(), type: 'blob', pts: pts.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]), style, jit: jit || { p: 2 } });
const S = (pts, style, taper, caps, jit) => ({ id: uid(), type: 'stroke', pts: pts.map((p) => p.map((v) => Math.round(v * 10) / 10)), taper: taper || [0, 0], caps: caps || ['round', 'round'], style, jit: jit || { p: 2 } });
const doc = (name, w, h, anchor, stages, layers) => ({ v: 1, name, w, h, anchor, bg: '#1d2b4a', stages, layers });

// night-blue look shared with the oak crown: lit colour a little minty, shade colour pulled toward deep blue-green
export const nightGreen = (c0, c1, k) => [mix(c0, '#8fd6b4', 0.22 * (k == null ? 1 : k)), mix(mix(c1, '#0b6a45', 0.35), '#1b3d6b', 0.45 * (k == null ? 1 : k))];

// straight-edged polygon as a blob: extra points along each edge keep the smooth curve nearly straight, corners stay a little soft
function poly(pts, n) {
  n = n || 8; const out = [];
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; for (let k = 0; k < n; k++) { const t = k / n; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }
  return out;
}
function roundRect(x, y, w, h, r) {
  const out = [], arc = (cx, cy, a0) => { for (let k = 0; k <= 6; k++) { const a = a0 + k / 6 * Math.PI / 2; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
  const edge = (x0, y0, x1, y1) => { const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 25)); for (let k = 1; k < n; k++) out.push([x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n]); };
  arc(x + w - r, y + r, -Math.PI / 2); edge(x + w, y + r, x + w, y + h - r); arc(x + w - r, y + h - r, 0); edge(x + w - r, y + h, x + r, y + h);
  arc(x + r, y + h - r, Math.PI / 2); edge(x, y + h - r, x, y + r); arc(x + r, y + r, Math.PI); edge(x + r, y, x + w - r, y);
  return out;
}
// outline of a union of circles, read along rays from (cx,cy); below `base` (if given) the outline is the flat line y = base
function union(circles, cx, cy, base, n) {
  n = n || 96; const pts = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a); let best = 0;
    for (const [x, y, r] of circles) { const ox = x - cx, oy = y - cy, b = ox * dx + oy * dy, c = ox * ox + oy * oy - r * r, d = b * b - c; if (d >= 0) best = Math.max(best, b + Math.sqrt(d)); }
    let px = cx + dx * best, py = cy + dy * best;
    if (base != null && py > base) { if (dy <= 0.001) continue; const t = (base - cy) / dy; px = cx + dx * t; py = base; }
    pts.push([px, py]);
  }
  return pts;
}
// a 4-point sparkle (astroid), sharpened by power p
function sparkle(cx, cy, rx, ry, p, rot) {
  const pts = [], c = Math.cos(rot || 0), s = Math.sin(rot || 0);
  for (let i = 0; i < 64; i++) { const t = i / 64 * Math.PI * 2, u = Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** p * rx, v = Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** p * ry; pts.push([cx + u * c - v * s, cy + u * s + v * c]); }
  return pts;
}
const spiral = (cx, cy, r, turns, w, a0) => Array.from({ length: Math.round(turns * 10) + 1 }, (_, i) => { const t = i / 10, a = (a0 || 0) + t * Math.PI * 2, rr = r * (0.15 + 0.85 * t / turns); return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, w]; });

/* ---------------- bushes ---------------- */
// clump = a circle with a diagonal gradient (lit top-left), a faint lighter lobe toward the light and a thin lit rim
function clump(x, y, r, c0, c1, tier, look) {
  if (look !== 'Plain') [c0, c1] = nightGreen(c0, c1);
  const bands = [{ c: mix(c0, '#f2ff7a', 0.45), a: tier === 'back' ? 0.25 : 0.5, mode: 'out', dx: 0.025, dy: 0.035, s: 1 }];
  if (tier !== 'back') bands.unshift({ c: mix(c0, '#e9ff70', 0.25), a: 0.16, mode: 'in', dx: -0.14, dy: -0.18, s: 0.8 });
  return E(x, y, r, r * 0.96, st(lin(c0, c1, 52), { bands, soft: 0.4 }), 0, { p: 4, s: 0.05, l: 0.02 });
}
const BUSHES = {
  // [tier, x, y, r, lit, shade] read from the sheet's bushes, scaled to an 800 doc
  'Round bush': [['back', 255, 520, 95, '#4fb52e', '#147a3e'], ['back', 545, 520, 95, '#3aa833', '#0e7040'], ['back', 400, 545, 120, '#3aa833', '#0e7040'],
    ['mid', 330, 380, 105, '#9ad624', '#2a9a3a'], ['mid', 480, 395, 100, '#6cc52a', '#1f8e40'], ['mid', 220, 470, 85, '#86d026', '#259a3c'], ['mid', 585, 470, 85, '#5bbd2c', '#178a42'],
    ['front', 400, 455, 95, '#78cc28', '#1f9440'], ['front', 300, 530, 70, '#5fbf2c', '#188c42'], ['front', 505, 530, 75, '#52b62e', '#13853f']],
  'Big bush': [['back', 560, 430, 115, '#57bd2c', '#14883e'], ['back', 250, 470, 100, '#7fcd27', '#1f9640'],
    ['mid', 400, 330, 135, '#c2e620', '#4cb233'], ['mid', 220, 450, 95, '#b5e121', '#3fae35'], ['mid', 545, 340, 95, '#86d126', '#2a9e3a'],
    ['front', 560, 500, 105, '#7ccc27', '#1e9440'], ['front', 360, 500, 100, '#8fd425', '#28a03d'], ['front', 440, 595, 70, '#6cc62a', '#1a9040']],
};
export function bushEl(kind, look) {
  kind = kind || 'Round bush'; const C = BUSHES[kind];
  const shade = L('Contact shade', 0), back = L('Back clumps', 0, { jit: { p: 3 } }), mid = L('Mid clumps', 1, { jit: { p: 3 } }), front = L('Front clumps', 2, { jit: { p: 2 } });
  const tiers = { back, mid, front };
  for (const [t, x, y, r, c0, c1] of C) tiers[t].shapes.push(clump(x, y, r, c0, c1, t, look));
  const bot = Math.max(...C.map((c) => c[2] + c[3]));
  shade.shapes.push(E(400, bot - 8, 300, 30, st(rad('#0a1f2a', '#0a1f2a', 0.55, 0), {}), 0, { p: 4 }));
  return doc(kind + (look === 'Plain' ? ' · plain' : ''), 800, 760, [400, bot], ['Back', 'Middle', 'Front'], [shade, back, mid, front]);
}
// flat bush, measured from Christian's example (427x269 px, doc = (x-214)*1.8+400, (y-245)*1.8+600):
// one soft silhouette (rounded skirt + bumps) in a diagonal gradient, lime top-left -> teal right; a darker band along
// the bottom; lit tops on the upper-left bumps; a cool shade over the right; mid-tone scalloped clusters in the middle
// (smaller clumps seen through the front ones); fans of 2-3 pale almond leaves; a few small glints on the lit bump
const leaf = (x, y, len, a, w) => { const c = Math.cos(a), s = Math.sin(a), P = (u, v) => [x + c * u - s * v, y + s * u + c * v];
  return [P(0, 0), P(len * 0.25, -w * 0.4), P(len * 0.6, -w * 0.5), P(len, 0), P(len * 0.6, w * 0.5), P(len * 0.25, w * 0.4)]; };
const FB = (x, y) => [(x - 214) * 1.8 + 400, (y - 245) * 1.8 + 600];
export const FLAT_BUSH_KINDS = {
  // skirt [x0,x1,top,bottom] ; bumps [x,y,r] ; clusters [[x,y,r]...] ; fans [x,y,[angles deg]] ; all in example px
  'Classic': { skirt: [28, 400, 160, 242], front: [[78, 180, 28], [128, 186, 30], [182, 188, 30], [236, 182, 26]], bumps: [[98, 132, 41], [196, 102, 64], [297, 106, 41], [345, 144, 22], [70, 172, 30]],
    clusters: [[[175, 160, 22], [200, 150, 20], [222, 162, 22], [205, 178, 20], [180, 180, 18]], [[262, 150, 20], [285, 140, 18], [300, 160, 20], [280, 178, 20], [255, 172, 16]]],
    fans: [[180, 100, [-90, -150, -30]], [140, 146, [-75, -165, 140]], [262, 128, [-95, -20]]] },
  'Wide and low': { skirt: [10, 418, 172, 242], bumps: [[70, 150, 34], [150, 128, 46], [240, 120, 50], [325, 135, 40], [385, 160, 26]],
    clusters: [[[130, 172, 18], [152, 162, 18], [172, 174, 18], [150, 186, 16]], [[250, 160, 20], [272, 150, 18], [292, 165, 20], [268, 182, 18]]],
    fans: [[150, 128, [-90, -150, -30]], [240, 122, [-80, -140]], [80, 160, [-100, -40]]] },
  'Tall dome': { skirt: [50, 378, 168, 242], bumps: [[110, 145, 38], [214, 96, 78], [318, 140, 36], [350, 165, 20]],
    clusters: [[[185, 165, 22], [210, 152, 22], [238, 165, 22], [212, 182, 20]]],
    fans: [[205, 92, [-90, -150, -30]], [120, 148, [-100, -160]], [300, 140, [-80, -20]]] },
  'Two humps': { skirt: [24, 404, 165, 242], bumps: [[130, 112, 56], [290, 118, 54], [210, 140, 34], [55, 168, 28], [370, 160, 26]],
    clusters: [[[115, 168, 20], [140, 158, 20], [160, 172, 18], [135, 184, 18]], [[275, 165, 20], [300, 156, 20], [318, 172, 18], [292, 186, 18]]],
    fans: [[128, 110, [-90, -150, -30]], [292, 116, [-95, -35]], [210, 142, [-110, -60]]] },
  'Lumpy': { skirt: [30, 398, 165, 242], bumps: [[80, 140, 34], [140, 112, 42], [208, 98, 46], [272, 108, 42], [330, 132, 34], [372, 160, 22]],
    clusters: [[[150, 160, 18], [172, 150, 18], [190, 165, 18], [168, 180, 16]], [[240, 158, 18], [262, 150, 18], [280, 165, 18], [256, 180, 16]]],
    fans: [[140, 112, [-90, -150, -30]], [210, 96, [-80, -140, -20]], [80, 145, [-100, -160]]] },
  'Small round': { skirt: [80, 348, 170, 242], bumps: [[140, 142, 40], [214, 116, 58], [290, 140, 40], [110, 175, 26], [320, 175, 26]],
    clusters: [[[195, 168, 20], [218, 158, 20], [238, 172, 18], [214, 186, 18]]],
    fans: [[208, 112, [-90, -150, -30]], [140, 146, [-100, -40]]] },
};
export function flatBush(kind, look) {
  kind = kind || 'Classic'; const K = FLAT_BUSH_KINDS[kind] || FLAT_BUSH_KINDS.Classic, R = rng(7 + kind.length);
  // example colours: lit top-left, mid, teal shade, bottom band, cluster tone, leaf
  let C = { lit: '#9cc65c', mid: '#73aa58', teal: '#47805f', band: '#4a8358', clu: '#64a056', leaf: '#a8d26b', glint: '#b5da7e' };
  if (look === 'Night') C = Object.fromEntries(Object.entries(C).map(([k, v]) => [k, mix(v, '#1f5f66', 0.2)]));
  const P = (x, y) => FB(x, y), r9 = (r) => r * 1.8;
  const [sx0, sx1, st0, sb] = K.skirt, [X0, T] = P(sx0, st0), [X1, Bt] = P(sx1, sb), H = Bt - T;
  const bumps = K.bumps.map(([x, y, r]) => [...P(x, y), r9(r)]);
  const skirtL = L('Skirt', 0), front = L('Front clumps', 1, { jit: { p: 2 } }), sil = L('Bumps', 0), band = L('Bottom band', 0, { clip: 'stack' }), shade = L('Cool shade', 1, { clip: 'stack' }), tops = L('Lit tops', 1, { clip: 'stack' });
  const clu = L('Mid clusters', 2, { clip: 'stack' }), leaves = L('Leaf fans', 3, { clip: 'stack' }), glints = L('Glints', 3, { clip: 'stack' });
  // silhouette: skirt + bumps, one shape (union read from a point inside the skirt), flat bottom
  const skirtCircles = []; for (let x = X0 + H / 2; x <= X1 - H / 2 + 0.1; x += 6) skirtCircles.push([x, T + H / 2, H / 2]);
  skirtL.shapes.push(B(roundRect(X0, T, X1 - X0, H, H / 2), st(lin(mix(C.band, C.mid, 0.35), C.teal, 10), { soft: 0.8 }), { p: 0 }));
  const byX = bumps.slice().sort((a, b) => a[0] - b[0]);   // filler through the bump centres: no gaps between bumps and skirt
  sil.shapes.push(B(poly([[X0 + H * 0.6, T + H * 0.55], ...byX.map(([x, y, r]) => [x, y + r * 0.15]), [X1 - H * 0.6, T + H * 0.55]], 6), st(lin(C.mid, C.teal, 20), { soft: 0.8 }), { p: 0 }));
  for (const [x, y, r] of bumps.slice().sort((a, b) => b[0] - a[0])) {     // back bumps, right (shaded) first so the lit left ones overlap them
    const u = Math.max(0, Math.min(1, (x - X0) / (X1 - X0)));
    sil.shapes.push(E(x, y, r, r * 0.97, st(lin(mix(C.lit, C.teal, Math.max(0, u * 1.3 - 0.25)), mix(C.mid, C.teal, Math.min(1, 0.3 + u)), 50), { soft: 0.8 }), 0, { p: 2, s: 0.04 }));
  }
  band.shapes.push(B(roundRect(X0 - 10, T + H * 0.55, X1 - X0 + 20, H, 10), st(lin(C.band, C.band, 90, 0, 0.6), { soft: 8 }), { p: 0 }));
  const row = K.front || Array.from({ length: 4 }, (_, i) => [sx0 + 48 + i * (sx1 - sx0) * 0.15, st0 + 18 + (i % 2) * 4, 26 + (i % 2) * 4]);
  for (const [x, y, r] of row) {             // lower front clumps: lighter on the left, their round bottoms show against the darker skirt
    const [px, py] = P(x, y), u = (px - X0) / (X1 - X0);
    front.shapes.push(E(px, py, r9(r), r9(r) * 0.95, st(lin(mix(C.lit, C.mid, 0.45 + u), mix(C.mid, C.teal, 0.2 + u), 60), { soft: 2.5 }), 0, { p: 3, s: 0.06 }));
  }
  shade.shapes.push(E(X1 - (X1 - X0) * 0.12, T - 30, (X1 - X0) * 0.28, H * 2.2, st(C.teal, { opacity: 0.75, soft: 40 }), 0, { p: 4 }));
  for (const [x, y, r] of bumps.slice().sort((a, b) => a[0] - b[0])) {       // each bump lit on its top-left, fading toward the right
    const lit = 1 - (x - X0) / (X1 - X0);
    tops.shapes.push(E(x - r * 0.15, y - r * 0.2, r * 0.8, r * 0.72, st(lin(mix(C.lit, '#c8e47a', 0.2), C.mid, 70, 1, 0), { opacity: 0.35 + 0.5 * lit, soft: 8 }), -0.3, { p: 3, s: 0.05 }));
  }
  for (const g of K.clusters) {                // scalloped clumps of the mid tone, a bit see-through, soft-edged
    const cs = g.map(([x, y, r]) => [...P(x, y), r9(r)]), cx = cs.reduce((s, c) => s + c[0], 0) / cs.length, cy = cs.reduce((s, c) => s + c[1], 0) / cs.length;
    const right = (cx - X0) / (X1 - X0) > 0.6;
    clu.shapes.push(B(union(cs, cx, cy, null, 120), st(lin(mix(C.clu, C.lit, 0.25), right ? mix(C.clu, C.teal, 0.5) : C.clu, 60), { opacity: 0.55, soft: 2.5 }), { p: 3 }));
  }
  for (const [x, y, angs] of K.fans) {         // fans of pale almond leaves spreading from a point
    const [fx, fy] = P(x, y);
    for (const a of angs) { const t = a * Math.PI / 180, len = 44 + R() * 6; leaves.shapes.push(B(leaf(fx + Math.cos(t) * 10, fy + Math.sin(t) * 10, len, t, 23), st(C.leaf, { opacity: 0.85, soft: 1.2 }), { p: 2, r: 6 })); }
  }
  const [lx, ly, lr] = bumps[0];
  for (let i = 0; i < 4; i++) glints.shapes.push(E(lx - lr * (0.2 + 0.4 * R()), ly - lr * (0.1 + 0.5 * R()), 6 + R() * 6, 4 + R() * 3, st(C.glint, { opacity: 0.45, soft: 2 }), -0.6, { p: 3 }));
  return doc('Flat bush' + (kind !== 'Classic' ? ' · ' + kind.toLowerCase() : '') + (look === 'Night' ? ' · night' : ''), 800, 700, [400, Bt], ['Silhouette', 'Light and shade', 'Clusters', 'Leaves'], [skirtL, sil, band, front, shade, tops, clu, leaves, glints]);
}

/* ---------------- grass and daisies ---------------- */
// one grass blade, as in the example: a wide base on the common ground line, both edges bending toward a pointed tip,
// the outer edge rounder than the inner one; dark green at the root, lime toward the tip, a lighter left edge
const qb = (a, c, b, n) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; });
function blade(bx, bw, tx, ty, base, lit, dark, k) {
  // a brush stroke along a curved centre line: starts straight up from a flat cut on the ground, bends out to the tip
  const h = base - ty, c = [bx + (tx - bx) * 0.08, base - h * 0.7], ws = [0.9, 0.82, 0.66, 0.46, 0.24, 0.02];
  const pts = qb([bx, base + 3], c, [tx, ty], 6).map((p, i) => [p[0], p[1], bw * ws[i]]);
  return S(pts, st(lin(mix(lit, '#e6ff9a', 0.1 * (k || 0)), dark, 90), { soft: 0.5, bands: [{ c: mix(lit, '#eaffa8', 0.35), a: 0.25, mode: 'out', dx: 0.25, dy: 0, s: 1 }] }), [0, 0.45], ['flat', 'round'], { p: 2, r: 3, s: 0.05 });
}
// blades read from the example (view px of the 2x crop; doc = view + offset), back blades first
export const GRASS_KINDS = {
  'Tall grass': { off: [170, 255], lit: '#93d35c', dark: '#3b8c48', blades: [[110, 50, 50, 245, 1], [355, 50, 412, 265, 1], [150, 60, 62, 158, 0], [320, 55, 388, 200, 0], [270, 60, 345, 120, 0], [205, 75, 120, 62, 0]] },
  'Short grass': { off: [-275, 255], lit: '#72b45a', dark: '#2f7d55', blades: [[580, 45, 535, 272, 1], [760, 45, 815, 262, 1], [615, 55, 575, 228, 0], [715, 55, 785, 190, 0], [665, 65, 612, 138, 0]] },
  'Meadow grass': { off: [170, 255], lit: '#6fd23e', dark: '#1f8a3a', blades: [[110, 50, 50, 245, 1], [355, 50, 412, 265, 1], [150, 60, 62, 158, 0], [320, 55, 388, 200, 0], [270, 60, 345, 120, 0], [205, 75, 120, 62, 0], [240, 50, 300, 60, 1]] },
  'Grass patch': { off: [0, 0], lit: '#88cc5a', dark: '#35864d', blades: [[230, 44, 170, 520, 1], [575, 44, 640, 525, 1], [290, 52, 215, 430, 1], [520, 52, 600, 445, 1], [350, 60, 300, 330, 0], [455, 60, 520, 360, 0], [405, 66, 380, 280, 0], [250, 40, 205, 500, 0], [560, 40, 615, 505, 0]] },
};
export function grassTuft(kind, look) {
  kind = GRASS_KINDS[kind] ? kind : 'Tall grass'; const K = GRASS_KINDS[kind], [ox, oy] = K.off, base = 600;
  let { lit, dark } = K; if (look === 'Night') [lit, dark] = nightGreen(lit, dark, 0.5);
  const back = L('Back blades', 0), front = L('Front blades', 1);
  for (const [bx, bw, tx, ty, isBack] of K.blades) {
    const cx0 = K.blades.reduce((s, q) => s + q[0], 0) / K.blades.length, bxx = cx0 + (bx - cx0) * 0.9;   // bases overlap into one solid clump
    const sh = blade(bxx + ox, bw * 1.12, tx + ox, ty + (kind === 'Grass patch' ? 0 : oy), base, isBack ? mix(lit, dark, 0.3) : lit, isBack ? mix(dark, '#173f33', 0.25) : dark, isBack ? 0 : 1);
    (isBack ? back : front).shapes.push(sh);
  }
  return doc(kind + (look === 'Night' ? ' · night' : ''), 800, 700, [400, base], ['Back blades', 'Front blades'], [back, front]);
}

// daisy as in the example: five round spoon petals almost touching, cream white with a soft grey shade toward the
// bottom-right, a small golden centre with a darker rim; on a stem, a thin curved stalk with two broad pointed leaves
function daisyHead(cx, cy, r, R) {
  const out = [];
  for (let k = 0; k < 5; k++) {
    const a = -Math.PI / 2 + k * Math.PI * 2 / 5 + R.sym(0.08);
    out.push(E(cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62, r * 0.45, r * 0.4, st(lin('#fbf9f1', '#d9d5c9', 55), { soft: 0.6, bands: [{ c: '#bdb9ae', a: 0.45, mode: 'out', dx: -0.05, dy: -0.06, s: 1 }] }), a, { p: 1, r: 4, s: 0.04 }));
  }
  out.push(E(cx, cy, r * 0.29, r * 0.29, st(rad('#f8d257', '#e2a52c', 1, 1, 0.4, 0.38, 1.1), { soft: 0.5, bands: [{ c: '#c9861a', a: 0.6, mode: 'out', dx: -0.08, dy: -0.1, s: 1 }, { c: '#fff0a0', a: 0.45, mode: 'in', dx: -0.3, dy: -0.35, s: 0.45 }] }), 0, { p: 0 }));
  return out;
}
function stemLeaf(x, y, len, a, w, lit, dark) {
  const c = Math.cos(a), s = Math.sin(a), P = (u, v) => [x + c * u - s * v, y + s * u + c * v];
  return B([P(0, 0), P(len * 0.2, -w * 0.45), P(len * 0.55, -w * 0.5), P(len, 0), P(len * 0.55, w * 0.42), P(len * 0.2, w * 0.35)], st(lin(lit, dark, 70), { soft: 0.5, bands: [{ c: mix(lit, '#c8f08a', 0.4), a: 0.35, mode: 'out', dx: 0.1, dy: 0.25, s: 1 }] }), { p: 2, r: 5 });
}
export const DAISY_KINDS = {
  // heads [x, y, r, stem?]; stem leaves [stem index, height fraction, side, len]
  'Daisy': { heads: [[400, 400, 120, 0]] },
  'Daisy group': { heads: [[400, 300, 80, 0], [260, 447, 48, 0], [594, 408, 52, 0]] },
  'Daisy with stem': { heads: [[400, 374, 80, 1]], leaves: [[0, 0.62, -1, 140], [0, 0.5, 1, 155]] },
  'Daisy on stalk': { heads: [[400, 374, 80, 1]] },
  'Daisy pair': { heads: [[320, 428, 53, 1], [500, 295, 80, 1]], leaves: [[1, 0.6, -1, 125], [1, 0.48, 1, 165]] },
};
export function daisy(kind) {
  if (kind === true) kind = 'Daisy with stem'; if (!DAISY_KINDS[kind]) kind = 'Daisy';
  const K = DAISY_KINDS[kind], R = rng(31 + kind.length), base = 650, hasStem = K.heads.some((h) => h[3]);
  const stems = L('Stems and leaves', 0), petals = L('Flowers', 1);
  K.heads.forEach(([x, y, r, s], i) => {
    if (s) {
      const bend = (i % 2 ? 12 : -10);
      stems.shapes.push(S([[x, y + r * 0.2, 9], [x + bend, (y + base) / 2, 9], [x - bend * 0.3, base, 10]], st(lin('#4ba458', '#2a7444', 0)), [0, 0], ['round', 'flat']));
    }
    petals.shapes.push(...daisyHead(x, y, r, R));
  });
  for (const [hi, t, side, len] of K.leaves || []) {
    const [x, y] = K.heads[hi], sy = y + (base - y) * t, a = side < 0 ? Math.PI + 0.8 : -0.8;
    stems.shapes.push(stemLeaf(x + side * 3, sy + len * 0.45, len, a, len * 0.46, side < 0 ? '#5cb35e' : '#4aa357', '#256b40'));
  }
  return doc(kind, 800, 760, [400, hasStem ? base : 560], ['Stems', 'Flowers'], [stems, petals]);
}

// rock pair as in the example: one soft outline, then flat stone planes read from the example's value regions
// (8 grey values, each region simplified to a few straight edges, darkest first, so lighter planes sit on top);
// big pale planes on top where the light hits, mid greys on the sides, darker planes low and on the right
const ROCK = {"big":[[322.0,284.9],[317.2,285.7],[312.4,286.8],[307.6,288.0],[302.8,288.8],[298.0,289.5],[293.2,290.6],[288.4,292.2],[283.6,293.4],[278.8,294.7],[274.0,296.5],[269.2,298.1],[264.4,299.9],[259.6,301.9],[254.8,303.7],[250.0,305.8],[245.2,307.8],[240.4,310.2],[235.6,312.7],[230.8,315.1],[226.0,317.5],[221.2,320.2],[216.4,322.9],[211.6,325.9],[206.8,329.4],[202.0,332.8],[197.2,336.4],[192.4,340.5],[187.6,344.6],[182.8,349.1],[178.4,353.3],[174.2,357.7],[169.6,362.4],[164.8,367.2],[160.4,372.0],[156.3,376.8],[152.4,381.6],[148.7,386.4],[145.1,391.2],[141.3,396.0],[137.8,400.8],[134.6,405.6],[131.6,410.4],[128.6,415.2],[125.8,420.0],[123.1,424.8],[120.7,429.6],[118.3,434.4],[116.1,439.2],[113.8,444.0],[111.7,448.8],[109.7,453.6],[108.2,458.4],[106.5,463.2],[104.9,468.0],[103.7,472.8],[102.7,477.6],[101.4,482.4],[100.3,487.2],[99.4,492.0],[98.7,496.8],[98.0,501.6],[97.1,506.4],[96.2,511.2],[95.4,516.0],[95.1,520.8],[94.7,525.6],[94.1,530.4],[94.0,535.2],[93.6,540.0],[93.2,544.8],[93.5,549.6],[94.3,554.4],[95.6,559.2],[97.7,564.0],[100.8,568.4],[104.9,572.4],[109.6,575.9],[114.4,578.7],[119.2,580.8],[124.0,582.8],[128.8,584.6],[133.6,586.1],[138.4,587.6],[143.2,588.9],[148.0,590.0],[152.8,591.2],[157.6,592.4],[162.4,593.3],[167.2,594.2],[172.0,595.2],[176.8,596.2],[181.6,597.0],[186.4,597.6],[191.2,598.1],[196.0,598.8],[200.8,599.6],[205.6,600.6],[210.4,601.2],[215.2,601.7],[220.0,602.3],[224.8,602.5],[229.6,603.2],[234.4,604.4],[239.2,605.6],[244.0,606.0],[248.8,606.4],[253.6,607.0],[258.4,607.3],[263.2,607.7],[268.0,608.3],[272.8,608.4],[277.6,608.4],[282.4,608.4],[287.2,608.4],[292.0,608.4],[296.8,608.3],[301.6,607.7],[306.4,607.3],[311.2,607.1],[316.0,606.5],[320.8,606.1],[325.6,605.8],[330.4,604.9],[335.2,603.8],[340.0,602.9],[344.8,602.3],[349.6,601.7],[354.4,600.9],[359.2,599.7],[364.0,598.5],[368.8,597.6],[373.6,596.6],[378.4,595.7],[383.2,594.9],[388.0,593.9],[392.8,592.8],[397.6,591.8],[402.4,591.0],[407.2,590.5],[412.0,590.4],[416.8,590.4],[421.6,590.6],[426.4,591.2],[431.2,591.6],[436.0,591.7],[440.8,592.3],[445.6,592.7],[450.4,592.8],[455.2,592.8],[460.0,592.9],[464.8,593.3],[469.6,593.9],[474.4,593.9],[479.2,593.5],[484.0,592.9],[488.8,592.8],[493.6,592.8],[498.4,592.4],[503.2,591.8],[508.0,591.1],[512.8,590.2],[517.6,589.3],[522.4,588.5],[527.2,587.5],[532.0,586.3],[536.8,585.1],[541.6,584.6],[546.4,585.1],[551.2,586.5],[556.0,588.0],[560.8,588.9],[565.6,589.3],[570.4,589.9],[575.2,590.3],[580.0,590.4],[584.8,590.6],[589.6,591.2],[594.4,591.6],[599.2,592.1],[604.0,592.7],[608.8,592.8],[613.6,592.8],[618.4,593.2],[623.2,593.8],[628.0,594.0],[632.8,594.0],[637.6,594.0],[642.4,594.0],[647.2,594.0],[652.0,594.0],[656.8,594.0],[661.6,594.0],[666.4,594.0],[671.2,594.0],[676.0,594.0],[680.8,593.9],[685.6,593.3],[690.4,592.5],[695.2,591.5],[700.0,590.4],[704.8,589.4],[709.6,588.2],[714.4,586.3],[719.2,583.8],[723.7,580.4],[727.2,576.0],[729.2,571.2],[729.9,566.4],[730.0,561.6],[729.9,556.8],[729.3,552.0],[728.1,547.2],[726.9,542.4],[725.6,537.6],[724.3,532.8],[723.0,528.0],[721.8,523.2],[720.3,518.4],[718.2,513.6],[716.2,508.8],[713.9,504.0],[711.3,499.2],[708.6,494.5],[705.9,490.3],[702.8,485.9],[698.7,481.2],[694.0,476.6],[689.2,472.5],[684.4,468.4],[679.6,464.7],[674.8,461.4],[670.0,458.5],[665.2,456.0],[660.4,453.7],[655.6,452.0],[650.8,450.3],[646.0,448.6],[641.2,447.3],[636.4,445.9],[631.6,444.5],[626.8,444.0],[622.0,444.1],[617.2,444.6],[612.4,446.2],[607.6,447.9],[602.8,450.0],[598.0,452.4],[593.2,455.0],[588.4,457.7],[583.6,460.2],[578.8,462.8],[574.0,465.2],[569.7,465.2],[567.0,461.9],[565.5,457.2],[563.8,452.4],[562.4,447.6],[560.6,442.8],[558.7,438.0],[557.1,433.2],[555.2,428.4],[553.4,423.6],[551.5,418.8],[549.6,414.0],[547.8,409.2],[545.7,404.4],[543.4,399.6],[541.0,394.8],[538.6,390.0],[535.9,385.2],[533.0,380.4],[529.9,375.6],[526.2,370.8],[522.4,366.0],[518.8,361.2],[514.8,356.4],[510.6,351.7],[506.6,347.3],[502.6,343.1],[498.3,338.4],[493.6,333.7],[488.8,329.7],[484.0,326.2],[479.2,323.0],[474.4,319.8],[469.6,316.8],[464.8,314.0],[460.0,311.2],[455.2,308.6],[450.4,306.3],[445.6,304.0],[440.8,301.8],[436.0,299.8],[431.2,297.9],[426.4,295.9],[421.6,294.2],[416.8,292.7],[412.0,291.0],[407.2,289.5],[402.4,288.5],[397.6,287.3],[392.8,285.9],[388.0,284.8],[383.2,284.4],[378.4,284.4],[373.6,284.4],[368.8,284.4],[364.0,284.4],[359.2,284.4],[354.4,284.4],[349.6,284.4],[344.8,284.4],[340.0,284.4],[335.2,284.4],[330.4,284.4],[325.6,284.5]],"small":[[616.0,445.0],[611.2,446.6],[606.4,448.4],[601.6,450.6],[596.8,453.0],[592.1,455.7],[588.1,459.0],[585.1,463.3],[582.8,468.0],[580.7,472.8],[578.5,477.6],[576.4,482.4],[574.3,487.2],[572.0,492.0],[569.9,496.8],[567.8,501.6],[566.2,506.4],[565.6,511.2],[565.6,516.0],[565.6,520.8],[565.6,525.6],[565.6,530.4],[565.6,535.2],[565.6,540.0],[565.6,544.8],[565.6,549.6],[565.6,554.4],[565.6,559.2],[565.6,564.0],[565.6,568.8],[565.6,573.6],[565.6,578.4],[565.7,583.1],[566.5,587.2],[569.5,589.4],[574.0,590.3],[578.8,590.4],[583.6,590.5],[588.4,591.1],[593.2,591.6],[598.0,592.0],[602.8,592.6],[607.6,592.8],[612.4,592.8],[617.2,593.0],[622.0,593.6],[626.8,594.0],[631.6,594.0],[636.4,594.0],[641.2,594.0],[646.0,594.0],[650.8,594.0],[655.6,594.0],[660.4,594.0],[665.2,594.0],[670.0,594.0],[674.8,594.0],[679.6,593.9],[684.4,593.5],[689.2,592.7],[694.0,591.7],[698.8,590.7],[703.6,589.7],[708.4,588.6],[713.2,586.9],[718.0,584.4],[722.6,581.4],[726.5,577.1],[728.9,572.4],[729.8,567.6],[730.0,562.8],[730.0,558.0],[729.6,553.2],[728.4,548.4],[727.2,543.6],[725.9,538.8],[724.7,534.0],[723.3,529.2],[722.1,524.4],[720.8,519.6],[718.7,514.8],[716.7,510.0],[714.5,505.2],[712.0,500.4],[709.3,495.7],[706.6,491.3],[703.7,487.1],[699.8,482.4],[695.2,477.7],[690.4,473.5],[685.6,469.4],[680.8,465.5],[676.0,462.2],[671.2,459.2],[666.4,456.6],[661.6,454.3],[656.8,452.4],[652.0,450.8],[647.2,449.0],[642.4,447.6],[637.6,446.3],[632.8,444.8],[628.0,444.1],[623.2,444.0],[618.4,444.4]],"planes":[{"lv":1,"small":0,"c":"#54575e","pts":[[194.8,600.0],[312.4,608.4],[403.6,590.4],[566.8,590.4],[566.8,517.2],[552.4,567.6],[526.0,547.2],[454.0,562.8],[428.8,536.4],[420.4,494.4],[401.2,500.4],[388.0,536.4],[346.0,492.0],[323.2,483.6],[274.0,482.4],[252.4,531.6],[252.4,543.6],[276.4,555.6],[269.2,567.6],[271.6,585.6],[259.6,585.6],[264.4,566.4],[254.8,550.8],[242.8,550.8],[238.0,577.2],[222.4,586.8],[194.8,588.0]]},{"lv":1,"small":1,"c":"#53565c","pts":[[572.8,483.6],[563.2,511.2],[563.2,590.4],[617.2,592.8],[617.2,580.8],[608.8,576.0],[619.6,561.6],[611.2,522.0],[593.2,492.0]]},{"lv":1,"small":1,"c":"#575a60","pts":[[650.8,552.0],[658.0,573.6],[700.0,576.0],[707.2,567.6],[707.2,553.2],[679.6,558.0]]},{"lv":2,"small":0,"c":"#5e6168","pts":[[278.8,469.2],[277.6,484.8],[318.4,487.2],[350.8,501.6],[383.2,540.0],[395.2,540.0],[401.2,512.4],[415.6,498.0],[425.2,541.2],[449.2,566.4],[516.4,550.8],[545.2,571.2],[562.0,565.2],[566.8,502.8],[547.6,505.2],[522.4,540.0],[482.8,525.6],[410.8,472.8],[359.2,447.6],[329.2,400.8],[316.0,402.0]]},{"lv":2,"small":0,"c":"#616267","pts":[[94.0,526.8],[94.0,555.6],[106.0,573.6],[142.0,586.8],[206.8,590.4],[206.8,578.4],[169.6,566.4],[148.0,540.0],[116.8,541.2],[106.0,526.8]]},{"lv":2,"small":0,"c":"#5a5d63","pts":[[242.8,531.6],[241.6,547.2],[251.2,548.4],[251.2,562.8],[260.8,571.2],[256.0,590.4],[275.2,590.4],[280.0,550.8],[256.0,543.6],[254.8,531.6]]},{"lv":2,"small":1,"c":"#5c5e65","pts":[[611.2,528.0],[616.0,556.8],[605.2,566.4],[610.0,584.4],[665.2,592.8],[700.0,586.8],[724.0,571.2],[719.2,538.8],[701.2,541.2],[704.8,559.2],[698.8,572.4],[670.0,571.2],[655.6,564.0],[654.4,544.8]]},{"lv":3,"small":0,"c":"#6b6e73","pts":[[341.2,417.6],[354.4,451.2],[406.0,476.4],[463.6,522.0],[514.0,542.4],[529.6,542.4],[571.6,492.0],[572.8,468.0],[554.8,430.8],[542.8,430.8],[491.2,464.4],[449.2,474.0],[402.4,456.0],[353.2,417.6]]},{"lv":3,"small":0,"c":"#6c6d72","pts":[[260.8,494.4],[240.4,487.2],[193.6,512.4],[173.2,495.6],[161.2,495.6],[138.4,529.2],[106.0,524.4],[112.0,544.8],[143.2,543.6],[176.8,577.2],[223.6,584.4],[260.8,508.8]]},{"lv":3,"small":1,"c":"#73767a","pts":[[720.4,518.4],[688.0,508.8],[665.2,542.4],[665.2,554.4],[688.0,556.8],[718.0,538.8]]},{"lv":4,"small":0,"c":"#828588","pts":[[550.0,432.0],[545.2,403.2],[535.6,403.2],[481.6,361.2],[437.2,368.4],[433.6,380.4],[398.8,396.0],[362.8,390.0],[329.2,394.8],[329.2,406.8],[386.8,452.4],[444.4,477.6],[496.0,468.0]]},{"lv":4,"small":0,"c":"#848385","pts":[[308.8,410.4],[188.8,432.0],[128.8,415.2],[107.2,460.8],[100.0,518.4],[113.2,528.0],[143.2,532.8],[166.0,499.2],[184.0,516.0],[198.4,516.0],[245.2,490.8],[266.8,495.6],[308.8,422.4]]},{"lv":4,"small":1,"c":"#7d8082","pts":[[580.0,472.8],[580.0,484.8],[602.8,508.8],[649.6,543.6],[673.6,544.8],[692.8,512.4],[714.4,518.4],[708.4,494.4],[652.0,499.2],[604.0,471.6]]},{"lv":5,"small":0,"c":"#979390","pts":[[134.8,418.8],[172.0,435.6],[245.2,428.4],[308.8,411.6],[319.6,402.0],[319.6,390.0],[272.8,337.2],[216.4,330.0],[158.8,373.2],[134.8,405.6]]},{"lv":5,"small":0,"c":"#939493","pts":[[476.8,348.0],[474.4,364.8],[520.0,399.6],[536.8,402.0],[536.8,388.8],[520.0,362.4],[490.0,346.8]]},{"lv":5,"small":0,"c":"#8e8e8f","pts":[[438.4,362.4],[352.0,381.6],[352.0,393.6],[415.6,396.0],[438.4,384.0]]},{"lv":5,"small":1,"c":"#999893","pts":[[617.2,475.2],[619.6,489.6],[647.2,502.8],[691.6,496.8],[691.6,484.8],[655.6,464.4]]},{"lv":6,"small":0,"c":"#aaa69f","pts":[[270.4,330.0],[270.4,343.2],[317.2,396.0],[418.0,368.4],[468.4,362.4],[482.8,350.4],[499.6,352.8],[499.6,340.8],[481.6,325.2],[468.4,325.2],[461.2,336.0],[425.2,314.4],[388.0,303.6],[320.8,309.6]]},{"lv":7,"small":0,"c":"#c4bcb0","pts":[[222.4,320.4],[222.4,332.4],[270.4,336.0],[320.8,314.4],[383.2,307.2],[420.4,318.0],[456.4,339.6],[470.8,334.8],[470.8,319.2],[402.4,289.2],[370.0,285.6],[304.0,289.2]]},{"lv":7,"small":1,"c":"#bbb6ac","pts":[[594.4,456.0],[594.4,468.0],[643.6,462.0],[638.8,447.6],[611.2,447.6]]}]};
export function rock() {
  // each plane: its sampled grey, a touch lighter toward the top-left light and darker toward the bottom-right
  const plane = (pl) => B(poly(pl.pts, 3), st(lin(mix(pl.c, '#e2dccf', 0.1), mix(pl.c, '#3c3e45', 0.1), 60), { soft: 2 }), { p: 1 });
  const big = L('Big rock', 0), bigP = L('Big rock planes', 1, { clip: 'layer' }), small = L('Small rock', 2), smallP = L('Small rock planes', 3, { clip: 'layer' });
  big.shapes.push(B(ROCK.big, st(lin('#7e7f84', '#55575d', 70), { soft: 0.7 }), { p: 0 }));
  const cx = ROCK.small.reduce((s, p) => s + p[0], 0) / ROCK.small.length, cy = ROCK.small.reduce((s, p) => s + p[1], 0) / ROCK.small.length;
  small.shapes.push(B(ROCK.small.map(([x, y]) => [cx + (x - cx) * 1.04, cy + (y - cy) * 1.04]), st('#45474d', { soft: 1 }), { p: 0 }),   // dark seam where it meets the big rock
    B(ROCK.small, st(lin('#8a8b8f', '#5c5e64', 70), { soft: 0.7 }), { p: 0 }));
  for (const pl of ROCK.planes) (pl.small ? smallP : bigP).shapes.push(plane(pl));
  const sb = { x0: Math.min(...ROCK.small.map((p) => p[0])), x1: Math.max(...ROCK.small.map((p) => p[0])), y0: Math.min(...ROCK.small.map((p) => p[1])) };
  smallP.shapes.push(E(sb.x0 + (sb.x1 - sb.x0) * 0.5, sb.y0 + 18, (sb.x1 - sb.x0) * 0.42, 22, st('#aeaba4', { opacity: 0.75, soft: 7 }), 0.15, { p: 2 }));   // broad lit band across the small rock's top
  const ground = L('Ground contact', 3, { clip: 'stack' });
  ground.shapes.push(E(420, 614, 330, 24, st('#3a3c42', { opacity: 0.5, soft: 10 }), 0, { p: 0 }));
  return doc('Rock', 800, 700, [440, 602], ['Big rock', 'Planes', 'Small rock', 'Small rock planes'], [big, bigP, small, smallP, ground]);
}

/* ---------------- side tree ---------------- */
// the slimmer tree beside the oak in the scene image: a curved orange trunk lit hard on its left, a flared foot,
// three or four thin branches into the crown, and a crown of tight round clumps (flat on top for a resting sheep)
export function sideTree(look, seed) {
  const R = rng(seed || 4), V = (x, y) => [x + 110, y + 20];
  const wood = (c0, c1) => st(lin(c0, c1, 0), { soft: 0.4 });
  const stroke = (pts, c0, c1, taper) => S(pts.map(([x, y, w]) => [...V(x, y), w]), wood(c0, c1), taper || [0, 0.4], ['round', 'round'], { p: 2, s: 0.04 });
  const back = L('Crown back', 0, { jit: { p: 3 } }), trunk = L('Trunk and branches', 1), mid = L('Crown', 2, { jit: { p: 3 } }), front = L('Crown front', 3, { jit: { p: 3 } });
  trunk.shapes.push(
    stroke([[314, 540, 40], [298, 500, 38], [262, 446, 26], [190, 416, 11]], '#e8952e', '#8e3c22'),
    stroke([[310, 540, 32], [304, 480, 28], [288, 420, 18], [276, 384, 8]], '#e8952e', '#8e3c22'),
    stroke([[318, 540, 40], [344, 480, 38], [400, 450, 25], [478, 432, 11]], '#de8a2c', '#8e3c22'),
    stroke([[322, 540, 32], [338, 460, 30], [362, 404, 19], [384, 372, 8]], '#de8a2c', '#8e3c22'),
    B([[150, 780], [196, 770], [236, 746], [258, 708], [268, 660], [330, 660], [342, 708], [362, 746], [392, 770], [420, 780]].map(([x, y]) => V(x, y)), wood('#f2a032', '#8e3c22'), { p: 1 }),
    stroke([[288, 760, 150], [286, 700, 116], [292, 630, 100], [306, 560, 90], [318, 510, 74], [324, 470, 40]], '#f2a032', '#8e3c22', [0, 0.3]));
  const litL = L('Lit edge', 1, { clip: 'layer' });
  litL.shapes.push(S([[230, 752, 30], [236, 690, 24], [250, 620, 20], [272, 550, 15], [292, 500, 9]].map(([x, y, w]) => [...V(x, y), w]), st('#ffb53f', { opacity: 0.6, soft: 7 }), [0.1, 0.4], ['round', 'round'], { p: 2 }));   // hard light on the left edge
  const C = { back: [[150, 438, 52, '#6cc52a', '#1f8a40'], [232, 462, 46, '#5cbd2c', '#1a8642'], [470, 462, 50, '#4fb42e', '#167f42'], [528, 440, 52, '#4fb42e', '#167f42'], [380, 452, 46, '#4fb42e', '#167f42']],
    mid: [[110, 302, 62, '#b8e626', '#3fa83a'], [190, 272, 66, '#c4ea26', '#47ae36'], [290, 262, 72, '#a6e026', '#36a43a'], [392, 262, 72, '#94d826', '#2c9c3c'], [484, 262, 66, '#86d028', '#26963e'], [562, 292, 58, '#78c82a', '#1f9040'],
      [82, 362, 56, '#a0dc26', '#349e38'], [152, 384, 60, '#8ed428', '#2a983c'], [570, 362, 62, '#68c02c', '#1a8a42'], [476, 372, 66, '#72c42a', '#1e8e40']],
    front: [[200, 202, 52, '#d6f02a', '#62c02e'], [272, 186, 56, '#d2ee2a', '#5aba30'], [346, 178, 60, '#c6ea28', '#50b432'], [422, 186, 56, '#b4e228', '#46ae34'], [484, 206, 50, '#a2da28', '#3ca836'],
      [242, 336, 62, '#9cd828', '#33a03a'], [382, 332, 66, '#8ad028', '#2b983c'], [318, 300, 58, '#a8de28', '#3aa63a'], [140, 248, 50, '#ccec28', '#52b832'], [530, 236, 52, '#a4dc28', '#3aa636']] };
  const lay = { back, mid, front }, all = [...C.mid, ...C.front].map(([x, y, r]) => [...V(x, y), r * 0.92]);
  const [bc0, bc1] = look && look !== 'Plain' ? nightGreen('#5cbd2c', '#17803f') : ['#5cbd2c', '#17803f'];
  back.shapes.push(B(union(all, ...V(330, 300), null, 140), st(lin(bc0, bc1, 60), { soft: 0.5 }), { p: 2 }));   // dense backing so no sky shows between clumps
  for (const t of ['back', 'mid', 'front']) for (const [x, y, r, c0, c1] of C[t]) { const [X, Y] = V(x, y); lay[t].shapes.push(clump(X, Y, r * (1 + R.sym(0.04)), c0, c1, t === 'back' ? 'back' : 'mid', look || 'Plain')); }
  return doc('Side tree' + (look && look !== 'Plain' ? ' · ' + look.toLowerCase() : ''), 800, 800, [410, 792], ['Crown back', 'Trunk', 'Crown', 'Crown front'], [back, trunk, litL, mid, front]);
}

// the round tree on the left of the scene: a short brown trunk splitting into three thin branches under a broad dome
// of big clumps; lime clumps with lighter caps along the top, one big darker clump in front, teal-green clumps below
export function roundTree(look, seed) {
  // measured from the left tree of the scene image (2x crop at scene (0,330); doc = crop + (80,200), size 0.5 in the scene):
  // one dense dome with no sky gaps: a dark backing, dark teal clumps low down, the short trunk and its branches over
  // them, a lime ring of big clumps on top (each with darker inner lobes, so only its lit rim stays bright),
  // mid-green clumps, and a big central clump in front.
  const R = rng(seed || 6), P = (x, y) => [x + 80, y + 200];
  const ball = (x, y, r, c0, c1, ang, soft) => { const [X, Y] = P(x + R.sym(3), y + R.sym(3)); return E(X, Y, r * (1 + R.sym(0.03)), r * 0.96, storybookStyle(c0, c1), 0, { p: 3, s: 0.04 }); };   // storybook clump look, like the oak
  const wood = st(lin('#9a5e26', '#5e3c26', 0), { soft: 0.4 });
  const stroke = (pts, w) => S(pts.map(([x, y, d]) => [...P(x, y), d]), clone(w || wood), [0, 0.35], ['round', 'round'], { p: 2, s: 0.04 });
  const back = L('Backing', 0), low = L('Low clumps', 1, { jit: { p: 3 } }),
    ring = L('Lime ring', 3, { jit: { p: 3 } }), lobes = L('Inner lobes', 3, { clip: 'stack' }), mid = L('Mid clumps', 4, { jit: { p: 3 } }), front = L('Centre clump', 4), leaves = L('Leaf marks', 5, { clip: 'stack' });
  const RING = [[130, 288, 84, '#a2dc1c', '#5cc22a'], [235, 198, 78, '#b0e01b', '#66c628'], [388, 158, 122, '#bde51a', '#86d224'], [560, 248, 86, '#90d522', '#47b232'], [618, 335, 58, '#5ec22c', '#2fa63c']];
  // the low clumps sit left and right of a dark teal hollow where the trunk forks (measured on the image); each is one
  // round shape, mid green on top fading to blue-teal at its bottom, and they cover the limb ends
  const LOW = [[110, 362, 46, '#30a644', '#14824c'], [528, 392, 52, '#30a444', '#13824c'], [612, 368, 50, '#32a844', '#15864a'],
    [152, 410, 56, '#2ca244', '#107c4e'], [222, 432, 46, '#289e46', '#0f7a4e'], [276, 418, 38, '#249a44', '#10784e'],
    [448, 425, 46, '#289e46', '#10784e'], [500, 438, 34, '#249a44', '#0f764e']];
  const MID = [[228, 332, 72, '#4cb632', '#24a042'], [480, 292, 80, '#3aae36', '#1f9944'], [160, 368, 56, '#38ac38', '#1e9a46'], [565, 345, 58, '#33a83a', '#1d9646']];
  back.shapes.push(B(union([...RING, ...LOW, ...MID, [345, 245, 112], [345, 420, 70]].map(([x, y, r]) => { const [X, Y] = P(x, y); return [X, Y, r * 0.94]; }), 400, 600, null, 160), st(lin('#168248', '#0f6650', 90), { soft: 0.4 })));
  // the trunk is painted with the oak's method: strands laid root to limb on the original, fitted (tools/strands.py),
  // glazed (tools/paint.py, data trunk-left.js in px of a crop at ref-lt (200,320)), then drawn with the Dry brush look.
  // Its layers clip to its own silhouette ('layer'), not to the clumps behind it
  const trunkLayers = strandTrunk(LEFT_TRUNK, null, look === 'Glaze' ? 'Glaze' : 'Dry brush', { ox: 0, oy: 0, dx: 280, dy: 520, k: 1 }).map((l) => l.clip ? { ...l, clip: 'layer' } : l);
  // the crown top is ONE shape: the big dome with the other top clumps attached as lumps (as in the original)
  ring.shapes.push({ id: uid(), type: 'clump', form: 'lumps', merge: 0.16, pts: [...RING].sort((p, q) => q[2] - p[2]).map(([x, y, r]) => [...P(x + R.sym(2), y + R.sym(2)), r]),
    style: storybookStyle('#bde51a', '#45b032'), jit: { p: 3, s: 0.02 } });
  for (const [x, y, r, c0] of RING) {        // darker inner lobes: the clump keeps a bright rim toward the light, the rest steps down
    const n = r > 100 ? 7 : 4;
    for (let k = 0; k < n; k++) {
      const a = Math.PI * (-0.1 + 1.2 * (k + 0.5) / n) + R.sym(0.15), d = r * (0.3 + 0.18 * R()), rr = r * (0.36 + 0.1 * R());
      const [X, Y] = P(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.55 + r * 0.2);
      if (0) lobes.shapes.push(E(X, Y, rr, rr * 0.92, st(lin(mix(c0, '#56be2c', 0.5), mix(c0, '#2fa63a', 0.75), 75), { soft: 0.6 }), 0, { p: 2, s: 0.05 }));
    }
  }
  for (const c of LOW) { const b = ball(...c); Object.assign(b.style, { soft: 3 }); b.style.rim = { ...b.style.rim, a: 0.3 }; b.style.inner = { ...b.style.inner, dark: 0.07 }; low.shapes.push(b); }   // low clumps melt into each other: very soft edges, faint rim
  for (const c of MID.slice(0, 2)) mid.shapes.push(ball(...c));   // two soft mid clumps (the others were bubbles the original does not have)
  front.shapes.push(ball(345, 245, 112, '#4cb733', '#24a043', 75));
  for (const [x, y, r, c0] of RING) for (let k = 0; k < (r > 100 ? 4 : 2); k++) {   // a few pointed leaf marks near each lit rim
    const a = Math.PI * (1.15 + 0.7 * R()), d = r * (0.7 + 0.15 * R()), [X, Y] = P(x + Math.cos(a) * d, y + Math.sin(a) * d), s = r * (0.09 + 0.04 * R());
    const t = a + Math.PI / 2;
    leaves.shapes.push(B([[X - Math.cos(t) * s, Y - Math.sin(t) * s], [X + Math.cos(a) * s * 0.4, Y + Math.sin(a) * s * 0.4], [X + Math.cos(t) * s, Y + Math.sin(t) * s], [X - Math.cos(a) * s * 0.9, Y - Math.sin(a) * s * 0.9]],
      st(mix(c0, '#4cb82c', 0.45), { opacity: 0.75, soft: 0.5 }), { p: 1 }));
  }
  return doc('Round tree' + (look && look !== 'Plain' ? ' · ' + look.toLowerCase() : ''), 800, 820, [400, 776], ['Backing', 'Low clumps', 'Trunk', 'Lime ring', 'Clumps', 'Leaf marks'], [back, low, ...trunkLayers, ring, lobes, mid, front, leaves]);
}

// The big oak's crown as the scene image draws it: one dense dome of big clumps, lime toward the top-left, teal low
// and right. Measured on a 2x crop at scene (520,40): doc = crop px, draw at size 0.5 with the anchor at (520,40).
// Returns { back, front }: the trunk goes between them (front = the clumps that hide the limb ends).
export function oakDome(seed) {
  const R = rng(seed || 4);
  // one clump = 2-3 circles merged into ONE shape (engine type 'clump'): one outline with round joins, one gradient
  // lit from the top-left to dark teal at the lower right, one thin lit rim along the lit edge
  // from the measured circles of a clump: a half-circle cap spanning its full width from its top, and 2-3 smaller
  // circles hung under it reaching its measured bottom (the engine snaps the outer two to the cap's end points)
  const capped = (circles) => {
    let x0 = 1e9, x1 = -1e9, yT = 1e9, yB = -1e9; for (const [x, y, r] of circles) { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); yT = Math.min(yT, y - r); yB = Math.max(yB, y + r); }
    const Rc = (x1 - x0) / 2, cx = (x0 + x1) / 2, cy = yT + Rc, depth = Math.max(0.38 * Rc, yB - cy), n = Rc > 115 ? 3 : 2;
    const ro = Math.min(0.6 * Rc, depth) * (1 + R.sym(0.06)), out = [[cx, cy, Rc], [cx - Rc + ro, cy, ro], [cx + Rc - ro * 0.92, cy, ro * 0.92]];
    if (n === 3) { const rmid = Math.min(0.62 * Rc, depth * 1.02); out.push([cx + R.sym(0.12) * Rc, cy + Math.max(0, depth - rmid), rmid]); }
    return out;
  };
  const clump = (circles, c0, c1, form, merge) => ({ id: uid(), type: 'clump', merge: merge != null ? merge : form === 'lumps' ? 0.1 : 0.3, ...(form ? { form } : {}),
    pts: circles.length === 1 || form === 'lumps' ? circles.map(([x, y, r]) => [x + R.sym(2), y + R.sym(2), r]) : capped(circles.map(([x, y, r]) => [x + R.sym(2), y + R.sym(2), r])),   // one circle = one round shape
    style: storybookStyle(c0, c1), jit: { p: 3, s: 0.02 } });
  // measured on the image, a few clumps at a time, back to front
  const BACK = [   // read from the original part by part (2x crop px)
    [[[300, 505, 190], [205, 338, 100], [148, 532, 118]], '#bfe21e', '#2a9a40', 'lumps', 0.18],   // left side: ONE large clump with two lumps (upper-left, left)
    [[[895, 665, 96]], '#1a8a46', '#0d7244'],                                            // low right: one round shape
    [[[1025, 560, 114]], '#269a48', '#0e7a48'],                                          // far right, low: one round shape
    [[[945, 378, 145]], '#5ebf30', '#2aa242'],                                           // right, high: one round shape
    [[[515, 265, 215], [800, 228, 98]], '#d4ec1e', '#4cb634', 'lumps', 0.3]];                 // the top: the lime dome and the top-right clump merged into one shape
  const MID = [
    [[[476, 362, 148]], '#7ccc26', '#34a83e']];                                          // inner top: one round shape
  const FRONT = [                                                                        // wide and high, so the trunk shows below
    [[[742, 447, 135], [850, 457, 110], [800, 387, 100]], '#78ca24', '#229a44'],         // big right front clump (round cap, scalloped underside)
    [[[586, 527, 92], [505, 524, 74]], '#6cc626', '#2ea43e', 'lumps', 0.15]];                  // front left: one round clump with a lump on its left
  const back = L('Crown backing', 0), bc = L('Crown back clumps', 1), mid = L('Crown mid clumps', 2), front = L('Crown front clumps', 0);
  const all = [...BACK, ...MID, ...FRONT].flatMap(([c]) => c);
  back.shapes.push(B(union(all.map(([x, y, r]) => [x, y, r * 0.93]), 600, 450, null, 180), st('#14844a', { soft: 0.5 })));
  for (const [c, c0, c1, form, m] of BACK) bc.shapes.push(clump(c, c0, c1, form, m));
  for (const sh of [bc.shapes[0], bc.shapes[bc.shapes.length - 1]]) sh.style.glow = { c: '#d8f040', a: 0.22, r: 0.14 };   // the lime top and left glow faintly into the sky
  for (const [c, c0, c1, form, m] of MID) mid.shapes.push(clump(c, c0, c1, form, m));
  for (const [c, c0, c1, form, m] of FRONT) front.shapes.push(clump(c, c0, c1, form, m));
  // the trunk's upper fork, seen between the front clumps: a lit left arm and a darker centre arm going up into the crown.
  // Drawn behind the trunk (end of the back half), so the trunk hides where they start
  const fork = L('Upper fork', 0), forkLit = L('Fork light', 1, { clip: 'layer' });
  fork.shapes.push(S([[606, 760, 70], [614, 640, 62], [632, 540, 50]], st(lin('#a04a26', '#6a3024', 0), { soft: 0.5 }), [0, 0.3], ['round', 'round'], { p: 1 }),
    S([[664, 760, 66], [672, 630, 56], [684, 530, 46]], st(lin('#7a3826', '#552828', 0), { soft: 0.5 }), [0, 0.3], ['round', 'round'], { p: 1 }));
  forkLit.shapes.push(S([[578, 700, 18], [594, 620, 15], [614, 545, 11]], st('#d0702c', { opacity: 0.7, soft: 3 }), [0.2, 0.4], ['round', 'round'], { p: 1 }));
  const D = (name, layers) => ({ v: 1, name, w: 1200, h: 800, anchor: [0, 0], bg: '#1b2a4a', stages: ['Crown'], layers });
  return { back: D('Oak dome · back', [back, bc, mid, fork, forkLit]), front: D('Oak dome · front', [front]),
    // the whole crown as one editable document for the drawing tool (no trunk)
    edit: { v: 1, name: 'Oak crown · clumps', w: 1200, h: 800, anchor: [600, 780], bg: '#0d2350', stages: ['Backing', 'Back clumps', 'Mid clumps', 'Front clumps'], layers: [back, bc, mid, { ...front, id: uid(), stage: 3 }] } };
}

// The right tree of the scene image: a curved orange trunk leaning right, limbs fanning into a wide, flat-topped
// dome (the sheep sits on it): lime bumps along the top, green below, teal at the bottom edge.
// Measured on the image: doc = (scene - (1100,250)) * 2, size 0.5 in the scene, anchor at the trunk foot.
export function flatTopTree(seed) {
  // Crown structure read from the scene (see right-crown-analysis.png): a round dome built from four NESTED ARCHES of
  // clumps, not horizontal rows. A = back dome (lightest, lime-yellow, forms the round silhouette and the flat plateau
  // for the sheep), B = second arch inside it, C = front arch of the biggest clumps (their undersides make the arch the
  // trunk enters), D = bottom fringe and the shade behind the limbs (darkest, behind the trunk). Each arch sits lower and
  // inside the one behind it, a step darker, so the crown reads as a ball lit from the top-left. Clumps in one arch are
  // about the same size and overlap by about a third; the sides wrap down so the silhouette stays round.
  const R = rng(seed || 9);
  const A = [[125, 170, 55], [75, 230, 37], [190, 110, 40], [255, 75, 35], [300, 105, 45], [400, 95, 45], [460, 85, 40], [540, 145, 65], [595, 210, 40]], Bt = [[200, 185, 50], [320, 150, 55], [435, 145, 55], [550, 190, 55], [65, 260, 30]], Ct = [[155, 260, 60], [270, 230, 62], [410, 215, 70], [490, 280, 60], [585, 270, 50], [85, 285, 35]], D = [[140, 340, 45], [225, 380, 35], [300, 295, 30], [550, 330, 45], [470, 380, 40], [610, 300, 30], [370, 340, 50], [215, 322, 42], [298, 350, 42], [452, 345, 44], [425, 300, 40], [330, 380, 34], [108, 300, 34]];
  const K = ([x, y, r]) => [335 + (x - 335) * 0.95, 255 + (y - 250) * 0.95, r * 0.96];   // fit to the scene's outline
  const C = storyCrown(R, { cx: 340, cy: 230, top: A.map(K), mid: Ct.map(K), low: D.map(K).map(([x, y, r]) => [x, y - 8, r]),
    pal: { top: ['#cce81c', '#66c22a'], mid: ['#7ccc26', '#3aac38'], low: ['#3aae3c', '#1a8a46'], front: ['#4cb733', '#1f9a44'], back: '#1a8a46' } });
  // colour = one light field over the whole crown (quadratic RGB fit of the scene's crown), a gentle step per clump
  const F = (x, y) => { const q = [[460.45, -0.83, -1.4189, 0.00067, 0.001117, 0.000967], [334.04, -0.41, -0.35065, 0.000418, -0.000186, 0.000248], [-21.05, 0.13371, 0.20704, -0.00011, -0.00004, -0.000082]]
    .map((k) => Math.max(0, Math.min(255, Math.round(k[0] + k[1] * x + k[2] * y + k[3] * x * x + k[4] * y * y + k[5] * x * y))));
    return '#' + q.map((v) => v.toString(16).padStart(2, '0')).join(''); };
  const blend = (sh, x, y, r, dark, to) => { const c0 = mix(F(x - r * 0.3, y - r * 0.75), to || '#e8ff40', to ? dark * 0.6 : 0.06), c1 = mix(F(x + r * 0.25, y + r * 0.85), to || '#1a9040', to ? dark : dark);
    sh.style = { ...sh.style, fill: { kind: 'linear', c0, c1, angle: 70, a0: 1, a1: 1, stops: [[0, c0, 1], [0.55, mix(c0, c1, 0.45), 1], [1, c1, 1]] },
      inner: { depth: 1, dark: 0, soft: 0.05 }, rim: { c: mix(c0, '#f0ff70', 0.3), a: 0.35, w: 0.08, soft: 0.4 }, soft: 1.2, grain: { a: 0.012, size: 5, angle: -55 } }; };
  const wide = (sh) => { sh.rx *= 1.1; sh.ry *= 1.02; };
  { const t = C.top.shapes[0]; blend(t, 340, 150, 150, 0.0); t.style.fill = { ...t.style.fill, angle: 62, stops: [[0, F(110, 80), 1], [0.5, F(330, 170), 1], [1, F(560, 300), 1]] }; }
  const domeA = L('Arch A · back dome', 2, { clip: 'layer' }), archB = L('Arch B', 2);
  for (const [x, y, r] of A.map(K)) { const b = E(x + R.sym(2), y + R.sym(2), r, r * 0.97, st('#000'), 0, { p: 3, s: 0.04 }); blend(b, x, y, r, 0); b.style.opacity = 0.8; wide(b); domeA.shapes.push(b); }
  for (const [x, y, r] of Bt.map(K)) { const b = E(x + R.sym(2), y + R.sym(2), r, r * 0.97, st('#000'), 0, { p: 3, s: 0.04 }); blend(b, x, y + 10, r, 0.15, '#3aac30'); wide(b); archB.shapes.push(b); }
  for (const sh of C.mid.shapes) { wide(sh); blend(sh, sh.cx, sh.cy + 20, sh.rx, 0.4, '#2c9e38'); }
  for (const sh of C.low.shapes) { wide(sh); sh.rx *= 1.12; sh.ry *= 1.12; blend(sh, sh.cx, sh.cy + 20, sh.rx, 0.6, '#178046'); }
  C.mid.name = 'Arch C · front'; C.low.name = 'Arch D · fringe and shade';
  const trunkLayers = strandTrunk(RIGHT_TRUNK, null, 'Dry brush', { ox: 0, oy: 0, dx: 150, dy: 270, k: 1 }).map((l) => l.clip ? { ...l, clip: 'layer' } : l);
  // limb tips: the fitted arms stop bluntly just under the crown; continue each one further up, tapering and darkening,
  // so it runs on behind the clump arches instead of ending in a cut stump (as the limbs do in the scene)
  const tips = L('Limb tips', 2);
  for (const sd of RIGHT_TRUNK.strands) {
    if (!/^(Left|Right|Far right|Centre) (arm|limb)$/.test(sd.name)) continue;
    const n = sd.nodes, a = n[n.length - 2], b = n[n.length - 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d;
    const w = b[2] * 0.82, len = 26 + w * 2.2, X = b[0] + 150, Y = b[1] + 270;
    const pts = [[X - ux * w * 0.6, Y - uy * w * 0.6, w], [X + ux * len * 0.5, Y + uy * len * 0.5 - 4, w * 0.7], [X + ux * len, Y + uy * len - 10, w * 0.4]];
    tips.shapes.push(S(pts, st({ kind: 'linear', c0: mix(sd.c1, sd.c0, 0.35), c1: mix(sd.c1, '#3a2418', 0.3), angle: Math.atan2(uy, ux) * 180 / Math.PI, a0: 1, a1: 1 }, { soft: 0.6 }), [0, 0.2], ['round', 'round'], { p: 1 }));
  }
  // the fork: the sky/crown showed through the narrow V between the left and centre limbs and read as a hole in the
  // branch (board note). A dark bark wedge behind the strands closes it; the limbs' own edges stay on top.
  const crotch = L('Fork fill', 2);
  crotch.shapes.push(B([[307, 332], [309, 360], [314, 395], [326, 432], [342, 410], [350, 370], [355, 338], [343, 354], [329, 362], [316, 352], [307, 332]], st(lin('#a0581f', '#74401f', 20), { soft: 1.5 })));   // a V that stays below the limbs' split
  return { v: 1, name: 'Flat-top tree', w: 700, h: 700, anchor: [256, 660], bg: '#1d4f9e', stages: ['Backing', 'Arch D', 'Trunk', 'Arch A', 'Arch B and C'],
    layers: [C.back, C.low, crotch, ...trunkLayers, tips, C.top, domeA, archB, C.mid] };
}

/* ---------------- sky ---------------- */
// Moon tones measured from the scene image (tools/moon-planes.json: k-means 6 tones on the 4x moon crop, nested from
// light to dark, each tier one smooth outline): cream on the right, warm grey seas, the left third blue-grey and mottled.
const MOON = {"base":"#f9f0dd","tiers":[["#eee4d6",[[[496.2,472.9],[477.1,489.5],[466.2,507.1],[464.3,527.6],[460.5,539.5],[461.9,543.8],[473.3,544.3],[476.7,542.4],[495.2,517.1],[499.5,508.6],[499.5,500.5],[491.4,489.0],[497.6,477.1]],[[525.7,360.0],[515.2,364.3],[504.8,373.8],[500.0,386.2],[500.0,398.1],[503.8,409.0],[513.8,420.0],[525.2,424.8],[535.2,425.2],[544.8,422.4],[553.3,414.8],[560.5,398.1],[560.5,387.6],[556.7,376.2],[550.0,368.1],[538.1,361.0]],[[442.9,284.8],[444.8,288.6],[460.5,298.1],[462.4,307.6],[474.8,320.0],[483.3,316.2],[499.5,299.0],[504.3,301.4],[514.8,315.2],[520.5,312.9],[526.2,304.8],[526.2,302.4],[509.5,286.7],[504.3,286.2],[498.6,291.9],[486.2,288.1],[484.8,284.8],[488.1,280.0],[483.3,276.2],[481.9,271.9],[475.7,267.6],[471.0,268.1],[468.6,270.5],[467.1,277.1],[464.8,279.0],[453.8,272.9],[449.0,273.8]],[[391.4,206.2],[358.6,210.5],[321.0,222.9],[287.6,241.9],[271.4,254.8],[254.8,271.4],[232.4,302.4],[217.1,335.2],[208.6,368.6],[206.2,408.6],[210.5,441.4],[222.9,479.0],[241.9,512.4],[254.8,528.6],[271.4,545.2],[302.4,567.6],[335.2,582.9],[368.6,591.4],[408.6,593.8],[425.7,591.0],[425.7,589.0],[420.0,585.7],[418.6,582.4],[434.8,570.0],[436.7,556.2],[451.4,537.6],[456.2,529.5],[458.1,521.9],[458.1,511.9],[455.7,502.9],[440.5,486.2],[432.9,485.2],[430.5,480.5],[437.1,471.9],[442.9,472.9],[452.9,468.6],[457.6,473.3],[461.0,472.9],[461.0,470.0],[456.7,465.7],[459.0,458.6],[458.6,452.9],[455.2,448.1],[448.1,444.3],[438.1,443.3],[430.5,447.1],[422.4,456.2],[419.5,456.7],[416.7,454.3],[415.2,436.7],[412.9,431.9],[413.3,420.0],[417.1,409.5],[416.2,404.8],[430.0,391.4],[450.0,397.6],[455.2,396.2],[462.4,389.0],[463.3,379.5],[462.4,375.2],[448.6,362.4],[435.7,344.3],[433.8,339.5],[436.2,333.3],[435.2,318.6],[427.1,302.9],[421.0,295.7],[421.9,285.7],[417.1,278.6],[419.5,274.3],[427.6,274.8],[434.3,269.0],[439.0,268.1],[441.4,261.4],[447.1,260.5],[451.0,257.1],[451.9,251.9],[450.0,244.8],[452.4,240.0],[444.8,236.2],[432.9,237.6],[430.5,235.2],[430.5,224.8],[437.1,223.3],[445.2,225.2],[447.1,212.9],[421.0,207.1]]]],["#dad6d3",[[[439.0,491.0],[432.4,487.6],[422.9,486.2],[416.7,488.6],[412.4,492.9],[408.1,501.0],[407.6,511.0],[414.3,523.8],[430.5,522.9],[442.4,512.9],[445.2,501.4],[443.8,496.2]],[[380.0,207.1],[349.0,212.9],[321.0,222.9],[287.6,241.9],[260.0,265.7],[235.2,297.6],[221.4,324.3],[210.5,358.6],[206.2,391.4],[207.6,424.8],[214.8,457.6],[230.5,494.3],[249.5,522.4],[274.8,548.1],[302.4,567.6],[335.2,582.9],[366.2,591.0],[370.5,591.0],[381.4,583.8],[390.5,567.6],[389.0,564.3],[385.2,562.9],[375.7,567.1],[372.4,564.3],[372.9,561.4],[377.6,556.7],[393.3,550.0],[401.4,543.3],[401.4,541.4],[384.8,534.8],[369.0,523.3],[368.6,513.8],[372.4,502.9],[372.9,489.5],[364.3,476.2],[362.4,467.1],[349.5,446.2],[336.2,441.0],[334.3,435.2],[350.0,423.3],[359.5,405.7],[362.4,405.7],[376.2,415.7],[381.9,416.7],[390.0,411.4],[392.9,404.3],[390.0,392.9],[383.8,387.1],[372.9,387.1],[361.0,396.7],[356.2,391.9],[356.2,388.6],[358.6,386.2],[359.5,375.2],[369.5,361.4],[378.6,357.1],[383.3,352.4],[385.7,339.5],[383.8,335.7],[376.2,330.0],[375.7,327.1],[377.6,325.2],[383.8,324.8],[393.8,314.8],[394.8,311.9],[392.9,305.7],[390.0,302.4],[381.0,300.0],[380.0,296.7],[382.4,288.1],[378.1,284.8],[365.7,300.5],[365.2,306.7],[369.5,314.8],[368.1,318.6],[350.0,318.1],[346.7,310.0],[350.5,300.0],[347.1,292.9],[349.0,280.0],[348.6,258.6],[350.5,257.1],[359.5,259.0],[375.7,258.6],[382.9,253.8],[382.9,250.5],[379.5,246.2],[363.8,239.0],[360.5,232.4],[362.9,227.1],[383.8,216.2],[384.3,210.5]]]],["#c4c8d5",[[[327.6,254.8],[323.8,250.5],[318.1,251.0],[312.9,253.8],[314.8,257.1],[325.7,257.6]],[[303.8,231.9],[295.7,238.1],[293.8,243.8],[281.9,246.2],[260.0,265.7],[241.9,287.6],[230.5,305.7],[218.6,331.4],[210.5,358.6],[206.2,391.4],[207.1,421.0],[212.9,451.0],[221.4,475.7],[235.2,502.4],[249.5,522.4],[271.4,545.2],[297.6,564.8],[324.3,578.6],[331.9,578.6],[339.5,581.9],[343.3,574.8],[352.9,574.3],[357.6,566.7],[349.0,548.6],[351.9,547.1],[355.2,551.9],[358.6,551.9],[366.7,547.6],[366.2,544.8],[361.0,540.5],[360.5,536.7],[367.1,525.7],[367.1,514.8],[361.0,504.3],[348.6,495.7],[341.9,494.8],[332.4,499.0],[329.0,496.7],[329.0,486.2],[334.3,478.6],[332.9,471.9],[345.2,464.8],[350.0,458.6],[351.0,454.3],[345.2,446.2],[335.7,444.8],[333.3,442.9],[326.2,427.1],[314.3,414.8],[313.3,412.4],[318.1,393.3],[317.1,387.1],[319.0,385.7],[339.0,386.7],[347.6,379.5],[347.6,377.1],[333.3,367.1],[332.9,363.3],[336.2,360.5],[336.7,357.1],[333.8,351.0],[328.1,345.2],[324.3,346.2],[321.4,351.4],[318.6,363.8],[317.6,383.3],[313.8,384.3],[303.3,374.8],[303.8,365.2],[309.0,360.0],[316.7,346.7],[326.2,322.9],[340.5,313.3],[339.0,309.5],[334.3,307.1],[324.3,319.5],[321.0,320.0],[303.3,311.9],[304.3,302.9],[310.0,295.2],[309.5,286.7],[321.9,272.4],[321.4,268.6],[317.1,266.2],[302.9,269.0],[297.6,267.1],[303.8,256.7],[305.2,240.5],[309.0,236.2],[307.1,232.4]]]],["#aabbd5",[[[347.6,497.6],[341.4,497.1],[335.7,499.5],[318.1,513.8],[315.7,521.4],[316.7,528.1],[319.0,532.4],[330.0,541.4],[336.2,541.9],[345.2,534.3],[354.3,536.2],[364.8,525.7],[363.3,520.0],[364.3,513.3],[357.6,503.8]],[[280.0,248.6],[265.7,260.0],[247.6,280.0],[232.4,302.4],[221.4,324.3],[214.8,342.4],[208.6,368.6],[206.2,391.4],[207.1,421.0],[210.5,441.4],[218.6,468.6],[230.5,494.3],[241.9,512.4],[260.0,534.3],[283.3,554.3],[293.3,553.3],[309.5,563.8],[314.3,559.5],[311.4,551.9],[312.4,545.7],[307.6,541.4],[301.0,529.5],[302.9,518.1],[310.5,500.0],[310.5,492.4],[306.2,482.9],[303.8,461.4],[297.6,452.9],[297.1,444.8],[288.1,439.5],[287.6,434.3],[290.0,431.0],[289.5,425.7],[291.0,424.3],[301.9,421.9],[310.5,413.3],[314.8,404.8],[316.2,392.4],[313.3,387.1],[305.7,384.8],[302.9,377.6],[291.0,374.8],[294.8,368.1],[294.8,355.7],[290.5,346.2],[283.3,342.4],[272.9,345.2],[268.1,343.8],[268.6,338.6],[273.8,326.7],[274.8,318.1],[286.7,311.9],[291.0,307.1],[294.3,298.6],[291.0,291.0],[290.0,282.4],[287.6,280.0],[278.1,281.4],[274.8,280.0],[282.9,252.9],[282.4,249.5]]]],["#94afd6",[[[256.7,302.4],[248.6,307.6],[239.5,323.8],[230.5,322.4],[225.2,319.0],[221.4,324.3],[214.8,342.4],[208.6,368.6],[206.2,391.4],[207.1,421.0],[210.5,441.4],[217.1,464.8],[228.6,490.0],[239.5,496.2],[236.2,502.4],[237.6,505.7],[243.3,507.6],[250.5,507.1],[257.1,504.3],[261.9,504.8],[272.4,521.0],[277.1,523.8],[291.0,515.7],[289.0,504.8],[285.2,498.6],[285.2,490.0],[292.4,483.3],[294.3,469.5],[287.6,453.8],[275.7,442.4],[273.8,432.4],[276.7,426.2],[274.8,418.1],[276.2,411.9],[275.2,407.1],[270.0,402.9],[271.9,389.0],[270.0,381.0],[284.8,375.2],[287.6,371.9],[289.0,364.3],[283.8,360.5],[281.9,351.0],[274.3,347.6],[268.6,349.0],[263.8,347.6],[269.0,326.7],[266.7,322.4],[264.3,307.6]]]]]};
export function moon() {
  const glow = L('Glow', 0), disc = L('Disc', 1), tones = L('Tones (light to dark)', 2, { clip: 'stack' });
  glow.shapes.push(E(400, 400, 300, 300, st({ kind: 'radial', stops: [[0, '#dfe9ff', 0.08], [0.7, '#dfe9ff', 0.05], [1, '#dfe9ff', 0]], x: 0.5, y: 0.5, r: 1 }), 0, { p: 0 }),
    E(400, 400, 245, 245, st({ kind: 'radial', stops: [[0.8, '#fff6e2', 0.3], [0.88, '#fff6e2', 0.12], [1, '#fff6e2', 0]], x: 0.5, y: 0.5, r: 1 }), 0, { p: 0 }));
  disc.shapes.push(E(400, 400, 200, 200, st(lin('#fbf3e2', MOON.base, 30), { soft: 0.5 }), 0, { p: 0 }));
  MOON.tiers.forEach(([c, list], t) => { for (const pts of list) tones.shapes.push(B(pts.map(([x, y]) => [400 + (x - 400) * 1.035, 400 + (y - 400) * 1.035]), st(c, { soft: 1.2, opacity: 0.92 }), { p: 0 })); });
  return doc('Moon', 800, 800, [400, 600], ['Glow', 'Disc', 'Tones'], [glow, disc, tones]);
}
export function star(kind) {
  const glow = L('Glow', 0), body = L('Star', 1), core = L('Core', 2);
  const eight = kind === 'Sparkle star', cx = 400, cy = 400;
  glow.shapes.push(E(cx, cy, 190, 190, st(rad('#dce8ff', '#9db8ff', 0.7, 0), {}), 0, { p: 0 }));
  body.shapes.push(B(sparkle(cx, cy, 220, 300, eight ? 5 : 4.2, 0), st(rad('#ffffff', '#cfe0ff', 1, 1, 0.5, 0.5, 0.5), { soft: 1 }), { p: 0, r: 5 }));
  if (eight) body.shapes.push(B(sparkle(cx, cy, 160, 160, 5, Math.PI / 4), st('#eef4ff', { soft: 1 }), { p: 0 }));
  core.shapes.push(E(cx, cy, 45, 45, st(rad('#ffffff', '#ffffff', 1, 0), { opacity: 1 }), 0, { p: 0 }));
  return doc(kind || 'Star', 800, 800, [400, 700], ['Glow', 'Star', 'Core'], [glow, body, core]);
}
export function goldStar() {
  const d = star('Gold star'); d.name = 'Gold star';
  d.layers[0].shapes[0].style = st(rad('#ffe7a0', '#ffd27a', 0.45, 0));
  d.layers[1].shapes[0].style = st(lin('#fff4c4', '#f2c25a', 45), { soft: 0.6, bands: [{ c: '#d79a35', mode: 'out', dx: -0.05, dy: -0.05, s: 1, a: 0.6 }] });
  return d;
}
export function cloud(kind) {
  const big = kind !== 'Small cloud';
  const C = big ? [[180, 520, 85], [300, 440, 110], [440, 360, 140], [560, 450, 100], [660, 510, 70], [100, 560, 50], [740, 560, 40]] : [[230, 520, 70], [380, 420, 125], [530, 500, 80], [630, 545, 40]];
  const base = 590, body = L('Cloud', 0), inner = L('Inner puffs', 1, { clip: 'stack' }), lit = L('Lit top', 2, { clip: 'stack' });
  body.shapes.push(B(union(C, 400, base, base, 140), st(lin('#2f7fd3', '#1f62b4', 90), { soft: 0.6 })));
  const inn = big ? [[250, 570, 85], [420, 520, 110], [560, 580, 90]] : [[300, 580, 80], [470, 590, 90]];
  for (const [x, y, r] of inn) inner.shapes.push(E(x, y, r, r, st('#1d5eae', { opacity: 0.55, soft: 1.2 })));
  lit.shapes.push(E(big ? 380 : 340, big ? 330 : 360, 230, 120, st('#5aa2ea', { opacity: 0.35, soft: 40 }), -0.2));
  return doc(kind || 'Big cloud', 800, 700, [400, base], ['Cloud', 'Inner puffs', 'Light'], [body, inner, lit]);
}

/* ---------------- glows and fireflies ---------------- */
export function glow(kind) {
  const halo = L('Halo', 0), ring = L('Ring', 1), core = L('Core', 2);
  const r = kind === 'Small glow' ? 120 : 220;
  halo.shapes.push(E(400, 400, r * 1.5, r * 1.5, st(rad('#ffc93a', '#ffb02a', 0.6, 0)), 0, { p: 0, s: 0.1 }));
  ring.shapes.push(E(400, 400, r, r, st({ kind: 'radial', stops: [[0, '#ffd34f', 0.35], [0.7, '#ffcc3f', 0.35], [0.9, '#ffe07a', 0.75], [1, '#ffe07a', 0]], x: 0.5, y: 0.5, r: 1 })));
  core.shapes.push(E(400, 400, r * 0.55, r * 0.55, st(rad('#fffbe0', '#ffe066', 1, 0))));
  return doc(kind || 'Glow', 800, 800, [400, 600], ['Halo', 'Ring', 'Core'], [halo, ring, core]);
}
// Two-tone grass blade, read from the tall grass beside the big sheep: a long narrow blade that tapers evenly to a sharp
// point along a gentle curve, split lengthwise into a lit (left, toward the light) and a shade half, flat colours.
export function bladeShapes(bx, by, tx, ty, bw, lit, shade, bendk) {
  const c = [bx + (tx - bx) * 0.2 + (bendk || 0), by - (by - ty) * 0.55], n = 14, L = [], Rr = [], M = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t, x = u * u * bx + 2 * u * t * c[0] + t * t * tx, y = u * u * by + 2 * u * t * c[1] + t * t * ty;
    const dx = 2 * u * (c[0] - bx) + 2 * t * (tx - c[0]), dy = 2 * u * (c[1] - by) + 2 * t * (ty - c[1]), d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
    const w = bw * 0.5 * Math.pow(1 - t, 0.5) * (0.85 + 0.15 * Math.sin(Math.PI * Math.min(1, t * 2)));
    L.push([x - nx * w, y - ny * w]); Rr.push([x + nx * w, y + ny * w]); M.push([x, y]);
  }
  const left = L[0][0] < Rr[0][0] ? L : Rr, right = left === L ? Rr : L;     // lit half = the left side
  return [B([...left, ...right.slice(0, -1).reverse()], st(shade, { soft: 0.4 }), { p: 2, r: 3 }), B([...left, ...M.slice(0, -1).reverse()], st(lit, { soft: 0.4 }), { p: 2, r: 3 })];
}
// Meadow blade, read from the scene's tufts: a leaf-like blade (narrow at the ground, widest about a third up, long
// pointed tip), split along its centre line into a lit left half and a shade right half. Both halves are vertical
// gradients that start in the ground colour, so the blade grows out of the hill with no visible base line.
// lit/shade: [colour at the ground, colour at the tip]
export function grassBlade(bx, by, tx, ty, bw, lit, shade, bendk) {
  const c = [bx + (tx - bx) * 0.15 + (bendk || 0), by - (by - ty) * 0.6], n = 16, Lp = [], Rp = [], M = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t, x = u * u * bx + 2 * u * t * c[0] + t * t * tx, y = u * u * by + 2 * u * t * c[1] + t * t * ty;
    const dx = 2 * u * (c[0] - bx) + 2 * t * (tx - c[0]), dy = 2 * u * (c[1] - by) + 2 * t * (ty - c[1]), d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
    const w = bw * 0.5 * (t < 0.3 ? 0.6 + 0.4 * Math.sin(Math.PI / 2 * t / 0.3) : Math.pow((1 - t) / 0.7, 0.85));
    Lp.push([x - nx * w, y - ny * w]); Rp.push([x + nx * w, y + ny * w]); M.push([x, y]);
  }
  const left = Lp[3][0] < Rp[3][0] ? Lp : Rp, right = left === Lp ? Rp : Lp;
  const g = (c2) => ({ kind: 'linear', c0: c2[0], c1: c2[1], angle: 270, a0: 1, a1: 1, stops: [[0, c2[0], 1], [0.3, mix(c2[0], c2[1], 0.85), 1], [1, c2[1], 1]] });   // ground colour only at the foot
  return [B([...left, ...right.slice(0, -1).reverse()], st(g(shade), { soft: 0.35 }), { p: 2, r: 3 }), B([...left, ...M.slice(0, -1).reverse()], st(g(lit), { soft: 0.35 }), { p: 2, r: 3 })];
}
// short meadow tuft, measured from the tuft right of the big tree (scene px, base line y 597; doc = (scene - (980, 597)) * 3.7 + (400, 600)):
// [base x, tip x, tip y, width, front]. Colours sampled: lit half yellow-lime, shade half the hill's own mid green.
const SHORT_BLADES = [[962, 930, 588, 8, 0], [968, 942, 566, 11, 1], [972, 961, 540, 9, 0], [988, 996, 532, 7, 1], [994, 1018, 556, 9, 1], [997, 1022, 580, 8, 0]];
export const MEADOW_TUFTS = {
  'Short grass': { lit: ['#3fa838', '#8ed318'], shade: ['#2c9e38', '#44ad35'], back: 0.25 },
  'Short grass · shade': { lit: ['#1c8a3e', '#40aa29'], shade: ['#17803f', '#22913b'], back: 0.25 },
  'Short grass · teal': { lit: ['#1a7e66', '#6cc22a'], shade: ['#126a5e', '#2a9450'], back: 0.25 } };
export function meadowTuft(kind) {
  const K = MEADOW_TUFTS[kind] || MEADOW_TUFTS['Short grass'], back = L('Back blades', 0), front = L('Front blades', 1), D = (x, y) => [(x - 980) * 3.7 + 400, (y - 597) * 3.7 + 600];
  for (const [bx, tx, ty, w, isFront] of SHORT_BLADES) {
    const [X0, Y0] = D(980 + (bx - 980) * 0.6, 597), [X1, Y1] = D(tx, ty), dk = (c) => isFront ? c : [c[0], mix(c[1], c[0], K.back)];
    (isFront ? front : back).shapes.push(...grassBlade(X0, Y0 + 8, X1, Y1, w * 3.7 * 1.8, dk(K.lit), dk(K.shade)));
  }
  return doc(kind, 800, 700, [400, 600], ['Back blades', 'Front blades'], [back, front]);
}
// daisy clusters, measured from the scene: [head x, head y, radius, stem foot y or 0, opacity] in scene px around a foot
// point; doc = (scene - foot) * 5 + (400, 650). A tall daisy, smaller ones beside it, short leaves hiding the stem feet.
export const DAISY_CLUSTERS = {
  'Daisy cluster': { foot: [600, 628], heads: [[588, 583, 15, 629, 1], [562, 611, 9.5, 627, 1], [621, 604, 10, 628, 1], [642, 617, 7.5, 0, 0.75]],
    leaves: [[566, 630, 548, 620, 5], [576, 630, 586, 616, 4], [600, 630, 612, 618, 5], [630, 630, 650, 622, 5]] },
  'Daisy pair': { foot: [1062, 630], heads: [[1072, 598, 12.5, 631, 1], [1046, 618, 8.5, 0, 1]],
    leaves: [[1040, 632, 1028, 622, 5], [1066, 632, 1080, 620, 5], [1084, 632, 1096, 624, 4]] } };
export function daisyCluster(kind) {
  const K = DAISY_CLUSTERS[kind] || DAISY_CLUSTERS['Daisy cluster'], R = rng(77 + kind.length), [fx, fy] = K.foot, D = (x, y) => [(x - fx) * 5 + 400, (y - fy) * 5 + 650];
  const stems = L('Stems', 0), petals = L('Flowers', 1), leaves = L('Leaves', 2);
  for (const [x, y, r, foot, op] of K.heads) {
    const [X, Y] = D(x, y), Rr = r * 5;
    if (foot) { const [, FY] = D(x, foot); stems.shapes.push(S([[X, Y + Rr * 0.2, 10], [X + 4, (Y + FY) / 2, 10], [X + 2, FY, 11]], st(lin('#3f9e3e', '#2a8a3c', 90)), [0, 0], ['round', 'flat'])); }
    const hs = daisyHead(X, Y, Rr, R); if (op < 1) for (const h of hs) h.style.opacity = op;
    petals.shapes.push(...hs);
  }
  for (const [bx, by, tx, ty, w] of K.leaves) { const [X0, Y0] = D(bx, by), [X1, Y1] = D(tx, ty); leaves.shapes.push(...grassBlade(X0, Y0, X1, Y1, w * 5, ['#3aa838', '#5ebd2a'], ['#2e9e3a', '#3aa636'])); }
  return doc(kind, 800, 760, [400, 650], ['Stems', 'Flowers', 'Leaves'], [stems, petals, leaves]);
}
// tall meadow tuft: blades measured from the scene (scene px around the foot (265, 693); doc = (scene - foot) * 2.5 + (400, 600))
const TALL_BLADES = [[290, 250, 600, 0, '#46b328', '#34a52b'], [272, 175, 612, 0, '#46b328', '#34a52b'], [318, 300, 540, 0, '#5dbf1f', '#3fae29'],
  [302, 237, 495, 1, '#b0e014', '#5dbf1f'], [288, 197, 528, 1, '#bfe615', '#64c21d'], [274, 182, 560, 1, '#a7dd12', '#5abd1f'], [262, 158, 595, 1, '#9ad716', '#52b821'],
  [330, 347, 585, 1, '#a8dc12', '#5abc1f'], [342, 372, 620, 1, '#8fd116', '#4cb424'], [315, 322, 600, 1, '#b4e012', '#60c01e']];
export function tallMeadowGrass() {
  const back = L('Back blades', 0), front = L('Front blades', 1), D = (x, y) => [(x - 265) * 2.5 + 400, (y - 693) * 2.5 + 600];
  for (const [bx, tx, ty, isFront, lit, shade] of TALL_BLADES) { const [X0, Y0] = D(bx, 693), [X1, Y1] = D(tx, ty); (isFront ? front : back).shapes.push(...grassBlade(X0, Y0 + 10, X1, Y1, 100, ['#2f9f34', lit], ['#26963a', shade])); }
  return doc('Tall meadow grass', 800, 700, [400, 600], ['Back blades', 'Front blades'], [back, front]);
}
// Foreground leaf, read from the scene's close-ups: broad lanceolate (widest at ~40 %, pointed tip, narrowing into a
// short stalk), flat colours with crisp edges, split along a gently curved midrib into a lit half and a shade half.
// leafShapes(x, y, len, angle, width, lit, shade, bend) -> [whole leaf in shade, lit half]; angle in radians, 0 = right.
export function leafShapes(x, y, len, a, w, lit, shade, bend) {
  bend = bend == null ? 0.12 : bend; const c = Math.cos(a), s = Math.sin(a);
  const P = (u, v) => { const t = u / len, vv = v + bend * len * t * t; return [x + c * u - s * vv, y + s * u + c * vv]; };
  const prof = w / len >= 0.45 ? [[0.0, 0.02], [0.1, 0.08], [0.25, 0.4], [0.45, 0.5], [0.65, 0.46], [0.82, 0.33], [0.94, 0.15], [1, 0]]   // broad, rounder leaf
    : [[0.0, 0.02], [0.1, 0.05], [0.22, 0.36], [0.4, 0.5], [0.6, 0.44], [0.8, 0.26], [0.93, 0.09], [1, 0]];
  const side = (k) => prof.map(([t, h]) => P(t * len, k * h * w));
  const mid = prof.map(([t]) => P(t * len, 0));
  const top = side(-1), bot = side(1);
  return [B([...top, ...bot.slice(0, -1).reverse()], st(shade, { soft: 0.5 }), { p: 2, r: 3 }),
    B([...top, ...mid.slice(1, -1).reverse()], st(lit, { soft: 0.5 }), { p: 2, r: 3 })];
}
// a plant of such leaves fanning from one foot: n leaves over `spread` radians around `dir` (0 = straight up), the
// middle ones longest; a short stalk shows at the foot. Returns shapes, so a scene can put one fan behind an object and one in front.
export function leafFan(R, x, y, n, len, spread, lit, shade, dir, wk) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1), a = -Math.PI / 2 + (dir || 0) + (t - 0.5) * spread + R.sym(0.07), L0 = len * (1 - Math.abs(t - 0.5) * 0.55) * (0.88 + 0.24 * R());
    out.push(...leafShapes(x + (t - 0.5) * len * 0.12, y, L0, a, L0 * (wk || 0.4), lit, shade, (t < 0.5 ? -1 : 1) * 0.1));
  }
  return out;
}
export function leafPlant(kind) {
  const R = rng(7), back = L('Back leaves', 0), front = L('Front leaves', 1);
  const pal = kind === 'Dark' ? ['#0f5a50', '#0a4844', '#0c4f48', '#073c3c'] : ['#3aa055', '#2a8a4c', '#1f7a4c', '#14644a'];
  back.shapes.push(...leafFan(R, 400, 760, 5, 330, 1.9, pal[0], pal[1], 0));
  front.shapes.push(...leafFan(R, 400, 770, 4, 260, 1.5, pal[2], pal[3], 0.1));
  return doc('Leaf plant' + (kind ? ' · ' + kind.toLowerCase() : ''), 800, 800, [400, 770], ['Back leaves', 'Front leaves'], [back, front]);
}
// Glowing plant (the scene's lamp flowers, read from close-ups): a solid glowing bulb (pale-yellow centre, saturated
// yellow-orange rim with a fairly crisp edge, a tight warm halo about 2.3x its radius), a thin dark olive stem that
// curves and leans, and a small fan of broad lime leaves at its foot. o = { h: stem height (doc px), lean: -1..1,
// leaves: count, bulb: radius, seed }. Anchor = the foot of the stem, so place it with planted().
export function glowPlant(o) {
  o = o || {}; const R = rng(o.seed || 5), h = o.h || 300, lean = o.lean == null ? -0.35 : o.lean, br = o.bulb || 34, n = o.leaves == null ? 4 : o.leaves;
  const X = 200, Y = 760, tx = X + lean * h * 0.35, ty = Y - h;
  const halo = L('Halo', 0), stem = L('Stem', 1), leaves = L('Leaves', 2), bulb = L('Bulb', 3);
  const P = qb([X, Y], [X + lean * h * 0.05, Y - h * 0.55], [tx, ty], 12).map(([x, y], i, a) => [x, y, 7 - 3.5 * i / (a.length - 1)]);
  stem.shapes.push(S(P, st(lin('#5d8a2a', '#3d6a24', 0)), [0, 0], ['round', 'round'], { p: 2 }));
  for (let i = 0; i < n; i++) {     // broad leaves fanning out from the foot, lit lime on top, deeper green below
    const t = n === 1 ? 0.5 : i / (n - 1), a = -Math.PI / 2 + (t - 0.5) * 2.0 + R.sym(0.12), len = (90 + 50 * R()) * (1 - Math.abs(t - 0.5) * 0.5), w = len * 0.42;
    const c = Math.cos(a), sn = Math.sin(a), Q = (u, v) => [X + (t - 0.5) * 40 + c * u - sn * v, Y + sn * u + c * v];
    leaves.shapes.push(B([Q(0, 0), Q(len * 0.2, -w * 0.45), Q(len * 0.55, -w * 0.5), Q(len, -w * 0.05), Q(len * 0.6, w * 0.35), Q(len * 0.2, w * 0.3)],
      st(lin('#a6dc34', '#4aa02c', 90), { soft: 0.6, bands: [{ c: '#c8f060', a: 0.4, mode: 'out', dx: 0.08, dy: 0.12, s: 1 }] }), { p: 2, r: 4 }));
  }
  halo.shapes.push(E(tx, ty, br * 2.6, br * 2.6, st({ kind: 'radial', stops: [[0, '#ffe680', 0.75], [0.38, '#ffd23c', 0.55], [0.6, '#ffc21a', 0.22], [1, '#ffb400', 0]], x: 0.5, y: 0.5, r: 1 }), 0, { p: 0 }));
  bulb.shapes.push(E(tx, ty, br, br, st({ kind: 'radial', stops: [[0, '#fffbe6', 1], [0.5, '#fff2a8', 1], [0.85, '#ffd23a', 1], [1, '#f7b416', 1]], x: 0.45, y: 0.45, r: 1 }, { soft: 1.2 }), 0, { p: 0 }));
  return doc('Glow plant' + (o.h || o.lean != null || o.seed ? ' · ' + [h, lean, n, o.seed || 5].join(',') : ''), 400, 800, [X, Y], ['Halo', 'Stem', 'Leaves', 'Bulb'], [halo, stem, leaves, bulb]);
}
export function firefly() {
  const g = glow('Small glow'); g.name = 'Firefly';
  const bug = L('Firefly', 3);
  bug.shapes.push(E(370, 380, 26, 46, st('#f5e9b0', { opacity: 0.75 }), -0.6), E(430, 380, 26, 46, st('#f5e9b0', { opacity: 0.75 }), 0.6),
    E(400, 420, 18, 30, st(lin('#ffef7a', '#f2b51c', 90))), E(400, 380, 14, 14, st('#5b4a2a')));
  g.layers.push(bug); g.stages.push('Firefly'); return g;
}

/* ---------------- sheep ---------------- */
// wool body: cream with a warm light from the top-left, a soft brown rim, spiral curls; legs are short dark stubs under the wool
function woolBody(cx, cy, rx, ry, R, curls) {
  const out = [], pts = [];
  for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2, k = 1 + 0.005 * Math.sin(a * 16 + 0.7) + 0.006 * Math.sin(a * 3); pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
  out.push(B(pts.map(([x, y]) => [cx + (x - cx) * 1.035, cy + (y - cy) * 1.035]), st('#7b5643', { soft: 1 })));
  out.push(B(pts, st(rad('#f8ead6', '#dfc2a0', 1, 1, 0.3, 0.25, 1.15), { bands: [{ c: '#d9b08c', mode: 'out', dx: -0.05, dy: -0.07, s: 1, a: 0.6 }], soft: 0.5 })));
  const sw = [];
  for (let i = 0; i < curls; i++) {
    const a = R() * Math.PI * 2, d = Math.sqrt(R()) * 0.85, x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d, r = 9 + R() * 6;
    sw.push(S(spiral(x, y, r, 1.7, 2, R() * 6), st(R() < 0.55 ? '#fff8ec' : '#d8b08a', { opacity: 0.9, soft: 0.3 }), [0.2, 0], ['round', 'round'], { p: 2 }));
  }
  return { body: out, curls: sw };
}
function sheepHead(cx, cy, s, look) {   // look: -1 .. 1, where the pupils point (negative = left)
  look = look || 0;
  const ears = [E(cx - 52 * s, cy - 14 * s, 27 * s, 11 * s, st(lin('#7a5a49', '#4b352c', 90), { bands: [{ c: '#2f211b', mode: 'out', dx: -0.06, dy: -0.1, s: 1, a: 0.5 }] }), -0.55), E(cx + 52 * s, cy - 14 * s, 27 * s, 11 * s, st(lin('#6d4f40', '#433029', 90), { bands: [{ c: '#2f211b', mode: 'out', dx: -0.06, dy: -0.1, s: 1, a: 0.5 }] }), 0.55)];
  const face = B([[cx, cy - 58 * s], [cx + 27 * s, cy - 50 * s], [cx + 37 * s, cy - 15 * s], [cx + 42 * s, cy + 30 * s], [cx + 30 * s, cy + 60 * s], [cx, cy + 68 * s], [cx - 30 * s, cy + 60 * s], [cx - 42 * s, cy + 30 * s], [cx - 37 * s, cy - 15 * s], [cx - 27 * s, cy - 50 * s]],
    st(lin('#6a4c3e', '#4a342b', 70), { bands: [{ c: '#2f211b', mode: 'out', dx: -0.04, dy: -0.05, s: 1, a: 0.6 }, { c: '#7d5b4a', mode: 'in', dx: -0.2, dy: -0.25, s: 0.75, a: 0.5 }] }));
  const eyes = [], er = 22 * s;
  for (const dx of [-1, 1]) {
    const ex = cx + dx * 21 * s, ey = cy - 38 * s;
    eyes.push(E(ex, ey, er + 3 * s, er + 3 * s, st('#2c1f19'), 0, { p: 0 }), E(ex, ey, er, er, st(rad('#ffffff', '#dfe3ea', 1, 1, 0.35, 0.3, 1.2)), 0, { p: 0 }));
    const px = look ? look * 10 * s : dx * 2 * s, py = look ? -3 * s : 0; eyes.push(E(ex + px, ey + 2 * s + py, 9 * s, 9 * s, st('#16110e'), 0, { p: 0 }), E(ex + px - 2 * s, ey - 3 * s + py, 3 * s, 3 * s, st('#ffffff'), 0, { p: 0 }));
  }
  const mouth = S([[cx - 8 * s, cy + 40 * s, 2.4 * s], [cx, cy + 45 * s, 2.6 * s], [cx + 8 * s, cy + 40 * s, 2.4 * s]], st('#1d1410'), [0.3, 0.3]);
  return { ears, face, eyes, mouth };
}
export function sheep(o) {
  // o.turn: -1 .. 1 moves the head toward that side of the body and points the eyes there (the sheep looks sideways)
  o = o || {}; const turn = o.turn || 0, look = o.look == null ? turn : o.look;
  const R = rng(21);
  const legs = L('Legs (behind the wool)', 0), body = L('Wool', 1), curls = L('Curls', 2, { clip: 'stack' }), ears = L('Ears', 3), face = L('Face', 3), eyes = L('Eyes and mouth', 4);
  for (const [x, w, top] of [[292, 24, 540], [366, 24, 560], [438, 24, 560], [512, 24, 540]]) {   // short dark stubs: only the hooves show under the wool
    legs.shapes.push(S([[x, top, w], [x + 1, top + 38, w * 0.95]], st('#3a2b24'), [0, 0], ['flat', 'round'], { p: 2, r: 3 }));
    legs.shapes.push(B(roundRect(x - w * 0.64, top + 34, w * 1.28, 22, 9), st('#1f1814')));
  }
  const W = woolBody(400, 410, 205, 165, R, 0); body.shapes = W.body; curls.shapes = W.curls;
  // curls on a loose grid, as in the scene: clear pale spirals over the whole fleece
  for (let gy = 0; gy < 7; gy++) for (let gx = 0; gx < 9; gx++) {
    const x = 400 + (gx - 4 + (gy % 2) * 0.5) * 46 + R.sym(6), y = 410 + (gy - 3) * 46 + R.sym(6);
    if (((x - 400) / 192) ** 2 + ((y - 410) / 152) ** 2 > 1) continue;
    W.curls.push(S(spiral(x, y, 15 + R() * 3, 2, 3.4, R() * 6), st('#fdf6ea', { opacity: 0.92, soft: 0.3 }), [0.15, 0], ['round', 'round'], { p: 2 }));
  }
  curls.shapes = W.curls;
  // RULE (Christian): the head stays inside the body, so the dark face always sits on light wool. Only a sheep that
  // lowers its head to eat (o.eating) may break it. fitHead shrinks and lifts the head until face, ears and eyes all
  // lie inside the fleece ellipse with a small margin.
  const fitHead = (hx, hy, k) => {
    const pts = [[0, -64], [-37, -15], [37, -15], [-42, 30], [42, 30], [-30, 60], [30, 60], [0, 68], [-76, -4], [76, -4], [-45, -62], [45, -62]];
    const inside = (x, y, k2) => pts.every(([u, v]) => (((hx + u * k2) - 400) / (205 * 0.93)) ** 2 + (((y + v * k2) - 410) / (165 * 0.93)) ** 2 <= 1);
    let y = hy; for (let i = 0; i < 60 && !inside(hx, y, k); i++) { if (i % 2) k *= 0.98; else y -= 3; }
    return [y, k];
  };
  const [hy, hk] = o.eating ? [520, 1.6] : fitHead(400 + turn * 150, 470 - Math.abs(turn) * 10, 1.6);
  const H = sheepHead(400 + turn * 150, hy, hk, look); ears.shapes = H.ears; face.shapes = [H.face]; eyes.shapes = [...H.eyes, H.mouth];
  return doc('Sheep' + (turn ? (turn < 0 ? ' · looking left' : ' · looking right') : ''), 800, 800, [400, 596], ['Legs', 'Wool', 'Curls', 'Face', 'Eyes'], [legs, body, curls, ears, face, eyes]);
}
export function sheepHeadEl() {
  const R = rng(22);
  const tuft = L('Head wool', 2), ears = L('Ears', 0), face = L('Face', 1), eyes = L('Eyes and mouth', 3);
  const H = sheepHead(400, 470, 2); ears.shapes = H.ears; face.shapes = [H.face]; eyes.shapes = [...H.eyes, H.mouth];
  const TC = [[335, 355, 36], [372, 330, 38], [415, 325, 38], [458, 352, 36], [352, 300, 32], [398, 288, 34], [444, 302, 32]], tp = union(TC, 400, 330, null, 120);
  tuft.shapes.push(B(tp.map(([x, y]) => [400 + (x - 400) * 1.03, 330 + (y - 330) * 1.03]), st('#7b5643', { soft: 1 })), B(tp, st(rad('#fffaf0', '#e5c39f', 1, 1, 0.3, 0.25, 1.2), { soft: 0.4 })));
  for (const [x, y, r] of TC) tuft.shapes.push(S(spiral(x, y, r * 0.5, 1.5, 3, R() * 6), st('#d9b48f', { opacity: 0.8 }), [0.2, 0]));
  return doc('Sheep head', 800, 800, [400, 640], ['Ears', 'Face', 'Head wool', 'Eyes'], [ears, face, tuft, eyes]);
}

/* ---------------- village and dialog ---------------- */
function windowLit(x, y, w, h, arch) {
  const out = [E(x + w / 2, y + h / 2, w * 1.0, h * 0.85, st(rad('#ffc23a', '#ff9d1a', 0.45, 0)), 0, { p: 0 })];
  const pts = arch ? [...Array.from({ length: 9 }, (_, k) => { const a = Math.PI + k / 8 * Math.PI; return [x + w / 2 + Math.cos(a) * w / 2, y + w / 2 + Math.sin(a) * w / 2]; }), [x + w, y + h], [x, y + h]] : roundRect(x, y, w, h, 3);
  out.push(B(pts, st(lin('#ffe98a', '#f6a51f', 90), { soft: 0.4 }), { p: 0 }));
  out.push(S([[x + w / 2, y + 3, 2.6], [x + w / 2, y + h - 3, 2.6]], st('#1a2f5e', { opacity: 0.9 }), [0, 0], ['flat', 'flat'], { p: 0 }));
  if (h > 40) out.push(S([[x + 3, y + h * 0.5, 2.6], [x + w - 3, y + h * 0.5, 2.6]], st('#1a2f5e', { opacity: 0.9 }), [0, 0], ['flat', 'flat'], { p: 0 }));
  return out;
}
export function houses(kind) {
  const tall = kind === 'Village with tower';
  const back = L('Back houses', 0), front = L('Front houses', 1), roofs = L('Roof light', 2, { clip: 'stack' }), wins = L('Windows', 3);
  const wall = (c) => st(lin(c, mix(c, '#0d1a3a', 0.35), 90), { soft: 0.3 });
  if (tall) {
    back.shapes.push(B(poly([[440, 640], [440, 250], [470, 150], [500, 250], [500, 640]], 8), wall('#2b4a8a')), B(poly([[300, 640], [300, 400], [355, 335], [410, 400], [410, 640]], 8), wall('#2a4888')));
    front.shapes.push(B(poly([[160, 640], [160, 490], [215, 435], [270, 490], [270, 640]], 8), wall('#2f5092')), B(poly([[250, 640], [250, 470], [320, 400], [390, 470], [390, 640]], 8), wall('#2d4d90')),
      B(poly([[480, 640], [480, 520], [600, 520], [600, 640]], 8), wall('#2b4a8a')));
    roofs.shapes.push(B(poly([[440, 250], [470, 150], [470, 250]], 3), st('#3e63ad', { opacity: 0.8 })), B(poly([[250, 470], [320, 400], [320, 470]], 3), st('#3e63ad', { opacity: 0.7 })), B(poly([[160, 490], [215, 435], [215, 490]], 3), st('#3e63ad', { opacity: 0.7 })));
    wins.shapes.push(...windowLit(455, 270, 30, 44), ...windowLit(458, 350, 24, 34, true), ...windowLit(285, 500, 28, 40), ...windowLit(335, 500, 28, 40, true), ...windowLit(185, 560, 26, 34), ...windowLit(232, 565, 18, 28));
  } else {
    back.shapes.push(B(poly([[150, 640], [150, 470], [205, 410], [235, 410], [290, 470], [290, 640]], 8), wall('#2a4888')));
    front.shapes.push(B(poly([[270, 640], [270, 420], [330, 330], [440, 260], [560, 330], [620, 420], [620, 640]], 8), wall('#2f5092')), B(poly([[500, 290], [500, 230], [525, 230], [525, 305]], 2), wall('#2a4888')));
    roofs.shapes.push(B(poly([[270, 420], [330, 330], [440, 260], [440, 300], [300, 420]], 3), st('#4369b3', { opacity: 0.75 })), B(poly([[150, 470], [205, 410], [220, 410], [165, 470]], 3), st('#4369b3', { opacity: 0.7 })));
    wins.shapes.push(...windowLit(340, 450, 54, 64), ...windowLit(480, 470, 54, 58), ...windowLit(180, 540, 22, 36), ...windowLit(220, 540, 22, 36));
  }
  return doc(kind || 'Houses', 800, 720, [400, 640], ['Back', 'Front', 'Roof light', 'Windows'], [back, front, roofs, wins]);
}
// The village as the scene image draws it: dark navy houses with gabled roofs, chimneys and a spired tower, lit
// windows with panes and a warm glow. Measured on a 3x crop at scene (1040,370): doc = crop px, draw at size 1/3, anchor (0,0).
export function village() {
  const bush = L('Bushes', 0), body = L('Houses', 1), lit = L('Roof light', 2, { clip: 'stack' }), wins = L('Windows', 3);
  // colours sampled from the scene: deep navy walls (#0c3a75 at the top to #083366 low) that stand dark against the bright
  // cloud bank, roof slopes facing the light a step lighter, bushes a dark teal-navy
  const wall = st(lin('#0f3d78', '#093366', 90), { soft: 0.4 }), roofLit = st('#164a88', { opacity: 0.85 });
  for (const [x, y, r] of [[450, 452, 38], [492, 476, 26], [800, 505, 32], [838, 482, 26], [1395, 352, 30], [1425, 328, 42], [1462, 322, 30], [1472, 380, 42]]) bush.shapes.push(E(x, y, r, r * 0.92, st(lin('#0d5a80', '#09486a', 70)), 0, { p: 0 }));
  const H = [
    [[95, 560], [95, 430], [110, 396], [140, 385], [175, 396], [195, 430], [195, 560]],
    [[200, 560], [200, 365], [185, 365], [255, 290], [325, 365], [310, 365], [310, 560]],
    [[300, 560], [300, 378], [288, 378], [355, 303], [422, 378], [410, 378], [410, 560]],
    [[912, 400], [912, 372], [930, 372], [930, 395]], [[870, 600], [870, 440], [858, 440], [920, 385], [1000, 380], [1066, 440], [1055, 440], [1055, 600]],
    [[1145, 290], [1145, 260], [1162, 260], [1162, 290]], [[1050, 600], [1050, 362], [1040, 362], [1092, 282], [1232, 282], [1262, 362], [1250, 362], [1250, 600]],
    [[1255, 600], [1255, 165], [1360, 165], [1360, 600]], [[1235, 170], [1310, 45], [1385, 170]]];
  for (const h of H) body.shapes.push(B(poly(h, 8), clone(wall), { p: 0 }));
  for (const t of [[[185, 365], [255, 290], [255, 365]], [[288, 378], [355, 303], [355, 378]], [[858, 440], [920, 385], [930, 440]], [[1040, 362], [1092, 282], [1110, 362]], [[1235, 170], [1310, 45], [1310, 170]]])
    lit.shapes.push(B(poly(t, 6), clone(roofLit), { p: 0 }));
  for (const [x, y, w, h, arch] of [[233, 375, 45, 55], [337, 388, 45, 45], [125, 435, 18, 18], [150, 435, 18, 18], [905, 465, 52, 52], [1007, 465, 24, 42, 1],
    [1085, 375, 46, 62], [1175, 368, 46, 68, 1], [1188, 325, 30, 30, 1], [1278, 185, 46, 60, 1], [1286, 290, 34, 42], [1293, 370, 24, 24, 1]]) wins.shapes.push(...windowLit(x, y, w, h, !!arch));
  return { v: 1, name: 'Village', w: 1500, h: 620, anchor: [0, 0], bg: '#1d4f9e', stages: ['Village'], layers: [bush, body, lit, wins] };
}
export function dialogBar() {
  const frame = L('Frame', 0), panel = L('Panel', 1), avatar = L('Avatar ring', 2);
  frame.shapes.push(B(roundRect(40, 325, 720, 150, 75), st('#9fbfb0', { soft: 0.6, opacity: 0.9 }), { p: 0 }));
  panel.shapes.push(B(roundRect(45, 330, 710, 140, 70), st(lin('#1e4a40', '#163a36', 90), { opacity: 0.94 }), { p: 0 }));
  avatar.shapes.push(E(119, 400, 56, 56, st('#a9c4b6'), 0, { p: 0 }), E(119, 400, 52, 52, st(lin('#2a4a5a', '#1b3440', 90)), 0, { p: 0 }));
  return doc('Dialog bar', 800, 800, [400, 475], ['Frame', 'Panel', 'Avatar'], [frame, panel, avatar]);
}

// name -> builder, in the order of the element sheet
// crown palettes for the story trees (top, low, mid, front = [lit, shade]; back = backing colour)
export const CROWN_PALS = {
  'Lime': { top: ['#c4e51c', '#3aaa36'], low: ['#2aa244', '#11784a'], mid: ['#62c22c', '#26a040'], front: ['#4cb733', '#1f9a44'], back: '#147e4c' },
  'Spring': { top: ['#e6f262', '#84d02c'], low: ['#5cbc3a', '#25904a'], mid: ['#a2da3e', '#4cb436'], front: ['#8cd236', '#3caa3a'], back: '#2a8c4a' },
  'Night teal': { top: ['#96dca4', '#2a8c6c'], low: ['#1e7a68', '#0e4a5a'], mid: ['#52ae8c', '#1d7a66'], front: ['#40a084', '#176a60'], back: '#0f5a58' },
  'Autumn': { top: ['#ffcc3c', '#e2782a'], low: ['#c4582a', '#7a2e2a'], mid: ['#f2a434', '#c85a2a'], front: ['#ea8e30', '#b44c28'], back: '#7a3428' },
  'Blossom': { top: ['#ffdcec', '#ea8cbc'], low: ['#c86e9c', '#7a3a6a'], mid: ['#f6aed0', '#d276a8'], front: ['#eca4c8', '#c4649c'], back: '#7a3a66' } };
export const BARK_PALS = { 'Violet': ['#4e3e5a', '#2a2032', '#8c78aa', '#9a86b8'], 'Storm grey': ['#5a6478', '#262c3a', '#a8b8d0', '#b4c2d8'], 'Old brown': ['#6a4a34', '#2a1c16', '#c09a78', '#d0a882'] };

// ---- shared parts for the story trees (built like the meadow trees: clump crowns, painted bark) ----
// A crown in the left tree's manner: a teal backing union, dark low clumps behind, the lime top as ONE lumps shape,
// two or three mid clumps and one front clump (each its own round shape with storybook rim and inner clumps), leaf marks.
function storyCrown(R, c) {
  const pal = Object.assign({}, CROWN_PALS.Lime, typeof c.pal === 'string' ? CROWN_PALS[c.pal] : c.pal || {});
  if (c.sx || c.sy) { const sx = c.sx || 1, sy = c.sy || 1, by = c.by == null ? c.cy + 120 : c.by, T = ([x, y, r]) => [c.cx + (x - c.cx) * sx, by + (y - by) * sy, r * Math.sqrt(sx * sy)];   // widen or raise the crown about its base
    c = { ...c, top: c.top.map(T), low: c.low.map(T), mid: c.mid && c.mid.map(T), front: c.front && T(c.front) }; }
  const back = L('Crown backing', 0), low = L('Low clumps', 0, { jit: { p: 3 } }), top = L('Lime top', 2, { jit: { p: 3 } }), mid = L('Mid clumps', 2, { jit: { p: 3 } }), front = L('Front clump', 2), leaves = L('Leaf marks', 3, { clip: 'stack' });
  const ball = ([x, y, r], c0, c1) => E(x + R.sym(3), y + R.sym(3), r * (1 + R.sym(0.03)), r * 0.96, storybookStyle(c0, c1), 0, { p: 3, s: 0.04 });
  const all = [...c.top, ...c.low, ...(c.mid || []), ...(c.front ? [c.front] : [])];
  back.shapes.push(B(union(all.map(([x, y, r]) => [x, y, r * 0.92]), c.cx, c.cy, null, 160), st(lin(pal.back, mix(pal.back, '#0e4a58', 0.5), 90), { soft: 0.5 })));
  for (const p of c.low) { const b = ball(p, ...pal.low); b.style.rim = { ...b.style.rim, a: 0.3 }; low.shapes.push(b); }
  top.shapes.push({ id: uid(), type: 'clump', form: 'lumps', merge: 0.16, pts: [...c.top].sort((p, q) => q[2] - p[2]).map(([x, y, r]) => [x + R.sym(2), y + R.sym(2), r]), style: storybookStyle(...pal.top), jit: { p: 3, s: 0.02 } });
  for (const p of c.mid || []) mid.shapes.push(ball(p, ...pal.mid));
  if (c.front) front.shapes.push(ball(c.front, ...pal.front));
  for (const [x, y, r] of c.top) for (let k = 0; k < (r > 100 ? 4 : 2); k++) {     // pointed leaf marks near the lit rims
    const a = Math.PI * (1.15 + 0.7 * R()), d = r * (0.7 + 0.15 * R()), X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d, sz = r * (0.09 + 0.04 * R()), t = a + Math.PI / 2;
    leaves.shapes.push(B([[X - Math.cos(t) * sz, Y - Math.sin(t) * sz], [X + Math.cos(a) * sz * 0.4, Y + Math.sin(a) * sz * 0.4], [X + Math.cos(t) * sz, Y + Math.sin(t) * sz], [X - Math.cos(a) * sz * 0.9, Y - Math.sin(a) * sz * 0.9]],
      st(mix(pal.top[0], pal.top[1], 0.45), { opacity: 0.7, soft: 0.5 }), { p: 1 }));
  }
  return { back, low, top, mid, front, leaves, pal };
}
// Painted bark, like the oak's Dry brush trunk: thin see-through strokes along a trunk or limb (centreline pts
// [x, y, width]), lit colour on the left edge stepping to the shade colour on the right, faded tips, uneven strength.
function paintBark(layer, R, pts, lit, dark, n, k0) {
  n = n || 7;
  for (let i = 0; i < n; i++) {
    const k = -0.8 + 1.6 * (i + R.sym(0.3)) / (n - 1), c = mix(lit, dark, Math.min(1, Math.max(0, (k + 0.8) / 1.6)));
    const t0 = R() * 0.25, t1 = 1 - R() * 0.3, m = pts.length, sub = [];
    for (let j = 0; j < m; j++) {
      const t = j / (m - 1); if (t < t0 - 0.01 || t > t1 + 0.01) continue;
      const a = pts[Math.max(0, j - 1)], b = pts[Math.min(m - 1, j + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      const w = pts[j][2]; sub.push([pts[j][0] - dy * k * w / 2, pts[j][1] + dx * k * w / 2, Math.max(2, w * (k0 || 0.15))]);
    }
    if (sub.length < 2) continue;
    layer.shapes.push(S(sub, st(c, { opacity: 0.3 + 0.35 * R(), soft: 1, tips: { s: 0.15 + 0.3 * R(), e: 0.15 + 0.3 * R() } }), [0.3, 0.3], ['round', 'round'], { p: 1 }));
  }
}

// Story tree: a weeping willow (comfort, quiet talks). A clump crown (lime top, darker low clumps), a curtain of leafy
// fronds hanging from under it in three layers (teal at the back, lime in front), a gap where the trunk shows; painted bark.
export function willowTree(seed, o) {
  const R = rng(seed || 31); o = o || {}; const fl = o.len || 1;
  const backF = L('Back fronds', 0, { jit: { p: 2 } }), trunk = L('Trunk', 1), bark = L('Painted bark', 1, { clip: 'layer' }),
    midF = L('Mid fronds', 2, { jit: { p: 2 } }), frontF = L('Front fronds', 3, { jit: { p: 2 } }), leafL = L('Frond leaves', 3);
  const wood = st(lin('#9a5e2a', '#5a3626', 0), { soft: 0.5 });
  const limbs = [[[418, 540, 32], [396, 506, 26], [360, 480, 20], [322, 462, 13]], [[422, 536, 32], [454, 508, 26], [490, 486, 18], [514, 462, 11]]];
  const main = [[402, 790, 100], [400, 730, 80], [404, 660, 64], [412, 590, 54], [420, 520, 44], [424, 470, 36]];
  trunk.shapes.push(B([[318, 792], [350, 780], [372, 752], [380, 700], [430, 700], [436, 752], [456, 780], [490, 792], [404, 800]], clone(wood), { p: 1 }),
    ...limbs.map((l) => S(l, clone(wood), [0, 0.3], ['round', 'round'], { p: 1, s: 0.03 })), S(main, clone(wood), [0, 0.3], ['flat', 'round'], { p: 1, s: 0.03 }));
  bark.shapes.push(S([[340, 792, 46], [362, 730, 30], [378, 660, 20], [394, 590, 12], [406, 530, 6]], st('#d68a36', { opacity: 0.6, soft: 5 }), [0.1, 0.5], ['round', 'round'], { p: 1 }));
  paintBark(bark, R, main, '#f0a848', '#3e2420', 8); for (const l of limbs) paintBark(bark, R, l, '#e09a48', '#4a2a20', 4, 0.22);
  // its own crown (board note: the willow had borrowed the round clump crown): a low umbrella dome whose underside
  // hangs down in rounded tongues of leaves, combed strands curving out and down over it, the fronds falling below
  const P = o.pal || { top: ['#cce81c', '#66c22a'], mid: ['#7ccc26', '#3aac38'], low: ['#3aae3c', '#1a8a46'], front: ['#4cb733', '#1f9a44'], back: '#1a8a46' };
  const wsx0 = o.sx || 1, cxw = 420, ytop = 270, yb = 468, hwd = 250 * wsx0;
  const tongues = []; { const n = 8; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * 2 - 1; tongues.push([cxw + t * (hwd - 30), (hwd * 2 - 40) / n / 2 * R.range(1.02, 1.12), 46 + 70 * t * t + R.sym(10)]); } }
  // the top edge: a row of soft bumps along the arch (leaf clumps), not a smooth cap
  const bumps = []; for (let i = 0; i <= 9; i++) { const a = Math.PI * (1 - i / 9), r = R.range(44, 56); bumps.push([cxw + Math.cos(a) * (hwd - r * 0.8), yb - (yb - ytop - r) * Math.pow(Math.sin(a), 0.7) - 10 + R.sym(5), r]); }
  const archPts = union([...bumps, [cxw, yb - 40, hwd * 0.62]], cxw, yb - 30, null, 160).filter(([, y]) => y < yb - 30).sort((p, q) => Math.atan2(p[1] - (yb - 30), p[0] - cxw) - Math.atan2(q[1] - (yb - 30), q[0] - cxw));
  const dome = (k, dx, dy) => { const pts = archPts.map(([x, y]) => [cxw + dx + (x - cxw) * k, yb + dy - (yb - y) * k]);
    for (let i = tongues.length - 1; i >= 0; i--) { const [xc, hw, d] = tongues[i], X0 = cxw + dx + (xc - cxw) * k;
      pts.push([X0 + hw * k, yb + dy + 8], [X0 + hw * 0.82 * k, yb + dy + d * 0.62 * k], [X0 + hw * 0.3 * k, yb + dy + d * 0.97 * k], [X0 - hw * 0.3 * k, yb + dy + d * 0.97 * k], [X0 - hw * 0.82 * k, yb + dy + d * 0.62 * k]); }
    return pts; };
  const crownBack = L('Crown shade', 0), crown = L('Willow crown', 2), drapes = L('Underside shade', 2, { clip: 'layer' });
  crownBack.shapes.push(B(dome(1.03, 12, 16), st(lin(P.low[1], P.back, 90), { soft: 1 })));
  crown.shapes.push(B(dome(1, 0, 0), st({ kind: 'linear', c0: P.top[0], c1: P.low[1], angle: 70, a0: 1, a1: 1, stops: [[0, P.top[0], 1], [0.35, P.top[1], 1], [0.7, P.mid[1], 1], [1, P.low[1], 1]] },
    { soft: 0.8, rim: { c: '#eeff70', a: 0.45, w: 0.05, soft: 0.5 } })));
  // a soft darker band along the underside, so the hanging tongues read as hanging below the lit top
  drapes.shapes.push(B(dome(1, 0, 0).map(([x, y]) => [x + 10, y + 70]), st(mix(P.low[1], P.back, 0.4), { soft: 14, opacity: 0.45 })));
  const wsx = o.sx || 1, X = (x) => 420 + (x - 420) * wsx;
  // leafy fronds: a thin stem with small leaves along it, alternating sides, each leaf lit on its top-left
  const frond = (layer, x0, y0, len, w, out, c0, c1, leafC) => {
    const sway = R.sym(6), pts = [];
    for (let k = 0; k <= 6; k++) { const t = k / 6; pts.push([x0 + out * len * 0.22 * Math.sin(t * Math.PI * 0.8) + sway * t, y0 + len * t, w * (1 - 0.35 * t)]); }
    layer.shapes.push(S(pts, st(lin(c0, c1, 90), { soft: 1 }), [0.1, 0.7], ['round', 'round'], { p: 1, s: 0.04 }));
    const n = Math.round(len / 30);
    for (let i = 1; i < n; i++) {
      const t = i / n, j = Math.min(5, Math.floor(t * 6)), u = t * 6 - j, p = pts[j], q = pts[j + 1], x = p[0] + (q[0] - p[0]) * u, y = p[1] + (q[1] - p[1]) * u;
      const side = i % 2 ? 1 : -1, wd = (p[2] * (1 - u) + q[2] * u), a = Math.atan2(q[1] - p[1], q[0] - p[0]) + side * 0.55, lc = mix(leafC, c1, t * 0.6);
      layer.shapes.push(E(x + side * wd * 0.55, y, wd * 0.42, wd * 0.95, st(lin(mix(lc, '#e8ff70', 0.18), lc, 60), { soft: 0.6 }), a - Math.PI / 2, { p: 1 }));
    }
  };
  const shade = (x) => Math.min(1, Math.max(0, (x - 180) / 500)), rim = (x) => 470 + Math.abs(x - 420) * 0.08;
  for (let x = 196; x <= 650; x += 24) { const t = shade(x), len = 230 + 110 * Math.sin(Math.PI * (x - 180) / 480) + R.sym(25);
    frond(backF, X(x) + R.sym(5), rim(x) - 40, len * fl, 18, (x - 420) / 260, mix(P.low[0], P.low[1], t * 0.6), mix(P.low[1], P.back, t), mix(P.low[0], P.low[1], t * 0.6)); }
  for (let x = 206; x <= 644; x += 27) { if (x > 372 && x < 466) continue; const t = shade(x), len = 190 + 150 * Math.abs(x - 420) / 220 + R.sym(25);
    frond(midF, X(x) + R.sym(6), rim(x) - 40, len * fl, 20, (x - 420) / 240, mix(P.mid[0], P.mid[1], t), mix(P.mid[1], P.low[1], t), mix(P.mid[0], P.mid[1], t * 0.7)); }
  for (let x = 230; x <= 620; x += 33) { if (x > 352 && x < 488) continue; const t = shade(x), len = 140 + 110 * Math.abs(x - 420) / 200 + R.sym(20);
    frond(frontF, X(x) + R.sym(6), rim(x) + 30, len * fl, 18, (x - 420) / 230, mix(P.front[0], P.front[1], t), mix(P.front[1], P.low[1], t), mix(mix(P.top[0], P.top[1], 0.3), P.front[1], t)); }
  return doc('Willow' + (o.name ? ' · ' + o.name : ''), 860, 840, [420, 792], ['Back fronds', 'Trunk', 'Crown', 'Fronds'], [crownBack, backF, trunk, bark, midF, crown, drapes, frontF]);
}

// Story tree: the hollow tree, a sheep hideout. A stout trunk with a hollow at its foot closed by a small round-topped
// door, a lit round window higher up, and a lantern hanging from the right limb; a round lime crown on top.
export function hollowTree(seed, o) {
  const R = rng(seed || 41); o = o || {};
  const trunk = L('Trunk', 1), glaze = L('Bark light and shade', 1, { clip: 'layer' }), base = L('Moss and mushrooms', 3), hollow = L('Hollow and door', 3), win = L('Window', 3), lamp = L('Lantern', 4), glow = L('Warm glow', 4, { blend: 'screen' });
  const wood = st(lin('#9c5f2c', '#5a3626', 0), { soft: 0.5 });
  const tk = (pts, taper) => S(pts, clone(wood), taper || [0, 0.3], ['round', 'round'], { p: 1, s: 0.03 });
  trunk.shapes.push(B([[262, 872], [312, 856], [340, 820], [350, 760], [520, 760], [528, 820], [556, 856], [610, 872], [430, 884]], clone(wood), { p: 1 }),   // root flare
    tk([[440, 580, 58], [392, 512, 44], [346, 462, 30], [314, 436, 18]]), tk([[446, 570, 54], [500, 500, 40], [548, 456, 26], [582, 434, 16]]),          // limbs (under the trunk)
    S([[430, 872, 236], [432, 800, 206], [436, 700, 176], [440, 610, 150], [444, 530, 124], [446, 470, 100]], clone(wood), [0, 0.15], ['flat', 'round'], { p: 1, s: 0.03 }));
  glaze.shapes.push(S([[340, 864, 70], [352, 770, 52], [364, 670, 36], [378, 580, 22], [392, 510, 10]], st('#d8903a', { opacity: 0.75, soft: 8 }), [0.1, 0.5], ['round', 'round'], { p: 1 }),
    S([[530, 860, 64], [520, 760, 48], [510, 660, 34], [500, 570, 20]], st('#3a221e', { opacity: 0.5, soft: 9 }), [0.2, 0.5], ['round', 'round'], { p: 1 }));
  for (const [x, y0, y1] of [[392, 600, 720], [468, 560, 690], [500, 720, 820], [372, 740, 830]])     // a few soft bark grooves
    glaze.shapes.push(S([[x, y0, 7], [x + 4, (y0 + y1) / 2, 9], [x + 2, y1, 5]], st('#4a2a20', { opacity: 0.35, soft: 2.5 }), [0.3, 0.3], ['round', 'round'], { p: 1 }));
  const main = [[430, 872, 236], [432, 800, 206], [436, 700, 176], [440, 610, 150], [444, 530, 124], [446, 470, 100]];
  paintBark(glaze, R, main, '#f2aa4c', '#3a221e', 11, 0.08);
  for (const l of [[[440, 580, 58], [392, 512, 44], [346, 462, 30], [314, 436, 18]], [[446, 570, 54], [500, 500, 40], [548, 456, 26], [582, 434, 16]]]) paintBark(glaze, R, l, '#e8a04a', '#4a2a20', 4, 0.2);
  // roots spreading into the grass, lit on top
  for (const r of [[[372, 846, 40], [322, 866, 24], [280, 876, 12]], [[492, 846, 36], [540, 864, 22], [586, 874, 10]]]) {
    trunk.shapes.splice(1, 0, S(r, clone(wood), [0, 0.6], ['round', 'round'], { p: 1 }));
    glaze.shapes.push(S(r.map(([x, y, w]) => [x, y - w * 0.25, w * 0.35]), st('#e8a04a', { opacity: 0.5, soft: 2 }), [0.2, 0.6], ['round', 'round'], { p: 1 }));
  }
  const C = storyCrown(R, { cx: 436, cy: 330, top: [[436, 292, 170], [306, 352, 100], [570, 352, 104], [356, 222, 98], [522, 216, 104]],
    low: [[290, 436, 76], [400, 450, 72], [482, 452, 74], [580, 432, 78]], mid: [[330, 380, 74], [548, 376, 76]], front: [440, 396, 84], pal: o.pal, sx: o.sx, sy: o.sy, by: 470 });
  // moss on the roots and two little mushrooms at the foot
  base.shapes.push(B(union([[318, 860, 11], [336, 855, 13], [354, 852, 10]], 336, 857, null, 40), st(lin('#86c82a', '#3a9a3a', 70), { opacity: 0.85, soft: 1.5 }), { p: 1 }));
  for (const [x, y, s] of o.mushrooms === false ? [] : [[548, 870, 1], [572, 874, 0.7]]) base.shapes.push(
    S([[x, y, 9 * s], [x + 1, y - 16 * s, 8 * s]], st(lin('#fff4dc', '#d8c6a8', 0), { soft: 0.5 }), [0, 0], ['flat', 'round'], { p: 0 }),
    B([[x - 18 * s, y - 14 * s], [x - 12 * s, y - 28 * s], [x, y - 33 * s], [x + 12 * s, y - 28 * s], [x + 18 * s, y - 14 * s], [x, y - 12 * s]], st(lin('#f08850', '#b8402c', 60), { soft: 0.5 }), { p: 0 }),
    E(x - 6 * s, y - 24 * s, 3 * s, 2.5 * s, st('#fff0e0', { opacity: 0.9 }), 0, { p: 0 }), E(x + 6 * s, y - 20 * s, 2.5 * s, 2 * s, st('#fff0e0', { opacity: 0.9 }), 0, { p: 0 }));
  // the hollow: a dark arched opening, its inner right edge catching the light, the door set a little inside
  const arch = (cx, yb, w, h, n) => { const r = w / 2, pts = [[cx - r, yb], [cx - r, yb - h + r]]; for (let k = 1; k < n; k++) { const a = Math.PI + Math.PI * k / n; pts.push([cx + r * Math.cos(a), yb - h + r + r * Math.sin(a)]); } pts.push([cx + r, yb - h + r], [cx + r, yb]); return pts; };
  hollow.shapes.push(B(arch(430, 866, 112, 158, 10), st(lin('#2a1612', '#3e2218', 0), { soft: 0.6 }), { p: 0 }),
    S(arch(430, 862, 104, 150, 10).slice(5, 11).map(([x, y]) => [x, y, 6]), st('#c47a3e', { opacity: 0.8, soft: 1.5 }), [0.3, 0.1], ['round', 'round'], { p: 0 }),
    B(arch(434, 866, 84, 132, 10), st(lin('#c98040', '#8a4a26', 0), { soft: 0.6 }), { p: 0 }));
  for (const x of [410, 434, 458]) hollow.shapes.push(S([[x, 752, 3], [x, 864, 3]], st('#6e3a20', { opacity: 0.6, soft: 0.5 }), [0, 0], ['flat', 'flat'], { p: 0 }));   // planks
  hollow.shapes.push(S([[396, 790, 5], [472, 790, 5]], st('#6e3a20', { opacity: 0.55, soft: 0.5 }), [0, 0], ['round', 'round'], { p: 0 }),
    E(460, 812, 6, 6, st(rad('#ffe08a', '#c8902a', 1, 1, 0.35, 0.35, 1), { soft: 0.4 }), 0, { p: 0 }),                       // knob
    E(430, 874, 66, 10, st(lin('#8a8f9a', '#5e6370', 90), { soft: 0.8 }), 0, { p: 1 }));                                       // a flat step stone
  // a round lit window
  win.shapes.push(E(486, 640, 30, 30, st('#3a2018', { soft: 0.5 }), 0, { p: 0 }), E(486, 640, 23, 23, st(rad('#fff2b8', '#f0a040', 1, 1, 0.4, 0.4, 1), { soft: 0.4 }), 0, { p: 0 }),
    S([[486, 618, 4], [486, 662, 4]], st('#5a3020', { soft: 0.4 }), [0, 0], ['flat', 'flat'], { p: 0 }), S([[464, 640, 4], [508, 640, 4]], st('#5a3020', { soft: 0.4 }), [0, 0], ['flat', 'flat'], { p: 0 }));
  // a lantern hanging from the right limb
  trunk.shapes.splice(1, 0, tk([[488, 590, 30], [540, 566, 18], [580, 556, 10]], [0, 0.4]));   // a short branch stub for the lantern
  const lx = 574, ly = 600;
  lamp.shapes.push(S([[lx, 560, 2], [lx, ly - 4, 2]], st('#3a2a22', { soft: 0.3 }), [0, 0], ['round', 'round'], { p: 0 }),
    B([[lx - 14, ly], [lx + 14, ly], [lx + 18, ly + 8], [lx + 14, ly + 36], [lx - 14, ly + 36], [lx - 18, ly + 8]], st(rad('#fff4c0', '#f0b048', 1, 1, 0.45, 0.4, 1), { soft: 0.5 }), { p: 0 }),
    S([[lx - 16, ly - 2, 5], [lx + 16, ly - 2, 5]], st('#4a3226', { soft: 0.4 }), [0, 0], ['round', 'round'], { p: 0 }), S([[lx - 16, ly + 38, 5], [lx + 16, ly + 38, 5]], st('#4a3226', { soft: 0.4 }), [0, 0], ['round', 'round'], { p: 0 }));
  glow.shapes.push(E(574, 618, 70, 70, st(rad('#ffd27a', '#ffd27a', 0.55, 0, 0.5, 0.5, 1)), 0, { p: 0 }), E(486, 640, 64, 64, st(rad('#ffcf70', '#ffcf70', 0.45, 0, 0.5, 0.5, 1)), 0, { p: 0 }),
    E(434, 820, 70, 50, st(rad('#ffcf70', '#ffcf70', 0.12, 0, 0.5, 0.5, 1)), 0, { p: 0 }));
  if (o.lantern === false) { lamp.shapes.length = 0; glow.shapes.splice(0, 1); trunk.shapes.splice(1, 1); }
  if (o.window === false) { win.shapes.length = 0; glow.shapes.splice(o.lantern === false ? 0 : 1, 1); }
  return doc('Hollow tree' + (o.name ? ' · ' + o.name : ''), 860, 900, [430, 870], ['Back clumps', 'Trunk', 'Crown', 'Hollow, door, window', 'Lantern and glow'], [C.back, C.low, trunk, glaze, C.top, C.mid, C.front, C.leaves, hollow, win, lamp, base, glow]);
}

// Story tree: the old crooked tree at the meadow's edge. Bare, twisty and darker (violet-brown), with soft rounded
// branches that curl at their tips like tentacles (a quiet hint of what lives beyond), a cool moonlit rim on the
// upper-left of every limb and a knot hole. Spooky but soft: no spikes, no sharp tips.
export function crookedTree(seed, o) {
  const R = rng(seed || 53); o = o || {}; const BP = BARK_PALS[o.bark || 'Violet'], cu = o.curl || 1, sp = o.spread || 1;
  const wood = L('Trunk and branches', 1), rimL = L('Moonlit rim', 1, { clip: 'layer' }), shadeL = L('Shade', 1, { clip: 'layer' }),
    knot = L('Knot hole', 2);
  const bark = st(lin(BP[0], BP[1], 0), { soft: 0.5 });
  // a branch that bends more and more and ends in a soft curl
  const curl = (x, y, ang, len, w, dir, turns) => {
    const pts = [], n = 22; let a = ang * Math.PI / 180, px = x, py = y;
    for (let k = 0; k <= n; k++) {
      const t = k / n; pts.push([px, py, Math.max(w * 0.22, w * (1 - 0.72 * t))]);
      const step = len / n * (1 - 0.45 * t); a += dir * (0.025 + (turns || 1) * 0.55 * Math.pow(t, 4)) + 0.03 * Math.sin(k * 0.9 + x); px += Math.cos(a) * step; py += Math.sin(a) * step;   // wavy, curling only at the end
    }
    return pts;
  };
  const branches = [
    curl(420, 560, -90 - 72 * sp, 380, 44, 1, 1.1 * cu), curl(436, 606, -90 + 76 * sp, 350, 40, -1, cu), curl(400, 450, -94, 300 * (o.tall || 1), 36, -1, 0.9 * cu),
    curl(404, 486, -90 - 42 * sp, 230, 26, 1, 1.2 * cu), curl(414, 470, -90 + 34 * sp, 250, 28, 1, cu)];
  for (const [bi, t, da, len, w, dir] of [[1, 0.5, -45, 120, 15, 1], [2, 0.5, 50, 100, 14, 1]]) {   // twigs off the big limbs
    const b = branches[bi], p = b[Math.floor(b.length * t)], q = b[Math.floor(b.length * t) + 1], a = Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI + da;
    branches.push(curl(p[0], p[1], a, len, w, dir, 1.2));
  }
  const trunkPts = [[396, 806, 170], [382, 740, 126], [396, 670, 102], [430, 600, 86], [436, 530, 72], [414, 470, 60], [402, 436, 48]];
  wood.shapes.push(B([[286, 812], [326, 800], [346, 770], [356, 730], [446, 730], [458, 770], [480, 800], [516, 812], [400, 820]], clone(bark), { p: 1 }));
  wood.shapes.push(S([[350, 800, 26], [300, 810, 18], [268, 800, 10], [262, 784, 6]], clone(bark), [0, 0.3], ['round', 'round'], { p: 1 }));   // a root curling up
  for (const b of branches) wood.shapes.push(S(b, clone(bark), [0, 0], ['round', 'round'], { p: 1, s: 0.03 }));
  wood.shapes.push(S(trunkPts, clone(bark), [0, 0.2], ['flat', 'round'], { p: 1, s: 0.03 }));
  // moonlight from the top-left: a soft pale-violet band on each limb's upper-left side, and on the trunk's left edge
  const offset = (pts, k) => pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    let nx = -dy, ny = dx; if (nx + ny > 0) { nx = -nx; ny = -ny; } return [p[0] + nx * p[2] * k, p[1] + ny * p[2] * k, p[2] * 0.42]; });
  for (const b of [...branches.map((b) => b.slice(Math.floor(b.length * 0.28))), trunkPts]) rimL.shapes.push(S(offset(b, 0.36), st(BP[2], { opacity: 0.5, soft: 3, tips: { s: 0.3, e: 0.15 } }), [0.2, 0.3], ['round', 'round'], { p: 1 }));
  // twisted bark: strokes that wind around the trunk (offset swings from side to side), moonlit on the left
  paintBark(shadeL, R, trunkPts, BP[3], mix(BP[1], '#000000', 0.3), 9, 0.1);
  for (const b of branches.slice(0, 5)) paintBark(shadeL, R, b.slice(0, Math.ceil(b.length * 0.7)), BP[2], mix(BP[1], '#000000', 0.25), 4, 0.2);
  for (let i = 0; i < 3; i++) { const ph = i * 2.1; shadeL.shapes.push(S(trunkPts.map(([x, y, w], j) => [x + Math.sin(j * 0.9 + ph) * w * 0.32, y, w * 0.1]), st(mix(BP[1], '#000000', 0.4), { opacity: 0.22, soft: 3 }), [0.3, 0.3], ['round', 'round'], { p: 1 })); }
  shadeL.shapes.push(S([[452, 800, 50], [430, 720, 40], [452, 640, 30], [462, 580, 20]], st(mix(BP[1], '#000000', 0.2), { opacity: 0.3, soft: 10 }), [0.2, 0.4], ['round', 'round'], { p: 1 }));
  // a knot hole (dark, with a faint lit lower lip)
  knot.shapes.push(E(416, 650, 13, 19, st('#1c1420', { soft: 0.8 }), -0.25, { p: 0 }), S([[406, 666, 4], [416, 672, 5], [426, 666, 4]], st(BP[2], { opacity: 0.55, soft: 1.5 }), [0.3, 0.3], ['round', 'round'], { p: 0 }));
  return doc('Crooked tree' + (o.name ? ' · ' + o.name : ''), 860, 840, [400, 806], ['Trunk and branches', 'Moonlight', 'Knot'], [wood, rimL, shadeL, knot]);
}

export const ELEMENTS = {
  ...Object.fromEntries(Object.entries(KITS).map(([k, f]) => ['Kit · ' + k, (seed) => f(seed || 0)])),   // generative storybook kits (kits.js)
  ...Object.fromEntries(BUSH_KINDS.map((k) => ['Kit · Bush · ' + k, (seed) => KITS.Bush(seed || 0, { kind: k })])),
  ...Object.fromEntries(STAR_KINDS.map((k) => ['Kit · Star · ' + k, (seed) => KITS.Star(seed || 0, { kind: k })])),
  ...Object.fromEntries(CITY_KINDS.map((k) => ['Kit · City · ' + k, (seed) => KITS.City(seed || 0, { kind: k })])),
  ...Object.fromEntries(MOON_PHASES.map((k) => ['Kit · Moon · ' + k, (seed) => KITS.Moon(seed || 0, { phase: k })])),
  'Willow': () => willowTree(), 'Hollow tree': () => hollowTree(), 'Crooked tree': () => crookedTree(),
  'Round tree': () => roundTree(), 'Flat-top tree': () => flatTopTree(), 'Oak crown · clumps': () => oakDome().edit,   // the side tree was dropped from the list (board note); sideTree() stays for the scene's o.side option
 
  'Round bush': () => bushEl('Round bush'), 'Big bush': () => bushEl('Big bush'), 'Flat bush': () => flatBush(), ...Object.fromEntries(Object.keys(FLAT_BUSH_KINDS).slice(1).map((k) => ['Flat bush · ' + k.toLowerCase(), () => flatBush(k)])),
  ...Object.fromEntries(Object.keys(GRASS_KINDS).map((k) => [k, () => grassTuft(k)])), ...Object.fromEntries(Object.keys(DAISY_KINDS).map((k) => [k, () => daisy(k)])), 'Rock': rock,
  'Moon': moon, 'Star': () => star('Star'), 'Sparkle star': () => star('Sparkle star'), 'Gold star': goldStar, 'Big cloud': () => cloud('Big cloud'), 'Small cloud': () => cloud('Small cloud'),
  'Glow': () => glow('Glow'), 'Glow plant': () => glowPlant(), 'Leaf plant': () => leafPlant(), 'Tall meadow grass': tallMeadowGrass, ...Object.fromEntries(Object.keys(MEADOW_TUFTS).map((k) => [k, () => meadowTuft(k)])), ...Object.fromEntries(Object.keys(DAISY_CLUSTERS).map((k) => [k, () => daisyCluster(k)])), 'Leaf plant dark': () => leafPlant('Dark'), 'Firefly': firefly, 'Sheep': () => sheep(), 'Sheep looking left': () => sheep({ turn: -0.3, look: 0.6 }), 'Sheep looking right': () => sheep({ turn: 0.45 }), 'Sheep head': sheepHeadEl, 'Houses': () => houses('Houses'), 'Village with tower': () => houses('Village with tower'), 'Village': village, 'Dialog bar': dialogBar,
};
