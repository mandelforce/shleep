// The far distance, each part on a layer of its own: high clouds, low clouds, mountains. Used only while baking.
// Every cloud and peak is listed from one fixed random row and drawn on a small canvas of its own at whole units, so all
// tiles agree on it.
import { mk, rnd, lerp, smooth, mix, rgba, vg, poly, N1, curl, soften } from '../wilds.js';
import { PAR } from '../plan.js';
import { clamp } from '../util.js';
const TAU = 6.2832;
const EDGE = [-7960, 8800];

// ---- clouds. One cloud is a pile of domes from back to front; every dome has a scalloped edge, a crisp moonlit rim, a
// soft shaded underside and, where there is room, a curl like the ones in the sheep's wool (only the big domes).
function dome(R, x, base, a, b) {
  // circles whose union is one billowing dome
  const L = [[x, base - b * 0.42, Math.min(a, b) * 0.6]],
    n = Math.max(5, Math.round(3.6 + (a / b) * 2.6));
  let t = -0.06 + R() * 0.05;
  for (let i = 0; t < 1.05 && i < 40; i++) {
    const an = Math.PI * (1 + t),
      k = 0.75 + 0.55 * R() * (0.5 + Math.sin(Math.PI * clamp(t))),
      r = Math.min(a, b) * 0.33 * k,
      X = x + Math.cos(an) * (a - r * 0.7),
      Y = base + Math.sin(an) * (b - r);
    L.push([X, Y, r]);
    if (R() < 0.45) L.push([X + Math.cos(an) * r * 0.75 + (R() - 0.5) * r, Y + Math.sin(an) * r * 0.62, r * (0.38 + R() * 0.2)]);
    t += ((0.62 + R() * 0.5) / n) * (k + 0.25);
  }
  for (let i = 0; i < 9; i++) L.push([x + ((i / 8) * 2 - 1) * a * 0.72, base - b * 0.3 * Math.cos(((i / 8) * 2 - 1) * 1.3), b * 0.36]);
  return L;
}
const pathOf = (L, dx = 0, dy = 0, dr = 0) => {
  const p = new Path2D();
  for (const [x, y, r] of L) {
    p.moveTo(x + dx + r + dr, y + dy);
    p.arc(x + dx, y + dy, Math.max(0.1, r + dr), 0, TAU);
  }
  return p;
};
function mass(c, x, base, a, b, pal, R, k) {
  const L = dome(R, x, base, a, b),
    P = pathOf(L),
    top = base - b,
    s = Math.sqrt(b / 100) * k;
  c.save();
  c.clip(P);
  c.fillStyle = pal.rim;
  c.fillRect(x - a * 1.4, top - b * 0.3, a * 2.8, b * 1.6);
  c.fillStyle = vg(c, [
    [top, pal.lit],
    [lerp(top, base, 0.5), pal.body],
    [base + b * 0.1, pal.low],
  ]);
  c.fill(pathOf(L, 2.2 * s, 4.6 * s, -0.6 * s));
  // the inner folds: the same outline moved in twice, each time a little deeper in tone
  c.filter = `blur(${2.4 * s}px)`;
  c.fillStyle = rgba(pal.body, 0.5);
  c.fill(pathOf(L, 8 * s, 19 * s, -3 * s));
  c.filter = `blur(${7 * s}px)`;
  c.fillStyle = rgba(pal.low, 0.62);
  c.fill(pathOf(L, 17 * s, 46 * s, -4 * s));
  {
    const g = c.createRadialGradient(x - a * 0.42, top + b * 0.2, 0, x - a * 0.42, top + b * 0.2, a * 0.95);
    g.addColorStop(0, rgba(pal.rim, 0.5));
    g.addColorStop(0.5, rgba(pal.rim, 0.14));
    g.addColorStop(1, rgba(pal.rim, 0));
    c.filter = 'none';
    c.fillStyle = g;
    c.fillRect(x - a * 1.4, top - 10, a * 2.8, b * 1.2);
    const h = c.createLinearGradient(x + a * 0.15, top, x + a * 1.05, base);
    h.addColorStop(0, rgba(pal.deep, 0));
    h.addColorStop(1, rgba(pal.deep, 0.55));
    c.fillStyle = h;
    c.fillRect(x - a * 1.4, top - b * 0.3, a * 2.8, b * 1.6);
  }
  // small lit bows on the billows
  L.slice(1).forEach(([X, Y, r], i) => {
    if (r < 9 * k || R() < 0.45 || Y > base - b * 0.22) return;
    const an = -2.35 + (R() - 0.5) * 0.7;
    c.strokeStyle = rgba(pal.rim, 0.34);
    c.lineWidth = Math.max(1, r * 0.055);
    c.beginPath();
    c.arc(X + r * 0.2, Y + r * 0.42, r * 0.78, an - 0.65, an + 0.6);
    c.stroke();
  });
  if (b > 118 * k)
    curl(
      c,
      x + (R() - 0.55) * a * 0.7,
      base - b * (0.42 + R() * 0.12),
      Math.min(a, b) * (0.15 + R() * 0.06),
      rgba(pal.rim, 0.42),
      2.1 * s,
      R() < 0.5 ? -1 : 1,
    );
  c.restore();
}
// w, h: its size; tower: how much taller its highest dome is; k: how fine the line work
export function cloud(c, x, base, w, h, seed, pal, k = 1) {
  const R = rnd(seed),
    off = (R() - 0.5) * 0.24,
    M = [];
  M.push(
    [off, 0.2 + R() * 0.05, 1],
    [off - 0.2 - R() * 0.05, 0.15 + R() * 0.04, 0.62 + R() * 0.16],
    [off + 0.2 + R() * 0.05, 0.15 + R() * 0.05, 0.52 + R() * 0.24],
  );
  for (let i = 0; i < 4; i++)
    M.push([
      ((i + 0.5) / 4) * 0.84 - 0.42 + (R() - 0.5) * 0.1,
      0.12 + R() * 0.06,
      (0.24 + R() * 0.2) * (1 - (0.4 * Math.abs(i - 1.5)) / 1.5),
    ]);
  for (const [u, a, b] of M) mass(c, x + u * w, base, a * w, b * h, pal, R, k);
}
// a long thin streak, lit along its upper edge
function streak(c, x, y, w, h, pal, R) {
  const A = [],
    B = [],
    s = R() * 90;
  for (let i = 0; i <= 30; i++) {
    const t = i / 30,
      k = Math.pow(Math.sin(Math.PI * t), 0.7) * h;
    A.push([x + (t - 0.5) * w, y - k * (0.35 + 0.65 * N1(t * 6 + s))]);
    B.unshift([x + (t - 0.5) * w, y + k * 0.32 * (0.5 + N1(t * 5 + s + 40))]);
  }
  c.fillStyle = pal.rim;
  poly(c, [...A, ...B]);
  c.fill();
  c.save();
  c.clip();
  c.fillStyle = vg(c, [
    [y - h, pal.lit],
    [y + h * 0.3, pal.body],
  ]);
  poly(
    c,
    [...A, ...B].map(([X, Y]) => [X + 2, Y + h * 0.16 + 1]),
  );
  c.fill();
  c.restore();
}
const stamp = (c, view, x, y, w, h, draw) => {
  if (x + w < view[0] || x - w > view[1]) return;
  const o = mk(w * 2, h),
    q = o.getContext('2d');
  q.translate(w - x, h - 70 - y);
  draw(q);
  c.drawImage(o, x - w, y + 70 - h);
};
// where each layer has land under it (the open sea stays clear of towers near the lighthouse's side of the view)
const NIGHT = {
  hi: { rim: '#8fbdf2', lit: '#4a86d6', body: '#2a66b8', low: '#1e58a8', deep: '#123f88' },
  lo: { rim: '#c3dcfb', lit: '#5f9ae4', body: '#2f6fc4', low: '#2561b2', deep: '#184b98' },
  front: { rim: '#dbeafe', lit: '#86b6f2', body: '#4f8edf', low: '#4180d2', deep: '#2f69ba' },
};
// the big clouds of the high layer; and the smaller ones that stand well in front of them, solid, on the low layer, so that
// they slide past as you walk. A big cloud at x is in the middle of the view when the camera is at x / PAR.high, and the
// small ones are placed so that they lean against it just then.
const highs = () => {
  const L = [],
    R = rnd(611);
  for (let x = EDGE[0]; x < EDGE[1];) {
    const w = 420 + R() * 430,
      h = 130 + R() * R() * 190,
      y = 470 + R() * 46,
      sd = Math.floor(R() * 1e6),
      g = R();
    L.push([Math.round(x), Math.round(y), w, h, sd]);
    x += w * (0.62 + g * 0.75);
  }
  return L;
};
const fronts = () => {
  const L = [];
  for (const [x, y, w, h, sd] of highs()) {
    if (Math.abs(x) > 1100) continue;
    const R = rnd(sd + 5),
      big = R() < 0.5 ? -1 : 1;
    for (const q of [-1, 1]) {
      const m = q === big,
        ww = w * (m ? 0.7 : 0.56) * (0.9 + R() * 0.2),
        hh = Math.min(200, Math.max(96, h * (m ? 0.86 : 0.6))) * (0.92 + R() * 0.2);
      L.push([
        Math.round((x * PAR.low) / PAR.high + q * w * (m ? 0.33 : 0.42)),
        500 + Math.round(R() * 12) + (m ? 0 : 8),
        ww,
        hh,
        sd + q + 9,
      ]);
    }
  }
  return L.sort((a, b) => a[1] - b[1]);
};
export function paintHigh(c, view) {
  const S = rnd(77);
  for (let x = EDGE[0]; x < EDGE[1]; x += 430 + S() * 520) {
    const w = 200 + S() * 260,
      y = 268 + S() * 130,
      h = 9 + S() * 9,
      sd = Math.floor(S() * 1e6);
    if (x + w > view[0] && x - w < view[1]) {
      c.globalAlpha = 0.7;
      streak(c, x, y, w, h, NIGHT.hi, rnd(sd));
      streak(c, x + w * 0.24, y + h * 1.7, w * 0.6, h * 0.7, NIGHT.hi, rnd(sd + 1));
      c.globalAlpha = 1;
    }
  }
  for (const [x, y, w, h, sd] of highs())
    stamp(c, view, x, y, Math.round(w * 0.78), Math.round(h * 1.5 + 120), (q) => cloud(q, x, y, w, h, sd, NIGHT.hi, 1.1));
  // a closed row of low billows along the horizon: nothing here may be see-through, the moon goes down behind it
  const Q = rnd(1213),
    pal = { rim: '#6fa6e6', lit: '#4482d2', body: '#2f6dbc', low: '#2c6ab8', deep: '#235ca8' };
  for (let x = EDGE[0]; x < EDGE[1]; x += 96 + Q() * 74) {
    const a = 120 + Q() * 70,
      b = 52 + Q() * 44,
      sd = Math.floor(Q() * 1e6),
      y = 560;
    stamp(c, view, Math.round(x), y, Math.round(a * 1.3), 220, (q) => mass(q, Math.round(x), y, a, b, pal, rnd(sd), 1));
  }
  c.save();
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = vg(c, [
    [400, 'rgba(48,112,190,0)'],
    [500, 'rgba(48,112,190,.5)'],
    [552, '#3a7cc6'],
  ]);
  c.fillRect(EDGE[0], 400, EDGE[1] - EDGE[0], 600);
  c.restore();
  c.fillStyle = '#3a7cc6';
  c.fillRect(EDGE[0], 546, EDGE[1] - EDGE[0], 400);
}
export function paintLow(c, view) {
  const front = fronts(),
    near = (x, w) => front.some((f) => Math.abs(f[0] - x) < (f[2] + w) * 0.3);
  const S = rnd(78);
  for (let x = EDGE[0]; x < EDGE[1]; x += 360 + S() * 460) {
    const w = 260 + S() * 320,
      y = 470 + S() * 40,
      sd = Math.floor(S() * 1e6);
    if (x + w > view[0] && x - w < view[1]) streak(c, x, y, w, 8 + S() * 8, NIGHT.lo, rnd(sd));
    else S();
  }
  const R = rnd(907);
  for (let x = EDGE[0]; x < EDGE[1];) {
    const w = 330 + R() * 360,
      h = 70 + R() * R() * 120,
      y = 532 + R() * 34,
      sd = Math.floor(R() * 1e6),
      g = R(),
      H = near(x, w) ? h * 0.42 : h;
    stamp(c, view, Math.round(x), Math.round(y), Math.round(w * 0.78), Math.round(H * 1.5 + 120), (q) =>
      cloud(q, Math.round(x), Math.round(y), w, H, sd, NIGHT.lo, 0.9),
    );
    x += w * (0.7 + g * g * 1.5);
  }
  for (const [x, y, w, h, sd] of front)
    stamp(c, view, x, y, Math.round(w * 0.86), Math.round(h * 1.5 + 140), (q) => {
      q.save();
      q.filter = 'blur(13px)';
      q.fillStyle = 'rgba(14,52,116,.42)';
      q.beginPath();
      q.ellipse(x + 10, y - h * 0.34, w * 0.45, h * 0.55, 0, 0, TAU);
      q.fill();
      q.restore();
      cloud(q, x, y, w, h, sd, NIGHT.front, 1);
    });
  c.fillStyle = vg(c, [
    [488, 'rgba(66,134,208,0)'],
    [552, 'rgba(64,130,204,.8)'],
    [590, '#4688ce'],
    [820, '#4688ce'],
  ]);
  c.fillRect(EDGE[0], 488, EDGE[1] - EDGE[0], 500);
}
// the drifting clouds, in the same manner and brighter
export function driftCloud(c, W, H, seed) {
  cloud(
    c,
    W / 2,
    H * 0.8,
    W * 0.86,
    H * (0.5 + (seed % 3) * 0.08),
    seed,
    { rim: '#e2eefe', lit: '#8bb9f3', body: '#5c98e6', low: '#4a86d6', deep: '#3570c2' },
    1.1,
  );
  // no flat floor: the underside is a row of soft hollows that thins out into the night, lower in the middle than at the ends
  c.globalCompositeOperation = 'destination-out';
  const R = rnd(seed * 31 + 7),
    hem = (d) => {
      const A = [[-60, H + 60]],
        n = 9,
        P = Array.from({ length: n + 1 }, (_, i) => [
          ((i + (i && i < n ? (R() - 0.5) * 0.5 : 0)) / n) * W,
          H * (0.735 + 0.055 * Math.sin((Math.PI * i) / n)) + (R() - 0.5) * 5,
        ]);
      A.push([-60, P[0][1] + d]);
      for (let i = 0; i < n; i++)
        for (let k = 0; k <= 10; k++) {
          const t = k / 10;
          A.push([lerp(P[i][0], P[i + 1][0], t), lerp(P[i][1], P[i + 1][1], t) + d + Math.sin(Math.PI * t) * 7]);
        }
      A.push([W + 60, P[n][1] + d], [W + 60, H + 60]);
      return A;
    };
  const edge = hem(0);
  for (const [b, d, a] of [
    [15, -2, 0.75],
    [7, 3, 0.8],
    [2.5, 9, 1],
  ]) {
    c.filter = `blur(${b}px)`;
    c.fillStyle = `rgba(0,0,0,${a})`;
    poly(
      c,
      edge.map(([x, y], i) => [x, y + (i ? d : 0)]),
    );
    c.fill();
  }
  c.filter = 'none';
  c.globalCompositeOperation = 'source-over';
}

