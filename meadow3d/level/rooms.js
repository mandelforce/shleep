// The insides of the windmill and the lighthouse as the player sees them. Both are built like the cave (hollow.js): an own small
// scene, fetched when the player comes close to the building, put together a piece per frame; the world outside is not drawn
// while the player is inside, and the pictures are given back when the player has wandered off.
// What is where: homeplan.js. The paintings: homes.js.
import * as THREE from 'three';
import { LivingSheep } from '../sheeplife.js';
import { flyVert, flyFrag } from './shaders.js';
import { clamp, lerp, smooth, vert, picFrag, glowFrag, flatFrag, mat, tex, flame, prep } from './hollow.js';
import { capPic, lampPic, floppyPic } from './keeper.js';
import { boatCanvas, BOAT } from './life.js';
import { Kraken, HOME } from './kraken.js';
import { STACKS, HUB } from './props.js';
import { water } from './fall.js';
import { baa, chime, crackle, hinge, hoof } from './sound.js';
import { RW, RH, MILLROOM, DRIVE, VIEW, WING, TX0, TX1, TY1, LAMP_H, LAMP_W, PILLAR, WAY, TOWER, PANO } from './homeplan.js';
const TAU = Math.PI * 2,
  V3 = (a) => ({ value: new THREE.Vector3(...a) }),
  hash = (i, a) => {
    const v = Math.sin(i * 127.1 + a * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };

// what both rooms have in common: fetching, coming in, going out, the camera's glide, glows and motes
export class Room {
  constructor(renderer, feeder, S, base, X) {
    Object.assign(this, { r: renderer, feeder, S, base, X });
    this.state = 0;
    this.on = false;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
    this.v = 0;
    this.vy = 0;
    this.t = 0;
    this.out = -1;
    this.wh = [1, 1];
  }
  load(px) {
    if (this.state) return;
    this.state = 1;
    this.px = px;
    const got = {},
      N = this.files,
      run = (this.run = {});
    for (const n of N)
      this.feeder.load(
        this.base + 'level/tiles/' + n + '.webp',
        (t) => {
          if (this.run !== run) {
            t.free();
            return;
          }
          got[n] = t;
          if (N.every((m) => got[m])) {
            this.T = got;
            this.feeder.jobs.push(this.steps(got));
          }
        },
        () => {
          if (this.run === run) {
            this.run = null;
            this.state = 0;
          }
        },
      );
  }
  // gives the pictures back once nobody needs them
  free() {
    if (this.state !== 2 || this.on) return;
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const u = o.material.uniforms,
          t = u && u.map && u.map.value;
        if (t && t.isCanvasTexture) t.dispose();
        o.material.dispose();
      }
    });
    for (const n in this.T) this.T[n].free();
    this.q.dispose();
    this.T = this.scene = null;
    this.state = 0;
  }
  begin() {
    const sc = (this.scene = new THREE.Scene());
    this.glows = [];
    this.put = (w, h, m, x, y, o, to = sc) => {
      const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
      q.position.set(x, -y, 0);
      q.renderOrder = o;
      q.visible = true;
      to.add(q);
      return q;
    };
    this.pic = (t, a = 1) => mat(picFrag, { map: { value: t }, uA: { value: a } });
    this.live = (frag, u = {}, add) => mat(frag, { uTime: this.S.uTime, ...u }, add);
    this.glow = (x, y, w, h, c, a, o) => {
      const m = this.put(w, h, mat(glowFrag, { uA: { value: a }, uC: V3(c) }, true), x, y, o);
      m.userData = { a, ph: x * 0.7 + y, hit: 0 };
      this.glows.push(m);
      return m;
    };
  }
  dust(n, place, tint, o) {
    const G = new THREE.BufferGeometry();
    this.mote = Array.from({ length: n }, (_, i) => ({ ...place(i), ph: hash(i, 3) * TAU, s: 0.3 + hash(i, 4) * 0.6 }));
    G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    G.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(n), 1));
    this.motes = new THREE.Points(
      G,
      mat(flyFrag.replace(/}\s*$/, ` gl_FragColor.rgb = vec3(${tint}) * gl_FragColor.a; }`), { uPx: { value: 1 } }),
    );
    this.motes.material.vertexShader = flyVert;
    this.motes.frustumCulled = false;
    this.motes.renderOrder = o;
    this.scene.add(this.motes);
  }
  cover() {
    this.shade = this.put(6000, 6000, mat(flatFrag, { uC: { value: new THREE.Vector4(0.015, 0.05, 0.13, 1) } }), 836, 1400, 99);
  }
  // a hat or lantern that goes with the sheep's head
  wear(t, w, h, y) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }),
    );
    m.position.set(0, y, 120);
    m.renderOrder = 6;
    this.q.m.headG.add(m);
    return m;
  }
  enter() {
    this.on = true;
    this.t = 0;
    this.out = -1;
    this.v = this.vy = 0;
  }
  leave() {
    if (this.on && this.out < 0) {
      this.out = 0;
      if (this.door !== false) hinge(null, false);
    }
  }
  glide(v, w = 0) {
    this.v = v;
    this.vy = w;
  }
  at(px, py) {
    const [w, h] = this.wh;
    return [this.cam.left + (px / this.W) * w, -this.cam.top + (py / this.H) * h];
  }
  // leaving: from when to when it gets dark, and when the player is outside (seconds)
  get gone() {
    return [0.1, 0.65, 0.7];
  }
  // false = the player is outside again
  tick(t, dt, asp, W, H, dpr) {
    this.t += dt;
    Object.assign(this, { W, H, asp });
    if (this.out >= 0) {
      this.out += dt;
      if (this.out > this.gone[2]) {
        this.on = false;
        this.onOut && this.onOut();
        return false;
      }
    }
    this.S.uTime.value = t;
    this.shade.material.uniforms.uC.value.w = Math.max(
      1 - smooth(0.05, 0.8, this.t),
      this.out >= 0 ? smooth(this.gone[0], this.gone[1], this.out) : 0,
    );
    this.zoom = lerp(0.84, 1, smooth(0, 1.6, this.t)) * (this.out >= 0 ? 1 - 0.14 * smooth(0, this.gone[2], this.out) : 1);
    if (this.v || this.vy) {
      this.cx += this.v * dt;
      this.cy += this.vy * dt;
      const k = Math.exp(-dt * 3.2);
      this.v *= k;
      this.vy *= k;
      if (Math.abs(this.v) + Math.abs(this.vy) < 5) this.v = this.vy = 0;
    }
    for (const m of this.glows) {
      const u = m.userData;
      u.hit = Math.max(0, u.hit - dt * 0.5);
      m.material.uniforms.uA.value = u.a * (0.93 + 0.07 * Math.sin(t * 4.3 + u.ph) * Math.sin(t * 1.7 + u.ph)) + u.hit * 0.6;
    }
    return true;
  }
  look(x0, y0, w, h) {
    const c = this.cam;
    this.wh = [w, h];
    c.left = x0;
    c.right = x0 + w;
    c.top = -y0;
    c.bottom = -(y0 + h);
    c.updateProjectionMatrix();
  }
  drift(t, h, dpr, f) {
    const P = this.motes.geometry.attributes.position,
      A = this.motes.geometry.attributes.aB;
    this.motes.material.uniforms.uPx.value = (this.H * dpr) / h;
    this.mote.forEach((m, i) => {
      const [x, y, a] = f(m, t);
      P.setXYZ(i, x, -y, 0);
      A.setX(i, a);
    });
    P.needsUpdate = A.needsUpdate = true;
  }
}

