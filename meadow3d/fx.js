// Extra touches for the three.js meadow, each switchable: the pond (pond.js), an owl on the tree,
// drifting seeds and petals, and a shooting star now and then.
import * as THREE from 'three';
import { rng } from './level/util.js';

const plainVert = /* glsl */ `
varying vec2 vUv; varying vec2 vW;
void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }`;
const premult = (m) => Object.assign(m, { transparent: true, depthTest: false, depthWrite: false, premultipliedAlpha: true });

// ---------- owl: a round storybook owl sitting on the tree, painted once to a canvas ----------
// The canvas holds everything but the pupils and eyelids; the shader adds those so the owl can blink and glance.
const OWL_EYES = [
    [0.385, 0.565],
    [0.615, 0.565],
  ],
  OWL_EYE_R = 0.082; // uv (y up)
const owlFrag = /* glsl */ `
uniform sampler2D map; uniform float uBlink, uLook; varying vec2 vUv;
void main(){
  vec4 c = texture2D(map, vUv);
  vec3 col = c.rgb;
  for (int i = 0; i < 2; i++){
    vec2 e = i == 0 ? vec2(${OWL_EYES[0][0]}, ${OWL_EYES[0][1]}) : vec2(${OWL_EYES[1][0]}, ${OWL_EYES[1][1]});
    vec2 d = (vUv - e) / ${OWL_EYE_R};
    float inEye = smoothstep(1., .9, length(d));
    // pupil, shifted by the glance, with a small moonlit catch-light
    vec2 pd = d - vec2(uLook * 4., -.05);
    float pupil = smoothstep(.5, .42, length(pd));
    col = mix(col, vec3(.07, .04, .05) * c.a, pupil * inEye);
    col = mix(col, vec3(1.) * c.a, smoothstep(.17, .1, length(pd - vec2(.2, .22))) * inEye);
    // eyelid closes from the top
    float th = 2. * uBlink - 1.;
    col = mix(col, vec3(.42, .35, .44) * c.a, smoothstep(-.05, .05, d.y - th) * inEye);
    col = mix(col, vec3(.2, .15, .2) * c.a, smoothstep(.12, 0., abs(d.y - th)) * inEye * step(.02, 1. - uBlink));
  }
  gl_FragColor = vec4(col, c.a);
}`;
function owlCanvas(px) {
  const c = document.createElement('canvas');
  c.width = c.height = Math.max(32, Math.round(px));
  const x = c.getContext('2d'),
    s = c.width;
  const P = (u, v) => [u * s, v * s]; // canvas space, y down
  const ell = (u, v, rx, ry, rot) => {
    x.beginPath();
    x.ellipse(u * s, v * s, rx * s, ry * s, rot || 0, 0, 7);
  };
  const rad = (u, v, r, stops) => {
    const g = x.createRadialGradient(u * s, v * s, 0, u * s, v * s, r * s);
    stops.forEach(([t, col]) => g.addColorStop(t, col));
    return g;
  };
  // body silhouette: a soft egg with the head merged in and two curved ear tufts
  const body = () => {
    x.beginPath();
    x.moveTo(...P(0.5, 0.97));
    x.bezierCurveTo(...P(0.25, 0.97), ...P(0.13, 0.82), ...P(0.15, 0.62));
    x.bezierCurveTo(...P(0.16, 0.47), ...P(0.19, 0.34), ...P(0.25, 0.19)); // left ear tuft
    x.bezierCurveTo(...P(0.32, 0.245), ...P(0.4, 0.26), ...P(0.5, 0.255));
    x.bezierCurveTo(...P(0.6, 0.26), ...P(0.68, 0.245), ...P(0.75, 0.19)); // right ear tuft
    x.bezierCurveTo(...P(0.81, 0.34), ...P(0.84, 0.47), ...P(0.85, 0.62));
    x.bezierCurveTo(...P(0.87, 0.82), ...P(0.75, 0.97), ...P(0.5, 0.97));
    x.closePath();
  };
  // moonlit rim: the silhouette nudged toward the moon (up and right), in pale lilac
  x.save();
  x.translate(s * 0.018, -s * 0.014);
  body();
  x.fillStyle = '#c9c2e8';
  x.fill();
  x.restore();
  body();
  x.fillStyle = rad(0.62, 0.38, 0.75, [
    [0, '#7a6889'],
    [0.45, '#5a4a6a'],
    [1, '#2e2540'],
  ]);
  x.fill();
  x.save();
  body();
  x.clip();
  // wings, darker, with scalloped feather rows
  for (const side of [-1, 1]) {
    ell(0.5 + side * 0.25, 0.74, 0.13, 0.23, side * 0.18);
    x.fillStyle = side < 0 ? '#3a2f4c' : '#4a3d5c';
    x.fill();
    x.strokeStyle = 'rgba(200,190,230,.28)';
    x.lineWidth = s * 0.012;
    x.lineCap = 'round';
    for (let r = 0; r < 3; r++)
      for (let k = 0; k < 2; k++) {
        const u = 0.5 + side * (0.21 + k * 0.06),
          v = 0.66 + r * 0.08;
        x.beginPath();
        x.arc(u * s, v * s, s * 0.03, 0.2, Math.PI - 0.2);
        x.stroke();
      }
  }
  // belly: a warm cream oval with small chevron flecks
  ell(0.5, 0.78, 0.17, 0.19);
  x.fillStyle = rad(0.53, 0.72, 0.24, [
    [0, '#efe0c8'],
    [0.7, '#cdb69c'],
    [1, '#a68f80'],
  ]);
  x.fill();
  x.strokeStyle = 'rgba(110,85,95,.55)';
  x.lineWidth = s * 0.011;
  for (let r = 0; r < 4; r++)
    for (let k = -1; k <= 1; k++) {
      if (r === 0 && k !== 0) continue;
      const u = 0.5 + k * 0.075 + (r % 2) * 0.035 * (k === 1 ? -1 : 1),
        v = 0.69 + r * 0.055;
      if (Math.abs(u - 0.5) > 0.13 - r * 0.005) continue;
      x.beginPath();
      x.moveTo((u - 0.022) * s, v * s);
      x.lineTo(u * s, (v + 0.02) * s);
      x.lineTo((u + 0.022) * s, v * s);
      x.stroke();
    }
  x.restore();
  // facial disc: two soft cream circles with a darker rim, like a heart
  for (const [u] of OWL_EYES) {
    ell(u, 0.44, 0.15, 0.145);
    x.fillStyle = '#4a3a55';
    x.fill();
  }
  for (const [u] of OWL_EYES) {
    ell(u, 0.44, 0.135, 0.13);
    x.fillStyle = rad(u, 0.43, 0.15, [
      [0, '#f4ead8'],
      [0.65, '#e2d2bb'],
      [1, '#b9a49a'],
    ]);
    x.fill();
  }
  // brows: a soft V between the eyes
  x.fillStyle = '#6c5a7c';
  x.beginPath();
  x.moveTo(...P(0.5, 0.45));
  x.quadraticCurveTo(...P(0.43, 0.32), ...P(0.33, 0.315));
  x.quadraticCurveTo(...P(0.44, 0.3), ...P(0.5, 0.38));
  x.quadraticCurveTo(...P(0.56, 0.3), ...P(0.67, 0.315));
  x.quadraticCurveTo(...P(0.57, 0.32), ...P(0.5, 0.45));
  x.fill();
  // eyes: amber with a dark ring (pupils and lids come from the shader)
  for (const [u, v] of OWL_EYES) {
    ell(u, 1 - v, OWL_EYE_R + 0.012, OWL_EYE_R + 0.012);
    x.fillStyle = '#2a1f2c';
    x.fill();
    ell(u, 1 - v, OWL_EYE_R, OWL_EYE_R);
    x.fillStyle = rad(u - 0.02, 1 - v - 0.02, OWL_EYE_R * 1.1, [
      [0, '#ffe07a'],
      [0.55, '#f6b23a'],
      [1, '#d9781c'],
    ]);
    x.fill();
  }
  // beak
  x.fillStyle = '#e9a840';
  x.beginPath();
  x.moveTo(...P(0.465, 0.5));
  x.quadraticCurveTo(...P(0.5, 0.485), ...P(0.535, 0.5));
  x.quadraticCurveTo(...P(0.51, 0.56), ...P(0.5, 0.585));
  x.quadraticCurveTo(...P(0.49, 0.56), ...P(0.465, 0.5));
  x.fill();
  // feet gripping the crown
  x.fillStyle = '#e9a840';
  for (const u of [0.42, 0.58])
    for (const k of [-1, 0, 1]) {
      ell(u + k * 0.028, 0.965, 0.016, 0.022);
      x.fill();
    }
  return c;
}

