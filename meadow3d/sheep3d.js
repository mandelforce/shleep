// The approved kit sheep (drawkit elements.js sheep()) as a 3D model, painted rather than lit like plastic: no gloss,
// no rim light, one soft cream-to-tan ramp from the moon's side, a thin brown outline, wool spirals lying on the fleece.
// Units and colours are the kit's (fleece 410 wide). Origin = ground between the feet, faces +z, y up.
import * as THREE from './vendor/three.module.js';
import { MOUTH, mouthUniforms, setMouth, shape } from './sheepmouth.js';

const FLEECE = [205, 165, 208],
  BODY_Y = 196; // fleece radii, height of its centre above the ground
const HEAD_K = 1.5,
  HEAD_Y = -23,
  HEAD_Z = 229; // head scale and place, relative to the fleece centre
const HIP_Y = 78; // hips sit INSIDE the wool (its underside is at 31): legs only show below it
// the wool: soft puffs spread evenly over the fleece, one spiral on each; puff() = how far the wool stands out in a direction
const PUFFS = (() => {
  const R = rng(21),
    N = 190,
    out = [];
  for (let i = 0; i < N; i++) {
    const y = 1 - ((i + 0.5) / N) * 2,
      th = i * 2.39996 + (R() - 0.5) * 0.14,
      s = Math.sqrt(1 - y * y);
    out.push(new THREE.Vector3(Math.sin(th) * s, y + (R() - 0.5) * 0.03, Math.cos(th) * s).normalize());
  }
  return out;
})();
function puff(x, y, z) {
  let q = 1;
  for (const p of PUFFS) q = Math.min(q, 1 - x * p.x - y * p.y - z * p.z);
  return 0.93 + 0.085 * Math.sqrt(Math.max(0, 1 - q / 0.024));
}
const rgb = (h) => {
  const n = parseInt(h.slice(1), 16);
  return new THREE.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};
