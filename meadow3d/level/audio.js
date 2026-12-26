// The one place that makes sound: the level (sound.js) and the deep wood (deep/sound.js) both play through it.
// No sound files anywhere. A page may only make sound after a tap, so everything waits for wake().

let A = null,
  master,
  hush, // follows the player into sleep (see quiet)
  echo;
const VOLUME = 0.8;
export const ctx = () => A;
// call it from a tap or a key. given: an OfflineAudioContext, to look at the sound without hearing it
export function wake(given) {
  if (A) {
    if (A.state === 'suspended' && !document.hidden && !A.startRendering) A.resume();
    return A;
  }
  const C = window.AudioContext || window.webkitAudioContext;
  if (!given && !C) return null;
  A = given || new C();
  master = A.createGain();
  master.gain.value = VOLUME;
  const c = A.createDynamicsCompressor();
  c.threshold.value = -16;
  c.ratio.value = 5;
  hush = A.createGain();
  // the deepest rumble only wears loudspeakers out
  const low = A.createBiquadFilter();
  low.type = 'highpass';
  low.frequency.value = 55;
  hush.connect(low).connect(master).connect(c).connect(A.destination);
  // the open night answers softly: a tail of dying, darkening noise
  const n = Math.floor(A.sampleRate * 2.6),
    b = A.createBuffer(2, n, A.sampleRate),
    R = dice(77);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    let l = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n;
      l += (R() * 2 - 1 - l) * (0.5 - 0.42 * u);
      d[i] = l * Math.pow(1 - u, 3.2) * Math.min(1, i / 500);
    }
  }
  echo = A.createConvolver();
  echo.buffer = b;
  const g = A.createGain();
  g.gain.value = 0.55;
  echo.connect(g).connect(hush);
  return A;
}
export const dice = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
// a way out for one group of sounds; wet = how much of it echoes
export function bus(v = 1, wet = 0) {
  const g = A.createGain();
  g.gain.value = v;
  g.connect(hush);
  if (wet) {
    const w = A.createGain();
    w.gain.value = wet;
    g.connect(w).connect(echo);
  }
  return g;
}
// 1 = awake, 0 = nothing more to be heard
export const quiet = (v, t = 1) => {
  if (A) hush.gain.setTargetAtTime(v, A.currentTime, t);
};
document.addEventListener('visibilitychange', () => {
  if (!A || A.startRendering) return;
  if (document.hidden) A.suspend();
  else A.resume();
});
