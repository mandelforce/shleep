// What all dreams have in common: they begin once the eyes are shut, and are seen through a hole in the clouds, by an eye that is
// not quite awake (the lens). A dream (dream.js, dreamball.js) extends Slumber: it fills this.scene, sets this.cam, and has
// fit(aspect), frame(dt) (true = it has the screen), touch(x, y) and key().
import * as THREE from 'three';
import { CALM } from './bounds.js';
import { rng } from './util.js';
import { dreamHum } from './sound.js';
import { quiet } from './audio.js';

export const fullVert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
// the picture as a sleeper sees it: it swims, glows, and is only sharp where one looks
const lensFrag = /* glsl */ `uniform sampler2D uPic; uniform vec2 uU, uHole; uniform float uT, uWob, uShow, uClear; varying vec2 vUv;
void main(){ // uClear: at work, what has to be read is sharp up to the clouds
  vec2 p = vUv * 2. - 1.; float r = length(p);
  vec2 uv = vUv + uWob * vec2(sin(vUv.y * 7. + uT * .9), cos(vUv.x * 6. + uT * .7)) * .0045 * (.4 + r);
  float blur = smoothstep(.45 + .4 * uClear, 1.15 + .25 * uClear, r) * 3. + (1. - uShow) * 4.5;
  vec2 ca = p * .0045 * r;
  vec3 c = vec3(textureLod(uPic, uv + ca, blur).r, textureLod(uPic, uv, blur).g, textureLod(uPic, uv - ca, blur).b);
  vec3 ghost = textureLod(uPic, uv + uWob * vec2(sin(uT * .5), cos(uT * .37)) * .016, blur + 2.5).rgb;
  c = mix(c, ghost, (.14 + .25 * smoothstep(.4, 1., r)) * (1. - .75 * uClear));
  vec3 glow = textureLod(uPic, uv, 5.).rgb;
  c = 1. - (1. - c) * (1. - glow * glow * .42);
  // beyond the hole there is only night
  vec2 h = p * uU / uHole; float e = pow(pow(abs(h.x), 2.6) + pow(abs(h.y), 2.6), 1. / 2.6);
  c = mix(c, vec3(.23, .19, .47), smoothstep(.55, 1.05, e) * .55);
  c = mix(c, vec3(.010, .024, .072), max(smoothstep(1., 1.3, e), 1. - uShow));
  gl_FragColor = vec4(c, 1.);
}`;
// the clouds round the hole: balls, the inner ones first, each with a bright rim towards the light of the dream
const rimVert = /* glsl */ `uniform vec2 uU, uHole; uniform float uT, uWob; attribute vec4 aPuff; varying vec2 vQ, vN; varying float vLay;
void main(){ // aPuff = where on the edge, which row, size, chance
  float a = aPuff.x + .05 * uWob * sin(uT * .23 + aPuff.w * 9.) * (aPuff.y - .5), c = cos(a), s = sin(a);
  vec2 d = vec2(sign(c) * pow(abs(c), .77), sign(s) * pow(abs(s), .77));
  float r = aPuff.z * (1. + .06 * uWob * sin(uT * .6 + aPuff.w * 20.));
  vN = normalize(d * uHole.yx + 1e-5); vQ = position.xy; vLay = aPuff.y;
  vec2 at = d * uHole + vN * (r * .66 + aPuff.y * .15 + .03 * uWob * sin(uT * .45 + aPuff.w * 30.));
  gl_Position = vec4((at + position.xy * r) / uU, 0., 1.);
}`;
const rimFrag = /* glsl */ `uniform float uShow, uHeat; varying vec2 vQ, vN; varying float vLay;
void main(){
  if (dot(vQ, vQ) > 1.) discard;
  float d = length(vQ), w = fwidth(d), t = dot(vQ, vN) * .5 + .5, in_ = max(0., -dot(vQ, vN) / max(d, .01));
  vec3 c = mix(mix(mix(vec3(.52, .45, .80), vec3(.64, .36, .62), uHeat), vec3(.20, .17, .44), smoothstep(0., .8, t)), vec3(.010, .024, .072), clamp(vLay * .42 + t * .35, 0., 1.));
  c += vec3(.40, .35, .38) * mix(vec3(1.), vec3(1.15, .75, .85), uHeat) * smoothstep(.86, .95, d) * in_ * max(0., 1. - .5 * vLay);
  float a = 1. - smoothstep(vLay > 1.5 ? .5 : 1. - 2. * w, 1., d); // the last ones melt into the night
  gl_FragColor = vec4(mix(vec3(.010, .024, .072), c, uShow), a);
}`;

// ---- painting
export const canvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
};
export const texture = (c) => {
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
};
export const FONT = 'Fredoka, ui-rounded, system-ui, sans-serif';
// wax crayons. j = how much a line trembles
export function crayon(x, R, j = 4) {
  x.lineCap = x.lineJoin = 'round';
  // every line is drawn three times, and never quite in the same place
  const wax = (col, wide, ...lines) => {
    x.strokeStyle = col;
    for (const l of lines)
      for (let k = 0; k < 3; k++) {
        x.globalAlpha = 0.55;
        x.lineWidth = wide * (0.7 + 0.5 * R());
        x.beginPath();
        l.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a + R.sym(j), b + R.sym(j)));
        x.stroke();
      }
    x.globalAlpha = 1;
  };
  const ring = (a, b, r, q = r, n = 16) => Array.from({ length: n + 2 }, (_, i) => [a + r * Math.cos((i / n) * 6.28), b + q * Math.sin((i / n) * 6.28)]),
    fill = (a, b, r, q = r) => {
      // to and fro, over the edge here and there
      const l = [];
      for (let i = 0; i <= 14; i++) {
        const v = -1 + i / 7,
          u = Math.sqrt(Math.max(0, 1 - v * v)) * (i % 2 ? 1 : -1);
        l.push([a + r * u * 1.05, b + q * v]);
      }
      return l;
    };
  return { wax, ring, fill };
}

