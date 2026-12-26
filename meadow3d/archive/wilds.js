// The two wild ends of the wide meadow, painted from scratch:
//   the coast (far left):  tall chalk cliffs sweeping into the distance above a bay, a beach with surf, a lighthouse
//   the wood (far right):  first a bluebell wood with a winding path, then a stream between mossy boulders and high trees
// Everything is drawn in world units (y down, 0..941). `mask` = true paints plain white wherever it isn't open sky.
// The moving parts (surf and glitter, flowing water, moonbeams, lighthouse beam) are shaders at the end of the file.
import { DW, DH, mk } from './signature.js';
import { NOISE_GLSL } from './scene3d.js';

export const rnd = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(lerp(v, q[i], t)).toString(16).padStart(2, '0')).join(''); };
const rgba = (h, a) => `rgba(${hex(h).join(',')},${a})`;
const vg = (c, stops) => { const y0 = stops[0][0], y1 = stops[stops.length - 1][0], g = c.createLinearGradient(0, y0, 0, y1); for (const [y, col] of stops) g.addColorStop((y - y0) / (y1 - y0), col); return g; };
const hg = (c, x0, x1, stops) => { const g = c.createLinearGradient(x0, 0, x1, 0); for (const [t, col] of stops) g.addColorStop(t, col); return g; };
// a smooth curve through points (Catmull-Rom), as a dense list
export const curve = (P, n = 10) => { const out = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], d = P[i + 1], e = P[Math.min(P.length - 1, i + 2)];
  for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t2 + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t3))); } } out.push(P[P.length - 1]); return out; };
const poly = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
const yAt = (pts, x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, b] = pts[i - 1], [p, q] = pts[i]; return b + (q - b) * (x - a) / (p - a || 1); } return pts[pts.length - 1][1]; };
// value noise for slow variation in colour and density
const N1 = (() => { const R = rnd(4711), t = Array.from({ length: 512 }, R); return (x) => { const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f); return lerp(t[i & 511], t[(i + 1) & 511], s); }; })();
const N2 = (x, y) => { const j = Math.floor(y), f = y - j, s = f * f * (3 - 2 * f); return lerp(N1(x + j * 37.7), N1(x + (j + 1) * 37.7), s); };
// paint on a layer of its own (same scale and place as c), then lay it on c
function onLayer(c, fn, after) { const L = mk(c.canvas.width, c.canvas.height), x = L.getContext('2d'); x.setTransform(c.getTransform()); fn(x); if (after) { x.globalCompositeOperation = 'destination-in'; after(x); } c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(L, 0, 0); c.restore(); }

// ------------------------------------------------------------------ the coast ------------------------------------------------
export const CX = -3 * DW, SEA = 500;                     // the coast screen's left edge; the sea's horizon
const VP = [215, SEA];                                    // the cliffs shrink toward this point on the horizon (screen units)
// the great cliff: its top edge zigzags toward the viewer (out-in-out-in...), each outer corner has a foot on the beach
const EDGE = [[752, 332], [872, 418], [836, 446], [985, 548], [938, 584], [1100, 700], [1046, 742], [1215, 868], [1170, 905], [1290, 1000]];
const FEET = [[672, 690], [716, 800], [806, 935], [915, 1080], [1040, 1220]];
// the down behind the edge: skyline from the cliff top to the valley before the hedge hill (screen units; runs on past the screen)
const SKYLINE = [[752, 332], [820, 318], [930, 330], [1060, 372], [1200, 440], [1340, 520], [1480, 594], [1600, 636], [1720, 648]];
export const COAST_CREST = curve(SKYLINE, 4).map(([x, y]) => [x + CX, y]).filter(([x]) => x < -3330);
export const LIGHT = { x: CX + 948, y: 336, h: 118 };      // lighthouse: foot and height
const shoreX = (() => { const P = [[222, 505], [280, 532], [338, 560], [474, 620], [560, 662], [618, 710], [650, 800], [716, 935], [742, 980]].map(([x, y]) => [y, x]); const L = curve(P, 6); return (y) => yAt(L, y); })();   // the beach's waterline: x at height y

function headland(c, s, o, mask) {
  // one chalk headland = the great cliff's shape shrunk by s toward the vanishing point; haze pales it with distance
  const T = ([x, y]) => [VP[0] + (x - VP[0]) * s + (o.dx || 0), VP[1] + (y - VP[1]) * s * (y < SEA ? o.tall || 1 : 1)], hz = o.haze, R = rnd(o.seed);
  const H = (col, k = 1) => mix(col, '#6f97cf', clamp(hz * k));
  const ray = (k) => [VP[0] + 457 * k, VP[1] + 190 * k];   // all the cliffs stand on one line toward the horizon
  const E = EDGE.map(T), F = o.full ? FEET.map(T) : [0, 1, 2, 3, 4].map((i) => ray(lerp(s, o.next, i * 0.42))), sky = curve(SKYLINE, 6).map(T);
  // the ragged top edge
  const segs = []; for (let i = 0; i < E.length - 1; i++) { const a = E[i], b = E[i + 1], n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9)), pts = []; for (let k = 0; k <= n; k++) { const t = k / n, e = k && k < n ? 1 : 0; pts.push([lerp(a[0], b[0], t) + e * (R() - 0.5) * 15 * s, lerp(a[1], b[1], t) + e * (R() - 0.5) * 7 * s - Math.sin(t * Math.PI) * 9 * s]); } segs.push(pts); }
  c.save(); if (!o.full) { const e = ray(1.02); poly(c, [[VP[0] - 40, 0], [VP[0] - 40, VP[1] + 1], [VP[0], VP[1] + 1], e, [1700, e[1]], [1700, 0]]); c.clip(); }
  const buttresses = []; for (let i = 0; i < F.length; i++) { const top = segs[i * 2]; if (top) buttresses.push({ top, foot: F[i], next: F[i + 1] || (o.full ? [F[i][0] + 130 * s, F[i][1] + 140 * s] : ray(lerp(s, o.next, (i + 1) * 0.42))) }); }
  // each buttress: a face from its outer corner back into the notch, farther ones first
  for (const b of buttresses) {
    const A = b.top[0], B = b.top[b.top.length - 1], fa = b.foot, fb = o.full ? [lerp(fa[0], b.next[0], 1.15) + 50 * s, b.next[1] + 60 * s] : [b.next[0] + 60 * s, b.next[1] + 40 * s];
    const side = curve([A, [lerp(A[0], fa[0], 0.22) + 7 * s, lerp(A[1], fa[1], 0.3)], [lerp(A[0], fa[0], 0.5) - 5 * s, lerp(A[1], fa[1], 0.62)], [lerp(A[0], fa[0], 0.8) - 3 * s, lerp(A[1], fa[1], 0.88)], fa], 6);
    const shape = [...b.top, [B[0] + 34 * s, B[1] + 40 * s], fb, ...side.slice().reverse()];
    if (mask) { c.fillStyle = '#fff'; poly(c, shape); c.fill(); continue; }
    c.save(); c.shadowColor = `rgba(24,40,96,${0.55 * (1 - hz)})`; c.shadowBlur = 40 * s * c.getTransform().a; c.shadowOffsetX = -7 * s * c.getTransform().a;   // it shades the face behind it
    c.fillStyle = hg(c, fa[0] - 10 * s, B[0] + 20 * s, [[0, H('#fffdf2')], [0.24, H('#eef0f3')], [0.5, H('#dfe6f1')], [0.8, H('#aebcdd')], [1, H('#8193c6')]]); poly(c, shape); c.fill(); c.restore();
    c.save(); poly(c, shape); c.clip();
    const at = (u, v) => { const k = u * (b.top.length - 1), i = Math.min(b.top.length - 2, Math.floor(k)), f = k - i, p = [lerp(b.top[i][0], b.top[i + 1][0], f), lerp(b.top[i][1], b.top[i + 1][1], f)], q = [lerp(fa[0], fb[0], u), lerp(fa[1], fb[1], u)]; const m = Math.sin(v * Math.PI) * (6 - 12 * N1(u * 9 + o.seed)) * s; return [lerp(p[0], q[0], v) + m, lerp(p[1], q[1], v)]; };
    // gullies and ribs running down the chalk: broad soft ones first, then finer ones
    for (const [cnt, w0, w1, a0, blur] of [[9, 16, 34, 0.3, 5], [22, 5, 13, 0.34, 1.6], [46, 1.4, 4, 0.36, 0]]) {
      c.filter = blur * s > 0.4 ? `blur(${blur * s * c.getTransform().a}px)` : 'none';
      for (let i = 0; i < cnt; i++) { const u = (i + R()) / cnt, w = lerp(w0, w1, R()) * s, v0 = R() < 0.6 ? 0 : R() * 0.4, v1 = Math.min(1, v0 + 0.3 + R() * 0.75), lit = R() < 0.42;
        const L = [], Q = []; for (let k = 0; k <= 9; k++) { const t = k / 9, v = lerp(v0, v1, t), p = at(u, v), ww = w * Math.sin(Math.PI * Math.min(1, t * 0.82 + 0.16)); L.push([p[0] - ww / 2, p[1]]); Q.unshift([p[0] + ww / 2, p[1]]); }
        c.fillStyle = lit ? `rgba(255,253,240,${a0 * (0.8 + R() * 0.7) * (1 - hz * 0.6)})` : rgba(R() < 0.75 ? '#6d82bd' : '#8f8fb4', a0 * (0.42 + R() * 0.6) * (1 - hz * 0.7)); poly(c, [...L, ...Q]); c.fill(); } }
    c.filter = 'none';
    // thin flint bands, following the beds of the chalk
    for (let i = 0; i < 9; i++) { const v = 0.07 + i * 0.1 + R() * 0.03; c.strokeStyle = `rgba(84,100,156,${(0.09 + R() * 0.09) * (1 - hz)})`; c.lineWidth = (0.9 + R() * 1.3) * s; c.setLineDash([(20 + R() * 40) * s, (8 + R() * 26) * s]); c.beginPath(); for (let u = 0; u <= 1.001; u += 0.05) { const p = at(u, v + 0.012 * N1(u * 12 + i)); u ? c.lineTo(...p) : c.moveTo(...p); } c.stroke(); } c.setLineDash([]);
    // grass that has found a hold on the lower ledges
    c.filter = `blur(${1.2 * s * c.getTransform().a}px)`; for (let i = 0; i < (o.full ? 60 : 0); i++) { const u = 0.35 + R() * 0.6, v = 0.42 + R() * 0.5, p = at(u, v); if (N2(u * 6 + o.seed, v * 5) < 0.5) continue; c.fillStyle = rgba(H(R() < 0.5 ? '#4f9a4a' : '#2f7a55'), 0.3 + R() * 0.25); c.beginPath(); c.ellipse(p[0], p[1], (4 + R() * 9) * s, (3 + R() * 5) * s, 1.2, 0, 7); c.fill(); } c.filter = 'none';
    // the cool foot of the wall, and the shadow right under the turf
    const g = c.createLinearGradient(0, lerp(A[1], fa[1], 0.55), 0, fa[1] + 70 * s); g.addColorStop(0, 'rgba(56,80,150,0)'); g.addColorStop(1, `rgba(56,80,150,${0.5 * (1 - hz * 0.5)})`); c.fillStyle = g; c.fillRect(fa[0] - 80 * s, A[1], 900 * s, 900 * s);
    c.strokeStyle = `rgba(52,66,120,${0.5 * (1 - hz)})`; c.lineWidth = 11 * s; c.filter = `blur(${2.4 * s * c.getTransform().a}px)`; c.beginPath(); b.top.forEach((p, i) => (i ? c.lineTo(p[0], p[1] + 5 * s) : c.moveTo(p[0], p[1] + 5 * s))); c.stroke();
    // the moonlit outer corner
    c.filter = `blur(${2 * s * c.getTransform().a}px)`; c.strokeStyle = `rgba(255,255,248,${0.9 * (1 - hz * 0.6)})`; c.lineWidth = 8 * s; c.beginPath(); side.forEach((p, i) => (i ? c.lineTo(p[0] + 4 * s, p[1]) : c.moveTo(p[0] + 4 * s, p[1]))); c.stroke();
    c.restore();
  }
  // the turf: from the edge up to the skyline and away to the right
  const edge = segs.flat(), land = [...edge, [E[E.length - 1][0] + 900 * s, E[E.length - 1][1] + 200 * s], [sky[sky.length - 1][0] + 40 * s, 1200], ...sky.slice().reverse()];
  if (o.full) land.splice(edge.length, 2, [1300, 1200], [1760, 1200], [1760, SKYLINE[SKYLINE.length - 1][1]]);
  if (mask) { c.fillStyle = '#fff'; poly(c, land); c.fill(); c.restore(); return { edge, sky }; }
  c.save(); poly(c, land); c.fillStyle = o.full ? vg(c, [[318, '#b9e436'], [400, '#8fd02c'], [500, '#63b830'], [640, '#3f9f3c'], [780, '#238548'], [DH, '#0f6450']]) : vg(c, [[sky[4][1] - 4, H('#9fd53a', 0.8)], [E[5][1], H('#3f9550', 0.8)]]); c.fill(); c.restore();
  // turf lip: a bright line along the ragged edge, hanging over a little
  c.save(); c.lineJoin = 'round'; c.strokeStyle = H('#2c7d3c', 0.8); c.lineWidth = 5.5 * s; c.beginPath(); edge.forEach(([x, y], i) => (i ? c.lineTo(x, y + 1.5 * s) : c.moveTo(x, y + 1.5 * s))); c.stroke();
  c.strokeStyle = H('#cdf05a', 0.8); c.lineWidth = 2.6 * s; c.beginPath(); edge.forEach(([x, y], i) => (i ? c.lineTo(x + 1.5 * s, y - 1.5 * s) : c.moveTo(x + 1.5 * s, y - 1.5 * s))); c.stroke(); c.restore(); c.restore();
  return { edge, sky, land };
}
// a round bush, lit from the upper left, in the trees' clump style
function bushBall(c, x, y, r, dark = '#176b48', mid = '#3c9c3c', lit = '#a9da3e') { const g = c.createRadialGradient(x - r * 0.4, y - r * 0.5, r * 0.1, x, y, r * 1.05); g.addColorStop(0, lit); g.addColorStop(0.55, mid); g.addColorStop(1, dark); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }

