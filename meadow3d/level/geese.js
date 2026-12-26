// Wild geese that cross the sky now and then, behind the crowns of the cloud banks and in front of the moon. One wingbeat is painted
// into a sheet of small pictures at the start; seven squares in one mesh show them, each goose at its own point of the beat.
import * as THREE from 'three';
import { premult } from './util.js';
import { tileFrag } from './paints.js';

const COLS = 6,
  ROWS = 4,
  N = COLS * ROWS,
  CW = 180, // one picture; the goose flies to the right, its breast at (CX, CY)
  CH = 220,
  CX = 92,
  CY = 116,
  TAU = Math.PI * 2,
  GLIDE = 0.35, // the point of the beat at which the wings are held out
  TILT = 0.36, // the back edge of a wing hangs lower than the front one, so it never shrinks to a line
  LINE = '#33211f';

// a wing at point f of the beat, as three stations from the shoulder to the tip: [x, y] of the front edge, and how deep the wing is there.
// It is worked out in space (z toward us) and then seen from a little above; side: 1 = the near wing, -1 = the far one
const wing = (f, side) => {
  const a = Math.sin(f) * 0.72 + 0.16, // the arm beats, the hand follows a little later
    b = a + Math.sin(f - 1.15) * 0.5 - 0.08,
    at = (x, y, z) => [CX + x + z * 0.16, CY - y + z * 0.42],
    y1 = Math.sin(a) * 36,
    z1 = 5 + Math.cos(a) * 36,
    y2 = y1 + Math.sin(b) * 54,
    z2 = z1 + Math.cos(b) * 54;
  return [
    { p: at(11, 5, side * 5), d: 33 },
    { p: at(15, 5 + y1, side * z1), d: 31 },
    { p: at(-13, 5 + y2, side * z2), d: 7 },
  ];
};
function drawWing(c, f, side) {
  const [s, w, t] = wing(f, side),
    mid = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k],
    // the back edge: small feathers along the arm, long ones that spread like fingers at the hand
    back = [];
  for (let i = 0; i <= 4; i++) {
    const m = mid(s.p, w.p, i / 4);
    const d = s.d + (w.d - s.d) * (i / 4);
    back.push([m[0] - d, m[1] + d * TILT]);
  }
  for (let i = 1; i <= 4; i++) {
    const k = i / 4,
      m = mid(w.p, t.p, 0.25 + 0.75 * k);
    const d = w.d * (1 - k) + 9 * k + 6 * Math.sin(k * Math.PI);
    back.push([m[0] - d, m[1] + d * TILT]);
  }
  c.beginPath();
  c.moveTo(...s.p);
  c.quadraticCurveTo(w.p[0] + 3, (s.p[1] + w.p[1]) / 2, ...w.p);
  c.quadraticCurveTo(w.p[0] - 4, w.p[1] + (t.p[1] - w.p[1]) * 0.45, ...t.p);
  let l = t.p;
  for (let i = back.length - 1; i >= 0; i--) {
    const q = back[i];
    c.quadraticCurveTo(q[0] - 5, (l[1] + q[1]) / 2, q[0], q[1]); // every feather ends round
    l = q;
  }
  c.closePath();
  const g = c.createLinearGradient(w.p[0] + 4, 0, w.p[0] - 42, 0);
  g.addColorStop(0, side > 0 ? '#c9a585' : '#8d6c58');
  g.addColorStop(0.45, side > 0 ? '#9a7359' : '#6f5145');
  g.addColorStop(1, side > 0 ? '#5c4038' : '#4a3230');
  c.fillStyle = g;
  c.lineWidth = 3.4;
  c.strokeStyle = LINE;
  c.stroke();
  c.fill();
  // the quills, and the row of short feathers over them
  c.save();
  c.clip();
  c.lineWidth = 1.5;
  c.strokeStyle = 'rgba(45,27,24,.55)';
  back.forEach((q, i) => {
    const m = i <= 4 ? mid(s.p, w.p, i / 4) : mid(w.p, t.p, (i - 4) / 4);
    c.beginPath();
    c.moveTo(q[0] - 2, q[1]);
    c.lineTo(q[0] + (m[0] - q[0]) * 0.55, q[1] + (m[1] - q[1]) * 0.55);
    c.stroke();
  });
  c.lineWidth = 3;
  c.strokeStyle = side > 0 ? 'rgba(250,232,208,.9)' : 'rgba(214,186,160,.55)'; // moonlight on the front edge
  c.beginPath();
  c.moveTo(s.p[0] - 3, s.p[1]);
  c.quadraticCurveTo(w.p[0], (s.p[1] + w.p[1]) / 2, w.p[0] - 3, w.p[1]);
  c.quadraticCurveTo(w.p[0] - 7, w.p[1] + (t.p[1] - w.p[1]) * 0.45, ...t.p);
  c.stroke();
  c.restore();
}
function drawGoose(c, f) {
  c.lineJoin = c.lineCap = 'round';
  drawWing(c, f, -1);
  const body = () => {
    c.beginPath();
    c.moveTo(CX - 50, CY - 3); // tail
    c.quadraticCurveTo(CX - 20, CY - 13, CX + 8, CY - 10);
    c.bezierCurveTo(CX + 26, CY - 9, CX + 36, CY - 12, CX + 52, CY - 15); // the long neck
    c.bezierCurveTo(CX + 57, CY - 21, CX + 68, CY - 19, CX + 68, CY - 12); // head
    c.bezierCurveTo(CX + 67, CY - 6, CX + 58, CY - 6, CX + 53, CY - 7);
    c.bezierCurveTo(CX + 40, CY - 3, CX + 32, CY + 2, CX + 25, CY + 9); // throat and breast
    c.bezierCurveTo(CX + 6, CY + 24, CX - 24, CY + 18, CX - 50, CY + 5);
    c.closePath();
  };
  // the bill
  c.beginPath();
  c.moveTo(CX + 66, CY - 16);
  c.quadraticCurveTo(CX + 75, CY - 12, CX + 79, CY - 8);
  c.quadraticCurveTo(CX + 73, CY - 6, CX + 65, CY - 8);
  c.closePath();
  c.fillStyle = '#f2a04e';
  c.strokeStyle = LINE;
  c.lineWidth = 3.4;
  c.stroke();
  c.fill();
  body();
  c.stroke();
  let g = c.createLinearGradient(0, CY - 14, 0, CY + 16);
  g.addColorStop(0, '#a98468');
  g.addColorStop(0.45, '#c8a687');
  g.addColorStop(1, '#f0dfc8');
  c.fillStyle = g;
  c.fill();
  c.save();
  c.clip();
  // dark neck and head with a light cheek, a dark tail
  g = c.createLinearGradient(CX + 24, 0, CX + 40, 0);
  g.addColorStop(0, 'rgba(88,60,48,0)');
  g.addColorStop(1, 'rgba(88,60,48,1)');
  c.fillStyle = g;
  c.fillRect(CX + 20, CY - 30, 60, 50);
  c.fillStyle = '#f4e7d3';
  c.beginPath();
  c.ellipse(CX + 57, CY - 8, 4.6, 5.6, 0.5, 0, TAU);
  c.fill();
  c.fillStyle = '#5c4038';
  c.beginPath();
  c.ellipse(CX - 52, CY, 13, 12, 0, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(244,224,198,.8)';
  c.lineWidth = 2.6;
  c.beginPath();
  c.moveTo(CX - 34, CY - 8);
  c.quadraticCurveTo(CX - 10, CY - 11, CX + 10, CY - 8);
  c.bezierCurveTo(CX + 28, CY - 7, CX + 38, CY - 10, CX + 53, CY - 14);
  c.stroke();
  c.restore();
  // a sleepy eye
  c.strokeStyle = '#f4e7d3';
  c.lineWidth = 1.8;
  c.beginPath();
  c.arc(CX + 62.5, CY - 14.5, 2.3, 0.1, Math.PI - 0.1);
  c.stroke();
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
    else if ((this.p += dt / 30) > 1.45) {
      this.p = -0.25;
      this.wait = 16;
    }
    this.m.visible = this.wait <= 0;
    if (!this.m.visible) return;
    const A = this.g.attributes.position,
      U = this.g.attributes.uv,
      s = v.h * 0.047, // how long a goose is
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
        x = x0 - o.row * s * 0.92 - (o.sd > 0 ? s * 0.22 : 0) + Math.sin(t * 0.6 + i * 1.7) * s * 0.07,
        y =
          y0 + o.row * o.sd * s * 0.56 + o.row * s * 0.06 + Math.sin(t * 0.8 + i * 2.1) * s * 0.06 + (rest ? 0 : Math.sin(o.f) * w * 0.035),
        px = w / 130,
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
