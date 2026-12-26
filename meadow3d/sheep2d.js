// The sheep the game draws: a flat paper puppet, cut out of the 3D sheep (sheep3d.js) by tools/bake-sheep.mjs.
// The 3D model is only our tool; nothing here loads it. To change the sheep, change sheep3d.js and bake again.
//
// parts.webp has two halves. Left: which way the surface faces (red, green), or the finished colours for the eyes.
// Right: red = how much the part covers, green = its outline (eyes: the lid), blue = wool swirls (leg: the hoof).
// The colours are worked out here, so that the moon can still wander and every sheep can have its own tint.
// turn.webp holds finished pictures of the sheep turning its back to us; the legs are added here.
// Units are those of the 3D model: the fleece is 410 wide, the origin is the ground between the feet, y up.
import * as THREE from 'three';

const TURN_STEP = 150,
  BODY_Y = 196,
  HIP_Y = 78,
  UP = 112, // how much higher the head is when it stands on its hind feet
  TILT = 0.07; // TILT: the camera looks down a little (LivingSheep's scene)
const MAX = 12; // pictures in one sheep: 4 legs, body, 2 ears, skull, 2 eyes (and some spare)
const at = (f) => new URL('./sheep/' + f, import.meta.url).href;
const picture = async (url) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url);
  const b = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', imageOrientation: 'flipY', colorSpaceConversion: 'none' });
  const t = new THREE.Texture(b);
  t.flipY = false;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
};
let map = null,
  loading = null;
const parts = { value: null },
  turned = { value: null };
// Call and await this once before the first sheep is made. The pictures of the turning sheep follow on their own.
export function loadSheep() {
  return (loading ??= (async () => {
    const [m, t] = await Promise.all([fetch(at('sheep.json')).then((r) => r.json()), picture(at('parts.webp'))]);
    map = m;
    parts.value = t;
    picture(at('turn.webp'))
      .then((x) => {
        turned.value = x;
      })
      .catch(() => {});
  })().catch((e) => {
    loading = null;
    throw e;
  }));
}

// large parts, for a sheep that comes right up to the screen (story.js). Without them it is only a little blurred
let near = null,
  nearing = null;
export const loadClose = () =>
  (nearing ??= Promise.all([fetch(at('close.json')).then((r) => r.json()), picture(at('close.webp'))])
    .then(([parts, value]) => (near = { parts, value }))
    .catch(() => (nearing = null)));