export function paintCoast(c, mask) {
  const R = rnd(77), px = c.getTransform().a;
  c.save(); c.translate(CX, 0);
  const land = () => {
    // across the bay on the left: a low white headland; then the row of cliffs, farthest first
    const P = curve([[-20, 470], [40, 466], [95, 473], [140, 484], [166, 501]], 8), bay = [[-20, 502], ...P];
    c.fillStyle = mask ? '#fff' : vg(c, [[468, '#c9d8ee'], [502, '#8fabd6']]); poly(c, bay); c.fill();
    if (!mask) { c.strokeStyle = '#6aa79c'; c.lineWidth = 4; c.beginPath(); P.slice(0, -5).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); }
    headland(c, 0.13, { next: 0.235, haze: 0.74, seed: 3, tall: 1.12 }, mask);
    headland(c, 0.235, { next: 0.38, haze: 0.58, seed: 5, tall: 0.86 }, mask);
    headland(c, 0.38, { next: 0.6, haze: 0.4, seed: 8, tall: 1.06 }, mask);
    headland(c, 0.6, { next: 1, haze: 0.2, seed: 12, tall: 0.88 }, mask);
  };
  // the sea
  c.fillStyle = mask ? '#fff' : vg(c, [[SEA, '#7fb0e4'], [SEA + 14, '#4d8ccc'], [SEA + 60, '#2468ad'], [660, '#164c90'], [800, '#0e3670'], [DH, '#0a2756']]); c.fillRect(-20, SEA, 960, DH - SEA + 2);
  if (!mask) {
    // a moonlit haze over the horizon
    const g = c.createLinearGradient(0, SEA - 90, 0, SEA + 6); g.addColorStop(0, 'rgba(130,180,240,0)'); g.addColorStop(1, 'rgba(150,196,246,.55)'); c.fillStyle = g; c.fillRect(-20, SEA - 90, 960, 96);
    // swell: long flat strokes, bigger toward the viewer
    for (let i = 0; i < 420; i++) { const d = Math.pow(R(), 1.7), y = SEA + 5 + d * (DH - SEA), w = 14 + d * 150 * (0.4 + R()), x = -60 + R() * 1000, h = 0.7 + d * 4.2; c.fillStyle = R() < 0.55 ? `rgba(150,200,250,${0.05 + R() * 0.12})` : `rgba(4,26,70,${0.06 + R() * 0.14})`; c.beginPath(); c.ellipse(x, y, w, h, 0, 0, 7); c.fill(); }
    // turquoise shallows along the shore
    c.filter = `blur(${30 * px}px)`; for (const [off, w, col] of [[90, 150, 'rgba(38,150,178,.42)'], [34, 74, 'rgba(92,206,208,.5)']]) { c.fillStyle = col; const A = [], B = []; for (let y = SEA + 10; y <= DH + 60; y += 12) { const p = (y - SEA) / (DH - SEA); A.push([shoreX(y) - (off + w) * p, y]); B.unshift([shoreX(y) + 50 * p, y]); } poly(c, [...A, ...B]); c.fill(); } c.filter = 'none';
  }
  land();
  // the beach: shingle between the waterline and the great cliff's foot
  { const A = [], B = []; for (let y = 516; y <= DH + 30; y += 6) { const p = (y - SEA) / (DH - SEA); A.push([shoreX(y) + Math.sin(y * 0.09) * 5 * p, y]); B.unshift([Math.max(shoreX(y) + 14 + 130 * p, Math.min(690, VP[0] + (y - VP[1]) / 0.4158 + 26)), y + 4]); }
    onLayer(c, (k) => { k.fillStyle = mask ? '#fff' : vg(k, [[545, '#8f9ec4'], [700, '#7b86ae'], [DH, '#5b638f']]); poly(k, [...A, ...B]); k.fill();
      if (!mask) { k.globalCompositeOperation = 'source-atop'; const Q = rnd(31); for (let i = 0; i < 900; i++) { const y = 560 + Math.pow(Q(), 0.7) * 390, p = (y - SEA) / (DH - SEA), x = shoreX(y) + Q() * 150 * p, r = (1 + Q() * 3.4) * p; k.fillStyle = Q() < 0.4 ? `rgba(236,238,246,${0.35 + Q() * 0.5})` : `rgba(38,44,92,${0.2 + Q() * 0.35})`; k.beginPath(); k.ellipse(x, y, r * 1.5, r, 0, 0, 7); k.fill(); } } }); }
  const L = headland(c, 1, { haze: 0, seed: 21, full: true }, mask);
  if (!mask) {
    // fallen chalk boulders at the wall's foot
    const Q = rnd(52); for (let i = 0; i < 46; i++) { const t = Q(), y = lerp(690, 950, t), p = (y - SEA) / (DH - SEA), x = yAt([[690, 668], [800, 712], [935, 800], [990, 840]], y) - 6 + (Q() - 0.6) * 62 * p, r = (3 + Q() * Q() * 15) * p; const g = c.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, '#fffef6'); g.addColorStop(0.55, '#c6d0e8'); g.addColorStop(1, '#6b7bb0'); c.fillStyle = 'rgba(30,38,86,.4)'; c.beginPath(); c.ellipse(x + r * 0.2, y + r * 0.5, r * 1.3, r * 0.5, 0, 0, 7); c.fill(); c.fillStyle = g; poly(c, Array.from({ length: 7 }, (_, k) => { const a = k / 7 * 6.283 + Q() * 0.5; return [x + Math.cos(a) * r * (0.95 + Q() * 0.35), y + Math.sin(a) * r * 0.72]; })); c.fill(); }
    // the down's rolling turf
    c.save(); poly(c, L.land); c.clip();
    c.filter = `blur(${22 * px}px)`;
    for (const [x, y, rx, ry, a, col] of [[1010, 400, 190, 26, 0.4, 'rgba(214,246,80,.55)'], [1190, 520, 240, 34, 0.42, 'rgba(180,230,60,.5)'], [1120, 640, 170, 30, 0.62, 'rgba(170,226,58,.42)'], [1440, 660, 280, 36, 0.3, 'rgba(168,224,60,.4)'], [1300, 800, 210, 34, 0.6, 'rgba(120,200,64,.38)'],
      [1100, 470, 230, 24, 0.55, 'rgba(14,96,66,.4)'], [1330, 610, 280, 30, 0.45, 'rgba(10,90,66,.42)'], [1250, 730, 240, 32, 0.6, 'rgba(10,84,70,.4)'], [1560, 740, 260, 34, 0.12, 'rgba(8,84,66,.36)'], [1480, 860, 330, 46, 0.2, 'rgba(4,70,66,.5)']]) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, 7); c.fill(); }
    c.filter = `blur(${5 * px}px)`; c.strokeStyle = 'rgba(226,250,96,.85)'; c.lineWidth = 13; c.beginPath(); L.sky.forEach(([x, y], i) => (i ? c.lineTo(x, y + 5) : c.moveTo(x, y + 5))); c.stroke(); c.filter = 'none';
    // short grass strokes, denser and longer toward the viewer
    const G = rnd(91); for (let i = 0; i < 2600; i++) { const y = 340 + Math.pow(G(), 0.6) * 600, x = 780 + G() * 960, d = (y - 300) / 640, h = 2 + d * 11; c.strokeStyle = G() < 0.5 ? `rgba(206,244,92,${0.1 + G() * 0.2})` : `rgba(6,80,58,${0.1 + G() * 0.2})`; c.lineWidth = 0.7 + d * 1.6; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 1, y - h * 0.6, x + (G() - 0.3) * h * 0.8, y - h); c.stroke(); }
    // the chalk path along the cliff top, up to the lighthouse
    const path = curve([[1500, 990], [1420, 880], [1330, 800], [1330, 726], [1240, 650], [1160, 588], [1130, 530], [1060, 474], [1020, 420], [985, 376], [956, 340]], 14), W = (y) => 1.6 + Math.pow(clamp((y - 330) / 620), 1.5) * 40;
    const rim = (k) => { const A = [], B = []; for (const [x, y] of path) { const w = W(y) * k, j = (N1(y * 0.09 + k) - 0.5) * W(y) * 0.35; A.push([x - w + j, y]); B.unshift([x + w + j, y]); } return [...A, ...B]; };
    c.fillStyle = 'rgba(10,84,58,.45)'; poly(c, rim(1.28)); c.fill(); c.fillStyle = vg(c, [[336, '#fbfbe6'], [600, '#e6e6d2'], [DH, '#b3b8bd']]); poly(c, rim(1)); c.fill(); c.fillStyle = 'rgba(255,255,244,.55)'; poly(c, path.map(([x, y]) => [x - W(y) * 0.75, y]).concat(path.slice().reverse().map(([x, y]) => [x - W(y) * 0.1, y]))); c.fill();
    c.fillStyle = 'rgba(90,150,60,.55)'; const T = rnd(8); for (let i = 0; i < 60; i++) { const [x, y] = path[Math.floor(T() * path.length)], w = W(y); c.beginPath(); c.ellipse(x + (T() < 0.5 ? -1 : 1) * w * (0.85 + T() * 0.3), y, w * 0.3, w * 0.13, 0, 0, 7); c.fill(); }
    // gorse and thorn bushes in drifts, small far away, round and full up close
    const B = rnd(63), bs = []; for (const [bx, by, n, sp] of [[1100, 398, 9, 46], [1230, 474, 10, 60], [1400, 580, 12, 84], [1560, 660, 12, 90], [1210, 566, 5, 34], [1490, 742, 8, 70], [1640, 800, 8, 60]]) for (let i = 0; i < n; i++) { const y = by + (B() - 0.5) * sp * 0.35, x = bx + (B() - 0.5) * sp * 2; bs.push([x, y, (5 + (y - 330) * 0.043) * (0.7 + B() * 0.7)]); }
    bs.sort((a, b) => a[1] - b[1]); for (const [x, y, r] of bs) { c.fillStyle = 'rgba(2,54,52,.35)'; c.beginPath(); c.ellipse(x + r * 0.5, y + r * 0.62, r * 1.5, r * 0.36, 0, 0, 7); c.fill(); bushBall(c, x + r * 0.62, y + r * 0.1, r * 0.72); bushBall(c, x - r * 0.6, y + r * 0.14, r * 0.7); bushBall(c, x, y - r * 0.2, r); }
    c.restore();
    // sea pinks along the edge near the viewer
    const S = rnd(19); for (const [x, y] of L.edge) { if (y < 520) continue; const p = (y - 380) / 520; for (let i = 0; i < 5; i++) if (S() < 0.6) { const u = x + 8 + S() * 46 * p, v = y + (S() - 0.25) * 16 * p, h = (7 + S() * 9) * p, r = (2.2 + S() * 2.4) * p; if (u < x + 5) continue; c.strokeStyle = 'rgba(60,130,50,.9)'; c.lineWidth = 1.2 * p; c.beginPath(); c.moveTo(u, v); c.lineTo(u + 1, v - h); c.stroke(); c.fillStyle = S() < 0.5 ? '#f5a6cf' : '#ffc9e2'; c.beginPath(); c.arc(u + 1, v - h, r, 0, 7); c.fill(); c.fillStyle = 'rgba(255,240,248,.8)'; c.beginPath(); c.arc(u + 1 - r * 0.3, v - h - r * 0.35, r * 0.4, 0, 7); c.fill(); } }
  }
  c.restore();
  paintLighthouse(c, mask);
}
function paintLighthouse(c, mask) {
  const { x, y, h } = LIGHT, w = h * 0.15;
  const body = [[x - w, y + 6], [x - w * 0.62, y - h * 0.72], [x + w * 0.62, y - h * 0.72], [x + w, y + 6]];
  if (mask) { c.fillStyle = '#fff'; poly(c, body); c.fill(); c.fillRect(x - w * 0.6, y - h, w * 1.2, h * 0.3); return; }
  // the keeper's cottage
  c.fillStyle = '#d9dff0'; c.fillRect(x + w * 0.9, y - 13, 42, 20); c.fillStyle = '#23315f'; poly(c, [[x + w * 0.6, y - 12], [x + w * 0.9 + 9, y - 27], [x + w * 0.9 + 33, y - 27], [x + w * 0.9 + 47, y - 12]]); c.fill(); c.fillStyle = '#ffd35a'; c.fillRect(x + w + 8, y - 7, 6, 8); c.fillRect(x + w + 24, y - 7, 6, 8);
  c.fillStyle = hg(c, x - w, x + w, [[0, '#fffdf4'], [0.4, '#e9edf6'], [1, '#8193c4']]); poly(c, body); c.fill();
  c.save(); poly(c, body); c.clip(); c.fillStyle = hg(c, x - w, x + w, [[0, '#e2604e'], [1, '#7d2c4c']]); c.fillRect(x - w, y - h * 0.5, w * 2, h * 0.17); c.fillRect(x - w, y - h * 0.16, w * 2, h * 0.17); c.restore();
  c.fillStyle = '#23315f'; c.fillRect(x - w * 0.95, y - h * 0.75, w * 1.9, 4); c.fillStyle = '#ffe9a0'; c.fillRect(x - w * 0.5, y - h * 0.88, w, h * 0.13); c.fillStyle = '#23315f'; c.fillRect(x - 1, y - h * 0.88, 2, h * 0.13);
  c.beginPath(); c.moveTo(x - w * 0.78, y - h * 0.87); c.quadraticCurveTo(x, y - h * 1.1, x + w * 0.78, y - h * 0.87); c.closePath(); c.fill();
}
// the sea for the shader: red = open water, green = distance from the waterline (perspective units / 255)
export function seaMask() {
  const w = 836, h = 471, m = mk(w, h), x = m.getContext('2d', { willReadFrequently: true }); x.setTransform(0.5, 0, 0, 0.5, -CX * 0.5, 0);
  x.fillStyle = '#fff'; x.fillRect(CX, SEA + 1, 930, DH);
  const land = mk(w, h), lx = land.getContext('2d', { willReadFrequently: true }); lx.setTransform(0.5, 0, 0, 0.5, 0, 0);
  for (const [s, o] of [[0.13, { next: 0.235, haze: 0, seed: 3, tall: 1.12 }], [0.235, { next: 0.38, haze: 0, seed: 5, tall: 0.86 }], [0.38, { next: 0.6, haze: 0, seed: 8, tall: 1.06 }], [0.6, { next: 1, haze: 0, seed: 12, tall: 0.88 }], [1, { haze: 0, seed: 21, full: true }]]) headland(lx, s, o, true);
  const a = x.getImageData(0, 0, w, h), b = lx.getImageData(0, 0, w, h).data, p = a.data;
  for (let j = 0; j < h; j++) { const y = j * 2, k = Math.max(0.02, (y - SEA) / (DH - SEA)), sx = shoreX(y); for (let i = 0; i < w; i++) { const n = (j * w + i) * 4, d = (sx - i * 2) / k; p[n] = y > SEA && i < 440 && b[n + 3] < 90 ? 255 : 0; p[n + 1] = clamp(128 + d / 4, 0, 255); p[n + 2] = 0; p[n + 3] = 255; } }
  x.putImageData(a, 0, 0); return m;
}

