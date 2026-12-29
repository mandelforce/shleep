// Falling asleep. The player counts the sheep that jump the fence (flock.js); with every one the eyes grow heavier: the light sinks, the lids droop and
// blink ever slower, the herd lies down one after the other, the sounds move away. After the last bar of the lullaby they open once more,
// a sheep says good night (ui.js), and they close. Some nights bring a dream (dream.js). Then there is nothing: no picture, no word, no sound. Nobody is there to read or to listen.
// Whoever stops counting is slowly awake again.
import * as THREE from 'three';
import { lullaby, nod, morning } from './sound.js';
import { quiet } from './audio.js';
import { CALM } from './bounds.js';
import { clamp, lerp, smooth, premult } from './util.js';
import { keep, save } from './keep.js';

const frag = /* glsl */ `uniform float uS, uShut, uGone; varying vec2 vUv;
const vec3 NIGHT = vec3(.010, .024, .072);
void main(){
  vec2 p = vUv * 2. - 1.;
  // the lids: two soft arcs; the upper one does most of the way
  float open = mix(2.15, -.22, uShut), y = p.y + .10 * uShut, edge = open * (y > 0. ? 1. : 1.12) * (1. - .45 * p.x * p.x), soft = mix(.34, .16, uShut);
  float lid = smoothstep(edge - soft, edge + soft * .5, abs(y));
  float dim = uS * (.30 + .30 * dot(p, p) * .6);
  float a = 1. - (1. - clamp(dim, 0., .8)) * (1. - lid);
  gl_FragColor = vec4(NIGHT * a * (1. - uGone), a);
}`;
const CLOSED = 8.5; // seconds from the last sheep until the eyes are shut
export class Sleep {
  constructor() {
    this.s = 0; // how near sleep is, 0 .. 1; everything that changes with it reads this
    this.goal = 0;
    this.n = 0; // sheep counted on the way to sleep
    this.since = 0; // seconds since the last one
    this.shut = 0;
    this.deep = -1; // seconds asleep
    this.dawn = -1; // seconds since waking
    this.jolt = -1; // seconds since the player was startled
    this.blink = 0;
    this.scene = new THREE.Scene();
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1);
    this.u = { uS: { value: 0 }, uShut: { value: 0 }, uGone: { value: 0 } };
    const m = (this.m = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      premult(
        new THREE.ShaderMaterial({
          vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
          fragmentShader: frag,
          uniforms: this.u,
        }),
      ),
    ));
    m.frustumCulled = false;
    this.scene.add(m);
  }
  // how many sheep it takes tonight. The player is never told; the story may change it
  need = 10;
  get asleep() {
    return this.deep >= 0;
  }
  // nothing but darkness is left to be seen: the world needs no drawing
  get dark() {
    return this.deep > 0 && this.shut > 0.995;
  }
  // one more sheep. Its place in the lullaby is its number
  sheep() {
    if (this.asleep) return;
    if (this.goal < 0.02 && !this.keep) this.n = 0; // keep: the story remembers how many it were
    lullaby(this.n, this.need, this.s);
    this.n++;
    this.since = 0;
    this.goal = Math.min(1, this.n / this.need);
    this.dawn = -1;
    if (this.n >= this.need) this.fall();
  }
  // the eyes fall shut: after the last sheep, or because somebody said good night (level/story.js)
  fall() {
    this.deep = 0;
    this.dawn = this.jolt = -1;
    keep.nights++;
    save();
    nod();
    this.onSleep && this.onSleep();
  }
  wake() {
    if (!this.dark || this.held) return; // the eyes are just falling shut; or the story knows what comes next
    this.deep = -1;
    this.dawn = 0;
    this.goal = this.n = 0;
    this.blink = 0;
    morning();
    this.onWake && this.onWake();
  }
  // the night is over without the meadow being there again: a day comes in between (day.js)
  rise() {
    this.deep = this.dawn = this.jolt = -1;
    this.goal = this.n = this.s = this.shut = this.blink = 0;
    this.held = false;
    this.onWake?.();
  }
  // something tears the player out of it, just before the eyes are shut
  startle() {
    this.deep = -1;
    this.goal = this.n = 0;
    this.blink = 0;
    this.jolt = 0;
    this.from = this.shut;
  }
  // here = the player still looks at the sheep that jump
  update(dt, here) {
    this.since += dt;
    if (this.asleep) {
      if (this.deep < 14 && this.deep + dt >= 14) quiet(0, 30);
      this.deep += dt;
      this.goal = 1;
    } else if (this.goal > 0 && (this.since > 16 || !here)) this.goal = Math.max(0, this.goal - dt / (here ? 40 : 14));
    this.s += (this.goal - this.s) * Math.min(1, dt * (this.dawn >= 0 ? 1.1 : 0.7));
    if (this.jolt >= 0) this.s *= Math.exp(-dt * 5);
    if (this.goal === 0 && this.s < 0.002) this.s = 0;
    const s = this.s;
    let shut = 0.6 * Math.pow(s, 1.3);
    if (this.asleep) shut = lerp(lerp(shut, 0.16, smooth(0, 1.1, this.deep)), 1, smooth(4.2, CLOSED, this.deep));
    else if (this.jolt >= 0) {
      this.jolt += dt;
      shut = Math.max(shut, this.from * (1 - smooth(0, 0.3, this.jolt)));
      if (this.jolt > 3) this.jolt = -1;
    } else if (this.dawn >= 0) {
      // the eyes open, close once more, and are open
      const d = (this.dawn += dt);
      shut = Math.max(shut, 1 - smooth(0, 1.5, d) + 0.75 * smooth(1.3, 1.9, d) * smooth(2.8, 2, d));
      if (d > 3) this.dawn = -1;
    } else if (s > 0.1 && !CALM) {
      const len = lerp(0.45, 2.1, s),
        rest = lerp(8, 3.6, s);
      this.blink += dt;
      if (this.blink > rest + len) this.blink = 0;
      const u = clamp((this.blink - rest) / len);
      // closing is quick, opening takes its time
      shut = Math.max(shut, lerp(0.5, 0.97, s) * (u < 0.35 ? smooth(0, 0.35, u) : smooth(1, 0.5, u)));
    }
    this.shut = clamp(shut);
  }
  draw(renderer) {
    if (this.s <= 0 && this.shut <= 0) return;
    const u = this.u;
    u.uS.value = this.s;
    u.uShut.value = this.shut;
    u.uGone.value = this.asleep ? smooth(CLOSED - 1, CLOSED + 6, this.deep) : 0; // the very dark blue turns black
    const was = renderer.autoClear;
    renderer.autoClear = false;
    renderer.render(this.scene, this.cam);
    renderer.autoClear = was;
  }
}
