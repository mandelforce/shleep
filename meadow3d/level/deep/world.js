// The walk itself: a real 3D wood made of painted pictures standing on a painted floor. z runs into the wood.
// What the player sees is lit by up to eight lamps (the fireflies, then the telephone house); everything else is dark.
import { THREE, W, H, HOR, F, EYE, clamp, lerp, smooth, rnd, blend, art, GLOW } from './kit.js';
import { Sheep2D } from '../../sheep2d.js';
import { Arm, headFrag, ringFrag, plainVert, premult } from './kraken.js';
export const pathX = (z) => 34 * Math.sin((z * Math.PI * 2) / 900) + 13 * Math.sin((z * Math.PI * 2) / 300 + 1); // same line as in the baked floor
export const STEP = 230,
  HINT = 6 * STEP,
  LAKE = 1710,
  SHORE = LAKE + 372,
  HOUSE = 4300; // where the camera stops
const HD = 70000 / (870 - HOR); // distance of the house at its stop
const LIGHT = /* glsl */ `uniform vec3 uAmb, uFog, uWarm, uCold; uniform float uFogD, uHor, uPx; uniform vec4 uLp[8]; uniform vec4 uHl; varying vec3 vW; varying float vD;
vec3 fogAt(){ float y = (gl_FragCoord.y - uHor) / uPx; return uFog * mix(1., .34, smoothstep(40., 620., y)); }
vec3 lamps(){ vec3 L = uAmb * (vW.y > 60. ? mix(1., .72, clamp((vW.y - 60.) / 300., 0., 1.)) : 1.); for (int i = 0; i < 8; i++) { vec3 d = vW - uLp[i].xyz; d.z *= .8; float q = dot(d, d); L += uWarm * uLp[i].w * (1. / (1. + q / 1500.) - .02) * step(q, 60000.); } vec3 h = vW - uHl.xyz; h.z *= .7; L += uCold * uHl.w / (1. + dot(h, h) / 42000.); return L / (1. + .75 * max(vec3(0.), L - .9)); }
float fog(){ return 1. - exp(-pow(max(0., vD - 60.) / uFogD, 1.7)); }
float grain(){ return fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) / 255.; }`;
const vert =
  'varying vec2 vUv; varying vec3 vW; varying float vD; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.), v = viewMatrix * w; vW = vec3(w.x, w.y, -w.z); vD = -v.z; gl_Position = projectionMatrix * v; }';
const thing =
  LIGHT +
  'uniform sampler2D map; uniform float uSelf, uNearA; varying vec2 vUv; void main(){ vec4 t = texture2D(map, vUv); if (t.a < .004) discard; vec3 c = t.rgb * mix(lamps(), vec3(1.), uSelf); c = mix(c, fogAt() * t.a, fog() * (1. - uSelf * .6)); float k = uNearA > 1.5 ? smoothstep(230., 420., vD) : mix(1., smoothstep(46., 105., vD), uNearA); gl_FragColor = vec4(c + grain() * t.a, t.a) * k; }';
const sky = LIGHT + 'varying vec2 vUv; void main(){ vec3 c = fogAt(); gl_FragColor = vec4(c + grain(), 1.); }';
const water =
  LIGHT +
  /* glsl */ `uniform float uTime, uEyes; uniform vec4 uEye; varying vec2 vUv;
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 a = fract(sin(vec4(dot(i, vec2(1., 57.)), dot(i + vec2(1., 0.), vec2(1., 57.)), dot(i + vec2(0., 1.), vec2(1., 57.)), dot(i + 1., vec2(1., 57.)))) * 43758.5); return mix(mix(a.x, a.y, f.x), mix(a.z, a.w, f.x), f.y); }
void main(){ float e = vW.z - ${SHORE.toFixed(1)} - 12. * sin(vW.x * .021 + 1.) - 7. * sin(vW.x * .06) ; float a = smoothstep(0., 5., e); if (a < .01) discard; float d = clamp(e / 900., 0., 1.); vec3 c = mix(vec3(.10, .32, .50), vec3(.05, .17, .36), smoothstep(0., .3, d));
  float r = n(vec2(vW.x * .05, vW.z * .035 - uTime * .35) ) * .6 + n(vec2(vW.x * .11 + uTime * .2, vW.z * .09)) * .4; c *= .55 + .9 * r * r * 1.6; c += vec3(.30, .5, .62) * smoothstep(9., 0., e - 3. * sin(uTime * .8 + vW.x * .03)) * .5; c *= lamps() * 1.5 + .02;
  for (int i = 0; i < 2; i++) { float dx = (vW.x - (i == 0 ? uEye.x : uEye.y)) / (22. + 26. * r), dz = (vW.z - uEye.z) / 330.; c += vec3(1., .55, .14) * uEyes * exp(-dx * dx - dz * dz) * (.35 + r * 1.1); }
  c = mix(c, fogAt(), fog()); gl_FragColor = vec4(c + grain(), 1.) * a; }`;