// ------------------------------------------------------------------- the wood -------------------------------------------------
export const WOOD0 = 2950, WOOD1 = 4 * DW;               // where the wood starts to rise, and its end
const TOPS = curve([[2820, 700], [2960, 600], [3090, 470], [3230, 330], [3390, 205], [3560, 120], [3800, 96], [3990, 190], [4180, 285], [4380, 190], [4580, 80], [4850, 70], [5080, 110], [5330, 80], [5560, 150], [5800, 262], [5990, 270], [6150, 160], [6350, 70], [6700, 60]], 10);
export const WOOD_FLOOR = curve([[2820, 640], [2950, 652], [3100, 682], [3344, 690], [3560, 652], [3800, 626], [4100, 612], [4500, 618], [4900, 610], [5300, 622], [5700, 606], [6100, 604], [6700, 616]], 8);
const PATH = curve([[3990, 965], [4085, 880], [4190, 810], [4245, 762], [4240, 720], [4200, 684], [4172, 654], [4178, 628], [4190, 608]], 12);
const pathW = (y) => 3 + Math.pow(clamp((y - 606) / 335), 1.25) * 105, pathX = (() => { const P = PATH.map(([x, y]) => [y, x]).sort((a, b) => a[0] - b[0]); return (y) => yAt(P, y); })();
const STREAM = curve([[5450, 978], [5590, 908], [5745, 848], [5852, 795], [5893, 745], [5876, 702], [5878, 666], [5912, 636], [5920, 604]], 12);
const streamX = (() => { const P = STREAM.map(([x, y]) => [y, x]).sort((a, b) => a[0] - b[0]); return (y) => yAt(P, y); })(), streamW = (y) => 7 + Math.pow(clamp((y - 604) / 337), 1.2) * 190;
const sag = (u, d) => d * (0.75 * u * u + 0.14 * Math.sin(u * 9 + d));   // u -1..1 across the stream: the lip bows, its ends lower
export const LEDGES = [[648, 12], [704, 22], [774, 34], [858, 46]];          // little falls: top y, drop
const inStream = (x, y, k = 1) => Math.abs(x - streamX(y)) < streamW(y) * k;
// pools of moonlight on the wood floor
const POOLS = [[3980, 720, 210, 30], [4420, 690, 190, 22], [4560, 820, 260, 44], [3700, 830, 210, 40], [5400, 740, 200, 30], [6230, 700, 200, 26], [6120, 840, 220, 40]];
const poolAt = (x, y) => { let m = 0; for (const [a, b, rx, ry] of POOLS) m = Math.max(m, 1 - Math.hypot((x - a) / rx, (y - b) / (ry * 1.7))); return clamp(m * 1.6); };

