// The waterfall on the mountain at the right end of the level. A tap stops the water for a moment: the last of it runs down the
// rock, the cave's mouth lies open, and the view goes in. When the player comes out again the water comes back.
import * as THREE from 'three';
import { NOISE_GLSL } from './shaders.js';
import { FALL, MOUTH, HIGH } from './crag.js';
import { FL } from './climbplan.js';
import { FALL2 } from './cascade.js';
import { smooth } from './util.js';
const vert = /* glsl */ `varying vec2 vUv; varying vec2 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }`;
// uG: middle x, lip y, foot y (down); uH: half width at the lip and at the foot; uCut: water only between these two (0 lip .. 1 foot)
export const fallFrag = /* glsl */ `uniform float uTime, uHint; uniform vec3 uG; uniform vec2 uH, uCut; varying vec2 vUv; varying vec2 vW;
${NOISE_GLSL}
void main(){
  float y = -vW.y, v = (y - uG.y) / (uG.z - uG.y), t = uTime, x = vW.x - uG.x;
  float hw = mix(uH.x, uH.y, clamp(v, 0., 1.)) * (1. + .05 * sin(v * 9.) + .1 * smoothstep(.40, .46, v) * smoothstep(.72, .46, v)), u = x / hw, V = v + v * v * .5;
  float s1 = vnoise(vec2(u * 7. + 3., V * 3.2 - t * 1.25)), s2 = vnoise(vec2(u * 19. - 7., V * 5.5 - t * 1.9)), s3 = vnoise(vec2(u * 46., V * 8. - t * 2.7));
  float edge = 1. - smoothstep(.82, 1.02, abs(u) + (s2 - .5) * .3), body = edge * smoothstep(-.022, -.012, v - .02 * u * u) * smoothstep(1.05, .985, v);
  float strand = s1 * .45 + s2 * .35 + s3 * .2, thin = smoothstep(.24, .42, strand + .12 * smoothstep(.1, 0., v));
  vec3 c = mix(vec3(.23, .50, .72), vec3(.90, .97, 1.), smoothstep(.34, .66, strand)); c *= .93 + .12 * u * -1.; float a = body * mix(.72, .97, thin);
  // it breaks on a ledge halfway down
  float d = v - .425 - .05 * (vnoise(vec2(u * 2.6 + 9., 1.)) - .5) - .03 * (s2 - .5), l = smoothstep(-.012, .004, d) * smoothstep(.13, .0, d) * edge * uHint * (.35 + .9 * strand); c = mix(c, vec3(.96, .995, 1.), min(1., l)); a = max(a, min(.92, l));
  // smooth and dark where it bends over the lip, with one bright line
  float b = smoothstep(.05, -.01, v) * uHint * 2.; c = mix(c, vec3(.36, .64, .83), min(1., b) * .7); c += .3 * smoothstep(.012, .0, abs(v - .004 - .02 * u * u)) * step(.01, uHint);
  // what glimmers behind it
  vec2 m = vec2(x, y - ${(MOUTH.y - MOUTH.h * 0.42).toFixed(1)}) / vec2(${(MOUTH.w * 0.55).toFixed(1)}, ${(MOUTH.h * 0.55).toFixed(1)}); float g = exp(-dot(m, m) * 1.6) * uHint; c += vec3(1., .66, .26) * g * (.55 + .25 * sin(t * .9)) * (1. - .5 * strand);
  float rag = (s2 - .5) * .16, has = smoothstep(uCut.x - .05, uCut.x + .03, v + rag) * smoothstep(uCut.y + .05, uCut.y - .03, v + rag); a *= has;
  float dry = 1. - has, drip = smoothstep(.78, .86, vnoise(vec2(u * 15., 2.))) * smoothstep(.5, .75, vnoise(vec2(u * 15., v * 9. - t * 1.6))) * edge * step(0., v) * step(v, 1.) * dry; c = mix(c, vec3(.8, .94, 1.), drip); a = max(a, drip * .55);
  // foam and spray where it meets the basin
  float full = smoothstep(.75, 1.02, uCut.y) * smoothstep(1.05, .8, uCut.x), n = fbm(vec2(x * .03, y * .05 + t * .55)), f = smoothstep(1.35, .55, length(vec2(x / (uH.y * 1.32), (y - uG.z - 4.) / 19.)) + (n - .5) * .9) * full, sp = smoothstep(1., 0., length(vec2(x / (uH.y * 1.7), (y - uG.z + 30.) / 74.))) * smoothstep(.3, .75, fbm(vec2(x * .016 + t * .06, y * .02 + t * .22))) * .55 * full;
  c = mix(c, vec3(.93, .985, 1.), max(f, sp * (1. - a))); a = max(a, f * .95); a = a + sp * (1. - a); gl_FragColor = vec4(c * a, a);
}`;
export const water = (S, w, h, G, H, hint) => {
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
