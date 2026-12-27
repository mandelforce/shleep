// Somebody has caught a shooting star: the next sheep that sets out to jump draws a trail of its dust behind it.
import * as THREE from 'three';
import { premult } from './util.js';

const N = 170;
const vert = /* glsl */ `attribute vec2 aK; uniform float uPx; varying float vA; varying float vG;
void main(){ vA = aK.x; vG = aK.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  gl_PointSize = uPx * (26. + 34. * aK.y * aK.y) * (.4 + .6 * aK.x); }`;
// a small star with four points
const frag = /* glsl */ `varying float vA; varying float vG;
void main(){ vec2 d = abs(gl_PointCoord - .5) * 2.; float r = length(d),
  a = min(1., smoothstep(.3, .1, r) + smoothstep(.2, 0., d.x * d.y * 4.) * smoothstep(1., .15, r) + .22 * smoothstep(1., 0., r)) * vA;
  gl_FragColor = vec4(mix(vec3(1., .84, .36), vec3(.86, .93, 1.), vG) * a, a * .55); }`;

export class Glitter {
  constructor(scene) {
    const g = new THREE.BufferGeometry();
    this.p = Array.from({ length: N }, () => ({ x: 0, y: 0, vx: 0, vy: 0, life: 0, len: 1, g: 0, w: 0 }));
    this.next = this.due = 0;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(N * 2), 2).setUsage(THREE.DynamicDrawUsage));
    this.m = new THREE.Points(
      g,
      premult(new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: { uPx: { value: 1 } } })),
    );
    this.m.renderOrder = 58.6;
    this.m.frustumCulled = false;
    this.m.visible = false;
    scene.add(this.m);
  }
  // n grains round a point, y down
  burst(x, y, n, wide, speed) {
    for (let i = 0; i < n; i++) {
      const p = this.p[(this.next = (this.next + 1) % N)],
        a = Math.random() * Math.PI * 2,
        r = Math.sqrt(Math.random());
      Object.assign(p, {
        x: x + Math.cos(a) * r * wide,
        y: y + Math.sin(a) * r * wide,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        life: 0,
        len: 0.8 + Math.random(),
        g: Math.random(),
        w: Math.random() * 6,
      });
      p.on = true;
    }
    this.m.visible = true;
  }
  trail(x, y, size, dt) {
    this.due += dt * 80;
    const n = Math.floor(this.due);
    this.due -= n;
    this.burst(x, y, n, size * 0.36, 12);
  }
  update(dt, px) {
    if (!this.m.visible) return;
    const { position: P, aK: K } = this.m.geometry.attributes;
    let any = false;
    this.p.forEach((p, i) => {
      if (p.on && (p.life += dt / p.len) >= 1) p.on = false;
      any ||= !!p.on;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 34 * dt; // it sinks
      const u = p.life;
      P.setXYZ(i, p.x, -p.y, 0);
      K.setXY(i, p.on ? Math.min(1, u * 9) * (1 - u) * (0.65 + 0.35 * Math.sin(p.w + u * 26)) : 0, p.g);
    });
    P.needsUpdate = K.needsUpdate = true;
    this.m.material.uniforms.uPx.value = px;
    this.m.visible = any;
  }
}
