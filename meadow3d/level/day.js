// Between two evenings a day goes by: sunlight through shut lids, one sun that crosses the sky and sets, the moon that comes up on the same arc,
// and then a phone in the dark: the app, waiting to be opened. It must not look like a loading screen: it has a beginning and an end, nothing in
// it goes round, and it does not go on until the player has tapped. The words are in the script (fence.ink, day_1 ...); called by `# fx: sleep`.
import * as THREE from 'three';
import { CALM } from './bounds.js';
import { clamp, lerp, smooth, premult } from './util.js';
import { fullVert, canvas, texture } from './slumber.js';
import { quiet } from './audio.js';
import { birds, train, cup, typing, ding } from './sound.js';

const LOGO = new URL(import.meta.url.includes('/level/day.js') ? '../logo/' : './logo/', import.meta.url).href;
const RISE = 1.4, // seconds: the sun comes up
  SET = 10.2,
  MOON = 9.6,
  ICON = 12.4, // the app is there
  PUSH = 13.4; // and its message
// the sky, hour by hour: [second, top, middle, horizon]
const SKY = [
  [0, '#33407f', '#a06a92', '#f0a07a'],
  [2.6, '#4a63b4', '#d79ab0', '#ffc792'],
  [4.4, '#4b8ad0', '#8fc4e6', '#ffe9c4'],
  [6.4, '#3f86cf', '#79bce6', '#cfeaea'],
  [8.4, '#4c72bb', '#eab183', '#ffd384'],
  [10, '#2a3579', '#a05a92', '#ff9466'],
  [11.4, '#0e1a4c', '#33306f', '#a04f74'],
  [13, '#081238', '#141c4e', '#2a2c62'],
].map(([t, ...c]) => [t, ...c.map((h) => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace))]);

// uLid 1 = the eyes are still shut, and the light comes through them. uDay 1 = day, 0 = nothing is left of it; it goes from the top down to the horizon
const skyFrag = /* glsl */ `uniform vec3 uTop, uMid, uLow; uniform vec2 uSun; uniform float uAsp, uLid, uDay, uDark; varying vec2 vUv;
void main(){
  float y = vUv.y, d = length((vUv - uSun) * vec2(uAsp, 1.));
  vec3 c = mix(mix(uLow, uMid, smoothstep(.02, .5, y)), uTop, smoothstep(.4, 1.05, y));
  c += (vec3(1.) - c) * (exp(-d * d * 14.) * .42 * vec3(1., .86, .56) + exp(-d * 2.6) * .20 * vec3(1., .74, .44));
  vec3 lid = mix(vec3(.10, .020, .018), vec3(.70, .24, .12), exp(-length((vUv - vec2(.3, .5)) * vec2(min(uAsp, 1.), .8)) * 2.3)) * (1. - uDark);
  c = mix(c, lid, uLid);
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) - .5) / 200.;
  float a = max(uLid, smoothstep(0., 1., uDay * 1.9 - y * .9));
  gl_FragColor = vec4(c * a, a);
}`;
const picVert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const sunFrag = 'uniform sampler2D map; uniform float uA; varying vec2 vUv; void main(){ gl_FragColor = texture2D(map, vUv) * uA; }';
// the clouds of the night, painted anew in the colours of the hour
const cloudFrag = /* glsl */ `uniform sampler2D map; uniform vec3 uMid, uLow; uniform float uA; varying vec2 vUv;
void main(){ vec4 q = texture2D(map, vUv); float l = dot(q.rgb, vec3(.3, .5, .2)) / max(q.a, .01);
  vec3 c = mix(mix(uMid, vec3(.62, .66, .86), .35), mix(uLow, vec3(1., .99, .96), .62), smoothstep(.25, .85, l)); gl_FragColor = vec4(c * q.a, q.a) * uA; }`;

