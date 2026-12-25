// DrawKit engine: the document model and its renderer.
// It is also the runtime: the meadow can import renderElement / elementSprite
// and draw any exported element with a seed. No DOM besides <canvas>.
//
// doc    = { v:1, name, w, h, bg, stages:[name], vary:{on}, layers:[Layer] }   (layers bottom -> top)
// Layer  = { id, name, stage, visible, locked, opacity, blend, clip:false|'layer'|'stack', fade:{top,bottom}, jit, shapes:[Shape] }
// Shape  = { id, type:'ellipse'|'blob'|'stroke'|'clump', ...geometry, style:Style, jit }
//   ellipse: cx, cy, rx, ry, rot (radians)
//   blob:    pts [[x,y],...]   closed smooth curve through the points
//   clump:   pts [[x,y,r],...] ONE shape: the largest circle is a half-circle cap on top; the others hang under it, the two
//            outer ones meeting the cap's end points exactly (see snapClump). One outline, one gradient, one rim.
//            merge = fillet in the notches between hanging circles, as a fraction of their mean radius (default 0.3)
//            form: 'lumps' = instead, one large circle with smaller lumps attached anywhere on it (smooth union, merge = fillet)
//   stroke:  pts [[x,y,w],...] smooth centre line with a width per node; taper:[start,end] (0..1 of length); caps:['round'|'flat', ...]
// Style  = { fill:Paint, bands:[Band], gloss:[Gloss], fade:{top,bottom}, opacity, soft, feather }
//   soft = edge blur in doc px (0 = crisp). feather = { soft, dx, dy }: one-sided fade; the side the shift points to stays crisp,
//   the opposite side fades out across the shape (a bright bark streak with a lit edge)
//   tips: { s, e, angle? } fades opacity in/out along the stroke (a brush lifting off)
//   storybook effects: shade, inner, rim, grain, contact (see storybook() below)
//   Paint: { kind:'solid', c } | { kind:'linear', c0, c1, angle(deg), a0, a1 }
//          | linear may also carry stops:[[t,c,a],..] (then c0/c1 are only the end colours shown in the editor)
//          | { kind:'radial', c0, c1, a0, a1, x, y, r, stops:[[t,c,a],..]? }  centre x,y in bbox fractions (0.5 = middle), r in half-diagonals
//   Band:  { c, mode:'in'|'out', dx, dy, s, a }  a moved+scaled copy of the shape's own silhouette, clipped to the
//          shape. 'in' paints shape ∩ copy, 'out' paints shape minus copy. dx,dy in units of the shape's radius;
//          on a brush stroke every point moves by its own local radius, so the band follows the taper.
//   Gloss: { c, a, x, y, rx, ry, rot }  an ellipse clipped to the shape, in radius units from its centre.
//   fade:  fraction of the height that fades in from the bottom / out at the top (straight alpha ramp).
// jit    = { p:px, s:fraction, r:deg, l:lightness, h:hue deg, drop:0..1 }  seeded variation (seed 0 = the master)

export const BLENDS = ['source-over', 'multiply', 'screen', 'overlay', 'soft-light', 'color-dodge', 'color-burn', 'lighten', 'darken', 'hue', 'color'];
export const BLEND_NAMES = ['Normal', 'Multiply', 'Screen', 'Overlay', 'Soft light', 'Colour dodge', 'Colour burn', 'Lighten', 'Darken', 'Hue', 'Colour'];

/* ---------------- random ---------------- */
export function rng(seed) {
  let a = (seed >>> 0) || 1;
  const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (a, b) => a + (b - a) * f();
  f.sym = (m) => (f() * 2 - 1) * m;
  return f;
}
export function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export const uid = () => Math.random().toString(36).slice(2, 9);

/* ---------------- colour ---------------- */
export function hexToRgb(h) {
  h = (h || '#000').replace('#', ''); if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const rgbToHex = (r, g, b) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export function rgba(hex, a) { const [r, g, b] = hexToRgb(hex); return `rgba(${r},${g},${b},${a == null ? 1 : a})`; }
function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2;
  if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
  return [h * 360, s, l];
}
function hslToRgb(h, s, l) {
  h = (((h % 360) + 360) % 360) / 360; if (!s) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
}
export function shiftColor(hex, dh, dl) {
  if (!dh && !dl) return hex; const [h, s, l] = rgbToHsl(...hexToRgb(hex));
  return rgbToHex(...hslToRgb(h + dh, s, Math.max(0, Math.min(1, l + dl))));
}
export function mix(a, b, t) { const A = hexToRgb(a), B = hexToRgb(b); return rgbToHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }

/* ---------------- geometry ---------------- */
function catmull(P, i, t, k, n, closed) {
  const g = (j) => closed ? P[(j + n) % n] : P[Math.max(0, Math.min(n - 1, j))];
  const a = g(i - 1)[k], b = g(i)[k], c = g(i + 1)[k], d = g(i + 2)[k], t2 = t * t, t3 = t2 * t;
  return 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
}
// sample a Catmull-Rom spline; every node keeps its extra values (width) interpolated the same way
export function sampleSpline(P, closed, step) {
  const n = P.length, out = []; if (n < 2) return P.map((p) => p.slice());
  const dims = P[0].length, segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const a = P[i], b = P[(i + 1) % n], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const m = Math.max(4, Math.min(80, Math.ceil(len / (step || 2.5))));
    for (let s = 0; s < m; s++) { const q = []; for (let k = 0; k < dims; k++) q.push(catmull(P, i, s / m, k, n, closed)); out.push(q); }
  }
  if (!closed) out.push(P[n - 1].slice());
  return out;
}
const ease = (u) => { u = Math.max(0, Math.min(1, u)); return Math.sqrt(1 - (1 - u) * (1 - u)); };

// centre-line samples of a stroke with the taper applied: [[x,y,r],...]
export function strokeSamples(sh) {
  const S = sampleSpline(sh.pts.map((p) => [p[0], p[1], p[2] == null ? 10 : p[2]]), false, 2);
  let L = 0; const acc = [0]; for (let i = 1; i < S.length; i++) { L += Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1]); acc.push(L); }
  const ts = (sh.taper && sh.taper[0]) || 0, te = (sh.taper && sh.taper[1]) || 0;
  return S.map((p, i) => {
    const t = L ? acc[i] / L : 0; let f = 1;
    if (ts > 0) f *= ease(t / ts); if (te > 0) f *= ease((1 - t) / te);
    return [p[0], p[1], Math.max(0.25, Math.max(0, p[2]) * f / 2)];
  });
}
// outline polygon of a stroke (left side, end cap, right side back, start cap)
export function strokeOutline(S) {
  const n = S.length, L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = S[Math.max(0, i - 1)], b = S[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    L.push([S[i][0] - dy * S[i][2], S[i][1] + dx * S[i][2]]); R.push([S[i][0] + dy * S[i][2], S[i][1] - dx * S[i][2]]);
  }
  return { L, R };
}

