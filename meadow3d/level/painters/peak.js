// The high mountain as it is seen from the lighthouse (baking only): the level's mountain with its grassy ledges, its falls from ledge
// to ledge and the cave behind the water, drawn as one bold shape. A few great planes, pale toward the moon, deep blue away from it;
// its ridges wind upward like a ram's horn and the tip leans to the moon. Built as a small solid body, so that the light is true.
import { rnd, lerp, mix, vg, poly, N1, curve } from '../wilds.js';
import { PANO } from '../homeplan.js';
import { clamp } from '../util.js';
const TAU = 6.2832;
const RAMP = ['#10265c', '#1a3879', '#2b549d', '#4674bd', '#6a99d9', '#93bdee', '#c4dffa'];
const tone = (t) => {
  const u = clamp(t) * (RAMP.length - 1),
    i = Math.min(RAMP.length - 2, u | 0);
  return mix(RAMP[i], RAMP[i + 1], u - i);
};
// rings from the tip down: [y, radius, middle, turn]; rib: how far each ridge stands out
const RINGS = [
    [111, 1, 2702, 0],
    [127, 14, 2725, 0.2],
    [153, 31, 2753, 0.42],
    [188, 50, 2778, 0.62],
    [248, 78, 2793, 0.8],
    [262, 98, 2795, 0.86],
    [300, 124, 2796, 0.98],
    [316, 156, 2794, 1.04],
    [352, 192, 2792, 1.1],
    [398, 284, 2788, 1.16],
    [450, 390, 2790, 1.2],
  ],
  SIDES = 12,
  RIB = [1.18, 0.72, 1.04, 0.76, 1.12, 0.8];
