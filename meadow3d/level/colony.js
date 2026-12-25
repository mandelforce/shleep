// Plants on the bare rock of the high mountain (baking only). They live where something holds them: on an outcrop, at the foot of a
// wall, along an edge. Everything in one place is one growth: moss that thins out into the rock, uneven cushions, tongues that hang
// down, crowns that rise out of it, grass, and a few strays that made it a little further.
import { rnd, lerp, clamp, smooth, mix, poly, N1, softly } from './wilds.js';
import { warm } from './night.js';
import { footGrass, leafMass } from './props.js';

const TAU = Math.PI * 2,
  GRASS = ['#5cb23a', '#2f8a44', '#3f9a40', '#9fd83c'];
const dots = (c, D, col, k = 1) => {
  c.fillStyle = col;
  c.beginPath();
  for (const [x, y, r] of D) {
    c.moveTo(x + r * k, y);
    c.arc(x, y, r * k, 0, TAU);
  }
  c.fill();
};
// moss that stains the rock, only ever on rock
export function stain(c, L, a = 0.5) {
  if (!L.length) return;
  const xs = L.map((p) => p[0]),
    ys = L.map((p) => p[1]);
  c.save();
  c.globalCompositeOperation = 'source-atop';
  softly(c, [Math.min(...xs) - 20, Math.min(...ys) - 20, Math.max(...xs) + 20, Math.max(...ys) + 20], 7, (q) =>
    dots(q, L, `rgba(18,96,84,${a})`),
  );
  c.restore();
}
const speckle = (c, L, R, n) => {
  c.save();
  c.globalCompositeOperation = 'source-atop';
  for (const [x, y, r] of L)
    for (let i = 0; i < n; i++) {
      const a = R() * TAU,
        d = R() * r * 1.7,
        s = 0.8 + R() * 1.7;
      c.fillStyle = R() < 0.5 ? 'rgba(27,102,80,.8)' : 'rgba(47,138,96,.75)';
      c.beginPath();
      c.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, s * 1.3, s, 0, 0, TAU);
      c.fill();
    }
  c.restore();
};
// cushions along a line: P(u) is the line, u 0..1, thick(u) 0..1 how much grows there. Returns the discs the leaves go on
function cushions(P, thick, len, R, { size = 7, hang = 0.5 }) {
  const D = [],
    n = Math.max(3, Math.round(len / (size * 0.62)));
  for (let i = 0; i <= n; i++) {
    const u = clamp((i + (R() - 0.5) * 0.9) / n),
      t = thick(u);
    if (t < 0.08) continue;
    const [x, y] = P(u),
      r = size * (0.35 + 0.75 * t) * (0.75 + R() * 0.5);
    D.push([x, y + r * 0.25, r]);
    // a tongue hanging over the edge
    if (R() < hang * t) {
      let q = r * 0.85,
        a = x,
        b = y + r;
      for (let k = 0; k < 2 + R() * 4 * t && q > 1.6; k++) {
        D.push([(a += (R() - 0.5) * 3), (b += q * 0.95), q]);
        q *= 0.72 + R() * 0.14;
      }
    }
  }
  return D;
}
function leaves(c, D, R, size, tone, bloom) {
  dots(
    c,
    D.map(([x, y, r]) => [x + 0.8, y + 1.8, r]),
    'rgba(6,34,66,.35)',
  );
  dots(c, D, '#0f5048', 0.86);
  leafMass(c, D, size, (h) => mix(h, '#17707e', tone), R);
  if (!bloom) return;
  // flowers stand in loose drifts on the upper sides
  for (const [x, y, r] of D) {
    if (N1(x / 17 + y / 23) < 0.5) continue;
    for (let i = 0; i < r * r * 0.03 * bloom; i++) {
      const a = -Math.PI * R(),
        d = Math.sqrt(R()) * r * 0.9;
      c.fillStyle = R() < 0.7 ? '#f4f8ff' : '#cfe0ff';
      c.beginPath();
      c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 0.8 + R() * 0.9, 0, TAU);
      c.fill();
    }
  }
}
const tufts = (c, P, thick, len, R, h) => {
  for (let i = 0; i < len / 5; i++) {
    const u = R(),
      t = thick(u),
      [x, y] = P(u);
    if (R() > t * 0.9 + 0.08) continue;
    footGrass(c, x, y + 2, 7, h * (0.45 + 0.75 * R() * (0.4 + t)), 1 + Math.floor(R() * 3), R, GRASS);
  }
};
// an outcrop of the rock itself: the mountain bulges here. Only light and shade on what is there, so that it stays one with it: a worn
// edge that begins and ends in nothing, lit planes under it that pass into the face, a little shade to the right
export function outcrop(c, x, y, w, slope, R, { deep = 0.42, edge = true } = {}) {
  const k = c.getTransform().a,
    n = Math.max(5, Math.round(w / 15)),
    e = (u) => Math.pow(Math.sin(Math.PI * clamp(u, 0, 1)), 0.8),
    top = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    top.push([x + (u - 0.5) * w * 1.12 + (R() - 0.5) * 5, y + (u - 0.5) * w * slope + (1 - e(u)) * w * 0.07 + (R() - 0.5) * 3, u]);
  }
  c.save();
  c.globalCompositeOperation = 'source-atop';
  warm(() => {
    softly(c, [x - w * 0.7, y - w * 0.3 - 10, x + w * 0.7, y + w * (0.4 + deep) + 10], 2.2, (q) => {
      for (let i = 0; i < n; i++) {
        const [a, b, u] = top[i],
          [a1, b1, u1] = top[i + 1],
          d = w * deep * (0.35 + 0.65 * e(u + 0.5 / n)) * (0.75 + 0.5 * R()),
          g = q.createLinearGradient(0, b, 0, b + d),
          m = e(u + 0.5 / n) * (0.6 + 0.4 * R()),
          col = u > 0.68 ? '24,50,122' : '168,200,248';
        g.addColorStop(0, `rgba(${col},${m * 0.8})`);
        g.addColorStop(0.35, `rgba(${col},${m * 0.45})`);
        g.addColorStop(1, `rgba(${col},0)`);
        q.fillStyle = g;
        const lean = (u - 0.5) * -0.1 * w;
        poly(q, [
          [a - 0.5, b],
          [a1 + 0.5, b1],
          [a1 + lean * (0.6 + u1 * 0.4), b1 + d],
          [a + lean * (0.6 + u * 0.4), b + d],
        ]);
        q.fill();
      }
    });
    c.lineCap = 'round';
    for (let i = 0; edge && i < n; i++) {
      c.strokeStyle = `rgba(200,220,253,${e(top[i][2] + 0.5 / n) * (0.4 + 0.5 * R())})`;
      c.lineWidth = 1.2 + R() * 1.8;
      c.beginPath();
      c.moveTo(top[i][0], top[i][1]);
      c.lineTo(top[i + 1][0], top[i + 1][1]);
      c.stroke();
    }
  });
  c.restore();
}
// one growth round x, y, about w wide. rise: how high its bushes stand; rock: on an outcrop of its own; slope: of the ground it is on
export function colony(
  c,
  x,
  y,
  w,
  seed,
  { rise = 0, rock = true, slope = (rnd(seed)() - 0.5) * 0.16, tone = 0.2, hang = 0.5, bloom = 1 } = {},
) {
  const R = rnd(seed * 31 + 5),
    peak = 0.28 + R() * 0.44,
    // thickest somewhere off the middle, thin and broken at both ends
    thick = (u) => smooth(0, peak, u) * (1 - smooth(peak, 1, u)) ** 0.8 * (0.55 + 0.75 * N1(u * w * 0.045 + seed * 3.7)),
    P = (u) => [x + (u - 0.5) * w, y + (u - 0.5) * w * slope + 3 * (N1(u * 9 + seed) - 0.5)];
  if (rock) outcrop(c, x, y, w * 1.08, slope, R);
  const line = Array.from({ length: Math.ceil(w / 16) + 1 }, (_, i, A) => {
    const u = i / Math.ceil(w / 16);
    const [a, b] = P(u);
    return [a, b + 7, 5 + 13 * thick(u)];
  });
  stain(c, line, 0.55);
  speckle(c, line, R, 9);
  // the bushes: a main one off the middle, lesser ones leaning on it, all out of the same green
  const crowns = [];
  if (rise) {
    const m = 3 + Math.floor(R() * 4);
    for (let i = 0; i < m; i++) {
      const u = clamp(peak + (i ? (i % 2 ? 1 : -1) * (0.08 + 0.1 * i * (0.6 + 0.6 * R())) * Math.min(1, (rise * 5) / w) : 0), 0.05, 0.95),
        q = rise * (i ? Math.max(0.24, 0.62 - 0.1 * i + (R() - 0.5) * 0.24) : 0.62),
        [a, b] = P(u);
      crowns.push([a, b - q * (0.55 + 0.35 * R()), q]);
      if (i < 2) crowns.push([a + (R() - 0.5) * q * 1.1, b - q * (1.15 + 0.4 * R()), q * (0.5 + 0.2 * R())]);
    }
    crowns.sort((p, q) => p[1] - q[1]);
    leaves(c, crowns, R, 4.5, tone, bloom);
  }
  tufts(c, P, thick, w * 0.7, R, 17);
  leaves(c, cushions(P, thick, w, R, { size: 7.5, hang }), R, 3.6, tone, 0);
  tufts(c, (u) => [P(u)[0], P(u)[1] + 5], thick, w * 0.6, R, 11);
  // strays
  for (const q of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const d = w * (0.46 + 0.09 * i * (0.6 + R())),
        a = x + q * d,
        b = y + q * d * slope + 4 + R() * 9;
      if (R() < 0.35) continue;
      c.save();
      c.globalCompositeOperation = 'source-atop';
      dots(
        c,
        [
          [a, b, 2.6 + R() * 1.6],
          [a + 4, b + 1, 1.8],
        ],
        R() < 0.5 ? '#1b6650' : '#23785a',
      );
      footGrass(c, a, b, 6, 8, 2, R, GRASS);
      c.restore();
    }
}
// growth along a line of points, as thick as thick(i) says
export function fringe(c, L, thick, seed, { size = 6, hang = 0.4, tone = 0.12, high = 10 } = {}) {
  if (L.length < 3) return;
  const R = rnd(seed),
    at = (u) => clamp(Math.round(u * (L.length - 1)), 0, L.length - 1),
    P = (u) => L[at(u)],
    T = (u) => thick(at(u)),
    len = L.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) : 0), 0),
    under = L.filter((_, i) => i % 3 === 0 && thick(i) > 0.05).map(([x, y], i) => [x, y + 5, lerp(4, 11, N1(i))]);
  stain(c, under, 0.45);
  speckle(c, under, R, 5);
  leaves(c, cushions(P, T, len, R, { size, hang }), R, 3.4, tone, 0);
  tufts(c, P, T, len, R, high);
}
// a crack that runs down the face, moss and leaves in it, most of them where it begins
export function crevice(c, x, y, len, lean, seed, size = 9) {
  const R = rnd(seed * 17 + 3),
    L = Array.from({ length: 41 }, (_, i) => {
      const u = i / 40;
      return [x + lean * u * len + 26 * (N1(u * 3 + seed * 5) - N1(seed * 5)) + 7 * (N1(u * 11 + seed) - 0.5), y + u * len];
    });
  warm(() => {
    c.save();
    c.globalCompositeOperation = 'source-atop';
    const w = (i) => Math.sin(Math.PI * Math.pow(i / 40, 0.6)) * (2 + 5 * N1(i * 0.5 + seed * 3)),
      side = (k, d) => L.map(([p, q], i) => [p + k * w(i) + d, q]);
    c.fillStyle = 'rgba(18,40,106,.75)';
    poly(c, [...side(-0.5, 0), ...side(0.5, 0).reverse()]);
    c.fill();
    // the moon on its right edge
    c.fillStyle = 'rgba(176,204,250,.45)';
    poly(c, [...side(0.5, 0), ...side(0.85, 0.3).reverse()]);
    c.fill();
    c.restore();
  });
  // a few clumps where it is widest, the first the largest, each wider than the crack and drooping to a point
  const D = [],
    m = 2 + Math.floor(R() * 3);
  for (let k = 0; k < m; k++) {
    const [a, b] = L[Math.round(clamp(0.24 + k * (0.17 + 0.1 * R())) * 40)],
      q = size * (k ? 0.75 - 0.13 * k + 0.25 * R() : 1.15),
      side = (R() - 0.5) * 1.2;
    for (let i = 0; i < 9; i++) {
      const t = i / 8,
        r = q * (0.95 - 0.68 * t) * (0.75 + 0.5 * R());
      D.push([a + side * q * 2.4 * t * (1 - t) + (R() - 0.5) * q * 3.4 * (1 - t), b + t * q * (2.6 + R() * 1.6), r]);
    }
    footGrass(c, a, b + 2, q * 3, q * 1.7, 9, R, GRASS);
  }
  c.save();
  c.globalCompositeOperation = 'source-atop';
  stain(c, D, 0.4);
  speckle(
    c,
    D.filter((_, i) => i % 3 === 0),
    R,
    7,
  );
  leaves(c, D, R, 3.6, 0.2, 0);
  c.restore();
}
