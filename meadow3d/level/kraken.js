// The far end of the sea: an abandoned fishing boat, and the kraken that lives under it. It lurks as a shadow with two dim
// eyes, comes up to look around, winds its arms about the boat and rocks it like a toy, lets go and sinks again.
// Tap it and it ducks; tap the water while it is down and it comes up to see who knocked.
import * as THREE from 'three';
import { NOISE_GLSL, plainVert } from './shaders.js';
import { rnd } from './wilds.js';
import { STACKS, WRECK } from './props.js';
import { clamp, lerp, smooth, premult } from './util.js';

export const HOME = { x: -6330, y: 742 }; // the boat's waterline, middle of the hull
const HEAD = { x: 236, y: -34, w: 270, h: 270 }; // the head, from there: behind the boat, to its right

// ---- arms: real tubes in 3D, painted in flat tones with a dark outline so that they look drawn. An arm is one mesh that never
// breaks. It is painted twice: whole, before the boat, and once more after it, only where it is nearer than the boat (z > 0).
// Space: x and y as in the level (y down, 0 = the boat's waterline), z toward the viewer; seen slightly from above (TILT).
const TILT = 0.35,
  SEA0 = 8,
  RINGS = 88,
  SIDES = 14,
  DEEP = 0.04;
const armVert = /* glsl */ `attribute vec3 aN; attribute vec4 aT; uniform vec2 uShift; varying vec3 vN; varying vec4 vT; varying vec2 vW; varying float vZ; void main(){ vN = aN; vT = aT; vZ = position.z; vW = position.xy + uShift; gl_Position = projectionMatrix * viewMatrix * vec4(vW, position.z * ${DEEP}, 1.); }`; // aT: along (0..1), angle from the suckers, depth under the sea's surface, radius
const armFrag = /* glsl */ `uniform float uIl, uLen, uNear, uTime; varying vec3 vN; varying vec4 vT; varying vec2 vW; varying float vZ;
void main(){ if (uNear > .5 && vZ < 0.) discard; vec3 n = normalize(vN), eye = normalize(vec3(0., -${TILT}, 1.)); float nv = dot(n, eye); if (nv <= 0.) discard; float v = sqrt(max(0., 1. - nv * nv)), e = fwidth(v) * 1.3, a = smoothstep(1., 1. - min(e, .5), v), u = vT.x;
  vec3 lit = vec3(.60, .70, .98), body = vec3(.33, .38, .79), deep = vec3(.17, .18, .50); float t = dot(n, normalize(vec3(-.58, -.66, .48))), f = fwidth(t) + .035; vec3 c = mix(deep, body, smoothstep(-.12 - f, -.12 + f, t)); c = mix(c, lit, smoothstep(.60 - f, .60 + f, t));
  float w = mix(1., .5, u), al = u * uLen, ang = vT.y, back = smoothstep(1.7, 2.1, abs(ang));
  vec2 g = vec2(fract(al / 23.) - .5, (abs(ang) - 2.5 - .3 * step(.5, fract(al / 46.))) * .62); c = mix(c, vec3(.52, .60, .95), smoothstep(.24, .18, length(g)) * .6 * back * step(u, .9));                                   // freckles on the back
  c = mix(c, vec3(.50, .56, .90), smoothstep(1.12, 1.02, abs(ang)) * .8);                                                                                  // the paler inner side
  float side = step(0., ang), k = fract(al / (12.5 * w) + side * .5) - .5, r = length(vec2(k, (abs(ang) - .5) * vT.w / (12.5 * w) )), on = step(u, .975);         // two rows of suckers
  c = mix(c, vec3(.19, .21, .52), smoothstep(.47, .43, r) * on); c = mix(c, vec3(.82, .91, 1.), smoothstep(.39, .35, r) * on); c = mix(c, vec3(.44, .54, .88), smoothstep(.19, .15, r) * on);
  c = mix(c, vec3(.86, .93, 1.), smoothstep(.90, .94, t) * .6 * uIl * back); float rim = (1. - v) / max(fwidth(v), 1e-4) * fwidth(vW.x); c = mix(c, vec3(.07, .08, .28), smoothstep(2.1, 1.3, rim));      // an outline of even width
  float dep = vT.z + sin(vW.x * .09 + uTime * 1.6) * 1.4; c = mix(c, c * vec3(.66, .76, .94), smoothstep(-22., 0., dep) * .6); float foam = smoothstep(3.6, 1., abs(dep)); if (dep > 0.) { c = mix(vec3(.06, .24, .48), c, .32); a *= .6 * smoothstep(34., 0., dep); } c = mix(c, vec3(.88, .96, 1.), foam * .8);
  gl_FragColor = vec4(c * (.84 + .16 * uIl) * a, a); }`;
