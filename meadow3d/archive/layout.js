// Where everything sits in the meadow. Adapted from moonlight/scene.js layout(): same kits, same rules,
// plus what the three.js scene needs per item: depth (for parallax), sway (breeze), breathe (sheep).
// Scene units: height is always 1000, y grows downward, width W follows the screen.
import { rng } from './lib/engine.js';
import { hillKit, bushKit, grassKit, flowerKit, rockKit, cloudKit } from './lib/kits.js';
import { sheep, glowPlant, roundTree } from './lib/elements.js';

export const SCENE_H = 1000, HORIZON = 600;

let _id = 0; const id = () => 'm' + (++_id);
const layer = (name, shapes) => ({ id: id(), name, visible: true, opacity: 1, blend: 'source-over', clip: false, fade: { top: 0, bottom: 0 }, jit: {}, shapes });
const style = (fill, x) => Object.assign({ fill, bands: [], gloss: [], fade: { top: 0, bottom: 0 }, opacity: 1 }, x || {});
const linear = (stops, angle) => ({ kind: 'linear', c0: stops[0][1], c1: stops[stops.length - 1][1], angle, a0: 1, a1: 1, stops: stops.map(([t, c, a]) => [t, c, a == null ? 1 : a]) });
const blob = (pts, st) => ({ id: id(), type: 'blob', pts, style: st, jit: {} });

// a rolling ground band from a ridge function down past the bottom
function groundDoc(name, x0, x1, ridge, bottom, stops) {
  const pts = []; for (let x = x0; x <= x1; x += 24) pts.push([x, ridge(x)]);
  const r = pts[pts.length - 1], l = pts[0];
  const all = [pts[0], ...pts, r, [r[0], bottom], [r[0], bottom], [(r[0] + l[0]) / 2, bottom], [l[0], bottom], [l[0], bottom]];
  return { v: 1, name: name + ' ' + Math.round(x1 - x0), w: x1 - x0, h: SCENE_H, anchor: [0, 0], bg: '#000', stages: ['All'], layers: [layer(name, [blob(all, style(linear(stops, 90), { soft: 0.6 }))])] };
}