export function shapeGeom(sh) {           // cached sampled geometry for fills and hit tests
  if (sh._g && sh._gk === geomKey(sh)) return sh._g;
  let g;
  if (sh.type === 'ellipse') g = { kind: 'ellipse' };
  else if (sh.type === 'blob') g = { kind: 'poly', pts: sampleSpline(sh.pts, true, 2.5) };
  else if (sh.type === 'clump') g = { kind: 'poly', pts: clumpOutline(sh.pts, sh.merge == null ? 0.3 : sh.merge, sh.form) };
  else { const S = strokeSamples(sh), acc = [0]; for (let i = 1; i < S.length; i++) acc.push(acc[i - 1] + Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1])); g = { kind: 'stroke', S, acc, O: strokeOutline(S) }; }
  Object.defineProperty(sh, '_g', { value: g, writable: true, configurable: true, enumerable: false });
  Object.defineProperty(sh, '_gk', { value: geomKey(sh), writable: true, configurable: true, enumerable: false });
  return g;
}
const geomKey = (sh) => sh.type === 'ellipse' ? '' : JSON.stringify(sh.pts) + (sh.taper || '') + (sh.caps || '') + (sh.merge == null ? '' : '|' + sh.merge) + (sh.form ? '|' + sh.form : '');

// A clump is built like the painted ones: a HALF CIRCLE on top (the cap = the largest circle, pts[0] when equal), and
// smaller circles hung under it. The two outer circles sit on the cap's diameter line and touch its two end points
// from inside, so they meet the half circle exactly there with the same tangent (no kink); circles between them may
// hang lower. The underside is the lower edge of those circles, scalloped, with a small fillet (merge) in the notches.
// snapClump returns the circles with the outer ones moved into that position (the editor writes this back).
export function snapClump(C) {
  if (!C || C.length < 2) return C ? C.map((p) => p.slice()) : [];
  let ci = 0; C.forEach((p, i) => { if (p[2] > C[ci][2]) ci = i; });
  const [cx, cy, R] = C[ci], low = C.filter((_, i) => i !== ci).map((p) => [p[0], p[1], Math.min(p[2], R)]).sort((a, b) => a[0] - b[0]);
  const L = low[0], Rt = low[low.length - 1];
  L[0] = cx - R + L[2]; L[1] = cy;
  if (low.length > 1) { Rt[0] = cx + R - Rt[2]; Rt[1] = cy; }
  for (let i = 1; i < low.length - 1; i++) { low[i][0] = Math.max(cx - R + low[i][2], Math.min(cx + R - low[i][2], low[i][0])); low[i][1] = Math.max(cy, low[i][1]); }
  return [[cx, cy, R], ...low].map((p) => p.map((v) => Math.round(v * 10) / 10));
}
// form 'lumps': one large circle with smaller lumps attached anywhere on it (a smooth union with round fillets),
// read along rays from the area-weighted centre
function lumpsOutline(C, merge) {
  let A = 0, mx = 0, my = 0, rm = 0, far = 0;
  for (const [x, y, r] of C) { const a = r * r; A += a; mx += x * a; my += y * a; rm += r; }
  mx /= A; my /= A; rm /= C.length; for (const [x, y, r] of C) far = Math.max(far, Math.hypot(x - mx, y - my) + r);
  const k = Math.max(1e-3, merge * rm);
  const f = (px, py) => { let d = Math.hypot(px - C[0][0], py - C[0][1]) - C[0][2];
    for (let i = 1; i < C.length; i++) { const e = Math.hypot(px - C[i][0], py - C[i][1]) - C[i][2]; if (merge <= 0) { d = Math.min(d, e); continue; }
      const h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * 0.25; } return d; };
  const n = Math.max(96, Math.min(360, Math.round(far * 0.9))), out = [], tmax = far + k, step = Math.max(0.5, rm / 24);
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, ux = Math.cos(a), uy = Math.sin(a);
    let t = tmax; while (t > 0 && f(mx + ux * t, my + uy * t) > 0) t -= step;
    let lo = Math.max(0, t), hi = Math.min(tmax, t + step);
    for (let q = 0; q < 18; q++) { const m = (lo + hi) / 2; if (f(mx + ux * m, my + uy * m) > 0) hi = m; else lo = m; }
    out.push([mx + ux * lo, my + uy * lo]);
  }
  return out;
}
export function clumpOutline(C0, merge, form) {
  if (!C0 || !C0.length) return [];
  if (form === 'lumps' && C0.length > 1) return lumpsOutline(C0, merge);
  if (C0.length === 1) { const [x, y, r] = C0[0], n = Math.max(48, Math.min(240, Math.round(r))); return Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * Math.PI * 2) * r, y + Math.sin(i / n * Math.PI * 2) * r]); }
  const C = snapClump(C0), [cx, cy, R] = C[0], low = C.slice(1);
  const rm = low.reduce((a, p) => a + p[2], 0) / low.length, k = Math.max(1e-3, merge * rm);
  const f = (px, py) => {            // signed distance of the hanging circles, smooth-merged (negative inside)
    let d = 1e9;
    for (const [x, y, r] of low) { const e = Math.hypot(px - x, py - y) - r; if (d === 1e9 || merge <= 0) { d = Math.min(d, e); continue; }
      const h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * 0.25; }
    return d;
  };
  const out = [], nTop = Math.max(48, Math.min(240, Math.round(R * 1.2)));
  for (let i = 0; i <= nTop; i++) { const a = Math.PI + i / nTop * Math.PI; out.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); }   // half circle, left end -> right end
  let ymax = cy; for (const [, y, r] of low) ymax = Math.max(ymax, y + r);
  const nB = Math.max(48, Math.min(300, Math.round(R * 1.4))), step = Math.max(0.5, rm / 30);
  for (let i = 1; i < nB; i++) {                          // underside, right -> left: lowest edge of the hanging circles
    const x = cx + R - 2 * R * i / nB; let y = ymax + k;
    while (y > cy && f(x, y) > 0) y -= step;
    if (y <= cy) { out.push([x, cy]); continue; }
    let lo = y, hi = y + step; for (let q = 0; q < 16; q++) { const m = (lo + hi) / 2; if (f(x, m) > 0) hi = m; else lo = m; }
    out.push([x, lo]);
  }
  return out;
}
export function shapeBBox(sh) {
  if (sh.type === 'ellipse') {
    const c = Math.cos(sh.rot || 0), s = Math.sin(sh.rot || 0);
    const hx = Math.hypot(sh.rx * c, sh.ry * s), hy = Math.hypot(sh.rx * s, sh.ry * c);
    return { x0: sh.cx - hx, y0: sh.cy - hy, x1: sh.cx + hx, y1: sh.cy + hy };
  }
  const g = shapeGeom(sh); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  if (g.kind === 'poly') for (const p of g.pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  else for (const p of g.S) { x0 = Math.min(x0, p[0] - p[2]); y0 = Math.min(y0, p[1] - p[2]); x1 = Math.max(x1, p[0] + p[2]); y1 = Math.max(y1, p[1] + p[2]); }
  return { x0, y0, x1, y1 };
}
export function shapeCenter(sh) { if (sh.type === 'ellipse') return [sh.cx, sh.cy]; const b = shapeBBox(sh); return [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2]; }
// the shape's "radius": the unit for band offsets and gloss
export function shapeRadius(sh) {
  if (sh.type === 'ellipse') return Math.min(sh.rx, sh.ry);
  if (sh.type === 'stroke') { let m = 0; for (const p of shapeGeom(sh).S) m = Math.max(m, p[2]); return m || 1; }
  const b = shapeBBox(sh); return Math.max(1, Math.min(b.x1 - b.x0, b.y1 - b.y0) / 2);
}

// fill the silhouette with the current fillStyle (several fills: a stroke is outline + a disc per sample, so tight bends never leave holes)
export function fillSil(ctx, sh) {
  if (sh.type === 'ellipse') { ctx.beginPath(); ctx.ellipse(sh.cx, sh.cy, Math.max(0.1, sh.rx), Math.max(0.1, sh.ry), sh.rot || 0, 0, Math.PI * 2); ctx.fill(); return; }
  const g = shapeGeom(sh);
  if (g.kind === 'poly') { ctx.beginPath(); g.pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.fill(); return; }
  fillSamples(ctx, g.S, g.O, g.acc, sh.caps);
}
function fillSamples(ctx, S, O, acc, caps) {
  const { L, R } = O, n = S.length;
  ctx.beginPath(); ctx.moveTo(L[0][0], L[0][1]); for (let i = 1; i < n; i++) ctx.lineTo(L[i][0], L[i][1]);
  for (let i = n - 1; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]); ctx.closePath(); ctx.fill();
  // discs fill the inside of tight bends; they stay a radius away from flat ends, and round ends get a cap disc
  caps = caps || ['round', 'round']; const Lt = acc[n - 1];
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const p = S[i], end = i === 0 ? 0 : i === n - 1 ? 1 : -1;
    if (end === 0 && caps[0] === 'flat' || end === 1 && caps[1] === 'flat') continue;
    if (end < 0 && (i % 2 || (caps[0] === 'flat' && acc[i] < p[2]) || (caps[1] === 'flat' && Lt - acc[i] < p[2]))) continue;
    ctx.moveTo(p[0] + p[2], p[1]); ctx.arc(p[0], p[1], p[2], 0, Math.PI * 2);
  }
  ctx.fill();
}
// path of the silhouette outline (for selection display)
export function outlinePath(ctx, sh) {
  ctx.beginPath();
  if (sh.type === 'ellipse') { ctx.ellipse(sh.cx, sh.cy, Math.max(0.1, sh.rx), Math.max(0.1, sh.ry), sh.rot || 0, 0, Math.PI * 2); return; }
  const g = shapeGeom(sh);
  if (g.kind === 'poly') { g.pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); return; }
  const { L, R } = g.O; L.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); for (let i = R.length - 1; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]); ctx.closePath();
}