// the soft shadow an arm throws on the boat, and only there
const castFrag = /* glsl */ `uniform sampler2D map; uniform vec4 uBoat; varying vec3 vN; varying vec4 vT; varying vec2 vW; varying float vZ;
void main(){ if (vZ < 0. || vT.z > 0.) discard; float nv = dot(normalize(vN), normalize(vec3(0., -${TILT}, 1.))); if (nv <= 0.) discard; vec2 d = vW - uBoat.xy; d = vec2(d.x * uBoat.z + d.y * uBoat.w, -d.x * uBoat.w + d.y * uBoat.z) / vec2(${WRECK.w}., ${WRECK.h}.) + .5; if (d.x < 0. || d.x > 1. || d.y < 0. || d.y > 1.) discard; float a = texture2D(map, d).a * .42 * smoothstep(0., .5, nv); gl_FragColor = vec4(vec3(.03, .05, .20) * a, a); }`;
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
          uniforms: { uIl: S.uIl, uTime: S.uTime, uLen: this.len, uNear: { value: 0 }, uShift: { value: new THREE.Vector2() }, ...u },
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
    if (o.grip) {
      const sh = mesh(castFrag, 42.55, { map: { value: X.wreck }, uBoat: boat, uShift: { value: new THREE.Vector2(6, -9) } }, true);
      sh.material.depthWrite = false;
      this.all.push(sh);
    }
    if (o.grip || o.near) this.all.push(mesh(armFrag, o.near > 1 ? o.near : 42.6, { uNear: { value: 1 } }, true));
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
      const r = o.loop
        ? wid * (1 - 0.12 * t)
        : wid * (0.1 + 0.9 * Math.pow(clamp((1 - t) * lerp(0.35, 1, up)), lerp(0.7, o.tail ? 0.4 : 0.6, k))) * (t > 0.99 ? 0.3 : 1);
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
const headFrag = /* glsl */ `uniform float uTime, uIl, uWater, uLid, uSq; uniform vec2 uLook; varying vec2 vUv; varying vec2 vW;
${NOISE_GLSL}
void main(){ vec2 p = (vUv - vec2(.5, .42)) * vec2(2., 2.); p.x /= 1. + uSq * .06; p.y *= 1. + uSq * .05;
  float wave = sin(vW.x * .09 + uTime * 1.6) * 1.6 + sin(vW.x * .041 - uTime * 1.1) * 1.8, dep = -vW.y - uWater - wave; if (dep > 46.) discard;
  float th = atan(p.y, p.x), top = smoothstep(-.55, .42, p.y), R = mix(.70 + .05 * sin(p.x * 9.), .78 + .05 * cos(p.x * 2.) + .02 * sin(th * 6. + uTime * .8), top); vec2 q = p / vec2(.80, 1.02); float r = length(q) / (.78 / .80 * (R / .78)), e = fwidth(r) * 1.4, a = smoothstep(1., 1. - e, r);
  vec3 lit = vec3(.64, .74, .98), body = vec3(.33, .38, .79), deep = vec3(.14, .15, .44); float n = dot(q, normalize(vec2(-.62, .78))); vec3 c = mix(deep, body, smoothstep(-.75, .1, n)); c = mix(c, lit, smoothstep(.12, .95, n));
  // freckles, and two soft folds over the eyes
  vec2 g = p * 5.2; vec2 id = floor(g), f = fract(g) - .5; float h = vnoise(id * 3.7 + 1.3); f += (vec2(vnoise(id * 5.1), vnoise(id * 7.7 + 4.)) - .5) * .6; c = mix(c, vec3(.54, .62, .95), smoothstep(.12 + .2 * h, .06 + .2 * h, length(f)) * step(.42, h) * .5 * smoothstep(-.02, .28, p.y));
  c = mix(c, vec3(.88, .94, 1.), smoothstep(.84, .95, r) * smoothstep(.35, .95, n) * .75 * uIl); c = mix(c, vec3(.07, .08, .28), smoothstep(.965, .985, r));
  float gill = smoothstep(.018, .006, abs(length(p - vec2(.0, .62)) - .5 + .03 * sin(p.x * 14.))) * smoothstep(.0, .25, p.y) * step(abs(p.x), .34) * .0; c = mix(c, deep, gill);
  for (int i = 0; i < 2; i++) { float s = i == 0 ? -1. : 1.; vec2 o = vec2(s * .285, .0), d = p - o; float re = i == 0 ? .235 : .215, l = length(d), ee = fwidth(l) * 1.3;
    c = mix(c, vec3(.17, .18, .50), smoothstep(re + .055, re + .02, l)); vec3 y = mix(vec3(.80, .86, .97), vec3(1., .995, .96), smoothstep(-.2, .12, d.y - d.x * .3)); y *= 1. - .22 * smoothstep(.02, .22, d.y);
    vec2 k = d - uLook * .085; float m = length(k); y = mix(y, vec3(.98, .72, .24), smoothstep(.142, .142 - ee, m)); y = mix(y, vec3(.86, .46, .16), smoothstep(.108, .142, m) * smoothstep(.142, .142 - ee, m)); y = mix(y, vec3(.07, .05, .16), smoothstep(1., .93, length(k / vec2(.098, .108)))); y = mix(y, vec3(1.), smoothstep(.036, .03, length(k - vec2(-.036, .042)))); y = mix(y, vec3(.9), smoothstep(.017, .012, length(k - vec2(.036, -.04))));
    float lid = mix(re * 1.12, -re * 1.2, uLid) + d.x * s * -.18 - d.x * d.x * 1.1; vec3 sk = mix(vec3(.58, .67, .96), vec3(.28, .32, .70), smoothstep(re, -re, d.y)); y = mix(y, sk, smoothstep(lid - .006, lid + .006, d.y)); y = mix(y, vec3(.12, .13, .40), smoothstep(.016, .006, abs(d.y - lid)) * step(-re * 1.1, lid)); c = mix(c, y, smoothstep(re, re - ee, l)); }
  float sm = length((p - vec2(0., -.235)) * vec2(1., 1.6)); c = mix(c, vec3(.12, .13, .40), smoothstep(.014, .005, abs(sm - .1)) * step(p.y, -.25));                      // a small smile, right at the water
  c = mix(c, vec3(.70, .50, .86), smoothstep(.10, .05, length((vec2(abs(p.x), p.y) - vec2(.50, -.235)) * vec2(1., 1.5))) * .55);                                             // cheeks
  float wet = smoothstep(-26., 0., dep); c = mix(c, c * vec3(.62, .72, .92), wet * .7); float foam = smoothstep(5., 1., abs(dep + 1.)) * a; if (dep > 0.) { c = mix(vec3(.10, .32, .58), c, .35); a *= .62 * smoothstep(46., 0., dep); } c = mix(c, vec3(.88, .96, 1.), foam * .75);
  gl_FragColor = vec4(c * (.84 + .16 * uIl) * a, a); }`;
