// The level's own pond (from ../pond.js, with a natural shoreline and calmer, deeper water): night sky with the moon's reflection, dressed with reeds, cattails, lily pads and
// rim stones, and home to a shy koi. The koi glides as a faint shape under the water and, now and then, leaps
// out in an arc, with a splash and rings spreading across the surface.
import { dusk } from './night.js';
import * as THREE from 'three';
import { NOISE_GLSL } from './shaders.js';
import { pondEdge } from './plan.js';
import { rng, premult } from './util.js';
import { splash as plop } from './sound.js';

const plainVert = /* glsl */ `
varying vec2 vUv; varying vec2 vW;
void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }`;

const SQ = 3.2; // the pond is seen at a low angle: across-the-pond distances are this much shorter on screen

const waterFrag = /* glsl */ `
uniform float uTime, uIl, uUp; uniform vec2 uMoon; uniform vec3 uTop, uHor;
uniform vec3 uRip[3];        // ring centres (world) and start time
uniform vec4 uFish;          // underwater koi: x, y (world), heading, visibility
varying vec2 vUv; varying vec2 vW;
${NOISE_GLSL}
void main(){
  vec2 p = (vUv - .5) * 2.; float an = atan(-p.y, p.x), d = length(p) / (.93 + .055 * sin(2. * an + .6) + .045 * sin(3. * an + 2.1) + .022 * sin(5. * an + .4));
  if (d > 1.) discard;
  float edge = smoothstep(1., .975, d);
  // rings from the koi's splashes: they also bend the reflection a little
  float ring = 0.;
  for (int i = 0; i < 3; i++) {
    float age = uTime - uRip[i].z; if (age < 0. || age > 3.5) continue;
    float r = length((vW - uRip[i].xy) * vec2(1., ${SQ.toFixed(1)})), front = age * 26.;
    ring += sin((r - front) * .45) * exp(-pow((r - front) / 12., 2.)) * (1. - age / 3.5);
  }
  vec2 q = p + vec2(0., ring * .04);
  // the reflection shows the sky upside down: far edge (top) shows the bright horizon, near edge the deep sky
  float far = p.y * .5 + .5, sc = mix(1., 2.6, far);                                    // ripples shrink toward the far bank
  float n = fbm(vec2(vW.x * .011 * sc + uTime * .05, vW.y * .075 * sc - uTime * .09)), n2 = vnoise(vec2(vW.x * .03 * sc - uTime * .12, vW.y * .3 * sc + uTime * .3));
  float w = clamp(far + (n - .5) * .34 + ring * .05, 0., 1.);
  vec3 col = mix(vec3(.016, .085, .25), vec3(.05, .25, .52), smoothstep(.0, .55, w)); col = mix(col, vec3(.22, .52, .80), smoothstep(.45, 1., w));
  col = mix(col, vec3(.03, .23, .27), smoothstep(.80, .96, far + (n - .5) * .16 - abs(p.x) * .02) * .78);       // the far bank mirrored
  col += vec3(.36, .56, .86) * smoothstep(.66, .86, n2) * (.10 + .16 * far);                               // slivers of light
  float rip = smoothstep(.3, .75, n2), dx = vW.x - uMoon.x + ring * 6. + (n - .5) * 40., wide = 16. + (1. - far) * 20.;
  float in0 = clamp((uMoon.x - (vW.x - p.x * 330.)) / 330., -1.25, 1.25);                                      // the moon's path shines while it hangs over the pond
  float streak = exp(-dx * dx / (wide * wide)) * (.3 + .9 * rip) * smoothstep(1.25, .9, abs(in0));
  col += vec3(1., .96, .82) * streak * (.25 * uUp + .75 * uIl) * .95; col += vec3(.5, .66, .95) * exp(-dx * dx / (wide * wide * 14.)) * .16 * uIl;
  col += vec3(.75, .85, 1.) * max(ring, 0.) * .3;
  // the koi under the surface: a soft orange-and-white shape, blurred by the water
  if (uFish.w > 0.) {
    vec2 f = vW - uFish.xy; f.y *= ${SQ.toFixed(1)};
    float c = cos(uFish.z), s = sin(uFish.z); f = vec2(c * f.x + s * f.y, -s * f.x + c * f.y);
    float body = smoothstep(1., .55, length(f / vec2(15., 5.5)));
    float tail = smoothstep(.5, .2, abs(f.y) / max(.01, (-f.x - 12.) * .7)) * step(-21., f.x) * step(f.x, -12.);
    float sway = sin(uTime * 6. + f.x * .3);
    vec3 koi = mix(vec3(1., .95, .88), vec3(1., .45, .12), smoothstep(.2, .7, sin(f.x * .35 + 1.5 + sway * .2) * .5 + .5));
    col = mix(col, koi * .75, max(body, tail * .7) * .5 * uFish.w);
  }
  col = mix(col, vec3(.06, .24, .26), smoothstep(.86, 1., d) * .7);                  // dark shoreline
  col += vec3(.5, .75, .6) * smoothstep(.93, .975, d) * smoothstep(1., .975, d) * .5;  // lit far bank
  gl_FragColor = vec4(col * edge, edge);
}`;

