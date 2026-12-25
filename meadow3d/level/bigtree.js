// The standing trees of the wood. Each one is grown from its own numbers: kind of tree, how it leans and wanders, where it
// forks, how every limb bends and branches again. No two share a shape; limbs grow out of the wood and end in the leaves.
import { warm } from './night.js';
import { rnd, lerp, clamp, smooth, mix, rgba, vg, hg, poly, curve, N1, curl } from './wilds.js';
import { footGrass, leafMass } from './props.js';
// colours: lit edge, light, body, shade, deep; strand light and dark
const WOODS = {
  oak: ['#dca068', '#b0744a', '#7c4a36', '#4c2c3a', '#2b1c3a', '#efbd84', '#26152e'],
  redwood: ['#f0a070', '#c86a48', '#92443a', '#592a3c', '#321c3c', '#ffbd8c', '#33142e'],
  beech: ['#cfd6cc', '#9aa9a8', '#6b7d88', '#43536f', '#28335a', '#e8eee0', '#2c3a5e'],
  birch: ['#fffdf4', '#e9eae8', '#c3cad8', '#8492b6', '#4d5a8c', '#ffffff', '#2a2c4c'],
  pine: ['#e0a27c', '#b06c54', '#7d4a4a', '#503248', '#2f2142', '#f3c09a', '#29162f'],
  olive: ['#cdbf86', '#9b8f5e', '#6b6a4c', '#434a4a', '#263246', '#e6dba4', '#1f2636'],
};
export function bigTree(c, o, mask) {
  const { x, foot, w } = o,
    R = rnd(o.seed),
    top = o.top ?? -30,
    hz = o.haze || 0,
    px = c.getTransform().a,
    C = WOODS[o.kind || 'oak'].map((h) => mix(mix(h, '#3d5fa6', Math.min(0.8, hz * 1.2)), o.fog || '#2c7f98', hz * 0.75)),
    Ht = foot - top;
  const a1 = o.lean || 0,
    w1 = (R() - 0.5) * 0.9 * (o.twist || 0.5),
    w2 = (R() - 0.5) * 0.5 * (o.twist || 0.5),
    f1 = 2.2 + R() * 2,
    f2 = 5 + R() * 3,
    p1 = R() * 6,
    p2 = R() * 6,
    bul = Array.from({ length: 4 }, () => [R(), 0.05 + R() * 0.07, (R() - 0.3) * 0.16, R() < 0.5 ? -1 : 1]);
  const mid = (t) => x + a1 * t * t + w * (w1 * (Math.sin(t * f1 + p1) - Math.sin(p1)) + w2 * (Math.sin(t * f2 + p2) - Math.sin(p2))),
    base = (t) => w * 0.5 * (1 - 0.36 * t) * (1 + 0.62 * Math.exp(-t * 15)),
    hl = (t, s) => {
      let k = base(t) * (1 + 0.035 * Math.sin(t * 23 + p1 * s));
      for (const [q, r, a, d] of bul) if (d === s) k *= 1 + a * Math.exp(-Math.pow((t - q) / r, 2));
      return k;
    },
    Y = (t) => lerp(foot, top, t);
  const n = 40,
    L = [],
    Q = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    L.push([mid(t) - hl(t, -1), Y(t)]);
    Q.unshift([mid(t) + hl(t, 1), Y(t)]);
  }
  // roots: tapering toes that grow out of the flare and dive into the ground
  const toes = [];
  {
    const m = o.roots ?? 5;
    for (let i = 0; i < m; i++) {
      const u = lerp(-1, 1, (i + 0.5 + (R() - 0.5) * 0.4) / m),
        l = w * (0.34 + R() * 0.42) * (0.6 + Math.abs(u)),
        h = w * (0.55 + R() * 0.5),
        r = w * (0.15 + R() * 0.06),
        x0 = x + u * w * 0.5,
        P = curve(
          [
            [x0 - u * w * 0.12, foot - h],
            [x0 + u * w * 0.06, foot - h * 0.4],
            [x0 + u * l * 0.6, foot - w * 0.02],
            [x0 + u * l * 1.25, foot + w * (0.1 + R() * 0.05)],
          ],
          6,
        ),
        A = [],
        B = [];
      P.forEach(([a, b], j) => {
        const k = r * (1 - j / P.length) + 0.4;
        A.push([a - k, b - k * 0.4]);
        B.unshift([a + k, b + k * 0.5]);
      });
      toes.push({ u, s: [...A, ...B] });
    }
    toes.sort((a, b) => Math.abs(b.u) - Math.abs(a.u));
  }
  const shape = [...L, ...Q, [x + w * 0.5, foot + w * 0.07], [x, foot + w * 0.1], [x - w * 0.5, foot + w * 0.06]];
  // limbs: [height 0..1, side, length, rise, thickness]; each bends its own way and forks again
  const limbs = [],
    ends = [];
  const grow = (x0, y0, a, len, r, d) => {
    const k = 5,
      P = [[x0, y0]];
    let A = a,
      X = x0,
      V = y0;
    const bend = (R() - 0.35) * 0.5,
      wig = R() * 6;
    for (let i = 1; i <= k; i++) {
      A += (bend + 0.34 * Math.sin(i * 1.9 + wig)) * (Math.cos(a) > 0 ? -1 : 1) * 0.55;
      X += (Math.cos(A) * len) / k;
      V += (Math.sin(A) * len) / k;
      P.push([X, V]);
    }
    const S = curve(P, 5),
      U = [],
      D = [];
    S.forEach(([u, v], i) => {
      const q = S[Math.min(S.length - 1, i + 1)],
        z = S[Math.max(0, i - 1)],
        l = Math.hypot(q[0] - z[0], q[1] - z[1]) || 1,
        t = i / (S.length - 1),
        h = r * (1 - 0.72 * t) * (d ? 1 : 1 + 0.75 * Math.exp(-t * 9));
      U.push([u + ((q[1] - z[1]) / l) * h, v - ((q[0] - z[0]) / l) * h]);
      D.unshift([u - ((q[1] - z[1]) / l) * h, v + ((q[0] - z[0]) / l) * h]);
    });
    limbs.push({ s: [...U, ...D], U, D, r });
    if (d < 2) {
      const m = d ? 1 : 2 + (R() < 0.5 ? 1 : 0);
      for (let i = 0; i < m; i++) {
        const t = 0.42 + ((i + R() * 0.7) / m) * 0.5,
          p = S[Math.floor(t * (S.length - 1))],
          sg = i % 2 ? 1 : -1;
        grow(p[0], p[1], A + sg * (0.45 + R() * 0.5), len * (0.34 + R() * 0.24), r * (1 - 0.72 * t) * 0.72, d + 1);
      }
    }
    ends.push([X, V, d]);
  };
  for (const [t, s, len, rise, th] of o.limbs || [])
    grow(mid(t) + s * base(t) * 0.35, Y(t), s > 0 ? -rise : -Math.PI + rise, len, w * (th || 0.2), 0);
  if (mask) {
    c.fillStyle = '#fff';
    for (const l of limbs) {
      poly(c, l.s);
      c.fill();
    }
    for (const q of toes) {
      poly(c, q.s);
      c.fill();
    }
    poly(c, shape);
    c.fill();
    return;
  }
  if (hz < 0.6) {
    c.save();
    c.filter = `blur(${w * 0.07 * px}px)`;
    c.fillStyle = `rgba(6,18,54,${0.5 * (1 - hz)})`;
    c.beginPath();
    c.ellipse(x + w * 0.6, foot + w * 0.08, w * 1.6, w * 0.16, 0.03, 0, 7);
    c.fill();
    c.restore();
  }
  // leaves behind the limbs, then limbs, then leaves over their ends
  const tone = (o.leaf ?? 0.2) + hz * 0.5,
    blue = (h) => mix(mix(h, '#17707e', clamp(tone * 0.8)), o.fog || '#2c7f98', hz * 0.5),
    lf = (list, sd) => {
      c.fillStyle = blue('#14604a');
      for (const [X, V, q] of list) {
        c.beginPath();
        c.arc(X, V, q * 0.9, 0, 7);
        c.fill();
      }
      leafMass(c, list, clamp(w * 0.05, 2.2, 6), blue, rnd(sd));
    },
    back = [],
    front = [];
  for (const [X, V, d] of ends) {
    const q = Math.max(15, w * (0.36 - d * 0.05) * (0.8 + R() * 0.4));
    back.push([X + (R() - 0.5) * q, V - q * 0.7, q * 1.15]);
    front.push([X - q * 0.7, V - q * 0.05, q * 0.72], [X + q * 0.55, V + q * 0.02, q * 0.8], [X + q * 0.05, V + q * 0.25, q * 0.6]);
  }
  if (!o.bare) lf(back, o.seed + 1);
  const orient = (P) => {
    let a = 0;
    for (let i = 0; i < P.length; i++) {
      const p = P[i],
        q = P[(i + 1) % P.length];
      a += p[0] * q[1] - q[0] * p[1];
    }
    return a < 0 ? P.slice().reverse() : P;
  };
  for (const l of limbs.slice().reverse()) {
    let a = 1e9,
      b = -1e9;
    for (const p of l.s) {
      a = Math.min(a, p[1]);
      b = Math.max(b, p[1]);
    }
    c.fillStyle = vg(c, [
      [a - 1, C[1]],
      [(a + b) / 2, C[2]],
      [b + 1, C[3]],
    ]);
    poly(c, l.s);
    c.fill();
    c.save();
    poly(c, l.s);
    c.clip();
    const E = l.U[2][1] < l.D[l.D.length - 3][1] ? l.U : l.D;
    c.strokeStyle = rgba(C[0], 0.75);
    c.lineWidth = l.r * 0.42;
    c.beginPath();
    E.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
    c.stroke();
    if (o.moss && l.r > 4) {
      c.strokeStyle = rgba(mix('#8fc93a', '#2c7f98', hz), 0.7 * o.moss);
      c.lineWidth = l.r * 0.7;
      {
        const S = rnd(Math.round(l.r * 97 + E[0][0]));
        c.fillStyle = c.strokeStyle;
        for (let i = 0; i < E.length * 7; i++) {
          const u = S() * (E.length - 1),
            q = Math.floor(u),
            [ax, ay] = E[q],
            [bx, by] = E[q + 1],
            n = N1(u * 0.55 + l.r);
          if (n < 0.45) {
            S();
            S();
            continue;
          }
          const s = l.r * (0.1 + 0.2 * S()) * (n + 0.25);
          c.globalAlpha = 0.55;
          c.beginPath();
          c.ellipse(
            lerp(ax, bx, u - q) + (S() - 0.5) * l.r * 0.3,
            lerp(ay, by, u - q) + S() * l.r * 0.42,
            s * 1.5,
            s,
            Math.atan2(by - ay, bx - ax),
            0,
            7,
          );
          c.fill();
        }
        c.globalAlpha = 1;
      }
    }
    c.restore();
  }
  if (!o.bare) lf(front, o.seed + 2);
  for (const { u, s } of toes) {
    c.fillStyle = u < 0 ? C[1] : C[3];
    if (Math.abs(u) < 0.5) c.fillStyle = C[2];
    poly(c, s);
    c.fill();
  }
  // the round of the trunk, slice by slice, so the light stays on its left side however it bends
  c.save();
  poly(c, shape);
  c.clip();
  const N = 60;
  for (let i = -3; i < N; i++) {
    const a = clamp(i / N),
      y0 = lerp(foot, top, i / N),
      y1 = lerp(foot, top, (i + 1) / N),
      m = mid(a),
      b = base(a);
    c.fillStyle = hg(c, m - b * 1.08, m + b * 1.1, [
      [0, C[0]],
      [0.13, C[1]],
      [0.42, C[2]],
      [0.76, C[3]],
      [1, C[4]],
    ]);
    c.fillRect(m - b * 2.4, y1 - 0.6, b * 4.8, y0 - y1 + 1.2);
  }
  c.restore();
  if (w < 13) return;
  c.save();
  c.beginPath();
  for (const pts of [shape, ...toes.map((q) => q.s)].map(orient)) {
    pts.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b)));
    c.closePath();
  }
  c.clip();
  const at = (u, t) => [mid(t) + base(t) * u, Y(t)];
  if (o.kind === 'birch') {
    for (let i = 0; i < (Ht / w) * 9; i++) {
      const t = R(),
        u = R() * 2 - 1,
        [X, V] = at(u, t),
        l = w * (0.05 + R() * R() * 0.3),
        h = w * (0.012 + R() * 0.024);
      c.fillStyle = rgba(R() < 0.75 ? C[6] : C[3], 0.3 + R() * 0.5);
      c.beginPath();
      c.ellipse(X, V, l, h, 0.05 * u, 0, 7);
      c.fill();
    }
    for (let i = 0; i < 9; i++) {
      const t = 0.04 + (i / 9) * 0.9 + R() * 0.05,
        u = (R() - 0.5) * 1.1,
        [X, V] = at(u, t),
        s = w * (0.05 + R() * 0.1);
      c.fillStyle = rgba(C[6], 0.85);
      c.beginPath();
      c.moveTo(X, V - s * 0.9);
      c.quadraticCurveTo(X - s * 0.3, V, X - s * 1.5, V + s * 0.6);
      c.quadraticCurveTo(X, V + s * 0.25, X + s * 1.5, V + s * 0.6);
      c.quadraticCurveTo(X + s * 0.3, V, X, V - s * 0.9);
      c.fill();
    }
    c.fillStyle = vg(c, [
      [foot - w * 1.1, rgba(C[6], 0)],
      [foot, rgba(C[6], 0.62)],
    ]);
    c.fillRect(x - w * 2, foot - w * 1.1, w * 4, w * 1.4);
  } else if (o.kind === 'beech') {
    c.filter = `blur(${w * 0.03 * px}px)`;
    for (let i = 0; i < 70; i++) {
      const t = R(),
        u = R() * 2 - 1,
        [X, V] = at(u, t),
        s = w * (0.05 + R() * 0.14);
      c.fillStyle = rgba(R() < 0.55 - u * 0.35 ? C[5] : C[6], 0.1 + R() * 0.2);
      c.beginPath();
      c.ellipse(X, V, s, s * (0.7 + R() * 1.6), 0, 0, 7);
      c.fill();
    }
    c.filter = 'none';
    for (let i = 0; i < 26; i++) {
      const t = R(),
        u = R() * 1.6 - 0.8,
        [X, V] = at(u, t),
        l = w * (0.12 + R() * 0.24);
      c.strokeStyle = rgba(C[6], 0.2 + R() * 0.22);
      c.lineWidth = w * 0.014;
      c.beginPath();
      c.moveTo(X - l, V);
      c.quadraticCurveTo(X, V + l * 0.24, X + l, V - l * 0.05);
      c.stroke();
    }
  } else if (o.kind === 'pine') {
    const rows = Math.round(Ht / (w * 0.42));
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < 5; i++) {
        const t = (j + R() * 0.7) / rows,
          u = -1 + (i + (j % 2) * 0.5 + 0.15 + R() * 0.2) * 0.42,
          [X, V] = at(u, Math.min(1, t)),
          a = w * (0.08 + R() * 0.05),
          b = w * (0.17 + R() * 0.12);
        c.fillStyle = rgba(R() < 0.6 - u * 0.4 ? C[5] : C[6], 0.16 + R() * 0.24);
        c.beginPath();
        c.roundRect(X - a, V - b, a * 2, b * 2, a * 0.7);
        c.fill();
        c.strokeStyle = rgba(C[6], 0.42);
        c.lineWidth = w * 0.016;
        c.stroke();
      }
  } else {
    // long strands that follow the wood round its bulges, deep furrows between them
    const cnt = Math.round(16 + w * 0.42);
    for (let i = 0; i < cnt; i++) {
      const u = -0.97 + (1.94 * (i + R())) / cnt,
        t0 = R() * 0.8,
        t1 = Math.min(1, t0 + 0.1 + R() * 0.38),
        bw = w * (0.01 + R() * 0.036),
        lit = R() < 0.55 - u * 0.42,
        spin = (o.spiral || 0) * 2.4,
        A = [],
        B = [];
      for (let k = 0; k <= 12; k++) {
        const t = lerp(t0, t1, k / 12),
          e = Math.sin((Math.PI * k) / 12) * bw,
          v = clamp(u + spin * (t - t0) + 0.06 * Math.sin(t * 28 + i), -1, 1),
          [X, V] = at(v, t);
        A.push([X - e, V]);
        B.unshift([X + e, V]);
      }
      c.fillStyle = lit ? rgba(C[5], 0.18 + R() * 0.32) : rgba(C[6], 0.22 + R() * 0.34);
      poly(c, [...A, ...B]);
      c.fill();
    }
  }
  // knots, and a hollow somebody could live in
  for (let i = 0; i < (o.knots ?? 2); i++) {
    const t = 0.16 + R() * 0.66,
      u = (R() - 0.5) * 0.9,
      [X, V] = at(u, t),
      s = w * (0.07 + R() * 0.06);
    for (const [k, col, a] of [
      [1.7, C[5], 0.4],
      [1.3, C[3], 0.8],
      [0.9, C[2], 0.9],
      [0.5, C[6], 0.95],
    ]) {
      c.fillStyle = rgba(col, a);
      c.beginPath();
      c.ellipse(X, V, s * k * 0.8, s * k * 1.1, 0.15, 0, 7);
      c.fill();
    }
  }
  // an old trunk's one great knot, grown into a curl
  if (o.curl) {
    const [X, V] = at(o.curl[1] ?? 0, o.curl[0]),
      s = w * (o.curl[2] || 0.26);
    c.filter = `blur(${w * 0.02 * px}px)`;
    c.fillStyle = rgba(C[3], 0.55);
    c.beginPath();
    c.ellipse(X, V, s * 1.25, s * 1.12, 0, 0, 7);
    c.fill();
    c.filter = 'none';
    curl(c, X + w * 0.012, V + w * 0.014, s, rgba(C[6], 0.75), w * 0.062, 1);
    curl(c, X, V, s, rgba(C[1], 0.9), w * 0.036, 1);
  }
  if (o.moss) {
    c.filter = `blur(${w * 0.008 * px}px)`;
    const m = Math.min(900, Math.round(800 * o.moss));
    for (let i = 0; i < m; i++) {
      const t = Math.pow(R(), 2.6) * 0.5,
        u = -1 + R() * (1.1 + 0.7 * Math.exp(-t * 14)),
        [X, V] = at(u, t),
        s = w * (0.012 + R() * 0.03) * (1.25 - t);
      if (N1(u * 3 + p1 + t * 7) < 0.3 + t * 0.7) continue;
      c.fillStyle = rgba(mix(R() < 0.5 - u * 0.4 ? '#a9d63e' : R() < 0.5 ? '#5da636' : '#2a7040', '#2c7f98', hz * 0.8), 0.3 + R() * 0.35);
      c.beginPath();
      c.ellipse(X, V, s, s * (1.1 + R() * 1.2), 0, 0, 7);
      c.fill();
    }
    c.filter = 'none';
  }
  if (o.hollow) {
    const [X, V] = at(-0.06, o.hollow),
      a = w * 0.2,
      b = w * 0.36;
    for (const [k, col] of [
      [1.42, rgba(C[5], 0.55)],
      [1.2, C[3]],
      [1, '#0a0c26'],
    ]) {
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(X, V - b * k);
      c.bezierCurveTo(X + a * 1.3 * k, V - b * 0.6 * k, X + a * k, V + b * k, X, V + b * 0.92 * k);
      c.bezierCurveTo(X - a * 1.1 * k, V + b * 0.9 * k, X - a * 1.2 * k, V - b * 0.5 * k, X, V - b * k);
      c.fill();
    }
    if (o.eyes)
      for (const s of [-1, 1]) {
        warm(() => {
          c.fillStyle = '#ffe27a';
        });
        c.beginPath();
        c.arc(X + s * a * 0.36, V + b * 0.12, a * 0.25, 0, 7);
        c.fill();
        c.fillStyle = '#141736';
        c.beginPath();
        c.arc(X + s * a * 0.33, V + b * 0.14, a * 0.13, 0, 7);
        c.fill();
      }
  }
  {
    const g = c.createLinearGradient(0, 40, 0, 330);
    g.addColorStop(0, `rgba(8,30,66,${0.6 * (1 - hz)})`);
    g.addColorStop(1, 'rgba(8,30,66,0)');
    c.fillStyle = g;
    c.fillRect(x - w * 5, -40, w * 10, 380);
  }
  c.filter = `blur(${w * 0.012 * px}px)`;
  c.strokeStyle = rgba(C[0], 0.85);
  c.lineWidth = w * 0.05;
  c.beginPath();
  L.forEach(([X, V], i) => (i ? c.lineTo(X + w * 0.03, V) : c.moveTo(X + w * 0.03, V)));
  c.stroke();
  c.restore();
  // ivy winding up, shelf mushrooms, toadstools at the foot
  if (o.ivy) {
    const S = rnd(o.seed + 50),
      turns = 2 + S() * 1.6,
      ph = S() * 6,
      leafs = [];
    for (let i = 0; i < 260 * o.ivy; i++) {
      const t = (i / (260 * o.ivy)) * o.ivy * 0.8,
        a = t * turns * 6.28 + ph,
        z = Math.cos(a);
      if (z < -0.12) {
        S();
        S();
        continue;
      }
      const [X, V] = at(Math.sin(a) * 0.98, t);
      leafs.push([X + (S() - 0.5) * w * 0.17, V + (S() - 0.5) * w * 0.2, 0.5 + Math.sin(a) * 0.35, S()]);
    }
    for (const [X, V, k, e] of leafs) {
      const s = w * (0.05 + e * 0.035);
      c.fillStyle = mix(mix('#8fd044', '#17654a', clamp(k + (e - 0.5) * 0.5)), '#2c7f98', hz * 0.8);
      c.beginPath();
      c.moveTo(X, V + s);
      c.bezierCurveTo(X - s * 1.7, V + s * 0.1, X - s * 0.8, V - s * 1.1, X, V - s * 0.35);
      c.bezierCurveTo(X + s * 0.8, V - s * 1.1, X + s * 1.7, V + s * 0.1, X, V + s);
      c.fill();
    }
  }
  if (o.shelf) {
    const S = rnd(o.seed + 60);
    for (let i = 0; i < 4; i++) {
      const t = o.shelf + i * 0.028,
        X = mid(t) + hl(t, 1) * 0.86,
        V = Y(t),
        s = w * (0.2 - i * 0.03) * (0.85 + S() * 0.3);
      c.fillStyle = '#5b3350';
      c.beginPath();
      c.ellipse(X, V + s * 0.16, s, s * 0.24, 0, 0, 7);
      c.fill();
      c.fillStyle = hg(c, X - s, X + s, [
        [0, '#ffe2b0'],
        [0.6, '#ea9a5c'],
        [1, '#a4554e'],
      ]);
      c.beginPath();
      c.moveTo(X - s, V + s * 0.12);
      c.bezierCurveTo(X - s * 0.9, V - s * 0.62, X + s * 0.9, V - s * 0.62, X + s, V + s * 0.12);
      c.quadraticCurveTo(X, V + s * 0.4, X - s, V + s * 0.12);
      c.fill();
    }
  }
  const S = rnd(o.seed + 70);
  if (o.caps)
    for (let i = 0; i < 4; i++) {
      const X = x + w * (o.caps * (0.62 + i * 0.2) + (S() - 0.5) * 0.1),
        V = foot + w * (0.1 + S() * 0.1),
        s = w * (0.09 + S() * 0.07);
      c.fillStyle = '#f7ecd8';
      c.beginPath();
      c.moveTo(X - s * 0.22, V - s * 1.3);
      c.lineTo(X + s * 0.22, V - s * 1.3);
      c.quadraticCurveTo(X + s * 0.2, V - s * 0.4, X + s * 0.36, V);
      c.lineTo(X - s * 0.36, V);
      c.quadraticCurveTo(X - s * 0.2, V - s * 0.4, X - s * 0.22, V - s * 1.3);
      c.fill();
      c.fillStyle = hg(c, X - s, X + s, [
        [0, '#ff9c7c'],
        [0.5, '#e4584c'],
        [1, '#8f2c4c'],
      ]);
      c.beginPath();
      c.moveTo(X - s, V - s * 1.15);
      c.bezierCurveTo(X - s * 0.9, V - s * 2.4, X + s * 0.9, V - s * 2.4, X + s, V - s * 1.15);
      c.quadraticCurveTo(X, V - s * 0.85, X - s, V - s * 1.15);
      c.fill();
      c.fillStyle = '#fff4e2';
      for (const [a, b, r] of [
        [-0.42, -1.55, 0.13],
        [0.08, -1.82, 0.16],
        [0.46, -1.45, 0.11],
        [-0.02, -1.35, 0.08],
      ]) {
        c.beginPath();
        c.ellipse(X + a * s, V + b * s, r * s, r * s * 0.8, 0, 0, 7);
        c.fill();
      }
    }
  footGrass(
    c,
    x,
    foot + w * 0.13,
    w * 2.5,
    w * 0.24,
    Math.round(26 + w * 0.4),
    S,
    o.grass || ['#7cbf3c', '#3c8f44', '#1d6a4a'].map((h) => mix(h, '#2c7f98', hz * 0.8)),
  );
}
// the wood: every tree with its own nature
const t = (x, foot, w, kind, seed, o = {}) => ({ x, foot, w, kind, seed, ...o });
export const TREES = [
  t(3300, 706, 40, 'beech', 11, { lean: 12 }),
  t(3392, 698, 27, 'birch', 12, { lean: -26 }),
  t(3480, 742, 70, 'oak', 13, {
    curl: [0.3, 0.02],
    knots: 0,
    lean: 34,
    twist: 1.2,
    limbs: [
      [0.5, -1, 190, 0.75, 0.24],
      [0.64, 1, 130, 0.9, 0.17],
    ],
    ivy: 0.55,
  }),
  t(3606, 690, 36, 'pine', 14, {
    lean: 4,
    twist: 0.2,
    bare: 1,
    limbs: [
      [0.55, 1, 54, 0.2, 0.09],
      [0.66, -1, 44, 0.3, 0.08],
    ],
  }),
  t(3716, 706, 38, 'birch', 15, { lean: 30, limbs: [[0.62, 1, 100, 0.9, 0.16]] }),
  t(3742, 710, 26, 'birch', 16, { lean: -36 }),
  t(3838, 764, 88, 'olive', 17, {
    lean: -20,
    twist: 1.5,
    spiral: 0.5,
    hollow: 0.27,
    eyes: 1,
    limbs: [[0.46, 1, 170, 0.55, 0.26]],
    caps: 1,
    knots: 1,
  }),
  t(3905, 672, 26, 'beech', 18),
  t(4010, 690, 34, 'pine', 19, { lean: -8, twist: 0.2 }),
  t(4078, 656, 18, 'birch', 20, { lean: 10 }),
  t(4330, 664, 24, 'beech', 21, { lean: -10 }),
  t(4398, 700, 40, 'redwood', 22, { lean: 8 }),
  t(4478, 676, 24, 'birch', 23, { lean: -18 }),
  t(4502, 680, 17, 'birch', 24, { lean: 22 }),
  t(4570, 756, 82, 'redwood', 25, {
    curl: [0.36, -0.1],
    lean: 6,
    twist: 0.35,
    roots: 7,
    shelf: 0.2,
    limbs: [[0.7, -1, 120, 0.5, 0.13]],
    knots: 1,
  }),
  t(4665, 692, 34, 'olive', 26, { lean: 24, twist: 1.1 }),
  t(4752, 716, 46, 'beech', 27, { lean: -14, limbs: [[0.56, 1, 110, 1, 0.2]] }),
  t(4870, 688, 32, 'birch', 28, { lean: 26, moss: 0.3 }),
  t(4958, 748, 78, 'beech', 29, {
    lean: -44,
    twist: 0.8,
    moss: 0.4,
    roots: 6,
    limbs: [
      [0.4, 1, 210, 0.62, 0.3],
      [0.62, -1, 150, 0.7, 0.2],
    ],
    caps: -1,
  }),
  // the clearing's edges: they lean out toward the light
  t(5118, 712, 46, 'birch', 81, { lean: 34, limbs: [[0.58, 1, 130, 0.8, 0.18]] }),
  t(5216, 686, 30, 'beech', 82, { lean: 22 }),
  t(5262, 768, 86, 'olive', 83, {
    lean: 66,
    twist: 1.3,
    moss: 0.4,
    roots: 7,
    limbs: [
      [0.42, 1, 230, 0.7, 0.28],
      [0.6, -1, 150, 0.8, 0.2],
    ],
    ivy: 0.4,
    caps: 1,
  }),
  t(6392, 678, 24, 'birch', 85, { lean: -26 }),
  t(6452, 700, 38, 'beech', 86, { lean: -30, moss: 0.4, limbs: [[0.55, -1, 120, 0.8, 0.2]] }),
  t(6560, 752, 78, 'redwood', 88, {
    lean: -34,
    twist: 0.7,
    moss: 0.7,
    roots: 8,
    limbs: [
      [0.52, -1, 250, 0.7, 0.24],
      [0.66, 1, 120, 0.8, 0.16],
    ],
    shelf: 0.3,
    knots: 1,
  }),
  t(6664, 692, 34, 'pine', 88, { lean: 8, twist: 0.2, moss: 0.5 }),
  t(6756, 698, 40, 'oak', 30, { lean: 14, moss: 0.6 }),
  t(6836, 720, 44, 'pine', 31, {
    lean: -6,
    twist: 0.25,
    moss: 0.5,
    bare: 1,
    limbs: [
      [0.5, -1, 60, 0.15, 0.09],
      [0.58, 1, 48, 0.25, 0.08],
      [0.7, -1, 52, 0.3, 0.07],
    ],
  }),
  t(6948, 760, 92, 'oak', 32, {
    lean: 60,
    twist: 1.4,
    moss: 1,
    roots: 7,
    hollow: 0.24,
    limbs: [
      [0.44, -1, 200, 0.45, 0.28],
      [0.6, 1, 170, 0.8, 0.2],
    ],
    ivy: 0.3,
  }),
  t(7072, 694, 36, 'beech', 33, { lean: 18, moss: 0.7 }),
  t(7184, 716, 50, 'olive', 34, { lean: -36, twist: 1.2, spiral: 0.4, moss: 0.9, limbs: [[0.55, 1, 130, 0.7, 0.2]] }),
  t(7302, 680, 30, 'redwood', 35, { lean: 12, moss: 0.6 }),
  t(7394, 668, 20, 'birch', 36, { lean: -10 }),
  t(7712, 676, 26, 'birch', 37, { lean: 16 }),
  t(7784, 704, 42, 'oak', 38, { lean: -24, moss: 0.8 }),
  t(7882, 742, 84, 'beech', 39, {
    lean: 30,
    twist: 1.1,
    moss: 1,
    roots: 6,
    limbs: [
      [0.5, -1, 230, 0.55, 0.28],
      [0.68, 1, 110, 1, 0.16],
    ],
    ivy: 0.45,
  }),
  t(7994, 692, 36, 'pine', 40, { lean: 6, twist: 0.2, moss: 0.6 }),
  t(8074, 716, 46, 'birch', 41, { lean: -30, moss: 0.4, limbs: [[0.6, 1, 90, 1, 0.16]] }),
  t(8110, 720, 30, 'birch', 42, { lean: 28 }),
  t(8184, 770, 94, 'redwood', 43, {
    lean: -14,
    twist: 0.5,
    moss: 0.9,
    roots: 7,
    shelf: 0.16,
    caps: -1,
    limbs: [[0.66, -1, 150, 0.4, 0.15]],
  }),
  t(8294, 712, 44, 'oak', 44, { lean: 22, moss: 0.8 }),
];
// the three that stand close to us
export const GREAT = [
  t(3420, 1050, 120, 'birch', 71, {
    lean: 70,
    twist: 0.9,
    roots: 6,
    moss: 0.25,
    limbs: [
      [0.55, 1, 300, 0.7, 0.2],
      [0.72, -1, 240, 0.8, 0.16],
    ],
    caps: 1,
  }),
  t(5046, 1050, 176, 'oak', 72, {
    lean: -60,
    twist: 1.3,
    roots: 8,
    moss: 0.8,
    hollow: 0.42,
    eyes: 1,
    ivy: 0.5,
    limbs: [
      [0.5, 1, 360, 0.5, 0.24],
      [0.68, -1, 300, 0.6, 0.2],
    ],
    shelf: 0.22,
  }),
  t(6700, 1050, 130, 'beech', 74, {
    curl: [0.5, -0.1],
    knots: 0,
    lean: 50,
    twist: 0.8,
    roots: 7,
    moss: 0.6,
    limbs: [
      [0.54, -1, 340, 0.7, 0.22],
      [0.7, 1, 240, 0.7, 0.18],
    ],
    ivy: 0.35,
  }),
  t(8332, 1050, 150, 'redwood', 73, { lean: 40, twist: 0.6, roots: 7, moss: 1, limbs: [[0.78, -1, 210, 0.75, 0.16]], caps: -1 }),
];
