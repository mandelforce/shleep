// The meadow's trees with real foliage (bake page only): the approved kit trees, their round crowns grown over with painted
// leaves. Every leaf takes its colour from the crown beneath it, so shape, light and shade stay the kit's.
import { duskPixels } from '../night.js';
import { mk, rnd } from '../wilds.js';
export const PAD = 16; // extra room around the kit picture, in its units
export const KITS = {
  big: { box: [565.9, 70.775, 637.2, 548.98], foot: [889.3, 586, 112], leaf: 9.5 },
  left: { box: [15.26, 368.69, 358.48, 333.17], foot: [171.1, 672, 46], leaf: 7.4 },
  right: { box: [1208.54, 289.85, 343.92, 387.69], foot: [1332.5, 640, 62], leaf: 7.4 },
};
export async function leafTree(file) {
  const name = file.replace('-r', ''),
    K = KITS[name],
    im = new Image();
  im.src = '../../treekit/baked/' + file + '.webp';
  await im.decode();
  const k = im.width / K.box[2],
    w = im.width,
    h = im.height,
    p = Math.round(PAD * k),
    src = mk(w, h),
    sx = src.getContext('2d', { willReadFrequently: true });
  sx.drawImage(im, 0, 0);
  const I = sx.getImageData(0, 0, w, h),
    D = I.data,
    green = (i) => D[i + 1] > D[i] * 1.04 && D[i + 1] > D[i + 2] * 1.1,
    fx = (K.foot[0] - K.box[0]) * k,
    fy = (K.foot[1] - K.box[1]) * k;
  for (let y = Math.floor(fy - 34 * k); y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (D[i + 3] && (green(i) || D[i + 1] > D[i] * 0.98)) D[i + 3] = 0;
    } // the kit's own strip of grass goes
  for (let i = Math.floor(fy + 5 * k) * w * 4 + 3; i < D.length; i += 4) D[i] = 0;
  sx.putImageData(I, 0, 0);
  duskPixels(src);
  const c = mk(w + 2 * p, h + 2 * p),
    x = c.getContext('2d');
  x.drawImage(src, p, p);
  const R = rnd(name.length * 977 + 5),
    L = [],
    S = K.leaf * k,
    crown = (u, v) => {
      u = Math.round(u);
      v = Math.round(v);
      if (u < 0 || v < 0 || u >= w || v >= fy - 60 * k) return -1;
      const i = (v * w + u) * 4;
      return D[i + 3] > 200 && green(i) ? i : -1;
    };
  for (let gy = 0; gy < fy; gy += S * 0.62)
    for (let gx = 0; gx < w; gx += S * 0.62) {
      const u = gx + (R() - 0.5) * S * 1.1,
        v = gy + (R() - 0.5) * S * 1.1,
        a = R(),
        b = R(),
        q = R(),
        e = R(),
        i = crown(u, v);
      if (i < 0) continue;
      const lum = (D[i] * 0.4 + D[i + 1] * 0.6) / 255,
        t =
          (crown(u - S * 1.6, v - S * 1.9) < 0 ? 1 : 0) +
          (crown(u + S * 1.5, v) < 0 || crown(u - S * 1.5, v) < 0 || crown(u, v + S * 1.8) < 0 ? 1 : 0);
      if (q > 0.62 && !t) continue;
      L.push([v, u, i, a, b, t, e, lum]);
    }
  L.sort((p, q) => q[0] - p[0]); // the lower leaves first, the upper ones over them like shingles
  for (const [v, u, i, a, b, t, e, lum] of L) {
    const f = e < 0.34 ? 1.1 + a * 0.12 : e < 0.7 ? 0.98 + a * 0.08 : 0.8 + a * 0.08,
      warm = e < 0.34 ? 9 : 0,
      s = S * (0.62 + b * 0.5) * (t ? 1.1 : 1),
      ang = ((u - fx) / w) * 1.5 + (a - 0.5) * 1.5 + 1.5708;
    x.save();
    x.translate(u + p, v + p);
    x.rotate(ang);
    x.fillStyle = `rgb(${Math.min(255, D[i] * f + warm)},${Math.min(255, D[i + 1] * f + warm * 0.7)},${Math.min(255, D[i + 2] * f)})`;
    x.beginPath();
    x.moveTo(-s, 0);
    x.quadraticCurveTo(-s * 0.2, -s * 0.62, s, 0);
    x.quadraticCurveTo(-s * 0.2, s * 0.62, -s, 0);
    x.fill();
    if (e < 0.34 && lum > 0.4) {
      x.strokeStyle = 'rgba(255,255,200,.22)';
      x.lineWidth = s * 0.09;
      x.beginPath();
      x.moveTo(-s * 0.7, 0);
      x.lineTo(s * 0.7, 0);
      x.stroke();
    }
    x.restore();
  }
  // the foot sinks into grass
  const W = K.foot[2] * k;
  for (let i = 0; i < 210; i++) {
    const u = R() + R() - 1,
      X = p + fx + u * W * 1.25,
      Y = p + fy + (2 + R() * 7) * k * (1 - Math.abs(u) * 0.4),
      H = (9 + R() * 15) * k * (1.15 - Math.abs(u) * 0.5),
      l = (R() - 0.45) * H * 0.7,
      t = R(),
      bw = (1 + R()) * k;
    x.fillStyle = t < 0.35 ? '#a6dc3c' : t < 0.75 ? '#5fb93a' : '#2f9444';
    x.beginPath();
    x.moveTo(X - bw, Y);
    x.quadraticCurveTo(X - bw * 0.4, Y - H * 0.6, X + l, Y - H);
    x.quadraticCurveTo(X + bw, Y - H * 0.5, X + bw, Y);
    x.fill();
  }
  return c;
}
