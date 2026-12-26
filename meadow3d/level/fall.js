// The waterfall on the mountain at the right end of the level. A tap stops the water for a moment: the last of it runs down the
// rock, the cave's mouth lies open, and the view goes in. When the player comes out again the water comes back.
import * as THREE from 'three';
import { NOISE_GLSL } from './shaders.js';
import { FALL, MOUTH, HIGH } from './crag.js';
import { FL, ledges } from './climbplan.js';
import { FALL2 } from './cascade.js';
import { smooth } from './util.js';
const vert = /* glsl */ `varying vec2 vUv; varying vec2 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }`;
// uG: middle x, lip y, foot y (down); uH: half width at the lip and at the foot; uCut: water only between these two (0 lip .. 1 foot);
// uL: the two ledges it breaks on and the stone that parts it (across, half width); uM: the middle of the water above, between and below
// the ledges; uS: which ledge the stone lies on (climbplan.js, ledges)
export const fallFrag = /* glsl */ `uniform float uTime, uHint, uS; uniform vec3 uG, uM; uniform vec2 uH, uCut; uniform vec4 uL; varying vec2 vUv; varying vec2 vW;
${NOISE_GLSL}
float h1(float n){ return fract(sin(n * 12.99) * 43758.5); }
void main(){
  float len = uG.z - uG.y, W = uH.y, y = -vW.y - uG.y, v = y / len, x = vW.x - uG.x, t = uTime, sd = fract(uG.x * .137) * 9.;
  float ax = uL.x + .10 * W / len * sin(x * 3. / W + sd), bx = uL.y + .12 * W / len * sin(x * 2.6 / W + sd * 2.);     // the ledges are not level
  float s1 = smoothstep(ax - .006, ax + 34. / len, v), s2 = smoothstep(bx - .006, bx + 34. / len, v);
  // it leaves the lip narrow, and every ledge spreads it
  float hw = mix(mix(uH.x * (.92 - .10 * smoothstep(0., uL.x, v)), mix(uH.x, W, .55) * (1. - .07 * smoothstep(uL.x, uL.y, v)), s1), W * (1.02 - .05 * smoothstep(uL.y, 1., v)), s2);
  float cx = W * mix(mix(uM.x, uM.y, s1), uM.z, s2) * smoothstep(0., .12, v), X = x - cx;
  hw *= 1. + .10 * (vnoise(vec2(sign(X) * 3. + sd, y * .03 - t * .7)) - .5);
  float u = X / hw, au = abs(u);
  // how fast it is since the last ledge; the threads sway a little and grow longer the faster it falls
  float from = mix(mix(0., uL.x, step(ax, v)), uL.y, step(bx, v)) * len, dy = max(y - from, 0.), Y = 26. * log(1. + dy / 26.) + from * .37 + dy * .22;
  float Z = u * mix(uH.x, W, .6);                                                                  // threads spread with the water
  float sway = (vnoise(vec2(Z * .035 + sd, Y * .030 - t * .55)) - .5) * 9.;
  float n = vnoise(vec2((Z + sway) * .105 + sd, Y * .034 - t * .80)) * .62 + vnoise(vec2((Z + sway * .6) * .27 - sd, Y * .062 - t * 1.35)) * .38;
  float fresh = exp(-dy / (len * .10)) * step(ax, v), pale = n + .22 * fresh - .10 * au;                              // white where it has just struck a ledge
  // three tones of water, each with a clear but soft edge, as if painted
  vec3 c = mix(vec3(.20, .44, .76), vec3(.45, .71, .95), smoothstep(.36, .45, pale)); c = mix(c, vec3(.74, .89, 1.), smoothstep(.49, .56, pale)); c = mix(c, vec3(.96, .99, 1.), smoothstep(.62, .69, pale));
  c *= 1.03 - .13 * smoothstep(-.3, 1., u);
  // thin threads come loose at both sides, and the rock shows through further down
  float hem = .84 + .30 * (vnoise(vec2((Z + sway) * .16 + 7., Y * .03 - t * .6)) - .5), edge = 1. - smoothstep(hem - .05, hem + .05, au);
  float side = smoothstep(.60, .68, vnoise(vec2(Z * .33 + sd, Y * .02 - t * .5))) * smoothstep(1.16, .9, au) * step(.05, v);
  float gap = smoothstep(.30, .22, n) * smoothstep(.05, .5, dy / (len * .4)) * .75;
  // the stone in its middle: the water goes round it and closes again below
  float sy = mix(uL.x, uL.y, uS) * len, r = uL.w * W, sx = W * (mix(uM.y, uM.z, uS) + uL.z), py = y - sy + r * .55, open = r * .92 * (1. - smoothstep(0., r * 4.2, py)), dx = abs(x - sx + sway * .25);
  float stone = step(0., py) * (1. - smoothstep(open - 2.2, open + 1., dx)) + step(py, 0.) * (1. - smoothstep(.85, 1.05, length(vec2(dx, py * 1.5) / r)));
  float rim = smoothstep(4.5, .5, abs(dx - open - 1.5)) * step(-r * .2, py) * smoothstep(r * 4., r, py) * edge;
  float on = smoothstep(-3., 1., y - 1.6 * u * u) * smoothstep(len + 5., len - 2., y), body = max(edge, side * .75) * (1. - gap) * (1. - stone) * on;
  c = mix(c, vec3(.95, .99, 1.), rim * .8);
  // it bends over the lip smooth and dark, under one bright line
  float b = smoothstep(26., 0., y); c = mix(c, vec3(.33, .60, .88), b * .72); c += .32 * smoothstep(2.4, .4, abs(y - 3.5 - 1.6 * u * u));
  float a = body * mix(.80, .97, smoothstep(.3, .6, pale));
  // the light in the cave behind it
  vec2 m = vec2(x, -vW.y - ${(MOUTH.y - MOUTH.h * 0.42).toFixed(1)}) / vec2(${(MOUTH.w * 0.55).toFixed(1)}, ${(MOUTH.h * 0.55).toFixed(1)}); c += vec3(1., .66, .26) * exp(-dot(m, m) * 1.6) * uHint * (.55 + .25 * sin(t * .9)) * (1. - .6 * smoothstep(.4, .7, pale));
  // stopped by a tap, it runs out from above; drops go on falling
  float rag = (n - .5) * .16, has = smoothstep(uCut.x - .05, uCut.x + .03, v + rag) * smoothstep(uCut.y + .05, uCut.y - .03, v + rag); a *= has;
  if (has < .99) { float drip = smoothstep(.78, .86, vnoise(vec2(u * 15., 2.))) * smoothstep(.5, .75, vnoise(vec2(u * 15., v * 9. - t * 1.6))) * step(au, 1.) * step(0., v) * step(v, 1.) * (1. - has); c = mix(c, vec3(.8, .94, 1.), drip); a = max(a, drip * .55); }
  float full = smoothstep(.75, 1.02, uCut.y) * smoothstep(1.05, .8, uCut.x), fx = x - W * uM.z;
  if (full > .01 && y > len - W * 1.9) {
    // rings on the pool, spray in the air, and round heaps of foam that swell and sink where it lands
    float e = length(vec2(fx, (y - len - 3.) * 5.6)) / W, ring = smoothstep(.10, .02, abs(fract(e * 1.5 - t * .20) - .5)) * smoothstep(1.0, 1.25, e) * smoothstep(1.85, 1.35, e) * step(len - 1., y) * .55 * full;
    c = mix(c, vec3(.86, .96, 1.), ring * (1. - a)); a = max(a, ring);
    float sp = smoothstep(1., .1, length(vec2(fx / (W * 1.5), (y - len + W * .35) / (W * 1.25)))) * (.18 + .5 * smoothstep(.35, .75, fbm(vec2(x * 1.1 / W + t * .05, y * 1.3 / W + t * .16)))) * full;
    c = mix(c, vec3(.90, .97, 1.), sp * .7); a = a + sp * .8 * (1. - a);
    for (int i = 0; i < 11; i++) {
      float f = float(i), k = h1(f + sd), near = mod(f, 2.), px = (f / 10. - .5) * 2.25 * W, r0 = W * (.17 + .15 * k) * (1.12 - .5 * abs(f / 5. - 1.)) * (1. + .10 * sin(t * (.8 + .5 * k) + f * 2.4));
      vec2 q = vec2(fx - px - 1.5 * sin(t * .5 + f), y - len - 1. - W * .05 * near + r0 * .35) / r0; float d = length(q), o = smoothstep(1.04, .94, d) * smoothstep(.75, .55, q.y) * full; if (o < .01) continue;
      float lit = dot(q, vec2(-.45, -.8)); vec3 w = mix(vec3(.60, .79, .97), vec3(.985, 1., 1.), smoothstep(-.75, .15, lit));
      float tw = abs(fract(atan(q.y, q.x) / 6.2832 * (k < .5 ? 1. : -1.) + d * 1.25 + k) - .5); w = mix(w, vec3(.62, .81, .98), smoothstep(.10, .03, tw) * smoothstep(.78, .6, d) * step(.23, r0 / W) * .7);    // a curl in the large ones
      c = mix(c, w, o); a = max(a, o * .97);
    }
  }
  gl_FragColor = vec4(c * a, a);
}`;
// free: it falls clear of the rock, no ledges and no stone
export const water = (S, w, h, G, H, hint, free) => {
  const P = free ? { a: -0.5, b: 3, way: [0, 0, 0], stone: [0, 1, 0.01] } : ledges(G[0], G[1]);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: fallFrag,
      uniforms: {
        uTime: S.uTime,
        uHint: { value: hint },
        uG: { value: new THREE.Vector3(...G) },
        uH: { value: new THREE.Vector2(...H) },
        uL: { value: new THREE.Vector4(P.a, P.b, P.stone[0], P.stone[2]) },
        uM: { value: new THREE.Vector3(...P.way) },
        uS: { value: P.stone[1] },
        uCut: { value: new THREE.Vector2(-0.2, 1.3) },
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      premultipliedAlpha: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    }),
  );
  return m;
};

