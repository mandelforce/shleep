// Sheep that walk about and come close (level/story.js): here the 3D model itself is drawn. Each takes the place of a flat
// sheep (LivingSheep.become) while nobody sees it, and is told what to do in the same way.
// RoundSheep: p.turn = where its body faces (0 = to us, + = to the right), p.gaze = how far the head turns beyond that.
// StandingSheep: also p.stand 0..1 (on its hind feet) and p.paw [left, right], how far each hoof is from the glass,
// and p.arms { name of a pose in level/speech.js: its share }, so that one pose can turn into another.
import * as THREE from 'three';
import { Sheep3D } from './sheep3d.js';
import { POSES } from './level/speech.js';

const FLEECE = Sheep3D.fleece,
  NET = Sheep3D.net,
  STOOD = [160, 239, 180], // the coat gets narrow and tall. It is modelled like that, so that the swirls are round then
  RISE = 50, // the coat goes up by this
  HEAD = 200; // and the head by this: up to the top of the coat, as with anybody who stands up
export const STAND = 145 + HEAD; // the middle of the face over the ground, when it stands
// flat below, a little wider there
const HOOF = new THREE.SphereGeometry(1, 32, 24);
{
  const P = HOOF.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const y = P.getY(i),
      k = 1 + 0.12 * y;
    P.setXYZ(i, P.getX(i) * k, Math.min(0.55, y), P.getZ(i) * k);
  }
  HOOF.computeVertexNormals();
}
const BALL = new THREE.SphereGeometry(1, 14, 10),
  TUFT = BALL.attributes.position,
  RINGS = 32,
  SIDES = 18,
  mix = (a, b, k) => a + (b - a) * k,
  bend = (a, b, c, t) => mix(mix(a, b, t), mix(b, c, t), t);

// the coat's shape is worked out once for all sheep of a kind
const kinds = {};
function dress(kind, fleece, net) {
  Object.assign(Sheep3D, { fleece, net, swirl: kind === 'tall' ? 80 : 34, shape: kinds[kind]?.shape, curls: kinds[kind]?.curls });
}
function keep(kind) {
  kinds[kind] = { shape: Sheep3D.shape, curls: Sheep3D.curls };
  Object.assign(Sheep3D, { fleece: FLEECE, net: NET, swirl: 34, shape: null, curls: null });
}

export class RoundSheep extends Sheep3D {
  constructor(look, tall = false) {
    const kind = tall ? 'tall' : 'small';
    dress(kind, tall ? STOOD : FLEECE, tall ? NET : [96, 64]);
    super(look);
    keep(kind);
    this.round = true;
    for (const e of this.eyes) e.g.children[1].material.uniforms.uBack.value = 0; // that is for the flat pictures; here it would make the rings thick
    this.#order();
  }
  // the swirls lie on the coat: they come after everything solid
  #order() {
    this.root.traverse((q) => {
      if (q.isMesh) {
        q.renderOrder = q.material.depthWrite ? 0 : 1;
        q.frustumCulled = false;
      }
    });
  }
  poseFlat(p) {
    const turn = p.turn || 0,
      gaze = p.gaze || 0,
      eat = p.graze || 0, // the nose in the grass
      bow = (p.bow || 0) + eat,
      v = this.v,
      k = Math.min(1, Math.abs(Math.sin(turn)) + Math.abs(Math.sin(gaze))), // seen quite from the front, the head stands free of the wool
      snap = (k) => (k > 0.85 ? 1 : k > 0.3 ? 0.62 : 0),
      shut = snap(p.shut);
    this.pose({ ...p, yaw: turn, tip: 0, roll: 0, headYaw: gaze, headTip: -0.3 * bow - 0.07 * (p.nod || 0), ears: 0, look: [gaze * 0.25, -0.45 * bow], shut });
    this.headG.rotation.z += p.cock || 0;
    this.headG.position.z += 30 * (1 - k);
    // lying down: the fleece sinks to the ground, and the legs fold under it
    const low = 30 * (p.lie || 0);
    this.body.position.y -= low;
    for (const l of this.legs) l.hip.position.y += low;
    this.headG.position.y -= 14 * bow + 50 * eat + 3 * (p.nod || 0);
    for (const n of this.neckU) n.w = 40 * k;
    this.woolMat.uniforms.uHead.value.set(Math.sin(gaze) * 229, this.headG.position.y, Math.cos(gaze) * 229);
    for (const e of this.ears) e.g.rotation.z = -e.s * (v.ear + (p.droop || 0) - 0.1 * (p.nod || 0));
    this.eyes.forEach((e, i) => {
      const big = v.eyes[i] * (1 + (p.wide || 0));
      if (p.lids) e.m.uniforms.uShut.value = Math.max(shut, snap(p.lids[i]));
      e.g.scale.setScalar(big);
      e.g.position.x = e.s * 22.15 * big; // side by side, not into each other: a thin dark line stays between them
    });
  }
}