export function hitShape(sh, x, y, pad) {
  pad = pad || 0; const b = shapeBBox(sh);
  if (x < b.x0 - pad || x > b.x1 + pad || y < b.y0 - pad || y > b.y1 + pad) return false;
  if (sh.type === 'ellipse') {
    const c = Math.cos(-(sh.rot || 0)), s = Math.sin(-(sh.rot || 0)), dx = x - sh.cx, dy = y - sh.cy;
    const u = (dx * c - dy * s) / (sh.rx + pad), v = (dx * s + dy * c) / (sh.ry + pad); return u * u + v * v <= 1;
  }
  const g = shapeGeom(sh);
  if (g.kind === 'stroke') return g.S.some((p) => Math.hypot(x - p[0], y - p[1]) <= p[2] + pad);
  let inside = false; const P = g.pts;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) inside = !inside;
  return inside;
}

/* ---------------- transforms on geometry ---------------- */
// apply x' = a*x + c*y + e, y' = b*x + d*y + f ; k scales widths/radii
export function transformShape(sh, m, k) {
  const T = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  if (sh.type === 'ellipse') {
    [sh.cx, sh.cy] = T(sh.cx, sh.cy);
    const det = m[0] * m[3] - m[1] * m[2], ang = Math.atan2(m[1], m[0]), sx = Math.hypot(m[0], m[1]), sy = det / (sx || 1);
    sh.rx *= Math.abs(sx); sh.ry *= Math.abs(sy); sh.rot = (sh.rot || 0) * (det < 0 ? -1 : 1) + ang;
  } else sh.pts = sh.pts.map((p) => { const q = T(p[0], p[1]); if (p.length > 2) q.push(p[2] * k); return q; });
  return sh;
}
export function matAbout(cx, cy, s, rot, sx, sy, tx, ty) { // scale/rotate about (cx,cy), then translate
  const c = Math.cos(rot || 0), n = Math.sin(rot || 0), a = (sx == null ? s : sx), d = (sy == null ? s : sy);
  const m0 = c * a, m1 = n * a, m2 = -n * d, m3 = c * d;
  return [m0, m1, m2, m3, cx - m0 * cx - m2 * cy + (tx || 0), cy - m1 * cx - m3 * cy + (ty || 0)];
}
export const clone = (o) => JSON.parse(JSON.stringify(o));

