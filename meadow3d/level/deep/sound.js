// All sound is made here, no files: the wood, steps, dying lights, the Kraken, and the hold music through a telephone.
let A,
  out,
  noise,
  wood,
  holdBus,
  holdTimer = 0,
  muted = false;
const V = 0.8;
export const start = () => {
  if (A) {
    A.resume?.();
    return;
  }
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return;
  A = new C();
  out = A.createGain();
  out.gain.value = muted ? 0 : V;
  const c = A.createDynamicsCompressor();
  out.connect(c).connect(A.destination);
  noise = A.createBuffer(1, A.sampleRate * 3, A.sampleRate);
  const d = noise.getChannelData(0);
  let s = 1,
    l = 0;
  for (let i = 0; i < d.length; i++) {
    s = (s * 16807) % 2147483647;
    l = l * 0.97 + (s / 1073741823 - 1) * 0.03;
    d[i] = l * 8;
  }
  bed();
};
export const mute = (m) => {
  muted = m;
  if (A) out.gain.setTargetAtTime(m ? 0 : V, A.currentTime, 0.05);
};
export const rest = (hidden) => {
  if (A) hidden ? A.suspend() : A.resume();
};
const tone = (f, t, d, v, type = 'sine', to = out, f2) => {
  const o = A.createOscillator(),
    g = A.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(to);
  o.start(t);
  o.stop(t + d + 0.05);
};
const hiss = (t, d, v, f, q = 1, f2, type = 'bandpass') => {
  const s = A.createBufferSource(),
    b = A.createBiquadFilter(),
    g = A.createGain();
  s.buffer = noise;
  s.loop = true;
  b.type = type;
  b.Q.value = q;
  b.frequency.setValueAtTime(f, t);
  if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + d * 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(b).connect(g).connect(out);
  s.start(t, (t * 7) % 2);
  s.stop(t + d + 0.05);
};
function bed() {
  wood = A.createGain();
  wood.gain.value = 0.0001;
  wood.connect(out);
  const s = A.createBufferSource(),
    f = A.createBiquadFilter(),
    g = A.createGain();
  s.buffer = noise;
  s.loop = true;
  f.type = 'lowpass';
  f.frequency.value = 420;
  g.gain.value = 0.16;
  s.connect(f).connect(g).connect(wood);
  s.start();
  for (const [q, v] of [
    [55, 0.09],
    [82.5, 0.05],
    [110.3, 0.03],
  ]) {
    const o = A.createOscillator(),
      h = A.createGain(),
      l = A.createOscillator(),
      m = A.createGain();
    o.frequency.value = q;
    h.gain.value = v;
    l.frequency.value = 0.05 + q / 2000;
    m.gain.value = v * 0.6;
    l.connect(m).connect(h.gain);
    o.connect(h).connect(wood);
    o.start();
    l.start();
  }
}
export const forest = (v, d = 1.5) => {
  if (A) wood.gain.setTargetAtTime(Math.max(0.0001, v), A.currentTime, d / 3);
};
const now =
  (f) =>
  (...a) => {
    if (A) f(A.currentTime + 0.01, ...a);
  };
