// Small things that move: the front rows of grass, birds crossing the sky, smoke from the village chimneys, a boat in the bay.
import * as THREE from 'three';
import { NOISE_GLSL, plainVert } from './shaders.js';
import { curve, yAt, rnd, mix, hex } from './wilds.js';
import { night, dusk, warm } from './night.js';
import { FOLD, PAR, POND, PATHS, fenceX } from './plan.js';
import { smooth, premult } from './util.js';

// Long grass and a few flowers along the near fold of the meadow, bending as gusts run through. One mesh, one draw.
const grassVert = /* glsl */ `
attribute vec4 aB; attribute vec4 aC; uniform float uTime, uWind; varying vec4 vC;                       // aB: foot x, height above foot, stiffness, phase
void main(){ float gust = sin(aB.x * .006 - uTime * 1.1) * .6 + sin(aB.x * .017 - uTime * 1.9 + aB.w) * .4, h = aB.y; float k = h * h * aB.z * (.35 + .65 * gust + .12 * sin(uTime * 4. + aB.w * 5.)) * uWind;
  vC = vec4(aC.rgb * (1. + .10 * gust * smoothstep(4., 40., h)), aC.a); gl_Position = projectionMatrix * viewMatrix * vec4(position.x + k, position.y - abs(k) * .22, 0., 1.); }`;
export class Meadowgrass {
  constructor(scene, S) {
    const R = rnd(777),
      F = curve(FOLD, 10),
      T = curve(
        PATHS[0].map((p) => [p[0], p[1]]),
        8,
      ),
      P = [],
      B = [],
      C = [],
      I = [],
      F2 = [],
      L = [];
    for (let i = 0; i < 5200; i++) {
      const x = -3420 + R() * 6480,
        y = yAt(F, x) + 6 + R() * R() * 74,
        a = R(),
        b = R();
      if (
        a > 0.28 + 0.72 * smooth(-0.2, 0.7, Math.sin(x * 0.0061 + 2) + Math.sin(x * 0.0173)) ||
        Math.hypot((x - POND.x) / (POND.rx + 30), (y - POND.y) / (POND.ry + 34)) < 1 ||
        y < yAt(T, x) + 34 ||
        (x > fenceX(y) - 14 && x < -1540)
      )
        continue;
      L.push([y, x, b]);
    }
    L.sort((p, q) => p[0] - q[0]);
    const tri = (x, y, h, lean, w, c0, c1, ph, st) => {
      const n = P.length / 3;
      for (const [u, v, c] of [
        [-w, 0, c0],
        [w, 0, c0],
        [-w * 0.72 + lean * 0.3, 0.55, c1],
        [w * 0.72 + lean * 0.3, 0.55, c1],
        [lean, 1, c1],
      ]) {
        P.push(x + u, -(y - h * v), 0);
        B.push(x, h * v, st, ph);
        C.push(...c, v === 0 ? 0 : 1);
      }
      I.push(n, n + 1, n + 2, n + 1, n + 3, n + 2, n + 2, n + 3, n + 4);
    };
    const col = (h) => night(...hex(h)).map((v) => v / 255),
      low = ['#1f7a45', '#23854a', '#186a48'].map(col),
      top = ['#74c63c', '#9ad940', '#4cab42', '#c2ea55'].map(col);
    for (const [y, x, b] of L) {
      const q = smooth(820, 960, y),
        h = (15 + b * 21) * (0.8 + q * 0.7),
        ph = R() * 6;
      tri(x, y, h, (R() - 0.42) * h * 0.6, 1.3 + q * 1.1 + R() * 0.8, low[Math.floor(R() * 3)], top[Math.floor(R() * 4)], ph, 0.0065);
      if (R() < 0.035) {
        const H = h * 1.35 + 8,
          X = x + 5,
          n0 = P.length / 3,
          k = R(),
          pc = col(k < 0.4 ? '#fbf6e6' : k < 0.7 ? '#f6a9cb' : '#9db8ff'),
          r = 4.6 + q * 3;
        tri(X, y, H, 0, 1.1, low[0], top[2], ph, 0.004);
        // round petals; the heads are drawn after all the blades, so no grass cuts through them
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * 6.283 + b,
            n = P.length / 3,
            dx = Math.cos(a),
            dy = Math.sin(a),
            s = 0.86 + 0.14 * Math.sin(a - 0.6);
          for (let k = 0; k < 8; k++) {
            const e = (k / 8) * 6.283,
              u = r * (0.66 + 0.5 * Math.cos(e)),
              v = r * 0.34 * Math.sin(e);
            P.push(X + dx * u - dy * v, -(y - H) + (dy * u + dx * v) * 0.8, 0);
            B.push(X, H, 0.004, ph);
            C.push(pc[0] * s, pc[1] * s, pc[2] * s, 1);
          }
          for (let k = 1; k < 7; k++) F2.push(n, n + k, n + k + 1);
        }
        const n = P.length / 3;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * 6.283;
          P.push(X + Math.cos(a) * r * 0.34, -(y - H) + Math.sin(a) * r * 0.28, 0);
          B.push(X, H, 0.004, ph);
          C.push(0.55, 0.68, 0.86, 1);
        }
        for (let i = 1; i < 7; i++) F2.push(n, n + i, n + i + 1);
      }
    }
    I.push(...F2);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
    g.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(B), 4));
    g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(C), 4));
    g.setIndex(I);
    this.m = new THREE.Mesh(
      g,
      premult(
        new THREE.ShaderMaterial({
          vertexShader: grassVert,
          fragmentShader: 'varying vec4 vC; void main(){ gl_FragColor = vec4(vC.rgb * vC.a, vC.a); }',
          uniforms: { uTime: S.uTime, uWind: S.uWind },
          side: THREE.DoubleSide,
        }),
      ),
    );
    this.m.frustumCulled = false;
    this.m.renderOrder = 60;
    scene.add(this.m);
  }
}

