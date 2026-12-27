// The second dream, after the evening on which Benjamin is missing: hardly a dream yet. Small things from home drift through the clouds, out of
// focus. Whoever touches one sees it get sharper, and just before it is quite there it slips away; its sound is heard through a wall. Between
// them comes and goes something round and bright, each time something else, and never sharp. In the end it has colours: it is the ball of the
// third dream, but nobody can know that yet. Then a sheep in the mist, seen from behind. A bell, and it walks on. Was it Benjamin?
// Nothing has to be done, and nothing is said. Called by the story: `# fx: dream mist`.
import * as THREE from 'three';
import { Slumber, fullVert, canvas, texture } from './slumber.js';
import { LivingSheep } from '../sheeplife.js';
import { RoundSheep } from '../sheepround.js';
import { beachball } from './crayon.js';
import { clamp, lerp, smooth } from './util.js';
import { trace, glow, jingle } from './sound.js';

// when they come, where they drift from and to (parts of half the picture), how they lean
const THINGS = [
    { what: 'shoe', at: 1.2, from: [-0.5, -0.2], to: [0.12, 0.1], lean: 0.12 },
    { what: 'cup', at: 4.5, from: [0.5, 0.2], to: [-0.08, -0.12], lean: -0.1 },
    { what: 'key', at: 7.8, from: [-0.36, 0.34], to: [0.18, -0.16], lean: 0.3 },
    { what: 'crayon', at: 11.1, from: [0.42, -0.34], to: [-0.12, 0.1], lean: -0.16 },
  ],
  STAY = 5, // so long one is there, if nobody touches it
  ROUND = [
    { what: 'moon', at: 3, from: [0.42, 0.42], to: [0.3, 0.3] },
    { what: 'clock', at: 6.3, from: [-0.45, -0.3], to: [-0.3, -0.36] },
    { what: 'lamp', at: 9.6, from: [0.5, -0.05], to: [0.32, 0.08] },
    { what: 'ball', at: 13.2, from: [-0.12, 0.5], to: [0.04, 0.12] },
  ],
  SHEEP = 15.6, // it stands in the mist
  BELL = 3.2, // so long it stands there, if nobody calls
  WALK = 5, // and so long it walks
  AWAY = 2.46; // which way: not quite from behind, or one would see nothing but wool. No face, only an ear and the back of the head

const planeVert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
// out of focus, as an eye (or a camera) sees it: every point becomes a disc
const softFrag = /* glsl */ `uniform sampler2D uMap; uniform float uBlur, uA, uFog, uLod; varying vec2 vUv;
void main(){
  vec4 c = vec4(0.); float n = 0., lod = max(0., log2(uBlur * uLod));
  for (int i = 0; i < 40; i++) {
    float r = sqrt((float(i) + .5) / 40.), a = float(i) * 2.39996; vec2 p = vUv + uBlur * r * vec2(cos(a), sin(a));
    vec4 s = textureLod(uMap, p, lod); float w = 1. + 1.6 * dot(s.rgb, vec3(.33)); c += s * w; n += w;
  }
  c /= n; c.rgb = mix(c.rgb, vec3(.66, .62, .86) * c.a, uFog); gl_FragColor = c * uA;
}`;
const noise = /* glsl */ `float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
float fog(vec2 p){ return .5 * n(p) + .27 * n(p * 2.1 + 7.) + .15 * n(p * 4.3 + 3.) + .08 * n(p * 8.7); }`;
// inside the clouds: a light somewhere behind them, and lamps of a far town, or stars, out of focus
const backFrag = /* glsl */ `uniform float uT, uAsp, uWob; varying vec2 vUv; ${noise}
void main(){
  vec2 p = (vUv - .5) * 2. * vec2(uAsp, 1.); float t = uT * .05;
  vec3 c = mix(vec3(.20, .20, .46), vec3(.50, .44, .76), vUv.y);
  c = mix(c, vec3(1., .78, .78), .72 * exp(-dot(p - vec2(.25, .2), p - vec2(.25, .2)) * 1.1));
  for (int i = 0; i < 16; i++) {
    float k = float(i), a = h(vec2(k, 3.)), b = h(vec2(k, 9.)), r = .05 + .11 * h(vec2(k, 5.));
    vec2 q = vec2((fract(a + t * (.12 + .2 * b)) * 2.6 - 1.3) * max(uAsp, .7), b * 2. - 1. + .06 * uWob * sin(uT * .4 + k));
    float d = length(p - q), disc = smoothstep(r, r * .82, d) * (.72 + .5 * smoothstep(r * .5, r, d));
    vec3 l = mix(vec3(1., .80, .56), i % 3 == 0 ? vec3(.62, .74, 1.) : vec3(1., .66, .72), step(.45, a));
    c += l * disc * .26 * (.55 + .45 * sin(uT * (.3 + .4 * b) + k * 2.));
  }
  float f = fog(p * .9 + vec2(t, -t * .4)); c = mix(c, vec3(.72, .68, .92), smoothstep(.4, .7, f) * .5);
  gl_FragColor = vec4(c, 1.);
}`;
// and shreds of cloud before it. uMist: how thick, uLow: how much more of it lies on the ground
const mistFrag = /* glsl */ `uniform float uT, uAsp, uMist, uLow; varying vec2 vUv; ${noise}
void main(){
  vec2 p = (vUv - .5) * 2. * vec2(uAsp, 1.); float t = uT * .11;
  float f = fog(p * vec2(.8, 1.2) + vec2(-t, t * .25)) * .7 + fog(p * vec2(1.6, 2.) + vec2(t * 1.3, 4.)) * .3;
  float a = smoothstep(.40, .74, f) * uMist; a = max(a, uLow * smoothstep(.05, -.75, p.y + (f - .5) * .9));
  gl_FragColor = vec4(mix(vec3(.58, .54, .82), vec3(.82, .76, .94), f), min(a, 1.));
}`;