export class World {
  constructor(r) {
    this.r = r;
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera();
    this.cam.matrixAutoUpdate = true;
    this.z = 0;
    this.x = 0;
    this.y = EYE;
    this.t = 0;
    this.u = {
      uAmb: { value: new THREE.Vector3() },
      uFog: { value: new THREE.Vector3() },
      uWarm: { value: new THREE.Vector3(1.12, 0.86, 0.46) },
      uCold: { value: new THREE.Vector3(0.62, 0.95, 1.12) },
      uFogD: { value: 620 },
      uHor: { value: 0 },
      uPx: { value: 1 },
      uLp: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) },
      uHl: { value: new THREE.Vector4(0, 0, -9999, 0) },
      uTime: { value: 0 },
    };
    this.mats = {};
    this.items = [];
    this.eyes = [];
    this.plants = [];
  }
  mat(name, self = 0, near = 1) {
    return (this.mats[name + self + near] ||= blend(
      new THREE.ShaderMaterial({
        vertexShader: vert,
        fragmentShader: thing,
        uniforms: {
          ...this.u,
          map: { value: typeof name === 'string' ? art.tex[name] : name },
          uSelf: { value: self },
          uNearA: { value: near },
        },
      }),
    ));
  }
  // a standing picture: x, foot height y, z; s = world units per picture unit; ax, ay = the foot inside the picture
  put(name, x, z, s, ax, ay, o = {}) {
    const [w, h] = art.sizes[name],
      g = new THREE.PlaneGeometry(w * s, h * s);
    g.translate((w / 2 - ax) * s * (o.flip ? -1 : 1), (ay - h / 2) * s, 0);
    if (o.flip) {
      const u = g.attributes.uv;
      for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i));
    }
    const m = new THREE.Mesh(g, o.mat || this.mat(name, o.self || 0, o.near ?? 1));
    m.position.set(x, o.y || 0, -z);
    m.renderOrder = -z + (o.up || 0);
    this.scene.add(m);
    m.z = z;
    this.items.push(m);
    return m;
  }
  // the same, but placed where it is seen on the sheet when the camera stands at z = stop: foot at (sx, sy)
  stand(name, stop, sx, sy, k, ax, ay, o) {
    const d = (F * EYE) / (sy - HOR),
      q = d / F;
    return this.put(name, this.camX(stop) + (sx - W / 2) * q, stop + d, k * q, ax, ay, o);
  }
  camX(z) {
    return pathX(z + 250) * 0.85 * (z < LAKE + 10 ? 1 - smooth(LAKE - 200, LAKE, z) * 0.6 : 0);
  }
  quad(m, w, h, order) {
    const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    q.renderOrder = order;
    q.frustumCulled = false;
    this.scene.add(q);
    return q;
  }
  // put together a piece per frame
  *build() {
    const R = rnd(12),
      S = this.scene,
      u = this.u;
    const back = this.quad(
      blend(
        new THREE.ShaderMaterial({
          vertexShader:
            'varying vec2 vUv; varying vec3 vW; varying float vD; void main(){ vUv = uv; vW = vec3(0.); vD = 0.; gl_Position = vec4(position.xy, 0., 1.); }',
          fragmentShader: sky,
          uniforms: u,
        }),
      ),
      2,
      2,
      -1e6,
    );
    // floor: one picture, laid end to end
    const floor = (z0, z1) => {
      const g = new THREE.PlaneGeometry(4000, z1 - z0, 4, 12);
      g.rotateX(-Math.PI / 2);
      g.translate(0, 0, -(z0 + z1) / 2);
      const p = g.attributes.position,
        v = g.attributes.uv;
      for (let i = 0; i < p.count; i++) v.setXY(i, (p.getX(i) + 500) / 1000, -p.getZ(i) / 900);
      const m = new THREE.Mesh(g, this.mat('floor', 0, 0));
      m.renderOrder = -1e5;
      m.frustumCulled = false;
      S.add(m);
      return m;
    };
    floor(-300, 2300);
    floor(3900, 5900);
    this.eye = { value: new THREE.Vector4(0, 0, SHORE, 0) };
    this.uEyes = { value: 0 };
    {
      const g = new THREE.PlaneGeometry(4000, 1500, 1, 1);
      g.rotateX(-Math.PI / 2);
      g.translate(0, 0, -(SHORE - 40 + 750));
      this.lake = new THREE.Mesh(
        g,
        blend(
          new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: water, uniforms: { ...u, uEye: this.eye, uEyes: this.uEyes } }),
        ),
      );
      this.lake.renderOrder = -9e4;
      this.lake.frustumCulled = false;
      S.add(this.lake);
    }
    // the wood on both sides of the path
    const kinds = [0, 1, 2, 3, 4, 5],
      side = (z, d, s) => pathX(z) + s * d;
    let last = -1;
    const wood = (z0, z1, free) => {
      let s = 1;
      for (let z = z0; z < z1; z += 34 + R() * 40) {
        s = R() < 0.82 ? -s : s;
        let k;
        do k = kinds[Math.floor(R() * 6)];
        while (k === last);
        last = k;
        const d = R() < 0.34 ? 78 + R() * 34 : 120 + R() * R() * 260,
          x = side(z, d, s);
        if (free && !free(x, z)) continue;
        const m = this.put('tree' + k, x, z, 0.5 + R() * 0.16, 320, 1110, { flip: R() < 0.5 }),
          gap = z % STEP;
        if (z < LAKE && gap > 25 && gap < 125 && d < 190) m.aside = s * (215 - d);
        this.put('fern' + Math.floor(R() * 3), x + (R() - 0.5) * 50, z - 6 - R() * 10, 0.17 + R() * 0.1, 160, 206, { flip: R() < 0.5 });
      }
      for (let z = z0; z < z1; z += 62)
        for (const q of [-1, 1]) {
          const x = q * (335 + R() * 230);
          if (z0 < 3000 && z > LAKE - 60) continue;
          if (free && !free(x, z)) continue;
          this.put('stems' + (R() < 0.5 ? 0 : 1), x, z + R() * 40, 0.72 + R() * 0.2, 260, 1090, { flip: R() < 0.5, near: 2 });
          for (let i = 0; i < 5; i++)
            this.put(
              i % 2 ? 'fern' + Math.floor(R() * 3) : 'tuft' + (i >> 2),
              x + (i - 2) * 76 + R() * 30,
              z - 4 + R() * 3,
              i % 2 ? 0.26 + R() * 0.1 : 0.4,
              ...(i % 2 ? [160, 206] : [100, 86]),
              { flip: R() < 0.5 },
            );
        }
      for (let z = z0; z < z1; z += 15) {
        const q = R() < 0.5 ? -1 : 1,
          d = 40 + R() * R() * 230,
          x = side(z, d, q),
          deep = z / LAKE;
        if (free && !free(x, z)) continue;
        const a = R(),
          bells = a < 0.62 - 0.6 * clamp(deep) && z < 2000;
        if (d < (bells ? 68 : a < 0.78 ? 52 : 0)) continue;
        this.put(
          bells
            ? 'bells' + Math.floor(R() * 3)
            : a < 0.78
              ? 'tuft' + (R() < 0.5 ? 0 : 1)
              : a < 0.92
                ? 'fern' + Math.floor(R() * 3)
                : 'stone' + (R() < 0.5 ? 0 : 1),
          x + q * (a >= 0.92 ? 26 : 0),
          z,
          bells ? 0.2 + R() * 0.08 : a < 0.78 ? 0.16 + R() * 0.08 : a < 0.92 ? 0.13 + R() * 0.12 : 0.18 + R() * 0.16,
          ...(bells ? [180, 160] : a < 0.78 ? [100, 86] : a < 0.92 ? [160, 206] : [130, 148]),
          { flip: R() < 0.5 },
        );
      }
      for (let z = z0; z < Math.min(z1, z0 > 3000 ? 1e5 : LAKE + 110); z += 120)
        this.put('leaf' + (R() < 0.5 ? 0 : 1), (R() - 0.5) * 300, z + 7, 0.68, 600, 770, { y: 262 + R() * 60, flip: R() < 0.5 });
    };
    wood(130, SHORE - 60, (x, z) => {
      const d = z - HINT,
        q = W / 2 + ((x - this.camX(HINT)) * F) / d;
      if (d > 20 && d < 500 && (Math.abs(q - 190) < 105 || Math.abs(q - 446) < 80)) return false;
      if (z > LAKE + 12 && (Math.abs(x - this.camX(LAKE)) * F) / (z - LAKE) < 400) return false;
      return z < LAKE + 60 || Math.abs(x - this.camX(LAKE)) > 105 + (z - LAKE) * 0.5;
    });
    for (let i = 0; i < 26; i++)
      this.put('stems' + (i % 2), (i - 12.5) * 120 + R() * 60, SHORE + 760 + R() * 260, 0.9, 260, 1090, { flip: R() < 0.5 }); // the far shore
    for (let i = 0; i < 5; i++)
      this.put('leaf' + (i % 2), (i - 2) * 300, LAKE + 300 + i * 30, 0.7, 600, 770, {
        y: 100 + ((HOR - 225) * (300 + i * 30)) / F - Math.abs(i - 2) * 16,
      });
    for (const [x, y] of [
      [446, 884],
      [190, 868],
    ])
      for (let i = 0; i < 4; i++)
        this.stand(
          i % 2 ? 'tuft' + (i >> 1) : 'fern' + (i >> 1),
          HINT,
          x + (i - 1.5) * 22,
          y + 20 + i * 3,
          i % 2 ? 0.6 : 0.4,
          ...(i % 2 ? [100, 86] : [160, 206]),
          { flip: i > 1 },
        ); // at the feet of the two trunks that are none
    // glow plants along the way: they are lit where the player starts and out farther in
    [
      [-52, 236],
      [60, 330],
      [-58, 520],
      [56, 690],
      [-55, 905],
      [58, 1120],
      [-56, 1420],
    ].forEach(([d, z], i) => {
      const x = side(z, Math.abs(d), Math.sign(d)),
        a = this.put('plant0', x, z, 0.44, 40, 84),
        b = this.put('plant1', x, z, 0.44, 100, 155, { self: 1, up: 0.1, mat: this.mat('plant1', 1, 1).clone() });
      b.material.uniforms = { ...this.u, map: { value: art.tex.plant1 }, uSelf: { value: 1 }, uNearA: { value: 1 } };
      this.plants.push({ x, z, on: i < 2 ? 1 : 0, want: i < 2 ? 1 : 0, off: b });
    });
    // the telephone house and its queue, exactly as in the picture that was chosen
    const T = HOUSE,
      X0 = this.camX(T),
      free = (x, z) => {
        const d = z - T,
          sx = W / 2 + ((x - X0) * F) / d;
        return d > HD + 40 ? Math.abs(sx - 240) > 130 : false;
      };
    yield;
    for (const [n, x, y, k, fl] of [
      ['tree0', -22, 930, 0.92, 0],
      ['tree1', 640, 960, 0.8, 1],
      ['tree2', 40, 812, 0.42, 0],
      ['tree5', 476, 806, 0.45, 0],
      ['tree3', 104, 790, 0.34, 0],
      ['tree4', 590, 812, 0.36, 1],
    ])
      this.stand(n, T, x, y, k, 320, 1110, { flip: fl });
    for (const [n, x, y, k, a, b] of [
      ['stone0', 560, 1010, 0.5, 130, 148],
      ['stone1', 30, 1010, 0.42, 130, 148],
      ['fern0', 40, 1080, 1, 160, 206],
      ['fern1', 566, 1080, 1, 160, 206],
      ['fern2', 510, 962, 0.5, 160, 206],
      ['tuft0', 396, 900, 0.5, 100, 86],
      ['tuft1', 60, 890, 0.5, 100, 86],
      ['bells0', 470, 930, 0.34, 180, 160],
      ['bells1', 96, 1040, 0.5, 180, 160],
      ['tuft0', 420, 1060, 0.7, 100, 86],
    ])
      this.stand(n, T, x, y, k, a, b);
    yield;
    wood(T + HD + 60, T + 1500, free);
    for (const [x, d, y] of [
      [-190, 330, 250],
      [170, 420, 300],
      [-60, 700, 290],
      [160, 900, 280],
    ])
      this.put('leaf' + (d % 2), X0 + x, T + d, 0.62, 600, 770, { y });
    yield;
    this.house = this.stand('house', T, 232, 870, 1, 210, 326, { near: 0 });
    this.stand('queue', T, 0, 966, 1, -20, 136);
    this.stand('waiter', T, 128, 992, 1, 80, 124);
    this.dial = { x: this.house.position.x, y: ((870 - 760.5) * HD) / F, z: this.house.z };
    {
      const q = HD / F,
        at = (sx, sy) => [X0 + (sx - W / 2) * q, EYE - (sy - HOR) * q, -(this.house.z + 3)];
      this.pipeAt = (sx, sy, a) => [...at(sx, sy), a];
      const m = this.quad(this.mat('pipeh', 0.35, 0), W * q, H * q, -this.house.z - 2);
      m.position.set(...at(W / 2, H / 2));
      m.z = this.house.z;
      this.items.push(m);
      this.pipe = m;
      this.caps = ['capin', 'capout', 'capin'].map((n, i) => {
        const c = this.quad(this.mat(n, 1, 0), 260 * q, 260 * q, -this.house.z - 2.5);
        c.out = i === 1;
        return c;
      });
    }
    yield;
    yield;
    // a phone held sideways sees more to both sides: trees and ferns that frame the lake and the house there
    for (const [stop, L] of [
      [
        LAKE,
        [
          ['tree0', -300, 960, 0.95, 0],
          ['tree2', -520, 900, 0.72, 1],
          ['tree4', -170, 850, 0.5, 1],
          ['tree1', 905, 975, 0.95, 1],
          ['tree3', 770, 852, 0.5, 0],
          ['tree5', 1130, 890, 0.7, 0],
        ],
      ],
      [
        T,
        [
          ['tree1', -400, 970, 0.9, 0],
          ['tree4', -210, 850, 0.55, 0],
          ['tree3', -560, 850, 0.6, 1],
          ['tree2', 860, 900, 0.7, 1],
          ['tree0', 1090, 980, 0.9, 1],
          ['tree5', 1290, 860, 0.6, 0],
        ],
      ],
    ]) {
      for (const [n, x, y, k, fl] of L) {
        this.stand(n, stop, x, y, k, 320, 1110, { flip: fl });
        this.stand('fern' + (Math.abs(x) % 3), stop, x + 70, y + 14, k * 0.7, 160, 206);
        this.stand('tuft' + (Math.abs(x) % 2), stop, x - 80, y + 10, k * 0.8, 100, 86);
      }
      for (const x of [-330, 930]) this.stand('bells' + (stop === T ? 0 : 1), stop, x + (x < 0 ? 170 : -130), 985, 0.5, 180, 160);
    }
    // small lights
    const gm = (col) =>
      blend(
        new THREE.ShaderMaterial({
          vertexShader: vert,
          fragmentShader:
            'uniform sampler2D map; uniform vec4 uC; varying vec2 vUv; void main(){ float a = texture2D(map, vUv).a * uC.a; gl_FragColor = vec4(uC.rgb * a, a * .0); }',
          uniforms: { map: { value: GLOW }, uC: { value: new THREE.Vector4(...col, 1) } },
        }),
        true,
      );
    this.light = (size, col, order) => {
      const m = this.quad(gm(col), size, size, order);
      m.a = (v) => {
        m.material.uniforms.uC.value.w = v;
        m.visible = v > 0.004;
      };
      return m;
    };
    this.flies = Array.from({ length: 7 }, (_, i) => ({
      on: 1,
      out: -1,
      ph: i * 2.39,
      halo: this.light(30, [1, 0.8, 0.3], 0),
      core: this.light(9, [1, 0.96, 0.72], 0),
      p: [0, 0, 0],
    }));
    this.dots = Array.from({ length: 10 }, (_, i) => {
      const a = -Math.PI / 2 + 0.42 + i * 0.565,
        q = (HD / F) * 0.96,
        m = this.light(44 * q, [0.42, 0.9, 1], -this.house.z + 1);
      m.position.set(this.dial.x + Math.cos(a) * 72 * q, this.dial.y - Math.sin(a) * 72 * q, -this.house.z);
      m.lit = 0;
      m.a(0);
      return m;
    });
    this.halo = this.light(520, [0.3, 0.78, 0.95], -this.house.z - 1);
    this.halo.position.set(this.dial.x, this.dial.y + 20, -this.house.z - 2);
    this.halo.a(0);
    this.signG = this.light(260, [0.5, 0.9, 1], -this.house.z + 1);
    this.signG.position.set(this.dial.x, this.dial.y + (150 * HD) / F, -this.house.z);
    this.signG.scale.y = 0.4;
    this.signG.a(0);
    // the ring that says: tap here
    this.ring = this.quad(
      blend(
        new THREE.ShaderMaterial({
          vertexShader: vert,
          fragmentShader:
            'uniform float uTime, uA; varying vec2 vUv; void main(){ float r = length(vUv - .5) * 2., p = fract(uTime * .45), a = smoothstep(.09, .0, abs(r - .42)) + smoothstep(.06, .0, abs(r - .42 - p * .5)) * (1. - p) * .8 + smoothstep(.42, .0, r) * .16; gl_FragColor = vec4(vec3(1., .93, .72) * a * uA, 0.); }',
          uniforms: { uTime: u.uTime, uA: { value: 0 } },
        }),
        true,
      ),
      58,
      58,
      0,
    );
    this.ring.rotation.x = -Math.PI / 2;
    // eyes between the trunks, only when it is dark
    const eg = {
      vertexShader: vert,
      fragmentShader:
        'uniform float uA, uS, uL; varying vec2 vUv; void main(){ vec2 p = (vUv - .5) * vec2(5., 2.5); p.x = abs(p.x) - 1.25; float a = smoothstep(1., .9, length(p / vec2(1., max(.02, uS)))); float q = smoothstep(.46, .54, length(((vUv - .5) * vec2(5., 2.5) - vec2(sign(vUv.x - .5) * 1.25 + uL * .35, 0.)) / vec2(.85, 1.))); vec3 c = mix(vec3(.03, .05, .15), vec3(1., .84, .42), q); gl_FragColor = vec4(c, 1.) * a * uA; }',
    };
    for (let i = 0; i < 15; i++) {
      const z = 520 + i * 92 + R() * 50,
        s = i % 2 ? 1 : -1,
        k = 5 + R() * 7,
        m = this.quad(
          blend(new THREE.ShaderMaterial({ ...eg, uniforms: { uA: { value: 0 }, uS: { value: 1 }, uL: { value: 0 } } })),
          k * 2.6,
          k * 1.3,
          -z + 2,
        );
      m.position.set(side(z, 70 + R() * 110, s), 26 + R() * 90, -z);
      m.z = z;
      this.items.push(m);
      this.eyes.push({ m, next: R() * 5, gone: 0, look: R() * 2 - 1, ph: R() * 9 });
    }
    yield;
    this.sheep();
    yield;
    this.kraken();
    yield;
    this.fronts = [0, -1, 1].map((i) => {
      const m = this.quad(this.mat('front', 0, 0).clone(), 1, 1, 1e5);
      m.material.uniforms = { ...this.u, map: { value: art.tex.front }, uSelf: { value: 0 }, uNearA: { value: 0 } };
      m.side = i;
      return m;
    });
    this.items.sort((a, b) => a.z - b.z);
  }
  // ---- the player's sheep: the flat sheep of the level; it turns its back to us while it walks
  sheep() {
    const s = (this.sh = {
      m: new Sheep2D({}),
      rt: new THREE.WebGLRenderTarget(420, 380, { depthBuffer: false, generateMipmaps: false }),
      scene: new THREE.Scene(),
      cam: new THREE.OrthographicCamera(-287, 287, 430, -90, -2000, 2000),
      turn: 0,
      want: 0,
      step: 0,
      stride: 0,
      hop: -1,
      z: 289,
      x: 0,
      y: 0,
      blink: 2,
      shake: 0,
      look: [0, 0],
    });
    s.scene.add(s.m.root);
    s.scene.rotation.x = 0.07;
    const k = 38 / 410;
    s.q = this.quad(
      (this.mats.sheep = blend(
        new THREE.ShaderMaterial({
          vertexShader: vert,
          fragmentShader: thing,
          uniforms: { ...this.u, map: { value: s.rt.texture }, uSelf: { value: 0 }, uNearA: { value: 0 } },
        }),
      )),
      574 * k,
      520 * k,
      0,
    );
    s.k = k;
    s.shade = this.quad(
      blend(
        new THREE.ShaderMaterial({
          vertexShader: vert,
          fragmentShader:
            'uniform sampler2D map; uniform float uA; varying vec2 vUv; void main(){ float a = smoothstep(0., .5, texture2D(map, vUv).a) * uA; gl_FragColor = vec4(vec3(.01, .03, .1) * a, a); }',
          uniforms: { map: { value: GLOW }, uA: { value: 0.75 } },
        }),
      ),
      60,
      14,
      0,
    );
  }
  drawSheep(dt) {
    const s = this.sh,
      t = this.t;
    s.turn += (s.want - s.turn) * (1 - Math.exp(-dt * 7));
    s.blink -= dt;
    if (s.blink < -0.16) s.blink = 2 + ((t * 7.3) % 3);
    let up = 0,
      sq = 0,
      air = 0;
    if (s.hop >= 0) {
      s.hop += dt;
      const n = s.hop;
      if (n < 0.16) sq = (-0.14 * n) / 0.16;
      else if (n < 0.66) {
        const r = (n - 0.16) / 0.5;
        up = 4 * r * (1 - r) * 26;
        air = Math.sin(r * Math.PI);
        sq = 0.08 * (1 - r);
      } else if (n < 0.95) sq = -0.12 * (1 - (n - 0.66) / 0.29);
      else s.hop = -1;
    }
    const back = s.turn > 0.02,
      p = {
        yaw: s.turn * Math.PI * 0.93,
        tip: 0,
        roll: 0,
        squash: sq,
        step: s.step,
        stride: s.stride,
        air: air * 0.6,
        headYaw: 0,
        headTip: 0,
        look: s.look,
        shut: s.blink < 0 ? 1 : 0,
        ears: air * 0.6 + s.stride * 0.15 * Math.sin(s.step),
        t,
      };
    s.m.light(-0.45, 0.6, 0.67);
    if (back) s.m.pose(p);
    else s.m.poseFlat({ ...p, yaw: s.look[0] * 0.9 });
    const r = this.r;
    if (!this.dry) {
      r.setRenderTarget(s.rt);
      r.setClearColor(0, 0);
      r.clear();
      r.render(s.scene, s.cam);
      r.setRenderTarget(null);
    }
    const sx = s.x + Math.sin(t * 41) * s.shake;
    s.q.position.set(sx, (-90 + 260) * s.k + up + s.y, -s.z);
    s.q.renderOrder = -s.z;
    s.shade.position.set(sx + 2, 0.6, -s.z);
    s.shade.scale.setScalar(1 - up / 70);
    s.shade.renderOrder = -s.z - 0.1;
  }
  // ---- the Kraken: trunks that are arms, then the whole of it in the black lake. Drawn on a sheet of its own.
  kraken() {
    const K = (this.k = {
        S: { uIl: { value: 0.75 }, uTime: this.u.uTime },
        up: 0,
        arms: 0,
        reach: 0,
        lid: 0.95,
        look: [0, -0.5],
        dark: 1,
        slide: 0,
      }),
      sheet = (l, r, t, b) => {
        const k = 1.35,
          rt = new THREE.WebGLRenderTarget((r - l) * k, (b - t) * k, { samples: 4, generateMipmaps: false }),
          scene = new THREE.Scene(),
          cam = new THREE.OrthographicCamera(l, r, -t, -b, -100, 100);
        return { rt, scene, cam, at: [l, r, t, b] };
      };
    const spiral = (P, turn, r, n = 10, k = 0.86) => {
      const a = P[P.length - 2],
        b = P[P.length - 1];
      let h = Math.atan2(b[1] - a[1], b[0] - a[0]),
        [x, y, z = 0] = b,
        l = r;
      P = P.map(([p, q, w = 0]) => [p, q, w]);
      for (let i = 0; i < n; i++) {
        h += turn * 0.8;
        x += Math.cos(h) * l;
        y += Math.sin(h) * l;
        z += 1.5;
        l *= k;
        P.push([x, y, z]);
      }
      return P;
    };
    const mesh = (sc, w, h, frag, u, o) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        premult(new THREE.ShaderMaterial({ vertexShader: plainVert, fragmentShader: frag, uniforms: { ...K.S, ...u } })),
      );
      m.renderOrder = o;
      sc.add(m);
      return m;
    };
    const arm = (sh, o) => {
      const a = new Arm(sh.scene, { wid: o.wid, order: 3, flip: o.flip, loop: o.loop }, K.S, {}, null);
      a.d = o;
      a.idle = o.curl ? spiral(o.p, ...o.curl) : o.p.map(([x, y, z = 0]) => [x, y, z]);
      if (o.low) a.low = spiral(o.low, ...o.curl);
      if (!o.dry) {
        a.ring = mesh(sh.scene, o.wid * 6.4, o.wid * 1.9, ringFrag, { uA: { value: 0 }, uPh: { value: o.at[0] * 0.37 } }, 3.1);
        a.ring.position.set(o.at[0], -(o.at[1] + 8), 0);
      }
      return a;
    };
    const A = (this.kb = sheet(-150, W + 150, 190, 1010)),
      B = (this.kf = sheet(-150, W + 150, 190, 1010)),
      C = (this.kh = sheet(0, W, 0, H));
    K.headU = {
      uWater: { value: 778 },
      uLid: { value: 0.95 },
      uSq: { value: 0 },
      uLook: { value: new THREE.Vector2(0, -0.75) },
      uClip: { value: new THREE.Vector4(0, 0, 0, 0) },
    };
    K.head = mesh(A.scene, 700, 700, headFrag, K.headU, 1);
    K.hring = mesh(A.scene, 875, 168, ringFrag, { uA: { value: 0 }, uPh: { value: 0 } }, 2);
    K.hring.position.set(316, -778, 0);
    K.back = [
      {
        at: [118, 772],
        wid: 25,
        flip: 1,
        p: [
          [0, 60],
          [0, 0],
          [-22, -150],
          [-40, -300],
          [6, -450],
          [74, -500],
        ],
        curl: [1, 44, 10],
      },
      {
        at: [520, 778],
        wid: 27,
        flip: -1,
        p: [
          [0, 60],
          [0, 0],
          [26, -160],
          [34, -330],
          [-20, -470],
          [-92, -500],
        ],
        curl: [-1, 46, 10],
      },
      {
        at: [208, 792],
        wid: 18,
        flip: -1,
        p: [
          [0, 50],
          [0, 0],
          [-20, -70],
          [-58, -120],
          [-104, -110],
        ],
        curl: [-1, 26, 9],
      },
    ].map((o) => arm(A, o));
    K.front = [
      {
        at: [520, 866],
        wid: 25,
        flip: -1,
        p: [
          [0, 60],
          [0, 0],
          [14, -60],
          [-14, -112],
          [-80, -124],
          [-140, -86],
          [-168, -34],
        ],
        low: [
          [0, 60],
          [0, 0],
          [14, -80],
          [34, -170],
          [50, -250],
          [30, -312],
          [-14, -316],
        ],
        curl: [1, 17, 9],
        reach: 1,
      },
      {
        at: [60, 846],
        wid: 21,
        flip: 1,
        p: [
          [0, 50],
          [0, 0],
          [-12, -60],
          [14, -128],
          [62, -140],
        ],
        curl: [1, 30, 10],
      },
      {
        at: [566, 890],
        wid: 15,
        flip: -1,
        p: [
          [0, 40],
          [0, 0],
          [8, -50],
          [-12, -100],
          [-48, -104],
        ],
        curl: [-1, 20, 9],
      },
    ].map((o) => arm(B, o));
    K.hint = [
      {
        at: [446, 9884],
        wid: 27,
        flip: -1,
        loop: 1,
        dry: 1,
        p: [
          [0, 20],
          [4, -60],
          [14, -260],
          [-8, -480],
          [10, -700],
          [4, -960],
        ],
      },
      {
        at: [190, 9868],
        wid: 22,
        flip: 1,
        loop: 1,
        dry: 1,
        p: [
          [0, 20],
          [-4, -60],
          [-10, -240],
          [8, -480],
          [-6, -700],
          [4, -960],
        ],
      },
    ].map((o) => {
      o.p = o.p.map(([x, y]) => [x, y - 9000]).reverse(); // from the crown down, so that the tip is what leaves the ground last
      return arm(C, o);
    });
    const show = (sh, d, stop, lit) => {
      const q = d / F,
        [l, r, t, b] = sh.at,
        m = this.quad(
          blend(
            new THREE.ShaderMaterial(
              lit
                ? {
                    vertexShader: vert,
                    fragmentShader: thing.replace('* k; }', '* k * smoothstep(.69, .59, vUv.y); }'),
                    uniforms: { ...this.u, map: { value: sh.rt.texture }, uSelf: { value: 0.4 }, uNearA: { value: 1 } },
                  }
                : {
                    vertexShader: vert,
                    fragmentShader:
                      'uniform sampler2D map; uniform vec3 uK; varying vec2 vUv; void main(){ vec4 t = texture2D(map, vUv); gl_FragColor = vec4(t.rgb * uK, t.a); }',
                    uniforms: { map: { value: sh.rt.texture }, uK: { value: new THREE.Vector3() } },
                  },
            ),
          ),
          (r - l) * q,
          (b - t) * q,
          -stop - d,
        );
      m.position.set(this.camX(stop) + ((l + r) / 2 - W / 2) * q, EYE - ((t + b) / 2 - HOR) * q, -stop - d);
      m.visible = false;
      return m;
    };
    this.qh = show(C, 505, HINT, 1);
    this.qb = show(A, 900, LAKE);
    this.qf = show(B, 440, LAKE);
    this.kGlow = [217, 415].map((x) => {
      const m = this.light(400, [1, 0.62, 0.2], -LAKE - 899);
      m.position.set(this.camX(LAKE) + ((x - W / 2) * 900) / F, 0, -LAKE - 899);
      m.a(0);
      return m;
    });
    this.eye.value.set(this.kGlow[0].position.x, this.kGlow[1].position.x, SHORE + 60, 0);
  }
  drawKraken() {
    if (this.dry) return; // tests that only move the clock
    const K = this.k,
      r = this.r,
      t = this.t,
      put = (sh) => {
        r.setRenderTarget(sh.rt);
        r.setClearColor(0, 0);
        r.clear();
        r.render(sh.scene, sh.cam);
        r.setRenderTarget(null);
      },
      sway = (P, i, amt) =>
        P.map(([x, y, z], j) => {
          const k = j / P.length;
          return [x + Math.sin(t * 0.9 + i * 2 + k * 3) * amt * k * k, y + Math.cos(t * 0.7 + i * 1.7 + k * 2.4) * amt * 0.6 * k * k, z];
        });
    this.qh.visible = this.z > HINT - STEP * 2 && this.z < HINT + 420 && K.slide < 1;
    if (this.qh.visible) {
      K.hint.forEach((a, i) => {
        const s = clamp(K.slide * 1.25 - i * 0.25),
          e = s * s,
          g = smooth(0, 0.3, s),
          sg = i ? -1 : 1,
          w = sway(a.idle, i, 5 + 40 * Math.sin(Math.PI * s)).map(([x, y, z], j, L) => {
            const k = Math.max(0, j - L.length + 3) / 2;
            return [x - sg * g * 96 * k * k, y - g * (k > 0.9 ? 70 : 0), z];
          });
        a.o.loop = 1 - g;
        a.set(w, null, 0, 1, a.d.wid, { x: a.d.at[0] + (i ? -1 : 1) * 90 * e, y: a.d.at[1] - 900 * e });
      });
      put(this.kh);
    }
    const on = K.up > 0.001 && this.z > LAKE - 60 && this.z < LAKE + 60;
    this.qb.visible = this.qf.visible = on;
    const hy = 584 + (1 - K.up) * 300;
    this.uEyes.value = on ? K.glow * smooth(0.1, 0.6, K.up) : 0;
    this.kGlow.forEach((m) => {
      m.position.y = EYE - ((hy + 64 - HOR) * 900) / F;
      m.a(on ? 0.62 * K.glow * (1 - K.lid * 0.75) : 0);
    });
    if (!on) return;
    K.head.position.set(316 + Math.sin(t * 0.5) * 3, -hy - Math.sin(t * 0.8) * 4, 0);
    K.headU.uLid.value = K.lid;
    K.headU.uLook.value.set(...K.look);
    K.headU.uSq.value = Math.sin(t * 0.8) * 0.5;
    K.hring.material.uniforms.uA.value = 0.7 * smooth(0, 0.2, K.up);
    [...K.back, ...K.front].forEach((a, i) => {
      const up = clamp(K.arms * 1.6 - i * 0.12),
        P = a.low ? a.idle.map((q, j) => q.map((v, n) => lerp(a.low[j][n], v, smooth(0, 1, K.reach)))) : a.idle;
      a.set(sway(P, i, a.low ? 16 * (1 - K.reach) + 3 : 14), null, 0, smooth(0, 1, up), a.d.wid, {
        x: a.d.at[0],
        y: a.d.at[1] + (1 - smooth(0, 0.3, up)) * 40,
      });
      a.ring.material.uniforms.uA.value = 0.9 * smooth(0, 0.2, up);
    });
    put(this.kb);
    put(this.kf);
    const d = 1 - K.dark;
    this.qb.material.uniforms.uK.value.set(0.62 * d, 0.66 * d, 0.86 * d);
    this.qf.material.uniforms.uK.value.set(0.72 * d, 0.7 * d, 0.8 * d);
  }
  // m.aside: a trunk so near to a place where the player stops that it would stand half faded in a wide view; there it steps aside
  aim(box, pr) {
    const n = 10,
      k = n / F,
      c = this.cam;
    c.projectionMatrix.makePerspective(
      (box.x - W / 2) * k,
      (box.x + box.w - W / 2) * k,
      (HOR - box.y) * k,
      -(box.y + box.h - HOR) * k,
      n,
      9000,
      c.coordinateSystem,
    );
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    this.box = box;
    for (const m of this.items)
      if (m.aside) {
        m.home ??= m.position.x;
        m.position.x = m.home + (box.w > 800 ? m.aside : 0);
      }
    this.u.uPx.value = pr;
    this.u.uHor.value = (box.y + box.h - HOR) * pr;
  }
  // where on the sheet a point of the wood is seen
  see(x, y, z) {
    const d = z - this.z;
    return [W / 2 + ((x - this.x) * F) / d, HOR + ((this.y - y) * F) / d, d];
  }
  update(dt, o) {
    const t = (this.t += dt),
      u = this.u;
    u.uTime.value = t;
    const p = o.p,
      K = this.k,
      far = o.sight ?? 1;
    const mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k)),
      A = p < 3 ? mix3([0.72, 0.84, 1.0], [0.3, 0.42, 0.66], p / 3) : mix3([0.3, 0.42, 0.66], [0.125, 0.18, 0.36], clamp((p - 3) / 3)),
      G = p < 3 ? mix3([0.3, 0.62, 0.7], [0.1, 0.27, 0.4], p / 3) : mix3([0.1, 0.27, 0.4], [0.018, 0.055, 0.125], clamp((p - 3) / 3)),
      b = o.base || 0;
    u.uAmb.value.set(...mix3(A, [0.2, 0.3, 0.52], b)).multiplyScalar(far);
    u.uFog.value.set(...mix3(G, [0.055, 0.16, 0.28], b)).multiplyScalar(far);
    u.uFogD.value = lerp(lerp(760, 480, clamp(p / 6)), 760, b);
    this.cam.position.set(this.x, this.y + (o.bob || 0), -this.z);
    this.drawSheep(dt);
    // fireflies about the sheep; each one is a lamp
    const s = this.sh,
      n = this.flies.filter((f) => f.on > 0.01).length;
    let near = Math.pow(Math.max(1, n), -0.62);
    this.flies.forEach((f, i) => {
      if (f.out >= 0) {
        f.out += dt;
        const q = f.out;
        f.on = q > 1.5 ? 0 : q < 0.9 ? (Math.sin(q * 38) > -0.2 ? 1 : 0.15) * (1 - q * 0.4) : 0.6 * (1 - (q - 0.9) / 0.6);
        if (q > 1.6) f.out = -1;
      }
      const a = f.ph + t * 0.22,
        w = f.out > 0.9 ? (f.out - 0.9) * 26 : 0,
        home = [
          s.x + Math.cos(a) * (30 + 9 * Math.sin(t * 0.7 + f.ph)),
          40 + 15 * Math.sin(t * 0.9 + f.ph * 2) + (i % 3) * 7 - w,
          s.z + 6 + Math.sin(a) * 26,
        ];
      const P = f.pin ? f.pin.map((v, k) => v + [Math.sin(t * 2.1) * 2, Math.sin(t * 2.7) * 2.4, 0][k]) : home;
      if (!f.p[2]) f.p = home;
      for (let k = 0; k < 3; k++) f.p[k] += (P[k] - f.p[k]) * (1 - Math.exp(-dt * (k === 2 ? 5 : 3.2)));
      const tw = f.on * (0.86 + 0.14 * Math.sin(t * 5 + f.ph * 3));
      for (const [m, v, c] of [
        [f.halo, 0.62, 0],
        [f.core, 1, 0.1],
      ]) {
        m.position.set(f.p[0], f.p[1], -f.p[2]);
        m.renderOrder = -f.p[2] + 0.5 + c;
        m.a(v * tw);
      }
      u.uLp.value[i].set(...f.p, tw * near * (1 + 0.8 * smooth(2.5, 6, p)));
    });
    // glow plants light up when touched, and the wood puts them out again later
    let best = null;
    for (const q of this.plants) {
      q.on += (q.want - q.on) * (1 - Math.exp(-dt * 4));
      q.off.material.uniforms.uSelf.value = 1;
      q.off.visible = q.on > 0.02;
      if (q.on > 0.05 && q.z > this.z - 20 && (!best || q.z < best.z)) best = q;
    }
    if (best) u.uLp.value[7].set(best.x, 26, best.z, 0.75 * best.on);
    else u.uLp.value[7].w = 0;
    // eyes
    for (const e of this.eyes) {
      const d = e.m.z - this.z;
      e.next -= dt;
      if (e.next < -0.14) e.next = 1.5 + ((e.ph * 13.7 + t) % 4);
      e.gone = Math.max(0, e.gone - dt * 0.12);
      const v = smooth(2, 4, p) * smooth(150, 260, d) * smooth(900, 620, d) * (e.gone > 0 ? 0 : 1) * far * (1 - b);
      e.a = (e.a || 0) + (v - (e.a || 0)) * (1 - Math.exp(-dt * 6));
      const U = e.m.material.uniforms;
      U.uA.value = e.a * 0.85;
      U.uS.value = e.next < 0 ? 0.05 : 1;
      U.uL.value = clamp((s.x - e.m.position.x) / 60, -1, 1);
      e.m.live = e.a > 0.01;
    }
    // the house
    const L = o.house || 0;
    u.uHl.value.set(this.dial.x, this.dial.y + 10, this.house.z - 70, L * 1.05);
    this.halo.a(0.5 * L);
    this.signG.a(0.42 * L);
    this.dots.forEach((m) => m.a(m.lit * 0.6));
    const inH = this.z > 3500;
    this.caps.forEach((c, i) => {
      c.visible = inH && L > 0.3;
      if (!c.visible) return;
      const q = ((t * 0.055 + i * 0.37) % 1.15) - 0.05,
        [x, y, a] = o.track(c.out ? q : 1 - q),
        P = this.pipeAt(x, y);
      c.position.set(P[0], P[1], P[2]);
      c.rotation.z = -a;
    });
    if (this.pipe) this.pipe.visible = inH;
    if (this.z > 1000 && this.z < 2300) this.drawKraken();
    else {
      this.qh.visible = this.qb.visible = this.qf.visible = false;
      this.kGlow.forEach((m) => m.a(0));
    }
    this.lake.visible = this.z > 900 && this.z < 2300;
    for (const m of this.items) {
      const d = m.z - this.z;
      m.visible = d > 14 && d < 1650 && (m.live ?? true);
    }
    for (const q of this.plants) if (q.on < 0.02) q.off.visible = false;
    const B = this.box,
      q = 60 / F,
      fw = Math.min(B.w, 720) * 1.36;
    for (const m of this.fronts) {
      m.scale.set(fw * q * (m.side ? -1 : 1), fw * 0.24 * q, 1);
      m.position.set(
        this.x + (Math.sin(this.z * 0.02) * Math.min(B.w, 720) * 0.08 + m.side * fw * 0.995) * q,
        this.y - (B.y + B.h - fw * 0.05 - HOR) * q,
        -this.z - 60,
      );
      m.visible = !o.noFront && (!m.side || B.w > fw * 0.8);
    }
    const R = this.ring,
      ra = R.material.uniforms.uA;
    ra.value += ((o.ring ? 1 : 0) - ra.value) * (1 - Math.exp(-dt * 5));
    R.visible = ra.value > 0.01;
    if (o.ring) {
      R.position.set(o.ring[0], o.ring[1], -o.ring[2]);
      R.rotation.x = o.ring[3] ? 0 : -Math.PI / 2;
      R.scale.setScalar(o.ring[3] || 1);
      R.renderOrder = -o.ring[2] + (o.ring[3] ? 5 : -40);
    }
  }
  render() {
    this.r.render(this.scene, this.cam);
  }
}