// ---- mountains: a broken ridge from the summit to the foot, moonlit rock on the left of it, cool shade on the right, spurs
// that carry both on, snow with a ragged hem, dark woods round the foot
export function peak(c, x, top, wl, wr, base, pal, seed, snow, soft = 0) {
  const R = rnd(seed),
    H = base - top,
    rough = (A, B, amp, n) => {
      let P = [A, B];
      for (let k = 0; k < n; k++) {
        const Q = [P[0]];
        for (let i = 1; i < P.length; i++) {
          const [a, b] = [P[i - 1], P[i]];
          Q.push([(a[0] + b[0]) / 2 + (R() - 0.5) * amp, (a[1] + b[1]) / 2 + (R() - 0.5) * amp], b);
        }
        P = Q;
        amp *= 0.55;
      }
      return P;
    };
  const cut = (dir, w) => {
    const a = [x + dir * w * 0.3, top + H * (0.36 + R() * 0.1)],
      b = [x + dir * w * (0.52 + R() * 0.1), top + H * (0.5 + R() * 0.12)];
    return [
      ...rough([x, top], a, H * 0.09, 3),
      ...rough(a, b, H * 0.07, 2).slice(1),
      ...rough(b, [x + dir * w, base], H * 0.09, 3).slice(1),
    ];
  };
  const L = cut(-1, wl),
    Q = cut(1, wr),
    m1 = [x + wr * 0.13, top + H * 0.32],
    m2 = [x - wl * 0.02 + wr * 0.12 * R(), top + H * 0.56],
    mid = [
      ...rough([x, top], m1, H * 0.07, 2),
      ...rough(m1, m2, H * 0.08, 2).slice(1),
      ...rough(m2, [x + wr * 0.34, base], H * 0.09, 2).slice(1),
    ],
    all = [...L, ...Q.slice().reverse()];
  c.fillStyle = vg(c, [
    [top, pal.shade],
    [base, pal.shadeLow],
  ]);
  poly(c, all);
  c.fill();
  c.save();
  poly(c, all);
  c.clip();
  c.fillStyle = vg(c, [
    [top, pal.lit],
    [base, pal.litLow],
  ]);
  poly(c, [...L, ...mid.slice().reverse()]);
  c.fill();
  // spurs: dark gullies in the lit face, lit ribs in the shaded one
  for (let i = 0; i < 6; i++) {
    const t = 0.14 + i * 0.12 + R() * 0.06,
      g = i % 2 ? 1 : -1,
      p = mid[Math.min(mid.length - 1, Math.floor(t * mid.length))],
      l = H * (0.3 + R() * 0.26) * (1 - soft * 0.45),
      wdt = (g < 0 ? wl : wr) * (0.1 + R() * 0.1) * (1 - soft * 0.62),
      e = [p[0] + g * wdt * (2 + R() * 1.6), p[1] + l];
    c.fillStyle = g < 0 ? rgba(pal.shade, 0.55) : rgba(pal.lit, 0.42);
    poly(c, [...rough(p, e, H * 0.05, 2), ...rough([e[0] - g * wdt * 0.8, e[1] + H * 0.05], [p[0] + g * 2, p[1] + H * 0.13], H * 0.05, 2)]);
    c.fill();
  }
  if (snow) {
    const hem = (d) => {
        const S = [],
          n = 19;
        for (let i = 0; i <= n; i++) {
          const u = ((i + (R() - 0.5) * 0.7) / n) * 2 - 1;
          S.push([
            x + u * (u < 0 ? wl : wr) * 0.5,
            top + H * (0.1 + snow * 0.13 + Math.abs(u) * 0.06 + (i % 2 ? 0.02 + 0.17 * R() * R() : -0.03 * R())) + d,
          ]);
        }
        return S;
      },
      h = hem(0);
    c.fillStyle = pal.snowShade;
    poly(c, [[x + wr, top - 40], [x - wl, top - 40], ...h]);
    c.fill();
    c.save();
    poly(c, [[x + wr, top - 40], [x - wl, top - 40], ...h]);
    c.clip();
    c.fillStyle = pal.snow;
    poly(c, [...L, ...mid.slice().reverse()]);
    c.fill();
    c.restore();
  }
  c.restore();
  c.strokeStyle = rgba(pal.edge, 0.8);
  c.lineWidth = 1.5;
  c.beginPath();
  L.forEach(([a, b], i) => (b < base - H * 0.3 ? (i ? c.lineTo(a, b) : c.moveTo(a, b)) : 0));
  c.stroke();
}
export const FAR = {
    lit: '#6a9fe0',
    litLow: '#5f9bd8',
    shade: '#3a6fb8',
    shadeLow: '#4a86c8',
    snow: '#b4d0f5',
    snowShade: '#7aa5de',
    edge: '#c0d9f8',
  },
  NEAR = {
    lit: '#4d88cc',
    litLow: '#3f7fbe',
    shade: '#1f4f94',
    shadeLow: '#2f6aa8',
    snow: '#c9ddf9',
    snowShade: '#6c98d6',
    edge: '#a9cdf6',
  };