// the leaping koi (side view, facing right), its fins and tail fluttering
const koiFrag = /* glsl */ `
uniform sampler2D map; uniform float uA; varying vec2 vUv;
void main(){ vec4 c = texture2D(map, vUv); gl_FragColor = c * uA; }`;

const dropVert = /* glsl */ `
attribute float aA; uniform float uPx; varying float vA;
void main(){ vA = aA; gl_PointSize = 5. * uPx; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }`;
const dropFrag = /* glsl */ `
varying float vA; void main(){ float r = length(gl_PointCoord - .5) * 2.; if (vA < .01) discard; float a = smoothstep(1., .3, r) * vA; gl_FragColor = vec4(vec3(.85, .92, 1.) * a, a); }`;

function mk(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(4, Math.round(w));
  c.height = Math.max(4, Math.round(h));
  return c;
}
function texOf(c) {
  const t = new THREE.CanvasTexture(c);
  t.premultiplyAlpha = true;
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  return t;
}

function koiCanvas(px) {
  const c = mk(px * 2, px),
    x = c.getContext('2d'),
    s = c.height,
    P = (u, v) => [u * s, v * s];
  // tail fan
  x.fillStyle = 'rgba(255,140,60,.85)';
  x.beginPath();
  x.moveTo(...P(0.42, 0.5));
  x.quadraticCurveTo(...P(0.2, 0.2), ...P(0.04, 0.16));
  x.quadraticCurveTo(...P(0.16, 0.5), ...P(0.04, 0.84));
  x.quadraticCurveTo(...P(0.2, 0.8), ...P(0.42, 0.5));
  x.fill();
  x.strokeStyle = 'rgba(255,220,180,.5)';
  x.lineWidth = s * 0.012;
  for (const v of [0.3, 0.5, 0.7]) {
    x.beginPath();
    x.moveTo(...P(0.38, 0.5));
    x.lineTo(...P(0.1, v));
    x.stroke();
  }
  // dorsal fin
  x.fillStyle = 'rgba(255,120,50,.9)';
  x.beginPath();
  x.moveTo(...P(0.75, 0.3));
  x.quadraticCurveTo(...P(0.95, 0.06), ...P(1.12, 0.26));
  x.closePath();
  x.fill();
  // body
  const body = () => {
    x.beginPath();
    x.moveTo(...P(0.36, 0.5));
    x.bezierCurveTo(...P(0.6, 0.24), ...P(1.2, 0.14), ...P(1.62, 0.36));
    x.bezierCurveTo(...P(1.86, 0.46), ...P(1.86, 0.6), ...P(1.62, 0.68));
    x.bezierCurveTo(...P(1.2, 0.86), ...P(0.6, 0.76), ...P(0.36, 0.5));
    x.closePath();
  };
  body();
  const g = x.createLinearGradient(0, s * 0.2, 0, s * 0.85);
  g.addColorStop(0, '#fff8ee');
  g.addColorStop(1, '#e8d8cc');
  x.fillStyle = g;
  x.fill();
  x.save();
  body();
  x.clip();
  x.fillStyle = '#f2641a';
  for (const [u, v, rx, ry] of [
    [1.62, 0.42, 0.26, 0.22],
    [1.08, 0.28, 0.22, 0.2],
    [0.68, 0.58, 0.16, 0.14],
  ]) {
    x.beginPath();
    x.ellipse(u * s, v * s, rx * s, ry * s, 0.2, 0, 7);
    x.fill();
  }
  x.fillStyle = 'rgba(30,20,40,.18)';
  x.fillRect(0, s * 0.62, c.width, s); // belly shade
  x.restore();
  // pectoral fin, eye, mouth
  x.fillStyle = 'rgba(255,200,160,.8)';
  x.beginPath();
  x.ellipse(...P(1.36, 0.7), s * 0.12, s * 0.05, 0.6, 0, 7);
  x.fill();
  x.fillStyle = '#1b1420';
  x.beginPath();
  x.arc(...P(1.66, 0.46), s * 0.035, 0, 7);
  x.fill();
  x.fillStyle = '#fff';
  x.beginPath();
  x.arc(...P(1.67, 0.45), s * 0.012, 0, 7);
  x.fill();
  x.strokeStyle = '#c0501a';
  x.lineWidth = s * 0.015;
  x.beginPath();
  x.moveTo(...P(1.79, 0.56));
  x.lineTo(...P(1.72, 0.6));
  x.stroke();
  return c;
}

