// Hats and scarves from the Naptime shop, for the sheep. What the player takes there goes into the bag; whoever gets it wears it from then on,
// also on the next evening (keep.js). A gift is named "hat:ember", "hat:plum:stars" or "scarf:moss": what it is, its cloth, its pattern.
// A part of Level (level.js), which takes over these methods; `this` is the level.
import * as THREE from 'three';
import { HATBOX, CLOTHS, PATTERNS, sleepyHat, scarf, SCARFBOX } from './hats.js';
import { keep, save } from './keep.js';
import { baa, chime, cloth, land, pop } from './sound.js';
import { clamp, smooth } from './util.js';

export const kindOf = (id) => id.split(':')[0];
const known = (id) => {
  const [k, c, p] = String(id).split(':');
  return (k === 'hat' || k === 'scarf') && c in CLOTHS && (!p || (k === 'hat' && PATTERNS.includes(p)));
};
// what was stored may come from an older or a broken version
keep.bag = keep.bag.filter(known);
for (const who in keep.worn) {
  const w = keep.worn[who];
  for (const k in w) if (!known(w[k]) || kindOf(w[k]) !== k) delete w[k];
}
keep.lost = (Array.isArray(keep.lost) ? keep.lost : [])
  .filter((h) => h && known(h.id) && Number.isFinite(h.x) && Number.isFinite(h.y))
  .slice(0, 24);
// where a hat that flies away may come down: open grass, no water, no trees, no fence in front of it
const GRASS = [
  [-3480, -2430],
  [-1500, -1190],
  [-330, 3850],
  [5480, 7100],
  [7830, 8400],
];
export const giftCanvas = (id, k = 5, worn = false) => {
  const [kind, name, pattern] = id.split(':'),
    B = kind === 'hat' ? HATBOX : SCARFBOX,
    c = document.createElement('canvas'),
    q = c.getContext('2d');
  c.width = B.w * k;
  c.height = B.h * k;
  q.setTransform(k, 0, 0, k, -B.x * k, -B.y * k);
  if (kind === 'hat') sleepyHat(q, name, { pattern, worn });
  else scarf(q, name);
  return c;
};
// one picture for each, however many wear it
const T = {};
export const giftTex = (id, worn = false) => {
  const n = worn ? id + '!' : id;
  if (!T[n]) {
    const t = (T[n] = new THREE.CanvasTexture(giftCanvas(id, 5, worn)));
    t.premultiplyAlpha = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.anisotropy = 4;
  }
  return T[n];
};
// puts it on a sheep's head or round its neck (q = LivingSheep); the plane goes with the head
export function putOn(q, id) {
  const hat = kindOf(id) === 'hat',
    B = hat ? HATBOX : SCARFBOX,
    k = 2.5,
    m = new THREE.Mesh(
      new THREE.PlaneGeometry(B.w * k, B.h * k),
      new THREE.MeshBasicMaterial({
        map: giftTex(id, true),
        transparent: true,
        premultipliedAlpha: true,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      }),
    );
  m.position.set(B.mx * k, hat ? 78.5 - B.my * k : -32 - B.my * k, 120);
  m.renderOrder = hat ? 6 : 5;
  m.userData.id = id;
  q.m.headG.add(m);
  return m;
}
// the next hat out of the shop's box: no two of them alike for a long while
export const nextHat = () => {
  const C = Object.keys(CLOTHS).filter((c) => c !== 'red'),
    i = keep.made++;
  return `hat:${C[(i * 5 + 1) % C.length]}:${PATTERNS[(i + Math.floor(i / C.length)) % PATTERNS.length]}`;
};

