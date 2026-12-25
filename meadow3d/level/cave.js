// The inside of the cave behind the waterfall: home of the old hermit sheep. Painted once (bake: x:cave0, x:cave1); hollow.js
// brings it to life. Its own units: 1672 wide, 941 high, y down.
import { mk, rnd, lerp, smooth, mix, rgba, vg, hg, poly, N1, N2, curve, onLayer, fern, boulder } from './wilds.js';
import { footGrass } from './props.js';
import { warm } from './night.js';
import { clamp } from './util.js';
export const CW = 1672,
  CH = 941;
export const GATE_IN = { x: 236, y: 684, w: 190, h: 330 }; // the way out, with the water in front of it
export const SPOT = {
  hermit: [1010, 792],
  frog: [786, 800],
  pond: [600, 846, 196, 36],
  lantern: [1197, 505],
  candle: [1392, 470],
  crystals: [
    [500, 676, 1],
    [1580, 690, 1.15],
    [70, 760, 0.9],
    [1070, 660, 0.55],
  ],
};
const TAU = 6.2832;
function slab(c, x, y, w, h, R, t) {
  const j = () => (R() - 0.5) * 0.22,
    P = [
      [-0.5, -0.4],
      [-0.14, -0.54],
      [0.32, -0.48],
      [0.52, -0.2],
      [0.48, 0.34],
      [0.1, 0.52],
      [-0.36, 0.46],
      [-0.54, 0.08],
    ].map(([a, b]) => [x + w * (a + j()), y + h * (b + j())]),
    S = curve([...P, P[0]], 3),
    g = c.createLinearGradient(x - w * 0.5, y - h * 0.5, x + w * 0.4, y + h * 0.6);
  g.addColorStop(0, mix('#4f76a8', '#1b3260', t));
  g.addColorStop(0.5, mix('#34568a', '#13254c', t));
  g.addColorStop(1, mix('#1d3766', '#0b1838', t));
  c.fillStyle = g;
  poly(c, S);
  c.fill();
  c.strokeStyle = rgba('#a8cbee', 0.36 * (1 - t));
  c.lineWidth = 1.8;
  c.beginPath();
  S.slice(1, 10).forEach(([a, b], i) => (i ? c.lineTo(a + 1, b + 1.6) : c.moveTo(a + 1, b + 1.6)));
  c.stroke();
}
function crystals(c, x, y, s, R) {
  for (let i = 0; i < 9; i++) {
    const u = (i - 4) / 4,
      a = u * 0.62 + (R() - 0.5) * 0.16,
      h = (112 - Math.abs(u) * 58 + R() * 22) * s,
      w = (13 + R() * 8) * s,
      X = x + u * 44 * s,
      tip = [X + Math.sin(a) * h, y - Math.cos(a) * h],
      nx = Math.cos(a) * w,
      ny = Math.sin(a) * w,
      sh = 0.82,
      m = [X + Math.sin(a) * h * sh, y - Math.cos(a) * h * sh];
    const g = c.createLinearGradient(tip[0], tip[1], X, y);
    g.addColorStop(0, '#e4feff');
    g.addColorStop(0.45, '#6fdcea');
    g.addColorStop(1, '#1d6f9c');
    c.fillStyle = g;
    poly(c, [[X - nx, y - ny], [m[0] - nx, m[1] - ny], tip, [m[0] + nx, m[1] + ny], [X + nx, y + ny]]);
    c.fill();
    c.fillStyle = 'rgba(12,70,120,.42)';
    poly(c, [[X + nx * 0.25, y + ny * 0.25], [m[0] + nx * 0.25, m[1] + ny * 0.25], tip, [m[0] + nx, m[1] + ny], [X + nx, y + ny]]);
    c.fill();
    c.strokeStyle = 'rgba(240,255,255,.75)';
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(X - nx, y - ny);
    c.lineTo(m[0] - nx, m[1] - ny);
    c.lineTo(...tip);
    c.stroke();
  }
}
function shroom(c, x, y, s) {
  c.fillStyle = '#c9e6f4';
  c.beginPath();
  c.moveTo(x - s * 0.2, y);
  c.quadraticCurveTo(x - s * 0.1, y - s, x - s * 0.12, y - s * 1.3);
  c.lineTo(x + s * 0.12, y - s * 1.3);
  c.quadraticCurveTo(x + s * 0.1, y - s, x + s * 0.24, y);
  c.fill();
  const g = c.createRadialGradient(x - s * 0.3, y - s * 1.8, 0, x, y - s * 1.4, s * 1.1);
  g.addColorStop(0, '#d8ffff');
  g.addColorStop(0.5, '#6cc9ea');
  g.addColorStop(1, '#2d6fb4');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(x - s, y - s * 1.2);
  c.bezierCurveTo(x - s * 0.9, y - s * 2.3, x + s * 0.9, y - s * 2.3, x + s, y - s * 1.2);
  c.quadraticCurveTo(x, y - s, x - s, y - s * 1.2);
  c.fill();
}
export function paintCave(c, px) {
  c.fillStyle = vg(c, [
    [0, '#0a1735'],
    [420, '#143058'],
    [700, '#1b4168'],
    [CH, '#0f2748'],
  ]);
  c.fillRect(-20, -20, CW + 40, CH + 40);
  // the back wall, stone over stone, brightest round the way out and round the hermit's corner
  {
    const R = rnd(808);
    for (let y = -30, r = 0; y < 700; r++) {
      const h = 74 + 36 * N1(r * 1.3 + 9);
      for (let x = -70 - (r % 2) * 50; x < CW + 80;) {
        const w = 96 + R() * 120,
          sd = Math.floor(R() * 1e6),
          Y = y + h / 2 + (R() - 0.5) * 24,
          X = x + w / 2,
          l = Math.max(
            0.85 * Math.exp(-Math.pow(Math.hypot((X - 236) / 330, (Y - 540) / 300), 2)),
            0.55 * Math.exp(-Math.pow(Math.hypot((X - 1190) / 380, (Y - 520) / 230), 2)),
          );
        slab(c, X, Y, w * 1.18, h * 1.24, rnd(sd), clamp(0.96 - l - 0.1 * R()));
        x += w;
      }
      y += h * 0.86;
    }
  }
  const soft = (x, y, rx, ry, col, a) => {
    c.save();
    c.translate(x, y);
    c.scale(1, ry / rx);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, rgba(col, a));
    g.addColorStop(0.5, rgba(col, a * 0.42));
    g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g;
    c.fillRect(-rx, -rx, rx * 2, rx * 2);
    c.restore();
  };
  // the way out: night light behind the falling water
  {
    const { x, y, w, h } = GATE_IN,
      A = [];
    for (let i = 0; i <= 24; i++) {
      const a = Math.PI * (1 + i / 24);
      A.push([
        x + Math.cos(a) * w * 0.5 * (1 + 0.05 * Math.sin(i * 1.9)),
        y - h * 0.6 + Math.sin(a) * h * 0.4 * (1 + 0.05 * Math.sin(i * 2.7)),
      ]);
    }
    const S = [[x - w * 0.52, y + 14], ...A, [x + w * 0.52, y + 14]];
    c.fillStyle = vg(c, [
      [y - h, '#2d6aa6'],
      [y - h * 0.4, '#3f93b8'],
      [y, '#4fb2b4'],
    ]);
    poly(c, S);
    c.fill();
    c.save();
    poly(c, S);
    c.clip();
    soft(x, y - h * 0.55, 120, 150, '#c8f0fa', 0.75);
    c.restore();
    const R = rnd(5);
    for (let i = 0; i < 19; i++) {
      const a = Math.PI * (0.96 + (i / 18) * 1.08),
        e = i < 2 || i > 16;
      slab(
        c,
        x + Math.cos(a) * w * 0.61,
        y - h * 0.6 + Math.sin(a) * h * 0.47 + (e ? 60 : 0),
        56 + R() * 20,
        52 + R() * 18,
        rnd(i + 3),
        0.05 + R() * 0.2,
      );
      if (e) slab(c, x + Math.cos(a) * w * 0.64, y - 30, 60, 74, rnd(i + 43), 0.15);
    }
  }
  // the floor
  {
    const F = [];
    for (let x = -20; x <= CW + 20; x += 8) F.push([x, 676 + 14 * Math.sin(x * 0.006 + 1) - 18 * N1(x * 0.012) + 5 * N1(x * 0.06)]);
    const floor = () => {
      c.beginPath();
      c.moveTo(-20, CH + 20);
      for (const p of F) c.lineTo(...p);
      c.lineTo(CW + 20, CH + 20);
      c.closePath();
    };
    c.fillStyle = vg(c, [
      [650, '#35608c'],
      [760, '#254a74'],
      [CH, '#102a4c'],
    ]);
    floor();
    c.fill();
    c.save();
    floor();
    c.clip();
    const R = rnd(99);
    for (let i = 0; i < 260; i++) {
      const v = Math.pow(R(), 1.3),
        y = 676 + v * 270,
        x = R() * CW,
        w = (18 + R() * 46) * (0.5 + v),
        h = w * 0.24;
      c.fillStyle = R() < 0.5 ? 'rgba(130,176,214,.13)' : 'rgba(6,18,46,.24)';
      c.beginPath();
      c.ellipse(x, y, w, h, (R() - 0.5) * 0.1, 0, TAU);
      c.fill();
    }
    soft(290, 740, 420, 110, '#9fe0ee', 0.5);
    soft(1050, 800, 470, 130, '#7fb0dc', 0.24);
    c.restore();
    c.strokeStyle = 'rgba(168,208,238,.45)';
    c.lineWidth = 2;
    c.beginPath();
    F.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
    c.stroke();
  }
  // stone drapes and icicles of rock from the ceiling
  {
    const R = rnd(21),
      P = [[-20, -20]];
    for (let x = -20; x <= CW + 20; x += 10) P.push([x, 88 + 74 * N1(x * 0.004 + 3) + 26 * N1(x * 0.02)]);
    P.push([CW + 20, -20]);
    for (let i = 0; i < 64; i++) {
      const x = R() * CW,
        l = (36 + Math.pow(R(), 2.4) * 190) * (Math.abs(x - 1216) < 60 ? 0.4 : 1),
        w = 8 + l * 0.12 + R() * 7,
        y = 74 + 60 * N1(x * 0.004 + 3),
        g = hg(c, x - w, x + w, [
          [0, '#4a72a6'],
          [0.4, '#274a7c'],
          [1, '#0d1d42'],
        ]);
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(x - w, y);
      c.quadraticCurveTo(x - w * 0.34, y + l * 0.5, x, y + l);
      c.quadraticCurveTo(x + w * 0.4, y + l * 0.5, x + w, y);
      c.fill();
    }
    c.fillStyle = vg(c, [
      [0, '#060f28'],
      [190, '#16305a'],
    ]);
    poly(c, P);
    c.fill();
  }
  // threads of glow-worms
  {
    const R = rnd(33);
    for (let i = 0; i < 76; i++) {
      const x = 330 + ((i * 0.618034 + R() * 0.004) % 1) * 1340,
        y = 96 + R() * 110,
        l = 14 + R() * 84;
      c.strokeStyle = 'rgba(150,226,240,.24)';
      c.lineWidth = 0.9;
      c.beginPath();
      c.moveTo(x, y - 30);
      c.lineTo(x, y + l);
      c.stroke();
      for (let v = 0; v < l; v += 9 + R() * 10) {
        soft(x, y + v, 6, 6, '#8ff2f2', 0.55);
        c.fillStyle = 'rgba(226,255,255,.92)';
        c.beginPath();
        c.arc(x, y + v, 1.3, 0, TAU);
        c.fill();
      }
    }
  }
  // the hermit's corner: a niche with books and jars, a nest of straw, a blanket
  {
    const x0 = 1210,
      x1 = 1590,
      R = rnd(71);
    const nook = curve(
      [
        [x0, 640],
        [x0 - 14, 520],
        [x0 + 26, 424],
        [(x0 + x1) / 2, 392],
        [x1 - 22, 428],
        [x1 + 10, 530],
        [x1, 640],
      ],
      8,
    );
    c.fillStyle = vg(c, [
      [390, '#0a1836'],
      [640, '#152f58'],
    ]);
    poly(c, nook);
    c.fill();
    c.save();
    poly(c, nook);
    c.clip();
    warm(() => soft(1392, 500, 210, 150, '#ffb14a', 0.42));
    c.restore();
    for (const y of [506, 592]) {
      c.fillStyle = vg(c, [
        [y, '#a9815e'],
        [y + 14, '#5b4148'],
      ]);
      warm(() => {
        c.fillStyle = vg(c, [
          [y, '#a27a58'],
          [y + 13, '#4d3440'],
        ]);
        c.beginPath();
        c.roundRect(x0 + 4, y, x1 - x0 - 8, 13, 4);
        c.fill();
      });
    }
    const cols = ['#6f8fd0', '#4f9f9a', '#8a78c4', '#3f6fb0', '#86b0c8', '#5a6fae'];
    for (const [y, a, b] of [
      [506, x0 + 34, 1362],
      [506, 1428, x1 - 40],
      [592, x0 + 20, 1300],
      [592, 1410, x1 - 30],
    ])
      for (let x = a; x < b;) {
        const w = 10 + R() * 13,
          h = 40 + R() * 24,
          t = R() < 0.14 ? 0.22 : 0;
        c.save();
        c.translate(x + w / 2, y);
        c.rotate(t);
        const col = cols[Math.floor(R() * cols.length)];
        c.fillStyle = hg(c, -w / 2, w / 2, [
          [0, mix(col, '#ffffff', 0.25)],
          [0.5, col],
          [1, mix(col, '#0c1436', 0.5)],
        ]);
        c.fillRect(-w / 2, -h, w, h);
        c.fillStyle = 'rgba(226,238,250,.6)';
        c.fillRect(-w / 2, -h * 0.82, w, 2.4);
        c.fillRect(-w / 2, -h * 0.24, w, 2);
        c.restore();
        x += w + 1.5 + t * 34;
      }
    for (const [x, y, s, col] of [
      [1326, 592, 1, '#7fd0da'],
      [1364, 592, 0.8, '#9ab4ec'],
      [1392, 592, 0.62, '#8fe0c4'],
    ]) {
      c.fillStyle = hg(c, x - 15 * s, x + 15 * s, [
        [0, '#e6f8ff'],
        [0.35, col],
        [1, mix(col, '#0f2350', 0.55)],
      ]);
      c.beginPath();
      c.roundRect(x - 14 * s, y - 38 * s, 28 * s, 38 * s, 7 * s);
      c.fill();
      c.fillStyle = '#3f5c94';
      c.fillRect(x - 11 * s, y - 45 * s, 22 * s, 8 * s);
    }
    warm(() => {
      c.fillStyle = '#f4ead2';
      c.beginPath();
      c.roundRect(1383, 474, 18, 32, 3);
      c.fill();
      c.fillStyle = '#d8c6a0';
      c.beginPath();
      c.ellipse(1392, 505, 20, 5, 0, 0, TAU);
      c.fill();
    });
    for (let i = 0; i < 19; i++) {
      const [x, y] = nook[Math.round((i / 18) * (nook.length - 1))];
      slab(
        c,
        x + (i < 6 ? -14 : i > 12 ? 14 : 0),
        y - (i > 4 && i < 14 ? 12 : 0),
        54 + R() * 18,
        46 + R() * 16,
        rnd(i + 90),
        0.34 + R() * 0.25,
      );
    }
    const S = rnd(17);
    warm(() => {
      c.fillStyle = 'rgba(4,14,36,.5)';
      c.beginPath();
      c.ellipse(1410, 768, 200, 26, 0, 0, TAU);
      c.fill();
      c.fillStyle = vg(c, [
        [690, '#d9b572'],
        [770, '#7d5f52'],
      ]);
      c.beginPath();
      c.ellipse(1410, 742, 184, 36, 0, 0, TAU);
      c.fill();
      for (let i = 0; i < 520; i++) {
        const a = S() * TAU,
          d = Math.sqrt(S()),
          x = 1410 + Math.cos(a) * 182 * d,
          y = 742 + Math.sin(a) * 34 * d,
          l = 12 + S() * 26,
          r = (S() - 0.5) * 1.1 + (x < 1410 ? 0.25 : -0.25);
        c.strokeStyle = ['#f0d492', '#c99f5e', '#9a7650', '#e2bd76'][Math.floor(S() * 4)];
        c.lineWidth = 1.7;
        c.beginPath();
        c.moveTo(x - Math.cos(r) * l, y - Math.sin(r) * l * 0.6);
        c.quadraticCurveTo(x, y - 6, x + Math.cos(r) * l, y + Math.sin(r) * l * 0.6);
        c.stroke();
      }
    });
    c.fillStyle = vg(c, [
      [702, '#86a6e0'],
      [770, '#40609e'],
    ]);
    poly(
      c,
      curve(
        [
          [1424, 716],
          [1500, 700],
          [1580, 726],
          [1606, 764],
          [1520, 780],
          [1440, 770],
          [1424, 716],
        ],
        8,
      ),
    );
    c.fill();
    c.strokeStyle = 'rgba(214,230,255,.55)';
    c.lineWidth = 3;
    for (const k of [0.3, 0.55, 0.8]) {
      c.beginPath();
      c.moveTo(1430 + k * 18, 716 + k * 50);
      c.quadraticCurveTo(1510, 706 + k * 60, 1590 + k * 10, 730 + k * 30);
      c.stroke();
    }
  }
  // crook, teapot and cup beside the hermit
  c.strokeStyle = '#20365f';
  c.lineCap = 'round';
  for (const [w, col, d] of [
    [13, '#1a2c54', 0],
    [8, '#7f9acb', -1],
  ]) {
    c.lineWidth = w;
    c.strokeStyle = col;
    c.beginPath();
    c.moveTo(1192 + d, 806);
    c.lineTo(1160 + d, 520);
    c.bezierCurveTo(1150 + d, 440, 1230 + d, 436, 1222 + d, 494);
    c.bezierCurveTo(1218 + d, 520, 1192 + d, 516, 1196 + d, 496);
    c.stroke();
  }
  // the lantern's hook in the rock (the lantern itself hangs in hollow.js)
  // crystals, mushrooms, moss
  {
    const R = rnd(55);
    for (const [x, y, s] of SPOT.crystals) {
      soft(x, y - 40 * s, 190 * s, 140 * s, '#62dcea', 0.42);
      crystals(c, x, y, s, R);
      for (let i = 0; i < 4; i++) boulder(c, [x + (i - 1.5) * 42 * s, y + 14 * s + (i % 2) * 8, 50 * s, 27 * s]);
    }
    for (const [x, y, s] of [
      [396, 716, 15],
      [424, 726, 10],
      [372, 730, 8],
      [690, 720, 13],
      [716, 728, 8],
      [1640, 800, 18],
      [1610, 816, 11],
      [152, 800, 13],
    ]) {
      soft(x, y - s * 1.4, s * 4.4, s * 4.4, '#7fdcf4', 0.4);
      shroom(c, x, y, s);
    }
  }
  // the little pond, with moss round it
  {
    const [x, y, rx, ry] = SPOT.pond,
      O = (k) => {
        const L = [];
        for (let i = 0; i <= 60; i++) {
          const a = (i / 60) * TAU,
            r = 1 + 0.05 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 5);
          L.push([x + Math.cos(a) * rx * r * k, y + Math.sin(a) * ry * r * k]);
        }
        return L;
      };
    c.fillStyle = '#17405c';
    poly(c, O(1.08));
    c.fill();
    c.fillStyle = vg(c, [
      [y - ry, '#4aa6c4'],
      [y, '#1f6e9c'],
      [y + ry, '#113f70'],
    ]);
    poly(c, O(1));
    c.fill();
    c.save();
    poly(c, O(1));
    c.clip();
    const R = rnd(4);
    for (let i = 0; i < 26; i++) {
      const X = x + (R() * 2 - 1) * rx,
        Y = y + (R() * 2 - 1) * ry,
        w = 12 + R() * 40;
      c.strokeStyle = `rgba(200,244,252,${0.14 + R() * 0.3})`;
      c.lineWidth = 1.3;
      c.beginPath();
      c.moveTo(X - w, Y);
      c.lineTo(X + w, Y);
      c.stroke();
    }
    c.restore();
    for (const [u, v, s] of [
      [-0.42, 0.05, 27],
      [0.2, -0.36, 20],
      [0.44, 0.34, 24],
      [-0.12, 0.5, 17],
    ]) {
      const X = x + u * rx,
        Y = y + v * ry;
      c.fillStyle = 'rgba(4,24,50,.4)';
      c.beginPath();
      c.ellipse(X + 2, Y + 3, s, s * 0.32, 0, 0, TAU);
      c.fill();
      c.fillStyle = hg(c, X - s, X + s, [
        [0, '#8fd86a'],
        [1, '#2c7f56'],
      ]);
      c.beginPath();
      c.moveTo(X, Y);
      c.ellipse(X, Y, s, s * 0.32, 0, 0.5, TAU - 0.1);
      c.closePath();
      c.fill();
    }
    for (const [u, w] of [
      [-1.02, 74],
      [-0.76, 46],
      [0.98, 62],
      [-1.2, 44],
    ])
      boulder(c, [x + u * rx, y + 16 - 18 * (1 - Math.abs(u)), w, w * 0.5]);
    const G = rnd(6);
    for (const u of [-0.9, -0.5, 0.6, 0.86]) footGrass(c, x + u * rx, y + ry * 0.92, 60, 22, 18, G);
  }
  boulder(c, [SPOT.frog[0], SPOT.frog[1] + 12, 96, 48]);
  boulder(c, [842, 822, 40, 20]);
  {
    const [x, y] = SPOT.hermit;
    c.fillStyle = 'rgba(4,14,36,.5)';
    c.beginPath();
    c.ellipse(x + 10, y + 14, 168, 24, 0, 0, TAU);
    c.fill();
    c.fillStyle = vg(c, [
      [y - 14, '#7f9fdc'],
      [y + 24, '#36528e'],
    ]);
    c.beginPath();
    c.ellipse(x, y + 4, 150, 22, 0, 0, TAU);
    c.fill();
    c.strokeStyle = 'rgba(220,234,255,.5)';
    c.lineWidth = 2.6;
    for (const k of [0.62, 0.84]) {
      c.beginPath();
      c.ellipse(x, y + 4, 150 * k, 22 * k, 0, 0, TAU);
      c.stroke();
    }
    const R = rnd(8);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU;
      c.strokeStyle = '#a9c2ee';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x + Math.cos(a) * 149, y + 4 + Math.sin(a) * 22);
      c.lineTo(x + Math.cos(a) * 160, y + 5 + Math.sin(a) * 25 + R() * 2);
      c.stroke();
    }
  }
  // teapot and cup on a flat stone
  {
    boulder(c, [1236, 826, 110, 34]);
    c.fillStyle = hg(c, 1200, 1262, [
      [0, '#cfe2fb'],
      [0.5, '#7fa2dc'],
      [1, '#34518c'],
    ]);
    c.beginPath();
    c.ellipse(1230, 782, 27, 21, 0, 0, TAU);
    c.fill();
    c.beginPath();
    c.moveTo(1206, 786);
    c.quadraticCurveTo(1190, 780, 1186, 764);
    c.lineTo(1193, 762);
    c.quadraticCurveTo(1200, 774, 1210, 774);
    c.fill();
    c.strokeStyle = '#4b6cab';
    c.lineWidth = 5;
    c.beginPath();
    c.arc(1259, 780, 11, -1.4, 1.4);
    c.stroke();
    c.fillStyle = '#5f83c4';
    c.beginPath();
    c.ellipse(1230, 763, 15, 5, 0, 0, TAU);
    c.fill();
    c.beginPath();
    c.arc(1230, 757, 4, 0, TAU);
    c.fill();
    c.fillStyle = hg(c, 1268, 1290, [
      [0, '#dcebff'],
      [1, '#5877b4'],
    ]);
    c.beginPath();
    c.roundRect(1269, 784, 20, 18, [2, 2, 7, 7]);
    c.fill();
  }
  for (const [x, y, h] of [
    [340, 730, 56],
    [472, 742, 44],
    [1476, 830, 70],
    [1520, 700, 34],
    [104, 830, 74],
  ])
    fern(c, x, y, h, rnd(x), 0.2);
}
// dark rock close to the eye, all round
export function paintCaveFront(c, px) {
  const side = (S, cols) => {
    c.fillStyle = hg(c, S[0][0], S[1][0], cols);
  };
  const L = curve(
      [
        [-30, -30],
        [150, -30],
        [118, 90],
        [66, 190],
        [48, 330],
        [22, 470],
        [34, 610],
        [16, 720],
        [58, 830],
        [120, 960],
        [-30, 980],
      ],
      8,
    ),
    Q = curve(
      [
        [1702, -30],
        [1540, -30],
        [1582, 80],
        [1612, 210],
        [1634, 380],
        [1652, 520],
        [1630, 690],
        [1604, 820],
        [1540, 960],
        [1702, 980],
      ],
      8,
    ),
    T = curve(
      [
        [-30, -30],
        [-30, 86],
        [160, 58],
        [320, 26],
        [520, 44],
        [760, 14],
        [980, 34],
        [1210, 8],
        [1400, 40],
        [1560, 70],
        [1702, 96],
        [1702, -30],
      ],
      8,
    ),
    B = curve(
      [
        [-30, 980],
        [-30, 872],
        [140, 898],
        [360, 926],
        [640, 934],
        [900, 938],
        [1180, 930],
        [1400, 908],
        [1560, 880],
        [1702, 850],
        [1702, 980],
      ],
      8,
    );
  for (const S of [T, L, Q, B]) {
    c.fillStyle = '#050d22';
    poly(c, S);
    c.fill();
    c.strokeStyle = 'rgba(96,150,204,.35)';
    c.lineWidth = 2.4;
    poly(c, S);
    c.stroke();
  }
  const R = rnd(3);
  for (const [x, y, h] of [
    [70, 940, 120],
    [200, 960, 96],
    [1500, 950, 104],
    [1610, 920, 130],
    [380, 965, 70],
  ])
    fern(c, x, y, h, R, 0.92);
  for (let i = 0; i < 9; i++) {
    const x = 60 + i * 190 + R() * 60,
      l = 40 + R() * 60,
      w = 13 + R() * 8;
    c.fillStyle = '#050d22';
    c.beginPath();
    c.moveTo(x - w, 6);
    c.quadraticCurveTo(x - 3, 20 + l * 0.5, x, 26 + l);
    c.quadraticCurveTo(x + 4, 20 + l * 0.5, x + w, 6);
    c.fill();
  }
}
