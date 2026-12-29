// The souvenir shop in the hut on the high mountain as the player sees it. Built like the mill (rooms.js); where things are: homeplan.js,
// the paintings: shop.js. A tap on a hat: the shopkeeper tries it on. Lamps go on and off, the snow globe snows, the rack turns.
import * as THREE from 'three';
import { LivingSheep } from '../sheeplife.js';
import { Room } from './rooms.js';
import { clamp, lerp, smooth, vert, mat, tex, prep } from './hollow.js';
import { CLOTHS, HATBOX } from './hats.js';
import { giftTex, kindOf, nextHat, putOn } from './gifts.js';
import { keep, save } from './keep.js';
import { baa, click, cloth, crackle, pop, ratchet, snow, till } from './sound.js';
import { RW, RH, FIRE, SPOUT, SHOP, LAMPCELL, CARDCELL } from './homeplan.js';
const TAU = Math.PI * 2,
  hash = (i, a) => {
    const v = Math.sin(i * 127.1 + a * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
// one of several pictures that lie side by side (uC = where it begins, how wide); uL = how brightly it is lit
const cellFrag = /* glsl */ `uniform sampler2D map; uniform vec2 uC; uniform float uL; varying vec2 vUv; void main(){ vec4 c = texture2D(map, vec2(uC.x + vUv.x * uC.y, vUv.y)); gl_FragColor = vec4(c.rgb * uL, c.a); }`;
// whoever stands behind the counter is not seen below its edge
const behindFrag = /* glsl */ `uniform sampler2D map; uniform float uY; varying vec2 vUv; varying float vY; void main(){ gl_FragColor = texture2D(map, vUv) * step(uY, vY); }`,
  behindVert = vert
    .replace('varying vec2 vUv;', 'varying vec2 vUv; varying float vY;')
    .replace('vUv = uv;', 'vUv = uv; vY = (modelMatrix * vec4(position, 1.)).y;');
// snow in the glass: it lies still, swirls when somebody shakes it (uK), and sinks again
const snowFrag = /* glsl */ `uniform float uTime, uK; varying vec2 vUv; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } void main(){ vec2 p = (vUv - .5) * 2.; float r = length(p), a = 0.; for (int L = 0; L < 3; L++) { float l = float(L), w = uK * (1.6 - r) * sin(uTime * (1.4 + l * .5) + l * 2.) * .7, c = cos(w), s = sin(w); vec2 q = mat2(c, -s, s, c) * p; q = q * (3.2 + l * 1.1) + vec2(sin(uTime * .5 + l) * .3, uTime * (.28 + .1 * l)); vec2 n = floor(q), f = fract(q) - .5; float k = h(n + l * 9.); a += smoothstep(.17, .06, length(f - (vec2(k, h(n.yx + l)) - .5) * .6)) * step(.62 - uK * .45, k); } a = min(a, 1.) * smoothstep(.96, .86, r) * (.55 + .45 * uK); gl_FragColor = vec4(vec3(.95, .98, 1.) * a, a); }`;
// the fire behind the stove's glass: tongues that climb, split and vanish; hottest just above the logs
const fireFrag = /* glsl */ `uniform float uTime; varying vec2 vUv; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); } void main(){ vec2 p = vec2((vUv.x - .5) * 2., vUv.y); float w = n(vec2(p.x * 2.2, p.y * 2.4 - uTime * 1.5)) - .5, x = p.x + w * .5 * p.y, t = n(vec2(x * 3.4 + 3., p.y * 1.8 - uTime * 1.9)) * .65 + n(vec2(x * 7., p.y * 3.6 - uTime * 3.1)) * .35, top = (.52 + .3 * sin(uTime * .9 + x * 2.)) * (1. - x * x * .85) + .22, v = t + (top - p.y) * 1.25 - .42, a = smoothstep(.12, .42, v) * smoothstep(0., .12, p.y) * smoothstep(1., .86, abs(p.x)) * smoothstep(1., .85, p.y); vec3 c = mix(vec3(.86, .22, .08), vec3(1., .58, .16), smoothstep(.15, .5, v)); c = mix(c, vec3(1., .9, .55), smoothstep(.5, .9, v)); gl_FragColor = vec4(c * a, a * .9); }`;
const steamFrag = /* glsl */ `uniform float uTime; varying vec2 vUv; void main(){ float y = vUv.y, x = (vUv.x - .3 - y * .25) * 2. + sin(y * 6. - uTime * 1.3) * .22 * y, w = .06 + .3 * y, a = smoothstep(w, 0., abs(x)) * smoothstep(0., .1, y) * smoothstep(1., .25, y) * (.7 + .3 * sin(y * 11. - uTime * 2.2)) * .4; gl_FragColor = vec4(vec3(.92, .94, 1.) * a, a); }`;
const HATK = 1.8, // a hat on its peg, in hat units
  LIT = [
    [1, 0.66, 0.26],
    [0.5, 0.72, 1],
    [0.66, 0.95, 0.4],
    [1, 0.56, 0.6],
  ];
const zPic = () =>
  tex(64, 64, (q) => {
    q.lineJoin = q.lineCap = 'round';
    for (const [w, col] of [
      [17, '#33264a'],
      [9, '#ffe3a0'],
    ]) {
      q.strokeStyle = col;
      q.lineWidth = w;
      q.beginPath();
      q.moveTo(16, 16);
      q.lineTo(47, 16);
      q.lineTo(17, 48);
      q.lineTo(48, 48);
      q.stroke();
    }
  });

export class Shop extends Room {
  constructor(...a) {
    super(...a);
    this.files = ['shop0', 'shop1', 'shop2', 'shop3'];
    this.cx = 900;
    this.cy = 0;
  }
  size(asp) {
    const h = Math.min(RH, (RW * 0.985) / asp);
    return [h * asp, h];
  }
  *steps(T) {
    this.begin();
    const { put, pic, glow, live, scene: sc } = this,
      next = () => prep(this.r, sc, this.cam),
      group = (x, y) => {
        const g = new THREE.Group();
        g.position.set(x, -y, 0);
        sc.add(g);
        return g;
      },
      cell = (t, i, n) => mat(cellFrag, { map: { value: t }, uC: { value: new THREE.Vector2(i / n, 1 / n) }, uL: { value: 1 } });
    put(RW, RH, pic(T.shop0), RW / 2, RH / 2, 0);
    yield next();
    // the hats on their pegs
    const stock = (keep.stock ??= { worn: 'hat:' + SHOP.worn, pegs: SHOP.pegs.map((p) => p[2] && 'hat:' + p[2]) });
    for (const n of [stock.worn, ...stock.pegs])
      if (n) {
        this.r.initTexture(giftTex(n));
        yield;
      }
    this.worn = stock.worn;
    this.pegs = SHOP.pegs.map(([x, y], i) => {
      const name = stock.pegs[i];
      const g = group(x, y - 14),
        m = put(HATBOX.w * HATK, HATBOX.h * HATK, pic(giftTex(name || this.worn)), 0, 0, 3, g);
      m.position.set(-HATBOX.mx * HATK, -(66 + HATBOX.my * HATK), 0);
      g.visible = !!name;
      return { x, y: y + 24, g, m, name, ph: i * 1.7, k: 0 };
    });
    // the shopkeeper
    const size = 224,
      [hx, hy] = SHOP.keeper,
      q = (this.q = new LivingSheep({
        size,
        px: this.px,
        seed: 47,
        face: 0,
        leap: 0.34,
        calm: true,
        nap: false,
        look: { head: 1.02, eyes: [1.08, 1.08], ear: 0.55, wool: [1.03, 1.01, 0.98] },
        box: [-size * 0.75, size * 0.75, -size * 0.2, size * 1.62],
      }));
    yield;
    this.hat = putOn(q, this.worn);
    this.scarf = null;
    this.keeper = put(q.w, q.h, mat(behindFrag, { map: { value: q.rt.texture }, uY: { value: -(SHOP.counter.top - 4) } }), hx, 0, 4);
    this.keeper.material.vertexShader = behindVert;
    this.keeper.frustumCulled = false;
    this.keeperY = hy;
    yield;
    q.draw(this.r, null);
    yield next();
    // two hats that fly when they are swapped
    this.fly = [0, 1].map(() => {
      const m = put(HATBOX.w, HATBOX.h, pic(giftTex(this.worn)), 0, 0, 12);
      m.visible = false;
      return m;
    });
    this.swap = null;
    // the lamps
    const { w, h, n } = LAMPCELL;
    this.lamps = SHOP.lamps.map(([x, down, c], i) => {
      const top = 84 + down - h,
        g = group(x, top),
        m = put(w, h, cell(T.shop2, c, n), 0, h / 2, 8, g),
        lit = glow(x, top + h - 34, 330, 300, LIT[c], 0.5, 8.1),
        wide = glow(x, top + h + 60, 760, 620, LIT[c], 0.1, 8.2);
      return { x, y: top + h - 38, g, m, lit, wide, on: 1, k: 1, swing: 0, ph: i * 2.1 };
    });
    // snow in the globe on the counter
    {
      const [x, y, r] = SHOP.globe;
      this.snow = put(r * 1.96, r * 1.96, live(snowFrag, { uK: { value: 0 } }), x, y, 5);
      this.shake = 0;
    }
    // the rack of postcards: four sides round a post
    {
      const { x, y, h: H, w: W } = SHOP.rack;
      put(
        120,
        H + 40,
        pic(
          tex(240, (H + 40) * 2, (c) => {
            c.scale(2, 2);
            c.lineCap = c.lineJoin = 'round';
            for (const [lw, col] of [
              [9, '#12183c'],
              [3, '#8f9cd6'],
            ]) {
              c.strokeStyle = col;
              c.lineWidth = lw;
              c.beginPath();
              c.moveTo(60, 12);
              c.lineTo(60, H + 18);
              c.moveTo(20, H + 32);
              c.quadraticCurveTo(28, H + 8, 60, H + 6);
              c.quadraticCurveTo(92, H + 8, 100, H + 32);
              c.stroke();
            }
            c.fillStyle = '#ffd98a';
            c.beginPath();
            c.arc(60, 12, 8, 0, 7);
            c.fill();
            c.stroke();
          }),
        ),
        x,
        y - H / 2 - 6,
        9,
      );
      this.sides = Array.from({ length: 4 }, (_, i) => put(W, H * 0.72, cell(T.shop3, i, CARDCELL.n), x, y - H * 0.6, 9.2));
      this.turn = 0.2;
      this.spin = 0;
    }
    yield next();
    // the fire in the stove
    const S = SHOP.stove;
    this.fire = [glow(S.x, S.y - 140, 230, 190, [1, 0.56, 0.22], 0.34, 5), glow(S.x - 30, S.y + 10, 620, 260, [1, 0.5, 0.2], 0.2, 5.1)];
    put(FIRE.w - 8, FIRE.h - 8, live(fireFrag), S.x + FIRE.dx, S.y + FIRE.dy - 4, 4.9);
    put(70, 120, live(steamFrag), S.x + SPOUT.dx + 14, S.y + SPOUT.dy - 58, 5.2);
    this.moonlight = glow(SHOP.win.x + 46, SHOP.win.y - 44, 260, 260, [0.7, 0.82, 1], 0.1, 1);
    this.zt = pic(zPic());
    this.zs = [0, 1, 2].map((i) => {
      const m = put(30 - i * 4, 30 - i * 4, pic(this.zt.uniforms.map.value), 0, 0, 13);
      m.visible = false;
      return m;
    });
    this.till = -1;
    this.dust(40, (i) => ({ x: 260 + hash(i, 1) * 1240, y: 120 + hash(i, 2) * 620 }), '1., .9, .7', 20);
    this.front = put(RW * 1.06, RH * 1.03, pic(T.shop1), RW / 2, RH / 2, 40);
    this.cover();
    this.state = 2;
    yield next();
  }
  free() {
    super.free();
  }
  enter() {
    super.enter();
    this.cx = 900;
    this.cy = 0;
    this.met = false;
    this.tour = true;
  }
  glide(v) {
    super.glide(v);
    this.tour = false;
  }
  pan(dx) {
    this.tour = false;
    this.cx -= dx;
    this.v = 0;
  }
  // where the hat on the sheep's head is
  get head() {
    return [this.keeper.position.x, this.keeperY - 168];
  }
  wearHat(i) {
    if (this.swap) return;
    const p = this.pegs[i],
      old = this.worn;
    this.swap = { i, t: 0, take: p.name, give: old };
    this.fly[0].material.uniforms.map.value = giftTex(p.name || old);
    this.fly[1].material.uniforms.map.value = giftTex(old);
    cloth();
    this.hat.visible = false;
    p.g.visible = false;
    this.q.face = Math.sign(p.x - this.keeper.position.x);
  }
  // the scarves lie folded on the bench: every tap takes the next one from the pile
  wearScarf() {
    const C = Object.keys(CLOTHS);
    this.pile = ((this.pile ?? 0) + 1) % C.length;
    this.dropScarf();
    this.scarf = putOn(this.q, 'scarf:' + C[this.pile]);
    this.scarf.userData.t = 0;
    this.q.face = -1;
    cloth();
    this.offer(this.scarf.userData.id);
  }
  dropScarf() {
    const m = this.scarf;
    if (!m) return;
    m.parent.remove(m);
    m.geometry.dispose();
    m.material.dispose();
    this.scarf = null;
  }
  // what the shopkeeper has just tried on is for the taking; the page shows the button (level.html)
  offer(id) {
    this.offered = id;
    this.onOffer && this.onOffer(id);
  }
  take() {
    const id = this.offered;
    if (!id || this.swap || keep.bag.length >= 24) return null;
    keep.bag.push(id);
    if (kindOf(id) === 'hat') {
      // a new one from the box takes its place
      this.worn = nextHat();
      this.hat.material.map = giftTex(this.worn, true);
      this.fresh = 0;
    } else this.dropScarf();
    this.store();
    this.till = 0;
    till();
    this.q.hop();
    this.offer(null);
    return id;
  }
  store() {
    keep.stock = { worn: this.worn, pegs: this.pegs.map((p) => p.name) };
    save();
  }
  leave() {
    super.leave();
    this.offer(null);
  }
  tap(px, py) {
    this.tour = false;
    const [x, y] = this.at(px, py),
      near = (a, b, r) => Math.hypot(x - a, y - b) < r,
      D = SHOP.door;
    if (Math.abs(x - D.x) < D.w * 0.72 && y > D.y - D.h - 20 && y < D.y + 40) {
      this.leave();
      return;
    }
    for (const l of this.lamps)
      if (near(l.x, l.y, 72)) {
        l.on = l.on ? 0 : 1;
        l.swing = 1;
        click(!!l.on);
        return;
      }
    const i = this.pegs.findIndex((p) => p.name && Math.abs(x - p.x) < 46 && Math.abs(y - p.y) < 72);
    if (i >= 0) {
      this.wearHat(i);
      return;
    }
    const [gx, gy, gr] = SHOP.globe;
    if (near(gx, gy, gr + 16)) {
      this.shake = 1;
      snow();
      return;
    }
    const B = SHOP.scarves;
    if (x > B.x0 && x < B.x1 && y > B.y0 && y < B.y1) {
      this.wearScarf();
      return;
    }
    const K = SHOP.rack;
    if (Math.abs(x - K.x) < 66 && y > K.y - K.h && y < K.y) {
      this.spin = 5.2;
      ratchet();
      return;
    }
    if (Math.abs(x - SHOP.till[0]) < 56 && y < SHOP.till[1] + 24 && y > SHOP.till[1] - 100) {
      if (this.till < 0) this.till = 0;
      till();
      this.q.hop();
      return;
    }
    if (Math.abs(x - this.keeper.position.x) < 130 && y > 340 && y < 640) {
      this.q.hop();
      baa(null, 47, 150);
      this.q.bleat();
      return;
    }
    if (Math.abs(x - SHOP.stove.x) < 90 && y > 440 && y < 740) {
      for (const m of this.fire) m.userData.hit = 0.6;
      crackle();
    }
  }
  frame(t, dt, asp, W, H, dpr) {
    if (!this.tick(t, dt, asp, W, H, dpr)) return;
    let [w, h] = this.size(asp);
    // a narrow screen first passes the hats on its way to the counter
    if (this.tour) {
      this.cx = lerp(lerp(900, 470, smooth(1.2, 0.8, asp)), 900, smooth(1, 4.2, this.t));
      if (this.t > 4.2) this.tour = false;
    }
    this.cx = clamp(this.cx, w / 2 + 6, RW - w / 2 - 6);
    if (w > RW - 12) this.cx = RW / 2;
    const y1 = Math.min(RH, h + (RH - h) * 0.82);
    w *= this.zoom;
    h *= this.zoom;
    this.look(this.cx - w / 2, Math.min(y1 - h, RH - h), w, h);
    for (const l of this.lamps) {
      l.k += (l.on - l.k) * Math.min(1, dt * 7);
      l.swing = Math.max(0, l.swing - dt * 0.3);
      const r = Math.sin(t * 0.9 + l.ph) * 0.014 + Math.sin(t * 3.1) * 0.11 * l.swing * l.swing;
      l.g.rotation.z = r;
      l.m.material.uniforms.uL.value = 0.42 + 0.58 * l.k;
      for (const [m, a] of [
        [l.lit, 0.5],
        [l.wide, 0.1],
      ]) {
        m.userData.a = a * l.k;
        m.position.x = l.x + Math.sin(r) * 150;
      }
    }
    for (const p of this.pegs)
      p.g.rotation.z = Math.sin(t * 0.8 + p.ph) * 0.02 + Math.sin(t * 5) * 0.16 * (p.k = Math.max(0, p.k - dt * 0.7));
    this.shake = Math.max(0, this.shake - dt / 5);
    this.snow.material.uniforms.uK.value = smooth(0, 0.7, this.shake);
    this.spin *= Math.exp(-dt * 0.9);
    this.turn += (0.12 + this.spin) * dt;
    this.sides.forEach((m, i) => {
      const a = this.turn + (i * TAU) / 4,
        c = Math.cos(a);
      m.visible = c > 0.01;
      m.scale.x = Math.max(0.01, c);
      m.position.x = SHOP.rack.x + (Math.sin(a) * SHOP.rack.w) / 2;
      m.material.uniforms.uL.value = 0.62 + 0.38 * c - 0.14 * Math.sin(a);
    });
    this.fire[0].userData.a = 0.34 + 0.1 * Math.sin(t * 9) * Math.sin(t * 3.7);
    this.shopkeeper(t, dt);
    if (this.till >= 0 && (this.till += dt / 2.4) > 1) this.till = -1;
    this.zs.forEach((m, i) => {
      const k = this.till * 1.5 - i * 0.22;
      m.visible = this.till >= 0 && k > 0 && k < 1;
      m.position.set(SHOP.till[0] + 8 + i * 16 + Math.sin(k * 7 + i) * 9, -(SHOP.till[1] - 86 - k * 120), 0);
      m.material.uniforms.uA.value = smooth(0, 0.15, k) * smooth(1, 0.6, k);
    });
    this.drift(t, h, dpr, (m) => {
      const Y = 740 - ((((740 - m.y + t * 6 * m.s) % 620) + 620) % 620);
      return [
        m.x + Math.sin(t * 0.3 * m.s + m.ph) * 30,
        Y,
        (0.2 + 0.2 * Math.sin(t * m.s + m.ph)) * smooth(120, 200, Y) * smooth(740, 660, Y),
      ];
    });
    this.front.position.x = RW / 2 + (RW / 2 - this.cx) * 0.07;
    this.r.render(this.scene, this.cam);
  }
  shopkeeper(t, dt) {
    const q = this.q,
      s = this.swap;
    if (!this.met && this.t > 1.1) {
      this.met = true;
      q.hop(); // welcome
    }
    q.nextLook = 1e9;
    if (!s) q.face = this.t < 6 ? 0 : [0, -1, 0, 1][Math.floor(t / 3.8) % 4];
    q.update(t, dt);
    const [hx] = SHOP.keeper;
    this.keeper.position.set(hx + Math.sin(t * 0.23) * 16, -(this.keeperY - (q.h / 2 - q.o.size * 0.2)) + q.up, 0);
    this.keeper.rotation.z = q.tilt;
    // a scarf is wound round its neck, a new hat comes out of the box
    if (this.scarf) {
      const u = smooth(0, 1, (this.scarf.userData.t += dt / 0.35));
      this.scarf.scale.set(lerp(1.5, 1, u), lerp(0.4, 1, u), 1);
    }
    if (this.fresh != null) {
      this.fresh += dt / 0.5;
      const u = smooth(0.2, 1, this.fresh);
      this.hat.scale.set(1, Math.max(0.01, u * (1 + 0.25 * Math.sin(Math.PI * u))), 1);
      if (this.fresh >= 1) this.fresh = null;
    }
    // the hat from the peg flies onto its head, the one it wore goes to the peg
    if (s) {
      s.t += dt / 0.75;
      const p = this.pegs[s.i],
        [ax, ay] = [p.x, p.y + 6],
        [bx, by] = this.head,
        u = smooth(0, 1, s.t);
      this.fly.forEach((m, i) => {
        const v = i ? 1 - u : u,
          k = lerp(HATK, 1.36, v);
        m.visible = true;
        m.scale.set(k, k, 1);
        m.position.set(lerp(ax, bx, v), -(lerp(ay, by, v) - Math.sin(Math.PI * v) * (i ? 40 : 130)), 0);
        m.rotation.z = Math.sin(Math.PI * v) * (i ? 0.5 : -0.6);
      });
      if (s.t >= 1) {
        for (const m of this.fly) m.visible = false;
        p.name = s.give;
        p.m.material.uniforms.map.value = giftTex(s.give);
        p.g.visible = true;
        p.k = 1;
        this.worn = s.take;
        this.hat.material.map = giftTex(s.take, true);
        this.hat.visible = true;
        this.swap = null;
        q.hop();
        pop();
        this.store();
        this.offer(this.worn);
      }
    }
    if ((this.odd = !this.odd)) q.draw(this.r, [0.4, 0.8]);
  }
}
