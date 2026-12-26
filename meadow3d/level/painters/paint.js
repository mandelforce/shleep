// THE LEVEL, one drawing. Everything here is a function of the world position alone (x -5016..8360, y -420..1210), so any
// tile of any size can be cut out of it and neighbouring tiles always continue each other. Runs only in the bake page
// (bake.html); the app loads the finished tiles.
//   high, low (scroll at 0.1 and 0.2): two banks of cloud; mounts (0.34): the mountains (all three in sky.js)
//   hillsb, hillsa (0.52, 0.67): far hills; mid (0.82): the nearest hills with the village and the windmill
//   wood  (0.9): the wood's leaf walls and far stems
//   main  (1): the ground the story happens on: sea and cliffs, the meadow, pond hollow, bluebells, stream, all trunks
//   front (1.25): dark foreground plants and three great trunks
import {
  DW,
  BOT,
  mk,
  rnd,
  lerp,
  smooth,
  hex,
  mix,
  rgba,
  vg,
  hg,
  poly,
  yAt,
  N1,
  N2,
  curve,
  onLayer,
  clumps,
  fern,
  paintCoast,
  paintLighthouse,
  paintWood,
  canopy,
  CX,
  LIGHT,
} from '../wilds.js';
import { paintHigh, paintLow, paintMountains } from './sky.js';
import { bushy, windmill, footGrass } from '../props.js';
import { glade } from '../clearing.js';
import { paintHighMountain } from './highpaint.js';
import { night, lamplit } from '../night.js';
import { bigTree, GREAT } from '../bigtree.js';
import { renderElement } from '../../treekit/engine.js';
import { village as kitVillage, daisy as kitDaisy } from '../../treekit/elements.js';
import { millYard, millTrim } from '../yard.js';
import { PAR, CREST, FOLD, PATHS, FENCE, POND, fenceX, fenceH, fencePosts, pondEdge, MILL, VILLAGE_AT, midLine } from '../plan.js';
import { clamp } from '../util.js';

export const L0 = -5016,
  R1 = 9196;

const table = (pts) => {
  const T = new Float32Array(R1 - L0 + 1601);
  for (let i = 0; i < T.length; i++) T[i] = yAt(pts, L0 - 800 + i);
  return (x) => {
    const u = clamp(x - L0 + 800, 0, T.length - 2),
      i = Math.floor(u);
    return T[i] + (T[i + 1] - T[i]) * (u - i);
  };
};
export const crest = table(curve(CREST, 14)),
  fold = table(curve(FOLD, 14));
const foldW = (x) => smooth(-3420, -3120, x) * (1 - smooth(2900, 3350, x));

// ---- the path: one ribbon from the lighthouse through the whole level into the wood; [x, y, half width]
const DENSE = PATHS.map((P) => {
  const c = curve(
      P.map((p) => [p[0], p[1]]),
      16,
    ),
    w = curve(
      P.map((p, i) => [i, p[2]]),
      16,
    );
  return c.map(([x, y], i) => [x, y, w[i][1]]);
});
export const onPath = (x, y) => {
  let m = 9;
  for (const P of DENSE)
    for (let i = 0; i < P.length; i += 2) {
      const [a, b, w] = P[i],
        d = Math.hypot((x - a) / w, (y - b) / (w * 0.36));
      if (d < m) m = d;
    }
  return m;
};
function ribbon(P, k, jit = 0) {
  const A = [],
    B = [];
  P.forEach(([x, y, w], i) => {
    const p = P[Math.max(0, i - 1)],
      q = P[Math.min(P.length - 1, i + 1)];
    let tx = q[0] - p[0],
      ty = (q[1] - p[1]) / 0.36;
    const l = Math.hypot(tx, ty) || 1;
    tx /= l;
    ty /= l;
    const j = (s) => 1 + jit * (N1(i * 0.45 + s) - 0.5);
    A.push([x - ty * w * k * j(3), y + tx * w * k * 0.36 * j(3)]);
    B.unshift([x + ty * w * k * j(60), y - tx * w * k * 0.36 * j(60)]);
  });
  return [...A, ...B];
}