export const step = now((t, i = 0) => {
  hiss(t, 0.13, 0.22, 260 + (i % 2) * 70, 0.8);
});
export const lightOut = now((t, i) => {
  const f = [987.8, 880, 784, 659.3, 587.3, 493.9, 440][i] || 440;
  tone(f, t + 0.9, 1.6, 0.12);
  tone(f * 2.01, t + 0.9, 0.7, 0.03);
  hiss(t + 0.85, 0.5, 0.05, 3200, 1.5, 900);
});
export const bloom = now((t) => {
  [659.3, 987.8, 1318.5].forEach((f, i) => tone(f, t + i * 0.07, 0.9, 0.06));
});
export const creak = now((t) => {
  tone(70, t, 2.6, 0.22, 'sine', out, 38);
  hiss(t, 2.2, 0.3, 160, 2, 70);
  for (let i = 0; i < 9; i++) tone(210 - i * 9, t + 0.2 + i * 0.19, 0.07, 0.05, 'triangle');
});
export const rumble = now((t, d = 6) => {
  tone(38, t, d, 0.42, 'sine', out, 52);
  tone(57, t, d, 0.16, 'triangle', out, 49);
  hiss(t, d, 0.5, 90, 0.7, 240, 'lowpass');
});
export const drip = now((t) => {
  tone(620, t, 0.12, 0.06, 'sine', out, 1500);
});
export const heart = now((t) => {
  tone(58, t, 0.2, 0.5, 'sine', out, 40);
  tone(52, t + 0.24, 0.24, 0.34, 'sine', out, 36);
});
export const snuff = now((t) => {
  hiss(t, 0.32, 0.6, 1800, 0.8, 200);
  tone(120, t, 0.35, 0.5, 'sine', out, 30);
});
export const cut = () => {
  if (A) {
    wood.gain.cancelScheduledValues(A.currentTime);
    wood.gain.setValueAtTime(0.0001, A.currentTime + 0.02);
  }
};
export const key = now((t, i) => {
  const L = [697, 770, 852, 941],
    R = [1209, 1336, 1477];
  tone(L[i % 4], t, 0.13, 0.07);
  tone(R[i % 3], t, 0.13, 0.07);
});
export const bell = now((t) => {
  for (const [f, v, d] of [
    [2093, 0.16, 1.3],
    [4186 * 1.01, 0.05, 0.6],
    [5600, 0.03, 0.3],
  ])
    tone(f, t, d, v);
});
export const blip = now((t, i) => {
  tone([620, 740, 830, 690, 930][i % 5], t, 0.045, 0.035, 'square');
});
export const whoosh = now((t, up) => {
  hiss(t, 1.1, 0.4, up ? 400 : 1900, 1.2, up ? 2200 : 350);
  tone(up ? 180 : 420, t + (up ? 0 : 1), 0.18, 0.2, 'sine', out, 90);
});
export const stars = now((t) => {
  [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(f, t + i * 0.09, 0.3, 0.07, 'triangle'));
});
export const count = now((t, i) => {
  const f = [440, 493.9, 587.3, 659.3, 784, 880, 987.8].reverse()[i];
  tone(f / 1, t, 2.2, 0.11);
  tone(f / 2, t, 2.6, 0.07);
});
// hold music: a small cheerful bossa, squeezed through a telephone line, forever
const CH = [
    [261.6, 329.6, 392, 493.9],
    [220, 261.6, 329.6, 392],
    [293.7, 349.2, 440, 523.3],
    [196, 246.9, 293.7, 349.2],
  ],
  MEL = [
    [0, 659],
    [1.5, 784],
    [2, 988],
    [3, 880],
    [4, 784],
    [5.5, 659],
    [6, 523],
    [8, 698],
    [9.5, 880],
    [10, 1047],
    [11, 988],
    [12, 784],
    [13.5, 587],
    [14, 494],
  ];
export function hold(v) {
  if (!A) return;
  if (!holdBus) {
    holdBus = A.createGain();
    holdBus.gain.value = 0.0001;
    const a = A.createBiquadFilter(),
      b = A.createBiquadFilter();
    a.type = 'highpass';
    a.frequency.value = 480;
    b.type = 'lowpass';
    b.frequency.value = 2300;
    holdBus.connect(a).connect(b).connect(out);
  }
  holdBus.gain.setTargetAtTime(Math.max(0.0001, v), A.currentTime, 0.5);
  if (v > 0 && !holdTimer) {
    const B = 0.43;
    let at = A.currentTime + 0.1;
    const bar = () => {
      CH.forEach((c, i) => {
        const t = at + i * 4 * B;
        tone(c[0] / 2, t, B * 1.4, 0.5, 'triangle', holdBus);
        tone(c[2] / 2, t + B * 2, B * 1.4, 0.4, 'triangle', holdBus);
        for (const q of [0, 1.5, 2.5, 3.5]) for (const f of c.slice(1)) tone(f, t + q * B, 0.2, 0.13, 'triangle', holdBus);
      });
      for (const [q, f] of MEL) tone(f, at + q * B, B * 1.1, 0.3, 'square', holdBus);
      at += 16 * B;
    };
    const tick = () => {
      if (at < A.currentTime + 3) {
        at = Math.max(at, A.currentTime + 0.05);
        bar();
      }
    };
    tick();
    holdTimer = setInterval(tick, 1000);
  }
  if (!(v > 0) && holdTimer) {
    clearInterval(holdTimer);
    holdTimer = 0;
  }
}
