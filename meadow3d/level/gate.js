// The gate in the fence: a real little 3D model (boxes of wood and iron) seen in the same perspective the fence is painted in
// (plan.js GATE), so it can swing. It hangs on the farther post. open(true/false) sets where it wants to be; it swings there
// on a spring, and waits while someone stands in the way.
import * as THREE from 'three';
import { GATE, FENCE } from './plan.js';

const vert = /* glsl */ `
attribute vec3 aP; attribute vec4 aF; uniform float uA, uSag; varying vec2 vUv; varying float vL, vIron, vShade;
void main(){ float s = sin(uA), c = cos(uA), l = aP.x + 40., h = aP.y - l * uSag, d = aP.z;      // l along the gate, h up, d through it
  float X = ${GATE.X.toFixed(1)} - l * s + d * c, z = (${(GATE.z0 * 1000).toFixed(1)} - l * c - d * s) / 1000.;
  gl_Position = projectionMatrix * viewMatrix * vec4(${FENCE.vx.toFixed(1)} + X / z, -(${FENCE.vy.toFixed(1)} + (${GATE.eye.toFixed(1)} - h) / z), 0., 1.); gl_Position.z = (z - 2.6) * .5;
  vUv = aF.yz; vIron = aF.w; vL = aF.x; vShade = aP.y / ${GATE.high.toFixed(1)}; }`;
const frag = /* glsl */ `
uniform float uIl; varying vec2 vUv; varying float vL, vIron, vShade;
float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
void main(){ float row = floor(vUv.y * 9.), g = h1(row + 3.), w = sin(vUv.x * .045 + g * 40. + sin(vUv.x * .013 + g * 9.) * 2.) * .5 + .5;    // long grain
  vec3 a = mix(vec3(.30, .37, .52), vec3(.50, .60, .76), smoothstep(.15, 1., vUv.y)), col = a * (.86 + .2 * g * w);
  col = mix(col, vec3(.12, .15, .30), smoothstep(.12, 0., vUv.y) * .7);
  col = mix(col, vec3(.78, .90, 1.), smoothstep(.86, 1., vUv.y) * .55);
  if (vL < .5) col *= .5; else if (vL > 1.5) col = vec3(.72, .83, .95);                                              // ends and undersides, tops
  if (vIron > .5) col = vL > 1.5 ? vec3(.5, .56, .7) : mix(vec3(.12, .14, .24), vec3(.3, .34, .48), vUv.y);
  col *= mix(.78, 1.04, smoothstep(0., .5, vShade)) * (.82 + .18 * uIl);
  gl_FragColor = vec4(col, 1.); }`;