// ---- the ground, pixel by pixel: one ramp of greens from the moonlit crest down into the cool foreground. Everything that
// shapes it (which way a slope faces, rolls in the turf, the next fold's shade) moves a point along that ramp.
const ramp = (stops) => {
  const T = new Float32Array(1200 * 3);
  for (let i = 0; i < 1200; i++) {
    let k = 1;
    while (k < stops.length - 1 && stops[k][0] < i) k++;
    const [a, c] = stops[k - 1],
      [b, d] = stops[k],
      t = clamp((i - a) / (b - a)),
      s = t * t * (3 - 2 * t),
      p = night(...hex(c)),
      q = night(...hex(d));
    for (let j = 0; j < 3; j++) T[i * 3 + j] = lerp(p[j], q[j], s);
  }
  return T;
};
const RC = ramp([
  [0, '#c6ea52'],
  [60, '#93cf3e'],
  [170, '#5bb03c'],
  [310, '#36904a'],
  [460, '#1f7550'],
  [640, '#125a52'],
  [1199, '#0a3d48'],
]);
const RM = ramp([
  [0, '#cbec3c'],
  [36, '#a0d62c'],
  [100, '#6cc02f'],
  [180, '#40a83a'],
  [270, '#279046'],
  [370, '#16744d'],
  [520, '#0b5650'],
  [1199, '#073e48'],
]);
const RW = ramp([
  [0, '#58ab8c'],
  [30, '#2f8468'],
  [120, '#176056'],
  [300, '#0d4549'],
  [560, '#08323f'],
  [1199, '#052735'],
]);
function ground(c, o) {
  const { width: W, height: H } = c.canvas,
    m = c.getTransform(),
    k = m.a,
    X0 = -m.e / k,
    Y0 = -m.f / k,
    L = mk(W, H),
    lx = L.getContext('2d'),
    I = lx.createImageData(W, H),
    D = I.data;
  for (let i = 0; i < W; i++) {
    const x = X0 + (i + 0.5) / k,
      cy = crest(x),
      fy = fold(x),
      fw = foldW(x),
      wc = 1 - smooth(-3850, -3050, x),
      ww = smooth(2500, 3650, x) * (1 - 0.8 * glade(x));
    const s1 = clamp(((crest(x - 70) - crest(x + 70)) / 140) * 2.4, -1, 1),
      s2 = clamp(((fold(x - 70) - fold(x + 70)) / 140) * 3, -1, 1);
    for (let j = Math.max(0, Math.floor((cy - 2 - Y0) * k)); j < H; j++) {
      const y = Y0 + (j + 0.5) / k,
        v = y - cy,
        a = clamp(v * k + 0.5);
      if (a <= 0) continue;
      const n = (N2(x * 0.0042 + y * 0.004, y * 0.017) - 0.5) * 0.75 + (N2(x * 0.015 + 40, y * 0.05 + 9) - 0.5) * 0.25,
        depth = clamp((y - 580) / 380);
      const br = (N2(x * 0.0019 + 11, y * 0.0065 + 5) - 0.5) * 2; // broad pools of light and shade
      let e =
        v * 0.92 -
        n * (60 + 150 * depth) * clamp(v / 40) -
        br * (30 + 60 * depth) * clamp(v / 30) -
        s1 * 46 * Math.exp(-v / 130) * clamp(v / 12) +
        12;
      if (fw > 0) {
        const f = fy + (N1(x * 0.02) - 0.5) * 3,
          g = clamp((y - f) * k + 0.5) * fw;
        e += 62 * Math.exp(-Math.max(0, f - y) / 34) * (1 - g) * fw; // the hollow behind the next fold lies in shade
        if (g > 0) {
          const u = y - f,
            e2 = 118 + u * 1.05 - n * 110 * clamp(u / 30) - br * 58 * clamp(u / 24) - s2 * 40 * Math.exp(-u / 90) - 62 * Math.exp(-u / 12);
          e = lerp(e, e2, g);
        }
      }
      const q = clamp(e, 0, 1198),
        r = Math.floor(q),
        f = q - r,
        z = (j * W + i) * 4;
      for (let h = 0; h < 3; h++) {
        const u = r * 3 + h,
          C = RC[u] + (RC[u + 3] - RC[u]) * f,
          M = RM[u] + (RM[u + 3] - RM[u]) * f,
          F = RW[u] + (RW[u + 3] - RW[u]) * f;
        D[z + h] = lerp(lerp(M, C, wc), F, ww) + (((i * 7 + j * 13) % 5) - 2) * 0.4;
      }
      D[z + 3] = 255 * a;
    }
  }
  lx.putImageData(I, 0, 0);
  if (o.edge) {
    lx.setTransform(m);
    lx.globalCompositeOperation = 'destination-in';
    lx.fillStyle = '#000';
    poly(lx, [...o.edge, [o.edge[o.edge.length - 1][0] + 60, 1500], [9000, 1500], [9000, -600], [o.edge[0][0], -600]]);
    lx.fill();
  }
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(L, 0, 0);
  c.restore();
}
// grass: the same strokes everywhere, short and fine far away, long and loose up close; plus a fringe of blades on every ridge
const cells = (v0, v1, size, seed, fn) => {
  for (let i = Math.floor((v0 - 80) / size); i <= Math.ceil((v1 + 80) / size); i++)
    fn(rnd(((i * 7919 + seed * 104729) >>> 0) + 1), i * size);
};
function grass(c, [v0, v1], edgeX) {
  const land = (x, y) => x > edgeX(y) + 6;
  cells(v0, v1, 24, 1, (R, x0) => {
    for (let i = 0; i < 40; i++) {
      const x = x0 + R() * 24,
        y = 585 + Math.pow(R(), 0.72) * 640 - (x0 < -3500 ? (1 - R() * 0.9) * 230 : 0),
        cy = crest(x),
        a = R(),
        b = R(),
        w = R();
      if (y < cy + 5 || !land(x, y)) continue;
      const p = clamp((y - 560) / 380, 0.05, 1.5),
        far = smooth(2700, 3500, x) * (1 - 0.85 * glade(x));
      if (w < far * 0.8 || onPath(x, y) < 1.05) continue;
      const h = (3 + p * 13) * (0.7 + b * 0.6),
        lit = a < 0.5 - p * 0.12;
      c.strokeStyle = lit ? `rgba(206,244,96,${(0.13 + b * 0.2) * (1 - far * 0.7)})` : `rgba(4,72,62,${0.12 + b * 0.2})`;
      c.lineWidth = 0.7 + p * 1.5;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + 1, y - h * 0.6, x + (w - 0.35) * h * 0.9, y - h);
      c.stroke();
    }
  });
  for (const [line, sd, amp] of [
    [crest, 2, 1],
    [fold, 3, 1.7],
  ])
    cells(v0, v1, 30, sd, (R, x0) => {
      for (let i = 0; i < 9; i++) {
        const x = x0 + R() * 30,
          y = line(x) + 1.5,
          a = R(),
          b = R(),
          fw = line === fold ? foldW(x) : 1 - smooth(3000, 3400, x);
        if (R() > fw * (0.35 + N1(x * 0.013 + sd * 50)) || !land(x, y) || onPath(x, y) < 1.4) continue;
        const h = (4 + b * 8) * amp;
        c.strokeStyle = line === fold ? (a < 0.5 ? '#6fbf3e' : '#3f9f45') : a < 0.5 ? '#c4e83c' : '#93cc34';
        c.globalAlpha = 0.9;
        c.lineWidth = 1.3 * amp * 0.8;
        c.beginPath();
        c.moveTo(x, y + 2);
        c.quadraticCurveTo(x, y - h * 0.5, x + (a - 0.4) * h, y - h);
        c.stroke();
        c.globalAlpha = 1;
      }
    });
}
function paintPath(c) {
  const px = c.getTransform().a,
    tone = (a, b, d) => {
      const g = c.createLinearGradient(-4100, 0, 4300, 0);
      g.addColorStop(0, a);
      g.addColorStop(0.18, a);
      g.addColorStop(0.42, b);
      g.addColorStop(0.72, b);
      g.addColorStop(0.95, d);
      g.addColorStop(1, d);
      return g;
    };
  for (const P of DENSE) {
    c.save();
    c.filter = `blur(${4 * px}px)`;
    c.fillStyle = 'rgba(8,76,56,.5)';
    poly(c, ribbon(P, 1.22, 0.3));
    c.fill();
    c.restore();
    c.fillStyle = tone('#8fbccb', '#6aa6b4', '#4a7592');
    poly(c, ribbon(P, 1, 0.34));
    c.fill();
    c.save();
    poly(c, ribbon(P, 1, 0.34));
    c.clip();
    c.filter = `blur(${2.5 * px}px)`;
    c.fillStyle = tone('rgba(206,232,242,.6)', 'rgba(156,206,212,.5)', 'rgba(130,170,204,.45)');
    poly(
      c,
      ribbon(
        P.map(([x, y, w]) => [x - w * 0.12, y - w * 0.13, w]),
        0.62,
        0.5,
      ),
    );
    c.fill();
    c.filter = 'none';
    P.forEach(([x, y, w], i) => {
      const R = rnd(i * 31 + 7);
      for (let n = 0; n < 4; n++) {
        const u = R() * 2 - 1,
          t = (R() * 2 - 1) * 0.36,
          r = w * (0.03 + R() * 0.06);
        c.fillStyle = R() < 0.5 ? 'rgba(28,70,100,.35)' : 'rgba(214,240,244,.5)';
        c.beginPath();
        c.ellipse(x + u * w * 1.4, y + t * w, r * 1.6, r * 0.7, 0, 0, 7);
        c.fill();
      }
    });
    c.restore();
    // grass leaning over its edges
    const E = ribbon(P, 1.02, 0.34);
    E.forEach(([x, y], i) => {
      const R = rnd(i * 17 + 3),
        w = P[Math.min(P.length - 1, i < P.length ? i : 2 * P.length - 1 - i)][2];
      for (let n = 0; n < 3; n++) {
        const h = w * (0.12 + R() * 0.2) + 2,
          dx = (R() - 0.5) * 12;
        c.strokeStyle = R() < 0.5 ? 'rgba(120,186,62,.9)' : 'rgba(36,118,66,.85)';
        c.lineWidth = 0.7 + w * 0.028;
        c.beginPath();
        c.moveTo(x + dx, y + 1);
        c.quadraticCurveTo(x + dx, y - h * 0.6, x + dx + (R() - 0.5) * h, y - h);
        c.stroke();
      }
    });
  }
}
// meadow flowers beside the daisies: 1 buttercup, 2 pink cosmos, 3 lavender spike, 4 cornflower
function bloom(c, kind, x, y, r, b) {
  const h = r * (kind === 3 ? 3.4 : 2.5 + b),
    lean = (b - 0.5) * r * 1.6,
    X = x + lean,
    Y = y - h;
  c.strokeStyle = 'rgba(44,132,58,.9)';
  c.lineWidth = Math.max(0.8, r * 0.16);
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x, y - h * 0.6, X, Y);
  c.stroke();
  if (r > 5) {
    c.fillStyle = '#3c9a44';
    c.beginPath();
    c.ellipse(x + r * 0.5, y - h * 0.3, r * 0.6, r * 0.18, -0.6, 0, 7);
    c.fill();
    c.beginPath();
    c.ellipse(x - r * 0.45, y - h * 0.18, r * 0.55, r * 0.17, 0.6, 0, 7);
    c.fill();
  }
  if (kind === 3) {
    for (let i = 0; i < 7; i++) {
      const t = i / 6,
        w = r * (0.42 - 0.24 * t);
      for (const s of [-1, 1]) {
        c.fillStyle = s < 0 ? mix('#b99cf5', '#d9c8ff', t) : mix('#7a5fd0', '#a68cf0', t);
        c.beginPath();
        c.ellipse(lerp(x, X, 0.45 + t * 0.55) + s * w * 0.6, lerp(y, Y, 0.45 + t * 0.62), w, r * 0.2, s * 0.5, 0, 7);
        c.fill();
      }
    }
    return;
  }
  const [lit, deep, eye, n, w] = {
    1: ['#fff0a0', '#eebf45', '#c98a1e', 5, 0.46],
    2: ['#ffc4dc', '#ee7fae', '#ffd75a', 7, 0.36],
    4: ['#a9c4ff', '#5b7df0', '#3a3f9c', 8, 0.28],
  }[kind];
  if (r < 4.5) {
    c.fillStyle = deep;
    c.beginPath();
    c.ellipse(X, Y, r * 0.8, r * 0.62, 0, 0, 7);
    c.fill();
    c.fillStyle = lit;
    c.beginPath();
    c.ellipse(X - r * 0.1, Y - r * 0.16, r * 0.58, r * 0.4, 0, 0, 7);
    c.fill();
    return;
  }
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + b * 3,
      dx = Math.cos(a),
      dy = Math.sin(a) * 0.72;
    c.fillStyle = mix(lit, deep, clamp(0.45 + dy * 0.8));
    c.beginPath();
    c.ellipse(X + dx * r * 0.58, Y + dy * r * 0.58, r * 0.56, r * w, Math.atan2(dy, dx), 0, 7);
    c.fill();
  }
  c.fillStyle = eye;
  c.beginPath();
  c.ellipse(X, Y, r * 0.26, r * 0.2, 0, 0, 7);
  c.fill();
}
// tussocks of long grass with seed heads, in drifts: they break up the lawn
function tussocks(c, view, edgeX) {
  const L = [];
  cells(view[0], view[1], 70, 14, (R, x0) => {
    for (let i = 0; i < 4; i++) {
      const x = x0 + R() * 70,
        y = 625 + Math.pow(R(), 0.8) * 520 - (x0 < -3500 ? (1 - R() * 0.9) * 200 : 0),
        a = R(),
        sd = Math.floor(R() * 1e6),
        den = smooth(-4500, -4000, x) * (1 - smooth(2700, 3300, x));
      if (
        a > den * smooth(0.45, 0.75, N2(x * 0.0036 + 77, y * 0.012 + 31)) ||
        y < crest(x) + 20 ||
        x < edgeX(y) + 30 ||
        onPath(x, y) < 1.6 ||
        inBush(x, y) ||
        Math.hypot((x - POND.x) / (POND.rx + 60), (y - POND.y) / (POND.ry + 34)) < 1
      )
        continue;
      L.push([y, x, sd]);
    }
  });
  L.sort((a, b) => a[0] - b[0]);
  for (const [y, x, sd] of L) {
    const R = rnd(sd),
      p = 0.35 + clamp((y - 600) / 340, -0.15, 1.4);
    c.fillStyle = 'rgba(6,78,58,.22)';
    c.beginPath();
    c.ellipse(x + 5 * p, y, 26 * p, 5 * p, 0, 0, 7);
    c.fill();
    for (let i = 0; i < 17; i++) {
      const u = (R() - 0.5) * 2,
        h = (17 + R() * 24) * p * (1 - Math.abs(u) * 0.35),
        bx = x + u * 13 * p,
        tx = bx + (u * 0.55 + (R() - 0.4) * 0.4) * h,
        w = (1.1 + R() * 0.9) * p,
        t = R();
      c.fillStyle = t < 0.4 ? '#8fd03a' : t < 0.75 ? '#4fae3e' : '#258a4a';
      c.beginPath();
      c.moveTo(bx - w, y + 1);
      c.quadraticCurveTo(bx - w * 0.6, y - h * 0.6, tx, y - h);
      c.quadraticCurveTo(bx + w * 0.9, y - h * 0.5, bx + w, y + 1);
      c.fill();
      if (i % 6 === 1) {
        c.strokeStyle = '#b5c95e';
        c.lineWidth = 0.9 * p;
        c.beginPath();
        c.moveTo(bx, y);
        c.quadraticCurveTo(bx - w * 0.3, y - h * 0.55, tx, y - h);
        c.stroke();
        c.fillStyle = '#d9d98a';
        for (let k = 0; k < 4; k++) {
          c.beginPath();
          c.ellipse(tx + (k % 2 ? 1 : -1) * 0.8 * p, y - h + k * 2.2 * p, 1.3 * p, 2.1 * p, 0.2, 0, 7);
          c.fill();
        }
      }
    }
  }
}
// the pond's shore: damp hollow, a thin sandy margin, the bank's lit lip on the far side
function pondBank(c) {
  const px = c.getTransform().a,
    ring = (kx, ky, dy = 0) =>
      Array.from({ length: 120 }, (_, i) => {
        const a = (i / 120) * 6.283,
          r = pondEdge(a);
        return [POND.x + Math.cos(a) * (POND.rx * r + kx), POND.y + dy + Math.sin(a) * (POND.ry * r + ky)];
      });
  c.save();
  c.filter = `blur(${11 * px}px)`;
  c.fillStyle = 'rgba(5,80,62,.6)';
  poly(c, ring(52, 22, 5));
  c.fill();
  c.filter = `blur(${2.5 * px}px)`;
  c.fillStyle = 'rgba(190,232,84,.42)';
  poly(c, ring(24, 11, -7));
  c.fill();
  c.fillStyle = '#2d8a46';
  poly(c, ring(21, 9, -2));
  c.fill();
  c.filter = `blur(${1.2 * px}px)`;
  c.fillStyle = '#6d7a5c';
  poly(c, ring(12, 5, 0));
  c.fill();
  c.fillStyle = '#b9ab7c';
  poly(c, ring(9, 3.4, 1.2));
  c.fill();
  c.fillStyle = '#23506a';
  poly(c, ring(3, 1, 0));
  c.fill();
  c.restore();
}
// small white daisies in drifts, all through the meadow, thinning toward the cliffs and the wood
// flowers gather in a few rich drifts; between them the grass is left alone
const drifts = (x, y) => 1.25 * smooth(0.44, 0.6, N2(x * 0.0021 + 40, y * 0.0045 + 11));
function flowers(c, view, edgeX) {
  const A = kitDaisy('Daisy with stem'),
    B = kitDaisy('Daisy on stalk'),
    L = [],
    dpr = c.getTransform().a;
  cells(view[0], view[1], 60, 9, (R, x0) => {
    for (let i = 0; i < 9; i++) {
      const x = x0 + R() * 60,
        y = 600 + Math.pow(R(), 0.8) * 580,
        d = N2(x * 0.0052 + 3, y * 0.012 + 70),
        a = R(),
        b = R(),
        den = smooth(-3700, -3100, x) * (1 - smooth(2700, 3350, x)) * drifts(x, y);
      if (
        y < crest(x) + 14 ||
        a > den * smooth(0.52, 0.8, d) * 1.1 ||
        onPath(x, y) < 1.4 ||
        Math.hypot((x - POND.x) / (POND.rx + 46), (y - POND.y) / (POND.ry + 26)) < 1
      )
        continue;
      if (Math.abs(x - fenceX(y)) < 26 && y > 600) continue;
      L.push([y, x, b]);
    }
  });
  cells(view[0], view[1], 60, 10, (R, x0) => {
    for (let i = 0; i < 26; i++) {
      const x = x0 + R() * 60,
        y = 600 + Math.pow(R(), 0.8) * 580 - (x0 < -3500 ? (1 - R() * 0.9) * 210 : 0),
        a = R(),
        b = R(),
        k = Math.floor(R() * 4),
        den = smooth(-4400, -3700, x) * (1 - smooth(2900, 3500, x)) * (k === 3 ? 0.7 + smooth(1500, 2900, x) : 1) * drifts(x, y);
      if (
        a > den * 1.2 * smooth(0.66, 0.84, N2(x * 0.0052 + k * 31 + 9, y * 0.011 + k * 17)) ||
        y < crest(x) + 12 ||
        x < edgeX(y) + 34 ||
        onPath(x, y) < 1.35 ||
        Math.hypot((x - POND.x) / (POND.rx + 46), (y - POND.y) / (POND.ry + 26)) < 1 ||
        Math.abs(x - fenceX(y)) < 20 ||
        inBush(x, y)
      )
        continue;
      L.push([y, x, b, k + 1]);
    }
  });
  L.sort((a, b) => a[0] - b[0]);
  for (const [y, x, b, kind] of L) {
    if (kind) {
      bloom(c, kind, x, y, 2.6 + clamp((y - 590) / 350, 0, 1.5) * 9.5 * (0.7 + b * 0.5), b);
      continue;
    }
    const r = 3 + clamp((y - 590) / 350, 0, 1.5) * 11 * (0.75 + b * 0.5);
    if (r < 6.5) {
      c.strokeStyle = 'rgba(40,130,60,.8)';
      c.lineWidth = 0.9;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 0.5, y - r * 1.7);
      c.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 6.283 + b;
        c.fillStyle = '#fbf8ec';
        c.beginPath();
        c.ellipse(x + 0.5 + Math.cos(a) * r * 0.42, y - r * 1.8 + Math.sin(a) * r * 0.36, r * 0.36, r * 0.26, a, 0, 7);
        c.fill();
      }
      c.fillStyle = '#f7c23a';
      c.beginPath();
      c.arc(x + 0.5, y - r * 1.8, r * 0.26, 0, 7);
      c.fill();
      continue;
    }
    const s = Math.round((r / 80) * 60) / 60 || 1 / 60;
    renderElement(c, r >= 11 ? A : B, { x, y: y + (650 - 374) * s * 0.2, size: s, dpr });
  }
}
// ---- the fence: split rails on posts, running from close by up over the hill, every measure shrinking toward one far point
const CREST_LINE = curve(CREST, 10);
export function paintFence(c, part) {
  const P = fencePosts(),
    px = c.getTransform().a,
    L = P.filter((p) => (part === 'a' ? p.y >= FENCE.at - 1 && p.y < 800 : part === 'b' ? p.y >= 800 : p.y <= FENCE.at + 26));
  const board = (a, b, ha, hb, R) => {
    // one rail between two posts, at heights ha/hb with thickness by size
    const t0 = a.h * 0.115,
      t1 = b.h * 0.115,
      pts = [
        [a.x, a.y - ha - t0 / 2],
        [lerp(a.x, b.x, 0.5), lerp(a.y - ha - t0 / 2, b.y - hb - t1 / 2, 0.5) + a.h * 0.008 * (R() - 0.3)],
        [b.x, b.y - hb - t1 / 2],
        [b.x, b.y - hb + t1 / 2],
        [lerp(a.x, b.x, 0.5), lerp(a.y - ha + t0 / 2, b.y - hb + t1 / 2, 0.5)],
        [a.x, a.y - ha + t0 / 2],
      ];
    const y0 = Math.min(...pts.map((p) => p[1])),
      y1 = Math.max(...pts.map((p) => p[1]));
    c.fillStyle = vg(c, [
      [y0, '#e0a56a'],
      [lerp(y0, y1, 0.5), '#a96b43'],
      [y1 + 0.1, '#5d3540'],
    ]);
    poly(c, pts);
    c.fill();
    c.save();
    poly(c, pts);
    c.clip();
    for (let i = 0; i < 7; i++) {
      const u = R(),
        q = R();
      c.strokeStyle = q < 0.5 ? 'rgba(255,222,160,.4)' : 'rgba(62,26,42,.35)';
      c.lineWidth = Math.max(0.4, a.h * 0.007);
      c.beginPath();
      c.moveTo(a.x, a.y - ha + (u - 0.5) * t0);
      c.lineTo(b.x, b.y - hb + (u - 0.5 + (R() - 0.5) * 0.3) * t1);
      c.stroke();
    }
    c.restore();
    c.strokeStyle = 'rgba(255,232,176,.75)';
    c.lineWidth = Math.max(0.5, a.h * 0.012);
    c.beginPath();
    c.moveTo(...pts[0]);
    c.lineTo(...pts[2]);
    c.stroke();
  };
  // its shadow on the grass
  c.save();
  c.filter = `blur(${2 * px}px)`;
  for (const p of L) {
    if (p.over) continue;
    c.fillStyle = 'rgba(4,58,52,.3)';
    poly(c, [
      [p.x - p.h * 0.06, p.y],
      [p.x + p.h * 0.06, p.y + p.h * 0.02],
      [p.x + p.h * 0.62, p.y + p.h * 0.17],
      [p.x + p.h * 0.5, p.y + p.h * 0.17],
    ]);
    c.fill();
  }
  c.restore();
  for (let i = 0; i < L.length; i++) {
    const p = L[i],
      q = L[i + 1],
      R = rnd(p.i * 97 + 5),
      w = p.h * 0.15 * (p.gate ? 1.35 : 1),
      h = p.h * (p.gate ? 1.14 : 1),
      ln = (R() - 0.5) * p.h * 0.03;
    // beyond the top of the hill only what rises above the grass is seen
    if (p.over) {
      c.save();
      c.beginPath();
      c.moveTo(-3000, 0);
      for (let x = -3000; x <= -2300; x += 10) c.lineTo(x, yAt(CREST_LINE, x) + 1.5);
      c.lineTo(-2300, 0);
      c.clip();
    }
    // rails to the next (nearer) post, unless the gate stands open there
    if (q && !(p.gate && q.gate)) for (const f of [0.34, 0.6, 0.86]) board(p, q, p.h * f, q.h * f, rnd(p.i * 31 + f * 100));
    const S = [
      [p.x - w * 0.55, p.y + p.h * 0.015],
      [p.x - w * 0.5 + ln, p.y - h + w * 0.16],
      [p.x - w * 0.2 + ln, p.y - h - w * 0.1],
      [p.x + w * 0.28 + ln, p.y - h - w * 0.06],
      [p.x + w * 0.5 + ln, p.y - h + w * 0.2],
      [p.x + w * 0.55, p.y + p.h * 0.02],
    ];
    c.fillStyle = hg(c, p.x - w * 0.55, p.x + w * 0.55, [
      [0, '#eab478'],
      [0.3, '#bd7c4c'],
      [0.7, '#84503c'],
      [1, '#4d2c3c'],
    ]);
    poly(c, S);
    c.fill();
    c.save();
    poly(c, S);
    c.clip();
    for (let n = 0; n < 9; n++) {
      const u = R() - 0.5;
      c.strokeStyle = R() < 0.4 ? 'rgba(255,224,164,.45)' : 'rgba(58,24,40,.38)';
      c.lineWidth = Math.max(0.4, p.h * 0.008);
      c.beginPath();
      c.moveTo(p.x + u * w, p.y);
      c.quadraticCurveTo(p.x + u * w + (R() - 0.5) * w * 0.3, p.y - h * 0.5, p.x + u * w * 0.95 + ln, p.y - h * (0.3 + R() * 0.8));
      c.stroke();
    }
    const g = c.createLinearGradient(0, p.y - p.h * 0.35, 0, p.y);
    g.addColorStop(0, 'rgba(10,60,54,0)');
    g.addColorStop(1, 'rgba(10,60,54,.5)');
    c.fillStyle = g;
    c.fillRect(p.x - w, p.y - p.h * 0.35, w * 2, p.h * 0.4);
    c.restore();
    c.fillStyle = '#f3cd94';
    c.beginPath();
    c.ellipse(p.x + ln, p.y - h + w * 0.02, w * 0.42, w * 0.15, 0, 0, 7);
    c.fill();
    if (p.over) {
      c.restore();
      continue;
    }
    for (let n = 0; n < 9; n++) {
      const gx = p.x + (R() - 0.5) * w * 2.6,
        gh = p.h * (0.05 + R() * 0.12);
      c.strokeStyle = R() < 0.5 ? '#8fcf38' : '#3b9a40';
      c.lineWidth = Math.max(0.5, p.h * 0.014);
      c.beginPath();
      c.moveTo(gx, p.y + p.h * 0.03);
      c.quadraticCurveTo(gx, p.y - gh * 0.4, gx + (R() - 0.5) * gh, p.y - gh);
      c.stroke();
    }
  }
}
// bushes in small company, never alone: [x, foot y, size, kind (0 plain, 1 hawthorn, 2 wild rose, 3 hydrangea, 4 gorse)]
const BUSHES = [
  [-3190, 668, 22, 4],
  [-3130, 672, 34, 1],
  [-3062, 668, 20, 0],
  [-2966, 650, 22, 4],
  [-2040, 672, 26, 0],
  [-1978, 680, 36, 2],
  [-1905, 682, 24, 0],
  [-1212, 668, 26, 1],
  [-1160, 676, 18, 0],
  [-262, 716, 34, 3],
  [-196, 722, 24, 0],
  [-148, 716, 18, 2],
  [1392, 668, 20, 0],
  [1448, 680, 30, 3],
  [1524, 692, 42, 0],
  [1812, 690, 24, 2],
  [1766, 688, 16, 0],
  [1984, 698, 26, 1],
  [2036, 704, 18, 0],
  [2330, 668, 24, 2],
  [2384, 672, 16, 0],
  [2780, 652, 34, 0],
  [2846, 662, 48, 1],
  [2920, 672, 34, 0],
];