// ---------- seeds and petals drifting on the breeze ----------
const seedVert = /* glsl */ `
attribute float aS; attribute float aK; uniform float uPx; varying float vK; varying float vS;
void main(){ vK = aK; vS = aS; gl_PointSize = aS * uPx * 2.; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }`;
const seedFrag = /* glsl */ `
varying float vK; varying float vS;
void main(){ vec2 d = gl_PointCoord - .5; float a;
  if (vK < .5) { float r = length(d) * 2.; a = smoothstep(1., .2, r) * .35 + smoothstep(.25, .1, r) * .6;            // dandelion seed: fluff + core
    a += smoothstep(.04, 0., min(abs(d.x), abs(d.y))) * smoothstep(1., .3, r) * .25; gl_FragColor = vec4(vec3(.93, .95, 1.) * a, a); }
  else { vec2 q = mat2(.8, -.6, .6, .8) * d; float r = length(q / vec2(.5, .26)); a = smoothstep(1., .75, r) * .85;   // petal
    gl_FragColor = vec4(vec3(1., .86, .92) * a, a); } }`;

// ---------- shooting star ----------
const shootFrag = /* glsl */ `
uniform float uA; varying vec2 vUv;
void main(){ float t = vUv.x, a = pow(t, 3.) * smoothstep(0., .5, 1. - abs(vUv.y - .5) * 2.) * uA;
  a += smoothstep(.97, 1., t) * smoothstep(1., 0., abs(vUv.y - .5) * 2.) * uA;
  gl_FragColor = vec4(vec3(.9, .94, 1.) * a, a); }`;