/* ---------------- seeded variation ---------------- */
function jitterStyle(st, dh, dl) {
  if (!dh && !dl) return st; const t = clone(st), f = (c) => shiftColor(c, dh, dl);
  if (t.fill.c) t.fill.c = f(t.fill.c); if (t.fill.c0) t.fill.c0 = f(t.fill.c0); if (t.fill.c1) t.fill.c1 = f(t.fill.c1);
  (t.bands || []).forEach((b) => b.c = f(b.c)); (t.gloss || []).forEach((g) => g.c = f(g.c)); return t;
}
// returns the shape as drawn for this seed (null when dropped); layer-level jitter comes in as base
export function variant(sh, seed, base) {
  if (!seed) return sh;
  const j = sh.jit || {}, R = rng(seed ^ hashStr(sh.id || ''));
  const dx = R.sym(j.p || 0), dy = R.sym(j.p || 0), s = 1 + R.sym(j.s || 0), r = R.sym(j.r || 0) * Math.PI / 180;
  const dl = R.sym(j.l || 0) + (base ? base.dl : 0), dh = R.sym(j.h || 0) + (base ? base.dh : 0);
  if (j.drop && R() < j.drop) return null;
  if (!dx && !dy && s === 1 && !r && !dl && !dh && !base) return sh;
  const t = { ...sh, style: jitterStyle(sh.style, dh, dl) };
  if (t.pts) t.pts = sh.pts.map((p) => p.slice());
  const c = shapeCenter(sh);
  transformShape(t, matAbout(c[0], c[1], s, r, null, null, dx + (base ? base.dx : 0), dy + (base ? base.dy : 0)), s);
  return t;
}
function layerBase(L, seed) {
  if (!seed) return null; const j = L.jit || {}, R = rng(seed ^ hashStr('L' + L.id));
  return { dx: R.sym(j.p || 0), dy: R.sym(j.p || 0), dl: R.sym(j.l || 0), dh: R.sym(j.h || 0) };
}

