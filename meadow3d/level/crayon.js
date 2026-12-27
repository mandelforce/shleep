// How the child draws: wax crayons on rough paper. The wax takes only on the peaks of the paper, so its grain shows through, and it stays in
// place while the lines move. A figure is a black line drawing over scribbled clothes: the back is one line that is seen through them, hands
// are twigs, feet are strokes. Nothing closes properly and nothing is even. Both dreams draw with this (dream.js, dreamball.js).
export const INK = '#2f2a33',
  PAPER = '#fffdf8',
  WAX = { red: '#e23b33', blue: '#2f7fd6', green: '#2fa04f', orange: '#f28a1c', yellow: '#f7cf1f', sky: '#5bb8ea', brown: '#8a5433', grey: '#8f93a3', violet: '#8a52b8', pink: '#f39aa6' };
const TAU = Math.PI * 2,
  mix = (a, b, t) => a + (b - a) * t,
  // chance that stays the same for the same number
  dice = (n) => {
    const s = Math.sin(n * 127.1 + 3.7) * 43758.5453;
    return s - Math.floor(s);
  },
  sway = (n) => dice(n) * 2 - 1,
  // chance that changes slowly along a line
  drift = (n, s) => {
    const i = Math.floor(s),
      f = s - i,
      u = f * f * (3 - 2 * f);
    return mix(sway(n + i * 7.31), sway(n + (i + 1) * 7.31), u);
  };

// the tooth of the paper: where the wax does not take. Three pictures, for less and less pressure
let teeth;
function tooth() {
  if (teeth) return teeth;
  const N = 256,
    layer = (m) => {
      const g = Array.from({ length: m * m }, (_, i) => dice(i + m * 1000));
      return (x, y) => {
        const u = (x / N) * m,
          v = (y / N) * m,
          i = Math.floor(u),
          j = Math.floor(v),
          a = u - i,
          b = v - j,
          at = (p, q) => g[((q + m) % m) * m + ((p + m) % m)];
        return mix(mix(at(i, j), at(i + 1, j), a), mix(at(i, j + 1), at(i + 1, j + 1), a), b);
      };
    },
    fine = layer(256),
    mid = layer(104),
    big = layer(26),
    h = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) h[y * N + x] = 0.4 * fine(x, y) + 0.42 * mid(x, y) + 0.18 * big(x, y);
  return (teeth = [0.27, 0.37, 0.45].map((lim) => {
    const c = document.createElement('canvas');
    c.width = c.height = N;
    const x = c.getContext('2d'),
      d = x.createImageData(N, N);
    for (let i = 0; i < N * N; i++) d.data[i * 4 + 3] = 255 * Math.min(1, Math.max(0, (lim - h[i]) * 9 + 0.5));
    x.putImageData(d, 0, 0);
    return c;
  }));
}
// a soft line through the points, a point every few units
function soft(P, step = 5) {
  const out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i - 1] || P[i],
      b = P[i],
      c = P[i + 1],
      d = P[i + 2] || c,
      n = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n,
        q = (m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t);
      out.push([q(0), q(1)]);
    }
  }
  out.push(P[P.length - 1]);
  return out;
}