export class Extras {
  constructor(scene, S, W, unit, seed, opts) {
    this.S = S;
    this.W = W;
    this.seed = seed;
    this.x0 = opts.x0 || 0;
    const R = (this.R = rng(seed * 41 + 9));
    this.objs = { pond: [], life: [] };
    // pond
    if (opts.pond) this.pond = new opts.Pond(scene, S, opts.pond, unit, seed, opts.firstKoi);
    // owl on top of the tree
    const tr = opts.tree;
    if (tr) {
      const sz = 64,
        tex = new THREE.CanvasTexture(owlCanvas(sz * unit));
      tex.premultiplyAlpha = true;
      tex.generateMipmaps = false;
      tex.minFilter = THREE.LinearFilter;
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(sz, sz),
        premult(
          new THREE.ShaderMaterial({
            vertexShader: plainVert,
            fragmentShader: owlFrag,
            uniforms: { map: { value: tex }, uBlink: { value: 1 }, uLook: { value: 0 } },
          }),
        ),
      );
      m.geometry.translate(0, sz / 2 - 22, 0);
      m.renderOrder = tr.order;
      m.userData = { depth: tr.depth, bx: tr.x };
      m.position.set(tr.x, tr.y, 0);
      scene.add(m);
      this.objs.life.push(m);
      this.owl = m;
      this.owlNext = 3 + R() * 4;
      this.lookNext = 5 + R() * 6;
    }
    // seeds and petals
    const n = Math.round(W / 45),
      g = new THREE.BufferGeometry();
    this.seeds = Array.from({ length: n }, () => ({
      x: this.x0 + R() * W,
      y: 520 + R() * 440,
      sp: 10 + R() * 18,
      ph: R() * 6.28,
      k: R() < 0.35 ? 1 : 0,
      s: 4 + R() * 5,
    }));
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(this.seeds.map((s) => s.s)), 1));
    g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(this.seeds.map((s) => s.k)), 1));
    this.seedPts = new THREE.Points(
      g,
      premult(new THREE.ShaderMaterial({ vertexShader: seedVert, fragmentShader: seedFrag, uniforms: { uPx: { value: unit } } })),
    );
    this.seedPts.renderOrder = opts.frontOrder;
    this.seedPts.frustumCulled = false;
    scene.add(this.seedPts);
    this.objs.life.push(this.seedPts);
    // shooting star
    this.shoot = new THREE.Mesh(
      new THREE.PlaneGeometry(220, 3),
      premult(
        new THREE.ShaderMaterial({
          vertexShader: plainVert,
          fragmentShader: shootFrag,
          blending: THREE.AdditiveBlending,
          uniforms: { uA: { value: 0 } },
        }),
      ),
    );
    this.shoot.geometry.translate(-110, 0, 0);
    this.shoot.renderOrder = opts.skyOrder;
    this.shoot.layers.enable(1);
    this.shoot.visible = false;
    scene.add(this.shoot);
    this.objs.life.push(this.shoot);
    this.shootT = opts.firstShoot != null ? opts.firstShoot : 4 + R() * 6;
    this.shootDur = 1.1;
  }

  set(on) {
    if (this.pond) this.pond.setVisible(on.pond);
    for (const o of this.objs.life) if (o !== this.shoot) o.visible = on.life;
    if (!on.life) this.shoot.visible = false;
    this.on = on;
  }

  update(t, dt, shift, wind) {
    const R = this.R,
      W = this.W;
    if (this.pond) this.pond.update(t, dt, shift);
    if (!this.on || !this.on.life) return;
    if (this.owl) {
      const o = this.owl,
        u = o.material.uniforms;
      o.position.x = o.userData.bx + shift(o.userData.depth);
      if (t > this.owlNext) {
        this.blinkAt = t;
        this.owlNext = t + 2.5 + R() * 5;
      }
      const b = this.blinkAt != null ? Math.abs(t - this.blinkAt - 0.09) / 0.09 : 1;
      u.uBlink.value = Math.min(1, b);
      if (t > this.lookNext) {
        this.lookTo = (R() - 0.5) * 0.1;
        this.lookNext = t + 3 + R() * 6;
      }
      u.uLook.value += ((this.lookTo || 0) - u.uLook.value) * Math.min(1, dt * 4);
    }
    const pos = this.seedPts.geometry.attributes.position,
      sh = shift(0.85);
    for (let i = 0; i < this.seeds.length; i++) {
      const s = this.seeds[i];
      s.x += s.sp * (0.4 + wind) * dt;
      if (s.x > this.x0 + W + 60) {
        s.x = this.x0 - 60;
        s.y = 520 + R() * 440;
      }
      pos.setXYZ(i, s.x + sh + Math.sin(t * 0.8 + s.ph) * 10, -(s.y + Math.sin(t * 1.1 + s.ph) * 14 + Math.sin(t * 2.6 + s.ph * 2) * 4), 0);
    }
    pos.needsUpdate = true;
    // shooting star: one every 8 to 18 seconds, across the upper sky
    this.now = t;
    const sm = this.shoot;
    if (t > this.shootT) {
      if (!sm.visible) {
        const v = this.view || { x0: this.x0, w: W };
        sm.visible = true;
        this.sx = v.x0 + v.w * (0.15 + R() * 0.6);
        this.sy = 60 + R() * 200;
        this.sa = -(0.35 + R() * 0.35) * (R() < 0.5 ? 1 : -1);
        const a = Math.abs(this.sa);
        this.trail = {
          t,
          x0: this.sx,
          y0: this.sy,
          x1: this.sx + (Math.sign(this.sa) || 1) * Math.cos(a) * 520,
          y1: this.sy + Math.sin(a) * 520,
        }; // to be caught (visits.js)
      }
      const p = (t - this.shootT) / this.shootDur;
      if (p >= 1) {
        sm.visible = false;
        this.shootT = t + 8 + R() * 10;
      } else {
        const dir = Math.sign(this.sa) || 1,
          ang = Math.abs(this.sa),
          len = 520;
        sm.position.set(this.sx + dir * Math.cos(ang) * len * p, -(this.sy + Math.sin(ang) * len * p), 0);
        sm.rotation.z = dir > 0 ? -ang : Math.PI + ang;
        sm.material.uniforms.uA.value = Math.sin(Math.PI * p) * 0.95;
        sm.scale.x = 0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, p * 1.4));
      }
    }
  }
}
