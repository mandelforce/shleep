// Going in and out: windmill, lighthouse, cave, deep wood and clouds.
// A part of Level (level.js), which takes over these methods; `this` is the level.
import * as THREE from 'three';
import { HUT } from './climbplan.js';
import { WALK, CALM, CLOUD, HAZE } from './bounds.js';
import { PAR, MILL } from './plan.js';
import { clamp, smooth } from './util.js';
import { LIGHT, woodPath } from './wilds.js';
import { baa, chime, hinge, kraken, rise, cloth } from './sound.js';

export class Visits {
  tap(x, y) {
    // something from the bag is in the player's hand (gifts.js)
    if (this.giving) {
      const l = this.sheepAt(x, y);
      if (l) {
        this.give(l, this.giving);
        return true;
      }
    }
    for (const j of this.jumpers) {
      const r = j.s.size * (0.85 + 0.9 * this.sleep.s); // the sleepier, the more generous
      if (j.m.visible && Math.hypot(x - j.m.position.x, y + j.m.position.y) < r) {
        if (!this.tell(j)) this.answer(j, [x, y]);
        this.touch(j);
        return true;
      }
    }
    if (this.story.round) {
      // nobody knows yet that there is more than this fence
      const l = this.story.over ? null : this.sheepAt(x, y);
      if (!l || !this.living.includes(l)) return false;
      l.q.hop();
      baa([x, y], l.s.seed, l.s.size);
      return true;
    }
    if (this.findHat(x, y)) return true;
    const deep = this.kraken.rise;
    if (this.kraken.tap(x, y)) {
      if (deep < 0.1) kraken([x, y]);
      return true;
    }
    if (this.house('light', this.keeper, x, y) || this.fall.tap(x, y)) return true;
    if (this.deer.tap(x, y)) {
      cloth();
      return true;
    }
    if (this.gate.hit(x, y)) {
      hinge([x, y], this.gate.toggle());
      return true;
    }
    for (const l of this.living) {
      const s = l.s;
      if (Math.hypot((x - s.x) / 0.55, (y - (s.y - s.size * 0.47)) / 0.5) < s.size) {
        l.q.hop();
        this.answer(l, [x, y]);
        if (!this.mayLose(l, 0.12)) this.touch(l);
        return true;
      }
    }
    if (this.catchStar(x, y)) return true;
    return this.climb.tap(x, y) || this.pathTap(x, y) || this.house('mill', this.miller, x, y);
  }
  // a shooting star: quick as it is, its whole way counts, and a moment longer. The next sheep that jumps draws its dust behind it
  catchStar(x, y) {
    const s = this.ex.trail;
    if (!s || this.ex.now - s.t > 2.4) return false;
    const dx = s.x1 - s.x0,
      dy = s.y1 - s.y0,
      u = clamp(((x - s.x0) * dx + (y - s.y0) * dy) / (dx * dx + dy * dy)),
      X = s.x0 + dx * u,
      Y = s.y0 + dy * u;
    if (Math.hypot(x - X, y - Y) > 80) return false;
    this.ex.trail = null;
    this.wish = true;
    this.glitter.burst(X, Y, 26, 14, 70);
    chime(1, 4);
    return true;
  }
  // a sheep that wears something was tapped: the page may offer to take it back
  touch(l) {
    this.onTouch && this.onTouch(l.wears && (l.wears.hat || l.wears.scarf) ? l : null);
  }
  // the bluebell path: the first tap moves closer, the next one leads the sheep into the deep wood
  pathTap(x, y) {
    if (y < 560 || y > 800 || Math.abs(x - woodPath(Math.max(612, y))) > 26 + Math.max(0, y - 612) * 0.32) return false;
    if (!(this.onLook && this.onLook('deep'))) this.goDeep();
    else this.deep.load();
    return true;
  }
  goDeep() {
    if (this.busyIn || this.room || this.back >= 0) return;
    const room = this.deep;
    room.load();
    room.wake();
    this.back = -1;
    this.guide.q.nap = -1;
    this.going = { name: 'deep', deep: true, room, t: 0 };
    this.onRoom && this.onRoom('open', 'deep');
  }
  // from the tip of the mountain up into the clouds
  airPx() {
    return Math.min(3, ((this.H * this.dpr) / (this.asp < 1 ? 1080 : 900)) * 1.15);
  }
  goUp() {
    if (this.busyIn || this.room) return;
    const room = this.air;
    room.load(this.airPx());
    rise();
    this.climb.walking = this.climb.follow = false;
    this.going = { name: 'air', air: true, room, t: 0 };
    this.onRoom && this.onRoom('open', 'air');
  }
  // the first tap on a building only moves closer (onLook says so), the next one calls whoever works there
  house(name, who, x, y) {
    if (!who.hit(x, y)) return false;
    if (who.k < 0 && this.onLook && this.onLook(name)) {
      if (this[name].state === 0) this[name].load(this.roomPx());
      return true;
    }
    if (who.k > 0.7 && this.goIn(name)) return true;
    if (who.k < 0) hinge([x, y], true);
    return who.tap(x, y);
  }
  // ---- the inside of the two buildings: the view goes up to the open door, it gets dark, and the room opens
  get room() {
    return [this.cave, this.mill, this.light, this.shop, this.deep, this.air].find((r) => r && r.on);
  }
  // who opens the door there
  owner(name) {
    return name === 'mill' ? this.miller : name === 'shop' ? this.climb.host : this.keeper;
  }
  get busyIn() {
    return this.fall.k >= 0 || !!this.going;
  }
  goIn(name) {
    const room = this[name];
    if (this.going || this.busyIn) return false;
    if (room.state === 0) room.load(this.roomPx());
    if (this.owner(name).k < 0) hinge(null, true);
    this.going = { name, room, t: 0, who: this.owner(name) };
    this.onRoom && this.onRoom('open', name);
    return true;
  }
  roomPx() {
    return Math.min(3, (this.H * this.dpr) / (this.asp < 1 ? 930 : 600));
  }
  // dark = how far the view has closed: 0 open .. 1 black
  threshold(dt) {
    const g = this.going;
    if (this.back >= 0) {
      this.back += dt * (CALM ? 3 : 1);
      if (this.back > 2.7) this.guideHome();
    }
    if (this.deep.state === 2 && Math.abs(this.cx - WALK.x) > 2600) this.deep.free();
    if (g && g.deep) {
      // as long as the deep wood isn't there yet, the sheep waits on the path
      g.wait = g.room.state !== 2 && g.t >= WALK.time * 0.55;
      if (!g.wait) g.t += dt * (CALM ? 3 : 1);
      g.dark = smooth(WALK.time * 0.62, WALK.time, g.t);
      if (g.room.state === 0) {
        this.going = null;
        this.back = 2.6 - 2.6 * clamp(g.t / WALK.time);
        this.onRoom && this.onRoom('no', 'deep');
      } else if (g.dark >= 1) {
        this.going = null;
        g.room.enter();
        this.onRoom && this.onRoom('in', 'deep');
        return true;
      }
    } else if (g && g.air) {
      g.t += dt;
      g.dark = smooth(1.1, 2.1, g.t);
      if (g.room.state === 0) {
        this.going = null;
        this.reopen = 0;
        this.onRoom && this.onRoom('no', 'air');
      } else if (g.dark >= 1 && g.room.state === 2) {
        this.going = null;
        g.room.enter();
        this.onRoom && this.onRoom('in', 'air');
        return true;
      }
    } else if (g) {
      g.t += dt;
      g.who.k = clamp(g.who.k, 1.3, 5);
      g.who.guest = g.t;
      g.dark = smooth(0.75, 1.35, g.t);
      if (g.room.state === 0) {
        this.going = null;
        g.who.guest = 0;
        this.onRoom && this.onRoom('no', g.name);
        this.reopen = 0;
      } else if (g.dark >= 1 && g.room.state === 2) {
        this.going = null;
        g.room.enter();
        this.onRoom && this.onRoom('in', g.name);
        return true;
      }
    } else
      for (const [r, x, p] of [
        [this.light, LIGHT.x, 1],
        [this.mill, MILL.x, PAR.mid],
      ]) {
        const far = Math.abs(this.cx - x);
        if (r.state === 2 && far > 2600) r.free();
      }
    if (!g && this.shop.state === 2 && (Math.abs(this.cx - HUT.x) > 2600 || this.view.y0 > 300)) this.shop.free();
    if (!g && this.air) {
      if (this.air.state === 2 && (this.view.y0 > -700 || this.cx < 7600)) {
        if (!this.climb.walking) this.air.free();
      } else if (this.air.state === 0 && this.view.y0 < -1500) this.air.load(this.airPx());
    }
    if (this.reopen >= 0) {
      this.reopen += dt;
      if (this.reopen > 0.7) this.reopen = -1;
    }
    return false;
  }
  shut() {
    return this.going ? this.going.dark || 0 : this.reopen >= 0 ? 1 - smooth(0, 0.65, this.reopen) : 0;
  }

