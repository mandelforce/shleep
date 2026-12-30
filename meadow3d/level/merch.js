// What the merchant of the sixth evening has on the cart (balloons.js), painted: everything has the face of Nightcap on it. Then the silly
// hats, the things on the lighthouse that change when its light is out, and the duck. All pictures are drawn once, when the evening begins.
const INK = '#1d2752',
  TAU = Math.PI * 2;
const path = (x, d, fill, w = 3, line = INK) => {
  const p = new Path2D(d);
  if (fill) {
    x.fillStyle = fill;
    x.fill(p);
  }
  if (!w) return;
  x.lineJoin = x.lineCap = 'round';
  x.lineWidth = w;
  x.strokeStyle = line;
  x.stroke(p);
};
const oval = (x, a, b, rx, ry = rx, fill = INK, w = 0, turn = 0) => {
  x.beginPath();
  x.ellipse(a, b, rx, ry, turn, 0, TAU);
  x.fillStyle = fill;
  x.fill();
  if (!w) return;
  x.lineWidth = w;
  x.strokeStyle = INK;
  x.stroke();
};
// the face that sells so well: half asleep, with the blue nightcap. About 60 wide
export const nightcapFace = (x, cx, cy, k = 1) => {
  x.save();
  x.translate(cx, cy);
  x.scale(k, k);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    oval(x, 24 * Math.cos(a), 4 + 20 * Math.sin(a), 10, 10, INK);
  }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    oval(x, 24 * Math.cos(a), 4 + 20 * Math.sin(a), 7.6, 7.6, '#fff3dc');
  }
  oval(x, -21, 6, 9, 5, '#5c3d31', 2, 0.5);
  oval(x, 21, 6, 9, 5, '#5c3d31', 2, -0.5);
  oval(x, 0, 8, 17, 19, '#6f4a3a', 2.4);
  for (const s of [-1, 1]) {
    oval(x, 7 * s, 4, 6.4, 6.4, '#fff', 1.4);
    oval(x, 7 * s, 6, 2.9, 2.9);
    path(x, `M${7 * s - 7} 4 A7 7 0 0 1 ${7 * s + 7} 4Z`, '#54382c', 1.4); // the heavy lids
  }
  path(x, 'M-5 18 Q0 22 5 18', null, 2);
  path(x, 'M-19 -6 C-18 -30 4 -40 24 -30 C32 -26 34 -14 32 -8 C28 -18 22 -22 16 -18 C20 -14 20 -10 19 -6 Q0 -14 -19 -6Z', '#4a7fe0', 2.6);
  path(x, 'M-21 -9 Q0 -17 21 -9 L20 -2 Q0 -10 -20 -2Z', '#f4f1ff', 2.4);
  oval(x, 32, -5, 5, 5, '#ffd75a', 2);
  x.restore();
};