// ================================================================ the windmill
// One angle drives everything: a = how far the sails have turned. All other angles follow from the numbers of pegs (homeplan.js).
// round wood that turns about its upright axis: grain wanders across it, two iron bands, the foot rounded like the stone's eye
const shaftFrag = /* glsl */ `uniform float uA; varying vec2 vUv; void main(){ float x = (vUv.x - .5) * 2., l = sqrt(max(0., 1. - x * x)); if (vUv.y < .022 * (1. - l)) discard; float a = asin(clamp(x, -1., 1.)) - uA, n = .5 + .5 * sin(a * 9. + sin(vUv.y * 9. + a * 2.) * .8); vec3 c = mix(vec3(.33, .20, .27), vec3(.80, .56, .40), clamp(l * .75 - x * .35, 0., 1.)); c *= .80 + .26 * n; float yy = vUv.y - .02 * l, b = max(step(abs(yy - .86), .022), step(abs(yy - .12), .022)); c = mix(c, vec3(.34, .40, .66) * (.5 + .7 * l), b); float bolt = 0.; for (int i = 0; i < 4; i++) { float k = float(i) * 1.5708 + uA; if (cos(k) > .1) bolt = max(bolt, smoothstep(.13, .08, abs(x - sin(k)) / cos(k)) * b); } c = mix(c, vec3(.88, .92, 1.), bolt); c = mix(vec3(.10, .09, .2), c, smoothstep(1., .9, abs(x))); gl_FragColor = vec4(c, 1.); }`;
// the lantern pinion under the great wheel: two discs and between them nine staves that come round, pushed by the wheel's pegs
const lanternFrag = /* glsl */ `uniform float uA; varying vec2 vUv; void main(){ float x = (vUv.x - .5) * 2., y = vUv.y; vec4 o = vec4(0.); vec3 lit = vec3(.93, .69, .48), dk = vec3(.28, .17, .26); if (abs(x) < .3) o = vec4(.24, .15, .25, 1.);
  for (int i = 0; i < 9; i++) { float a = float(i) * .698132 + uA, z = cos(a), s = sin(a) * .8, d = abs(x - s) / .078; if (d < 1. && (z > 0. || abs(x) > .3) && (o.r < .3 || z > 0.)) o = vec4(mix(dk, lit, clamp((.3 + .7 * z) * sqrt(1. - d * d) - (x - s) * 2., .05, 1.)), 1.); }
  float disc = max(step(.76, y), step(y, .24)); if (disc > .5) { float l = sqrt(max(0., 1. - x * x)), k = 0.; o = vec4(mix(dk, lit * .92, clamp(l * .8 - x * .35, 0., 1.)) * (y > .5 ? 1. : .86), 1.); for (int i = 0; i < 9; i++) { float a = float(i) * .698132 + uA; if (cos(a) > .12) k = max(k, smoothstep(.09, .06, length(vec2((x - sin(a)) / cos(a), (y - (y > .5 ? .88 : .12)) * 1.6)))); } o.rgb = mix(o.rgb, vec3(.26, .29, .5), k); if (abs(y - .76) < .025 || abs(y - .24) < .025 || y < .035 || y > .965) o.rgb = vec3(.13, .1, .22); } gl_FragColor = o; }`;
// the upper millstone in its tub: grooves run round on top, the eye in the middle, flour on it, an iron band with bolts round the side
const stoneFrag = /* glsl */ `uniform float uA; varying vec2 vUv; void main(){ vec2 p = vec2((vUv.x - .5) * 2., (vUv.y - .5) * 2.); float k = .56; vec2 q = vec2(p.x, (p.y - .24) / k), s = vec2(p.x, (p.y + .3) / k); float r = length(q), a = atan(q.y, q.x) - uA, e = .02; vec4 o = vec4(0.);
  float side = smoothstep(1., 1. - e, length(s)) + step(abs(p.x), 1. - e) * step(-.3, p.y) * step(p.y, .24); if (side > .01) { float w = asin(clamp(p.x, -1., 1.)) - uA, n = .5 + .5 * sin(w * 14. + sin(w * 5.) * 2.), l = sqrt(max(0., 1. - p.x * p.x)), v = (p.y - .24 + l * k) / .54; vec3 c = mix(vec3(.76, .76, .86), vec3(.27, .26, .46), clamp(p.x * .5 + .5, 0., 1.)) * (.84 + .16 * n); float band = step(abs(v + .5), .17); c = mix(c, vec3(.30, .35, .60) * (.6 + .6 * l), band); float g = abs(fract(w / 6.28318 * 12.) - .5) * 2.; c = mix(c, vec3(.86, .90, 1.), band * smoothstep(.86, .93, g) * step(abs(v + .5), .07)); o = vec4(c, clamp(side, 0., 1.)); }
  if (r < 1.) { float g = abs(fract(a / 6.28318 * 12. + r * .45) - .5) * 2.; vec3 c = mix(vec3(.96, .95, .93), vec3(.66, .65, .78), clamp(p.x * .55 + .45, 0., 1.)); c *= 1. - .36 * smoothstep(.2, .05, g) * smoothstep(.27, .4, r); c = mix(c, vec3(1., .99, .95), smoothstep(.55, 1., r) * .45); c = mix(c, vec3(.18, .14, .28), smoothstep(.27, .25, r)); vec2 b = vec2(cos(a) * r, sin(a) * r); c = mix(c, vec3(.42, .48, .74), smoothstep(.055, .04, abs(b.y)) * step(r, .27)); c = mix(c, vec3(1.), smoothstep(.05, .0, abs(r - .985)) * .6); o = mix(o, vec4(c, 1.), smoothstep(1., 1. - e, r)); } gl_FragColor = vec4(o.rgb * o.a, o.a); }`;
// the lift's strap: up on the left, over the drum, down on the right; stitches show that it moves. uB = width, height, radius
const strapFrag = /* glsl */ `uniform vec3 uB; uniform float uS; varying vec2 vUv; void main(){ vec2 p = vec2((vUv.x - .5) * uB.x, (vUv.y - 1.) * uB.y + uB.z + 6.); float d, s; if (p.y > 0.) { d = length(p) - uB.z; s = -atan(p.y, -p.x) * uB.z; } else { d = abs(p.x) - uB.z; s = p.x < 0. ? -p.y : p.y - 3.14159 * uB.z; } float a = smoothstep(4., 3., abs(d)), k = abs(fract((s + uS) / 15.) - .5) * 2.; vec3 c = mix(vec3(.55, .36, .34), vec3(.80, .58, .44), smoothstep(3., -2., d)); c = mix(c, vec3(.96, .86, .68), step(k, .22) * step(abs(d), 1.6)); c = mix(c, vec3(.2, .13, .24), smoothstep(2.2, 3.2, abs(d))); gl_FragColor = vec4(c, 1.) * a; }`;
// grain that falls or slides along the quad from left to right; uK = how much, uV = how fast
const grainFrag = /* glsl */ `uniform float uTime, uK, uV, uN; varying vec2 vUv; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } void main(){ float a = 0.; vec3 c = vec3(0.); for (int L = 0; L < 3; L++) { float l = float(L); vec2 q = vec2(vUv.x * uN - uTime * uV * (1. + l * .13), vUv.y * 4. + l * .37), n = floor(q), f = fract(q) - .5; float k = h(n + l * 17.), g = smoothstep(.42, .2, length((f - vec2(k - .5, h(n.yx + l) - .5) * .4) * vec2(.8, 1.2))) * step(1. - uK, k); c = mix(c, mix(vec3(.80, .54, .26), vec3(1., .86, .52), k), g); a = max(a, g); } a *= smoothstep(0., .08, vUv.y) * smoothstep(1., .92, vUv.y); gl_FragColor = vec4(c * a, a); }`;
const flourFrag = /* glsl */ `uniform float uTime, uK; varying vec2 vUv; void main(){ float x = (vUv.x - .5) * 2. + sin(vUv.y * 7. - uTime * 3.) * .1, n = .5 + .5 * sin(vUv.y * 16. + uTime * 13. + x * 5.), a = smoothstep(.62 - .2 * vUv.y, .1, abs(x)) * smoothstep(0., .1, vUv.y) * (.72 + .28 * n) * uK; gl_FragColor = vec4(vec3(1., .98, .93) * a, a); }`;
const puffFrag = /* glsl */ `uniform float uK; varying vec2 vUv; float b(vec2 p, vec2 c, float r){ return smoothstep(r, r * .3, length(p - c)); } void main(){ vec2 p = (vUv - .5) * 2.; float g = .4 + uK * .6, a = max(max(b(p, vec2(-.4, -.1) * g, .42 * g), b(p, vec2(.4, 0.) * g, .4 * g)), max(b(p, vec2(0., .22) * g, .5 * g), b(p, vec2(.1, -.2) * g, .4 * g))) * (1. - uK) * step(.001, uK) * .8; gl_FragColor = vec4(vec3(1., .98, .94) * a, a); }`;
// the wooden things round the drive that have to stand before or behind moving parts
const INK = '#33264a',
  wood = (q, x0, y0, x1, y1) => {
    const g = q.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, '#dba478');
    g.addColorStop(0.4, '#a87355');
    g.addColorStop(1, '#5a3a4a');
    return g;
  },
  shape = (q, P, fill, w = 5) => {
    q.beginPath();
    P.forEach((p, i) => (i ? q.lineTo(...p) : q.moveTo(...p)));
    q.closePath();
    q.fillStyle = fill;
    q.fill();
    q.strokeStyle = INK;
    q.lineWidth = w;
    q.lineJoin = 'round';
    q.stroke();
  };
