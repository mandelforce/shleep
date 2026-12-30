// Wild geese. A few stand round the pond, graze and doze, until the player comes by: then the necks go up and they fly off (PondGeese).
// And once in a while a flock crosses the sky, behind the crowns of the cloud banks, now and then in front of the moon (Geese).
// One wingbeat, and a standing goose from grazing to looking up, are painted into a sheet of small pictures at the start; the squares
// of one mesh show them, each goose at its own point of the beat.
import * as THREE from 'three';
import { clamp, lerp, smooth, premult } from './util.js';
import { POND } from './plan.js';
import { flutter, honk } from './sound.js';
import { tileFrag } from './paints.js';

const COLS = 6,
  ROWS = 4,
  N = COLS * ROWS,
  POSES = 12, // the standing goose: 0 grazing .. 11 the neck up
  ALL = ROWS + POSES / COLS, // rows of the sheet
  FX = 78, // where a standing goose has its feet
  FY = 216,
  CW = 200, // one picture; the goose flies to the right, the middle of its body at (CX, CY)
  CH = 230,
  CX = 92,
  CY = 122,
  TAU = Math.PI * 2,
  GLIDE = 0.35, // the point of the beat at which the wings are held out
  LINE = '#33211f';

const mid = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
// a wing at point f of the beat: shoulder, wrist and tip on the screen. Worked out in space (z toward us) and seen from a little
// above; side: 1 = the near wing, -1 = the far one
const wing = (f, side) => {
  const a = Math.sin(f) * 0.74 + 0.2, // the arm beats, the hand follows a little later
    b = a + Math.sin(f - 1.2) * 0.55 - 0.06,
    fold = Math.max(0, Math.cos(f)), // on the way up it draws the hand in
    hand = 52 - 12 * fold,
    at = (x, y, z) => [CX + x + z * 0.16, CY - y + z * 0.42],
    y1 = Math.sin(a) * 40,
    z1 = 5 + Math.cos(a) * 40;
  return [
    at(17, 5, side * 5),
    at(23 - 3 * fold, 6 + y1, side * z1),
    at(-12 - 10 * fold, 6 + y1 + Math.sin(b) * hand, side * (z1 + Math.cos(b) * hand)),
  ];
};
// one feather from a to b, round at its end
const feather = (a, b, w) => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]],
    l = Math.hypot(dx, dy) || 1,
    [ux, uy] = [dx / l, dy / l],
    [nx, ny] = [-uy * w, ux * w],
    p = new Path2D();
  p.moveTo(a[0] + nx * 0.8, a[1] + ny * 0.8);
  p.lineTo(b[0] + nx - ux * w, b[1] + ny - uy * w);
  p.quadraticCurveTo(b[0] + nx * 0.8, b[1] + ny * 0.8, b[0], b[1]);
  p.quadraticCurveTo(b[0] - nx * 0.8, b[1] - ny * 0.8, b[0] - nx - ux * w, b[1] - ny - uy * w);
  p.lineTo(a[0] - nx * 0.8, a[1] - ny * 0.8);
  p.closePath();
  return p;
};
function drawWing(c, f, side) {
  const [s, w, t] = wing(f, side),
    near = side > 0,
    back = (q, d) => [q[0] - d, q[1] + d * 0.34], // toward the tail; the back edge hangs a little, so a wing never shrinks to a line
    list = [];
  // the long feathers of the hand, spread like fingers, then those of the arm
  for (let i = 5; i >= 0; i--) {
    const k = i / 5,
      to = mid(back(w, 45), t, k ** 0.85),
      out = Math.sin(k * Math.PI) * 5;
    list.push([
      feather(mid(w, t, 0.42 * k), [to[0] - out, to[1] + out * 0.3], 6.4 - 1.4 * k),
      near ? ['#5a3f37', '#4c342f'][i % 2] : '#452e2b',
    ]);
  }
  const wide = Math.max(5.5, Math.hypot(w[0] - s[0], w[1] - s[1]) / 8.5);
  for (let i = 5; i >= 0; i--)
    list.push([
      feather(mid(s, w, (i + 0.4) / 6), back(mid(s, w, (i + 0.4) / 6), 45 - Math.abs(i - 3)), wide),
      near ? ['#8a6551', '#7d5a49'][i % 2] : '#5e443b',
    ]);
  // the soft short ones over them, along the front edge
  const cover = new Path2D(),
    end = mid(w, t, 0.5);
  cover.moveTo(...s);
  cover.quadraticCurveTo(w[0] + 2, (s[1] + w[1]) / 2, w[0] + 1, w[1]);
  cover.quadraticCurveTo(w[0] - 2, w[1] + (end[1] - w[1]) * 0.6, ...end);
  let l = end;
  for (const q of [
    back(mid(w, t, 0.24), 13),
    back(w, 21),
    back(mid(s, w, 0.75), 25),
    back(mid(s, w, 0.5), 27),
    back(mid(s, w, 0.25), 28),
    back(s, 28),
  ]) {
    const m = mid(l, q, 0.5);
    cover.quadraticCurveTo(...back(m, 7), ...q); // a scalloped edge
    l = q;
  }
  cover.closePath();
  c.strokeStyle = LINE;
  c.lineWidth = 4.4;
  for (const [q] of list) c.stroke(q);
  c.stroke(cover);
  for (const [q, colour] of list) {
    c.fillStyle = colour;
    c.fill(q);
    c.lineWidth = 1.3;
    c.strokeStyle = near ? 'rgba(236,208,178,.42)' : 'rgba(214,180,150,.2)';
    c.stroke(q);
  }
  const g = c.createLinearGradient(w[0] + 2, 0, w[0] - 30, 0);
  g.addColorStop(0, near ? '#dcbc9b' : '#94735e');
  g.addColorStop(1, near ? '#a67d62' : '#745548');
  c.fillStyle = g;
  c.fill(cover);
  c.lineWidth = 1.4;
  c.strokeStyle = 'rgba(51,33,31,.5)';
  c.stroke(cover);
  c.save();
  c.clip(cover);
  c.lineWidth = 3.4;
  c.strokeStyle = near ? 'rgba(255,241,220,.95)' : 'rgba(224,198,172,.5)'; // moonlight on the front edge
  c.beginPath();
  c.moveTo(...s);
  c.quadraticCurveTo(w[0] + 2, (s[1] + w[1]) / 2, w[0] + 1, w[1]);
  c.quadraticCurveTo(w[0] - 2, w[1] + (end[1] - w[1]) * 0.6, ...end);
  c.stroke();
  c.restore();
}
// a leg laid back under the tail, with the webbed foot hanging behind it
function drawFoot(c, x, y, dark) {
  const leg = new Path2D(),
    web = new Path2D();
  leg.moveTo(x, y);
  leg.lineTo(x - 21, y + 3);
  web.moveTo(x - 18, y + 1);
  web.quadraticCurveTo(x - 30, y - 3, x - 41, y - 1); // three toes with skin between them
  web.quadraticCurveTo(x - 36, y + 3, x - 40, y + 6);
  web.quadraticCurveTo(x - 34, y + 7, x - 34, y + 12);
  web.quadraticCurveTo(x - 25, y + 10, x - 18, y + 5);
  web.closePath();
  c.strokeStyle = LINE;
  c.lineWidth = 9;
  c.stroke(leg);
  c.lineWidth = 4.4;
  c.stroke(web);
  c.strokeStyle = c.fillStyle = dark ? '#c9713a' : '#f2994a';
  c.lineWidth = 5;
  c.stroke(leg);
  c.fill(web);
  c.strokeStyle = dark ? 'rgba(90,44,24,.5)' : 'rgba(150,76,34,.6)';
  c.lineWidth = 1.3;
  c.beginPath();
  c.moveTo(x - 20, y + 3);
  c.lineTo(x - 36, y + 4.5);
  c.stroke();
}
function drawGoose(c, f) {
  c.lineJoin = c.lineCap = 'round';
  const swing = Math.sin(f - 0.8) * 1.2; // the feet give a little with every beat
  drawWing(c, f, -1);
  drawFoot(c, CX - 27, CY + 10 + swing, true);
  // the tail: a short dark fan with a white edge
  const tail = new Path2D();
  tail.moveTo(CX - 34, CY - 9);
  tail.quadraticCurveTo(CX - 54, CY - 13, CX - 69, CY - 9);
  tail.quadraticCurveTo(CX - 73, CY - 5, CX - 68, CY - 2);
  tail.quadraticCurveTo(CX - 68, CY + 3, CX - 60, CY + 3);
  tail.quadraticCurveTo(CX - 46, CY + 8, CX - 34, CY + 8);
  tail.closePath();
  c.strokeStyle = LINE;
  c.lineWidth = 4.4;
  c.stroke(tail);
  c.fillStyle = '#fbf1e2';
  c.fill(tail);
  c.save();
  c.clip(tail);
  c.fillStyle = '#5a3f37';
  c.beginPath();
  c.ellipse(CX - 50, CY - 4, 14, 11, 0, 0, TAU);
  c.fill();
  c.restore();
  // the bill
  const bill = new Path2D();
  bill.moveTo(CX + 72, CY - 27);
  bill.quadraticCurveTo(CX + 82, CY - 24, CX + 90, CY - 17);
  bill.quadraticCurveTo(CX + 89, CY - 13, CX + 84, CY - 13);
  bill.quadraticCurveTo(CX + 77, CY - 12, CX + 71, CY - 14);
  bill.closePath();
  c.stroke(bill);
  c.fillStyle = '#f2994a';
  c.fill(bill);
  c.strokeStyle = 'rgba(150,76,34,.8)';
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(CX + 74, CY - 17);
  c.quadraticCurveTo(CX + 81, CY - 16, CX + 87, CY - 15.5);
  c.stroke();
  // body, neck and head in one line
  const body = new Path2D();
  body.moveTo(CX - 46, CY - 3);
  body.bezierCurveTo(CX - 30, CY - 16, CX - 6, CY - 19, CX + 16, CY - 15);
  body.bezierCurveTo(CX + 30, CY - 13, CX + 42, CY - 19, CX + 51, CY - 25); // the neck, held a little up
  body.bezierCurveTo(CX + 55, CY - 34, CX + 72, CY - 35, CX + 76, CY - 24); // the head
  body.bezierCurveTo(CX + 78, CY - 13, CX + 65, CY - 9, CX + 57, CY - 11);
  body.bezierCurveTo(CX + 47, CY - 5, CX + 42, CY + 1, CX + 35, CY + 9); // throat and breast
  body.bezierCurveTo(CX + 20, CY + 27, CX - 14, CY + 27, CX - 32, CY + 13);
  body.quadraticCurveTo(CX - 42, CY + 6, CX - 46, CY - 3);
  body.closePath();
  c.strokeStyle = LINE;
  c.lineWidth = 4.4;
  c.stroke(body);
  let g = c.createLinearGradient(0, CY - 18, 0, CY + 22);
  g.addColorStop(0, '#a37c62');
  g.addColorStop(0.42, '#c9a687');
  g.addColorStop(1, '#f1dfc6');
  c.fillStyle = g;
  c.fill(body);
  c.save();
  c.clip(body);
  g = c.createLinearGradient(CX + 26, 0, CX + 50, 0); // darker toward the head
  g.addColorStop(0, 'rgba(112,78,62,0)');
  g.addColorStop(1, 'rgba(112,78,62,1)');
  c.fillStyle = g;
  c.fillRect(CX + 26, CY - 40, 60, 60);
  c.fillStyle = '#fbf1e2'; // white under the tail, a light cheek
  c.beginPath();
  c.ellipse(CX - 41, CY + 9, 19, 12, 0.5, 0, TAU);
  c.fill();
  c.fillStyle = '#e8cfb2';
  c.beginPath();
  c.ellipse(CX + 65, CY - 14, 9, 5.5, -0.15, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(122,86,68,.5)'; // a few soft bars on the flank
  c.lineWidth = 2.2;
  for (const [x, y] of [
    [20, 9],
    [6, 14],
    [-9, 14],
  ]) {
    c.beginPath();
    c.arc(CX + x, CY + y - 6, 9, 0.5, 2.2);
    c.stroke();
  }
  c.strokeStyle = 'rgba(255,241,220,.8)'; // moonlight on its back
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(CX - 40, CY - 7);
  c.bezierCurveTo(CX - 28, CY - 15, CX - 6, CY - 18, CX + 16, CY - 14);
  c.bezierCurveTo(CX + 30, CY - 12, CX + 42, CY - 18, CX + 51, CY - 24);
  c.bezierCurveTo(CX + 55, CY - 33, CX + 68, CY - 34, CX + 73, CY - 27);
  c.stroke();
  c.restore();
  // a sleepy eye
  c.strokeStyle = '#241512';
  c.lineWidth = 2.4;
  c.beginPath();
  c.arc(CX + 66, CY - 24.5, 3.4, 0.15, Math.PI - 0.15);
  c.stroke();
  drawFoot(c, CX - 22, CY + 15 + swing, false);
  drawWing(c, f, 1);
}
// k: 0 = it grazes, REST = it dozes, 1 = the neck is up
const REST = 0.55;
function drawStanding(c, k) {
  c.lineJoin = c.lineCap = 'round';
  const three = (a, b, d) => (k < REST ? lerp(a, b, smooth(0, REST, k)) : lerp(b, d, smooth(REST, 1, k))),
    hx = FX + three(80, 47, 45), // the head
    hy = FY - three(18, 116, 146),
    turn = three(1.05, 0.12, 0),
    nx = FX + 30, // the foot of the neck
    ny = FY - 78,
    neck = new Path2D(),
    bend = [FX + three(66, 60, 50), FY - three(98, 80, 92)],
    bend2 = [FX + three(76, 30, 38), FY - three(60, 104, 122)];
  neck.moveTo(nx, ny);
  neck.bezierCurveTo(...bend, ...bend2, hx, hy);
  // legs and webbed feet
  for (const [x, far] of [
    [FX + 9, true],
    [FX - 7, false],
  ]) {
    const y = FY - (far ? 4 : 0),
      foot = new Path2D();
    foot.moveTo(x - 4, y - 4);
    foot.quadraticCurveTo(x + 6, y - 7, x + 20, y - 1);
    foot.quadraticCurveTo(x + 8, y + 3, x - 5, y + 1);
    foot.closePath();
    c.strokeStyle = LINE;
    c.lineWidth = 9;
    c.beginPath();
    c.moveTo(x, FY - 42);
    c.lineTo(x, y - 3);
    c.stroke();
    c.lineWidth = 4.4;
    c.stroke(foot);
    c.strokeStyle = c.fillStyle = far ? '#c9713a' : '#f2994a';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(x, FY - 42);
    c.lineTo(x, y - 3);
    c.stroke();
    c.fill(foot);
  }
  // the tail
  const tail = new Path2D();
  tail.moveTo(FX - 38, FY - 74);
  tail.quadraticCurveTo(FX - 58, FY - 80, FX - 71, FY - 78);
  tail.quadraticCurveTo(FX - 72, FY - 68, FX - 62, FY - 66);
  tail.quadraticCurveTo(FX - 50, FY - 56, FX - 36, FY - 54);
  tail.closePath();
  c.strokeStyle = LINE;
  c.lineWidth = 4.4;
  c.stroke(tail);
  c.fillStyle = '#fbf1e2';
  c.fill(tail);
  c.save();
  c.clip(tail);
  c.fillStyle = '#5a3f37';
  c.beginPath();
  c.ellipse(FX - 50, FY - 76, 16, 9, 0.15, 0, TAU);
  c.fill();
  c.restore();
  // body
  const body = new Path2D();
  body.moveTo(FX - 52, FY - 74);
  body.bezierCurveTo(FX - 36, FY - 98, FX + 14, FY - 104, FX + 38, FY - 86);
  body.bezierCurveTo(FX + 54, FY - 72, FX + 46, FY - 42, FX + 18, FY - 34);
  body.bezierCurveTo(FX - 8, FY - 28, FX - 38, FY - 40, FX - 52, FY - 74);
  body.closePath();
  c.strokeStyle = LINE;
  c.lineWidth = 4.4;
  c.stroke(body);
  c.lineWidth = 24.4;
  c.stroke(neck);
  // the bill and the head, in their own place
  const place = (f) => {
    c.save();
    c.translate(hx, hy);
    c.rotate(turn);
    f();
    c.restore();
  };
  const bill = new Path2D(),
    head = new Path2D();
  bill.moveTo(9, -5);
  bill.quadraticCurveTo(20, -3, 27, 4);
  bill.quadraticCurveTo(26, 8, 21, 8);
  bill.quadraticCurveTo(14, 9, 8, 7);
  bill.closePath();
  head.ellipse(1, -1, 14, 11.5, 0.1, 0, TAU);
  place(() => {
    c.strokeStyle = LINE;
    c.lineWidth = 4.4;
    c.stroke(bill);
    c.stroke(head);
    c.fillStyle = '#f2994a';
    c.fill(bill);
    c.strokeStyle = 'rgba(150,76,34,.8)';
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(12, 4);
    c.quadraticCurveTo(18, 5, 24, 5.5);
    c.stroke();
  });
  let g = c.createLinearGradient(0, FY - 100, 0, FY - 32);
  g.addColorStop(0, '#a37c62');
  g.addColorStop(0.45, '#c9a687');
  g.addColorStop(1, '#f1dfc6');
  c.fillStyle = g;
  c.fill(body);
  g = c.createLinearGradient(nx, ny, hx, hy); // darker toward the head
  g.addColorStop(0, 'rgba(112,78,62,0)');
  g.addColorStop(0.55, 'rgba(112,78,62,1)');
  c.lineWidth = 20;
  for (const colour of ['#b8937a', g]) {
    c.strokeStyle = colour;
    c.stroke(neck);
  }
  place(() => {
    c.fillStyle = '#704e3e';
    c.fill(head);
    c.fillStyle = '#e8cfb2';
    c.beginPath();
    c.ellipse(-2, 4, 8, 5, -0.15, 0, TAU);
    c.fill();
    c.strokeStyle = c.fillStyle = '#241512';
    c.lineWidth = 2.4;
    c.beginPath();
    if (k > 0.75) {
      c.arc(4, -4, 2.9, 0, TAU);
      c.fill();
      c.fillStyle = '#fff';
      c.beginPath();
      c.arc(5, -5.2, 1, 0, TAU);
      c.fill();
    } else {
      c.arc(4, -5, 3.4, 0.15, Math.PI - 0.15);
      c.stroke();
    }
  });
  c.save();
  c.clip(body);
  c.fillStyle = '#fbf1e2'; // white under the tail
  c.beginPath();
  c.ellipse(FX - 40, FY - 50, 22, 12, 0.6, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(122,86,68,.5)'; // soft bars on the breast
  c.lineWidth = 2.2;
  for (const [x, y] of [
    [30, 58],
    [19, 48],
    [35, 71],
  ]) {
    c.beginPath();
    c.arc(FX + x, FY - y - 6, 9, 0.3, 2);
    c.stroke();
  }
  c.strokeStyle = 'rgba(255,241,220,.8)'; // moonlight on its back
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(FX - 48, FY - 77);
  c.bezierCurveTo(FX - 34, FY - 96, FX + 2, FY - 100, FX + 22, FY - 93);
  c.stroke();
  c.restore();
  // the folded wing: long dark feathers behind, soft ones over them
  const wing = new Path2D(),
    cover = new Path2D();
  wing.moveTo(FX + 20, FY - 82);
  wing.bezierCurveTo(FX - 8, FY - 96, FX - 42, FY - 86, FX - 68, FY - 71);
  wing.bezierCurveTo(FX - 48, FY - 62, FX - 34, FY - 52, FX - 10, FY - 50);
  wing.bezierCurveTo(FX + 12, FY - 50, FX + 28, FY - 64, FX + 20, FY - 82);
  wing.closePath();
  cover.moveTo(FX + 20, FY - 82);
  cover.bezierCurveTo(FX + 4, FY - 92, FX - 14, FY - 91, FX - 28, FY - 86);
  cover.quadraticCurveTo(FX - 34, FY - 76, FX - 24, FY - 72);
  cover.quadraticCurveTo(FX - 26, FY - 63, FX - 14, FY - 61);
  cover.quadraticCurveTo(FX - 10, FY - 53, FX + 2, FY - 55);
  cover.bezierCurveTo(FX + 18, FY - 58, FX + 27, FY - 68, FX + 20, FY - 82);
  cover.closePath();
  c.strokeStyle = LINE;
  c.lineWidth = 2.6;
  c.stroke(wing);
  c.fillStyle = '#5a3f37';
  c.fill(wing);
  c.strokeStyle = 'rgba(236,208,178,.42)';
  c.lineWidth = 1.3;
  for (const d of [0, 7, 14]) {
    c.beginPath();
    c.moveTo(FX - 16, FY - 80 + d * 1.4);
    c.quadraticCurveTo(FX - 38, FY - 80 + d * 1.2, FX - 60 + d * 1.2, FY - 72 + d * 0.7);
    c.stroke();
  }
  g = c.createLinearGradient(0, FY - 92, 0, FY - 54);
  g.addColorStop(0, '#dcbc9b');
  g.addColorStop(1, '#a67d62');
  c.fillStyle = g;
  c.fill(cover);
  c.lineWidth = 1.4;
  c.strokeStyle = 'rgba(51,33,31,.5)';
  c.stroke(cover);
}
export function geeseCanvas() {
  const o = document.createElement('canvas'),
    c = o.getContext('2d');
  o.width = CW * COLS;
  o.height = CH * ALL;
  for (let i = 0; i < N + POSES; i++) {
    c.save();
    c.translate((i % COLS) * CW, Math.floor(i / COLS) * CH);
    c.beginPath();
    c.rect(3, 3, CW - 6, CH - 6); // no picture touches its neighbours
    c.clip();
    if (i < N) drawGoose(c, (i / N) * TAU);
    else drawStanding(c, (i - N) / (POSES - 1));
    c.restore();
  }
  return o;
}

// n squares in one mesh, each with one picture of the sheet
let sheet = null;
class Pictures {
  constructor(scene, order, n) {
    const I = [];
    this.g = new THREE.BufferGeometry();
    this.g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 12), 3));
    this.g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 8), 2));
    for (let i = 0; i < n * 4; i += 4) I.push(i, i + 2, i + 1, i + 1, i + 2, i + 3);
    this.g.setIndex(I);
    if (!sheet) {
      sheet = new THREE.CanvasTexture(geeseCanvas());
      sheet.premultiplyAlpha = true;
    }
    this.m = new THREE.Mesh(
      this.g,
      premult(
        new THREE.ShaderMaterial({
          vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
          fragmentShader: tileFrag,
          uniforms: { map: { value: sheet } },
          side: THREE.DoubleSide, // some look to the left
        }),
      ),
    );
    this.m.frustumCulled = false;
    this.m.renderOrder = order;
    this.m.visible = false;
    scene.add(this.m);
  }
  // square i shows picture k: the point (ox, oy) of it lies at x, y; px = size of its pixels (0: nothing), dir -1 = it looks to the left,
  // up = how far the bill points upward
  put(i, k, x, y, px, ox = CX, oy = CY, dir = 1, up = 0) {
    const A = this.g.attributes.position,
      U = this.g.attributes.uv,
      u = (k % COLS) / COLS,
      q = 1 - Math.floor(k / COLS) / ALL,
      c = Math.cos(up),
      s = Math.sin(up);
    for (let j = 0; j < 4; j++) {
      const l = ((j & 1) * CW - ox) * px,
        a = ((j >> 1) * CH - oy) * px;
      A.setXYZ(i * 4 + j, x + (l * c + a * s) * dir, -(y + a * c - l * s), 0);
      U.setXY(i * 4 + j, u + (j & 1) / COLS, q - (j >> 1) / ALL);
    }
    A.needsUpdate = U.needsUpdate = true;
  }
}
const beat = (f) => ((Math.round((f / TAU) * N) % N) + N) % N;

