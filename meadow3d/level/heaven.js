// Sky, stars, moon and clouds, and what lies in the air over the land: water light, beams, mist.
// A part of Level (level.js), which takes over these methods; `this` is the level.
import * as THREE from 'three';
import { L0, VH, HORIZON } from './bounds.js';
import { tileFrag, farFrag, veilFrag, skyFrag, starVert, starFrag, mistFrag, washFrag } from './paints.js';
import { MILL } from './plan.js';
import { clamp, lerp, smooth, premult } from './util.js';
import { seaFrag, streamFrag, beamFrag, lampFrag, LIGHT, CX, DW } from './wilds.js';

// The way of the moon, for the title and for the meadow: over the sky, a short dark with nothing but stars, and in again from the left.
// Everything lit by the moon is told where it stands, so it must not leap from right to left while it shines: its light goes out while
// it sets, runs back over the same arch unseen, and only then comes up again.
const FADE = 5, // seconds the light takes to go out, and to come back
  DARK = 4; // seconds without a moon

// way: 0..1 over the sky, a little more than 1 in the dark; period: seconds for the way over the sky
export const onward = (way, dt, period) => (way + dt / period) % (1 + DARK / period);
// at = where on the arch the light stands, up = how strongly it shines (0..1), dark = no moon to be seen
export const moonAt = (way, period) => {
  const dark = way > 1;
  return {
    at: dark ? 1 - smooth(0, DARK / period, way - 1) : way,
    up: dark ? 0 : smooth(0, FADE / period, Math.min(way, 1 - way)),
    dark,
  };
};

const rnd = (s) => () => {
  s = (s * 1664525 + 1013904223) >>> 0;
  return s / 4294967296;
};