/* ---------------- shape raster ---------------- */
const pool = [];
function mk(w, h) {
  const c = typeof OffscreenCanvas !== 'undefined' && !mk.noOff ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
  return c;
}
function paintOf(ctx, st, b) {
  const f = st.fill || { kind: 'solid', c: '#888' };
  if (f.kind === 'linear') {
    const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, a = ((f.angle == null ? 90 : f.angle) - 90) * Math.PI / 180;
    const ux = -Math.sin(a), uy = Math.cos(a); // angle 90 = top -> bottom, angle 0 = left -> right
    const hx = Math.abs(ux) * (b.x1 - b.x0) / 2 + Math.abs(uy) * (b.y1 - b.y0) / 2;
    const g = ctx.createLinearGradient(cx - ux * hx, cy - uy * hx, cx + ux * hx, cy + uy * hx);
    if (f.stops) for (const [t, c, al] of f.stops) g.addColorStop(t, rgba(c, al == null ? 1 : al));
    else { g.addColorStop(0, rgba(f.c0, f.a0 == null ? 1 : f.a0)); g.addColorStop(1, rgba(f.c1, f.a1 == null ? 1 : f.a1)); }
    return g;
  }
  if (f.kind === 'radial') {
    const W = b.x1 - b.x0, H = b.y1 - b.y0, cx = b.x0 + W * (f.x == null ? 0.5 : f.x), cy = b.y0 + H * (f.y == null ? 0.5 : f.y);
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(0.5, (f.r == null ? 1 : f.r) * Math.max(W, H) / 2));
    if (f.stops) for (const [t, c, a] of f.stops) g.addColorStop(t, rgba(c, a == null ? 1 : a));
    else { g.addColorStop(0, rgba(f.c0, f.a0 == null ? 1 : f.a0)); g.addColorStop(1, rgba(f.c1, f.a1 == null ? 1 : f.a1)); }
    return g;
  }
  return f.c;
}
// fill a band's copy of the silhouette: moved by (dx,dy) radii and scaled by s; on strokes each point uses its own radius
function bandFill(y, sh, bd, R, C) {
  if (sh.type !== 'stroke') { y.save(); y.transform(...matAbout(C[0], C[1], bd.s == null ? 1 : bd.s, 0, null, null, (bd.dx || 0) * R, (bd.dy || 0) * R)); fillSil(y, sh); y.restore(); return; }
  const g = shapeGeom(sh), k = bd.s == null ? 1 : bd.s, S2 = g.S.map((q) => [q[0] + (bd.dx || 0) * q[2], q[1] + (bd.dy || 0) * q[2], q[2] * k]);
  fillSamples(y, S2, strokeOutline(S2), g.acc, sh.caps);
}
// the storybook clump look: lit top-left to cool teal, a wide rim that fades inward, borderless darker inner clumps,
// a soft contact shadow on what lies below, and faint brush grain
export function storybookStyle(c0, c1, shade) {
  // blended: soft-ish outer edge, a gentler rim and a less dark shade end, so neighbouring clumps melt together as in the painting
  shade = shade || '#0a5a40'; const end = mix(c1, shade, 0.28);
  return { fill: { kind: 'linear', c0, c1: end, angle: 58, a0: 1, a1: 1, stops: [[0, c0, 1], [0.4, mix(c0, c1, 0.35), 1], [0.75, c1, 1], [1, end, 1]] },
    bands: [], gloss: [], fade: { top: 0, bottom: 0 }, opacity: 1, soft: 2.5, shade,
    rim: { c: mix(c0, '#f4ff60', 0.25), a: 0.55, w: 0.2, soft: 0.7 }, inner: { depth: 2, dark: 0.1, soft: 0.035 },
    contact: { a: 0, dy: 0.1, soft: 0.18 }, grain: { a: 0.018, size: 5, angle: -55 } };
}
const cache = new Map();
// ---- storybook effects (all clipped to the shape, all seeded by the shape id, so a seed variant keeps its look) ----
//   shade:   colour that shading goes toward (warm-to-cool: a lime clump shades to teal, bark to maroon). Default #0a5a40
//   inner:   { depth 1-3, dark, soft } borderless, slightly darker clumps inside the shape, smaller ones inside those,
//            each a little lower-right (round top, scalloped underside, like the clump itself)
//   rim:     { c, a, w, soft } wide lit rim on the top-left: crisp at the outline, fading inward (w = width, radius units)
//   grain:   { a, size, angle } faint directional brush strokes inside the shape (light and dark), size in doc px
//   contact: { a, dy, soft } soft shadow the shape casts on what is already painted below it (drawn by renderDoc)
//   outline: { c, w, a } crisp outline: the silhouette grown by w (doc units), behind the shape in its layer
//   glow:    { c, a, r } faint light the shape spills onto empty sky around it (behind everything in its layer; r in radius units)
const miniClump = (x, y, r) => clumpOutline([[x, y, r], [x - r * 0.5, y, r * 0.5], [x + r * 0.5, y, r * 0.5], [x + r * 0.05, y + r * 0.22, r * 0.52]], 0.3);
// lx: -1 mirrors the light (meadow3d addition: style.lightX = -1 lights a shape from the top RIGHT)
function innerRoots(sh, R, C, rnd, lx) {
  lx = lx || 1;
  if (sh.type === 'clump' && sh.form === 'lumps') return sh.pts.map(([x, y, r], i) => [x + lx * r * (i ? 0.16 : 0.2), y + r * (i ? 0.12 : 0.08), r * (i ? 0.72 : 0.78)]);
  if (sh.type === 'clump' && sh.pts.length > 1) {
    const P = snapClump(sh.pts), [cx, cy, Rc] = P[0];
    return [[cx + lx * Rc * (0.2 + rnd.sym(0.04)), cy + Rc * 0.04, Rc * 0.8], ...P.slice(1).map(([x, y, r]) => [x + lx * r * 0.14, y + r * 0.08, r * 0.8])];
  }
  return [[C[0] + lx * R * 0.2, C[1] + R * 0.1, R * 0.8]];
}
function storybook(x, sh, st, b, R, C, scale, w, h, px0, py0, toDoc) {
  const shade = st.shade || '#0a5a40', rnd = rng(hashStr((sh.id || '') + 'sb'));
  const layer = (paint, blurPx, alpha, op) => {    // paint into a temp canvas (doc transform), blur it, lay it over the shape
    const t = mk(w, h), y = t.getContext('2d'); y.setTransform(scale, 0, 0, scale, -px0, -py0); paint(y);
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = op || 'source-atop'; x.globalAlpha = alpha;
    x.drawImage(blurPx > 0.3 ? blur(t, blurPx) : t, 0, 0); x.globalAlpha = 1; toDoc();
  };
  const inn = st.inner;
  if (inn && inn.depth > 0) {
    const lx = st.lightX || 1; let level = innerRoots(sh, R, C, rnd, lx);
    for (let d = 0; d < Math.min(3, inn.depth); d++) {
      const lv = level;
      layer((y) => { y.fillStyle = shade; for (const [cx, cy, r] of lv) { y.beginPath(); miniClump(cx, cy, r).forEach((p, i) => i ? y.lineTo(p[0], p[1]) : y.moveTo(p[0], p[1])); y.closePath(); y.fill(); } },
        (inn.soft == null ? 0.012 : inn.soft) * R * scale, (inn.dark == null ? 0.12 : inn.dark) * (d ? 0.75 : 1));
      level = lv.flatMap(([cx, cy, r]) => [[cx - lx * r * (0.22 + rnd.sym(0.06)), cy + r * 0.3, r * 0.55], [cx + lx * r * (0.36 + rnd.sym(0.06)), cy + r * 0.22, r * 0.58]]);
    }
  }
  const rim = st.rim;
  if (rim && rim.a > 0 && rim.w > 0) {        // the shape minus a copy moved down-right; the copy's edge is blurred so the rim fades inward
    const t = mk(w, h), y = t.getContext('2d'); y.setTransform(scale, 0, 0, scale, -px0, -py0); y.fillStyle = '#000';
    bandFill(y, sh, { dx: rim.w * 0.7 * (st.lightX || 1), dy: rim.w, s: 1 }, R, C);
    const m = rim.soft > 0 ? blur(t, rim.soft * rim.w * R * scale) : t;
    const u = mk(w, h), z = u.getContext('2d'); z.fillStyle = rgba(rim.c || '#efff7a', rim.a); z.fillRect(0, 0, w, h); z.globalCompositeOperation = 'destination-out'; z.drawImage(m, 0, 0);
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.drawImage(u, 0, 0); toDoc();
  }
  const gr = st.grain;
  if (gr && gr.a > 0) {                        // faint brush grain: short strokes along one direction, light and dark
    const size = Math.max(1, gr.size || 6), ang = (gr.angle == null ? -60 : gr.angle) * Math.PI / 180, area = (b.x1 - b.x0) * (b.y1 - b.y0);
    const n = Math.min(900, Math.round(area / (size * size) * 0.5));
    x.globalCompositeOperation = 'source-atop'; x.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const px = b.x0 + rnd() * (b.x1 - b.x0), py = b.y0 + rnd() * (b.y1 - b.y0), a2 = ang + rnd.sym(0.25), L2 = size * (1.5 + rnd() * 2.5);
      x.strokeStyle = rnd() < 0.5 ? `rgba(255,255,230,${(gr.a * (0.4 + rnd() * 0.6)).toFixed(3)})` : rgba(shade, +(gr.a * (0.4 + rnd() * 0.6)).toFixed(3));
      x.lineWidth = size * (0.25 + rnd() * 0.3); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a2) * L2, py + Math.sin(a2) * L2); x.stroke();
    }
  }
  x.globalCompositeOperation = 'source-over';
}
export function shapeGlow(sh, scale) {
  const g = sh.style && sh.style.glow; if (!g || !(g.a > 0)) return null;
  const key = 'gl|' + scale + '|' + sh.type + JSON.stringify(sh.type === 'ellipse' ? [sh.cx, sh.cy, sh.rx, sh.ry, sh.rot] : [sh.pts, sh.merge]) + JSON.stringify(g);
  const hit = cache.get(key); if (hit) return hit;
  const b = shapeBBox(sh), R = shapeRadius(sh), sb = (g.r == null ? 0.25 : g.r) * R, pad = 2 + Math.ceil(sb * scale * 2.5);
  const px0 = Math.floor(b.x0 * scale) - pad, py0 = Math.floor(b.y0 * scale) - pad, w = Math.ceil((b.x1 - b.x0) * scale) + 2 * pad, h = Math.ceil((b.y1 - b.y0) * scale) + 2 * pad;
  if (w * h > 4096 * 4096) return null;
  const c = mk(w, h), x = c.getContext('2d'); x.setTransform(scale, 0, 0, scale, -px0, -py0); x.fillStyle = rgba(g.c || '#e8ff60', 1); fillSil(x, sh);
  const out = { c: blur(c, sb * scale), x: px0, y: py0, a: g.a }; cache.set(key, out); return out;
}
// a crisp outline around the shape: its silhouette grown by w (doc units), drawn behind it in its layer
export function shapeOutline(sh, scale) {
  const o = sh.style && sh.style.outline; if (!o || !(o.w > 0)) return null;
  const key = 'ol|' + scale + '|' + sh.type + JSON.stringify(sh.type === 'ellipse' ? [sh.cx, sh.cy, sh.rx, sh.ry, sh.rot] : [sh.pts, sh.merge, sh.taper, sh.caps]) + JSON.stringify(o);
  const hit = cache.get(key); if (hit) return hit;
  const b = shapeBBox(sh), pad = 3 + Math.ceil(o.w * scale);
  const px0 = Math.floor(b.x0 * scale) - pad, py0 = Math.floor(b.y0 * scale) - pad, w = Math.ceil((b.x1 - b.x0) * scale) + 2 * pad, h = Math.ceil((b.y1 - b.y0) * scale) + 2 * pad;
  if (w * h > 4096 * 4096) return null;
  const c = mk(w, h), x = c.getContext('2d'); x.fillStyle = rgba(o.c || '#1f1a2e', 1);
  for (let k = 0; k < 16; k++) { const a = Math.PI * 2 * k / 16; x.setTransform(scale, 0, 0, scale, -px0 + Math.cos(a) * o.w * scale, -py0 + Math.sin(a) * o.w * scale); fillSil(x, sh); }   // dilation by w
  const out = { c, x: px0, y: py0, a: o.a == null ? 1 : o.a }; cache.set(key, out); return out;
}
// the soft shadow a shape casts on what lies under it (renderDoc paints it source-atop before the shape)
export function shapeContact(sh, scale) {
  const ct = sh.style && sh.style.contact; if (!ct || !(ct.a > 0)) return null;
  const key = 'ct|' + scale + '|' + sh.type + JSON.stringify(sh.type === 'ellipse' ? [sh.cx, sh.cy, sh.rx, sh.ry, sh.rot] : [sh.pts, sh.merge]) + JSON.stringify([ct, sh.style.shade]);
  const hit = cache.get(key); if (hit) return hit;
  const b = shapeBBox(sh), R = shapeRadius(sh), sb = (ct.soft == null ? 0.15 : ct.soft) * R, dy = (ct.dy == null ? 0.12 : ct.dy) * R, pad = 2 + Math.ceil(sb * scale * 2.2);
  const px0 = Math.floor(b.x0 * scale) - pad, py0 = Math.floor((b.y0 + dy) * scale) - pad, w = Math.ceil((b.x1 - b.x0) * scale) + 2 * pad, h = Math.ceil((b.y1 - b.y0) * scale) + 2 * pad;
  if (w * h > 4096 * 4096) return null;
  const c = mk(w, h), x = c.getContext('2d'); x.setTransform(scale, 0, 0, scale, -px0, -py0 + dy * scale); x.fillStyle = rgba(sh.style.shade || '#0a5a40', 1); fillSil(x, sh);
  const out = { c: blur(c, sb * scale), x: px0, y: py0, a: ct.a }; cache.set(key, out); return out;
}
// render one shape into its own canvas at `scale` px per unit. Returns { c, x, y } with x,y in device px (integer).
export function shapeRaster(sh, scale, nocache) {
  const key = scale + '|' + sh.type + JSON.stringify(sh.type === 'ellipse' ? [sh.cx, sh.cy, sh.rx, sh.ry, sh.rot] : [sh.pts, sh.taper, sh.caps, sh.merge, sh.form]) + JSON.stringify(sh.style);
  const hit = nocache ? null : cache.get(key); if (hit) { cache.delete(key); cache.set(key, hit); return hit; }
  const b = shapeBBox(sh), fe = sh.style && sh.style.feather, soft = Math.max(0, (sh.style && sh.style.soft) || 0, fe && fe.soft || 0), pad = 2 + Math.ceil(soft * scale * 2.2);
  const px0 = Math.floor(b.x0 * scale) - pad, py0 = Math.floor(b.y0 * scale) - pad;
  const w = Math.max(1, Math.ceil(b.x1 * scale) + pad - px0), h = Math.max(1, Math.ceil(b.y1 * scale) + pad - py0);
  if (w * h > 4096 * 4096) return null;
  const c = mk(w, h), x = c.getContext('2d');
  const doc = () => x.setTransform(scale, 0, 0, scale, -px0, -py0);
  doc(); const st = sh.style || {};
  x.fillStyle = paintOf(x, st, b); fillSil(x, sh);
  const R = shapeRadius(sh), C = shapeCenter(sh);
  for (const bd of st.bands || []) {
    const m = matAbout(C[0], C[1], bd.s == null ? 1 : bd.s, 0, null, null, (bd.dx || 0) * R, (bd.dy || 0) * R);
    const fillBand = (y) => bandFill(y, sh, bd, R, C);
    if (bd.mode === 'out') {
      const t = mk(w, h), y = t.getContext('2d'); y.fillStyle = rgba(bd.c, bd.a == null ? 1 : bd.a); y.fillRect(0, 0, w, h);
      y.globalCompositeOperation = 'destination-out'; y.setTransform(scale, 0, 0, scale, -px0, -py0); y.fillStyle = '#000'; fillBand(y);
      x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.drawImage(t, 0, 0); doc();
    } else {
      x.globalCompositeOperation = 'source-atop'; x.save(); x.fillStyle = rgba(bd.c, bd.a == null ? 1 : bd.a); fillBand(x); x.restore();
    }
  }
  storybook(x, sh, st, b, R, C, scale, w, h, px0, py0, doc);
  x.globalCompositeOperation = 'source-atop';
  for (const g of st.gloss || []) {
    x.fillStyle = rgba(g.c, g.a == null ? 1 : g.a); x.beginPath();
    x.ellipse(C[0] + g.x * R, C[1] + g.y * R, Math.max(0.1, g.rx * R), Math.max(0.1, g.ry * R), (g.rot || 0) * Math.PI / 180, 0, Math.PI * 2); x.fill();
  }
  if (fe && fe.soft > 0) {   // one-sided feather: keep the shape where a blurred copy, shifted toward the crisp side, covers it
    const t = mk(w, h), y = t.getContext('2d'); y.setTransform(scale, 0, 0, scale, -px0, -py0); y.fillStyle = '#000';
    bandFill(y, sh, { dx: fe.dx || 0, dy: fe.dy || 0, s: 1 }, R, C);
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'destination-in'; x.drawImage(blur(t, fe.soft * scale), 0, 0); doc();
  }
  const fd = st.fade; if (fd && (fd.top > 0 || fd.bottom > 0)) applyFade(x, fd, b.y0, b.y1);
  const tp = st.tips; if (tp && (tp.s > 0 || tp.e > 0)) {   // faded tips: opacity ramps in and out along the stroke's direction (a brush lifting off)
    const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, a = tp.angle != null ? tp.angle * Math.PI / 180 : sh.pts && sh.pts.length > 1 ? Math.atan2(sh.pts[sh.pts.length - 1][1] - sh.pts[0][1], sh.pts[sh.pts.length - 1][0] - sh.pts[0][0]) : Math.PI / 2, ux = Math.cos(a), uy = Math.sin(a);
    const hx = Math.abs(ux) * (b.x1 - b.x0) / 2 + Math.abs(uy) * (b.y1 - b.y0) / 2, g = x.createLinearGradient(cx - ux * hx, cy - uy * hx, cx + ux * hx, cy + uy * hx);
    const s0 = Math.min(0.5, tp.s || 0), e0 = Math.min(0.5, tp.e || 0);
    g.addColorStop(0, s0 > 0 ? 'rgba(0,0,0,0)' : '#000'); if (s0 > 0) g.addColorStop(s0, '#000'); if (e0 > 0) g.addColorStop(1 - e0, '#000'); g.addColorStop(1, e0 > 0 ? 'rgba(0,0,0,0)' : '#000');
    x.globalCompositeOperation = 'destination-in'; x.fillStyle = g; x.fillRect(b.x0 - 50, b.y0 - 50, b.x1 - b.x0 + 100, b.y1 - b.y0 + 100);
  }
  x.globalCompositeOperation = 'source-over';
  const out = { c: st.soft > 0 ? blur(c, st.soft * scale) : c, x: px0, y: py0 }; if (nocache) return out; cache.set(key, out);
  if (cache.size > 900) cache.delete(cache.keys().next().value);
  return out;
}
// soft edge: canvas blur filter where the browser has one, else a down/up-sample blur (same look, a little coarser)
let filterOK = null;
function blur(c, r) {
  const w = c.width, h = c.height, o = mk(w, h), x = o.getContext('2d');
  if (filterOK == null) { const t = mk(1, 1).getContext('2d'); filterOK = 'filter' in t && (t.filter = 'blur(2px)', t.filter === 'blur(2px)'); }
  if (filterOK) { x.filter = `blur(${r / 2}px)`; x.drawImage(c, 0, 0); x.filter = 'none'; return o; }
  const f = Math.max(1, r / 2.5), sw = Math.max(1, Math.round(w / f)), sh = Math.max(1, Math.round(h / f)), t = mk(sw, sh), y = t.getContext('2d');
  y.imageSmoothingQuality = 'high'; y.drawImage(c, 0, 0, sw, sh); x.imageSmoothingQuality = 'high'; x.drawImage(t, 0, 0, w, h); return o;
}
function applyFade(x, fd, y0, y1) {          // in the context's current transform (doc units)
  const g = x.createLinearGradient(0, y0, 0, y1), t = Math.min(0.999, fd.top || 0), bt = Math.min(0.999, fd.bottom || 0);
  g.addColorStop(0, `rgba(0,0,0,${t > 0 ? 0 : 1})`); if (t > 0) g.addColorStop(t, 'rgba(0,0,0,1)');
  if (bt > 0) g.addColorStop(Math.max(t, 1 - bt), 'rgba(0,0,0,1)'); g.addColorStop(1, `rgba(0,0,0,${bt > 0 ? 0 : 1})`);
  x.globalCompositeOperation = 'destination-in'; x.fillStyle = g; x.fillRect(-1e5, y0 - 1, 2e5, y1 - y0 + 2);
}

