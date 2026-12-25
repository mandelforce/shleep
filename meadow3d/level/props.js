// Things with a face of their own: bushes, the lighthouse, the windmill, the chalk stacks and the abandoned fishing boat.
// Everything here stands on something: each painter ends with grass, rock or water over the foot of what it drew.
import { warm } from './night.js';
import { mk, rnd, lerp, clamp, smooth, mix, rgba, vg, hg, poly, curve, N1 } from './wilds.js';
const T = 6.2832,
  blob = (c, x, y, rx, ry = rx, a = 0) => {
    c.beginPath();
    c.ellipse(x, y, rx, ry, a, 0, 7);
    c.fill();
  };
const leaf = (c, x, y, s, a) => {
  const p = Math.cos(a) * s,
    q = Math.sin(a) * s;
  c.beginPath();
  c.moveTo(x - p, y - q);
  c.quadraticCurveTo(x + q * 0.6, y - p * 0.6, x + p, y + q);
  c.quadraticCurveTo(x - q * 0.6, y + p * 0.6, x - p, y - q);
  c.fill();
};
// blades of grass across somebody's foot
export function footGrass(c, x, y, w, h, n, R, cols = ['#9fd83c', '#5cb23a', '#2f8a44']) {
  for (let i = 0; i < n; i++) {
    const u = x + (R() - 0.5) * w,
      l = h * (0.5 + R() * 0.8),
      b = (R() - 0.5) * l * 0.9,
      k = Math.max(0.5, h * 0.075);
    c.fillStyle = cols[Math.floor(R() * cols.length)];
    c.beginPath();
    c.moveTo(u - k, y + h * 0.12);
    c.quadraticCurveTo(u - k * 0.4, y - l * 0.6, u + b, y - l);
    c.quadraticCurveTo(u + k * 0.8, y - l * 0.5, u + k, y + h * 0.12);
    c.fill();
  }
}

// a mass of leaves over round crowns D = [x, y, radius], lit from the upper left; blue(colour) tints it with distance
const RAMP = [
  [0, '#d6f25c'],
  [0.22, '#9ed63e'],
  [0.45, '#4fae3e'],
  [0.72, '#1f7f48'],
  [1, '#0c5046'],
];
export function leafMass(c, D, l, blue, R, foot = 1e9, r = 1) {
  const L = [],
    ramp = RAMP.map(([t, h]) => [t, blue(h)]),
    col = (t) => {
      let k = 1;
      while (k < 4 && ramp[k][0] < t) k++;
      const [a, p] = ramp[k - 1],
        [b, q] = ramp[k];
      return mix(p, q, clamp((t - a) / (b - a)));
    };
  for (const d of D)
    for (let i = 0, cnt = Math.min(1500, Math.round((2.3 * d[2] * d[2]) / (l * l))); i < cnt; i++) {
      const a = i * 2.39996 + R() * 0.5,
        q = Math.sqrt((i + R()) / cnt) * 1.05,
        u = Math.cos(a) * q,
        v = Math.sin(a) * q,
        X = d[0] + u * d[2],
        Y = d[1] + v * d[2],
        e = R(),
        g = R();
      if (Y > foot + r * 0.04) continue;
      let deep = 0;
      for (const o of D)
        if (o !== d) {
          const k = 1 - Math.hypot(X - o[0], Y - o[1]) / o[2];
          if (k > deep && o[1] - o[2] < d[1] - d[2]) deep = k;
        }
      L.push([
        X,
        Y,
        clamp(0.5 + u * 0.3 + v * 0.42 + deep * 0.5 + clamp((Y - foot + r * 0.55) / r) * 0.5 + (e - 0.5) * 0.3),
        l * (0.7 + g * 0.6),
        1.2 + u * 0.9 + (e - 0.5) * 1.8,
      ]);
    }
  L.sort((a, b) => b[2] - a[2]);
  for (const [X, Y, t, s, a] of L) {
    c.fillStyle = col(t);
    leaf(c, X, Y, s, a);
  }
}

// A bush: two to five round crowns grown into one body that reaches the ground, covered in leaves lit from the upper left.
// kind: 0 plain, 1 hawthorn (white), 2 wild rose (pink), 3 hydrangea (blue heads), 4 gorse (yellow)
const BLOOM = [
  null,
  ['#ffffff', '#dfeaf6', '#f4d774'],
  ['#ffd3e4', '#f28fb8', '#ffe08a'],
  ['#b9ccff', '#6d86ea', '#dfe8ff'],
  ['#fff07a', '#f2c02c', '#c98a1e'],
];
export function bushy(c, x, y, r, tone, sd, kind) {
  const R = rnd(sd * 13 + 7),
    px = c.getTransform().a,
    D = [],
    n = 3 + Math.floor(R() * 3),
    K = kind ?? [0, 1, 0, 2, 3, 0, 1][Math.floor(R() * 7)],
    blue = (h) => mix(h, '#17707e', tone);
  D.push([x + (R() - 0.5) * r * 0.3, y - r * 0.62, r * (0.78 + R() * 0.14)]);
  for (let i = 1; i < n; i++) {
    const s = i % 2 ? 1 : -1,
      q = r * (0.42 + R() * 0.26),
      d = r * (0.55 + 0.32 * Math.floor((i - 1) / 2) + R() * 0.2);
    D.push([x + s * d, y - q * (0.5 + R() * 0.3), q]);
  }
  const x0 = Math.min(...D.map((d) => d[0] - d[2])),
    x1 = Math.max(...D.map((d) => d[0] + d[2])),
    w = x1 - x0,
    m = (x0 + x1) / 2;
  c.save();
  c.filter = `blur(${r * 0.1 * px}px)`;
  c.fillStyle = 'rgba(2,52,50,.5)';
  blob(c, m + r * 0.22, y + r * 0.02, w * 0.56, r * 0.2);
  c.restore();
  // body: crowns plus the skirt that joins them to the ground; nothing below the foot line
  const body = () => {
    c.beginPath();
    for (const [a, b, q] of D) {
      c.moveTo(a + q, b);
      c.arc(a, b, q, 0, 7);
    }
    c.rect(x0 + w * 0.07, y - r * 0.42, w * 0.86, r * 0.46);
  };
  c.save();
  c.beginPath();
  c.moveTo(x0 - 40, y - 4 * r);
  c.lineTo(x1 + 40, y - 4 * r);
  c.lineTo(x1 + 40, y - r * 0.02);
  for (let i = 0; i <= 24; i++) {
    const t = i / 24,
      e = Math.sin(t * Math.PI);
    c.lineTo(x1 - t * w, y + r * (0.09 * e - 0.02) + (i % 2 ? r * 0.02 : 0));
  }
  c.lineTo(x0 - 40, y);
  c.closePath();
  c.clip();
  c.fillStyle = vg(c, [
    [y - r * 1.4, blue('#1f7a45')],
    [y - r * 0.4, blue('#115a46')],
    [y + r * 0.1, blue('#0a4540')],
  ]);
  body();
  c.fill();
  leafMass(c, D, clamp(r * 0.085, 1.5, 6.5), blue, R, y, r);
  if (K) {
    const [hi, lo, eye] = BLOOM[K],
      big = K === 3;
    for (let i = 0; i < (big ? 9 + r * 0.12 : 26 + r * 0.6); i++) {
      const d = D[i % n],
        a = i * 2.39996 + R(),
        q = Math.sqrt(R()) * 0.9,
        X = d[0] + Math.cos(a) * q * d[2],
        Y = d[1] + Math.sin(a) * q * d[2] * 0.92,
        s = r * (big ? 0.12 : K === 4 ? 0.036 : 0.05) * (0.75 + R() * 0.5),
        e = R();
      if (Y > y - r * 0.16) continue;
      const sh = clamp((Y - y + r) / r) * 0.45;
      if (big) {
        c.fillStyle = mix(lo, '#28409c', 0.35);
        blob(c, X + s * 0.12, Y + s * 0.16, s, s * 0.86);
        for (let k = 0; k < 22; k++) {
          const b = R() * T,
            z = Math.sqrt(R()) * 0.88,
            dx = Math.cos(b) * z,
            dy = Math.sin(b) * z;
          c.fillStyle = mix(hi, lo, clamp(0.35 + dx * 0.3 + dy * 0.6 + sh));
          blob(c, X + dx * s, Y + dy * s * 0.86, s * 0.23, s * 0.19);
        }
      } else if (s * px < 1.6) {
        c.fillStyle = mix(hi, lo, sh);
        blob(c, X, Y, s * 1.1);
      } else {
        for (let k = 0; k < 5; k++) {
          const b = (k / 5) * T + e * 3;
          c.fillStyle = mix(hi, lo, clamp(0.2 + Math.sin(b) * 0.4 + sh));
          blob(c, X + Math.cos(b) * s * 0.62, Y + Math.sin(b) * s * 0.52, s * 0.52, s * 0.44);
        }
        c.fillStyle = eye;
        blob(c, X, Y, s * 0.26);
      }
    }
  }
  c.restore();
  footGrass(
    c,
    m,
    y + r * 0.05,
    w * 0.96,
    Math.max(3.5, r * 0.26),
    Math.round(14 + w * 0.36),
    R,
    ['#8ccc3a', '#4fa83c', '#2a8446'].map(blue),
  );
}

