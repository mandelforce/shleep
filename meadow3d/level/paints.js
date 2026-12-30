// The shaders of the level itself: ground, distance, sky, stars, mist, moonlight and shadows.
import { NOISE_GLSL } from './shaders.js';
import { HAND } from './hand.js';

export const vertSway = /* glsl */ `
uniform float uTime, uWind, uSway, uPh; varying vec2 vUv; varying vec2 vW;
void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); float h = uv.y * uv.y;
  w.x += (sin(uTime * .9 + uPh) + .45 * sin(uTime * 2.1 + uPh * 2.3)) * uSway * uWind * h; vW = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }`;
export const sprFrag = /* glsl */ `
uniform sampler2D map, uMapR; uniform float uA, uSide, uDual; varying vec2 vUv;
${HAND}
void main(){ float k, k2; vec4 c = painted(map, vUv, k); if (uDual > .5) c = mix(c, painted(uMapR, vUv, k2), uSide); gl_FragColor = vec4(min(c.rgb * k, vec3(c.a)), c.a) * uA; }`;
export const tileFrag = /* glsl */ `uniform sampler2D map; varying vec2 vUv; void main(){ gl_FragColor = texture2D(map, vUv); }`;
export const paintFrag = /* glsl */ `uniform sampler2D map; varying vec2 vUv;
${HAND}
void main(){ float k; vec4 c = painted(map, vUv, k); gl_FragColor = vec4(min(c.rgb * k, vec3(c.a)), c.a); }`;
// the distance takes the moonlight: silver on whatever hangs near the moon, blue dusk away from it
export const farFrag = /* glsl */ `uniform sampler2D map; uniform vec2 uMoon; uniform float uIl, uUp, uR, uK, uSide, uDual, uA; varying vec2 vUv; varying vec2 vW;
${HAND}
void main(){ float dab; vec4 c = painted(map, vUv, dab); if (c.a < .004) discard; c.rgb = min(c.rgb * dab, vec3(c.a)); float d = length((vW - uMoon) * vec2(1., 1.3)) / uR, g = exp(-d * .42), w = exp(-d * .16) * uUp, l = dot(c.rgb, vec3(.2, .5, .3)) / c.a;
  vec3 k = c.rgb * mix(1. - .30 * uK, 1.06, w); k += (vec3(.72, .78, .92) * smoothstep(.22, .8, l) * g * 1.25 + vec3(.10, .17, .28) * g) * uK * uIl * c.a; gl_FragColor = vec4(min(k, vec3(c.a)), c.a) * uA; }`;
// the painted cloud banks breathe: every place in them wanders a little round the spot where it was painted, slowly and out of step
// with its neighbours, the two rows in opposite ways. It is a function of the place in the painting, so tiles never part and
// the arrangement always comes back. uAir: middle of the tile, how far it drifts, phase, on
// what lies below uCut is hidden by the ground in front, so it is not drawn at all
export const tileVert = /* glsl */ `uniform float uCut, uTileH; varying vec2 vUv; varying vec2 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); if (w.y < uCut) { vUv.y += (uCut - w.y) / uTileH; w.y = uCut; } vW = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }`;
export const airVert = /* glsl */ `uniform vec4 uAir; uniform float uTime, uCut, uTileH; varying vec2 vUv; varying vec2 vW;
void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vec2 q = vec2(position.x + uAir.x, w.y); float t = uTime + uAir.z * 9.;
  float free = smoothstep(-585., -500., q.y); vec2 d = vec2(uAir.y * sin(t * .071 + uAir.z) + 7. * sin(q.x * .0052 + t * .11) + 3.5 * sin(q.x * .0113 - t * .083 + q.y * .006), 4.5 * sin(q.x * .0061 - t * .097 + 1.) + 2.5 * sin(q.x * .0127 + t * .127));
  w.xy += d * vec2(1., free) * uAir.w; if (w.y < uCut) { vUv.y += (uCut - w.y) / uTileH; w.y = uCut; } vW = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }`;
// the mist that keeps the far village out of reach: thick at its foot, thinning over the roofs, always slowly on the move
export const veilFrag = /* glsl */ `uniform float uTime, uDen; varying vec2 vUv; varying vec2 vW;
${NOISE_GLSL}
void main(){ vec2 e = (vUv - .5) * 2.; float side = smoothstep(1., .35, abs(e.x)), t = uTime * .012; vec2 p = vec2(vUv.x * 3.4, vUv.y * 2.2); float n = fbm(p + vec2(t, 0.) + vnoise(p * 1.7 - t * 1.4) * .8), up = smoothstep(1., .18, vUv.y + (n - .5) * .7), down = smoothstep(0., .22, vUv.y);
  float a = side * up * down * (.38 + .62 * smoothstep(.25, .75, n)) * uDen; a = min(a, .92); gl_FragColor = vec4(mix(vec3(.40, .60, .86), vec3(.60, .78, .95), n) * a, a); }`;
export const shadeFrag = /* glsl */ `
uniform vec4 uE; uniform vec4 uTop; uniform float uA, uDap;
${NOISE_GLSL} varying vec2 vUv; varying vec2 vW;
void main(){ float s = vUv.x * 3., top = s < 1. ? mix(uTop.x, uTop.y, s) : s < 2. ? mix(uTop.y, uTop.z, s - 1.) : mix(uTop.z, uTop.w, s - 2.); float r = length((vUv - .5) * 2.); float a = smoothstep(1., .25, r) * uA * smoothstep(0., 16., -vW.y - top - 1.);
  if (uDap > .5) { float n = vnoise(vec2(vW.x * .045, vW.y * .16)) * .65 + vnoise(vec2(vW.x * .11, vW.y * .34)) * .35; a *= mix(1.12, .25, smoothstep(.5, .74, n) * smoothstep(.1, .5, r)); } gl_FragColor = vec4(vec3(.01, .2, .2) * a, a); }`;