/* ---------------- document render ---------------- */
// opts: { scale, ox, oy (device px offset of doc origin), w, h (device px), seed, stage (max stage index shown),
//         only: Set of layer ids to draw (else all visible) }
export function renderDoc(doc, opts, target) {
  const { scale, w, h } = opts, ox = Math.round(opts.ox || 0), oy = Math.round(opts.oy || 0), seed = opts.seed || 0;
  const acc = target || mk(w, h), A = acc.getContext('2d'); A.setTransform(1, 0, 0, 1, 0, 0); A.clearRect(0, 0, w, h);
  let base = null;
  const lc = buf(0, w, h), L2 = lc.getContext('2d');
  for (const L of doc.layers) {
    const visible = opts.only ? opts.only.has(L.id) : L.visible !== false;
    if (!visible || (opts.stage != null && (L.stage || 0) > opts.stage)) { if (!L.clip) base = null; continue; }
    L2.setTransform(1, 0, 0, 1, 0, 0); L2.globalCompositeOperation = 'source-over'; L2.globalAlpha = 1; L2.clearRect(0, 0, w, h);
    const lb = layerBase(L, seed); let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
    for (const s0 of L.shapes) {
      const sh = variant(s0, seed, lb); if (!sh) continue;
      const bb = shapeBBox(sh); if ((bb.x1 * scale + ox) < 0 || (bb.x0 * scale + ox) > w || (bb.y1 * scale + oy) < 0 || (bb.y0 * scale + oy) > h) continue;
      bx0 = Math.min(bx0, bb.x0); by0 = Math.min(by0, bb.y0); bx1 = Math.max(bx1, bb.x1); by1 = Math.max(by1, bb.y1);
      const r = shapeRaster(sh, scale); if (!r) continue;
      const ct = shapeContact(sh, scale);
      if (ct) {          // contact shadow on what is already painted: earlier shapes of this layer, and layers below (normal layers)
        L2.globalCompositeOperation = 'source-atop'; L2.globalAlpha = ct.a; L2.drawImage(ct.c, ct.x + ox, ct.y + oy);
        if (!L.clip && (!L.blend || L.blend === 'source-over')) { A.globalCompositeOperation = 'source-atop'; A.globalAlpha = ct.a; A.drawImage(ct.c, ct.x + ox, ct.y + oy); A.globalAlpha = 1; A.globalCompositeOperation = 'source-over'; }
        L2.globalCompositeOperation = 'source-over';
      }
      L2.globalAlpha = sh.style && sh.style.opacity != null ? sh.style.opacity : 1;
      L2.drawImage(r.c, r.x + ox, r.y + oy);
      const ol = shapeOutline(sh, scale);
      if (ol) { L2.globalCompositeOperation = 'destination-over'; L2.globalAlpha = ol.a; L2.drawImage(ol.c, ol.x + ox, ol.y + oy); L2.globalCompositeOperation = 'source-over'; }
      const gl = shapeGlow(sh, scale);
      if (gl) { L2.globalCompositeOperation = 'destination-over'; L2.globalAlpha = gl.a; L2.drawImage(gl.c, gl.x + ox, gl.y + oy); L2.globalCompositeOperation = 'source-over'; }
    }
    L2.globalAlpha = 1;
    if (L.fade && (L.fade.top > 0 || L.fade.bottom > 0) && by1 > by0) { L2.setTransform(1, 0, 0, scale, 0, oy); applyFade(L2, L.fade, by0, by1); L2.setTransform(1, 0, 0, 1, 0, 0); }
    const normal = !L.blend || L.blend === 'source-over';
    // clipping: with a normal blend the layer is painted 'source-atop', so the clipped edge keeps the base's own
    // anti-aliased alpha (destination-in + source-over would stack alpha on edge pixels and look jagged)
    if (L.clip === 'stack') { if (!normal) { L2.globalCompositeOperation = 'destination-in'; L2.drawImage(acc, 0, 0); } }
    else if (L.clip && base) { L2.globalCompositeOperation = 'destination-in'; L2.drawImage(base, 0, 0); }
    else if (L.clip && !base) { continue; }
    L2.globalCompositeOperation = 'source-over';
    if (!L.clip) {           // keep this layer's own pixels as the base for clipping layers above it
      base = buf(1, w, h); const B = base.getContext('2d'); B.setTransform(1, 0, 0, 1, 0, 0); B.globalCompositeOperation = 'copy'; B.drawImage(lc, 0, 0); B.globalCompositeOperation = 'source-over';
    }
    A.globalAlpha = L.opacity == null ? 1 : L.opacity; A.globalCompositeOperation = L.clip && normal ? 'source-atop' : (L.blend || 'source-over');
    A.drawImage(lc, 0, 0); A.globalAlpha = 1; A.globalCompositeOperation = 'source-over';
  }
  return acc;
}
function buf(i, w, h) { let c = pool[i]; if (!c || c.width !== w || c.height !== h) { c = pool[i] = mk(w, h); } return c; }

