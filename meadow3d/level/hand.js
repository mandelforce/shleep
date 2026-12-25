// Visible handwork, switched on in the settings: the drawing seen as gouache on paper. One tiling texture holds a field of
// overlapping brush strokes: red/green = the way from a point to the middle of the stroke that covers it, blue = the bristles'
// light and dark, alpha = paper grain. A layer that reads its picture at the stroke's middle comes out in dabs of paint. The shift is kept small so flowers, windows and faces stay themselves.
import * as THREE from 'three';
export const REACH = 8,
  SPAN = 1024; // farthest shift and size of the pattern, in world units
const rnd = (s) => () => {
  s = (s * 1664525 + 1013904223) >>> 0;
  return s / 4294967296;
};
export function strokeTexture() {
  const N = 1024,
    k = N / SPAN,
    D = new Uint8Array(N * N * 4),
    R = rnd(2718),
    W = (v) => ((v % N) + N) % N;
  const wave = (x, y) => Math.sin((x / N) * 12.566 + 1) * 0.5 + Math.sin((y / N) * 6.283 + (x / N) * 6.283) * 0.5; // slow turns of the brush, tiling
  const G = Float32Array.from({ length: 64 }, R),
    bristle = (v, s) => {
      const i = Math.floor(v),
        f = v - i;
      return G[(i * 7 + s) & 63] * (1 - f) + G[((i + 1) * 7 + s) & 63] * f;
    };
  const L = [];
  for (let i = 0; i < 5200; i++) L.push([(((i % 65) + R()) / 65) * N, ((Math.floor(i / 65) + R()) / 80) * N, R(), i]);
  L.sort((a, b) => a[2] - b[2]);
  for (const [cx, cy, , id] of L) {
    const a = wave(cx, cy) * 0.55 + (R() - 0.5) * 0.7,
      ca = Math.cos(a),
      sa = Math.sin(a),
      l = (17 + R() * 17) * k,
      w = (4.5 + R() * 4) * k,
      tint = (R() - 0.5) * 44,
      bx = Math.ceil(Math.abs(ca) * l + Math.abs(sa) * w),
      by = Math.ceil(Math.abs(sa) * l + Math.abs(ca) * w);
    for (let j = -by; j <= by; j++)
      for (let i = -bx; i <= bx; i++) {
        const u = (i * ca + j * sa) / l,
          v = (j * ca - i * sa) / w,
          b = bristle((v + 1) * 4.5, id);
        if (Math.abs(v) > 1 - 0.25 * u * u || u > 1 - 0.34 * b || u < -1 + 0.16 * b) continue;
        const q = (W(Math.round(cy) + j) * N + W(Math.round(cx) + i)) * 4,
          e = (t) => Math.max(0, Math.min(255, 127.5 + Math.max(-1, Math.min(1, ((t / k) * 0.7) / REACH)) * 127));
        D[q] = e(-i);
        D[q + 1] = e(-j);
        D[q + 2] = Math.max(0, Math.min(255, 128 + tint + (b - 0.5) * 40 * (0.6 + 0.4 * u) + (v > 0.62 ? 12 : v < -0.7 ? -14 : 0)));
      }
  }
  for (const [n, g] of [
    [128, 0.1],
    [512, 0.36],
    [1024, 0.62],
  ]) {
    const T = Float32Array.from({ length: n * n }, () => R() - 0.5),
      s = n / N;
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const x = i * s,
          y = j * s,
          a = Math.floor(x),
          b = Math.floor(y),
          f = x - a,
          h = y - b,
          A = (a + 1) % n,
          B = (b + 1) % n,
          t = (T[b * n + a] * (1 - f) + T[b * n + A] * f) * (1 - h) + (T[B * n + a] * (1 - f) + T[B * n + A] * f) * h,
          q = (j * N + i) * 4 + 3;
        D[q] = Math.max(0, Math.min(255, (n === 128 ? 128 : D[q]) + t * g * 255));
      }
  }
  const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
export const blankStroke = () => {
  const t = new THREE.DataTexture(new Uint8Array([128, 128, 128, 128]), 1, 1);
  t.needsUpdate = true;
  return t;
};
// uBox = the picture's left, lower edge, width and height in world units; uFine = size of the brush there (1 = full)
export const HAND = /* glsl */ `
uniform sampler2D uStroke; uniform float uHand, uFine; uniform vec4 uBox;
vec4 painted(sampler2D m, vec2 uv, out float dab){ dab = 1.; if (uHand < .01 || uFine < .01) return texture2D(m, uv); vec4 s = texture2D(uStroke, (uBox.xy + uv * uBox.zw) / (${SPAN}. * uFine));
  dab = 1. + (s.b - .5) * .55 * uHand; return texture2D(m, uv + (s.rg - .498) * vec2(.4, 1.) * ${REACH}. * uFine * uHand / uBox.zw); }
`;
// the paper itself, over everything
export const paperFrag = /* glsl */ `uniform sampler2D uStroke; uniform float uHand, uDpr; void main(){ float g = (texture2D(uStroke, gl_FragCoord.xy / (900. * uDpr)).a - .5) * uHand * .55; gl_FragColor = g < 0. ? vec4(0., .01, .04, 1.) * (-g * 1.1) : vec4(vec3(.8, .9, 1.) * g * .42, 0.); }`;