// a loose line of geese that crosses the sky now and then, behind the cloud banks' crowns and in front of the moon
export class Birds {
  constructor(scene, S, order) {
    this.n = 7;
    this.g = new THREE.BufferGeometry();
    this.g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.n * 8 * 3), 3));
    const I = [];
    for (let i = 0; i < this.n; i++) {
      const b = i * 8;
      I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b, b + 4, b + 5, b + 4, b + 6, b + 5, b, b + 5, b + 7, b, b + 2, b + 7);
    }
    this.g.setIndex(I);
    this.m = new THREE.Mesh(
      this.g,
      premult(
        new THREE.ShaderMaterial({
          vertexShader: 'void main(){ gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
          fragmentShader: 'uniform float uA; void main(){ gl_FragColor = vec4(vec3(.05, .11, .27) * uA, uA); }',
          uniforms: { uA: { value: 0.92 } },
          side: THREE.DoubleSide,
        }),
      ),
    );
    this.m.frustumCulled = false;
    this.m.renderOrder = order;
    this.m.visible = false;
    scene.add(this.m);
    this.p = -0.25;
    this.wait = 5;
  }
  update(t, dt, v) {
    if (this.wait > 0) {
      this.wait -= dt;
      this.m.visible = false;
      return;
    }
    this.p += dt / 24;
    if (this.p > 1.3) {
      this.p = -0.25;
      this.wait = 16;
      this.m.visible = false;
      return;
    }
    this.m.visible = true;
    const A = this.g.attributes.position,
      s = v.h * 0.0105,
      x0 = v.x0 + this.p * v.w,
      y0 = v.y0 + v.h * (0.2 - 0.07 * this.p + 0.012 * Math.sin(t * 0.7));
    let k = 0;
    const put = (x, y) => A.setXYZ(k++, x, -y, 0);
    for (let i = 0; i < this.n; i++) {
      const r = Math.ceil(i / 2),
        sd = i % 2 ? 1 : -1,
        x = x0 - r * s * 3.3 - (sd > 0 ? s : 0) + Math.sin(t * 0.8 + i) * s * 0.3,
        y = y0 + r * sd * s * 1.35 + (sd > 0 ? 0 : s * 0.3) + Math.sin(t * 1.1 + i * 2) * s * 0.25,
        f = Math.sin(t * 5.2 + i * 0.7),
        u = f * s * 1.25,
        w = f * s * 0.7;
      put(x + s * 0.5, y);
      put(x - s * 0.1, y - u * 0.7 - s * 0.1);
      put(x - s * 0.55, y + s * 0.05);
      put(x - s * 0.95, y - u * 1.5 + w * 0.3);
      put(x + s * 0.12, y - u * 0.45 + s * 0.14);
      put(x - s * 0.4, y + s * 0.16);
      put(x - s * 0.5, y - u * 1.1 + s * 0.4);
      put(x + s * 1.25, y - s * 0.08);
    }
    A.needsUpdate = true;
  }
}