// bounds of everything in the doc (units)
export function docBounds(doc, seed, stage) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const L of doc.layers) { if (L.visible === false || (stage != null && (L.stage || 0) > stage)) continue; const lb = layerBase(L, seed);
    for (const s0 of L.shapes) { const s = variant(s0, seed, lb); if (!s) continue; const b = shapeBBox(s); x0 = Math.min(x0, b.x0); y0 = Math.min(y0, b.y0); x1 = Math.max(x1, b.x1); y1 = Math.max(y1, b.y1); } }
  return x1 < x0 ? { x0: 0, y0: 0, x1: doc.w, y1: doc.h } : { x0, y0, x1, y1 };
}

/* ---------------- runtime API for the meadow ---------------- */
// A sprite of one element for one seed. anchor: the doc point that lands on (x,y) when drawn (default bottom centre of the art board).
const spriteCache = new Map();
export function elementSprite(doc, seed, scale, stage) {
  const key = (doc.name || '') + '|' + (doc._rev || 0) + '|' + seed + '|' + scale + '|' + stage;
  if (spriteCache.has(key)) return spriteCache.get(key);
  const b = docBounds(doc, seed, stage), ox = -Math.floor(b.x0 * scale) + 2, oy = -Math.floor(b.y0 * scale) + 2;
  const w = Math.ceil((b.x1 - b.x0) * scale) + 5, h = Math.ceil((b.y1 - b.y0) * scale) + 5;
  const c = renderDoc(doc, { scale, ox, oy, w, h, seed, stage }, mk(w, h));
  const out = { canvas: c, ox, oy, scale }; spriteCache.set(key, out);
  if (spriteCache.size > 200) spriteCache.delete(spriteCache.keys().next().value);
  return out;
}
// draw an element so its art-board anchor (doc.anchor or bottom centre) sits at (x,y), `size` = doc units -> canvas units
export function renderElement(ctx, doc, o) {
  o = o || {}; const size = o.size || 1, dpr = o.dpr || 1, sp = elementSprite(doc, o.seed || 0, size * dpr, o.stage);
  const an = doc.anchor || [doc.w / 2, doc.h];
  ctx.save(); ctx.translate(o.x || 0, o.y || 0); if (o.flip) ctx.scale(-1, 1);
  ctx.drawImage(sp.canvas, -an[0] * size - sp.ox / dpr, -an[1] * size - sp.oy / dpr, sp.canvas.width / dpr, sp.canvas.height / dpr);
  ctx.restore();
}