// the shadow under the water while it is down, with a sleepy glimmer where the eyes are
const lurkFrag = /* glsl */ `uniform float uTime, uA, uEye; varying vec2 vUv;
${NOISE_GLSL}
void main(){ vec2 p = (vUv - .5) * 2.; p.x += .05 * sin(p.y * 9. + uTime); float th = atan(p.y, p.x), r = length(p), arms = .46 + .2 * pow(.5 + .5 * sin(th * 7. + sin(r * 5. - uTime * .7) * .9), 1.5) + .05 * sin(uTime * .8 + th * 3.); float a = smoothstep(arms + .26, arms - .16, r) * uA;
  vec3 c = mix(vec3(.02, .07, .22), vec3(.12, .14, .42), smoothstep(.5, .05, r)); float g = 0.; for (int i = 0; i < 2; i++) { vec2 d = p - vec2(i == 0 ? -.13 : .13, .08); g += exp(-dot(d * vec2(1., 2.2), d * vec2(1., 2.2)) * 210.) + .35 * exp(-dot(d, d) * 40.); }
  g *= uEye * uA; gl_FragColor = vec4(c * a * .82 + vec3(1., .82, .42) * g * .8, a * .82); }`;
// rings and foam where something stands in the water; uN = how sharp
const ringFrag = /* glsl */ `uniform float uTime, uA, uPh; varying vec2 vUv; varying vec2 vW;
${NOISE_GLSL}
void main(){ vec2 p = (vUv - .5) * 2.; float r = length(p), n = vnoise(vec2(atan(p.y, p.x) * 3. + uPh, r * 5. - uTime * .5)), a = 0.; for (int i = 0; i < 3; i++) { float ph = fract(uTime * .16 + uPh + float(i) / 3.), at = mix(.5, 1., ph); a += smoothstep(.05, .0, abs(r - at + (n - .5) * .1)) * (1. - ph) * smoothstep(0., .15, ph) * .55; }
  a += smoothstep(.12, 0., abs(r - .5)) * smoothstep(.35, .7, n) * .8; a *= uA * smoothstep(1., .9, r); gl_FragColor = vec4(vec3(.82, .93, 1.) * a, a); }`;
const boatFrag = /* glsl */ `uniform sampler2D map; uniform float uWater, uTime, uIl; varying vec2 vUv; varying vec2 vW;
void main(){ vec4 c = texture2D(map, vUv); float wave = sin(vW.x * .06 + uTime * 1.4) * 1.8 + sin(vW.x * .027 - uTime * .9) * 2.2, d = -vW.y - uWater - wave; c.rgb *= .84 + .16 * uIl; float foam = smoothstep(4.6, 1., abs(d)) * c.a;
  if (d > 0.) { c.rgb = mix(vec3(.05, .20, .42) * c.a, c.rgb, .3); c *= .7 * smoothstep(38., 0., d); } c.rgb = mix(c.rgb, vec3(.86, .95, 1.) * c.a, foam * .8); gl_FragColor = c; }`;
const reflFrag = /* glsl */ `uniform sampler2D map; uniform float uTime; varying vec2 vUv; varying vec2 vW;
void main(){ vec2 u = vUv; float k = 1. - vUv.y; u.x += (sin(vW.y * .22 + uTime * 1.7) * .006 + sin(vW.y * .09 - uTime) * .01) * (.4 + 2. * (1. - vUv.y)); vec4 c = texture2D(map, vec2(u.x, mix(.24, 1., 1. - vUv.y))); float a = smoothstep(0., .9, vUv.y) * .34 * smoothstep(.15, .6, .6 + .5 * sin(vW.y * .55 + uTime * 1.2)); gl_FragColor = vec4(c.rgb * vec3(.45, .6, .85), c.a) * a; }`;
const picFrag = /* glsl */ `uniform sampler2D map; uniform float uIl; varying vec2 vUv; void main(){ vec4 c = texture2D(map, vUv); c.rgb *= vec3(.80, .86, .94) + .16 * uIl; gl_FragColor = c; }`;

// arms: at = where it leaves the water [x, z]; wave = its idle curl from there; grip = the line it takes when it holds the boat
// (boat units); to = the point it presses its suckers to
const hull = (p) => [p[0], -45, 0],
  MX = WRECK.mast - WRECK.w / 2;