function rng(s) {
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// uNeck: the wool swells toward the head wherever it turns, so the head grows out of the fleece instead of sitting on it
const LID_RING = new THREE.Vector3(0.29, 0.2, 0.16); // the eye's outline softens as the lid comes down
// uJaw: how far the chin goes down when the mouth opens
const vert = `uniform float uGrow, uBack, uJaw; uniform vec4 uNeck; varying vec3 vN, vP; varying vec2 vUv;
void main(){ vP = position; vUv = uv; vec3 p = position, n = normal;
  if(uJaw > 0.){ p.y -= uJaw * smoothstep(-30., -64., p.y); vP = p; }
  if(uNeck.w > 0.){ vec3 d = normalize(position); float c = dot(d, uNeck.xyz), w = exp(-20. * (1. - c));
    p += uNeck.xyz * uNeck.w * w; n = normalize(n - (uNeck.xyz - d * c) * (20. * w * uNeck.w / 200.) * max(0., dot(uNeck.xyz, n))); }
  vN = normalize(normalMatrix * n);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p + n * uGrow, 1.); gl_Position.z += uBack; }`;
const LIGHT = `uniform vec3 uL; uniform float uId; varying vec3 vN, vP; varying vec2 vUv;
vec3 night(vec3 c, float t){ return mix(c * vec3(.80, .85, 1.0), c, smoothstep(.12, .62, t)); }
#define ID if(uId > 0.){ gl_FragColor = vec4(uId > .9, uId > .5 && uId < .9, uId < .5, 1.); return; }
`;
const paintFrag = `${LIGHT} ${MOUTH} uniform vec3 cA, cB, cC; uniform float uWool, uFace; uniform vec3 uHead;
void main(){ ID
  vec3 n = normalize(vN); float t = dot(n, uL) * .5 + .5;
  if(uWool > 0.){                                   // soft shade where the wool tucks in behind the head and at the belly
    vec3 q = (vP - uHead) / vec3(86., 112., 100.);
    t -= .13 * exp(-dot(q, q) * 1.1) + .08 * smoothstep(-70., -165., vP.y);
  }
  vec3 c = mix(cB, cA, smoothstep(.4, 1., t));
  if(uWool > .5){                                   // a painted shadow: one crescent with a soft but readable edge
    float e = t + .018 * sin(vP.x * .05 + vP.y * .031) * sin(vP.z * .043 + 1.);
    c = mix(c, cC, smoothstep(.445, .415, e) * .36 + smoothstep(.62, .1, t) * .3);
  } else if(uFace == 0.) c = mix(c, cC, smoothstep(.5, .08, t) * .75);
  if(uFace > 0.){                                   // the kit face: dark painted edge all round, a lighter plane on the moon's side
    vec3 l = normalize(vec3(uL.xy, 1.9)); float d = dot(n, l), aa = fwidth(d) + .012;            // two flat tones with a clean edge between them, like the drawing
    c = mix(cC, mix(cB, cA, smoothstep(.6, 1., d)), smoothstep(-aa, aa, d - .6));
    c = mix(c, vec3(.165, .11, .088), smoothstep(.55, .05, n.z) * .6);
    vec4 m = uMouth.w > .5 ? mouth(vP.xy + vec2(0., 48.)) : vec4(0.); c = mix(c, m.rgb, m.a * step(10., vP.z));
  }
  gl_FragColor = vec4(night(c, t), 1.); }`;
const flatFrag = `${LIGHT} uniform vec3 cA; void main(){ ID gl_FragColor = vec4(cA, 1.); }`;
const curlFrag = `${LIGHT} uniform vec3 cA;
void main(){ if(uId > 0.) discard;
  float t = dot(normalize(vN), uL) * .5 + .5, e = 1. - abs(vUv.y * 2. - 1.), w = fwidth(vUv.y) * 2.;
  float a = smoothstep(0., clamp(w, .35, .8), e) * smoothstep(0., .06, vUv.x) * smoothstep(.12, .5, normalize(vN).z);
  gl_FragColor = vec4(night(cA, t), a * mix(.5, .92, smoothstep(.1, .7, t))); }`;
const eyeFrag = `${LIGHT} uniform vec3 uPupil, cA, cC; uniform float uShut, uSide;
void main(){ ID
  vec3 p = normalize(vP), n = normalize(vN); float t = dot(n, uL) * .5 + .5, aa = .7 * length(vec2(fwidth(p.x), fwidth(p.y)));
  vec3 c = mix(vec3(.84, .87, .92), vec3(1.), smoothstep(.25, .75, t));
  float d = distance(p, uPupil), g = distance(p, normalize(uPupil + vec3(-.13, .2, .06)));
  c = mix(c, vec3(.086, .067, .055), 1. - smoothstep(.41 - aa, .41 + aa, d));
  c = mix(c, vec3(1.), 1. - smoothstep(.135 - aa, .135 + aa, g));
  float rim = length(n.xy); c = mix(c, vec3(.17, .12, .1), smoothstep(.95 - fwidth(rim), .95 + fwidth(rim), rim));       // the dark ring, also where the two eyes meet
  // the lid: clearly lighter than the face and the ears (in brown, two shut eyes looked like a second pair of ears), two flat tones; closed, its edge is a curve that hangs in the middle;
  // half shut, it arches and droops toward the outside (a level or hanging edge looks grumpy)
  float edge = mix(1.3, -.42, uShut) + mix(-.22 * p.x * p.x - .26 * p.x * uSide, .5 * p.x * p.x, smoothstep(.7, 1., uShut)) * smoothstep(0., .3, uShut), lid = smoothstep(edge - aa, edge + aa, p.y), full = smoothstep(.93, 1., uShut);
  vec3 L = mix(cC, cA, smoothstep(.56 - .02, .56 + .02, t));
  L = mix(L, vec3(.36, .25, .2), smoothstep(.93 - fwidth(rim), .93 + fwidth(rim), rim) * .8);
  c = mix(c, c * vec3(.78, .8, .86), (1. - smoothstep(.0, .16, edge - p.y)) * step(p.y, edge) * step(.05, uShut) * (1. - full));      // its soft shadow on the eye
  c = mix(c, L, max(lid, full));
  float w = mix(.05, .085, full) * (1. - .55 * smoothstep(.45, .85, abs(p.x)));                                                      // the lash line thins out at both ends
  c = mix(c, vec3(.15, .1, .08), (1. - smoothstep(w, w + aa * 1.5, abs(p.y - edge))) * smoothstep(.05, .2, uShut) * (1. - smoothstep(.76, .84, abs(p.x)) * full) * step(.1, n.z));
  gl_FragColor = vec4(c, 1.); }`;

export class Sheep3D {
  static fleece = FLEECE; // sheepround.js has a taller one, and a coarser net for small sheep
  static net = [160, 110];
  static swirl = 34; // pieces in one swirl
  // v: tiny differences between sheep, all optional. wide, tall (wool), head, eyes [left, right], earLen = scales near 1;
  // ear = how far the ears hang (0.55); wool, face = [r, g, b] tints near 1. The swirls are the same on every sheep.
  constructor(v) {
    this.v = v = { wide: 1, tall: 1, head: 1, eyes: [1, 1], ear: 0.55, earLen: 1, wool: [1, 1, 1], face: [1, 1, 1], ...v };
    this.L = { value: new THREE.Vector3(-0.5, 0.6, 0.6).normalize() };
    this.mats = [];
    this.root = new THREE.Group(); // moves over the ground, turns
    this.tipper = new THREE.Group();
    this.tipper.position.y = BODY_Y;
    this.root.add(this.tipper); // nose up or down, about the middle
    this.body = new THREE.Group();
    this.tipper.add(this.body); // squashes and breathes; pivot at the ground
    this.lift = new THREE.Group();
    this.lift.position.y = BODY_Y;
    this.body.add(this.lift);
    this.#fleece();
    this.#head();
    this.#legs();
    this.lift.scale.set(v.wide, v.tall, v.wide);
    this.headG.scale.setScalar(HEAD_K * v.head);
    this.eyes.forEach((e, i) => e.g.scale.setScalar(v.eyes[i]));
    for (const e of this.ears) e.g.scale.set(v.earLen, 1, 1);
    const tint = (m, c) => {
      for (const n of ['cA', 'cB', 'cC']) if (m.uniforms[n]) m.uniforms[n].value.multiply(new THREE.Vector3(...c));
    };
    for (const m of this.mats)
      if (m.uniforms.uWool && m.uniforms.uWool.value > 0) tint(m, v.wool);
      else if (m.uniforms.uShut || (m.uniforms.uFace && m.uniforms.uFace.value > 0)) tint(m, v.face);
  }
  #mat(frag, u, o) {
    const uniforms = {
      uL: this.L,
      uGrow: { value: 0 },
      uBack: { value: 0 },
      uNeck: { value: new THREE.Vector4(0, 0, 1, 0) },
      uId: { value: 0 },
      uJaw: { value: 0 },
    };
    if (frag === paintFrag) Object.assign(uniforms, mouthUniforms());
    for (const k in u) uniforms[k] = { value: typeof u[k] === 'string' ? rgb(u[k]) : u[k] };
    const m = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms, transparent: true, ...o });
    this.mats.push(m);
    return m;
  }
  // a painted part plus its outline: the same shape grown a little and seen from inside
  #part(parent, geo, mat, id, line, w) {
    const g = new THREE.Group(),
      m = new THREE.Mesh(geo, mat);
    mat.userData.id = id;
    g.add(m);
    if (line) {
      const o = this.#mat(flatFrag, { cA: line }, { side: THREE.BackSide });
      o.uniforms.uGrow.value = w;
      o.uniforms.uBack.value = mat.uniforms.uWool && mat.uniforms.uWool.value === 1 ? 0.006 : 0;
      o.userData.id = id;
      g.add(new THREE.Mesh(geo, o));
    }
    parent.add(g);
    return g;
  }
  // the fleece and its swirls are the same on every sheep: worked out once, shared by all
  #fleeceShape() {
    const [rx, ry, rz] = Sheep3D.fleece,
      [cols, rows] = Sheep3D.net,
      g = new THREE.SphereGeometry(1, cols, rows),
      P = g.attributes.position,
      smooth = [];
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i),
        y = P.getY(i),
        z = P.getZ(i),
        k = puff(x, y, z);
      P.setXYZ(i, x * rx * k, y * ry * k, z * rz * k);
      smooth.push(new THREE.Vector3(x / rx, y / ry, z / rz).normalize());
    }
    g.computeVertexNormals();
    // mostly the plain round normal with a little of the puffs: the shade stays one calm painted shape
    const N = g.attributes.normal,
      v = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(N, i).multiplyScalar(0.12).addScaledVector(smooth[i], 0.88).normalize();
      N.setXYZ(i, v.x, v.y, v.z);
    }
    for (let r = 0; r <= rows; r++) {
      const a = r * (cols + 1);
      N.setXYZ(a + cols, N.getX(a), N.getY(a), N.getZ(a));
    } // no seam where the sphere closes
    return g;
  }
  #fleece() {
    const g = (Sheep3D.shape ??= this.#fleeceShape()),
      curls = (Sheep3D.curls ??= this.#curls());
    const wool = { cA: '#f6e6cf', cB: '#dcbb95', cC: '#a97d62', uWool: 1, uFace: 0, uHead: new THREE.Vector3(0, HEAD_Y, HEAD_Z) };
    this.woolMat = this.#mat(paintFrag, wool);
    this.#part(this.lift, g, this.woolMat, 0.2, '#7b5643', 6);
    const tail = this.#part(
      this.lift,
      new THREE.SphereGeometry(30, 32, 24),
      this.#mat(paintFrag, { ...wool, uWool: 0.6 }),
      0.2,
      '#7b5643',
      5,
    );
    tail.position.set(0, -22, -214);
    this.tail = tail;
    this.lift.add(new THREE.Mesh(curls, this.#mat(curlFrag, { cA: '#fffaf0' }, { depthWrite: false })));
    this.neckU = [];
    this.lift.traverse((o) => {
      if (o.isMesh && !tail.children.includes(o)) this.neckU.push(o.material.uniforms.uNeck.value);
    });
  }
  // wool spirals: flat ribbons lying on the fleece, evenly spread, so they stay crisp and turn with the body
  #curls() {
    const R = rng(21),
      [rx, ry, rz] = Sheep3D.fleece,
      pos = [],
      nor = [],
      uv = [],
      idx = [],
      SEG = Sheep3D.swirl;
    const c = new THREE.Vector3(),
      a = new THREE.Vector3(),
      b = new THREE.Vector3(),
      up = new THREE.Vector3(0, 1, 0),
      p = new THREE.Vector3(),
      n = new THREE.Vector3();
    for (const q of PUFFS) {
      c.set(q.x * rx, q.y * ry, q.z * rz);
      if (c.z < -170 && Math.abs(c.x) < 48 && Math.abs(c.y + 22) < 48) continue; // under the tail
      n.set(c.x / rx / rx, c.y / ry / ry, c.z / rz / rz).normalize();
      a.crossVectors(Math.abs(n.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : up, n).normalize();
      b.crossVectors(n, a);
      const r = 16 + R() * 3.5,
        spin = R() * 6.28,
        dir = R() < 0.5 ? 1 : -1,
        w = 3.1,
        base = pos.length / 3;
      for (let j = 0; j <= SEG; j++) {
        const k = j / SEG,
          an = spin + dir * k * Math.PI * 4,
          rr = r * (0.1 + 0.9 * k);
        for (const e of [-1, 1]) {
          const o = rr + e * w;
          p.copy(c)
            .addScaledVector(a, Math.cos(an) * o)
            .addScaledVector(b, Math.sin(an) * o);
          const h = Math.hypot(p.x / rx, p.y / ry, p.z / rz);
          p.multiplyScalar((puff(p.x / rx / h, p.y / ry / h, p.z / rz / h) + 0.008) / h); // back onto the fleece
          pos.push(p.x, p.y, p.z);
          const m = new THREE.Vector3(p.x / rx / rx, p.y / ry / ry, p.z / rz / rz).normalize();
          nor.push(m.x, m.y, m.z);
          uv.push(k, (e + 1) / 2);
        }
        if (j < SEG) {
          const o = base + j * 2;
          if (dir > 0) idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
          else idx.push(o, o + 2, o + 1, o + 2, o + 3, o + 1);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    // make every triangle face outward, whichever way its spiral winds
    const A = new THREE.Vector3(),
      B = new THREE.Vector3(),
      C = new THREE.Vector3();
    for (let i = 0; i < idx.length; i += 3) {
      A.fromArray(pos, idx[i] * 3);
      B.fromArray(pos, idx[i + 1] * 3);
      C.fromArray(pos, idx[i + 2] * 3);
      if (B.sub(A).cross(C.sub(A)).dot(A) < 0) {
        const t = idx[i + 1];
        idx[i + 1] = idx[i + 2];
        idx[i + 2] = t;
      }
    }
    g.setIndex(idx);
    return g;
  }
  #head() {
    // the neck turns about the middle of the fleece, so the face slides over the wool and never leaves it
    this.neck = new THREE.Group();
    this.lift.add(this.neck);
    const h = (this.headG = new THREE.Group());
    h.position.set(0, HEAD_Y, HEAD_Z);
    h.scale.setScalar(HEAD_K);
    this.neck.add(h);
    const g = new THREE.SphereGeometry(1, 56, 40),
      P = g.attributes.position,
      tilt = 0.86; // long axis points forward and down
    for (let i = 0; i < P.count; i++) {
      const u = -P.getY(i),
        k = 0.93 + 0.17 * u,
        x = P.getX(i) * 42 * k * 1.06,
        d = P.getZ(i) * 38 * k,
        l = u * (u > 0 ? 75 : 62); // u: -1 crown, 1 muzzle
      P.setXYZ(i, x, -l * Math.sin(tilt) + d * Math.cos(tilt), l * Math.cos(tilt) + d * Math.sin(tilt));
    }
    g.computeVertexNormals();
    const FACE = { cA: '#7a5846', cB: '#614538', cC: '#4a342a', uWool: 0, uFace: 0, uHead: new THREE.Vector3() },
      INK = '#2f211b';
    const face = (this.face = this.#part(h, g, this.#mat(paintFrag, { ...FACE, uFace: 1 }), 0.6, INK, 2));
    const eg = new THREE.SphereGeometry(22, 40, 28);
    this.eyes = [];
    for (const s of [-1, 1]) {
      const m = this.#mat(eyeFrag, { uPupil: new THREE.Vector3(0, 0, 1), uShut: 0, uSide: s, cA: '#ad8469', cC: '#926c55' }),
        e = this.#part(h, eg, m, 0.6, '#2c1f19', 2.6);
      e.position.set(s * 21, 38, 15);
      e.children[1].material.uniforms.uBack.value = -0.0072; // the ring lies as far forward as it can, so that the forehead does not cut into it
      this.eyes.push({ g: e, m, s, ring: e.children[1].material.uniforms.cA.value });
      const ear = new THREE.Group();
      ear.position.set(s * 30, 6, -3);
      h.add(ear);
      const el = new THREE.SphereGeometry(1, 28, 20);
      el.scale(27, 12.5, 10);
      el.translate(s * 23, 0, 0);
      this.#part(ear, el, this.#mat(paintFrag, { ...FACE, cA: '#80604e', cB: '#66493b', uFace: 0.7 }), 0.6, INK, 1.8);
      (this.ears = this.ears || []).push({ g: ear, s });
    }
    // the small smile, laid on the muzzle by casting rays at it from the front
    const ray = new THREE.Raycaster(),
      mesh = face.children[0],
      pts = [];
    mesh.updateMatrixWorld(true);
    const tmp = new THREE.Mesh(g);
    for (let i = 0; i <= 8; i++) {
      const x = (i / 8 - 0.5) * 20;
      ray.set(new THREE.Vector3(x, -48 + (x / 10) ** 2 * 5, 200), new THREE.Vector3(0, 0, -1));
      const hit = ray.intersectObject(tmp)[0];
      if (hit) pts.push(hit.point);
    }
    this.smile = this.#part(h, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 1.5, 8), this.#mat(flatFrag, { cA: '#1d1410' }), 0.6);
  }
  #legs() {
    this.legs = [];
    // front pair close together, hind pair wider apart, as in the kit; all of them well behind the face
    for (const [x, z, ph] of [
      [-46, 92, 0],
      [46, 92, Math.PI],
      [-96, -78, Math.PI],
      [96, -78, 0],
    ]) {
      const hip = new THREE.Group();
      hip.position.set(x, HIP_Y, z);
      this.body.add(hip);
      const leg = new THREE.CylinderGeometry(12.5, 11.5, HIP_Y - 12, 20);
      leg.translate(0, -(HIP_Y - 12) / 2, 0);
      const hoof = new THREE.SphereGeometry(1, 24, 18),
        P = hoof.attributes.position;
      for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) * 15.5, Math.max(-0.72, P.getY(i)) * 14, P.getZ(i) * 17 + 2);
      hoof.computeVertexNormals();
      hoof.translate(0, -HIP_Y + 10, 0);
      this.#part(
        hip,
        leg,
        this.#mat(paintFrag, { cA: '#4a3830', cB: '#3a2b24', cC: '#281d18', uWool: 0, uFace: 0, uHead: new THREE.Vector3() }),
        1,
      );
      this.#part(
        hip,
        hoof,
        this.#mat(paintFrag, { cA: '#2e2420', cB: '#1f1814', cC: '#15100d', uWool: 0, uFace: 0, uHead: new THREE.Vector3() }),
        1,
      );
      // RULE (Christian): legs never show over the wool or near the face, so they are always pushed behind the fleece
      hip.traverse((o) => {
        if (o.isMesh) o.material.uniforms.uBack.value = 0.12;
      });
      this.legs.push({ hip, ph, front: z > 0 });
    }
  }
  // m = the mouth of level/speech.js, or null: then it has its smile
  #speak(m, far) {
    const s = m ? shape(m, far) : null;
    this.smile.visible = !s;
    for (const q of this.face.children) q.material.uniforms.uJaw.value = s ? s.jaw : 0;
    setMouth(this.face.children[0].material.uniforms, s);
  }
  // p: yaw, tip (nose up/down), roll, squash, step (walk phase), stride 0..1, air 0..1 (legs reach out in a jump),
  //    headYaw, headTip, look [x, y], shut 0..1, ears (flop), t (seconds), mouth, far (sheepmouth.js)
  pose(p) {
    this.root.rotation.y = p.yaw;
    this.#speak(p.mouth, p.far);
    const br = Math.sin(p.t * 1.5) * 0.008,
      q = p.squash + br;
    this.body.scale.set(1 - q * 0.5, 1 + q, 1 - q * 0.5);
    this.tipper.rotation.x = -p.tip;
    this.body.position.y = -BODY_Y + Math.abs(Math.sin(p.step)) * 9 * p.stride;
    this.lift.rotation.set(0, 0, p.roll + Math.sin(p.step) * 0.035 * p.stride);
    this.neck.rotation.set(0, p.headYaw, 0);
    for (const n of this.neckU) n.set(Math.sin(p.headYaw) * 0.95, -0.31, Math.cos(p.headYaw) * 0.95, 40);
    this.headG.rotation.set(-p.headTip, 0, p.headYaw * -0.12);
    this.headG.position.x = 0;
    this.headG.position.z = HEAD_Z;
    this.woolMat.uniforms.uHead.value.x = 0;
    this.headG.position.y = HEAD_Y + p.headTip * 14 + Math.max(0, -p.tip) * 200; // nose-down: the head stays level, clear of the front legs
    this.tail.rotation.z = Math.sin(p.t * 9) * 0.25 * p.stride;
    this.tail.position.x = Math.sin(p.t * 9) * 5 * p.stride;
    for (const e of this.ears) e.g.rotation.set(0, 0, -e.s * (this.v.ear - p.ears * 0.75));
    for (const e of this.eyes) {
      e.m.uniforms.uPupil.value.set(e.s * 0.08 + p.look[0] * 0.5, -0.06 + p.look[1] * 0.4, 1).normalize();
      e.m.uniforms.uShut.value = p.shut;
      e.ring.set(0.17, 0.12, 0.1).lerp(LID_RING, p.shut);
    }
    for (const l of this.legs) {
      l.hip.rotation.set(Math.sin(p.step + l.ph) * 0.35 * p.stride + (l.front ? -0.75 : 0.75) * p.air, 0, 0);
      l.hip.position.y = HIP_Y + Math.max(0, Math.cos(p.step + l.ph)) * 9 * p.stride - p.air * 12;
    }
  }
  // The 2D look: the body always faces us and the head snaps between the drawn sheep's three poses (kit turn 0, -0.3, 0.45),
  // sliding sideways without turning. Lids snap too: open, half, shut. Only the legs move freely: they step sideways and wiggle in the air.
  // The caller tips the whole sheep about its feet, as the drawn one does.
  poseFlat(p) {
    const s = Math.sin(p.yaw),
      turn = s < -0.35 ? -0.3 : s > 0.35 ? 0.45 : 0,
      x = turn * 150;
    this.pose({
      ...p,
      yaw: 0,
      tip: 0,
      roll: 0,
      headYaw: 0,
      headTip: 0,
      ears: 0,
      stride: 0,
      air: 0,
      look: [turn * 0.9, turn ? 0.3 : 0],
      shut: p.shut > 0.85 ? 1 : p.shut > 0.3 ? 0.62 : 0,
    });
    this.headG.position.x = x;
    this.headG.position.z = HEAD_Z + 30;
    for (const n of this.neckU) n.w = 0; // seen from the front only: keep both ears clear of the wool
    this.woolMat.uniforms.uHead.value.x = x;
    this.legs.forEach((l, i) => {
      const walk = Math.sin(p.step + l.ph),
        wig = Math.sin(p.t * 24 + i * 1.9);
      l.hip.rotation.set(0, 0, walk * 0.2 * p.stride + wig * 0.42 * p.air);
      l.hip.position.y = HIP_Y + Math.max(0, Math.cos(p.step + l.ph)) * 12 * p.stride - (16 + 5 * Math.cos(p.t * 24 + i * 1.9)) * p.air;
    });
  }
  light(x, y, z) {
    this.L.value.set(x, y, z).normalize();
  }
  ids(on) {
    for (const m of this.mats) m.uniforms.uId.value = on ? m.userData.id || 0.6 : 0;
  } // for the anatomy check
}