// ---- lines that end in the wool's curl: P = the way there, then a spiral that winds in on itself
const spiral = (P, cx, cy, r, a0, turns, dir, n = 40) => {
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      a = a0 + dir * t * turns * 6.283,
      k = r * (1 - 0.82 * t);
    P.push([cx + Math.cos(a) * k, cy + Math.sin(a) * k]);
  }
  return P;
};
// a ribbon along P with half width w(t): fills pos (x, y up), t (along) and side (-1..1)
function ribbon(P, w, V, T, I) {
  const n = P.length,
    o = V.length / 3;
  P.forEach(([x, y], i) => {
    const a = P[Math.max(0, i - 1)],
      b = P[Math.min(n - 1, i + 1)],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      k = w(i / (n - 1)),
      u = (-(b[1] - a[1]) / l) * k,
      v = ((b[0] - a[0]) / l) * k;
    V.push(x + u, -(y + v), 0, x - u, -(y - v), 0);
    T.push(i / (n - 1), 1, i / (n - 1), -1);
    if (i) {
      const q = o + i * 2;
      I.push(q - 2, q - 1, q, q - 1, q + 1, q);
    }
  });
}
const geo = (V, T, size, I) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V), 3));
  g.setAttribute('aT', new THREE.BufferAttribute(new Float32Array(T), size));
  g.setIndex(I);
  return g;
};
// smoke: a thin trail that rises from the chimney and ends in one curl
const smokeVert = /* glsl */ `attribute vec2 aT; uniform float uTime, uWind, uSeed; varying vec2 vT; void main(){ vT = aT; vec3 p = position; float t = aT.x; p.x += (sin(t * 5. - uTime * .8 + uSeed) * 5. + sin(uTime * .37 + uSeed) * 5. * t) * smoothstep(0., .5, t) * (.5 + .5 * uWind); p.y += sin(uTime * .5 + uSeed) * 3. * t; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`;
const smokeFrag = /* glsl */ `uniform float uTime, uSeed; varying vec2 vT;
${NOISE_GLSL}
void main(){ float t = vT.x, n = vnoise(vec2(t * 7. - uTime * .5, uSeed)), a = smoothstep(1., .35, abs(vT.y)) * smoothstep(0., .06, t) * smoothstep(1., .85, t) * (.5 + .4 * n); gl_FragColor = vec4(vec3(.80, .89, 1.) * a, a); }`;
export class Smoke {
  constructor(scene, S, x, y, w, h, seed, order) {
    this.x = x;
    const r = w * 0.3,
      P = curve(
        [
          [0, 0],
          [-w * 0.05, -h * 0.2],
          [w * 0.1, -h * 0.42],
          [w * 0.02, -h * 0.62],
          [w * 0.16, -h * 0.8],
        ],
        8,
      ),
      V = [],
      T = [],
      I = [];
    P.pop();
    spiral(P, w * 0.16 + r, -h * 0.82, r, Math.PI, 1.7, 1);
    ribbon(P, (t) => w * (0.022 + 0.085 * Math.sin(Math.PI * Math.min(1, t * 0.75))), V, T, I);
    this.m = new THREE.Mesh(
      geo(V, T, 2, I),
      premult(
        new THREE.ShaderMaterial({
          vertexShader: smokeVert,
          fragmentShader: smokeFrag,
          side: THREE.DoubleSide,
          uniforms: { uTime: S.uTime, uWind: S.uWind, uSeed: { value: seed * 7.3 } },
        }),
      ),
    );
    this.m.position.y = -y;
    this.m.frustumCulled = false;
    this.m.renderOrder = order;
    scene.add(this.m);
  }
  update(cx, v) {
    const x = this.x + cx * (1 - PAR.mid);
    this.m.position.x = x;
    this.m.visible = x > v.x0 - 200 && x < v.x0 + v.w + 200;
  }
}
// a few waves near the front of the sea that rise, roll over into a curl and sink again: [x, y, phase]
const WAVES = [
  [-7290, 760, 0.1],
  [-6880, 850, 0.62],
  [-5700, 872, 0.35],
  [-5390, 730, 0.85],
  [-5010, 850, 0.08],
];
const waveVert = /* glsl */ `attribute vec4 aT; uniform float uTime; varying vec4 vC; void main(){ float ph = fract(uTime / 13. + aT.z), g = pow(sin(3.1416 * ph), .7); vec3 p = position; float rel = p.y - aT.y; p.y = aT.y + rel * g; p.x += (ph - .5) * 90.; float a = smoothstep(0., .4, g);
  vC = (aT.x > 1.5 ? vec4(.66, .84, .97, .8) : vec4(mix(vec3(.04, .17, .40), vec3(.20, .50, .76), aT.x), smoothstep(-.02, .3, aT.x) * .96));  vC.a *= a * (aT.x > 1.5 ? aT.w : 1.); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
export class Waves {
  constructor(scene, S) {
    const V = [],
      T = [],
      I = [];
    for (const [X, Y, ph] of WAVES) {
      const s = 34 + (Y - 640) * 0.17,
        hump = (x) => {
          const t = smooth(-3.4, 0.42, x);
          return -0.92 * Math.pow(t, 1.35);
        },
        face = (x) => -0.92 * Math.pow(1 - smooth(0.42, 1.25, x), 1.7) * 0.98,
        top = (x) => (x < 0.42 ? hump(x) : face(x)),
        o = V.length / 3,
        n = 46;
      for (let i = 0; i <= n; i++) {
        const x = -3.4 + (i / n) * 4.65,
          y = top(x);
        V.push(X + x * s, -(Y + y * s), 0, X + x * s, -(Y + 5), 0);
        T.push(Math.min(1, -y * 1.15), -Y, ph, 1, 0, -Y, ph, 1);
        if (i) {
          const q = o + i * 2;
          I.push(q - 2, q - 1, q, q - 1, q + 1, q);
        }
      }
      const line = (P, w, al) => {
        const v = [],
          t = [],
          ix = [],
          b = V.length / 3;
        ribbon(
          P.map(([x, y]) => [X + x * s, Y + y * s]),
          (u) => w(u) * s,
          v,
          t,
          ix,
        );
        V.push(...v);
        for (let i = 0; i < t.length; i += 2) T.push(2, -Y, ph, al * (0.2 + 0.8 * Math.min(1, t[i] * 3)));
        I.push(...ix.map((k) => k + b));
      };
      const P = [];
      for (let i = 0; i < 26; i++) {
        const x = -3 + (i / 26) * 3.42;
        P.push([x, hump(x)]);
      }
      line(spiral(P, 0.44, -0.62, 0.3, -Math.PI / 2, 1.3, 1, 46), (u) => 0.01 + 0.034 * Math.sin(Math.PI * Math.min(1, u * 0.95)), 1);
      for (const [d, a0] of [
        [0.16, -1.9],
        [0.32, -1.5],
        [0.5, -1.0],
      ]) {
        const Q = [];
        for (let i = 0; i < 16; i++) {
          const x = a0 + (i / 15) * (1.7 - d);
          Q.push([x, hump(x) + d * (0.5 + (0.5 * i) / 15)]);
        }
        line(Q, (u) => 0.016 * Math.sin(Math.PI * u), 0.5);
      }
    }
    this.m = new THREE.Mesh(
      geo(V, T, 4, I),
      premult(
        new THREE.ShaderMaterial({
          vertexShader: waveVert,
          fragmentShader: 'varying vec4 vC; void main(){ gl_FragColor = vec4(vC.rgb * vC.a, vC.a); }',
          uniforms: { uTime: S.uTime },
          side: THREE.DoubleSide,
        }),
      ),
    );
    this.m.frustumCulled = false;
    this.m.renderOrder = 41.6;
    scene.add(this.m);
  }
}

// a small gaff cutter under full sail, bow to the right, a lantern at the stern (BOAT.w x BOAT.h units, afloat at BOAT.line)
export const BOAT = { w: 136, h: 132, line: 114, lamp: [27, 88] };
export function boatCanvas(k) {
  const el = document.createElement('canvas');
  el.width = BOAT.w * k;
  el.height = BOAT.h * k;
  const c = dusk(el.getContext('2d'));
  c.scale(k, k);
  c.lineCap = c.lineJoin = 'round';
  const lin = (x0, y0, x1, y1, S) => {
      const g = c.createLinearGradient(x0, y0, x1, y1);
      for (const [t, a] of S) g.addColorStop(t, a);
      return g;
    },
    line = (P, col, w) => {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      P.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.stroke();
    };
  // a sail: its outline, light at the side that bellies toward the moon, seams and a soft fold along the edge
  const sail = (path, g, seams) => {
    c.fillStyle = g;
    path();
    c.fill();
    c.save();
    path();
    c.clip();
    for (const [x0, y0, x1, y1, b] of seams) {
      c.strokeStyle = 'rgba(92,116,178,.38)';
      c.lineWidth = 0.7;
      c.beginPath();
      c.moveTo(x0, y0);
      c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + b, x1, y1);
      c.stroke();
    }
    c.restore();
  };
  // rigging behind the sails
  line(
    [
      [70, 12],
      [28, 98],
    ],
    'rgba(180,196,226,.6)',
    0.5,
  );
  line(
    [
      [70, 12],
      [124, 95],
    ],
    'rgba(180,196,226,.8)',
    0.6,
  );
  // jib and staysail before the mast
  sail(
    () => {
      c.beginPath();
      c.moveTo(73, 20);
      c.quadraticCurveTo(105, 58, 121, 92);
      c.quadraticCurveTo(102, 97, 90, 88);
      c.quadraticCurveTo(86, 52, 73, 20);
    },
    lin(78, 60, 116, 74, [
      [0, '#a9bbe0'],
      [0.45, '#e6ecf8'],
      [1, '#fdfefb'],
    ]),
    [
      [78, 44, 96, 48, 4],
      [82, 62, 108, 66, 5],
      [86, 78, 118, 82, 5],
    ],
  );
  sail(
    () => {
      c.beginPath();
      c.moveTo(72, 40);
      c.quadraticCurveTo(92, 66, 102, 93);
      c.quadraticCurveTo(88, 98, 76, 92);
      c.quadraticCurveTo(78, 66, 72, 40);
    },
    lin(74, 70, 98, 80, [
      [0, '#8fa5d4'],
      [0.5, '#ccd8f0'],
      [1, '#f1f5fc'],
    ]),
    [
      [75, 60, 87, 62, 3],
      [76, 77, 96, 80, 4],
    ],
  );
  // the mainsail on its gaff, the topsail over it
  sail(
    () => {
      c.beginPath();
      c.moveTo(68, 15);
      c.quadraticCurveTo(58, 24, 45, 34);
      c.lineTo(67, 44);
      c.closePath();
    },
    lin(46, 30, 68, 34, [
      [0, '#f4f7fc'],
      [1, '#b3c4e6'],
    ]),
    [[55, 26, 67, 30, 1]],
  );
  sail(
    () => {
      c.beginPath();
      c.moveTo(67.5, 46);
      c.lineTo(43, 35);
      c.quadraticCurveTo(24, 60, 22, 89);
      c.quadraticCurveTo(44, 97, 67.5, 91);
      c.quadraticCurveTo(63, 68, 67.5, 46);
    },
    lin(24, 62, 68, 70, [
      [0, '#ffffff'],
      [0.4, '#eef2fa'],
      [0.75, '#c6d3ec'],
      [1, '#93a8d5'],
    ]),
    [
      [36, 46, 66, 56, 4],
      [30, 58, 65, 67, 5],
      [26, 70, 65, 78, 5],
      [23, 81, 66, 87, 5],
    ],
  );
  for (let i = 0; i < 7; i++)
    line(
      [
        [26 + i * 6, 80 + i * 0.6],
        [25.6 + i * 6, 83.4 + i * 0.6],
      ],
      'rgba(86,108,170,.7)',
      0.7,
    );
  // mast, gaff, boom, bowsprit
  const spar = (a, b, w) => {
    line([a, b], '#4a3550', w);
    line(
      [
        [a[0] - w * 0.16, a[1] - w * 0.1],
        [b[0] - w * 0.16, b[1] - w * 0.1],
      ],
      '#b99a92',
      w * 0.4,
    );
  };
  spar([70, 98], [70, 7], 2.5);
  spar([70, 46], [41, 33], 1.7);
  spar([70, 93], [18, 91], 1.9);
  spar([108, 97], [129, 92.5], 2);
  // pennant, streaming astern
  c.fillStyle = '#7fd0e8';
  c.beginPath();
  c.moveTo(70, 7);
  c.quadraticCurveTo(62, 3, 56, 8);
  c.quadraticCurveTo(52, 10, 47, 7);
  c.quadraticCurveTo(54, 13, 60, 11.5);
  c.quadraticCurveTo(66, 9.5, 70, 11);
  c.fill();
  // a low cabin with a lit round window
  c.fillStyle = lin(44, 0, 66, 0, [
    [0, '#eef2fa'],
    [1, '#a5b6da'],
  ]);
  c.beginPath();
  c.moveTo(43, 103);
  c.lineTo(45, 94.5);
  c.lineTo(66, 95.5);
  c.lineTo(68, 103);
  c.fill();
  line(
    [
      [43.5, 94.4],
      [67.5, 95.4],
    ],
    '#46568c',
    1.8,
  );
  warm(() => {
    c.fillStyle = '#ffd772';
  });
  for (const x of [51, 60]) {
    c.beginPath();
    c.arc(x, 99, 1.7, 0, 7);
    c.fill();
  }
  // the hull: sheer rising to the bow, planks, a white strake, darker below
  const deck = [
      [20, 97],
      [34, 101],
      [56, 103],
      [80, 102],
      [100, 98.5],
      [117, 93],
    ],
    hull = () => {
      c.beginPath();
      c.moveTo(20, 97);
      c.bezierCurveTo(42, 104.5, 84, 105, 117, 93);
      c.bezierCurveTo(112, 105, 104, 115, 94, 119);
      c.lineTo(36, 119);
      c.bezierCurveTo(27, 116, 22, 107, 20, 97);
    };
  c.fillStyle = lin(0, 94, 0, 118, [
    [0, '#4d7ab4'],
    [0.45, '#2c5290'],
    [1, '#152c5e'],
  ]);
  hull();
  c.fill();
  c.save();
  hull();
  c.clip();
  for (let i = 1; i < 5; i++) {
    const o = i * 3.9;
    for (const [d, col, w] of [
      [0, 'rgba(10,24,62,.5)', 0.7],
      [0.8, 'rgba(160,200,240,.25)', 0.5],
    ]) {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(16, 97 + o + d);
      c.bezierCurveTo(42, 104.5 + o * 0.9 + d, 84, 105 + o * 0.9 + d, 120, 93 + o * 1.15 + d);
      c.stroke();
    }
  }
  c.strokeStyle = '#f2f5fb';
  c.lineWidth = 1.7;
  c.beginPath();
  c.moveTo(18, 99.5);
  c.bezierCurveTo(42, 107, 84, 107.5, 119, 95.5);
  c.stroke();
  c.fillStyle = lin(20, 0, 118, 0, [
    [0, 'rgba(12,24,64,.5)'],
    [0.4, 'rgba(12,24,64,0)'],
    [0.8, 'rgba(190,220,255,.1)'],
    [1, 'rgba(210,232,255,.3)'],
  ]);
  c.fillRect(14, 90, 110, 30);
  c.restore();
  c.strokeStyle = '#c9a894';
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(19.5, 96.6);
  c.bezierCurveTo(42, 104.2, 84, 104.6, 117.5, 92.6);
  c.stroke();
  // the lantern on its post, the tiller
  line(
    [
      [27, 99],
      [27, 90],
    ],
    '#4a3550',
    1.1,
  );
  line(
    [
      [29, 98],
      [36, 96],
    ],
    '#8f7472',
    1.2,
  );
  warm(() => {
    c.fillStyle = '#ffdf8a';
  });
  c.beginPath();
  c.arc(27, 88, 2.5, 0, 7);
  c.fill();
  line(
    [
      [25, 85.4],
      [29, 85.4],
    ],
    '#4a3550',
    1,
  );
  // water closing over the hull: cut off softly at the waterline, foam at the bow, a wake astern
  c.save();
  c.globalCompositeOperation = 'destination-out';
  c.fillStyle = '#000';
  c.beginPath();
  c.moveTo(0, 132);
  c.lineTo(0, 115);
  for (let x = 0; x <= 136; x += 4) c.lineTo(x, 114.6 + Math.sin(x * 0.42) * 0.7);
  c.lineTo(136, 132);
  c.fill();
  c.restore();
  c.fillStyle = 'rgba(232,245,255,.9)';
  c.beginPath();
  c.moveTo(108, 114);
  c.quadraticCurveTo(102, 110.4, 97, 112.8);
  c.quadraticCurveTo(80, 114, 60, 114.6);
  c.quadraticCurveTo(84, 116.6, 108, 114);
  c.fill();
  for (const [a, b, y, w, al] of [
    [22, 60, 115.4, 1.1, 0.7],
    [2, 30, 116.8, 0.9, 0.5],
    [64, 104, 117, 0.9, 0.55],
    [30, 52, 119, 0.7, 0.35],
    [100, 122, 115.6, 0.8, 0.45],
  ]) {
    c.strokeStyle = `rgba(206,230,255,${al})`;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(a, y);
    c.quadraticCurveTo((a + b) / 2, y - 1, b, y);
    c.stroke();
  }
  return el;
}
// its picture in the water, broken up by the ripples (a plane BOAT.w x 70 hanging from the waterline)
export const boatRefl = /* glsl */ `uniform sampler2D map; uniform float uTime; varying vec2 vUv;
void main(){ float d = (1. - vUv.y) * 70., r = sin(d * 1.15 - uTime * 1.7) + .6 * sin(d * 2.3 + uTime * 1.1); vec2 p = vec2(vUv.x + r * (.004 + d * .0004), 1. - (${BOAT.line}. - 1. - d * 1.55) / ${BOAT.h}.);
  vec4 c = texture2D(map, p); float a = .46 * (1. - vUv.y * 0. - d / 70.) * smoothstep(-1.5, .3, r + .9 - d * .012); gl_FragColor = vec4(c.rgb * vec3(.62, .78, 1.), c.a) * a; }`;