// a tall trunk with root flare, lit along its left side; haze 0 near .. 1 far; moss 0..1
export function trunk(c, o, mask) {
  const { x, foot, w } = o, top = o.top ?? -30, lean = o.lean || 0, hz = o.haze || 0, R = rnd(Math.round(x * 3 + foot)), px = c.getTransform().a, H = (col) => mix(mix(col, '#3d5fa6', Math.min(0.8, hz * 1.25)), o.fog || '#2c7f98', hz * 0.75);
  const mid = (t) => x + lean * t * t + Math.sin(t * 3.1 + x) * w * 0.16 * t, half = (t) => w * 0.5 * (1 - 0.34 * t) * (1 + 0.95 * Math.exp(-t * 17) + 0.05 * Math.sin(t * 19 + x));
  const L = [], Q = [], n = 34; for (let i = 0; i <= n; i++) { const t = i / n, y = lerp(foot, top, t); L.push([mid(t) - half(t), y]); Q.unshift([mid(t) + half(t), y]); }
  // roots: an uneven foot
  const foots = [[x + half(0) * 0.62, foot + w * 0.1], [x + half(0) * 0.25, foot - w * 0.02], [x - half(0) * 0.1, foot + w * 0.13], [x - half(0) * 0.6, foot + w * 0.03]], shape = [...L, ...Q, ...foots];
  const limbs = (o.limbs || []).map(([t, dir, len, up]) => { const p = [mid(t), lerp(foot, top, t)], e = [p[0] + dir * len, p[1] - up - 95], m = [p[0] + dir * len * 0.45, p[1] - up * 0.25], P = curve([p, m, e], 8), A = [], B = []; P.forEach(([u, v], i) => { const k = w * 0.2 * (1 - i / P.length * 0.86); A.push([u, v - k]); B.unshift([u, v + k]); }); return [...A, ...B]; });
  if (mask) { c.fillStyle = '#fff'; for (const l of limbs) { poly(c, l); c.fill(); } poly(c, shape); c.fill(); return; }
  if (hz < 0.6) { c.save(); c.filter = `blur(${w * 0.07 * px}px)`; c.fillStyle = `rgba(6,18,54,${0.45 * (1 - hz)})`; c.beginPath(); c.ellipse(x + w * 0.7, foot + w * 0.07, w * 1.5, w * 0.17, 0.03, 0, 7); c.fill(); c.restore(); }
  for (const l of limbs) { c.fillStyle = vg(c, [[Math.min(...l.map((p) => p[1])) - 1, H('#9a5c34')], [Math.max(...l.map((p) => p[1])) + 1, H('#47243a')]]); poly(c, l); c.fill(); }
  for (const [t, dir, len, up] of o.limbs || []) { const ex = mid(t) + dir * len, ey = lerp(foot, top, t) - up - 95; clumps(c, [[ex + dir * 26, ey - 26, 34], [ex - dir * 26, ey - 22, 28], [ex + dir * 50, ey - 2, 25], [ex + dir * 4, ey - 4, 32]], 0.16 + hz * 0.5, false, Math.round(x)); leaves(c, ex + dir * 10, ey + 24, 7, 30, 8, ['#b9e64a', '#55ae38', '#2c8a48'], R); }
  c.fillStyle = hg(c, x - w * 0.62, x + w * 0.62 + lean * 0.3, [[0, H('#e2a45c')], [0.16, H('#b9703a')], [0.42, H('#824628')], [0.72, H('#532a33')], [1, H('#33203f')]]); poly(c, shape); c.fill();
  if (w < 13) return;
  c.save(); poly(c, shape); c.clip();
  // bark: long strands following the trunk, dark on the right, light on the left
  const cnt = Math.round(10 + w * 0.32); for (let i = 0; i < cnt; i++) { const u = -0.95 + 1.9 * (i + R()) / cnt, t0 = R() * 0.75, t1 = Math.min(1, t0 + 0.12 + R() * 0.34), bw = w * (0.012 + R() * 0.04), lit = R() < 0.55 - u * 0.4, A = [], B = [];
    for (let k = 0; k <= 10; k++) { const t = lerp(t0, t1, k / 10), e = Math.sin(Math.PI * k / 10) * bw, X = mid(t) + half(t) * (u + 0.05 * Math.sin(t * 30 + i)), y = lerp(foot, top, t); A.push([X - e, y]); B.unshift([X + e, y]); } c.fillStyle = lit ? rgba(H('#f0b468'), 0.18 + R() * 0.3) : rgba(H('#2a1530'), 0.2 + R() * 0.32); poly(c, [...A, ...B]); c.fill(); }
  // moss climbing from the foot
  if (o.moss) { c.filter = `blur(${w * 0.045 * px}px)`; for (let i = 0; i < 190 * o.moss; i++) { const t = Math.pow(R(), 1.8) * 0.62, u = -1 + R() * 1.25, X = mid(t) + half(t) * u, y = lerp(foot, top, t), r = w * (0.05 + R() * 0.12) * (1.2 - t); c.fillStyle = rgba(H(u < -0.45 ? '#b4dc3c' : u < 0 ? '#5fae34' : '#2d7a3f'), 0.2 + R() * 0.24); c.beginPath(); c.ellipse(X, y, r * 0.9, r * 2.1, 0, 0, 7); c.fill(); } c.filter = 'none'; }
  // cool shade under the canopy, a thin moonlit rim
  const g = c.createLinearGradient(0, 40, 0, 330); g.addColorStop(0, `rgba(8,30,66,${0.62 * (1 - hz)})`); g.addColorStop(1, 'rgba(8,30,66,0)'); c.fillStyle = g; c.fillRect(x - w * 4, -40, w * 8, 380);
  c.filter = `blur(${w * 0.012 * px}px)`; c.strokeStyle = rgba(H('#ffe2a4'), 0.75); c.lineWidth = w * 0.045; c.beginPath(); L.forEach(([X, y], i) => (i ? c.lineTo(X + w * 0.03, y) : c.moveTo(X + w * 0.03, y))); c.stroke(); c.restore();
}
// leaf clumps (the trees' round, lit style); tone 0 = near and bright .. 1 = far and dark
function clumps(c, list, tone, mask, seed = 1) {
  const R = rnd(seed); for (const [x, y, r] of list) { if (mask) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); continue; }
    const v = R() * 0.25, a = mix('#b4e23a', '#1c7d84', clamp(tone + v)), m = mix('#47a63a', '#125f74', clamp(tone + v)), d = mix('#0c5a4c', '#0b3f5e', clamp(tone + v)), g = c.createLinearGradient(x - r * 0.7, y - r * 0.8, x + r * 0.6, y + r * 0.9); g.addColorStop(0, a); g.addColorStop(0.42, m); g.addColorStop(1, d);
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); c.fillStyle = `rgba(214,250,110,${0.13 * (1 - tone)})`; c.beginPath(); c.arc(x - r * 0.28, y - r * 0.32, r * 0.72, 0, 7); c.fill(); c.strokeStyle = `rgba(222,252,130,${0.34 * (1 - tone)})`; c.lineWidth = Math.max(1, r * 0.035); c.beginPath(); c.arc(x + r * 0.02, y + r * 0.02, r * 0.985, 3.3, 5.1); c.stroke(); c.restore(); }
}
const leaves = (c, x, y, n, sp, s, cols, R) => { for (let i = 0; i < n; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * sp, u = x + Math.cos(a) * d, v = y + Math.sin(a) * d * 0.7; c.save(); c.translate(u, v); c.rotate(0.6 + R() * 1.6); c.fillStyle = cols[Math.floor(R() * cols.length)]; const l = s * (0.7 + R() * 0.7); c.beginPath(); c.moveTo(-l, 0); c.quadraticCurveTo(0, -l * 0.55, l, 0); c.quadraticCurveTo(0, l * 0.55, -l, 0); c.fill(); c.restore(); } };
// the roof of leaves along the top: bottom edge at hang(x), overlapping rows from dark to bright
export function canopy(c, x0, x1, hang, seed, tone, mask, size = 1) {
  const R = rnd(seed); for (const [off, r0, r1, t] of [[0, 46, 70, 0.55], [-34, 44, 72, 0.32], [-84, 50, 84, 0.12], [-150, 60, 90, 0.05]]) { const L = []; for (let x = x0 - 40; x < x1 + 40; x += (30 + R() * 34) * size) { const y = hang(x) + (off + (R() - 0.5) * 50) * size, r = lerp(r0, r1, R()) * size; if (y > -r - 40) L.push([x, y - r, r]); } clumps(c, L, clamp(tone + t), mask, seed + off); }
  if (!mask) { const S = rnd(seed + 9); for (let x = x0; x < x1; x += 46 * size) { const y = hang(x); if (y < 10) continue; leaves(c, x, y - 4 * size, 6, 30 * size, 9 * size, [mix('#cdf05a', '#1c7d84', tone), mix('#6fc23a', '#125f74', tone), mix('#2c8a48', '#0b3f5e', tone)], S); } }
}
// one bluebell: an arching stem with nodding bells
function bluebell(c, x, y, h, dir, R, lum) {
  const tip = [x + dir * h * 0.34, y - h * 0.9]; c.strokeStyle = '#3f9a4c'; c.lineWidth = Math.max(0.8, h * 0.035); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + dir * h * 0.02, y - h * 0.8, ...tip); c.stroke();
  for (let i = 0; i < 6; i++) { const t = 0.5 + i * 0.1, u = (1 - t) * (1 - t) * x + 2 * t * (1 - t) * (x + dir * h * 0.02) + t * t * tip[0], v = (1 - t) * (1 - t) * y + 2 * t * (1 - t) * (y - h * 0.8) + t * t * tip[1], s = h * (0.115 - i * 0.008), sd = i % 2 ? dir : -dir * 0.5; const g = c.createLinearGradient(u - s, v, u + s, v + s * 1.8); g.addColorStop(0, mix('#8f9dff', '#dfe4ff', lum)); g.addColorStop(1, mix('#3c3fc4', '#6f78ee', lum)); c.fillStyle = g; c.beginPath(); const X = u + sd * s * 0.9; c.moveTo(X - s * 0.5, v); c.quadraticCurveTo(X - s * 0.7, v + s * 1.2, X - s * 0.95, v + s * 1.75); c.lineTo(X - s * 0.3, v + s * 1.5); c.lineTo(X, v + s * 1.85); c.lineTo(X + s * 0.35, v + s * 1.5); c.lineTo(X + s * 0.95, v + s * 1.75); c.quadraticCurveTo(X + s * 0.7, v + s * 1.1, X + s * 0.5, v); c.quadraticCurveTo(X, v - s * 0.5, X - s * 0.5, v); c.fill(); }
}
export function fern(c, x, y, h, R, dark = 0) {
  for (let i = 0; i < 7; i++) { const a = -1.35 + i * 0.45 + (R() - 0.5) * 0.15, l = h * (1 - Math.abs(a) * 0.16) * (0.85 + R() * 0.25), P = []; for (let k = 0; k <= 14; k++) { const t = k / 14; P.push([x + Math.sin(a) * l * t, y - Math.cos(a) * l * t * (1 - 0.24 * t * Math.abs(a)) + t * t * l * 0.2 * Math.abs(a)]); }
    const col = mix(mix('#a6dc3c', '#2c8b46', Math.abs(i - 2) / 5), '#0b3f4e', dark); c.strokeStyle = col; c.lineWidth = Math.max(0.8, h * 0.014); c.beginPath(); P.forEach((p, k) => (k ? c.lineTo(...p) : c.moveTo(...p))); c.stroke(); c.fillStyle = col;
    for (let k = 2; k <= 14; k++) { const [u, v] = P[k], [p, q] = P[k - 1], A = Math.atan2(v - q, u - p), s = l * 0.17 * Math.sin(Math.PI * Math.min(1, 0.2 + (14 - k) / 15)); for (const sd of [-1, 1]) { const b = A + sd * 1.05, ex = u + Math.cos(b) * s, ey = v + Math.sin(b) * s; c.beginPath(); c.moveTo(u, v); c.quadraticCurveTo((u + ex) / 2 + Math.cos(A) * s * 0.3, (v + ey) / 2 + Math.sin(A) * s * 0.3, ex, ey); c.quadraticCurveTo((u + ex) / 2 - Math.cos(A) * s * 0.12, (v + ey) / 2 - Math.sin(A) * s * 0.12, u, v); c.fill(); } } }
}
// a boulder in a thick coat of moss: x, foot y, width, height
export function boulder(c, [x, y, w, h], mask) {
  const R = rnd(Math.round(x * 7 + y)), px = c.getTransform().a, n = 16, P = []; for (let i = 0; i <= n; i++) { const a = Math.PI * (1 + i / n), k = 1 + (R() - 0.5) * 0.09; P.push([x + Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.86) * w * 0.5 * k, y + Math.sin(a) * h * k * (0.93 + 0.07 * Math.sin(a * 3 + x))]); }
  const base = curve([[x + w * 0.5, y], [x + w * 0.4, y + h * 0.12], [x + w * 0.05, y + h * 0.17], [x - w * 0.38, y + h * 0.13], [x - w * 0.5, y]], 5), shape = [...curve(P, 4), ...base];
  if (mask) { c.fillStyle = '#fff'; poly(c, shape); c.fill(); return; }
  c.save(); c.filter = `blur(${h * 0.06 * px}px)`; c.fillStyle = 'rgba(2,16,40,.55)'; c.beginPath(); c.ellipse(x + w * 0.06, y + h * 0.12, w * 0.56, h * 0.17, 0, 0, 7); c.fill(); c.restore();
  c.fillStyle = vg(c, [[y - h, '#50727c'], [y - h * 0.2, '#2b4358'], [y + h * 0.17, '#101e3a']]); poly(c, shape); c.fill();
  c.save(); poly(c, shape); c.clip();
  // moss: over the top and down the sides, its lower edge ragged
  const m = [[x - w * 0.6, y - h * 1.2], [x + w * 0.6, y - h * 1.2]]; for (let i = 0; i <= 22; i++) { const t = 1 - i / 22; m.push([x + (t - 0.5) * w * 1.1, y + h * (0.1 - 0.2 * Math.abs(t - 0.4) - 0.24 * N1(i * 0.8 + x))]); }
  const g = c.createRadialGradient(x - w * 0.2, y - h * 0.9, h * 0.08, x - w * 0.02, y - h * 0.4, w * 0.62); g.addColorStop(0, '#c4e444'); g.addColorStop(0.26, '#79b934'); g.addColorStop(0.58, '#2f8240'); g.addColorStop(1, '#0d4640'); c.fillStyle = g; poly(c, m); c.fill();
  const k = Math.min(900, 60 + w * h * 0.03); for (let i = 0; i < k; i++) { const u = R(), v = Math.pow(R(), 0.8), X = x + (u - 0.5) * w, Y = y - h * (1 - v * 0.9), lit = (1 - u) * 0.6 + (1 - v) * 0.7, r = (0.7 + R() * 1.5) * Math.sqrt(w) * 0.1; c.fillStyle = R() < lit * 0.8 ? `rgba(222,250,104,${0.1 + R() * 0.24})` : `rgba(8,74,56,${0.1 + R() * 0.24})`; c.beginPath(); c.ellipse(X, Y, r * 1.3, r * 0.8, 0, 0, 7); c.fill(); }
  c.filter = `blur(${2 * px * w / 200}px)`; c.strokeStyle = 'rgba(236,255,150,.75)'; c.lineWidth = Math.max(1.4, w * 0.014); c.beginPath(); curve(P, 4).slice(6, 44).forEach(([a, b], i) => (i ? c.lineTo(a + 1, b + 2) : c.moveTo(a + 1, b + 2))); c.stroke(); c.restore();
}
export const BOULDERS = (() => {
  // both banks of the stream, a few stones in the water, and mossy stones all over the floor (x, foot y, width, height)
  const R = rnd(2024), L = []; for (const [y, a, b] of [[628, 34, 40], [650, 50, 44], [676, 58, 70], [706, 88, 72], [738, 96, 116], [772, 136, 112], [812, 128, 150], [862, 176, 140], [925, 170, 210]]) { L.push([streamX(y) - streamW(y) * 1.02 - a * 0.4, y + R() * 6, a, a * (0.5 + R() * 0.1)]); L.push([streamX(y) + streamW(y) * 1.02 + b * 0.4, y - 4 + R() * 6, b, b * (0.48 + R() * 0.12)]); }
  L.push([5838, 800, 62, 28], [5640, 884, 74, 32], [5905, 742, 34, 15]);
  for (const [x, y, w] of [[5060, 930, 230], [5180, 836, 130], [5360, 800, 150], [5500, 752, 84], [5620, 700, 60], [6130, 716, 74], [6330, 806, 170], [6540, 880, 230], [6470, 750, 90], [6240, 880, 120], [6640, 756, 100], [5290, 720, 58], [4930, 792, 90], [6060, 660, 40], [5700, 652, 36], [5420, 676, 40], [6390, 688, 44], [6590, 700, 52], [5140, 712, 50]]) L.push([x, y, w, w * (0.46 + R() * 0.12)]);
  for (let i = 0; i < 46; i++) { const y = 630 + R() * 300, x = 5120 + R() * 1580, p = (y - 600) / 341, w = (12 + R() * 44) * (0.5 + p); if (!inStream(x, y, 1.1)) L.push([x, y, w, w * 0.52]); }
  return L; })();
