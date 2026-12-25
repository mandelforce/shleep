// The shy deer in the clearing: a young stag made of painted parts on a small skeleton. It breathes, flicks its ears and tail,
// grazes and looks up. A tap startles it: it leaps back toward the pines, looks round, and after a while comes back.
// Its own units: 100 = height at the shoulder, feet at y 0, y up in the scene (down while painting), looking left.
import * as THREE from 'three';
import { clamp, lerp, smooth } from './util.js';

const PX = 3.6,
  INK = '#5d4358',
  HOME = [6010, 702],
  AWAY = [5806, 650];
const vert = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
// moonlight on the fur: less orange, a little blue, as on everything else in the clearing
const NIGHT = `vec3 night(vec3 c){ return mix(vec3(dot(c, vec3(.3, .59, .11))), c, .56) * vec3(.84, .90, 1.04); }`;
const picFrag = /* glsl */ `${NIGHT} uniform sampler2D map; uniform float uDim; varying vec2 vUv; void main(){ vec4 c = texture2D(map, vUv); gl_FragColor = vec4(night(c.rgb) * uDim, c.a); }`;
// the neck: a bent tube, light in front, shaded behind, outlined like the painted parts; it grows out of the shoulder without an edge
const neckFrag = /* glsl */ `${NIGHT} uniform float uDim; varying vec2 vUv; void main(){ float x = vUv.x * 2. - 1., t = vUv.y, r = mix(17., 9.5, t), e = (1. - abs(x)) * r; vec3 c = mix(vec3(.90, .64, .44), vec3(.60, .36, .32), smoothstep(-.7, 1., x)); c = mix(c, vec3(.97, .85, .70), smoothstep(-.42, -.8, x) * smoothstep(.08, .4, t)); c = mix(vec3(.365, .263, .345), c, smoothstep(.9, 1.7, e)); float a = smoothstep(0., .5, e) * smoothstep(.0, .34, t); gl_FragColor = vec4(night(c) * uDim * a, a); }`;
const mat = (frag, u) =>
  new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    uniforms: u,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    premultipliedAlpha: true,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