// masonry on a round tower: courses of stones that narrow toward the edges. half(t) = half width, t 0 foot .. 1 top
function stones(c, x, y, h, half, rows, n, R, dark, light, a) {
  for (let j = 0; j < rows; j++) {
    const t0 = j / rows,
      t1 = (j + 0.93) / rows,
      off = j % 2 ? 0.5 : 0;
    for (let i = -1; i < n; i++) {
      const A = ((i + off) / n) * Math.PI,
        B = ((i + off + 0.94) / n) * Math.PI;
      if (B < 0 || A > Math.PI) continue;
      const u0 = -Math.cos(clamp(A, 0, Math.PI)),
        u1 = -Math.cos(clamp(B, 0, Math.PI)),
        q = R();
      c.fillStyle = q < 0.5 ? rgba(dark, a * (0.3 + R())) : rgba(light, a * (0.2 + R() * 0.8));
      const c0 = (u) => (1 - u * u) * half(t0) * 0.13;
      poly(c, [
        [x + u0 * half(t0), y - h * t0 + c0(u0)],
        [x + u1 * half(t0), y - h * t0 + c0(u1)],
        [x + u1 * half(t1), y - h * t1 + c0(u1)],
        [x + u0 * half(t1), y - h * t1 + c0(u0)],
      ]);
      c.fill();
    }
  }
}
const litWindow = (...a) => warm(() => paintWindow(...a)),
  paintWindow = (c, x, y, w, h, frame = '#24345f') => {
    c.fillStyle = frame;
    c.beginPath();
    c.roundRect(x - w * 0.5 - w * 0.22, y - h - w * 0.2, w * 1.44, h + w * 0.42, [w * 0.7, w * 0.7, w * 0.1, w * 0.1]);
    c.fill();
    const g = c.createRadialGradient(x, y - h * 0.4, 0, x, y - h * 0.4, h * 0.9);
    g.addColorStop(0, '#fff3ae');
    g.addColorStop(1, '#f3a93c');
    c.fillStyle = g;
    c.beginPath();
    c.roundRect(x - w / 2, y - h, w, h, [w * 0.5, w * 0.5, 0, 0]);
    c.fill();
    c.strokeStyle = frame;
    c.lineWidth = w * 0.13;
    c.beginPath();
    c.moveTo(x, y - h);
    c.lineTo(x, y);
    c.moveTo(x - w / 2, y - h * 0.45);
    c.lineTo(x + w / 2, y - h * 0.45);
    c.stroke();
  };
const door = (c, x, y, w, h, col = '#7c3f36') => {
  c.fillStyle = '#e8e2d2';
  c.beginPath();
  c.roundRect(x - w * 0.66, y - h * 1.1, w * 1.32, h * 1.1, [w * 0.66, w * 0.66, 0, 0]);
  c.fill();
  c.fillStyle = hg(c, x - w / 2, x + w / 2, [
    [0, mix(col, '#ffffff', 0.18)],
    [1, mix(col, '#0c1436', 0.4)],
  ]);
  c.beginPath();
  c.roundRect(x - w / 2, y - h, w, h, [w * 0.5, w * 0.5, 0, 0]);
  c.fill();
  c.strokeStyle = 'rgba(30,14,34,.5)';
  c.lineWidth = w * 0.06;
  for (const u of [-0.17, 0.17]) {
    c.beginPath();
    c.moveTo(x + u * w, y - h * 0.94);
    c.lineTo(x + u * w, y);
    c.stroke();
  }
  c.fillStyle = '#ffd766';
  blob(c, x + w * 0.3, y - h * 0.45, w * 0.08);
};
// roof tiles between two slanted sides: [left top, right top, right eave, left eave]
function tiles(c, P, rows, lit, dark, R) {
  const [a, b, d, e] = P;
  c.fillStyle = dark;
  poly(c, P);
  c.fill();
  c.save();
  poly(c, P);
  c.clip();
  for (let j = rows - 1; j >= 0; j--) {
    const t = (j + 1) / rows,
      L = [lerp(a[0], e[0], t), lerp(a[1], e[1], t)],
      Q = [lerp(b[0], d[0], t), lerp(b[1], d[1], t)],
      w = Q[0] - L[0],
      n = Math.max(3, Math.round(w / (((e[1] - a[1]) / rows) * 1.15))),
      s = w / n;
    for (let i = -1; i <= n; i++) {
      const X = L[0] + (i + (j % 2 ? 0.5 : 0)) * s,
        k = (i + 0.5) / n;
      c.fillStyle = mix(lit, dark, clamp(k * 0.75 + (R() - 0.5) * 0.4));
      c.beginPath();
      c.roundRect(X + s * 0.04, L[1] - s * 1.5, s * 0.92, s * 1.55, [0, 0, s * 0.42, s * 0.42]);
      c.fill();
    }
  }
  c.restore();
}