// reeds, cattails, lily pads and rim stones, painted around the pond (canvas y down, pond centre at cx, cy)
function dressCanvas(unit, W, H, cx, cy, rx, ry, R) {
  const c = mk(W * unit, H * unit),
    x = dusk(c.getContext('2d')),
    u = unit;
  const ell = (X, Y, a, b, r) => {
    x.beginPath();
    x.ellipse(X * u, Y * u, a * u, b * u, r || 0, 0, 7);
  };
  // lily pads floating on the water, one with a flower
  const pads = [
    [-0.56, -0.12, 17],
    [-0.47, 0.22, 21],
    [-0.63, 0.3, 14],
    [-0.38, -0.02, 12],
    [0.44, 0.46, 20],
    [0.55, 0.22, 15],
    [0.33, 0.62, 14],
    [0.62, -0.2, 11],
    [0.06, -0.5, 9],
  ];
  pads.forEach(([px, py, r], i) => {
    const X = cx + px * rx,
      Y = cy + py * ry,
      a0 = R() * 6.28;
    x.fillStyle = i % 2 ? '#2f8f4a' : '#3aa257';
    x.beginPath();
    x.moveTo(X * u, Y * u);
    x.ellipse(X * u, Y * u, r * u, r * 0.34 * u, 0, a0 + 0.35, a0 + 6.0);
    x.closePath();
    x.fill();
    x.strokeStyle = 'rgba(190,240,170,.45)';
    x.lineWidth = u * 0.9;
    x.beginPath();
    x.ellipse(X * u, Y * u, r * 0.92 * u, r * 0.3 * u, 0, Math.PI * 1.05, Math.PI * 1.95);
    x.stroke();
    if (i === 1 || i === 4 || i === 3) {
      // water lily
      const q = r / 11;
      for (let k = 0; k < 9; k++) {
        const a = (k % 2 ? 1 : -1) * (1.25 - Math.floor(k / 2) * 0.32);
        x.fillStyle = k < 4 ? '#f29dc2' : k < 7 ? '#ffc4dc' : '#ffe6f0';
        ell(X + Math.sin(a) * 4.6 * q, Y - 1.5 * q - Math.cos(a) * 4.4 * q, 1.9 * q, 4.8 * q, a);
        x.fill();
      }
      x.fillStyle = '#ffe58a';
      ell(X, Y - 3 * q, 1.7 * q, 1.1 * q);
      x.fill();
    }
  });
  // reed and cattail clumps at both ends
  const reeds = (X, Y, n, dir) => {
    for (let k = 0; k < n; k++) {
      const bx = X + (R() - 0.5) * 22,
        h = 34 + R() * 40,
        lean = (R() - 0.3) * 10 * dir,
        w = 2.2 + R() * 1.4;
      x.fillStyle = k % 3 === 0 ? '#1f6a3c' : k % 3 === 1 ? '#2b8048' : '#3a9655';
      x.beginPath();
      x.moveTo((bx - w) * u, Y * u);
      x.quadraticCurveTo((bx + lean * 0.3) * u, (Y - h * 0.6) * u, (bx + lean) * u, (Y - h) * u);
      x.quadraticCurveTo((bx + lean * 0.3 + w * 0.6) * u, (Y - h * 0.6) * u, (bx + w) * u, Y * u);
      x.fill();
      if (k % 3 === 1) {
        // cattail
        const tx = bx + lean * 0.85,
          ty = Y - h * 0.86;
        x.fillStyle = '#6b3f2a';
        ell(tx, ty, 2.6, 7, lean * 0.02);
        x.fill();
        x.fillStyle = 'rgba(255,220,190,.35)';
        ell(tx + 0.8, ty - 2, 0.9, 4, lean * 0.02);
        x.fill();
      }
    }
  };
  const rim = (a, k = 1) => {
    const r = pondEdge(a);
    return [cx + Math.cos(a) * (rx * r + 4) * k, cy + Math.sin(a) * (ry * r + 2) * k];
  };
  for (const [a, n, dir] of [
    [3.32, 13, -1],
    [3.05, 15, -1],
    [2.8, 9, -1],
    [-0.12, 14, 1],
    [0.12, 11, 1],
    [0.33, 7, 1],
    [-2.45, 6, -1],
  ]) {
    const [X, Y] = rim(a);
    reeds(X, Y, n, dir);
  }
  // stones along the near shore and a few at the ends, lit from above, with grass between them
  const St = [];
  for (let k = 0; k < 24; k++) {
    const g = Math.floor(k / 4),
      a = [0.5, 1.02, 1.75, 2.2, 2.62, 5.6][g] + (R() - 0.5) * 0.24;
    St.push([a, (k % 4 === 0 ? 13 : 6) + R() * 7 * (a > 5 ? 0.5 : 1)]);
  }
  St.sort((p, q) => Math.sin(p[0]) - Math.sin(q[0]));
  for (const [a, r] of St) {
    const [X, Y] = rim(a, 1.004),
      g = x.createLinearGradient((X - r * 0.5) * u, (Y - r * 0.8) * u, (X + r * 0.4) * u, (Y + r * 0.6) * u);
    g.addColorStop(0, '#c9cfe6');
    g.addColorStop(0.45, '#7f86ab');
    g.addColorStop(1, '#3a4468');
    x.fillStyle = 'rgba(4,50,52,.4)';
    ell(X + 2, Y + r * 0.34, r * 1.2, r * 0.34);
    x.fill();
    x.fillStyle = g;
    x.beginPath();
    for (let i = 0; i < 9; i++) {
      const b = (i / 9) * 6.283,
        q = r * (0.86 + 0.2 * Math.sin(b * 2 + a * 9) + 0.06 * Math.sin(b * 5));
      x.lineTo((X + Math.cos(b) * q) * u, (Y - r * 0.16 + Math.sin(b) * q * 0.62) * u);
    }
    x.closePath();
    x.lineJoin = 'round';
    x.lineWidth = 3 * u;
    x.strokeStyle = g;
    x.stroke();
    x.fill();
    x.fillStyle = 'rgba(120,190,80,.5)';
    ell(X + r * 0.1, Y + r * 0.28, r * 0.6, r * 0.16);
    x.fill();
  }
  for (let k = 0; k < 230; k++) {
    const a = 0.15 + R() * 2.85,
      [X, Y] = rim(a),
      h = 7 + R() * 15,
      l = (R() - 0.5) * 12;
    if (Math.sin(a * 7 + 1) < -0.25) continue;
    x.strokeStyle = R() < 0.4 ? '#8fd03a' : R() < 0.6 ? '#3f9f45' : '#1f7a48';
    x.lineWidth = (1.2 + R()) * u;
    x.beginPath();
    x.moveTo(X * u, (Y + 7) * u);
    x.quadraticCurveTo(X * u, (Y - h * 0.4) * u, (X + l) * u, (Y - h) * u);
    x.stroke();
  }
  return c;
}