const heap = (q, x0, x1, y, h, n) => {
  q.save();
  q.beginPath();
  q.moveTo(x0, y);
  q.quadraticCurveTo((x0 + x1) / 2, y - h * 2, x1, y);
  q.closePath();
  q.fillStyle = '#c98f45';
  q.fill();
  q.clip();
  for (let i = 0; i < n; i++) {
    q.fillStyle = ['#f6d58a', '#e2ab58', '#b8783a', '#ffe7a6'][i % 4];
    q.beginPath();
    q.ellipse(lerp(x0, x1, hash(i, 1)), y - h * hash(i, 2), 5, 3, hash(i, 3) * 3, 0, 7);
    q.fill();
  }
  q.restore();
};
const chestBack = () =>
  tex(320, 120, (q) => {
    shape(
      q,
      [
        [14, 112],
        [26, 40],
        [294, 40],
        [306, 112],
      ],
      '#3b2740',
    );
    heap(q, 26, 294, 112, 50, 260);
  });
const chestFront = () =>
  tex(320, 190, (q) => {
    shape(
      q,
      [
        [8, 10],
        [312, 10],
        [300, 182],
        [20, 182],
      ],
      wood(q, 0, 0, 320, 190),
    );
    q.strokeStyle = 'rgba(51,38,74,.5)';
    q.lineWidth = 3;
    for (const y of [66, 122]) {
      q.beginPath();
      q.moveTo(12, y);
      q.lineTo(306, y);
      q.stroke();
    }
    for (const x of [34, 268])
      shape(
        q,
        [
          [x, 8],
          [x + 18, 8],
          [x + 17, 182],
          [x + 1, 182],
        ],
        '#46528a',
        3,
      );
    shape(
      q,
      [
        [4, 4],
        [316, 4],
        [314, 24],
        [6, 24],
      ],
      '#e2ae80',
      4,
    );
  });
const bucketPic = (full) =>
  tex(72, 64, (q) => {
    if (full) heap(q, 10, 64, 22, 10, 40);
    shape(
      q,
      [
        [6, 20],
        [68, 20],
        [56, 56],
        [6, 56],
      ],
      wood(q, 0, 10, 72, 64),
      5,
    );
    q.fillStyle = '#46528a';
    q.fillRect(8, 30, 54, 6);
  });
const chutePic = () =>
  tex(260, 80, (q) => {
    shape(
      q,
      [
        [4, 8],
        [250, 30],
        [250, 72],
        [4, 72],
      ],
      '#bd8442',
    );
    shape(
      q,
      [
        [4, 40],
        [254, 40],
        [254, 74],
        [4, 74],
      ],
      wood(q, 0, 30, 0, 80),
    );
  });
const hopperPic = () =>
  tex(260, 240, (q) => {
    heap(q, 22, 238, 46, 22, 200);
    shape(
      q,
      [
        [8, 40],
        [252, 40],
        [160, 214],
        [100, 214],
      ],
      wood(q, 0, 0, 260, 240),
    );
    q.strokeStyle = 'rgba(51,38,74,.45)';
    q.lineWidth = 3;
    for (const u of [-0.4, 0, 0.4]) {
      q.beginPath();
      q.moveTo(130 + u * 220, 44);
      q.lineTo(130 + u * 54, 212);
      q.stroke();
    }
    shape(
      q,
      [
        [4, 34],
        [256, 34],
        [250, 58],
        [10, 58],
      ],
      '#e2ae80',
      4,
    );
    shape(
      q,
      [
        [84, 170],
        [176, 170],
        [172, 186],
        [88, 186],
      ],
      '#46528a',
      3,
    );
  });
const shoePic = () =>
  tex(220, 70, (q) => {
    shape(
      q,
      [
        [6, 8],
        [212, 34],
        [212, 48],
        [6, 62],
      ],
      wood(q, 0, 0, 0, 70),
    );
    q.fillStyle = 'rgba(255,236,190,.5)';
    q.fillRect(20, 16, 90, 4);
  });
const drumPic = () =>
  tex(120, 120, (q) => {
    q.translate(60, 60);
    const g = q.createRadialGradient(-14, -16, 4, 0, 0, 56);
    g.addColorStop(0, '#dba478');
    g.addColorStop(1, '#7a5048');
    q.fillStyle = g;
    q.strokeStyle = INK;
    q.lineWidth = 5;
    q.beginPath();
    q.arc(0, 0, 50, 0, 7);
    q.fill();
    q.stroke();
    q.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      q.rotate(Math.PI / 3);
      q.beginPath();
      q.moveTo(0, -22);
      q.lineTo(0, -46);
      q.stroke();
    }
    q.fillStyle = '#46528a';
    q.beginPath();
    q.arc(0, 0, 15, 0, 7);
    q.fill();
    q.stroke();
    q.fillStyle = '#c4d0f4';
    q.beginPath();
    q.arc(-4, -5, 4, 0, 7);
    q.fill();
  });
// how the small wheel has to stand so that its pegs sit in the gaps of the great one, and the pinion's staves between its pegs
const { NB, NS, NL, PHI, drum: DR } = DRIVE,
  SMALL0 = PHI * (1 + NB / NS) + Math.PI - Math.PI / NS,
  smallAt = (a) => SMALL0 - (a * NB) / NS,
  staveAt = (a) => Math.PI / NL + ((a + Math.PI / 2) * NB) / NL;
