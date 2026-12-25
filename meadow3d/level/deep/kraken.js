// The Kraken's arms (tubes in 3D that look drawn), its head and the rings on the water: taken from the level's kraken.js,
// with slit pupils, slanted lids and no smile.
import * as THREE from 'three';
import { clamp, lerp, smooth, premult } from '../util.js';
export { premult };
export const NOISE_GLSL = /* glsl */ `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++){ s += a * vnoise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= .5; } return s; }`;
export const plainVert = /* glsl */ `
varying vec2 vUv; varying vec2 vW;
void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }`;

// ---- arms: real tubes in 3D, painted in flat tones with a dark outline so that they look drawn. An arm is one mesh that never
// breaks. It is painted twice: whole, before the boat, and once more after it, only where it is nearer than the boat (z > 0).
// Space: x and y as in the level (y down, 0 = the boat's waterline), z toward the viewer; seen slightly from above (TILT).
const TILT = 0.35,
  SEA0 = 8,
  RINGS = 88,
  SIDES = 14,
  DEEP = 0.04;
const armVert = /* glsl */ `attribute vec3 aN; attribute vec4 aT; uniform vec2 uShift; varying vec3 vN; varying vec4 vT; varying vec2 vW; varying float vZ; void main(){ vN = aN; vT = aT; vZ = position.z; vW = position.xy + uShift; gl_Position = projectionMatrix * viewMatrix * vec4(vW, position.z * ${DEEP}, 1.); }`; // aT: along (0..1), angle from the suckers, depth under the sea's surface, radius
const armFrag = /* glsl */ `uniform float uIl, uLen, uNear, uTime, uS; varying vec3 vN; varying vec4 vT; varying vec2 vW; varying float vZ;
void main(){ if (uNear > .5 && vZ < 0.) discard; vec3 n = normalize(vN), eye = normalize(vec3(0., -${TILT}, 1.)); float nv = dot(n, eye); if (nv <= 0.) discard; float v = sqrt(max(0., 1. - nv * nv)), e = fwidth(v) * 1.3, a = smoothstep(1., 1. - min(e, .5), v), u = vT.x;
  vec3 lit = vec3(.60, .70, .98), body = vec3(.33, .38, .79), deep = vec3(.17, .18, .50); float t = dot(n, normalize(vec3(-.58, -.66, .48))), f = fwidth(t) + .035; vec3 c = mix(deep, body, smoothstep(-.12 - f, -.12 + f, t)); c = mix(c, lit, smoothstep(.60 - f, .60 + f, t));
  float w = mix(1., .5, u), al = u * uLen, ang = vT.y, back = smoothstep(1.7, 2.1, abs(ang));
  vec2 g = vec2(fract(al / 23. / uS) - .5, (abs(ang) - 2.5 - .3 * step(.5, fract(al / 46. / uS))) * .62); c = mix(c, vec3(.52, .60, .95), smoothstep(.24, .18, length(g)) * .6 * back * step(u, .9));                                   // freckles on the back
  c = mix(c, vec3(.50, .56, .90), smoothstep(1.12, 1.02, abs(ang)) * .8);                                                                                  // the paler inner side
  float side = step(0., ang), k = fract(al / (12.5 * w * uS) + side * .5) - .5, r = length(vec2(k, (abs(ang) - .5) * vT.w / (12.5 * w * uS) )), on = step(u, .975);         // two rows of suckers
  c = mix(c, vec3(.19, .21, .52), smoothstep(.47, .43, r) * on); c = mix(c, vec3(.82, .91, 1.), smoothstep(.39, .35, r) * on); c = mix(c, vec3(.44, .54, .88), smoothstep(.19, .15, r) * on);
  c = mix(c, vec3(.86, .93, 1.), smoothstep(.90, .94, t) * .6 * uIl * back); float rim = (1. - v) / max(fwidth(v), 1e-4) * fwidth(vW.x); c = mix(c, vec3(.07, .08, .28), smoothstep(2.1, 1.3, rim));      // an outline of even width
  float dep = vT.z + sin(vW.x * .09 + uTime * 1.6) * 1.4; c = mix(c, c * vec3(.66, .76, .94), smoothstep(-22., 0., dep) * .6); float foam = smoothstep(3.6, 1., abs(dep)); if (dep > 0.) { c = mix(vec3(.06, .24, .48), c, .32); a *= .6 * smoothstep(34., 0., dep); } c = mix(c, vec3(.88, .96, 1.), foam * .8);
  gl_FragColor = vec4(c * (.84 + .16 * uIl) * a, a); }`;