export class Slumber {
  constructor(L, seed) {
    this.L = L;
    this.R = rng(seed);
    this.T = -1; // seconds since it began; -1 = the eyes are not shut yet
    this.bin = []; // what has to be thrown away afterwards
    this.still = CALM ? 0.25 : 1;
    this.u = {
      uT: { value: 0 },
      uWob: { value: this.still },
      uClear: { value: 0 },
      uHeat: { value: 0 }, // 0 = calm, 1 = work
      uAsp: { value: 1 },
      uU: { value: new THREE.Vector2(1, 1) },
      uHole: { value: new THREE.Vector2(1, 1) },
      uShow: { value: 0 },
      uPic: { value: null },
    };
    this.scene = new THREE.Scene();
    this.flat = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1);
    this.lens = new THREE.Scene();
    this.lens.add(this.full(lensFrag));
  }
  mat(vertexShader, fragmentShader, uniforms = {}, o = {}) {
    const m = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...this.u, ...uniforms }, ...o });
    this.bin.push(m);
    return m;
  }
  full(frag) {
    const g = new THREE.PlaneGeometry(2, 2),
      m = new THREE.Mesh(g, this.mat(fullVert, frag, {}, { depthTest: false, depthWrite: false }));
    this.bin.push(g);
    m.frustumCulled = false;
    return m;
  }
  resize() {
    const { W, H, dpr } = this.L,
      w = Math.round(W * dpr),
      h = Math.round(H * dpr);
    if (this.rt?.width === w && this.rt.height === h) return;
    this.rt?.dispose();
    this.rt = new THREE.WebGLRenderTarget(w, h, {
      samples: 4,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
    this.u.uPic.value = this.rt.texture;
    const a = W / H;
    this.u.uAsp.value = a;
    this.fit(a);
    this.u.uU.value.set(a, 1).divideScalar(Math.min(a, 1)); // half the screen; its short side is 1
    this.rim();
  }
  // the balls lie evenly round the hole, whatever the shape of the screen
  rim() {
    const U = this.u.uU.value,
      R = rng(31),
      N = 400,
      len = [0];
    const p = (i) => {
      const a = (i / N) * 2 * Math.PI,
        f = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.77);
      return [f(Math.cos(a)) * U.x, f(Math.sin(a)) * U.y];
    };
    for (let i = 1; i <= N; i++) {
      const a = p(i - 1),
        b = p(i);
      len.push(len[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
    const puffs = [];
    for (const [row, size] of [
      [0, 0.2],
      [1, 0.27],
      [2, 0.38],
    ]) {
      let n = Math.round(len[N] / (size * 0.95));
      const step = 5;
      if (n % step === 0) n++;
      for (let j = 0; j < n; j++) {
        const i = (j * step) % n, // not one after the other: that would look like the scales of a fish
          at = ((i + 0.5 * (row % 2) + 0.35 * R()) / n) * len[N],
          k = len.findIndex((l) => l >= at);
        puffs.push(((k < 0 ? N : k) / N) * 2 * Math.PI, row, size * (0.62 + 0.75 * R()), R());
      }
    }
    if (this.puffs) {
      this.lens.remove(this.puffs);
      this.puffs.geometry.dispose();
    }
    const g = new THREE.InstancedBufferGeometry(),
      q = new THREE.PlaneGeometry(2, 2);
    g.index = q.index;
    g.setAttribute('position', q.getAttribute('position'));
    g.setAttribute('aPuff', new THREE.InstancedBufferAttribute(new Float32Array(puffs), 4));
    g.instanceCount = puffs.length / 4;
    this.puffs = new THREE.Mesh(g, (this.puffM ??= this.mat(rimVert, rimFrag, {}, { transparent: true, depthTest: false, depthWrite: false })));
    this.puffs.frustumCulled = false;
    this.puffs.renderOrder = 1;
    this.lens.add(this.puffs);
  }
  // seconds that have passed in the dream, or 0: it has not begun yet, or is over. hum = how long the deep tone lasts
  begin(dt, hum) {
    if (this.over) return 0;
    if (this.T < 0) {
      if (!this.L.sleep.dark) return 0;
      this.T = 0;
      this.L.talk?.hush();
      quiet(0.6, 1.2);
      dreamHum(hum);
    }
    if (CALM) dt *= 4; // the page slows all motion down (level.html); a dream that lasts minutes helps nobody
    dt = Math.min(dt, 0.1);
    this.T += dt;
    this.u.uT.value = this.T;
    return dt || 1e-6;
  }
  show() {
    const r = this.L.renderer;
    r.setRenderTarget(this.rt);
    r.clear();
    r.render(this.scene, this.cam);
    r.setRenderTarget(null);
    r.render(this.lens, this.flat);
    return true;
  }
  // back to the dark, where nobody is there to look
  close() {
    this.over = true;
    quiet(0.28, 2);
    this.rt.dispose();
    this.puffs.geometry.dispose();
    for (const o of this.bin) o.dispose();
    if (this.L.dream === this) this.L.dream = null;
  }
}
