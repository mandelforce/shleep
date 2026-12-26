// Sounds that go on: painted into short buffers once, when they are first needed, and then played round and round. That costs far less than
// building every cricket's chirp and every bubble anew. Each loop has a length of its own, so that together they never repeat.
import { ctx, dice } from './audio.js';

const TAU = Math.PI * 2;
// d = the samples, n = how many a second, R = dice, put(at, seconds, f(t, u)) adds one short event; what runs over the end goes on at the start
function loop(seconds, seed, paint, rate = 1) {
  const A = ctx(),
    n = Math.round(A.sampleRate * rate),
    N = Math.floor(seconds * n),
    b = A.createBuffer(1, N, n),
    d = b.getChannelData(0),
    put = (at, len, f) => {
      const i0 = Math.floor(at * n),
        m = Math.floor(len * n);
      for (let i = 0; i < m; i++) d[(i0 + i) % N] += f(i / n, i / m);
    };
  paint({ d, n, N, R: dice(seed), put });
  return b;
}
// noise without a seam: the end is faded into the beginning
function noise(d, R, step) {
  const N = d.length,
    F = Math.floor(N * 0.12),
    x = new Float32Array(N + F);
  for (let i = 0; i < N + F; i++) x[i] = step(R() * 2 - 1);
  for (let i = 0; i < N; i++) d[i] = i < F ? x[i] * Math.sqrt(i / F) + x[N + i] * Math.sqrt(1 - i / F) : x[i];
}
const cricket = (seed, len, f, gap) =>
  loop(len, seed, ({ R, put }) => {
    for (let t = 0.2; t < len - 1.4; t += gap * (0.85 + R() * 0.4)) {
      if (R() < 0.16) t += gap * 2.5; // it listens for a while
      const v = 0.5 + 0.5 * R();
      for (let k = 0; k < 3; k++)
        put(t + k * 0.052, 0.036, (s, u) => v * (0.6 + 0.2 * k) * Math.sin(Math.PI * u) ** 2 * Math.sin(TAU * f * s * (1 - 0.012 * u)));
    }
  });
const LOOPS = {
  // dark noise: wind, falling water, the grinding of the mill
  brown: () =>
    loop(7.3, 5, ({ d, R }) => {
      let l = 0;
      noise(d, R, (w) => (l = l * 0.985 + w * 0.015) * 9);
    }),
  // brighter noise: leaves, spray
  pink: () =>
    loop(5.9, 9, ({ d, R }) => {
      let a = 0,
        b = 0,
        c = 0;
      noise(d, R, (w) => {
        a = 0.997 * a + w * 0.03;
        b = 0.963 * b + w * 0.075;
        c = 0.57 * c + w * 0.27;
        return (a + b + c + w * 0.05) * 0.9;
      });
    }),
  cricket0: () => cricket(3, 9.1, 3920, 0.84),
  cricket1: () => cricket(17, 11.7, 3510, 1.02),
  cricket2: () => cricket(29, 13.3, 4260, 0.71),
  // waves on the shore: each rushes in, breaks and draws back over the stones
  sea: () =>
    loop(
      29,
      41,
      ({ R, put }) => {
        let l = 0,
          h = 0;
        for (const [at, len, v] of [
          [0, 9.5, 1],
          [7.6, 9, 0.7],
          [14.2, 10, 0.95],
          [22, 9, 0.8],
        ])
          put(at, len, (t, u) => {
            const rush = u < 0.36 ? Math.pow(u / 0.36, 2.2) : Math.pow(1 - (u - 0.36) / 0.64, 1.9),
              w = R() * 2 - 1;
            l += (w - l) * (0.03 + 0.24 * rush);
            h += (w - h) * 0.55;
            return v * (l * rush * 1.5 + (w - h) * 0.05 * (u > 0.36 ? rush * 1.6 : 0));
          });
      },
      0.5,
    ),
  // a brook: many small bubbles, each a drop of sound that rises
  brook: () =>
    loop(8.3, 13, ({ R, put }) => {
      for (let i = 0; i < 260; i++) {
        const f = 330 + 900 * R() * R(),
          len = 0.02 + 0.05 * R(),
          v = 0.05 + 0.4 * R() ** 4;
        put(R() * 8.3, len, (t, u) => v * Math.sin(Math.PI * Math.sqrt(u)) * Math.sin(TAU * f * t * (1 + 0.35 * u)));
      }
    }),
  fire: () =>
    loop(9.7, 23, ({ R, put }) => {
      let l = 0;
      put(0, 9.7, (t) => {
        l = l * 0.994 + (R() * 2 - 1) * 0.006;
        return l * 0.9 * (0.8 + 0.2 * Math.sin((TAU * t * 3) / 9.7));
      });
      for (let i = 0; i < 95; i++) {
        const at = R() * 9.7,
          v = 0.12 + 1.1 * R() ** 4,
          len = 0.004 + 0.016 * R(),
          f = 900 + 2600 * R();
        put(at, len, (t, u) => v * (1 - u) ** 3 * (0.6 * (R() * 2 - 1) + 0.5 * Math.sin(TAU * f * t)));
      }
    }),
  // wood on wood, and the stone turning on the grain
  mill: () =>
    loop(6, 31, ({ R, put }) => {
      let l = 0;
      put(0, 6, (t) => {
        l = l * 0.97 + (R() * 2 - 1) * 0.03;
        return l * 0.7 * (0.55 + 0.45 * Math.sin(TAU * t * 0.5) ** 2);
      });
      for (let i = 0; i < 16; i++) {
        const f = [190, 165, 178, 150][i % 4] * (0.98 + 0.04 * R()),
          v = i % 4 ? 0.26 : 0.42;
        put(i * 0.375, 0.13, (t) => v * Math.exp(-t * 42) * (Math.sin(TAU * f * t) + 0.5 * Math.sin(TAU * f * 2.76 * t)));
      }
      for (const [at, f] of [
        [1.1, 310],
        [4.2, 270],
      ])
        put(
          at,
          0.8,
          (t, u) =>
            0.045 * Math.sin(Math.PI * u) * Math.sign(Math.sin(TAU * f * t * (1 + 0.16 * u))) * (0.5 + 0.5 * Math.sin(TAU * 34 * t)),
        );
    }),
  drips: () =>
    loop(14.3, 37, ({ R, put }) => {
      for (let i = 0; i < 13; i++) {
        const f = 620 + 900 * R(),
          v = 0.12 + 0.4 * R() * R();
        put(R() * 14, 0.11, (t, u) => v * Math.exp(-t * 34) * Math.min(1, t * 900) * Math.sin(TAU * f * t * (1 + 0.5 * u)));
      }
    }),
  // the breath of someone asleep: in, a little rest, and out for longer
  breath: () =>
    loop(5.6, 43, ({ R, put }) => {
      let a = 0,
        b = 0;
      const air = (at, len, v, c) =>
        put(at, len, (t, u) => {
          a += (R() * 2 - 1 - a) * c;
          b += (a - b) * 0.02;
          return (a - b) * v * Math.sin(Math.PI * Math.pow(u, 0.75)) ** 2;
        });
      air(0.1, 1.9, 0.75, 0.16);
      air(2.5, 2.6, 1, 0.09);
    }),
};
const made = {};
export const buffer = (name) => (made[name] ??= LOOPS[name]());