const inBush = (x, y) => BUSHES.some(([a, b, r]) => Math.abs(x - a) < r * 2 && y < b + 6 && y > b - r * 2.6);
function paintMain(c, view) {
  const [v0, v1] = view;
  let edge = null;
  const E = [];
  const edgeX = (y) => (edge ? yAt(E, y) : -9999);
  if (v1 < -4700) {
    paintCoast(c, false, () => {});
    return;
  } // open sea
  if (v0 < -3300)
    paintCoast(c, false, (e) => {
      edge = e.map(([x, y]) => [x + CX, y]);
      let top = -1;
      for (const [x, y] of edge)
        if (y > top) {
          E.push([y, x]);
          top = y;
        }
      c.save();
      c.translate(-CX, 0);
      ground(c, { edge });
      grass(c, view, edgeX);
      c.restore();
    });
  else {
    ground(c, {});
    grass(c, view, edgeX);
  }
  paintPath(c);
  if (v0 < -3300) paintLighthouse(c);
  for (const [x, y, r, kind] of BUSHES)
    if (x + r * 3 > v0 && x - r * 3 < v1) bushy(c, x, y, r * 1.2, smooth(1800, 3200, x) * 0.3 + 0.04, Math.round(x), kind);
  if (v0 < POND.x + 560 && v1 > POND.x - 560) pondBank(c);
  if (v0 < -1800 && v1 > -2800) paintFence(c, 'far');
  tussocks(c, view, edgeX);
  flowers(c, view, edgeX);
  if (v1 > 2512)
    paintWood(c, 'front', view, {
      crest,
      onPath,
      path: (k) => {
        k.save();
        k.beginPath();
        k.rect(2960, 0, 5000, 1400);
        k.clip();
        paintPath(k);
        k.restore();
      },
    });
}
// ---- the distance
const VILLAGE = kitVillage();
VILLAGE.layers = VILLAGE.layers.filter((l) => l.name !== 'Bushes');
VILLAGE.name = 'Village without bushes';
// the hills, each range a layer of its own (which: 'hillsb' far, 'hillsa' nearer, 'mid' nearest with the village)
function paintHills(c, view, which) {
  const p = PAR[which],
    px = c.getTransform().a,
    sink = (x) => 200 * (1 - smooth(-4300 * p, -3500 * p, x)),
    W = (x) => x / p,
    back = (x) => 552 - 62 * N1(W(x) * 0.0013 + 5) + 34 * N1(W(x) * 0.0042 + 1),
    among = (x) => 566 - 50 * N1(W(x) * 0.0017 + 40) + 34 * N1(W(x) * 0.0046 + 9);
  const line = (f, d = 0) => {
    const A = [[-7960, 1000]];
    for (let x = -7960; x <= 8800; x += 10) A.push([x, f(x) + d + sink(x)]);
    A.push([8800, 1000]);
    return A;
  };
  // a tree on a far hill: one leafy body on a short stem; poplars are tall flames
  const tree = (x, y, r, cols, tall) => {
    const S = rnd(Math.round(x * 3) + 90001),
      dab = (X, Y, q, k) => {
        c.fillStyle = k < 0.35 ? cols[0] : k < 0.72 ? cols[1] : cols[2];
        c.beginPath();
        c.ellipse(X, Y, q, q * 0.72, 0, 0, 7);
        c.fill();
      };
    c.fillStyle = '#0b3f5c';
    c.fillRect(x - r * 0.1, y - r * 0.7, r * 0.2, r * 0.7 + 3);
    c.fillStyle = 'rgba(4,46,66,.3)';
    c.beginPath();
    c.ellipse(x + r * 0.5, y + 1, r * 1.1, r * 0.16, 0, 0, 7);
    c.fill();
    if (tall) {
      const h = r * 3.7,
        w = r * 0.62;
      c.fillStyle = cols[2];
      c.beginPath();
      c.moveTo(x, y - h);
      c.bezierCurveTo(x + w * 1.1, y - h * 0.62, x + w * 1.25, y - h * 0.16, x, y - h * 0.1);
      c.bezierCurveTo(x - w * 1.25, y - h * 0.16, x - w * 1.1, y - h * 0.62, x, y - h);
      c.fill();
      for (let i = 0; i < 46; i++) {
        const t = i / 46,
          v = 0.13 + t * 0.83,
          u = S() * 2 - 1,
          W = w * 0.86 * Math.sin(Math.PI * Math.pow(1 - v, 0.62)) + 0.5;
        dab(x + u * W, y - h * v, r * 0.15, clamp(0.45 + u * 0.5 + (S() - 0.5) * 0.5));
      }
      return;
    }
    const B = [
      [-0.6, 0.95, 0.5],
      [0.62, 0.93, 0.5],
      [0, 0.95, 0.62],
      [-0.32, 1.45, 0.52],
      [0.34, 1.4, 0.5],
      [0.02, 1.75, 0.46],
    ];
    c.fillStyle = cols[2];
    for (const [a, b, q] of B) {
      c.beginPath();
      c.arc(x + a * r, y - b * r, q * r, 0, 7);
      c.fill();
    }
    for (let i = 0; i < 84; i++) {
      const [a, b, q] = B[i % 6],
        A = i * 2.4 + S(),
        d = Math.sqrt(S()) * 0.95,
        u = Math.cos(A) * d,
        v = Math.sin(A) * d;
      dab(
        x + (a + u * q) * r,
        y - (b - v * q) * r,
        r * 0.13,
        clamp(0.5 + u * 0.3 + v * 0.45 + (a * 0.18 - (b - 1.2) * 0.35) + (S() - 0.5) * 0.35),
      );
    }
  };
  // small woods and single trees along a hill's line
  const trees = (f, seed, r0, r1, cols, den, dy) =>
    cells(view[0], view[1], 34, seed, (R, x0) => {
      const a = R(),
        x = x0 + R() * 30,
        r = lerp(r0, r1, R()),
        tall = R() < 0.24,
        d = R() * 7;
      if (a > den * smooth(0.42, 0.7, N1(x0 * 0.0042 + seed)) + 0.05) return;
      tree(x, f(x) + dy + d + sink(x), r, cols, tall);
    });
  // fields laid over a hill: strips running over its brow, a hedge between them, furrows in some
  const fields = (f, seed, deep, tones, hedge) => {
    c.save();
    poly(c, line(f, 3));
    c.clip();
    const n = 210;
    cells(view[0] - 400, view[1] + 400, n, seed, (R, x0) => {
      const jit = (i) => rnd(((i * 7919 + seed * 104729) >>> 0) + 3)() * 90,
        i = Math.round(x0 / n),
        a = x0 + jit(i),
        b = x0 + n + jit(i + 1),
        sk = (x) => (N1(x * 0.0019 + seed) - 0.5) * 620,
        S = (x, t) => [x + sk(x) * Math.pow(t, 0.62) - 40 * t * t, f(x) + sink(x) + t * deep],
        A = [],
        B = [];
      for (let k = 0; k <= 8; k++) {
        A.push(S(a, k / 8));
        B.unshift(S(b, k / 8));
      }
      const tone = tones[Math.floor(R() * tones.length)],
        rows = R() < 0.45,
        hd = R();
      c.fillStyle = tone;
      poly(c, [...A, ...B]);
      c.fill();
      if (rows) {
        c.strokeStyle = 'rgba(190,240,190,.11)';
        c.lineWidth = 1.4;
        for (let k = 1; k < 13; k++) {
          const x = lerp(a, b, k / 13);
          c.beginPath();
          for (let t = 0; t <= 8; t++) c.lineTo(...S(x, t / 8));
          c.stroke();
        }
      }
      if (hd < 0.75) {
        const H = [];
        for (let t = 0, k = 0; t < 1; k++) {
          const [x, y] = S(a, t),
            r = (2 + t * 5.5) * (0.8 + 0.5 * N1(k * 0.7 + i * 3));
          H.push([x, y, r]);
          t += 0.004 + (r * 0.55) / deep;
        }
        c.fillStyle = 'rgba(4,46,66,.35)';
        for (const [x, y, r] of H) {
          c.beginPath();
          c.ellipse(x + r * 0.7, y + r * 0.75, r * 1.5, r * 0.5, 0, 0, 7);
          c.fill();
        }
        c.strokeStyle = c.fillStyle = hedge;
        c.lineCap = 'round';
        for (let k = 1; k < H.length; k++) {
          c.lineWidth = H[k][2] * 1.7;
          c.beginPath();
          c.moveTo(H[k - 1][0], H[k - 1][1]);
          c.lineTo(H[k][0], H[k][1]);
          c.stroke();
        }
        for (const [x, y, r] of H) {
          c.fillStyle = hedge;
          c.beginPath();
          c.arc(x, y - r * 0.3, r, 0, 7);
          c.fill();
          c.fillStyle = 'rgba(120,214,160,.34)';
          c.beginPath();
          c.ellipse(x - r * 0.25, y - r * 0.72, r * 0.62, r * 0.42, 0, 0, 7);
          c.fill();
        }
      }
    });
    c.restore();
  };
  const shade = (f, y0, y1, a) => {
    c.save();
    poly(c, line(f));
    c.clip();
    c.fillStyle = vg(c, [
      [y0, 'rgba(126,196,238,0)'],
      [y1, `rgba(126,200,236,${a})`],
    ]);
    c.fillRect(-7960, y0, 16760, 400);
    c.restore();
  };
  if (which === 'hillsb') {
    // the village: far off behind the crest, pale in the mist, a few windows still glimmering through it. Out of reach on purpose
    {
      const { x: vx, s } = VILLAGE_AT,
        w = 640 * s,
        y0 = back(vx + 60) + 12 - 560 * s;
      if (view[0] < vx + w + 40 && view[1] > vx - 40) {
        onLayer(c, (o) => {
          lamplit(() => {
            for (const n of [0, 1]) renderElement(o, VILLAGE, { x: vx, y: y0, size: s, dpr: px });
          });
          o.globalCompositeOperation = 'source-atop';
          o.fillStyle = vg(o, [
            [y0 + 120 * s, 'rgba(88,136,210,.52)'],
            [y0 + 400 * s, 'rgba(104,160,222,.70)'],
            [y0 + 560 * s, 'rgba(126,186,230,.95)'],
          ]);
          o.fillRect(vx - 40, y0 - 40, w + 80, 700 * s + 80);
          o.globalCompositeOperation = 'source-over';
        });
      }
    }
    trees(back, 21, 8, 14, ['#62aed0', '#3a86b0', '#2a6e9c'], 0.8, 4);
    c.fillStyle = '#6fc4cc';
    poly(c, line(back));
    c.fill();
    c.fillStyle = vg(c, [
      [490, '#4aa3b8'],
      [620, '#3189a8'],
      [760, '#1f6c90'],
    ]);
    poly(c, line(back, 3));
    c.fill();
    fields(back, 41, 90, ['rgba(110,200,190,.3)', 'rgba(20,92,132,.3)', 'rgba(80,176,170,.28)', 'rgba(140,214,180,.26)'], '#1a6284');
    shade(back, 520, 640, 0.66);
    return;
  }
  if (which === 'hillsa') {
    trees(among, 27, 10, 18, ['#4fb8b0', '#1f7f90', '#0f5a74'], 0.7, 5);
    c.fillStyle = '#6fd0b4';
    poly(c, line(among));
    c.fill();
    c.fillStyle = vg(c, [
      [510, '#36a398'],
      [620, '#1f8084'],
      [760, '#11606f'],
    ]);
    poly(c, line(among, 3));
    c.fill();
    fields(among, 43, 100, ['rgba(140,220,160,.3)', 'rgba(14,92,104,.32)', 'rgba(96,196,150,.3)', 'rgba(190,226,140,.24)'], '#136a72');
    shade(among, 540, 660, 0.5);
    return;
  }
  trees(midLine, 23, 13, 23, ['#58c49c', '#21887e', '#0d5a68'], 0.62, 6);
  // a windmill (its sails turn in the app)
  const mx = MILL.x * p;
  if (view[0] < mx + 200 && view[1] > mx - 200)
    (windmill(c, { x: mx, y: midLine(mx) + 7, h: MILL.h, hay: midLine(mx + 105) + 5 }),
      millTrim(c, { x: mx, y: midLine(mx) + 7, h: MILL.h }));
  c.fillStyle = '#86dba4';
  poly(c, line(midLine));
  c.fill();
  c.fillStyle = vg(c, [
    [530, '#3fb088'],
    [620, '#218a7c'],
    [760, '#0f6a70'],
  ]);
  poly(c, line(midLine, 3.4));
  c.fill();
  fields(
    midLine,
    47,
    130,
    ['rgba(170,226,120,.3)', 'rgba(12,96,96,.32)', 'rgba(110,204,128,.3)', 'rgba(30,132,110,.3)', 'rgba(222,226,130,.2)'],
    '#0f6c62',
  );
  shade(midLine, 590, 720, 0.26);
  if (view[0] < mx + 420 && view[1] > mx - 420) millYard(c, { x: mx, h: MILL.h }, midLine);
}
// ---- the foreground: dark plants along the bottom edge, the frame of the picture
function paintFront(c, view) {
  const p = PAR.front,
    top = (x) => 925 + 26 * (N1(x * 0.0024 + 8) - 0.5) + 30 * (N1(x * 0.008 + 2) - 0.5) + 420 * (1 - smooth(-3500 * p, -2900 * p, x)),
    px = c.getTransform().a;
  const A = [[-4500, 1400]];
  for (let x = -4500; x <= 14200; x += 8) A.push([x, top(x)]);
  A.push([14200, 1400]);
  c.fillStyle = vg(c, [
    [900, '#094a48'],
    [980, '#053540'],
    [BOT, '#032230'],
  ]);
  poly(c, A);
  c.fill();
  c.save();
  poly(c, A);
  c.clip();
  c.fillStyle = hg(c, 2700 * p, 3700 * p, [
    [0, 'rgba(4,28,52,0)'],
    [1, 'rgba(4,28,52,.5)'],
  ]);
  c.fillRect(2700 * p, 800, 11300, 500);
  c.restore();
  // three great trunks with their own crowns
  for (const g of GREAT) {
    const x = g.x * p;
    if (x + 640 < view[0] || x - 640 > view[1]) continue;
    bigTree(c, { ...g, x, top: -230, leaf: 0.24, grass: ['#2a8a58', '#0f6a52', '#0a4c4c'] });
    const R = rnd(g.seed * 91),
      L = [];
    for (let i = 0; i < 44; i++) {
      const a = R() * 6.283,
        d = Math.sqrt(R());
      L.push([x + g.lean + Math.cos(a) * d * (260 + 90 * R()), -175 + Math.sin(a) * d * 130 - (g.seed % 3) * 14, 44 + R() * 50]);
    }
    L.sort((q, r) => r[1] - q[1]);
    clumps(c, L, 0.3, false, g.seed);
  }
  cells(view[0], view[1], 40, 31, (R, x0) => {
    for (let i = 0; i < 30; i++) {
      const x = x0 + R() * 40,
        y = top(x) + 3 + R() * R() * 300,
        h = (12 + R() * 34) * (0.6 + 0.8 * N1(x * 0.01 + 7)),
        b = (R() - 0.45) * h * 0.8,
        w = 2 + R() * 3,
        wd = smooth(2700 * p, 3700 * p, x);
      c.fillStyle = mix(['#0f6a52', '#0a5a4e', '#1a7d52', '#084a4a'][Math.floor(R() * 4)], '#062a3c', wd * 0.55);
      if (x < -3150 * p) continue;
      c.beginPath();
      c.moveTo(x - w, y + 6);
      c.quadraticCurveTo(x - w * 0.4 + b * 0.2, y - h * 0.6, x + b, y - h);
      c.quadraticCurveTo(x + w * 0.9 + b * 0.3, y - h * 0.5, x + w, y + 6);
      c.fill();
    }
  });
  cells(view[0], view[1], 58, 33, (R, x0) => {
    for (let i = 0; i < 7; i++) {
      const x = x0 + R() * 58,
        y = top(x) + 6 + R() * 26,
        h = 24 + R() * 40,
        b = (R() - 0.4) * h * 0.9,
        a = R();
      if (x < -3150 * p || a > 0.75) continue;
      c.strokeStyle = a < 0.16 ? 'rgba(112,206,112,.6)' : 'rgba(38,142,96,.8)';
      c.lineWidth = 1.7;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x, y - h * 0.6, x + b, y - h);
      c.stroke();
    }
  });
  cells(view[0], view[1], 150, 35, (R, x0) => {
    const n = 1 + Math.floor(R() * 4),
      x1 = x0 + R() * 110,
      k = R(),
      go = R() < 0.62;
    for (let i = 0; i < n; i++) {
      const x = x1 + (i - n / 2) * 24 + R() * 14,
        y = top(x) + 34,
        h = 46 + R() * 40,
        r = 7.5 + R() * 4,
        u = x + (R() - 0.5) * 20;
      if (!go || x < -3050 * p || x > 3000 * p) continue;
      c.strokeStyle = '#1b7a55';
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x, y - h * 0.6, u, y - h);
      c.stroke();
      const [lit, deep] = k < 0.4 ? ['#b7c9ff', '#6a7fd8'] : k < 0.75 ? ['#f3b9dc', '#b0649f'] : ['#f6f0dc', '#a9b6c8'];
      for (let q = 0; q < 7; q++) {
        const a = (q / 7) * 6.283 + i,
          dx = Math.cos(a),
          dy = Math.sin(a) * 0.75;
        c.fillStyle = mix(lit, deep, clamp(0.45 + dy * 0.75));
        c.beginPath();
        c.ellipse(u + dx * r * 0.62, y - h + dy * r * 0.62, r * 0.58, r * 0.34, Math.atan2(dy, dx), 0, 7);
        c.fill();
      }
      c.fillStyle = '#ffd75a';
      c.beginPath();
      c.ellipse(u, y - h, r * 0.3, r * 0.24, 0, 0, 7);
      c.fill();
    }
  });
  // broad-leaved plants and ferns in groups, with room between them
  cells(view[0], view[1], 330, 37, (R, x0) => {
    const x = x0 + R() * 300;
    if (x < -3050 * p || R() < 0.3) return;
    const y = top(x) + 26,
      wood = x > 3150 * p,
      s = 0.8 + R() * 0.5,
      fr = R() < 0.55;
    if (wood || fr) {
      if (!wood) {
        for (let i = 0; i < 3; i++) fern(c, x + (i - 1) * 62 * s, y + 24, (78 + R() * 40) * s, R, 0.3 + i * 0.12);
        return;
      }
      for (let i = 0; i < 2; i++) fern(c, x + i * 90 * s, y + 26, (120 + R() * 50) * s, R, 0.55);
      return;
    }
    for (let i = 0; i < 8; i++) {
      const a = -1.25 + i * 0.36 + (R() - 0.5) * 0.12,
        l = (92 - Math.abs(a) * 22) * s * (0.85 + R() * 0.3),
        ex = x + Math.sin(a) * l,
        ey = y + 8 - Math.cos(a) * l,
        nx = Math.cos(a) * l * 0.17,
        ny = Math.sin(a) * l * 0.17,
        mx = (x + ex) / 2,
        my = (y + 8 + ey) / 2;
      c.fillStyle = mix('#138058', '#07434a', Math.abs(a) * 0.5 + (i % 2) * 0.2);
      c.beginPath();
      c.moveTo(x, y + 14);
      c.quadraticCurveTo(mx - nx, my - ny, ex, ey);
      c.quadraticCurveTo(mx + nx, my + ny, x, y + 14);
      c.fill();
      c.strokeStyle = 'rgba(96,190,110,.5)';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(x, y + 10);
      c.quadraticCurveTo(mx - nx * 0.1, my, ex, ey);
      c.stroke();
    }
  });
}
// x0 and n cover what each layer shows from the leftmost view to the rightmost and in the widest one; w = width of a tile
export const LAYERS = {
  high: { p: PAR.high, x0: -7942, n: 10, w: 1672, y0: 60, y1: 800, k: 1, paint: paintHigh },
  low: { p: PAR.low, x0: -7942, n: 10, w: 1672, y0: 180, y1: 800, k: 1, paint: paintLow },
  mounts: { p: PAR.mounts, x0: -7942, n: 10, w: 1672, y0: 140, y1: 820, k: 1.25, paint: paintMountains },
  hillsb: { p: PAR.hillsb, x0: -7942, n: 10, w: 1672, y0: 380, y1: 840, k: 1.25, paint: (c, v) => paintHills(c, v, 'hillsb') },
  hillsa: { p: PAR.hillsa, x0: -7942, n: 10, w: 1672, y0: 380, y1: 850, k: 1.25, paint: (c, v) => paintHills(c, v, 'hillsa') },
  mid: { p: PAR.mid, x0: -7524, n: 19, w: 836, y0: 380, y1: 860, k: 1.5, paint: (c, v) => paintHills(c, v, 'mid') },
  wood: {
    p: PAR.wood,
    x0: 2508,
    n: 7,
    w: 836,
    y0: -420,
    y1: 760,
    k: 1.5,
    paint: (c, v) => {
      const p = PAR.wood;
      c.scale(p, 1);
      paintWood(c, 'back', [v[0] / p, v[1] / p], { crest, onPath });
    },
  },
  peak: { p: 1, x0: 7000, n: 4, rows: 4, w: 967, h: 978, y0: -2702, y1: 1210, k: 2, paint: paintHighMountain },
  main: { p: 1, x0: -7524, n: 20, w: 836, y0: -820, y1: BOT, k: 2, paint: paintMain },
  front: { p: PAR.front, x0: -4400, n: 22, w: 836, y0: -420, y1: BOT, k: 1.5, paint: paintFront },
};