export const CART = { w: 150, h: 170, foot: 160 };
export const cart = (x) => {
  // the posts and the roof of striped cloth
  for (const a of [18, 132]) path(x, `M${a} 118 L${a} 44`, null, 7);
  for (const a of [18, 132]) path(x, `M${a} 118 L${a} 44`, null, 3.6, '#c98d52');
  path(x, 'M14 50 L136 50 L136 100 L14 100Z', '#33407c', 0);
  // nightcaps on a line, socks beside them
  path(x, 'M18 56 Q75 66 132 56', null, 2, '#e8d9b0');
  for (const [a, c] of [[31, '#4a7fe0'], [50, '#e2607c'], [69, '#4aa77e']]) {
    path(x, `M${a - 8} 60 L${a + 8} 61 L${a + 3} 84 Q${a + 1} 90 ${a - 3} 86Z`, c, 2.2);
    path(x, `M${a - 9} 58 L${a + 9} 59 L${a + 9} 65 L${a - 9} 64Z`, '#f4f1ff', 1.8);
    oval(x, a - 2, 90, 3.4, 3.4, '#ffd75a', 1.6);
  }
  for (const a of [88, 106]) {
    path(x, `M${a} 61 L${a + 9} 61 L${a + 9} 78 Q${a + 11} 82 ${a + 15} 83 Q${a + 18} 88 ${a + 12} 89 L${a + 5} 89 Q${a} 87 ${a} 80Z`, '#f4f1ff', 2);
    path(x, `M${a} 65 L${a + 9} 65 M${a} 70 L${a + 9} 70`, null, 2.4, '#4a7fe0');
  }
  path(x, 'M6 52 L20 22 L130 22 L144 52Z', '#fff1d6', 3.4);
  for (const a of [0, 2, 4]) {
    const [p, q] = [20 + (110 * a) / 6, 20 + (110 * (a + 1)) / 6],
      [r, s] = [6 + (138 * (a + 1)) / 6, 6 + (138 * a) / 6];
    path(x, `M${p} 22 L${q} 22 L${r} 52 L${s} 52Z`, '#e2607c', 0);
  }
  path(x, 'M6 52 L20 22 L130 22 L144 52', null, 3.4);
  for (let i = 0; i < 6; i++) path(x, `M${6 + 23 * i} 52 A11.5 9 0 0 0 ${29 + 23 * i} 52Z`, i % 2 ? '#fff1d6' : '#e2607c', 2.6);
  // the counter with mugs
  path(x, 'M8 104 L142 104 L142 112 L8 112Z', '#e2ab6a', 3);
  for (const [a, c] of [[30, '#fffaf0'], [60, '#ffd75a'], [90, '#fffaf0'], [118, '#9ad0ef']]) {
    path(x, `M${a + 9} 90 Q${a + 18} 91 ${a + 15} 97 Q${a + 13} 101 ${a + 9} 100`, null, 4.4);
    path(x, `M${a - 10} 86 L${a + 10} 86 L${a + 9} 104 L${a - 9} 104Z`, c, 2.4);
    nightcapFace(x, a, 96, 0.22);
  }
  // the box, with a poster on it
  path(x, 'M12 112 L138 112 L132 144 L18 144Z', '#b9713f', 3.4);
  path(x, 'M14 122 L136 122 M16 133 L134 133', null, 1.6, '#7c4630');
  path(x, 'M50 110 L100 108 L102 142 L52 143Z', '#fff6e2', 2.4);
  nightcapFace(x, 76, 126, 0.52);
  // wheels
  for (const a of [36, 114]) {
    oval(x, a, 146, 15, 15, '#e2ab6a', 3.4);
    oval(x, a, 146, 9.6, 9.6, '#33407c', 2);
    for (let i = 0; i < 4; i++) {
      const [c, s] = [11 * Math.cos((i * Math.PI) / 4 + 0.3), 11 * Math.sin((i * Math.PI) / 4 + 0.3)];
      path(x, `M${a - c} ${146 - s} L${a + c} ${146 + s}`, null, 2.6, '#e2ab6a');
    }
    oval(x, a, 146, 3.4, 3.4, '#ffd75a', 1.6);
  }
};

// a balloon, 80 x 100: its knot is at 40, 94
export const balloon = (x, colour) => {
  const [hi, mid, low] = colour;
  path(x, 'M40 86 L34 95 L46 95Z', mid, 2.4);
  const g = x.createRadialGradient(28, 26, 4, 40, 44, 48);
  g.addColorStop(0, hi);
  g.addColorStop(0.45, mid);
  g.addColorStop(1, low);
  path(x, 'M40 88 C18 78 4 60 4 40 C4 18 20 4 40 4 C60 4 76 18 76 40 C76 60 62 78 40 88Z', g, 2.8);
  nightcapFace(x, 39, 46, 0.72);
  path(x, 'M15 34 Q18 20 29 14', null, 4.5, 'rgba(255,255,255,.75)');
};

