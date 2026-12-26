// The insides of the two buildings where sheep work: the windmill's grinding floor and the lighthouse, from the keeper's room up
// the stairs to the lamp. Painted once while baking (x:mill0 ... x:light2); rooms.js brings them to life. Units: y down.
// Lamplit wood is allowed to be warm here: these rooms are where somebody is at home.
import { mk, rnd, lerp, mix, rgba, vg, hg, poly, N1, curve, onLayer } from '../wilds.js';
import { cloud, peak, FAR, NEAR } from './sky.js';
import { windmill } from '../props.js';
import { warm, cool } from '../night.js';
import { paintLand } from './view.js';
import { paintPeak } from './peak.js';
import { RW, RH, MILLROOM, VIEW, WING, TX0, TX1, TY1, LAMP_H, FLIGHTS, TOWER, PANO, LAMP_W, PILLAR, BAYS } from '../homeplan.js';
import { clamp } from '../util.js';
export * from '../homeplan.js';
const TAU = 6.2832;
const INK = '#1a1836';
// ---- the tools both houses share
const soft = (c, x, y, rx, ry, col, a) => {
  c.save();
  c.translate(x, y);
  c.scale(1, ry / rx);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, rgba(col, a));
  g.addColorStop(0.35, rgba(col, a * 0.6));
  g.addColorStop(0.7, rgba(col, a * 0.16));
  g.addColorStop(1, rgba(col, 0));
  c.fillStyle = g;
  c.fillRect(-rx, -rx, rx * 2, rx * 2);
  c.restore();
};
// a hewn beam from a to b, w thick: lit upper edge, dark lower edge, grain, a knot now and then
function beam(c, a, b, w, R, o = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
    { hi = '#c08a64', body = '#8a5d50', lo = '#4c3246' } = o;
  c.save();
  c.translate(...a);
  c.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]));
  const T = [],
    B = [];
  for (let i = 0; i <= 14; i++) {
    const x = (i / 14) * L;
    T.push([x, -w / 2 + (R() - 0.5) * w * 0.05]);
    B.unshift([x, w / 2 + (R() - 0.5) * w * 0.05]);
  }
  const S = [...T, ...B],
    g = c.createLinearGradient(0, -w / 2, 0, w / 2);
  g.addColorStop(0, hi);
  g.addColorStop(0.3, body);
  g.addColorStop(1, lo);
  c.fillStyle = g;
  poly(c, S);
  c.fill();
  c.save();
  c.clip();
  for (let i = 0; i < (L * w) / 900 + 5; i++) {
    const x = R() * L,
      y = (R() - 0.5) * w * 0.9,
      l = 30 + R() * 90;
    c.strokeStyle = R() < 0.6 ? rgba(lo, 0.45) : rgba(hi, 0.4);
    c.lineWidth = 0.8 + R() * 1.3;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + l / 2, y + (R() - 0.5) * 7, x + l, y);
    c.stroke();
  }
  if (L > 260)
    for (let i = 0; i < L / 330; i++) {
      const x = (i + 0.3 + R() * 0.5) * 330,
        y = (R() - 0.5) * w * 0.35,
        r = w * (0.08 + R() * 0.05);
      c.strokeStyle = rgba(lo, 0.65);
      c.lineWidth = 1.5;
      for (const k of [1, 0.55]) {
        c.beginPath();
        c.ellipse(x, y, r * 1.7 * k, r * k, 0, 0, TAU);
        c.stroke();
      }
    }
  c.restore();
  c.strokeStyle = rgba(INK, 0.55);
  c.lineWidth = 2;
  poly(c, S);
  c.stroke();
  c.restore();
}
const cloth = (c, S, a, b, l = INK) => {
  c.fillStyle = vg(c, [
    [Math.min(...S.map((p) => p[1])), a],
    [Math.max(...S.map((p) => p[1])), b],
  ]);
  poly(c, S);
  c.fill();
  c.strokeStyle = rgba(l, 0.6);
  c.lineWidth = 2;
  c.stroke();
};
// one course after another of rounded stones; pal: [light, middle, dark]; shade(x, y) 0..1 darkens
function stones(c, x0, x1, y0, y1, h, R, pal, shade) {
  for (let y = y0, r = 0; y < y1; y += h, r++)
    for (let x = x0 - (r % 2) * h * 0.9; x < x1;) {
      const w = h * (1.3 + R() * 1.5),
        t = clamp(shade(x + w / 2, y + h / 2) + (R() - 0.5) * 0.12),
        a = mix(pal[0], pal[2], t),
        b = mix(pal[1], pal[2], clamp(t + 0.12));
      c.fillStyle = vg(c, [
        [y, a],
        [y + h, b],
      ]);
      c.beginPath();
      c.roundRect(x + 1.6, y + 1.6, w - 3.2, h - 3.2, h * (0.2 + R() * 0.12));
      c.fill();
      c.strokeStyle = rgba(mix(pal[0], '#ffffff', 0.4), 0.26 * (1 - t));
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(x + 7, y + 3.4);
      c.lineTo(x + w - 9, y + 3.4);
      c.stroke();
      x += w;
    }
}
function planks(c, x0, x1, y0, y1, w, R, hi, lo) {
  for (let x = x0; x < x1;) {
    const k = w * (0.85 + R() * 0.3),
      t = R() * 0.3;
    c.fillStyle = vg(c, [
      [y0, mix(hi, lo, t)],
      [y1, mix(hi, lo, t + 0.55)],
    ]);
    c.fillRect(x, y0, k + 1, y1 - y0);
    c.fillStyle = rgba(INK, 0.4);
    c.fillRect(x, y0, 1.8, y1 - y0);
    for (let i = 0; i < 4; i++) {
      const X = x + 4 + R() * (k - 8);
      c.strokeStyle = rgba(lo, 0.4);
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(X, y0);
      c.quadraticCurveTo(X + (R() - 0.5) * 9, (y0 + y1) / 2, X, y1);
      c.stroke();
    }
    x += k;
  }
}
// a floor of boards running toward the eye
function boards(c, x0, x1, y0, y1, vx, R, hi, lo, n = 26) {
  c.save();
  c.beginPath();
  c.rect(x0, y0, x1 - x0, y1 - y0);
  c.clip();
  c.fillStyle = vg(c, [
    [y0, hi],
    [y1, lo],
  ]);
  c.fillRect(x0, y0, x1 - x0, y1 - y0);
  const far = 0.62,
    X = (u, y) => lerp(vx + (u - vx) * far, u, (y - y0) / (y1 - y0));
  const a = vx - (vx - x0) / far,
    b = vx + (x1 - vx) / far;
  for (let i = 0; i < n; i++) {
    const u = lerp(a, b, i / n),
      v = lerp(a, b, (i + 1) / n),
      t = R();
    c.fillStyle = t < 0.5 ? rgba(lo, t * 0.6) : rgba(hi, (t - 0.5) * 0.7);
    poly(c, [
      [X(u, y0), y0],
      [X(v, y0), y0],
      [X(v, y1), y1],
      [X(u, y1), y1],
    ]);
    c.fill();
    c.strokeStyle = rgba(INK, 0.5);
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(X(u, y0), y0);
    c.lineTo(X(u, y1), y1);
    c.stroke();
    const j = lerp(y0, y1, 0.15 + R() * 0.8);
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(X(u, j), j);
    c.lineTo(X(v, j), j);
    c.stroke();
    for (let q = 0; q < 3; q++) {
      const m = lerp(u, v, 0.15 + R() * 0.7);
      c.strokeStyle = rgba(INK, 0.14);
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(X(m, y0), y0);
      c.lineTo(X(m + 5, y1), y1);
      c.stroke();
    }
  }
  c.restore();
}
const shadow = (c, x, y, rx, ry, a = 0.5) => {
  c.save();
  c.filter = 'blur(5px)';
  c.fillStyle = `rgba(16,12,40,${a})`;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fill();
  c.restore();
};
// a full sack: slumped, tied at the neck, with folds
function sack(c, x, y, w, h, R, o = {}) {
  const lean = o.lean || 0,
    S = curve(
      [
        [x - w * 0.46, y],
        [x - w * 0.54, y - h * 0.3],
        [x - w * 0.42 + lean * 0.5, y - h * 0.66],
        [x - w * 0.12 + lean, y - h * 0.8],
        [x + w * 0.12 + lean, y - h * 0.8],
        [x + w * 0.42 + lean * 0.5, y - h * 0.64],
        [x + w * 0.54, y - h * 0.28],
        [x + w * 0.46, y],
        [x, y + h * 0.05],
        [x - w * 0.46, y],
      ],
      8,
    ),
    g = c.createRadialGradient(x - w * 0.24, y - h * 0.6, 4, x, y - h * 0.3, w);
  g.addColorStop(0, o.a || '#f7ecd2');
  g.addColorStop(0.45, o.b || '#d6c3ac');
  g.addColorStop(1, o.d || '#77688a');
  c.fillStyle = g;
  const N = [
    [x - w * 0.12 + lean, y - h * 0.78],
    [x - w * 0.22 + lean, y - h * 0.98],
    [x - w * 0.06 + lean, y - h * 0.93],
    [x + w * 0.04 + lean, y - h * 1.02],
    [x + w * 0.2 + lean, y - h * 0.95],
    [x + w * 0.12 + lean, y - h * 0.78],
  ];
  for (const q of [N, S]) {
    poly(c, q);
    c.fill();
    c.strokeStyle = rgba('#40345c', 0.75);
    c.lineWidth = 2.2;
    c.stroke();
  }
  c.strokeStyle = 'rgba(94,78,112,.4)';
  c.lineWidth = 1.8;
  for (let i = 0; i < 5; i++) {
    const u = (i - 2) / 2.4;
    c.beginPath();
    c.moveTo(x + lean + u * w * 0.12, y - h * 0.74);
    c.quadraticCurveTo(x + u * w * 0.44, y - h * 0.56, x + u * w * (0.42 + R() * 0.08), y - h * (0.2 + R() * 0.2));
    c.stroke();
  }
  c.strokeStyle = '#a9743f';
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(x - w * 0.13 + lean, y - h * 0.79);
  c.lineTo(x + w * 0.13 + lean, y - h * 0.79);
  c.stroke();
  if (o.mark) {
    c.save();
    c.translate(x + 2, y - h * 0.34);
    c.scale(w / 120, w / 120);
    c.strokeStyle = 'rgba(92,104,160,.75)';
    c.lineWidth = 3.4;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(0, 0, 20, 0, TAU);
    c.stroke();
    c.beginPath();
    c.moveTo(0, 13);
    c.lineTo(0, -12);
    for (const v of [-8, -1, 6]) {
      c.moveTo(0, v + 4);
      c.lineTo(-7, v - 3);
      c.moveTo(0, v + 4);
      c.lineTo(7, v - 3);
    }
    c.stroke();
    c.restore();
  }
}
function wheat(c, x, y, l, R) {
  for (let i = 0; i < 17; i++) {
    const a = (i - 8) * 0.055 + (R() - 0.5) * 0.05,
      L = l * (0.86 + R() * 0.2),
      X = x + Math.sin(a) * L,
      Y = y + Math.cos(a) * L;
    c.strokeStyle = R() < 0.5 ? '#d9ab58' : '#b98645';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(x - Math.sin(a) * l * 0.3, y - l * 0.24);
    c.lineTo(X, Y);
    c.stroke();
    for (let k = 0; k < 5; k++)
      for (const s of [-1, 1]) {
        c.fillStyle = k % 2 ? '#f0cc72' : '#dba94f';
        c.beginPath();
        c.ellipse(X + Math.sin(a) * k * 6 + s * 3, Y + Math.cos(a) * k * 6, 2.5, 5, -a + s * 0.45, 0, TAU);
        c.fill();
      }
  }
  c.strokeStyle = '#6d7fc0';
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(x - 9, y + 1);
  c.lineTo(x + 9, y + 1);
  c.stroke();
}
function jug(c, x, y, s, col) {
  c.fillStyle = hg(c, x - 20 * s, x + 20 * s, [
    [0, mix(col, '#ffffff', 0.55)],
    [0.4, col],
    [1, mix(col, '#14163c', 0.6)],
  ]);
  poly(
    c,
    curve(
      [
        [x - 13 * s, y],
        [x - 21 * s, y - 20 * s],
        [x - 11 * s, y - 42 * s],
        [x - 13 * s, y - 54 * s],
        [x + 13 * s, y - 54 * s],
        [x + 11 * s, y - 42 * s],
        [x + 21 * s, y - 20 * s],
        [x + 13 * s, y],
        [x - 13 * s, y],
      ],
      6,
    ),
  );
  c.fill();
  c.strokeStyle = rgba(INK, 0.6);
  c.lineWidth = 2;
  c.stroke();
  c.strokeStyle = mix(col, '#14163c', 0.35);
  c.lineWidth = 5 * s;
  c.beginPath();
  c.arc(x + 19 * s, y - 32 * s, 11 * s, -1.6, 1.5);
  c.stroke();
}
function books(c, x0, x1, y, R, h = 44) {
  const C = ['#5f82cc', '#46918f', '#8a76c2', '#c98f56', '#3d68aa', '#a8c4da', '#a85f5c'];
  for (let x = x0; x < x1;) {
    const w = 9 + R() * 12,
      H = h * (0.72 + R() * 0.36),
      t = R() < 0.12 ? 0.2 : 0,
      col = C[Math.floor(R() * C.length)];
    c.save();
    c.translate(x + w / 2, y);
    c.rotate(t);
    c.fillStyle = hg(c, -w / 2, w / 2, [
      [0, mix(col, '#ffffff', 0.25)],
      [0.5, col],
      [1, mix(col, INK, 0.5)],
    ]);
    c.fillRect(-w / 2, -H, w, H);
    c.fillStyle = 'rgba(255,240,206,.65)';
    c.fillRect(-w / 2, -H * 0.82, w, 2.2);
    c.fillRect(-w / 2, -H * 0.22, w, 1.8);
    c.restore();
    x += w + 1.4 + t * 36;
  }
}
const shelf = (c, x0, x1, y, R) => {
  shadow(c, (x0 + x1) / 2, y + 16, (x1 - x0) / 2, 9, 0.35);
  beam(c, [x0, y + 7], [x1, y + 7], 15, R);
  for (const x of [x0 + 22, x1 - 22]) beam(c, [x, y + 14], [x, y + 36], 9, R);
};
function framed(c, x, y, w, h, R, paint) {
  shadow(c, x + 6, y + 8, w * 0.55, h * 0.55, 0.35);
  c.fillStyle = '#e9e2d6';
  c.fillRect(x - w / 2, y - h / 2, w, h);
  c.save();
  c.beginPath();
  c.rect(x - w / 2, y - h / 2, w, h);
  c.clip();
  c.translate(x, y);
  paint(c, w, h);
  c.restore();
  const s = 11;
  for (const [a, b] of [
    [
      [x - w / 2 - s, y - h / 2],
      [x + w / 2 + s, y - h / 2],
    ],
    [
      [x - w / 2 - s, y + h / 2],
      [x + w / 2 + s, y + h / 2],
    ],
    [
      [x - w / 2, y - h / 2],
      [x - w / 2, y + h / 2],
    ],
    [
      [x + w / 2, y - h / 2],
      [x + w / 2, y + h / 2],
    ],
  ])
    beam(c, a, b, s, R, { hi: '#e2b26a', body: '#a5733f', lo: '#5a3a3c' });
}
const sheepy = (c, x, y, s) => {
  c.fillStyle = '#3b4470';
  for (const u of [-0.5, -0.2, 0.25, 0.5]) c.fillRect(x + u * s, y, s * 0.12, s * 0.42);
  c.fillStyle = '#fbf7ee';
  for (let i = 0; i < 7; i++) {
    c.beginPath();
    c.arc(x + Math.cos(i * 0.9) * s * 0.5, y + Math.sin(i * 0.9) * s * 0.26, s * 0.3, 0, TAU);
    c.fill();
  }
  c.fillStyle = '#e8c9a8';
  c.beginPath();
  c.ellipse(x + s * 0.78, y - s * 0.12, s * 0.2, s * 0.26, 0, 0, TAU);
  c.fill();
  c.fillStyle = INK;
  c.beginPath();
  c.arc(x + s * 0.82, y - s * 0.14, s * 0.05, 0, TAU);
  c.fill();
};
const nightSky = (c, x0, x1, y0, y1, n, sd) => {
  c.fillStyle = vg(c, [
    [y0, '#0b2c66'],
    [lerp(y0, y1, 0.6), '#2262a8'],
    [y1, '#5fa2d8'],
  ]);
  c.fillRect(x0, y0, x1 - x0, y1 - y0);
  const R = rnd(sd);
  for (let i = 0; i < n; i++) {
    const x = lerp(x0, x1, R()),
      y = lerp(y0, y1, R() * R() * 0.85),
      r = 0.6 + R() * R() * 1.7;
    c.fillStyle = `rgba(240,246,255,${0.35 + R() * 0.6})`;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
    if (r > 1.9) {
      soft(c, x, y, 12, 12, '#dcebff', 0.5);
    }
  }
};
// a smooth plaster moulding round an opening
const mould = (c, P, w) => {
  c.save();
  c.lineJoin = 'round';
  for (const [k, col] of [
    [2.3, rgba(INK, 0.45)],
    [2.12, '#7d8fc4'],
    [1.86, '#eef1fb'],
    [1.35, '#b9c5e6'],
    [1.0, '#6f82ba'],
  ]) {
    c.strokeStyle = col;
    c.lineWidth = w * k;
    P();
    c.stroke();
  }
  c.restore();
};
// an arched window seen from inside; inner: what is behind the glass; the sill holds things
function archWin(c, x, y, w, h, R, inner) {
  const P = () => {
    c.beginPath();
    c.moveTo(x - w / 2, y);
    c.lineTo(x - w / 2, y - h + w / 2);
    c.arc(x, y - h + w / 2, w / 2, Math.PI, 0);
    c.lineTo(x + w / 2, y);
    c.closePath();
  };
  mould(c, P, 26);
  c.save();
  P();
  c.clip();
  inner(c);
  c.restore();
  c.strokeStyle = '#6d4a50';
  c.lineWidth = 9;
  P();
  c.stroke();
  c.strokeStyle = '#c08a64';
  c.lineWidth = 2.4;
  P();
  c.stroke();
  c.lineWidth = 5;
  c.strokeStyle = '#7d5650';
  c.beginPath();
  c.moveTo(x, y - h);
  c.lineTo(x, y);
  c.moveTo(x - w / 2, y - h * 0.46);
  c.lineTo(x + w / 2, y - h * 0.46);
  c.stroke();
  beam(c, [x - w * 0.66, y + 8], [x + w * 0.66, y + 8], 18, R, { hi: '#d2dcf0', body: '#93a6d0', lo: '#43568e' });
  soft(c, x, y - h * 0.4, w * 1.3, h, '#7fb8ea', 0.2);
}
const lampAt = (c, x, y, r, a = 0.6) => {
  c.save();
  c.globalCompositeOperation = 'soft-light';
  soft(c, x, y, r, r, '#ffd48a', a);
  soft(c, x, y, r * 0.6, r * 0.6, '#fff0c0', a);
  c.restore();
  c.save();
  c.globalCompositeOperation = 'screen';
  soft(c, x, y, r * 0.9, r * 0.9, '#c06a2c', a * 0.3);
  c.restore();
};
const gloom = (c, x, y, rx, ry, col, a) => {
  c.save();
  c.globalCompositeOperation = 'multiply';
  const g = c.createRadialGradient(0, 0, rx * 0.3, 0, 0, rx);
  g.addColorStop(0, rgba(col, 0));
  g.addColorStop(0.6, rgba(col, a * 0.5));
  g.addColorStop(1, rgba(col, a));
  c.translate(x, y);
  c.scale(1, ry / rx);
  c.fillStyle = g;
  c.fillRect(-4000, -4000, 8000, 8000);
  c.restore();
};

