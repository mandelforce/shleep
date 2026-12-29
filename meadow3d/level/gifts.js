// Hats and scarves from the Naptime shop, for the sheep. What the player takes there goes into the bag; whoever gets it wears it from then on,
// also on the next evening (keep.js). A gift is named "hat:ember", "hat:plum:stars" or "scarf:moss": what it is, its cloth, its pattern.
// A part of Level (level.js), which takes over these methods; `this` is the level.
import * as THREE from 'three';
import { HATBOX, CLOTHS, PATTERNS, sleepyHat, scarf, SCARFBOX } from './hats.js';
import { keep, save } from './keep.js';
import { baa, chime, cloth, pop } from './sound.js';
import { smooth } from './util.js';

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
  const C = Object.keys(CLOTHS),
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
      l.q.bleat();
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