const SELDOM = [170, 240, 200]; // seconds between two flights across the sky
export class Geese {
  constructor(scene, order) {
    const n = 7;
    this.pics = new Pictures(scene, order, n);
    this.m = this.pics.m;
    // row: how far behind the leader, sd: which arm of the V, f: where in the beat
    this.flock = Array.from({ length: n }, (_, i) => ({
      row: Math.ceil(i / 2),
      sd: i ? (i % 2 ? 1 : -1) : 0,
      f: i * 2.4,
      size: 1 - 0.035 * i + (i % 3) * 0.03,
      pace: 1 + 0.05 * Math.sin(i * 5),
    }));
    this.p = -0.25;
    this.wait = 90;
    this.times = 0;
  }
  update(t, dt, v) {
    if (this.wait > 0) this.wait -= dt;
    else if ((this.p += dt / 30) > 1.55) {
      this.p = -0.25;
      this.wait = SELDOM[this.times++ % SELDOM.length];
    }
    this.m.visible = this.wait <= 0;
    if (!this.m.visible) return;
    const s = v.h * 0.053, // how long a goose is
      x0 = v.x0 + this.p * v.w,
      y0 = v.y0 + v.h * (0.215 - 0.06 * this.p + 0.01 * Math.sin(t * 0.5));
    this.flock.forEach((o, i) => {
      // some beats, then a while on still wings; those behind take it up from the leader
      const rest = Math.sin(t * 0.55 - o.row * 0.5 - (o.sd > 0 ? 0.25 : 0)) > 0.45,
        step = dt * 5.4 * o.pace,
        left = (((GLIDE - o.f) % TAU) + TAU) % TAU;
      if (!rest) o.f += step;
      else o.f += Math.min(step, left < TAU - 0.4 ? left : 0);
      const w = s * o.size,
        x = x0 - o.row * s * 1.12 - (o.sd > 0 ? s * 0.22 : 0) + Math.sin(t * 0.6 + i * 1.7) * s * 0.07,
        y =
          y0 + o.row * o.sd * s * 0.66 + o.row * s * 0.06 + Math.sin(t * 0.8 + i * 2.1) * s * 0.06 + (rest ? 0 : Math.sin(o.f) * w * 0.035);
      this.pics.put(i, beat(o.f), x, y, w / 162);
    });
  }
}