// ---- the things, painted without an outline: that is how one remembers them. They fill the middle half of the picture
const round = (x, a, b, r, col) => {
  x.fillStyle = col;
  x.beginPath();
  x.arc(a, b, r, 0, 7);
  x.fill();
};
const shade = (x, x0, y0, x1, y1, ...cols) => {
  const g = x.createLinearGradient(x0, y0, x1, y1);
  cols.forEach((c, i) => g.addColorStop(i / (cols.length - 1), c));
  return g;
};
const shape = (x, col, d) => {
  x.fillStyle = col;
  x.fill(new Path2D(d));
};
const stroke = (x, col, w, d) => {
  x.strokeStyle = col;
  x.lineWidth = w;
  x.stroke(new Path2D(d));
};
const PAINT = {
  // a very small one
  shoe(x) {
    shape(x, shade(x, 0, 170, 0, 340, '#5aa9e6', '#2c6cb8'), 'M142 172 C160 160 214 160 232 172 C238 206 262 224 300 236 C348 250 380 272 380 318 L142 322 C132 270 132 220 142 172Z');
    shape(x, 'rgba(18,44,104,.28)', 'M142 172 C160 160 214 160 232 172 C230 186 160 190 143 180Z');
    shape(x, shade(x, 0, 250, 0, 330, '#fffdf4', '#e4dccb'), 'M312 262 C352 256 384 276 384 322 L306 322 C296 300 298 274 312 262Z');
    shape(x, shade(x, 0, 316, 0, 350, '#fffaf0', '#cfc6bb'), 'M130 314 L388 314 C396 334 390 350 374 350 L144 350 C130 350 126 332 130 314Z');
    stroke(x, '#e2504a', 6, 'M134 331 L388 331');
    for (const [a, b] of [[232, 204], [252, 224], [276, 239]]) stroke(x, '#fffaf0', 9, `M${a - 26} ${b + 10} L${a + 14} ${b - 4}`);
    stroke(x, '#fffaf0', 8, 'M236 196 C262 160 288 176 246 200 C290 196 288 226 244 204');
    round(x, 176, 244, 17, '#fff3d0');
    round(x, 176, 244, 8, '#f2b53a');
  },
  // three toothbrushes: the small one, and the two others
  cup(x) {
    const brush = (a, b, len, lean, col, k) => {
      x.save();
      x.translate(a, b);
      x.rotate(lean);
      x.fillStyle = shade(x, -9 * k, 0, 9 * k, 0, '#ffffff', col, col);
      x.beginPath();
      x.roundRect(-7 * k, -len, 14 * k, len, 7 * k);
      x.fill();
      x.fillStyle = '#fdfbff';
      x.beginPath();
      x.roundRect(5 * k, -len + 3, 19 * k, 46 * k, 4);
      x.fill();
      x.fillStyle = col;
      x.fillRect(5 * k, -len + 17 * k, 19 * k, 13 * k);
      x.restore();
    };
    brush(238, 330, 206, -0.3, '#37a062', 1);
    brush(276, 330, 222, 0.27, '#3b7fd4', 1.04);
    brush(252, 326, 146, 0.03, '#e2504a', 1.1);
    shape(x, shade(x, 184, 0, 330, 0, 'rgba(214,236,255,.86)', 'rgba(158,200,236,.58)', 'rgba(228,244,255,.82)'), 'M182 236 L330 236 L314 372 C312 384 200 384 198 372Z');
    shape(x, 'rgba(255,255,255,.75)', 'M196 250 L212 250 L220 360 L208 360Z');
    stroke(x, 'rgba(255,255,255,.95)', 6, 'M182 237 C214 247 298 247 330 237');
  },
  // the key to a house
  key(x) {
    const brass = shade(x, 130, 160, 380, 340, '#ffe9a3', '#dda13a', '#a8691f');
    x.save();
    x.translate(256, 256);
    x.rotate(-0.5);
    x.translate(-256, -256);
    x.strokeStyle = brass;
    x.lineWidth = 27;
    x.beginPath();
    x.arc(178, 246, 45, 0, 7);
    x.stroke();
    x.fillStyle = brass;
    x.beginPath();
    x.roundRect(222, 234, 172, 24, 10);
    x.fill();
    x.fillRect(338, 250, 17, 42);
    x.fillRect(366, 250, 19, 54);
    stroke(x, 'rgba(255,250,220,.85)', 6, 'M230 240 L380 240');
    x.restore();
    // and what hangs on it
    stroke(x, '#c5cbe0', 6, 'M170 300 C158 318 160 330 170 342');
    shape(x, '#e2504a', 'M172 330 L214 366 L130 366Z');
    shape(x, '#fff3dc', 'M142 364 L202 364 L202 404 L142 404Z');
    shape(x, '#f2b53a', 'M164 376 L180 376 L180 404 L164 404Z');
  },
  // worn down, and what it has just drawn
  crayon(x) {
    stroke(x, 'rgba(226,59,51,.75)', 13, 'M120 352 C150 318 168 384 196 346 C220 312 232 386 262 344 C284 318 300 366 326 340');
    x.save();
    x.translate(262, 238);
    x.rotate(-0.72);
    x.fillStyle = shade(x, 0, -31, 0, 31, '#ff8d7e', '#e23b33', '#9e211f');
    x.beginPath();
    x.roundRect(-92, -30, 196, 60, 9);
    x.fill();
    x.beginPath();
    x.moveTo(-90, -29);
    x.lineTo(-136, -9);
    x.quadraticCurveTo(-143, 0, -136, 9);
    x.lineTo(-90, 29);
    x.fill();
    x.fillStyle = shade(x, 0, -32, 0, 32, '#ffd9c9', '#f0766a', '#b63a35');
    x.fillRect(-58, -32, 128, 64);
    x.fillStyle = 'rgba(70,20,30,.55)';
    x.fillRect(-50, -32, 6, 64);
    x.fillRect(56, -32, 6, 64);
    x.beginPath();
    x.ellipse(4, 0, 34, 15, 0, 0, 7);
    x.fill();
    x.restore();
  },
  // ---- the round thing
  clock(x) {
    round(x, 256, 256, 128, '#54608f');
    round(x, 256, 256, 112, '#fff8e8');
    for (let i = 0; i < 12; i++) round(x, 256 + 92 * Math.cos(i * 0.5236), 256 + 92 * Math.sin(i * 0.5236), i % 3 ? 5 : 10, '#3c4470');
    x.lineCap = 'round';
    stroke(x, '#3c4470', 17, 'M256 256 L212 214');
    stroke(x, '#3c4470', 13, 'M256 256 L300 186');
  },
  lamp(x) {
    const g = x.createRadialGradient(256, 256, 20, 256, 256, 128);
    g.addColorStop(0, '#fffbe6');
    g.addColorStop(0.55, '#ffdc8c');
    g.addColorStop(1, '#f5a04a');
    round(x, 256, 256, 124, g);
  },
};