// trunks painted into the wood: [x, foot, width, lean, moss, limbs]
const TRUNKS = [[3300, 706, 44, 10, 0], [3400, 700, 34, -8, 0], [3480, 742, 66, 12, 0, [[0.55, -1, 120, 60]]], [3610, 690, 38, 6, 0], [3720, 706, 46, -10, 0], [3832, 764, 78, 10, 0, [[0.6, 1, 130, 70]]], [3905, 672, 28, 5, 0], [4010, 690, 38, -6, 0], [4080, 656, 22, 3, 0], [4330, 664, 25, -4, 0], [4400, 700, 42, 8, 0], [4480, 676, 29, -5, 0], [4560, 756, 74, -12, 0, [[0.58, -1, 130, 60]]], [4665, 692, 38, 5, 0], [4750, 716, 52, 8, 0], [4870, 688, 36, -8, 0.3], [4960, 748, 72, -14, 0.4, [[0.52, 1, 150, 70]]], [5080, 698, 44, 9, 0.6], [5160, 720, 50, -8, 0.7],
  [5270, 760, 86, 40, 1, [[0.5, -1, 150, 80], [0.66, 1, 130, 60]]], [5400, 694, 42, 18, 0.8], [5510, 716, 56, -26, 0.9, [[0.62, 1, 110, 60]]], [5630, 680, 34, 12, 0.7], [5720, 668, 26, -6, 0.6], [6040, 676, 30, 10, 0.6], [6110, 704, 46, -20, 0.8], [6215, 742, 78, -34, 1, [[0.55, -1, 170, 90]]], [6320, 692, 40, 10, 0.8], [6400, 716, 54, -12, 0.9], [6510, 770, 88, 20, 1, [[0.5, -1, 130, 60]]], [6620, 712, 50, -8, 0.8]];