const gr = (q, x0, y0, x1, y1, L) => {
  const g = q.createLinearGradient(x0, y0, x1, y1);
  L.forEach(([t, c]) => g.addColorStop(t, c));
  return g;
};
const FUR = [
  [0, '#f0bd8a'],
  [0.4, '#cf8f63'],
  [1, '#8a5350'],
];
// one part: soft fur, shade inside the lower right, a gleam along the upper left, then an outline that is a little uneven like the sheep's
const part = (q, path, fill, o = {}) => {
  q.save();
  q.beginPath();
  path(q);
  q.fillStyle = fill;
  q.fill();
  q.clip();
  if (o.in) o.in(q);
  q.filter = `blur(${5 * PX * 0.4}px)`;
  q.lineWidth = 9;
  q.save();
  q.translate(-3, -4);
  q.strokeStyle = `rgba(84,38,66,${o.dark ?? 0.42})`;
  q.beginPath();
  path(q);
  q.stroke();
  q.restore();
  q.filter = 'blur(2px)';
  q.lineWidth = 3;
  q.translate(2.2, 2.6);
  q.strokeStyle = `rgba(255,236,196,${o.lit ?? 0.7})`;
  q.globalCompositeOperation = 'soft-light';
  q.beginPath();
  path(q);
  q.stroke();
  q.restore();
  if (o.line !== 0) {
    q.lineJoin = q.lineCap = 'round';
    q.strokeStyle = INK;
    q.lineWidth = o.line || 1.4;
    q.beginPath();
    (o.edge || path)(q);
    q.stroke();
  }
};
const BODY = (q) => {
  q.moveTo(-42, -70);
  q.bezierCurveTo(-42, -92, -30, -101, -12, -100);
  q.bezierCurveTo(8, -97, 22, -99, 36, -100);
  q.bezierCurveTo(54, -100, 65, -88, 64, -70);
  q.bezierCurveTo(63, -54, 54, -46, 42, -46);
  q.bezierCurveTo(24, -42, 2, -41, -14, -43);
  q.bezierCurveTo(-32, -45, -42, -54, -42, -70);
  q.closePath();
};
const HEAD = (q) => {
  q.moveTo(9, 5);
  q.bezierCurveTo(11, -11, 3, -21, -10, -21);
  q.bezierCurveTo(-21, -21, -26, -11, -33, -8);
  q.bezierCurveTo(-45, -6, -49, 2, -45, 8);
  q.bezierCurveTo(-39, 14, -26, 12, -15, 14);
  q.bezierCurveTo(-3, 17, 8, 15, 9, 5);
  q.closePath();
};
const sheet = (x0, y0, x1, y1, f) => {
  const c = document.createElement('canvas');
  c.width = Math.ceil((x1 - x0) * PX);
  c.height = Math.ceil((y1 - y0) * PX);
  const q = c.getContext('2d');
  q.scale(PX, PX);
  q.translate(-x0, -y0);
  f(q);
  const t = new THREE.CanvasTexture(c);
  t.premultiplyAlpha = true;
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  return { t, x: (x0 + x1) / 2, y: -(y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
};
const bodyPic = () =>
  sheet(-48, -108, 72, -36, (q) =>
    part(
      q,
      BODY,
      gr(q, -20, -104, 14, -40, [
        [0, '#edb884'],
        [0.45, '#c98960'],
        [1, '#93594f'],
      ]),
      {
        in: (q) => {
          q.filter = 'blur(4px)';
          q.fillStyle = 'rgba(255,238,212,.9)';
          q.beginPath();
          q.ellipse(6, -40, 46, 9, 0, 0, 7);
          q.fill();
          q.beginPath();
          q.ellipse(-42, -62, 9, 22, 0.1, 0, 7);
          q.fill();
          q.beginPath();
          q.ellipse(66, -76, 8, 16, 0, 0, 7);
          q.fill();
          q.fillStyle = 'rgba(120,64,62,.32)';
          q.beginPath();
          q.ellipse(20, -100, 44, 5, 0.02, 0, 7);
          q.fill();
          q.fillStyle = 'rgba(255,220,176,.26)';
          q.beginPath();
          q.ellipse(42, -70, 17, 22, 0, 0, 7);
          q.fill();
          q.beginPath();
          q.ellipse(-22, -72, 14, 20, 0, 0, 7);
          q.fill();
          q.filter = 'none';
          q.fillStyle = 'rgba(255,243,220,.92)';
          for (const [x, y, r] of [
            [-8, -91, 2.5],
            [6, -87, 3],
            [20, -91, 2.6],
            [34, -89, 3],
            [47, -90, 2.2],
            [0, -79, 2.4],
            [14, -77, 2.8],
            [28, -80, 2.4],
            [42, -77, 2.8],
            [54, -80, 2],
            [8, -68, 2],
            [22, -68, 2.3],
            [36, -67, 2],
          ]) {
            q.beginPath();
            q.ellipse(x, y, r * 1.15, r * 0.9, 0.2, 0, 7);
            q.fill();
          }
          // little strokes of fur, like the sheep's wool
          q.strokeStyle = 'rgba(110,58,58,.34)';
          q.lineWidth = 1.3;
          q.lineCap = 'round';
          for (const [x, y] of [
            [-26, -84],
            [-30, -72],
            [-20, -60],
            [2, -56],
            [18, -54],
            [48, -62],
            [56, -70],
            [-12, -70],
            [30, -56],
          ]) {
            q.beginPath();
            q.moveTo(x, y);
            q.quadraticCurveTo(x + 3, y + 3, x + 7, y + 2);
            q.stroke();
          }
        },
      },
    ),
  );
const headPic = () =>
  sheet(-54, -28, 16, 22, (q) => {
    part(q, HEAD, gr(q, -20, -22, -4, 18, FUR), {
      dark: 0.34,
      in: (q) => {
        q.filter = 'blur(3px)';
        q.fillStyle = 'rgba(255,240,216,.95)';
        q.beginPath();
        q.ellipse(-36, 9, 17, 6.5, 0.05, 0, 7);
        q.fill();
        q.beginPath();
        q.ellipse(-15, -6, 9.5, 10.5, 0, 0, 7);
        q.fillStyle = 'rgba(255,236,206,.62)';
        q.fill();
        q.fillStyle = 'rgba(255,140,120,.42)';
        q.beginPath();
        q.ellipse(-14, 8, 6.5, 4, 0, 0, 7);
        q.fill();
        q.filter = 'none';
      },
    });
    q.fillStyle = '#2c1a30';
    q.beginPath();
    q.ellipse(-45, -1.6, 4.6, 3.8, -0.3, 0, 7);
    q.fill();
    q.fillStyle = 'rgba(255,255,255,.75)';
    q.beginPath();
    q.ellipse(-46, -3, 1.5, 0.9, -0.3, 0, 7);
    q.fill();
    q.strokeStyle = INK;
    q.lineWidth = 1.4;
    q.lineCap = 'round';
    q.beginPath();
    q.moveTo(-45, 5.4);
    q.quadraticCurveTo(-39, 8.6, -32, 6);
    q.stroke();
    q.fillStyle = '#24152c';
    q.beginPath();
    q.ellipse(-15, -5, 6.2, 7.4, 0, 0, 7);
    q.fill();
    q.fillStyle = 'rgba(150,96,80,.8)';
    q.beginPath();
    q.ellipse(-14.4, -1.4, 3.8, 2.6, 0, 0, 7);
    q.fill();
    q.fillStyle = '#fff';
    q.beginPath();
    q.ellipse(-17.2, -8, 2.3, 2.7, 0, 0, 7);
    q.fill();
    q.beginPath();
    q.arc(-12.6, -2, 1.1, 0, 7);
    q.fill();
    q.strokeStyle = '#24152c';
    q.lineWidth = 1.7;
    for (const [a, b] of [
      [-23, -12.5],
      [-20, -15.4],
    ]) {
      q.beginPath();
      q.moveTo(-18.5, -10.6);
      q.lineTo(a, b);
      q.stroke();
    }
  });
const lidPic = () =>
  sheet(-54, -28, 16, 22, (q) => {
    q.fillStyle = '#dca275';
    q.beginPath();
    q.ellipse(-15, -5, 7.4, 8.4, 0, 0, 7);
    q.fill();
    q.strokeStyle = '#3a2034';
    q.lineWidth = 2;
    q.lineCap = 'round';
    q.beginPath();
    q.moveTo(-21.4, -4.4);
    q.quadraticCurveTo(-15, 2.4, -8.6, -4.4);
    q.stroke();
    for (const [a, b] of [
      [-23, 0],
      [-19, 3],
    ]) {
      q.beginPath();
      q.moveTo(-19.4, -2);
      q.lineTo(a, b);
      q.stroke();
    }
  });
const EAR = (q) => {
  q.moveTo(0, 0);
  q.bezierCurveTo(2, -11, 15, -17, 29, -13);
  q.bezierCurveTo(28, -2, 14, 6, 2, 5);
  q.closePath();
};
const earPic = () =>
  sheet(-4, -22, 34, 10, (q) => {
    part(q, EAR, gr(q, 6, -14, 18, 5, FUR), { lit: 0.5 });
    q.fillStyle = '#f7c9ac';
    q.beginPath();
    q.moveTo(5, 0);
    q.bezierCurveTo(8, -7, 16, -11, 25, -11);
    q.bezierCurveTo(22, -4, 14, 2, 5, 0);
    q.fill();
  });
// short, round antlers, still in velvet
const antlerPic = () =>
  sheet(-22, -52, 26, 6, (q) => {
    q.lineCap = q.lineJoin = 'round';
    const L = [
      [[0, 2], [7, -9], [10, -22], [5, -34], [-1, -44], 5.4],
      [[5, -7], [-3, -11], [-9, -17], [-12, -25], [-12, -27], 4.4],
      [[9, -22], [16, -28], [19, -36], [18, -42], [18, -43], 4],
    ];
    const run = (col, add, dx = 0) => {
      for (const [a, b, c, d, e, w] of L) {
        const P = [a, b, c, d, e];
        q.strokeStyle = col;
        for (let i = 0; i < 24; i++) {
          const t = (i / 24) * 4,
            k = Math.min(3, Math.floor(t)),
            f = t - k,
            g = f + 1 / 6,
            at = (u) => {
              const p0 = P[Math.max(0, k - 1)],
                p1 = P[k],
                p2 = P[k + 1],
                p3 = P[Math.min(4, k + 2)];
              return [0, 1].map(
                (j) =>
                  0.5 *
                  (2 * p1[j] +
                    (p2[j] - p0[j]) * u +
                    (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * u * u +
                    (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * u * u * u),
              );
            };
          q.lineWidth = w * (1 - (i / 24) * 0.36) + add;
          const [x, y] = at(f),
            [X, Y] = at(Math.min(1, g));
          q.beginPath();
          q.moveTo(x + dx, y + dx);
          q.lineTo(X + dx, Y + dx);
          q.stroke();
        }
      }
    };
    run(INK, 3.4);
    run('#e6c79a', 0);
    run('#fbe9c4', -2.6, -0.7);
  });
// legs in two pieces, rounded where they turn
const UP = (q) => {
  q.moveTo(-10, -5);
  q.bezierCurveTo(-11, -14, 11, -14, 11, -4);
  q.bezierCurveTo(10, 10, 5.5, 18, 5, 27);
  q.bezierCurveTo(5, 32, -5, 32, -5, 27);
  q.bezierCurveTo(-5, 17, -9, 8, -10, -5);
  q.closePath();
};
const LOW = (q) => {
  q.moveTo(-5, 0);
  q.bezierCurveTo(-5, -5, 5, -5, 5, 0);
  q.bezierCurveTo(4.6, 8, 3.6, 13, 4.2, 20);
  q.lineTo(5, 27);
  q.lineTo(-6, 27);
  q.lineTo(-4.4, 20);
  q.bezierCurveTo(-3.6, 13, -4.6, 8, -5, 0);
  q.closePath();
};
const upPic = () =>
  sheet(-14, -16, 15, 34, (q) =>
    part(q, UP, gr(q, -8, -6, 8, 22, FUR), {
      dark: 0.3,
      edge: (q) => {
        q.moveTo(-9.6, 3);
        q.bezierCurveTo(-8, 12, -5, 18, -5, 27);
        q.moveTo(10.2, 3);
        q.bezierCurveTo(8, 12, 5.4, 18, 5, 27);
      },
    }),
  );
const lowPic = () =>
  sheet(-10, -8, 10, 31, (q) => {
    part(q, LOW, gr(q, -5, 0, 5, 20, FUR), {
      dark: 0.3,
      edge: (q) => {
        q.moveTo(-5, 0);
        q.bezierCurveTo(-4.6, 8, -3.6, 13, -4.4, 20);
        q.lineTo(-6, 27);
        q.moveTo(5, 0);
        q.bezierCurveTo(4.6, 8, 3.6, 13, 4.2, 20);
        q.lineTo(5, 27);
      },
    });
    q.fillStyle = '#35203a';
    q.beginPath();
    q.moveTo(-5.2, 22);
    q.lineTo(4.6, 22);
    q.lineTo(6, 29);
    q.quadraticCurveTo(0, 30.4, -7, 29);
    q.closePath();
    q.fill();
  });
const tailPic = () =>
  sheet(-6, -10, 26, 20, (q) =>
    part(
      q,
      (q) => {
        q.moveTo(-2, -5);
        q.bezierCurveTo(9, -9, 20, -2, 20, 8);
        q.bezierCurveTo(18, 18, 6, 16, 1, 7);
        q.closePath();
      },
      gr(q, 0, -6, 14, 14, [
        [0, '#d99a6c'],
        [0.35, '#fff6e4'],
        [1, '#e3cfd0'],
      ]),
      { dark: 0.25 },
    ),
  );

export class Deer {
  constructor(scene, order, size) {
    this.size = size;
    this.g = new THREE.Group();
    scene.add(this.g);
    const put = (P, o, dim = 1, into = this.g) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(P.w, P.h), mat(picFrag, { map: { value: P.t }, uDim: { value: dim } }));
      m.geometry.translate(P.x, P.y, 0);
      m.renderOrder = order + o * 1e-4;
      into.add(m);
      return m;
    };
    const U = upPic(),
      L = lowPic(),
      ear = earPic(),
      ant = antlerPic();
    this.legs = [
      [-17, -52, 1, 0],
      [47, -52, 1, 3.4],
      [-26, -52, 0, 3.1],
      [38, -52, 0, 0.3],
    ].map(([x, y, far, ph]) => {
      const h = new THREE.Group(),
        k = new THREE.Group();
      h.position.set(x, -y, 0);
      k.position.set(0, -27, 0);
      this.g.add(h);
      h.add(k);
      put(L, far ? 1 : 8, far ? 0.66 : 1, k);
      put(U, far ? 2 : 9, far ? 0.66 : 1, h);
      return { h, k, ph, back: x > 0 };
    });
    this.tail = new THREE.Group();
    this.tail.position.set(58, 88, 0);
    this.g.add(this.tail);
    put(tailPic(), 3, 1, this.tail);
    this.body = put(bodyPic(), 5);
    // the neck is bent anew every frame
    const n = (this.n = 14),
      G = new THREE.BufferGeometry(),
      uv = [],
      ix = [];
    for (let i = 0; i <= n; i++) uv.push(0, i / n, 1, i / n);
    for (let i = 0; i < n; i++) {
      const a = i * 2;
      ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    G.setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + 1) * 6), 3));
    G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    G.setIndex(ix);
    this.neck = new THREE.Mesh(G, mat(neckFrag, { uDim: { value: 1 } }));
    this.neck.frustumCulled = false;
    this.neck.renderOrder = order + 10 * 1e-4;
    this.g.add(this.neck);
    const H = (this.head = new THREE.Group());
    this.g.add(H);
    const at = (P, x, y, o, dim, rot = 0, sc = 1) => {
      const q = new THREE.Group();
      q.position.set(x, y, 0);
      q.rotation.z = rot;
      q.scale.setScalar(sc);
      H.add(q);
      put(P, o, dim, q);
      return q;
    };
    at(ant, 0, 17, 6, 0.74, -0.24, 0.92);
    this.earB = at(ear, 2, 13, 7, 0.74, 0.5, 0.92);
    put(headPic(), 12, 1, H);
    this.lid = put(lidPic(), 13, 1, H);
    at(ant, -3, 17, 14, 1);
    this.earA = at(ear, 4, 11, 15, 1);
    this.k = -1;
    this.graze = 0;
    this.next = 3;
    this.eat = false;
    this.blink = 2;
    this.flick = 1.5;
    this.x = HOME[0];
    this.y = HOME[1];
    this.dir = 1;
    this.sc = 1;
  }
  hit(x, y) {
    const s = (this.size / 100) * this.sc;
    return Math.abs(x - this.x) < 74 * s && y < this.y + 8 && y > this.y - 172 * s;
  }
  tap(x, y) {
    if (!this.hit(x, y)) return false;
    if (this.k < 0) this.k = 0;
    else if (this.k > 2.4 && this.k < 9) this.flick = -1;
    return true;
  }
  update(t, dt, see) {
    this.g.visible = see;
    if (this.k >= 0) this.k += dt;
    if (!see && this.k < 0) return;
    const k = this.k;
    let lift = 0,
      step = 0,
      run = 0,
      alarm = 0,
      tilt = 0;
    // startled: freeze, three leaps to the pines, turn round and look, wait, then come back step by step
    if (k >= 0) {
      this.eat = false;
      this.next = t + 4;
      alarm = 1 - smooth(9, 10.5, k);
      const u = clamp((k - 0.5) / 1.65),
        w = clamp((k - 10.6) / 5.4);
      if (k < 10) {
        this.x = lerp(HOME[0], AWAY[0], u);
        this.y = lerp(HOME[1], AWAY[1], u);
        if (u > 0 && u < 1) {
          const v = (u * 3) % 1;
          lift = Math.sin(Math.PI * v) * 30;
          run = 1;
          tilt = -Math.cos(Math.PI * v) * 0.2;
        }
        this.dir = k > 2.7 ? -1 : 1;
        if (k > 0.05 && k < 0.45) lift = Math.sin(((k - 0.05) / 0.4) * Math.PI) * 7;
      } else {
        this.x = lerp(AWAY[0], HOME[0], w);
        this.y = lerp(AWAY[1], HOME[1], w);
        step = w > 0 && w < 1 ? 1 : 0;
        this.dir = w < 1 ? -1 : 1;
      }
      if (k > 16.4) {
        this.k = -1;
        this.next = t + 2;
      }
    } else if (t > this.next) {
      this.eat = !this.eat;
      this.next = t + (this.eat ? 5.5 : 5) + 3 * Math.abs(Math.sin(t * 1.7));
    }
    const p = (this.y - 600) / 341,
      br = Math.sin(t * 1.5),
      s = (this.size / 100) * (this.sc = lerp(1, 0.86, clamp((HOME[1] - this.y) / 52)));
    void p;
    this.turn = (this.turn ?? 1) + (this.dir - (this.turn ?? 1)) * Math.min(1, dt * 12);
    const sx = Math.abs(this.turn) < 0.12 ? 0.12 * Math.sign(this.turn || 1) : this.turn;
    this.g.scale.set(s * sx, s, 1);
    this.g.position.set(this.x, -this.y + lift * s, 0);
    this.g.rotation.z = tilt * Math.sign(sx) * -1;
    this.graze += ((this.eat ? 1 : 0) - this.graze) * Math.min(1, dt * (alarm ? 9 : 1.7));
    const g = this.graze,
      e = g * g * (3 - 2 * g);
    this.body.scale.y = 1 + 0.008 * br;
    // the neck: from the shoulder up to the head, or down to the grass
    const chew = e > 0.9 ? Math.sin(t * 7) * 1.2 : 0,
      look = 0.5 * Math.sin(t * 0.33) + 0.5 * Math.sin(t * 0.71 + 2),
      B = [-25, 78],
      M = [lerp(-40, -62, e), lerp(101, 76, e)],
      E = [lerp(-48 + look * 2.4, -73, e) - 8 * Math.sin(Math.PI * e), lerp(127 + br * 0.8 + alarm * 6, 27 + chew, e)],
      P = this.neck.geometry.attributes.position;
    let A = 0;
    for (let i = 0; i <= this.n; i++) {
      const u = i / this.n,
        a = (1 - u) * (1 - u),
        b = 2 * u * (1 - u),
        c = u * u,
        x = a * B[0] + b * M[0] + c * E[0],
        y = a * B[1] + b * M[1] + c * E[1],
        dx = (1 - u) * (M[0] - B[0]) + u * (E[0] - M[0]),
        dy = (1 - u) * (M[1] - B[1]) + u * (E[1] - M[1]),
        l = Math.hypot(dx, dy) || 1,
        r = lerp(17, 9.5, u);
      P.setXYZ(i * 2, x - (dy / l) * r, y + (dx / l) * r, 0);
      P.setXYZ(i * 2 + 1, x + (dy / l) * r, y - (dx / l) * r, 0);
      A = Math.atan2(dy, dx);
    }
    P.needsUpdate = true;
    void A;
    this.head.position.set(E[0] + 1, E[1], 0);
    this.head.rotation.z = lerp(0.05 + look * 0.07 - alarm * 0.1, 0.86 + chew * 0.03, e);
    // ears listen on their own, the tail flicks, the eyes blink
    if (t > this.flick + 0.5 || this.flick < 0) this.flick = t + (this.flick < 0 ? 0 : 1.2 + 3 * Math.abs(Math.sin(t * 2.3)));
    const f = t - this.flick,
      fl = f > 0 && f < 0.5 ? Math.sin(f * 25) * (1 - f / 0.5) : 0;
    this.earA.rotation.z = 0.12 + fl * 0.5 - alarm * 0.1 + 0.06 * Math.sin(t * 0.9);
    this.earB.rotation.z = 0.72 - fl * 0.3 + alarm * 0.3;
    this.tail.rotation.z = -0.1 + fl * 0.6 + alarm * 0.9 + 0.05 * Math.sin(t * 1.3);
    if (t > this.blink + 0.15) this.blink = t + 1.8 + 3 * Math.abs(Math.sin(t * 1.9));
    this.lid.visible = (t > this.blink || (e > 0.8 && t % 6 < 2)) && !alarm;
    for (const l of this.legs) {
      let a = 0,
        b = 0;
      if (step) {
        const h = t * 6.5 + l.ph;
        a = Math.sin(h) * 0.3;
        b = Math.max(0, Math.cos(h)) * 0.6;
      }
      if (run) {
        const v = lift / 30;
        a = (l.back ? 0.75 : -0.8) * v;
        b = (l.back ? 0.35 : 0.5) * v;
      }
      l.h.rotation.z = a;
      l.k.rotation.z = b;
    }
  }
}
