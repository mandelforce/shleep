// The lighthouse keeper. Whoever comes by expects a person: all you see at first is a vague shadow that moves behind the
// glass. Tap the tower or a lit window: the door opens, and a sheep with a keeper's cap and a lantern looks out.
import * as THREE from 'three';
import { LivingSheep } from '../sheeplife.js';
import { LIGHT } from './wilds.js';
import { DOOR } from './props.js';
import { MILL, PAR, midLine } from './plan.js';
import { clamp, smooth } from './util.js';

const vert = /* glsl */ `varying vec2 vUv; varying vec2 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }`;
// somebody's outline, far too blurred by the old glass to tell whose (no ears: that would give it away); cut to the window (uBox: width, height, roundness of its top)
const shadeFrag = /* glsl */ `uniform vec3 uBox; uniform vec2 uAt; uniform float uR, uA; varying vec2 vUv;
float e(vec2 p, vec2 c, vec2 r){ return (length((p - c) / r) - 1.) * min(r.x, r.y); }
void main(){ vec2 p = (vUv - .5) * uBox.xy; float hw = uBox.x * .5, top = uBox.y * .5 - uBox.z, in1 = p.y < top ? step(abs(p.x), hw) : step(length(vec2(p.x, p.y - top)), hw); vec2 q = p - uAt;
  float d = min(e(q, vec2(0., -uR * .75), vec2(uR * .92, uR * 1.05)), e(q, vec2(0., uR * .5), vec2(uR * .5, uR * .56)));
  float a = smoothstep(uR * .42, -uR * .34, d) * uA * in1; gl_FragColor = vec4(vec3(.20, .11, .12) * a, a); }`;
const roomFrag = /* glsl */ `uniform vec2 uBox; uniform float uA; varying vec2 vUv; void main(){ vec2 p = (vUv - .5) * uBox; float hw = uBox.x * .5, top = uBox.y * .5 - hw, a = (p.y < top ? 1. : smoothstep(hw, hw - .3, length(vec2(p.x, p.y - top)))) * uA; vec3 c = mix(vec3(1., .86, .5), vec3(.70, .36, .16), clamp(length((vUv - vec2(.5, .42)) * vec2(1.1, 1.3)) * 1.5, 0., 1.)); gl_FragColor = vec4(c * a, a); }`;
const leafFrag = /* glsl */ `uniform vec2 uBox; varying vec2 vUv; void main(){ vec2 p = (vUv - .5) * uBox; float hw = uBox.x * .5, top = uBox.y * .5 - hw, a = p.y < top ? 1. : smoothstep(hw, hw - .3, length(vec2(p.x, p.y - top))); vec3 c = mix(vec3(.30, .37, .56), vec3(.15, .19, .36), vUv.x) ; c = mix(c, vec3(.09, .11, .24), smoothstep(.06, .02, abs(abs(vUv.x - .5) - .17))); c = mix(c, vec3(1., .84, .4), smoothstep(.09, .05, length((vUv - vec2(.8, .45)) * vec2(1., uBox.y / uBox.x)))); gl_FragColor = vec4(c * a, a); }`;
const sheepFrag = /* glsl */ `uniform sampler2D map; uniform vec4 uDoor; uniform float uOut; varying vec2 vUv; varying vec2 vW; void main(){ vec4 c = texture2D(map, vUv); vec2 p = vW - uDoor.xy; float hw = uDoor.z * .5, top = uDoor.w - hw, i = p.y < top ? step(abs(p.x), hw) * step(0., p.y) : step(length(vec2(p.x, p.y - top)), hw); gl_FragColor = c * mix(i, 1., uOut); }`;
const glowFrag = /* glsl */ `uniform float uA; varying vec2 vUv; void main(){ float d = length(vUv - .5) * 2.; float a = pow(max(0., 1. - d), 2.) * uA; gl_FragColor = vec4(vec3(1., .72, .28) * a, a); }`;
const pic = (w, h, f) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  return t;
};
export const capPic = () =>
  pic(256, 150, (q) => {
    const g = q.createLinearGradient(30, 0, 226, 0);
    g.addColorStop(0, '#4b6fb8');
    g.addColorStop(0.5, '#2f4d92');
    g.addColorStop(1, '#1f3269');
    q.fillStyle = g;
    q.strokeStyle = '#141f45';
    q.lineWidth = 6;
    q.beginPath();
    q.moveTo(44, 92);
    q.bezierCurveTo(0, 60, 30, 8, 128, 8);
    q.bezierCurveTo(226, 8, 256, 60, 212, 92);
    q.closePath();
    q.fill();
    q.stroke();
    q.fillStyle = '#e9d9a6';
    q.beginPath();
    q.moveTo(42, 84);
    q.quadraticCurveTo(128, 106, 214, 84);
    q.lineTo(210, 106);
    q.quadraticCurveTo(128, 128, 46, 106);
    q.closePath();
    q.fill();
    q.stroke();
    q.fillStyle = '#18244d';
    q.beginPath();
    q.moveTo(56, 110);
    q.quadraticCurveTo(128, 126, 200, 110);
    q.quadraticCurveTo(190, 146, 128, 146);
    q.quadraticCurveTo(66, 146, 56, 110);
    q.fill();
    q.fillStyle = '#ffd766';
    q.beginPath();
    q.arc(128, 62, 13, 0, 7);
    q.fill();
  });
