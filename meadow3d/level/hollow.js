// The cave as the player sees it: the painting (cave.js), the water falling past the way out, glow-worms, crystals that answer
// a tap, a lantern, and the two who live here: the old and wise hermit sheep and the pet frog. Loaded only when the player
// comes near the waterfall; while the player is inside, the world outside is not drawn.
import { chime, croaks, baa } from './sound.js';
import * as THREE from 'three';
import { LivingSheep } from '../sheeplife.js';
import { flyVert, flyFrag } from './shaders.js';
import { CW, CH, SPOT, GATE_IN } from './cave.js';
import { water } from './fall.js';
import { clamp, lerp, smooth } from './util.js';
export { clamp, lerp, smooth };

export const vert = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
export const picFrag = /* glsl */ `uniform sampler2D map; uniform float uA; varying vec2 vUv; void main(){ gl_FragColor = texture2D(map, vUv) * uA; }`;
export const glowFrag = /* glsl */ `uniform float uA; uniform vec3 uC; varying vec2 vUv; void main(){ float a = pow(max(0., 1. - length(vUv - .5) * 2.), 2.) * uA; gl_FragColor = vec4(uC * a, a); }`;
export const flatFrag = /* glsl */ `uniform vec4 uC; void main(){ gl_FragColor = vec4(uC.rgb * uC.a, uC.a); }`;
const steamFrag = /* glsl */ `uniform float uTime; varying vec2 vUv; void main(){ float x = (vUv.x - .5) * 2. + sin(vUv.y * 5. - uTime * 1.1) * .3 * vUv.y, a = smoothstep(.34, 0., abs(x)) * smoothstep(0., .15, vUv.y) * smoothstep(1., .3, vUv.y) * .34; gl_FragColor = vec4(vec3(.85, .94, 1.) * a, a); }`;
export const mat = (frag, u, add) =>
  new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    uniforms: u,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    premultipliedAlpha: true,
    side: THREE.DoubleSide,
    blending: add ? THREE.AdditiveBlending : THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
export const tex = (w, h, f) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.premultiplyAlpha = true;
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  return t;
};
// ---- the hermit's face: a long white beard, bushy brows, little round spectacles
const beard = () =>
  tex(280, 400, (q) => {
    const g = q.createLinearGradient(0, 0, 0, 390);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.6, '#e6edf8');
    g.addColorStop(1, '#b6c6e2');
    q.fillStyle = g;
    q.strokeStyle = '#7d8fb4';
    q.lineWidth = 6;
    q.lineJoin = 'round';
    q.beginPath();
    q.moveTo(26, 14);
    q.bezierCurveTo(8, 90, 22, 170, 62, 236);
    q.bezierCurveTo(76, 268, 78, 292, 96, 316);
    q.quadraticCurveTo(102, 300, 108, 308);
    q.bezierCurveTo(118, 350, 128, 372, 146, 394);
    q.bezierCurveTo(156, 366, 164, 344, 170, 312);
    q.quadraticCurveTo(180, 304, 184, 314);
    q.bezierCurveTo(200, 288, 204, 266, 220, 236);
    q.bezierCurveTo(258, 170, 272, 90, 254, 14);
    q.bezierCurveTo(230, 62, 190, 74, 140, 74);
    q.bezierCurveTo(90, 74, 50, 62, 26, 14);
    q.closePath();
    q.fill();
    q.stroke();
    q.strokeStyle = 'rgba(132,150,190,.62)';
    q.lineWidth = 4.5;
    q.lineCap = 'round';
    for (const [a, b, c, d, e, f] of [
      [62, 90, 60, 170, 94, 246],
      [98, 100, 96, 200, 122, 312],
      [140, 104, 136, 220, 146, 340],
      [182, 100, 186, 200, 164, 300],
      [218, 90, 222, 170, 190, 250],
    ]) {
      q.beginPath();
      q.moveTo(a, b);
      q.quadraticCurveTo(c, d, e, f);
      q.stroke();
    }
  });
const brow = () =>
  tex(130, 70, (q) => {
    q.fillStyle = '#ffffff';
    q.strokeStyle = '#7d8fb4';
    q.lineWidth = 5;
    q.lineJoin = 'round';
    q.beginPath();
    q.moveTo(8, 50);
    q.quadraticCurveTo(20, 12, 62, 10);
    q.quadraticCurveTo(108, 10, 124, 44);
    q.lineTo(108, 40);
    q.lineTo(104, 56);
    q.lineTo(86, 42);
    q.lineTo(76, 58);
    q.lineTo(60, 42);
    q.lineTo(46, 58);
    q.lineTo(34, 44);
    q.lineTo(22, 62);
    q.closePath();
    q.fill();
    q.stroke();
  });