export class Mill extends Room {
  constructor(...a) {
    super(...a);
    this.files = ['mill0', 'mill1', 'mill2', 'mill3', 'mill4', 'mill5'];
    this.cx = 700;
    this.cy = 0;
  }
  size(asp) {
    const h = Math.min(RH, (RW * 0.985) / asp);
    return [h * asp, h];
  }
  *steps(T) {
    this.begin();
    const { put, pic, glow, live, scene: sc } = this,
      M = MILLROOM,
      W = M.win,
      next = () => prep(this.r, sc, this.cam);
    this.view = put(VIEW.w, VIEW.h, pic(T.mill2), W.x, W.y - W.h / 2, 0);
    this.moon = put(4.6 * 46, 4.6 * 46, pic(this.X.moon), W.x + 96, W.y - 338, 1);
    glow(W.x + 96, W.y - 338, 330, 330, [0.6, 0.76, 1], 0.4, 0.9);
    this.wings = new THREE.Group();
    this.wings.position.set(M.hub[0], -M.hub[1], 0);
    sc.add(this.wings);
    for (let i = 0; i < 4; i++) {
      const g = new THREE.Group();
      g.rotation.z = (i * TAU) / 4;
      this.wings.add(g);
      const m = put(WING.w, WING.h, pic(T.mill3), WING.w / 2, WING.h / 2 - 46, 2, g);
      m.frustumCulled = false;
    }
    yield next();
    put(RW, RH, pic(T.mill0), RW / 2, RH / 2, 3);
    this.beam = glow(W.x + 30, 748, 560, 150, [0.45, 0.68, 1], 0.3, 3.2);
    // from behind to before: stone, its shaft, pinion, great wheel (its pegs reach in between the staves), small wheel, lift, hopper
    const [px0, py0, pr] = M.pinion,
      sx = px0,
      [ex, ey] = [M.vat[0], M.vat[1] - 27];
    this.stone = put(300, 128, live(stoneFrag, { uA: { value: 0 } }), M.vat[0], M.vat[1] - 12, 4);
    this.shaft = put(34, ey + 4 - 392, live(shaftFrag, { uA: { value: 0 } }), sx, (392 + ey + 4) / 2, 4.2);
    this.pinion = put((pr / 0.8) * 2, 88, live(lanternFrag, { uA: { value: 0 } }), px0, py0, 4.3);
    this.small = put(180, 180, pic(T.mill5), M.small[0], M.small[1], 4.8);
    this.wheel = put(380, 380, pic(T.mill4), M.wheel[0], M.wheel[1], 5);
    yield next();
    const [lx0, ly0] = M.small,
      H0 = DRIVE.chest + 60 - ly0 + DR + 6;
    put(160, 60, pic(chestBack()), lx0, DRIVE.chest + 12, 5.2);
    this.drum = put(60, 60, pic(drumPic()), lx0, ly0, 5.3);
    this.strap = put(
      100,
      H0,
      live(strapFrag, { uB: { value: new THREE.Vector3(100, H0, DR) }, uS: { value: 0 } }),
      lx0,
      ly0 - DR - 6 + H0 / 2,
      5.4,
    );
    this.run0 = DRIVE.chest + 50 - ly0;
    this.loop = 2 * this.run0 + Math.PI * DR;
    this.cupT = [bucketPic(true), bucketPic(false)];
    const bt = this.cupT[0];
    this.cups = Array.from({ length: 13 }, () => {
      const m = put(27, 24, pic(bt), 0, 0, 5.5);
      m.geometry.translate(13.5, 0, 0);
      return m;
    });
    put(160, 95, pic(chestFront()), lx0, DRIVE.chest + 58, 5.8);
    const line = (x0, y0, x1, y1, w, m, o) => {
        const q = put(Math.hypot(x1 - x0, y1 - y0), w, m, (x0 + x1) / 2, (y0 + y1) / 2, o);
        q.rotation.z = -Math.atan2(y1 - y0, x1 - x0);
        return q;
      },
      grain = (k, v, n) => live(grainFrag, { uK: { value: k }, uV: { value: v }, uN: { value: n } });
    this.shoe = new THREE.Group();
    this.shoe.position.set(1062, -536, 0);
    sc.add(this.shoe);
    for (const [x, h] of [
      [2, 34],
      [44, 74],
    ])
      put(2, h, mat(flatFrag, { uC: { value: new THREE.Vector4(0.85, 0.68, 0.46, 1) } }), x, (x < 9 ? 6 : 20) - h / 2, 5.64, this.shoe);
    {
      const m = put(82, 26, pic(shoePic()), 26, 12, 5.65, this.shoe);
      m.rotation.z = -0.34;
    }
    this.trickle = put(26, 9, grain(0.8, 5, 4), 1112, 582, 5.6);
    this.trickle.rotation.z = -Math.PI / 2;
    line(984, 322, 1046, 424, 26, pic(chutePic()), 5.6);
    line(984, 318, 1046, 418, 13, grain(0.75, 3.2, 9), 5.62);
    this.pour = line(958, 290, 992, 330, 15, grain(0.7, 5, 4), 5.58);
    line(1044, 418, 1056, 442, 13, grain(0.75, 5, 3), 5.62);
    put(108, 100, pic(hopperPic()), 1062, 482, 5.7);
    yield next();
    this.spill = put(30, 46, live(flourFrag, { uK: { value: 1 } }), M.spout[0] + 5, 722, 6);
    this.puff = put(330, 190, live(puffFrag, { uK: { value: 0 } }), M.vat[0], 590, 7);
    this.puffT = -1;
    yield next(); // the lantern on its chain, the candle on the sill
    const [lx, ly] = M.lantern;
    this.lamp = new THREE.Group();
    this.lamp.position.set(lx, -70, 0);
    sc.add(this.lamp);
    {
      const m = put(3.4, ly - 70, mat(flatFrag, { uC: { value: new THREE.Vector4(0.1, 0.12, 0.28, 1) } }), 0, (ly - 70) / 2, 8, this.lamp);
      m.frustumCulled = false;
      put(62, 102, pic(lampPic()), 0, ly - 70 + 48, 8.1, this.lamp);
    }
    glow(lx, ly + 62, 330, 330, [1, 0.68, 0.28], 0.62, 8.2);
    glow(lx - 200, ly + 180, 1300, 900, [1, 0.62, 0.26], 0.12, 8.3);
    const [kx, ky] = M.candle;
    this.fire = put(13, 24, pic(flame()), kx, ky - 35, 8);
    glow(kx, ky - 34, 190, 170, [1, 0.68, 0.28], 0.45, 8.1);
    yield next();
    const size = 232,
      [hx, hy] = M.miller,
      q = (this.q = new LivingSheep({
        size,
        px: this.px,
        seed: 52,
        face: 0,
        leap: 0.3,
        calm: true,
        nap: false,
        look: { head: 1.02, eyes: [1.08, 1.08], ear: 0.6, wool: [1.03, 1.02, 1] },
        box: [-size * 0.7, size * 0.7, -size * 0.2, size * 1.24],
      }));
    yield;
    this.wear(floppyPic(), 92, 61, 74);
    this.miller = put(q.w, q.h, pic(q.rt.texture), hx, 0, 10);
    this.millerY = hy;
    this.size0 = size;
    this.mx = hx;
    this.goal = hx;
    this.shadow = glow(hx, hy, 210, 34, [0, 0, 0], 0, 9.9);
    this.shadow.material.blending = THREE.CustomBlending;
    this.stay = 7;
    yield;
    q.draw(this.r, null);
    yield next();
    this.dust(46, (i) => ({ x: 760 + hash(i, 1) * 720, y: 130 + hash(i, 2) * 560 }), '1., .93, .78', 20);
    this.front = put(RW * 1.06, RH * 1.03, pic(T.mill1), RW / 2, RH / 2, 40);
    this.cover();
    this.turn = 0.4;
    this.fast = 0;
    this.state = 2;
    yield next();
  }
  enter() {
    super.enter();
    this.cx = 940;
    this.cy = 0;
  }
  pan(dx) {
    this.cx -= dx;
    this.v = 0;
  }
  tap(px, py) {
    const [x, y] = this.at(px, py),
      M = MILLROOM,
      near = (a, b, r) => Math.hypot(x - a, y - b) < r,
      D = M.door;
    if (Math.abs(x - this.mx) < 118 && y > this.millerY - 262 && y < this.millerY + 20) {
      this.q.hop();
      baa(null, 53, 150);
      this.q.bleat();
      return;
    }
    if (Math.abs(x - D.x) < D.w * 0.62 && y > D.y - D.h - 20 && y < D.y + 40) {
      this.leave();
      return;
    }
    if (
      near(M.wheel[0], M.wheel[1], 190) ||
      near(M.small[0], M.small[1], 90) ||
      (Math.abs(x - M.win.x) < M.win.w / 2 && y > 90 && y < M.win.y - 40)
    ) {
      this.fast = 3.4;
      return;
    }
    if (Math.abs(x - M.vat[0]) < 200 && y > 540 && y < 760) {
      this.puffT = 0;
      this.fast = Math.max(this.fast, 1);
      return;
    }
    if (near(M.lantern[0], M.lantern[1] + 50, 90) || near(M.candle[0], M.candle[1] - 30, 50)) {
      for (const m of this.glows) if (near(m.position.x, -m.position.y, 100)) m.userData.hit = 0.8;
      chime(1);
      this.swing = 1;
    }
  }
  frame(t, dt, asp, W, H, dpr) {
    if (!this.tick(t, dt, asp, W, H, dpr)) return;
    const M = MILLROOM;
    let [w, h] = this.size(asp);
    this.cx = clamp(this.cx, w / 2 + 6, RW - w / 2 - 6);
    if (w > RW - 12) this.cx = RW / 2;
    const y1 = Math.min(RH, h + (RH - h) * 0.82);
    w *= this.zoom;
    h *= this.zoom;
    this.look(this.cx - w / 2, Math.min(y1 - h, RH - h), w, h);
    this.fast = Math.max(0, this.fast - dt);
    this.speed = lerp(this.speed ?? 0.42, this.fast > 0 ? 1.15 : 0.42, Math.min(1, dt * 1.4));
    this.turn += dt * this.speed;
    const a = this.turn,
      off = (RW / 2 - this.cx) * -0.05;
    this.wings.rotation.z = a;
    this.view.position.x = M.win.x + off;
    this.moon.position.x = M.win.x + 96 + off;
    // from the great wheel to everything it drives
    this.wheel.rotation.z = a;
    const b = smallAt(a);
    this.small.rotation.z = b;
    this.drum.rotation.z = b;
    const st = staveAt(a);
    for (const m of [this.pinion, this.shaft, this.stone]) m.material.uniforms.uA.value = st % TAU;
    {
      const S = ((a * NB) / NS) * DR,
        [lx, ly] = M.small,
        L = this.loop,
        U = this.run0;
      this.strap.material.uniforms.uS.value = -(S % 15);
      this.cups.forEach((m, i) => {
        const s = (S + (i * L) / this.cups.length) % L;
        let x, y, r;
        if (s < U) {
          x = lx - DR;
          y = ly + U - s;
          r = Math.PI;
        } else if (s < U + Math.PI * DR) {
          const k = (s - U) / DR;
          x = lx - DR * Math.cos(k);
          y = ly - DR * Math.sin(k);
          r = Math.PI - k;
        } else {
          x = lx + DR;
          y = ly + s - U - Math.PI * DR;
          r = 0;
        }
        m.material.uniforms.map.value = this.cupT[s > U + DR * 2 ? 1 : 0];
        m.position.set(x, -y, 0);
        m.rotation.z = r;
        m.scale.y = -1;
      });
    }
    {
      const k = Math.sin(st * 4) * Math.min(1, this.speed * 1.6);
      this.shoe.rotation.z = k * 0.035;
      this.shoe.position.x = 1062 + k * 1.6;
      this.trickle.position.x = 1112 + k * 1.6;
    }
    // a wing in front of the window takes the moonlight off the floor for a moment
    {
      const f = ((((a - 3.3) / (TAU / 4)) % 1) + 1) % 1,
        d = Math.min(f, 1 - f);
      this.beam.userData.a = 0.1 + 0.26 * smooth(0.03, 0.26, d);
    }
    this.swing = Math.max(0, (this.swing || 0) - dt * 0.35);
    this.lamp.rotation.z = Math.sin(t * 1.05) * 0.02 + Math.sin(t * 2.4) * 0.09 * this.swing;
    this.fire.scale.set(1 + 0.08 * Math.sin(t * 11), 1 + 0.1 * Math.sin(t * 8.3 + 1), 1);
    if (this.puffT >= 0) {
      this.puffT += dt / 1.7;
      if (this.puffT > 1) this.puffT = -1;
    }
    this.puff.material.uniforms.uK.value = Math.max(0, this.puffT);
    this.puff.position.y = -(600 - 40 * Math.max(0, this.puffT));
    this.spill.material.uniforms.uK.value = 0.8 + 0.2 * Math.min(1, this.speed);
    // the miller: looks out, strolls between the bread and the flour, looks after the stones
    {
      const q = this.q,
        g = this.goal - this.mx,
        go = Math.abs(g) > 1;
      if (go) {
        const v = Math.sign(g) * Math.min(Math.abs(g), 62 * dt);
        this.mx += v;
        this.far = (this.far || 0) + Math.abs(v);
        this.stay = 7 + 5 * hash(Math.floor(t), 1);
      } else if ((this.stay -= dt) < 0) this.goal = this.goal > 630 ? 500 : 700;
      q.nextLook = 1e9;
      q.face = go ? Math.sign(g) : this.t < 5 ? 0 : [1, 0, -1, 0][Math.floor(t / 3.4) % 4];
      q.p.stride = lerp(q.p.stride, go ? 1 : 0, Math.min(1, dt * 8));
      q.p.step = (this.far || 0) * 0.062;
      q.update(t, dt);
      const u = q.up;
      this.miller.position.set(this.mx, -(this.millerY - (q.h / 2 - this.size0 * 0.2)) + u, 0);
      this.miller.rotation.z = q.tilt;
      if ((this.odd = !this.odd)) q.draw(this.r, [0.4, 0.8]);
    }
    this.drift(t, h, dpr, (m) => {
      const Y = ((m.y + t * 7 * m.s - 130) % 600) + 130;
      return [
        m.x + Math.sin(t * 0.3 * m.s + m.ph) * 34,
        Y,
        (0.25 + 0.25 * Math.sin(t * m.s + m.ph)) * smooth(130, 200, Y) * smooth(730, 660, Y),
      ];
    });
    this.front.position.x = RW / 2 + (RW / 2 - this.cx) * 0.07;
    this.r.render(this.scene, this.cam);
  }
}