export const DOOR = { u: -0.1, v: -0.018, w: 0.62, h: 1.08 }; // the tower's door, in tower widths; keeper.js opens it
// The lighthouse on its rock: h = foot to the top of the dome; the lamp burns at y - h * 0.845
export function lighthouse(c, { x, y, h }, mask) {
  const w = h * 0.135,
    half = (t) => w * (0.62 + 0.38 * Math.pow(1 - t, 1.7) + 0.16 * Math.exp(-t * 22)),
    top = 0.735,
    H = h * top,
    prof = (a = 0, b = 1, k = 1) => {
      const L = [],
        Q = [];
      for (let i = 0; i <= 16; i++) {
        const t = lerp(a, b, i / 16);
        L.push([x - half(t) * k, y - H * t]);
        Q.unshift([x + half(t) * k, y - H * t]);
      }
      return [...L, ...Q];
    };
  const rock = curve(
    [
      [x - w * 2.6, y + h * 0.075],
      [x - w * 2.1, y - h * 0.005],
      [x - w * 1.35, y - h * 0.03],
      [x, y - h * 0.036],
      [x + w * 1.4, y - h * 0.028],
      [x + w * 2.3, y + h * 0.02],
      [x + w * 2.9, y + h * 0.085],
    ],
    8,
  );
  if (mask) {
    c.fillStyle = '#fff';
    poly(c, prof());
    c.fill();
    c.fillRect(x - w * 0.7, y - h, w * 1.4, h * 0.3);
    return;
  }
  const R = rnd(907),
    px = c.getTransform().a;
  c.save();
  c.filter = `blur(${h * 0.03 * px}px)`;
  c.fillStyle = 'rgba(4,58,48,.45)';
  blob(c, x + w * 0.4, y + h * 0.075, w * 2.6, h * 0.025);
  c.restore();
  // the keeper's cottage, with a tiled roof, a chimney and a lit porch
  {
    const X = x - w * 1.25 - h * 0.42,
      Y = y + h * 0.035,
      W = h * 0.42,
      B = h * 0.125,
      rt = h * 0.125;
    c.fillStyle = hg(c, X, X + W, [
      [0, '#fbf6ea'],
      [0.55, '#cfd6ea'],
      [1, '#8b9ac6'],
    ]);
    c.fillRect(X, Y - B, W, B);
    c.fillStyle = 'rgba(70,86,140,.35)';
    c.fillRect(X, Y - B, W, h * 0.014);
    c.fillStyle = '#7f8bb0';
    c.fillRect(X, Y - h * 0.016, W, h * 0.016);
    c.fillStyle = '#9c4a44';
    c.fillRect(X + W * 0.72, Y - B - rt * 1.22, h * 0.04, rt * 0.8);
    c.fillStyle = '#c96a55';
    c.fillRect(X + W * 0.72, Y - B - rt * 1.22, h * 0.014, rt * 0.8);
    c.fillStyle = '#3c2440';
    c.fillRect(X + W * 0.72 - h * 0.006, Y - B - rt * 1.25, h * 0.052, h * 0.013);
    tiles(
      c,
      [
        [X + W * 0.1, Y - B - rt],
        [X + W * 0.9, Y - B - rt],
        [X + W + h * 0.03, Y - B + h * 0.006],
        [X - h * 0.03, Y - B + h * 0.006],
      ],
      6,
      '#d9694f',
      '#5e2744',
      R,
    );
    c.strokeStyle = '#f0a383';
    c.lineWidth = h * 0.009;
    c.beginPath();
    c.moveTo(X + W * 0.1, Y - B - rt);
    c.lineTo(X + W * 0.9, Y - B - rt);
    c.stroke();
    litWindow(c, X + W * 0.2, Y - h * 0.04, h * 0.036, h * 0.05);
    litWindow(c, X + W * 0.84, Y - h * 0.04, h * 0.036, h * 0.05);
    door(c, X + W * 0.52, Y, h * 0.05, h * 0.086, '#2f6f8c');
    footGrass(c, X + W / 2, Y + h * 0.012, W * 1.1, h * 0.032, 90, R);
    c.fillStyle = '#f4f1e4';
    for (let i = 0; i < 9; i++) {
      const u = X - h * 0.03 - i * h * 0.034,
        v = Y + h * 0.014 - i * h * 0.004;
      c.beginPath();
      c.moveTo(u, v);
      c.lineTo(u, v - h * 0.05);
      c.lineTo(u + h * 0.006, v - h * 0.058);
      c.lineTo(u + h * 0.012, v - h * 0.05);
      c.lineTo(u + h * 0.012, v);
      c.fill();
    }
    c.strokeStyle = '#d5d9e6';
    c.lineWidth = h * 0.007;
    for (const d of [0.018, 0.038]) {
      c.beginPath();
      c.moveTo(X, Y + h * 0.014 - h * d);
      c.lineTo(X - h * 0.33, Y - h * 0.02 - h * d);
      c.stroke();
    }
    footGrass(c, X - W * 0.4, Y + h * 0.006, W * 0.8, h * 0.03, 60, R);
  }
  // rock it is built on
  c.fillStyle = vg(c, [
    [y - h * 0.04, '#e9edf2'],
    [y + h * 0.02, '#9fb0d2'],
    [y + h * 0.09, '#53679c'],
  ]);
  poly(c, [...rock, [x + w * 2.9, y + h * 0.1], [x - w * 2.6, y + h * 0.1]]);
  c.fill();
  c.save();
  poly(c, [...rock, [x + w * 2.9, y + h * 0.1], [x - w * 2.6, y + h * 0.1]]);
  c.clip();
  for (let i = 0; i < 46; i++) {
    const X = x + (R() - 0.5) * w * 5.4,
      Y = y + (R() - 0.35) * h * 0.1,
      s = w * (0.12 + R() * 0.3);
    c.fillStyle = R() < 0.5 ? 'rgba(255,255,248,.5)' : 'rgba(58,74,128,.4)';
    poly(c, [
      [X - s, Y],
      [X - s * 0.2, Y - s * 0.45],
      [X + s, Y - s * 0.1],
      [X + s * 0.4, Y + s * 0.3],
    ]);
    c.fill();
  }
  c.restore();
  // the tower: whitewashed stone, two red bands
  c.fillStyle = hg(c, x - w, x + w, [
    [0, '#d7deee'],
    [0.16, '#fffdf4'],
    [0.42, '#eef0f4'],
    [0.75, '#a9b6d8'],
    [1, '#6678ae'],
  ]);
  poly(c, prof());
  c.fill();
  c.save();
  poly(c, prof());
  c.clip();
  for (const [a, b] of [
    [0.2, 0.4],
    [0.62, 0.8],
  ]) {
    const cv = w * 0.13,
      l = prof(a, b);
    c.fillStyle = hg(c, x - w, x + w, [
      [0, '#c74a44'],
      [0.18, '#f0705a'],
      [0.45, '#d65349'],
      [0.8, '#8c2f4c'],
      [1, '#5c2146'],
    ]);
    c.beginPath();
    c.moveTo(x - half(a), y - H * a);
    c.quadraticCurveTo(x, y - H * a + cv * 2, x + half(a), y - H * a);
    c.lineTo(x + half(b), y - H * b);
    c.quadraticCurveTo(x, y - H * b + cv * 2, x - half(b), y - H * b);
    c.closePath();
    c.fill();
  }
  stones(c, x, y, H, half, 24, 9, R, '#3c4c8c', '#ffffff', 0.13);
  c.fillStyle = hg(c, x + w * 0.1, x + w, [
    [0, 'rgba(34,40,104,0)'],
    [1, 'rgba(34,40,104,.3)'],
  ]);
  c.fillRect(x, y - H, w * 1.3, H * 1.1);
  c.fillStyle = vg(c, [
    [y - H * 0.16, 'rgba(58,110,90,0)'],
    [y, 'rgba(58,110,90,.45)'],
  ]);
  c.fillRect(x - w * 1.4, y - H * 0.16, w * 3, H * 0.18);
  c.restore();
  for (const [u, t] of [
    [-0.16, 0.5],
    [0.2, 0.9],
    [-0.1, 0.27],
  ])
    litWindow(c, x + u * w, y - H * t, w * 0.24, w * 0.42);
  door(c, x + DOOR.u * w, y + DOOR.v * h, DOOR.w * w, DOOR.h * w);
  for (let i = 0; i < 4; i++) {
    c.fillStyle = i % 2 ? '#cfd7e8' : '#f1f2f2';
    c.fillRect(x - w * (0.52 + i * 0.09), y - h * 0.02 + i * h * 0.011, w * (0.84 + i * 0.18), h * 0.0112);
  }
  // the gallery on its brackets, a railing, the glazed lantern and its dome
  const gy = y - H,
    gw = w * 1.08;
  c.fillStyle = '#33457c';
  for (let i = -3; i <= 3; i++)
    (poly(c, [
      [x + (i / 3) * half(1) * 0.92 - w * 0.05, gy + w * 0.36],
      [x + (i / 3) * gw * 0.9 - w * 0.07, gy],
      [x + (i / 3) * gw * 0.9 + w * 0.07, gy],
      [x + (i / 3) * half(1) * 0.92 + w * 0.05, gy + w * 0.36],
    ]),
      c.fill());
  c.fillStyle = hg(c, x - gw, x + gw, [
    [0, '#5d73ae'],
    [0.25, '#8fa3d2'],
    [1, '#1c2a5a'],
  ]);
  c.beginPath();
  c.roundRect(x - gw, gy - h * 0.014, gw * 2, h * 0.024, h * 0.006);
  c.fill();
  const ly = gy - h * 0.012,
    lh = h * 0.145,
    lw = w * 0.56;
  warm(() => {
    const g = c.createRadialGradient(x, ly - lh * 0.55, 0, x, ly - lh * 0.55, lh * 0.85);
    g.addColorStop(0, '#fffdea');
    g.addColorStop(0.4, '#ffe891');
    g.addColorStop(1, '#eda53c');
    c.fillStyle = g;
    c.fillRect(x - lw, ly - lh, lw * 2, lh);
    c.fillStyle = 'rgba(255,255,255,.75)';
    blob(c, x, ly - lh * 0.55, lw * 0.34, lh * 0.3);
    c.strokeStyle = '#25356a';
    c.lineWidth = h * 0.007;
    for (const u of [-1, -0.52, 0, 0.52, 1]) {
      c.beginPath();
      c.moveTo(x + u * lw, ly - lh);
      c.lineTo(x + u * lw, ly);
      c.stroke();
    }
    for (const v of [0.02, 0.34, 0.68]) {
      c.beginPath();
      c.moveTo(x - lw, ly - lh * v);
      c.lineTo(x + lw, ly - lh * v);
      c.stroke();
    }
  });
  c.fillStyle = hg(c, x - lw * 1.3, x + lw * 1.3, [
    [0, '#d1554c'],
    [0.3, '#ef7a60'],
    [1, '#56204a'],
  ]);
  c.beginPath();
  c.moveTo(x - lw * 1.34, ly - lh);
  c.quadraticCurveTo(x - lw * 0.95, ly - lh - h * 0.062, x, ly - lh - h * 0.076);
  c.quadraticCurveTo(x + lw * 0.95, ly - lh - h * 0.062, x + lw * 1.34, ly - lh);
  c.closePath();
  c.fill();
  c.strokeStyle = 'rgba(60,18,58,.45)';
  c.lineWidth = h * 0.004;
  for (const u of [-0.6, 0, 0.6]) {
    c.beginPath();
    c.moveTo(x, ly - lh - h * 0.075);
    c.quadraticCurveTo(x + u * lw * 1.1, ly - lh - h * 0.055, x + u * lw * 1.34, ly - lh);
    c.stroke();
  }
  c.fillStyle = '#25356a';
  c.fillRect(x - lw * 1.36, ly - lh - h * 0.004, lw * 2.72, h * 0.01);
  blob(c, x, ly - lh - h * 0.084, h * 0.013);
  c.fillRect(x - h * 0.0025, ly - lh - h * 0.125, h * 0.005, h * 0.04);
  c.strokeStyle = '#e9eefa';
  c.lineWidth = h * 0.0052;
  for (const v of [0.028, 0.052]) {
    c.beginPath();
    c.moveTo(x - gw, gy - h * (0.012 + v));
    c.lineTo(x + gw, gy - h * (0.012 + v));
    c.stroke();
  }
  for (let i = 0; i <= 10; i++) {
    const u = x - Math.cos((i / 10) * Math.PI) * gw;
    c.beginPath();
    c.moveTo(u, gy - h * 0.012);
    c.lineTo(u, gy - h * 0.066);
    c.stroke();
  }
  footGrass(c, x - w * 1.5, y + h * 0.03, w * 1.6, h * 0.03, 26, R);
}