const vert = /* glsl */ `attribute vec2 aAt; attribute vec3 aKind; attribute vec2 aRot; varying vec2 vUv, vAt; varying vec3 vKind; varying vec2 vRot;
void main(){ vUv = uv; vAt = aAt; vKind = aKind; vRot = aRot; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
// the same paint as in sheep3d.js: keep the two in step
const frag = /* glsl */ `uniform sampler2D uParts, uTurn; uniform vec3 uL, uWool, uFace; uniform float uHeadX; varying vec2 vUv, vAt; varying vec3 vKind; varying vec2 vRot;
vec3 night(vec3 c, float t){ return mix(c * vec3(.80, .85, 1.), c, smoothstep(.12, .62, t)); }
void main(){
  float kind = vKind.x;
  if (kind > 3.5) { vec4 c = texture2D(uTurn, vUv); gl_FragColor = vec4(c.rgb * uWool * c.a, c.a); return; }
  vec4 m = texture2D(uParts, vUv + vec2(.5, 0.)); vec3 s = texture2D(uParts, vUv).rgb, c; if (m.r < .004) discard;
  if (kind > 2.5) c = s * mix(vec3(1.), uFace, m.g);
  else {
    vec2 q = s.rg * 2. - 1.; q = vec2(q.x * vRot.x - q.y * vRot.y, q.x * vRot.y + q.y * vRot.x); vec3 n = normalize(vec3(q, sqrt(max(0., 1. - dot(q, q))))), line;
    float t = dot(n, uL) * .5 + .5;
    if (kind < .5) {
      vec3 p = vec3(vAt.x, vAt.y - ${BODY_Y}., 0.); p.z = 208. * sqrt(max(0., 1. - dot(p.xy / vec2(205., 165.), p.xy / vec2(205., 165.)))); p.y += p.z * ${TILT}; p.z = 208. * sqrt(max(0., 1. - dot(p.xy / vec2(205., 165.), p.xy / vec2(205., 165.))));
      vec3 h = (p - vec3(uHeadX, -23., 229.)) / vec3(86., 112., 100.); float bare = t; t -= .13 * exp(-dot(h, h) * 1.1) + .08 * smoothstep(-70., -165., p.y);
      vec3 cA = vec3(.9647, .9020, .8118) * uWool, cB = vec3(.8627, .7333, .5843) * uWool, cC = vec3(.6627, .4902, .3843) * uWool; c = mix(cB, cA, smoothstep(.4, 1., t));
      float e = t + .018 * sin(p.x * .05 + p.y * .031) * sin(p.z * .043 + 1.); c = night(mix(c, cC, smoothstep(.445, .415, e) * .36 + smoothstep(.62, .1, t) * .3), t);
      c = mix(c, night(vec3(1., .9804, .9412), bare), min(1., m.b / max(m.r, .01)) * (1. - vKind.y) * mix(.5, .92, smoothstep(.1, .7, bare))); line = vec3(.4824, .3373, .2627);
    } else if (kind < 1.5) {
      vec3 cA = mix(vec3(.2902, .2196, .1882), vec3(.1804, .1412, .1255), m.b), cB = mix(vec3(.2275, .1686, .1412), vec3(.1216, .0941, .0784), m.b), cC = mix(vec3(.1569, .1137, .0941), vec3(.0824, .0627, .0510), m.b);
      c = night(mix(mix(cB, cA, smoothstep(.4, 1., t)), cC, smoothstep(.5, .08, t) * .75), t); line = c;
    } else {
      vec3 cA = mix(vec3(.4784, .3451, .2745), vec3(.5020, .3765, .3059), vKind.y) * uFace, cB = mix(vec3(.3804, .2706, .2078), vec3(.4, .2863, .2314), vKind.y) * uFace, cC = vec3(.2902, .2039, .1647) * uFace;
      float d = dot(n, normalize(vec3(uL.xy, 1.9))), aa = fwidth(d) + .012; c = mix(cC, mix(cB, cA, smoothstep(.6, 1., d)), smoothstep(-aa, aa, d - .6));
      c = night(mix(c, vec3(.165, .11, .088), smoothstep(.55, .05, n.z) * .6), t); line = vec3(.1843, .1294, .1059);
    }
    c = mix(c, line, min(1., m.g / max(m.r, .01)));
  }
  gl_FragColor = vec4(c * m.r, m.r); }`;

// 2D moves, [a, b, c, d, e, f] as in canvas; each is made about a point of the sheep at rest
const mul = (m, n) => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];
const I = [1, 0, 0, 1, 0, 0];
const move = (m, x, y) => mul(m, [1, 0, 0, 1, x, y]);
const scale = (m, [x, y], sx, sy) => mul(m, [sx, 0, 0, sy, x - x * sx, y - y * sy]);
const spin = (m, [x, y], a) => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return mul(m, [c, s, -s, c, x - x * c + y * s, y - x * s - y * c]);
};

// Same face to the outside as Sheep3D: root, headG (hats and beards hang on it), light, pose, poseFlat.
export const STAND = 145 + UP; // the middle of the face over the ground, when it stands
export class Sheep2D {
  constructor(v) {
    if (!map) throw new Error('await loadSheep() before making a sheep');
    this.v = v = { wide: 1, tall: 1, head: 1, eyes: [1, 1], ear: 0.55, earLen: 1, wool: [1, 1, 1], face: [1, 1, 1], ...v };
    this.L = new THREE.Vector3(-0.5, 0.6, 0.6).normalize();
    this.root = new THREE.Group();
    const g = (this.geo = new THREE.BufferGeometry()),
      idx = [];
    for (let i = 0; i < MAX; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
    this.arr = {};
    for (const [n, k] of [
      ['position', 3],
      ['uv', 2],
      ['aAt', 2],
      ['aKind', 3],
      ['aRot', 2],
    ]) {
      const a = new THREE.BufferAttribute(new Float32Array(MAX * 4 * k), k);
      a.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(n, a);
      this.arr[n] = a;
    }
    g.setIndex(idx);
    this.mat = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms: {
        uParts: parts,
        uTurn: turned,
        uL: { value: this.L },
        uWool: { value: new THREE.Vector3(...v.wool) },
        uFace: { value: new THREE.Vector3(...v.face) },
        uHeadX: { value: 0 },
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
      premultipliedAlpha: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false;
    this.root.add(this.mesh);
    // hats are little planes in the head's own space; the same chain of groups as in the 3D model puts them in place
    this.body = new THREE.Group();
    this.lift = new THREE.Group();
    this.lift.position.y = BODY_Y;
    this.lift.scale.set(v.wide, v.tall, v.wide);
    this.headG = new THREE.Group();
    this.headG.scale.setScalar(1.5 * v.head);
    this.headG.position.set(0, -23, 259);
    this.root.add(this.body);
    this.body.add(this.lift);
    this.lift.add(this.headG);
  }
  // take the large parts from now on. True = they are there; hand their texture to the graphics card with renderer.initTexture(it)
  sharpen() {
    if (!near) return null;
    this.near = near.parts;
    this.mat.uniforms.uParts = { value: near.value };
    return near.value;
  }
  light(x, y, z) {
    this.L.set(x, y, z).normalize();
  }
  // one picture: its name in the atlas, how it is moved, what it is painted as
  put(p, m, kind, sub = 0, mirror = false) {
    const i = this.n++ * 4,
      { position, uv, aAt, aKind, aRot } = this.arr,
      [x0, y0, x1, y1] = p.box,
      [u0, v0, u1, v1] = p.uv,
      l = Math.hypot(m[0], m[1]) || 1;
    for (let k = 0; k < 4; k++) {
      const r = k & 1,
        t = k >> 1,
        x = r ? x1 : x0,
        y = t ? y1 : y0;
      position.setXYZ(i + k, m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5], 0);
      uv.setXY(i + k, r !== +mirror ? u1 : u0, t ? v1 : v0);
      aAt.setXY(i + k, x, y);
      aKind.setXYZ(i + k, kind, sub, 0);
      aRot.setXY(i + k, m[0] / l, m[1] / l);
    }
  }
  begin(p) {
    const q = p.squash + Math.sin(p.t * 1.5) * 0.008;
    this.n = 0;
    const low = 36 * (p.lie || 0); // lying down: the fleece sinks to the ground
    this.body.scale.set(1 - q * 0.5, 1 + q, 1 - q * 0.5);
    this.body.position.y = -low;
    this.legs = [1 - q * 0.5, 0, 0, (1 + q) * (1 - 0.62 * (p.lie || 0)), 0, 0]; // and the legs fold under it
    return [1 - q * 0.5, 0, 0, 1 + q, 0, -low];
  }
  end() {
    this.geo.setDrawRange(0, this.n * 6);
    for (const k in this.arr) this.arr[k].needsUpdate = true;
  }
  // facing us; the head snaps between three places, the lids between three states (see Sheep3D.poseFlat)
  poseFlat(p) {
    const P = this.near || map.parts,
      up = p.stand || 0, // 0 .. 1: on its hind feet, the front ones at the glass
      H = map.hips,
      v = this.v,
      s = Math.sin(p.yaw),
      side = s < -0.35 ? 0 : s > 0.35 ? 2 : 1,
      turn = [-0.3, 0, 0.45][side],
      x = turn * TURN_STEP,
      lid = p.shut > 0.85 ? 2 : p.shut > 0.3 ? 1 : 0,
      B = this.begin(p);
    this.mirror = null;
    for (const i of [2, 3, 0, 1]) {
      if (up > 0 && i < 2) continue;
      const h = H[i],
        ph = i === 1 || i === 2 ? Math.PI : 0,
        wig = p.t * 24 + i * 1.9,
        a = Math.sin(p.step + ph) * 0.2 * p.stride + Math.sin(wig) * 0.42 * p.air,
        y = Math.max(0, Math.cos(p.step + ph)) * 12 * p.stride - (16 + 5 * Math.cos(wig)) * p.air;
      this.put(P.leg, spin(move(this.legs, h[0] - H[0][0], h[1] - H[0][1] + y), H[0], a), 1);
    }
    const lift = scale(move(B, 0, 50 * up), [0, BODY_Y], v.wide * (1 - 0.22 * up), v.tall * (1 + 0.45 * up));
    this.put(P.body, lift, 0);
    const head = scale(
      move(up ? move(B, 0, UP * up - 14 * (p.bow || 0)) : move(lift, 0, -14 * (p.bow || 0)), x, 0),
      map.head,
      v.head,
      v.head,
    );
    for (const e of [0, 1])
      this.put(P['ear' + e], scale(spin(head, map.ears[e], (e ? -1 : 1) * (v.ear + (p.droop || 0))), map.ears[e], v.earLen, 1), 2, 1);
    this.put(P.skull, head, 2);
    for (const e of [0, 1])
      this.put(
        P[`eye${e}-${side}-${lid}`] || P[`eye${e}-${side}-0`],
        scale(head, map.eyes[e], v.eyes[e] * (1 + (p.wide || 0)), v.eyes[e] * (1 + (p.wide || 0))),
        3,
      );
    if (up > 0)
      for (const i of [0, 1]) {
        // from under the fleece up to both sides of the face; paw = [left, right], how far each is from the glass
        const g = i ? 1 : -1,
          off = p.paw ? p.paw[i] : 0,
          k = 1.25 - 0.2 * off,
          to = move(B, g * 112 * up - H[0][0] + g * 46 * (1 - up), (140 - 22 * off) * up),
          m = scale(spin(to, H[0], g * (2.72 - 0.3 * off) * up), H[0], k * (i ? -1 : 1), k),
          [x0, y0] = [H[0][0], H[0][1] - 4];
        this.put(P.leg, m, 1);
        // a tuft of wool where the leg comes out
        const c = move(I, m[0] * x0 + m[2] * y0 + m[4], m[1] * x0 + m[3] * y0 + m[5] - BODY_Y);
        this.put(P.body, scale(c, [0, BODY_Y], 0.2 * up, 0.2 * up), 0, 1); // 1 = without swirls, they would be tiny
      }
    this.headG.position.x = x;
    this.mat.uniforms.uHeadX.value = x;
    this.end();
  }
  // turning its back to us: p.yaw from 0 to map.turn.max. Seen with the light on the left; with the light on the right it turns the other way round
  pose(p) {
    if (!turned.value) {
      this.poseFlat({ ...p, yaw: 0 });
      return;
    }
    if (this.mirror == null) this.mirror = this.L.x > 0;
    // what it wears turns with the head, and is behind the fleece once we see its back
    this.headG.position.x = Math.sin(p.yaw) * TURN_STEP * (this.mirror ? -1 : 1);
    for (const m of this.headG.children) m.renderOrder = p.yaw > 1.7 ? -1 : 6;
    const T = map.turn,
      f = Math.max(0, Math.min(T.n - 1, Math.round((p.yaw / T.max) * (T.n - 1)))),
      yaw = (f / (T.n - 1)) * T.max,
      c = Math.cos(yaw),
      sn = Math.sin(yaw),
      sg = this.mirror ? -1 : 1,
      v = this.v,
      B = move(this.begin(p), 0, Math.abs(Math.sin(p.step)) * 9 * p.stride);
    const legs = map.hip3
        .map(([x, z], i) => ({ x: (x * c + z * sn) * sg, z: z * c - x * sn, ph: i === 1 || i === 2 ? Math.PI : 0, front: i < 2 }))
        .sort((a, b) => a.z - b.z),
      H = map.hips[0];
    for (const l of legs) {
      const a = Math.sin(p.step + l.ph) * 0.35 * p.stride + (l.front ? -0.75 : 0.75) * p.air,
        y = HIP_Y - l.z * TILT + Math.max(0, Math.cos(p.step + l.ph)) * 9 * p.stride - p.air * 12;
      this.put(map.parts.leg, scale(spin(move(B, l.x - H[0], y - H[1]), H, -a * sn * sg), H, 1, Math.cos(a)), 1);
    }
    this.put(
      T.frames[f],
      spin(scale(B, [0, BODY_Y], v.wide, v.tall), [0, BODY_Y], p.roll + Math.sin(p.step) * 0.035 * p.stride),
      4,
      0,
      this.mirror,
    );
    this.end();
  }
}
