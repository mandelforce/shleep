// The strand trunk builder (tools/strands.py + tools/paint.py data -> drawing-tool layers), shared by samples.js and elements.js
import { rng, uid, mix } from './engine.js';
const layer = (name, stage, extra) => Object.assign({ id: uid(), name, stage, visible: true, locked: false, opacity: 1, blend: 'source-over', clip: false, fade: { top: 0, bottom: 0 }, jit: {}, shapes: [] }, extra || {});

export function strandTrunk(data, soft, look, map) {
  // map: example px -> doc, { ox, oy, dx, dy, k }: doc = (dx + (x - ox) k, dy + (y - oy) k), widths x k (default = the oak's)
  look = look || 'Glaze'; const mp = Object.assign({ ox: 187, oy: 250, dx: 400, dy: 772, k: 1.9 }, map || {});
  const X = (x, y) => [Math.round((mp.dx + (x - mp.ox) * mp.k) * 10) / 10, Math.round((mp.dy + (y - mp.oy) * mp.k) * 10) / 10];
  const r1 = (v) => Math.round(v * 10) / 10, R = rng(23);
  const st = (fill, sf) => ({ fill, bands: [], gloss: [], fade: { top: 0, bottom: 0 }, opacity: 1, soft: sf });
  const sil = layer('Dark silhouette', 0, { shapes: data.sil.map((p) => ({ id: uid(), type: 'blob', pts: p.map(([x, y]) => X(x, y)), jit: {}, style: st({ kind: 'solid', c: data.back }, 0.5) })) });
  const names = { dark: ['Back strands', 0], shade: ['Shadow-side strands', 1], mid: ['Middle strands', 1], lit: ['Lit strands', 2] };
  const layers = [sil]; let cur = null, tier = null, under = data.back;
  const lum = (h) => { const n = parseInt(h.slice(1), 16); return 0.3 * (n >> 16) + 0.59 * (n >> 8 & 255) + 0.11 * (n & 255); };
  const lights = layer('Light glazes (overlay)', 2, { clip: 'stack', blend: 'overlay' }), shades = layer('Shade glazes (multiply)', 2, { clip: 'stack', blend: 'multiply' });
  const fillOf = (c0, c1, angle) => c0 === c1 ? { kind: 'solid', c: c0 } : { kind: 'linear', c0, c1, angle, a0: 1, a1: 1 };
  const stroke = (s, nodes, extra) => ({ id: uid(), name: s.name, type: 'stroke', pts: nodes.map(([x, y, w]) => [...X(x, y), r1(w * mp.k)]), taper: s.taper, caps: ['round', 'round'], jit: { p: 1 }, ...extra });
  for (const s of data.strands) {
    const streak = / streak$/.test(s.name) || / rim$/.test(s.name);
    if (!streak && s.tier !== tier) { tier = s.tier; const [n, stg] = names[tier] || [tier, 1]; cur = layer(n, stg, { clip: 'stack' }); layers.push(cur); }
    const op = s.op == null ? 1 : s.op, sf = soft != null ? soft : s.soft != null ? s.soft : streak ? 0.8 : 0.5;
    const tips = s.tips && (s.tips[0] > 0 || s.tips[1] > 0) ? { tips: { s: s.tips[0], e: s.tips[1], angle: s.angle } } : {};
    const base = () => stroke(s, s.nodes, { style: Object.assign(st(fillOf(s.c0, s.c1, s.angle), sf), { opacity: op }, tips) });
    if (!streak) {
      under = mix(s.c0, s.c1, 0.5);
      if (look === 'Storybook lines') cur.shapes.push(stroke(s, s.nodes.map(([x, y, w]) => [x, y, w + 2.4]), { style: st({ kind: 'solid', c: '#2e1517' }, 0.3) }));
      const sh = base(); if (look === 'Flat cel' || look === 'Storybook lines') sh.style.soft = 0.3; if (look === 'Soft blend') sh.style.soft = 1.4;
      cur.shapes.push(sh); continue;
    }
    if (look === 'Glaze') cur.shapes.push(base());
    else if (look === 'Soft blend') {          // airbrushed: wide soft edges, long faded tips
      const sh = base(); sh.style.soft = Math.min(5, sf * 2.6 + 1); sh.style.tips = { s: Math.max(0.38, s.tips ? s.tips[0] : 0), e: Math.max(0.38, s.tips ? s.tips[1] : 0), angle: s.angle };
      cur.shapes.push(sh);
    } else if (look === 'Flat cel' || look === 'Storybook lines') {   // opaque flat bands, the colour each glaze made over its strand
      const c0 = mix(under, s.c0, op), c1 = mix(under, s.c1, op);
      cur.shapes.push(stroke(s, s.nodes, { style: st(fillOf(c0, c1, s.angle), 0.3) }));
    } else if (look === 'Blend modes') {       // warm overlay for lights, violet multiply for shades (Procreate-style layer blends)
      const light = lum(mix(s.c0, s.c1, 0.5)) >= lum(under);
      (light ? lights : shades).shapes.push(stroke(s, s.nodes, { style: Object.assign(st({ kind: 'solid', c: light ? '#f9a64e' : '#6e4a78' }, sf), { opacity: Math.min(1, op * (light ? 0.42 : 0.45)) }, tips) }));
    } else if (look === 'Dry brush') {        // each glaze becomes 4 bristle marks of uneven length and strength
      const n = s.nodes.length;
      for (const k of [-0.62, -0.22, 0.2, 0.6]) {
        const nodes = s.nodes.map(([x, y, w], i) => {
          const a = s.nodes[Math.max(0, i - 1)], b = s.nodes[Math.min(n - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
          return [x - dy * k * w / 2, y + dx * k * w / 2, Math.max(0.8, w * 0.3)];
        });
        cur.shapes.push(stroke(s, nodes, { taper: [0.3, 0.3], style: Object.assign(st(fillOf(s.c0, s.c1, s.angle), 0.3), { opacity: Math.min(1, op * (0.55 + 0.55 * R())) },
          { tips: { s: 0.1 + 0.35 * R(), e: 0.1 + 0.35 * R(), angle: s.angle } }) }));
      }
    }
  }
  if (look === 'Blend modes') layers.push(shades, lights);
  return layers;
}