export const ARMS = [
  {
    at: [-156, -66],
    wid: 16,
    late: 0.1,
    order: 42.4,
    flip: 1,
    wave: [
      [-20, -70],
      [-64, -130],
      [-30, -196],
      [22, -190],
      [18, -154],
    ],
    to: hull,
    tail: [-74, 52], // over the bow rail, down the hull and under it
    grip: [
      [-168, -60, -60],
      [-162, -112, -42],
      [-146, -138, 0],
      [-124, -122, 40],
      [-106, -84, 58],
      [-103, -48, 62],
      [-90, -14, 58],
      [-66, 20, 48],
      [-46, 56, 24],
    ],
  },
  {
    at: [56, 100],
    wid: 16,
    late: 0.32,
    order: 42.41,
    flip: -1,
    wave: [
      [-16, -56],
      [-34, -112],
      [2, -158],
      [38, -142],
      [32, -112],
    ],
    to: (p) => (p[1] < -84 ? [94, p[1], 0] : [p[0], p[1], 0]), // up the side and once round the wheelhouse
    grip: [
      [62, -34, 94],
      [50, -68, 82],
      [26, -96, 58],
      [22, -114, 26],
      [36, -118, -10],
      [66, -118, -44],
      [104, -118, -46],
      [140, -116, -22],
      [150, -114, 8],
      [134, -112, 44],
      [100, -110, 56],
      [70, -112, 60],
      [50, -122, 62],
      [48, -138, 62],
      [60, -143, 62],
      [66, -134, 62],
    ],
  },
  {
    at: [-44, -70],
    wid: 12.5,
    late: 0.5,
    order: 42.4,
    flip: -1,
    wave: [
      [-12, -80],
      [16, -160],
      [-26, -232],
      [-76, -226],
      [-70, -186],
    ],
    to: (p) => [MX, p[1], 0],
    near: 1, // round and round the mast
    grip: [
      [-42, -46, -66],
      [-34, -70, -54],
      [-24, -84, -30],
      ...Array.from({ length: 22 }, (_, i) => {
        const a = -1.57 + (i / 21) * 2.5 * 6.283;
        return [MX + Math.sin(a) * (17 - i * 0.2), -90 - i * 3.05, Math.cos(a) * (17 - i * 0.2)];
      }),
      [30, -168, 6],
      [36, -182, 8],
      [27, -190, 8],
      [19, -183, 8],
    ],
  },
  {
    at: [162, -66],
    wid: 15,
    late: 0.45,
    order: 42.4,
    flip: 1,
    wave: [
      [14, -70],
      [56, -128],
      [40, -196],
      [-6, -202],
      [-6, -168],
    ],
    to: hull,
    tail: [112, 52], // over the stern rail
    grip: [
      [172, -46, -60],
      [170, -86, -40],
      [160, -110, 0],
      [146, -92, 42],
      [142, -54, 60],
      [128, -18, 60],
      [104, 18, 50],
      [84, 56, 24],
    ],
  },
  {
    at: [352, 75],
    wid: 16,
    late: 0.05,
    order: 42.42,
    flip: 1,
    wave: [
      [26, -54],
      [66, -104],
      [54, -162],
      [10, -160],
      [16, -128],
    ],
  }, // free ones beside the head
  {
    at: [396, -97],
    wid: 12,
    late: 0.2,
    order: 42.3,
    flip: -1,
    wave: [
      [14, -50],
      [-6, -104],
      [34, -146],
      [66, -128],
      [54, -104],
    ],
  },
  // where two arms leave the head, they arch out of the water and dive again
  {
    at: [208, 72],
    wid: 17,
    late: 0.1,
    order: 42.4,
    flip: 1,
    loop: [
      [208, 50, 70],
      [200, 10, 74],
      [172, -20, 90],
      [140, 10, 102],
      [130, 50, 106],
    ],
  },
  {
    at: [290, 58],
    wid: 17,
    late: 0.05,
    order: 42.4,
    flip: 1,
    loop: [
      [288, 50, 56],
      [296, 10, 60],
      [322, -17, 70],
      [346, 12, 78],
      [352, 50, 80],
    ],
  },
];
// an idle shape: from under the water up the wave, ending in a curl
export const idle = (o, t, ph, q) => {
  const [x0, z0] = o.at,
    n = o.wave.length,
    P = [
      [x0, SEA0 + 38, z0],
      [x0, SEA0, z0],
    ];
  o.wave.forEach(([x, y], j) => {
    const a = (j + 1) / n;
    P.push([
      x0 + x + Math.sin(t * 0.85 + ph - a * 2.4) * 26 * a * (1 - 0.6 * q),
      SEA0 + y + Math.cos(t * 0.7 + ph - a * 2) * 10 * a,
      z0 + 26 * a * Math.sin(t * 0.5 + ph - a * 1.5),
    ]);
  });
  const m = P.length,
    a = P[m - 3],
    b = P[m - 2],
    c = P[m - 1];
  let h = Math.atan2(c[1] - b[1], c[0] - b[0]),
    l = o.wid * 1.3,
    [x, y, z] = c;
  const d = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) > 0 ? 1 : -1;
  for (let i = 0; i < 9; i++) {
    h += d * 0.86;
    x += Math.cos(h) * l;
    y += Math.sin(h) * l;
    z += 1.5;
    l *= 0.87;
    P.push([x, y, z]);
  }
  return P;
};
// ---- what lives on the boat: a gull on the wheelhouse, a crab in the hole; a bell that calls the kraken, a lantern that wakes with it
const draw = (w, h, f) => {
  const o = document.createElement('canvas');
  o.width = w;
  o.height = h;
  f(o.getContext('2d'));
  const t = new THREE.CanvasTexture(o);
  t.premultiplyAlpha = true;
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  return t;
};
const oval = (q, x, y, a, b, r = 0) => {
  q.beginPath();
  q.ellipse(x, y, a, b, r, 0, 7);
  q.fill();
};
const gullPic = (legs) =>
  draw(260, 170, (q) => {
    q.lineJoin = q.lineCap = 'round';
    if (legs) {
      q.strokeStyle = '#e09a3a';
      q.lineWidth = 6;
      for (const x of [134, 152]) {
        q.beginPath();
        q.moveTo(x, 118);
        q.lineTo(x - 2, 158);
        q.lineTo(x - 14, 161);
        q.stroke();
      }
    }
    const g = q.createLinearGradient(0, 30, 0, 140);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.55, '#e3ebfa');
    g.addColorStop(1, '#90a4d2');
    q.fillStyle = g;
    q.strokeStyle = '#2b3a70';
    q.lineWidth = 5;
    q.beginPath();
    q.moveTo(40, 56);
    q.bezierCurveTo(44, 20, 92, 18, 100, 52);
    q.bezierCurveTo(130, 66, 180, 66, 246, 92);
    q.bezierCurveTo(206, 124, 132, 140, 92, 116);
    q.bezierCurveTo(64, 98, 60, 84, 40, 56);
    q.closePath();
    q.fill();
    q.stroke();
    q.fillStyle = '#f4b83e';
    q.beginPath();
    q.moveTo(42, 50);
    q.lineTo(8, 64);
    q.lineTo(44, 68);
    q.closePath();
    q.fill();
    q.stroke();
    q.fillStyle = '#121a3c';
    oval(q, 66, 46, 6, 7);
    q.fillStyle = '#fff';
    oval(q, 64, 43, 2.2, 2.4);
  });
