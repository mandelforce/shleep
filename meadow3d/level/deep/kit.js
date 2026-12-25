// Shared pieces: the drawing sheet (603 x 1137, y down), pictures, materials.
import * as THREE from 'three';
import { clamp, lerp, smooth } from '../util.js';
export { clamp, lerp, smooth };
export { THREE };
export const W = 603,
  H = 1137,
  HOR = 744,
  F = 700,
  EYE = 100; // sheet size, horizon on it, focal length, height of the eye

export const rnd = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const blend = (m, add) =>
  Object.assign(m, {
    transparent: true,
    depthTest: false,
    depthWrite: false,
    premultipliedAlpha: true,
    side: THREE.DoubleSide,
    blending: add ? THREE.CustomBlending : THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: add ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor,
  });

// ---- pictures, and their sizes in sheet units
export const art = { sizes: {}, tex: {}, run: 0 };
// fetch one bundle of pictures (made by pack.py: name -> [width, height, type, middle x, middle y, data]; the middle only for pictures of a whole stage) and hand them to the level's feeder, which
// sends them to the graphics card in strips, after everything else that is waiting; two at a time, so that a phone never holds
// many of them unpacked. Resolves when all have arrived.
export async function load(feeder, base, bundle) {
  const run = art.run,
    r = await fetch(`${base}level/deep/${bundle}.json`);
  if (!r.ok) throw new Error(bundle);
  const pics = await r.json(),
    L = Object.keys(pics).filter((n) => !art.tex[n]);
  const one = async () => {
    while (L.length) {
      const n = L.shift(),
        floor = n === 'floor',
        at = pics[n],
        data = at.pop(),
        type = at[2],
        blob = new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], { type: type === 'jpg' ? 'image/jpeg' : 'image/' + type });
      pics[n] = null;
      art.sizes[n] = at;
      await new Promise((ok, no) =>
        feeder.load(
          blob,
          (t) => {
            if (art.run !== run) {
              t.free();
              no(new Error('left'));
              return;
            }
            art.tex[n] = t;
            ok();
          },
          no,
          { late: true, mips: true, wrapS: floor && 'MIRRORED_REPEAT', wrapT: floor && 'REPEAT', aniso: floor ? 8 : 1 },
        ),
      );
    }
  };
  await Promise.all([one(), one()]);
}
export function unload() {
  art.run++;
  for (const n in art.tex) art.tex[n].free();
  art.tex = {};
}
const dot = (f, n = 128) => {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  f(c.getContext('2d'), n);
  const t = new THREE.CanvasTexture(c);
  t.premultiplyAlpha = true;
  return t;
};
export const GLOW = dot((q, n) => {
  const g = q.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  for (const [t, a] of [
    [0, 1],
    [0.12, 0.62],
    [0.35, 0.26],
    [0.7, 0.06],
    [1, 0],
  ])
    g.addColorStop(t, `rgba(255,255,255,${a})`);
  q.fillStyle = g;
  q.fillRect(0, 0, n, n);
});

const flatVert =
  'varying vec2 vUv; varying vec2 vP; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }';
const flatFrag =
  'uniform sampler2D map; uniform vec4 uC; uniform float uG; varying vec2 vUv; varying vec2 vP; void main(){ vec4 t = texture2D(map, vUv) * uC.a; float y = -vP.y / 1137.; vec3 g = y < .6 ? mix(vec3(1.), vec3(.86, .90, 1.), y / .6) : mix(vec3(.86, .90, 1.), vec3(.35, .48, .71), clamp((y - .6) / .4, 0., 1.)); t.rgb *= uC.rgb * mix(vec3(1.), g, uG); gl_FragColor = t; }';
// a picture on a flat stage: x, y = its middle on the sheet
export function sprite(scene, map, w, h, order, o = {}) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    blend(
      new THREE.ShaderMaterial({
        vertexShader: flatVert,
        fragmentShader: flatFrag,
        uniforms: { map: { value: map }, uC: { value: new THREE.Vector4(1, 1, 1, 1) }, uG: { value: o.grade || 0 } },
      }),
      o.add,
    ),
  );
  m.scale.set(w, h, 1);
  m.renderOrder = order;
  m.frustumCulled = false;
  scene.add(m);
  m.at = (x, y, r = 0, kx = 1, ky = kx) => {
    m.position.set(x, -y, 0);
    m.rotation.z = -r;
    m.scale.set(w * kx, h * ky, 1);
    return m;
  };
  m.alpha = (a) => {
    m.material.uniforms.uC.value.w = a;
    m.visible = a > 0.003;
    return m;
  };
  m.tint = (r, g, b) => {
    m.material.uniforms.uC.value.set(r, g, b, m.material.uniforms.uC.value.w);
    return m;
  };
  m.pic = (t) => {
    m.material.uniforms.map.value = t;
    return m;
  };
  return m;
}
export const picture = (scene, name, order, o) => sprite(scene, art.tex[name], art.sizes[name][0], art.sizes[name][1], order, o);
// a picture that belongs to a whole stage, put where it was painted
export const layer = (scene, name, order, o) => {
  const [, , , x = W / 2, y = H / 2] = art.sizes[name];
  return picture(scene, name, order, o).at(x, y);
};
// a whole-sheet camera; view = { x, y, k }: middle and zoom
export class Sheet {
  constructor() {
    this.scene = new THREE.Scene();
    this.cam = new THREE.OrthographicCamera(0, 1, 0, -1, -1000, 1000);
    this.view = { x: W / 2, y: H / 2, k: 1 };
  }
  aim(box) {
    const { x, y, k } = this.view,
      w = box.w / k / 2,
      h = box.h / k / 2,
      c = this.cam,
      dx = (box.x + box.w / 2 - W / 2) / k,
      dy = (box.y + box.h / 2 - H / 2) / k;
    c.left = x + dx - w;
    c.right = x + dx + w;
    c.top = -(y + dy - h);
    c.bottom = -(y + dy + h);
    c.updateProjectionMatrix();
  }
}
// points -> smooth line with length: at(t) -> [x, y, angle]
export function track(P) {
  const C = [];
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i - 1] || P[i],
      b = P[i],
      c = P[i + 1],
      d = P[i + 2] || c;
    for (let k = i ? 1 : 0; k <= 24; k++) {
      const t = k / 24,
        u = t * t,
        v = u * t;
      C.push(
        [0, 1].map(
          (q) =>
            0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * v),
        ),
      );
    }
  }
  const D = [0];
  for (let i = 1; i < C.length; i++) D.push(D[i - 1] + Math.hypot(C[i][0] - C[i - 1][0], C[i][1] - C[i - 1][1]));
  return (t) => {
    const d = clamp(t) * D[D.length - 1];
    let i = 1;
    while (i < D.length - 1 && D[i] < d) i++;
    const k = (d - D[i - 1]) / (D[i] - D[i - 1] || 1),
      p = C[i - 1],
      q = C[i];
    return [lerp(p[0], q[0], k), lerp(p[1], q[1], k), Math.atan2(q[1] - p[1], q[0] - p[0])];
  };
}
