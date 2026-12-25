// Shader pieces shared by everything in the level.

// Soft noise, worked out on the spot. Tried and dropped: reading it from a small texture (slower in our measurements, and other patterns).
export const NOISE_GLSL = /* glsl */ `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++){ s += a * vnoise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= .5; } return s; }`;

export const plainVert = /* glsl */ `
varying vec2 vUv; varying vec2 vW;
void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }`;
export const glowFrag = /* glsl */ `
uniform float uA; uniform vec3 uC; varying vec2 vUv;
void main(){ float r = length(vUv - .5) * 2.; float a = uA * (exp(-r * r * 9.) * .9 + exp(-r * r * 2.5) * .35) * smoothstep(1., .8, r);
  gl_FragColor = vec4(uC * a, a * .4); }`;
export const starVert = /* glsl */ `
attribute float aSize; attribute float aPh; attribute vec3 aCol; attribute float aX; uniform float uTime, uPx, uSkyOn; varying float vA; varying float vBig; varying vec3 vCol;
void main(){ vA = (.55 + .45 * sin(uTime * (1.2 + fract(aPh * 7.3) * 2.) + aPh)) * mix(1. - aX, 1., uSkyOn); vCol = mix(vec3(.93, .95, 1.), aCol, uSkyOn);
  vBig = step(3.2, aSize); gl_PointSize = aSize * uPx * (vBig > .5 ? 4. : 2.); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }`;
export const starFrag = /* glsl */ `
uniform float uFade; varying float vA; varying float vBig; varying vec3 vCol;
void main(){ vec2 d = gl_PointCoord - .5; float r = length(d) * 2.;
  float a = smoothstep(1., .3, r * (vBig > .5 ? 4. : 1.4));
  if (vBig > .5) a += (smoothstep(.06, 0., abs(d.x)) + smoothstep(.06, 0., abs(d.y))) * smoothstep(1., 0., r) * .6;
  a *= vA * uFade; gl_FragColor = vec4(vCol * a, a); }`;
export const flyVert = /* glsl */ `
attribute float aB; uniform float uPx; varying float vB;
void main(){ vB = aB; gl_PointSize = 34. * uPx; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }`;
export const flyFrag = /* glsl */ `
varying float vB;
void main(){ float r = length(gl_PointCoord - .5) * 2.; if (vB < .01) discard;
  float core = smoothstep(.16, .05, r), glow = exp(-r * r * 6.) * .75;
  vec3 col = vec3(1., .98, .82) * core + vec3(.95, .9, .35) * glow;
  float a = (core + glow * .5) * vB; gl_FragColor = vec4(col * vB, a); }`;