// ================================================================ the windmill
export function paintMill(c) {
  warm(() => {
    const R = rnd(404),
      M = MILLROOM,
      FL = 700;
    // the round wall: whitewash over stone, bare where it has come off
    c.fillStyle = hg(c, 0, RW, [
      [0, '#39365f'],
      [0.3, '#8b81a0'],
      [0.52, '#a5949f'],
      [0.75, '#7b6f93'],
      [1, '#2f2d56'],
    ]);
    c.fillRect(0, 0, RW, RH);
    {
      const S = rnd(12),
        P = [
          [80, 520, 120, 150],
          [900, 470, 90, 70],
          [1330, 520, 150, 110],
          [330, 180, 110, 80],
          [1560, 260, 120, 130],
          [846, 640, 120, 50],
          [420, 670, 160, 40],
        ];
      onLayer(
        c,
        (q) => {
          stones(q, -20, RW + 20, 60, FL + 20, 44, S, ['#b9bcd6', '#7f86b4', '#343a6c'], (x) => Math.abs(x / RW - 0.5) * 1.3);
        },
        (q) => {
          const o = mk(q.canvas.width, q.canvas.height),
            z = o.getContext('2d');
          z.setTransform(q.getTransform());
          z.filter = 'blur(5px)';
          for (const [x, y, a, b] of P) {
            const L = [];
            for (let i = 0; i <= 40; i++) {
              const t = (i / 40) * TAU,
                r = 0.72 + 0.5 * N1(((i * 0.9) % 36) + x);
              L.push([x + Math.cos(t) * a * r, y + Math.sin(t) * b * r]);
            }
            z.fillStyle = '#000';
            poly(z, L);
            z.fill();
          }
          z.filter = 'none';
          q.save();
          q.setTransform(1, 0, 0, 1, 0, 0);
          q.globalCompositeOperation = 'destination-in';
          q.drawImage(o, 0, 0);
          q.restore();
        },
      );
    }
    for (let i = 0; i < 90; i++) {
      const x = R() * RW,
        y = R() * FL,
        w = 40 + R() * 130;
      c.fillStyle = R() < 0.5 ? 'rgba(255,240,224,.05)' : 'rgba(40,34,84,.06)';
      c.beginPath();
      c.ellipse(x, y, w, w * 0.25, (R() - 0.5) * 0.4, 0, TAU);
      c.fill();
    }
    // timber frame
    for (const x of [330, M.small[0], 1400]) {
      shadow(c, x + 26, 400, 16, 330, 0.28);
      beam(c, [x, 60], [x, FL + 6], 44, R);
    }
    beam(c, [1400, 330], [1520, 110], 26, R);
    beam(c, [330, 300], [250, 110], 24, R);
    // the beam that carries the end of the wind shaft, from post to post, and the block the small wheel's axle runs in
    shadow(c, 1160, M.hub[1] + 30, 250, 14, 0.3);
    beam(c, [M.small[0] - 16, M.hub[1]], [1422, M.hub[1]], 40, R);
    beam(c, [M.small[0] - 40, M.small[1]], [M.small[0] + 40, M.small[1]], 34, R);
    // the arm that holds the hopper over the stone
    shadow(c, 1020, 478, 100, 10, 0.3);
    beam(c, [M.small[0] + 10, 546], [1040, 462], 15, R);
    beam(c, [M.small[0] - 10, 454], [1112, 454], 20, R);
    // the floor
    boards(c, 0, RW, FL, RH, 836, R, '#a77d68', '#3d2b48', 24);
    shadow(c, M.small[0] + 14, 848, 96, 13, 0.55);
    c.fillStyle = rgba(INK, 0.35);
    c.fillRect(0, FL - 4, RW, 12);
    {
      const S = rnd(5);
      for (let i = 0; i < 260; i++) {
        const a = S() * TAU,
          d = Math.pow(S(), 0.6),
          x = 1290 + Math.cos(a) * 220 * d,
          y = 800 + Math.sin(a) * 46 * d;
        c.fillStyle = `rgba(255,246,228,${0.1 + S() * 0.24})`;
        c.beginPath();
        c.ellipse(x, y, 6 + S() * 26, 2 + S() * 5, 0, 0, TAU);
        c.fill();
      }
    }
    // way out: an open door, night outside
    {
      const { x, y, w, h } = M.door,
        P = () => {
          c.beginPath();
          c.moveTo(x - w / 2, y);
          c.lineTo(x - w / 2, y - h + w * 0.42);
          c.ellipse(x, y - h + w * 0.42, w / 2, w * 0.42, 0, Math.PI, TAU);
          c.lineTo(x + w / 2, y);
          c.closePath();
        };
      for (let i = 0; i <= 8; i++) {
        const a = Math.PI * (1 + i / 8);
        c.save();
        c.translate(x + Math.cos(a) * (w / 2 + 17), y - h + w * 0.42 + Math.sin(a) * (w * 0.42 + 17));
        c.rotate(a + Math.PI / 2);
        c.fillStyle = mix('#a9aed0', '#4a4f86', R() * 0.6);
        c.beginPath();
        c.roundRect(-20, -17, 40, 34, 7);
        c.fill();
        c.restore();
      }
      for (let i = 0; i < 5; i++)
        for (const s of [-1, 1]) {
          c.fillStyle = mix('#a9aed0', '#4a4f86', R() * 0.7);
          c.beginPath();
          c.roundRect(x + s * (w / 2 + 17) - 18, y - 50 * i - 48, 36, 46, 7);
          c.fill();
        }
      c.save();
      P();
      c.clip();
      nightSky(c, x - w / 2, x + w / 2, y - h, y - 60, 30, 8); // it leads onto the stage, high round the mill's waist: hills far below, the railing, boards
      c.fillStyle = '#2a6f9c';
      poly(
        c,
        curve(
          [
            [x - 100, y - 116],
            [x - 20, y - 134],
            [x + 100, y - 108],
            [x + 100, y + 20],
            [x - 100, y + 20],
            [x - 100, y - 116],
          ],
          8,
        ),
      );
      c.fill();
      c.fillStyle = vg(c, [
        [y - 100, '#3b93a0'],
        [y - 30, '#1c5a72'],
      ]);
      poly(
        c,
        curve(
          [
            [x - 100, y - 92],
            [x, y - 84],
            [x + 100, y - 98],
            [x + 100, y + 10],
            [x - 100, y + 10],
            [x - 100, y - 92],
          ],
          6,
        ),
      );
      c.fill();
      boards(c, x - 100, x + 100, y - 30, y + 8, x, R, '#a77d68', '#5a4256', 9);
      for (const v of [58, 92]) beam(c, [x - 100, y - 30 - v], [x + 100, y - 30 - v], 9, R);
      for (const u of [-52, 0, 52]) beam(c, [x + u, y - 26], [x + u, y - 128], 11, R);
      c.restore();
      c.strokeStyle = '#6d4a50';
      c.lineWidth = 11;
      P();
      c.stroke();
      c.strokeStyle = '#c08a64';
      c.lineWidth = 2.6;
      P();
      c.stroke();
      // the leaf, swung inward
      c.save();
      const D = [
        [x + w / 2, y + 2],
        [x + w / 2 + 62, y + 34],
        [x + w / 2 + 62, y - h + 44],
        [x + w / 2 + 34, y - h + 22],
        [x + w / 2, y - h + w * 0.42],
      ];
      c.fillStyle = hg(c, x + w / 2, x + w / 2 + 62, [
        [0, '#4c5fa2'],
        [1, '#8199d6'],
      ]);
      poly(c, D);
      c.fill();
      c.clip();
      c.strokeStyle = 'rgba(24,26,70,.5)';
      c.lineWidth = 2.4;
      for (const u of [0.25, 0.5, 0.75]) {
        c.beginPath();
        c.moveTo(x + w / 2 + 62 * u, y - h);
        c.lineTo(x + w / 2 + 62 * u, y + 40);
        c.stroke();
      }
      c.fillStyle = '#2a2f5e';
      for (const v of [0.24, 0.74]) {
        poly(c, [
          [x + w / 2, y - h * v],
          [x + w / 2 + 62, y - h * v + 20 * v],
          [x + w / 2 + 62, y - h * v + 20 * v + 13],
          [x + w / 2, y - h * v + 11],
        ]);
        c.fill();
      }
      c.restore();
      c.strokeStyle = rgba(INK, 0.7);
      c.lineWidth = 2.4;
      poly(c, D);
      c.stroke();
      c.fillStyle = '#ffd88a';
      c.beginPath();
      c.arc(x + w / 2 + 50, y - h * 0.44, 5.5, 0, TAU);
      c.fill();
    }
    // the window: a deep stone arch with a wide sill
    {
      const { x, y, w, h } = M.win,
        r = w / 2;
      for (let i = 0; i <= 16; i++) {
        const a = Math.PI * (1 + i / 16);
        c.save();
        c.translate(x + Math.cos(a) * (r + 25), y - h + r + Math.sin(a) * (r + 25));
        c.rotate(a + Math.PI / 2);
        const k = i / 18 + R() * 0.2;
        c.fillStyle = vg(c, [
          [-24, mix('#dcdcea', '#6f76a8', k)],
          [24, mix('#9ba2c8', '#444b82', k)],
        ]);
        c.beginPath();
        c.roundRect(-r * 0.115, -25, r * 0.23, 50, 8);
        c.fill();
        c.strokeStyle = rgba(INK, 0.4);
        c.lineWidth = 1.8;
        c.stroke();
        c.restore();
      }
      for (let i = 0; i < 6; i++)
        for (const s of [-1, 1]) {
          const k = R() * 0.3 + (s > 0 ? 0.35 : 0),
            Y = y - i * 44;
          c.fillStyle = vg(c, [
            [Y - 44, mix('#dcdcea', '#6f76a8', k)],
            [Y, mix('#9ba2c8', '#444b82', k)],
          ]);
          c.beginPath();
          c.roundRect(x + s * (r + 25) - 25, Y - 42, 50, 41, 7);
          c.fill();
          c.strokeStyle = rgba(INK, 0.4);
          c.lineWidth = 1.8;
          c.stroke();
        }
      c.fillStyle = vg(c, [
        [y - 6, '#eef0f8'],
        [y + 14, '#a5add2'],
        [y + 34, '#535a92'],
      ]);
      c.beginPath();
      c.roundRect(x - r - 62, y - 4, w + 124, 36, 8);
      c.fill();
      c.strokeStyle = rgba(INK, 0.5);
      c.lineWidth = 2;
      c.stroke();
    }
    // workbench under the window: loaves, a jug, a bowl, a rolling pin
    {
      const T = 632,
        a = 398,
        b = 800;
      shadow(c, 600, 744, 226, 18, 0.45);
      for (const x of [a + 26, b - 26]) {
        beam(c, [x, T + 20], [x - 4, 748], 24, R);
      }
      beam(c, [a + 30, 712], [b - 30, 712], 13, R);
      beam(c, [a, T + 10], [b, T + 10], 26, R, { hi: '#dca876', body: '#a06f56', lo: '#5a3b48' });
      for (const [x, s] of [
        [484, 1],
        [546, 0.86],
        [515, 0.8],
      ]) {
        const Y = T - 4 - (x === 515 ? 28 : 0);
        c.fillStyle = vg(c, [
          [Y - 34 * s, '#f3c178'],
          [Y, '#a8653a'],
        ]);
        c.beginPath();
        c.ellipse(x, Y - 15 * s, 38 * s, 19 * s, 0, 0, TAU);
        c.fill();
        c.strokeStyle = 'rgba(84,44,44,.7)';
        c.lineWidth = 2;
        c.stroke();
        c.strokeStyle = 'rgba(255,240,206,.85)';
        c.lineWidth = 3;
        for (const u of [-14, 0, 14]) {
          c.beginPath();
          c.moveTo(x + u * s - 5, Y - 8 * s);
          c.lineTo(x + u * s + 6, Y - 28 * s);
          c.stroke();
        }
      }
      jug(c, 742, T - 2, 1.05, '#6f92d8');
      c.fillStyle = hg(c, 610, 690, [
        [0, '#e9eefb'],
        [1, '#6577b2'],
      ]);
      c.beginPath();
      c.moveTo(606, T - 34);
      c.quadraticCurveTo(614, T, 634, T - 1);
      c.lineTo(664, T - 1);
      c.quadraticCurveTo(686, T, 692, T - 34);
      c.closePath();
      c.fill();
      c.strokeStyle = rgba(INK, 0.55);
      c.lineWidth = 2;
      c.stroke();
      c.fillStyle = '#fffaf0';
      c.beginPath();
      c.ellipse(649, T - 35, 42, 12, 0, 0, TAU);
      c.fill();
      c.stroke();
      beam(c, [446, 698], [530, 700], 12, R, { hi: '#e8bd8c', body: '#c08a64', lo: '#7a5250' });
      sack(c, 704, 748, 84, 78, R, {});
    }
    // candle on the sill, wheat on the beams, sieve and scoop on the wall
    {
      const [x, y] = M.candle;
      c.fillStyle = '#f7edd4';
      c.beginPath();
      c.roundRect(x - 8, y - 22, 16, 30, 3);
      c.fill();
    }
    {
      const S = rnd(9);
      for (const [x, y, l] of [
        [262, 150, 92],
        [420, 118, 78],
        [1600, 130, 88],
      ])
        wheat(c, x, y, l, S);
      const X = 1296,
        Y = 470;
      shadow(c, X + 5, Y + 7, 46, 46, 0.35);
      c.fillStyle = '#e7d9bd';
      c.beginPath();
      c.arc(X, Y, 42, 0, TAU);
      c.fill();
      c.strokeStyle = 'rgba(120,92,84,.55)';
      c.lineWidth = 1.2;
      for (let i = -40; i <= 40; i += 7) {
        const h = Math.sqrt(1600 - i * i);
        c.beginPath();
        c.moveTo(X + i, Y - h);
        c.lineTo(X + i, Y + h);
        c.moveTo(X - h, Y + i);
        c.lineTo(X + h, Y + i);
        c.stroke();
      }
      c.strokeStyle = '#a56f4c';
      c.lineWidth = 9;
      c.beginPath();
      c.arc(X, Y, 42, 0, TAU);
      c.stroke();
    }
    // ladder to the cap, sacks, barrels on the right
    {
      shadow(c, 1530, 752, 170, 20, 0.45);
      for (const x of [1452, 1532]) beam(c, [x, 744], [x + 34, 40], 15, R);
      for (let i = 0; i < 13; i++) {
        const t = (i + 0.6) / 13.4,
          X = 1452 + 34 * t,
          Y = 744 - 704 * t;
        beam(c, [X - 4, Y], [X + 84, Y], 11, R);
      }
      const S = rnd(44);
      sack(c, 1628, 748, 122, 146, S, { mark: 1 });
      sack(c, 1470, 764, 118, 140, S, { mark: 1, lean: 6 });
      sack(c, 1570, 790, 130, 142, S, { mark: 1, lean: -5 });
    }
    // the grinding stones in their wooden tub, on a platform, with a spout
    {
      const [x, y, rx, ry] = M.vat;
      shadow(c, x, 806, 250, 26, 0.5);
      for (const s of [-1, 1]) beam(c, [x + s * 150, 730], [x + s * 158, 806], 34, R);
      beam(c, [x - 200, 734], [x + 200, 734], 30, R, { hi: '#d09a70' });
      const B = y + 84;
      c.fillStyle = hg(c, x - rx, x + rx, [
        [0, '#8a5d50'],
        [0.22, '#d29e72'],
        [0.6, '#8a5b52'],
        [1, '#3f2a42'],
      ]);
      c.beginPath();
      c.moveTo(x - rx, y);
      c.lineTo(x - rx * 0.98, B);
      c.ellipse(x, B, rx * 0.98, ry * 0.6, 0, Math.PI, 0, true);
      c.lineTo(x + rx, y);
      c.closePath();
      c.fill();
      c.strokeStyle = 'rgba(40,24,52,.45)';
      c.lineWidth = 2;
      for (let i = 1; i < 18; i++) {
        const a = (Math.PI * i) / 18,
          X = x - Math.cos(a) * rx;
        c.beginPath();
        c.moveTo(X, y + Math.sin(a) * ry);
        c.lineTo(X, B + Math.sin(a) * ry * 0.6);
        c.stroke();
      }
      for (const v of [0.2, 0.78]) {
        c.strokeStyle = '#39406f';
        c.lineWidth = 9;
        c.beginPath();
        c.ellipse(x, y + 84 * v, rx * 1.005, ry * lerp(1, 0.6, v), 0, 0, Math.PI);
        c.stroke();
        c.strokeStyle = 'rgba(170,190,240,.5)';
        c.lineWidth = 1.6;
        c.beginPath();
        c.ellipse(x, y + 84 * v - 3, rx * 1.005, ry * lerp(1, 0.6, v), 0, 0.2, Math.PI);
        c.stroke();
      }
      c.fillStyle = '#2b2340';
      c.beginPath();
      c.ellipse(x, y, rx, ry, 0, 0, TAU);
      c.fill();
      c.strokeStyle = '#d8a87c';
      c.lineWidth = 9;
      c.beginPath();
      c.ellipse(x, y, rx - 2, ry - 1, 0, 0, TAU);
      c.stroke();
      c.strokeStyle = rgba(INK, 0.45);
      c.lineWidth = 1.5;
      c.beginPath();
      c.ellipse(x, y, rx + 3, ry + 3, 0, 0, TAU);
      c.stroke();
      const [sx, sy] = M.spout;
      beam(c, [x + rx - 26, 688], [sx - 6, sy - 4], 30, R, { hi: '#e0ac7c' });
    }
    // the open sack the flour runs into
    {
      const [sx, sy] = M.spout,
        x = sx + 6,
        y = 812;
      shadow(c, x, y + 4, 76, 14, 0.45);
      c.fillStyle = hg(c, x - 60, x + 60, [
        [0, '#fbf1da'],
        [0.4, '#dccab4'],
        [1, '#7d6d90'],
      ]);
      const S = curve(
        [
          [x - 52, y],
          [x - 60, y - 34],
          [x - 48, y - 72],
          [x + 48, y - 72],
          [x + 60, y - 34],
          [x + 52, y],
          [x, y + 8],
          [x - 52, y],
        ],
        8,
      );
      poly(c, S);
      c.fill();
      c.strokeStyle = rgba('#40345c', 0.75);
      c.lineWidth = 2.2;
      c.stroke();
      c.fillStyle = '#b8a69c';
      c.beginPath();
      c.ellipse(x, y - 74, 52, 13, 0, 0, TAU);
      c.fill();
      c.stroke();
      c.fillStyle = '#fffaf0';
      c.beginPath();
      c.ellipse(x, y - 73, 44, 9, 0, 0, TAU);
      c.fill();
    }
    // light: the lantern in the middle, blue from the window and the door, gloom in the corners
    gloom(c, 830, 470, 1050, 700, '#2a2a66', 0.86);
    lampAt(c, M.lantern[0], M.lantern[1] + 40, 560, 0.8);
    lampAt(c, 1000, 430, 560, 0.7);
    lampAt(c, M.candle[0], M.candle[1] - 30, 230, 0.7);
    c.save();
    c.globalCompositeOperation = 'screen';
    soft(c, M.win.x, 700, 340, 120, '#2f66a8', 0.4);
    soft(c, M.door.x + 40, 760, 250, 90, '#3f86c0', 0.45);
    c.restore();
    // ceiling: joists and boards
    {
      const S = rnd(3);
      c.fillStyle = '#1d1838';
      c.fillRect(0, 0, RW, 44);
      for (let x = 40; x < RW; x += 128)
        beam(c, [x + (x - 836) * 0.06, -10], [x, 46], 40, S, { hi: '#7d5650', body: '#5a3c4c', lo: '#2c2040' });
      beam(c, [-20, 62], [RW + 20, 62], 48, S, { hi: '#a87a5e', body: '#7a5250', lo: '#3c2a44' });
    }
    // the window is a real hole: the night outside is another picture
    {
      const { x, y, w, h } = M.win,
        r = w / 2;
      c.save();
      c.globalCompositeOperation = 'destination-out';
      c.beginPath();
      c.moveTo(x - r, y - 4);
      c.lineTo(x - r, y - h + r);
      c.arc(x, y - h + r, r, Math.PI, 0);
      c.lineTo(x + r, y - 4);
      c.closePath();
      c.fill();
      c.restore();
      const A = () => {
        c.beginPath();
        c.moveTo(x - r + 6, y - 4);
        c.lineTo(x - r + 6, y - h + r);
        c.arc(x, y - h + r, r - 6, Math.PI, 0);
        c.lineTo(x + r - 6, y - 4);
      };
      c.strokeStyle = '#4a3346';
      c.lineWidth = 15;
      A();
      c.stroke();
      c.strokeStyle = '#a97a60';
      c.lineWidth = 4;
      A();
      c.stroke();
      beam(c, [x, y - h + 6], [x, y - 4], 11, R, { hi: '#a97a60', body: '#6f4a4e', lo: '#3c2a44' });
      beam(c, [x - r + 8, y - h * 0.44], [x + r - 8, y - h * 0.44], 11, R, { hi: '#a97a60', body: '#6f4a4e', lo: '#3c2a44' });
      // a little plant and the candle holder on the sill
      c.fillStyle = hg(c, 716, 760, [
        [0, '#d98f62'],
        [1, '#6f4350'],
      ]);
      poly(c, [
        [716, 520],
        [762, 520],
        [754, 556],
        [724, 556],
      ]);
      c.fill();
      c.strokeStyle = rgba(INK, 0.6);
      c.lineWidth = 2;
      c.stroke();
      for (let i = 0; i < 9; i++) {
        const a = -1.2 + i * 0.3,
          l = 40 + 16 * Math.sin(i * 2.1);
        c.fillStyle = i % 2 ? '#4fa988' : '#8fd6a0';
        c.beginPath();
        c.moveTo(739, 522);
        c.quadraticCurveTo(739 + Math.sin(a) * l * 0.4 - 7, 522 - l * 0.7, 739 + Math.sin(a) * l, 522 - Math.cos(a) * l);
        c.quadraticCurveTo(739 + Math.sin(a) * l * 0.4 + 8, 522 - l * 0.5, 739, 522);
        c.fill();
      }
      const [kx, ky] = M.candle;
      void kx;
      void ky;
    }
  });
}
// sacks and a beam close to the eye
export function paintMillFront(c) {
  warm(() => {
    const R = rnd(66),
      D = { hi: '#4a3550', body: '#2c2040', lo: '#17122c' };
    beam(c, [-40, 14], [RW + 40, 4], 70, R, D);
    beam(c, [-26, -20], [-8, RH + 20], 84, R, D);
    beam(c, [RW + 24, -20], [RW + 10, RH + 20], 84, R, D);
    const o = { a: '#6a6390', b: '#463f6c', d: '#1f1b3e' };
    sack(c, 96, 985, 210, 190, R, o);
    sack(c, 250, 1002, 170, 150, R, o);
    sack(c, 1560, 990, 220, 200, R, { ...o, lean: -8 });
  });
}
// what the miller sees: hills, woods and the pond in the moonlight (painted in the level's palette)
export function paintMillView(c) {
  const { w, h } = VIEW;
  nightSky(c, 0, w, 0, h * 0.72, 130, 21);
  warm(() => {});
  const P = { rim: '#c3dcfb', lit: '#5f9ae4', body: '#2f6fc4', low: '#2561b2', deep: '#184b98' };
  cloud(c, 130, 430, 330, 90, 5, P, 0.8);
  cloud(c, 480, 440, 380, 120, 12, P, 0.8);
  const hill = (y, a, f, s, cols) => {
    const L = [];
    for (let x = -10; x <= w + 10; x += 10) L.push([x, y + Math.sin(x * f + s) * a + 5 * N1(x * 0.03 + s)]);
    c.fillStyle = vg(c, [
      [y - a, cols[0]],
      [y + 90, cols[1]],
    ]);
    poly(c, [...L, [w + 10, h + 10], [-10, h + 10]]);
    c.fill();
    c.strokeStyle = 'rgba(190,232,240,.5)';
    c.lineWidth = 1.6;
    c.beginPath();
    L.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
    c.stroke();
    return L;
  };
  c.fillStyle = vg(c, [
    [380, 'rgba(120,180,226,0)'],
    [450, 'rgba(120,180,226,.6)'],
  ]);
  c.fillRect(0, 380, w, 90);
  const R = rnd(14),
    wood = (L, n, s) => {
      for (let i = 0; i < n; i++) {
        const [x, y] = L[Math.floor(R() * L.length)],
          q = s * (0.6 + R() * 0.7);
        c.fillStyle = R() < 0.5 ? '#2f7f9a' : '#226a88';
        c.beginPath();
        c.moveTo(x - q * 0.5, y + 5);
        c.lineTo(x, y - q * 1.6);
        c.lineTo(x + q * 0.5, y + 5);
        c.fill();
      }
    };
  hill(446, 16, 0.012, 1, ['#4a90c0', '#2f6ea6']);
  const b = hill(470, 14, 0.016, 3.4, ['#3f93b0', '#2a7596']);
  wood(b.slice(0, 24), 26, 17);
  wood(b.slice(44), 16, 17);
  const a = hill(500, 18, 0.011, 5, ['#54b0a8', '#2a8a90']);
  wood(a.slice(38), 7, 25);
  c.fillStyle = '#bfe6f6';
  c.beginPath();
  c.ellipse(210, 540, 74, 11, 0, 0, TAU);
  c.fill();
  c.fillStyle = '#5fb0d6';
  c.beginPath();
  c.ellipse(210, 543, 70, 8, 0, 0, TAU);
  c.fill();
  c.strokeStyle = '#a5cfd6';
  c.lineWidth = 9;
  c.beginPath();
  c.moveTo(330, 640);
  c.bezierCurveTo(350, 580, 450, 580, 430, 545);
  c.bezierCurveTo(420, 526, 480, 520, 500, 508);
  c.stroke();
  for (const [x, y, s] of [
    [300, 532, 11],
    [330, 540, 12],
    [382, 528, 10],
    [120, 560, 13],
  ])
    sheepy(c, x, y, s);
  {
    const F = (i) => {
      const z = 1 + i * 0.16;
      return [60 + (250 / z) * 1.7, 505 + 96 / z, 46 / z];
    };
    c.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      const [x, y, q] = F(i),
        [X, Y, Q] = F(i + 1);
      c.strokeStyle = '#7f92cc';
      for (const v of [0.45, 0.8]) {
        c.lineWidth = q * 0.1;
        c.beginPath();
        c.moveTo(x, y - q * v);
        c.lineTo(X, Y - Q * v);
        c.stroke();
      }
      c.strokeStyle = '#a9b9e4';
      c.lineWidth = q * 0.17;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x, y - q);
      c.stroke();
    }
  }
  for (let i = 0; i < 240; i++) {
    const x = R() * w,
      y = 530 + R() * 100;
    c.strokeStyle = 'rgba(150,226,206,.3)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + 2, y - 7);
    c.stroke();
  }
}
// one wing of the mill, seen from behind: spar, lattice and moonlit cloth. The hub is at the left edge, middle height
export function paintWing(c) {
  const { w, h } = WING,
    m = 46,
    R = rnd(31);
  const a = 150,
    b = w - 10;
  const g = c.createLinearGradient(0, m, 0, h);
  g.addColorStop(0, '#e9ecf8');
  g.addColorStop(0.5, '#b7c2e4');
  g.addColorStop(1, '#7587c0');
  c.fillStyle = g;
  const S = [[a, m + 4]];
  S.push([b, m + 4]);
  S.push([b - 6, h - 16]);
  for (let i = 9; i >= 0; i--) {
    const X = lerp(a, b - 6, i / 10),
      X1 = lerp(a, b - 6, (i + 1) / 10);
    for (let k = 1; k <= 6; k++) {
      const t = k / 6;
      S.push([lerp(X1, X, t), h - 16 - Math.sin(t * Math.PI) * 9]);
    }
  }
  poly(c, S);
  c.fill();
  c.save();
  c.clip();
  for (let i = 0; i < 26; i++) {
    const x = a + R() * (b - a);
    c.strokeStyle = R() < 0.5 ? 'rgba(255,255,255,.35)' : 'rgba(70,84,150,.22)';
    c.lineWidth = 2 + R() * 5;
    c.beginPath();
    c.moveTo(x, m);
    c.quadraticCurveTo(x + 14, h * 0.6, x - 4, h);
    c.stroke();
  }
  c.restore();
  c.lineCap = 'round';
  for (let i = 0; i <= 10; i++) {
    const X = lerp(a, b - 6, i / 10);
    c.strokeStyle = '#3f4a80';
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(X, m - 16);
    c.lineTo(X, h - 14);
    c.stroke();
    c.strokeStyle = 'rgba(176,192,236,.75)';
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(X - 2, m - 14);
    c.lineTo(X - 2, h - 16);
    c.stroke();
  }
  for (const y of [m + 46, m + 90, h - 14]) {
    c.strokeStyle = '#3f4a80';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(a, y);
    c.lineTo(b - 6, y);
    c.stroke();
  }
  c.fillStyle = vg(c, [
    [m - 13, '#8d9ad0'],
    [m + 13, '#2c3466'],
  ]);
  c.beginPath();
  c.roundRect(0, m - 13, b + 4, 26, 6);
  c.fill();
  c.strokeStyle = 'rgba(20,24,64,.6)';
  c.lineWidth = 2;
  c.stroke();
}
// a wooden cog wheel, face on; r = its radius to the pegs, n pegs
export function wheelPic(c, r, n) {
  warm(() => {
    const R = rnd(n * 7),
      O = r - 11,
      I = r * 0.86 - 13;
    c.save();
    for (let i = 0; i < n; i++) {
      c.save();
      c.rotate((i / n) * TAU);
      const w = ((r * TAU) / n) * 0.44;
      c.fillStyle = hg(c, r * 0.9, r + 12, [
        [0, '#8a5d50'],
        [1, '#f0c48c'],
      ]);
      c.beginPath();
      c.roundRect(r - 24, -w / 2, 34, w, 4);
      c.fill();
      c.strokeStyle = rgba(INK, 0.6);
      c.lineWidth = 1.8;
      c.stroke();
      c.restore();
    }
    c.lineCap = 'butt';
    for (let i = 0; i < 4; i++) {
      c.save();
      c.rotate((i * Math.PI) / 4 + 0.2);
      beam(c, [-r * 0.86, 0], [r * 0.86, 0], r * 0.12, R, { hi: '#c9936a', body: '#93644f', lo: '#573a48' });
      c.restore();
    }
    const ring = (a, b, hi, lo) => {
      const g = c.createLinearGradient(-r * 0.7, -r * 0.7, r * 0.7, r * 0.7);
      g.addColorStop(0, hi);
      g.addColorStop(1, lo);
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, 0, b, 0, TAU);
      c.arc(0, 0, a, 0, TAU, true);
      c.fill();
      c.strokeStyle = rgba(INK, 0.6);
      c.lineWidth = 2.2;
      for (const q of [a, b]) {
        c.beginPath();
        c.arc(0, 0, q, 0, TAU);
        c.stroke();
      }
    };
    ring(I, O, '#c08a64', '#94664f');
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.1;
      c.strokeStyle = rgba(INK, 0.5);
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(Math.cos(a) * I, Math.sin(a) * I);
      c.lineTo(Math.cos(a) * O, Math.sin(a) * O);
      c.stroke();
      for (const d of [-0.07, 0.07]) {
        c.fillStyle = '#434a7c';
        c.beginPath();
        c.arc((Math.cos(a + d) * (I + O)) / 2, (Math.sin(a + d) * (I + O)) / 2, r * 0.022, 0, TAU);
        c.fill();
      }
    }
    ring(0, r * 0.19, '#d8a273', '#7a5250');
    c.fillStyle = '#39406f';
    c.beginPath();
    c.arc(0, 0, r * 0.09, 0, TAU);
    c.fill();
    c.fillStyle = 'rgba(190,206,246,.7)';
    c.beginPath();
    c.arc(-r * 0.025, -r * 0.03, r * 0.03, 0, TAU);
    c.fill();
    c.restore();
  });
}