// The windmill: a stone tower with a wooden stage around its waist, a thatched cap, a barn and hay beside it. Sails: sailsPic
export const HUB = 0.8;
export function windmill(c, { x, y, h, hay = y }) {
  const hy = hay;
  const R = rnd(611),
    w = h * 0.2,
    half = (t) => w * lerp(1, 0.62, t) * (1 + 0.1 * Math.exp(-t * 16)),
    H = h * 0.74,
    P = (a, b) => {
      const L = [],
        Q = [];
      for (let i = 0; i <= 10; i++) {
        const t = lerp(a, b, i / 10);
        L.push([x - half(t), y - H * t]);
        Q.unshift([x + half(t), y - H * t]);
      }
      return [...L, ...Q];
    };
  // barn and hay
  {
    const X = x + w * 0.7,
      W = h * 0.36,
      B = h * 0.13,
      Y = y + h * 0.01;
    c.fillStyle = hg(c, X, X + W, [
      [0, '#8a6470'],
      [1, '#43304f'],
    ]);
    c.fillRect(X, Y - B, W, B + 14);
    c.strokeStyle = 'rgba(28,16,44,.4)';
    c.lineWidth = h * 0.004;
    for (let i = 1; i < 14; i++) {
      c.beginPath();
      c.moveTo(X + (i / 14) * W, Y - B);
      c.lineTo(X + (i / 14) * W, Y);
      c.stroke();
    }
    tiles(
      c,
      [
        [X + W * 0.04, Y - B * 2.05],
        [X + W * 0.94, Y - B * 2.05],
        [X + W * 1.08, Y - B * 0.94],
        [X - W * 0.06, Y - B * 0.94],
      ],
      5,
      '#7d8fc4',
      '#27365f',
      R,
    );
    litWindow(c, X + W * 0.72, Y - h * 0.035, h * 0.034, h * 0.045);
    c.fillStyle = '#2b1f3d';
    c.fillRect(X + W * 0.36, Y - h * 0.09, h * 0.07, h * 0.09);
    c.strokeStyle = '#a98088';
    c.lineWidth = h * 0.006;
    c.strokeRect(X + W * 0.36, Y - h * 0.09, h * 0.07, h * 0.09);
    c.beginPath();
    c.moveTo(X + W * 0.36, Y);
    c.lineTo(X + W * 0.36 + h * 0.07, Y - h * 0.09);
    c.stroke();
  }
  for (const [u, s] of [
    [2.85, 1],
    [3.25, 0.72],
  ]) {
    const X = x + u * w,
      q = h * 0.066 * s,
      y = hy;
    c.fillStyle = vg(c, [
      [y - q * 1.9, '#f0d890'],
      [y, '#9a7a52'],
    ]);
    c.beginPath();
    c.moveTo(X - q, y + 1);
    c.quadraticCurveTo(X - q * 1.05, y - q * 1.5, X, y - q * 2);
    c.quadraticCurveTo(X + q * 1.05, y - q * 1.5, X + q, y + 1);
    c.fill();
    c.strokeStyle = 'rgba(96,66,60,.5)';
    c.lineWidth = h * 0.003;
    for (let i = 0; i < 16; i++) {
      const a = (R() - 0.5) * 1.6;
      c.beginPath();
      c.moveTo(X + a * q * 0.3, y - q * 1.8 + Math.abs(a) * q * 0.5);
      c.lineTo(X + a * q * 1.05, y - R() * q * 0.5);
      c.stroke();
    }
  }
  c.fillStyle = hg(c, x - w, x + w, [
    [0, '#93abd2'],
    [0.18, '#c2d1ea'],
    [0.5, '#869ecb'],
    [1, '#2f4378'],
  ]);
  poly(c, P(0, 1));
  c.fill();
  c.save();
  poly(c, P(0, 1));
  c.clip();
  stones(c, x, y, H, half, 19, 9, R, '#26386e', '#ffffff', 0.24);
  c.restore();
  litWindow(c, x, y - H * 0.7, w * 0.46, w * 0.62);
  door(c, x - w * 0.12, y, w * 0.46, w * 0.8, '#94523f');
  litWindow(c, x + w * 0.52, y - h * 0.06, w * 0.2, w * 0.28);
  // the stage
  const sy = y - H * 0.4,
    sw = half(0.4) * 1.42;
  c.strokeStyle = '#4a3350';
  c.lineWidth = h * 0.011;
  for (const u of [-1, -0.4, 0.4, 1]) {
    c.beginPath();
    c.moveTo(x + u * sw * 0.92, sy);
    c.lineTo(x + u * half(0.22) * 0.96, y - H * 0.22);
    c.stroke();
  }
  c.fillStyle = hg(c, x - sw, x + sw, [
    [0, '#d3a07a'],
    [1, '#5b3a4e'],
  ]);
  c.beginPath();
  c.roundRect(x - sw, sy - h * 0.012, sw * 2, h * 0.02, h * 0.005);
  c.fill();
  c.strokeStyle = '#c99b80';
  c.lineWidth = h * 0.006;
  for (const v of [0.034, 0.056]) {
    c.beginPath();
    c.moveTo(x - sw, sy - h * v);
    c.lineTo(x + sw, sy - h * v);
    c.stroke();
  }
  for (let i = 0; i <= 10; i++) {
    const u = x - Math.cos((i / 10) * Math.PI) * sw;
    c.beginPath();
    c.moveTo(u, sy - h * 0.01);
    c.lineTo(u, sy - h * 0.06);
    c.stroke();
  }
  // the cap: thatch, ribs of straw, a little dormer behind the hub, a finial
  const cy = y - H,
    cw = half(1) * 1.3,
    ch = h * 0.21,
    cap = () => {
      c.beginPath();
      c.moveTo(x - cw, cy + h * 0.012);
      c.quadraticCurveTo(x - cw * 1.02, cy - ch * 0.62, x - cw * 0.2, cy - ch * 0.97);
      c.quadraticCurveTo(x, cy - ch * 1.04, x + cw * 0.2, cy - ch * 0.97);
      c.quadraticCurveTo(x + cw * 1.02, cy - ch * 0.62, x + cw, cy + h * 0.012);
      c.quadraticCurveTo(x, cy + h * 0.045, x - cw, cy + h * 0.012);
      c.closePath();
    };
  c.fillStyle = hg(c, x - cw, x + cw, [
    [0, '#8f6a78'],
    [0.25, '#c99a86'],
    [0.6, '#7d5068'],
    [1, '#382650'],
  ]);
  cap();
  c.fill();
  c.save();
  cap();
  c.clip();
  for (let i = 0; i < 90; i++) {
    const u = R() * 2 - 1,
      t = R() * 0.7,
      l = 0.12 + R() * 0.22,
      X = (t) => x + u * cw * Math.sqrt(Math.min(1, t * 1.15 + 0.04)),
      Y = (t) => cy - ch * (1 - t) + 0.05 * ch;
    c.strokeStyle = R() < 0.55 - u * 0.4 ? 'rgba(255,216,170,.4)' : 'rgba(40,20,58,.4)';
    c.lineWidth = h * 0.0045;
    c.beginPath();
    c.moveTo(X(t), Y(t));
    c.lineTo(X(t + l), Y(t + l));
    c.stroke();
  }
  c.restore();
  c.fillStyle = '#5a3a50';
  c.fillRect(x - cw, cy - h * 0.002, cw * 2, h * 0.012);
  c.fillStyle = '#ffd766';
  blob(c, x, cy - ch * 1.07, h * 0.011);
  c.fillRect(x - h * 0.002, cy - ch * 1.2, h * 0.004, ch * 0.18);
  footGrass(c, x + w * 0.3, y + h * 0.014, w * 5.4, h * 0.035, 130, R, ['#6fc79a', '#3fa184', '#247f78']);
}
// four sails with canvas laced over their lattice, seen from the front; the wheel fills the square
export function sailsPic(k) {
  const S = 440,
    o = mk(S * k, S * k),
    c = o.getContext('2d'),
    R = rnd(77);
  c.scale(k, k);
  c.translate(S / 2, S / 2);
  const L = S * 0.485;
  for (let q = 0; q < 4; q++) {
    c.save();
    c.rotate((q * Math.PI) / 2 + 0.3);
    c.strokeStyle = '#b58d80';
    c.lineWidth = 3;
    for (let i = 0; i <= 11; i++) {
      const X = lerp(0.2, 0.97, i / 11) * L;
      c.beginPath();
      c.moveTo(X, -9);
      c.lineTo(X, 40);
      c.stroke();
    }
    for (const v of [13, 26.5, 40]) {
      c.beginPath();
      c.moveTo(0.2 * L, v);
      c.lineTo(0.97 * L, v);
      c.stroke();
    }
    const g = c.createLinearGradient(0, 4, 0, 40);
    g.addColorStop(0, '#ccc8dc');
    g.addColorStop(0.55, '#aeb0d2');
    g.addColorStop(1, '#7885bd');
    c.fillStyle = g;
    const e = [0.95, 0.95, 0.72, 0.95][q];
    c.beginPath();
    c.moveTo(0.215 * L, 5);
    c.lineTo(e * L, 5);
    c.quadraticCurveTo((e - 0.03) * L, 22, e * L, 38);
    for (let i = 10; i >= 0; i--) {
      const X = lerp(0.215, e, i / 10) * L;
      c.quadraticCurveTo(X + 4, 33, X, 38);
    }
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(96,86,140,.34)';
    c.lineWidth = 1.6;
    for (let i = 1; i < 11; i++) {
      const X = lerp(0.215, e, i / 11) * L;
      c.beginPath();
      c.moveTo(X, 6);
      c.quadraticCurveTo(X + 3, 20, X, 37);
      c.stroke();
    }
    if (q === 1) {
      c.fillStyle = '#c9876e';
      c.save();
      c.translate(0.6 * L, 21);
      c.rotate(0.16);
      c.fillRect(-12, -9, 24, 18);
      c.strokeStyle = '#fbf3e2';
      c.setLineDash([3, 3]);
      c.lineWidth = 1.2;
      c.strokeRect(-10, -7, 20, 14);
      c.restore();
    }
    c.fillStyle = hg(c, 0, L, [
      [0, '#6d4552'],
      [1, '#a5776a'],
    ]);
    c.beginPath();
    c.roundRect(-8, -5, L + 4, 9, 3);
    c.fill();
    c.fillStyle = 'rgba(255,220,180,.45)';
    c.fillRect(6, -5, L - 14, 2.4);
    c.restore();
  }
  c.fillStyle = '#4a3048';
  blob(c, 0, 0, 17);
  c.fillStyle = '#a5776a';
  blob(c, -2, -2, 12);
  c.fillStyle = '#ffd98c';
  blob(c, -3, -3, 5);
  return o;
}