// ================================================================ the lighthouse
// the great lens: rings of cut glass that turn round the flame, with a bull's eye in every side
const lensFrag = /* glsl */ `uniform float uA, uHit, uTime; varying vec2 vUv; void main(){ vec2 p = (vUv - .5) * 2.; float w = sqrt(max(0., 1. - .62 * p.y * p.y)), x = p.x / w, in1 = smoothstep(1., .97, abs(x)) * smoothstep(1., .98, abs(p.y)); if (in1 < .01) { gl_FragColor = vec4(0.); return; }
  float l = sqrt(max(0., 1. - x * x)), rows = abs(fract((p.y + x * x * .035 * sign(p.y)) * 9.) - .5) * 2.; vec3 c = mix(vec3(.12, .30, .50), vec3(.62, .86, .96), l * .75 + .1), lamp = vec3(1., .80, .42); c = mix(c, vec3(.94, .99, 1.), smoothstep(.72, .96, rows) * .55); c *= 1. - .35 * smoothstep(.25, .0, rows);
  float core = exp(-dot(p * vec2(1.15, 1.), p * vec2(1.15, 1.)) * 9.), beat = 0.; for (int i = 0; i < 6; i++) { float a = float(i) * 1.0472 + uA, z = cos(a); if (z < .05) continue; vec2 q = vec2((x - sin(a)) / z, p.y * 1.5) / .5; float r = length(q); if (r < 1.) { float g = abs(fract(r * 4.) - .5) * 2.; vec3 b = mix(vec3(.50, .78, .92), vec3(1., .97, .82), smoothstep(1., .1, r)); b = mix(b, vec3(1.), smoothstep(.75, 1., g) * .5); c = mix(c, b, z * .9); } float f = pow(z, 26.); beat = max(beat, f); float e = abs(asin(clamp(x, -1., 1.)) - a + .5236); c = mix(c, vec3(.95, .74, .38), smoothstep(.05, .02, abs(e)) * step(abs(x), .97)); }
  c = mix(c, lamp, clamp(core * .8 + .08 + uHit * .25, 0., 1.)); c = mix(c, vec3(1., .97, .84), smoothstep(.45, 1., core * (1. + .5 * beat + .6 * uHit))); float a = in1 * mix(mix(.62, .9, smoothstep(.6, 1., abs(x))), 1., clamp(core * 1.6 + uHit * .3, 0., 1.)); gl_FragColor = vec4(min(c, vec3(1.)) * a, a); }`;
// two arms of light that sweep round over sea and land; an arm that points away from the eye or toward it is short
const beamFrag = /* glsl */ `uniform float uA, uK; varying vec2 vUv; void main(){ vec2 p = (vUv - .5) * vec2(3600., 1400.); float a = 0.; for (int i = 0; i < 2; i++) { float s = sin(uA + float(i) * 3.14159), z = cos(uA + float(i) * 3.14159), L = 1750. * abs(s) + 1., x = p.x * sign(s), hw = 20. + x * (.10 + .10 * (1. - abs(s))); if (x < 0.) continue; float y = p.y - x * .03; a += smoothstep(hw, hw * .15, abs(y)) * smoothstep(L, 0., x) * smoothstep(0., 60., x) * smoothstep(.05, .4, abs(s)) * (.75 + .25 * z); } a *= uK; gl_FragColor = vec4(vec3(1., .90, .66) * a, a); }`;
// the moon's road on the water: short bright strokes that come and go
const roadFrag = /* glsl */ `uniform float uTime; varying vec2 vUv; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } void main(){ float d = 1. - vUv.y, a = 0.; for (int L = 0; L < 2; L++) { float l = float(L), v = pow(d, .58) * (30. + l * 11.), r = floor(v), f = (fract(v) - .5) * 2., w = .07 + .24 * d, N = mix(26., 8., d); float x = (vUv.x - .5) * 2. + sin(uTime * .6 + r * 1.7 + l) * .02, q = x * N + h(vec2(r, l)) * 9., n = floor(q), k = h(vec2(n + l * 50., r)), g = (fract(q) - .5) * 2.; float tw = smoothstep(.1, .9, .5 + .5 * sin(uTime * (.8 + k * 1.6) + k * 40.)); a += smoothstep(1., .1, length(vec2(g, f * 1.25))) * exp(-pow((x + (k - .5) * .1) / w, 2.) * 1.3) * tw * step(.3, k); } a *= smoothstep(0., .015, d) * smoothstep(1., .75, d); gl_FragColor = vec4(vec3(.95, .97, .90) * a, a) * .8; }`;
// the round picture in the telescope
const scopeFrag = /* glsl */ `uniform float uAsp, uK; varying vec2 vUv; void main(){ vec2 p = (vUv - .5) * vec2(max(uAsp, 1.), max(1. / uAsp, 1.)); float r = length(p) / mix(.9, .475, uK), a = smoothstep(.985, 1.005, r); vec3 c = mix(vec3(.02, .04, .11), vec3(.95, .74, .40), smoothstep(1.0, 1.01, r) * smoothstep(1.045, 1.03, r) * (.55 + .45 * p.y / max(r, .1) * 2.)); float edge = smoothstep(.72, 1., r) * .5; a = max(a, edge) * smoothstep(0., .25, uK); gl_FragColor = vec4(c * a, a); }`;
const shootFrag = /* glsl */ `uniform float uK; varying vec2 vUv; void main(){ float h = clamp(uK * 1.3, 0., 1.), a = smoothstep(h - .55, h, vUv.x) * step(vUv.x, h) * smoothstep(.5, .0, abs(vUv.y - .5) * 2. / max(.05, vUv.x)) * (1. - smoothstep(.6, 1., uK)); gl_FragColor = vec4(vec3(.92, .96, 1.) * a, a); }`;
// the sheep comes up through the floor: what is still under the boards is not seen above them
const climbFrag = /* glsl */ `uniform sampler2D map; uniform float uLow; varying vec2 vUv; varying vec2 vW; void main(){ vec4 c = texture2D(map, vUv); if (uLow > .5 && vW.y > -962. && vW.x > 688.) c *= 0.; gl_FragColor = c; }`,
  worldVert = /* glsl */ `varying vec2 vUv; varying vec2 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }`;
// far out on the water: the very Kraken of the level with its boat, in a small scene of its own (same place, same size as out there),
// painted into a picture that hangs in the view. SEAPIC = the piece of the level that picture shows
const SEAMID = -133,
  SEAPIC = { x: HOME.x - 262, y: HOME.y - 336, w: 790, h: 466 };
