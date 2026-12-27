// The sheep of the start screen (title.js): the 3D model itself, in a small picture of its own, lit by the moon behind it. How it is
// depends on the page (# sheep in the ink script):
//   leap  in the air, half asleep: it blinks, looks about, its lids sink and it starts up again
//   lie   lies before you, drowsy, and asks for your name: it watches the field while you write, then looks up at you
//   nap   sound asleep, breathing slowly. Now and then one eye checks whether you are still there; a touch wakes it for a moment
// A touch makes it wiggle. Its hat can be pulled off: then it is wide awake and follows the hat with its eyes and its head until it has it
// back. On the head the hat is a part of the scene, behind the eyes; off the head it is an element of the page, so it can go anywhere.
import * as THREE from 'three';
import { RoundSheep } from '../sheepround.js';
import { giftCanvas } from './gifts.js';
import { HATBOX } from './hats.js';
import { baa, cloth, pop } from './sound.js';

const ROOM = 1.8, // the canvas is this much larger than its box (level.html: #title .live canvas)
  TALL = 440, // units of the model from the top to the bottom of the box
  BRIM = 64, // where the hat sits on the head
  DEEP = 10, // and how far forward: behind the eyes, before the forehead
  HAT = 2.5, // units of the head for one of the hat
  WAIT = 5; // seconds a hat hangs in the sky before it comes back by itself
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  smooth = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v)),
  between = (a, b) => a + Math.random() * (b - a);

