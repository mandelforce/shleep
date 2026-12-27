// Everything that stands on the ground, and the small things that move about it.
// A part of Level (level.js), which takes over these methods; `this` is the level.
import { Curtain } from './curtain.js';
import * as THREE from 'three';
import { Extras } from '../fx.js';
import { Air } from './air.js';
import { VH, crest, WALK } from './bounds.js';
import { Climb } from './climb.js';
import { DeepDoor } from './deepdoor.js';
import { Deer } from './deer.js';
import { Fall } from './fall.js';
import { Gate } from './gate.js';
import { paperFrag } from './hand.js';
import { Hollow } from './hollow.js';
import { Keeper, MILLER } from './keeper.js';
import { Kraken } from './kraken.js';
import { Geese } from './geese.js';
import { Meadowgrass, Waves, boatCanvas, boatRefl, BOAT } from './life.js';
import { vertSway, sprFrag, tileFrag, shadeFrag, ringFrag } from './paints.js';
import { POND, FENCE, SEAT, PATHS, FENCE_BOX } from './plan.js';
import { Pond } from './pond.js';
import { Mill, Lighthouse } from './rooms.js';
import { Shop } from './shoproom.js';
import { glowFrag, flyVert, flyFrag } from './shaders.js';
import { Glitter } from './glitter.js';
import { lerp, smooth, premult } from './util.js';
import { curve, yAt, woodPath } from './wilds.js';

const rnd = (s) => () => {
  s = (s * 1664525 + 1013904223) >>> 0;
  return s / 4294967296;
};

// kit sprites: picture box in the units they were baked in, and the foot point
const KIT = {
  right: [[1208.54, 289.85, 343.92, 387.69], 1332.5, 640],
  left: [[15.26, 368.69, 358.48, 333.17], 171.1, 672],
  big: [[565.9, 70.775, 637.2, 548.98], 889.3, 586],
  tallgrass: [[153, 490.2, 224.4, 215.6], 265, 693],
  tuft: [[925.46, 527.32, 101.51, 80.16], 980, 597],
};