// ---- the silly hats, 180 x 190; the head is under the middle, its top at y = 150
export const SILLY = [
  // a mug, upside down
  (x) => {
    path(x, 'M128 84 Q164 84 158 116 Q154 134 130 132', null, 17);
    path(x, 'M128 84 Q164 84 158 116 Q154 134 130 132', null, 9, '#ffd75a');
    path(x, 'M46 158 L56 66 Q90 58 124 66 L134 158 Q90 172 46 158Z', '#ffd75a', 5);
    x.save();
    x.translate(90, 112);
    x.rotate(Math.PI);
    nightcapFace(x, 0, 0, 1.05);
    x.restore();
  },
  // a flower pot, with the flower
  (x) => {
    path(x, 'M92 84 Q82 58 96 38', null, 9);
    path(x, 'M92 84 Q82 58 96 38', null, 5, '#58b368');
    path(x, 'M88 66 Q66 62 60 46 Q82 44 88 66Z', '#58b368', 3.6);
    for (let i = 0; i < 7; i++) oval(x, 97 + 17 * Math.cos((i / 7) * TAU), 32 + 17 * Math.sin((i / 7) * TAU), 11, 11, '#fff6fb', 3.4);
    oval(x, 97, 32, 11, 11, '#ffc93f', 3.4);
    path(x, 'M42 84 L138 84 L134 104 L46 104Z', '#e08152', 5);
    path(x, 'M50 104 L130 104 L122 160 Q90 170 58 160Z', '#cf6b42', 5);
  },
  // a lampshade
  (x) => {
    path(x, 'M62 62 L118 62 L158 150 Q90 172 22 150Z', '#ffe39a', 5);
    for (const [a, b] of [[76, 56], [90, 90], [104, 124]]) path(x, `M${a} 64 L${b} 160`, null, 3, '#dba552');
    for (let i = 0; i < 9; i++) oval(x, 26 + 16 * i, 157 + 7 * Math.sin((i / 8) * Math.PI), 6.5, 6.5, '#e2607c', 3);
    path(x, 'M90 62 L90 44', null, 6);
    oval(x, 90, 40, 7, 7, '#e2607c', 3.4);
  },
  // a teapot
  (x) => {
    path(x, 'M132 126 Q152 124 156 98 L170 92', null, 21);
    path(x, 'M132 126 Q152 124 156 98 L168 93', null, 12, '#9ad0ef');
    path(x, 'M48 104 Q18 98 24 126 Q28 146 50 142', null, 15);
    path(x, 'M48 104 Q18 98 24 126 Q28 146 50 142', null, 7, '#9ad0ef');
    path(x, 'M42 124 Q44 82 90 82 Q136 82 138 124 Q138 158 90 162 Q42 158 42 124Z', '#9ad0ef', 5);
    path(x, 'M62 88 Q90 68 118 88 Q90 98 62 88Z', '#c9e8fa', 4);
    oval(x, 90, 70, 8.5, 8.5, '#ffd75a', 3.6);
    for (const [a, b] of [[66, 124], [90, 136], [114, 124], [90, 110]]) oval(x, a, b, 6, 6, '#fff');
  },
  // a sock over each ear, one on top
  (x) => {
    for (const s of [-1, 1]) {
      const a = 90 + 48 * s;
      path(x, `M${a - 15} 118 L${a + 15} 118 L${a + 15 + 6 * s} 158 Q${a + 26 * s + 8} 172 ${a + 22 * s} 180 Q${a + 6 * s} 188 ${a - 4 * s} 176 L${a - 15} 158Z`, '#f4f1ff', 4.4);
      path(x, `M${a - 14} 130 L${a + 15} 130 M${a - 14} 142 L${a + 17} 142`, null, 6, '#e2607c');
    }
    path(x, 'M74 160 L70 84 Q68 56 98 48 L122 40 Q138 42 134 58 Q130 66 112 74 L108 86 L110 160Z', '#f4f1ff', 5);
    path(x, 'M73 142 L109 142 M72 126 L108 126 M71 110 L108 110', null, 8, '#4a7fe0');
    path(x, 'M118 42 Q136 42 134 58 Q128 66 118 70Z', '#4a7fe0', 4);
  },
  // the hat of somebody's birthday
  (x) => {
    path(x, 'M90 30 L132 158 Q90 172 48 158Z', '#b48cf0', 5);
    for (const [a, b, c] of [[88, 76, '#ffd75a'], [74, 112, '#ff8fa8'], [106, 116, '#8fe0c0'], [88, 144, '#ffd75a'], [62, 148, '#8fe0c0'], [116, 148, '#ff8fa8']]) oval(x, a, b, 7, 7, c);
    for (let i = 0; i < 9; i++) oval(x, 90 + 13 * Math.cos((i / 9) * TAU), 28 + 13 * Math.sin((i / 9) * TAU), 7, 7, i % 2 ? '#ffd75a' : '#ff8fa8', 2.6);
    oval(x, 90, 28, 12, 12, '#ffd75a');
  },
  // a duck for the bath
  (x) => {
    path(x, 'M34 112 Q20 92 26 80 Q44 96 72 98 Q70 60 98 52 Q130 46 138 74 Q142 94 128 104 Q150 122 134 148 Q116 164 80 162 Q38 158 34 112Z', '#ffd23f', 5);
    path(x, 'M134 70 Q158 68 164 80 Q152 92 134 88Z', '#f2803a', 4);
    path(x, 'M66 122 Q88 110 110 126 Q98 146 74 142 Q64 136 66 122Z', '#ffbe2e', 4);
    oval(x, 114, 74, 6.5, 7.5);
    oval(x, 116, 71, 2.4, 2.4, '#fff');
  },
  // a cooking pot
  (x) => {
    path(x, 'M130 112 L176 100', null, 17);
    path(x, 'M130 112 L175 100', null, 9, '#5b6590');
    path(x, 'M46 92 Q90 78 134 92 L138 158 Q90 172 42 158Z', '#aeb9da', 5);
    path(x, 'M38 154 Q90 172 142 154 L142 164 Q90 182 38 164Z', '#d6ddf2', 4.4);
    path(x, 'M62 104 L60 144', null, 7, 'rgba(255,255,255,.75)');
  },
];
export const SILLYBOX = { w: 180, h: 190, brim: 150 };

