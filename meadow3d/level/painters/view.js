// What the keeper sees from the lamp room (baking only): the level's own ground lines set up as a real relief and looked at from the
// tower's top. x = along the level, d = how far behind the walking path (minus: in front of it), h = height. Each fold of the level
// is a ridge here: the slope below the tower, the fence hill, the pond's hollow, the oak hill, the village dip, the last knoll before
// the wood, and behind them the three ranges mid, hillsa, hillsb. Nearer ground hides what lies behind it, as it does outside.
import { mk, rnd, lerp, mix, vg, hg, poly, N1, N2, curve, yAt } from '../wilds.js';
import { CREST, FOLD, POND, PATHS, FENCE, pondEdge, midLine, PAR } from '../plan.js';
import { windmill } from '../props.js';
import { PANO, EYE } from '../homeplan.js';
import { clamp, smooth } from '../util.js';
const TAU = 6.2832;
const table = (f, a, b, s) => {
  const T = new Float32Array(Math.ceil((b - a) / s) + 2);
  for (let i = 0; i < T.length; i++) T[i] = f(a + i * s);
  return (x) => {
    const u = clamp((x - a) / s, 0, T.length - 1.001),
      i = u | 0;
    return T[i] + (T[i + 1] - T[i]) * (u - i);
  };
};
const X0 = -9000,
  X9 = 18000,
  bell = (u) => Math.exp(-u * u),
  G = 4,
  SEA = -999,
  CLIFF = 215,
  TOP = 400;
export const E = 580,
  F = 883,
  EAST = 2360; // the eye's height; picture units per radian; where east is
const crestT = table(
    (
      (S) => (x) =>
        yAt(S, x)
    )(curve(CREST, 8)),
    X0,
    X9,
    10,
  ),
  foldT = table(
    (
      (S) => (x) =>
        yAt(S, x)
    )(curve(FOLD, 8)),
    X0,
    X9,
    10,
  );
const down = table((x) => clamp((640 - crestT(x)) / 320) * (1 - smooth(-3340, -3000, x)), X0, X9, 10); // 1 on the tower's hill, 0 in the valley
const main = table((x) => (640 - crestT(x)) * G * smooth(-3500, -3000, x), X0, X9, 10),
  near = table((x) => (858 - foldT(x)) * G * smooth(-3500, -3100, x) * (1 - smooth(3000, 3600, x)), X0, X9, 10);
const midR = table((x) => (600 - midLine(x * PAR.mid)) * G * 1.5 + 60, X0, X9, 10),
  among = table((x) => (578 - (566 - 50 * N1(x * 0.0017 + 40) + 34 * N1(x * 0.0046 + 9))) * 4.6 + 90, X0, X9, 10),
  back = table((x) => (566 - (552 - 62 * N1(x * 0.0013 + 5) + 34 * N1(x * 0.0042 + 1))) * 5 + 170, X0, X9, 10);
// headland after headland to the north, each a little farther out
const CO = curve(
    [
      [-9000, 900],
      [-1500, 150],
      [0, -40],
      [430, 330],
      [850, 225],
      [1450, 640],
      [2150, 100],
      [3000, 560],
      [4300, -300],
      [6000, 300],
      [9000, -1950],
      [11500, -1500],
      [18000, -5200],
    ],
    14,
  ),
  coast = table(
    (d) =>
      -4330 +
      yAt(CO, d) +
      34 * Math.sin(d * 0.0135) * (1 + Math.max(0, d) / 3000) +
      26 * (N1(d * 0.012) - 0.5) * (1 + Math.max(0, d) / 2500),
    -9000,
    18000,
    10,
  );
const headland = table(
  (d) =>
    d < 0
      ? TOP * (1 - 0.55 * smooth(0, 2200, -d))
      : lerp(TOP, 150, smooth(100, 1700, d)) + 50 * Math.sin(d * 0.0024) * smooth(900, 2200, d),
  -9000,
  18000,
  10,
);
const PD = -640,
  PH = -90,
  pondAt = (x, d) => Math.hypot((x - POND.x) / 470, (d - PD) / 400);
export function height(x, d) {
  const s = x - coast(d);
  const cw = 130 + 34 * Math.sin(d * 0.021) + 60 * N1(d * 0.009);
  if (s < -cw) return SEA;
  let h =
    down(x) * headland(d) +
    main(x) * bell((d - 250) / 760) +
    near(x) * 0.6 * bell((d + 1100) / 650) +
    midR(x) * bell((d - 1900) / 720) +
    among(x) * bell((d - 3800) / 900) +
    back(x) * bell((d - 6000) / 1300) +
    smooth(6800, 12500, d) * 390 +
    (N2(x * 0.0011 + 3, d * 0.0011 + 60) - 0.5) * 170 * smooth(900, 2200, Math.abs(d + 200));
  const q = x < 600 && x > -2200 ? pondAt(x, d) : 9;
  if (q < 2.2) h = lerp(PH, h, smooth(1.02, 2.2, q));
  return s < 0 ? h - CLIFF * (1 - Math.pow((s + cw) / cw, 2.1)) : h;
}
// the level runs to the east; seen from the tower it swings a little to the south, so that every place shows beside the next
const swing = (r) => 0.35 - 0.92 * smooth(900, 14000, r),
  part = (a) => 1 - smooth(0.2, 2.3, a);