const specs = () =>
  tex(300, 120, (q) => {
    q.strokeStyle = '#e8b64a';
    q.lineWidth = 9;
    for (const x of [88, 212]) {
      q.fillStyle = 'rgba(210,236,255,.16)';
      q.beginPath();
      q.arc(x, 60, 46, 0, 7);
      q.fill();
      q.stroke();
    }
    q.beginPath();
    q.moveTo(132, 52);
    q.quadraticCurveTo(150, 38, 168, 52);
    q.stroke();
  });
export const lantern = () =>
  tex(140, 230, (q) => {
    q.lineWidth = 7;
    q.strokeStyle = '#1b2650';
    q.beginPath();
    q.arc(70, 40, 34, Math.PI, 0);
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
export const flame = () =>
  tex(60, 100, (q) => {
    const g = q.createRadialGradient(30, 66, 2, 30, 60, 42);
    g.addColorStop(0, '#fffbe2');
    g.addColorStop(0.5, '#ffd45e');
    g.addColorStop(1, '#f08a2c');
    q.fillStyle = g;
    q.beginPath();
    q.moveTo(30, 6);
    q.bezierCurveTo(44, 36, 54, 52, 46, 76);
    q.quadraticCurveTo(30, 98, 14, 76);
    q.bezierCurveTo(6, 52, 20, 40, 30, 6);
    q.fill();
  });
// ---- the frog: a tree frog on its stone, painted like the moss and the wool: light from the upper left, warm belly, golden eyes.
// The throat and the lids are separate, so that it can breathe, croak and blink. Everything sits on a 520 x 460 sheet, feet at y 440.
const EDGE = 'rgba(16,74,62,.9)',
  TILT = -0.05,
  EYES = [
    [158, 98],
    [362, 98],
  ];
const gr = (q, x0, y0, x1, y1, L) => {
    const g = q.createLinearGradient(x0, y0, x1, y1);
    L.forEach(([t, k]) => g.addColorStop(t, k));
    return g;
  },
  ra = (q, x, y, r0, r1, L, X = x, Y = y) => {
    const g = q.createRadialGradient(x, y, r0, X, Y, r1);
    L.forEach(([t, k]) => g.addColorStop(t, k));
    return g;
  };
const SKIN = [
  [0, '#d2f28c'],
  [0.3, '#86d068'],
  [0.68, '#2f9a66'],
  [1, '#125a58'],
];
const headTurn = (q) => {
  q.translate(260, 200);
  q.rotate(TILT);
  q.translate(-260, -200);
};
// one part of the body: soft skin, a shadow inside its lower right edge, a gleam along the upper left one
const part = (q, path, fill, dark = 0.5, gleam = 0.6) => {
  q.save();
  q.beginPath();
  path(q);
  q.fillStyle = fill;
  q.fill();
  q.clip();
  q.lineWidth = 26;
  q.filter = 'blur(12px)';
  q.save();
  q.translate(-9, -11);
  q.strokeStyle = `rgba(6,50,66,${dark})`;
  q.beginPath();
  path(q);
  q.stroke();
  q.restore();
  q.filter = 'blur(4px)';
  q.lineWidth = 9;
  q.translate(6, 7);
  q.strokeStyle = `rgba(240,255,196,${gleam})`;
  q.globalCompositeOperation = 'soft-light';
  q.beginPath();
  path(q);
  q.stroke();
  q.restore();
  q.beginPath();
  path(q);
  q.lineWidth = 4;
  q.strokeStyle = EDGE;
  q.stroke();
};
const dots = (q, path, n, seed, box) => {
  let s = seed;
  const R = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  q.save();
  q.beginPath();
  path(q);
  q.clip();
  for (let i = 0; i < n; i++) {
    const x = box[0] + R() * box[2],
      y = box[1] + R() * box[3],
      r = 2 + R() * R() * 10;
    q.fillStyle = R() < 0.55 ? `rgba(14,92,72,${0.12 + R() * 0.16})` : `rgba(232,255,170,${0.14 + R() * 0.2})`;
    q.beginPath();
    q.ellipse(x, y, r * 1.2, r * 0.85, 0.3, 0, 7);
    q.fill();
  }
  q.restore();
};
const toes = (q, x, y, L, w = 9) => {
  q.lineCap = 'round';
  for (const pass of [0, 1])
    for (const [dx, dy] of L) {
      q.strokeStyle = pass ? '#57b266' : EDGE;
      q.lineWidth = w + (pass ? 0 : 7);
      q.beginPath();
      q.moveTo(x, y);
      q.quadraticCurveTo(x + dx * 0.5, y + dy * 0.3 - 3, x + dx, y + dy);
      q.stroke();
      q.fillStyle = pass
        ? ra(q, x + dx - 3, y + dy - 4, 1, 13, [
            [0, '#d8f59a'],
            [1, '#58b468'],
          ])
        : EDGE;
      q.beginPath();
      q.ellipse(x + dx, y + dy, pass ? 11 : 13.5, pass ? 8 : 10.5, 0, 0, 7);
      q.fill();
    }
};
const mir = (q, s, f) => {
  q.save();
  if (s > 0) {
    q.translate(520, 0);
    q.scale(-1, 1);
  }
  f(q);
  q.restore();
};
const HEAD = (q) => {
  q.moveTo(82, 178);
  q.bezierCurveTo(78, 138, 98, 122, 110, 100);
  q.bezierCurveTo(112, 38, 200, 34, 212, 88);
  q.quadraticCurveTo(260, 74, 308, 88);
  q.bezierCurveTo(320, 34, 408, 38, 410, 100);
  q.bezierCurveTo(422, 122, 442, 138, 438, 178);
  q.bezierCurveTo(432, 246, 350, 272, 260, 272);
  q.bezierCurveTo(170, 272, 88, 246, 82, 178);
  q.closePath();
};
const BODY = (q) => {
  q.moveTo(160, 226);
  q.bezierCurveTo(118, 300, 128, 404, 190, 432);
  q.quadraticCurveTo(260, 446, 330, 432);
  q.bezierCurveTo(392, 404, 402, 300, 360, 226);
  q.closePath();
};
const THIGH = (q) => {
  q.moveTo(150, 318);
  q.bezierCurveTo(92, 280, 34, 328, 46, 388);
  q.bezierCurveTo(54, 432, 128, 442, 172, 424);
  q.bezierCurveTo(202, 398, 190, 344, 150, 318);
  q.closePath();
};
const ARM = (q) => {
  q.moveTo(168, 268);
  q.bezierCurveTo(138, 306, 146, 356, 172, 392);
  q.quadraticCurveTo(178, 410, 172, 424);
  q.lineTo(206, 426);
  q.bezierCurveTo(214, 392, 206, 366, 208, 336);
  q.bezierCurveTo(212, 304, 206, 280, 194, 262);
  q.closePath();
};
const KICK = (q) => {
  q.moveTo(176, 330);
  q.bezierCurveTo(120, 318, 74, 336, 70, 366);
  q.bezierCurveTo(70, 392, 96, 398, 92, 424);
  q.lineTo(118, 428);
  q.bezierCurveTo(132, 398, 118, 384, 130, 376);
  q.bezierCurveTo(160, 384, 196, 384, 206, 366);
  q.closePath();
};
const frogBody = (air) =>
  tex(520, air ? 460 : 560, (q) => {
    q.lineJoin = 'round';
    if (!air) {
      q.save();
      q.filter = 'blur(9px)';
      q.fillStyle = 'rgba(4,28,44,.5)';
      q.beginPath();
      q.ellipse(262, 440, 128, 13, 0, 0, 7);
      q.fill();
      q.restore();
    }
    const skin = gr(q, 120, 60, 420, 440, SKIN),
      left = gr(q, 40, 290, 200, 440, SKIN),
      right = gr(q, 210, 290, 20, 450, [
        [0, '#7cc668'],
        [0.4, '#37a068'],
        [1, '#125a58'],
      ]);
    // hind legs: folded thighs with bands and long toes, or kicked out in the leap
    for (const s of [-1, 1])
      mir(q, s, (q) => {
        const T = air ? KICK : THIGH;
        if (air)
          toes(q, 104, 424, [
            [-46, 6],
            [-22, 20],
            [6, 22],
            [28, 12],
          ]);
        else {
          const foot = (q) => {
            q.moveTo(84, 402);
            q.bezierCurveTo(66, 430, 66, 458, 78, 484);
            q.quadraticCurveTo(94, 500, 112, 482);
            q.bezierCurveTo(126, 456, 136, 432, 142, 408);
            q.closePath();
          };
          toes(q, 94, 474, [
            [-30, 28],
            [-24, 54],
            [-2, 66],
            [20, 54],
          ]);
          part(q, foot, s < 0 ? left : right, 0.4, s < 0 ? 0.6 : 0.3);
        }
        part(q, T, s < 0 ? left : right, 0.5, s < 0 ? 0.8 : 0.3);
        dots(q, T, 34, 91 + s, [40, 300, 170, 130]);
        q.save();
        q.beginPath();
        T(q);
        q.clip();
        q.strokeStyle = 'rgba(14,92,76,.3)';
        q.lineWidth = 13;
        q.filter = 'blur(2px)';
        for (const [a, b] of [
          [60, 0],
          [98, -8],
          [138, 0],
        ]) {
          q.beginPath();
          q.moveTo(a, 306 + b);
          q.quadraticCurveTo(a + 24, 336 + b, a + 14, 372 + b);
          q.stroke();
        }
        q.restore();
      });
    part(q, BODY, skin, 0.45, 0.5);
    // the pale belly
    q.save();
    q.beginPath();
    BODY(q);
    q.clip();
    q.filter = 'blur(6px)';
    q.fillStyle = gr(q, 0, 250, 0, 440, [
      [0, '#fbf8d8'],
      [0.6, '#e9f0bd'],
      [1, '#a5cf92'],
    ]);
    q.beginPath();
    q.moveTo(182, 240);
    q.bezierCurveTo(170, 330, 184, 410, 232, 440);
    q.lineTo(288, 440);
    q.bezierCurveTo(336, 410, 350, 330, 338, 240);
    q.closePath();
    q.fill();
    q.fillStyle = 'rgba(16,72,70,.42)';
    q.beginPath();
    q.ellipse(260, 262, 120, 28, 0, 0, 7);
    q.fill();
    q.restore();
    // front legs with round pads
    for (const s of [-1, 1])
      mir(q, s, (q) => {
        if (air) {
          q.translate(150, 262);
          q.rotate(0.95);
          q.translate(-176, -268);
        }
        toes(
          q,
          188,
          420,
          [
            [-40, 10],
            [-18, 17],
            [8, 18],
            [30, 11],
          ],
          8,
        );
        part(
          q,
          ARM,
          s < 0
            ? gr(q, 140, 260, 216, 430, SKIN)
            : gr(q, 214, 260, 130, 440, [
                [0, '#7cc668'],
                [0.45, '#3ba268'],
                [1, '#175f5a'],
              ]),
          0.42,
          s < 0 ? 0.7 : 0.3,
        );
      });
    // the head: wide and flat, with the eyes standing up out of it
    q.save();
    headTurn(q);
    part(q, HEAD, gr(q, 110, 40, 400, 290, SKIN), 0.5, 0.9);
    dots(q, HEAD, 60, 17, [90, 100, 340, 110]);
    q.save();
    q.beginPath();
    HEAD(q);
    q.clip();
    q.filter = 'blur(7px)';
    q.fillStyle = gr(q, 0, 210, 0, 276, [
      [0, 'rgba(244,246,200,0)'],
      [0.5, 'rgba(244,246,200,.8)'],
      [1, 'rgba(206,226,160,.9)'],
    ]);
    q.beginPath();
    q.moveTo(92, 200);
    q.quadraticCurveTo(260, 268, 428, 200);
    q.lineTo(428, 300);
    q.lineTo(92, 300);
    q.fill();
    q.fillStyle = 'rgba(12,84,72,.34)';
    q.beginPath();
    q.ellipse(114, 168, 12, 34, 0.5, 0, 7);
    q.ellipse(406, 168, 12, 34, -0.5, 0, 7);
    q.fill();
    q.fillStyle = 'rgba(255,150,120,.36)';
    q.beginPath();
    q.ellipse(128, 196, 24, 13, 0.2, 0, 7);
    q.fill();
    q.beginPath();
    q.ellipse(392, 196, 24, 13, -0.2, 0, 7);
    q.fill();
    q.restore();
    EYES.forEach(([x, y], i) => {
      q.fillStyle = EDGE;
      q.beginPath();
      q.arc(x, y, 41, 0, 7);
      q.fill();
      q.fillStyle = ra(q, x, y + 8, 6, 40, [
        [0, '#fff0a0'],
        [0.55, '#ffc84a'],
        [0.86, '#d9862c'],
        [1, '#7a4a24'],
      ]);
      q.beginPath();
      q.arc(x, y, 37, 0, 7);
      q.fill();
      q.strokeStyle = 'rgba(140,76,24,.4)';
      q.lineWidth = 1.6;
      for (let a = 0; a < 6.28; a += 0.33) {
        q.beginPath();
        q.moveTo(x + Math.cos(a) * 25, y + Math.sin(a) * 20);
        q.lineTo(x + Math.cos(a) * 34, y + Math.sin(a) * 34);
        q.stroke();
      }
      q.fillStyle = '#0c1a30';
      q.beginPath();
      q.ellipse(x + (i ? -2 : 2), y + 2, 25, 18, 0, 0, 7);
      q.fill();
      q.fillStyle = 'rgba(86,170,210,.5)';
      q.beginPath();
      q.ellipse(x + 5, y + 11, 14, 5, 0, 0, 7);
      q.fill();
      q.fillStyle = '#fff';
      q.beginPath();
      q.ellipse(x - 11, y - 9, 9, 8, 0, 0, 7);
      q.fill();
      q.beginPath();
      q.arc(x + 13, y + 8, 3.6, 0, 7);
      q.fill();
      q.save();
      q.beginPath();
      q.arc(x, y, 41, 0, 7);
      q.clip();
      q.fillStyle = gr(q, 0, y - 44, 0, y - 14, [
        [0, '#a6dc74'],
        [1, '#4fae66'],
      ]);
      q.beginPath();
      q.moveTo(x - 50, y - 50);
      q.lineTo(x + 50, y - 50);
      q.lineTo(x + 50, y - 16);
      q.quadraticCurveTo(x, y - 40, x - 50, y - 16);
      q.fill();
      q.strokeStyle = EDGE;
      q.lineWidth = 4;
      q.beginPath();
      q.moveTo(x - 50, y - 16);
      q.quadraticCurveTo(x, y - 40, x + 50, y - 16);
      q.stroke();
      q.restore();
    });
    q.lineCap = 'round';
    q.strokeStyle = 'rgba(12,62,54,.92)';
    q.lineWidth = 5.5;
    q.beginPath();
    q.moveTo(112, 188);
    q.quadraticCurveTo(120, 202, 134, 206);
    q.quadraticCurveTo(260, 250, 386, 206);
    q.quadraticCurveTo(400, 202, 408, 188);
    q.stroke();
    q.fillStyle = 'rgba(12,62,54,.8)';
    for (const x of [244, 276]) {
      q.beginPath();
      q.ellipse(x, 158, 4, 3, x < 260 ? 0.5 : -0.5, 0, 7);
      q.fill();
    }
    q.restore();
  });
const frogLids = () =>
  tex(520, 460, (q) => {
    headTurn(q);
    for (const [x, y] of EYES) {
      q.fillStyle = ra(q, x - 14, y - 18, 4, 60, [
        [0, '#cdf08c'],
        [0.5, '#79c868'],
        [1, '#2f9264'],
      ]);
      q.beginPath();
      q.arc(x, y, 42, 0, 7);
      q.fill();
      q.strokeStyle = EDGE;
      q.lineWidth = 4;
      q.stroke();
      q.lineWidth = 5;
      q.lineCap = 'round';
      q.beginPath();
      q.moveTo(x - 32, y + 8);
      q.quadraticCurveTo(x, y + 30, x + 32, y + 8);
      q.stroke();
    }
  });
const frogThroat = () =>
  tex(240, 150, (q) => {
    q.fillStyle = ra(
      q,
      92,
      44,
      4,
      112,
      [
        [0, '#fffef0'],
        [0.55, '#f1f2c6'],
        [1, '#b4d49a'],
      ],
      120,
      70,
    );
    q.beginPath();
    q.ellipse(120, 72, 100, 64, 0, 0, 7);
    q.fill();
    q.strokeStyle = 'rgba(70,130,100,.65)';
    q.lineWidth = 4;
    q.stroke();
    q.fillStyle = 'rgba(255,255,255,.75)';
    q.beginPath();
    q.ellipse(84, 42, 22, 9, -0.35, 0, 7);
    q.fill();
  });

// send a new thing's picture to the graphics card and build its shader now, not when it is first seen
export const prep = (r, scene, cam) => {
  scene.traverse((o) => {
    if (!o.material || o.userData.sent) return;
    o.userData.sent = true;
    const u = o.material.uniforms,
      t = (u && u.map && u.map.value) || o.material.map;
    if (t && !t.isExternalTexture && !t.isRenderTargetTexture) r.initTexture(t);
  });
  r.compile(scene, cam);
};
export class Hollow {
  constructor(renderer, feeder, S, base) {
    Object.assign(this, { r: renderer, feeder, S, base });
    this.state = 0;
    this.on = false;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
    this.cx = 900;
    this.t = 0;
    this.vh = CH;
  }
  // near the waterfall: fetch the pictures and put the scene together, a little at a time
  load(px) {
    if (this.state) return;
    this.state = 1;
    this.px = px;
    const got = {},
      ok = (n) => (t) => {
        got[n] = t;
        if (got.cave0 && got.cave1) this.build(got);
      };
    for (const n of ['cave0', 'cave1'])
      this.feeder.load(this.base + 'level/tiles/' + n + '.webp', ok(n), () => {
        this.state = 0;
      });
  }
  // a piece per frame, so that putting the room together never holds up the view outside
  build(T) {
    this.feeder.jobs.push(this.steps(T));
  }
  *steps(T) {
    const S = this.S,
      sc = (this.scene = new THREE.Scene()),
      put = (w, h, m, x, y, o) => {
        const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
        q.position.set(x, -y, 0);
        q.renderOrder = o;
        sc.add(q);
        return q;
      },
      pic = (t, a = 1) => mat(picFrag, { map: { value: t }, uA: { value: a } }),
      glow = (x, y, w, h, c, a, o) => {
        const m = put(w, h, mat(glowFrag, { uA: { value: a }, uC: { value: new THREE.Vector3(...c) } }, true), x, y, o);
        m.userData = { a, ph: x * 0.7 };
        this.glows.push(m);
        return m;
      };
    this.glows = [];
    put(CW, CH, pic(T.cave0), CW / 2, CH / 2, 0);
    this.front = put(CW * 1.06, CH * 1.03, pic(T.cave1), CW / 2, CH / 2, 40);
    const g = GATE_IN;
    this.fall = water(S, g.w * 0.96, g.h * 0.94, [g.x, g.y - g.h - 60, g.y - 6], [g.w * 0.62, g.w * 0.64], 0, true);
    this.fall.position.set(g.x, -(g.y - g.h * 0.44), 0);
    this.fall.renderOrder = 1;
    sc.add(this.fall);
    this.fall.material.fragmentShader = this.fall.material.fragmentShader.replace(
      'gl_FragColor = vec4(c * a, a);',
      `{ float X = abs(vUv.x - .5) * 2., Y = vUv.y, L = Y < .62 ? X : length(vec2(X, (Y - .62) / .38)); a *= smoothstep(1., .74, L) * smoothstep(0., .07, Y) * .8; } gl_FragColor = vec4(c * a, a);`,
    );
    glow(g.x, g.y + 20, 620, 150, [0.5, 0.85, 0.95], 0.3, 2);
    this.gems = SPOT.crystals.map(([x, y, s]) => {
      const m = glow(x, y - 44 * s, 260 * s, 220 * s, [0.35, 0.85, 0.95], 0.34, 3);
      m.userData.hit = 0;
      m.userData.s = s;
      return m;
    });
    yield prep(this.r, sc, this.cam); // lantern on the crook, candle in the niche
    const [lx, ly] = SPOT.lantern;
    this.lamp = put(38, 62, pic(lantern()), lx, ly + 27, 6);
    this.lamp.geometry.translate(0, -27, 0);
    this.lamp.position.y = -ly;
    glow(lx, ly + 36, 190, 190, [1, 0.7, 0.28], 0.6, 6.1);
    glow(lx - 60, 800, 760, 190, [1, 0.66, 0.26], 0.2, 3);
    glow(lx - 40, ly + 90, 720, 560, [1, 0.62, 0.24], 0.15, 3.1);
    const [kx, ky] = SPOT.candle;
    this.fire = put(12, 22, pic(flame()), kx, ky - 6, 4);
    glow(kx, ky - 8, 260, 220, [1, 0.68, 0.28], 0.5, 4.1);
    this.steam = put(30, 74, mat(steamFrag, { uTime: S.uTime }), 1188, 722, 8);
    yield prep(this.r, sc, this.cam); // the hermit: paler wool, slow and calm, eyes half closed most of the time
    const size = 236,
      [hx, hy] = SPOT.hermit,
      q = (this.q = new LivingSheep({
        size,
        px: this.px,
        seed: 77,
        face: 0,
        leap: 0.05,
        calm: true,
        nap: false,
        look: {
          wide: 1.02,
          tall: 0.98,
          head: 1.06,
          eyes: [0.98, 0.98],
          ear: 0.95,
          earLen: 1.16,
          wool: [1.02, 1.08, 1.2],
          face: [0.98, 1, 1.06],
        },
        box: [-size * 0.7, size * 0.7, -size * 0.24, size * 1.06],
      }));
    yield;
    const add = (t, w, h, x, y, o, flip) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({
          map: t,
          transparent: true,
          premultipliedAlpha: true,
          depthTest: false,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      m.position.set(x, y, 120);
      if (flip) m.scale.x = -1;
      m.renderOrder = o;
      q.m.headG.add(m);
      return m;
    };
    this.beard = add(beard(), 100, 122, 0, -98, 6);
    this.beard.geometry.translate(0, -52, 0);
    this.beard.position.y = -30;
    const B = brow();
    this.brows = [add(B, 44, 23, -25, 66, 8), add(B, 44, 23, 25, 66, 8, true)];
    add(specs(), 96, 38, 0, 29, 7);
    this.hermit = put(q.w, q.h, pic(q.rt.texture), hx, hy - q.h / 2 + size * 0.24, 10);
    this.hermitY = this.hermit.position.y;
    yield;
    q.draw(this.r, null);
    yield prep(this.r, sc, this.cam); // the frog
    const f = (this.frog = new THREE.Group()),
      part = (t, w, h, x, y, o) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), pic(t));
        m.position.set(x, y, 0);
        m.renderOrder = o;
        f.add(m);
        return m;
      },
      k = 0.4;
    this.sit = part(frogBody(false), 260 * k, 280 * k, 0, 80 * k, 12);
    yield prep(this.r, sc, this.cam);
    this.fly = part(frogBody(true), 260 * k, 230 * k, 0, 105 * k, 12);
    yield prep(this.r, sc, this.cam);
    this.throat = part(frogThroat(), 120 * k, 75 * k, 0, 0, 12.1);
    this.throat.geometry.translate(0, -30 * k, 0);
    this.throat.position.y = 103 * k;
    this.lids = part(frogLids(), 260 * k, 230 * k, 0, 105 * k, 12.2);
    sc.add(f);
    this.home = [SPOT.frog[0], SPOT.frog[1] - 32];
    this.nest = [hx + 8, hy - size * 0.86];
    this.at = 0;
    this.hop = -1;
    this.croak = 2;
    this.blink = 1.5;
    yield prep(this.r, sc, this.cam); // motes and glow-worms that wake and fade
    const n = 46,
      G = new THREE.BufferGeometry(),
      R = (i, a) => {
        const v = Math.sin(i * 127.1 + a * 311.7) * 43758.5453;
        return v - Math.floor(v);
      };
    this.mote = Array.from({ length: n }, (_, i) => ({
      x: 300 + R(i, 1) * 1330,
      y: i < 30 ? 110 + R(i, 2) * 170 : 420 + R(i, 2) * 330,
      ph: R(i, 3) * 6.28,
      s: 0.3 + R(i, 4) * 0.6,
      up: i >= 30,
    }));
    G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    G.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(n), 1));
    this.motes = new THREE.Points(
      G,
      mat(flyFrag.replace(/}\s*$/, ' gl_FragColor.rgb = gl_FragColor.bgr * vec3(.8, 1., 1.); }'), { uPx: { value: 1 } }),
    );
    this.motes.material.vertexShader = flyVert;
    this.motes.frustumCulled = false;
    this.motes.renderOrder = 20;
    sc.add(this.motes);
    this.shade = put(CW * 2, CH * 2, mat(flatFrag, { uC: { value: new THREE.Vector4(0.015, 0.05, 0.13, 1) } }), CW / 2, CH / 2, 99);
    yield prep(this.r, sc, this.cam);
    this.state = 2;
  }
  enter() {
    this.on = true;
    this.t = 0;
    this.out = -1;
    this.cx = 934;
    this.v = 0;
    this.hello = 0;
  }
  leave() {
    if (this.on && this.out < 0) this.out = 0;
  }
  pan(dx) {
    this.cx -= dx;
    this.v = 0;
  }
  glide(v) {
    this.v = v;
  }
  size(asp) {
    const h = Math.min(CH, (CW * 0.985) / asp);
    return [h * asp, h];
  }
  tap(px, py, W, H) {
    const [w, h] = this.wh,
      x = this.cam.left + (px / W) * w,
      y = -this.cam.top + (py / H) * h,
      g = GATE_IN,
      near = (a, b, r) => Math.hypot(x - a, y - b) < r;
    if (Math.abs(x - g.x) < g.w * 0.62 && y > g.y - g.h - 40 && y < g.y + 30) {
      this.leave();
      return;
    }
    if (near(this.frog.position.x, -this.frog.position.y - 34, 66) && this.hop < 0) {
      this.hop = 0;
      croaks();
      return;
    }
    for (const m of this.gems)
      if (near(m.position.x, -m.position.y, 78 * m.userData.s + 14)) {
        m.userData.hit = 1;
        chime(this.gems.indexOf(m), 2);
        return;
      }
    const [hx, hy] = SPOT.hermit;
    if (Math.abs(x - hx) < 130 && y > hy - 250 && y < hy + 20) {
      this.hello = 3.4;
      baa(null, 67, 190);
      this.q.bleat();
    }
  }
  frame(t, dt, asp, W, H, dpr) {
    this.t += dt;
    if (this.out >= 0) {
      this.out += dt;
      if (this.out > 0.7) {
        this.on = false;
        this.onOut && this.onOut();
        return;
      }
    }
    const S = this.S,
      ease = smooth(0, 1.5, this.t),
      zoom = lerp(0.8, 1, ease) * (this.out >= 0 ? 1 - 0.14 * smooth(0, 0.7, this.out) : 1);
    this.shade.material.uniforms.uC.value.w = Math.max(1 - smooth(0.05, 0.75, this.t), this.out >= 0 ? smooth(0.1, 0.65, this.out) : 0);
    if (this.v) {
      this.cx += this.v * dt;
      this.v *= Math.exp(-dt * 3.2);
      if (Math.abs(this.v) < 4) this.v = 0;
    }
    let [w, h] = this.size(asp);
    this.cx = clamp(this.cx, w / 2 + 6, CW - w / 2 - 6);
    if (w > CW - 12) this.cx = CW / 2;
    w *= zoom;
    h *= zoom;
    this.wh = [w, h];
    const c = this.cam,
      bottom = lerp(CH, 700 + h / 2, (1 - ease) * 0.6),
      y1 = Math.min(CH, Math.max(h, bottom - (CH - h) * 0.12));
    c.left = this.cx - w / 2;
    c.right = this.cx + w / 2;
    c.top = -(y1 - h);
    c.bottom = -y1;
    c.updateProjectionMatrix();
    S.uTime.value = t;
    this.front.position.x = CW / 2 + (CW / 2 - this.cx) * 0.07;
    for (const m of this.glows) {
      const u = m.userData;
      u.hit = Math.max(0, (u.hit || 0) - dt * 0.45);
      m.material.uniforms.uA.value = u.a * (0.9 + 0.1 * Math.sin(t * (u.ph > 800 ? 5.3 : 0.9) + u.ph)) + u.hit * 0.75;
    }
    this.lamp.rotation.z = Math.sin(t * 1.1) * 0.045;
    this.fire.scale.set(1 + 0.08 * Math.sin(t * 11), 1 + 0.1 * Math.sin(t * 8.3 + 1), 1);
    // the hermit breathes, looks at the visitor over the spectacles when greeted, nods
    {
      const q = this.q;
      this.hello = Math.max(0, this.hello - dt);
      q.nextLook = 1e9;
      q.nextBlink = Math.max(q.nextBlink, 0);
      q.face = 0;
      q.update(t, dt);
      const wake = smooth(1.4, 2.1, this.t) * (1 - smooth(6, 6.6, this.t)),
        up = this.hello > 0 || wake > 0.5;
      if (!up) q.p.shut = Math.max(q.p.shut, t % 9 < 2.2 ? 1 : 0.6);
      q.p.look = up ? [0, 0.05] : [-0.25, -0.35];
      q.p.squash = 0.012 * Math.sin(t * 1.25);
      const nod = this.hello > 0 ? Math.sin((3.4 - this.hello) * 5) * smooth(0, 0.5, this.hello) * smooth(3.4, 3, this.hello) : 0;
      this.hermit.position.y = this.hermitY - Math.abs(nod) * 2.4;
      for (const b of this.brows) b.position.y = 66 + (up ? 6 : 0) + nod * 2;
      this.beard.rotation.z = Math.sin(t * 0.8) * 0.025 + nod * 0.03;
      if ((this.odd = !this.odd)) q.draw(this.r, [0.5, 0.8]);
    }
    // the frog sits, breathes, croaks; a tap sends it onto the hermit's back, another one home
    {
      const f = this.frog,
        A = this.at ? this.nest : this.home,
        B = this.at ? this.home : this.nest,
        bob = this.at ? Math.sin(t * 1.25) * 1.4 : 0;
      let air = false;
      if (this.hop >= 0) {
        this.hop += dt;
        const u = clamp((this.hop - 0.22) / 0.78);
        air = u > 0 && u < 1;
        f.position.set(lerp(A[0], B[0], u), -(lerp(A[1], B[1], u) - Math.sin(Math.PI * u) * 150), 0);
        f.scale.set(this.hop < 0.22 ? 1.1 : 0.96, this.hop < 0.22 ? 0.82 : 1.06, 1);
        if (u >= 1) {
          this.at = 1 - this.at;
          this.hop = -1;
          this.croak = t + 0.7;
          if (this.at) this.hello = 3;
        }
      } else {
        f.position.set(A[0], -A[1] + bob, 0);
        f.scale.set(1, 1 + 0.018 * Math.sin(t * 2.6), 1);
      }
      if (t > this.croak + 1.5) this.croak = t + 3 + 3 * Math.abs(Math.sin(t));
      const cr = t - this.croak,
        b = cr > 0 && cr < 1.3 ? Math.abs(Math.sin((cr / 1.3) * Math.PI * 3)) : 0;
      this.throat.visible = !air && b > 0.05;
      this.throat.scale.set(0.42 + b * 0.46, 0.36 + b * 0.5, 1);
      if (t > this.blink + 0.16) this.blink = t + 1.6 + 2.6 * Math.abs(Math.sin(t * 3.1));
      this.lids.visible = t > this.blink;
      this.sit.visible = !air;
      this.fly.visible = air;
    }
    {
      const P = this.motes.geometry.attributes.position,
        A = this.motes.geometry.attributes.aB;
      this.motes.material.uniforms.uPx.value = (H * dpr) / h;
      this.mote.forEach((m, i) => {
        P.setXYZ(i, m.x + Math.sin(t * 0.3 * m.s + m.ph) * (m.up ? 26 : 2), -(m.y + (m.up ? Math.sin(t * 0.4 * m.s + m.ph) * 22 : 0)), 0);
        A.setX(i, Math.max(0, Math.sin(t * m.s + m.ph)) * (m.up ? 0.4 : 0.55));
      });
      P.needsUpdate = A.needsUpdate = true;
    }
    this.r.render(this.scene, c);
  }
}
