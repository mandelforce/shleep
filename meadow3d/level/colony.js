// Plants on the bare rock of the high mountain (baking only). They live where something holds them: on an outcrop, at the foot of a
// wall, along an edge. Everything in one place is one growth: moss that thins out into the rock, uneven cushions, tongues that hang
// down, crowns that rise out of it, grass, and a few strays that made it a little further.
import { rnd, lerp, clamp, smooth, mix, poly, N1, softly } from './wilds.js';
import { warm } from './night.js';
import { footGrass, leafMass } from './props.js';
import { stone } from './cleft.js';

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
// little flowers of five petals in loose groups of one colour
function blossoms(c, D, w, R) {
  const col = [
      ['#f4f8ff', '#ffe08a'],
      ['#c9b8ff', '#fff2c0'],
      ['#ffd3e4', '#ffe9a8'],
    ][Math.floor(R() * 3)],
    r = clamp(0.9 + w * 0.011, 1.2, 2.7),
    n = clamp(w * 0.13, 3, 24);
  for (let i = 0; i < n; i++) {
    const [a, b, q] = D[Math.floor(R() * R() * D.length)],
      x = a + (R() - 0.5) * q * 1.6,
      y = b - R() * q * 0.8,
      s = r * (0.7 + 0.5 * R()),
      t = R() * TAU;
    dots(
      c,
      Array.from({ length: 5 }, (_, k) => [x + Math.cos(t + k * 1.257) * s, y + Math.sin(t + k * 1.257) * s * 0.8, s * 0.62]),
      col[0],
    );
    dots(c, [[x, y, s * 0.42]], col[1]);
  }
}
// a stone that has lain in the grass for long: worn, cracked, dark toward the foot, moss on its back
function old(c, x, y, w, h, R, tone) {
  softly(c, [x - w * 0.7, y - h * 1.2, x + w * 0.7, y + h * 0.3], 0.35, (q) => {
    warm(() => {
      stone(q, x, y, w, h, R);
      q.globalCompositeOperation = 'source-atop';
      const g = q.createLinearGradient(0, y - h, 0, y + h * 0.1);
      g.addColorStop(0, 'rgba(38,66,128,.12)');
      g.addColorStop(0.55, 'rgba(24,60,104,.42)');
      g.addColorStop(1, 'rgba(6,48,66,.86)');
      q.fillStyle = g;
      q.fillRect(x - w, y - h * 1.4, w * 2, h * 2);
      // layers and cracks
      q.lineCap = 'round';
      for (let i = 0; i < 4 + w * 0.05; i++) {
        const a = x + (R() - 0.5) * w * 0.9,
          b = y - h * R() * 0.8,
          l = w * (0.08 + 0.2 * R());
        q.strokeStyle = R() < 0.6 ? 'rgba(16,34,88,.4)' : 'rgba(206,222,252,.3)';
        q.lineWidth = 0.6 + w * 0.006 * (0.5 + R());
        q.beginPath();
        q.moveTo(a, b);
        q.lineTo(a + l * 0.5, b + l * (0.1 + 0.2 * R()));
        q.lineTo(a + l, b + l * (0.2 * R() - 0.05));
        q.stroke();
      }
      for (let i = 0; i < 14 + w * 0.7; i++) {
        q.fillStyle = R() < 0.5 ? 'rgba(20,42,100,.3)' : 'rgba(196,214,248,.28)';
        q.beginPath();
        q.arc(x + (R() - 0.5) * w, y - h * R(), 0.4 + R() * (0.5 + w * 0.006), 0, TAU);
        q.fill();
      }
    });
  });
  if (w < 16) return;
  const D = [],
    side = R() < 0.5 ? -0.12 : 0.12;
  for (let i = 0; i < 9; i++) {
    const u = i / 8 - 0.5;
    D.push([
      x + (side + u * 0.62) * w,
      y - h * (0.97 - 1.1 * (u + side * 0.6) ** 2) + R() * h * 0.05,
      w * (0.075 - 0.09 * Math.abs(u)) * (0.8 + 0.5 * R()),
    ]);
    if (R() < 0.45) D.push([D[D.length - 1][0] + R() * 3, D[D.length - 1][1] + w * 0.07, w * 0.035]);
  }
  leaves(c, D, R, clamp(w * 0.045, 2, 4), tone, 0);
}
// what stands on the ground at the mountain's foot, in the place of one thing [x, foot y, width, height]: a leafy shrub, a few broken
// stones with plants between them, or a low cushion in flower. Every one is grown from its own place
export function knoll(c, [x, y, w, h]) {
  const R = rnd(Math.round(x * 13 + y * 7)),
    kind = R(),
    small = w < 34,
    // round heads side by side along the foot, higher toward (x + at * w)
    heads = (at, wide, high, n) => {
      const D = [];
      for (let i = 0; i < n; i++) {
        const u = n > 1 ? i / (n - 1) - 0.5 : 0,
          r = high * (0.3 + 0.1 * R()) * (1 - 0.7 * Math.abs(u)),
          top = high * (1 - 1.5 * Math.abs(u)) * (0.75 + 0.3 * R());
        for (let b = r * 0.45; b < Math.max(r * 0.5, top - r * 0.6); b += r * 0.75)
          D.push([x + (at + u * wide) * w * (1 - 0.3 * (b / high)) + (R() - 0.5) * r * 0.6, y - b, r * (1 - 0.3 * (b / high))]);
      }
      return D.sort((a, b) => a[1] - b[1]);
    },
    size = clamp(2 + w * 0.032, 2.4, 6.5),
    tone = 0.12 + 0.2 * R(),
    grass = (n) => footGrass(c, x, y + 4, w * 0.95, clamp(h * 0.3, 5, 24), n, R, GRASS);
  // the shade it stands in
  softly(c, [x - w * 0.8, y - h * 0.3, x + w * 0.8, y + h * 0.4], 2 + h * 0.06, (q) => {
    q.fillStyle = 'rgba(2,20,44,.5)';
    q.beginPath();
    q.ellipse(x + w * 0.05, y + h * 0.04, w * 0.52, h * 0.14 + 1, 0, 0, TAU);
    q.fill();
  });
  if (kind < 0.42) {
    // a shrub, its highest place off the middle, a lesser one leaning on it
    const q = R() < 0.5 ? -1 : 1;
    leaves(c, heads(q * 0.1, 0.72, h * 1.25, small ? 3 : 6), R, size, tone, 0);
    if (R() < 0.4) blossoms(c, heads(q * 0.1, 0.6, h * 1.1, 6), w, R);
    if (!small) leaves(c, heads(-q * 0.3, 0.5, h * 0.7, 4), R, size * 0.9, tone * 0.6, 0);
    grass(Math.round(5 + w * 0.1));
  } else if (kind < 0.76) {
    const q = R() < 0.5 ? -1 : 1,
      n = small ? 1 : 2 + Math.floor(R() * 2);
    if (!small) leaves(c, heads(q * 0.26, 0.5, h * 0.95, 4), R, size, tone, 0);
    for (let i = 0; i < n; i++) {
      const a = [0.46, 0.3, 0.2][i] * w * (0.9 + 0.2 * R());
      old(c, x + [-0.12, 0.22, -0.4][i] * q * w, y + i * h * 0.05, a, a * (0.56 + 0.2 * R()), R, tone);
    }
    // moss in the joints and along the foot
    leaves(c, heads(-q * 0.2, 0.75, h * 0.24, small ? 3 : 7), R, size * 0.75, tone * 0.5, 0);
    if (!small) blossoms(c, heads(-q * 0.2, 0.75, h * 0.24, 7), w, R);
    grass(Math.round(4 + w * 0.09));
  } else {
    leaves(c, heads(0, 0.95, h * 0.55, small ? 3 : 8), R, size * 0.85, tone * 0.5, 0);
    blossoms(c, heads(0, 0.85, h * 0.5, small ? 3 : 8), w, R);
    grass(Math.round(6 + w * 0.14));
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