export class Dream extends Slumber {
  constructor(L) {
    super(L, 77);
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -5, 5);
    const plane = new THREE.PlaneGeometry(1, 1),
      full = new THREE.PlaneGeometry(2, 2),
      put = (geo, vert, frag, u, order, o) => {
        const m = new THREE.Mesh(geo, this.mat(vert, frag, u, { transparent: true, depthTest: false, depthWrite: false, ...o }));
        m.frustumCulled = false;
        m.renderOrder = order;
        this.scene.add(m);
        return m;
      },
      soft = (map, size, order) => {
        const m = put(plane, planeVert, softFrag, { uMap: { value: map }, uBlur: { value: 0.2 }, uA: { value: 0 }, uFog: { value: 0 }, uLod: { value: size / 5 } }, order, { premultipliedAlpha: true });
        m.visible = false;
        return m;
      },
      painted = (what) => {
        let c, x;
        if (what === 'ball') {
          [c, x] = canvas(512, 512);
          x.beginPath();
          x.arc(256, 256, 128, 0, 7);
          x.clip();
          x.drawImage(beachball(), 126, 126, 260, 260);
        } else {
          [c, x] = canvas(512, 512);
          x.lineCap = x.lineJoin = 'round';
          PAINT[what](x);
        }
        const t = texture(c);
        t.premultiplyAlpha = true;
        this.bin.push(t);
        L.renderer.initTexture(t);
        return t;
      };
    this.bin.push(plane, full);
    put(full, fullVert, backFrag, {}, 0, { transparent: false });
    this.rounds = ROUND.map((o) => ({ ...o, m: soft(o.what === 'moon' ? L.X.moon : painted(o.what), 512, 2), off: 0, tap: Infinity }));
    this.things = THINGS.map((o) => ({ ...o, m: soft(painted(o.what), 512, 4), tap: Infinity }));
    this.mist = put(full, fullVert, mistFrag, { uMist: { value: 0.5 }, uLow: { value: 0 } }, 6);
    // the sheep: one of those from the meadow
    const q = (this.sheep = new LivingSheep({ size: 132, px: 4, seed: 21, face: 0, look: 1, leap: 0.2, calm: true, nap: false }));
    q.become(new RoundSheep(1));
    for (const e of q.m.eyes) e.g.visible = false; // they would peep out at the side
    q.heading = q.p.turn = AWAY;
    this.bin.push({ dispose: () => q.rt.dispose() });
    this.away = soft(q.rt.texture, 1, 5);
    this.bell = Infinity;
    this.gait = 0;
    this.resize();
    q.update(0, 0.02);
    q.draw(L.renderer);
    for (const s of [this.scene, this.lens]) L.renderer.compile(s, s === this.lens ? this.flat : this.cam);
  }
  fit(a) {
    this.cam.left = -a;
    this.cam.right = a;
    this.cam.updateProjectionMatrix();
    this.a = a;
    this.size = lerp(1.12, 1.9, smooth(0.45, 1.3, a)); // of a whole picture; the thing in it is half as large
  }
  // ---- what the player may do: touch
  touch(x, y) {
    const { W, H } = this.L;
    this.reach((x / W) * 2 * this.a - this.a, 1 - (y / H) * 2);
  }
  key() {
    this.reach(0, 0);
  }
  reach(x, y) {
    const T = this.T;
    if (T > SHEEP + 0.9) return this.call();
    // the nearest thing that is there; nobody has to aim
    let best = null,
      far = 0.75;
    for (const o of [...this.things, ...this.rounds]) {
      if (o.tap < Infinity || o.m.material.uniforms.uA.value < 0.15) continue;
      const d = Math.hypot(o.m.position.x - x, o.m.position.y - y) + (this.rounds.includes(o) ? 0.12 : 0);
      if (d < far) [best, far] = [o, d];
    }
    if (!best) return;
    best.tap = T;
    const i = this.rounds.indexOf(best);
    if (i < 0) trace(best.what, best.m.position.x / this.a);
    else glow(i);
  }
  // it hears it, and goes
  call() {
    if (this.bell < Infinity) return;
    this.bell = this.T;
    jingle();
  }
  // ---- what happens
  drift(T) {
    const { a, size } = this,
      wide = Math.min(a, 1.25);
    for (const o of this.things) {
      const s = T - o.at,
        U = o.m.material.uniforms,
        k = T - o.tap,
        // touched, it stays until it has slipped away; otherwise it just passes
        off = o.tap < Infinity ? smooth(1.5, 2.5, k) : smooth(STAY - 1.7, STAY, s);
      o.m.visible = s > 0 && off < 1;
      if (!o.m.visible) continue;
      const t = s / STAY,
        near = o.tap < Infinity ? smooth(0, 0.95, k) : 0;
      U.uA.value = smooth(0, 1.3, s) * (1 - off);
      // by itself it gets half as sharp as it could. Touched, almost; and then not
      U.uBlur.value = lerp(lerp(0.17, 0.062, smooth(0.2, 2.3, s) * (1 - 0.5 * smooth(3, STAY, s))), 0.011, near) + 0.16 * off * off + 0.006 * (1 - near) * Math.sin(T * 1.9 + o.at);
      o.m.position.set(
        lerp(o.from[0], o.to[0], t) * wide + 0.03 * Math.sin(T * 0.7 + o.at),
        lerp(o.from[1], o.to[1], t) + 0.03 * Math.sin(T * 0.9 + o.at * 2) + (o.tap < Infinity ? 0.16 * off : 0),
        0,
      );
      o.m.rotation.z = o.lean * (1.3 - t) + 0.05 * Math.sin(T * 0.6 + o.at) + (o.tap < Infinity ? 0.3 * off * Math.sign(o.lean) : 0);
      o.m.scale.setScalar(size * (0.82 + 0.26 * t + 0.1 * near - 0.2 * off));
    }
    for (const o of this.rounds) {
      const s = T - o.at,
        U = o.m.material.uniforms,
        k = Math.max(0, T - o.tap),
        last = o.what === 'ball',
        len = last ? 3.4 : 2.9;
      o.m.visible = s > 0 && s < len;
      if (!o.m.visible) continue;
      const t = s / len;
      U.uA.value = 0.9 * smooth(0, 1, s) * (1 - smooth(len - 1.1, len, s));
      // the moon is painted 4.6 of its radii wide, the others 4
      U.uBlur.value = 0.1 - 0.018 * Math.sin(Math.PI * t) + 0.05 * smooth(0, 0.8, k);
      o.m.position.set(lerp(o.from[0], o.to[0], t) * wide * (1 + 0.2 * smooth(0, 1.5, k)), lerp(o.from[1], o.to[1], t), 0);
      o.m.scale.setScalar(size * (last ? 0.85 : 0.62) * (o.what === 'moon' ? 1.15 : 1) * (0.9 + 0.2 * t - 0.25 * smooth(0, 1.5, k)));
      o.m.rotation.z = last ? 0.5 * T : 0;
    }
  }
  stray(T, dt) {
    const s = T - SHEEP,
      { sheep: q, away: m } = this,
      U = m.material.uniforms;
    m.visible = s > 0;
    if (!m.visible) return;
    if (s > BELL) this.call();
    const g = Math.max(0, T - this.bell - 0.45), // a moment: it pricks up its ears
      go = smooth(0, 0.7, g),
      w = clamp(g / (WALK - 0.4));
    this.gait += dt * 6.2 * go;
    q.update(T, dt);
    q.p.turn = AWAY + 0.35 * smooth(0, 2.5, g) + 0.05 * Math.sin(this.gait * 0.5) * go;
    q.p.gaze = 0.18 * smooth(0, 0.25, T - this.bell) * (1 - smooth(0.5, 1.2, g)); // it listens, and does not turn round
    q.p.step = this.gait;
    q.p.stride = go;
    q.p.squash = g === 0 && T > this.bell ? 0.05 * Math.sin(((T - this.bell) / 0.45) * Math.PI) : 0;
    q.draw(this.L.renderer);
    const k = lerp(0.74, 0.25, 1 - (1 - w) ** 1.6) * lerp(0.82, 1, smooth(0.45, 1.3, this.a)),
      foot = lerp(-0.4, 0.04, 1 - (1 - w) ** 1.6),
      unit = k / 132; // it is 132 high
    m.scale.set(q.w * unit, q.h * unit, 1);
    m.position.set(lerp(-0.1, 0.16, w) * Math.min(this.a, 1.3), foot + (q.h / 2 - q.foot) * unit + 0.012 * Math.abs(Math.sin(this.gait)) * go * k, 0);
    U.uBlur.value = lerp(0.075, 0.021, smooth(0.3, 2.2, s)) + 0.05 * smooth(0.45, 1, w);
    U.uFog.value = lerp(lerp(0.8, 0.4, smooth(0.2, 2.2, s)), 0.92, smooth(0.1, 1, w));
    U.uA.value = smooth(0, 1.6, s) * (1 - smooth(0.6, 1, w));
  }
  frame(dt) {
    if (!(dt = this.begin(dt, 24))) return false;
    this.resize();
    const T = this.T,
      u = this.u,
      end = Math.min(this.bell, 99) + WALK; // nobody has rung yet: some time
    if (T > end + 0.9) {
      this.close();
      return false;
    }
    u.uClear.value = 1;
    u.uPure.value = 0.45;
    u.uWob.value = this.still;
    u.uShow.value = smooth(0.5, 2.2, T) * (1 - smooth(end - 0.9, end + 0.5, T));
    u.uHole.value.copy(u.uU.value).multiplyScalar(lerp(0.12, 0.93, smooth(0.5, 2.8, T)) * (1 + 0.02 * u.uWob.value * Math.sin(T * 0.8)));
    this.drift(T);
    this.stray(T, dt);
    const M = this.mist.material.uniforms,
      late = smooth(SHEEP - 1.2, SHEEP + 1, T);
    M.uMist.value = lerp(0.5 + 0.12 * Math.sin(T * 0.5), 0.34, late) + 0.5 * smooth(1.5, WALK, T - this.bell);
    M.uLow.value = 0.92 * late;
    return this.show();
  }
}