// the sun: a ball of wool with stubby rays, the curl of the sheep in its middle
const paintSun = () => {
  const [c, x] = canvas(512, 512);
  x.translate(256, 256);
  x.lineJoin = x.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    x.save();
    x.rotate((i / 14) * Math.PI * 2);
    x.beginPath();
    x.moveTo(-17, -166);
    x.quadraticCurveTo(-11, i % 2 ? -212 : -232, 0, i % 2 ? -214 : -236);
    x.quadraticCurveTo(11, i % 2 ? -212 : -232, 17, -166);
    x.closePath();
    x.fillStyle = '#ffce5a';
    x.fill();
    x.restore();
  }
  const g = x.createRadialGradient(-46, -52, 10, 0, 0, 152);
  g.addColorStop(0, '#fff4c4');
  g.addColorStop(0.55, '#ffdf7c');
  g.addColorStop(1, '#fbb748');
  x.beginPath();
  for (let i = 0; i <= 160; i++) {
    const a = (i / 160) * Math.PI * 2,
      r = 146 + 4 * Math.sin(a * 11) + 2 * Math.sin(a * 5 + 1);
    x.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  x.closePath();
  x.fillStyle = g;
  x.fill();
  x.strokeStyle = '#e8963a';
  x.lineWidth = 7;
  x.stroke();
  x.beginPath();
  for (let i = 0; i <= 120; i++) {
    const u = i / 120,
      a = u * Math.PI * 4.3 - 0.6,
      r = 10 + 92 * u;
    x.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  x.strokeStyle = 'rgba(255,250,222,.85)';
  x.lineWidth = 13;
  x.stroke();
  return c;
};

export class Day {
  // say = { text, at }: the message, and the time on it. open(way) = the app is opened; way = how far the moon has come (title.js)
  constructor(L, say, open) {
    this.L = L;
    this.open = open;
    this.T = 0;
    this.fast = false;
    this.done = false;
    this.u = {
      uTop: { value: new THREE.Color() },
      uMid: { value: new THREE.Color() },
      uLow: { value: new THREE.Color() },
      uSun: { value: new THREE.Vector2() },
      uAsp: { value: 1 },
      uLid: { value: 1 },
      uDay: { value: 1 },
      uDark: { value: 1 },
    };
    this.scene = new THREE.Scene();
    this.cam = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1); // units: the height of the screen
    const flat = new THREE.PlaneGeometry(1, 1),
      put = (geo, vertexShader, fragmentShader, uniforms, order) => {
        const m = new THREE.Mesh(geo, premult(new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms })));
        m.frustumCulled = false;
        m.renderOrder = order;
        this.scene.add(m);
        return m;
      };
    put(new THREE.PlaneGeometry(2, 2), fullVert, skyFrag, this.u, 0);
    this.sunTex = texture(paintSun());
    this.sunTex.premultiplyAlpha = true;
    this.sun = put(flat, picVert, sunFrag, { map: { value: this.sunTex }, uA: { value: 1 } }, 1);
    this.clouds = [
      [0, 0.16, 0.3, 0.05],
      [2, 0.31, 0.46, 0.38],
      [1, 0.12, 0.38, 0.72],
      [3, 0.4, 0.34, 1.02],
      [0, 0.24, 0.42, 1.36],
    ].map(([n, y, w, x]) => {
      const { uMid, uLow } = this.u,
        m = put(flat, picVert, cloudFrag, { map: { value: L.X['cloud' + n] }, uMid, uLow, uA: { value: 0 } }, 2);
      return { m, y, w, x };
    });
    this.sounds = [
      [0.9, birds],
      [3.1, train],
      [5.1, cup],
      [6.2, typing],
      [PUSH + 0.1, ding],
    ];
    this.page(say);
    quiet(1, 1.2);
  }
  // the phone: the app in the middle, its message above. Both open it
  page({ text, at }) {
    const el = (this.el = document.createElement('div')),
      make = (tag, cls, txt) => {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (txt) e.textContent = txt;
        return e;
      },
      pic = (n) => Object.assign(make('img'), { src: `${LOGO}icon-${n}.png`, alt: '' });
    el.id = 'day';
    const push = (this.push = make('button', 'push')),
      words = make('span'),
      head = make('span', 'head');
    head.append(make('b', '', 'shleep'), make('time', '', at));
    words.append(head, make('span', 'text', text));
    push.append(pic(180), words);
    const app = (this.app = make('button', 'app'));
    app.append(pic(512), make('span', '', 'shleep'));
    app.setAttribute('aria-label', 'Open shleep');
    for (const b of [push, app]) {
      b.type = 'button';
      b.hidden = true;
      b.onclick = () => this.tap();
    }
    const live = make('div', 'live');
    live.setAttribute('role', 'status');
    this.live = live;
    this.said = `${at}. shleep: ${text}`;
    el.append(push, app, live);
    el.addEventListener('pointerdown', () => this.hurry());
    this.key = (e) => {
      if (this.done || e.key === 'Tab' || e.target.closest?.('#dev')) return; // #dev: the dev menu
      e.stopImmediatePropagation();
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      if (e.repeat) return;
      if (this.app.hidden) this.hurry();
      else this.tap();
    };
    addEventListener('keydown', this.key, true);
    document.body.classList.add('titled', 'day'); // no buttons of the meadow, no dark edges
    document.body.append(el);
  }
  // who does not want to see the day go by lets it go by faster
  hurry() {
    if (this.T < ICON) this.fast = true;
  }
  tap() {
    if (this.done || this.app.hidden) return;
    this.done = true;
    removeEventListener('keydown', this.key, true);
    const box = this.app.firstChild.getBoundingClientRect(),
      k = (Math.max(innerWidth, innerHeight) * 1.5) / box.width;
    this.el.style.setProperty('--zoom', k.toFixed(2));
    this.el.classList.add('open');
    setTimeout(
      () => {
        this.open((this.at + 1) / 2);
        this.el.classList.add('off');
        setTimeout(() => this.el.remove(), 700);
        this.drop();
      },
      CALM ? 250 : 620,
    );
  }
  drop() {
    this.scene.traverse((o) => o.material && (o.material.dispose(), o.geometry.dispose()));
    this.sunTex.dispose();
    this.L.day = null;
  }
  // dt = real seconds. Called after the meadow has been drawn: the night the day turns into is the real one
  frame(dt) {
    const { L, u } = this,
      R = L.renderer,
      asp = L.W / L.H,
      was = this.T,
      T = (this.T += dt * (this.fast ? 5 : 1));
    if (this.fast && T >= ICON) this.fast = false;
    for (const [at, f] of this.sounds) if (was < at && T >= at && !this.fast) f();
    // sun and moon take the same way: in from the left, over the middle, out on the right
    const r = L.mw.r / L.view.h,
      arc = (v, r) => [0.5 + v * (0.53 + (r / asp) * 1.15), 0.4 + v * v * 0.36], // from the top
      s = CALM ? 0 : lerp(-1, 1, (T - RISE) / (SET - RISE)),
      m = CALM ? 0 : Math.min(0, -1 + 0.66 * smooth(MOON, MOON + 5.4, T) + Math.max(0, T - MOON - 5.4) / 24);
    this.at = m;
    if (!this.done) {
      const [x, y] = arc(m, r);
      L.moonS = CALM || T > MOON - 0.5 ? { x, y, up: CALM ? 1 : smooth(-1, -0.6, m) } : { x: -1, y: 0.5, up: 0 };
    }
    const day = 1 - smooth(9.6, 13, T);
    if (day > 0) {
      let i = 1;
      while (i < SKY.length - 1 && SKY[i][0] < T) i++;
      const [a, ...A] = SKY[i - 1],
        [b, ...B] = SKY[i],
        k = clamp((T - a) / (b - a));
      [u.uTop, u.uMid, u.uLow].forEach((c, j) => c.value.lerpColors(A[j], B[j], k));
      const big = r * 1.16, // half of the ball
        [x, y] = arc(s, big * 1.6);
      u.uAsp.value = asp;
      u.uSun.value.set(x, 1 - y);
      u.uLid.value = 1 - smooth(1.5, 3, T);
      u.uDark.value = 1 - smooth(0, 1.5, T);
      u.uDay.value = day;
      this.cam.right = asp;
      this.cam.updateProjectionMatrix();
      const up = smooth(1.7, 3, T);
      this.sun.position.set(x * asp, 1 - y, 0);
      this.sun.scale.setScalar((big * 512) / 146);
      this.sun.rotation.z = CALM ? 0 : -T * 0.07;
      this.sun.material.uniforms.uA.value = up * (CALM ? day : 1);
      for (const c of this.clouds) {
        const w = c.w * Math.max(0.62, Math.min(1, asp)),
          far = asp + w * 2;
        c.m.position.set(((((c.x * far) / 1.4 + (CALM ? 0 : T * 0.085)) % far) + far) % far - w, 1 - c.y, 0);
        c.m.scale.set(w, (w * 250) / 560, 1);
        c.m.material.uniforms.uA.value = 0.92 * up * smooth(11.6, 10, T);
      }
      const auto = R.autoClear;
      R.autoClear = false;
      R.render(this.scene, this.cam);
      R.autoClear = auto;
    }
    if (T >= 10.6) document.body.classList.remove('day');
    if (T >= ICON && this.app.hidden) this.app.hidden = false;
    if (T >= PUSH && this.push.hidden) {
      this.push.hidden = false;
      this.live.textContent = this.said;
      this.app.focus({ preventScroll: true });
    }
  }
}