export function paintWood(c, mask, view) {
  const [v0, v1] = view, R = rnd(404), px = c.getTransform().a, seen = (x, r) => x + r > v0 && x - r < v1;
  const top = (x) => yAt(TOPS, x), floor = (x) => yAt(WOOD_FLOOR, x);
  // three walls of leaves, the farthest palest in the moonlit mist
  const walls = [[-26, 40, '#3f97b0', '#1f6f92', 7], [46, 46, '#22789a', '#125578', 11], [128, 52, '#17627e', '#0b4263', 13]];
  walls.forEach(([dy, r, lit, body, sd], wi) => { const Q = rnd(sd), P = []; for (let x = 2820; x < WOOD1 + 60; x += 12) if (x > 2960) P.push([x, Math.min(floor(x) + 4, top(x) + dy * smooth(2900, 3500, x) + 40)]);
    for (const pass of mask ? [1] : [0, 1]) { const S = rnd(sd + 100); c.fillStyle = mask ? '#fff' : pass ? vg(c, [[60, body], [420, mix(body, '#2f8aa2', 0.35)], [640, mix(body, '#54aab4', 0.5)]]) : lit; c.beginPath(); P.forEach(([x, y], i) => (i ? c.lineTo(x, y + (pass ? 6 : 0)) : c.moveTo(x, y))); for (let i = P.length - 1; i >= 0; i--) c.lineTo(P[i][0], floor(P[i][0]) + 6); c.closePath(); c.fill();
      for (let x = 3000; x < WOOD1 + 60;) { const q = r * (0.55 + S() * 0.75) * (0.5 + 0.5 * smooth(2850, 3300, x)); c.beginPath(); c.arc(x + (pass ? 2 : 0), yAt(P, x) + q * 0.45 + (pass ? 5 : 0), q, 0, 7); c.fill(); x += q * (0.9 + S() * 0.5); } }
  });
  if (!mask) { const Q = rnd(29); for (const [n, w0, col, up, al] of [[190, 6, '#2f86a4', 150, 0.75], [130, 10, '#1a6486', 60, 0.85], [60, 15, '#124e70', 150, 0.9]]) for (let i = 0; i < n; i++) { const x = 3200 + Q() * 3500, w = w0 * (0.6 + Q() * 0.8), y0 = top(x) + up, d = (Q() - 0.5) * 30, f = floor(x) + 12; c.fillStyle = rgba(col, al * smooth(3150, 3500, x)); poly(c, [[x + d - w * 0.35, y0], [x + d + w * 0.35, y0], [x + w * 0.45, f - 40], [x + w * 0.9, f], [x - w * 0.9, f], [x - w * 0.45, f - 40]]); c.fill(); if (Q() < 0.4) { const y = lerp(y0, f, 0.2 + Q() * 0.4), q = Q() < 0.5 ? -1 : 1; c.strokeStyle = c.fillStyle; c.lineWidth = w * 0.28; c.beginPath(); c.moveTo(x + d * 0.5, y); c.quadraticCurveTo(x + d * 0.5 + q * 18, y - 8, x + q * 44, y - 44); c.stroke(); } } }
  if (!mask) {
    // moonlit mist between the stems, brightest where the path and the stream come out of the wood
    for (const [x, y, rx, ry, a] of [[4190, 520, 520, 330, 0.62], [4190, 600, 760, 90, 0.5], [5905, 510, 500, 330, 0.62], [5905, 600, 720, 90, 0.5], [3640, 606, 460, 80, 0.4], [5040, 600, 560, 80, 0.42], [6560, 606, 400, 80, 0.4]]) { c.save(); c.translate(x, y); c.scale(1, ry / rx); const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, `rgba(176,240,236,${a})`); g.addColorStop(0.35, `rgba(150,222,228,${a * 0.6})`); g.addColorStop(0.7, `rgba(120,196,216,${a * 0.18})`); g.addColorStop(1, 'rgba(120,196,216,0)'); c.fillStyle = g; c.fillRect(-rx, -rx, rx * 2, rx * 2); c.restore(); }
  }
  // the roof of leaves: back part, behind the trunks
  const hang = (x) => 40 + 215 * smooth(3230, 3420, x) - 175 * Math.exp(-Math.pow((x - 4190) / 250, 2)) - 60 * smooth(4500, 4900, x) * 0 - 175 * Math.exp(-Math.pow((x - 5890) / 250, 2)) + 34 * Math.sin(x * 0.011) + 20 * Math.sin(x * 0.029);
  canopy(c, Math.max(3290, v0 - 120), v1 + 120, (x) => hang(x) - 260 * (1 - smooth(3260, 3420, x)), 0, 0.36, mask);
  const edgeBushes = () => { const Q = rnd(616), L = []; for (const [n, dy, r0, r1] of [[16, -8, 40, 74], [15, 12, 26, 52]]) for (let i = 0; i < n; i++) { const x = 2930 + (i + Q() * 0.8) / n * 470, r = lerp(r0, r1, Q()) * (0.45 + 0.55 * smooth(2920, 3180, x)); L.push([x, floor(x) + dy - r * 0.55 + (dy > 0 ? 10 : 0), r]); }
    if (!mask) { c.save(); c.filter = `blur(${8 * px}px)`; c.fillStyle = 'rgba(4,52,50,.45)'; c.beginPath(); c.ellipse(3170, floor(3170) + 26, 260, 16, 0.08, 0, 7); c.fill(); c.restore(); }
    clumps(c, L.slice(0, 16), 0.5, mask, 5); clumps(c, L.slice(16), 0.24, mask, 6); };
  // the floor
  const F = []; for (let x = 2820; x <= WOOD1 + 40; x += 14) F.push([x, floor(x)]);
  const fl = (k) => { k.beginPath(); k.moveTo(2820, DH + 4); for (const [x, y] of F) k.lineTo(x, y); k.lineTo(WOOD1 + 40, DH + 4); k.closePath(); };
  if (mask) { c.fillStyle = '#fff'; fl(c); c.fill(); }
  else onLayer(c, (k) => {
    fl(k); k.fillStyle = vg(k, [[604, '#4aa08a'], [640, '#24795f'], [740, '#125a50'], [DH, '#083a42']]); k.fill(); k.save(); fl(k); k.clip();
    // under the bluebells a blue-violet ground, under the moss a green one
    k.fillStyle = hg(k, 3200, 5200, [[0, 'rgba(62,72,206,0)'], [0.2, 'rgba(62,72,206,.72)'], [0.8, 'rgba(62,72,206,.72)'], [1, 'rgba(62,72,206,0)']]); k.fillRect(3200, 590, 2000, 400);
    k.filter = `blur(${20 * px}px)`; for (const [x, y, rx, ry] of POOLS) { k.fillStyle = x < 5000 ? 'rgba(170,184,255,.7)' : 'rgba(176,228,84,.6)'; k.beginPath(); k.ellipse(x, y, rx, ry, 0, 0, 7); k.fill(); }
    const D = rnd(5); for (let i = 0; i < 34; i++) { const x = 3300 + D() * 3400, y = 640 + D() * 300; k.fillStyle = x < 5050 ? 'rgba(26,24,110,.34)' : D() < 0.5 ? 'rgba(4,44,48,.4)' : 'rgba(96,170,54,.34)'; k.beginPath(); k.ellipse(x, y, 100 + D() * 120, 9 + (y - 600) * 0.09, 0, 0, 7); k.fill(); } k.filter = 'none'; k.restore();
  }, (k) => { k.fillStyle = hg(k, 2900, 3420, [[0, 'rgba(0,0,0,0)'], [1, '#000']]); k.fillRect(2800, 0, 4000, DH + 10); });
  edgeBushes();
  if (!mask) {
    const D = rnd(321); for (let i = 0; i < 5200; i++) { const y = 612 + Math.pow(D(), 0.75) * 330, x = 4880 + D() * 1830, p = (y - 600) / 341, r = (1.2 + D() * 4) * (0.35 + p), n = N2(x * 0.012, y * 0.03), l = D(), a = smooth(4880, 5300, x); if (!seen(x, 20)) continue;
      c.fillStyle = l < 0.05 ? `rgba(224,140,70,${0.75 * a})` : n > 0.5 ? `rgba(150,210,74,${(0.1 + 0.4 * (n - 0.5) + 0.4 * poolAt(x, y)) * a})` : `rgba(4,50,58,${0.34 * a})`; c.beginPath(); c.ellipse(x, y, r * 2.1, r * 0.8, l < 0.05 ? D() * 3 : 0, 0, 7); c.fill(); }
    paintPath(c, px); paintStream(c, px);
  }
  // everything that stands on the floor, from the back to the front: stems, flowers, stones, ferns
  const items = []; for (const t of TRUNKS) if (seen(t[0], 420)) items.push([t[1], () => trunk(c, { x: t[0], foot: t[1], w: t[2], lean: t[3], moss: t[4], limbs: t[5], haze: clamp((745 - t[1]) / 105, 0, 0.78), fog: '#2b7a96' }, mask)]);
  for (const b of BOULDERS) if (seen(b[0], b[2])) items.push([b[1], () => boulder(c, b, mask)]);
  if (!mask) {
    // flowers in rows; colour and thickness drift, brighter in the pools of light
    const Q = rnd(1234); for (let y = 612; y < 985;) { const p = clamp((y - 600) / 341), row = y, step = lerp(3.4, 27, p); const list = []; for (let x = 3080; x < 5420; x += step * (0.5 + Q())) { const a = Q(), b = Q(), d = Q(); const yy = row + (b - 0.5) * step * 0.7; if (!seen(x, 60) || yy < floor(x) + 3) continue; const ed = smooth(3080, 3520, x) * (1 - smooth(4880, 5400, x)), pt = Math.abs(x - pathX(yy)) / pathW(yy); if (a > ed * (0.55 + 0.6 * N2(x * 0.006, yy * 0.013)) + 0.04 * ed || pt < 1.08 + b * 0.25) continue; list.push([x, yy, d, b]); }
      items.push([row, () => { const S = rnd(Math.round(row * 13)); for (const [x, yy, d, b] of list) { const lum = clamp(0.08 + (0.5 + 0.42 * Math.min(1, p * 2)) * poolAt(x, yy) + 0.3 * (N2(x * 0.011, yy * 0.02) - 0.5)), h = lerp(5, 62, Math.pow(p, 1.15)) * (0.8 + d * 0.45);
        if (p > 0.36) { c.strokeStyle = `rgba(${lum > 0.5 ? '96,178,84' : '32,112,84'},.8)`; c.lineWidth = h * 0.045; for (const q of [-0.35, 0.28]) { c.beginPath(); c.moveTo(x, yy); c.quadraticCurveTo(x + q * h * 0.5, yy - h * 0.4, x + q * h * 1.3, yy - h * 0.42); c.stroke(); } bluebell(c, x, yy, h, d < 0.5 ? 1 : -1, S, lum); }
        else { c.strokeStyle = 'rgba(40,130,92,.7)'; c.lineWidth = Math.max(0.6, h * 0.08); c.beginPath(); c.moveTo(x, yy); c.lineTo(x, yy - h * 0.6); c.stroke(); for (let i = 0; i < 3; i++) { c.fillStyle = mix(['#4a50d8', '#6d78f2', '#3a3bb8'][i], '#d6dcff', lum * (0.5 + i * 0.2)); c.beginPath(); c.ellipse(x + (i - 1) * h * 0.15, yy - h * (0.42 + i * 0.17), h * 0.17, h * 0.2, 0, 0, 7); c.fill(); } } } }]); y += step * 0.62; }
    // grass and ferns
    const G = rnd(88); for (let i = 0; i < 300; i++) { const y = 625 + Math.pow(G(), 0.8) * 330, x = 3260 + G() * 3440, p = (y - 600) / 341; if (!seen(x, 60) || inStream(x, y, 1.05) || Math.abs(x - pathX(y)) < pathW(y) * 1.05) continue; const g = G(); items.push([y, () => { const S = rnd(i * 7 + 3); for (let k = 0; k < 6; k++) { const h = (7 + S() * 22) * (0.4 + p), dx = (S() - 0.5) * h; c.strokeStyle = S() < 0.5 ? 'rgba(140,208,72,.75)' : 'rgba(30,116,76,.85)'; c.lineWidth = 0.8 + p * 2; c.beginPath(); c.moveTo(x + k * 3 * p, y); c.quadraticCurveTo(x + k * 3 * p, y - h * 0.6, x + k * 3 * p + dx, y - h); c.stroke(); } }]); }
    for (const [x, y, h] of [[5210, 800, 74], [5320, 742, 46], [5475, 768, 60], [5600, 735, 42], [5668, 832, 84], [6060, 742, 44], [6260, 790, 74], [6360, 760, 54], [6300, 900, 128], [5290, 930, 128], [6580, 850, 104], [6460, 790, 66], [5040, 850, 84], [4900, 790, 54], [3560, 800, 60], [5850, 902, 60]]) if (seen(x, h)) items.push([y, () => fern(c, x, y, h, rnd(x), clamp((760 - y) / 300))]);
  }
  items.sort((a, b) => a[0] - b[0]); for (const it of items) it[1]();
  // the roof of leaves: front part, over the trunks, open above the path and the stream so the moon can look in
  canopy(c, Math.max(3340, v0 - 120), v1 + 120, (x) => hang(x) - 92 - 240 * (1 - smooth(3330, 3470, x)), 50, 0.04, mask);
}
function paintPath(c, px) {
  const L = [], Q = []; for (let y = 610; y <= DH + 6; y += 5) { const w = pathW(y), j = (N1(y * 0.11) - 0.5) * w * 0.3; L.push([pathX(y) - w + j, y]); Q.unshift([pathX(y) + w + (N1(y * 0.13 + 40) - 0.5) * w * 0.3, y]); }
  c.save(); c.filter = `blur(${7 * px}px)`; c.fillStyle = 'rgba(28,104,70,.85)'; poly(c, [...L.map(([x, y]) => [x - pathW(y) * 0.2, y]), ...Q.map(([x, y]) => [x + pathW(y) * 0.2, y])]); c.fill(); c.restore();
  c.fillStyle = vg(c, [[610, '#e8c9a4'], [680, '#c08d63'], [800, '#93603f'], [DH, '#5f3a37']]); poly(c, [...L, ...Q]); c.fill();
  c.save(); poly(c, [...L, ...Q]); c.clip(); const R = rnd(71); c.filter = `blur(${10 * px}px)`; for (const [x, y, rx, ry] of [[4240, 712, 120, 14], [4300, 780, 110, 20], [4120, 880, 120, 24]]) { c.fillStyle = 'rgba(255,226,176,.5)'; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); } c.filter = 'none';
  for (let i = 0; i < 620; i++) { const y = 616 + Math.pow(R(), 0.7) * 330, p = (y - 600) / 341, x = pathX(y) + (R() * 2 - 1) * pathW(y), r = (1 + R() * 5) * p + 0.4; c.fillStyle = ['rgba(240,178,96,.7)', 'rgba(86,46,46,.55)', 'rgba(206,116,58,.65)', 'rgba(255,224,170,.5)'][Math.floor(R() * 4)]; c.beginPath(); c.ellipse(x, y, r * 1.5, r * 0.62, R() * 3, 0, 7); c.fill(); } c.restore();
}
function streamShape(k = 1) { const L = [], Q = []; for (let y = 606; y <= DH + 8; y += 5) { const w = streamW(y) * k; L.push([streamX(y) - w * (1 + 0.16 * Math.sin(y * 0.07)), y]); Q.unshift([streamX(y) + w * (1 + 0.16 * Math.sin(y * 0.09 + 2)), y]); } return [...L, ...Q]; }
function paintStream(c, px) {
  c.save(); c.filter = `blur(${6 * px}px)`; c.fillStyle = 'rgba(4,28,40,.75)'; poly(c, streamShape(1.12)); c.fill(); c.restore();
  c.fillStyle = vg(c, [[606, '#bfe9f0'], [640, '#5fa9c6'], [720, '#27698f'], [820, '#12456c'], [DH, '#0a2c50']]); poly(c, streamShape()); c.fill();
  c.save(); poly(c, streamShape()); c.clip(); const R = rnd(17);
  for (const [y, d] of LEDGES) { const w = streamW(y + d) * 1.3, x = streamX(y + d * 0.5); const slab = (a, b) => { const A = [], B = []; for (let i = -20; i <= 20; i++) { const v = i / 20, k = sag(v * 1.3, d); A.push([x + v * w, y + a + k]); B.unshift([x + v * w, y + b + k]); } poly(c, [...A, ...B]); c.fill(); };
    c.fillStyle = 'rgba(6,24,52,.55)'; slab(-4, 2); c.fillStyle = vg(c, [[y, 'rgba(236,250,255,.96)'], [y + d * 1.9, 'rgba(150,208,232,.72)']]); slab(0, d);
    for (let i = 0; i < 46; i++) { const v = R() * 2 - 1, u = x + v * w, k = sag(v * 1.3, d); c.fillStyle = R() < 0.5 ? 'rgba(255,255,255,.55)' : 'rgba(40,104,150,.4)'; c.fillRect(u, y + k, 0.8 + R() * d * 0.12, d * (0.7 + R() * 0.3)); }
    c.filter = `blur(${d * 0.12 * px}px)`; c.fillStyle = 'rgba(244,252,255,.8)'; for (let i = 0; i < 18; i++) { const v = R() * 2 - 1; c.beginPath(); c.ellipse(x + v * w, y + d + sag(v * 1.3, d) + R() * d * 0.3, d * (0.4 + R() * 0.6), d * 0.16, 0, 0, 7); c.fill(); } c.filter = 'none'; }
  // silky lines following the current
  for (let i = 0; i < 90; i++) { const y0 = 612 + R() * 320, u = R() * 1.8 - 0.9, n = 10; c.strokeStyle = `rgba(214,240,250,${0.1 + R() * 0.25})`; c.lineWidth = 0.6 + (y0 - 600) * 0.008; c.beginPath(); for (let k = 0; k <= n; k++) { const y = y0 + k * (3 + (y0 - 600) * 0.02); const x = streamX(y) + u * streamW(y); k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
  c.restore();
}
// the stream for the shader: red = water, green = place across it (0..1)
export function streamMask(X0) {
  const w = 836, h = 471, m = mk(w, h), x = m.getContext('2d', { willReadFrequently: true }); x.setTransform(0.5, 0, 0, 0.5, -X0 * 0.5, 0); x.fillStyle = '#fff'; poly(x, streamShape(0.98)); x.fill();
  x.globalCompositeOperation = 'destination-out'; for (const b of BOULDERS) boulder(x, b, true); for (const t of TRUNKS) if (t[0] > X0) trunk(x, { x: t[0], foot: t[1], w: t[2], lean: t[3] }, true);
  const a = x.getImageData(0, 0, w, h), p = a.data; for (let j = 0; j < h; j++) { const y = j * 2; for (let i = 0; i < w; i++) { const n = (j * w + i) * 4; p[n] = p[n + 3]; p[n + 1] = clamp(0.5 + (X0 + i * 2 - streamX(y)) / streamW(y) * 0.4) * 255; p[n + 2] = 0; p[n + 3] = 255; } } x.putImageData(a, 0, 0); return m;
}

// ------------------------------------------------------------------ the moving parts -----------------------------------------
// sea: a glittering road under the moon, slow swell, and surf rolling up the beach
export const seaFrag = /* glsl */`
uniform sampler2D uMask; uniform float uCam; uniform vec2 uMoon; uniform float uTime; varying vec2 vUv; varying vec2 vW;
${NOISE_GLSL}
void main(){
  float d0 = clamp((-vW.y - 430.) / 511., .02, 1.); vec4 mk = texture2D(uMask, vUv + vec2(uCam * d0, 0.)); if (mk.r < .02) discard;
  float dy = max(0., -vW.y - ${SEA}.), p = dy / ${DH - SEA}.;
  float w = 30. + dy * .42, near = exp(-pow((vW.x - uMoon.x) / w, 2.)), wide = exp(-pow((vW.x - uMoon.x) / (w * 3.2), 2.));
  float k = 1. / (.05 + p);                                                   // ripples shrink toward the horizon
  float n = vnoise(vec2(vW.x * .012 * k, log(dy + 6.) * 30. - uTime * .55)) * .6 + vnoise(vec2(vW.x * .03 * k + 9., log(dy + 6.) * 52. + uTime * .4)) * .4;
  float a = smoothstep(.5, .72, n) * near * .95 + smoothstep(.62, .8, n) * wide * .4 + near * .1;
  float d = (mk.g - .5) * 1024.;                                             // distance from the waterline
  float wob = (vnoise(vec2(dy * .03, uTime * .12)) - .5) * 46. + (vnoise(vec2(vW.x * .05 * k * .3, dy * .12)) - .5) * 22.;
  float foam = 0.;
  for (int i = 0; i < 3; i++) {
    float ph = fract(uTime * .055 + float(i) / 3.), at = mix(250., -6., ph) + wob, q = d - at;      // a crest running in
    float crest = smoothstep(13. + 26. * ph, 0., abs(q)) * smoothstep(0., .25, ph) * smoothstep(1., .9, ph);
    float lace = smoothstep(.45, .7, vnoise(vec2(d * .09 - uTime * .2, dy * .16 * (.4 + p)) )) * smoothstep(0., 12., q) * smoothstep(110. * ph + 16., 0., q) * .75 * ph;
    foam = max(foam, crest * (.55 + .45 * vnoise(vec2(dy * .22, d * .1 + float(i) * 7.))) + lace);
  }
  foam *= smoothstep(-40., -10., d) * smoothstep(.0, .06, p);
  foam = max(foam, smoothstep(16., 0., abs(d + wob * .16)) * .55 * smoothstep(0., .05, p));
  float al = clamp(a + foam * .9, 0., 1.) * mk.r;
  gl_FragColor = vec4(mix(vec3(1., .97, .86), vec3(.93, .98, 1.), step(a, foam)) * al, al);
}`;
// stream: silky water sliding down, white where it falls over the ledges
export const streamFrag = /* glsl */`
uniform sampler2D uMask; uniform float uCam; uniform float uTime; varying vec2 vUv; varying vec2 vW;
${NOISE_GLSL}
void main(){
  float d0 = clamp((-vW.y - 430.) / 511., .02, 1.); vec4 mk = texture2D(uMask, vUv + vec2(uCam * d0, 0.)); if (mk.r < .02) discard;
  float y = -vW.y, p = (y - 600.) / 341., u = mk.g, s = log(max(y - 588., 4.));
  float slow = vnoise(vec2(u * 16., s * 9. - uTime * .9)) * .6 + vnoise(vec2(u * 34. + 5., s * 15. - uTime * 1.5)) * .4;
  float a = smoothstep(.52, .8, slow) * .42;
  ${LEDGES.map(([y, d]) => `{ float v = (u - .5) * 2.5, yy = y - ${d.toFixed(1)} * (.75 * v * v + .14 * sin(v * 9. + ${d.toFixed(1)})); float f = smoothstep(${(y - 2).toFixed(1)}, ${(y + 3).toFixed(1)}, yy) * smoothstep(${(y + d * 1.7).toFixed(1)}, ${(y + d * 0.9).toFixed(1)}, yy); a = max(a, f * (.25 + .75 * vnoise(vec2(u * 60., y * .05 - uTime * 3.2)))); a += smoothstep(${(d * 0.7).toFixed(1)}, 0., abs(yy - ${(y + d * 1.15).toFixed(1)})) * .5 * vnoise(vec2(u * 26. + uTime * .5, y * .1 - uTime)); }`).join('\n  ')}
  a = clamp(a, 0., .92) * mk.r; gl_FragColor = vec4(vec3(.9, .98, 1.) * a, a);
}`;
// moonbeams falling through the gap in the leaves: they fan out from the moon's side of the sky
export const beamFrag = /* glsl */`
uniform vec2 uMoon, uAt; uniform float uTime, uK; varying vec2 vUv; varying vec2 vW;
${NOISE_GLSL}
void main(){
  vec2 o = vec2(uAt.x + clamp(uMoon.x - uAt.x, -500., 500.) * .55, 330.), d = vW - o; float a = d.x / -d.y;
  float b = smoothstep(.42, .85, vnoise(vec2(a * 15. + 40., uTime * .05))) * .7 + smoothstep(.5, .9, vnoise(vec2(a * 38. + 11., uTime * .08 + 5.))) * .35;
  float x = (vW.x - uAt.x) / 520.; float y = -vW.y;
  float f = exp(-x * x * 2.2) * smoothstep(170., 420., y) * smoothstep(880., 520., y);
  a = b * f * uK; gl_FragColor = vec4(vec3(.72, .92, 1.) * a, a * .25);
}`;
// lighthouse: two soft beams turning slowly
export const lampFrag = /* glsl */`
uniform float uTime; varying vec2 vUv;
void main(){
  vec2 q = (vUv - .5) * 2.; q.x *= 1.; float r = length(vec2(q.x, q.y * 2.6)), t = uTime * .42, c = cos(t);                  // seen from the side: the beam sweeps, longest when it points left or right
  float len = abs(c), side = step(0., q.x * c), w = .012 + abs(q.x) * .09;
  float beam = side * exp(-pow(q.y / w, 2.)) * smoothstep(len, 0., abs(q.x)) * len * .55;
  float flash = pow(1. - len, 6.);
  float glow = exp(-r * r * 260.) * .9 + exp(-r * r * 30.) * (.22 + .5 * flash);
  float a = beam + glow; gl_FragColor = vec4(vec3(1., .9, .62) * a, a * .4);
}`;