// chalk stacks out at sea, each a picture w x h with the waterline 26 units above its lower edge
export const STACKS = [
  { x: -7120, y: 612, w: 330, h: 330, arch: 1, sd: 5 },
  { x: -5480, y: 566, w: 150, h: 190, sd: 9 },
  { x: -5345, y: 556, w: 80, h: 96, sd: 14 },
];
export function stackPic(i, k) {
  const { w, h, arch, sd } = STACKS[i],
    o = mk(w * k, h * k),
    c = o.getContext('2d'),
    R = rnd(sd * 31),
    W = h - 26,
    px = k;
  c.scale(k, k);
  const side = (s) =>
      Array.from({ length: 12 }, (_, j) => {
        const t = j / 11;
        return [w * (0.5 + s * (0.42 - 0.13 * t - 0.03 * Math.sin(t * 9 + sd + s)) + (R() - 0.5) * 0.025), lerp(W, h * 0.1, t)];
      }),
    L = side(-1),
    Q = side(1),
    a = L[11],
    b = Q[11],
    topE = Array.from({ length: 9 }, (_, j) => {
      const t = (j + 1) / 10;
      return [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - h * 0.045 * Math.sin(t * Math.PI) - (R() - 0.5) * 4];
    }),
    S = [...L, ...topE, ...Q.slice().reverse()];
  c.fillStyle = hg(c, 0, w, [
    [0.08, '#fbfaf2'],
    [0.35, '#dfe5f0'],
    [0.65, '#a6b5da'],
    [0.95, '#6478b2'],
  ]);
  poly(c, S);
  c.fill();
  c.save();
  poly(c, S);
  c.clip();
  for (let n = 0; n < 60; n++) {
    const X = R() * w,
      Y = R() * W,
      l = h * (0.08 + R() * 0.3),
      q = w * (0.006 + R() * 0.022),
      lit = R() < 0.62 - (X / w) * 0.5;
    c.fillStyle = lit ? 'rgba(255,255,246,.5)' : 'rgba(70,88,150,.26)';
    c.beginPath();
    c.moveTo(X, Y);
    c.quadraticCurveTo(X + q, Y + l / 2, X + (R() - 0.5) * q, Y + l);
    c.quadraticCurveTo(X - q, Y + l / 2, X, Y);
    c.fill();
  }
  for (let n = 1; n < 8; n++) {
    const Y = h * 0.12 + (n / 8) * W;
    c.strokeStyle = 'rgba(72,90,150,.24)';
    c.lineWidth = 1.2;
    c.beginPath();
    for (let X = 0; X <= w; X += 8) c.lineTo(X, Y + 5 * N1(X * 0.06 + n * 7) + X * 0.03);
    c.stroke();
  }
  c.fillStyle = vg(c, [
    [W - h * 0.2, 'rgba(26,60,112,0)'],
    [W, 'rgba(18,58,96,.75)'],
  ]);
  c.fillRect(0, W - h * 0.2, w, h * 0.3);
  c.restore();
  if (arch) {
    c.save();
    c.globalCompositeOperation = 'destination-out';
    c.beginPath();
    c.moveTo(w * 0.42, W + 2);
    c.quadraticCurveTo(w * 0.4, W - h * 0.42, w * 0.55, W - h * 0.45);
    c.quadraticCurveTo(w * 0.69, W - h * 0.4, w * 0.68, W + 2);
    c.closePath();
    c.fill();
    c.restore();
    c.save();
    poly(c, S);
    c.clip();
    c.strokeStyle = 'rgba(38,52,112,.6)';
    c.lineWidth = 11;
    c.beginPath();
    c.moveTo(w * 0.41, W + 2);
    c.quadraticCurveTo(w * 0.385, W - h * 0.44, w * 0.55, W - h * 0.47);
    c.quadraticCurveTo(w * 0.62, W - h * 0.47, w * 0.66, W - h * 0.36);
    c.stroke();
    c.restore();
  }
  {
    const T0 = [L[11], ...topE, Q[11]],
      rr = [
        ...T0,
        ...T0.slice()
          .reverse()
          .map(([X, Y], j) => [X, Y + h * (0.03 + 0.025 * (j % 2) + R() * 0.02)]),
      ];
    c.fillStyle = '#4f9a48';
    poly(c, rr);
    c.fill();
    c.strokeStyle = '#b2df58';
    c.lineWidth = 2;
    c.beginPath();
    T0.forEach((p, j) => (j ? c.lineTo(...p) : c.moveTo(...p)));
    c.stroke();
    for (const p of T0) footGrass(c, p[0], p[1] + 2, w * 0.09, 7, 7, R);
  }
  c.lineCap = 'round';
  for (const [s0, s1] of arch
    ? [
        [0.06, 0.43],
        [0.66, 0.96],
      ]
    : [[0.04, 0.96]])
    for (let n = 0; n < 3; n++) {
      c.strokeStyle = `rgba(226,242,255,${0.8 - n * 0.24})`;
      c.lineWidth = 3 - n * 0.7;
      c.beginPath();
      for (let j = 0; j <= 14; j++) {
        const t = j / 14;
        c.lineTo(lerp(s0 - n * 0.015, s1 + n * 0.015, t) * w, W + 2 + n * 5 + 4 * Math.sin(t * Math.PI) + 1.6 * Math.sin(t * 21 + n * 2));
      }
      c.stroke();
    }
  return o;
}

