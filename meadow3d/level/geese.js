// Wild geese that cross the sky now and then, behind the crowns of the cloud banks and in front of the moon. One wingbeat is painted
// into a sheet of small pictures at the start; seven squares in one mesh show them, each goose at its own point of the beat.
import * as THREE from 'three';
import { premult } from './util.js';
import { tileFrag } from './paints.js';

const COLS = 6,
  ROWS = 4,
  N = COLS * ROWS,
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
export function geeseCanvas() {
  const o = document.createElement('canvas'),
    c = o.getContext('2d');
  o.width = CW * COLS;
  o.height = CH * ROWS;
  for (let i = 0; i < N; i++) {
    c.save();
    c.translate((i % COLS) * CW, Math.floor(i / COLS) * CH);
    c.beginPath();
    c.rect(3, 3, CW - 6, CH - 6); // no picture touches its neighbours
    c.clip();
    drawGoose(c, (i / N) * TAU);
    c.restore();
  }
  return o;
}

export class Geese {
  constructor(scene, order) {
    const n = 7,
      I = [];
    this.g = new THREE.BufferGeometry();
    this.g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 12), 3));
    this.g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 8), 2));
    for (let i = 0; i < n * 4; i += 4) I.push(i, i + 2, i + 1, i + 1, i + 2, i + 3);
    this.g.setIndex(I);
    const map = new THREE.CanvasTexture(geeseCanvas());
    map.premultiplyAlpha = true;
    this.m = new THREE.Mesh(
      this.g,
      premult(
        new THREE.ShaderMaterial({
          vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
          fragmentShader: tileFrag,
          uniforms: { map: { value: map } },
        }),
      ),
    );
    this.m.frustumCulled = false;
    this.m.renderOrder = order;
    this.m.visible = false;
    scene.add(this.m);
    // row: how far behind the leader, sd: which arm of the V, f: where in the beat
    this.flock = Array.from({ length: n }, (_, i) => ({
      row: Math.ceil(i / 2),
      sd: i ? (i % 2 ? 1 : -1) : 0,
      f: i * 2.4,
      size: 1 - 0.035 * i + (i % 3) * 0.03,
      pace: 1 + 0.05 * Math.sin(i * 5),
    }));
    this.p = -0.25;
    this.wait = 5;
  }
  update(t, dt, v) {
    if (this.wait > 0) this.wait -= dt;
    else if ((this.p += dt / 30) > 1.55) {
      this.p = -0.25;
      this.wait = 16;
    }
    this.m.visible = this.wait <= 0;
    if (!this.m.visible) return;
    const A = this.g.attributes.position,
      U = this.g.attributes.uv,
      s = v.h * 0.053, // how long a goose is
      x0 = v.x0 + this.p * v.w,
      y0 = v.y0 + v.h * (0.215 - 0.06 * this.p + 0.01 * Math.sin(t * 0.5));
    this.flock.forEach((o, i) => {
      // some beats, then a while on still wings; those behind take it up from the leader
      const rest = Math.sin(t * 0.55 - o.row * 0.5 - (o.sd > 0 ? 0.25 : 0)) > 0.45,
        step = dt * 5.4 * o.pace,
        left = (((GLIDE - o.f) % TAU) + TAU) % TAU;
      if (!rest) o.f += step;
      else o.f += Math.min(step, left < TAU - 0.4 ? left : 0);
      const k = ((Math.round((o.f / TAU) * N) % N) + N) % N,
        w = s * o.size,
        x = x0 - o.row * s * 1.12 - (o.sd > 0 ? s * 0.22 : 0) + Math.sin(t * 0.6 + i * 1.7) * s * 0.07,
        y =
          y0 + o.row * o.sd * s * 0.66 + o.row * s * 0.06 + Math.sin(t * 0.8 + i * 2.1) * s * 0.06 + (rest ? 0 : Math.sin(o.f) * w * 0.035),
        px = w / 162,
        l = x - CX * px,
        a = y - CY * px,
        u = (k % COLS) / COLS,
        q = 1 - Math.floor(k / COLS) / ROWS;
      for (let j = 0; j < 4; j++) {
        A.setXYZ(i * 4 + j, l + (j & 1) * CW * px, -(a + (j >> 1) * CH * px), 0);
        U.setXY(i * 4 + j, u + (j & 1) / COLS, q - (j >> 1) / ROWS);
      }
    });
    A.needsUpdate = U.needsUpdate = true;
  }
}