// M = extra margin on each side so parallax never shows an edge
export function layout(W, seed, M) {
  const R = rng(seed * 131 + 7), rr = (a, b) => a + (b - a) * R();
  const items = [], lights = [], mists = [];
  const put = (o) => { items.push(Object.assign({ depth: 0.5, sway: 0, breathe: 0, ph: rr(0, 6.28) }, o)); };
  const wave = (a, f, p) => (x) => a * Math.sin(x / W * Math.PI * 2 * f + p);
  const X0 = -M - 40, X1 = W + M + 40;

  // clouds drift; the scene moves them
  const nc = W > 1100 ? 3 : W > 700 ? 2 : 1;
  for (let i = 0; i < nc; i++) put({ doc: cloudKit(seed * 10 + i), x: W * (i + 0.5) / nc + rr(-60, 60), y: rr(250, 420), size: rr(0.36, 0.5), kind: 'cloud', depth: 0.05, drift: rr(5, 9) });

  // far hills on the horizon, with a teal band behind
  const farR = (x) => HORIZON + 4 + wave(7, 2.3, 1)(x);
  put({ doc: groundDoc('Far band', X0, X1, farR, SCENE_H + 20, [[0, '#3cba23'], [0.12, '#19975e'], [1, '#0b4a4a']]), x: 0, y: 0, size: 1, kind: 'band', depth: 0.12 });
  const hillW = 730 * 0.62, nh = Math.ceil((W + 2 * M) / (hillW * 0.75)) + 1;
  for (let i = 0; i < nh; i++) put({ doc: hillKit(seed * 7 + i), x: -M + (i - 0.3) * hillW * 0.75 + rr(-30, 30), y: HORIZON + 14, size: rr(0.55, 0.68), kind: 'hill', depth: 0.15 });
  mists.push({ at: items.length, y: HORIZON - 10, h: 120, depth: 0.2, density: 0.85, speed: 1, scale: 1 });

  // the meadow
  const midR = (x) => 622 + wave(22, 1.1, 0.8)(x) + wave(8, 2.7, 2)(x);
  put({ doc: groundDoc('Meadow', X0, X1, midR, SCENE_H + 20, [[0, '#a9ee1c'], [0.08, '#86db1b'], [0.3, '#3cba23'], [0.7, '#16a735'], [1, '#05903e']]), x: 0, y: 0, size: 1, kind: 'band', depth: 0.4 });
  const onMid = (x, d) => midR(x) + (d || 0);
  const treeX = W * rr(0.12, 0.24);
  put({ doc: roundTree(), x: treeX, y: onMid(treeX, 6), size: 0.36, kind: 'tree', depth: 0.42, sway: 5 });
  const nb = Math.max(2, Math.round(W / 420));
  for (let i = 0; i < nb; i++) { const x = W * (i + 0.6) / (nb + 0.4) + rr(-40, 40); if (Math.abs(x - treeX) < 120) continue; put({ doc: bushKit(seed * 13 + i, { kind: ['Puff', 'Cluster', 'Soft', 'Twin'][i % 4] }), x, y: onMid(x, 8), size: rr(0.26, 0.34), kind: 'bush', depth: 0.44, sway: 2.5 }); }
  const sx1 = W * rr(0.55, 0.7);
  put({ doc: sheep({ turn: -0.3 }), x: sx1, y: onMid(sx1, 22), size: 0.17, kind: 'sheep', depth: 0.46, breathe: 1 });
  const rx = W * rr(0.75, 0.88);
  put({ doc: rockKit(seed * 17 + 1), x: rx, y: onMid(rx, 30), size: 0.26, kind: 'rock', depth: 0.47 });
  for (let i = 0; i < Math.round(W / 300); i++) { const x = rr(0, W); put({ doc: flowerKit(seed * 19 + i), x, y: onMid(x, rr(30, 70)), size: 0.16, kind: 'flower', depth: 0.5, sway: 3 }); }

  // lanterns: glow plants without their baked halo (the scene draws the halo and the warm pool)
  const lantern = (x, y, h, lean, sz, depth) => {
    const d = glowPlant({ h, lean, seed: Math.floor(rr(1, 99)) }); d.layers = d.layers.filter((l) => l.name !== 'Halo'); d.name += ' · no halo';
    put({ doc: d, x, y, size: sz, kind: 'lantern', depth, sway: 4 });
    lights.push({ x: x + lean * h * 0.35 * sz, y: y - h * sz, r: 170 * sz / 0.5, a: 0.9, bulb: 34 * sz * 2.6, flick: rr(0, 6), depth, item: items.length - 1 });
  };
  const lx = W * rr(0.32, 0.45);
  lantern(lx, onMid(lx, 60), 300, -0.3, 0.45, 0.52);
  // a small pond in the dip between the meadow and the front band
  const px = W * rr(0.38, 0.55), pondR = { x: px, y: 768, rx: Math.min(175, W * 0.13), ry: 26, depth: 0.62, at: items.length };
  mists.push({ at: items.length, y: 700, h: 170, depth: 0.6, density: 0.7, speed: 1.4, scale: 0.8 });

  // front band, framing the view
  const frontR = (x) => 815 + wave(26, 0.8, 2.2)(x) + wave(8, 3.1, 0.3)(x);
  put({ doc: groundDoc('Front', X0, X1, frontR, SCENE_H + 30, [[0, '#4cc821'], [0.06, '#2fb92b'], [0.3, '#16a735'], [1, '#06603f']]), x: 0, y: 0, size: 1, kind: 'band', depth: 0.75 });
  const sx2 = W * (sx1 > W * 0.6 ? rr(0.18, 0.3) : rr(0.62, 0.75));
  put({ doc: sheep({ turn: 0.25 }), x: sx2, y: frontR(sx2) + 22, size: 0.27, kind: 'sheep', depth: 0.78, breathe: 1, focus: true });
  const lx2 = W * rr(0.82, 0.92);
  lantern(lx2, frontR(lx2) + 50, 330, 0.25, 0.55, 0.8);
  const ng = Math.round((W + 2 * M) / 170);
  for (let i = 0; i < ng; i++) { const x = -M + (i + rr(0.1, 0.9)) * (W + 2 * M) / ng; put({ doc: grassKit(seed * 23 + i), x, y: frontR(x) + rr(50, 110), size: rr(0.3, 0.4), kind: 'grass', depth: 0.9, sway: 7 }); }
  for (let i = 0; i < Math.round(W / 260); i++) { const x = rr(0, W); put({ doc: flowerKit(seed * 29 + i), x, y: frontR(x) + rr(60, 110), size: 0.26, kind: 'flower', depth: 0.92, sway: 5 }); }
  mists.push({ at: items.length, y: 930, h: 150, depth: 1, density: 0.45, speed: 2, scale: 0.6 });

  return { items, lights, mists, pond: pondR };
}