export class Gifts {
  // everybody the player can give something to, and the name it is remembered by
  *everybody() {
    for (const [i, l] of this.living.entries()) yield ['h' + i, l];
    for (const [i, l] of this.jumpers.entries()) yield ['j' + i, l];
    yield ['c', this.climb.l];
  }
  dressAll() {
    for (const [who, l] of this.everybody()) {
      l.who = who;
      for (const k in keep.worn[who]) this.dressUp(l, keep.worn[who][k]);
    }
  }
  dressUp(l, id) {
    const k = kindOf(id),
      { q, m } = l;
    l.wears ??= {};
    this.undress(l, k);
    l.wears[k] = putOn(q, id);
    l.safe = performance.now() + 12000; // nobody loses a hat right away
    if (q.grow()) {
      m.geometry.dispose();
      m.geometry = new THREE.PlaneGeometry(q.w, q.h, 1, 8);
      m.material.uniforms.uBox.value.set(m.position.x, m.position.y, q.w, q.h);
    }
  }
  undress(l, k) {
    const m = l.wears && l.wears[k];
    if (!m) return;
    m.parent.remove(m);
    m.geometry.dispose();
    m.material.dispose();
    delete l.wears[k];
  }
  // which sheep is under the finger
  sheepAt(x, y) {
    for (const [, l] of this.everybody()) {
      const m = l.m,
        q = l.q,
        k = Math.abs(m.scale.y) * q.o.size;
      if (!m.visible) continue;
      // the middle of its body: from the picture's middle down to the feet and up again
      const cx = m.position.x,
        cy = -m.position.y + (q.h / 2 - q.foot) * Math.abs(m.scale.y) - k * 0.47;
      if (Math.hypot((x - cx) / 0.6, (y - cy) / 0.56) < k) return l;
    }
    return null;
  }
  // from the bag to the sheep; what it wore before goes into the bag
  give(l, id) {
    const i = keep.bag.indexOf(id);
    if (i < 0) return;
    const k = kindOf(id),
      w = (keep.worn[l.who] ??= {});
    keep.bag.splice(i, 1);
    if (w[k]) keep.bag.push(w[k]);
    w[k] = id;
    save();
    this.dressUp(l, id);
    this.landing = { m: l.wears[k], y: l.wears[k].position.y, t: 0 };
    l.q.nap = -1;
    cloth();
    setTimeout(() => {
      chime(0, 3);
      l.q.hop();
      baa([l.m.position.x, -l.m.position.y], l.s.seed, l.s.size);
    }, 380);
    this.onBag && this.onBag();
  }
  takeBack(l) {
    const w = keep.worn[l.who] || {},
      k = w.hat ? 'hat' : 'scarf';
    if (!w[k]) return;
    keep.bag.push(w[k]);
    delete w[k];
    if (!Object.keys(w).length) delete keep.worn[l.who];
    save();
    this.undress(l, k);
    pop();
    this.onBag && this.onBag();
  }
  // ---- a hat that did not sit well. It sails through the sky and comes down somewhere on the grass, maybe far outside the picture. There it
  // lies, also tomorrow, until somebody finds it (a tap) and has it in the bag again
  mayLose(l, chance) {
    const w = keep.worn[l.who];
    // only what the player gave away; and not in the story, where the bag is not there to put it in
    if (this.story.round || !w?.hat || !l.wears?.hat || l.s.up || performance.now() < l.safe || Math.random() > chance) return false;
    const id = w.hat,
      mesh = l.wears.hat,
      at = new THREE.Vector3(),
      size = new THREE.Vector3();
    l.q.scene.updateMatrixWorld(true);
    mesh.getWorldPosition(at);
    mesh.getWorldScale(size);
    // where the hat is in the world: its place in the sheep's picture, turned as the picture is
    const p = l.m.position,
      sc = Math.abs(l.m.scale.y),
      dx = at.x * sc,
      dy = (at.y - l.q.h / 2 + l.q.foot) * sc,
      a = l.m.rotation.z,
      from = [p.x + dx * Math.cos(a) - dy * Math.sin(a), -(p.y + dx * Math.sin(a) + dy * Math.cos(a))],
      far = (Math.random() < 0.4 ? -1 : 1) * (220 + 1300 * Math.random() ** 1.6),
      // the nearest grass; from where there is none, somewhere on it and not just at its edge
      near = (x) => {
        const [l, r] = [...GRASS].sort((u, v) => Math.abs(clamp(x, ...u) - x) - Math.abs(clamp(x, ...v) - x))[0],
          into = Math.random() * Math.min(700, r - l);
        return x < l ? l + into : x > r ? r - into : x;
      },
      hat = { id, x: Math.round(near(from[0] + far)), y: Math.round(752 + 92 * Math.random()) };
    delete w.hat;
    if (!Object.keys(w).length) delete keep.worn[l.who];
    keep.lost.push(hat);
    save();
    this.undress(l, 'hat');
    if (this.landing?.m === mesh) this.landing = null;
    this.onTouch && this.onTouch(null);
    const h = this.layHat(hat);
    h.k0 = (mesh.geometry.parameters.width / HATBOX.w) * size.x * sc;
    h.owner = l;
    h.fly = { l, from, turn: a, t: 0, time: 1.7 + Math.abs(hat.x - from[0]) / 520, high: 210 + 120 * Math.random() };
    cloth();
    return true;
  }
  // a hat on the grass
  layHat(hat) {
    const s = this.spr(giftTex(hat.id, true), hat.x, hat.y - 17, HATBOX.w, HATBOX.h, 50 + hat.y / 100, { fine: 0 }),
      sh = this.shadow(hat.x, hat.y, 30, 7, 0.6),
      h = { hat, s, m: s.m, sh };
    sh.jump = true; // its shadow is cast by moveGifts
    s.m.rotation.z = -1.18;
    (this.lost ??= []).push(h);
    return h;
  }
  pickUp(h) {
    this.lost = this.lost.filter((q) => q !== h);
    keep.lost = keep.lost.filter((q) => q !== h.hat);
    this.sprites = this.sprites.filter((q) => q !== h.s);
    this.shadows = this.shadows.filter((q) => q !== h.sh);
    for (const m of [h.m, h.sh.m]) {
      this.scene.remove(m);
      m.geometry.dispose();
      m.material.dispose();
    }
  }
  // Finders keepers: one that comes along to jump runs right over it, or, while nobody looks, the nearest sheep of the meadow helps itself.
  // The player can have the hat back from it like any other
  finder(h, dt, inView) {
    if (this.story.round || this.sleep.asleep) return null;
    h.lain = (h.lain || 0) + dt;
    h.luck ??= Math.random();
    const free = (l) => l !== h.owner && !l.act && !l.gone && !l.wears?.hat,
      X = h.hat.x;
    if (h.luck < 0.6 && h.lain > 3)
      for (const j of this.jumpers)
        if (j.m.visible && free(j) && !j.trick && (j.k < -0.04 || j.k > 1.04) && Math.abs(j.m.position.x - X) < 24) return j;
    if (h.lain < 45 + 120 * h.luck || inView(X, 200)) return null;
    return this.living
      .filter((l) => free(l) && !l.s.up && l !== this.guide && Math.abs(l.s.x - X) < 1100 && !inView(l.s.x, 200))
      .sort((a, b) => Math.abs(a.s.x - X) - Math.abs(b.s.x - X))[0];
  }
  finds(h, l) {
    this.pickUp(h);
    (keep.worn[l.who] ??= {}).hat = h.hat.id;
    save();
    this.dressUp(l, h.hat.id);
    if (!l.m.visible) return;
    // up in the air with it, and on
    if (!this.landing) this.landing = { m: l.wears.hat, y: l.wears.hat.position.y, t: 0 };
    l.shake = 0;
    pop();
    setTimeout(() => baa([l.m.position.x, -l.m.position.y], l.s.seed, l.s.size), 420);
  }
  findHat(x, y) {
    const h = this.lost?.find((h) => !h.fly && Math.hypot(x - h.hat.x, y - h.hat.y + 17) < 46);
    if (!h || keep.bag.length >= 24) return false;
    this.pickUp(h);
    keep.bag.push(h.hat.id);
    save();
    pop();
    chime(0, 3);
    this.onBag && this.onBag();
    this.onFound && this.onFound(h.hat.id);
    return true;
  }
  moveLost(dt, inView, cast) {
    if (!this.lost) {
      this.lost = [];
      for (const h of keep.lost) this.layHat(h);
    }
    this.flying = false; // level.html: every frame counts then
    for (const h of this.lost) {
      const { m, sh, hat } = h,
        f = h.fly,
        who = f ? null : this.finder(h, dt, inView);
      if (who) {
        this.finds(h, who);
        continue;
      }
      let x = hat.x,
        y = hat.y - 17,
        near = 1;
      if (f) {
        this.flying = true;
        f.t = Math.min(1, f.t + dt / f.time);
        const u = f.t,
          k = u * (1.5 - 0.5 * u),
          sway = Math.sin(u * f.time * 5) * (1 - u) * Math.min(1, u * 6);
        x = f.from[0] + (x - f.from[0]) * k + 26 * sway;
        // up in a gust first, then down like a leaf
        y = f.from[1] + (y - f.from[1]) * u * u - f.high * Math.sin(Math.PI * Math.pow(u, 0.72)) - 10 * Math.abs(sway);
        const spin = Math.sign(f.from[0] - hat.x) || 1,
          e = u * u * (3 - 2 * u);
        m.rotation.z = f.turn * (1 - e) + spin * Math.PI * 2 * e + 0.35 * sway - 1.18 * smooth(0.8, 1, u);
        m.scale.setScalar(h.k0 + (1.1 - h.k0) * u);
        m.renderOrder = u < 0.9 ? 58.72 : 50 + hat.y / 100;
        near = u * u;
        // its owner looks after it
        const q = f.l.q;
        q.wide = u < 0.5;
        f.l.after = u < 1 ? Math.sign(x - f.l.m.position.x) || 1 : null;
        if (this.living.includes(f.l)) q.look = f.l.after;
        if (u >= 1) {
          h.fly = null;
          q.wide = false;
          land([hat.x, hat.y]);
        }
      } else m.scale.setScalar(1.1);
      m.position.set(x, -y, 0);
      m.visible = !this.story.round && inView(x, 60);
      sh.m.visible = m.visible;
      if (sh.m.visible) cast(sh, x, near);
    }
  }
  // a gift comes down on its sheep from above
  moveGifts(dt) {
    const g = this.landing;
    if (!g) return;
    g.t += dt / 0.4;
    const u = smooth(0, 1, g.t);
    g.m.position.y = g.y + 150 * (1 - u);
    g.m.rotation.z = 0.5 * (1 - u);
    if (g.t >= 1) this.landing = null;
  }
}
