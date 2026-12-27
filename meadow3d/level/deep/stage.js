// The two flat stages: behind the dial (Helpy) and HQ (the Kraken in a sheep's pelt).
import { THREE, W, H, clamp, lerp, smooth, art, GLOW, Sheet, sprite, picture, layer, track } from './kit.js';
import { Arm, headFrag, plainVert, premult } from './kraken.js';
const BP = track([
    [566, 780],
    [560, 560],
    [566, 340],
    [552, 60],
    [560, -60],
  ]),
  P9 = track([
    [-60, 1080],
    [90, 1010],
    [200, 930],
    [268, 830],
    [296, 730],
    [301, 640],
  ]);
export const BOOTH_ART = [
    'booth',
    'boothpipe',
    'frame',
    'bot_happy',
    'bot_happy2',
    'bot_stars',
    'bot_think',
    'bot_sorry',
    'bot_hold',
    'bell',
    'sign',
    'letter_k',
    'letter_s',
    'letter_h',
    'capout',
    'capin',
  ],
  HQ_ART = ['above', 'hqsky', 'hqpipe', 'hqpelt', 'hqcity', 'hqtrees'];
export class Booth extends Sheet {
  constructor() {
    super();
    const s = this.scene;
    this.t = 0;
    this.face = 'happy';
    this.pop = 1;
    this.wave = 0;
    this.talk = 0;
    this.sent = -1;
    this.got = -1;
    this.paper = 0;
    this.want = 0;
    this.ding = 0;
    this.shake = 0;
    layer(s, 'booth', 0);
    this.pipeCap = picture(s, 'capout', 4);
    picture(s, 'boothpipe', 5).at(W / 2, H / 2);
    this.bot = picture(s, 'bot_happy', 3);
    layer(s, 'frame', 6);
    {
      const c = document.createElement('canvas');
      c.width = 4;
      c.height = 128;
      const q = c.getContext('2d'),
        g = q.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, '#3e84ab');
      g.addColorStop(0.6, '#1d3f78');
      g.addColorStop(1, '#16305f');
      q.fillStyle = g;
      q.fillRect(0, 0, 4, 128);
      sprite(s, new THREE.CanvasTexture(c), 1520, 700, 5.9).at(580, 1148);
    } // the front of the counter, behind the words
    this.bell = picture(s, 'bell', 7);
    this.sign = picture(s, 'sign', 7);
    this.letter = picture(s, 'letter_k', 8);
    this.stars = Array.from({ length: 9 }, () => sprite(s, GLOW, 40, 40, 9, { add: true }).tint(0.6, 0.95, 1));
    this.starT = -1;
  }
  look(f) {
    if (f !== this.face) {
      this.face = f;
      this.pop = 0;
    }
  }
  update(dt) {
    const t = (this.t += dt),
      B = this.bot;
    this.pop = Math.min(1, this.pop + dt / 0.4);
    this.wave = Math.max(0, this.wave - dt);
    this.talk = Math.max(0, this.talk - dt);
    this.ding = Math.max(0, this.ding - dt);
    this.shake = Math.max(0, this.shake - dt);
    B.pic(art.tex['bot_' + (this.face === 'happy' && this.wave > 0 && (t * 3.4) % 1 < 0.5 ? 'happy2' : this.face)]);
    const e = 1 - Math.pow(1 - this.pop, 3),
      k = 1 + 0.07 * Math.sin(e * Math.PI) - (this.talk > 0 ? 0.008 * Math.abs(Math.sin(t * 17)) : 0),
      sy = k * (1 + 0.006 * Math.sin(t * 2.2)),
      r = 0.018 * Math.sin(t * 1.3) + (this.talk > 0 ? 0.015 * Math.sin(t * 7) : 0);
    const foot = 836 + (this.want ? 30 : 0);
    B.at(290 + Math.sin(r) * 260, foot - 288 * sy, r, 2 - sy, sy);
    const c = this.pipeCap;
    c.alpha(0);
    if (this.sent >= 0) {
      this.sent += dt / 1.5;
      const [x, y, a] = BP(Math.pow(clamp(this.sent), 1.8));
      c.pic(art.tex.capout).at(x, y, a, 1.4).alpha(1);
      if (this.sent > 1) this.sent = -1;
    }
    if (this.got >= 0) {
      this.got += dt / 1.3;
      const [x, y, a] = BP(1 - (1 - Math.pow(1 - clamp(this.got), 1.7)));
      c.pic(art.tex.capin).at(x, y, a, 1.4).alpha(1);
      if (this.got > 1) this.got = -1;
    }
    this.paper += ((this.want ? 1 : 0) - this.paper) * (1 - Math.exp(-dt * 7));
    const q = this.paper;
    this.letter
      .at(lerp(566, 290, q), lerp(720, 612, q), lerp(0.5, -0.025 + 0.008 * Math.sin(t), q), lerp(0.15, 1, q))
      .alpha(smooth(0.02, 0.2, q));
    this.bell.at(100, 684, 0.12 * this.ding * Math.sin(t * 50), 1 + 0.05 * this.ding);
    this.sign.at(232, 680, 0.05 * this.shake * Math.sin(t * 30), 1 + 0.12 * smooth(0, 0.3, this.shake));
    if (this.starT >= 0) {
      this.starT += dt;
      if (this.starT > 1.4) this.starT = -1;
    }
    this.stars.forEach((m, i) => {
      const n = this.starT;
      if (n < 0) return m.alpha(0);
      const a = (-Math.PI * (i + 0.5)) / 9,
        d = 170 * (1 - Math.exp(-n * 3));
      m.at(232 + Math.cos(a) * d, 670 + Math.sin(a) * d + n * n * 60, 0, 1).alpha(1 - n / 1.4);
    });
  }
  // what lies under a tap at (x, y)
  hit(x, y) {
    const near = (u, v, r) => Math.hypot(x - u, y - v) < r;
    return near(100, 688, 46)
      ? 'bell'
      : near(232, 680, 62)
        ? 'sign'
        : this.want && Math.abs(x - 290) < 190 && Math.abs(y - 612) < 190
          ? 'letter'
          : near(290, 480, 170)
            ? 'bot'
            : near(562, 400, 0) || (x > 510 && y < 700)
              ? 'pipe'
              : '';
  }
}
export class HQ extends Sheet {
  constructor() {
    super();
    const s = this.scene;
    this.t = 0;
    this.n = 0;
    this.lid = 0.22;
    this.lidWant = 0.22;
    this.mix = 0;
    this.lights = 0;
    this.look = [0, -0.6];
    this.sky = layer(s, 'hqsky', 0);
    this.above = layer(s, 'above', 40);
    this.S = { uIl: { value: 0.75 }, uTime: { value: 0 } };
    const spiral = (P, turn, r, n = 9, k = 0.86) => {
      const a = P[P.length - 2],
        b = P[P.length - 1];
      let h = Math.atan2(b[1] - a[1], b[0] - a[0]),
        [x, y] = b,
        z = 0,
        l = r;
      P = P.map(([p, q]) => [p, q, 0]);
      for (let i = 0; i < n; i++) {
        h += turn * 0.8;
        x += Math.cos(h) * l;
        y += Math.sin(h) * l;
        z += 1.5;
        l *= k;
        P.push([x, y, z]);
      }
      return P;
    };
    this.arms = [
      [
        78,
        690,
        22,
        1,
        [
          [90, -60],
          [30, -40],
          [-30, -60],
          [-66, -130],
          [-40, -200],
          [10, -196],
        ],
        [1, 26],
      ],
      [
        526,
        690,
        22,
        -1,
        [
          [-90, -60],
          [-30, -40],
          [30, -60],
          [64, -130],
          [40, -200],
          [-8, -196],
        ],
        [-1, 26],
      ],
      [
        130,
        730,
        24,
        -1,
        [
          [80, -70],
          [30, -20],
          [-30, 40],
          [-86, 40],
          [-110, -6],
        ],
        [1, 24],
      ],
      [
        474,
        730,
        24,
        1,
        [
          [-80, -70],
          [-30, -20],
          [30, 36],
          [84, 34],
          [104, -10],
        ],
        [-1, 24],
      ],
      [
        210,
        740,
        24,
        -1,
        [
          [30, -70],
          [10, 0],
          [-20, 70],
          [-70, 96],
          [-104, 66],
        ],
        [1, 20],
      ],
      [
        396,
        740,
        24,
        1,
        [
          [-30, -70],
          [-10, 0],
          [24, 66],
          [74, 88],
          [106, 56],
        ],
        [-1, 20],
      ],
      [
        270,
        740,
        23,
        -1,
        [
          [6, -70],
          [0, 0],
          [-14, 80],
          [-50, 118],
          [-84, 96],
        ],
        [1, 18],
      ],
      [
        336,
        740,
        23,
        1,
        [
          [-6, -70],
          [0, 0],
          [14, 84],
          [52, 120],
          [86, 96],
        ],
        [-1, 18],
      ],
    ].map(([x, y, wid, flip, p, c], i) => {
      const a = new Arm(s, { wid, order: 2 + i * 0.1, flip }, this.S, {}, null);
      a.at = { x, y: y + 9000 };
      a.p = spiral(p, ...c);
      a.wid = wid;
      return a;
    });
    this.pipeA = picture(s, 'hqpipe', 10, { grade: 1 }).at(W / 2, H / 2);
    this.caps = [0, 1, 2, 3].map(() => picture(s, 'capout', 9));
    this.headU = {
      ...this.S,
      uWater: { value: 9000 },
      uLid: { value: 0.22 },
      uSq: { value: 0 },
      uLook: { value: new THREE.Vector2(0, -0.6) },
      uClip: { value: new THREE.Vector4(301, 556, 171, 112) },
    };
    this.head = new THREE.Mesh(
      new THREE.PlaneGeometry(576, 576),
      premult(new THREE.ShaderMaterial({ vertexShader: plainVert, fragmentShader: headFrag, uniforms: this.headU })),
    );
    this.head.renderOrder = 12;
    this.head.position.set(301, -470, 0);
    s.add(this.head);
    this.pelt = picture(s, 'hqpelt', 13);
    layer(s, 'hqcity', 14, { grade: 1 });
    layer(s, 'hqtrees', 20, { grade: 1 });
    // the pipe again in front of the city, only its lower part
    const m = (this.pipeB = picture(s, 'hqpipe', 16, { grade: 1 }));
    {
      const g = (m.geometry = new THREE.PlaneGeometry(1, 1)),
        y0 = 800 / H,
        p = g.attributes.position,
        u = g.attributes.uv;
      for (let i = 0; i < 4; i++)
        if (p.getY(i) > 0) {
          p.setY(i, 0.5 - y0);
          u.setY(i, 1 - y0);
        }
      m.at(W / 2, H / 2);
    }
    this.capsB = [0, 1, 2, 3].map(() => picture(s, 'capout', 15));
    // a window in the city; somebody is still at work, or has forgotten the light
    this.lit = this.litNow = 0;
    this.win = [
      sprite(s, GLOW, 90, 90, 17, { add: true }).tint(1, 0.7, 0.3).at(401, 846),
      sprite(s, GLOW, 13, 17, 18, { add: true }).tint(1, 0.9, 0.6).at(401, 846),
    ];
    this.flies = Array.from({ length: 7 }, (_, i) => ({
      a: (i / 7) * Math.PI * 2,
      h: sprite(s, GLOW, 70, 70, 30, { add: true }).tint(1, 0.8, 0.3),
      c: sprite(s, GLOW, 22, 22, 31, { add: true }).tint(1, 0.96, 0.72),
      on: 1,
      flash: 0,
    }));
  }
  update(dt) {
    const t = (this.t += dt);
    this.S.uTime.value = t;
    this.lid += (this.lidWant - this.lid) * (1 - Math.exp(-dt * 1.6));
    this.headU.uLid.value = clamp(this.lid + 0.5 * Math.max(0, Math.sin(t * 0.7) * 30 - 29));
    const u = this.headU.uLook.value;
    u.x += (this.look[0] - u.x) * (1 - Math.exp(-dt * 3));
    u.y += (this.look[1] - u.y) * (1 - Math.exp(-dt * 3));
    this.above.alpha(1 - this.mix);
    this.litNow += (this.lit - this.litNow) * (1 - Math.exp(-dt * 5));
    this.win.forEach((w, i) => w.alpha(this.mix * this.litNow * (i ? 1 : 0.7)));
    if (this.mix <= 0) return;
    const br = 1 + 0.008 * Math.sin(t * 1.1),
      bob = Math.sin(t * 0.55) * 4;
    this.arms.forEach((a, i) =>
      a.set(
        a.p.map(([x, y, z], j) => {
          const k = j / a.p.length;
          return [
            x + Math.sin(t * 0.9 + i * 1.9 + k * 3) * 12 * k * k,
            y - 9000 + bob + Math.cos(t * 0.7 + i * 1.3 + k * 2) * 9 * k * k,
            z,
          ];
        }),
        null,
        0,
        1,
        a.wid,
        a.at,
      ),
    );
    this.head.position.y = -470 - bob;
    this.headU.uClip.value.y = 556 + bob;
    this.pelt.at(W / 2, H / 2 + bob, 0, br, 1 / br);
    this.caps.forEach((c, i) => {
      const q = (t * 0.075 + i / 4) % 1,
        [x, y, a] = P9(q),
        k = lerp(40, 17, q) / 30,
        al = smooth(1, 0.93, q);
      c.at(x, y, a, k).alpha(y < 830 ? al : 0);
      this.capsB[i].at(x, y, a, k).alpha(y >= 830 ? al : 0);
    });
    this.flies.forEach((f, i) => {
      const a = f.a + t * 0.28,
        r = 1 + 0.06 * Math.sin(t * 1.3 + i),
        x = 301 + Math.cos(a) * 275 * r,
        y = 330 + Math.sin(a) * 118 * r;
      f.flash = Math.max(0, f.flash - dt);
      const o = this.mix * (f.on * 0.8 + f.flash * 0.6);
      f.h.at(x, y, 0, 1 + f.flash).alpha(o * 0.7);
      f.c.at(x, y).alpha(o);
    });
  }
}