export const lampPic = () =>
  pic(140, 230, (q) => {
    q.lineWidth = 7;
    q.strokeStyle = '#1b2650';
    q.beginPath();
    q.moveTo(70, 0);
    q.lineTo(70, 26);
    q.stroke();
    q.beginPath();
    q.arc(70, 52, 27, Math.PI, 0);
    q.stroke();
    q.fillStyle = '#2a3a70';
    q.beginPath();
    q.moveTo(24, 92);
    q.quadraticCurveTo(70, 34, 116, 92);
    q.fill();
    const g = q.createRadialGradient(70, 140, 4, 70, 140, 58);
    g.addColorStop(0, '#fffde8');
    g.addColorStop(0.5, '#ffdf7a');
    g.addColorStop(1, '#f2a03c');
    q.fillStyle = g;
    q.fillRect(32, 92, 76, 96);
    q.strokeStyle = '#2a3a70';
    q.lineWidth = 6;
    for (const x of [32, 70, 108]) {
      q.beginPath();
      q.moveTo(x, 90);
      q.lineTo(x, 190);
      q.stroke();
    }
    q.fillStyle = '#1b2650';
    q.beginPath();
    q.roundRect(20, 186, 100, 24, 8);
    q.fill();
  });
const STAY = 11.5;
// a miller's floppy white cap
export const floppyPic = () =>
  pic(256, 170, (q) => {
    const g = q.createLinearGradient(40, 0, 220, 60);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.6, '#e8edf8');
    g.addColorStop(1, '#aebede');
    q.fillStyle = g;
    q.strokeStyle = '#5d6c98';
    q.lineWidth = 6;
    q.beginPath();
    q.moveTo(52, 118);
    q.bezierCurveTo(-6, 96, 14, 26, 74, 30);
    q.bezierCurveTo(96, -4, 160, 0, 176, 26);
    q.bezierCurveTo(244, 18, 268, 92, 206, 118);
    q.closePath();
    q.fill();
    q.stroke();
    q.lineWidth = 4;
    q.strokeStyle = 'rgba(110,126,170,.6)';
    for (const [a, b, d, e] of [
      [92, 112, 84, 56],
      [134, 114, 134, 46],
      [172, 112, 182, 58],
    ]) {
      q.beginPath();
      q.moveTo(a, b);
      q.quadraticCurveTo((a + d) / 2 + 6, (b + e) / 2, d, e);
      q.stroke();
    }
    q.fillStyle = '#f7f9ff';
    q.strokeStyle = '#5d6c98';
    q.lineWidth = 6;
    q.beginPath();
    q.moveTo(46, 112);
    q.quadraticCurveTo(128, 134, 210, 112);
    q.lineTo(206, 144);
    q.quadraticCurveTo(128, 166, 50, 144);
    q.closePath();
    q.fill();
    q.stroke();
  });