const railPic = () =>
  tex(440, 190, (q) => {
    q.scale(2, 2);
    for (const [w, col] of [
      [9, '#7a4d3a'],
      [4, '#ffd98a'],
    ]) {
      q.strokeStyle = col;
      q.lineWidth = w;
      q.beginPath();
      for (const x of [6, 214]) {
        q.moveTo(x, 92);
        q.lineTo(x, 12);
      }
      q.moveTo(6, 20);
      q.lineTo(214, 20);
      q.stroke();
    }
    q.fillStyle = '#ffd98a';
    for (const x of [6, 214]) {
      q.beginPath();
      q.arc(x, 8, 6, 0, 7);
      q.fill();
    }
  });
// the tower's wall cut open: solid masonry, plastered inside, painted outside in the same rings
const wallPic = (s) =>
  tex(96, 960, (q) => {
    const g = q.createLinearGradient(0, 0, 96, 0);
    g.addColorStop(0, '#48568f');
    g.addColorStop(1, '#2f3b72');
    q.fillStyle = g;
    q.fillRect(0, 0, 96, 960);
    for (let i = 0; i < 500; i++) {
      q.fillStyle = i % 2 ? 'rgba(176,192,236,.10)' : 'rgba(14,18,60,.14)';
      q.beginPath();
      q.ellipse(hash(i, 1) * 96, hash(i, 2) * 960, 3 + hash(i, 3) * 9, 2 + hash(i, 4) * 4, 0, 0, 7);
      q.fill();
    }
    const o = s < 0 ? 0 : 78,
      n = s < 0 ? 90 : 0;
    for (const [a, b, col] of [
      [0, 0.2, '#dfe5f5'],
      [0.2, 0.4, '#6480c4'],
      [0.4, 0.62, '#dfe5f5'],
      [0.62, 0.8, '#6480c4'],
      [0.8, 1, '#dfe5f5'],
    ]) {
      q.fillStyle = col;
      q.fillRect(o, 960 * (1 - b), 18, 960 * (b - a) + 1);
    }
    q.fillStyle = '#c6cbe2';
    q.fillRect(n, 0, 6, 960);
    q.fillStyle = 'rgba(20,24,66,.5)';
    q.fillRect(s < 0 ? 18 : 75, 0, 3, 960);
  });