// a sheet to draw on. x = its 2d context, already in the units of the picture; w0, h0, w, h = the paper, in these units.
// Lines are collected and drawn by done(), colours first. tick = which of the few versions of every line: the drawing "boils"
export class Crayons {
  constructor(x, [x0, y0, w, h], size = 1) {
    Object.assign(this, { x, box: [x0, y0, w, h], size, tick: 0 });
    this.fresh();
    this.grain = tooth().map((c) => x.createPattern(c, 'repeat'));
    x.lineCap = x.lineJoin = 'round';
  }
  fresh() {
    this.colours = [];
    this.lines = [];
    this.under = [];
    this.seed = 1;
  }
  // the hand trembles a little, and differently each time
  shake(p, k, n, j) {
    const s = this.seed * 3.1,
      t = this.tick * 17.7;
    return [p[0] + (drift(s, k * 0.35) * 0.75 + drift(s + t + n, k * 0.5) * 0.4) * j, p[1] + (drift(s + 9, k * 0.35) * 0.75 + drift(s + t + 5 + n, k * 0.5) * 0.4) * j];
  }
  line(col, wide, P, { j = 2.2, curve = true, press = 1 } = {}) {
    this.seed++;
    const L = (curve ? soft(P, 5 * this.size) : P.flatMap((p, i) => (i ? soft([P[i - 1], p], 5 * this.size) : []))).map((p, k) => this.shake(p, k, 0, j * this.size));
    this.lines.push([col, wide, L, this.seed, press]);
  }
  // to and fro over an area: between the line A and the line B (both from top to bottom), n times
  scribble(col, wide, A, B, n, { over = 0.06, j = 2.5 } = {}) {
    this.seed++;
    const at = (P, t) => {
        const u = Math.min(0.9999, Math.max(0, t)) * (P.length - 1),
          i = Math.floor(u);
        return [mix(P[i][0], P[i + 1][0], u - i), mix(P[i][1], P[i + 1][1], u - i)];
      },
      L = [];
    for (let i = 0; i <= n; i++) {
      const s = this.seed * 5.3 + i,
        t = (i + 0.35 * sway(s)) / n,
        a = at(A, t),
        b = at(B, t + 0.4 / n),
        k = i % 2 ? 1 + over * (0.4 + dice(s + 2)) : -over * (0.4 + dice(s + 2));
      L.push([mix(a[0], b[0], k), mix(a[1], b[1], k)]);
    }
    this.colours.push([col, wide, L.map((p, k) => this.shake(p, k * 2, 0, j * this.size))]);
  }
  // paper-white behind a shape, so that nothing shines through it
  cover(P) {
    this.under.push(P);
  }
  rub(k) {
    const { x, box } = this;
    x.globalCompositeOperation = 'destination-out';
    x.fillStyle = this.grain[k];
    x.fillRect(...box);
    x.globalCompositeOperation = 'source-over';
  }
  // a line of wax is not equally wide, and its edges are rough
  ribbon(L, wide, s) {
    const { x } = this,
      n = L.length;
    x.beginPath();
    for (const side of [1, -1])
      for (let q = 0; q < n; q++) {
        const i = side > 0 ? q : n - 1 - q,
          a = L[Math.max(0, i - 1)],
          b = L[Math.min(n - 1, i + 1)],
          d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
          w = wide * 0.5 * (1 + 0.22 * drift(s, i * 0.16) + 0.26 * drift(s + side * 31, i * 0.9)) * (i < 1 || i > n - 2 ? 0.72 : 1);
        x.lineTo(L[i][0] - ((b[1] - a[1]) / d) * w * side, L[i][1] + ((b[0] - a[0]) / d) * w * side);
      }
    x.closePath();
    x.fill();
  }
  // the wax goes on the paper. Once for each sheet: the grain takes a little away from everything that is already there
  done() {
    const { x } = this;
    x.lineCap = x.lineJoin = 'round';
    for (const [col, wide, L] of this.colours) {
      x.strokeStyle = col;
      x.lineWidth = wide;
      // each stroke for itself: where they lie on each other the wax is thicker
      for (let i = 1; i < L.length; i++) {
        x.globalAlpha = 0.62 + 0.22 * dice(i + L.length);
        x.beginPath();
        x.moveTo(L[i - 1][0], L[i - 1][1]);
        x.lineTo(L[i][0], L[i][1]);
        x.stroke();
      }
    }
    x.globalAlpha = 1;
    this.rub(2);
    for (const heavy of [false, true]) {
      for (const [col, wide, L, s, press] of this.lines) {
        if (heavy && press < 1) continue;
        x.fillStyle = col;
        x.globalAlpha = heavy ? 0.85 : 1;
        this.ribbon(L, heavy ? wide * 0.6 : wide, s + (heavy ? 50 : 0));
      }
      x.globalAlpha = 1;
      this.rub(heavy ? 0 : 1);
    }
    x.globalCompositeOperation = 'destination-over';
    x.fillStyle = PAPER;
    for (const P of this.under) {
      x.beginPath();
      for (const p of P) x.lineTo(p[0], p[1]);
      x.closePath();
      x.fill();
    }
    x.globalCompositeOperation = 'source-over';
    this.fresh();
  }
  // round, but by hand: it begins somewhere, and ends a little beside where it began
  round(a, b, r, q = r, from = -1.9, turns = 1.06) {
    const s = this.seed * 2.3 + 40,
      n = 18,
      P = [];
    for (let i = 0; i <= n; i++) {
      const t = from + (i / n) * TAU * turns,
        k = 1 + 0.055 * Math.sin(t * 2 + s) + 0.03 * Math.sin(t * 3 + s * 2) + 0.05 * (i / n) - 0.025;
      P.push([a + r * k * Math.cos(t), b + q * k * Math.sin(t)]);
    }
    return P;
  }