const wingPic = (far) =>
  draw(150, 190, (q) => {
    q.lineJoin = 'round';
    const g = q.createLinearGradient(0, 180, 0, 0);
    g.addColorStop(0, far ? '#8ea2d2' : '#dfe8fa');
    g.addColorStop(0.6, far ? '#7389c4' : '#a9bce4');
    g.addColorStop(0.82, '#33447e');
    g.addColorStop(1, '#1c2856');
    q.fillStyle = g;
    q.strokeStyle = '#2b3a70';
    q.lineWidth = 5;
    q.beginPath();
    q.moveTo(30, 184);
    q.bezierCurveTo(6, 120, 34, 50, 96, 8);
    q.bezierCurveTo(110, 40, 112, 60, 104, 76);
    q.lineTo(118, 84);
    q.lineTo(106, 108);
    q.lineTo(120, 118);
    q.lineTo(106, 140);
    q.lineTo(116, 152);
    q.quadraticCurveTo(90, 182, 30, 184);
    q.closePath();
    q.fill();
    q.stroke();
  });
const foldPic = () =>
  draw(190, 90, (q) => {
    q.lineJoin = 'round';
    const g = q.createLinearGradient(0, 0, 180, 60);
    g.addColorStop(0, '#c2d0ee');
    g.addColorStop(0.65, '#8399cd');
    g.addColorStop(1, '#222e60');
    q.fillStyle = g;
    q.strokeStyle = '#2b3a70';
    q.lineWidth = 5;
    q.beginPath();
    q.moveTo(10, 22);
    q.bezierCurveTo(50, 0, 120, 20, 182, 52);
    q.bezierCurveTo(130, 74, 40, 90, 10, 22);
    q.closePath();
    q.fill();
    q.stroke();
  });
const bellPic = () =>
  draw(120, 140, (q) => {
    q.fillStyle = '#6a7dae';
    oval(q, 60, 120, 10, 11);
    const g = q.createLinearGradient(16, 0, 104, 0);
    g.addColorStop(0, '#dfe9fb');
    g.addColorStop(0.3, '#a9bbdf');
    g.addColorStop(1, '#3d4d86');
    q.fillStyle = g;
    q.strokeStyle = '#1c2856';
    q.lineWidth = 6;
    q.lineJoin = 'round';
    q.beginPath();
    q.moveTo(46, 14);
    q.bezierCurveTo(36, 40, 38, 84, 12, 108);
    q.lineTo(108, 108);
    q.bezierCurveTo(82, 84, 84, 40, 74, 14);
    q.closePath();
    q.fill();
    q.stroke();
    q.beginPath();
    q.arc(60, 12, 8, 0, 7);
    q.stroke();
    q.strokeStyle = 'rgba(255,255,255,.6)';
    q.lineWidth = 5;
    q.beginPath();
    q.moveTo(48, 30);
    q.quadraticCurveTo(46, 74, 34, 92);
    q.stroke();
  });
const lampPic = () =>
  draw(100, 160, (q) => {
    q.strokeStyle = '#1b2650';
    q.lineWidth = 5;
    q.beginPath();
    q.moveTo(50, 0);
    q.lineTo(50, 20);
    q.stroke();
    q.beginPath();
    q.arc(50, 38, 18, Math.PI, 0);
    q.stroke();
    q.fillStyle = '#33447e';
    q.beginPath();
    q.moveTo(16, 62);
    q.quadraticCurveTo(50, 26, 84, 62);
    q.fill();
    q.fillStyle = 'rgba(150,186,230,.75)';
    q.fillRect(22, 62, 56, 68);
    q.strokeStyle = '#1b2650';
    for (const x of [22, 50, 78]) {
      q.beginPath();
      q.moveTo(x, 62);
      q.lineTo(x, 130);
      q.stroke();
    }
    q.fillStyle = '#1b2650';
    q.beginPath();
    q.roundRect(14, 128, 72, 16, 5);
    q.fill();
  });
const lightFrag = /* glsl */ `uniform float uA; varying vec2 vUv; void main(){ float r = length(vUv - .5) * 2., a = (pow(max(0., 1. - r), 2.4) * .8 + exp(-r * r * 70.) * .9) * uA; gl_FragColor = vec4(vec3(1., .78, .38) * a, a * .5); }`;
const crabFrag = /* glsl */ `uniform float uUp, uLid, uX; varying vec2 vUv; void main(){ vec2 p = (vUv - .5) * vec2(40., 28.); p.y += (1. - uUp) * 24.; p.x -= uX; vec4 o = vec4(0.); float b = length(p * vec2(.115, .19) + vec2(0., .95)) ; o = mix(o, vec4(.42, .40, .74, 1.), smoothstep(1.03, .97, b)); for (int i = 0; i < 2; i++) { vec2 c = vec2(i == 0 ? -3.6 : 3.6, 3.2); float st = smoothstep(1.1, .7, abs(p.x - c.x * .92)) * step(-3., p.y) * step(p.y, 3.); o = mix(o, vec4(.46, .44, .80, 1.), st); vec2 q = p - c; float e = length(q); o = mix(o, vec4(.09, .10, .28, 1.), smoothstep(3.5, 3.1, e)); vec3 w = vec3(1., .86, .5); w = mix(w, vec3(.07, .05, .16), smoothstep(1.75, 1.45, length(q - vec2(uX * .1, 0.)))); w = mix(w, vec3(1.), smoothstep(.75, .5, length(q - vec2(-.8, .8)))); w = mix(w, vec3(.46, .44, .80), step(3. - 6. * uLid, q.y)); o = mix(o, vec4(w, 1.), smoothstep(2.9, 2.6, e)); }
  vec2 h = vUv - .5; o *= smoothstep(.5, .42, length(h * vec2(1., 1.05))) * step(-.46, h.y); gl_FragColor = vec4(o.rgb * o.a, o.a); }`;
