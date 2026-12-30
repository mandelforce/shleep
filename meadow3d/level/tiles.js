// The drawing's tiles: three sizes of each; the smallest is always there, sharper ones come and go with the view.
// A part of Level (level.js), which takes over these methods; `this` is the level.
import { plainVert } from './shaders.js';
import * as THREE from 'three';
import { crest } from './bounds.js';
import { paintFrag, tileVert, airVert, farFrag } from './paints.js';
import { lerp, premult } from './util.js';

export class Tiles {
  // idx = tiles/index.json, T = where the tiles are
  lay(idx, T) {
    const S = this.S;
    this.layers = Object.entries(idx).map(([name, l]) => {
      const order = { high: 7, low: 8, mounts: 10, hillsb: 14, hillsa: 17, mid: 20, wood: 30, peak: 39, main: 40, front: 70 }[name],
        fine = { high: 0.7, low: 0.7, mounts: 0.45, hillsb: 0.4, hillsa: 0.45, mid: 0.4, wood: 0.7 }[name] || 1,
        silver = { high: 1, low: 1, mounts: 0.45, hillsb: 0.6, hillsa: 0.55, mid: 0.55 }[name],
        W = l.w;
      return {
        name,
        p: l.p,
        k: l.k,
        w: W,
        tiles: l.tiles.map((t) => {
          const air = name === 'high' || name === 'low',
            g = new THREE.PlaneGeometry(W, t.h, air ? 34 : 1, air ? Math.ceil(t.h / 48) : 1),
            m = 8,
            uv = g.attributes.uv;
          for (let i = 0; i < uv.count; i++)
            uv.setXY(i, lerp(m / (W + 2 * m), 1 - m / (W + 2 * m), uv.getX(i)), lerp(m / (t.h + 2 * m), 1 - m / (t.h + 2 * m), uv.getY(i)));
          const q = new THREE.Mesh(
            g,
            premult(
              new THREE.ShaderMaterial({
                vertexShader: air ? airVert : name === 'main' || name === 'front' || name === 'peak' ? plainVert : tileVert,
                fragmentShader: silver ? farFrag : paintFrag,
                uniforms: {
                  map: { value: null },
                  uCut: S.uCut,
                  uTileH: { value: t.h + 16 },
                  uTime: S.uTime,
                  uAir: {
                    value: new THREE.Vector4(
                      t.x + W / 2,
                      name === 'high' ? 11 : -17,
                      name === 'high' ? 0 : 2.1,
                      matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1,
                    ),
                  },
                  uA: { value: 1 },
                  uMoon: S.uMoon,
                  uIl: S.uIl,
                  uUp: S.uUp,
                  uR: S.uR,
                  uK: { value: silver || 0 },
                  ...this.brush(t.x - m, -(t.y + t.h) - m, W + 2 * m, t.h + 2 * m, fine),
                },
              }),
            ),
          );
          q.renderOrder = order;
          q.visible = false;
          q.position.y = -(t.y + t.h / 2);
          this.scene.add(q);
          return { ...t, m: q, url: T + name + '-' + t.i + '-', tex: [], state: [0, 0, 0], seen: 0, name };
        }),
      };
    });
  }
  // ---- tiles: three sizes of each; the smallest is always there, sharper ones come and go with the view
  want(t, lod, pri) {
    if (t.state[lod]) {
      const q = this.queue.find((q) => q.t === t && q.lod === lod);
      if (q) q.pri = Math.min(q.pri, pri);
      return;
    }
    t.state[lod] = 1;
    this.queue.push({ t, lod, pri });
    this.pump();
  }
  active(pri) {
    return (this.run || []).some((q) => q.pri <= pri);
  }
  pump() {
    this.run = this.run || [];
    while (this.run.length < 5 && this.queue.length) {
      let b = 0;
      this.queue.forEach((q, i) => {
        if (q.pri < this.queue[b].pri) b = i;
      });
      const q = this.queue.splice(b, 1)[0];
      this.run.push(q);
      const end = () => {
        this.run.splice(this.run.indexOf(q), 1);
        this.pump();
      };
      this.feeder.load(
        q.t.url + q.lod + '.webp',
        (x) => {
          q.t.tex[q.lod] = x;
          q.t.state[q.lod] = 2;
          end();
        },
        () => {
          q.t.state[q.lod] = 0;
          end();
        },
      );
    }
  }
  tiles(first) {
    {
      const v = this.view;
      let c = 0;
      for (let i = 0; i <= 24; i++) c = Math.max(c, crest(v.x0 + (v.w * i) / 24));
      this.S.uCut.value = v.x0 > -3300 ? -(c + 40) : -9999;
    }
    const v = this.view,
      now = performance.now();
    let miss = 0;
    for (const L of this.layers) {
      const sh = this.cx * (1 - L.p);
      let lod = 0;
      while (lod < 2 && L.k / 2 ** (lod + 1) >= this.upx * 0.78) lod++;
      for (const t of L.tiles) {
        const a = t.x + sh,
          b = a + L.w,
          seen = b > v.x0 && a < v.x0 + v.w && t.y < v.y0 + v.h && t.y + t.h > v.y0,
          near = b > v.x0 - 420 && a < v.x0 + v.w + 420 && (L.name !== 'peak' || (t.y < v.y0 + v.h + 420 && t.y + t.h > v.y0 - 420));
        t.m.position.x = a + L.w / 2;
        if (seen) this.want(t, lod, 1);
        else if (near) this.want(t, lod, 2);
        if (near) t.seen = now;
        let u = t.state[lod] === 2 ? lod : [0, 1, 2].find((i) => t.state[i] === 2);
        if (u == null) {
          if (seen) miss++;
          t.m.visible = false;
          continue;
        }
        t.m.visible = seen || (near && u === lod);
        t.m.material.uniforms.map.value = t.tex[u];
        for (let i = 0; i < 2; i++)
          if (i !== u && t.state[i] === 2 && (now - t.seen > 1500 || (u !== i && t.state[lod] === 2 && i !== lod))) {
            t.tex[i].free();
            t.tex[i] = null;
            t.state[i] = 0;
          }
        if (!near && u !== 2 && t.state[2] === 2 && now - t.seen > 1500) {
          t.m.material.uniforms.map.value = t.tex[2];
          t.tex[u].free();
          t.tex[u] = null;
          t.state[u] = 0;
        }
      }
    }
    return miss;
  }
  get mb() {
    let b = 0;
    for (const L of this.layers || [])
      for (const t of L.tiles)
        t.tex.forEach((x) => {
          if (x) b += x.image.width * x.image.height * 4;
        });
    return b / 1048576;
  }
}