  // ---- what the child can draw
  // somebody. p = { x, y (the feet), tall, top, legs (colours), hair, up: arms 0..1, hop, bow }, look = where the eyes go (-1..1), oh = astonished
  person(p, { look = [0, 0], oh = false } = {}) {
    const { x: a, tall: T, up = 0, hop = 0, bow = 0, lean = 0 } = p,
      w = p.wide,
      foot = p.y - 0.16 * T * Math.sin(Math.PI * hop),
      y = foot - T * (1 - 0.22 * bow),
      r = T * p.head,
      hx = a + lean * r,
      hy = y + r,
      neck = hy + r,
      sh = neck + T * 0.075,
      hip = foot - T * 0.3,
      s = p.seed;
    this.seed = s * 100;
    // clothes first: a jumper with sleeves, and trousers. They never quite fit the lines
    const arms = [-1, 1].map((d) => {
      const th = mix(2.2 - 0.12 * d, 0.78 + 0.05 * d, up),
        l = T * (0.3 + 0.015 * d * (s % 3)) * mix(1, 1.3, up),
        dir = [Math.sin(th) * d, -Math.cos(th)],
        from = [a, sh],
        hand = [a + dir[0] * l * 1.12, sh + dir[1] * l],
        bend = T * 0.03 * mix(1, -1, up),
        mid = [mix(from[0], hand[0], 0.5) + bend * d * 0.4, mix(from[1], hand[1], 0.5) + bend];
      return { from, mid, hand, d, th };
    });
    const c = T * 0.036;
    for (const { from, mid, hand, d } of arms) {
      const e = [mix(mid[0], hand[0], 0.25), mix(mid[1], hand[1], 0.25)],
        nx = e[1] - from[1],
        ny = -(e[0] - from[0]),
        n = Math.hypot(nx, ny) || 1,
        k = T * 0.034;
      this.scribble(p.top, c, [[from[0] + (nx / n) * k, from[1] + (ny / n) * k], [e[0] + (nx / n) * k, e[1] + (ny / n) * k]], [[from[0] - (nx / n) * k, from[1] - (ny / n) * k], [e[0] - (nx / n) * k, e[1] - (ny / n) * k]], 7 + (d > 0), { j: 2 });
    }
    const b0 = T * 0.072,
      b1 = T * 0.098;
    this.scribble(p.top, c, [[a - b0, sh - T * 0.045], [a - b1 * 0.9, mix(sh, hip, 0.6)], [a - b1, hip]], [[a + b0, sh + T * 0.005], [a + b1 * 0.95, mix(sh, hip, 0.6)], [a + b1 * 1.05, hip + T * 0.035]], 17);
    const st = T * 0.115,
      u = T * 0.036;
    for (const d of [-1, 1]) {
      const k = 0.76 + 0.05 * sway(s + d),
        top = [a + d * T * 0.045, hip + T * 0.01],
        low = [a + d * (st * k + T * 0.012), mix(hip, foot, k)];
      this.scribble(p.legs, c, [[top[0] - u * 1.35, top[1] - u * 0.2], [low[0] - u, low[1] - u * 0.3]], [[top[0] + u * 1.35, top[1] + u * 0.4], [low[0] + u * 1.15, low[1] + u * 0.3]], 10);
    }
    // then the lines
    this.line(INK, w, [[hx * 0.6 + a * 0.4, neck - r * 0.05], [a - T * 0.006, mix(neck, hip, 0.5)], [a, hip]]);
    for (const d of [-1, 1]) {
      const fx = a + d * st * (1 + 0.12 * sway(s + d * 3));
      this.line(INK, w, [[a, hip - T * 0.01], [mix(a, fx, 0.55) + d * T * 0.006, mix(hip, foot, 0.5)], [fx, foot]]);
      this.line(INK, w * 1.05, [[fx - d * T * 0.004, foot - T * 0.004], [fx + d * T * 0.035, foot + T * 0.004], [fx + d * T * 0.062, foot - T * 0.006]]);
    }
    for (const { from, mid, hand, d } of arms) {
      this.line(INK, w, [from, mid, hand]);
      const t = Math.atan2(hand[1] - mid[1], hand[0] - mid[0]);
      for (const f of [-0.85, -0.2, 0.5]) {
        const l = T * (0.042 + 0.012 * dice(s + f * 9 + d));
        this.line(INK, w * 0.8, [hand, [hand[0] + l * Math.cos(t + f), hand[1] + l * Math.sin(t + f)]], { j: 1.2 });
      }
    }
    if (p.hair === 'mop') this.mop(p, hx, hy, r, s);
    this.cover(this.round(hx, hy, r * 0.97));
    this.line(INK, w, this.round(hx, hy, r), { j: 1.6 });
    if (p.hair !== 'mop') this.curls(p, hx, hy, r, s);
    // the face looks after the ball
    const ex = hx + look[0] * r * 0.24,
      ey = hy - r * 0.18 + look[1] * r * 0.26;
    for (const d of [-1, 1]) this.line(INK, w * 0.95, [[ex + d * r * 0.34, ey - r * 0.1], [ex + d * r * 0.33, ey + r * 0.09]], { j: 1 });
    this.line(INK, w * 0.75, [[ex + r * 0.03, ey + r * 0.12], [ex - r * 0.03, ey + r * 0.38]], { j: 1 });
    if (oh) this.line(INK, w * 0.8, this.round(ex, ey + r * 0.72, r * 0.13, r * 0.17), { j: 0.8 });
    else this.line(INK, w * 0.85, [-1, -0.55, 0, 0.55, 1].map((k) => [ex + k * r * 0.42, ey + r * (0.8 - 0.25 * k * k) + k * r * 0.03]), { j: 1.2 });
  }
  // hair says nothing about who somebody is: a mop, or curls
  mop(p, a, b, r, s) {
    const wide = r * 0.15;
    for (let i = 0; i < 25; i++) {
      const u = i / 24,
        t = Math.PI * (0.97 + 1.06 * u),
        side = Math.abs(u - 0.5) * 2,
        c = Math.cos(t),
        q = Math.sin(t),
        k = 1.1 + 0.1 * dice(s + i),
        l = r * (0.1 + 0.42 * side * side + 0.2 * dice(s + i + 40));
      // from the crown outwards, and down beside the ears
      this.colours.push([p.hue, wide, [[a + c * r * 0.35, b - r * 1.16], [a + c * r * k * 0.86, b + q * r * k - r * 0.05], [a + c * r * (k + 0.05), b + q * r * 0.75 + l]].map((z, n) => this.shake(z, n + i * 3, 0, 3 * this.size))]);
    }
    for (let i = 0; i < 6; i++) this.colours.push([p.hue, wide * 0.8, [[a + (i - 2.5) * r * 0.2, b - r * 0.98], [a + (i - 2.4) * r * 0.25, b - r * (0.62 - 0.1 * dice(s + i))]]]);
  }
  curls(p, a, b, r, s) {
    const n = p.hair === 'wild' ? 11 : 15,
      k = p.hair === 'wild' ? 0.2 : 0.135,
      P = [];
    for (let i = 0; i <= n * 7; i++) {
      const u = i / (n * 7),
        t = Math.PI * (0.98 + 1.04 * u),
        o = r * (1.05 + 0.08 * sway(s + Math.floor(i / 7))),
        q = r * k * (0.8 + 0.5 * dice(s + 3 + Math.floor(i / 7))),
        z = (i / 7) * TAU;
      P.push([a + o * Math.cos(t) + q * Math.cos(z), b + o * Math.sin(t) + q * Math.sin(z)]);
    }
    this.line(p.hue, p.wide * 0.8, P, { j: 1.5 });
    if (p.hair === 'wild') this.line(p.hue, p.wide * 0.7, P.map(([x, y], i) => [x + r * 0.05, y + r * 0.13 + r * 0.04 * Math.sin(i)]), { j: 2.5, press: 0 });
  }
  sheep(a, y, k, { hop = 0, up = 0, seed = 7, wide = 6 } = {}) {
    this.seed = seed * 100;
    const b = y - 72 * k - 30 * Math.sin(Math.PI * hop);
    for (const [u, v] of [[-38, -34], [-20, -21], [22, 19], [38, 37]]) this.line(INK, wide, [[a + u * k, b + 34 * k], [a + v * k, b + 72 * k]]);
    const wool = [];
    for (let i = 0; i <= 78; i++) {
      const t = (i / 78) * TAU * 0.9 + 0.32,
        z = i * 0.98;
      wool.push([a + (62 * Math.cos(t) + 12 * Math.cos(z)) * k, b + (40 * Math.sin(t) + 12 * Math.sin(z)) * k]);
    }
    this.cover(this.round(a, b, 66 * k, 44 * k));
    this.line(INK, wide * 0.8, wool, { j: 1.5 });
    this.line(WAX.grey, wide * 0.7, wool.filter((_, i) => i < 40).map(([x, q], i) => [a + (x - a) * 0.5 + i * 0.2 * k, b + (q - b) * 0.45]), { press: 0 });
    const h = a + 64 * k,
      g = b - (8 + 16 * up) * k;
    this.cover(this.round(h, g, 21 * k, 26 * k));
    for (let i = 0; i < 2; i++) this.scribble(i ? INK : WAX.brown, 9 * k, [[h - 15 * k, g - 21 * k], [h - 18 * k, g + 4 * k], [h - 9 * k, g + 23 * k]], [[h + 13 * k, g - 20 * k], [h + 19 * k, g + 4 * k], [h + 9 * k, g + 23 * k]], 9, { j: 1 });
    this.line(INK, wide * 0.85, this.round(h, g, 21 * k, 26 * k), { j: 1 });
    this.line(INK, wide * 0.8, [[h - 17 * k, g - 14 * k], [h - 33 * k, g - 17 * k], [h - 31 * k, g - 6 * k]], { j: 1 });
    for (const d of [-1, 1]) this.line(PAPER, wide * 0.9, [[h + (5 + d * 7) * k, g - 8 * k], [h + (5 + d * 7) * k, g - 2 * k]], { j: 0.5 });
  }
  sun(a, b, r, wide = 7) {
    this.seed = 900;
    this.scribble(WAX.yellow, r * 0.24, [[a - r * 0.3, b - r * 0.85], [a - r * 0.92, b], [a - r * 0.3, b + r * 0.85]], [[a + r * 0.3, b - r * 0.85], [a + r * 0.92, b], [a + r * 0.3, b + r * 0.85]], 11);
    this.line(WAX.orange, wide, this.round(a, b, r));
    for (let i = 0; i < 11; i++) {
      const t = (i / 11) * TAU + 0.12 * sway(i),
        l = 1.75 + 0.25 * sway(i + 5);
      this.line(WAX.orange, wide, [[a + r * 1.3 * Math.cos(t), b + r * 1.3 * Math.sin(t)], [a + r * l * Math.cos(t + 0.05), b + r * l * Math.sin(t + 0.05)]]);
    }
    for (const d of [-1, 1]) this.line(INK, wide * 0.7, [[a + d * r * 0.32, b - r * 0.25], [a + d * r * 0.31, b - r * 0.08]], { j: 0.6 });
    this.line(INK, wide * 0.7, [-1, 0, 1].map((k) => [a + k * r * 0.4, b + r * (0.42 - 0.2 * k * k)]), { j: 0.8 });
  }
  cloud(a, b, r, wide = 6) {
    const P = [];
    for (const [x, y, q, from, to] of [[-0.8, 0.12, 0.42, 1.7, 4.6], [-0.15, -0.25, 0.55, 3.5, 5.9], [0.65, -0.02, 0.46, 4.2, 7.6]]) for (let i = 0; i <= 6; i++) P.push([a + (x + q * Math.cos(mix(from, to, i / 6))) * r, b + (y + q * Math.sin(mix(from, to, i / 6))) * r]);
    P.push([a, b + 0.44 * r], [a - 0.9 * r, b + 0.52 * r]);
    this.line(WAX.sky, wide, P);
  }
  flower(a, b, r) {
    for (let i = 0; i < 5; i++) {
      const t = (i / 5) * TAU + a;
      this.colours.push([WAX.red, r * 0.72, [[a + r * 0.62 * Math.cos(t), b + r * 0.62 * Math.sin(t)], [a + r * 0.82 * Math.cos(t + 0.2), b + r * 0.82 * Math.sin(t + 0.2)]]]);
    }
    this.colours.push([WAX.yellow, r * 0.6, [[a, b], [a + 1, b + 1]]]);
  }
  house(a, b, u, wide = 7) {
    this.seed = 1300;
    const q = u * 1.25;
    this.scribble(WAX.red, u * 0.14, [[a, b - u * 2.15], [a - q, b - u * 1.27]], [[a + 1, b - u * 2.15], [a + q, b - u * 1.27]], 13);
    this.line(INK, wide, [[a - u, b - u * 1.25], [a - u * 0.98, b], [a + u, b + 3], [a + u * 1.03, b - u * 1.25]], { curve: false });
    this.line(INK, wide, [[a - q, b - u * 1.22], [a + 2, b - u * 2.2]]);
    this.line(INK, wide, [[a - 3, b - u * 2.2], [a + q, b - u * 1.24]]);
    this.line(INK, wide, [[a - q, b - u * 1.24], [a + q, b - u * 1.27]]);
    this.scribble(WAX.brown, u * 0.12, [[a + u * 0.2, b - u * 0.7], [a + u * 0.2, b]], [[a + u * 0.62, b - u * 0.7], [a + u * 0.62, b]], 8);
    this.line(INK, wide * 0.85, [[a + u * 0.18, b], [a + u * 0.2, b - u * 0.74], [a + u * 0.64, b - u * 0.72], [a + u * 0.64, b]], { curve: false });
    this.line(INK, wide * 0.85, [[a - u * 0.68, b - u * 0.92], [a - u * 0.2, b - u * 0.94], [a - u * 0.18, b - u * 0.46], [a - u * 0.68, b - u * 0.45], [a - u * 0.69, b - u * 0.95]], { curve: false });
    this.line(INK, wide * 0.6, [[a - u * 0.44, b - u * 0.93], [a - u * 0.43, b - u * 0.45]]);
    this.line(INK, wide * 0.6, [[a - u * 0.69, b - u * 0.69], [a - u * 0.19, b - u * 0.7]]);
    const s = [];
    for (let i = 0; i < 26; i++) s.push([a + u * 0.72 + i * u * 0.03 + u * 0.13 * Math.cos(i * 0.85), b - u * 2 - i * u * 0.05 + u * 0.13 * Math.sin(i * 0.85)]);
    this.line(INK, wide * 0.85, [[a + u * 0.55, b - u * 1.78], [a + u * 0.55, b - u * 2.08], [a + u * 0.85, b - u * 2.08], [a + u * 0.84, b - u * 1.55]], { curve: false });
    this.line(WAX.grey, wide * 0.8, s);
  }
  // the bag of the big one
  bag(a, b, u, wide = 7) {
    this.seed = 1500;
    this.scribble(WAX.brown, u * 0.26, [[a - u, b - u * 1.4], [a - u, b]], [[a + u, b - u * 1.4], [a + u, b]], 9);
    this.line(INK, wide, [[a - u, b], [a - u * 1.02, b - u * 1.45], [a + u, b - u * 1.42], [a + u * 1.04, b], [a - u * 1.05, b + 1]], { curve: false });
    this.line(INK, wide, [[a - u * 0.42, b - u * 1.44], [a - u * 0.36, b - u * 1.92], [a + u * 0.34, b - u * 1.94], [a + u * 0.4, b - u * 1.44]]);
  }
  grass(x0, x1, y, h, wide = 8) {
    this.seed = 1700 + Math.round(y);
    const P = [];
    for (let q = x0, i = 0; q < x1; q += h * 0.3, i++) P.push([q, y - (i % 2 ? h * (0.6 + 0.6 * dice(i + y)) : -h * 0.12 * dice(i))]);
    this.colours.push([WAX.green, wide, P]);
  }
  // letters, every one for itself. u = their height
  words(text, a, b, u, wide) {
    const cols = [WAX.red, WAX.blue, WAX.green, WAX.orange, WAX.violet],
      step = u * 0.82;
    [...text].forEach((l, i) => {
      this.seed = 2000 + i * 10;
      const k = u * (1 + 0.13 * sway(i + 31)),
        r = 0.13 * sway(i + 61),
        ox = a + (i - (text.length - 1) / 2) * step,
        oy = b + u * 0.13 * sway(i + 91);
      for (const s of ABC[l] || []) this.line(cols[i % 5], wide, s.map(([p, q]) => [ox + ((p - 0.35) * Math.cos(r) - (q - 0.5) * Math.sin(r)) * k, oy + ((p - 0.35) * Math.sin(r) + (q - 0.5) * Math.cos(r)) * k]), { curve: s.length > 5, j: 2.5 });
    });
  }
}
const arc = (a, b, r, q, from, to, n = 9) => Array.from({ length: n + 1 }, (_, i) => [a + r * Math.cos(mix(from, to, i / n)), b + q * Math.sin(mix(from, to, i / n))]);
const ABC = {
  C: [arc(0.42, 0.5, 0.4, 0.5, -0.75, -5.4)],
  O: [arc(0.38, 0.5, 0.38, 0.48, -1.4, -7.9, 14)],
  M: [[[0, 1], [0.06, 0.02], [0.38, 0.66], [0.7, 0], [0.8, 1]]],
  E: [[[0.62, 0.02], [0.05, 0.04], [0.03, 0.98], [0.66, 0.96]], [[0.05, 0.5], [0.52, 0.47]]],
  P: [[[0.06, 0], [0.04, 1.02]], [[0, 0.04], ...arc(0.26, 0.27, 0.36, 0.25, -1.3, 1.5, 7), [0.04, 0.54]]],
  L: [[[0.06, 0], [0.04, 0.97], [0.6, 0.95]]],
  A: [[[0, 1], [0.36, 0], [0.74, 1.02]], [[0.14, 0.66], [0.62, 0.63]]],
  Y: [[[0, 0], [0.34, 0.5]], [[0.72, 0], [0.3, 0.6], [0.22, 1.02]]],
  '?': [[...arc(0.32, 0.26, 0.28, 0.25, -3, 1.2, 7), [0.34, 0.6], [0.34, 0.72]], [[0.3, 0.93], [0.37, 0.95], [0.31, 0.99], [0.36, 1]]],
};
// the three of them. Colours, hair and size are all that is known about them
export const FAMILY = [
  { seed: 3, top: WAX.red, legs: WAX.blue, hair: 'wild', hue: WAX.orange, head: 0.185 },
  { seed: 5, top: WAX.green, legs: WAX.orange, hair: 'mop', hue: WAX.yellow, head: 0.15 },
  { seed: 8, top: WAX.blue, legs: WAX.brown, hair: 'curls', hue: INK, head: 0.145 },
];
// a ball for the beach, in wax
export function beachball() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const x = c.getContext('2d'),
    W = new Crayons(x, [0, 0, 512, 512], 1.6),
    at = (r, a) => [256 + r * Math.cos(a), 256 + r * Math.sin(a)],
    seam = (i, r) => at(r, (i / 6) * 6.283 + 0.0022 * r); // the stripes are a little twisted
  x.beginPath();
  x.arc(256, 256, 236, 0, 7);
  x.clip();
  [WAX.red, null, WAX.blue, null, WAX.yellow, null].forEach((col, i) => {
    const side = (k) => [30, 100, 170, 236].map((r) => seam(i + k, r));
    if (col) for (const n of [13, 11]) W.scribble(col, 21, side(0), side(1), n, { over: 0.01 });
  });
  for (let i = 0; i < 6; i++) W.line(INK, 11, [6, 80, 160, 232].map((r) => seam(i, r)));
  W.line(INK, 17, W.round(256, 256, 224, 224, -1.9, 1.03), { j: 1 });
  W.done();
  x.globalCompositeOperation = 'destination-over';
  x.fillStyle = PAPER;
  x.fillRect(0, 0, 512, 512);
  return c;
}