// The abandoned fishing boat, 360 x 300 units, afloat at height 232; the mast is broken, the net trails over the side
export const WRECK = { w: 360, h: 300, line: 232, mast: 178 };
export function wreckPic(k) {
  const { w, h } = WRECK,
    o = mk(w * k, h * k),
    c = o.getContext('2d'),
    R = rnd(4242);
  c.scale(k, k);
  c.lineCap = c.lineJoin = 'round';
  const top = curve(
      [
        [14, 122],
        [52, 150],
        [110, 168],
        [180, 174],
        [250, 170],
        [306, 158],
        [338, 144],
      ],
      8,
    ),
    keel = curve(
      [
        [334, 206],
        [312, 252],
        [250, 272],
        [160, 274],
        [86, 258],
        [44, 214],
        [14, 122],
      ],
      8,
    ),
    hull = () => poly(c, [...top, ...keel]);
  // inside of the far side, thwarts, a fish crate
  c.fillStyle = '#3a2440';
  poly(c, [...top, [330, 132], [250, 152], [150, 156], [60, 138]]);
  c.fill();
  c.strokeStyle = '#7d5550';
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(22, 120);
  c.quadraticCurveTo(70, 146, 160, 154);
  c.quadraticCurveTo(260, 154, 334, 136);
  c.stroke();
  // the broken mast with its torn sail and slack ropes
  const wood = (x0, y0, x1, y1, a, b, c0 = '#b98468', c1 = '#4b2d42') => {
    const n = Math.atan2(y1 - y0, x1 - x0) + 1.57,
      p = Math.cos(n),
      q = Math.sin(n),
      g = c.createLinearGradient(x0 - p * a, y0 - q * a, x0 + p * a, y0 + q * a);
    g.addColorStop(0, c1);
    g.addColorStop(1, c0);
    c.fillStyle =
      Math.abs(x1 - x0) < Math.abs(y1 - y0)
        ? hg(c, x0 - a, x0 + a, [
            [0, c0],
            [1, c1],
          ])
        : vg(c, [
            [Math.min(y0, y1) - a, c0],
            [Math.max(y0, y1) + a, c1],
          ]);
    poly(c, [
      [x0 - p * a, y0 - q * a],
      [x1 - p * b, y1 - q * b],
      [x1 + p * b, y1 + q * b],
      [x0 + p * a, y0 + q * a],
    ]);
    c.fill();
  };
  c.strokeStyle = 'rgba(214,190,160,.65)';
  c.lineWidth = 1.4;
  for (const [a, b, d, e, s] of [
    [178, 64, 24, 126, 26],
    [178, 66, 326, 146, 20],
    [240, 48, 262, 156, -10],
  ]) {
    c.beginPath();
    c.moveTo(a, b);
    c.quadraticCurveTo((a + d) / 2, (b + e) / 2 + s, d, e);
    c.stroke();
  }
  wood(178, 172, 178, 50, 6.5, 5.2);
  c.fillStyle = '#e6b98a';
  poly(c, [
    [172.6, 53],
    [174, 38],
    [176.5, 47],
    [179, 32],
    [181, 46],
    [183.4, 40],
    [183.4, 53],
  ]);
  c.fill();
  wood(180, 56, 250, 104, 4.6, 3);
  wood(120, 92, 232, 84, 2.8, 2.6);
  {
    const g = c.createLinearGradient(120, 90, 176, 160);
    g.addColorStop(0, '#e9dfcf');
    g.addColorStop(0.6, '#b4a9bd');
    g.addColorStop(1, '#71709e');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(122, 93);
    c.lineTo(174, 89);
    c.quadraticCurveTo(170, 120, 173, 146);
    c.lineTo(163, 138);
    c.lineTo(158, 150);
    c.lineTo(150, 128);
    c.lineTo(143, 137);
    c.lineTo(138, 116);
    c.lineTo(130, 120);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(86,74,120,.45)';
    c.lineWidth = 1.2;
    for (const x of [136, 150, 163]) {
      c.beginPath();
      c.moveTo(x, 92);
      c.quadraticCurveTo(x + 3, 108, x + 1, 124);
      c.stroke();
    }
    c.fillStyle = '#a9705f';
    c.save();
    c.translate(155, 108);
    c.rotate(-0.12);
    c.fillRect(-8, -7, 16, 14);
    c.restore();
  }
  // the wheelhouse, one window broken, the door hanging open
  {
    const X = 238,
      Y = 164;
    c.fillStyle = hg(c, X, X + 66, [
      [0, '#8fb3b6'],
      [0.5, '#5d8794'],
      [1, '#2c4668'],
    ]);
    poly(c, [
      [X, Y + 4],
      [X + 4, Y - 62],
      [X + 62, Y - 66],
      [X + 66, Y - 4],
    ]);
    c.fill();
    c.strokeStyle = 'rgba(24,34,72,.4)';
    c.lineWidth = 1.3;
    for (let i = 1; i < 7; i++) {
      c.beginPath();
      c.moveTo(X + i * 9.2, Y);
      c.lineTo(X + 3 + i * 8.6, Y - 63);
      c.stroke();
    }
    for (let i = 0; i < 26; i++) {
      c.fillStyle = R() < 0.5 ? 'rgba(120,64,52,.5)' : 'rgba(214,230,220,.35)';
      blob(c, X + 4 + R() * 58, Y - R() * 58, 1 + R() * 4, 1 + R() * 2.4);
    }
    c.fillStyle = '#17233f';
    c.fillRect(X + 9, Y - 48, 19, 17);
    c.fillRect(X + 37, Y - 50, 18, 44);
    c.strokeStyle = '#d4c0a0';
    c.lineWidth = 2.6;
    c.strokeRect(X + 9, Y - 48, 19, 17);
    c.fillStyle = 'rgba(176,214,232,.55)';
    poly(c, [
      [X + 10, Y - 47],
      [X + 19, Y - 47],
      [X + 14, Y - 40],
      [X + 10, Y - 33],
    ]);
    c.fill();
    c.fillStyle = '#4f7484';
    poly(c, [
      [X + 55, Y - 50],
      [X + 70, Y - 45],
      [X + 71, Y - 2],
      [X + 55, Y - 6],
    ]);
    c.fill();
    c.fillStyle = '#a5493f';
    poly(c, [
      [X - 6, Y - 61],
      [X + 2, Y - 72],
      [X + 64, Y - 76],
      [X + 73, Y - 65],
    ]);
    c.fill();
    c.fillStyle = '#d98068';
    poly(c, [
      [X - 6, Y - 61],
      [X + 2, Y - 72],
      [X + 36, Y - 74],
      [X + 34, Y - 63],
    ]);
    c.fill();
    wood(X + 50, Y - 74, X + 50, Y - 96, 3.4, 3.4, '#8b98ae', '#3a4468');
  }
  // the hull: old blue paint worn down to the planks
  c.fillStyle = vg(c, [
    [118, '#7fa9b4'],
    [176, '#4c7f97'],
    [214, '#2d5678'],
    [274, '#1b2f56'],
  ]);
  hull();
  c.fill();
  c.save();
  hull();
  c.clip();
  const pl = (t, X) => {
    let a = 0;
    for (const p of top) if (p[0] <= X) a = p[1];
    return lerp(a, 270, t);
  };
  for (let i = 1; i < 7; i++) {
    c.strokeStyle = 'rgba(14,26,58,.5)';
    c.lineWidth = 1.7;
    c.beginPath();
    for (let X = 10; X <= 340; X += 8) c.lineTo(X, pl(i / 7.4, X));
    c.stroke();
    c.strokeStyle = 'rgba(196,226,232,.28)';
    c.lineWidth = 1;
    c.beginPath();
    for (let X = 10; X <= 340; X += 8) c.lineTo(X, pl(i / 7.4, X) + 1.8);
    c.stroke();
  }
  for (let i = 0; i < 90; i++) {
    const X = 20 + R() * 310,
      j = Math.floor(R() * 6),
      Y = pl((j + 0.12 + R() * 0.5) / 7.4, X),
      l = 6 + R() * 26,
      q = 1.6 + R() * 4.6;
    c.fillStyle = ['rgba(176,122,92,.75)', 'rgba(116,74,72,.7)', 'rgba(206,226,224,.3)'][Math.floor(R() * 3)];
    c.beginPath();
    c.ellipse(X, Y, l, q, 0.02, 0, 7);
    c.fill();
  }
  c.fillStyle = 'rgba(166,60,52,.55)';
  c.beginPath();
  for (let X = 0; X <= 350; X += 10) c.lineTo(X, 226 + 2 * Math.sin(X));
  c.lineTo(350, 290);
  c.lineTo(0, 290);
  c.fill();
  // a hole stove in between two ribs
  c.fillStyle = '#0c1430';
  poly(c, [
    [96, 192],
    [108, 183],
    [121, 188],
    [138, 184],
    [146, 196],
    [137, 206],
    [141, 216],
    [122, 213],
    [109, 219],
    [104, 206],
  ]);
  c.fill();
  c.strokeStyle = '#a9785f';
  c.lineWidth = 3;
  for (const X of [114, 131]) {
    c.beginPath();
    c.moveTo(X, 184);
    c.quadraticCurveTo(X + 3, 200, X, 215);
    c.stroke();
  }
  c.strokeStyle = 'rgba(206,164,130,.8)';
  c.lineWidth = 1.6;
  poly(c, [
    [96, 192],
    [108, 183],
    [121, 188],
    [138, 184],
    [146, 196],
    [137, 206],
    [141, 216],
    [122, 213],
    [109, 219],
    [104, 206],
  ]);
  c.stroke();
  c.fillStyle = hg(c, 200, 340, [
    [0, 'rgba(10,18,56,0)'],
    [1, 'rgba(10,18,56,.5)'],
  ]);
  c.fillRect(200, 100, 160, 190);
  for (let i = 0; i < 80; i++) {
    const X = 40 + R() * 280;
    c.fillStyle = R() < 0.4 ? '#e4e2d2' : '#7fae86';
    blob(c, X, 226 + R() * R() * 26, 1 + R() * 1.8);
  }
  c.restore();
  // gunwale, stem post, name board
  c.strokeStyle = '#4d2f42';
  c.lineWidth = 10;
  c.beginPath();
  top.forEach((p, i) => (i ? c.lineTo(p[0], p[1] + 2) : c.moveTo(p[0], p[1] + 2)));
  c.stroke();
  c.strokeStyle = '#c4926f';
  c.lineWidth = 5.4;
  c.beginPath();
  top.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
  c.stroke();
  c.strokeStyle = 'rgba(255,232,196,.7)';
  c.lineWidth = 1.6;
  c.beginPath();
  top.forEach((p, i) => (i ? c.lineTo(p[0], p[1] - 1.8) : c.moveTo(p[0], p[1] - 1.8)));
  c.stroke();
  wood(13, 110, 46, 214, 6, 4.6);
  c.save();
  c.translate(66, 176);
  c.rotate(0.17);
  c.fillStyle = '#e0cba4';
  c.beginPath();
  c.roundRect(-20, -7, 44, 13, 3);
  c.fill();
  c.fillStyle = '#4a3350';
  c.font = '700 10px Georgia, serif';
  c.textAlign = 'center';
  c.fillText('Matilda', 2, 3.4);
  c.restore();
  // the net over the side, with cork floats, and weed
  {
    const N = (u, v) => [200 + u * 86 + 7 * Math.sin(v * 5 + u * 3), 170 + v * 78 * (0.75 + 0.35 * Math.sin(u * 3.1 + 0.4)) + 3 * u];
    c.strokeStyle = 'rgba(222,196,150,.8)';
    c.lineWidth = 1.15;
    for (let i = -8; i <= 12; i++)
      for (const s of [1, -1]) {
        c.beginPath();
        let on = 0;
        for (let j = 0; j <= 16; j++) {
          const v = j / 16,
            u = i / 12 + (s > 0 ? v * 0.62 : 0.66 - v * 0.62);
          if (u < 0 || u > 1) {
            on = 0;
            continue;
          }
          const p = N(u, v);
          on ? c.lineTo(...p) : c.moveTo(...p);
          on = 1;
        }
        c.stroke();
      }
    for (let i = 0; i <= 7; i++) {
      const p = N(i / 7, 1);
      c.fillStyle = i % 2 ? '#e88f5a' : '#f0d49a';
      blob(c, p[0], p[1], 4.6, 3.8);
      c.fillStyle = 'rgba(255,250,230,.6)';
      blob(c, p[0] - 1.3, p[1] - 1.2, 1.4);
    }
    c.strokeStyle = '#c79f72';
    c.lineWidth = 3.4;
    c.beginPath();
    c.moveTo(196, 171);
    c.quadraticCurveTo(246, 180, 292, 164);
    c.stroke();
  }
  for (const [X, l] of [
    [28, 36],
    [92, 24],
    [160, 40],
    [170, 26],
    [312, 34],
  ]) {
    const Y = pl(0, X);
    c.strokeStyle = '#3f8a5c';
    c.lineWidth = 3.6;
    c.beginPath();
    c.moveTo(X, Y - 2);
    c.quadraticCurveTo(X + 5, Y + l * 0.5, X - 2, Y + l);
    c.stroke();
    c.strokeStyle = 'rgba(146,206,120,.6)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(X - 1, Y - 2);
    c.quadraticCurveTo(X + 4, Y + l * 0.5, X - 3, Y + l * 0.9);
    c.stroke();
  }
  // the paint: a pale strake under the rail, moonlight on the bow, chipped down to the wood here and there
  c.save();
  hull();
  c.clip();
  c.fillStyle = 'rgba(232,238,246,.62)';
  {
    const A = [],
      Q = [];
    for (let X = 10; X <= 340; X += 6) {
      A.push([X, pl(0.03, X)]);
      Q.unshift([X, pl(1 / 7.4, X) - 1]);
    }
    poly(c, [...A, ...Q]);
    c.fill();
  }
  for (let i = 0; i < 34; i++) {
    const X = 16 + R() * 316,
      Y = pl(0.03 + R() * 0.1, X);
    c.fillStyle = R() < 0.6 ? 'rgba(74,92,128,.75)' : 'rgba(128,96,96,.7)';
    c.beginPath();
    c.ellipse(X, Y, 2 + R() * 6, 0.8 + R() * 1.6, 0, 0, 7);
    c.fill();
  }
  c.fillStyle = hg(c, 14, 150, [
    [0, 'rgba(214,236,255,.5)'],
    [0.5, 'rgba(190,222,250,.2)'],
    [1, 'rgba(190,222,250,0)'],
  ]);
  c.fillRect(0, 100, 160, 190);
  for (let i = 0; i < 26; i++) {
    const X = 20 + R() * 316,
      Y = 232 + R() * 34,
      r = 1.6 + R() * 3;
    c.fillStyle = 'rgba(12,38,72,.5)';
    blob(c, X + 0.6, Y + 0.8, r);
    c.fillStyle = '#c9d8e8';
    blob(c, X, Y, r * 0.9, r * 0.8);
    c.fillStyle = '#56709c';
    blob(c, X, Y - 0.2, r * 0.36);
  }
  c.restore();
  // nature moves in: moss on the rail and the roof, grass and flowers in the old hold, a little birch by the bow
  const leafy = (x, y, r) => {
      c.fillStyle = ['#2f7d52', '#55ab66', '#8fd483', '#1f5f4c'][(R() * 4) | 0];
      c.beginPath();
      c.ellipse(x, y, r * 1.25, r * 0.8, R() * 3, 0, 7);
      c.fill();
    },
    bloom = (x, y, r) =>
      warm(() => {
        c.fillStyle = ['#ffffff', '#cfe0ff', '#c0baf6'][(R() * 3) | 0];
        for (let k = 0; k < 5; k++) blob(c, x + Math.cos(k * 1.257) * r * 0.7, y + Math.sin(k * 1.257) * r * 0.62, r * 0.5);
        c.fillStyle = '#f0d489';
        blob(c, x, y, r * 0.3);
      });
  {
    const B = [
        [86, 160],
        [84, 138],
        [90, 116],
        [86, 92],
        [92, 72],
      ],
      T = curve(B, 8);
    for (const [w0, col] of [
      [6.4, '#46507e'],
      [4.6, '#e6ecf6'],
    ]) {
      c.strokeStyle = col;
      for (let i = 1; i < T.length; i++) {
        c.lineWidth = w0 * (1 - (i / T.length) * 0.62);
        c.beginPath();
        c.moveTo(...T[i - 1]);
        c.lineTo(...T[i]);
        c.stroke();
      }
    }
    c.strokeStyle = '#46507e';
    c.lineWidth = 1.1;
    for (const y of [152, 143, 131, 122, 108, 99]) {
      c.beginPath();
      c.moveTo(85, y);
      c.lineTo(88.4, y + 0.6);
      c.stroke();
    }
    for (const [x0, y0, x1, y1] of [
      [87, 128, 66, 104],
      [89, 116, 112, 98],
      [87, 98, 70, 80],
      [89, 88, 106, 72],
    ]) {
      c.strokeStyle = '#c3cde2';
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(x0, y0);
      c.quadraticCurveTo((x0 + x1) / 2, y0 - 4, x1, y1);
      c.stroke();
    }
    for (const [x, y, rx, ry, n] of [
      [64, 100, 17, 12, 90],
      [112, 94, 16, 11, 80],
      [70, 76, 17, 12, 90],
      [104, 70, 16, 12, 90],
      [89, 56, 19, 13, 110],
    ])
      for (let i = 0; i < n; i++) {
        const a = R() * 6.283,
          d = Math.sqrt(R()),
          X = x + Math.cos(a) * d * rx,
          Y = y + Math.sin(a) * d * ry,
          l = clamp(0.5 - ((Y - y) / ry) * 0.45 - ((X - x) / rx) * 0.2 + (R() - 0.5) * 0.3);
        c.fillStyle = l > 0.66 ? '#b4ec9a' : l > 0.42 ? '#66bd70' : '#2a7a52';
        c.beginPath();
        c.ellipse(X, Y, 3, 1.8, R() * 3, 0, 7);
        c.fill();
      }
  }
  for (const [x0, x1, n] of [
    [52, 128, 60],
    [196, 236, 26],
  ])
    for (let i = 0; i < n; i++) {
      const X = lerp(x0, x1, R()),
        Y = pl(0, X) - 1,
        l = 7 + R() * 13,
        a = (R() - 0.5) * 8;
      c.strokeStyle = ['#2f7d52', '#55ab66', '#8fd483'][(R() * 3) | 0];
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(X, Y);
      c.quadraticCurveTo(X + a * 0.2, Y - l * 0.6, X + a, Y - l);
      c.stroke();
      if (R() < 0.3) bloom(X + a, Y - l, 2.5);
    }
  for (let i = 0; i < 260; i++) {
    const X = 40 + R() * 292;
    if (N1(X * 0.045 + 3) < 0.5) continue;
    leafy(X, pl(0, X) + (R() - 0.3) * 5, 1 + R() * 1.4);
  }
  for (const X of [118, 152, 214, 300]) {
    const Y = pl(0, X),
      l = 16 + R() * 16;
    for (let i = 0; i < 26; i++) {
      const t = i / 26;
      leafy(X + Math.sin(t * 5) * 3, Y + t * l, 1.8 - t * 0.7);
    }
    bloom(X + 1, Y + 3, 3);
  }
  for (let i = 0; i < 90; i++) {
    const u = R();
    leafy(234 + u * 74, 104 - u * 5 + (R() - 0.4) * 5 - Math.sin(u * 3.14) * 2, 1.1 + R() * 1.3);
  }
  for (const X of [242, 281, 298]) bloom(X, 97 - R() * 3, 2.8);
  // two starfish on the planks
  for (const [x, y, r, q] of [
    [166, 214, 9, 0.3],
    [56, 204, 6.5, 0.9],
  ]) {
    c.fillStyle = '#2c3a78';
    const S = (k, d) => {
      c.beginPath();
      for (let i = 0; i <= 40; i++) {
        const a = (i / 40) * 6.283,
          e = r * k * (0.52 + 0.48 * Math.pow(0.5 + 0.5 * Math.cos(a * 5 + q), 1.6));
        c.lineTo(x + d + Math.cos(a) * e, y + d + Math.sin(a) * e);
      }
      c.fill();
    };
    S(1.12, 0.8);
    c.fillStyle = '#b9b2f0';
    S(1, 0);
    c.fillStyle = '#e8e4ff';
    for (let i = 0; i < 5; i++) blob(c, x + Math.cos(i * 1.257 - q / 5) * r * 0.5, y + Math.sin(i * 1.257 - q / 5) * r * 0.5, 0.9);
  }
  // the bracket the bell hangs from, and the hook for the lantern
  c.strokeStyle = '#1f2c5c';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(240, 118);
  c.lineTo(222, 114);
  c.lineTo(222, 118);
  c.stroke();
  return o;
}