export class TitleSheep {
  // page = the element the hat is put on
  constructor(page) {
    this.page = page;
    const r = (this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true }));
    r.outputColorSpace = THREE.LinearSRGBColorSpace; // the colours as they are painted, as in the game
    r.setClearColor(0, 0);
    this.m = new RoundSheep({ head: 1.12, eyes: [1.08, 1.08] });
    this.scene = new THREE.Scene();
    this.scene.add(this.m.root);
    this.scene.rotation.x = 0.07;
    const h = (TALL * ROOM) / 2;
    this.cam = new THREE.OrthographicCamera(-h, h, h, -h, -2000, 2000);
    this.box = document.createElement('div');
    this.box.className = 'sheep live';
    this.box.setAttribute('aria-hidden', 'true');
    this.box.append(r.domElement);
    this.box.onclick = () => {
      this.wiggle(1);
      baa(null, 3);
    };
    this.hat = document.createElement('div');
    this.hat.className = 'hat';
    this.hat.setAttribute('aria-hidden', 'true');
    const c = giftCanvas('hat:night', 12, true),
      map = new THREE.CanvasTexture(c);
    this.hat.append(c);
    map.premultiplyAlpha = true;
    map.anisotropy = 4;
    this.worn = new THREE.Mesh(
      new THREE.PlaneGeometry(HATBOX.w * HAT, HATBOX.h * HAT),
      new THREE.MeshBasicMaterial({ map, transparent: true, premultipliedAlpha: true, depthWrite: false, toneMapped: false }),
    );
    this.worn.position.set(HATBOX.mx * HAT, BRIM - HATBOX.my * HAT, DEEP);
    this.worn.renderOrder = 5;
    this.m.headG.add(this.worn);
    // the eyes are painted over it and over each other in order (see frame), so that no outline is cut by what lies next to it
    for (const e of this.m.eyes) for (const q of e.g.children) q.material.depthWrite = false;
    this.hips = this.m.legs.map((l) => l.hip.position.x);
    this.#drag();
    this.p = {
      yaw: 0,
      tip: 0,
      roll: 0,
      squash: 0,
      step: 0,
      stride: 0,
      air: 0,
      headYaw: 0,
      headTip: 0,
      look: [0, 0],
      shut: 0.6,
      ears: 0,
      t: 0,
    };
    this.v = new THREE.Vector3();
    page.addEventListener('input', () => {
      this.reads = 1.3;
      this.twitch = 1;
    });
    this.t = 0;
  }
  // a page with this sheep begins: the hat is on its head. how = leap, lie or nap
  start(how = 'leap') {
    this.how = how;
    this.reads = 0; // seconds it still looks at the field with the name
    this.twitch = 0; // its ears, at each letter
    this.up = 0; // seconds a sleeper stays awake
    this.peek = -1; // seconds since one eye opened
    this.nextPeek = 4.5;
    this.wink = 0;
    this.on = true; // the hat is on
    this.held = null; // the finger that holds it
    this.x = this.y = 0; // where the hat is when it is off
    this.back = 0; // 0..1: on its way back
    this.away = 0;
    this.shake = 0;
    this.eyes = [0, 0];
    this.head = [0, 0];
    this.goal = [0, 0]; // where it looks of its own accord
    this.lid = this.open = how === 'nap' ? 1 : 0.6;
    this.drowse = 0.6; // how far the lids hang
    this.blink = -1;
    this.nextLook = how === 'lie' ? 3.2 : 1.6;
    this.nextBlink = 1;
    this.nextDoze = between(9, 14);
    this.doze = -1;
    this.hat.classList.remove('held');
    this.page.append(this.hat);
  }
  stop() {
    this.held = null;
    this.hat.remove();
    this.renderer.setSize(1, 1, false); // no large picture is kept while nobody sees it
    this.size = 0;
  }
  wiggle(v) {
    this.shake = Math.max(this.shake, v);
    this.wt = 0;
    this.up = 3.4;
    this.peek = -1;
    this.nextPeek = between(6, 10);
    this.doze = -1;
    this.nextDoze = between(9, 14);
    this.goal = [0, 0];
    this.nextLook = 1.8;
  }
  #drag() {
    const h = this.hat;
    h.onpointerdown = (e) => {
      if (this.held || e.button > 0) return;
      e.preventDefault();
      h.setPointerCapture(e.pointerId);
      this.held = { id: e.pointerId, sx: e.clientX, sy: e.clientY, dx: this.x - e.clientX, dy: this.y - e.clientY, moved: !this.on };
      this.back = 0;
      h.classList.add('held');
    };
    h.onpointermove = (e) => {
      const d = this.held;
      if (!d || d.id !== e.pointerId) return;
      if (!d.moved) {
        if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 8) return;
        d.moved = true;
        this.on = false;
        this.wiggle(0.45);
        cloth();
      }
      // it stays where a finger can get at it
      this.x = clamp(e.clientX + d.dx, 12, innerWidth - 12);
      this.y = clamp(e.clientY + d.dy, 30, innerHeight - 6);
    };
    const drop = (e) => {
      const d = this.held;
      if (!d || d.id !== e.pointerId) return;
      this.held = null;
      h.classList.remove('held');
      if (!d.moved) {
        if (e.type === 'pointerup') this.box.onclick(); // only touched: that is a touch of the sheep
        return;
      }
      this.away = 0;
      // near the head it goes on again, and it does not stay on a button or the field
      const w = this.hat.offsetWidth / 2,
        covers = [...this.page.querySelectorAll('button,input')].some((q) => {
          const g = q.getBoundingClientRect();
          return this.x > g.left - w && this.x < g.right + w && this.y > g.top && this.y < g.bottom + w * 2.4;
        });
      if (covers || Math.hypot(this.x - this.hx, this.y - this.hy) < this.size * 0.3) this.#home();
    };
    h.onpointerup = h.onpointercancel = drop;
  }
  #home() {
    this.back = 1e-6;
    this.from = [this.x, this.y];
  }
  // dt in seconds, moon = where it is on the screen
  frame(dt, moonX, moonY) {
    const size = this.box.offsetHeight,
      px = Math.min(devicePixelRatio || 1, 2.5),
      p = this.p;
    this.hat.style.visibility = size ? '' : 'hidden'; // a low screen has no room for the sheep
    if (!size) return;
    if (size !== this.size || px !== this.px) {
      this.size = size;
      this.px = px;
      this.renderer.setSize(Math.round(size * ROOM * px), Math.round(size * ROOM * px), false);
      this.hat.style.width = (HATBOX.w * HAT * this.#unit()).toFixed(1) + 'px';
      this.hat.style.height = (HATBOX.h * HAT * this.#unit()).toFixed(1) + 'px';
    }
    this.t += dt;
    const t = this.t,
      r = this.box.getBoundingClientRect(),
      cx = r.left + r.width / 2,
      cy = r.top + r.height / 2;
    this.#mind(dt, cx, cy);
    // the touch: it sways and wobbles, a little less each time
    let sway = 0,
      squash = 0;
    if (this.shake > 0) {
      this.wt += dt;
      const k = this.shake * Math.exp(-this.wt * 3.2);
      sway = Math.sin(this.wt * 21) * k;
      squash = Math.sin(this.wt * 17 + 0.6) * k * 0.09;
      if (k < 0.004) this.shake = 0;
    }
    const leaps = this.how === 'leap',
      sleeps = this.how === 'nap' && this.on ? smooth(0.7, 1, this.open) : 0,
      breath = Math.sin(t * 1.25);
    this.twitch *= Math.exp(-dt * 7);
    p.t = t;
    p.look[0] = this.eyes[0];
    p.look[1] = this.eyes[1];
    p.shut = this.lid;
    p.headTip = this.head[1] * 0.26 - (this.lid > 0.7 ? (this.lid - 0.7) * 0.35 : 0) + sleeps * breath * 0.035;
    p.ears = Math.sin(t * 0.9) * 0.06 + sway * 0.7 + this.twitch * 0.45 - sleeps * 0.12;
    p.squash = squash;
    const m = this.m;
    if (leaps) {
      // it floats in a leap to the right, the head turned to us
      p.yaw = 0.34 + sway * 0.12;
      p.roll = sway * 0.13;
      p.air = 0.62 + breath * 0.06 + sway * 0.45;
      p.headYaw = -0.16 + this.head[0] * 0.32 - sway * 0.07;
    } else {
      // it lies there and faces us
      p.yaw = sway * 0.1;
      p.roll = sway * 0.1;
      p.air = 0;
      p.squash += breath * (0.012 + 0.012 * sleeps);
      p.headYaw = this.head[0] * 0.34 - sway * 0.07;
    }
    m.pose(p);
    m.headG.position.z += 22; // clear of the wool
    m.eyes.forEach((e, i) => (e.g.position.x = e.s * 22.15 * m.v.eyes[i]));
    if (this.wink > 0.01) m.eyes[1].m.uniforms.uShut.value = this.lid - this.wink;
    m.legs.forEach((q, i) => {
      q.hip.scale.y = leaps ? 1 : 0.38; // folded under it
      // in the leap the front ones reach ahead, the hind ones kick back
      q.hip.position.x = leaps ? [52, 112, -118, -58][i] : this.hips[i];
      q.hip.rotation.z = leaps ? [0.5, 0.85, -0.95, -0.62][i] * (1 + Math.sin(t * 1.25 + i) * 0.12) + sway * (i % 2 ? 0.4 : -0.4) : 0;
      if (leaps) q.hip.rotation.x = 0;
    });
    // the head keeps facing us while it only dozes
    m.headG.rotation.y = leaps ? -0.16 * (1 - Math.min(1, Math.abs(this.head[0]))) : 0;
    m.root.rotation.z = leaps ? 0.1 + breath * 0.025 + sway * 0.05 : sway * 0.03;
    if (leaps) m.root.position.set(-14, -190 + breath * 11, 0);
    else m.root.position.set(0, -244, 0);
    // the light comes from the moon, and always a little from the front
    const lx = moonX - cx,
      ly = cy - size * 0.9 - moonY,
      l = Math.hypot(lx, ly, size * 0.9);
    m.light((lx / l) * 0.8 - 0.12, 0.42 + (ly / l) * 0.3, 0.67);
    // the farther eye first, each one on top of its outline
    const right = p.yaw + p.headYaw + m.headG.rotation.y > 0;
    for (const e of m.eyes) {
      const near = e.s < 0 === right ? 2 : 0;
      e.g.children[1].renderOrder = 6 + near;
      e.g.children[0].renderOrder = 7 + near;
    }
    this.worn.visible = this.on;
    this.renderer.render(this.scene, this.cam);
    this.#wear(dt, cx, cy);
  }
  // screen pixels for one unit of the head
  #unit() {
    return (this.size / TALL) * this.m.headG.scale.x;
  }
  // the way its eyes go to a place on the screen
  #toward(x, y, cx, cy) {
    const dx = x - (this.ex ?? cx),
      dy = (this.ey ?? cy) - y,
      l = Math.hypot(dx, dy) || 1,
      k = Math.min(1, l / (this.size * 0.55));
    return [(dx / l) * k, (dy / l) * k];
  }
  // what goes on in its head: where it looks and how heavy its lids are
  #mind(dt, cx, cy) {
    let look,
      lids,
      wink = 0;
    const field = this.reads > 0 && this.page.querySelector('input');
    this.reads -= dt;
    this.up -= dt;
    const ease = (v) => 1 - Math.exp(-dt * v);
    if (!this.on) {
      // the hat! (the middle of it, as seen from the eyes)
      look = this.#toward(this.x, this.y - this.size * 0.12, cx, cy);
      lids = 0.06;
      this.doze = -1;
      this.nextDoze = between(6, 10);
      this.goal = [0, 0];
      this.nextLook = 1.5;
    } else if (field) {
      // a name is being written: it reads along, letter by letter
      const r = field.getBoundingClientRect();
      look = this.#toward(r.left + r.width / 2 + Math.min(r.width / 2, field.value.length * 7), r.top + r.height / 2, cx, cy);
      lids = 0.3;
      this.doze = -1;
      this.goal = [0, 0.1]; // and then it looks up: so that is you
      this.drowse = 0.42;
      this.nextLook = 3;
    } else if (this.how === 'nap') {
      if (this.up > 0) {
        look = [0, 0];
        lids = this.up > 1.8 ? 0.12 : 0.66;
      } else {
        look = [0, -0.4];
        lids = 1;
        // one eye: still there?
        if (this.peek < 0 && (this.nextPeek -= dt) < 0) this.peek = 0;
        if (this.peek >= 0) {
          this.peek += dt;
          look = [this.peek < 1.1 ? -0.5 : 0.3, 0];
          if (this.peek < 2) wink = 0.55;
          else {
            this.peek = -1;
            this.nextPeek = between(6, 11);
          }
        }
      }
    } else {
      if ((this.nextLook -= dt) < 0) {
        const far = Math.random() < 0.65;
        this.goal = far ? [(this.goal[0] > 0 ? -1 : 1) * between(0.5, 1), between(-0.35, 0.6)] : [0, 0];
        this.drowse = far ? between(0.36, 0.52) : between(0.55, 0.66);
        this.nextLook = far ? between(1.4, 2.8) : between(2, 4);
      }
      look = this.goal;
      lids = this.shake > 0 && this.wt < 0.9 ? 0.12 : this.drowse;
      // now and then it nearly falls asleep, and starts up
      if (this.doze < 0 && (this.nextDoze -= dt) < 0) this.doze = 0;
      if (this.doze >= 0) {
        this.doze += dt;
        look = [0, -0.5];
        lids = this.doze < 3.6 ? 0.6 + 0.4 * Math.min(1, this.doze / 2.4) : 0.2;
        if (this.doze > 4.6) {
          this.doze = -1;
          this.nextDoze = between(9, 15);
        }
        this.nextLook = Math.max(this.nextLook, 1);
      }
    }
    // the eyes are there first, the head comes after them
    for (const i of [0, 1]) {
      this.eyes[i] += (look[i] - this.eyes[i]) * ease(this.on ? 7 : 16);
      this.head[i] += (look[i] - this.head[i]) * ease(this.on ? 2.6 : 5);
    }
    this.open += (lids - this.open) * ease(lids < this.open ? 9 : this.how === 'nap' ? 1.7 : 3);
    this.wink += (wink - this.wink) * ease(8);
    let shut = 0;
    if (this.blink < 0 && (this.nextBlink -= dt) < 0) this.blink = 0;
    if (this.blink >= 0) {
      this.blink += dt / 0.26;
      shut = Math.min(1, Math.sin(Math.PI * Math.min(1, this.blink)) * 1.25);
      if (this.blink >= 1) {
        this.blink = -1;
        this.nextBlink = Math.random() < 0.2 ? 0.12 : between(1.8, 4.5);
      }
    }
    this.lid = this.open + (1 - this.open) * shut;
  }
  // the hat: on the head, in the hand, in the sky or on its way back
  #wear(dt, cx, cy) {
    const u = this.#unit(),
      s = this.size / TALL,
      g = this.m.headG,
      v = this.v,
      seen = (y, z) => {
        g.localToWorld(v.set(0, y, z));
        return [cx + v.x * s, cy - v.y * s];
      };
    [this.ex, this.ey] = seen(38, 30);
    const [bx, by] = seen(BRIM, DEEP); // the middle of the brim
    this.hx = bx;
    this.hy = by;
    // it leans with the head
    const lean = Math.atan2(bx - this.ex, this.ey - by) * 0.8;
    let turn = lean;
    if (this.on) {
      this.x = bx;
      this.y = by;
    } else if (this.back > 0) {
      this.back = Math.min(1, this.back + dt / 0.9);
      const k = this.back * this.back * (3 - 2 * this.back);
      this.x = this.from[0] + (bx - this.from[0]) * k;
      this.y = this.from[1] + (by - this.from[1]) * k - Math.sin(Math.PI * k) * this.size * 0.22;
      turn = this.turn + (lean - this.turn) * k;
      if (this.back === 1) {
        this.on = true;
        this.back = 0;
        this.wiggle(0.6);
        pop();
      }
    } else {
      turn = Math.sin(this.t * 1.7) * 0.12;
      if (!this.held && (this.away += dt) > WAIT) this.#home();
    }
    this.turn = turn;
    this.hat.style.opacity = this.on ? 0 : 1; // then the one in the scene is seen; this one still feels the finger
    const bob = !this.on && !this.held && !this.back ? Math.sin(this.away * 1.9) * 5 : 0;
    const ox = -HATBOX.x * HAT * u,
      oy = -HATBOX.y * HAT * u;
    this.hat.style.transformOrigin = `${ox.toFixed(1)}px ${oy.toFixed(1)}px`;
    this.hat.style.transform = `translate(${(this.x - ox).toFixed(2)}px,${(this.y + bob - oy).toFixed(2)}px) rotate(${turn.toFixed(4)}rad)`;
  }
}