// ---- on the lighthouse
// a fishing rod that leans against something, 60 x 130
export const rod = (x) => {
  path(x, 'M14 124 Q26 60 50 8', null, 9);
  path(x, 'M14 124 Q26 60 50 8', null, 4.6, '#f0bd72');
  path(x, 'M12.5 124 L17 102', null, 9);
  path(x, 'M12.5 124 L17 102', null, 5, '#a9603c');
  oval(x, 23, 94, 6.5, 6.5, '#d6ddf2', 3);
  path(x, 'M50 8 Q56 40 48 58 Q44 70 26 90', null, 1.8, '#fffdf4');
  path(x, 'M44 58 A6 6 0 0 0 56 58Z', '#fff6ea', 2);
  path(x, 'M44 58 A6 6 0 0 1 56 58Z', '#ef5a4a', 2);
};
// the small door of the lamp room stands open, 60 x 90
export const hatch = (x) => {
  path(x, 'M6 88 L6 30 Q6 8 23 8 Q40 8 40 30 L40 88Z', '#0b1233', 3.4, '#24345f');
  path(x, 'M40 88 L40 26 Q46 14 57 12 L57 90Z', '#8a4a3d', 3.4, '#24345f');
  oval(x, 53, 54, 2.6, 2.6, '#ffd766');
};
// the duck, 120 x 90: up = where its wings are, -1 .. 1
export const duck = (x, up = 0) => {
  const wing = (dx, col) => path(x, `M${50 + dx} 48 Q${44 + dx} ${48 - 44 * up} ${20 + dx} ${46 - 40 * up} Q${34 + dx} ${54 - 12 * up} ${34 + dx} 58Z`, col, 3.4);
  wing(12, '#8b7355');
  path(x, 'M8 44 Q22 50 34 44 Q60 34 76 44 Q84 22 98 24 Q110 26 108 38 Q106 48 94 52 Q86 70 54 70 Q24 68 8 44Z', '#b79a72', 3.6);
  path(x, 'M80 36 Q86 22 98 24 Q110 26 108 38 Q106 48 94 50 Q82 48 80 36Z', '#2f8d62', 3.4);
  path(x, 'M106 34 Q120 34 118 40 Q114 45 105 43Z', '#f4b83e', 3);
  path(x, 'M80 44 Q86 52 95 50', null, 4.4, '#fff');
  oval(x, 99, 34, 2.8, 3.2);
  wing(0, '#d3b88c');
};