export class Heaven {
  paintSky() {
    const S = this.S,
      X = this.X;
    // sky, stars, moon
    this.sky = this.mesh(
      1,
      1,
      skyFrag,
      {
        uMoon: S.uMoon,
        uHor: { value: HORIZON },
        uTopY: { value: 0 },
        uR: { value: 100 },
        uMw: { value: 0 },
        uIl: S.uIl,
        uAsp: { value: 1 },
        uHand: S.uHand,
        uStroke: S.uStroke,
      },
      0,
    );
    this.sky.frustumCulled = false;
    this.sky.material.transparent = false;
    {
      const R = rnd(91),
        n = 520,
        g = new THREE.BufferGeometry(),
        p = new Float32Array(n * 3),
        s = new Float32Array(n * 3),
        c = new Float32Array(n * 3),
        tint = [
          [0.93, 0.95, 1],
          [0.78, 0.86, 1],
          [1, 0.93, 0.78],
          [1, 0.86, 0.7],
          [0.9, 0.92, 1],
        ];
      for (let i = 0; i < n; i++) {
        const big = i < 12;
        p.set([R(), Math.pow(R(), 0.9) * 0.98, 0], i * 3);
        s.set([big ? 2.8 + R() * 1.1 : 0.5 + R() * R() * 1.6, i * 3.7, big ? 0.95 : 0.35 + R() * 0.65], i * 3);
        c.set(tint[i % 5], i * 3);
      }
      g.setAttribute('position', new THREE.BufferAttribute(p, 3));
      g.setAttribute('aS', new THREE.BufferAttribute(s, 3));
      g.setAttribute('aCol', new THREE.BufferAttribute(c, 3));
      this.stars = new THREE.Points(
        g,
        premult(
          new THREE.ShaderMaterial({
            vertexShader: starVert,
            fragmentShader: starFrag,
            uniforms: { uTime: S.uTime, uPx: { value: this.dpr }, uCam: { value: 0 }, uHorS: { value: 0.6 } },
          }),
        ),
      );
      this.stars.frustumCulled = false;
      this.stars.renderOrder = 1;
      this.scene.add(this.stars);
    }
    this.moon = this.mesh(4.6, 4.6, tileFrag, { map: { value: X.moon } }, 2);
    // drifting clouds between the moon and the cloud banks
    const CR = rnd(17);
    this.cloudMesh = (i, order, k = 0.35) => {
      const t = X['cloud' + i],
        w = t.image.width / 1.55,
        h = t.image.height / 1.55;
      return this.mesh(
        w,
        h,
        farFrag,
        {
          map: { value: t },
          uA: { value: 0.92 },
          uMoon: S.uMoon,
          uIl: S.uIl,
          uUp: S.uUp,
          uR: S.uR,
          uK: { value: k },
          ...this.brush(i * 700, 0, w, h, 0.6),
        },
        order,
      );
    };
    this.clouds = Array.from({ length: 4 }, (_, i) => {
      const t = X['cloud' + (i % 4)],
        w = t.image.width / 1.55,
        h = t.image.height / 1.55,
        m = this.mesh(
          w,
          h,
          farFrag,
          {
            map: { value: t },
            uA: { value: 0.95 },
            uMoon: S.uMoon,
            uIl: S.uIl,
            uUp: S.uUp,
            uR: S.uR,
            uK: { value: 1 },
            ...this.brush(i * 700, 0, w, h, 0.6),
          },
          7.5,
        );
      return { m, u: (i + 0.58 + CR() * 0.3) / 4, y: 0.12 + CR() * 0.2, s: 0.0016 + CR() * 0.0014, w, h };
    });
    this.sails = this.mesh(
      MILL.h * 1.36,
      MILL.h * 1.36,
      farFrag,
      {
        map: { value: X.sails },
        uA: { value: 1 },
        uMoon: S.uMoon,
        uIl: S.uIl,
        uUp: S.uUp,
        uR: S.uR,
        uK: { value: 0.3 },
        ...this.brush(0, 0, MILL.h * 1.36, MILL.h * 1.36, 0.2),
      },
      21,
    );
    this.wash = this.mesh(1, 1, washFrag, { uMoon: S.uMoon, uIl: S.uIl, uW: { value: 900 }, uHigh: { value: 1 } }, 48);
    this.wash.frustumCulled = false;
  }
  paintAir() {
    const S = this.S,
      X = this.X;
    // water, light beams
    const over = (frag, x, y, w, h, u, o) => {
      const m = this.mesh(w, h, frag, { uTime: S.uTime, uMoon: S.uMoon, uUp: S.uUp, uCam: S.uCam, ...u }, o);
      m.position.set(x, -y, 0);
      return m;
    };
    over(seaFrag, CX + DW / 2, 600, DW, 1200, { uMask: { value: X.sea } }, 41);
    {
      const t = new THREE.DataTexture(new Uint8Array([255, 255, 0, 255]), 1, 1);
      t.needsUpdate = true;
      over(seaFrag, (L0 + CX) / 2, 600, CX - L0, 1200, { uMask: { value: t } }, 41);
    }
    over(streamFrag, 4.5 * DW, 600, DW, 1200, { uMask: { value: X.stream } }, 41);
    this.beam = over(lampFrag, LIGHT.x, LIGHT.y - LIGHT.h * 0.8, 1700, 700, { uSize: { value: new THREE.Vector2(1700, 700) } }, 41);
    for (const [x, k] of [
      [4190, 0.32],
      [5850, 0.12],
      [7577, 0.32],
    ])
      over(beamFrag, x, VH / 2, 1600, VH, { uAt: { value: new THREE.Vector2(x, 0) }, uK: { value: k } }, 42);
    this.mists = [
      [12, 590, 120, 0.3],
      [25, 610, 210, 0.5],
      [45, 742, 250, 0.2],
    ].map(([o, y, h, d]) => {
      const m = this.mesh(1, h, mistFrag, { uTime: S.uTime, uDen: { value: d } }, o);
      m.frustumCulled = false;
      m.userData = { y, d };
      return m;
    });
    this.veils = [
      [15, 940, 190, -14, 1.15],
      [11.5, 760, 200, -44, 0.7],
    ].map(([o, w, h, dy, d]) => {
      const m = this.mesh(w, h, veilFrag, { uTime: S.uTime, uDen: { value: d } }, o);
      m.userData = { d, dy };
      return m;
    });
  }
  moveSky(dt) {
    const S = this.S,
      v = this.view;
    // the moon rides its arch across the screen, always behind everything; it shrinks a little as you zoom out
    const A = this.arc,
      hor = clamp((HORIZON - 40 - v.y0) / v.h, 0.3, 1.2),
      Rp = Math.min(0.125 * this.H, 0.2 * this.W) * Math.pow(VH / this.vh, 0.3),
      rs = Rp / this.H;
    const was = this.ms;
    let up = 1; // how strongly it shines: it has gone out before it starts again from the left (moonAt)
    if (this.moonS) {
      this.ms = { ...this.moonS };
      up = this.moonS.up ?? 1;
    } else {
      if (A.on) A.p = onward(A.p, dt, A.period);
      const way = moonAt(A.p, A.period),
        p = way.at,
        tx = lerp(-0.04, 1.04, p),
        ty = lerp(hor + rs * 1.2, Math.max(rs + 0.045, 0.13), Math.pow(Math.sin(Math.PI * p), 0.62));
      if (!this.ms || !dt) this.ms = { x: tx, y: ty };
      this.ms.dark = way.dark;
      up = way.up;
      const k = Math.min(1, dt * 1.6);
      this.ms.x += (tx - this.ms.x) * (this.settled ? 1 : k);
      this.ms.y += (ty - this.ms.y) * (this.settled ? 1 : k);
      if (Math.hypot(this.ms.x - tx, this.ms.y - ty) < 0.002) this.settled = true;
    }
    // whoever takes the moon away or brings it back (a finger, the title, the day): its light never comes or goes in one leap
    if (was && dt) up = clamp(up, was.up - dt / 1.5, was.up + dt / 1.5);
    this.ms.up = S.uUp.value = up;
    const mx = v.x0 + this.ms.x * v.w,
      my = v.y0 + this.ms.y * v.h,
      mr = rs * v.h;
    this.mw = { x: mx, y: this.ms.dark ? 1e9 : my, r: mr }; // in the dark there is nothing to take hold of
    this.moon.visible = !this.ms.dark;
    S.uMoon.value.set(mx, -my);
    S.uR.value = mr;
    this.moon.position.set(mx, -my, 0);
    this.moon.scale.setScalar(mr);
    const sk = this.sky;
    sk.position.set(v.x0 + v.w / 2, -(v.y0 + v.h / 2), 0);
    sk.scale.set(v.w, v.h, 1);
    const U = sk.material.uniforms;
    U.uTopY.value = Math.min(v.y0, 200);
    U.uR.value = mr;
    U.uMw.value = smooth(1100, 2400, this.vh);
    U.uAsp.value = this.asp;
    const su = this.stars.material.uniforms;
    su.uCam.value = this.cx * 0.00002;
    su.uHorS.value = clamp((HORIZON - v.y0) / v.h, 0.2, 1.4);
    su.uPx.value = this.dpr;
    let cover = 0;
    const cs = Math.pow(this.vh / VH, 0.75) * (this.asp < 1 ? 0.75 : 1);
    for (const c of this.clouds) {
      const few = this.asp < 1 && this.vh < 1500 && this.clouds.indexOf(c) !== 1;
      c.m.visible = !few;
      if (few) continue;
      c.u = (c.u + c.s * dt) % 1;
      const u = (((c.u - this.cx * 0.00003) % 1) + 1) % 1,
        hw = (c.w / 2) * cs,
        x = v.x0 - hw + u * (v.w + 2 * hw),
        y = v.y0 + c.y * Math.min(HORIZON - v.y0, v.h * 1.6);
      c.m.position.set(x, -y, 0);
      c.m.scale.setScalar(cs);
      cover = Math.max(cover, Math.max(0, 1 - Math.abs(mx - x) / hw) * Math.max(0, 1 - Math.abs(my - y) / (c.h * cs * 0.6)));
    }
    const sheen = (1 - 0.5 * Math.min(1, cover * 1.6)) * smooth(hor + 0.12, hor - 0.25, this.ms.y) * 0.8 + 0.2;
    this.sheen += (sheen - this.sheen) * Math.min(1, dt * 2 + (dt ? 0 : 1));
    S.uIl.value = this.sheen * up;
    return [mx, my];
  }
}
