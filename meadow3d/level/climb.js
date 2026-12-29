// The high mountain comes to life: a sheep waits at the foot of the way and leads up to the tip, the bell up there swings, lanterns
// flicker, someone lives in the hut, clouds drift past. Painted in highpaint.js; places in climbplan.js; fall.js runs the water.
import * as THREE from 'three';
import { glowFrag, NOISE_GLSL } from './shaders.js';
import { Keeper } from './keeper.js';
import { ROUTE, STAIRS, BRIDGES, SAG, BRIDGE_BOX, POSTS, LAMP, HUT, BELL, RESTING, nearest, HUT_BOX, CHIMNEY, SIGN } from './climbplan.js';
import { HATBOX, sleepyHat } from './hats.js';
import { SHOP } from './homeplan.js';
import { clamp, lerp, smooth } from './util.js';
import { hoof, bell, baa } from './sound.js';
import { giftTex } from './gifts.js';
import { keep } from './keep.js';

const PACE = 215, // how fast it walks, units a second
  UP = 112; // and how fast it gets along on stairs
const FAR = ROUTE[ROUTE.length - 1].s - 2; // it stops just before the bell
const pointAt = (s) => {
  let lo = 0,
    hi = ROUTE.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (ROUTE[m].s <= s) lo = m;
    else hi = m;
  }
  const a = ROUTE[lo],
    b = ROUTE[hi],
    t = clamp((s - a.s) / (b.s - a.s || 1));
  let x = lerp(a.x, b.x, t),
    y = lerp(a.y, b.y, t);
  for (const [x0, y0, x1, y1] of BRIDGES)
    if (x > x0 && x < x1 && y > Math.min(y0, y1) - 70 && y < Math.max(y0, y1) + 70) {
      const u = (x - x0) / (x1 - x0),
        d = lerp(y0, y1, u) + SAG * Math.sin(Math.PI * u) - 6;
      y = lerp(y, d, smooth(0, 0.12, u) * smooth(1, 0.88, u));
    }
  return [x, y, a.dir];
};
// where it lands on each flight of stairs: on every second step or so [x, y, s]
const HOPS = STAIRS.map(({ at, dir }) => {
  const n = at.length - 1,
    m = Math.max(1, Math.round(n / 2));
  return Array.from({ length: m + 1 }, (_, j) => {
    const k = Math.round((j * n) / m),
      p = at[k];
    if (j === 0) return [p.x - 12 * dir, p.y, p.s - 14];
    if (j === m) return [p.x + 8 * dir, p.y, p.s + 9];
    return [(p.x + at[k - 1].x) / 2, p.y, (p.s + at[k - 1].s) / 2];
  });
});
// on stairs the sheep hops: where it is, how high over the steps, and how far it is through this hop (0 .. 1). null elsewhere
const hopAt = (s) => {
  const F = HOPS.find((h) => s > h[0][2] && s < h[h.length - 1][2]);
  if (!F) return null;
  const i = F.findIndex((p) => p[2] >= s),
    [a, b] = [F[i - 1], F[i]],
    f = (s - a[2]) / (b[2] - a[2]),
    u = clamp((f - 0.2) / 0.66), // it gathers itself, flies, lands
    air = 4 * u * (1 - u);
  return { x: lerp(a[0], b[0], u), y: lerp(a[1], b[1], u), lift: air * 17, f, u };
};
// smoke out of the hut's chimney: round puffs leave it one after the other, melt into each other, grow, lean with the wind and thin out
const PLUME = [250, 360, 0.2]; // width, height, where in the width the chimney stands
const plumeFrag = /* glsl */ `uniform float uTime, uWind; varying vec2 vUv;
${NOISE_GLSL}
float fold(vec2 p){ return vnoise(p) * .68 + vnoise(p * 2.3 + 3.7) * .32; }
void main(){
  vec2 p = vec2((vUv.x - ${PLUME[2].toFixed(2)}) * ${PLUME[0]}., vUv.y * ${PLUME[1]}.);
  float T = uTime * .9, k = floor(T), D = 0., L = 0., F = 0., W = 0.;
  for (int i = 0; i < 22; i++) {                                                   // the youngest puff first
    float id = k - float(i), age = (T - id) / 22., s = fract(sin(id * 12.99) * 43758.5), e = fract(s * 91.7);
    vec2 c = vec2((38. + 50. * uWind) * pow(age, 1.5) * 1.5 + (13. * sin(age * 7. - uTime * .3) + (s - .5) * 30.) * smoothstep(0., .4, age), 316. * pow(age, .96) - 5.);
    float r = (9. + 43. * pow(age, .9)) * (.82 + .4 * e), f = (1. - smoothstep(.3, .98, age)) * smoothstep(0., .03, age);
    vec2 q = p - c; if (dot(q, q) > r * r * 1.45) continue; float n = fold(q * (1.7 / r) + s * 40. + vec2(0., uTime * .05)); q /= r; float d = dot(q, q) + (n - .5) * .85, w = max(0., 1. - d);
    w *= w * f; D += w; L += w * (dot(q, vec2(-.62, .66)) + (n - .5) * .55); F += w * age; W += w;
  }
  float a = smoothstep(.05, .50, D) * .92, u = L / max(W, .001), age = F / max(W, .001);
  vec3 col = mix(vec3(.36, .50, .82), vec3(.93, .97, 1.), smoothstep(-.42, .50, u));
  col = mix(vec3(1., .78, .52), col, smoothstep(-.02, .10, age));                  // still warm from the fire
  a *= mix(1., .55, smoothstep(.1, .8, age)) * smoothstep(0., .012, vUv.y) * smoothstep(1., .93, vUv.y) * smoothstep(0., .05, vUv.x) * smoothstep(1., .92, vUv.x);
  gl_FragColor = vec4(col * a, a);
}`;
const canvas = (w, h, f) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.premultiplyAlpha = true;
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  return t;
};
// the bell, hung at the middle of its upper edge (also the one in the clouds)
export const bellPic = () =>
  canvas(160, 170, (q) => {
    const g = q.createLinearGradient(30, 0, 130, 0);
    g.addColorStop(0, '#fff0b8');
    g.addColorStop(0.4, '#f0b64a');
    g.addColorStop(1, '#a9663a');
    q.lineJoin = 'round';
    q.strokeStyle = '#5b3a44';
    q.lineWidth = 7;
    q.beginPath();
    q.arc(80, 18, 11, 0, 7);
    q.stroke();
    q.fillStyle = '#c98a3e';
    q.beginPath();
    q.arc(80, 146, 15, 0, 7);
    q.fill();
    q.stroke();
    q.fillStyle = g;
    q.beginPath();
    q.moveTo(80, 28);
    q.bezierCurveTo(118, 28, 116, 62, 122, 92);
    q.bezierCurveTo(125, 112, 144, 118, 148, 136);
    q.quadraticCurveTo(80, 152, 12, 136);
    q.bezierCurveTo(16, 118, 35, 112, 38, 92);
    q.bezierCurveTo(44, 62, 42, 28, 80, 28);
    q.closePath();
    q.fill();
    q.stroke();
    q.strokeStyle = 'rgba(255,250,220,.85)';
    q.lineWidth = 8;
    q.lineCap = 'round';
    q.beginPath();
    q.moveTo(58, 50);
    q.quadraticCurveTo(50, 74, 48, 100);
    q.stroke();
  });