// who works in the windmill (it stands on the middle hills, which scroll slower: see shift)
export const MILLER = () => {
  const { h } = MILL,
    x = MILL.x * PAR.mid,
    y = midLine(x) + 7,
    w = h * 0.2,
    H = h * 0.74;
  return {
    D: { x: x - w * 0.12, y, w: w * 0.46, h: w * 0.8 },
    panes: [
      [x - w * 0.05, y - H * 0.8, w * 0.24, w * 0.36, 1],
      [x + w * 0.3, y - H * 0.55, w * 0.22, w * 0.32, 1],
    ],
    drop: 20,
    size: 17,
    seed: 52,
    cap: floppyPic,
    capAt: [92, 61, 74],
    hit: (a, b) =>
      (Math.abs(a - x) < w * 1.4 && b > y - h * 1.02 && b < y + 14) ||
      Math.hypot(a - x, b - (y - h * 0.8)) < h * 0.6 ||
      (a > x && a < x + h * 0.56 && b > y - h * 0.3 && b < y + 10),
  };
};
// guest = seconds since the player followed the sheep in (the door stays open, the sheep goes ahead)
export class Keeper {
  constructor(scene, S, px, at, o = {}) {
    const { x, y, h } = LIGHT,
      w = h * 0.135,
      H = h * 0.735,
      mat = (frag, u, o = {}) =>
        new THREE.ShaderMaterial({
          vertexShader: vert,
          fragmentShader: frag,
          uniforms: u,
          transparent: true,
          depthTest: false,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: o.add ? THREE.AdditiveBlending : THREE.CustomBlending,
          blendSrc: THREE.OneFactor,
          blendDst: THREE.OneMinusSrcAlphaFactor,
          premultipliedAlpha: true,
        }),
      group = (this.group = new THREE.Group()),
      add = (W, Hh, frag, u, order, o) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(W, Hh), mat(frag, u, o));
        m.renderOrder = order - drop;
        group.add(m);
        return m;
      };
    scene.add(group);
    this.o = o;
    const drop = o.drop || 0;
    this.S = S;
    this.k = at ?? -1;
    this.all = [];
    const reg = (m) => {
      this.all.push(m);
      return m;
    };
    // the panes the shadow passes: [middle, bottom, width, height, round top], in the order of its round
    const X = x - w * 1.25 - h * 0.42,
      Y = y + h * 0.035,
      W = h * 0.42,
      ly = y - H - h * 0.012;
    this.panes = (
      o.panes || [
        [x, ly, w * 1.12, h * 0.145, 0],
        ...[
          [0.2, 0.9],
          [-0.16, 0.5],
          [-0.1, 0.27],
        ].map(([u, t]) => [x + u * w, y - H * t, w * 0.24, w * 0.42, 1]),
        ...[0.84, 0.2].map((u) => [X + W * u, Y - h * 0.04, h * 0.036, h * 0.05, 1]),
      ]
    ).map(([a, b, ww, hh, r]) => {
      const m = reg(
        add(
          ww,
          hh,
          shadeFrag,
          {
            uBox: { value: new THREE.Vector3(ww, hh, r ? ww / 2 : 0) },
            uAt: { value: new THREE.Vector2() },
            uR: { value: r ? hh * 0.46 : 8 },
            uA: { value: 0 },
          },
          r ? 40.6 : 41.2,
        ),
      );
      m.position.set(a, -(b - hh / 2), 0);
      m.userData = { ww, hh };
      return m;
    });
    const D = (this.D = o.D || { x: x + DOOR.u * w, y: y + DOOR.v * h, w: DOOR.w * w, h: DOOR.h * w });
    this.room = reg(add(D.w, D.h, roomFrag, { uBox: { value: new THREE.Vector2(D.w, D.h) }, uA: { value: 0 } }, 40.65));
    this.room.position.set(D.x, -(D.y - D.h / 2), 0);
    this.leaf = reg(add(D.w, D.h, leafFrag, { uBox: { value: new THREE.Vector2(D.w, D.h) } }, 40.7));
    this.leaf.geometry.translate(D.w / 2, 0, 0);
    this.leaf.position.set(D.x - D.w / 2, -(D.y - D.h / 2), 0);
    this.size = o.size || 25;
    const q = (this.q = new LivingSheep({
      size: this.size,
      px,
      seed: o.seed || 31,
      face: 0,
      leap: 0.34,
      calm: true,
      nap: false,
      look: { head: 1.02, eyes: [1.08, 1.08], ear: 0.55 },
    }));
    const hang = (t, W, Hh, yy) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(W, Hh),
        new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }),
      );
      m.position.set(0, yy, 120);
      m.renderOrder = 6;
      q.m.headG.add(m);
      return m;
    };
    this.cap = hang((o.cap || capPic)(), ...(o.capAt || [84, 49, 74]));
    this.lamp = hang(lampPic(), 50, 82, -92);
    if (o.drop) this.lamp.visible = false;
    this.m = reg(
      add(
        q.w,
        q.h,
        sheepFrag,
        { map: { value: q.rt.texture }, uDoor: { value: new THREE.Vector4(D.x, -D.y, D.w, D.h) }, uOut: { value: 0 } },
        40.9,
      ),
    );
    this.g1 = reg(add(62, 62, glowFrag, { uA: { value: 0 } }, 40.95, { add: true }));
    this.g2 = reg(add(120, 34, glowFrag, { uA: { value: 0 } }, 40.66, { add: true }));
    this.g2.position.set(D.x, -(D.y + 5), 0);
  }
  shift(dx) {
    this.dx = dx;
    this.group.position.x = dx;
    this.m.material.uniforms.uDoor.value.x = this.D.x + dx;
  }
  hit(x, y) {
    if (this.o.hit) return this.o.hit(x - (this.dx || 0), y);
    const L = LIGHT,
      w = L.h * 0.135;
    return (
      (Math.abs(x - L.x) < w * 1.5 && y > L.y - L.h * 1.05 && y < L.y + 14) ||
      (x > L.x - w * 1.4 - L.h * 0.42 && x < L.x && y > L.y - L.h * 0.3 && y < L.y + 14)
    );
  }
  // a tap: calls the keeper out; if it stands there already, it hops
  tap(x, y) {
    if (!this.hit(x, y)) return false;
    if (this.k < 0) {
      this.k = 0;
      this.onOut && this.onOut(true);
    } else if (this.k > 2 && this.k < STAY - 1) {
      this.q.hop();
      this.k = Math.min(this.k, STAY - 5);
    }
    return true;
  }
  update(t, dt, renderer, see, moon) {
    if (this.away) see = false; // the sixth evening: nobody is there (balloons.js)
    for (const m of this.all) m.visible = see;
    if (!see && this.k < 0) return;
    if (this.k >= 0) {
      this.k += dt;
      if (this.k > STAY + 1.6) {
        this.k = -1;
        this.onOut && this.onOut(false);
      }
    }
    const k = this.k,
      on = k >= 0,
      G = this.guest || 0,
      home = 1 - smooth(0, 0.6, G),
      open = G ? 1 : on ? smooth(0.1, 0.8, k) * (1 - smooth(STAY + 0.6, STAY + 1.4, k)) : 0,
      come = on ? home * smooth(0.5, 1.3, k) * (1 - smooth(STAY + 0.2, STAY + 0.9, k)) : 0,
      out = on ? (1 - smooth(0, 0.3, G)) * smooth(1.9, 2.5, k) * (1 - smooth(STAY - 0.4, STAY + 0.2, k)) : 0;
    // the shadow's slow round: the lamp room, down the stairs past three windows, over to the cottage, and back again
    {
      const T = 58,
        a = (t % T) / T,
        rnd = a < 0.5 ? a * 2 : 2 - a * 2,
        s = rnd * 7.4,
        dir = a < 0.5 ? 1 : -1;
      this.panes.forEach((m, i) => {
        const u = m.material.uniforms,
          { ww, hh } = m.userData;
        let f,
          y = -hh * 0.16;
        if (i === 0 && !this.o.panes) {
          f = Math.sin(t * 0.42) * 0.62;
          u.uA.value = 0.66 * smooth(2.3, 1.6, s) * (on ? 1 - smooth(0, 0.25, k) : 1);
          y += Math.abs(Math.sin(t * 2.6)) * 0.5;
        } else {
          const c = 1.9 + i * 0.95;
          f = (s - c) * 3.4 * (i % 2 ? 1 : -1);
          u.uA.value = 0.66 * smooth(0.55, 0.3, Math.abs(s - c)) * (on ? 1 - smooth(0, 0.25, k) : 1);
          y += (s - c) * hh * -0.1 * dir;
        }
        u.uAt.value.set(f * ww * 0.5, y);
      });
    }
    this.leaf.visible = this.room.visible = see && on;
    this.m.visible = see && come > 0.01;
    const D = this.D;
    this.leaf.scale.x = Math.cos(open * 2.05);
    this.room.material.uniforms.uA.value = on ? 1 : 0;
    const q = this.q;
    if (on) {
      if (k > 4.2 && k - dt <= 4.2) q.hop();
      q.face = k < 3.2 ? 0 : k < 6 ? 1 : k < 8.4 ? -1 : 0;
      q.nextLook = 1e9;
      q.update(t, dt);
      this.lamp.rotation.z = Math.sin(t * 2.1) * 0.1;
    }
    if (this.m.visible) {
      q.draw(renderer, moon);
      const sc = 0.94 + 0.2 * out,
        X = D.x + (1 - come) * D.w * 0.9,
        Y = D.y + 0.5 + out * 4.5;
      this.m.scale.setScalar(sc);
      this.m.position.set(X, -(Y - (q.h / 2 - q.foot) * sc) + q.up * sc, 0);
      this.m.rotation.z = q.tilt;
      this.m.material.uniforms.uOut.value = out;
      const hx = (q.m.headG.position.x / 410) * this.size * sc;
      this.g1.position.set(X + hx, this.m.position.y - this.size * 0.3 * sc, 0);
    }
    const fl = 0.92 + 0.08 * Math.sin(t * 7.3) * Math.sin(t * 3.1);
    this.g1.material.uniforms.uA.value = (this.o.drop ? 0 : 0.4) * come * fl;
    this.g2.material.uniforms.uA.value = 0.2 * open * fl;
  }
}
