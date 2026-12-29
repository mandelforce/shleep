// The mouth of a sheep that speaks, painted onto its face: the same one on the flat sheep (sheep2d.js) and on the 3D one (sheep3d.js).
// While nobody speaks, both keep the small smile they are made with. What the mouth says comes from level/speech.js.
// Units are those of the head; (0, 0) is the middle of the smile.
export const SMILE = 10; // half as wide as this

// m = { open, wide, teeth, tongue, smile } as in level/speech.js. far 0..1: from afar everything is a little larger, or it would not be seen
export function shape({ open, wide, teeth, tongue, smile, slant = 0 }, far = 0) {
  const round = Math.max(0, -wide),
    h = open * 9.5 * (1 + 0.3 * far) * (1 + (0.5 - 0.4 * Math.min(1, open)) * round),
    w = SMILE * (1 + 0.24 * Math.max(0, wide) - 0.42 * round + 0.15 * open) * (1 + 0.15 * far);
  return { w, h, bend: smile * 5 * (w / SMILE) * (1 - 0.6 * round), jaw: h * 1.35, teeth, tongue, slant };
}
// uMouth: half its width, half its height, how far its corners go up, is it on; uIn: teeth, tongue, how much it slants
export const mouthUniforms = () => ({ uMouth: { value: [SMILE, 0, 5, 0] }, uIn: { value: [0, 0, 0] } });
export function setMouth(u, s) {
  const M = u.uMouth.value;
  M[3] = s ? 1 : 0;
  if (!s) return;
  M[0] = s.w;
  M[1] = s.h;
  M[2] = s.bend;
  u.uIn.value[0] = s.teeth;
  u.uIn.value[1] = s.tongue;
  u.uIn.value[2] = s.slant;
}
// mouth(q): colour and cover at the point q. The outline is as thick as the smile
export const MOUTH = /* glsl */ `uniform vec4 uMouth; uniform vec3 uIn;
float lens(vec2 q, vec2 r, float n){ vec2 a = abs(q) / r; float f = max(.05, pow(pow(a.x, n) + pow(a.y, n), 1. / n)); return (f - 1.) / max(1e-4, length(pow(a / f, vec2(n - 1.)) / r)); }
vec4 mouth(vec2 q){
  float px = max(1e-3, .7 * length(fwidth(q))), w = uMouth.x, h = uMouth.y, open = smoothstep(.3, 1.6, h);
  q.y += h * .6 - uIn.z * q.x - uMouth.z * min(1.4, q.x * q.x / (w * w));
  float n = mix(4., 2.1, smoothstep(0., 4., h)), rim = lens(q, vec2(w + 1.5, h + 1.5), n), hole = lens(q, vec2(w, max(h, .2)), n);
  vec3 c = vec3(.21, .075, .075);
  float t = lens(q + vec2(0., h * (1.05 - .3 * uIn.y)), vec2(w * .68, h * (.62 + .25 * uIn.y)), 2.);
  c = mix(c, vec3(.74, .37, .35), clamp(.5 - t / px, 0., 1.));
  c = mix(c, vec3(.95, .92, .85), clamp(.5 + (q.y - h * (1. - .62 * uIn.x)) / px, 0., 1.) * smoothstep(.15, .5, uIn.x));
  c = mix(vec3(.114, .078, .063), c, clamp(.5 - hole / px, 0., 1.) * open);
  return vec4(c, clamp(.5 - rim / px, 0., 1.)); }`;