// ================================================================ the lighthouse
const STEPS = 18;
function stairs(c, [x0, y0, x1, y1], R) {
  const d = Math.sign(x1 - x0),
    w = (x1 - x0) / STEPS,
    h = (y1 - y0) / STEPS;
  c.save();
  c.filter = 'blur(12px)';
  c.fillStyle = 'rgba(20,20,66,.4)';
  poly(c, [
    [x0, y0 + 40],
    [x1, y1 + 40],
    [x1, y1 + 104],
    [x0 + d * 60, y0 + 74],
  ]);
  c.fill();
  c.restore();
  // the side board under the steps, painted blue, and the steps on it
  const S = [
    [x0 - d * 6, y0 + 4],
    [x0 - d * 6, y0 - 8],
  ];
  for (let i = 0; i < STEPS; i++) {
    S.push([x0 + w * i, y0 + h * (i + 1)], [x0 + w * (i + 1), y0 + h * (i + 1)]);
  }
  S.push([x1, y1 + 52], [x0 + d * 62, y0 + 4]);
  c.fillStyle = vg(c, [
    [y1, '#7f9ad2'],
    [y0, '#4a62a4'],
  ]);
  poly(c, S);
  c.fill();
  c.save();
  c.clip();
  for (let i = 0; i < 40; i++) {
    const t = R(),
      X = lerp(x0, x1, t),
      Y = lerp(y0, y1, t) + 10 + R() * 30;
    c.strokeStyle = R() < 0.5 ? 'rgba(210,226,255,.3)' : 'rgba(24,30,84,.3)';
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(X, Y);
    c.lineTo(X + w * 1.6, Y + h * 1.6);
    c.stroke();
  }
  c.restore();
  c.strokeStyle = rgba(INK, 0.55);
  c.lineWidth = 2;
  poly(c, S);
  c.stroke();
  for (let i = 0; i < STEPS; i++) {
    const a = x0 + w * i,
      b = a + w,
      y = y0 + h * (i + 1),
      l = Math.min(a, b) - (d > 0 ? 7 : 0),
      W = Math.abs(w) + 7;
    c.fillStyle = vg(c, [
      [y - 2, '#f2c794'],
      [y + 4, '#b57d5a'],
      [y + 9, '#6d4650'],
    ]);
    c.beginPath();
    c.roundRect(l, y - 2, W, 10, 3);
    c.fill();
    c.strokeStyle = rgba(INK, 0.5);
    c.lineWidth = 1.4;
    c.stroke();
  }
  // a rope along the wall as a handrail, through brass rings
  c.lineCap = 'round';
  const N = 6,
    P = (t) => [lerp(x0, x1, t), lerp(y0, y1, t) - 92];
  for (const [lw, col, o] of [
    [9, '#6b4a4e', 0],
    [5.5, '#e0b684', -1],
  ]) {
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.beginPath();
    for (let i = 0; i < N; i++) {
      const a = P(i / N),
        b = P((i + 1) / N);
      if (!i) c.moveTo(a[0], a[1] + o);
      c.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 26 + o, b[0], b[1] + o);
    }
    c.stroke();
  }
  for (let i = 0; i <= N; i++) {
    const [x, y] = P(i / N);
    c.fillStyle = '#5a4250';
    c.beginPath();
    c.arc(x, y, 9, 0, TAU);
    c.fill();
    c.fillStyle = '#ffd98a';
    c.beginPath();
    c.arc(x - 1, y - 1, 6, 0, TAU);
    c.fill();
  }
}
function landing(c, x0, x1, y, R) {
  shadow(c, (x0 + x1) / 2, y + 40, (x1 - x0) / 2, 16, 0.4);
  for (const x of [x0 + 26, x1 - 26])
    beam(c, [x, y + 16], [x + (x < 836 ? -1 : 1) * 10, y + 74], 16, R, { hi: '#8fa8dc', body: '#5a72b2', lo: '#2f3e7a' });
  beam(c, [x0, y + 13], [x1, y + 13], 26, R, { hi: '#eebf8c', body: '#a87252', lo: '#5e3e4a' });
}
const seaView = (c, x, y, w, h, sd, moon) => {
  nightSky(c, x - w, x + w, y - h - 10, y - h * 0.3, 26, sd);
  if (moon) {
    soft(c, x - 8, y - h * 0.72, 60, 60, '#fff2cc', 0.6);
    c.fillStyle = '#fdf0cf';
    c.beginPath();
    c.arc(x - 8, y - h * 0.72, 17, 0, TAU);
    c.fill();
  }
  c.fillStyle = vg(c, [
    [y - h * 0.32, '#4f9cd0'],
    [y, '#174f8c'],
  ]);
  c.fillRect(x - w, y - h * 0.32, w * 2, h * 0.4);
  const R = rnd(sd + 2);
  for (let i = 0; i < 22; i++) {
    const Y = y - h * 0.3 + R() * h * 0.3;
    c.strokeStyle = `rgba(214,238,250,${0.2 + R() * 0.4})`;
    c.lineWidth = 1.2;
    const X = x - w * 0.5 + R() * w;
    c.beginPath();
    c.moveTo(X, Y);
    c.lineTo(X + 8 + R() * 18, Y);
    c.stroke();
  }
};
const hangLamp = (c, x, y) => {
  c.strokeStyle = '#232a58';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(x, y - 46);
  c.lineTo(x, y - 24);
  c.stroke();
  c.beginPath();
  c.arc(x, y - 14, 10, Math.PI, 0);
  c.stroke();
  c.fillStyle = '#34427c';
  c.beginPath();
  c.moveTo(x - 18, y);
  c.quadraticCurveTo(x, y - 22, x + 18, y);
  c.fill();
  const g = c.createRadialGradient(x, y + 17, 1, x, y + 17, 22);
  g.addColorStop(0, '#fffde8');
  g.addColorStop(0.5, '#ffdf7a');
  g.addColorStop(1, '#f2a03c');
  c.fillStyle = g;
  c.fillRect(x - 13, y, 26, 34);
  c.strokeStyle = '#34427c';
  c.lineWidth = 2.6;
  for (const d of [-13, 0, 13]) {
    c.beginPath();
    c.moveTo(x + d, y);
    c.lineTo(x + d, y + 34);
    c.stroke();
  }
  c.fillStyle = '#232a58';
  c.beginPath();
  c.roundRect(x - 17, y + 33, 34, 8, 3);
  c.fill();
};
export function paintTower(c) {
  warm(() => {
    const R = rnd(2020),
      T = TOWER,
      top = 936;
    c.fillStyle = '#151a42';
    c.fillRect(TX0 - 20, top, TX1 - TX0 + 40, TY1 - top + 20);
    // smooth plaster in the tower's own rings: the same white and blue bands, at the same heights, that are painted on it outside
    {
      const B = [
          [0, 0.2, 0],
          [0.2, 0.4, 1],
          [0.4, 0.62, 0],
          [0.62, 0.8, 1],
          [0.8, 1, 0],
        ],
        HH = TY1 - top,
        sag = 34,
        ring = (y) => {
          const L = [];
          for (let x = TX0 - 24; x <= TX1 + 24; x += 22) L.push([x, y - sag * Math.pow((x - 836) / 550, 2)]);
          return L;
        },
        edge = (L) => {
          c.beginPath();
          L.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
          c.stroke();
        };
      for (const [a, b, blue] of B) {
        const y1 = a ? TY1 - a * HH : TY1 + 60,
          y0 = b < 1 ? TY1 - b * HH : top - 10,
          S = [...ring(y0), ...ring(y1).reverse()];
        c.fillStyle = vg(
          c,
          blue
            ? [
                [y0, '#8ea6dc'],
                [y1, '#6d87c6'],
              ]
            : [
                [y0, '#f3efee'],
                [y1, '#d9d5e4'],
              ],
        );
        poly(c, S);
        c.fill();
        c.save();
        poly(c, S);
        c.clip();
        // broad strokes of the plasterer's brush, following the round, and here and there an older coat showing
        for (let i = 0; i < 150; i++) {
          const x = TX0 + R() * 1100,
            y = y0 + R() * (y1 - y0),
            l = 60 + R() * 190,
            f = (X) => y - sag * Math.pow((X - 836) / 550, 2);
          c.strokeStyle = R() < 0.5 ? `rgba(255,253,248,${0.05 + R() * 0.12})` : `rgba(58,66,132,${0.03 + R() * 0.07})`;
          c.lineWidth = 5 + R() * 16;
          c.lineCap = 'round';
          c.beginPath();
          c.moveTo(x, f(x));
          c.quadraticCurveTo(x + l / 2, f(x + l / 2), x + l, f(x + l));
          c.stroke();
        }
        for (let i = 0; i < 7; i++) {
          const x = TX0 + 60 + R() * 980,
            y = y0 + 40 + R() * (y1 - y0 - 80),
            S1 = [];
          for (let k = 0; k <= 12; k++) {
            const t = (k / 12) * TAU,
              q = 14 + 26 * N1((k % 12) * 0.9 + i * 7);
            S1.push([x + Math.cos(t) * q * 1.7, y + Math.sin(t) * q * 0.7]);
          }
          c.fillStyle = blue ? 'rgba(226,232,248,.26)' : 'rgba(120,140,200,.16)';
          poly(c, curve(S1, 4));
          c.fill();
        }
        // fine joints of the tall rings the tower was built up from
        for (let y = y1 - 95; y > y0 + 40; y -= 95) {
          c.strokeStyle = 'rgba(48,56,120,.16)';
          c.lineWidth = 2.4;
          edge(ring(y));
          c.strokeStyle = 'rgba(255,255,255,.22)';
          c.lineWidth = 1.6;
          edge(ring(y + 2.4));
        }
        c.restore();
      }
      // where two bands meet, an iron hoop with its bolts
      for (const [, b] of B.slice(0, 4)) {
        const y = TY1 - b * HH,
          L = ring(y);
        c.strokeStyle = 'rgba(30,34,88,.3)';
        c.lineWidth = 20;
        edge(L.map(([x, v]) => [x, v + 9]));
        for (const [w, col, d] of [
          [19, '#2c3872', 0],
          [14, '#5f77ba', 0],
          [4, '#b6c6f0', -4],
        ]) {
          c.strokeStyle = col;
          c.lineWidth = w;
          edge(L.map(([x, v]) => [x, v + d]));
        }
        for (let x = TX0 + 26; x < TX1; x += 58) {
          const v = y - sag * Math.pow((x - 836) / 550, 2);
          c.fillStyle = '#26316a';
          c.beginPath();
          c.arc(x, v + 0.8, 4.6, 0, TAU);
          c.fill();
          c.fillStyle = '#d4def8';
          c.beginPath();
          c.arc(x - 1, v - 0.6, 2.7, 0, TAU);
          c.fill();
        }
      }
    }
    // windows on the landings and over the door
    archWin(c, 1268, 2186, 112, 190, R, (q) => seaView(q, 1268, 2186, 112, 190, 5, 0));
    archWin(c, 402, 1726, 112, 190, R, (q) => seaView(q, 402, 1726, 112, 190, 6, 1));
    archWin(c, 1268, 1266, 112, 190, R, (q) => seaView(q, 1268, 1266, 112, 190, 7, 0));
    archWin(c, 420, 2286, 104, 170, R, (q) => seaView(q, 420, 2286, 104, 170, 8, 0));
    // pictures: the big friendly Kraken, the flock; a ship's wheel, a clock, a coil of rope, a bell, little flags
    framed(c, 676, 2200, 178, 132, R, (q, w, h) => {
      q.fillStyle = vg(q, [
        [-h / 2, '#17427e'],
        [h * 0.1, '#4f97c8'],
        [h * 0.12, '#2a6ba6'],
        [h / 2, '#15417a'],
      ]);
      q.fillRect(-w / 2, -h / 2, w, h);
      q.fillStyle = '#7f8ce4';
      q.beginPath();
      q.arc(16, 12, 30, Math.PI, 0);
      q.fill();
      q.fillStyle = '#fff';
      for (const x of [6, 27]) {
        q.beginPath();
        q.arc(x, -2, 7, 0, TAU);
        q.fill();
      }
      q.fillStyle = INK;
      for (const x of [7, 28]) {
        q.beginPath();
        q.arc(x, -1, 3.4, 0, TAU);
        q.fill();
      }
      q.strokeStyle = '#7f8ce4';
      q.lineCap = 'round';
      q.lineWidth = 9;
      for (const [x, k] of [
        [-46, 1],
        [62, -1],
      ]) {
        q.beginPath();
        q.moveTo(x, 12);
        q.bezierCurveTo(x - 4 * k, -22, x + 20 * k, -34, x + 16 * k, -16);
        q.stroke();
      }
      q.fillStyle = '#fbe7b8';
      q.beginPath();
      q.arc(-60, -42, 11, 0, TAU);
      q.fill();
    });
    framed(c, 566, 1486, 190, 128, R, (q, w, h) => {
      q.fillStyle = vg(q, [
        [-h / 2, '#2c62a8'],
        [6, '#8cc0e2'],
      ]);
      q.fillRect(-w / 2, -h / 2, w, h);
      q.fillStyle = '#4f9f86';
      poly(q, [
        [-w / 2, 14],
        [-30, 2],
        [w / 2, 18],
        [w / 2, h / 2],
        [-w / 2, h / 2],
      ]);
      q.fill();
      for (const [x, y, s] of [
        [-52, 24, 24],
        [-6, 14, 20],
        [46, 28, 26],
      ])
        sheepy(q, x, y, s);
    });
    {
      const X = 916,
        Y = 2246,
        r = 62;
      shadow(c, X + 6, Y + 8, r + 14, r + 14, 0.35);
      c.lineCap = 'round';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.2;
        for (const [w, col] of [
          [11, '#5a3a48'],
          [7, '#c08a5e'],
        ]) {
          c.strokeStyle = col;
          c.lineWidth = w;
          c.beginPath();
          c.moveTo(X, Y);
          c.lineTo(X + Math.cos(a) * (r + 24), Y + Math.sin(a) * (r + 24));
          c.stroke();
        }
      }
      for (const [w, col] of [
        [19, '#5a3a48'],
        [14, '#a87250'],
        [4, '#efc58e'],
      ]) {
        c.strokeStyle = col;
        c.lineWidth = w;
        c.beginPath();
        c.arc(X, Y, r, 0, TAU);
        c.stroke();
      }
      c.fillStyle = '#ffd88a';
      c.beginPath();
      c.arc(X, Y, 13, 0, TAU);
      c.fill();
      c.strokeStyle = '#5a3a48';
      c.lineWidth = 3;
      c.stroke();
    }
    {
      const X = 1106,
        Y = 1716;
      shadow(c, X + 5, Y + 7, 52, 52, 0.35);
      c.fillStyle = '#b98056';
      c.beginPath();
      c.arc(X, Y, 50, 0, TAU);
      c.fill();
      c.strokeStyle = '#5a3a48';
      c.lineWidth = 3;
      c.stroke();
      c.fillStyle = '#fff4da';
      c.beginPath();
      c.arc(X, Y, 39, 0, TAU);
      c.fill();
      c.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        c.lineWidth = i % 3 ? 2 : 4;
        c.beginPath();
        c.moveTo(X + Math.cos(a) * 30, Y + Math.sin(a) * 30);
        c.lineTo(X + Math.cos(a) * 35, Y + Math.sin(a) * 35);
        c.stroke();
      }
      c.lineCap = 'round';
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(X, Y);
      c.lineTo(X + 14, Y - 14);
      c.moveTo(X, Y);
      c.lineTo(X + 2, Y - 27);
      c.stroke();
    }
    {
      const X = 806,
        Y = 1420;
      for (let i = 0; i < 6; i++) {
        c.strokeStyle = i % 2 ? '#c99c68' : '#e8c18c';
        c.lineWidth = 9;
        c.beginPath();
        c.ellipse(X + i * 1.5, Y, 30 + i * 4, 46 + i * 4, 0.1, 0, TAU);
        c.stroke();
        c.strokeStyle = 'rgba(80,48,56,.4)';
        c.lineWidth = 1.4;
        c.stroke();
      }
      c.strokeStyle = '#8b5f48';
      c.lineWidth = 10;
      c.beginPath();
      c.moveTo(X - 14, Y - 60);
      c.lineTo(X + 22, Y - 58);
      c.stroke();
    }
    {
      const X = 972,
        Y = 1086;
      beam(c, [X - 46, Y - 62], [X + 40, Y - 62], 16, R);
      c.fillStyle = hg(c, X - 34, X + 34, [
        [0, '#fff0b8'],
        [0.35, '#f0bd5a'],
        [1, '#94603a'],
      ]);
      c.beginPath();
      c.moveTo(X - 14, Y - 44);
      c.quadraticCurveTo(X - 16, Y - 10, X - 34, Y + 10);
      c.lineTo(X + 34, Y + 10);
      c.quadraticCurveTo(X + 16, Y - 10, X + 14, Y - 44);
      c.closePath();
      c.fill();
      c.strokeStyle = '#5a3a48';
      c.lineWidth = 2.4;
      c.stroke();
      c.fillStyle = '#7a4d3a';
      c.beginPath();
      c.arc(X, Y + 14, 7, 0, TAU);
      c.fill();
      c.strokeStyle = '#e8c18c';
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(X, Y + 18);
      c.quadraticCurveTo(X + 6, Y + 50, X - 2, Y + 74);
      c.stroke();
    }
    {
      const P = (t) => [lerp(318, 740, t), lerp(1290, 1230, t) + Math.sin(Math.PI * t) * 44];
      c.strokeStyle = '#e6cfa6';
      c.lineWidth = 3;
      c.beginPath();
      for (let i = 0; i <= 30; i++) c.lineTo(...P(i / 30));
      c.stroke();
      const C = ['#5f8ad8', '#f3efe4', '#e2a85a', '#4fa59a', '#8a78c4'];
      for (let i = 0; i < 11; i++) {
        const [x, y] = P((i + 0.5) / 11);
        cloth(
          c,
          [
            [x - 15, y],
            [x + 15, y],
            [x, y + 36],
          ],
          C[i % 5],
          mix(C[i % 5], INK, 0.3),
        );
      }
    }
    // shelves: books, shells, a ship in a bottle
    shelf(c, 1080, 1350, 1886, R);
    books(c, 1100, 1216, 1886, rnd(4));
    jug(c, 1246, 1886, 0.8, '#5fa59c');
    books(c, 1280, 1336, 1886, rnd(8), 38);
    shelf(c, 880, 1064, 1914, R);
    {
      const X = 970,
        Y = 1888;
      c.fillStyle = 'rgba(190,226,246,.35)';
      c.beginPath();
      c.ellipse(X, Y, 62, 25, 0, 0, TAU);
      c.fill();
      c.fillStyle = '#2f77b0';
      c.beginPath();
      c.ellipse(X, Y + 11, 48, 10, 0, 0, TAU);
      c.fill();
      c.fillStyle = '#a5633f';
      poly(c, [
        [X - 26, Y + 2],
        [X + 26, Y + 2],
        [X + 17, Y + 12],
        [X - 18, Y + 12],
      ]);
      c.fill();
      c.fillStyle = '#fff6e2';
      poly(c, [
        [X - 2, Y],
        [X - 2, Y - 21],
        [X - 20, Y - 2],
      ]);
      c.fill();
      poly(c, [
        [X + 2, Y],
        [X + 2, Y - 19],
        [X + 18, Y - 2],
      ]);
      c.fill();
      c.strokeStyle = 'rgba(224,244,255,.9)';
      c.lineWidth = 2.4;
      c.beginPath();
      c.ellipse(X, Y, 62, 25, 0, 0, TAU);
      c.stroke();
      c.fillStyle = '#b9865a';
      c.beginPath();
      c.roundRect(X + 60, Y - 8, 20, 16, 3);
      c.fill();
    }
    // stairs and landings from the top down, so that the lower ones stand in front
    landing(c, 1160, 1396, 1340, R);
    stairs(c, FLIGHTS[3], R);
    landing(c, 276, 508, 1800, R);
    stairs(c, FLIGHTS[2], R);
    landing(c, 1160, 1396, 2260, R);
    stairs(c, FLIGHTS[1], R);
    // cans of lamp oil, a crate, a flower pot on the landings
    for (const [x, y, s, col] of [
      [1350, 1340, 1, '#c98f4e'],
      [1316, 1340, 0.72, '#7f9ad2'],
      [330, 1800, 0.9, '#4fa59a'],
    ]) {
      c.fillStyle = hg(c, x - 20 * s, x + 20 * s, [
        [0, mix(col, '#ffffff', 0.5)],
        [0.5, col],
        [1, mix(col, INK, 0.5)],
      ]);
      c.beginPath();
      c.roundRect(x - 19 * s, y - 50 * s, 38 * s, 50 * s, 6);
      c.fill();
      c.strokeStyle = rgba(INK, 0.6);
      c.lineWidth = 2;
      c.stroke();
      c.beginPath();
      c.moveTo(x - 6 * s, y - 50 * s);
      c.lineTo(x + 8 * s, y - 70 * s);
      c.stroke();
    }
    // ================= the keeper's room
    const F = 2720;
    c.save();
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = vg(c, [
      [2420, 'rgba(120,110,170,0)'],
      [F, 'rgba(120,110,170,.4)'],
    ]);
    c.fillRect(TX0 - 20, 2420, 1140, 320);
    c.restore();
    boards(c, TX0 - 20, TX1 + 20, F, TY1 + 10, 836, R, '#b98a70', '#4a3552', 20);
    {
      const { x, y, w, h } = T.door,
        P = () => {
          c.beginPath();
          c.moveTo(x - w / 2, y);
          c.lineTo(x - w / 2, y - h + w / 2);
          c.arc(x, y - h + w / 2, w / 2, Math.PI, 0);
          c.lineTo(x + w / 2, y);
          c.closePath();
        };
      mould(c, P, 28);
      c.save();
      P();
      c.clip();
      nightSky(c, x - w, x + w, y - h, y - 50, 24, 77);
      c.fillStyle = vg(c, [
        [y - 74, '#3b9a9c'],
        [y, '#1d6470'],
      ]);
      poly(
        c,
        curve(
          [
            [x - 80, y - 60],
            [x - 10, y - 76],
            [x + 80, y - 54],
            [x + 80, y + 10],
            [x - 80, y + 10],
            [x - 80, y - 60],
          ],
          6,
        ),
      );
      c.fill();
      c.fillStyle = '#a5c3d2';
      poly(c, [
        [x + 4, y - 72],
        [x + 14, y - 72],
        [x + 44, y + 4],
        [x - 44, y + 4],
      ]);
      c.fill();
      c.restore();
      c.strokeStyle = '#6d4a50';
      c.lineWidth = 10;
      P();
      c.stroke();
      c.strokeStyle = '#c08a64';
      c.lineWidth = 2.4;
      P();
      c.stroke();
    }
    // a braided rug, the stove with its fire, a barrel with rolled charts, the chart on the wall, table, bed
    for (const [k, col] of [
      [1, '#4a65aa'],
      [0.84, '#e9dcc4'],
      [0.68, '#5f82cc'],
      [0.5, '#e2a85a'],
      [0.32, '#4a65aa'],
    ]) {
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(836, 2776, 236 * k, 30 * k, 0, 0, TAU);
      c.fill();
    }
    {
      const x = 704;
      shadow(c, x, F + 4, 48, 9);
      c.save();
      for (const [d, l, col] of [
        [-14, 44, '#f3e6c8'],
        [2, 58, '#e6d3ac'],
        [16, 38, '#f7edd6'],
      ]) {
        c.save();
        c.translate(x + d, F - 78);
        c.rotate(d * 0.012);
        c.fillStyle = hg(c, -7, 7, [
          [0, '#fffaf0'],
          [1, mix(col, INK, 0.25)],
        ]);
        c.beginPath();
        c.roundRect(-7, -l, 14, l + 10, 4);
        c.fill();
        c.strokeStyle = rgba(INK, 0.5);
        c.lineWidth = 1.5;
        c.stroke();
        c.restore();
      }
      c.restore();
      c.fillStyle = hg(c, x - 42, x + 42, [
        [0, '#c98f66'],
        [0.35, '#a56f52'],
        [1, '#53364a'],
      ]);
      poly(
        c,
        curve(
          [
            [x - 34, F - 80],
            [x - 43, F - 40],
            [x - 34, F],
            [x + 34, F],
            [x + 43, F - 40],
            [x + 34, F - 80],
            [x - 34, F - 80],
          ],
          6,
        ),
      );
      c.fill();
      c.strokeStyle = rgba(INK, 0.6);
      c.lineWidth = 2;
      c.stroke();
      for (const v of [16, 62]) {
        c.strokeStyle = '#3d4678';
        c.lineWidth = 7;
        c.beginPath();
        c.moveTo(x - 39, F - v);
        c.quadraticCurveTo(x, F - v + 9, x + 39, F - v);
        c.stroke();
      }
    }
    {
      const [x] = T.stove,
        y = F + 2;
      shadow(c, x, y + 4, 66, 11);
      c.fillStyle = hg(c, x + 8, x + 34, [
        [0, '#5a6aa8'],
        [1, '#1f2858'],
      ]);
      c.fillRect(x + 8, y - 236, 24, 90);
      c.beginPath();
      c.roundRect(x + 2, y - 176, 36, 12, 4);
      c.fill();
      for (const u of [-38, 38]) {
        c.fillStyle = '#232c5c';
        c.beginPath();
        c.roundRect(x + u - 8, y - 20, 16, 20, 4);
        c.fill();
      }
      c.fillStyle = hg(c, x - 56, x + 56, [
        [0, '#6f82c0'],
        [0.3, '#46569a'],
        [1, '#1d2656'],
      ]);
      c.beginPath();
      c.roundRect(x - 54, y - 152, 108, 138, [16, 16, 8, 8]);
      c.fill();
      c.strokeStyle = rgba(INK, 0.7);
      c.lineWidth = 2.4;
      c.stroke();
      c.fillStyle = '#2b356c';
      c.beginPath();
      c.roundRect(x - 62, y - 160, 124, 15, 6);
      c.fill();
      c.stroke();
      const g = c.createRadialGradient(x, y - 66, 4, x, y - 70, 44);
      g.addColorStop(0, '#fff3b4');
      g.addColorStop(0.45, '#ffb84a');
      g.addColorStop(1, '#c4502e');
      c.fillStyle = g;
      c.beginPath();
      c.roundRect(x - 34, y - 112, 68, 62, [30, 30, 8, 8]);
      c.fill();
      c.strokeStyle = '#1d2656';
      c.lineWidth = 6;
      c.stroke();
      c.lineWidth = 3.4;
      for (const u of [-12, 12]) {
        c.beginPath();
        c.moveTo(x + u, y - 112);
        c.lineTo(x + u, y - 50);
        c.stroke();
      }
      c.fillStyle = '#ffd88a';
      c.beginPath();
      c.arc(x + 43, y - 80, 4.5, 0, TAU);
      c.fill();
      jug(c, x - 22, y - 160, 0.72, '#d9785a');
    }
    framed(c, 1016, 2508, 172, 116, R, (q, w, h) => {
      q.fillStyle = '#f2dfb4';
      q.fillRect(-w / 2, -h / 2, w, h);
      q.fillStyle = 'rgba(96,150,190,.5)';
      poly(
        q,
        curve(
          [
            [-w / 2, -h / 2],
            [-10, -h / 2],
            [-26, -20],
            [8, 6],
            [-14, 30],
            [-4, h / 2],
            [-w / 2, h / 2],
            [-w / 2, -h / 2],
          ],
          6,
        ),
      );
      q.fill();
      q.strokeStyle = 'rgba(120,80,60,.55)';
      q.lineWidth = 1.6;
      for (let i = 1; i < 6; i++) {
        q.beginPath();
        q.moveTo(-w / 2 + i * 29, -h / 2);
        q.lineTo(-w / 2 + i * 29, h / 2);
        q.stroke();
      }
      q.setLineDash([5, 5]);
      q.strokeStyle = '#c4553e';
      q.lineWidth = 2.4;
      q.beginPath();
      q.moveTo(-70, 34);
      q.quadraticCurveTo(-40, -20, 10, -8);
      q.quadraticCurveTo(40, 0, 60, -26);
      q.stroke();
      q.setLineDash([]);
      q.lineWidth = 4;
      q.beginPath();
      q.moveTo(54, -32);
      q.lineTo(66, -20);
      q.moveTo(66, -32);
      q.lineTo(54, -20);
      q.stroke();
    });
    {
      const x = 1006,
        y = F + 14,
        t = y - 92;
      shadow(c, x, y + 2, 82, 11);
      beam(c, [x, t], [x, y - 4], 18, R);
      for (const u of [-1, 1]) beam(c, [x, y - 30], [x + u * 40, y], 13, R);
      c.fillStyle = vg(c, [
        [t - 14, '#eebf8c'],
        [t + 12, '#7a5048'],
      ]);
      c.beginPath();
      c.ellipse(x, t, 86, 16, 0, 0, TAU);
      c.fill();
      c.strokeStyle = rgba(INK, 0.55);
      c.lineWidth = 2;
      c.stroke();
      c.fillStyle = '#fff4d8';
      poly(c, [
        [x - 52, t - 8],
        [x + 2, t - 12],
        [x + 14, t + 4],
        [x - 46, t + 8],
      ]);
      c.fill();
      c.stroke();
      c.fillStyle = hg(c, x + 32, x + 56, [
        [0, '#e8f0ff'],
        [1, '#6f86c4'],
      ]);
      c.beginPath();
      c.roundRect(x + 32, t - 28, 23, 26, [2, 2, 7, 7]);
      c.fill();
      c.stroke();
      c.fillStyle = '#fdf0d0';
      c.fillRect(x - 5, t - 44, 11, 32);
      const g = c.createRadialGradient(x, t - 52, 1, x, t - 52, 11);
      g.addColorStop(0, '#fffbe0');
      g.addColorStop(1, '#ffb04a');
      c.fillStyle = g;
      c.beginPath();
      c.ellipse(x + 0.5, t - 53, 5, 10, 0, 0, TAU);
      c.fill();
    }
    {
      const a = 1118,
        b = 1384,
        y = F + 8;
      shadow(c, (a + b) / 2, y + 2, 138, 12);
      beam(c, [a + 8, y - 118], [a + 8, y], 20, R);
      beam(c, [b - 8, y - 146], [b - 8, y], 20, R);
      beam(c, [a, y - 36], [b, y - 36], 28, R);
      c.fillStyle = vg(c, [
        [y - 104, '#fffaf0'],
        [y - 46, '#c9cbe2'],
      ]);
      c.beginPath();
      c.roundRect(a + 12, y - 76, b - a - 24, 32, 12);
      c.fill();
      c.beginPath();
      c.roundRect(b - 88, y - 108, 74, 42, 18);
      c.fill();
      c.strokeStyle = rgba(INK, 0.5);
      c.lineWidth = 2;
      c.stroke();
      const Q = curve(
        [
          [a + 12, y - 40],
          [a + 16, y - 86],
          [a + 90, y - 98],
          [b - 92, y - 92],
          [b - 84, y - 40],
          [a + 12, y - 40],
        ],
        7,
      );
      c.save();
      poly(c, Q);
      c.clip();
      const C = ['#5f82cc', '#e9dcc4', '#8a78c4', '#4f9f9a', '#e2a85a'];
      for (let i = 0; i < 9; i++)
        for (let j = 0; j < 4; j++) {
          c.fillStyle = C[(i * 2 + j * 3) % 5];
          c.fillRect(a + 10 + i * 22, y - 102 + j * 18, 23, 19);
        }
      c.fillStyle = vg(c, [
        [y - 98, 'rgba(255,250,236,.2)'],
        [y - 40, 'rgba(26,24,80,.45)'],
      ]);
      c.fillRect(a, y - 110, 280, 80);
      c.restore();
      c.strokeStyle = rgba(INK, 0.6);
      c.lineWidth = 2.2;
      poly(c, Q);
      c.stroke();
    }
    shelf(c, 1200, 1356, 2436, R);
    books(c, 1220, 1290, 2436, rnd(12), 40);
    c.fillStyle = '#f7c9b0';
    c.beginPath();
    c.moveTo(1306, 2436);
    c.bezierCurveTo(1296, 2404, 1340, 2400, 1344, 2436);
    c.fill();
    c.strokeStyle = '#a5685e';
    c.lineWidth = 1.8;
    for (const u of [1314, 1322, 1331]) {
      c.beginPath();
      c.moveTo(1325, 2436);
      c.lineTo(u, 2412);
      c.stroke();
    }
    stairs(c, FLIGHTS[0], R);
    // lanterns, their light, and the dark toward the walls
    {
      c.save();
      c.globalCompositeOperation = 'multiply';
      c.fillStyle = hg(c, TX0, TX1, [
        [0, '#4c4a8c'],
        [0.2, '#a9a4cc'],
        [0.5, '#d4cfe2'],
        [0.8, '#9c98c6'],
        [1, '#434184'],
      ]);
      c.fillRect(TX0 - 20, top, 1140, TY1);
      c.restore();
    }
    for (const [x, y, r] of T.lamps.slice(0, 6)) {
      hangLamp(c, x, y - 18);
      lampAt(c, x, y, r * 1.25, 0.85);
    }
    lampAt(c, T.stove[0], T.stove[1], 330, 0.8);
    lampAt(c, 1006, 2596, 200, 0.7);
    c.save();
    c.globalCompositeOperation = 'screen';
    soft(c, 400, 2770, 170, 60, '#4a92c4', 0.4);
    c.restore();
    // the ceiling under the lamp room
    c.fillStyle = vg(c, [
      [936, 'rgba(14,16,52,.8)'],
      [1030, 'rgba(14,16,52,0)'],
    ]);
    c.fillRect(TX0 - 20, 936, 1140, 100);
  });
}