export const IN = 2.75; // seconds from the tap to the inside
export class Fall {
  constructor(scene, S) {
    this.m = water(S, 330, FALL.pool - FALL.lip + 90, [FALL.x, FALL.lip, FALL.pool], [FALL.half, FALL.foot], 0.5);
    this.m.position.set(FALL.x, -(FALL.lip + FALL.pool) / 2, 0);
    this.m.renderOrder = 41.3;
    scene.add(this.m);
    {
      const f = FALL2;
      this.m2 = water(S, 130, f.pool - f.lip + 90, [f.x, f.lip, f.pool], [f.half, f.foot], 0);
      this.m2.position.set(f.x, -(f.lip + f.pool) / 2, 0);
      this.m2.renderOrder = 40.05;
      scene.add(this.m2);
    }
    this.k = -1;
    this.back = -1;
    // the falls higher up
    this.high = [...HIGH, ...FL].map((f) => {
      const m = water(S, f.foot * 6, f.pool - f.lip + 90, [f.x, f.lip, f.pool], [f.half, f.foot], 0);
      m.position.set(f.x, -(f.lip + f.pool) / 2, 0);
      m.renderOrder = 40.05;
      scene.add(m);
      m.userData = f;
      return m;
    });
  }
  hit(x, y) {
    return Math.abs(x - FALL.x) < 96 && y > FALL.lip - 20 && y < FALL.pool + 40;
  }
  tap(x, y) {
    if (!this.hit(x, y)) return false;
    if (this.k < 0 && this.ready && this.ready()) {
      this.k = 0;
      this.back = -1;
      this.onOpen && this.onOpen();
    }
    return true;
  }
  come() {
    this.k = -1;
    this.back = 0;
  } // the player is outside again: let the water come back
  update(dt, see, see2, sees = () => true) {
    for (const m of this.high) m.visible = sees(m.userData);
    this.m.visible = see;
    this.m2.visible = see2;
    const c = this.m.material.uniforms.uCut.value;
    if (this.k >= 0) {
      this.k += dt;
      c.set(-0.2 + 1.5 * smooth(0, 1, this.k / 1.5) * Math.min(1, this.k), 1.3);
      if (this.k >= IN && !this.gone) {
        this.gone = true;
        this.onIn && this.onIn();
      }
    } else {
      this.gone = false;
      if (this.back >= 0) {
        this.back += dt;
        c.set(-0.2, -0.1 + 1.4 * Math.pow(Math.max(0, Math.min(1, (this.back - 0.9) / 1.1)), 1.6));
        if (this.back > 2.1) this.back = -1;
      } else c.set(-0.2, 1.3);
    }
  }
  get dark() {
    return this.k < 0 ? 0 : smooth(IN - 0.75, IN - 0.05, this.k);
  }
}