export class Gate {
  constructor(scene, S, order) {
    const P = [],
      F = [],
      I = [];
    // a box: along l0..l1, up h (its lower edge at both ends) with height t, through -d..d
    const box = (l0, l1, h0, h1, t, d, iron = 0, up = false) => {
      const quad = (pts, L, uv) => {
        const b = P.length / 3;
        pts.forEach((p, i) => {
          P.push(...p);
          F.push(L, uv[i][0], uv[i][1], iron);
        });
        I.push(b, b + 1, b + 2, b, b + 2, b + 3);
      };
      const n = Math.max(1, Math.round((l1 - l0) / 60)),
        at = (k) => [l0 + ((l1 - l0) * k) / n, h0 + ((h1 - h0) * k) / n];
      const uv = (l, h, v) => (up ? [h, v] : [l + h0 * 7, v]);
      for (let k = 0; k < n; k++) {
        const [a, p] = at(k),
          [b, q] = at(k + 1);
        for (const e of [-d, d])
          quad(
            [
              [a, p, e],
              [b, q, e],
              [b, q + t, e],
              [a, p + t, e],
            ],
            1,
            up
              ? [uv(a, p, 0.05), uv(b, q, 0.95), uv(b, q + t, 0.95), uv(a, p + t, 0.05)]
              : [uv(a, p, 0), uv(b, q, 0), uv(b, q, 1), uv(a, p, 1)],
          );
        quad(
          [
            [a, p + t, -d],
            [b, q + t, -d],
            [b, q + t, d],
            [a, p + t, d],
          ],
          2,
          [
            [a, 0.5],
            [b, 0.5],
            [b, 1],
            [a, 1],
          ],
        );
        quad(
          [
            [a, p, -d],
            [b, q, -d],
            [b, q, d],
            [a, p, d],
          ],
          0,
          [
            [a, 0.5],
            [b, 0.5],
            [b, 1],
            [a, 1],
          ],
        );
      }
      for (const [k, e] of [
        [0, l0],
        [n, l1],
      ]) {
        const [, p] = at(k);
        quad(
          [
            [e, p, -d],
            [e, p, d],
            [e, p + t, d],
            [e, p + t, -d],
          ],
          0,
          [
            [0, 0.3],
            [30, 0.3],
            [30, 0.9],
            [0, 0.9],
          ],
        );
      }
    };
    const L = GATE.len,
      H = GATE.high;
    box(0, 34, 22, 22, H + 14, 15, 0, true);
    box(L - 32, L, 22, 22, H - 18, 15, 0, true); // the two uprights
    for (const [h, t] of [
      [52, 38],
      [132, 34],
      [208, 34],
    ])
      box(30, L - 28, h, h, t, 9);
    box(30, L - 28, H - 34, H - 52, 40, 11); // the top rail falls a little toward the latch
    box(36, L - 36, 66, H - 66, 30, 13.5); // the brace, up from the hinge side
    for (const h of [66, H - 26]) box(-26, 128, h, h, 13, 17.5, 1);
    box(L - 60, L + 26, H - 84, H - 84, 12, 17.5, 1); // strap hinges, latch
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
    g.setAttribute('aP', new THREE.BufferAttribute(new Float32Array(P), 3));
    g.setAttribute('aF', new THREE.BufferAttribute(new Float32Array(F), 4));
    g.setIndex(I);
    this.a = { value: 0 };
    this.sag = { value: 0 }; // how far it hangs down once somebody ran through it
    const mk = (o) => {
      const m = new THREE.Mesh(
        g,
        new THREE.ShaderMaterial({
          vertexShader: vert,
          fragmentShader: frag,
          uniforms: { uA: this.a, uSag: this.sag, uIl: S.uIl },
          transparent: true,
          premultipliedAlpha: true,
          side: THREE.DoubleSide,
          depthTest: true,
          depthWrite: true,
        }),
      );
      m.frustumCulled = false;
      m.renderOrder = o;
      scene.add(m);
      return m;
    };
    this.m = mk(order);
    this.want = false;
    this.v = 0;
    this.idle = 3;
    this.touched = false;
    this.wait = false;
  }
  get isOpen() {
    return this.a.value > 0.95;
  }
  toggle() {
    this.want = !this.want;
    this.touched = true;
    return this.want;
  }
  // somebody runs through it: it flies open, swings back and forth, and hangs crooked from then on
  smash() {
    this.want = this.touched = this.broken = true;
    this.v = 19;
  }
  mend() {
    this.want = this.broken = false;
    this.a.value = this.v = this.sag.value = 0;
  }
  update(dt, blocked) {
    if (this.broken) this.sag.value += (0.085 - this.sag.value) * Math.min(1, dt * 7);
    this.wait = !this.want && blocked && this.a.value > 0.3;
    let to = this.want || this.wait ? 1.36 : 0;
    if (!this.touched && (this.idle -= dt) < 0) {
      this.v = 0.55;
      this.idle = 8;
    } // now and then it stirs in the breeze: "I open"
    const n = Math.max(1, Math.ceil(dt / 0.02)),
      h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v += ((to - this.a.value) * 15 - this.v * 4.6) * h;
      this.a.value += this.v * h;
      if (this.a.value < 0) {
        this.a.value = 0;
        this.v = Math.abs(this.v) > 0.25 ? -this.v * 0.3 : 0;
      }
    }
  }
  // is the world point (y down) on the gate or in its opening?
  hit(x, y) {
    return (x > -2330 && x < -2175 && y > 610 && y < 860) || (this.a.value > 0.6 && x > -2530 && x < -2290 && y > 640 && y < 800);
  }
}
