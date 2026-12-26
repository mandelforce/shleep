// The shelf of rock the hut stands on (baking only): the mountain juts out here. A trodden top one can stand on, a broken edge, a face of
// chiselled planes under it that passes into the cliff, and plants where earth has gathered. From the way's bend to a little past the
// mountain's edge.
import { rnd, lerp, clamp, smooth, mix, vg, poly, N1, softly } from '../wilds.js';
import { warm } from '../night.js';
import { footGrass } from '../props.js';
import { colony, fringe } from '../colony.js';

const X0 = 9694,
  X1 = 10074,
  BACK = -754,
  N = 40;
const edge = Array.from({ length: N + 1 }, (_, i) => {
  const u = i / N;
  // the front bows toward the eye; both ends run back to the wall
  return [lerp(X0, X1, u), -708 - 26 * Math.pow(Math.abs(u * 2 - 1), 3.2) + 5 * (N1(u * 11 + 3) - 0.5), u];
});
const at = (u) => {
  const f = clamp(u) * N,
    i = Math.min(N - 1, Math.floor(f)),
    [a, b] = [edge[i], edge[i + 1]];
  return [lerp(a[0], b[0], f - i), lerp(a[1], b[1], f - i)];
};
export function shelf(c) {
  const R = rnd(7070),
    deep = (u) => (52 + 120 * Math.sin(Math.PI * Math.pow(u, 0.72))) * (0.5 + 0.95 * N1(u * 9 + 5.2)) * (1 - 0.5 * smooth(0.72, 1, u));
  warm(() => {
    // the shade it throws on the cliff below
    softly(c, [X0 - 20, -730, X1, -500], 12, (q) => {
      q.globalCompositeOperation = 'source-over';
      q.fillStyle = 'rgba(14,34,96,.3)';
      const L = edge.filter(([, , u]) => u > 0.04 && u < 0.86);
      poly(q, [...L.map(([x, y]) => [x, y]), ...L.map(([x, y, u]) => [x + 16, y + 20 + deep(u) * 0.8]).reverse()]);
      q.fill();
    });
    // the face: planes that break in the middle, light to the left, dark to the right, gone where they meet the cliff
    softly(c, [X0 - 10, -745, X1 + 10, -470], 0.25, (q) => {
      const cuts = [0];
      while (cuts[cuts.length - 1] < 1) cuts.push(cuts[cuts.length - 1] + 0.055 + R() * 0.075);
      cuts[cuts.length - 1] = 1;
      const V = cuts.map((u) => {
        const [x, y] = at(u),
          d = deep(u),
          m = 0.3 + 0.25 * R();
        return { x, y, mid: [x + (R() - 0.5) * 12 + (0.5 - u) * 8, y + d * m], end: [x + (0.5 - u) * d * 0.42 + (R() - 0.5) * 8, y + d] };
      });
      for (let i = 0; i < V.length - 1; i++) {
        const a = V[i],
          b = V[i + 1],
          t = clamp(cuts[i] * 0.62 + (R() - 0.35) * 0.5),
          tone = (k) => mix(mix('#c3d7f8', '#6f90d4', clamp(k * 2)), '#22418c', clamp(k * 2 - 1)),
          face = (P, y0, y1, k) => {
            q.fillStyle = q.strokeStyle = vg(q, [
              [y0, tone(clamp(k - 0.08))],
              [y1, tone(clamp(k + 0.22))],
            ]);
            q.lineWidth = 0.8;
            poly(q, P);
            q.fill();
            q.stroke();
          };
        face([[a.x, a.y], [b.x, b.y], b.mid, a.mid], a.y, a.mid[1], t);
        // the lower plane is broken once more, across
        if (R() < 0.5) {
          face([a.mid, b.mid, a.end], a.mid[1], a.end[1], clamp(t + 0.22));
          face([b.mid, b.end, a.end], a.mid[1], a.end[1], clamp(t + 0.38));
        } else {
          face([a.mid, b.mid, b.end], a.mid[1], a.end[1], clamp(t + 0.38));
          face([a.mid, b.end, a.end], a.mid[1], a.end[1], clamp(t + 0.24));
        }
        // the moon on its upright edge
        q.strokeStyle = `rgba(216,230,255,${0.5 - 0.3 * cuts[i]})`;
        q.lineWidth = 1;
        q.beginPath();
        q.moveTo(a.x, a.y + 3);
        q.lineTo(...a.mid);
        q.stroke();
      }
      // cracks and layers
      q.globalCompositeOperation = 'source-atop';
      for (let i = 0; i < 46; i++) {
        const [x, y] = at(R()),
          b = y + 6 + R() * 70,
          l = 6 + R() * 20;
        q.strokeStyle = R() < 0.65 ? 'rgba(22,42,104,.42)' : 'rgba(214,228,255,.3)';
        q.lineWidth = 0.6 + R() * 0.7;
        q.beginPath();
        q.moveTo(x, b);
        q.lineTo(x + l * 0.5, b + (R() - 0.4) * 4);
        q.lineTo(x + l, b + (R() - 0.3) * 5);
        q.stroke();
      }
      // its foot melts into the cliff
      q.globalCompositeOperation = 'destination-in';
      softly(q, [X0 - 60, -800, X1 + 60, -460], 15, (z) => {
        z.fillStyle = '#000';
        poly(z, [[X0 - 60, -800], [X1 + 60, -800], ...edge.map(([x, y, u]) => [x + (0.5 - u) * 10, y + 6 + deep(u) * 0.74]).reverse()]);
        z.fill();
      });
    });
  });
  // the top: short turf, trodden bare toward the edge
  const top = [
    [X0 + 4, BACK + 14],
    ...Array.from({ length: 9 }, (_, i) => [lerp(X0 + 26, X1 - 34, i / 8), BACK + 5 * N1(i * 1.3)]),
    [X1 - 6, BACK + 14],
  ];
  c.fillStyle = vg(c, [
    [BACK, '#2c7a4c'],
    [-722, '#4fa050'],
    [-706, '#68b655'],
  ]);
  poly(c, [...top, ...edge.map(([x, y]) => [x, y]).reverse()]);
  c.fill();
  warm(() => {
    for (let i = 0; i < 120; i++) {
      const u = 0.02 + R() * 0.95,
        [x, y] = at(u),
        b = y - 2 - R() * R() * 24;
      c.fillStyle = ['rgba(176,196,232,.5)', 'rgba(120,146,200,.5)', 'rgba(224,234,252,.5)'][i % 3];
      c.beginPath();
      c.ellipse(x, b, 1.5 + R() * 5, 0.7 + R() * 1.5, 0, 0, 7);
      c.fill();
    }
    // the edge itself: a worn lip of stone, bright above, dark below
    const lip = (d, w, col) => {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.lineJoin = c.lineCap = 'round';
      c.beginPath();
      edge.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y + d));
      c.stroke();
    };
    lip(3.4, 3, 'rgba(24,46,112,.7)');
    lip(0.8, 3.6, '#9db6e6');
    lip(-0.4, 1.3, '#e2ecff');
  });
  const L = edge.map(([x, y]) => [x, y]);
  // turf over the edge in some places, bare stone in others
  fringe(
    c,
    L,
    (i) => {
      const u = i / N;
      return 0.75 * smooth(0.55, 0.8, N1(u * 9.3 + 2.1)) * smooth(0.3, 0.42, u);
    },
    7071,
    { size: 6.5, hang: 0.7, high: 9 },
  );
  for (const [u, w, h, s] of [
    [0.93, 50, 19, 11],
    [0.6, 44, 0, 12],
  ]) {
    const [x, y] = at(u);
    colony(c, x, y - (h ? 5 : -2), w, 7080 + s, { rise: h, rock: false, slope: 0, hang: 0.6, bloom: 0.8 });
  }
  for (let i = 0; i < 26; i++) {
    const [x, y] = at(0.3 + R() * 0.68);
    footGrass(c, x, y - 3 - R() * 14, 12, 4 + R() * 6, 4, R);
  }
}