export class StandingSheep extends RoundSheep {
  constructor(look) {
    super(look, true);
    this.arms = [-1, 1].map((g) => this.#arm(g));
  }
  // a front leg in one piece: it begins deep inside the coat, comes out through the wool, bends at the knee and ends in the hoof
  #arm(g) {
    const [leg, hoof] = this.legs[0].hip.children.map((q) => q.children[0]),
      paint = (m) => {
        const c = m.clone();
        c.uniforms.uL = this.L; // clone() copies the light, too
        c.uniforms.uBack.value = 0;
        this.mats.push(c);
        return c;
      },
      geo = new THREE.BufferGeometry(),
      n = (RINGS + 1) * SIDES,
      idx = [];
    for (const k of ['position', 'normal'])
      geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    for (let i = 0; i < RINGS; i++)
      for (let j = 0; j < SIDES; j++) {
        const a = i * SIDES + j,
          b = i * SIDES + ((j + 1) % SIDES);
        idx.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
      }
    geo.setIndex(idx);
    const foot = new THREE.Mesh(HOOF, paint(hoof.material));
    const tube = new THREE.Mesh(geo, paint(leg.material));
    tube.frustumCulled = false;
    this.body.add(tube, foot);
    foot.frustumCulled = false;
    // wool round the place where the leg comes out: tufts half sunk in the coat, painted as a part of it, so that only
    // their edge shows, lying over the leg
    const fluff = new THREE.BufferGeometry(),
      tufts = new THREE.Mesh(fluff, this.woolMat);
    for (const [k, size] of [
      ['position', 3],
      ['normal', 3],
      ['uv', 2],
    ])
      fluff.setAttribute(k, new THREE.BufferAttribute(new Float32Array(SIDES * TUFT.count * size), size));
    fluff.setIndex(Array.from({ length: SIDES }, (_, i) => Array.from(BALL.index.array, (v) => v + i * TUFT.count)).flat());
    tufts.frustumCulled = false;
    this.lift.add(tufts);
    return { g, geo, foot, tube, tufts, at: [0, 1, 2].map(() => new THREE.Vector3()) };
  }
  // where elbow and hoof are: the poses it is in, each by its share. The hooves go along with the words a little
  #hold(p, i, off) {
    const arms = p.arms || { glass: 1 },
      sum = Object.values(arms).reduce((a, b) => a + b, 0),
      e = [0, 0, 0],
      w = [0, 0, 0];
    for (const name in arms) {
      const { elbow, hoof, sway } = POSES[name][i],
        k = arms[name] / sum,
        glass = POSES[name][i] === POSES.glass[0];
      for (let n = 0; n < 3; n++) {
        e[n] += k * (elbow[n] + (glass ? [0, 4, 0][n] * off : 0));
        w[n] += k * (hoof[n] + (glass ? [8, -24, -60][n] * off : 0));
      }
      if (sway) w[0] += k * sway[0] * Math.sin(p.t * sway[1]);
      if (!glass) {
        w[1] += k * (5 * (p.nod || 0) + 2 * Math.sin(p.t * 1.5));
        w[0] += k * 3 * (p.shiver || 0) * Math.sin(p.t * 43 + i);
      }
    }
    return [e, w];
  }
  #reach({ g, geo, foot, tufts, at: [A, E, W] }, up, off, coat, p0, i0) {
    const [e, w] = this.#hold(p0, i0, off);
    A.set(g * mix(46, 84, up), mix(110, HEAD - 14, up), mix(92, 60, up));
    E.set(g * mix(46, e[0], up), mix(60, e[1], up), mix(92, e[2], up));
    W.set(g * mix(46, w[0], up), mix(12, w[1], up), mix(92, w[2], up));
    const P = geo.attributes.position,
      N = geo.attributes.normal,
      p = new THREE.Vector3(),
      d = new THREE.Vector3(),
      u = new THREE.Vector3(),
      v = new THREE.Vector3(),
      q = new THREE.Vector3(),
      n = new THREE.Vector3(),
      side = new THREE.Vector3(0, 0, 1).cross(d.subVectors(W, A)).normalize();
    if (side.lengthSq() < 0.5) side.set(1, 0, 0);
    let out = 0; // one bit for each tuft that has its place
    for (let i = 0; i <= RINGS; i++) {
      const t = i / RINGS,
        r = mix(12.5, mix(21, 16, t), up);
      for (const k of ['x', 'y', 'z']) {
        p[k] = bend(A[k], E[k], W[k], t);
        d[k] = mix(E[k] - A[k], W[k] - E[k], t);
      }
      d.normalize();
      u.copy(side).addScaledVector(d, -side.dot(d)).normalize(); // carried along the leg, so that it does not twist
      side.copy(u);
      v.crossVectors(d, u);
      for (let j = 0; j < SIDES; j++) {
        const a = (j / SIDES) * Math.PI * 2,
          c = Math.cos(a),
          s = Math.sin(a),
          o = i * SIDES + j;
        N.setXYZ(o, u.x * c + v.x * s, u.y * c + v.y * s, u.z * c + v.z * s);
        P.setXYZ(o, p.x + N.getX(o) * r, p.y + N.getY(o) * r, p.z + N.getZ(o) * r);
        // a tuft sits where this line along the leg breaks through the coat
        if (j % 2 || out & (1 << j)) continue;
        q.fromBufferAttribute(P, o);
        if (Math.hypot(q.x / coat[0], (q.y - coat[3]) / coat[1], q.z / coat[2]) < 0.985) continue;
        out |= 1 << j;
        const big = (9.3 + 0.9 * Math.sin(j * 2.4)) * up;
        q.addScaledVector(d, 4.5 * up); // a little way up the leg
        for (let m = 0; m < TUFT.count; m++) {
          // in the coat's own space, and with the coat's own normal
          n.fromBufferAttribute(TUFT, m).multiplyScalar(big).add(q);
          n.set(n.x / coat[0], (n.y - coat[3]) / coat[1], n.z / coat[2]);
          tufts.geometry.attributes.position.setXYZ(j * TUFT.count + m, n.x * STOOD[0], n.y * STOOD[1], n.z * STOOD[2]);
          n.set(n.x / STOOD[0], n.y / STOOD[1], n.z / STOOD[2]).normalize();
          tufts.geometry.attributes.normal.setXYZ(j * TUFT.count + m, n.x, n.y, n.z);
        }
      }
    }
    P.needsUpdate = N.needsUpdate = true;
    for (const k of ['position', 'normal']) tufts.geometry.attributes[k].needsUpdate = true;
    // the hoof sits on the end like a cap, and is a little larger when it touches the glass
    foot.position.copy(W).addScaledVector(d, -4 * up);
    foot.quaternion.setFromUnitVectors(v.set(0, 1, 0), d);
    const r = mix(15.5, 20.5 - 1.5 * off, up);
    foot.scale.set(r, r * 1.3, r);
  }
  poseFlat(p) {
    super.poseFlat(p);
    const up = p.stand || 0,
      v = this.v,
      [x, y, z] = [0, 1, 2].map((i) => mix(FLEECE[i] / STOOD[i], 1, up) * (i === 1 ? v.tall : v.wide));
    this.lift.scale.set(x, y, z);
    this.lift.position.y = 196 + RISE * up;
    this.neck.scale.set(v.wide / x, v.tall / y, v.wide / z); // the head keeps its shape
    this.headG.position.y += ((HEAD - RISE) * up) / v.tall;
    this.woolMat.uniforms.uHead.value.y = (this.headG.position.y * v.tall) / y;
    // on all fours it has ordinary front legs
    for (const { hip, front } of this.legs) hip.visible = !front || !up;
    for (const a of this.arms) for (const q of [a.tube, a.foot, a.tufts]) q.visible = up > 0;
    const coat = [STOOD[0] * x, STOOD[1] * y, STOOD[2] * z, this.lift.position.y];
    if (up) this.arms.forEach((a, i) => this.#reach(a, up, p.paw ? p.paw[i] : 0, coat, p, i));
  }
}
