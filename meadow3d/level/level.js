// The level: one world, drawn once (paint.js -> tiles/), looked at through a camera that wanders and zooms.
// Layers are real layers with their own scroll speed; the moon is behind all of them. Living things (sheep, swaying trees,
// pond, water, mist, fireflies) stand on the main layer, sorted by where their feet are.
import * as THREE from 'three';
import { loadSheep } from '../sheeplife.js';
import { VH, HORIZON, CALM, crest } from './bounds.js';
import { loadTex, BUDGET, Feeder } from './feeder.js';
import { strokeTexture, blankStroke } from './hand.js';
import { PAR, POND, SEAT, MILL, VILLAGE_AT, midLine } from './plan.js';
import { HUB } from './props.js';
import { plainVert } from './shaders.js';
import { clamp, smooth, premult } from './util.js';
import { LIGHT } from './wilds.js';
import { Camera } from './camera.js';
import { Tiles } from './tiles.js';
import { Heaven } from './heaven.js';
import { Scenery } from './scenery.js';
import { Flock } from './flock.js';
import { Visits } from './visits.js';
import { Gifts } from './gifts.js';
import { Sleep } from './sleep.js';
import { Story } from './story.js';
import { listen } from './sound.js';
export { L0, R1, WW, VH } from './bounds.js';