const FALLS = PANO.falls;
// turf: [ring, from, to (0 left .. 1 right), thickness, seed]
const LEDGES = [
  [3, 0, 0.4, 6, 1],
  [5, 0, 0.36, 9, 2],
  [5, 0.74, 1, 8, 3],
  [7, 0.02, 0.3, 11, 4],
  [7, 0.64, 0.98, 11, 5],
  [8, 0.62, 0.82, 11, 7],
];
const LIGHT = (() => {
  const v = [-0.76, 0.42, 0.42],
    l = Math.hypot(...v);
  return v.map((a) => a / l);
})();
const soft = (c, x, y, rx, ry, col, a) => {
  c.save();
  c.translate(x, y);
  c.scale(1, ry / rx);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, rx),
    q = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16)).join();
  g.addColorStop(0, `rgba(${q},${a})`);
  g.addColorStop(0.5, `rgba(${q},${a * 0.4})`);
  g.addColorStop(1, `rgba(${q},0)`);
  c.fillStyle = g;
  c.fillRect(-rx, -rx, rx * 2, rx * 2);
  c.restore();
};
// turf along an edge of the rock: thick and soft, hanging over in tongues, lit from the left
function turf(c, L, h, sd) {
  const R = rnd(sd),
    P = curve(L, 14),
    n = P.length - 1,
    T = [],
    B = [];
  P.forEach(([x, y], i) => {
    const u = i / n,
      e = Math.pow(Math.sin(Math.PI * clamp(u, 0.02, 0.98)), 0.5);
    T.push([x, y - h * 0.42 * e + h * 0.12 * Math.sin(i * 0.23 + sd)]);
    B.unshift([x, y + h * e * (0.12 + 0.95 * Math.pow(N1(i * 0.24 + sd), 1.2))]);
  });
  c.fillStyle = 'rgba(10,28,84,.42)';
  poly(
    c,
    [...T, ...B].map(([a, b]) => [a + h * 0.3, b + h * 0.5]),
  );
  c.fill();
  const g = c.createLinearGradient(P[0][0], 0, P[n][0], h);
  g.addColorStop(0, '#62dcb2');
  g.addColorStop(0.5, '#2ea68c');
  g.addColorStop(1, '#14686c');
  c.fillStyle = g;
  poly(c, [...T, ...B]);
  c.fill();
  c.strokeStyle = 'rgba(196,255,226,.9)';
  c.lineWidth = Math.max(0.7, h * 0.12);
  c.beginPath();
  T.slice(0, Math.ceil(n * 0.85)).forEach(([x, y], i) => (i ? c.lineTo(x, y + 0.4) : c.moveTo(x, y + 0.4)));
  c.stroke();
  for (let i = 0; i < n * 0.8; i++) {
    const q = T[1 + ((R() * (n - 2)) | 0)],
      l = h * (0.15 + R() * 0.2);
    c.strokeStyle = '#7fe6bd';
    c.lineWidth = 0.55;
    c.beginPath();
    c.moveTo(q[0], q[1] + 0.6);
    c.lineTo(q[0] + (R() - 0.5) * 1.6, q[1] - l);
    c.stroke();
  }
  for (let i = 0; i < n / 12; i++) {
    const q = T[2 + ((R() * (n - 4)) | 0)],
      r = h * (0.3 + R() * 0.3),
      u = (q[0] - P[0][0]) / (P[n][0] - P[0][0]);
    for (let k = 0; k < 13; k++) {
      const a = Math.PI * (1 + R()),
        d = r * Math.sqrt(R()),
        x = q[0] + Math.cos(a) * d * 1.35,
        y = q[1] + Math.sin(a) * d * 0.95,
        up = clamp((d / r) * 0.7 + (k > 7 ? 0.35 : 0) - ((x - q[0]) / r) * 0.25);
      c.fillStyle = mix(mix('#1b7c78', '#12565f', u), mix('#7fe8bf', '#2f9b87', u), up);
      c.beginPath();
      c.ellipse(x, y, r * 0.42, r * 0.3, a, 0, TAU);
      c.fill();
    }
  }
}
// the rock itself: rings of corners joined to flat planes, lit by the moon from the left. Gives back the rings. Also the cliff of the level (crag.js)
export function rockBody(c, RINGS, SIDES, RIB, seed, cut = 0) {
  const n = SIDES,
    R = rnd(seed),
    V = RINGS.map(([y, r, cx, tw], i) =>
      Array.from({ length: n }, (_, k) => {
        const a = (k / n) * TAU + tw + (i % 2) * 0.06,
          q = r * (i ? lerp(1, RIB[k % RIB.length], clamp(i / 3)) : 1) * (1 + (R() - 0.5) * 0.12),
          j = i ? (R() - 0.5) * Math.min(16, r * 0.3) : 0;
        return [cx + Math.cos(a) * q, y + j, Math.sin(a) * q * 0.9];
      }),
    ),
    F = [],
    E = new Map();
  const add = (T, i) => {
    const [p, q, s] = T,
      u = q.map((v, m) => v - p[m]),
      w = s.map((v, m) => v - p[m]);
    let N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const l = Math.hypot(...N) || 1,
      mx = (p[0] + q[0] + s[0]) / 3 - RINGS[i][2],
      mz = (p[2] + q[2] + s[2]) / 3;
    N = N.map((v) => v / l);
    if (N[0] * mx + N[2] * mz < 0) N = N.map((v) => -v);
    if (N[2] <= 0) return;
    F.push({ T, l: clamp(0.1 + 0.8 * (N[0] * LIGHT[0] - N[1] * LIGHT[1] + N[2] * LIGHT[2]) + (R() - 0.5) * 0.07), z: mz });
  };
  for (let i = 0; i + 1 < V.length; i++)
    for (let k = 0; k < n; k++) {
      const a = V[i][k],
        b = V[i][(k + 1) % n],
        d = V[i + 1][k],
        e = V[i + 1][(k + 1) % n];
      if ((i + k) % 2) {
        add([a, b, d], i);
        add([b, e, d], i);
      } else {
        add([a, e, d], i);
        add([a, b, e], i);
      }
    }
  // every edge is a little bowed, always the same way for both its neighbours: drawn by hand, not with a ruler
  const bow = (p, q) => {
      const f = p[1] < q[1] || (p[1] === q[1] && p[0] < q[0]),
        [a, b] = f ? [p, q] : [q, p],
        h = N1(a[0] * 0.37 + b[1] * 0.53 + b[0] * 0.11) - 0.42,
        x = b[0] - a[0],
        y = b[1] - a[1];
      return [(a[0] + b[0]) / 2 - y * h * 0.26, (a[1] + b[1]) / 2 + x * h * 0.26];
    },
    path = (T) => {
      c.beginPath();
      c.moveTo(T[0][0], T[0][1]);
      for (let m = 0; m < 3; m++) {
        const q = T[(m + 1) % 3];
        c.quadraticCurveTo(...bow(T[m], q), q[0], q[1]);
      }
    };
  F.sort((a, b) => a.z - b.z);
  c.lineJoin = c.lineCap = 'round';
  for (const { T, l } of F) {
    const ys = T.map((p) => p[1]),
      y0 = Math.min(...ys),
      y1 = Math.max(...ys),
      g = vg(c, [
        [y0, tone(l + 0.08)],
        [y1 + 0.1, tone(l - 0.1)],
      ]);
    c.fillStyle = c.strokeStyle = g;
    c.lineWidth = 0.8;
    path(T);
    c.fill();
    c.stroke();
    // smaller planes inside the great one and a few long cracks, all quiet
    const A = Math.abs((T[1][0] - T[0][0]) * (T[2][1] - T[0][1]) - (T[2][0] - T[0][0]) * (T[1][1] - T[0][1])) / 2;
    c.save();
    path(T);
    c.clip();
    for (let i = 0; i < 1 + A / 260; i++) {
      let u = R(),
        v = R();
      if (u + v > 1) {
        u = 1 - u;
        v = 1 - v;
      }
      const x = T[0][0] + u * (T[1][0] - T[0][0]) + v * (T[2][0] - T[0][0]),
        y = T[0][1] + u * (T[1][1] - T[0][1]) + v * (T[2][1] - T[0][1]),
        L = 9 + R() * 20,
        w = 5 + R() * 13,
        d = R() < 0.5;
      c.fillStyle = tone(l + (d ? -0.075 : 0.07));
      poly(c, [
        [x - w * 0.2, y - L],
        [x + w * 0.7, y - L * 0.35],
        [x + w, y + L * 0.7],
        [x + w * 0.25, y + L],
        [x - w * 0.45, y + L * 0.1],
      ]);
      c.fill();
      if (R() < 0.5) {
        c.strokeStyle = d ? 'rgba(18,42,104,.4)' : 'rgba(240,248,255,.5)';
        c.lineWidth = 0.7;
        c.beginPath();
        c.moveTo(x - w * 0.2, y - L);
        c.lineTo(x + w * 0.1, y);
        c.lineTo(x + w * 0.25, y + L);
        c.stroke();
      }
    }
    c.restore();
    for (let m = 0; m < 3; m++) {
      const p = T[m],
        q = T[(m + 1) % 3],
        key = [p, q]
          .map((v) => v.map((a) => a.toFixed(1)).join())
          .sort()
          .join('|');
      const o = E.get(key);
      if (o) o.push(l);
      else E.set(key, [p, q, l]);
    }
  }
  // light on the ridges where a bright plane meets a dark one: thick in the middle, thin at the ends
  for (const [p, q, a, b] of E.values()) {
    if (cut) {
      const r = RINGS.reduce((m, o) => (Math.abs(o[0] - (p[1] + q[1]) / 2) < Math.abs(m[0] - (p[1] + q[1]) / 2) ? o : m)),
        z = Math.min(p[2], q[2]);
      if (z < r[1] * cut) continue;
    }
    const d = b == null ? 0.2 : Math.abs(a - b);
    if (d < 0.13) continue;
    const x = q[0] - p[0],
      y = q[1] - p[1],
      L = Math.hypot(x, y),
      w = clamp(d * 3.2, 0.5, 1.5),
      nx = (-y / L) * w,
      ny = (x / L) * w,
      [mx, my] = bow(p, q);
    c.fillStyle = `rgba(236,246,255,${clamp(0.25 + d, 0, 0.85)})`;
    c.beginPath();
    c.moveTo(p[0], p[1]);
    c.quadraticCurveTo(mx + nx, my + ny, q[0], q[1]);
    c.quadraticCurveTo(mx - nx, my - ny, p[0], p[1]);
    c.fill();
  }
  return V;
}
export function paintPeak(c, water = false) {
  c.save();
  c.translate(-PANO.peakX, 0);
  // moonlight in the air behind it, on the side of the moon
  soft(c, 2690, 250, 340, 230, '#9ccdf8', 0.42);
  const V = rockBody(c, RINGS, SIDES, RIB, 4242);
  // the green hill at its foot with the brook, as in the level
  {
    const H = curve(
      [
        [2420, 420],
        [2480, 398],
        [2540, 380],
        [2590, 374],
        [2640, 373],
        [2690, 376],
        [2740, 384],
        [2790, 402],
      ],
      8,
    );
    c.fillStyle = vg(c, [
      [372, '#46c0a0'],
      [420, '#1c7f7c'],
    ]);
    poly(c, [...H, [2790, 440], [2420, 440]]);
    c.fill();
    c.strokeStyle = 'rgba(196,255,228,.8)';
    c.lineWidth = 1.1;
    c.beginPath();
    H.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
    c.stroke();
    c.strokeStyle = '#8fd4f2';
    c.lineWidth = 3.2;
    c.beginPath();
    c.moveTo(2662, 377.5);
    c.quadraticCurveTo(2596, 379, 2572, 383);
    c.quadraticCurveTo(2548, 388, 2556, 398);
    c.stroke();
  }
  // turf on the shoulders of the rock, where the terraces are; basins under the falls
  for (const [i, a, b, h, sd] of LEDGES) {
    const vis = V[i].filter((p) => p[2] > -4).sort((p, q) => p[0] - q[0]),
      at = (u) => {
        const x = lerp(vis[0][0], vis[vis.length - 1][0], u);
        for (let k = 1; k < vis.length; k++)
          if (x <= vis[k][0] + 0.01) {
            const t = (x - vis[k - 1][0]) / (vis[k][0] - vis[k - 1][0]);
            return [x, lerp(vis[k - 1][1], vis[k][1], t)];
          }
        return vis[vis.length - 1];
      },
      L = [];
    for (let k = 0; k <= 5; k++) L.push(at(lerp(a, b, k / 5)));
    turf(c, L, h, sd);
  }
  for (const [x, , y, , w] of FALLS.slice(0, 1)) {
    turf(
      c,
      [
        [x - w * 3.4, y],
        [x - w, y + 1.5],
        [x + w, y + 1.5],
        [x + w * 2.8, y - 0.5],
      ],
      5 + w * 0.7,
      Math.round(x),
    );
    c.fillStyle = '#9fdcf6';
    c.beginPath();
    c.ellipse(x - w * 0.2, y + 0.4, w * 2, 1.5 + w * 0.16, 0, 0, TAU);
    c.fill();
  }
  // the notch where the water comes out of the rock, turf on both sides
  {
    const [x, y, , w] = FALLS[0];
    c.fillStyle = '#0c2054';
    poly(c, [
      [x - w * 1.5, y + 3],
      [x - w * 0.9, y - 7],
      [x + w * 0.2, y - 10],
      [x + w * 1.3, y - 5],
      [x + w * 1.6, y + 3],
    ]);
    c.fill();
    turf(
      c,
      [
        [x - w * 4.2, y + 1],
        [x - w * 2.4, y - 0.5],
        [x - w * 0.85, y + 1.5],
      ],
      6,
      21,
    );
    turf(
      c,
      [
        [x + w * 0.85, y + 1.5],
        [x + w * 2.4, y],
        [x + w * 4, y + 1],
      ],
      6,
      22,
    );
  }
  // the beds of the falls, plain blue: over them the living water runs (rooms.js)
  for (const [x, a, b, w0, w1] of FALLS) {
    if (water) {
      c.save();
      soft(c, x, (a + b) / 2, w1 * 3.6, (b - a) * 0.7, '#d8efff', 0.3);
      c.restore();
    }
    c.fillStyle = water ? '#eef9ff' : '#2a68b4';
    poly(c, [
      [x - w0, a],
      [x + w0, a],
      [x + w1, b],
      [x - w1, b],
    ]);
    c.fill();
  }
  // mist from the wood lies at its foot, thickest away from the falls
  for (const [x, y, rx, ry, a] of [
    [2470, 392, 150, 30, 0.6],
    [2640, 398, 150, 20, 0.4],
    [2900, 392, 170, 34, 0.5],
    [3040, 386, 150, 40, 0.6],
  ])
    soft(c, x, y, rx, ry, '#a9d8f2', a);
  c.restore();
}