// the lamp room: everything that stands between the player and the view. The glass itself stays clear
let AX = 836;
const arc = (x, a, k) => a + k * Math.pow((x - AX) / 836, 2);
export function paintLamp(c) {
  warm(() => {
    const R = rnd(909),
      W = LAMP_W,
      IRON = ['#8fa6dc', '#4a5fa2', '#1e2858'],
      line = (f, x0 = AX - 860, x1 = AX + 880) => {
        const L = [];
        for (let x = x0; x <= x1; x += 24) L.push([x, f(x)]);
        return L;
      },
      band = (f, g, st) => {
        c.fillStyle = st;
        poly(c, [...line(f), ...line(g).reverse()]);
        c.fill();
      };
    for (const [m, x0, x1] of [
      [BAYS[0], -20, PILLAR],
      [BAYS[1], PILLAR, W + 20],
    ]) {
      AX = m;
      c.save();
      c.beginPath();
      c.rect(x0, -30, x1 - x0, 1000);
      c.clip();
      // the gallery's railing outside
      c.strokeStyle = 'rgba(28,40,92,.92)';
      c.lineWidth = 5;
      for (const v of [612, 652]) {
        c.beginPath();
        line((x) => arc(x, v, 34)).forEach((p) => c.lineTo(...p));
        c.stroke();
      }
      c.lineWidth = 3.4;
      for (let i = -9; i <= 9; i++) {
        const x = AX + 930 * Math.sin(i * 0.15);
        c.beginPath();
        c.moveTo(x, arc(x, 610, 34));
        c.lineTo(x, arc(x, 706, 34));
        c.stroke();
      }
      // the glass: a faint gleam, thin iron bars
      c.fillStyle = 'rgba(200,226,255,.045)';
      for (const x of [AX - 586, AX - 216, AX + 174, AX + 584]) {
        poly(c, [
          [x, 100],
          [x + 74, 100],
          [x - 60, 700],
          [x - 134, 700],
        ]);
        c.fill();
      }
      for (let i = -4; i <= 4; i++) {
        const x = AX + 1000 * Math.sin((i + 0.5) * 0.27),
          w = 12 - Math.abs(i + 0.5) * 0.8;
        c.fillStyle = hg(c, x - w, x + w, [
          [0, IRON[0]],
          [0.45, IRON[1]],
          [1, IRON[2]],
        ]);
        c.fillRect(x - w / 2, arc(x, 80, 22), w, arc(x, 720, 30) - arc(x, 80, 22));
      }
      c.strokeStyle = IRON[1];
      c.lineWidth = 6;
      c.beginPath();
      line((x) => arc(x, 226, 16)).forEach((p) => c.lineTo(...p));
      c.stroke();
      c.strokeStyle = 'rgba(180,200,246,.7)';
      c.lineWidth = 1.6;
      c.beginPath();
      line((x) => arc(x, 224, 16)).forEach((p) => c.lineTo(...p));
      c.stroke();
      // the dome with its ribs
      band(
        () => -20,
        (x) => arc(x, 84, 22),
        vg(c, [
          [0, '#121a44'],
          [100, '#2c3f80'],
        ]),
      );
      for (let i = -7; i <= 7; i++) {
        const x = AX + i * 150;
        c.strokeStyle = i % 2 ? '#1b2656' : '#40559a';
        c.lineWidth = i % 2 ? 4 : 9;
        c.beginPath();
        c.moveTo(AX + i * 64, -20);
        c.quadraticCurveTo(AX + i * 118, 30, x, arc(x, 84, 22));
        c.stroke();
      }
      band(
        (x) => arc(x, 78, 22),
        (x) => arc(x, 104, 22),
        vg(c, [
          [78, '#a5b8e6'],
          [128, '#33478c'],
        ]),
      );
      c.fillStyle = '#ffd98a';
      for (let i = -11; i <= 11; i++) {
        const x = AX + i * 76;
        c.beginPath();
        c.arc(x, arc(x, 91, 22), 3.6, 0, TAU);
        c.fill();
      }
      // the low wall under the glass, in riveted panels, with a brass rail
      band(
        (x) => arc(x, 700, 30),
        (x) => arc(x, 790, 36),
        vg(c, [
          [700, '#7e95cf'],
          [790, '#2b3872'],
        ]),
      );
      for (let i = -6; i <= 6; i++) {
        const x = AX + 1000 * Math.sin(i * 0.17);
        c.strokeStyle = 'rgba(18,24,66,.6)';
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(x, arc(x, 704, 30));
        c.lineTo(x, arc(x, 788, 36));
        c.stroke();
        for (const d of [10, -10])
          for (const v of [722, 772]) {
            c.fillStyle = 'rgba(206,220,255,.75)';
            c.beginPath();
            c.arc(x + d, arc(x, v, 32), 2.6, 0, TAU);
            c.fill();
          }
      }
      band(
        (x) => arc(x, 692, 30),
        (x) => arc(x, 706, 30),
        vg(c, [
          [692, '#fff0bc'],
          [712, '#c98a44'],
          [736, '#7a4d3a'],
        ]),
      );
      // the floor, with the opening where the stairs come up
      {
        onLayer(
          c,
          (q) => {
            boards(q, AX - 880, AX + 880, 784, 906, AX, R, '#c49676', '#6d4a58', 26);
            q.fillStyle = vg(q, [
              [784, 'rgba(30,26,80,.5)'],
              [824, 'rgba(30,26,80,0)'],
            ]);
            q.fillRect(AX - 880, 784, 1760, 60);
          },
          (q) => {
            q.fillStyle = '#000';
            poly(q, [...line((x) => arc(x, 788, 36)), [AX + 880, 908], [AX - 880, 908]]);
            q.fill();
          },
        );
        c.fillStyle = vg(c, [
          [904, '#8b96c4'],
          [958, '#39427c'],
        ]);
        c.fillRect(AX - 880, 904, 1760, 60);
        for (let x = AX - 860; x < AX + 860; x += 86) {
          c.strokeStyle = 'rgba(20,24,66,.5)';
          c.lineWidth = 2;
          c.strokeRect(x, 906, 86, 56);
        }
      }
      c.restore();
    }
    AX = 836;
    {
      const H = [
        [452, 852],
        [664, 852],
        [690, 906],
        [690, 962],
        [430, 962],
        [430, 906],
      ];
      c.fillStyle = vg(c, [
        [852, '#1a1c4a'],
        [960, '#5b629a'],
      ]);
      poly(c, H);
      c.fill();
      c.strokeStyle = '#d8a87c';
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(430, 906);
      c.lineTo(452, 852);
      c.lineTo(664, 852);
      c.lineTo(690, 906);
      c.stroke();
      c.save();
      c.beginPath();
      c.rect(424, 852, 290, 110);
      c.clip();
      stairs(c, FLIGHTS[3], R);
      c.restore();
      beam(c, [404, 892], [506, 892], 26, R, { hi: '#eebf8c', body: '#a87252', lo: '#5e3e4a' });
    }
    // the pillar between sea and land
    {
      const x = PILLAR;
      shadow(c, x + 8, 846, 60, 10, 0.4);
      c.fillStyle = hg(c, x - 22, x + 22, [
        [0, '#a5b8e6'],
        [0.3, '#6f86c6'],
        [1, '#232e64'],
      ]);
      c.fillRect(x - 21, 96, 42, 740);
      c.strokeStyle = rgba(INK, 0.5);
      c.lineWidth = 2;
      c.strokeRect(x - 21, 96, 42, 740);
      for (const [y, h, w] of [
        [92, 26, 40],
        [118, 12, 30],
        [676, 14, 30],
        [806, 16, 32],
        [822, 26, 42],
      ]) {
        c.fillStyle = hg(c, x - w, x + w, [
          [0, '#ffeeb8'],
          [0.25, '#e8b45c'],
          [0.6, '#a86c3c'],
          [1, '#6a4038'],
        ]);
        c.beginPath();
        c.roundRect(x - w, y, w * 2, h, 6);
        c.fill();
        c.stroke();
      }
      hangLamp(c, x, 330);
    }
    // the land side: a second telescope, the keeper's chair with the knitting, a bench with cushions, a plant that likes the light
    {
      const x = 2130,
        y = 874;
      shadow(c, x + 4, y + 2, 96, 12, 0.45);
      for (const s of [-1, 1]) {
        c.strokeStyle = '#5e3e4a';
        c.lineWidth = 13;
        c.beginPath();
        c.moveTo(x - 86, y - 10);
        c.quadraticCurveTo(x, y + 14, x + 90, y - 16);
        c.stroke();
        c.strokeStyle = '#c99068';
        c.lineWidth = 7;
        c.stroke();
        void s;
      }
      for (const u of [-46, 46]) beam(c, [x + u, y - 60], [x + u * 1.06, y - 2], 13, R);
      beam(c, [x - 58, y - 62], [x + 62, y - 62], 18, R, { hi: '#eebf8c', body: '#a87252', lo: '#5e3e4a' });
      for (const u of [-52, -26, 0, 26, 52]) beam(c, [x + u, y - 66], [x + u * 1.2, y - 196], 9, R);
      beam(c, [x - 72, y - 200], [x + 72, y - 200], 20, R, { hi: '#eebf8c', body: '#a87252', lo: '#5e3e4a' });
      for (const u of [-66, 66]) beam(c, [x + u, y - 104], [x + u * 1.02, y - 62], 11, R);
      beam(c, [x - 78, y - 106], [x - 40, y - 106], 12, R);
      beam(c, [x + 40, y - 106], [x + 78, y - 106], 12, R);
      const Q = curve(
        [
          [x - 54, y - 66],
          [x - 50, y - 92],
          [x, y - 98],
          [x + 50, y - 92],
          [x + 54, y - 66],
          [x - 54, y - 66],
        ],
        6,
      );
      cloth(c, Q, '#e2a85a', '#a5633f');
      const B = curve(
        [
          [x - 8, y - 206],
          [x + 62, y - 208],
          [x + 66, y - 130],
          [x + 58, y - 100],
          [x + 20, y - 112],
          [x - 4, y - 104],
          [x - 8, y - 206],
        ],
        5,
      );
      c.save();
      poly(c, B);
      c.clip();
      const C = ['#5f82cc', '#e9dcc4', '#8a78c4', '#4f9f9a'];
      for (let i = 0; i < 5; i++)
        for (let k = 0; k < 7; k++) {
          c.fillStyle = C[(i * 2 + k * 3) % 4];
          c.fillRect(x - 12 + i * 17, y - 212 + k * 17, 18, 18);
        }
      c.restore();
      c.strokeStyle = rgba(INK, 0.55);
      c.lineWidth = 2;
      poly(c, B);
      c.stroke();
    }
    {
      const x = 1984,
        y = 878;
      shadow(c, x, y + 2, 52, 9, 0.4);
      for (const [u, v, q, col] of [
        [-20, -46, 19, '#5f82cc'],
        [16, -48, 21, '#f3ead6'],
        [0, -62, 17, '#d9785a'],
      ]) {
        c.fillStyle = col;
        c.beginPath();
        c.arc(x + u, y + v, q, 0, TAU);
        c.fill();
        c.strokeStyle = 'rgba(255,255,255,.45)';
        c.lineWidth = 1.6;
        for (let i = -2; i <= 2; i++) {
          c.beginPath();
          c.ellipse(x + u, y + v, q * 0.95, q * Math.abs(i) * 0.4 + 1, 0.7, 0, Math.PI);
          c.stroke();
        }
        c.strokeStyle = rgba(INK, 0.5);
        c.lineWidth = 1.8;
        c.beginPath();
        c.arc(x + u, y + v, q, 0, TAU);
        c.stroke();
      }
      for (const a of [-0.5, 0.35]) {
        c.save();
        c.translate(x + 6, y - 58);
        c.rotate(a);
        c.strokeStyle = '#f2dcae';
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(0, -52);
        c.stroke();
        c.fillStyle = '#d9785a';
        c.beginPath();
        c.arc(0, -54, 5, 0, TAU);
        c.fill();
        c.restore();
      }
      const K = [
        [x - 46, y - 46],
        [x + 46, y - 46],
        [x + 36, y],
        [x - 36, y],
      ];
      c.fillStyle = vg(c, [
        [y - 46, '#dba872'],
        [y, '#7d5248'],
      ]);
      poly(c, K);
      c.fill();
      c.save();
      c.clip();
      c.strokeStyle = 'rgba(70,40,52,.5)';
      c.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        c.beginPath();
        for (let X = x - 48; X < x + 50; X += 8) c.lineTo(X, y - 40 + i * 9 + (((X / 8) | 0) % 2 ? 3 : -3));
        c.stroke();
      }
      c.restore();
      c.strokeStyle = rgba(INK, 0.55);
      c.lineWidth = 2.2;
      poly(c, K);
      c.stroke();
    }
    {
      const a = 2680,
        b = 2960,
        y = 876;
      shadow(c, (a + b) / 2, y + 2, 150, 11, 0.45);
      for (const x of [a + 18, b - 18]) beam(c, [x, y - 58], [x, y], 18, R);
      planks(c, a + 6, b - 6, y - 52, y - 12, 34, R, '#a87a5e', '#5e3e4a');
      beam(c, [a, y - 60], [b, y - 60], 18, R, { hi: '#eebf8c', body: '#a87252', lo: '#5e3e4a' });
      for (const [x, col, q] of [
        [a + 58, '#5f82cc', -0.12],
        [a + 124, '#e9dcc4', 0.1],
        [b - 62, '#8a78c4', 0.16],
      ]) {
        c.save();
        c.translate(x, y - 96);
        c.rotate(q);
        cloth(
          c,
          curve(
            [
              [-34, -28],
              [0, -32],
              [34, -28],
              [36, 0],
              [34, 28],
              [0, 31],
              [-34, 28],
              [-36, 0],
              [-34, -28],
            ],
            5,
          ),
          mix(col, '#ffffff', 0.25),
          mix(col, INK, 0.3),
        );
        c.restore();
      }
      books(c, a + 176, a + 214, y - 69, rnd(31), 34);
    }
    {
      const x = 2590,
        y = 874;
      shadow(c, x, y + 2, 40, 8, 0.4);
      c.fillStyle = hg(c, x - 34, x + 34, [
        [0, '#e0a077'],
        [1, '#6f4350'],
      ]);
      poly(c, [
        [x - 32, y - 56],
        [x + 32, y - 56],
        [x + 24, y],
        [x - 24, y],
      ]);
      c.fill();
      c.strokeStyle = rgba(INK, 0.6);
      c.lineWidth = 2;
      c.stroke();
      for (let i = 0; i < 15; i++) {
        const a = -1.35 + i * 0.193,
          l = 78 + 44 * Math.sin(i * 2.3);
        c.fillStyle = ['#4fa988', '#8fd6a0', '#2f8a78'][i % 3];
        c.beginPath();
        c.moveTo(x, y - 54);
        c.quadraticCurveTo(x + Math.sin(a) * l * 0.3 - 11, y - 54 - l * 0.8, x + Math.sin(a) * l, y - 54 - Math.cos(a) * l);
        c.quadraticCurveTo(x + Math.sin(a) * l * 0.4 + 12, y - 54 - l * 0.5, x, y - 54);
        c.fill();
      }
    }
    // the lamp: its iron foot, the brass ring that turns, the cap (the glass lens itself is alive: rooms.js)
    {
      const [x, y, rx, ry] = TOWER.lens,
        b = y + ry;
      shadow(c, x, 878, 136, 15, 0.5);
      c.fillStyle = hg(c, x - 96, x + 96, [
        [0, '#9fb3e6'],
        [0.3, '#5a70b4'],
        [1, '#1e2858'],
      ]);
      poly(
        c,
        curve(
          [
            [x - 104, 876],
            [x - 66, 846],
            [x - 44, 760],
            [x - 58, 690],
            [x - 84, 664],
            [x + 84, 664],
            [x + 58, 690],
            [x + 44, 760],
            [x + 66, 846],
            [x + 104, 876],
            [x, 888],
            [x - 104, 876],
          ],
          8,
        ),
      );
      c.fill();
      c.strokeStyle = rgba(INK, 0.6);
      c.lineWidth = 2.4;
      c.stroke();
      c.fillStyle = '#26316a';
      c.beginPath();
      c.arc(x, 766, 26, 0, TAU);
      c.fill();
      c.strokeStyle = '#ffd98a';
      c.lineWidth = 6;
      c.stroke();
      c.lineWidth = 3;
      for (let i = 0; i < 6; i++) {
        c.beginPath();
        c.moveTo(x, 766);
        c.lineTo(x + Math.cos(i * 1.047) * 23, 766 + Math.sin(i * 1.047) * 23);
        c.stroke();
      }
      const ring = (Y, w, h) => {
        c.fillStyle = hg(c, x - w, x + w, [
          [0, '#ffeeb8'],
          [0.25, '#e8b45c'],
          [0.6, '#a86c3c'],
          [1, '#6a4038'],
        ]);
        c.beginPath();
        c.ellipse(x, Y + h, w, 20, 0, 0, Math.PI);
        c.lineTo(x - w, Y);
        c.ellipse(x, Y, w, 20, 0, Math.PI, 0, true);
        c.closePath();
        c.fill();
        c.strokeStyle = rgba(INK, 0.55);
        c.lineWidth = 2;
        c.stroke();
      };
      ring(b + 6, rx + 18, 40);
      ring(b + 48, rx - 6, 14);
      c.fillStyle = hg(c, x - rx, x + rx, [
        [0, '#ffeeb8'],
        [0.25, '#e8b45c'],
        [0.6, '#a86c3c'],
        [1, '#6a4038'],
      ]);
      c.beginPath();
      c.moveTo(x - rx * 0.66, y - ry + 14);
      c.quadraticCurveTo(x - rx * 0.6, y - ry - 34, x, y - ry - 54);
      c.quadraticCurveTo(x + rx * 0.6, y - ry - 34, x + rx * 0.66, y - ry + 14);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillRect(x - 5, 92, 10, y - ry - 144);
    }
    // the telescope on its three legs
    for (const [[x, y], dir] of [
      [TOWER.scope, 1],
      [TOWER.scope2, -1],
    ]) {
      shadow(c, x, 872, 80, 10, 0.4);
      for (const [u, v] of [
        [-70, 868],
        [64, 866],
        [4, 878],
      ])
        beam(c, [x, y + 26], [x + u * 0.86, v], 13, R, { hi: '#e8b98c', body: '#a06c50', lo: '#583a48' });
      c.fillStyle = '#c98f4e';
      c.beginPath();
      c.arc(x, y + 20, 15, 0, TAU);
      c.fill();
      c.strokeStyle = rgba(INK, 0.6);
      c.lineWidth = 2;
      c.stroke();
      c.save();
      c.translate(x, y);
      c.scale(dir, 1);
      c.rotate(0.36);
      const tube = (a, b, h) => {
        c.fillStyle = vg(c, [
          [-h, '#fff2c4'],
          [-h * 0.3, '#eebb62'],
          [h, '#8a5438'],
        ]);
        c.beginPath();
        c.roundRect(a, -h, b - a, h * 2, 4);
        c.fill();
        c.strokeStyle = rgba(INK, 0.6);
        c.lineWidth = 2;
        c.stroke();
      };
      tube(46, 112, 9);
      tube(-40, 56, 14);
      tube(-128, -30, 18);
      tube(-140, -122, 22);
      tube(106, 122, 12);
      c.restore();
    }
    // a box to stand on
    {
      const [x, y] = TOWER.crate,
        b = 876;
      shadow(c, x, b + 2, 74, 10, 0.45);
      planks(c, x - 62, x + 62, y + 6, b, 26, R, '#c08a64', '#5e3e4a');
      c.strokeStyle = rgba(INK, 0.6);
      c.lineWidth = 2;
      c.strokeRect(x - 62, y + 6, 124, b - y - 6);
      beam(c, [x - 68, y + 8], [x + 68, y + 8], 18, R, { hi: '#eebf8c', body: '#a87252', lo: '#5e3e4a' });
      beam(c, [x - 64, b - 9], [x + 64, b - 9], 16, R);
    }
    // a small desk with the log book, a mug, a cushion
    {
      const x = 1760,
        y = 872;
      shadow(c, x, y + 2, 92, 11, 0.4);
      for (const u of [-62, 62]) beam(c, [x + u, y - 92], [x + u * 1.06, y], 16, R);
      beam(c, [x - 88, y - 98], [x + 88, y - 98], 18, R, { hi: '#eebf8c', body: '#a87252', lo: '#5e3e4a' });
      c.fillStyle = '#fff6de';
      c.strokeStyle = rgba(INK, 0.55);
      c.lineWidth = 2;
      for (const s of [-1, 1]) {
        poly(
          c,
          curve(
            [
              [x - 20, y - 108],
              [x - 20 + s * 26, y - 118],
              [x - 20 + s * 54, y - 110],
              [x - 20 + s * 54, y - 106],
              [x - 20, y - 106],
            ],
            3,
          ),
        );
        c.fill();
        c.stroke();
      }
      c.fillStyle = hg(c, x + 48, x + 70, [
        [0, '#dfe9ff'],
        [1, '#5f7abc'],
      ]);
      c.beginPath();
      c.roundRect(x + 48, y - 132, 22, 25, [2, 2, 7, 7]);
      c.fill();
      c.stroke();
    }
    {
      c.save();
      c.globalCompositeOperation = 'source-atop';
      soft(c, 1250, 700, 620, 330, '#ffc46a', 0.3);
      soft(c, 1900, 760, 560, 260, '#ffc46a', 0.16);
      c.restore();
    }
  });
}
// the great view, drawn after the level's own map (homeplan.js): what lies there also stands here, as far off as it is.
// ART: pictures of the meadow's trees, given by bake.html
export const ART = {};
export function paintPano(c) {
  const img = (n, x, y, h, a = 1) => {
    const m = ART[n],
      w = (h * m.width) / m.height;
    c.save();
    c.globalAlpha = a;
    c.fillStyle = 'rgba(6,50,62,.42)';
    c.beginPath();
    c.ellipse(x + h * 0.12, y, w * 0.4, h * 0.045, 0, 0, TAU);
    c.fill();
    c.drawImage(m, x - w / 2, y - h * 0.955, w, h);
    c.restore();
  };
  const X0 = PANO.x,
    X1 = X0 + PANO.w,
    H = PANO.hor,
    R = rnd(5150),
    W2 = PANO.half;
  warm(() => {
    c.fillStyle = vg(c, [
      [-40, '#04143a'],
      [150, '#0a2c68'],
      [330, '#1f62ac'],
      [H, '#79b9e6'],
    ]);
    c.fillRect(X0, -40, PANO.w, H + 44);
    for (let i = 0; i < 760; i++) {
      const x = X0 + R() * PANO.w,
        y = -40 + Math.pow(R(), 1.5) * 400,
        r = 0.5 + R() * R() * 1.5;
      c.fillStyle = `rgba(236,244,255,${0.3 + R() * 0.6})`;
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill();
      if (r > 1.75) soft(c, x, y, 13, 13, '#d6e8ff', 0.5);
    }
    soft(c, 900, 90, 900, 130, '#4f7fd0', 0.13);
    soft(c, 2300, 60, 900, 130, '#4f7fd0', 0.13);
  });
  const P = { rim: '#dbeafe', lit: '#7fb0ee', body: '#4a88d6', low: '#3d7cca', deep: '#2f68b4' };
  for (const [x, w, h, s] of [
    [80, 420, 96, 4],
    [820, 360, 74, 9],
    [330, 260, 48, 15],
    [1130, 420, 110, 22],
    [1560, 460, 90, 31],
    [2240, 520, 150, 41],
    [2900, 460, 120, 52],
  ])
    cloud(c, x, H + 8, w, h, s, P, 0.75);
  // mountains: higher and higher toward the right, as in the level; the great one stands behind the clearing's pines
  for (const [x, h, wl, wr, sd, sn] of [
    [1210, 62, 130, 150, 3, 0],
    [1420, 104, 160, 170, 12, 0.5],
    [1610, 80, 150, 160, 21, 0.3],
    [1840, 128, 190, 200, 34, 0.6],
    [2060, 112, 170, 190, 45, 0.5],
    [2290, 186, 230, 270, 79, 0.75],
  ])
    peak(c, x, H + 6 - h, wl, wr, H + 40, FAR, sd, sn);
  for (const [x, h, wl, wr, sd] of [
    [1320, 40, 120, 130, 5],
    [1510, 52, 130, 150, 8],
    [1980, 66, 150, 180, 17],
    [2180, 74, 160, 170, 25],
  ])
    peak(c, x, H + 12 - h, wl, wr, H + 40, NEAR, sd, 0, 0.55);
  warm(() => {
    c.fillStyle = vg(c, [
      [H - 70, 'rgba(150,206,238,0)'],
      [H, 'rgba(150,206,238,.78)'],
    ]);
    c.fillRect(X0, H - 70, PANO.w, 72);
    // the city that nobody reaches: far to the north, only its outline over the mist
    {
      const S = rnd(77);
      for (let i = 0; i < 34; i++) {
        const x = 1650 + i * 5,
          u = Math.sin((i / 33) * Math.PI),
          h = 8 + u * 34 * (0.5 + S() * 0.7);
        c.fillStyle = mix('#a9d2ee', '#7fb0dc', S());
        c.fillRect(x, H + 6 - h, 7 + S() * 3, h + 8);
      }
      soft(c, 1735, H - 2, 170, 42, '#c3e4f6', 0.9);
      soft(c, 1735, H + 8, 260, 26, '#d2ecf8', 0.8);
    }
    // the sea, wave upon wave, smaller toward the horizon
    c.fillStyle = vg(c, [
      [H, '#7fc0e6'],
      [H + 26, '#4c97cc'],
      [H + 120, '#25669f'],
      [860, '#0f3a70'],
    ]);
    c.fillRect(X0, H, W2, 440);
    for (let i = 0; i < 1300; i++) {
      const v = Math.pow(R(), 1.6),
        y = H + 3 + v * 420,
        x = X0 + R() * W2,
        w = 3 + v * 46 * (0.5 + R());
      c.strokeStyle = R() < 0.5 ? `rgba(190,228,248,${0.12 + 0.22 * R()})` : `rgba(10,48,98,${0.14 + 0.2 * R()})`;
      c.lineWidth = 0.7 + v * 2.4;
      c.beginPath();
      c.moveTo(x - w, y);
      c.quadraticCurveTo(x, y - 1 - v * 3, x + w, y);
      c.stroke();
    }
    // ---- the end of the world: the high mountain with its falls, the hill with the stream, the clearing's pines
    paintPeak(c);
  });
  warm(() => {
    paintLand(c, ART, { soft, sheepy, cool });
    // blades of grass near by, mist over the far land, the night deeper below
    c.fillStyle = vg(c, [
      [H - 6, 'rgba(178,220,240,0)'],
      [H + 14, 'rgba(178,220,240,.34)'],
      [530, 'rgba(178,220,240,0)'],
    ]);
    c.fillRect(X0, H - 6, PANO.w, 110);
    c.fillStyle = vg(c, [
      [640, 'rgba(6,24,60,0)'],
      [860, 'rgba(6,24,60,.6)'],
    ]);
    c.fillRect(X0, 640, PANO.w, 230);
  });
}
const yOf = (P, x) => {
  for (let i = 1; i < P.length; i++) if (x <= P[i][0]) return lerp(P[i - 1][1], P[i][1], (x - P[i - 1][0]) / (P[i][0] - P[i - 1][0] || 1));
  return P[P.length - 1][1];
};
// the tools the shop is painted with too (shop.js)
export { soft, beam, stones, planks, boards, shadow, nightSky };