export class Scenery {
  // ---- everything that stands on the ground
  spr(tex, x, y, w, h, order, o = {}) {
    const g = {
        map: { value: tex },
        uMapR: { value: o.r || null },
        uDual: { value: o.r ? 1 : 0 },
        uSide: { value: 0 },
        uA: { value: 1 },
        uTime: this.S.uTime,
        uWind: this.S.uWind,
        uSway: { value: o.sway || 0 },
        uPh: { value: x * 0.01 },
        ...this.brush(x, -y, w, h, o.fine ?? 0.55),
      },
      m = this.mesh(w, h, sprFrag, g, order, { vert: vertSway, segs: 8 });
    m.position.set(x, -y, 0);
    if (o.flip) {
      m.scale.x = -1;
      m.material.side = THREE.DoubleSide;
    }
    const s = { m, x, y, w, h, flip: o.flip };
    this.sprites.push(s);
    return s;
  }
  place(name, X, Y, s, flip, sway = 0) {
    let [[bx, by, w, h], cx, base] = KIT[name];
    const T = this.X;
    if (T['tree-' + name]) {
      name = 'tree-' + name;
      bx -= 16;
      by -= 16;
      w += 32;
      h += 32;
    }
    const dual = T[name + '-r'],
      ox = (bx + w / 2 - cx) * s * (flip ? -1 : 1),
      oy = (by + h / 2 - base) * s;
    const a = flip && dual ? dual : T[name],
      b = dual ? (flip ? T[name] : dual) : null;
    return this.spr(a, X + ox, Y + oy, w * s, h * s, 50 + Y / 100, { r: b, flip, sway });
  }
  shadow(x, y, rx, ry, a) {
    const m = this.mesh(
      1,
      1,
      shadeFrag,
      { uE: { value: new THREE.Vector4() }, uTop: { value: new THREE.Vector4() }, uA: { value: a }, uDap: { value: 0 } },
      49,
    );
    this.shadows.push({ m, x, y, rx, ry, a });
    return this.shadows[this.shadows.length - 1];
  }
  dress() {
    const X = this.X,
      S = this.S,
      scene = this.scene,
      tree = (n, x, dy, s, flip) => {
        const y = crest(x) + dy;
        this.place(n, x, y, s, flip, { big: 5, left: 4, right: 4 }[n] * s);
        this.shadow(
          x,
          y + { big: 16, left: 9, right: 10 }[n] * s,
          { big: 290, left: 150, right: 160 }[n] * s,
          { big: 40, left: 23, right: 24 }[n] * s,
          0.62,
        ).m.material.uniforms.uDap.value = 1;
        for (const [d, k] of [
          [-0.42, 0.62],
          [0.46, 0.54],
        ])
          this.place('tuft', x + d * { big: 190, left: 72, right: 84 }[n] * s, y + 7, k * (0.55 + 0.45 * s), d > 0, 2.2);
        return [x, y];
      };
    const tuft = (n, x, y, s, flip) => this.place(n, x, y, s, flip, 2.4);
    tree('left', -1300, 20, 1, true);
    tree('left', -1505, 34, 0.6, false);
    tuft('tuft', -1240, 650, 0.8);
    const lt = tree('left', 70, 22, 1.08, false);
    tree('big', 800, 22, 1.14, false);
    const rt = tree('right', 1310, 30, 1.05, false);
    tuft('tuft', 905, 610, 0.9);
    tuft('tuft', 1370, 650, 0.8, true);
    tuft('tuft', 18, 652, 0.8, true);
    tree('left', 2240, 30, 0.62, true);
    tree('big', 2640, 28, 0.6, true);
    tree('right', 2935, 34, 0.66, true);
    tuft('tuft', 2700, 660, 0.7);
    // the near half of the fence stands in front of the jumping sheep
    for (const [n, o] of [
      ['fencea', 50 + FENCE.at / 100 + 0.05],
      ['fenceb', 58.3],
    ]) {
      const [x, y, w, h] = FENCE_BOX[n];
      this.spr(X[n], x + w / 2, y + h / 2, w, h, o);
    }
    this.gate = new Gate(scene, S, 58.1);
    if (this.gateOpen) {
      this.gate.want = true;
      this.gate.a.value = 1.36;
    }
    this.pathY = (
      (P) => (x) =>
        yAt(P, x)
    )(curve(PATHS[0].map((p) => [p[0], p[1]]).slice(7, 22), 8));
    {
      const c = document.createElement('canvas');
      c.width = 96;
      c.height = 150;
      const q = c.getContext('2d');
      q.lineWidth = 6;
      q.strokeStyle = '#20284a';
      q.beginPath();
      q.arc(48, 34, 20, Math.PI, 0);
      q.stroke();
      q.fillStyle = '#2a335c';
      q.beginPath();
      q.moveTo(20, 58);
      q.quadraticCurveTo(48, 22, 76, 58);
      q.fill();
      const g = q.createRadialGradient(48, 92, 4, 48, 92, 38);
      g.addColorStop(0, '#fffbe0');
      g.addColorStop(0.5, '#ffd766');
      g.addColorStop(1, '#f0993a');
      q.fillStyle = g;
      q.beginPath();
      q.roundRect(25, 58, 46, 68, 8);
      q.fill();
      q.strokeStyle = '#2a335c';
      q.lineWidth = 5;
      for (const x of [25, 48, 71]) {
        q.beginPath();
        q.moveTo(x, 58);
        q.lineTo(x, 126);
        q.stroke();
      }
      q.fillStyle = '#20284a';
      q.beginPath();
      q.roundRect(17, 122, 62, 14, 5);
      q.fill();
      const t = new THREE.CanvasTexture(c);
      t.premultiplyAlpha = true;
      t.generateMipmaps = false;
      t.minFilter = THREE.LinearFilter;
      const lx = -2199,
        ly = 844 - 186 * 1.14 - 21;
      this.spr(t, lx, ly, 32, 50, 58.35, { fine: 0.15 });
      for (const [w, h, y, a] of [
        [230, 230, ly + 6, 0.5],
        [520, 120, 838, 0.3],
      ]) {
        const m = this.mesh(w, h, glowFrag, { uA: { value: a }, uC: { value: new THREE.Vector3(1, 0.7, 0.26) } }, y > 800 ? 57.2 : 58.4, {
          add: true,
        });
        m.position.set(lx, -y, 0);
        this.glows.push({ g: m, a, ph: 2 });
      }
    }
    if (this.asp < 1) this.clouds[1].u = 0.93; // on a phone the one cloud starts clear of the moon
    this.pond = new Pond(
      scene,
      S,
      { x: POND.x, y: POND.y, rx: POND.rx, ry: POND.ry, depth: 0, order: 58 },
      Math.min(2, (this.H * this.dpr) / VH),
      3,
      this.firstKoi,
    );
    // sheep: on the cliff, at the pond, around the oak, on the knoll, in the wood, by the stream
    const px = Math.min(2, ((this.H * this.dpr) / VH) * 1.1),
      calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.herd = [
      [-3560, 690, 112, 27, -1, 3],
      [-2474, 858, 140, 31, 1, 8], // watches the others jump; the first one a phone shows
      [-420, 806, 150, 11, -1, 8],
      [440, 800, 196, 1, 1, 1],
      [600, 612, 118, 8, 0, 8],
      [rt[0] + 50, rt[1] - 326, 108, 3, -1, 3, 1],
      [2090, 716, 138, 13, 1, 3],
      [4150, 828, 122, 17, 1, 8],
      [5610, 806, 128, 23, 1, 3],
      [7912, 838, 116, 19, -1, 1],
    ];
    for (const [x, y, size, seed, face, look, up] of this.herd)
      this.living.push(this.sheep({ x, y, size, seed, face, look, up, leap: up ? 0.2 : 0.3, px, calm }));
    for (let i = 0; i < 3; i++)
      this.jumpers.push({
        ...this.sheep({
          x: SEAT.x,
          y: SEAT.y,
          size: [148, 116, 132][i], // and their voices with them: deep, high, in between (sound.js)
          seed: 21 + i,
          face: 1,
          look: [1, 3, 8][i],
          px: px * 1.3,
          calm: true,
          nap: false,
          leap: 0.3,
          wide: 2.1, // room for a cape (tricks.js)
        }),
        t0: i * 3.4 + 0.6,
      });
    // lantern plants and their warm pools of light
    // few, and well apart, so that each one is a place
    const F = [
        [-3300, 720, 10],
        [-1620, 700, 12],
        [-1572, 714, 8],
        [-160, 724, 13],
        [-108, 733, 8],
        [1130, 690, 12],
        [1880, 712, 13],
        [1927, 721, 8],
        [2830, 700, 12],
        [3900, 740, 10],
        [4960, 800, 12],
        [6490, 756, 11],
        [7272, 772, 12],
        [7972, 792, 11],
      ],
      R = rnd(5);
    for (const [x, y, r] of F) {
      const h = r * 5.4,
        c = document.createElement('canvas'),
        k = 2;
      c.width = r * 5 * k;
      c.height = (h + r * 2.4) * k;
      const q = c.getContext('2d');
      q.scale(k, k);
      const mx = r * 2.5,
        my = r * 1.2;
      q.strokeStyle = '#2f8a7a';
      q.lineWidth = 2.2;
      q.beginPath();
      q.moveTo(mx, my);
      q.quadraticCurveTo(mx - 5, my + h * 0.5, mx, my + h);
      q.stroke();
      q.fillStyle = '#3a9a86';
      q.beginPath();
      q.ellipse(mx + 7, my + h * 0.72, 8, 3, -0.5, 0, 7);
      q.ellipse(mx - 7, my + h * 0.84, 8, 3, 0.5, 0, 7);
      q.fill();
      q.fillStyle = '#ffd84a';
      q.beginPath();
      q.arc(mx, my, r * 1.05, 0, 7);
      q.fill();
      q.fillStyle = '#fff0a0';
      q.beginPath();
      q.arc(mx - r * 0.2, my - r * 0.2, r * 0.5, 0, 7);
      q.fill();
      const t = new THREE.CanvasTexture(c);
      t.premultiplyAlpha = true;
      t.generateMipmaps = false;
      t.minFilter = THREE.LinearFilter;
      this.spr(t, x, y - h / 2 + r * 0, r * 5, h + r * 2.4, 50 + y / 100, { sway: 1.5, fine: 0.15 });
      const ty = y - h;
      for (const [w, hh, yy, a] of [
        [r * 9, r * 9, ty, 0.6],
        [r * 30, r * 9, y, 0.24],
      ]) {
        const g = this.mesh(w, hh, glowFrag, { uA: { value: a }, uC: { value: new THREE.Vector3(1, 0.72, 0.22) } }, 50 + y / 100 + 0.01, {
          add: true,
        });
        g.position.set(x, -yy, 0);
        this.glows.push({ g, a, ph: R() * 6 });
      }
    }
    // things that live and move
    this.waves = new Waves(scene, S);
    this.paper = this.mesh(1, 1, paperFrag, { uHand: S.uHand, uStroke: S.uStroke, uDpr: { value: 1 } }, 90);
    this.paper.frustumCulled = false;
    this.grass = new Meadowgrass(scene, S);
    this.birds = new Geese(scene, 4);

    {
      const t = new THREE.CanvasTexture(boatCanvas(5));
      t.premultiplyAlpha = true;
      t.generateMipmaps = false;
      t.minFilter = THREE.LinearFilter;
      this.boatRefl = this.mesh(BOAT.w, 70, boatRefl, { map: { value: t }, uTime: S.uTime }, 42.4);
      this.boat = this.mesh(BOAT.w, BOAT.h, tileFrag, { map: { value: t } }, 42.5);
      const g = (this.boatGlow = this.mesh(
        90,
        90,
        glowFrag,
        { uA: { value: 0.55 }, uC: { value: new THREE.Vector3(1, 0.72, 0.3) } },
        42.6,
        { add: true },
      ));
      this.glows.push({ g, a: 0.55, ph: 1 });
    }
    {
      const n = 7,
        g = new THREE.BufferGeometry();
      this.moth = Array.from({ length: n }, () => ({ a: R() * 6.28, s: 0.7 + R() * 0.9, r: 22 + R() * 40, k: R() * 6.28 }));
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      g.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(n).fill(0.5), 1));
      this.mothPts = new THREE.Points(
        g,
        premult(new THREE.ShaderMaterial({ vertexShader: flyVert, fragmentShader: flyFrag, uniforms: { uPx: { value: 1 } } })),
      );
      this.mothPts.frustumCulled = false;
      this.mothPts.renderOrder = 58.45;
      scene.add(this.mothPts);
    }
    // fireflies: a swarm that lives wherever you look (never over the sea)
    {
      const n = 30,
        g = new THREE.BufferGeometry();
      this.fly = Array.from({ length: n }, () => ({ u: R(), y: 590 + R() * 290, ph: R() * 6.28, s: 0.3 + R() * 0.5 }));
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      g.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(n), 1));
      this.flyPts = new THREE.Points(
        g,
        premult(new THREE.ShaderMaterial({ vertexShader: flyVert, fragmentShader: flyFrag, uniforms: { uPx: { value: 1 } } })),
      );
      this.flyPts.frustumCulled = false;
      this.flyPts.renderOrder = 64;
      scene.add(this.flyPts);
    }
    this.kraken = new Kraken(scene, S, X, this.krakenAt);
    this.fall = new Fall(scene, S);
    this.cave = new Hollow(this.renderer, this.feeder, S, this.base);
    for (const [n, C] of [
      ['mill', Mill],
      ['light', Lighthouse],
      ['shop', Shop],
    ]) {
      const room = (this[n] = new C(this.renderer, this.feeder, S, this.base, X));
      room.onOut = () => {
        this.reopen = 0;
        const w = this.owner(n);
        w.k = 9.6;
        w.guest = 0;
        if (n === 'shop') this.climb.sameHat();
        this.onRoom && this.onRoom('out', n);
      };
      room.onUp = (u) => this.onUp && this.onUp(u);
    }
    this.deep = new DeepDoor(this.renderer, this.feeder, S, this.base);
    this.deep.onOut = () => {
      this.reopen = 0;
      this.back = 0;
      this.onRoom && this.onRoom('out', 'deep');
    };
    this.air = new Air(this.renderer, this.feeder, S, this.base, X);
    this.air.onOut = () => {
      this.reopen = 0;
      this.onRoom && this.onRoom('out', 'air');
    };
    this.curtain = new Curtain(scene, X, 96);
    this.climb = new Climb(this);
    this.guide = this.living.find((l) => l.s.x === WALK.x && l.s.y === WALK.y);
    this.back = -1;
    this.ring = this.mesh(92, 27, ringFrag, { uTime: S.uTime, uA: { value: 0 } }, 56.95);
    this.ring.position.set(woodPath(WALK.ring), -WALK.ring, 0);
    this.reopen = -1;
    this.fall.ready = () => {
      this.cave.load(this.cavePx());
      return this.cave.state === 2;
    };
    this.fall.onOpen = () => this.onCave && this.onCave('open');
    this.fall.onIn = () => {
      this.cave.enter();
      this.onCave && this.onCave('in');
    };
    this.cave.onOut = () => {
      this.fall.come();
      this.onCave && this.onCave('out');
    };
    this.deer = new Deer(scene, 57.0, 88);
    this.deerShade = this.shadow(6012, 703, 58, 8, 0.6);
    this.keeper = new Keeper(scene, S, 5, this.keeperAt);
    this.miller = new Keeper(scene, S, 9, this.millerAt, MILLER());
    this.ex = new Extras(scene, S, 8360 + 3516, Math.min(2, (this.H * this.dpr) / VH), 7, {
      x0: -3516,
      tree: { x: lt[0] - 6, y: -(lt[1] - 306), order: 57, depth: 0 },
      frontOrder: 65,
      skyOrder: 3,
      firstShoot: this.firstShoot,
    });
    this.ex.set({ pond: false, life: true });
    this.glitter = new Glitter(scene);
  }
  // the boat, the moths at the lantern, the glow of the lamps, the fireflies
  moveSmall(t) {
    const v = this.view;
    {
      const u = 0.5 - 0.5 * Math.cos(t * 0.03 + 0.9),
        x = lerp(-5010, -4790, u),
        y = 556 + Math.sin(t * 0.9) * 1.6;
      const v = Math.sin(t * 0.03 + 0.9),
        f = (v < 0 ? -1 : 1) * Math.min(1, Math.max(0.3, Math.abs(v) * 7)),
        K = 0.86;
      this.boat.scale.set(f * K, K, 1);
      this.boatRefl.scale.set(f * K, K, 1);
      this.boat.position.set(x, -y + (BOAT.line - BOAT.h / 2) * K, 0);
      this.boat.rotation.z = Math.sin(t * 0.8) * 0.025;
      this.boatRefl.position.set(x, -y - 35 * K, 0);
      this.boatGlow.position.set(x + (BOAT.lamp[0] - BOAT.w / 2) * f * K, -y + (BOAT.line - BOAT.lamp[1]) * K, 0);
    }
    {
      const P = this.mothPts.geometry.attributes.position;
      this.mothPts.material.uniforms.uPx.value = Math.min(this.upx, 1.9 * this.dpr) * 0.55;
      this.moth.forEach((m, i) => {
        const a = m.a + t * m.s * 1.7,
          r = m.r * (0.7 + 0.3 * Math.sin(t * 1.3 * m.s + m.k));
        P.setXYZ(i, -2199 + Math.cos(a) * r, -(606 + Math.sin(a * 1.6 + m.k) * r * 0.55 + Math.sin(t * 9 + m.k) * 2), 0);
      });
      P.needsUpdate = true;
    }
    const wake = 1 - 0.75 * this.sleep.s; // the lights burn low when the player gets sleepy
    for (const g of this.glows) g.g.material.uniforms.uA.value = wake * g.a * (0.86 + 0.14 * Math.sin(t * 1.7 + g.ph));
    this.flyPts.visible = this.flies;
    {
      const P = this.flyPts.geometry.attributes.position,
        B = this.flyPts.geometry.attributes.aB,
        w = v.w * 1.2;
      this.flyPts.material.uniforms.uPx.value = Math.min(this.upx, 1.9 * this.dpr);
      this.fly.forEach((f, i) => {
        const X = f.u * 5000 + Math.sin(t * 0.3 * f.s + f.ph) * 50,
          o = v.x0 - v.w * 0.1,
          x = o + ((((X - o) % w) + w) % w);
        P.setXYZ(i, x, -(f.y + Math.sin(t * 0.5 * f.s + f.ph * 2) * 26), 0);
        B.setX(
          i,
          x < -3600
            ? 0
            : wake * Math.max(0, Math.sin(t * (0.6 + f.s) + f.ph)) * 0.8 * smooth(0, 0.08, (x - o) / w) * smooth(1, 0.92, (x - o) / w),
        );
      });
      P.needsUpdate = B.needsUpdate = true;
    }
  }
}