export const skyFrag = /* glsl */ `
uniform vec2 uMoon; uniform float uHor, uTopY, uR, uMw, uIl, uAsp, uHand; uniform sampler2D uStroke; varying vec2 vUv; varying vec2 vW;
${NOISE_GLSL}
void main(){
  float t = clamp((uHor + vW.y) / (uHor - uTopY), 0., 1.);                       // 0 at the horizon .. 1 at the top of the view
  vec3 a = vec3(.05, .36, .67), b = vec3(.008, .2, .45), c = vec3(.004, .115, .3), d = vec3(0., .06, .2);
  vec3 col = t < .25 ? mix(a, b, t / .25) : t < .6 ? mix(b, c, (t - .25) / .35) : mix(c, d, (t - .6) / .4);
  if (uMw > .01) { vec2 q = (vUv - vec2(.55, .66)) * vec2(uAsp, 1.); vec2 dir = normalize(vec2(1., .42)); float ac = dot(q, vec2(-dir.y, dir.x)), al = dot(q, dir);
    float n = fbm(vec2(al * 5., ac * 14.)), n2 = fbm(vec2(al * 13., ac * 34.) + 7.), band = exp(-ac * ac * 60.) * (.3 + .95 * n) * smoothstep(.1, .5, t);
    col += vec3(.42, .5, .86) * band * .36 * uMw; col *= 1. - smoothstep(.45, .72, n2) * exp(-ac * ac * 420.) * .35 * uMw; }
  if (uHand > .01) col *= 1. + (texture2D(uStroke, vUv * vec2(uAsp, 1.) * .8).b - .5) * .32 * uHand;
  float r = length(vW - uMoon), rim = max(r - uR * .98, 0.) / uR;
  col += vec3(.62, .74, 1.) * (exp(-rim * 5.) * .3 + exp(-rim * 1.3) * .16) * uIl;
  gl_FragColor = vec4(col + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 180., 1.);
}`;
export const starVert = /* glsl */ `
attribute vec3 aS; attribute vec3 aCol; uniform float uTime, uPx, uCam, uHorS; varying float vA, vBig; varying vec3 vC;
void main(){ float x = fract(position.x - uCam * (.4 + .6 * aS.x / 3.)), y = position.y; vBig = step(2.7, aS.x); vC = aCol;
  vA = (.6 + .4 * sin(uTime * (1. + fract(aS.y * 7.3) * 2.) + aS.y)) * aS.z * smoothstep(1., .55, y);
  gl_PointSize = aS.x * uPx * (vBig > .5 ? 7. : 2.); gl_Position = vec4(x * 2.04 - 1.02, 1. - y * uHorS * 2., 0., 1.); }`;
export const starFrag = /* glsl */ `
varying float vA, vBig; varying vec3 vC;
void main(){ vec2 d = abs(gl_PointCoord - .5) * 2.; float r = length(d), a;
  if (vBig > .5) { float s = pow(max(0., 1. - pow(d.x, .62) - pow(d.y, .62)), 1.) * 3.; a = clamp(s, 0., 1.) + exp(-r * r * 9.) * .22; } else a = smoothstep(1., .35, r);
  a *= vA; gl_FragColor = vec4(vC * a, a); }`;
export const mistFrag = /* glsl */ `
uniform float uTime, uDen; varying vec2 vUv; varying vec2 vW;
${NOISE_GLSL}
void main(){ float band = smoothstep(0., .45, vUv.y) * smoothstep(1., .5, vUv.y); if (uDen * band < .01) discard; vec2 p = vec2(vW.x * .0026, vW.y * .011); float t = uTime * .018;
  float n = fbm(p + vec2(t, 0.) + vnoise(p * 2. - t) * .7), a = smoothstep(.36, .85, n) * band * uDen * smoothstep(-4000., -3500., vW.x);
  gl_FragColor = vec4(mix(vec3(.45, .68, .86), vec3(.8, .92, 1.), n) * a, a); }`;

// moonlight on the land: a wide pool of light under the moon, the land away from it sinking into blue
export const washFrag = /* glsl */ `
uniform vec2 uMoon; uniform float uIl, uW, uHigh; varying vec2 vUv; varying vec2 vW;
${NOISE_GLSL}
void main(){ float d = (vW.x - uMoon.x) / uW, n = fbm(vW * vec2(.0011, .005) + 3.), g = exp(-d * d * 2.2) * (.55 + .9 * n) * uIl * (.45 + .55 * uHigh), top = smoothstep(1., .86, vUv.y), low = smoothstep(.62, .1, vUv.y);
  float dark = clamp((1. - g) * (.10 + .22 * low) + smoothstep(.45, .8, 1. - n) * .16, 0., .42) * top; vec3 lit = vec3(.60, .90, .88) * g * .15 * top * (1. - low * .6);
  gl_FragColor = vec4(vec3(.012, .10, .25) * dark + lit, dark); }`;
export const ringFrag =
  'uniform float uTime, uA; varying vec2 vUv; void main(){ float r = length(vUv - .5) * 2., p = fract(uTime * .45), a = smoothstep(.09, .0, abs(r - .42)) + smoothstep(.06, .0, abs(r - .42 - p * .5)) * (1. - p) * .8 + smoothstep(.42, .0, r) * .16; gl_FragColor = vec4(vec3(1., .93, .72) * a * uA, 0.); }';