export class Level {
  constructor(canvas, base = './') {
    this.base = base;
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x04122e, 1);
    this.renderer.autoClear = true;
    this.feeder = new Feeder(this.renderer);
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
    this.scene = new THREE.Scene();
    this.cx = SEAT.x;
    this.cy = 0;
    this.vh = VH;
    this.view = { x0: 0, y0: 0, w: 1, h: VH };
    this.moonS = null; // moonS = where a finger holds the moon (0..1 of the screen)
    this.arc = { on: true, p: 0.27, period: 90 };
    this.mw = { x: 0, y: 0, r: 100 };
    this.sheen = 1; // its light, less behind a cloud and near the horizon
    this.count = 0;
    this.sleep = new Sleep();
    this.day = null; // the day between two evenings (day.js)
    this.dream = null; // from the moment the eyes fall shut until it is over (slumber.js)
    this.wind = 1;
    this.mist = 1;
    this.flies = true;
    this.S = {
      uTime: { value: 0 },
      uMoon: { value: new THREE.Vector2() },
      uWind: { value: 1 },
      uIl: { value: 1 },
      uUp: { value: 1 }, // 0 while there is no moon (moonAt in heaven.js); part of uIl already, for what shines without uIl
      uR: { value: 100 },
      uCam: { value: 0 },
      uHand: { value: 0 },
      uStroke: { value: blankStroke() },
      uCut: { value: -9999 },
      uTopC: { value: new THREE.Color(0.02, 0.12, 0.33) },
      uHazeC: { value: new THREE.Color(0.1, 0.38, 0.68) },
    };
    this.sprites = [];
    this.shadows = [];
    this.living = [];
    this.jumpers = [];
    this.glows = [];
    this.queue = [];
    this.busy = 0;
  }

  // brush marks and paper grain (hand.js), on or off; the texture is made the first time it is wanted
  setHand(on, now) {
    this.hand = on;
    if (on && !this.strokes) {
      this.strokes = strokeTexture();
      this.S.uStroke.value = this.strokes;
    }
    if (now) this.S.uHand.value = on ? 1 : 0;
  }
  brush(x, y, w, h, fine = 1) {
    return { uHand: this.S.uHand, uStroke: this.S.uStroke, uBox: { value: new THREE.Vector4(x, y, w, h) }, uFine: { value: fine } };
  }
  mesh(w, h, frag, uniforms, order, o = {}) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h, 1, o.segs || 1),
      premult(
        new THREE.ShaderMaterial({
          vertexShader: o.vert || plainVert,
          fragmentShader: frag,
          uniforms,
          ...(o.add ? { blending: THREE.AdditiveBlending } : {}),
        }),
      ),
    );
    m.renderOrder = order;
    m.frustumCulled = !o.vert;
    this.scene.add(m);
    return m;
  }
  async build(progress = () => {}) {
    const S = this.S,
      T = this.base + 'level/tiles/',
      K = this.base + 'treekit/baked/';
    this.resize();
    this.setView();
    const kit = ['moon'],
      ext = [
        'tuft',
        'sea',
        'stream',
        'bridges',
        'hut',
        'hutsign',
        'fencea',
        'fenceb',
        'cloud0',
        'cloud1',
        'cloud2',
        'cloud3',
        'sails',
        'wreck',
        'stack0',
        'stack1',
        'stack2',
        'tree-big',
        'tree-big-r',
        'tree-left',
        'tree-left-r',
        'tree-right',
        'tree-right-r',
      ],
      X = {};
    let done = 0,
      total = kit.length + ext.length + 25;
    const tick = () => progress(Math.min(1, ++done / total));
    const idx = await (await fetch(T + 'index.json')).json();
    await Promise.all([
      loadSheep().then(tick),
      ...kit.map(async (n) => {
        X[n] = await loadTex(K + n + '.webp');
        tick();
      }),
      ...ext.map(async (n) => {
        X[n] = await loadTex(T + n + '.webp');
        tick();
      }),
    ]);
    this.X = X;
    this.paintSky();
    // the drawing's tiles
    this.lay(idx, T);
    this.paintAir();
    this.dress();
    this.story = new Story(this);
    this.dressAll();
    this.need = total;
    for (const L of this.layers) for (const t of L.tiles) this.want(t, 2, L.name === 'peak' ? 4 : 3);
    this.tiles(true);
    await new Promise((res) => {
      const w = () => {
        tick();
        this.feeder.feed(6e7);
        if (this.queue.every((q) => q.pri > 1) && !this.active(1)) res();
        else setTimeout(w, 40);
      };
      w();
    });
    this.warm();
    progress(1);
  }
  // behind the loading screen: draw every single thing once, so that no shader has to be built and no picture sent while playing
  warm() {
    const R = this.renderer,
      was = [];
    this.frame(0, 0);
    this.scene.traverse((o) => {
      if (!o.isMesh && !o.isPoints) return;
      was.push([o, o.visible, o.frustumCulled]);
      o.visible = true;
      o.frustumCulled = false;
    });
    const groups = [];
    this.scene.traverse((o) => {
      if (!o.isMesh && !o.isPoints && !o.visible) {
        groups.push(o);
        o.visible = true;
      }
    });
    for (const l of [...this.living, ...this.jumpers, this.keeper, this.miller, this.climb.l, this.climb.host, ...this.story.extra])
      l.q.draw(R, null);
    R.setViewport(0, 0, 4, 4);
    R.render(this.scene, this.cam);
    R.setViewport(0, 0, this.W, this.H);
    for (const [o, v, f] of was) {
      o.visible = v;
      o.frustumCulled = f;
    }
    for (const g of groups) g.visible = false;
  }

  // the code of the dream is only fetched in a night that has one (story.js does so early in the evening)
  async startDream(which) {
    try {
      const { Dream } = await (which === 'bubble' ? import('./dreambubble.js') : which === 'train' ? import('./dreamtrain.js') : which === 'ball' ? import('./dreamball.js') : which === 'mist' ? import('./dreammist.js') : import('./dream.js'));
      if (this.sleep.asleep) this.dream = new Dream(this);
    } catch (e) {
      console.warn('a night without a dream:', e);
    }
  }
  // the day between two evenings (day.js); say = { text, at }, open = the player opens the app again
  async startDay(say, open) {
    const { Day } = await import('./day.js');
    this.sleep.rise();
    this.day = new Day(this, say, open);
  }
  frame(t, dt) {
    const Z = this.sleep;
    if (this.dream?.frame(dt)) return;
    Z.update(dt, !this.room && Math.abs(this.cx - SEAT.x) < this.view.w * 0.8 + 300);
    listen(this, dt, Z.s);
    if (Z.dark) {
      this.story.step(dt);
      this.renderer.clear();
      Z.draw(this.renderer, t, this.asp);
      return;
    }
    if (this.light && this.threshold(dt)) {
      this.feeder.feed(BUDGET);
    }
    {
      const room = this.room;
      if (room) {
        this.feeder.feed(BUDGET);
        room.frame(t, dt, this.asp, this.W, this.H, this.dpr);
        if (room.on) {
          Z.draw(this.renderer, t, this.asp);
          return;
        }
      }
    }
    const S = this.S,
      v = this.view;
    this.clampCam();
    this.setView();
    S.uTime.value = t;
    {
      const h = S.uHand,
        to = this.hand ? 1 : 0;
      h.value = Math.abs(to - h.value) < 0.01 ? to : h.value + (to - h.value) * Math.min(1, dt * 5);
      const p = this.paper;
      p.visible = h.value > 0.01;
      if (p.visible) {
        p.position.set(v.x0 + v.w / 2, -(v.y0 + v.h / 2), 0);
        p.scale.set(v.w, v.h, 1);
        p.material.uniforms.uDpr.value = this.dpr;
      }
    }
    S.uWind.value = this.wind;
    const inView = (x, r) => x + r > v.x0 && x - r < v.x0 + v.w;
    const [mx, my] = this.moveSky(dt);
    this.feeder.feed(BUDGET);
    this.tiles();
    this.odd = !this.odd;
    {
      const w = this.wash,
        u = w.material.uniforms;
      w.position.set(v.x0 + v.w / 2, -900, 0);
      w.scale.set(v.w, 720, 1);
      u.uW.value = Math.max(560, Math.min(v.w * 0.5, 1500));
      u.uHigh.value = clamp((HORIZON - my) / 420);
    }
    {
      const x = MILL.x * PAR.mid + this.cx * (1 - PAR.mid);
      this.sails.position.set(x, -(this.hubY ?? (this.hubY = midLine(MILL.x * PAR.mid) + 7 - MILL.h * HUB)), 0);
      {
        const g = this.miller.k;
        this.whirl = (this.whirl ?? 0) + ((g > 0.4 && g < 11 ? 1 : 0) - (this.whirl ?? 0)) * Math.min(1, dt * 1.3);
        this.turn = (this.turn ?? 0) + dt * 0.32 * (0.4 + 0.6 * this.wind) * (1 + 3.2 * this.whirl);
        this.sails.rotation.z = -this.turn;
      }
      this.sails.visible = inView(x, 160);
    }
    this.climb.update(t, dt, [mx, my]);
    for (const m of this.veils) {
      m.position.set(VILLAGE_AT.x + 54 + this.cx * (1 - PAR.hillsb), -(522 + m.userData.dy), 0);
      m.material.uniforms.uDen.value = m.userData.d;
    }
    for (const m of this.mists) {
      m.position.set(v.x0 + v.w / 2, -m.userData.y, 0);
      m.scale.x = v.w;
      m.material.uniforms.uDen.value = m.userData.d * this.mist;
    }
    const side = (x) => clamp((mx - x) / 620, -1, 1) * S.uUp.value, // without a moon the shadows lie right below
      high = clamp((HORIZON - my) / 480);
    for (const s of this.sprites) {
      const q = side(s.x);
      s.m.material.uniforms.uSide.value = smooth(-0.55, 0.55, q);
    }
    const cast = (s, x = s.x, k = 1) => {
      const q = side(x),
        st = 1 + (1 - high) * 0.9,
        w = s.rx * (1 + Math.abs(q) * 0.5 * st) * 2,
        h = s.ry * 2.3,
        X = x - q * s.rx * 0.75 * st,
        m = s.m,
        u = m.material.uniforms;
      m.position.set(X, -s.y - 1, 0);
      m.scale.set(w, h, 1);
      u.uTop.value.set(crest(X - w / 2), crest(X - w / 6), crest(X + w / 6), crest(X + w / 2));
      u.uA.value = s.a * k * (0.35 + 0.65 * S.uIl.value);
    };
    for (const s of this.shadows)
      if (!s.jump) {
        s.m.visible = inView(s.x, 600);
        if (s.m.visible) cast(s);
      }
    {
      const near = inView(this.ring.position.x, 60) && this.vh < 1500 && !this.going && this.back < 0,
        a = this.ring.material.uniforms.uA;
      a.value += ((near ? 1 : 0) - a.value) * Math.min(1, dt * 3);
      this.ring.visible = a.value > 0.01;
    }
    this.moveHerd(t, dt, inView, cast, mx, my);
    const inGate = this.moveJumpers(t, dt, inView, cast, mx, my);
    this.story.update(t, dt, inView, cast, mx, my);
    this.gate.update(dt, inGate);
    {
      const on = inView(POND.x, 470);
      if (on !== this.pondOn) {
        this.pondOn = on;
        this.pond.setVisible(on);
      }
      if (on) this.pond.update(t, dt, () => 0);
    }
    this.birds.update(t, dt, v);
    this.geese.update(t, dt, this.cx, v);
    this.grass.m.visible = v.x0 < 3100 && v.x0 + v.w > -3500 && this.vh < 2600;
    {
      const d = this.deer,
        h = this.deerShade;
      d.update(t, dt, inView(d.x, 130));
      h.x = d.x + 6;
      h.y = d.y + 1;
      h.rx = 58 * d.sc;
    }
    this.fall.update(dt, inView(8860, 170), inView(8652, 70), (f) => inView(f.x, f.foot * 3) && f.pool + 40 > v.y0 && f.lip < v.y0 + v.h);
    if (this.cave.state === 0 && v.x0 + v.w > 7700 && this.vh < 1500) this.cave.load(this.cavePx());
    this.veil(v, dt);
    this.miller.shift(this.cx * (1 - PAR.mid));
    this.miller.update(t, dt, this.renderer, inView(MILL.x * PAR.mid + this.cx * (1 - PAR.mid), 160), [mx - MILL.x, 560 - my]);
    this.keeper.update(t, dt, this.renderer, inView(LIGHT.x, 160), [mx - LIGHT.x, LIGHT.y - 20 - my]);
    this.kraken.update(t, dt, v, [mx, my], Math.min(this.upx, 2 * this.dpr));
    this.moveSmall(t);
    this.ex.seedPts.material.uniforms.uPx.value = Math.min(this.upx, 2);
    this.ex.view = { x0: v.x0, w: v.w };
    this.ex.update(t, dt, () => 0, this.wind);
    this.moveGifts(dt);
    this.renderer.render(this.scene, this.cam);
    Z.draw(this.renderer, t, this.asp);
    this.day?.frame(CALM ? dt * 4 : dt); // who wants less motion has slower seconds (level.html), but a day is no longer for that
  }
}
// the level's methods are kept in files of their own, by subject
for (const part of [Camera, Tiles, Heaven, Scenery, Flock, Visits, Gifts]) {
  const { constructor, ...own } = Object.getOwnPropertyDescriptors(part.prototype);
  Object.defineProperties(Level.prototype, own);
}