const path = WAY.map((p, i) => ({ x: p[0], y: p[1], s: 0, i }));
for (let i = 1; i < path.length; i++) path[i].s = path[i - 1].s + Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
const END = path[path.length - 1].s;
const along = (s) => {
  let i = 1;
  while (i < path.length - 1 && path[i].s < s) i++;
  const a = path[i - 1],
    b = path[i],
    u = clamp((s - a.s) / (b.s - a.s));
  return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), dir: Math.sign(b.x - a.x) || 1, steep: Math.abs(b.y - a.y) > 200, i };
};
const HATCH = path.findIndex((p) => p.x === 500 && p.y === 880);
export class Lighthouse extends Room {
  constructor(...a) {
    super(...a);
    this.files = ['light0', 'light1', 'light5', 'light2', 'light6'];
    this.s = 0;
    this.want = 0;
    this.cx = 760;
    this.cy = TY1;
    this.scope = 0;
    this.scopeK = 0;
  }
  // how much of the world the view shows: closer at the top, where there is less height; up = 0 in the keeper's room .. 1 at the lamp
  size(asp, up = 1) {
    const top = Math.min(930, (RW * 0.985) / asp),
      low = Math.min(1740, (asp < 1 ? 800 : 1290) / asp),
      h = lerp(Math.max(low, 430), top, up);
    return [h * asp, h];
  }
  *steps(T) {
    this.begin();
    const { put, pic, glow, live, scene: sc } = this,
      next = () => prep(this.r, sc, this.cam),
      P = PANO;
    this.far = [];
    const far = (m, k = 1) => {
      m.userData.home = m.position.x;
      m.userData.k = k;
      this.far.push(m);
      return m;
    };
    this.back = put(9000, 6000, mat(flatFrag, { uC: { value: new THREE.Vector4(0.03, 0.1, 0.24, 1) } }), 836, 2000, -3);
    this.pano = [T.light2, T.light6].map((t, i) => far(put(P.half, P.h, pic(t), P.x + P.half * (i + 0.5), P.y + P.h / 2, 0)));
    const [mx, my, mr] = P.moon;
    far(glow(mx, my, mr * 9, mr * 9, [0.55, 0.72, 1], 0.5, 0.1));
    far(put(4.6 * mr, 4.6 * mr, pic(this.X.moon), mx, my, 0.2));
    far(put(420, 330, live(roadFrag, {}, true), mx, P.hor + 166, 0.3));
    this.cloud = [0, 2, 1].map((i, n) => {
      const t = this.X['cloud' + i],
        k = [0.42, 0.3, 0.36][n];
      return far(put(t.image.width * k, t.image.height * k, pic(t, 0.95), 0, [268, 330, 240][n], 0.4 + n * 0.1));
    });
    yield next();
    this.sails = far(put(P.mill[2] * 1.36, P.mill[2] * 1.36, pic(this.X.sails), P.mill[0], P.mill[1] - P.mill[2] * HUB, 0.6));
    for (const [i, x, y, k] of [
      [0, 128, 536, 0.52],
      [1, 712, 498, 0.42],
      [2, 768, 492, 0.38],
    ])
      far(put(STACKS[i].w * k, STACKS[i].h * k, pic(this.X['stack' + i]), x, y - (STACKS[i].h * k) / 2 + 26 * k, 0.45));
    {
      const t = new THREE.CanvasTexture(boatCanvas(2));
      t.premultiplyAlpha = true;
      t.generateMipmaps = false;
      t.minFilter = THREE.LinearFilter;
      const k = 0.42,
        g = (this.boat = put(BOAT.w * k, BOAT.h * k, pic(t), P.boat[0], P.boat[1] - BOAT.h * k * 0.36, 0.7));
      far(g);
      this.boatGlow = far(glow(P.boat[0], P.boat[1] - 10, 70, 50, [1, 0.72, 0.3], 0.5, 0.71));
    }
    yield next();
    {
      const Q = P.kraken,
        sc2 = (this.deepSea = new THREE.Scene()),
        rt = (this.seaRT = new THREE.WebGLRenderTarget(1185, 699, { samples: 4, generateMipmaps: false }));
      yield;
      this.kraken = new Kraken(sc2, this.S, this.X, 6);
      yield;
      this.kraken.off = true;
      this.seaCam = new THREE.OrthographicCamera(SEAPIC.x, SEAPIC.x + SEAPIC.w, -SEAPIC.y, -(SEAPIC.y + SEAPIC.h), -2000, 2000);
      this.kv = { x0: HOME.x - 400, w: 900 };
      this.sea = far(put(SEAPIC.w * Q.k, SEAPIC.h * Q.k, pic(rt.texture), Q.x, Q.y + (SEAPIC.y + SEAPIC.h / 2 - HOME.y) * Q.k, 0.8));
      yield;
      this.kraken.update(0, 0.02, this.kv, [HOME.x + 330, HOME.y - 700], 1.5);
      yield;
      const all = [];
      sc2.traverse((o) => {
        if (o.material) all.push(o);
      });
      const seen = new Set();
      for (const o of all) {
        const id = o.material.fragmentShader + o.material.vertexShader;
        if (seen.has(id)) continue;
        seen.add(id);
        const r = this.r,
          old = r.getRenderTarget();
        r.setRenderTarget(rt);
        r.compile(o, this.seaCam, sc2);
        r.setRenderTarget(old);
        yield;
      }
      this.drawSea(0, 0.02);
      yield;
    }
    // the high mountain's falls run here as they do outside; where the picture shows leaves (green, not blue) they pass behind
    yield next();
    {
      const K = 0.17;
      this.falls = P.falls.map(([x0, a, b, w0, w1]) => {
        const x = x0 - P.peakX,
          y = (a + b) / 2,
          m = water(this.S, (w1 * 6) / K, (b - a) / K + 90, [x / K, a / K, b / K], [w0 / K, w1 / K], 0, true),
          q = m.material;
        q.uniforms.uAt = { value: new THREE.Vector2(x / K, -y / K) };
        q.uniforms.uView = { value: T.light6 };
        q.vertexShader =
          'uniform vec2 uAt; varying vec2 vUv; varying vec2 vW; void main(){ vUv = uv; vW = position.xy + uAt; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
        q.fragmentShader = q.fragmentShader
          .replace('void main(){', 'uniform sampler2D uView; void main(){')
          .replace(
            /}\s*$/,
            ` vec3 q = texture2D(uView, vec2((vW.x * ${K} - ${(P.x + P.half).toFixed(1)}) / ${P.half}., 1. - (-vW.y * ${K} - ${P.y.toFixed(1)}) / ${P.h}.)).rgb; gl_FragColor *= smoothstep(-.02, .05, q.b - q.g); }`,
          );
        m.scale.setScalar(K);
        m.position.set(x, -y, 0);
        m.renderOrder = 0.7;
        sc.add(m);
        return far(m);
      });
    }
    // two clouds rest against the mountain
    this.rest2 = [
      [2895, 262, 3, 0.42, 0.95],
      [2545, 240, 1, 0.26, 0.9],
    ].map(([x, y, n, k, a]) => {
      const t = this.X['cloud' + n];
      return far(put(t.image.width * k, t.image.height * k, pic(t, a), x, y, 0.72));
    });
    yield next();
    this.shoot = far(put(260, 14, live(shootFrag, { uK: { value: 1 } }, true), 900, 130, 0.35));
    this.shoot.rotation.z = -0.32;
    const [lx, ly, rx, ry] = TOWER.lens;
    this.beams = put(3600, 1400, live(beamFrag, { uA: { value: 0 }, uK: { value: 0.5 } }, true), lx, ly, 1);
    for (const s of [-1, 1]) {
      const w = wallPic(s);
      put(96, 1894, pic(w), s < 0 ? TX0 - 40 : TX1 + 40, 936 + 947, 2.2);
    }
    put(TX1 - TX0, 1894, pic(T.light0), 836, 936 + 947, 2);
    put(9000, 700, mat(flatFrag, { uC: { value: new THREE.Vector4(0.05, 0.09, 0.2, 1) } }), 836, TY1 + 346, 2.4);
    yield next();
    this.room = put(PILLAR, LAMP_H, pic(T.light1), PILLAR / 2, LAMP_H / 2, 3);
    this.room2 = put(LAMP_W - PILLAR, LAMP_H, pic(T.light5), (LAMP_W + PILLAR) / 2, LAMP_H / 2, 3);
    glow(PILLAR, 356, 260, 260, [1, 0.7, 0.32], 0.34, 3.35);
    this.rail = put(220, 95, pic(railPic()), 558, 806, 3.1);
    this.lens = put(rx * 2, ry * 2, live(lensFrag, { uA: { value: 0 }, uHit: { value: 0 } }), lx, ly, 3.2);
    this.halo = glow(lx, ly, 640, 640, [1, 0.7, 0.32], 0.2, 3.3);
    this.flash = 0;
    glow(lx, 830, 1100, 260, [1, 0.64, 0.3], 0.16, 3.31);
    yield next();
    this.lamps = TOWER.lamps.slice(0, 6).map(([x, y]) => glow(x, y, 150, 150, [1, 0.72, 0.3], 0.42, 3.4));
    this.stove = glow(TOWER.stove[0], TOWER.stove[1], 270, 220, [1, 0.5, 0.2], 0.4, 3.4);
    glow(TOWER.stove[0], 2745, 520, 110, [1, 0.5, 0.2], 0.2, 3.41);
    glow(1006, 2574, 130, 130, [1, 0.72, 0.3], 0.4, 3.4);
    const size = (this.size0 = 164),
      q = (this.q = new LivingSheep({
        size,
        px: this.px,
        seed: 31,
        face: 0,
        leap: 0.3,
        calm: true,
        nap: false,
        look: { head: 1.02, eyes: [1.08, 1.08], ear: 0.55 },
        box: [-size * 0.7, size * 0.7, -size * 0.2, size * 1.22],
      }));
    yield;
    this.wear(capPic(), 84, 49, 74);
    this.lantern = this.wear(lampPic(), 50, 82, -92);
    this.keeper = put(q.w, q.h, mat(climbFrag, { map: { value: q.rt.texture }, uLow: { value: 1 } }), 640, 0, 5);
    this.keeper.material.vertexShader = worldVert;
    this.keeper.frustumCulled = false;
    this.warmth = glow(0, 0, 240, 240, [1, 0.7, 0.3], 0.34, 5.1);
    yield;
    q.draw(this.r, null);
    yield next();
    this.dust(30, (i) => ({ x: TX0 + 60 + hash(i, 1) * 980, y: 1000 + hash(i, 2) * 1700 }), '1., .86, .6', 20);
    this.ring = put(1, 1, live(scopeFrag, { uAsp: { value: 1 }, uK: { value: 0 } }), 836, 400, 90);
    this.ring.frustumCulled = false;
    this.ring.visible = false;
    this.cover();
    this.state = 2;
    yield next();
  }
  enter() {
    super.enter();
    this.s = 0;
    this.want = 0;
    this.cx = 700;
    this.cy = TY1;
    this.follow = false;
    this.scope = this.scopeK = 0;
    this.nextShoot = 6;
    this.rest = 0;
  }
  get up() {
    return this.want > END / 2;
  }
  // the keeper sets off, up or down, and the view goes along
  climb(up = !this.up) {
    if (this.scope) this.scope = 0;
    this.want = up ? END : 0;
    this.follow = true;
    this.v = this.vy = 0;
    this.onUp && this.onUp(up);
  }
  pan(dx, dy = 0) {
    if (this.scope) {
      this.ax = clamp(this.ax - dx, 60, 2980);
      this.ay = clamp(this.ay - dy, 130, 640);
      return;
    }
    this.cx -= dx;
    this.cy -= dy;
    this.v = this.vy = 0;
    this.follow = false;
  }
  glide(v, w = 0) {
    if (this.scope) return;
    this.v = v;
    this.vy = w;
  }
  leave() {
    if (this.scope) {
      this.scope = 0;
      return;
    }
    super.leave();
  }
  look2(land) {
    this.scope = 1;
    this.ax = land ? 2300 : 306;
    this.ay = land ? 540 : 520;
    const k = this.kraken;
    if (!land && k.rise < 0.1) {
      k.p = 9;
      k.guests.leave();
    }
  }
  // the pictures behind the telescope: a sharper one for the half that is looked at, given back afterwards
  fine(halfW) {
    const T = this.T,
      P = PANO;
    this.pano.forEach((m, i) => {
      const n = ['light3', 'light7'][i],
        c = P.x + P.half * (i + 0.5),
        need = this.scope && Math.abs(this.ax - c) < P.half / 2 + halfW,
        u = m.material.uniforms.map;
      if (need && !T[n] && this.fetching !== n) {
        if (this.fetching) return;
        this.fetching = n;
        this.feeder.load(
          this.base + 'level/tiles/' + n + '.webp',
          (t) => {
            this.fetching = null;
            if (this.T !== T) {
              t.free();
              return;
            }
            T[n] = t;
            u.value = t;
          },
          () => {
            this.fetching = null;
          },
        );
      } else if (!need && T[n] && this.scopeK < 0.01 + (this.scope ? 1 : 0)) {
        u.value = T[['light2', 'light6'][i]];
        T[n].free();
        delete T[n];
      }
    });
  }
  drawSea(t, dt) {
    const r = this.r,
      k = this.kraken;
    k.update(t, dt, this.kv, [HOME.x + 330, HOME.y - 700], 1.5);
    const old = r.getRenderTarget(),
      a = r.getClearAlpha(),
      c = r.getClearColor((this.col = this.col || new THREE.Color()));
    r.setRenderTarget(this.seaRT);
    r.setClearColor(0, 0);
    r.clear();
    r.render(this.deepSea, this.seaCam);
    r.setRenderTarget(old);
    r.setClearColor(c, a);
  }
  free() {
    const R = this.state === 2 && !this.on;
    super.free();
    if (!R) return;
    this.deepSea.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const u = o.material.uniforms,
          t = u && u.map && u.map.value;
        if (t && t.isCanvasTexture) t.dispose();
        o.material.dispose();
      }
    });
    this.seaRT.dispose();
    this.deepSea = this.kraken = this.seaRT = null;
  }
  tap(px, py) {
    const [x, y] = this.at(px, py),
      near = (a, b, r) => Math.hypot(x - a, y - b) < r,
      [lx, ly, rx, ry] = TOWER.lens,
      D = TOWER.door,
      sh = this.shift || 0;
    const sea = () => {
      const Q = PANO.kraken;
      return (
        y < 640 &&
        this.kraken.tap(HOME.x + (x - this.sea.position.x + this.sea.userData.home - Q.x) / Q.k - SEAMID, HOME.y + (y - Q.y) / Q.k)
      );
    };
    if (this.scope) {
      const [w, h] = this.wh,
        r = Math.min(w, h) * 0.475;
      if (Math.hypot(x - this.cam.left - w / 2, y + this.cam.top - h / 2) > r) {
        this.scope = 0;
        return;
      }
      sea();
      return;
    }
    if (Math.abs(x - this.kx) < 84 && y > this.ky - 190 && y < this.ky + 14) {
      const go = Math.abs(this.want - this.s) > 1;
      baa(null, 59, 150);
      this.q.bleat();
      if (go || this.up) this.q.hop();
      else this.climb(true);
      return;
    }
    if (y < 960) {
      const [sx, sy] = TOWER.scope;
      if (Math.abs(x - sx) < 130 && Math.abs(y - sy) < 90) {
        this.look2();
        return;
      }
      {
        const [a, b] = TOWER.scope2;
        if (Math.abs(x - a) < 130 && Math.abs(y - b) < 90) {
          this.look2(true);
          return;
        }
      }
      if (Math.abs(x - lx) < rx * 1.15 && y > ly - ry - 50 && y < ly + ry + 90) {
        this.flash = 1;
        chime(2, 3);
        return;
      }
      if (x > 420 && x < 700 && y > 780) {
        this.climb(!this.up);
        return;
      }
      sea();
      return;
    }
    if (Math.abs(x - D.x) < D.w * 0.7 && y > D.y - D.h - 24 && y < D.y + 40) {
      this.leave();
      return;
    }
    if (near(...TOWER.stove, 90)) {
      this.stove.userData.hit = 0.9;
      crackle();
      return;
    }
    for (const m of this.lamps)
      if (near(m.position.x, -m.position.y, 64)) {
        m.userData.hit = 0.8;
        chime(1);
        return;
      }
    if (x > 460 && x < 1210) this.climb(!this.up);
  }
  frame(t, dt, asp, W, H, dpr) {
    if (!this.tick(t, dt, asp, W, H, dpr)) return;
    // ---- the keeper on the way
    const q = this.q,
      d = this.want - this.s,
      go = Math.abs(d) > 0.5;
    {
      const v = Math.sign(d) * Math.min(Math.abs(d), 305 * dt);
      this.s = clamp(this.s + v, 0, END);
      this.steps0 = (this.steps0 || 0) + Math.abs(v);
    }
    const p = along(this.s);
    this.kx = p.x;
    this.ky = p.y;
    q.nextLook = 1e9;
    this.rest = go ? 0 : this.rest + dt;
    q.face = go
      ? p.dir * Math.sign(d)
      : this.s >= END - 1
        ? this.rest % 11 < 7.5
          ? -1
          : 0
        : this.rest < 4
          ? 0
          : [0, 1, 0, -1][Math.floor(this.rest / 3) % 4];
    q.p.stride = lerp(q.p.stride, go ? 1 : 0, Math.min(1, dt * 9));
    q.p.step = this.steps0 * 0.082;
    if (go && Math.floor(q.p.step / Math.PI) !== this.foot) hoof(null, p.steep ? 1 : 2, 0.7);
    this.foot = Math.floor(q.p.step / Math.PI);
    q.update(t, dt);
    this.lantern.visible = p.y > 900 || go;
    this.lantern.rotation.z = Math.sin(t * 2.1) * 0.1;
    const low = p.i <= HATCH,
      bob = p.steep && go ? Math.abs(Math.sin(this.steps0 * 0.082)) * 5 : 0;
    this.keeper.material.uniforms.uLow.value = low ? 1 : 0;
    this.rail.renderOrder = low || p.i > HATCH + 3 ? 3.1 : 5.05;
    this.keeper.position.set(p.x, -(p.y - (q.h / 2 - this.size0 * 0.2)) + q.up + bob + 3, 0);
    this.keeper.rotation.z = q.tilt;
    this.warmth.position.set(p.x, -(p.y - 60), 0);
    this.warmth.userData.a = this.lantern.visible ? 0.34 : 0;
    if (go || (this.odd = !this.odd)) q.draw(this.r, [-0.5, 0.7]);
    // ---- the view
    if (this.follow) {
      const top = this.s > path[HATCH].s,
        k = Math.min(1, dt * (go ? 2.6 : 1.7)),
        [, h] = this.size(asp, smooth(1500, 760, this.cy));
      this.cy += ((top ? 440 : p.y - h * 0.12) - this.cy) * k;
      const sea = top && !go && this.asp < 1 && this.rest > 1.2;
      this.cx +=
        ((sea ? 330 : top && this.asp >= 1 ? 836 : p.x) - this.cx) * (sea ? Math.min(1, dt * 0.9) * smooth(1.2, 2.6, this.rest) : k);
      if (!go && this.rest > (this.asp < 1 ? 8 : 3)) this.follow = false;
    }
    const up = smooth(1500, 760, this.cy);
    let [w, h] = this.size(asp, up);
    this.cy = clamp(this.cy, h / 2, TY1 - h / 2);
    const a = lerp(TX0 - 70, 6, up),
      b = lerp(TX1 + 70, LAMP_W - 6, up);
    this.top = up > 0.9;
    this.ends = [this.cx - w / 2 <= a + 4, this.cx + w / 2 >= b - 4];
    this.cx = w >= b - a ? (a + b) / 2 : clamp(this.cx, a + w / 2, b - w / 2);
    this.scopeK += (this.scope - this.scopeK) * Math.min(1, dt * 3.4);
    const K = this.scopeK < 0.004 ? 0 : this.scopeK > 0.996 ? 1 : this.scopeK,
      inn = K > 0.55;
    let cx = this.cx,
      cy = this.cy;
    if (K) {
      const H2 = 330 / Math.min(1, asp);
      h = lerp(h, H2, K);
      w = h * asp;
      cx = lerp(cx, this.ax, K);
      cy = lerp(cy, this.ay, K);
    }
    w *= this.zoom;
    h *= this.zoom;
    this.look(cx - w / 2, cy - h / 2, w, h);
    this.shift = K > 0.5 ? 0 : (cx - 836) * 0.05 * (1 - K);
    for (const m of this.far) if (m.userData.home != null) m.position.x = m.userData.home + this.shift;
    this.rest2.forEach((m, i) => {
      m.position.x += (i ? 7 : 11) * Math.sin(t * 0.045 + i * 2);
    });
    this.back.visible = true;
    const out = !inn && -this.cam.bottom > 0;
    this.room2.material.uniforms.uA.value = smooth(0.55, 0.95, up);
    for (const m of [this.room, this.room2, this.lens, this.halo, this.keeper, this.warmth, this.rail]) m.visible = out;
    this.ring.visible = K > 0.01;
    if (K) {
      this.ring.position.set(cx, -cy, 0);
      this.ring.scale.set(w, h, 1);
      this.ring.material.uniforms.uAsp.value = asp;
      this.ring.material.uniforms.uK.value = K;
    }
    this.fine(w / 2);
    // ---- lamp, sea, sky
    this.flash = Math.max(0, this.flash - dt * 0.4);
    const turn = (this.turn = (this.turn || 0.6) + dt * (0.34 + this.flash * 0.5));
    this.lens.material.uniforms.uA.value = turn * 1.0;
    this.lens.material.uniforms.uHit.value = this.flash;
    this.beams.material.uniforms.uA.value = turn;
    this.beams.material.uniforms.uK.value = (0.4 + this.flash * 0.35) * (inn ? 0.4 : 1);
    this.halo.userData.a = 0.17 + 0.2 * Math.pow(Math.abs(Math.cos(turn)), 14) + this.flash * 0.3;
    this.sails.rotation.z = -t * 0.45;
    {
      const b = this.boat,
        x = PANO.boat[0] + 26 * Math.sin(t * 0.045),
        y = Math.sin(t * 0.9) * 1.2;
      b.position.x = x + this.shift;
      b.position.y = -(PANO.boat[1] - BOAT.h * 0.42 * 0.36) + y;
      b.rotation.z = Math.sin(t * 0.7) * 0.03;
      this.boatGlow.position.x = b.position.x - 14;
    }
    this.cloud.forEach((m, i) => {
      m.position.x = ((t * (5 - i * 2) + 300 + i * 1130) % 3700) - 340 + this.shift;
    });
    if (cy - h / 2 < 640 && (this.scope || cx - w / 2 < 460) && (dt > 0 || !this.seen) && (this.scope || (this.beat = !this.beat))) {
      this.seen = true;
      this.drawSea(t, dt * (this.scope ? 1 : 2));
    }
    {
      const k = (this.nextShoot -= dt);
      this.shoot.visible = k < 0;
      if (k < 0) {
        this.shoot.material.uniforms.uK.value = -k / 1.3;
        if (k < -1.3) {
          this.nextShoot = 9 + 8 * hash(Math.floor(t), 2);
          this.shoot.userData.home = 400 + 2300 * hash(Math.floor(t), 5);
          this.shoot.position.y = -(90 + 90 * hash(Math.floor(t), 6));
        }
      }
    }
    this.motes.visible = cy + h / 2 > 960;
    if (this.motes.visible)
      this.drift(t, h, dpr, (m) => [
        m.x + Math.sin(t * 0.3 * m.s + m.ph) * 30,
        m.y + Math.sin(t * 0.4 * m.s + m.ph) * 24,
        Math.max(0, Math.sin(t * m.s + m.ph)) * 0.4,
      ]);
    this.r.render(this.scene, this.cam);
  }
}
