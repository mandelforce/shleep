// A living sheep: the flat sheep (sheep2d.js, cut out of the 3D model sheep3d.js), drawn each frame into
// its own small picture that the meadow then treats like any other painted layer. It looks around, blinks, gets sleepy and
// hops on the spot with wiggling legs; hop() makes it jump right away (a tap).
import * as THREE from 'three';
import { Sheep2D } from './sheep2d.js';
import { speech, POSES } from './level/speech.js';
export { loadSheep } from './sheep2d.js'; // await loadSheep before the first sheep is made

const lerp = (a, b, k) => a + (b - a) * k,
  ease = (k) => k * k * (3 - 2 * k),
  was = new THREE.Color();
export class LivingSheep {
  // o: size (width of the wool in design units), px (texture pixels per design unit), seed, face (-1 left, 0 front, 1 right), leap (0..1), calm (no hops of its own), nap (false = never dozes),
  // look (tiny differences, see Sheep2D), pace (how often it does things, 1 = normal), hill (outline it hides behind, design units
  // from the feet, y up), box ([left, right, bottom, top] of the picture, from the feet)
  constructor(o) {
    this.o = o;
    let s = o.seed * 7919 + 13;
    this.R = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    this.w = o.size * 1.4;
    this.h = o.size * 1.2;
    this.foot = o.size * 0.14; // the picture's box; foot = ground above its bottom edge
    const [l, r, bo, to] = o.box || [-this.w / 2, this.w / 2, -this.foot, this.h - this.foot];
    if (o.box) {
      this.w = r - l;
      this.h = to - bo;
    }
    this.rt = new THREE.WebGLRenderTarget(Math.ceil(this.w * o.px), Math.ceil(this.h * o.px), {
      depthBuffer: false,
      generateMipmaps: false,
    });
    this.cam = new THREE.OrthographicCamera(l, r, to, bo, -2000, 2000);
    this.m = new Sheep2D(o.look);
    this.scene = new THREE.Scene();
    this.scene.add(this.m.root);
    this.m.root.scale.setScalar(o.size / 410);
    this.scene.rotation.x = 0.07;
    if (o.hill) {
      // rub the picture out below the hill's edge
      const sh = new THREE.Shape(o.hill.map(([x, y]) => new THREE.Vector2(x, y)));
      sh.lineTo(999, -999);
      sh.lineTo(-999, -999);
      this.mask = new THREE.Mesh(
        new THREE.ShapeGeometry(sh),
        new THREE.ShaderMaterial({
          vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
          fragmentShader: 'void main(){ gl_FragColor = vec4(0.); }',
          transparent: true,
          blending: THREE.NoBlending,
          depthTest: false,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      this.mask.renderOrder = 9;
      this.scene.add(this.mask);
    }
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
      shut: 0,
      lie: 0,
      ears: 0,
      t: 0,
    };
    this.up = 0;
    this.tilt = 0;
    this.face = o.face;
    this.lid = 0;
    this.hopT = -1;
    this.nap = -1;
    this.pace = o.pace || 1;
    this.nextLook = 2 + this.R() * 3;
    this.nextBlink = 1 + this.R() * 3;
    this.nextNap = 11 + this.R() * 10;
    this.nextHop = 6 + this.R() * 6;
  }
  // room above its head for a hat. True = the picture has grown
  grow() {
    const o = this.o;
    if (o.box || this.tall) return false;
    this.tall = true;
    this.h = o.size * 1.68;
    this.rt.setSize(Math.ceil(this.w * o.px), Math.ceil(this.h * o.px));
    this.cam.top = this.h - this.foot;
    this.cam.updateProjectionMatrix();
    return true;
  }
  // from now on another sheep is drawn (sheepround.js), with depth and smooth edges. What it wears comes along
  become(m) {
    if (this.m === m) return;
    this.scene.remove(this.m.root);
    for (const c of [...this.m.headG.children]) m.headG.add(c);
    m.root.scale.copy(this.m.root.scale);
    this.scene.add(m.root);
    this.m = m;
    this.rt.dispose();
    this.rt.depthBuffer = true;
    this.rt.samples = 4;
    this.widen(1.6); // seen from the side it is longer than wide
  }
  // how wide its picture is, in sheep
  widen(k) {
    this.w = this.o.size * k;
    this.cam.right = this.w / 2;
    this.cam.left = -this.w / 2;
    this.cam.updateProjectionMatrix();
    this.detail(this.o.px);
  }
  // how many pixels its picture has for one unit: more for a sheep that comes near
  detail(px) {
    this.o.px = px;
    this.rt.setSize(Math.ceil(this.w * px), Math.ceil(this.h * px));
  }
  hop() {
    this.stir = 4; // whoever lay down gets up
    if (this.hopT < 0) {
      this.hopT = 0;
      this.nap = -1;
    }
  }
  // it says something: s = speech(...) of level/speech.js. Its face keeps the feeling until speak(null)
  speak(s) {
    this.says = s;
    this.said = 0;
  }
  // name of one of the POSES, or anything else: the mood decides
  hold(name) {
    this.pose = name in POSES ? name : null;
  }
  get speaking() {
    return !!this.says && this.said < this.says.length;
  }
  // only a sound. Whoever is speaking goes on speaking
  bleat() {
    if (!this.speaking) this.speak((LivingSheep.baa ??= speech('Baa')));
  }
  // the mouth follows the words and closes to its smile again after them
  #talk(dt) {
    const p = this.p,
      s = this.says;
    if (!s && !p.mouth) return;
    const to = s ? s.at((this.said += dt)) : { open: 0, wide: 0, teeth: 0, tongue: 0, smile: 1, nod: 0, slant: 0 },
      m = (p.mouth ??= { open: 0, wide: 0, teeth: 0, tongue: 0, smile: 1, nod: 0, slant: 0 }),
      quick = 1 - Math.exp(-dt * 45),
      slow = 1 - Math.exp(-dt * 9); // a feeling comes and goes more slowly than a sound
    to.slant = s?.face?.slant || 0;
    for (const k in m) m[k] += (to[k] - m[k]) * (k === 'smile' || k === 'slant' ? slow : quick);
    p.nod = m.nod;
    p.far = 1 - ease(Math.max(0, Math.min(1, (this.o.size * this.o.px - 200) / 500)));
    if (s && s === LivingSheep.baa && !this.speaking) this.says = null;
    if (!s && m.open + Math.abs(m.wide) + Math.abs(m.smile - 1) + Math.abs(m.nod) < 0.03) {
      p.mouth = null;
      p.nod = 0;
    }
  }
  update(t, dt) {
    this.#talk(dt);
    const p = this.p,
      o = this.o,
      R = this.R;
    p.t = t + o.seed;
    t = this.T = (this.T || 0) + dt; // its own clock, so a rebuild starts it calmly
    // bed: the player falls asleep, and so does it (level/sleep.js)
    this.stir = Math.max(0, (this.stir || 0) - dt);
    // the story (level/story.js) may tell it where to look (-1, 0, 1), to stare at the player, to lose heart, to open its eyes wide
    const told = this.look != null || this.stare,
      down = this.rest || (this.bed && !this.stir && !told) ? 1 : 0; // rest: the story tells it to lie down
    if (down || p.lie > 0) p.lie = Math.max(0, Math.min(1, p.lie + dt * (down ? 0.55 : -1.6)));
    if (down) {
      this.face = 0;
      this.nap = -1;
    }
    const busy = this.hopT >= 0 || this.nap >= 0 || down || told;
    if (told) {
      this.face = this.stare ? 0 : this.look;
      this.nap = -1;
    }
    if (!busy && t > this.nextLook) {
      const r = R();
      this.face = r < 0.5 ? o.face : r < 0.75 ? -1 : 1;
      if (r < 0.75 && r >= 0.5 && o.face === -1) this.face = 0;
      this.nextLook = t + (2.2 + R() * 4) / this.pace;
    }
    if (!busy && o.nap !== false && t > this.nextNap) {
      this.nap = 0;
      this.face = o.face;
      this.nextNap = t + 26 + R() * 16;
    }
    if (!busy && !o.calm && t > this.nextHop) {
      this.hop();
      this.nextHop = t + (13 + R() * 12) / this.pace;
    }
    p.yaw = this.face * 0.9;
    // lids: a quick blink, or a nap (drowsy, a slow blink, drowsy, asleep, waking)
    if (t > this.nextBlink + 0.26) this.nextBlink = t + 2.6 + R() * 3;
    const b = (t - this.nextBlink) / 0.24;
    p.shut = b > 0 && b < 1 ? Math.min(1, Math.sin(b * Math.PI) * 1.25) : 0;
    if (this.nap >= 0) {
      const n = (this.nap += dt);
      p.shut = n < 1.2 ? 0.6 : n < 2 ? 1 : n < 3 ? 0.6 : n < 7 ? 1 : 0.6;
      if (n > 7.8) this.nap = -1;
    }
    if (p.lie > 0) p.shut = Math.max(p.shut, p.lie > 0.75 && !this.murmur ? 1 : p.lie > 0.2 ? 0.6 : 0);
    if (this.sad) p.shut = Math.max(p.shut, 0.6);
    if (this.down) p.shut = Math.max(p.shut, 0.6);
    if (this.nod) p.shut = 1; // it only shuts its eyes
    if (this.stare || this.wide) p.shut = 0;
    // a mood from the script (# mood) goes before how the scene has left its face; one guessed from the words moves only the ears a little
    const mood = !down && this.says?.face,
      guess = this.says && this.says !== LivingSheep.baa && p.mouth ? -0.18 * Math.max(-1, Math.min(1, (p.mouth.smile - 0.5) / 0.8)) : 0;
    p.lids = null;
    if (mood && !this.down && !this.nod) {
      if (!(b > 0 && b < 1)) p.shut = 0;
      p.lids = [mood.lids].flat();
      if (p.lids.length < 2) p.lids.push(p.lids[0]);
    }
    const soft = (k, to, v) => (p[k] = (p[k] || 0) + (to - (p[k] || 0)) * Math.min(1, dt * v));
    soft('shiver', mood?.shiver || 0, 6);
    soft('lean', mood?.cock || 0, 6);
    p.cock = p.lean + 0.014 * p.shiver * Math.sin(p.t * 41);
    // the front legs, when it stands: a pose from the script stays until the next one; without one the mood brings its own
    if (this.m.arms) {
      const to = this.pose || mood?.pose || 'glass',
        A = (p.arms ??= { glass: 1 });
      A[to] ??= 0;
      for (const n in A) {
        A[n] += ((n === to ? 1 : 0) - A[n]) * Math.min(1, dt * 7);
        if (n !== to && A[n] < 0.003) delete A[n];
      }
    }
    p.bow = (p.bow || 0) + ((this.down ? 1 : this.high ? -1.1 : 0) - (p.bow || 0)) * Math.min(1, dt * 6); // looks at the ground before it, or up
    p.graze = (p.graze || 0) + ((this.graze ? 1 + 0.12 * Math.sin(t * 9) * (Math.sin(t * 1.3) > -0.3) : 0) - (p.graze || 0)) * Math.min(1, dt * 7); // it eats
    p.droop = (p.droop || 0) + ((mood ? mood.ears : (this.sad || this.stare ? 0.42 : 0) + guess) - (p.droop || 0)) * Math.min(1, dt * 3);
    p.wide = (p.wide || 0) + ((mood ? mood.wide : this.wide ? 0.16 : this.stare ? 0.1 : 0) - (p.wide || 0)) * Math.min(1, dt * 9);
    if (this.m.round) {
      // a round sheep turns its body to where it goes (heading, 0 = to us) and its head to what it looks at
      const near = (k, to, v) => (p[k] = (p[k] || 0) + (to - (p[k] || 0)) * Math.min(1, dt * v));
      near('turn', this.heading || 0, 4.5);
      const far = this.tall ? 0.46 : 1.15; // right in front of the screen a small turn is enough, and the head stays in its picture
      near('gaze', Math.max(-far, Math.min(far, this.face * 0.95 - p.turn)), 5);
    }
    // the hop: crouch, leap with wiggling legs, land and wobble (same timing and squash as the drawn jump)
    this.up = 0;
    this.tilt = 0;
    p.squash = 0;
    p.air = 0;
    if (this.hopT >= 0) {
      const n = (this.hopT += dt),
        A = 0.24,
        B = A + 0.72,
        C = B + 0.5,
        lean = o.hill ? 0 : (this.face || (o.seed % 2 ? 1 : -1)) * 0.13;
      if (n < A) p.squash = -0.17 * ease(n / A);
      else if (n < B) {
        const r = (n - A) / (B - A);
        this.up = 4 * r * (1 - r) * o.leap * o.size;
        p.air = Math.sin(r * Math.PI) ** 0.6;
        this.tilt = lean * Math.cos(r * Math.PI) * Math.sin((Math.min(1, r * 5) * Math.PI) / 2);
        p.squash = lerp(-0.17, 0.1, Math.min(1, r * 6)) * (1 - r);
      } else if (n < C) {
        const r = (n - B) / 0.5;
        p.squash = -0.2 * Math.cos(r * 9) * (1 - r) ** 2;
        this.tilt = -lean * (1 - Math.min(1, r * 4));
      } else this.hopT = -1;
    }
    if (p.lie > 0) p.squash += 0.014 * p.lie * Math.sin(p.t * 1.25); // the slow breath of sleep
  }
  // moon = direction to the moon on screen (x right, y up), or null for the painting's own top-left light
  draw(renderer, moon) {
    const l = moon ? Math.hypot(moon[0], moon[1]) || 1 : 1,
      x = moon ? moon[0] / l : -0.6,
      y = moon ? moon[1] / l : 0.8,
      c = Math.cos(-this.tilt),
      s = Math.sin(-this.tilt);
    this.m.light((x * c - y * s) * 0.74, (x * s + y * c) * 0.74, 0.67);
    if (this.back) this.m.pose(this.p);
    else this.m.poseFlat(this.p);
    if (this.mask) this.mask.position.y = -this.up;
    const old = renderer.getRenderTarget(),
      a = renderer.getClearAlpha(),
      k = renderer.getClearColor(was);
    renderer.setRenderTarget(this.rt);
    renderer.setClearColor(0, 0);
    renderer.clear();
    renderer.render(this.scene, this.cam);
    renderer.setRenderTarget(old);
    renderer.setClearColor(k, a);
  }
  dispose() {
    this.rt.dispose();
    this.scene.traverse((q) => {
      if (q.isMesh) {
        q.geometry.dispose();
        q.material.dispose();
      }
    });
  }
}