const ground = (a, r) => {
  const p = a - swing(r) * part(a);
  return [EYE + r * Math.cos(p), r * Math.sin(p)];
};
export const spot = (x, d, up = 0) => {
  const r = Math.hypot(x - EYE, d),
    p = Math.atan2(d, x - EYE);
  let a = p;
  for (let i = 0; i < 24; i++) a = p + swing(r) * part(a);
  return { X: EAST - F * a, Y: PANO.hor + (F * (E - height(x, d) - up)) / r, k: F / r, r };
};
// the walking path, in x and d
const WAYP = curve(
  [
    [-4040, -10],
    [-3990, 60],
    [-3930, -40],
    [-3860, 50],
    [-3770, -30],
    [-3660, 40],
    [-3540, -20],
    ...PATHS[0]
      .filter((p) => p[0] >= -3400)
      .slice(0, 26)
      .map(([x, y]) => [x, (772 - y) * 5.5]),
  ],
  6,
);
const wayD = table((x) => yAt(WAYP, x), -4040, 4400, 8),
  wayK = table((x) => 1 / Math.sqrt(1 + ((wayD(x + 8) - wayD(x - 8)) / 16) ** 2), -4040, 4400, 8);
const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
export const inWood = (x, d) =>
  x > 3560 + 260 * (N1(d * 0.002 + 7) - 0.5) + (d > 0 ? 0.25 * d : 0.42 * d * -1 * smooth(0, 3000, -d) + 0.1 * -d) &&
  x < 9000 &&
  d > -4300 &&
  d < 2500 + 300 * N1(x * 0.001) &&
  Math.hypot(x - 5850, (d - 300) * 1.2) > 900;
// ---- the land itself: every column of the picture walks outward over the ground and keeps what is not hidden
let R0 = null;
const S = 3,
  YA = 400,
  YB = 860;