/* ---------------- build up toward the light ---------------- */
// Painter's logic: a form starts as a big dark shape; each next tier is smaller, brighter, and pushed toward the
// light, so its lit edge stays near the form's lit edge. Returns the tier shapes (tier 1..n), darkest first.
// opts: { tiers, k (size per tier), light:[x,y] (direction the light comes FROM), colors:[...] or lighten step, soft, hug (0..1) }
export function buildUp(sh, opts) {
  const o = Object.assign({ tiers: 3, k: 0.72, light: [-1, -0.25], soft: 0.8, hug: 0.85, step: 0.07, hue: 4 }, opts || {});
  const L = Math.hypot(o.light[0], o.light[1]) || 1, lx = o.light[0] / L, ly = o.light[1] / L, out = [];
  let base = sh.style && sh.style.fill ? (sh.style.fill.c || sh.style.fill.c0) : '#888888';
  for (let t = 1; t <= o.tiers; t++) {
    const k = Math.pow(o.k, t), c = o.colors ? o.colors[Math.min(o.colors.length - 1, t - 1)] : shiftColor(base, o.hue * t, o.step * t);
    const n = clone(sh); n.id = uid(); n.jit = clone(sh.jit || {});
    n.style = { fill: { kind: 'solid', c }, bands: [], gloss: [], fade: { top: 0, bottom: 0 }, opacity: 1, soft: o.soft };
    if (sh.type === 'stroke') {
      n.pts = sh.pts.map((p) => { const w = p[2], w2 = w * k, d = (w - w2) / 2 * o.hug; return [+(p[0] + lx * d).toFixed(1), +(p[1] + ly * d).toFixed(1), +w2.toFixed(1)]; });
      const ta = sh.taper || [0, 0]; n.taper = [Math.min(0.5, ta[0] + 0.1 * t), Math.min(0.6, ta[1] + 0.1 * t)];
    } else if (sh.type === 'ellipse') {
      const d = (Math.min(sh.rx, sh.ry) * (1 - k)) * o.hug; n.rx = sh.rx * k; n.ry = sh.ry * k; n.cx = sh.cx + lx * d; n.cy = sh.cy + ly * d;
    } else {
      const c0 = shapeCenter(sh), r = shapeRadius(sh), d = r * (1 - k) * o.hug;
      transformShape(n, matAbout(c0[0], c0[1], k, 0, null, null, lx * d, ly * d), k);
    }
    out.push(n);
  }
  return out;
}