// where they stand: [from the middle of the pond, height on the ground, size, which way it looks]
const SPOTS = [
    [-452, 806, 0.5, 1],
    [-372, 822, 0.54, -1],
    [-262, 786, 0.5, 1],
    [-130, 777, 0.48, -1],
    [-14, 780, 0.5, 1],
    [126, 780, 0.49, -1],
    [214, 790, 0.52, -1],
  ],
  NEAR = 230, // so close may the middle of the view come
  FAR = 1500, // whoever looks from so far away does not disturb them
  BACK = 25; // seconds out of sight until they are there again
export class PondGeese {
  // shadow(x, y, rx, ry, a) lays one on the ground (scenery.js)
  constructor(scene, order, shadow) {
    this.pics = new Pictures(scene, order, SPOTS.length);
    this.flock = SPOTS.map(([dx, y, px, dir], i) => ({
      i,
      x: POND.x + dx,
      y,
      px,
      dir,
      k: REST,
      sh: shadow(POND.x + dx, y, 62 * px, 9 * px, 0.5),
    }));
    this.land();
  }
  // they are back
  land() {
    this.alarm = -1; // seconds since they have noticed the player
    this.hidden = 0;
    for (const o of this.flock) {
      o.up = -1; // seconds in the air
      o.at = [o.x, o.y];
      o.f = Math.PI / 2;
      o.look = o.dir;
      o.sh.jump = false;
    }
  }
  // off they go, away from x; those nearest first
  flee(x) {
    if (this.alarm >= 0) return;
    this.alarm = 0;
    this.away = x > POND.x + (x > this.last ? -120 : 120) ? -1 : 1;
    [...this.flock].sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x)).forEach((o, n) => {
      o.start = 0.75 + n * 0.17 + (n % 3) * 0.06;
      o.calls = n === 0 || n === 4; // two of them say something
    });
  }
  hit(x, y) {
    return this.flock.some((o) => o.up < 0 && Math.abs(x - o.x) < 75 * o.px && y < o.y + 8 && y > o.y - 165 * o.px);
  }
  // cx = the middle of the view, v = the view
  update(t, dt, cx, v) {
    const seen = v.x0 + v.w > POND.x - 540 && v.x0 < POND.x + 330;
    if (seen && dt && v.h < FAR && Math.abs(cx - POND.x) < Math.max(NEAR, v.w * 0.24)) this.flee(cx);
    this.last = cx;
    if (this.alarm >= 0) {
      this.alarm += dt;
      this.hidden = seen ? 0 : this.hidden + dt;
      if (this.hidden > BACK) this.land();
    }
    this.pics.m.visible = seen || (this.alarm >= 0 && this.alarm < 9);
    if (!this.pics.m.visible) return;
    for (const o of this.flock) {
      if (this.alarm >= 0 && o.up < 0 && this.alarm > o.start) {
        o.up = 0;
        o.look = this.away;
        o.sh.jump = true; // no shadow any more
        o.sh.m.visible = false;
        flutter([o.x, o.y]);
        if (o.calls) honk([o.x, o.y], o.i + 1);
      }
      if (o.up < 0) {
        // each does something else for a while; when somebody comes, all look up, and duck a little before they jump
        const now = Math.sin(Math.floor(t / 5.3 + o.i * 0.37) * 12.9 + o.i * 78.2),
          to = this.alarm >= 0 ? (this.alarm > o.start - 0.18 ? 0.7 : 1) : now < -0.15 ? 0 : now < 0.65 ? REST : 1;
        o.k += clamp(to - o.k, -dt * 1.1, dt * (this.alarm >= 0 ? 2.6 : 1.1));
        this.pics.put(o.i, N + Math.round(o.k * (POSES - 1)), o.x, o.y, o.px, FX, FY, o.look);
        continue;
      }
      o.up += dt;
      const u = o.up,
        go = smooth(0, 2.4, u);
      o.f += dt * lerp(11, 6.4 + 0.5 * Math.sin(o.i * 5), smooth(0.3, 3, u));
      o.at[0] += this.away * dt * (50 + (430 + 22 * Math.sin(o.i * 3)) * go);
      o.at[1] -= dt * (95 + (135 + 26 * Math.sin(o.i * 2.3)) * smooth(0, 1.4, u));
      if (u > 9) this.pics.put(o.i, 0, 0, 0, 0);
      else {
        // the body begins where that of the standing goose was
        const y = o.at[1] - 66 * o.px + Math.sin(o.f) * 4 * o.px;
        this.pics.put(o.i, beat(o.f), o.at[0], y, o.px * (1 - 0.12 * go), CX, CY, this.away, lerp(0.42, 0.2, go));
      }
    }
  }
}