class Guests {
  constructor(mesh, S) {
    this.all = [];
    const put = (w, h, frag, u, o) => {
        const m = mesh(w, h, frag, u, o);
        this.all.push(m);
        return m;
      },
      pic = (t, w, h, o) => put(w, h, picFrag, { map: { value: t } }, o);
    void S;
    this.crab = put(40, 28, crabFrag, { uUp: { value: 0 }, uLid: { value: 0 }, uX: { value: 0 } }, 42.52);
    this.lamp = pic(lampPic(), 11, 17.6, 42.53);
    this.lamp.geometry.translate(0, -8.8, 0);
    this.light = put(150, 150, lightFrag, { uA: { value: 0 } }, 42.84);
    this.bell = pic(bellPic(), 13, 15.2, 42.53);
    this.bell.geometry.translate(0, -7, 0);
    const k = 0.13;
    this.wingF = pic(wingPic(true), 150 * k, 190 * k, 42.85);
    this.sit = pic(gullPic(true), 260 * k, 170 * k, 42.86);
    this.fly = pic(gullPic(false), 260 * k, 170 * k, 42.86);
    this.fold = pic(foldPic(), 190 * k * 0.82, 90 * k * 0.82, 42.87);
    this.wing = pic(wingPic(false), 150 * k, 190 * k, 42.87);
    for (const w of [this.wing, this.wingF]) w.geometry.translate(5, 95 * k, 0);
    this.ring = 0;
    this.air = -1;
    this.glow = 0.12;
    this.pos = [0, 0];
    this.face = 1;
  }
  call() {
    this.ring = 3.2;
    this.leave();
  }
  leave() {
    if (this.air < 0) {
      this.air = 0;
      this.home = 0;
    }
  }
  update(t, dt, B, H, rot, up, grip) {
    const put = (m, x, y) => {
      const p = B([x - WRECK.w / 2, y - WRECK.line, 0]);
      m.position.set(H.x + p[0], -(H.y + p[1]), 0);
      return p;
    };
    // the bell swings by itself a little with the waves, and rings when somebody taps the boat
    this.ring = Math.max(0, this.ring - dt);
    put(this.bell, 222, 117);
    this.bell.rotation.z = -rot * 0.4 + Math.sin(t * 1.3) * 0.08 + Math.sin(t * 9.5) * 0.75 * smooth(0, 2.6, this.ring);
    put(this.lamp, 126, 93);
    this.lamp.rotation.z = Math.sin(t * 1.1) * 0.12 + rot;
    const want = Math.max(0.1, up, smooth(0, 0.6, this.ring));
    this.glow += (want - this.glow) * Math.min(1, dt * 1.6 + (dt ? 0 : 1));
    this.light.position.set(this.lamp.position.x + Math.sin(this.lamp.rotation.z) * 11, this.lamp.position.y - 11, 0);
    this.light.material.uniforms.uA.value = this.glow * (0.9 + 0.1 * Math.sin(t * 7.1) * Math.sin(t * 2.3));
    // the crab looks out of the hole while it is quiet
    {
      const u = this.crab.material.uniforms,
        q = t % 17,
        a = smooth(2, 3, q) * (1 - smooth(11, 11.6, q)) * (1 - smooth(0.05, 0.3, grip)) * (this.ring > 0 ? 0 : 1);
      u.uUp.value += (a - u.uUp.value) * Math.min(1, dt * 6 + (dt ? 0 : 1));
      put(this.crab, 121, 201);
      this.crab.rotation.z = -rot;
      u.uX.value = Math.sin(t * 0.7) * 3.4;
      const l = (t % 3.1) / 0.24;
      u.uLid.value = l < 1 ? Math.sin(l * Math.PI) : 0;
      this.crab.visible = u.uUp.value > 0.02;
    }
    // the gull: sits, looks about; when the kraken comes or the bell rings it takes off, sails round the mast and settles again
    if (up > 0.25 && this.air < 0 && grip < 0.02 && !this.seen) {
      this.leave();
      this.seen = true;
    }
    if (up < 0.05) this.seen = false;
    const seat = B([264 - WRECK.w / 2, 86 - WRECK.line, 0]),
      sx = H.x + seat[0],
      sy = H.y + seat[1],
      k = this.air >= 0;
    let flap = 0,
      tilt = 0;
    if (k) {
      this.air += dt;
      const calm = up < 0.12 || this.air > 26,
        round = 9.5,
        a = (this.air / round) * 6.283,
        out = smooth(0, 2.6, this.air);
      if (calm && this.air > 8 && !this.home) this.home = this.air;
      const back = this.home ? smooth(this.home, this.home + 3.2, this.air) : 0,
        cx = H.x + 10 + Math.cos(a - 0.6) * 230,
        cy = H.y - 292 - Math.sin(a * 2) * 26 + Math.sin(a - 0.6) * 34,
        e = out * (1 - back),
        x = lerp(sx, cx, e),
        y = lerp(sy, cy, e) - Math.sin(Math.PI * back) * 24;
      const vx = x - this.pos[0];
      if (dt && Math.abs(vx) > 0.05) this.face = vx > 0 ? -1 : 1;
      this.pos = [x, y];
      const glide = smooth(0.2, 0.7, Math.sin(this.air * 0.9)) * out * (1 - back);
      flap = 0.25 + Math.sin(this.air * 11) * (1 - glide * 0.85);
      tilt = this.face * (0.1 - 0.16 * (1 - out));
      if (this.home && this.air > this.home + 3.25) {
        this.air = -1;
        this.home = 0;
        this.face = 1;
      }
    } else this.pos = [sx, sy + Math.abs(Math.sin(t * 0.8)) * 0.4];
    const [x, y] = this.pos,
      f = this.face,
      on = this.air >= 0;
    for (const m of [this.wing, this.wingF, this.fly]) m.visible = on;
    this.sit.visible = this.fold.visible = !on;
    for (const m of [this.sit, this.fly]) {
      m.position.set(x, -y, 0);
      m.scale.x = f;
      m.rotation.z = on ? tilt : -rot + Math.sin(t * 0.6) * 0.03;
    }
    this.fold.position.set(x + 3.6 * f, -y - 0.2, 0);
    this.fold.rotation.z = -0.28 * f - rot;
    this.fold.scale.x = f;
    const w = flap >= 0 ? Math.max(0.14, flap) : Math.min(-0.14, flap * 0.7);
    this.wing.position.set(x + 0.5 * f, -y + 2, 0);
    this.wing.scale.set(f, w, 1);
    this.wingF.position.set(x - 2 * f, -y + 3.4, 0);
    this.wingF.scale.set(f * 0.92, w * 0.94, 1);
    this.wing.rotation.z = this.wingF.rotation.z = tilt;
  }
}
const CYCLE = 52; // seconds: 0 down, 9 up, 18 grip, 36 let go, 46 down
export class Kraken {
  constructor(scene, S, X, start) {
    this.S = S;
    const mesh = (w, h, frag, u, order) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        premult(
          new THREE.ShaderMaterial({ vertexShader: plainVert, fragmentShader: frag, uniforms: { uTime: S.uTime, uIl: S.uIl, ...u } }),
        ),
      );
      m.renderOrder = order;
      scene.add(m);
      return m;
    };
    this.p = start ?? 7;
    this.poke = 0;
    this.sq = 0;
    this.all = [];
    STACKS.forEach((s, i) => {
      const m = mesh(s.w, s.h, picFrag, { map: { value: X['stack' + i] } }, 41.4 + i * 0.01);
      m.position.set(s.x, -(s.y - s.h / 2 + 26), 0);
    });
    this.lurk = mesh(560, 170, lurkFrag, { uA: { value: 1 }, uEye: { value: 1 } }, 42.1);
    this.lurk.position.set(HOME.x + HEAD.x - 60, -(HOME.y + 26), 0);
    this.head = mesh(
      HEAD.w,
      HEAD.h,
      headFrag,
      { uWater: { value: HOME.y + HEAD.y }, uLid: { value: 0.2 }, uSq: { value: 0 }, uLook: { value: new THREE.Vector2() } },
      42.33,
    );
    this.refl = mesh(WRECK.w, 150, reflFrag, { map: { value: X.wreck } }, 42.45);
    this.boat = mesh(WRECK.w, WRECK.h, boatFrag, { map: { value: X.wreck }, uWater: { value: HOME.y } }, 42.5);
    this.rings = [
      [0, 6, 470, 92, 42.48],
      ...ARMS.map((a) => [a.at[0], SEA0 + a.at[1] * TILT, a.wid * 6.4, a.wid * 1.9, a.at[1] > 0 ? 42.62 : a.order + 0.02]),
      [HEAD.x, HEAD.y + 3, 330, 62, 42.34],
      ...ARMS.filter((a) => a.tail).map((a) => [a.tail[0], SEA0 + a.tail[1] * TILT, 92, 26, 42.63]),
    ].map(([x, y, w, h, o], i) => {
      const m = mesh(w, h, ringFrag, { uA: { value: 0 }, uPh: { value: i * 0.37 } }, o);
      m.position.set(HOME.x + x, -(HOME.y + y), 0);
      return m;
    });
    this.hold = { value: new THREE.Vector4() };
    this.arms = ARMS.map((o) => new Arm(scene, o, S, X, this.hold));
    this.guests = new Guests(mesh, S);
    this.wait = -1;
    this.meshes = [...this.guests.all, this.lurk, this.head, this.refl, this.boat, ...this.rings, ...this.arms.flatMap((a) => a.all)];
    const R = rnd(9);
    {
      const n = 16,
        g = new THREE.BufferGeometry();
      this.bub = Array.from({ length: n }, () => [R() * 2 - 1, R(), 0.5 + R()]);
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      this.bubbles = new THREE.Points(
        g,
        premult(
          new THREE.ShaderMaterial({
            uniforms: { uPx: { value: 1 } },
            vertexShader:
              'uniform float uPx; varying float vA; void main(){ vA = position.z; gl_PointSize = (3. + 7. * position.z) * uPx; gl_Position = projectionMatrix * viewMatrix * vec4(position.xy, 0., 1.); }',
            fragmentShader:
              'varying float vA; void main(){ float r = length(gl_PointCoord - .5) * 2.; float a = (smoothstep(1., .8, r) * .25 + smoothstep(.22, 0., abs(r - .8)) * .7) * vA; gl_FragColor = vec4(vec3(.8, .93, 1.) * a, a); }',
          }),
        ),
      );
      this.bubbles.frustumCulled = false;
      this.bubbles.renderOrder = 42.8;
      scene.add(this.bubbles);
      this.meshes.push(this.bubbles);
    }
    this.on = true;
  }
  get rise() {
    return smooth(9, 14, this.p) * (1 - smooth(43, 48, this.p));
  }
  get grip() {
    return smooth(18, 27, this.p) * (1 - smooth(35.5, 42.5, this.p));
  }
  tap(x, y) {
    const X = x - HOME.x,
      Y = y - HOME.y;
    if (X < -230 || X > 440 || Y < -260 || Y > 110) return false;
    if (X < 172 && this.rise <= 0.5) {
      this.guests.call();
      if (this.wait < 0 && (this.p < 9 || this.p > 47)) this.wait = 1.7;
      return true;
    }
    if (this.rise > 0.5) {
      this.sq = 1;
      if (this.p < 35.5) {
        const g = this.grip,
          u = this.rise;
        this.p = g > 0.01 ? 35.5 : 43;
        while (this.p < 52 && (g > 0.01 ? this.grip > g : this.rise > u)) this.p += 0.02;
      }
    } else if (this.p < 9 || this.p > 47) this.p = 9;
    return true;
  }
  update(t, dt, v, moon, px) {
    const on = v.x0 < HOME.x + 620 && v.x0 + v.w > HOME.x - 420;
    if (on !== this.on) {
      this.on = on;
      for (const m of this.meshes) m.visible = on;
      if (on && this.rise < 0.1) this.p = 7;
    }
    if (!on) return;
    this.p = (this.p + dt) % CYCLE;
    if (this.wait >= 0) {
      this.wait -= dt;
      if (this.wait < 0) this.p = 9;
    }
    const up = this.rise,
      g = this.grip,
      tug = g * (0.5 + 0.5 * Math.sin(t * 1.15)),
      H = HOME;
    this.sq = Math.max(0, this.sq - dt * 1.4);
    // the boat bobs; the kraken pulls it over and lets it swing back
    const rot = -0.045 + Math.sin(t * 0.72) * 0.022 + tug * 0.085 - g * 0.03,
      by = H.y + Math.sin(t * 0.95) * 3.2 + g * 9 + tug * 5,
      bx = H.x + Math.sin(t * 0.31) * 4 + g * Math.sin(t * 1.15) * 5,
      cs = Math.cos(rot),
      sn = Math.sin(rot),
      oy = WRECK.line - WRECK.h / 2;
    this.boat.position.set(bx + sn * -oy * -1, -(by - oy * cs), 0);
    this.boat.rotation.z = -rot;
    this.boat.material.uniforms.uWater.value = H.y + 4;
    this.refl.position.set(bx, -(H.y + 84), 0);
    this.hold.value.set(this.boat.position.x, this.boat.position.y, Math.cos(-rot), Math.sin(-rot));
    const B = ([x, y, z]) => [bx - H.x + x * cs - y * sn, by - H.y + x * sn + y * cs, z]; // boat units to the kraken's space
    this.guests.update(t, dt, B, H, rot, up, g);
    // head and eyes: they follow the boat, the moon, and now and then you
    const hy = lerp(150, -38, up) + Math.sin(t * 0.9 + 1) * 4 * up + this.sq * 16;
    this.head.position.set(H.x + HEAD.x + Math.sin(t * 0.4) * 6, -(H.y + HEAD.y + hy - HEAD.h * 0.12), 0);
    this.head.rotation.z = Math.sin(t * 0.5) * 0.035;
    this.head.visible = up > 0.02;
    const U = this.head.material.uniforms,
      k = (t * 0.21) % 1,
      look = g > 0.3 || k < 0.42 ? [-0.95, -0.12] : k < 0.72 ? [clamp((moon[0] - H.x - HEAD.x) / 600, -1, 1), 0.7] : [0, -0.1];
    this.look = this.look || [0, 0];
    for (const i of [0, 1]) this.look[i] += (look[i] - this.look[i]) * Math.min(1, dt * 3 + (dt ? 0 : 1));
    U.uLook.value.set(this.look[0], this.look[1]);
    const bl = (t % 4.7) / 0.32;
    U.uLid.value = Math.max(0.14 + 0.1 * Math.sin(t * 0.4) + 0.3 * (1 - up), bl < 1 ? Math.sin(bl * Math.PI) : 0, smooth(0, 0.35, this.sq));
    U.uSq.value = this.sq + 0.25 * Math.sin(t * 1.3);
    const lu = this.lurk.material.uniforms;
    lu.uA.value = 0.9 - 0.45 * up;
    lu.uEye.value = (1 - smooth(0, 0.4, up)) * (0.55 + 0.45 * Math.sin(t * 0.9)) * (bl < 1 ? 0.1 : 1);
    this.lurk.position.x = H.x + HEAD.x - 60 + Math.sin(t * 0.17) * 40 * (1 - up);
    // arms
    ARMS.forEach((o, i) => {
      const wid = o.wid * (1 + 0.03 * Math.sin(t * 2 + i)),
        lead = i === 4 && up < 0.05 ? 0.42 * smooth(2.5, 4, this.p) * (1 - smooth(6.5, 8, this.p)) : 0,
        u = Math.max(lead, clamp(up * (1 + o.late) - o.late)),
        ring = this.rings[i + 1].material.uniforms.uA;
      ring.value = smooth(0.12, 0.3, u) * 0.9;
      if (o.loop) {
        this.arms[i].set(
          o.loop.map(([x, y, z], j) => [x, y + (1 - up) * 46 + Math.sin(t * 0.9 + i * 2 + j) * 3 * (j % 4 ? 1 : 0), z]),
          null,
          0,
          u > 0.03 ? 1 : 0,
          wid,
          H,
        );
        return;
      }
      const q = o.grip ? clamp((g - o.late * 0.5) / 0.72) : 0,
        W = idle(o, t, i * 1.7, q),
        G = o.grip ? [W[0], W[1], ...o.grip.map(B)] : null;
      this.arms[i].set(W, G, q, u, wid, H);
      if (o.tail) this.rings[this.rings.length - (i ? 1 : 2)].material.uniforms.uA.value = smooth(0.85, 1, q) * 0.9;
    });
    this.rings[0].material.uniforms.uA.value = 0.55 + 0.35 * tug;
    this.rings[ARMS.length + 1].material.uniforms.uA.value = smooth(0.1, 0.4, up) * 0.9;
    {
      const P = this.bubbles.geometry.attributes.position,
        low = 1 - up * 0.75;
      this.bubbles.material.uniforms.uPx.value = px;
      this.bub.forEach(([a, b, s], i) => {
        const f = (t * 0.22 * s + b) % 1;
        P.setXYZ(
          i,
          H.x + HEAD.x - 40 + a * 90 + Math.sin(t * 2 + i) * 3,
          -(H.y + 40 - f * 44),
          Math.sin(f * Math.PI) * low * (0.4 + 0.6 * s),
        );
      });
      P.needsUpdate = true;
    }
    // the sixth evening (balloons.js): only the boat is there, or nothing at all
    if (this.only) for (const m of this.meshes) m.visible = this.only === 'boat' && (m === this.boat || m === this.refl || m === this.rings[0]);
  }
}