export class Pond {
  constructor(scene, S, p, unit, seed, firstJump) {
    const R = (this.R = rng(seed * 59 + 5));
    this.p = p;
    this.S = S;
    this.meshes = [];
    // water
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(p.rx * 2, p.ry * 2),
      premult(
        new THREE.ShaderMaterial({
          vertexShader: plainVert,
          fragmentShader: waterFrag,
          uniforms: {
            uTime: S.uTime,
            uIl: S.uIl,
            uUp: S.uUp,
            uMoon: S.uMoon,
            uTop: S.uTopC,
            uHor: S.uHazeC,
            uRip: { value: [0, 1, 2].map(() => new THREE.Vector3(0, 0, -99)) },
            uFish: { value: new THREE.Vector4(0, 0, 0, 1) },
          },
        }),
      ),
    );
    water.renderOrder = p.order;
    this.water = water;
    // dressing: a canvas around the pond, taller than it for the reeds
    const DW = p.rx * 2 + 70,
      DH = p.ry * 2 + 130,
      dcx = DW / 2,
      dcy = DH - p.ry - 14;
    const dress = new THREE.Mesh(
      new THREE.PlaneGeometry(DW, DH),
      premult(
        new THREE.ShaderMaterial({
          vertexShader: plainVert,
          fragmentShader: koiFrag,
          uniforms: { map: { value: texOf(dressCanvas(unit, DW, DH, dcx, dcy, p.rx, p.ry, R)) }, uA: { value: 1 } },
        }),
      ),
    );
    dress.geometry.translate(0, dcy - DH / 2, 0);
    dress.renderOrder = p.order + 1;
    // leaping koi
    const KS = 27,
      koi = new THREE.Mesh(
        new THREE.PlaneGeometry(KS * 2, KS),
        premult(
          new THREE.ShaderMaterial({
            vertexShader: plainVert,
            fragmentShader: koiFrag,
            uniforms: { map: { value: texOf(koiCanvas(KS * unit)) }, uA: { value: 1 } },
          }),
        ),
      );
    koi.renderOrder = p.order + 2;
    koi.visible = false;
    this.koi = koi;
    // splash droplets
    this.drops = Array.from({ length: 16 }, () => ({ x: 0, y: 0, vx: 0, vy: 0, a: 0 }));
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(48), 3));
    dg.setAttribute('aA', new THREE.BufferAttribute(new Float32Array(16), 1));
    const drops = new THREE.Points(
      dg,
      premult(new THREE.ShaderMaterial({ vertexShader: dropVert, fragmentShader: dropFrag, uniforms: { uPx: { value: unit } } })),
    );
    drops.renderOrder = p.order + 2;
    drops.frustumCulled = false;
    this.dropPts = drops;
    for (const m of [water, dress, koi, drops]) {
      scene.add(m);
      this.meshes.push(m);
    }
    this.ripN = 0;
    this.t = 0;
    this.nextJump = firstJump != null ? firstJump : 6 + R() * 8;
    this.jump = null;
    this.hideUntil = 0;
    this.fa = R() * 6.28;
    this.fb = R() * 6.28;
  }

  setVisible(v) {
    for (const m of this.meshes) m.visible = v && (m !== this.koi || !!this.jump);
  }

  ripple(x, y, t) {
    this.water.material.uniforms.uRip.value[this.ripN++ % 3].set(x, y, t);
  }
  // somebody taps the water: the koi hides at once, and stays away for a while
  shy(x, y) {
    this.ripple(x, -y, this.t);
    if (!this.jump) this.water.material.uniforms.uFish.value.w *= 0.25;
    this.hideUntil = Math.max(this.hideUntil, this.t + 7);
    this.nextJump = Math.max(this.nextJump, this.t + 11);
  }
  splash(x, y, n, up) {
    plop([x, -y], n / 9);
    let k = 0;
    for (const d of this.drops)
      if (d.a <= 0 && k < n) {
        k++;
        Object.assign(d, { x, y, vx: (this.R() - 0.5) * 50, vy: up * (40 + this.R() * 50), a: 1 });
      }
  }

  update(t, dt, shift) {
    this.t = t;
    const p = this.p,
      ox = shift(p.depth),
      cx = p.x + ox,
      cy = -p.y;
    this.water.position.set(cx, cy, 0);
    this.meshes[1].position.set(cx, cy, 0);
    if (!this.water.visible) return;
    const U = this.water.material.uniforms;
    // underwater koi: a slow loop around the pond
    this.fa += dt * 0.22;
    this.fb += dt * 0.31;
    const fx = Math.cos(this.fa) * p.rx * 0.55,
      fy = Math.sin(this.fb) * p.ry * 0.36;
    const vx = -Math.sin(this.fa) * 0.22 * p.rx * 0.55,
      vy = Math.cos(this.fb) * 0.31 * p.ry * 0.36 * SQ;
    const under = !this.jump && t > this.hideUntil;
    const vis = U.uFish.value.w + ((under ? 1 : 0) - U.uFish.value.w) * Math.min(1, dt * 2);
    U.uFish.value.set(cx + fx, cy + fy, Math.atan2(vy, vx), vis);
    // the leap: shy, so not often, an arc out of the water and back
    if (!this.jump && t > this.nextJump) {
      const dir = vx >= 0 ? 1 : -1;
      this.jump = { t0: t, x0: fx, y0: fy, dir, len: 56 + this.R() * 20, h: 40 + this.R() * 16, dur: 1.15 };
      this.ripple(cx + fx, cy + fy, t);
      this.splash(cx + fx, cy + fy, 7, 1);
    }
    const j = this.jump;
    if (j) {
      const k = (t - j.t0) / j.dur;
      if (k >= 1) {
        const ex = cx + j.x0 + j.dir * j.len,
          ey = cy + j.y0;
        this.ripple(ex, ey, t);
        this.splash(ex, ey, 9, 1);
        this.jump = null;
        this.koi.visible = false;
        this.hideUntil = Math.max(this.hideUntil, t + 4);
        this.nextJump = Math.max(this.nextJump, t + 12 + this.R() * 14);
        // the koi carries on from where it landed
        this.fa = Math.acos(Math.max(-1, Math.min(1, (j.x0 + j.dir * j.len) / (p.rx * 0.55))));
      } else {
        const x = cx + j.x0 + j.dir * j.len * k,
          y = cy + j.y0 + j.h * 4 * k * (1 - k);
        this.koi.visible = true;
        this.koi.position.set(x, y, 0);
        const slope = (j.h * 4 * (1 - 2 * k)) / j.len,
          ang = Math.atan(slope);
        this.koi.rotation.z = j.dir > 0 ? ang : -ang;
        this.koi.scale.set(j.dir, 1, 1);
        this.koi.material.uniforms.uA.value = Math.min(1, k * 8, (1 - k) * 8);
      }
    }
    // droplets
    const pos = this.dropPts.geometry.attributes.position,
      al = this.dropPts.geometry.attributes.aA;
    this.drops.forEach((d, i) => {
      if (d.a > 0) {
        d.vy -= 160 * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.a -= dt * 1.4;
        if (d.vy < 0 && d.y < cy - p.ry) d.a = 0;
      }
      pos.setXYZ(i, d.x, d.y, 0);
      al.setX(i, Math.max(0, d.a));
    });
    pos.needsUpdate = true;
    al.needsUpdate = true;
  }
}