const V = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  unit: (a) => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  },
  mix: (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)],
};
// a smooth line through the points, as unit steps of equal length: { dirs, len }
function steps(P) {
  const C = [],
    D = [0];
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[i - 1] || P[i],
      p1 = P[i],
      p2 = P[i + 1],
      p3 = P[i + 2] || p2;
    for (let k = i ? 1 : 0; k <= 8; k++) {
      const t = k / 8,
        t2 = t * t,
        t3 = t2 * t;
      C.push(
        [0, 1, 2].map(
          (a) =>
            0.5 *
            (2 * p1[a] +
              (p2[a] - p0[a]) * t +
              (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 +
              (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t3),
        ),
      );
    }
  }
  for (let i = 1; i < C.length; i++) D.push(D[i - 1] + Math.hypot(...V.sub(C[i], C[i - 1])));
  const len = D[D.length - 1],
    Q = [];
  let j = 1;
  for (let i = 0; i < RINGS; i++) {
    const d = (len * i) / (RINGS - 1);
    while (j < D.length - 1 && D[j] < d) j++;
    Q.push(V.mix(C[j - 1], C[j], clamp((d - D[j - 1]) / (D[j] - D[j - 1] || 1))));
  }
  const dirs = [];
  for (let i = 0; i < RINGS - 1; i++) dirs.push(V.sub(Q[i + 1], Q[i]));
  return { dirs, len };
}
export class Arm {
  constructor(scene, o, S, X, boat) {
    this.o = o;
    const n = RINGS * (SIDES + 1),
      I = [];
    this.g = new THREE.BufferGeometry();
    for (const [k, s] of [
      ['position', 3],
      ['aN', 3],
      ['aT', 4],
    ]) {
      const a = new THREE.BufferAttribute(new Float32Array(n * s), s);
      a.setUsage(THREE.DynamicDrawUsage);
      this.g.setAttribute(k, a);
    }
    for (let i = 0; i < RINGS - 1; i++)
      for (let k = 0; k < SIDES; k++) {
        const a = i * (SIDES + 1) + k,
          b = a + SIDES + 1;
        I.push(a, a + 1, b, a + 1, b + 1, b);
      }
    this.g.setIndex(I);
    this.len = { value: 300 };
    const mesh = (frag, order, u, depth) => {
      const m = new THREE.Mesh(
        this.g,
        new THREE.ShaderMaterial({
          vertexShader: armVert,
          fragmentShader: frag,
          uniforms: {
            uIl: S.uIl,
            uTime: S.uTime,
            uLen: this.len,
            uS: { value: o.wid ? o.wid / 16 : 1 },
            uNear: { value: 0 },
            uShift: { value: new THREE.Vector2() },
            ...u,
          },
          side: THREE.DoubleSide,
          transparent: true,
          premultipliedAlpha: true,
          depthTest: depth,
          depthWrite: depth,
        }),
      );
      m.frustumCulled = false;
      m.renderOrder = order;
      scene.add(m);
      return m;
    };
    this.m = mesh(armFrag, o.order, {}, true);
    this.all = [this.m];
  }
  // W = the idle shape, G = the holding one (points in 3D); q = how far it has closed, from the root outward; the arm keeps its length and only bends
  set(W, G, q, up, wid, at) {
    const vis = up > 0.03;
    for (const m of this.all) m.visible = vis;
    if (!vis) return;
    const o = this.o,
      a = steps(W),
      b = G && q > 0 ? steps(G) : null,
      L = b ? lerp(a.len, b.len, smooth(0, 1, q)) : a.len,
      st = L / (RINGS - 1),
      C = [W[0].slice()],
      K = [0];
    for (let i = 0; i < RINGS - 1; i++) {
      const t = i / (RINGS - 2),
        k = b ? smooth(0, 1, q * 1.7 - 0.7 * t) : 0;
      let d = V.unit(a.dirs[i]);
      if (b) {
        d = V.mix(d, V.unit(b.dirs[i]), k);
        d[2] += 0.25 * Math.sin(Math.PI * k);
        d = V.unit(d);
      }
      const c = C[i];
      C.push([c[0] + d[0] * st, c[1] + d[1] * st, c[2] + d[2] * st]);
      K.push(k);
    }
    this.len.value = L;
    const at3 = (s) => {
        const i = Math.min(RINGS - 2, Math.floor(s));
        return V.mix(C[i], C[i + 1], s - i);
      },
      P = this.g.attributes.position,
      N = this.g.attributes.aN,
      T = this.g.attributes.aT;
    let side = null,
      n = 0;
    for (let i = 0; i < RINGS; i++) {
      const t = i / (RINGS - 1),
        s = t * (RINGS - 1) * Math.min(1, up),
        c = at3(s),
        dir = V.unit(V.sub(at3(Math.min(RINGS - 1, s + 0.8)), at3(Math.max(0, s - 0.8)))),
        k = K[Math.min(RINGS - 1, Math.round(s))];
      // which way the suckers look: along the inside of the curl, or toward what it holds
      let h = [-dir[1] * o.flip, dir[0] * o.flip, 0.35];
      if (k > 0 && o.grip) h = V.mix(V.unit(h), V.unit(V.sub(o.to(c), c)), k);
      if (side) h = V.mix(side, h, 0.22);
      const pr = V.dot(h, dir);
      side = V.unit([h[0] - dir[0] * pr, h[1] - dir[1] * pr, h[2] - dir[2] * pr]);
      const bi = V.cross(dir, side);
      const lean =
          wid * (0.1 + 0.9 * Math.pow(clamp((1 - t) * lerp(0.35, 1, up)), lerp(0.7, o.tail ? 0.4 : 0.6, k))) * (t > 0.99 ? 0.3 : 1),
        r = o.loop ? lerp(lean, wid * (0.88 + 0.12 * t), o.loop) : lean; // loop: 1 = as thick as a trunk all along
      for (let j = 0; j <= SIDES; j++, n++) {
        const an = (j / SIDES - 0.5) * 2 * Math.PI,
          ca = Math.cos(an),
          sa = Math.sin(an),
          nx = side[0] * ca + bi[0] * sa,
          ny = side[1] * ca + bi[1] * sa,
          nz = side[2] * ca + bi[2] * sa,
          x = c[0] + nx * r,
          y = c[1] + ny * r,
          z = c[2] + nz * r;
        P.setXYZ(n, at.x + x, -(at.y + y + TILT * z), z);
        N.setXYZ(n, nx, ny, nz);
        T.setXYZW(n, t, an, y - SEA0, r);
      }
    }
    P.needsUpdate = N.needsUpdate = T.needsUpdate = true;
  }
}

// ---- the head: a soft dome with big calm eyes, drawn in the shader so it can look about, blink and squash
export const headFrag = /* glsl */ `uniform float uTime, uIl, uWater, uLid, uSq; uniform vec2 uLook; uniform vec4 uClip; varying vec2 vUv; varying vec2 vW;
${NOISE_GLSL}
void main(){ if (uClip.z > 0. && length((vec2(vW.x, -vW.y) - uClip.xy) / uClip.zw) > 1.) discard; vec2 p = (vUv - vec2(.5, .42)) * vec2(2., 2.); p.x /= 1. + uSq * .06; p.y *= 1. + uSq * .05;
  float wave = sin(vW.x * .09 + uTime * 1.6) * 1.6 + sin(vW.x * .041 - uTime * 1.1) * 1.8, dep = -vW.y - uWater - wave; if (dep > 46.) discard;
  float th = atan(p.y, p.x), top = smoothstep(-.55, .42, p.y), R = mix(.70 + .05 * sin(p.x * 9.), .78 + .05 * cos(p.x * 2.) + .02 * sin(th * 6. + uTime * .8), top); vec2 q = p / vec2(.80, 1.02); float r = length(q) / (.78 / .80 * (R / .78)), e = fwidth(r) * 1.4, a = smoothstep(1., 1. - e, r);
  vec3 lit = vec3(.64, .74, .98), body = vec3(.33, .38, .79), deep = vec3(.14, .15, .44); float n = dot(q, normalize(vec2(-.62, .78))); vec3 c = mix(deep, body, smoothstep(-.75, .1, n)); c = mix(c, lit, smoothstep(.12, .95, n));
  // freckles, and two soft folds over the eyes
  vec2 g = p * 5.2; vec2 id = floor(g), f = fract(g) - .5; float h = vnoise(id * 3.7 + 1.3); f += (vec2(vnoise(id * 5.1), vnoise(id * 7.7 + 4.)) - .5) * .6; c = mix(c, vec3(.54, .62, .95), smoothstep(.12 + .2 * h, .06 + .2 * h, length(f)) * step(.42, h) * .5 * smoothstep(-.02, .28, p.y));
  c = mix(c, vec3(.88, .94, 1.), smoothstep(.84, .95, r) * smoothstep(.35, .95, n) * .75 * uIl); c = mix(c, vec3(.07, .08, .28), smoothstep(.965, .985, r));
  float gill = smoothstep(.018, .006, abs(length(p - vec2(.0, .62)) - .5 + .03 * sin(p.x * 14.))) * smoothstep(.0, .25, p.y) * step(abs(p.x), .34) * .0; c = mix(c, deep, gill);
  for (int i = 0; i < 2; i++) { float s = i == 0 ? -1. : 1.; vec2 o = vec2(s * .285, .0), d = p - o; float re = i == 0 ? .235 : .215, l = length(d), ee = fwidth(l) * 1.3;
    c = mix(c, vec3(.17, .18, .50), smoothstep(re + .055, re + .02, l)); vec3 y = mix(vec3(.80, .86, .97), vec3(1., .995, .96), smoothstep(-.2, .12, d.y - d.x * .3)); y *= 1. - .22 * smoothstep(.02, .22, d.y);
    vec2 k = d - uLook * .085; float m = length(k); y = mix(y, vec3(.98, .72, .24), smoothstep(.16, .16 - ee, m)); y = mix(y, vec3(.86, .46, .16), smoothstep(.108, .142, m) * smoothstep(.142, .142 - ee, m)); y = mix(y, vec3(.07, .05, .16), smoothstep(1., .93, length(k / vec2(.036, .112)))); y = mix(y, vec3(1.), smoothstep(.036, .03, length(k - vec2(-.036, .042)))); y = mix(y, vec3(.9), smoothstep(.017, .012, length(k - vec2(.036, -.04))));
    float lid = mix(re * 1.12, -re * 1.2, uLid) + d.x * s * .62 - d.x * d.x * .5, zz = smoothstep(.72, .97, uLid); lid = mix(lid, -re * .3 + d.x * d.x * 1.7, zz); vec3 sk = mix(vec3(.40, .47, .84), vec3(.24, .27, .64), smoothstep(re, -re, d.y)); y = mix(y, sk, max(zz, smoothstep(lid - .006, lid + .006, d.y))); y = mix(y, vec3(.12, .13, .40), smoothstep(.016, .006, abs(d.y - lid)) * step(-re * 1.1, lid)); c = mix(c, y, smoothstep(re, re - ee, l)); }
  float wet = smoothstep(-26., 0., dep); c = mix(c, c * vec3(.62, .72, .92), wet * .7); float foam = smoothstep(5., 1., abs(dep + 1.)) * a; if (dep > 0.) { c = mix(vec3(.10, .32, .58), c, .35); a *= .62 * smoothstep(46., 0., dep); } c = mix(c, vec3(.88, .96, 1.), foam * .75);
  gl_FragColor = vec4(c * (.84 + .16 * uIl) * a, a); }`;
export const ringFrag = /* glsl */ `uniform float uTime, uA, uPh; varying vec2 vUv; varying vec2 vW;
${NOISE_GLSL}
void main(){ vec2 p = (vUv - .5) * 2.; float r = length(p), n = vnoise(vec2(atan(p.y, p.x) * 3. + uPh, r * 5. - uTime * .5)), a = 0.; for (int i = 0; i < 3; i++) { float ph = fract(uTime * .16 + uPh + float(i) / 3.), at = mix(.5, 1., ph); a += smoothstep(.05, .0, abs(r - at + (n - .5) * .1)) * (1. - ph) * smoothstep(0., .15, ph) * .55; }
  a += smoothstep(.12, 0., abs(r - .5)) * smoothstep(.35, .7, n) * .8; a *= uA * smoothstep(1., .9, r); gl_FragColor = vec4(vec3(.82, .93, 1.) * a, a); }`;