// the sleepy hat for whoever keeps the shop in the hut: the one it wears inside too
const nightCap = () =>
  canvas(HATBOX.w * 5, HATBOX.h * 5, (q) => {
    q.setTransform(5, 0, 0, 5, -HATBOX.x * 5, -HATBOX.y * 5);
    sleepyHat(q, SHOP.worn, { worn: true });
  });

// at both ends of the ring its clouds are clear of the rock, so that nobody sees them change from behind to in front
const RING = { x: 8775, y: -2362, rx: 300, ry: 36 };
export class Climb {
  constructor(L) {
    this.L = L;
    const { X, S } = L,
      s = HUT.s,
      V3 = (...a) => ({ value: new THREE.Vector3(...a) });
    // the hanging bridges, in front of the water
    {
      const [x, y, w, h] = BRIDGE_BOX;
      this.bridges = L.mesh(
        w,
        h,
        'uniform sampler2D map; varying vec2 vUv; void main(){ gl_FragColor = texture2D(map, vUv); }',
        { map: { value: X.bridges } },
        40.06,
      );
      this.bridges.position.set(x + w / 2, -(y + h / 2), 0);
    }
    // lantern light
    POSTS.forEach(([x, y], i) => {
      for (const [w, h, X0, Y0, a] of [
        [150, 150, x, y + LAMP.light * LAMP.s, 0.42],
        [230, 60, x + 4, y + 2, 0.2],
      ]) {
        const g = L.mesh(w, h, glowFrag, { uA: { value: a }, uC: V3(1, 0.7, 0.26) }, 40.2, { add: true });
        g.position.set(X0, -Y0, 0);
        L.glows.push({ g, a, ph: i * 2.1 });
      }
    });
    // the bell swings from its beam
    {
      const b = BELL,
        w = 66 * b.s;
      this.bell = L.mesh(
        w,
        (w * 170) / 160,
        'uniform sampler2D map; varying vec2 vUv; void main(){ gl_FragColor = texture2D(map, vUv); }',
        { map: { value: bellPic() } },
        40.3,
      );
      this.bell.geometry.translate(0, -w * 0.44, 0);
      this.bell.position.set(b.x, -(b.y - 86 * b.s), 0);
      this.shine = L.mesh(300, 300, glowFrag, { uA: { value: 0 }, uC: V3(1, 0.82, 0.45) }, 40.31, { add: true });
      this.shine.position.set(b.x, -(b.y - 50 * b.s), 0);
      this.ding = -1;
    }
    // clouds the mountain looks out of: behind it, and some in front of the way
    this.puffs = [
      [10300, -1540, 2.3, 28, 0],
      [7850, -930, 2, 28, 1],
      [10650, -700, 1.8, 28, 2],
      [8020, -2080, 1.5, 28, 3],
      [9960, -1440, 1.5, 41.2, 1],
      [8500, -1690, 1.25, 41.2, 2],
      [9640, -2070, 0.9, 41.2, 3],
    ].map(([x, y, k, o, i]) => ({ m: L.cloudMesh(i, o), x, y, k, ph: x }));
    // a ring of clouds round the summit, just below the bell: it turns slowly, behind the rock and in front of it
    this.halo = Array.from({ length: 12 }, (_, i) => {
      const m = L.cloudMesh(i % 4, 41.3);
      m.material.uniforms.uA.value = 1;
      return { m, a: (i / 12) * Math.PI * 2, k: 0.54 + 0.13 * Math.sin(i * 2.3), flip: i % 3 ? 1 : -1 };
    });
    // who leads the way, and who rests beside it
    const px = Math.min(2, ((L.H * L.dpr) / 941) * 1.1),
      calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.calm = calm;
    this.l = L.sheep({
      x: ROUTE[0].x,
      y: ROUTE[0].y + 6,
      size: 118,
      seed: 41,
      face: 1,
      look: 3,
      up: 1,
      leap: 0.3,
      px,
      calm: true,
      nap: false,
    });
    for (const [i, [x0, y0, size, face]] of RESTING.entries()) {
      const [x, y] = nearest(x0, y0);
      L.living.push(L.sheep({ x, y: y + 6, size, seed: 61 + i, face, look: [1, 8, 3, 1, 8][i], up: 1, leap: 0.2, px, calm }));
    }
    // the hut: someone is awake
    {
      const map = 'uniform sampler2D map; varying vec2 vUv; void main(){ gl_FragColor = texture2D(map, vUv); }',
        [x, y, w, h] = HUT_BOX;
      this.hut = L.mesh(w, h, map, { map: { value: X.hut } }, 40.35);
      this.hut.position.set(x + w / 2, -(y + h / 2), 0);
      // the shop's sign swings on its arm
      this.sign = L.mesh(SIGN.w * s, SIGN.h * s, map, { map: { value: X.hutsign } }, 40.352);
      this.sign.geometry.translate(0, (-SIGN.h * s) / 2, 0);
      this.sign.position.set(HUT.x + SIGN.x * s, -(HUT.y + SIGN.y * s), 0);
      // smoke from the chimney, and the fire inside that flickers in the windows
      const [W, Hh, u0] = PLUME,
        sx = HUT.x + CHIMNEY.x * s,
        sy = HUT.y + (CHIMNEY.y - 6) * s;
      this.slow = calm ? 0.4 : 1;
      this.smoke = L.mesh(W, Hh, plumeFrag, { uTime: { value: 0 }, uWind: S.uWind }, 40.34);
      this.smoke.position.set(sx + W * (0.5 - u0), -sy + Hh / 2, 0);
      this.fires = [
        [28, -34, 84, 0.17],
        [-2, -91, 56, 0.15],
        [-48, -35, 56, 0.26],
        [-17, 6, 110, 0.1],
        [SIGN.x, SIGN.y + 25, 92, 0.24],
      ].map(([a, b, r, u]) => {
        const m = L.mesh(r * s, r * s * (b > 0 ? 0.4 : 1), glowFrag, { uA: { value: u }, uC: V3(1, 0.66, 0.24) }, 40.36, { add: true });
        m.position.set(HUT.x + a * s, -(HUT.y + b * s), 0);
        m.userData.u = u;
        return m;
      });
    }
    this.host = new Keeper(L.scene, S, 6, L.hostAt, {
      D: { x: HUT.x - 17 * s, y: HUT.y, w: 27 * s, h: 47 * s },
      panes: [[HUT.x + 28 * s, HUT.y - 20.6 * s, 26 * s, 26 * s, 1]],
      size: 27,
      seed: 71,
      cap: nightCap,
      capAt: [HATBOX.w * 2.5, HATBOX.h * 2.5, 78.5 - HATBOX.my * 2.5],
      hit: (a, b) => a > HUT.x - 156 * s && a < HUT.x + 96 * s && b < HUT.y + 24 && b > HUT.y - 150 * s,
    });
    this.host.capTex = this.host.cap.material.map;
    this.sameHat();
    this.s = 0;
    this.walking = false;
    this.follow = false;
    this.quick = 1;
  }
  // the shopkeeper wears outside what it wears inside
  sameHat() {
    const w = keep.stock && keep.stock.worn,
      m = this.host.cap.material;
    m.map = w ? giftTex(w, true) : this.host.capTex;
    m.premultipliedAlpha = !!w;
    m.needsUpdate = true;
  }
  get where() {
    return this.walking ? 'way' : this.s >= FAR - 1 ? 'top' : this.s < 1 ? 'foot' : 'rest';
  }
  // up the way; from = a place on it that was tapped, when the sheep is out of sight
  go(from) {
    if (this.walking) {
      this.quick = 2.4;
      this.follow = true;
      return;
    }
    const L = this.L,
      v = L.view,
      [x, y] = this.at;
    const see = x > v.x0 - 80 && x < v.x0 + v.w + 80 && y > v.y0 && y < v.y0 + v.h + 80;
    if (from != null && !see) this.s = Math.max(0, from - 260);
    else if (this.s >= FAR - 1) this.s = 0;
    this.walking = true;
    this.quick = 1;
    this.follow = true;
    this.l.q.nap = -1;
    L.air.load(L.airPx());
  }
  get at() {
    return pointAt(this.s);
  }
  tap(x, y) {
    const b = BELL;
    if (Math.abs(x - b.x) < 62 && y > b.y - 110 && y < b.y + 24) {
      this.ring();
      return true;
    }
    if (this.host.hit(x, y)) {
      return this.L.house('shop', this.host, x, y);
    }
    const [sx, sy] = this.at;
    if (Math.hypot((x - sx) / 60, (y - sy + 54) / 66) < 1) {
      if (this.walking || this.where === 'top') this.l.q.hop();
      baa([x, y], this.l.s.seed, this.l.s.size);
      this.l.q.bleat();
      this.L.touch(this.l);
      this.go();
      return true;
    }
    let best = 1e9,
      at = 0;
    ROUTE.forEach((p) => {
      const d = Math.hypot(p.x - x, (p.y - y) * 1.1);
      if (d < best) {
        best = d;
        at = p.s;
      }
    });
    if (best > 52) return false;
    this.go(at);
    return true;
  }
  // the bell rings: whoever is up there goes on into the clouds
  ring() {
    this.ding = 0;
    bell([BELL.x, BELL.y]);
    if (!this.L.going) this.L.goUp();
  }
  // where the view should be while it follows the sheep
  cam() {
    const L = this.L,
      [x, y] = this.at,
      vh = clamp(L.vh, 560, 960),
      w = vh * L.asp,
      end = smooth(FAR - 700, FAR, this.s);
    return { cx: lerp(9180, x, clamp(1000 / w) * (1 - 0.3 * end)), vh, cy: L.bottom(vh) - vh / 2 - (y - 70 - 60 * end), k: 2.2 };
  }
  update(t, dt, moon) {
    const L = this.L,
      v = L.view,
      see = (x, y, r) => x + r > v.x0 && x - r < v.x0 + v.w && y + r > v.y0 && y - r < v.y0 + v.h,
      { q, m, s } = this.l;
    if (this.walking) {
      this.onStairs = lerp(this.onStairs || 0, hopAt(this.s) ? 1 : 0, Math.min(1, dt * 9));
      const pace = (this.calm ? 3 * PACE : lerp(PACE, UP, this.onStairs)) * smooth(-60, 160, Math.min(this.s, FAR - this.s) + 40);
      this.s = Math.min(FAR, this.s + dt * pace * this.quick);
      if (this.s >= FAR - 0.5) {
        this.s = FAR;
        this.walking = false;
        this.follow = false;
        this.quick = 1;
        q.hop();
        this.ding = 0;
        bell([BELL.x, BELL.y]);
        this.onTop && this.onTop();
      }
    } else if (this.s > 0 && !see(...this.at, 200) && v.y0 > -200) this.s = 0; // back at the foot when nobody looks
    {
      const hop = this.calm ? null : hopAt(this.s),
        [x0, y0, dir] = this.at,
        x = hop ? hop.x : x0,
        y = hop ? hop.y : y0,
        on = see(x, y, 160),
        sc = lerp(1, 0.8, clamp((300 - y) / 2700));
      m.visible = on;
      if (on) {
        const step = t * 12 * Math.min(1.5, this.quick);
        q.nextLook = 1e9;
        q.face = this.walking ? dir : this.where === 'top' ? -1 : 1;
        q.update(t, dt);
        const foot = hop ? hop.u >= 0.98 : Math.floor(step / Math.PI);
        if (this.walking && foot !== this.foot && foot !== false)
          hoof([x, y], BRIDGES.some(([a, , b]) => x > a && x < b && !hop) ? 2 : 1, hop ? 0.8 : 0.4);
        this.foot = foot;
        if (this.walking) {
          // in the air the legs are stretched out, on the ground it is just landing or about to jump
          q.p.stride = hop ? 0.75 * Math.sin(Math.PI * hop.u) : 1;
          q.p.step = hop ? Math.PI / 2 : step;
        }
        q.draw(L.renderer, [moon[0] - x, y - 50 - moon[1]]);
        q.p.stride = 0;
        const lift = hop ? hop.lift : this.walking ? Math.abs(Math.sin(step / 2)) * 5 : 0,
          squash = hop ? 0.075 * (1 - smooth(0, 0.16, hop.f) * smooth(1, 0.88, hop.f)) - 0.045 * Math.sin(Math.PI * hop.u) : 0;
        m.scale.set(sc * (1 + squash * 0.7), sc * (1 - squash), 1);
        m.position.set(x, -(y + 6 - lift - (q.h / 2 - q.foot) * sc * (1 - squash)) + q.up * sc, 0);
        m.rotation.z = q.tilt + (hop ? 0.09 * dir * Math.cos(Math.PI * hop.u) * smooth(0, 0.2, hop.u) * smooth(1, 0.8, hop.u) : 0);
      }
    }
    if (this.ding >= 0) {
      this.ding += dt;
      if (this.ding > 6) this.ding = -1;
    }
    const d = this.ding,
      a = d >= 0 ? Math.exp(-d * 0.75) : 0;
    this.bell.rotation.z = Math.sin(d * 5.2) * 0.62 * a + Math.sin(t * 0.8) * 0.025;
    this.shine.material.uniforms.uA.value = a * 0.95;
    this.shine.visible = a > 0.01;
    this.shine.scale.setScalar(1 + 0.12 * Math.sin(d * 10.4) * a);
    for (const p of this.puffs) {
      const x = p.x + 46 * Math.sin(t * 0.021 + p.ph),
        y = p.y + 7 * Math.sin(t * 0.05 + p.ph);
      p.m.visible = see(x, y, 700);
      p.m.position.set(x, -y, 0);
      p.m.scale.setScalar(p.k);
    }
    for (const p of this.halo) {
      const up = L.cloudK || 0, // it swells when the clouds come up (visits.js)
        a = p.a + (this.calm ? 0 : t * 0.035),
        front = Math.sin(a),
        x = RING.x + Math.cos(a) * RING.rx * (1 + 0.25 * up),
        y = RING.y + front * RING.ry - 50 * up + (this.calm ? 0 : 4 * Math.sin(t * 0.3 + p.a * 3)),
        k = p.k * (1 + 0.14 * front) * (1 + 0.5 * up);
      p.m.visible = see(x, y, 260);
      p.m.position.set(x, -y, 0);
      p.m.scale.set(k * p.flip, k, 1);
      p.m.renderOrder = front > 0 ? 41.3 + front * 0.05 : 28.2 + front * 0.05;
    }
    {
      const on = see(HUT.x, HUT.y - 200, 330),
        fl = 0.86 + 0.1 * Math.sin(t * 6.1) * Math.sin(t * 2.3) + 0.06 * Math.sin(t * 13.7);
      this.hut.visible = this.sign.visible = this.smoke.visible = on;
      this.sign.rotation.z = (Math.sin(t * 1.3) * 0.045 + Math.sin(t * 0.47) * 0.03) * this.slow;
      for (const m of this.fires) {
        m.visible = on;
        m.material.uniforms.uA.value = m.userData.u * fl;
      }
      this.smoke.material.uniforms.uTime.value = t * this.slow;
    }
    this.host.update(t, dt, L.renderer, see(HUT.x, HUT.y - 40, 160), [moon[0] - HUT.x, HUT.y - 20 - moon[1]]);
  }
}
