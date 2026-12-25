// Small things everybody needs.
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
// chance that always falls the same way: rng(seed)() -> 0..1
export function rng(seed) {
  let a = seed >>> 0 || 1;
  const f = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.range = (a, b) => a + (b - a) * f();
  f.sym = (m) => (f() * 2 - 1) * m;
  return f;
}
// materials whose pictures already carry their alpha
export const premult = (m) => Object.assign(m, { transparent: true, depthTest: false, depthWrite: false, premultipliedAlpha: true });
