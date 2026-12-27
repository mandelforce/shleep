// What is on The Client's desk, painted: in the first dream (dream.js), and at HQ, where the same desk stands (deep/study.js).
import * as THREE from 'three';
import { keep } from './keep.js';
// Two of the sentences the App says (shleep/content/dialogue/). The player has written them
export const SAID = {
  sorry: 'Your nightmare is important to us.',
  okay: 'Everything is okay and working as intended.',
};
export const canvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
};
export const texture = (c) => {
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
};
export const FONT = 'Fredoka, ui-rounded, system-ui, sans-serif';
export const HAND = 'Caveat, "Segoe Print", "Bradley Hand", cursive'; // how the player writes
export const mine = (t) => t.replaceAll('@name', keep.name || 'you');
// text that never gets wider than w
export const write = (x, text, px, py, size, w, font = FONT) => {
  x.font = `600 ${size}px ${font}`;
  x.font = `600 ${Math.min(size, (size * w) / x.measureText(text).width)}px ${font}`;
  x.fillText(text, px, py);
};
// the sign on the desk
export function sign() {
  const [c, x] = canvas(640, 150),
    g = x.createLinearGradient(0, 0, 640, 150);
  g.addColorStop(0, '#f4d48a');
  g.addColorStop(0.5, '#fff0c0');
  g.addColorStop(1, '#d9a95a');
  x.fillStyle = g;
  x.fillRect(0, 0, 640, 150);
  x.strokeStyle = '#7a5226';
  x.lineWidth = 7;
  x.strokeRect(13, 13, 614, 124);
  x.fillStyle = '#33205a';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  write(x, keep.name || 'Your name', 320, 80, 92, 560);
  return texture(c);
}
// the mug. With every claim denied there is one more mark on it, round and wet, as if something held it that has no hands
export function mugged(x, n) {
  x.fillStyle = '#dfe3f6';
  x.fillRect(0, 0, 1024, 330);
  for (let i = 0; i < n; i++) {
    const u = i / 9,
      r = 62 * (1 - 0.6 * u),
      px = 350 + 420 * u,
      py = 200 - 100 * u + 14 * Math.sin(u * 5) + (i % 2 ? -1.08 : 1.08) * r;
    x.fillStyle = 'rgba(120,70,150,.38)';
    x.strokeStyle = '#6b3b8c';
    x.lineWidth = 0.24 * r;
    x.beginPath();
    x.arc(px, py, r * 0.82, 0, 7);
    x.fill();
    x.stroke();
    x.fillStyle = '#4d2a70';
    x.beginPath();
    x.arc(px, py, r * 0.24, 0, 7);
    x.fill();
    x.strokeStyle = 'rgba(255,255,255,.8)';
    x.lineWidth = 0.1 * r;
    x.beginPath();
    x.arc(px, py, r * 0.62, 3.5, 4.7);
    x.stroke();
  }
}