function relief() {
  if (R0) return R0;
  const W = PANO.w * S,
    H = (YB - YA) * S,
    img = new ImageData(W, H),
    D = img.data,
    far = new Float32Array(W * H),
    K = Math.ceil(Math.log(17000 / 40) / Math.log(1.02)) + 2,
    vis = new Float32Array(PANO.w * K).fill(YB),
    rims = [],
    feet = [];
  const C = {
    lit: hex('#4fcaa8'),
    mid: hex('#23907f'),
    low: hex('#0d5762'),
    litF: hex('#8ccdd2'),
    midF: hex('#5ba3b6'),
    lowF: hex('#3b7f9e'),
    path: hex('#cfe0dc'),
    chalk: hex('#eef3ff'),
    chalk2: hex('#8fa4d6'),
    water: hex('#2d6fae'),
    sky: hex('#a9dcf2'),
    bell: hex('#7a78e6'),
    hedge: hex('#0f5b64'),
  };
  const px = (i, x, d, r, h, a) => {
    // colour of one spot of ground
    const s = x - coast(d);
    let c0, c1, c2;
    if (s < 4) {
      const cw = 130 + 34 * Math.sin(d * 0.021) + 60 * N1(d * 0.009),
        t = clamp((s + cw) / cw) ** 2.1,
        g = 7,
        w = (coast(d + g) - coast(d - g)) / (2 * g),
        lean = d + 30 * (1 - t),
        b = 1 - Math.abs(2 * N1(lean * 0.021) - 1),
        v = clamp(0.66 - 0.22 * Math.tanh(w * 1.2) - 0.5 * smooth(0.55, 1, b) + 0.16 * (N1(lean * 0.12) - 0.5) + 0.18 * t),
        z = smooth(1800, 12000, r) * 0.5,
        f = smooth(0.05, 0.012, t);
      for (let n = 0; n < 3; n++) D[i + n] = lerp(lerp(lerp([92, 116, 184][n], C.chalk[n], v), [240, 250, 255][n], f), C.sky[n], z);
      D[i + 3] = 255 * smooth(0, 0.006, t);
      return;
    }
    const e = 14 + r * 0.006,
      hx = (height(x + e, d) - height(x - e, d)) / (2 * e),
      hd = (height(x, d + e) - height(x, d - e)) / (2 * e),
      l = hx * 0.75 - hd * 0.62,
      z = smooth(900, 9000, r),
      t = clamp(
        0.6 + 0.38 * Math.tanh(l * 2.6) + (N2(x * 0.004, d * 0.004) - 0.5) * 0.16 + (N2(x * 0.02, d * 0.013 + 9) - 0.5) * 0.1 * (1 - z),
      ),
      q = t < 0.5 ? t * 2 : (t - 0.5) * 2;
    for (let n = 0; n < 3; n++) {
      const a0 = lerp(C.low[n], C.lowF[n], z),
        a1 = lerp(C.mid[n], C.midF[n], z),
        a2 = lerp(C.lit[n], C.litF[n], z);
      D[i + n] = t < 0.5 ? lerp(a0, a1, q) : lerp(a1, a2, q);
    }
    const put = (c, a) => {
      for (let n = 0; n < 3; n++) D[i + n] = lerp(D[i + n], c[n], a);
    };
    // fields and hedges on the ranges behind, as in the level
    if (d > 1150 && x > -3500 + 300 * N1(d * 0.002)) {
      const f = smooth(1150, 1500, d),
        u = (x + 900 * (N1(d * 0.0006 + 2) - 0.5) + d * 0.22 * (N1(Math.floor(d / 1700) + 0.5) > 0.5 ? 1 : -1)) / 560,
        v = d / 850 + 0.5 * N1(x * 0.0006),
        iu = Math.floor(u),
        iv = Math.floor(v),
        q = N1(iu * 17.3 + iv * 5.7 + 0.5);
      put(q < 0.35 ? C.low : q < 0.7 ? C.lit : [168, 226, 170], 0.17 * f);
      if (q > 0.55) {
        const w = ((u - iu) * 11) % 1;
        if (w < 0.3) put(C.lit, 0.14 * f * (1 - z));
      }
    }
    if (x > 2700 && x < 8600 && d > -3300 && d < 2700) {
      const b =
        smooth(2750, 3300, x - (d < 0 ? -0.35 * d : 0.2 * d) + 260 * (N1(d * 0.006) - 0.5)) * smooth(0.25, 0.6, N2(x * 0.02, d * 0.02));
      put(C.bell, 0.85 * b);
    }
    const q2 = x < 600 && x > -2200 ? pondAt(x, d) : 9;
    if (q2 < 1.16) {
      const ed = pondEdge(Math.atan2(PD - d, x - POND.x));
      if (q2 < ed)
        put(
          q2 > ed - 0.07
            ? [16, 58, 104]
            : C.water.map((v, n) =>
                lerp(v, [150, 208, 242][n], 0.6 * smooth(0.7, 0.78, N2(x * 0.0045, d * 0.085)) + 0.4 * smooth(-420, 420, d - PD)),
              ),
          0.95,
        );
      else if (q2 < ed + 0.09) put([196, 206, 190], 0.6);
    }
    if (x > -4040 && x < 4300) {
      const w = Math.min(r * 0.03, 24 + 8 * N1(x * 0.004) + r * 0.0035) * (0.94 + 0.12 * N1(x * 0.05)),
        m = Math.abs(d - wayD(x)) * wayK(x);
      if (m < w * 1.3)
        (put(
          C.path.map((v) => v * (0.86 + 0.16 * N2(x * 0.06, d * 0.06))),
          0.92 * smooth(w * 1.06, w * 0.86, m),
        ),
          put([8, 66, 76], 0.3 * smooth(w * 1.3, w * 1.1, m) * smooth(w * 0.9, w * 1.05, m)));
    }
    const m = smooth(3500, 13000, r) * 0.42;
    put(C.sky, m);
    D[i + 3] = 255;
  };
  for (let c = 0; c < W; c++) {
    const a = (EAST - (PANO.x + c / S)) / F;
    let top = H,
      pr = 40,
      pg = ground(a, 40),
      ph = height(...pg),
      kb = 0,
      gone = false,
      wet = false,
      pY = YB * 2;
    for (let stp = 3, r = 40; r < 17000 && top > 0; r += stp) {
      const g = ground(a, r),
        cs = g[0] - coast(g[1]);
      stp = Math.max(3, r * 0.0032) * (cs > -420 && cs < 60 ? 0.2 : 1);
      const h = height(...g),
        sea = h <= SEA,
        Y = (PANO.hor + (F * (E - h)) / r - YA) * S,
        kk = Math.floor(Math.log(r / 40) / Math.log(1.02));
      if (c % S === 0) while (kb <= kk) vis[(c / S) * K + kb++] = YA + top / S;
      if (sea) {
        gone = wet = true;
        pg = g;
        ph = h;
        pr = r;
        pY = Y;
        continue;
      }
      if (wet) {
        wet = false;
        if (Y < top) {
          top = Math.max(0, Math.ceil(Y));
          feet.push([c, top, r]);
        }
        pg = g;
        ph = h;
        pr = r;
        pY = Y;
        gone = false;
        continue;
      }
      if (Y < top) {
        const y1 = Math.max(0, Math.ceil(Y));
        if (y1 < top) {
          const jump = gone || pY > top + 0.5;
          if (jump && top < H - 1) rims.push([c, top, pr, r]);
          for (let y = y1; y < top; y++) {
            const t = jump || pY <= Y ? 1 : clamp((pY - y) / (pY - Y)),
              R = lerp(pr, r, t),
              i = y * W + c;
            far[i] = R;
            px(i * 4, lerp(pg[0], g[0], t), lerp(pg[1], g[1], t), R, lerp(ph, h, t), a);
          }
          top = y1;
        }
        gone = false;
      } else gone = true;
      pg = g;
      ph = h;
      pr = r;
      pY = Y;
    }
    if (c % S === 0) while (kb < K) vis[(c / S) * K + kb++] = YA + top / S;
    rims.push([c, top, far[top * W + c] || 0, 17000]);
  }
  // light along every brow, a breath of mist in the hollow behind it
  for (let c = 0; c < W; c++) {
    let y = 1;
    for (; y < H; y++) {
      const i = y * W + c,
        r = far[i],
        q = far[i - W];
      if (!r || !q || !(q > r * 1.05 && q - r > 70)) continue;
      const n = clamp((q - r) / 900),
        z = smooth(1500, 9000, q);
      for (let k = 1; k < 50 && y - k > 0; k++) {
        const j = (y - k) * W + c;
        if (far[j] < r) break;
        const a = (0.1 + 0.42 * z) * n * (1 - k / 50) ** 2;
        for (let m = 0; m < 3; m++) D[j * 4 + m] = lerp(D[j * 4 + m], C.sky[m], a);
      }
    }
  }
  const o = mk(W, H);
  o.getContext('2d').putImageData(img, 0, 0);
  return (R0 = { o, vis, K, rims, feet, W, H });
}
// draws something that stands at distance r: what nearer hills hide of it stays hidden
export function behind(c, r, x0, x1, draw) {
  const { vis, K } = relief(),
    k = clamp(Math.floor(Math.log(r / 40) / Math.log(1.02)) - 1, 0, K - 1),
    P = [];
  for (let x = x0; x <= x1; x += 2) {
    const i = clamp(Math.round(x - PANO.x), 0, PANO.w - 1);
    P.push([x, vis[i * K + k] + 0.5]);
  }
  c.save();
  c.beginPath();
  c.moveTo(x0, -400);
  P.forEach((p) => c.lineTo(...p));
  c.lineTo(x1, -400);
  c.closePath();
  c.clip();
  draw();
  c.restore();
}
export function paintLand(c, ART, { soft, sheepy, cool }) {
  const L = relief(),
    R = rnd(8812),
    items = [],
    add = (x, d, w, draw) => {
      const p = spot(x, d);
      if (p.X < PANO.x - 60 || p.X > PANO.x + PANO.w + 60) return;
      items.push([p.r, p.X - w * p.k - 4, p.X + w * p.k + 4, () => draw(p)]);
    };
  {
    const g = vg(c, [
      [PANO.hor - 22, 'rgba(150,206,232,0)'],
      [PANO.hor - 2, '#93c9df'],
      [PANO.hor + 60, '#7fbccf'],
    ]);
    c.fillStyle = g;
    c.save();
    c.filter = 'blur(6px)';
    c.fillRect(960, PANO.hor - 22, 2300, 92);
    c.restore();
  }
  // shallow water and surf along the foot of the cliffs
  for (const [w, a, o] of [
    [26, 0.05, 9],
    [15, 0.09, 5],
    [7, 0.16, 2.5],
    [2.6, 0.7, 0.6],
  ]) {
    c.lineCap = 'round';
    const M = new Map();
    for (const [x, y, r] of L.feet) {
      const q = M.get(x) || [];
      q.push([y, r]);
      M.set(x, q);
    }
    for (let x = 1; x < L.W; x++)
      for (const [y, r] of M.get(x) || []) {
        const n = (M.get(x - 1) || []).find((p) => Math.abs(p[0] - y) < 14);
        if (!n) continue;
        const k = clamp(1500 / r, 0.15, 1.5),
          u = w < 3 ? 0.6 + 0.9 * N1(x * 0.05) : 1;
        c.strokeStyle = `rgba(206,238,252,${a})`;
        c.lineWidth = w * k * u;
        c.beginPath();
        c.moveTo(PANO.x + (x - 1) / S, YA + n[0] / S + o * k);
        c.lineTo(PANO.x + x / S, YA + y / S + o * k);
        c.stroke();
      }
  }
  c.drawImage(L.o, PANO.x, YA, PANO.w, YB - YA);
  // the brows as fine bright lines
  {
    const M = new Map();
    for (const [x, y, r, q] of L.rims) {
      const o = M.get(x) || [];
      o.push([y, r, q]);
      M.set(x, o);
    }
    c.lineCap = 'round';
    for (let x = 1; x < L.W; x++) {
      const a = M.get(x - 1),
        b = M.get(x);
      if (!a || !b) continue;
      for (const [y, r, q] of b) {
        const n = a.find((p) => Math.abs(p[0] - y) < 8);
        if (!n || r < 60 || q - r < 60) continue;
        c.strokeStyle = `rgba(190,244,226,${0.7 * clamp((q - r) / 700, 0.25, 1) * (1 - 0.45 * smooth(3000, 12000, r))})`;
        c.lineWidth = lerp(1.9, 0.9, smooth(900, 7000, r));
        c.beginPath();
        c.moveTo(PANO.x + (x - 1) / S, YA + n[0] / S);
        c.lineTo(PANO.x + x / S, YA + y / S);
        c.stroke();
      }
    }
  }
  const air = (r) => smooth(1500, 11000, r) * 0.75,
    tint = (col, r) => mix(col, '#7fbfd2', air(r)),
    shade = (X, Y, w, h, a = 0.4) => {
      c.fillStyle = `rgba(4,44,62,${a})`;
      c.beginPath();
      c.ellipse(X, Y, w, h, 0, 0, TAU);
      c.fill();
    };
  const bush = (x, d, s) => {
    const q = R(),
      sd = (R() * 1e6) | 0;
    add(x, d, s * 2, ({ X, Y, k, r }) => {
      const Q = rnd(sd),
        w = s * k;
      if (w < 0.7) return;
      shade(X + w * 0.4, Y + w * 0.1, w * 1.5, w * 0.3, 0.3);
      const B = [
        [-0.7, 0.45, 0.55],
        [0.7, 0.42, 0.55],
        [0, 0.7, 0.75],
      ];
      c.fillStyle = tint('#15706c', r);
      for (const [a, b, z] of B) {
        c.beginPath();
        c.arc(X + a * w, Y - b * w, z * w, 0, TAU);
        c.fill();
      }
      const n = Math.min(240, (6 + w * 3 + w * w * 0.3) | 0);
      for (let i = 0; i < n; i++) {
        const [a, b, z] = B[i % 3],
          A = Q() * TAU,
          e = Math.sqrt(Q()) * 0.92,
          u = Math.cos(A) * e,
          v = Math.sin(A) * e,
          l = -u * 0.4 - v * 0.6 + Q() * 0.4;
        c.fillStyle = tint(l > 0.45 ? '#7fe0b8' : l > 0.1 ? '#36a88f' : '#1a7a70', r);
        c.beginPath();
        c.ellipse(X + (a + u * z) * w, Y - (b - v * z) * w, Math.min(2.8, w * 0.15 + 0.4), Math.min(1.7, w * 0.1 + 0.3), Q() * 3, 0, TAU);
        c.fill();
      }
      if (q > 0.7 && w > 5)
        for (let i = 0; i < 9; i++) {
          c.fillStyle = '#f4fbff';
          c.beginPath();
          c.arc(X + (Q() - 0.5) * w * 2, Y - Q() * w * 1.2, w * 0.07, 0, TAU);
          c.fill();
        }
    });
  };
  const tree = (n, x, d, h, flip) =>
    add(x, d, h * 0.75, ({ X, Y, k, r }) => {
      const m = ART[n],
        H = h * k,
        w = (H * m.width) / m.height;
      shade(X + H * 0.05, Y - H * 0.025, w * 0.36, H * 0.045, 0.42);
      c.save();
      c.translate(X, Y - H * 0.955);
      if (flip) c.scale(-1, 1);
      c.drawImage(m, -w / 2, 0, w, H);
      c.restore();
      const a = air(r) * 0.55;
      if (a > 0.05) {
        const o = mk(Math.ceil(w * 2), Math.ceil(H * 2)),
          g = o.getContext('2d');
        g.drawImage(m, 0, 0, o.width, o.height);
        g.globalCompositeOperation = 'source-in';
        g.fillStyle = '#7fbfd2';
        g.fillRect(0, 0, 4000, 4000);
        c.save();
        c.globalAlpha = a;
        c.translate(X, Y - H * 0.955);
        if (flip) c.scale(-1, 1);
        c.drawImage(o, -w / 2, 0, w, H);
        c.restore();
      }
    });
  const conifer = (x, d, h) =>
    add(x, d, h * 0.4, ({ X, Y, k, r }) => {
      const s = h * k;
      for (let i = 0; i < 5; i++) {
        const y = Y - s * (0.04 + i * 0.17),
          w = s * (0.27 - i * 0.048);
        c.fillStyle = tint(['#0d4c5c', '#11575f', '#166468', '#1c7170', '#278278'][i], r);
        c.beginPath();
        c.moveTo(X - w, y);
        c.quadraticCurveTo(X, y + s * 0.03, X + w, y);
        c.quadraticCurveTo(X + w * 0.2, y - s * 0.14, X, y - s * 0.32);
        c.quadraticCurveTo(X - w * 0.2, y - s * 0.14, X - w, y);
        c.fill();
      }
    });
  const ball = (x, d, s, poplar) => {
    const sd = (R() * 1e6) | 0;
    add(x, d, s * 1.6, ({ X, Y, k, r }) => {
      const Q = rnd(sd),
        w = s * k;
      shade(X + w * 0.5, Y, w * 1.1, w * 0.17, 0.3);
      c.fillStyle = tint('#123f5a', r);
      c.fillRect(X - w * 0.08, Y - w * 0.9, w * 0.16, w * 0.9);
      const B = poplar
        ? [
            [0, 0.9, 0.42],
            [0, 1.6, 0.46],
            [0, 2.3, 0.36],
            [0, 2.9, 0.22],
          ]
        : [
            [-0.6, 0.95, 0.5],
            [0.62, 0.93, 0.5],
            [-0.3, 1.45, 0.52],
            [0.34, 1.4, 0.5],
            [0, 1.7, 0.46],
          ];
      c.fillStyle = tint('#0f5a68', r);
      for (const [a, b, z] of B) {
        c.beginPath();
        c.arc(X + a * w, Y - b * w, z * w, 0, TAU);
        c.fill();
      }
      for (let i = 0; i < Math.min(260, 10 + w * 4 + w * w * 0.25); i++) {
        const [a, b, z] = B[i % B.length],
          A = Q() * TAU,
          e = Math.sqrt(Q()) * 0.95,
          u = Math.cos(A) * e,
          v = Math.sin(A) * e,
          l = -u * 0.45 - v * 0.55 + Q() * 0.4;
        c.fillStyle = tint(l > 0.4 ? '#74d8b4' : l > 0.05 ? '#2b9886' : '#146a6a', r);
        c.beginPath();
        c.ellipse(X + (a + u * z) * w, Y - (b - v * z) * w, Math.min(2.6, w * 0.13 + 0.3), Math.min(1.7, w * 0.09 + 0.3), Q() * 3, 0, TAU);
        c.fill();
      }
    });
  };
  // bushes where the level has them, hedges and small trees over the ranges behind
  for (const [x, n] of [
    [-3190, 3],
    [-2990, 2],
    [-1970, 3],
    [-1180, 2],
    [-200, 3],
    [1455, 3],
    [1790, 2],
    [2010, 2],
    [2350, 2],
    [2850, 3],
  ])
    for (let i = 0; i < n + 1; i++) bush(x + (i - n / 2) * 62, 420 + R() * 260, 34 + R() * 30);
  for (let i = 0; i < 46; i++) {
    const x = -3350 + R() * 6700,
      d = R() < 0.35 ? -900 - R() * 2600 : 900 + R() * 500,
      n = 1 + ((R() * 4) | 0);
    for (let j = 0; j < n; j++) bush(x + (R() - 0.5) * 190, d + (R() - 0.5) * 110, 26 + R() * 30);
  }
  for (let i = 0; i < 34; i++) {
    const x = -3500 + i * 560 + R() * 160,
      b = 1300 + (i % 3) * 90,
      sk = (R() - 0.5) * 0.7;
    for (let d = b; d < 6800; d += 46 + d * 0.012)
      if (N1(d * 0.0016 + i * 7.1) > 0.3) bush(x + (d - b) * sk + 60 * N1(d * 0.004 + i), d, 15 + R() * 9);
  }
  for (const [d, n] of [
    [2050, 60],
    [3750, 70],
    [5900, 80],
  ])
    for (let i = 0; i < n; i++) {
      const x = -3600 + R() * 13000,
        q = N1(x * 0.0021 + d);
      if (q < 0.42) continue;
      ball(x, d + (R() - 0.5) * 420, d < 3000 ? 44 + R() * 26 : 60 + R() * 34, R() < 0.24);
    }
  for (const [x, d] of [
    [-1770, 1400],
    [-1700, 1410],
    [-1640, 1435],
    [-1960, 1400],
  ])
    bush(x, d, 34);
  // reeds and lily pads
  for (let i = 0; i < 70; i++) {
    const a = R() * TAU,
      q = 0.94 + R() * 0.16,
      x = POND.x + Math.cos(a) * 470 * q,
      d = PD + Math.sin(a) * 400 * q;
    if (N1(a * 3 + 5) < 0.45) continue;
    const h = 40 + R() * 50,
      l = (R() - 0.5) * 20;
    add(x, d, 30, ({ X, Y, k }) => {
      c.strokeStyle = h > 66 ? '#69c79a' : '#1b6f66';
      c.lineWidth = 1.1;
      c.beginPath();
      c.moveTo(X, Y);
      c.quadraticCurveTo(X, Y - h * k * 0.6, X + l * k, Y - h * k);
      c.stroke();
    });
  }
  for (let i = 0; i < 16; i++) {
    const a = R() * TAU,
      q = 0.35 + R() * 0.45,
      f = R() < 0.4;
    add(POND.x + Math.cos(a) * 470 * q, PD + Math.sin(a) * 400 * q, 30, ({ X, Y, k }) => {
      c.fillStyle = '#2f9c80';
      c.beginPath();
      c.ellipse(X, Y, 24 * k, 8 * k, 0, 0, TAU);
      c.fill();
      if (f) {
        c.fillStyle = '#fbeef6';
        c.beginPath();
        c.arc(X, Y - 5 * k, 8 * k, 0, TAU);
        c.fill();
      }
    });
  }
  // the meadow's own trees: the pair behind the pond, the owl's tree, the great oak, its neighbour, the three before the wood
  tree('tree-left', -1490, 620, 260);
  tree('tree-right', -1310, 700, 430);
  tree('tree-left', 90, 330, 400);
  tree('tree-big', 830, 420, 780);
  tree('tree-right', 1340, 330, 470);
  tree('tree-left', 2240, 480, 300);
  tree('tree-big', 2630, 520, 440);
  tree('tree-right', 2900, 430, 330);
  tree('tree-right', -700, -1900, 380, 1);
  tree('tree-left', -2300, -1500, 300);
  tree('tree-left', 1500, -2300, 420, 1);
  tree('tree-right', 150, -2650, 400);
  tree('tree-left', 340, -2560, 280, 1);
  tree('tree-left', -1500, -2450, 330);
  tree('tree-big', 2300, -3500, 470);
  for (let d = -1500; d > -5200; d -= 48) {
    if (N1(d * 0.004) > 0.24) bush(-250 + (d + 1500) * 0.35 + 70 * N1(d * 0.003), d, 17 + R() * 10);
    if (N1(d * 0.004 + 9) > 0.3) bush(1750 + (d + 1500) * -0.1 + 60 * N1(d * 0.003 + 4), d - 300, 17 + R() * 10);
  }
  // the windmill on its hill behind the fence
  {
    const [x, d] = PANO.millAt,
      p = spot(x, d),
      h = PANO.mill[2];
    items.push([
      p.r,
      p.X - h,
      p.X + h,
      () => {
        shade(p.X + h * 0.25, p.Y, h * 0.5, h * 0.05, 0.4);
        cool(() => windmill(c, { x: PANO.mill[0], y: PANO.mill[1], h }));
        soft(c, p.X, p.Y - h * 0.5, h * 0.5, h * 0.5, '#ffc45e', 0.28);
      },
    ]);
  }
  // the fence over its hill, with the gate on the path
  {
    const P = [],
      gx = (d) => -2330 - (d + 60) * 0.18,
      dg = wayD(-2330);
    for (let d = -2000; d <= 1000; d += 100) {
      const q = d - dg;
      if (Math.abs(q) < 70) continue;
      P.push([gx(d), d]);
    }
    const A = [gx(dg - 85), dg - 85, 1],
      B = [gx(dg + 85), dg + 85, 1];
    P.push(A, B);
    P.sort((a, b) => a[1] - b[1]);
    const hh = 82;
    P.forEach((q, i) => {
      const n = P[i + 1],
        p = spot(q[0], q[1]);
      if (n && !(q[2] && n[2])) {
        const s = spot(n[0], n[1]);
        items.push([
          Math.max(p.r, s.r) + 1,
          Math.min(p.X, s.X) - 3,
          Math.max(p.X, s.X) + 3,
          () => {
            for (const f of [0.34, 0.62, 0.88])
              for (const [col, w, o] of [
                ['#53699f', 7, 0],
                ['#b4c4e8', 2.6, -2.4],
              ]) {
                c.strokeStyle = col;
                c.lineWidth = Math.max(0.8, w * p.k);
                c.beginPath();
                c.moveTo(p.X, p.Y - hh * f * p.k + o * p.k);
                c.lineTo(s.X, s.Y - hh * f * s.k + o * s.k);
                c.stroke();
              }
          },
        ]);
      }
      items.push([
        p.r,
        p.X - 40,
        p.X + 40,
        () => {
          const w = (q[2] ? 9 : 6.5) * p.k,
            h = hh * (q[2] ? 1.35 : 1.08) * p.k;
          shade(p.X + h * 0.3, p.Y + 1, h * 0.4, h * 0.06, 0.35);
          c.fillStyle = hg(c, p.X - w, p.X + w, [
            [0, '#dfe8fa'],
            [0.45, '#8ea2d2'],
            [1, '#46598f'],
          ]);
          c.fillRect(p.X - w, p.Y - h, w * 2, h + 1);
          if (q[2]) {
            soft(c, p.X, p.Y - h - 6, 34, 30, '#ffc45e', 0.75);
            c.fillStyle = '#ffe08a';
            c.fillRect(p.X - w * 0.7, p.Y - h - 9, w * 1.4, 8);
            c.fillStyle = '#26316a';
            c.fillRect(p.X - w, p.Y - h - 11, w * 2, 2.6);
          }
        },
      ]);
    });
    const p = spot(...A),
      e = spot(A[0] - 150, A[1] + 40);
    items.push([
      p.r - 1,
      e.X - 5,
      p.X + 5,
      () => {
        for (const f of [0.3, 0.6, 0.9]) {
          c.strokeStyle = '#a9b9e0';
          c.lineWidth = 6 * p.k;
          c.beginPath();
          c.moveTo(p.X, p.Y - hh * f * p.k);
          c.lineTo(e.X, e.Y - hh * f * e.k);
          c.stroke();
        }
      },
    ]);
  }
  // the wood: trunks at its edge, crown upon crown, higher and lower
  for (let x = 3300; x < 8700; x += 205)
    for (let d = -4400; d < 2900; d += 205) {
      const u = x + (R() - 0.5) * 170,
        v = d + (R() - 0.5) * 170,
        a = R(),
        sd = (R() * 1e6) | 0;
      if (!inWood(u, v)) continue;
      const edge = !inWood(u - 330, v),
        H = 740 + 380 * N2(u * 0.0011, v * 0.0016 + 20) + a * 110;
      if (!edge && !inWood(u - 1500, v) && a < 0.0) continue;
      add(u, v, 380, ({ X, Y, k, r }) => {
        const Q = rnd(sd),
          w = 270 * k;
        if (!inWood(u - 620, v)) {
          const g = c.createLinearGradient(0, Y - H * k * 0.75, 0, Y);
          g.addColorStop(0, '#125268');
          g.addColorStop(0.6, '#2b7c90');
          g.addColorStop(1, 'rgba(92,150,190,0)');
          c.fillStyle = g;
          c.fillRect(X - w * 0.7, Y - H * k * 0.75, w * 1.4, H * k * 0.75);
          for (let i = 0; i < 3; i++) {
            const x1 = X + (Q() - 0.5) * w * 1.5,
              t = (9 + Q() * 12) * k,
              y1 = Y + (Q() - 0.6) * 5;
            c.fillStyle = Q() < 0.1 ? '#94aed0' : mix('#3a5289', '#2b7c90', Q() * 0.6);
            c.fillRect(x1 - t, Y - H * k * 0.7, t * 2, H * k * 0.7 + y1 - Y);
          }
        }
        if (edge || a > 0.7) {
          const t = (a > 0.82 ? 17 : 24) * k;
          c.fillStyle = tint(a > 0.9 ? '#c3d2ea' : '#40558c', r * 0.8);
          poly(c, [
            [X - t, Y + 1],
            [X - t * 0.6, Y - H * k * 0.75],
            [X + t * 0.6, Y - H * k * 0.75],
            [X + t, Y + 1],
          ]);
          c.fill();
        }
        const B = [
            [-0.75, 0.62, 0.7],
            [0.75, 0.6, 0.7],
            [0, 0.55, 0.85],
            [-0.4, 0.95, 0.72],
            [0.45, 0.93, 0.7],
            [0, 1.2, 0.66],
          ],
          y0 = Y - H * k + w * (edge ? 1.7 + a * 0.5 : 1.55);
        for (const [p, q, z] of B) {
          const X1 = X + p * w,
            Y1 = y0 - q * w,
            z1 = z * w;
          const f = r * 0.5,
            z2 = z1 * 0.17;
          // a crown of leaf tufts: dark ones round the edge first, then lighter and lighter toward the moon
          c.fillStyle = tint('#125f64', f);
          c.beginPath();
          c.arc(X1, Y1, z1 * 0.9, 0, TAU);
          c.fill();
          for (let i = 0; i < 118; i++) {
            const o = i / 118,
              A = Q() * TAU,
              e = i < 30 ? 0.86 + Q() * 0.16 : Math.sqrt(Q()) * lerp(1, 0.62, o),
              U = Math.cos(A) * e - o * 0.2,
              V = Math.sin(A) * e - o * 0.3,
              l = clamp(0.4 - U * 0.34 - V * 0.5 + (Q() - 0.5) * 0.3),
              t = l < 0.5 ? mix('#0d4a56', '#1b7c74', l * 2) : mix('#1b7c74', '#63cfaa', l * 2 - 1);
            c.fillStyle = tint(t, f);
            c.beginPath();
            c.ellipse(X1 + U * z1, Y1 + V * z1, z2 * (0.75 + Q() * 0.6), z2 * (0.5 + Q() * 0.35), A + 1.2, 0, TAU);
            c.fill();
          }
        }
      });
    }
  for (let i = 0; i < 150; i++) {
    const d = -3600 + R() * 5600,
      x = 3180 + (d < 0 ? -0.42 * d * smooth(0, 3000, -d) - 0.1 * d : 0.25 * d) + R() * 240;
    if (Math.abs(d - wayD(3500)) < 110) continue;
    bush(x, d, 40 + R() * 50);
  }
  for (let i = 0; i < 330; i++) {
    const x = 4200 + R() * 5200,
      d = 2700 + R() * 2400;
    conifer(x, d, 330 + R() * 260);
  }
  // the flock, glowing plants, flowers
  for (const [x, d, s] of [
    [-2150, 260, 62],
    [-1500, -1500, 62],
    [-1430, -1580, 56],
    [900, -2300, 64],
    [1020, -2380, 60],
    [-1500, 180, 60],
    [-600, 330, 64],
    [250, 60, 64],
    [500, -330, 64],
    [1700, 150, 64],
    [2100, -500, 64],
    [-3050, 1750, 60],
    [-2960, 1800, 60],
    [-2300, 1980, 60],
    [-600, 2000, 64],
    [-1200, 1500, 60],
  ])
    add(x, d, s, ({ X, Y, k }) => {
      const q = clamp(s * k * 1.05, 5, 17);
      shade(X + q * 0.2, Y, q * 0.8, q * 0.16, 0.4);
      sheepy(c, X, Y - q * 0.42, q);
    });
  for (let i = 0; i < 60; i++) {
    const x = -3500 + R() * 7000,
      d = -1500 + R() * 2300,
      h = 60 + R() * 40;
    if (pondAt(x, d) < 1.2) continue;
    add(x, d, 40, ({ X, Y, k, r }) => {
      c.strokeStyle = '#1c7a5c';
      c.lineWidth = Math.max(0.6, 2.4 * k);
      c.beginPath();
      c.moveTo(X, Y);
      c.lineTo(X, Y - h * k);
      c.stroke();
      soft(c, X, Y - h * k, 7 + 26 * k, 7 + 26 * k, '#ffd86a', 0.75);
      c.fillStyle = '#fff2ae';
      c.beginPath();
      c.arc(X, Y - h * k, 0.9 + 6 * k, 0, TAU);
      c.fill();
    });
  }
  for (const [x, d] of [
    [-3860, 50],
    [-3660, 40],
    [-3380, -150],
  ])
    add(x, d + 60, 60, ({ X, Y, k }) => {
      const h = 70 * k;
      c.fillStyle = '#5a4a5e';
      c.fillRect(X - 3 * k, Y - h, 6 * k, h);
      soft(c, X, Y - h, 60 * k, 60 * k, '#ffc45e', 0.7);
      c.fillStyle = '#ffe08a';
      c.fillRect(X - 7 * k, Y - h - 9 * k, 14 * k, 18 * k);
    });
  // grass and flowers on the ground near by
  for (let i = 0; i < 9000; i++) {
    const X = PANO.x + R() * PANO.w,
      a = (EAST - X) / F,
      r = 260 + R() * R() * 3600,
      t = R(),
      q = R(),
      [x, d] = ground(a, r);
    if (x < coast(d) + 12) continue;
    const h = height(x, d),
      Y = PANO.hor + (F * (E - h)) / r,
      k = F / r,
      v = L.vis[clamp(Math.round(X - PANO.x), 0, PANO.w - 1) * L.K + clamp(Math.floor(Math.log(r / 40) / Math.log(1.02)) - 1, 0, L.K - 1)];
    if (Y > v + 1 || Y > 862 || pondAt(x, d) < 1.1 || Math.abs(d - wayD(x)) < 50) continue;
    if (t < 0.24 && N2(x * 0.004, d * 0.004 + 40) > 0.5 && r < 2600) {
      c.fillStyle = q < 0.6 ? '#f3f8ff' : q < 0.82 ? '#b9c6ff' : '#f3c3de';
      c.beginPath();
      c.arc(X, Y, clamp(4.2 * k, 0.6, 3), 0, TAU);
      c.fill();
      continue;
    }
    const H = Math.min(15, 15 * k);
    c.strokeStyle = t < 0.62 ? 'rgba(140,232,190,.42)' : 'rgba(10,84,84,.5)';
    c.lineWidth = clamp(2.2 * k, 0.6, 2);
    c.beginPath();
    c.moveTo(X, Y);
    c.quadraticCurveTo(X, Y - H * 0.6, X + (q - 0.5) * H, Y - H);
    c.stroke();
  }
  items.sort((a, b) => b[0] - a[0]);
  for (const [r, a, b, f] of items) behind(c, r, a, b, f);
}
