// The way between the summit and the world of clouds: clouds rise from below until they fill the view, and sink again on the other
// side. Both scenes have a curtain, and both lay it out by the edges of the screen alone, so that the change between them is not seen.
import * as THREE from 'three';
import { plainVert } from './shaders.js';
import { clamp, premult, smooth } from './util.js';

const ROWS = 7,
  COLS = 5,
  RATIO = 250 / 560; // height by width of the cloud pictures
const frag = /* glsl */ `uniform sampler2D map; uniform float uL; varying vec2 vUv; void main(){ vec4 c = texture2D(map, vUv); gl_FragColor = vec4(c.rgb * uL, c.a); }`;

export class Curtain {
  // X: the level's pictures; order: above everything else in that scene, its plain cover included
  constructor(scene, X, order) {
    const g = new THREE.PlaneGeometry(1, 1);
    this.list = Array.from({ length: ROWS * COLS }, (_, i) => {
      const row = Math.floor(i / COLS),
        m = new THREE.Mesh(
          g,
          premult(
            new THREE.ShaderMaterial({
              vertexShader: plainVert,
              fragmentShader: frag,
              uniforms: { map: { value: X['cloud' + ((i * 3 + row) % 4)] }, uL: { value: 0.86 + 0.033 * row } },
            }),
          ),
        );
      m.renderOrder = order + i * 0.001;
      m.frustumCulled = false;
      m.visible = false;
      scene.add(m);
      return m;
    });
  }
  // k: 0 = none, 1 = the view is full of them; x0, y0 (down), w, h: the view
  update(k, x0, y0, w, h) {
    const cw = Math.max(w * 0.46, h * 0.62),
      step = cw * 0.6,
      cols = Math.min(COLS, Math.ceil(w / step) + 1);
    this.list.forEach((m, i) => {
      const row = Math.floor(i / COLS),
        col = i % COLS,
        late = 0.36 * (1 - row / (ROWS - 1)), // the nearest come first, the ones that reach highest last
        e = smooth(late, late + 0.64, clamp(k)),
        s = cw * (0.94 + 0.16 * Math.sin(i * 2.4));
      m.visible = k > 0 && col < cols;
      if (!m.visible) return;
      m.scale.set(s * (i % 2 ? -1 : 1), s * RATIO, 1);
      m.position.set(
        x0 + w / 2 + (col - (cols - 1) / 2 + (row % 2 ? 0.25 : -0.25)) * step,
        -(y0 + h * (0.06 + 0.155 * row + 0.03 * Math.sin(i * 1.7) + 1.25 * (1 - e))),
        0,
      );
    });
  }
}