export function paintMountains(c, view) {
  const p = PAR.mounts,
    X0 = -2350 * p,
    rise = (x) => smooth(X0 - 100, X0 + 620, x);
  // toward the right the land climbs: higher and higher, up to the great mountain behind the clearing, which keeps some room
  const tall = (x, near) => 1 + 0.85 * smooth(-600, 1800, x) * (near ? 1 - 0.75 * Math.exp(-Math.pow((x - 5880 * p) / 330, 2)) : 1);
  const M = [],
    rock = (x, top, wl, wr, ...o) => {
      if (x + wr * 1.2 < view[0] || x - wl * 1.2 > view[1]) return;
      const s = clamp((640 - top) / 330, 0.3, 1);
      soften(c, (q) => peak(q, x, top, wl, wr, ...o), { blur: 3.2 * s, melt: 0.72, size: 24 * s, ink: 0.1 });
    };
  for (const [sd, st, h0, h1, near] of [
    [83, 210, 92, 92, 0],
    [149, 360, 70, 126, 1],
  ]) {
    const R = rnd(sd);
    let last = 0;
    for (let x = X0 - 60; x < EDGE[1];) {
      let big = R();
      if (last > 0.6) big *= 0.45;
      last = big;
      const h = (h0 + big * h1) * rise(x) * tall(x, near),
        s = Math.floor(R() * 1e6),
        wl = h * (1.25 + R() * 0.5) + 40,
        wr = h * (1.35 + R() * 0.6) + 40;
      M.push([Math.round(x), h, wl, wr, near, s, big]);
      x += st * (0.6 + R() * 0.8);
    }
  }
  M.sort((a, b) => a[4] - b[4] || a[1] - b[1] || a[0] - b[0]);
  const haze = (y0, y1, col, a) => {
    c.save();
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = vg(c, [
      [y0, rgba(col, 0)],
      [y1, rgba(col, a)],
    ]);
    c.fillRect(EDGE[0], y0, EDGE[1] - EDGE[0], 500);
    c.restore();
  };
  const foot = (y, col, sd, amp) => {
    const A = [[X0 - 900, 900]];
    for (let x = X0 - 900; x <= EDGE[1]; x += 6)
      A.push([
        x,
        y +
          120 * (1 - rise(x)) -
          amp * N1(x * 0.006 + sd) -
          7 * Math.abs(((((x * 0.09 + N1(x * 0.02 + sd) * 4) % 1) + 1) % 1) - 0.5) * (0.4 + N1(x * 0.05)),
      ]);
    A.push([EDGE[1], 900]);
    c.fillStyle = col;
    poly(c, A);
    c.fill();
  };
  for (const m of M) if (!m[4] && m[1] > 8) rock(m[0], 562 - m[1], m[2], m[3], 640, FAR, m[5], m[1] > 105 ? 0.7 : m[1] > 78 ? 0.3 : 0);
  // the one great mountain, rising behind the clearing's pines
  {
    const x = 5880 * p,
      t = 228;
    rock(x + 172, t + 118, 190, 300, 640, FAR, 77, 0.5);
    rock(x - 205, t + 150, 260, 190, 640, FAR, 78, 0.4);
    rock(x, t, 330, 370, 640, FAR, 79, 0.8, 1);
  }
  haze(470, 600, '#6fb0e4', 0.72);
  for (const m of M) if (m[4] && m[1] > 8) rock(m[0], 572 - m[1], m[2], m[3], 640, NEAR, m[5], 0, 0.55); // the closer ones are bare rock
  haze(510, 610, '#5fa6d8', 0.62);
  foot(562, '#4f97c6', 4, 22);
  foot(577, '#5aa5cc', 9, 20);
  haze(570, 640, '#8accdf', 0.7);
}