  cavePx() {
    const [, h] = this.cave.size(this.asp);
    return Math.min(3, (this.H * this.dpr) / h);
  }
  // the dark that closes over the view on the way into the cave, and opens again outside
  veil(v, dt) {
    // up into the clouds and back: they rise while the player is on the way, and sink when the view is back at the summit
    if (!CALM) {
      const g = this.going;
      this.cloudT = g && g.air ? clamp(g.t / 1.9) : Math.max(0, (this.cloudT || 0) - dt / 1.5);
      this.cloudK = smooth(0, 1, this.cloudT);
      this.curtain.update(this.cloudK, v.x0, v.y0, v.w, v.h);
    }
    const w = Math.max(this.shut(), this.fall.k >= 0 ? this.fall.dark : this.fall.back >= 0 ? 1 - smooth(0, 0.6, this.fall.back) : 0);
    if (!this.dusk) {
      this.dusk = this.mesh(
        1,
        1,
        'uniform float uA; uniform vec3 uC; void main(){ gl_FragColor = vec4(uC * uA, uA); }',
        { uA: { value: 0 }, uC: { value: new THREE.Vector3() } },
        95,
      );
      this.dusk.frustumCulled = false;
    }
    this.dusk.visible = w > 0;
    {
      const g = this.going;
      if (g) this.misty = g.deep ? HAZE : g.air ? CLOUD : null;
      if (this.fall.k >= 0) this.misty = null;
      this.dusk.material.uniforms.uC.value.set(...(this.misty || [0.015, 0.05, 0.13]));
    }
    this.dusk.material.uniforms.uA.value = w;
    this.dusk.position.set(v.x0 + v.w / 2, -(v.y0 + v.h / 2), 0);
    this.dusk.scale.set(v.w, v.h, 1);
  }
}
