/* SNAPSHOT of night-meadow/scene.js (Dec 21 2026) for the three.js signature scene: adds moon o.outline and a few exports.

 * Night Meadow — every element of the scene drawn with the Canvas 2D API.
 * No images, no libraries. Exposes one global: window.Meadow
 *
 *   Meadow.drawScene(ctx, t, opts)        full composite (1672 x 941 design space)
 *   Meadow.drawSheep(ctx, options)        one sheep, see SHEEP OPTIONS below
 *   Meadow.drawTree / drawMoon / drawStars / drawCloudBank / drawVillage /
 *   drawHills / drawGrassTuft / drawLeaf / drawDaisy / drawFirefly /
 *   drawRock / drawFence / drawDialog     individual elements
 *
 * All positions are design-space pixels; scale the canvas with ctx.setTransform().
 */
(function (global) {
  'use strict';

  const W = 1672, H = 941;
  const TAU = Math.PI * 2;

  /* ================= helpers ================= */

  function rng(seed) {
    let s = (seed >>> 0) || 1;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function circle(ctx, x, y, r) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); }
  function ellipse(ctx, x, y, rx, ry, rot) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, TAU); }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // Quadratic curve with a width tapering from w0 to w1, as a filled outline.
  function taper(ctx, x0, y0, cx, cy, x1, y1, w0, w1, steps) {
    steps = steps || 18;
    const L = [], R = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, u = 1 - t;
      const x = u * u * x0 + 2 * u * t * cx + t * t * x1;
      const y = u * u * y0 + 2 * u * t * cy + t * t * y1;
      let dx = 2 * u * (cx - x0) + 2 * t * (x1 - cx);
      let dy = 2 * u * (cy - y0) + 2 * t * (y1 - cy);
      const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
      const w = (w0 + (w1 - w0) * t) / 2;
      L.push([x - dy * w, y + dx * w]); R.push([x + dy * w, y - dx * w]);
    }
    ctx.beginPath();
    ctx.moveTo(L[0][0], L[0][1]);
    for (const p of L) ctx.lineTo(p[0], p[1]);
    for (let i = R.length - 1; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]);
    ctx.closePath();
  }

  function glow(ctx, x, y, r, color, alpha) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save(); ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.fillStyle = g; ctx.beginPath(); circle(ctx, x, y, r); ctx.fill();
    ctx.restore();
  }

  function hex2rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function mix(a, b, k) {
    const A = hex2rgb(a), B = hex2rgb(b);
    return 'rgb(' + A.map(function (v, i) { return Math.round(v + (B[i] - v) * k); }).join(',') + ')';
  }
  // lighten (amt > 0) or darken (amt < 0) a #rrggbb colour
  function shade(hex, amt) {
    if (hex[0] !== '#' || hex.length !== 7) return hex;
    const n = parseInt(hex.slice(1), 16);
    const f = function (c) { return Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt); };
    const r = f(n >> 16), g = f((n >> 8) & 255), b = f(n & 255);
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }

  /* ================= lump clusters (tree canopies) =================
   * lumps: [[x, y, r], ...]. Drawn back-to-front by y, each casting a soft
   * shadow on what's behind it, lit from the top-left. Higher / further-left
   * lumps are lighter, like the painted reference.
   */
  // Slightly irregular round outline, so lumps read as painted, not as perfect circles.
  function lumpPath(ctx, x, y, r, seed) {
    const n = 64, p1 = seed * 1.7, p2 = seed * 3.1;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU;
      const rr = r * (1 + 0.006 * Math.sin(a * 6 + p1) + 0.004 * Math.sin(a * 10 + p2));
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
  }

  function devScale(ctx) { const T = ctx.getTransform(); return Math.hypot(T.a, T.b) || 1; }

  // Canopy, drawn like a vector illustration: one crisp silhouette, then each
  // leaf clump as a whole shape with a hard contact shadow, a shaded underside
  // and a lit cap stacked on top. No blur, so it stays sharp and fast.
  function drawLumps(ctx, lumps, pal, o) {
    o = Object.assign({ lightBias: 0 }, o);
    let minY = Infinity, maxY = -Infinity, minX = Infinity, maxX = -Infinity;
    lumps.forEach(function (l) {
      minY = Math.min(minY, l[1] - l[2]); maxY = Math.max(maxY, l[1] + l[2]);
      minX = Math.min(minX, l[0] - l[2]); maxX = Math.max(maxX, l[0] + l[2]);
    });
    const litOf = function (l) {
      const ky = (l[1] - minY) / (maxY - minY || 1), kx = (l[0] - minX) / (maxX - minX || 1);
      return l[3] != null ? Math.max(0.05, Math.min(1, l[3] + o.lightBias)) : Math.max(0.15, Math.min(1, 1.4 - ky * 0.75 - kx * 0.55 + o.lightBias));
    };
    // 1. silhouette in deep shade, slightly grown so the outline reads as a dark rim
    ctx.fillStyle = pal.deep; ctx.beginPath();
    lumps.forEach(function (l, i) { lumpPath(ctx, l[0], l[1], l[2] * 1.02, i + 1); }); ctx.fill();
    // back clumps first: darker (lower) ones, then the lit ones on top
    const order = lumps.map(function (l, i) { return [l, i, litOf(l)]; }).sort(function (a, b) { return a[2] - b[2] || b[0][1] - a[0][1]; });
    order.forEach(function (e) {
      const l = e[0], id = e[1] + 1, lit = e[2], x = l[0], y = l[1], r = l[2];
      // 2. hard contact shadow cast down-right onto what is behind
      ctx.fillStyle = ramp(pal, lit * 0.12); ctx.globalAlpha = 0.75;
      ctx.beginPath(); lumpPath(ctx, x + r * 0.06, y + r * 0.1, r * 1.0, id); ctx.fill();
      ctx.globalAlpha = 1;
      // 3. the clump body: lit top-left to shaded bottom-right
      const g = ctx.createLinearGradient(x - r * 0.45, y - r, x + r * 0.35, y + r);
      g.addColorStop(0, ramp(pal, Math.min(1, lit + 0.08)));
      g.addColorStop(0.55, ramp(pal, lit * 0.78));
      g.addColorStop(1, ramp(pal, lit * 0.45));
      ctx.fillStyle = g; ctx.beginPath(); lumpPath(ctx, x, y, r, id); ctx.fill();
      ctx.save(); ctx.beginPath(); lumpPath(ctx, x, y, r, id); ctx.clip();
      // 4. shaded underside: a big circle offset up-left leaves a crescent at the bottom
      ctx.fillStyle = ramp(pal, lit * 0.42); ctx.globalAlpha = 0.55;
      ctx.beginPath(); circle(ctx, x, y, r); ctx.fill();
      ctx.globalAlpha = 1; ctx.fillStyle = g;
      ctx.beginPath(); lumpPath(ctx, x - r * 0.1, y - r * 0.2, r * 0.98, id + 3); ctx.fill();
      // 5. lit cap near the top-left, and a small sheen
      ctx.fillStyle = ramp(pal, Math.min(1, lit + 0.15)); ctx.globalAlpha = 0.3 + lit * 0.35;
      ctx.beginPath(); ctx.ellipse(x - r * 0.2, y - r * 0.42, r * 0.58, r * 0.4, -0.35, 0, TAU); ctx.fill();
      ctx.fillStyle = ramp(pal, Math.min(1, lit + 0.3)); ctx.globalAlpha = 0.2 + lit * 0.3;
      ctx.beginPath(); ctx.ellipse(x - r * 0.33, y - r * 0.55, r * 0.26, r * 0.15, -0.5, 0, TAU); ctx.fill();
      ctx.restore();
    });
    ctx.globalAlpha = 1;
  }

  // Render something static once into an offscreen canvas at the current
  // device scale and reuse it every frame (keeps the animation cheap).
  const CACHE = new Map();
  function cached(ctx, key, bx, by, bw, bh, paint) {
    const k = devScale(ctx), id = key + '@' + k.toFixed(3);
    let c = CACHE.get(id);
    if (!c) {
      c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(Math.ceil(bw * k), Math.ceil(bh * k)) : document.createElement('canvas');
      c.width = Math.ceil(bw * k); c.height = Math.ceil(bh * k);
      const x = c.getContext('2d'); x.setTransform(k, 0, 0, k, -bx * k, -by * k);
      paint(x);
      if (CACHE.size > 80) CACHE.delete(CACHE.keys().next().value);
      CACHE.set(id, c);
    }
    ctx.drawImage(c, bx, by, bw, bh);
  }

  // 0 = deep shade, 0.2 = dark, 0.5 = mid, 1 = sunlit
  function ramp(pal, t) {
    t = Math.max(0, Math.min(1, t));
    if (t < 0.2) return mix(pal.deep, pal.dark, t / 0.2);
    if (t < 0.5) return mix(pal.dark, pal.mid, (t - 0.2) / 0.3);
    return mix(pal.mid, pal.light, (t - 0.5) / 0.5);
  }

  const LEAF = { light: '#cdee1a', mid: '#46b23a', dark: '#16834a', deep: '#0b5e48' };

  /* ================= sky ================= */

  function drawSky(ctx, w, h) {
    const g = ctx.createLinearGradient(0, 0, 0, h * 0.62);
    g.addColorStop(0, '#011a45');
    g.addColorStop(0.35, '#02255a');
    g.addColorStop(0.7, '#08387a');
    g.addColorStop(1, '#0f4e9a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }

  function drawSparkle(ctx, x, y, s, alpha) {
    ctx.save(); ctx.translate(x, y); ctx.globalAlpha = alpha == null ? 1 : alpha;
    glow(ctx, 0, 0, s * 1.5, 'rgba(200,220,255,0.28)');
    glow(ctx, 0, 0, s * 0.45, 'rgba(255,255,255,0.9)');
    const k = s * 0.045;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(k, -k, s, 0);
    ctx.quadraticCurveTo(k, k, 0, s);
    ctx.quadraticCurveTo(-k, k, -s, 0);
    ctx.quadraticCurveTo(-k, -k, 0, -s);
    ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.restore();
  }

  function drawStars(ctx, o) {
    o = Object.assign({ x: 0, y: 0, w: W, h: H * 0.6, count: 90, seed: 7, t: 0, sparkles: null }, o);
    const r = rng(o.seed);
    ctx.save(); ctx.fillStyle = '#fff';
    for (let i = 0; i < o.count; i++) {
      const x = o.x + r() * o.w, y = o.y + r() * o.h, s = 0.7 + r() * 1.5, ph = r() * TAU;
      ctx.globalAlpha = 0.5 + 0.5 * (0.5 + 0.5 * Math.sin(o.t * 1.6 + ph));
      ctx.beginPath(); circle(ctx, x, y, s); ctx.fill();
    }
    ctx.restore();
    (o.sparkles || []).forEach(function (p, i) {
      drawSparkle(ctx, p[0], p[1], p[2], 0.8 + 0.2 * Math.sin(o.t * 2 + i * 1.7));
    });
  }

  function drawMoon(ctx, o) {
    o = Object.assign({ x: 242, y: 153, r: 118, seed: 3 }, o);
    const x = o.x, y = o.y, r = o.r, m = r * 2.2;
    cached(ctx, 'moon:' + [x, y, r, o.seed, o.outline !== false], x - m, y - m, m * 2, m * 2, function (ctx) {
      glow(ctx, x, y, r * 2.4, 'rgba(140,165,225,0.3)');
      // halo hugging the rim: bright at the edge, fading out by 1.4 r
      const hg = ctx.createRadialGradient(x, y, r * 0.98, x, y, r * 1.4);
      hg.addColorStop(0, 'rgba(250,248,235,0.4)'); hg.addColorStop(0.3, 'rgba(215,225,240,0.2)'); hg.addColorStop(1, 'rgba(200,215,255,0)');
      ctx.fillStyle = hg; ctx.beginPath(); circle(ctx, x, y, r * 1.4); ctx.fill();
      ctx.save();
      ctx.beginPath(); circle(ctx, x, y, r);
      const g = ctx.createLinearGradient(x - r, y, x + r, y);
      g.addColorStop(0, '#c6d2ec'); g.addColorStop(0.35, '#ede7e4'); g.addColorStop(0.6, '#fcf2e0'); g.addColorStop(1, '#fef4e2');   // bright cream, cool on the shaded side
      ctx.fillStyle = g; ctx.fill(); ctx.clip();
      // soft blue "seas" on the shaded side, as radial gradients (no blur filter)
      [[-0.55, -0.15, 0.45], [-0.4, 0.42, 0.35], [-0.15, -0.45, 0.3], [-0.72, 0.25, 0.3]].forEach(function (s) {
        const sx = x + s[0] * r, sy = y + s[1] * r, sr = s[2] * r;
        const rg = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
        rg.addColorStop(0, 'rgba(118,148,205,0.42)'); rg.addColorStop(1, 'rgba(118,148,205,0)');
        ctx.fillStyle = rg; ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
      });
      // craters spread over the disc (golden-angle spiral, jittered): a shaded bowl with a lit lower-right rim
      const R = rng(o.seed);
      for (let i = 0; i < 26; i++) {
        const a = i * 2.39996 + R() * 0.6, d = Math.sqrt((i + 0.5) / 26) * r * 0.86;
        const cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d, cr = r * (0.03 + R() * 0.06);
        const warm = cx > x - r * 0.15;
        // soft-edged bowl (radial gradient, no blur filter) with a lighter floor
        const cg = ctx.createRadialGradient(cx, cy, cr * 0.35, cx, cy, cr * 1.25);
        const cc = warm ? '200,182,168' : '128,150,204';
        cg.addColorStop(0, 'rgba(' + cc + ',0.6)'); cg.addColorStop(0.7, 'rgba(' + cc + ',0.4)'); cg.addColorStop(1, 'rgba(' + cc + ',0)');
        ctx.fillStyle = cg; ctx.beginPath(); circle(ctx, cx, cy, cr * 1.25); ctx.fill();
        ctx.fillStyle = warm ? 'rgba(238,226,212,0.55)' : 'rgba(176,192,226,0.5)';
        ctx.beginPath(); circle(ctx, cx + cr * 0.2, cy + cr * 0.22, cr * 0.6); ctx.fill();
      }
      if (o.outline !== false) { ctx.lineWidth = r * 0.06; ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(x, y, r * 0.97, 0, TAU); ctx.stroke(); }
      ctx.restore();
    });
  }


  // Two-tone bank of round puffs filled down to `bottom`.
  function drawCloudBank(ctx, outer, o) {
    o = Object.assign({ inner: null, bottom: H, light: '#2b68be', dark: '#1c55a3', edge: 'rgba(90,150,235,0.35)' }, o);
    function layer(puffs, col) {
      ctx.fillStyle = col; ctx.beginPath();
      puffs.forEach(function (p) { circle(ctx, p[0], p[1], p[2]); ctx.rect(p[0] - p[2], p[1], p[2] * 2, o.bottom - p[1]); });
      ctx.fill();
    }
    layer(outer, o.light);
    ctx.save(); ctx.strokeStyle = o.edge; ctx.lineWidth = 3;
    outer.forEach(function (p) { ctx.beginPath(); ctx.arc(p[0], p[1], p[2] - 2, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); });
    ctx.restore();
    if (o.inner) {
      // crisp stepped shadow above the inner puffs, then the puffs themselves
      ctx.save(); ctx.globalAlpha = 0.18;
      [10, 5].forEach(function (d) { layer(o.inner.map(function (p) { return [p[0], p[1] - d, p[2] + d * 0.6]; }), 'rgb(10,35,95)'); });
      ctx.restore();
      layer(o.inner, o.dark);
    }
  }

  /* ================= distant village ================= */

  function drawHouse(ctx, x, y, w, h, roofH, wins, t) {
    ctx.save(); ctx.translate(x, y);
    const wg = ctx.createLinearGradient(0, -h, 0, 0);
    wg.addColorStop(0, '#26386c'); wg.addColorStop(1, '#1a2a56');
    ctx.fillStyle = wg; ctx.fillRect(0, -h, w, h);
    if (roofH) {
      ctx.beginPath(); ctx.moveTo(-6, -h + 2); ctx.lineTo(w / 2, -h - roofH); ctx.lineTo(w + 6, -h + 2); ctx.closePath();
      ctx.fillStyle = '#17244c'; ctx.fill();
      ctx.strokeStyle = 'rgba(120,165,235,0.55)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-6, -h + 2); ctx.lineTo(w / 2, -h - roofH); ctx.stroke();
    }
    (wins || []).forEach(function (wn, i) {
      const fl = 0.85 + 0.15 * Math.sin(t * 3 + i * 2.1 + x);
      glow(ctx, wn[0] + wn[2] / 2, wn[1] + wn[3] / 2, Math.max(wn[2], wn[3]) * 2.6, 'rgba(255,195,80,0.6)', fl);
      ctx.fillStyle = '#ffd659'; roundRect(ctx, wn[0], wn[1], wn[2], wn[3], 2); ctx.fill();
      ctx.fillStyle = '#c98a2a';
      ctx.fillRect(wn[0] + wn[2] / 2 - 1, wn[1], 2, wn[3]); ctx.fillRect(wn[0], wn[1] + wn[3] / 2 - 1, wn[2], 2);
    });
    ctx.restore();
  }

  function drawVillage(ctx, o) {
    o = Object.assign({ t: 0, x: 0, y: 0, scale: 1 }, o);
    const t = o.t;
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.scale, o.scale);
    drawHouse(ctx, 1170, 585, 46, 36, 24, [[10, -26, 11, 14], [27, -26, 11, 14]], t);
    drawHouse(ctx, 1206, 590, 80, 52, 36, [[14, -42, 14, 20], [46, -42, 14, 20]], t);
    drawHouse(ctx, 1448, 600, 56, 48, 28, [[10, -38, 13, 18], [32, -38, 13, 18]], t);
    drawHouse(ctx, 1510, 596, 66, 62, 44, [[14, -50, 13, 20], [38, -50, 13, 20], [26, -88, 10, 12]], t);
    drawHouse(ctx, 1583, 596, 48, 150, 0, [[14, -128, 12, 20], [14, -92, 12, 18], [28, -60, 10, 14]], t);
    ctx.beginPath(); ctx.moveTo(1576, 447); ctx.lineTo(1607, 420); ctx.lineTo(1638, 447); ctx.closePath();
    ctx.fillStyle = '#18254b'; ctx.fill();
    ctx.strokeStyle = 'rgba(110,150,220,0.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(1576, 447); ctx.lineTo(1607, 420); ctx.stroke();
    ctx.restore();
  }

  /* ================= ground ================= */

  function vgrad(ctx, y0, y1, stops) {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
    return g;
  }

  // pts: start [x,y], then [cx,cy,x,y] quadratic segments; closed along the bottom
  function hillPath(ctx, pts, bottom) {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.quadraticCurveTo(pts[i][0], pts[i][1], pts[i][2], pts[i][3]);
    const last = pts[pts.length - 1];
    ctx.lineTo(last[last.length - 2], bottom); ctx.lineTo(pts[0][0], bottom); ctx.closePath();
  }

  // bright blurred band along a crest, clipped inside the current path
  function rimLight(ctx, pts, color, width) {
    // three crisp stacked bands instead of a blur: cheap on phones, still soft-looking
    ctx.save(); ctx.clip(); ctx.lineCap = 'round';
    [1, 0.62, 0.3].forEach(function (k) {
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.quadraticCurveTo(pts[i][0], pts[i][1], pts[i][2], pts[i][3]);
      ctx.strokeStyle = color; ctx.globalAlpha = 0.4; ctx.lineWidth = width * k; ctx.stroke();
    });
    ctx.restore();
  }

  const FAR_L = [[0, 600], [150, 610, 340, 660]];
  const FAR_R1 = [[1120, 640], [1300, 570, 1672, 585]];
  const FAR_R2 = [[1380, 700], [1530, 600, 1672, 600]];
  const MAIN = [[0, 690], [180, 640, 420, 600], [640, 545, 860, 530], [1100, 530, 1350, 640], [1520, 700, 1672, 712]];
  const FRONT_L = [[0, 705], [200, 650, 420, 662], [640, 680, 820, 830]];
  const FORE = [[0, 790], [400, 740, 760, 790], [1100, 830, 1672, 760]];

  function drawFarHills(ctx) {
    hillPath(ctx, FAR_L, H); ctx.fillStyle = vgrad(ctx, 590, 700, [[0, '#0f6a76'], [1, '#0a4f5c']]); ctx.fill();
    hillPath(ctx, FAR_R1, H); ctx.fillStyle = vgrad(ctx, 570, 700, [[0, '#1a7a68'], [1, '#0e5a50']]); ctx.fill();
  }
  function drawRightHill(ctx) {
    hillPath(ctx, FAR_R2, H); ctx.fillStyle = vgrad(ctx, 600, 720, [[0, '#228b78'], [1, '#126a58']]); ctx.fill();
    hillPath(ctx, FAR_R2, H); rimLight(ctx, FAR_R2, 'rgba(90,200,160,0.5)', 14);
    hillTexture(ctx, FAR_R2, 43, { x0: 1380, x1: W, strokes: 4, blades: 20, depth: 120, light: 'rgba(120,220,170,', dark: 'rgba(5,60,50,' });
  }
  // crest height at x for a hill outline
  function crestAt(pts, x) {
    let px = pts[0][0], py = pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i];
      for (let k = 1; k <= 24; k++) {
        const t = k / 24, u = 1 - t;
        const qx = u * u * px + 2 * u * t * p[0] + t * t * p[2], qy = u * u * py + 2 * u * t * p[1] + t * t * p[3];
        if (qx >= x) return qy;
      }
      px = p[2]; py = p[3];
    }
    return py;
  }

  // Painted texture inside a hill: sweeping light and shade strokes that follow
  // the crest, and small grass hatching.
  function hillTexture(ctx, pts, seed, o) {
    o = Object.assign({ x0: 0, x1: W, light: 'rgba(225,255,80,', dark: 'rgba(8,95,45,', strokes: 26, blades: 220, depth: 300 }, o);
    const R = rng(seed);
    ctx.save(); hillPath(ctx, pts, H); ctx.clip();
    ctx.lineCap = 'round';
    for (let i = 0; i < o.strokes; i++) {
      const lightOne = i % 2 === 0;
      const d = lightOne ? 12 + R() * o.depth * 0.35 : 50 + R() * o.depth;
      const len = 120 + R() * 320, xs = o.x0 + R() * (o.x1 - o.x0) - len / 2;
      ctx.strokeStyle = (lightOne ? o.light : o.dark) + (lightOne ? 0.16 + R() * 0.16 : 0.12 + R() * 0.12) + ')';
      ctx.lineWidth = lightOne ? 5 + R() * 12 : 10 + R() * 24;
      // a crisp swoosh: thick in the middle, pointed at both ends, following the crest
      const hw = ctx.lineWidth / 2, top = [], bot = [];
      for (let k = 0; k <= 16; k++) {
        const x = xs + (k / 16) * len, y = crestAt(pts, x) + d + Math.sin(k / 16 * Math.PI) * -6, w = hw * Math.sin(k / 16 * Math.PI);
        top.push([x, y - w]); bot.push([x, y + w]);
      }
      ctx.fillStyle = ctx.strokeStyle; ctx.beginPath(); ctx.moveTo(top[0][0], top[0][1]);
      top.forEach(function (q) { ctx.lineTo(q[0], q[1]); });
      for (let k = bot.length - 1; k >= 0; k--) ctx.lineTo(bot[k][0], bot[k][1]);
      ctx.fill();
    }
    for (let i = 0; i < o.blades; i++) {
      const x = o.x0 + R() * (o.x1 - o.x0), d = 8 + Math.pow(R(), 1.6) * o.depth;
      const y = crestAt(pts, x) + d, h = 6 + R() * 12 + d * 0.03, lean = (R() - 0.5) * h * 0.8;
      ctx.fillStyle = R() < 0.5 ? o.light + (0.25 + R() * 0.25) + ')' : o.dark + (0.22 + R() * 0.25) + ')';
      taper(ctx, x, y, x + lean * 0.3, y - h * 0.6, x + lean, y - h, 3 + h * 0.12, 0.4, 6); ctx.fill();
    }
    ctx.restore();
  }

  function drawMainHill(ctx) { cached(ctx, 'mainhill', 0, 470, W, H - 470, paintMainHill); }
  function paintMainHill(ctx) {
    hillPath(ctx, MAIN, H);
    ctx.fillStyle = vgrad(ctx, 520, H, [[0, '#c2e618'], [0.12, '#8fd422'], [0.35, '#4cb52c'], [0.6, '#1f9238'], [1, '#0b7048']]);
    ctx.fill();
    hillPath(ctx, MAIN, H); rimLight(ctx, MAIN, 'rgba(215,245,40,0.85)', 50);
    hillTexture(ctx, MAIN, 41, { x0: 380, x1: W, strokes: 34, blades: 120 });
    hillPath(ctx, FRONT_L, H); ctx.fillStyle = vgrad(ctx, 650, 820, [[0, '#a4dc1e'], [0.4, '#5cbd2a'], [1, '#228e3a']]); ctx.fill();
    hillPath(ctx, FRONT_L, H); rimLight(ctx, FRONT_L, 'rgba(215,245,40,0.7)', 36);
    hillTexture(ctx, FRONT_L, 42, { x0: 0, x1: 760, strokes: 16, blades: 60, depth: 160 });
  }
  function drawForeground(ctx) {
    hillPath(ctx, FORE, H);
    ctx.fillStyle = vgrad(ctx, 740, H, [[0, 'rgba(28,140,60,0)'], [0.18, 'rgba(20,128,64,0.8)'], [0.5, '#0b6e52'], [1, '#06624e']]);
    ctx.fill();
    hillTexture(ctx, FORE, 44, { strokes: 14, blades: 80, depth: 150, light: 'rgba(90,200,90,', dark: 'rgba(3,70,55,' });
  }
  function drawHills(ctx) { drawFarHills(ctx); drawRightHill(ctx); drawMainHill(ctx); drawForeground(ctx); }

  /* ================= trees =================
   * o.x,o.y = trunk base. Everything else is local to that point (before scale).
   *   trunk: { h, w0, w1, lean }        main trunk
   *   limbs: [[x1,y1, cx,cy, width]]    branches from the trunk top
   *   lumps: [[x,y,r]]                  canopy; else generated from canopy {cx,cy,rx,ry,n}
   */
  function drawTree(ctx, o) {
    o = Object.assign({ x: 0, y: 0, scale: 1 }, o);
    if (o.cache === false) return paintTree(ctx, o);
    const lumps = o.lumps || [], w = (o.trunk && o.trunk.w0) || 110;
    let x0 = -w * 1.2, x1 = w * 1.2, y0 = -260, y1 = 30;
    lumps.forEach(function (l) { x0 = Math.min(x0, l[0] - l[2] * 1.2); x1 = Math.max(x1, l[0] + l[2] * 1.2); y0 = Math.min(y0, l[1] - l[2] * 1.2); });
    (o.limbs || []).forEach(function (b) { const ex = b.length >= 8 ? b[4] : b[0], ey = b.length >= 8 ? b[5] : b[1]; x0 = Math.min(x0, ex - 30); x1 = Math.max(x1, ex + 30); y0 = Math.min(y0, ey - 30); });
    if (!o.lumps) { x0 -= 400; x1 += 400; y0 -= 500; }
    const key = 'tree:' + JSON.stringify([o.lumps, o.limbs, o.trunk, o.bark, o.canopy, o.seed, o.lean, o.lightBias, o.pal]);
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.scale, o.scale);
    cached(ctx, key, x0, y0, x1 - x0, y1 - y0, function (c) { paintTree(c, Object.assign({}, o, { x: 0, y: 0, scale: 1 })); });
    ctx.restore();
  }

  function paintTree(ctx, o) {
    o = Object.assign({ x: 0, y: 0, scale: 1, seed: 1, lean: 0, trunk: null, limbs: null, lumps: null, canopy: null,
      bark: ['#d0752a', '#a1501f', '#5e2f2c'], pal: LEAF, roots: true }, o);
    const R = rng(o.seed);
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.scale, o.scale);
    const tr = Object.assign({ h: 200, w0: 110, w1: 56, lean: o.lean * 40 }, o.trunk || {});
    const L = tr.lean;
    // Stems are filled together with one gradient (no seams), then each gets a
    // lit edge and a shaded crease so the forks still read.
    let stems = [];
    const front = [];
    function stem(x0, y0, cx, cy, x1, y1, w0, w1, cap) { stems.push([x0, y0, cx, cy, x1, y1, w0, w1, cap]); }
    const limbs = o.limbs || [[-230, -260, -110, -190, 44], [220, -270, 100, -190, 40], [-60, -360, -30, -260, 36], [90, -350, 50, -260, 32]];
    if (o.roots) {
      stem(-tr.w0 * 0.15, -tr.w0 * 0.25, -tr.w0 * 0.55, -8, -tr.w0 * 0.95, 4, tr.w0 * 0.5, 8);
      stem(tr.w0 * 0.15, -tr.w0 * 0.25, tr.w0 * 0.55, -8, tr.w0 * 0.95, 4, tr.w0 * 0.5, 8);
    }
    stem(0, 6, L * 0.2, -tr.h * 0.5, L, -tr.h, tr.w0, tr.w1, false);
    limbs.forEach(function (b) {
      if (b[8] === 'front') { front.push(b.slice(0, 8)); return; }   // drawn over the leaves
      if (b.length >= 8) stem(b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7]);
      else stem(L, -tr.h + 10, b[2], b[3], b[0], b[1], b[4], 8);
    });
    const nRoots = o.roots ? 2 : 0;
    function paintStems(stems, nRoots) {
    const tg = ctx.createLinearGradient(-tr.w0 * 0.55, 0, tr.w0 * 0.55, 0);
    tg.addColorStop(0, o.bark[0]); tg.addColorStop(0.4, o.bark[1]); tg.addColorStop(0.65, o.bark[2]); tg.addColorStop(1, shade(o.bark[2], -0.15));
    ctx.fillStyle = tg;
    stems.forEach(function (st) {
      taper(ctx, st[0], st[1], st[2], st[3], st[4], st[5], st[6], st[7]); ctx.fill();
      if (st[8] !== false) { ctx.beginPath(); circle(ctx, st[4], st[5], st[7] / 2); ctx.fill(); }
    });
    ctx.save(); ctx.lineCap = 'round';
    stems.forEach(function (st, idx) {
      if (idx < nRoots) return;
      const x0 = st[0], y0 = st[1], cx = st[2], cy = st[3], x1 = st[4], y1 = st[5], w0 = st[6], w1 = st[7];
      let nx = -(y1 - y0), ny = x1 - x0; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
      if (nx > 0) { nx = -nx; ny = -ny; }
      const a = 0.2, b = 1;                                    // skip the stem's base, which sits in the trunk
      function pt(t, side) {
        const u = 1 - t, x = u * u * x0 + 2 * u * t * cx + t * t * x1, y = u * u * y0 + 2 * u * t * cy + t * t * y1;
        const w = (w0 + (w1 - w0) * t) / 2 * side;
        return [x + nx * w, y + ny * w];
      }
      [[0.38, 'rgba(255,200,110,0.4)', 0.07], [-0.4, 'rgba(45,12,12,0.45)', 0.045]].forEach(function (e) {
        ctx.strokeStyle = e[1]; ctx.lineWidth = Math.max(1.5, w0 * e[2]);
        ctx.beginPath();
        for (let k = 0; k <= 12; k++) { const p = pt(a + (b - a) * k / 12, e[0] * 2); k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }
        ctx.stroke();
      });
    });
    ctx.restore();
    }
    paintStems(stems, nRoots);
    // bark grooves
    ctx.strokeStyle = 'rgba(70,25,15,0.3)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const xo = -tr.w0 * 0.12 + i * tr.w0 * 0.13;
      ctx.beginPath(); ctx.moveTo(xo, -12); ctx.quadraticCurveTo(xo * 0.8 + L * 0.2, -tr.h * 0.5, xo * 0.5 + L, -tr.h + 10 - R() * 10); ctx.stroke();
    }

    let lumps = o.lumps;
    if (!lumps) {
      const c = o.canopy || { cx: L, cy: -380, rx: 300, ry: 190, n: 20 };
      lumps = [];
      const ring = Math.round(c.n * 0.6), br0 = Math.min(c.rx, c.ry) * 0.45;
      for (let i = 0; i < ring; i++) {
        const a = (i / ring) * TAU + R() * 0.3, r = br0 * (0.85 + R() * 0.25);
        lumps.push([c.cx + Math.cos(a) * (c.rx - r), c.cy + Math.sin(a) * (c.ry - r), r]);
      }
      for (let i = ring; i < c.n; i++) {
        const a = R() * TAU, d = Math.sqrt(R()) * 0.45, r = br0 * (0.9 + R() * 0.3);
        lumps.push([c.cx + Math.cos(a) * (c.rx - r) * d, c.cy + Math.sin(a) * (c.ry - r) * d, r]);
      }
    }
    drawLumps(ctx, lumps, o.pal, { lightBias: o.lightBias || 0 });
    if (front.length) paintStems(front, 0);
    ctx.restore();
  }

  /* ================= plants ================= */

  function drawGrassTuft(ctx, o) {
    o = Object.assign({ x: 0, y: 0, size: 60, blades: 9, spread: 1, seed: 1, light: '#9fe02c', dark: '#1f8a34', width: 1, sway: 0 }, o);
    const R = rng(o.seed);
    ctx.save(); ctx.translate(o.x, o.y);
    for (let i = 0; i < o.blades; i++) {
      const k = (i / (o.blades - 1 || 1)) - 0.5;
      const h = o.size * (0.55 + R() * 0.45) * (1 - Math.abs(k) * 0.55);
      const tipX = k * o.size * 1.1 * o.spread + (R() - 0.5) * o.size * 0.3 + o.sway * h * 0.15;
      const w = o.size * (0.07 + R() * 0.05) * o.width;
      const g = ctx.createLinearGradient(0, 0, tipX, -h);
      g.addColorStop(0, o.dark); g.addColorStop(1, R() < 0.3 ? mix(o.light, o.dark, 0.35) : o.light);
      ctx.fillStyle = g;
      taper(ctx, k * w * 2, 0, tipX * 0.15, -h * 0.6, tipX, -h, w, 0.5, 14); ctx.fill();
    }
    ctx.restore();
  }

  function drawLeaf(ctx, o) {
    o = Object.assign({ x: 0, y: 0, len: 160, width: 60, angle: -1.2, color: '#0d6a4e', base: '#04493e', vein: 'rgba(90,190,140,0.3)' }, o);
    ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.angle);
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.bezierCurveTo(o.len * 0.25, -o.width * 0.9, o.len * 0.7, -o.width * 0.7, o.len, 0);
    ctx.bezierCurveTo(o.len * 0.7, o.width * 0.6, o.len * 0.25, o.width * 0.8, 0, 0);
    const g = ctx.createLinearGradient(0, 0, o.len, 0);
    g.addColorStop(0, o.base); g.addColorStop(1, o.color);
    ctx.fillStyle = g; ctx.fill();
    ctx.beginPath(); ctx.moveTo(4, 0); ctx.quadraticCurveTo(o.len * 0.5, -o.width * 0.08, o.len * 0.92, 0);
    ctx.strokeStyle = o.vein; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }

  function drawPlant(ctx, x, y, s, seed, flip) {
    const R = rng(seed), f = flip ? -1 : 1;
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + f * (-1.0 + i * 0.38) + (R() - 0.5) * 0.2;
      drawLeaf(ctx, { x: x + (R() - 0.5) * s * 0.2, y: y, len: s * (0.7 + R() * 0.5), width: s * 0.32, angle: a,
        color: i % 2 ? '#0c6a52' : '#127a58' });
    }
  }

  function drawDaisy(ctx, o) {
    o = Object.assign({ x: 0, y: 0, r: 12, stem: 0, petals: 6, color: '#ffffff', center: '#f6b81e', rot: 0 }, o);
    ctx.save(); ctx.translate(o.x, o.y);
    if (o.stem) {
      ctx.strokeStyle = '#2e8a2a'; ctx.lineWidth = Math.max(1.5, o.r * 0.18);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(o.r * 0.3, o.stem * 0.5, 0, o.stem); ctx.stroke();
    }
    ctx.rotate(o.rot);
    for (let i = 0; i < o.petals; i++) {
      const a = (i / o.petals) * TAU;
      ellipse(ctx, Math.cos(a) * o.r * 0.55, Math.sin(a) * o.r * 0.55, o.r * 0.55, o.r * 0.4, a);
      ctx.fillStyle = o.color; ctx.fill();
      ctx.strokeStyle = 'rgba(160,175,200,0.5)'; ctx.lineWidth = 1; ctx.stroke();
    }
    ctx.beginPath(); circle(ctx, 0, 0, o.r * 0.3); ctx.fillStyle = o.center; ctx.fill();
    ctx.restore();
  }

  function drawFirefly(ctx, o) {
    o = Object.assign({ x: 0, y: 0, r: 7, stem: 0, t: 0, phase: 0 }, o);
    const p = 0.8 + 0.2 * Math.sin(o.t * 2.4 + o.phase);
    if (o.stem) {
      ctx.strokeStyle = 'rgba(90,170,60,0.85)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.quadraticCurveTo(o.x - 4, o.y + o.stem * 0.5, o.x, o.y + o.stem); ctx.stroke();
    }
    glow(ctx, o.x, o.y, o.r * 6, 'rgba(255,205,50,0.55)', p);
    glow(ctx, o.x, o.y, o.r * 2.8, 'rgba(255,215,60,1)', p);
    ctx.beginPath(); circle(ctx, o.x, o.y, o.r * 1.05); ctx.fillStyle = '#ffe36a'; ctx.fill();
    ctx.beginPath(); circle(ctx, o.x, o.y, o.r * 0.6); ctx.fillStyle = '#fffbe0'; ctx.fill();
  }

  // Rounded low-poly boulder: a dome split into facets, lit from the top-left.
  function drawRock(ctx, o) {
    o = Object.assign({ x: 0, y: 0, rx: 80, ry: 95, seed: 2, base: [100, 102, 140], s: 1 }, o);
    const R = rng(o.seed);
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.s, o.s);
    const n = 8, rim = [], mid = [];
    for (let i = 0; i <= n; i++) {
      const a = Math.PI + (i / n) * Math.PI;
      rim.push([Math.cos(a) * o.rx, Math.sin(a) * o.ry * (0.92 + R() * 0.1)]);
      mid.push([Math.cos(a) * o.rx * 0.55 - o.rx * 0.08, Math.sin(a) * o.ry * 0.6 - o.ry * 0.3]);
    }
    const peak = [-o.rx * 0.12, -o.ry * 0.86];
    function col(cx, cy) {
      const nx = cx / o.rx, ny = cy / o.ry;
      const lit = 0.95 - nx * 0.35 - (ny + 0.5) * 0.25 + (R() - 0.5) * 0.12;
      return 'rgb(' + o.base.map(function (v) { return Math.min(255, Math.round(v * lit)); }).join(',') + ')';
    }
    function tri(a, b, c) {
      const cx = (a[0] + b[0] + c[0]) / 3, cy = (a[1] + b[1] + c[1]) / 3, f = col(cx, cy);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.closePath();
      ctx.fillStyle = f; ctx.fill(); ctx.strokeStyle = f; ctx.lineWidth = 1.2; ctx.stroke();
    }
    ctx.beginPath(); rim.forEach(function (p, i) { i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.closePath();
    ctx.fillStyle = col(0, -o.ry * 0.3); ctx.fill();
    tri(rim[0], mid[0], mid[n]); tri(rim[0], mid[n], rim[n]);
    for (let i = 0; i < n; i++) {
      tri(rim[i], rim[i + 1], mid[i + 1]); tri(rim[i], mid[i + 1], mid[i]);
      tri(mid[i], mid[i + 1], peak);
    }
    ctx.restore();
  }

  function drawFence(ctx, o) {
    o = Object.assign({ x: 0, y: 0, posts: 4, gap: 70, h: 80 }, o);
    ctx.save(); ctx.translate(o.x, o.y);
    const wd = (o.posts - 1) * o.gap;
    ctx.fillStyle = '#a65f2c';
    [0.35, 0.7].forEach(function (k) { roundRect(ctx, -8, -o.h * k - 7, wd + 16, 14, 5); ctx.fill(); });
    for (let i = 0; i < o.posts; i++) {
      const x = i * o.gap;
      ctx.beginPath(); ctx.moveTo(x - 9, 0); ctx.lineTo(x - 9, -o.h); ctx.lineTo(x, -o.h - 12); ctx.lineTo(x + 9, -o.h); ctx.lineTo(x + 9, 0); ctx.closePath();
      ctx.fillStyle = '#c27a3e'; ctx.fill();
      ctx.fillStyle = '#8a4b22'; ctx.fillRect(x + 3, -o.h, 6, o.h);
    }
    ctx.restore();
  }

  /* ================= SHEEP =================
   * Options (all optional):
   *   x, y      ground point under the sheep's feet
   *   size      body width in px (default 200)
   *   wool      'cream' | 'white' | 'grey' | 'black' | 'caramel' | 'pink' | 'lavender' | {light,base,shade,swirl,edge}
   *   face      'brown' | 'black' | 'cream' | 'grey' | '#rrggbb'
   *   pose      'stand' | 'sit' | 'jump' | 'sleep'
   *   turn      -1..1   face position across the body (0 = facing you)
   *   look      -1..1   pupil direction
   *   blink     0..1    eyelids (1 = closed)
   *   chubby    0.8..1.3 body width multiplier
   *   fluff     0..3    bumpiness of the outline (0 = smooth oval)
   *   swirls    true/false curly wool pattern
   *   accessory null | 'bell' | 'scarf' | 'nightcap' | 'flower' | 'bow'
   *   seed      changes swirl placement
   *   t         seconds, for idle bob (0 for a still image)
   */
  const WOOL = {
    cream:    { light: '#fff4e6', base: '#f7e2c8', shade: '#e0bf9a', swirl: '#fffbf4', edge: '#8a6450' },   // warm and bright, as in the painting
    white:    { light: '#ffffff', base: '#f3f4f8', shade: '#cdd3df', swirl: '#ffffff', edge: '#7d8494' },
    grey:     { light: '#e2e2e8', base: '#c6c6ce', shade: '#9b9ba8', swirl: '#ececf2', edge: '#5f5f6c' },
    black:    { light: '#5d5664', base: '#45404c', shade: '#2a2630', swirl: '#6c6476', edge: '#141116' },
    caramel:  { light: '#f6d2a2', base: '#e6b47c', shade: '#c08850', swirl: '#fbe3c2', edge: '#7c5030' },
    pink:     { light: '#ffe8ee', base: '#f6d0dc', shade: '#d9a2b4', swirl: '#fff4f7', edge: '#9a6a7c' },
    lavender: { light: '#f0eafc', base: '#ddd2f4', shade: '#ae9fd6', swirl: '#f7f3ff', edge: '#6f6198' }
  };
  // Swirl layouts measured from the reference painting (body-centre relative, design units)
  const SWIRLS = {"big":[[41.5,-32.5,9.1],[-36.5,-28.5,7.4],[43.5,55.5,8.2],[72.5,23.5,7.4],[16.5,-30.5,9.1],[32.5,37.5,8.8],[-80.5,-10.5,8.2],[-18.5,-47.5,8.2],[52.5,17.5,9.0],[-7.5,-25.5,10.4],[-46.5,-48.5,7.4],[73.5,-31.5,8.2],[54.5,38.5,7.4],[-68.5,-33.5,9.3],[-56.5,-8.5,6.6],[-43.5,40.5,6.0],[-32.5,-68.5,10.4],[29.5,-60.5,10.4],[73.5,-0.5,8.0],[-8.5,-74.5,10.4],[-91.5,15.5,6.9],[54.5,-8.5,4.6],[34.5,-7.5,6.9],[79.5,40.5,6.9],[17.5,67.5,8.2],[6.5,-52.5,8.0],[-31.5,65.5,6.0],[-63.5,28.5,8.0],[50.5,-61.5,5.5],[59.5,-46.5,4.6],[89.5,15.5,4.6],[-75.5,41.5,8.2],[-6.5,73.5,4.4],[-67.5,-48.5,4.6]],"tree":[[-29.5,-50.9,9.3],[70.5,27.7,9.3],[34.8,-33.0,9.3],[25.9,-8.0,9.3],[49.1,43.8,9.3],[72.3,0.9,9.3],[-68.8,-11.6,9.3],[-70.5,36.6,9.3],[34.8,63.4,9.3],[59.8,-52.7,9.3],[49.1,20.5,9.3],[8.0,-29.5,9.3],[22.3,42.0,9.3],[90.2,17.0,9.3],[-58.0,-54.5,9.3],[-50.9,-31.2,9.3],[-77.7,-33.0,9.3],[70.5,-29.5,9.3],[-86.6,15.2,9.3],[9.8,63.4,7.1],[4.5,-8.0,7.1]],"peek":[[-50.0,-40.8,9.8],[57.7,5.4,9.8],[45.4,-19.2,9.8],[76.2,-13.1,9.8],[20.8,-19.2,9.8],[-60.8,6.9,9.8],[-70.0,-22.3,9.8],[-17.7,-37.7,9.8],[56.2,30.0,9.8],[59.2,51.5,7.1],[71.5,40.8,9.8],[-3.8,-20.8,8.0],[-5.4,-63.8,9.8],[37.7,8.5,9.8],[-86.9,-0.8,8.0],[60.8,-36.2,8.0],[-40.8,-14.6,8.0],[36.2,54.6,8.0],[77.7,13.1,8.0]]};
  const FACE = { brown: '#6b4733', black: '#2a2321', cream: '#e3c8a6', grey: '#6d6a72' };

  function drawSheep(ctx, o) {
    o = Object.assign({ x: 0, y: 0, size: 200, wool: 'cream', face: 'brown', pose: 'stand', turn: 0, look: 0, blink: 0,
      chubby: 1, fluff: 0.6, swirls: true, swirlAt: null, accessory: null, seed: 1, t: 0 }, o);
    const wool = typeof o.wool === 'string' ? (WOOL[o.wool] || WOOL.cream) : o.wool;
    const face = FACE[o.face] || o.face;
    const R = rng(o.seed);
    const s = o.size / 200;
    const sleeping = o.pose === 'sleep';
    const blink = sleeping ? 1 : o.blink;
    const bob = Math.sin(o.t * 2 + o.seed) * 1.5;

    ctx.save();
    ctx.translate(o.x, o.y); ctx.scale(s, s);

    const rx = 100 * o.chubby, ry = 80;
    let by = -87;
    if (o.pose === 'sit' || sleeping) by = -ry + 4;
    if (o.pose === 'jump') { by = -125; ctx.rotate(-0.12); }
    by += bob;
    const fx = o.turn * 45 - (o.turn === 0 ? 6 : 0);

    if (o.pose !== 'jump') {
      ctx.save(); ctx.globalAlpha = 0.22; ellipse(ctx, 0, 0, rx * 0.8, 9); ctx.fillStyle = '#05301c'; ctx.fill(); ctx.restore();
    }

    function leg(x, top, len, ang, back) {
      ctx.save(); ctx.translate(x, top); ctx.rotate(ang || 0);
      ctx.fillStyle = back ? '#1a1414' : '#2a2120';
      roundRect(ctx, -5, 0, 10, len, 5); ctx.fill();
      ellipse(ctx, 1, len - 2, 8, 6.5); ctx.fill();
      ctx.restore();
    }
    if (o.pose === 'stand') {                         // back legs, behind the body
      [[-0.56, 0], [0.42, 1], [0.62, 0]].forEach(function (l) {   // short stubs tucked under the belly
        const x = rx * l[0], yb = by + ry * Math.sqrt(1 - l[0] * l[0]) - 10;
        leg(x, yb, -yb - 4 - l[1] * 2, 0, true);
      });
    } else if (o.pose === 'jump') {
      leg(-rx * 0.55, by + 55, 36, 0.9); leg(-rx * 0.25, by + 62, 36, 0.7);
      leg(rx * 0.3, by + 62, 36, -0.7); leg(rx * 0.6, by + 55, 36, -0.9);
    }

    function bodyPath(grow) {
      ctx.beginPath();
      const n = 72;
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * TAU;
        const wob = 1 + o.fluff * 0.006 * Math.sin(a * 18);
        const px = Math.cos(a) * (rx + grow) * wob, py = by + Math.sin(a) * (ry + grow) * wob;
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.closePath();
    }
    bodyPath(3); ctx.fillStyle = wool.edge; ctx.fill();
    bodyPath(0);
    const bg = ctx.createRadialGradient(-rx * 0.25, by - ry * 0.35, 8, 0, by, rx * 1.05);
    bg.addColorStop(0, wool.light); bg.addColorStop(0.55, wool.base); bg.addColorStop(0.92, wool.shade); bg.addColorStop(1, shade(wool.shade, -0.08));
    ctx.fillStyle = bg; ctx.fill();

    if (o.swirls) {
      ctx.save(); bodyPath(-3); ctx.clip();
      ctx.strokeStyle = wool.swirl; ctx.lineCap = 'round';
      const spiral = function (sx, sy, sr, rot) {
        ctx.beginPath();
        for (let k = 0; k <= 30; k++) {
          const th = rot + (k / 30) * TAU * 1.85, rr = sr * (0.15 + 0.85 * k / 30);
          const px = sx + Math.cos(th) * rr, py = sy + Math.sin(th) * rr;
          k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        }
        ctx.stroke();
      };
      if (o.swirlAt) {                       // exact swirl layout, e.g. measured from artwork
        ctx.lineWidth = 2.3;
        o.swirlAt.forEach(function (p) { ctx.globalAlpha = 0.85; spiral(p[0] * o.chubby, by + p[1], p[2], R() * TAU); });
      }
      const step = o.swirlAt ? 1e9 : 24;
      for (let gy = -ry; gy <= ry; gy += step * 0.86) {
        const row = Math.round((gy + ry) / (step * 0.86));
        for (let gx = -rx - step; gx <= rx; gx += step) {
          const sx = gx + (row % 2) * step / 2 + (R() - 0.5) * 7, sy = by + gy + (R() - 0.5) * 7;
          const e = (sx * sx) / (rx * rx) + ((sy - by) * (sy - by)) / (ry * ry);
          if (e > 1.02) continue;
          const sr = 8.5 + R() * 2, rot = R() * TAU;
          ctx.globalAlpha = Math.max(0.3, 0.75 + R() * 0.25 - Math.max(0, (sy - by) / ry) * 0.25);
          ctx.lineWidth = 2.3;
          ctx.beginPath();
          for (let k = 0; k <= 30; k++) {
            const th = rot + (k / 30) * TAU * 1.85, rr = sr * (0.15 + 0.85 * k / 30);
            const px = sx + Math.cos(th) * rr, py = sy + Math.sin(th) * rr;
            k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
          }
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // front legs: start up inside the wool and stand clearly in front of it
    if (o.pose === 'stand') {
      [[-18 * o.chubby, 0], [14 * o.chubby, 2]].forEach(function (l) {
        const top = by + ry - 30, x = fx + l[0];
        ctx.fillStyle = '#2a2120';
        roundRect(ctx, x - 6.5, top, 13, -top - 4, 6.5); ctx.fill();
        ellipse(ctx, x + 1, -5 + l[1] * 0.5, 9.5, 7); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.12)'; roundRect(ctx, x - 4, top + 4, 3, -top - 14, 1.5); ctx.fill();
      });
    }

    // head
    const hy = by + (sleeping ? 20 : 6);
    ctx.save(); ctx.translate(fx, hy);
    [-1, 1].forEach(function (side) {
      const er = side * (sleeping ? 0.75 : 0.42);
      ellipse(ctx, side * 37, 11, 21, 10, er); ctx.fillStyle = shade(face, 0.06); ctx.fill();
      ctx.strokeStyle = shade(face, -0.4); ctx.lineWidth = 1.6; ctx.stroke();
      ellipse(ctx, side * 40, 12, 12, 4.5, er); ctx.fillStyle = shade(face, 0.28); ctx.fill();
    });
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.bezierCurveTo(22, -12, 31, 2, 32, 22);
    ctx.bezierCurveTo(33, 46, 21, 66, 0, 66);
    ctx.bezierCurveTo(-21, 66, -33, 46, -32, 22);
    ctx.bezierCurveTo(-31, 2, -22, -12, 0, -12);
    const fg = ctx.createLinearGradient(-20, -10, 20, 70);
    fg.addColorStop(0, shade(face, 0.12)); fg.addColorStop(1, shade(face, -0.18));
    ctx.fillStyle = fg; ctx.fill();
    ctx.strokeStyle = shade(face, -0.4); ctx.lineWidth = 1.5; ctx.stroke();
    ctx.strokeStyle = shade(face, -0.6); ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 44, 7, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
    [-1, 1].forEach(function (side) {
      const ex = side * 15, ey = -8;
      if (blink >= 0.95) {
        ctx.strokeStyle = '#f4ede2'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(ex, ey, 10, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
        return;
      }
      ellipse(ctx, ex, ey, 15.5, 16 * (1 - blink * 0.85)); ctx.fillStyle = '#ffffff'; ctx.fill();
      ctx.strokeStyle = '#2a1f1a'; ctx.lineWidth = 3; ctx.stroke();
      if (blink < 0.6) {
        ctx.beginPath(); circle(ctx, ex - side * 1.5 + o.look * 5, ey + 2, 6.3); ctx.fillStyle = '#1a1210'; ctx.fill();
        ctx.beginPath(); circle(ctx, ex - side * 1.5 + o.look * 5 - 2, ey - 0.5, 1.8); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill();
      }
    });
    ctx.restore();

    const acc = o.accessory;
    if (acc === 'bell' || acc === 'scarf') {
      ctx.save(); ctx.translate(fx, hy + 64);
      if (acc === 'scarf') {
        ctx.fillStyle = '#e2453c';
        roundRect(ctx, -38, -8, 76, 16, 8); ctx.fill();
        ctx.save(); ctx.translate(20, 4); ctx.rotate(0.25); roundRect(ctx, -8, 0, 16, 34, 6); ctx.fill(); ctx.restore();
        ctx.fillStyle = '#ffffff'; for (let i = -28; i <= 28; i += 19) ctx.fillRect(i, -8, 6, 16);
      } else {
        ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(0, -40, 42, 0.3 * Math.PI, 0.7 * Math.PI); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 4, 11, Math.PI, 0); ctx.lineTo(13, 11); ctx.lineTo(-13, 11); ctx.closePath();
        ctx.fillStyle = '#f2c230'; ctx.fill(); ctx.strokeStyle = '#a07812'; ctx.lineWidth = 2; ctx.stroke();
      }
      ctx.restore();
    }
    if (acc === 'nightcap') {
      ctx.save(); ctx.translate(fx, by - ry + 26);
      ctx.beginPath(); ctx.moveTo(-40, 0); ctx.quadraticCurveTo(-14, -78, 52, -54); ctx.quadraticCurveTo(12, -34, 40, 0); ctx.closePath();
      ctx.fillStyle = '#3d6fd6'; ctx.fill();
      ctx.fillStyle = '#ffd84a'; [[-10, -22], [12, -38], [8, -14]].forEach(function (p) { ctx.beginPath(); circle(ctx, p[0], p[1], 3); ctx.fill(); });
      roundRect(ctx, -44, -8, 88, 15, 7); ctx.fillStyle = '#f2f2ff'; ctx.fill();
      ctx.beginPath(); circle(ctx, 54, -54, 10); ctx.fill();
      ctx.restore();
    }
    if (acc === 'flower') drawDaisy(ctx, { x: fx + 40, y: by - ry + 12, r: 17, rot: 0.3 });
    if (acc === 'bow') {
      ctx.save(); ctx.translate(fx + 44, by - ry + 16); ctx.fillStyle = '#ff6fa8';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-20, -12); ctx.lineTo(-20, 12); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(20, -12); ctx.lineTo(20, 12); ctx.closePath(); ctx.fill();
      ctx.beginPath(); circle(ctx, 0, 0, 6); ctx.fillStyle = '#e04888'; ctx.fill();
      ctx.restore();
    }
    if (sleeping) {
      ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.font = 'bold 28px system-ui, sans-serif';
      const z = (o.t * 0.6) % 1;
      ctx.globalAlpha = 1 - z; ctx.fillText('z', rx * 0.6, by - ry - 10 - z * 30);
      ctx.globalAlpha = 1; ctx.font = 'bold 36px system-ui, sans-serif'; ctx.fillText('Z', rx * 0.85, by - ry - 40);
    }
    ctx.restore();
  }

  /* ================= dialogue box ================= */

  function wrap(ctx, text, maxW) {
    const words = text.split(' '), lines = []; let line = '';
    words.forEach(function (w) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
    });
    if (line) lines.push(line);
    return lines;
  }

  function drawDialog(ctx, o) {
    o = Object.assign({ x: 445, y: 721, w: 662, h: 139, title: 'Hello, traveller!',
      text: 'It’s a beautiful night. Would you like to count the sheep with me before you go to sleep?',
      speaker: { wool: 'cream' }, t: 0, font: '"Noto Sans", "Segoe UI", system-ui, sans-serif' }, o);
    const r = o.h / 2;
    ctx.save();
    roundRect(ctx, o.x, o.y, o.w, o.h, r);
    ctx.fillStyle = 'rgba(19,64,50,0.86)'; ctx.fill();
    ctx.strokeStyle = 'rgba(150,200,170,0.8)'; ctx.lineWidth = 3; ctx.stroke();
    const px = o.x + 73, py = o.y + r, pr = 52;
    ctx.save(); ctx.beginPath(); circle(ctx, px, py, pr); ctx.clip();
    ctx.fillStyle = vgrad(ctx, py - pr, py + pr, [[0, '#a9bdd2'], [1, '#c9d3dc']]); ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
    drawSheep(ctx, Object.assign({ x: px + 5, y: py + 70, size: 150, pose: 'stand', seed: 5 }, o.speaker));
    ctx.restore();
    ctx.beginPath(); circle(ctx, px, py, pr); ctx.strokeStyle = 'rgba(160,200,180,0.9)'; ctx.lineWidth = 3; ctx.stroke();
    const tx = o.x + 152, maxW = o.x + o.w - tx - 60;
    ctx.fillStyle = '#ffffff'; ctx.textBaseline = 'alphabetic';
    ctx.font = 'bold 24px ' + o.font;
    ctx.fillText(o.title, tx, o.y + 47);
    ctx.font = '20px ' + o.font;
    wrap(ctx, o.text, maxW).forEach(function (l, i) { ctx.fillText(l, tx, o.y + 84 + i * 27); });
    const ay = o.y + o.h - 30 + Math.sin(o.t * 4) * 3, ax = o.x + o.w - 44;
    ctx.beginPath(); ctx.moveTo(ax - 11, ay - 6); ctx.lineTo(ax + 11, ay - 6); ctx.lineTo(ax, ay + 6); ctx.closePath();
    ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.restore();
  }

  /* ================= the composite ================= */

  // Trees measured from the reference picture (local to the trunk base, before scale).
  const TREES = {
    big: { x: 905, y: 578, scale: 1, seed: 4, lightBias: -0.12, bark: ['#c0682a', '#8e4224', '#5a2c2e'],
      trunk: { h: 125, w0: 128, w1: 92, lean: -5 },
      limbs: [
        [-22, -95, -50, -190, -100, -232, 66, 36], [-55, -150, -150, -165, -222, -222, 40, 9, 'front'],
        [-120, -228, -140, -262, -150, -282, 18, 6], [22, -95, 45, -200, 55, -280, 68, 38],
        [40, -150, 105, -155, 172, -190, 38, 8, 'front'], [0, -190, 0, -250, -20, -305, 46, 20]
      ],
      lumps: [
        [-65, -408, 105, 1], [85, -418, 70, 0.75], [185, -348, 80, 0.55], [225, -238, 62, 0.3], [155, -188, 62, 0.15],
        [85, -303, 95, 0.6], [-45, -253, 60, 0.8], [-215, -368, 80, 0.95], [-265, -278, 62, 0.85], [-225, -228, 46, 0.4],
        [-145, -288, 80, 0.5], [-95, -338, 80, 0.65], [5, -348, 72, 0.55], [45, -235, 40, 0.05], [120, -240, 55, 0.2]
      ] },
    left: { x: 178, y: 668, scale: 0.65, seed: 9, lightBias: -0.1, bark: ['#e08a30', '#a8561f', '#6a3424'],
      trunk: { h: 120, w0: 84, w1: 50, lean: 0 },
      limbs: [[-14, -110, -50, -170, -120, -215, 34, 10], [14, -110, 60, -170, 125, -210, 32, 10], [0, -115, 5, -180, 0, -250, 30, 10]],
      lumps: [
        [-145, -280, 70], [-75, -370, 85], [30, -400, 90], [130, -350, 82], [195, -270, 65], [150, -205, 58],
        [-190, -205, 56], [-95, -250, 85], [45, -285, 95], [-30, -215, 55], [85, -220, 58]
      ] },
    right: { x: 1365, y: 640, scale: 0.62, seed: 21, lightBias: 0, bark: ['#ffc22a', '#e0802a', '#8a4a20'],
      trunk: { h: 190, w0: 120, w1: 62, lean: 6 },
      limbs: [[-22, -170, -60, -260, -150, -320, 40, 14], [22, -170, 70, -260, 160, -315, 38, 14],
        [0, -180, 10, -270, 5, -360, 34, 12], [-90, -290, -130, -330, -190, -335, 16, 5], [95, -285, 150, -320, 205, -330, 15, 5]],
      lumps: [
        [-175, -420, 70], [-95, -510, 85], [25, -545, 90], [140, -500, 85], [215, -420, 70], [185, -345, 58],
        [-190, -345, 55], [-80, -400, 88], [70, -420, 95], [-20, -345, 62], [100, -350, 58]
      ] }
  };

  const SPARKLES = [[553, 70, 21], [1279, 77, 19], [481, 274, 17], [1247, 204, 15], [1594, 191, 14]];
  const FIREFLIES = [[611, 498, 9, 42], [1148, 520, 8, 32], [147, 692, 11, 80], [86, 621, 9, 60], [1617, 668, 10, 50], [45, 678, 4, 0]];
  const DAISIES = [[640, 635, 14], [611, 663, 9], [676, 659, 10], [698, 673, 7], [1166, 651, 13], [1138, 674, 8],
    [277, 788, 20], [1365, 796, 19], [1317, 825, 14], [1532, 803, 12]];

  /* ================= traced background =================
   * background.js (optional) holds the scenery auto-traced from the reference
   * painting as filled regions. Each region: [colourIndex, [ring, ring...]],
   * a ring being "x,y,dx,dy,dx,dy..." integers. Drawn once, then cached.
   */
  function drawTracedBackground(ctx) {
    const BG = global.Meadow && global.Meadow.BG;
    if (!BG) return false;
    cached(ctx, 'traced-bg', 0, 0, BG.w, BG.h, function (out) {
      // paint the regions on a scratch canvas, then copy with a slight blur
      // to melt the traced edges back into soft paint
      const k = devScale(out);
      const tmp = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(Math.ceil(BG.w * k), Math.ceil(BG.h * k)) : document.createElement('canvas');
      tmp.width = Math.ceil(BG.w * k); tmp.height = Math.ceil(BG.h * k);
      const c = tmp.getContext('2d'); c.setTransform(k, 0, 0, k, 0, 0);
      c.lineJoin = 'round'; c.lineWidth = 1.1;
      if (BG.base) {                                  // base wash so no seam ever shows white
        c.fillStyle = vgrad(c, 0, BG.h, [[0, BG.base[0]], [0.5, BG.base[1]], [1, BG.base[2]]]); c.fillRect(0, 0, BG.w, BG.h);
      }
      BG.regions.forEach(function (rg) {
        let fill;
        if (typeof rg[0] === 'number') fill = BG.colors[rg[0]];          // v1: palette index
        else if (rg[0].length === 1) fill = rg[0][0];                    // v2: flat colour
        else {                                                           // v2: fitted linear gradient
          const f = rg[0]; fill = c.createLinearGradient(f[2], f[3], f[4], f[5]);
          fill.addColorStop(0, f[0]); fill.addColorStop(1, f[1]);
        }
        if (BG.v >= 2) smoothPath(c, rg[1]); else tracedPath(c, rg[1]);
        c.fillStyle = fill; c.strokeStyle = fill;
        c.fill('evenodd'); c.stroke();
        if (rg[2]) {                                   // soft light and shade, clipped inside the outline
          c.save(); c.clip('evenodd');
          rg[2].forEach(function (b) {
            const rgb = hex2rgb(b[3]).join(','), g = c.createRadialGradient(b[0], b[1], 0, b[0], b[1], b[2]);
            g.addColorStop(0, 'rgba(' + rgb + ',' + b[4] + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
            c.fillStyle = g; c.fillRect(b[0] - b[2], b[1] - b[2], b[2] * 2, b[2] * 2);
          });
          c.restore();
        }
      });
      if (BG.canopies) drawCanopies(c, BG.canopies);
      if (BG.strokes) drawStrokes(c, BG.strokes);
      out.drawImage(tmp, 0, 0, BG.w, BG.h);          // sharp copy underneath keeps the borders solid
      if (BG.blur === 0) return;                      // v3: crisp, no softening pass
      out.save(); out.filter = 'blur(' + (BG.blur == null ? 1.2 : BG.blur) * k + 'px)';
      out.drawImage(tmp, 0, 0, BG.w, BG.h); out.restore();
    });
    return true;
  }

  // Tree canopies rebuilt from circles: a solid base shape, then crisp circles back to front,
  // each filled with its own gradient. canopies: { name: { base: [fill, rings], circles: [[x, y, r, fill]] } }
  function fillStyleOf(c, f) {
    if (f.length === 1) return f[0];
    const g = c.createLinearGradient(f[2], f[3], f[4], f[5]); g.addColorStop(0, f[0]); g.addColorStop(1, f[1]); return g;
  }
  function drawCanopies(c, canopies) {
    Object.keys(canopies).forEach(function (k) {
      const t = canopies[k];
      c.save();
      smoothPath(c, t.base[1]); c.fillStyle = fillStyleOf(c, t.base[0]); c.fill('evenodd');
      c.clip('evenodd');                                  // circles stay inside the leaf outline; branches show through its holes
      t.circles.forEach(function (ci) {
        c.beginPath(); circle(c, ci[0], ci[1], ci[2]); c.fillStyle = fillStyleOf(c, ci[3]); c.fill();
      });
      c.restore();
    });
  }

  // Brush strokes: [colour, width, "x,y,dx,dy,..."] drawn as round-capped smooth lines.
  function drawStrokes(c, strokes) {
    c.lineCap = 'round'; c.lineJoin = 'round';
    strokes.forEach(function (s) {
      const v = s[2].split(',');
      let x = +v[0], y = +v[1];
      c.beginPath(); c.moveTo(x, y);
      if (v.length === 2) c.lineTo(x + 0.01, y);
      for (let i = 2; i < v.length; i += 2) {
        const nx = x + +v[i], ny = y + +v[i + 1];
        if (i + 2 < v.length) c.quadraticCurveTo(nx, ny, (nx + nx + +v[i + 2]) / 2, (ny + ny + +v[i + 3]) / 2);
        else c.lineTo(nx, ny);
        x = nx; y = ny;
      }
      c.strokeStyle = s[0]; c.lineWidth = s[1]; c.stroke();
    });
    c.lineWidth = 1.1;
  }

  function tracedPath(c, rings) {
    c.beginPath();
    rings.forEach(function (ring) {
      const v = ring.split(',');
      let x = +v[0], y = +v[1];
      c.moveTo(x + 0.5, y + 0.5);
      for (let i = 2; i < v.length; i += 2) { x += +v[i]; y += +v[i + 1]; c.lineTo(x + 0.5, y + 0.5); }
      c.closePath();
    });
  }
  // Same ring format, drawn as smooth curves through the midpoints.
  function smoothPath(c, rings) {
    c.beginPath();
    rings.forEach(function (ring) {
      const v = ring.split(','), pts = [];
      let x = +v[0], y = +v[1]; pts.push([x, y]);
      for (let i = 2; i < v.length; i += 2) { x += +v[i]; y += +v[i + 1]; pts.push([x, y]); }
      const n = pts.length;
      const mid = function (a, b) { return [(a[0] + b[0]) / 2 + 0.5, (a[1] + b[1]) / 2 + 0.5]; };
      let m = mid(pts[n - 1], pts[0]); c.moveTo(m[0], m[1]);
      for (let i = 0; i < n; i++) { m = mid(pts[i], pts[(i + 1) % n]); c.quadraticCurveTo(pts[i][0] + 0.5, pts[i][1] + 0.5, m[0], m[1]); }
      c.closePath();
    });
  }

  function drawTracedLayer(ctx, name) {
    const BG = global.Meadow && global.Meadow.BG;
    if (!BG || !BG[name] || !BG[name].length) return;
    cached(ctx, 'traced-' + name, 0, 0, BG.w, BG.h, function (c) {
      c.lineJoin = 'round'; c.lineWidth = 1;
      BG[name].forEach(function (rg) {
        tracedPath(c, rg[1]); c.fillStyle = c.strokeStyle = BG.colors[rg[0]]; c.fill('evenodd'); c.stroke();
      });
    });
  }

  // Scene on top of the traced scenery: only the living parts are drawn by hand.
  function drawTracedScene(ctx, t, opts) {
    drawTracedBackground(ctx);
    const BG = global.Meadow.BG;
    if (BG.v >= 2) drawMoon(ctx, {});                 // v2 leaves moon, windows and flowers to code
    if (BG.stars) {                                   // coded star list measured from the painting
      ctx.save(); ctx.fillStyle = '#fff';
      BG.stars.forEach(function (st, i) {
        const tw = 0.8 + 0.2 * Math.sin(t * 1.7 + i * 2.3), a = Math.min(1, 0.35 + st[3] * 0.9) * tw, rr = Math.max(0.9, st[2] * 0.95);
        if (rr > 1.3) glow(ctx, st[0], st[1], rr * 3.2, 'rgba(210,225,255,0.35)', tw);
        ctx.globalAlpha = a; ctx.beginPath(); circle(ctx, st[0], st[1], rr); ctx.fill();
      });
      ctx.restore();
    }
    if (BG.v >= 2) SPARKLES.forEach(function (p, i) { drawSparkle(ctx, p[0], p[1], p[2], 0.8 + 0.2 * Math.sin(t * 2 + i * 1.7)); });
    else SPARKLES.forEach(function (p, i) { const a = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.7); if (a > 0.6) drawSparkle(ctx, p[0], p[1], p[2], (a - 0.6) * 1.5); });
    (BG.windows || []).forEach(function (wn, i) {
      const fl = 0.85 + 0.15 * Math.sin(t * 3 + i * 2.1);
      glow(ctx, wn[0] + wn[2] / 2, wn[1] + wn[3] / 2, Math.max(wn[2], wn[3]) * 1.6 + 4, 'rgba(255,190,70,0.5)', fl);
      ctx.fillStyle = '#ffd659'; ctx.fillRect(wn[0], wn[1], wn[2], wn[3]);
    });
    (BG.daisies || []).forEach(function (d, i) { drawDaisy(ctx, { x: d[0], y: d[1], r: d[2], rot: i * 0.7 }); });
    drawSheep(ctx, { x: 1381, y: 327, size: 112, seed: 3, t: t, look: -0.1, blink: blinkAt(t, 1.3), swirlAt: SWIRLS.tree });
    ctx.save();                                       // peeking sheep stays behind the crest measured from the painting
    ctx.beginPath(); ctx.moveTo(600, 0); ctx.lineTo(600, 546); ctx.lineTo(672, 541); ctx.quadraticCurveTo(740, 532, 800, 528); ctx.lineTo(900, 529); ctx.lineTo(900, 0); ctx.closePath(); ctx.clip();
    drawSheep(ctx, { x: 751, y: 556, size: 130, pose: 'sit', seed: 8, t: t, look: 0, blink: blinkAt(t, 2.7), swirlAt: SWIRLS.peek });
    ctx.restore();
    drawSheep(ctx, { x: 432, y: 688, size: 200, seed: 1, t: t, look: 0, blink: blinkAt(t, 0), swirlAt: SWIRLS.big });
    drawTracedLayer(ctx, 'front');                  // grass blades in front of the big sheep
    FIREFLIES.forEach(function (f, i) { drawFirefly(ctx, { x: f[0], y: f[1], r: f[2] * 1.05, stem: f[3], t: t, phase: i * 1.3 }); });
    if (opts.dialog !== false) drawDialog(ctx, Object.assign({ t: t }, opts.dialog || {}));
  }

  function drawScene(ctx, t, opts) {
    t = t || 0; opts = opts || {};
    if (opts.traced !== false && global.Meadow && global.Meadow.BG) return drawTracedScene(ctx, t, opts);
    drawSky(ctx, W, H);
    drawStars(ctx, { t: t, sparkles: SPARKLES, h: 520 });
    drawMoon(ctx, {});
    cached(ctx, 'clouds', 0, 200, W, 520, function (c) {
    drawCloudBank(c,
      [[-30, 290, 100], [70, 330, 75], [150, 375, 80], [260, 400, 85], [340, 460, 70], [430, 470, 50], [500, 500, 55], [560, 530, 40]],
      { inner: [[-40, 380, 90], [90, 410, 70], [190, 450, 70], [300, 480, 65], [420, 520, 55], [520, 550, 40]], bottom: 700 });
    drawCloudBank(c, [[1660, 330, 80], [1560, 420, 60], [1480, 455, 45]], { inner: [[1640, 450, 70], [1540, 480, 50]], bottom: 700 });
    drawCloudBank(c, [[1010, 520, 40], [1080, 490, 48], [1160, 495, 45], [1240, 470, 50], [1320, 490, 45], [1410, 470, 40]],
      { inner: [[1060, 530, 40], [1150, 525, 40], [1260, 515, 45], [1380, 515, 40]], bottom: 700, light: '#245fb4', dark: '#174c98' });
    });
    drawFarHills(ctx);
    drawVillage(ctx, { t: t });
    drawRightHill(ctx);
    drawTree(ctx, TREES.right);
    drawSheep(ctx, { x: 1381, y: 327, size: 112, seed: 3, t: t, look: -0.1, blink: blinkAt(t, 1.3) });
    drawTree(ctx, TREES.left);
    drawSheep(ctx, { x: 751, y: 540, size: 130, pose: 'sit', seed: 8, t: t, look: 0, blink: blinkAt(t, 2.7) });
    drawMainHill(ctx);
    drawTree(ctx, TREES.big);
    // hill lip in front of the root line, filled with the hill's own gradient so it blends in
    ctx.beginPath(); ctx.moveTo(760, 600);
    for (let i = 0; i <= 14; i++) { const x = 770 + i * 19, y = 572 + Math.abs(i - 7) * 1.2 + (i % 2 ? 6 : 0); ctx.lineTo(x, y); }
    ctx.lineTo(1050, 600); ctx.quadraticCurveTo(905, 615, 760, 600); ctx.closePath();
    ctx.fillStyle = vgrad(ctx, 520, H, [[0, '#c2e618'], [0.12, '#8fd422'], [0.35, '#4cb52c'], [0.6, '#1f9238'], [1, '#0b7048']]); ctx.fill();
    [[815, 582, 46, 25], [870, 590, 40, 26], [945, 588, 44, 27], [1000, 580, 38, 28]].forEach(function (g) {   // grass hiding the root line
      drawGrassTuft(ctx, { x: g[0], y: g[1], size: g[2], blades: 9, seed: g[3], light: '#b6e424', dark: '#4fae2c', sway: Math.sin(t + g[3]) * 0.15 });
    });
    [[600, 556, 34, 3], [1015, 548, 40, 4], [1110, 575, 34, 5], [1260, 612, 36, 15], [1580, 718, 50, 6], [70, 698, 40, 14], [1440, 692, 30, 16]].forEach(function (g) {
      drawGrassTuft(ctx, { x: g[0], y: g[1], size: g[2], blades: 7, seed: g[3], sway: Math.sin(t + g[3]) * 0.2 });
    });
    drawSheep(ctx, { x: 432, y: 688, size: 200, seed: 1, t: t, look: 0, blink: blinkAt(t, 0) });
    drawGrassTuft(ctx, { x: 255, y: 785, size: 260, blades: 16, spread: 0.75, width: 1.4, seed: 2, light: '#a8e42a', dark: '#2a9a30', sway: Math.sin(t) * 0.3 });
    drawForeground(ctx);
    [[1050, 640, 60, 17], [1110, 690, 40, 18], [1080, 620, 70, 21], [1600, 735, 70, 22], [1230, 870, 110, 23], [380, 905, 90, 24], [1240, 880, 90, 7], [1490, 870, 80, 13], [220, 840, 60, 8], [640, 690, 40, 19]].forEach(function (g) {
      drawGrassTuft(ctx, { x: g[0], y: g[1], size: g[2], blades: 8, seed: g[3], light: '#6ccc32', dark: '#0f7048', sway: Math.sin(t + g[3]) * 0.2 });
    });
    DAISIES.forEach(function (d, i) { drawDaisy(ctx, { x: d[0], y: d[1], r: d[2], rot: i * 0.7 }); });
    FIREFLIES.forEach(function (f, i) { drawFirefly(ctx, { x: f[0], y: f[1], r: f[2] * 1.05, stem: f[3], t: t, phase: i * 1.3 }); });
    drawPlant(ctx, 40, H + 30, 230, 31, false);
    drawPlant(ctx, 175, H + 40, 150, 34, false);
    drawRock(ctx, { x: 168, y: 892, rx: 80, ry: 98, seed: 2, base: [112, 114, 152] });
    drawRock(ctx, { x: 270, y: 895, rx: 32, ry: 48, seed: 5, base: [104, 106, 142] });
    drawPlant(ctx, 1620, H + 20, 240, 32, true);
    drawPlant(ctx, 1450, H + 40, 160, 33, true);
    if (opts.dialog !== false) drawDialog(ctx, Object.assign({ t: t }, opts.dialog || {}));
  }

  function blinkAt(t, phase) { return ((t + phase) % 4.2) < 0.15 ? 1 : 0; }

  const prevBG = global.Meadow && global.Meadow.BG;
  global.Meadow = {
    W: W, H: H, SWIRLS: SWIRLS, WOOL: WOOL, FACE: FACE, LEAF: LEAF, TREES: TREES, rng: rng, blinkAt: blinkAt,
    drawScene: drawScene, drawSky: drawSky, drawStars: drawStars, drawSparkle: drawSparkle, drawMoon: drawMoon,
    drawCloudBank: drawCloudBank, drawVillage: drawVillage, drawHouse: drawHouse, drawHills: drawHills,
    drawFarHills: drawFarHills, drawMainHill: drawMainHill, drawRightHill: drawRightHill, drawForeground: drawForeground,
    drawLumps: drawLumps, drawTree: drawTree, drawGrassTuft: drawGrassTuft, drawLeaf: drawLeaf, drawPlant: drawPlant,
    drawDaisy: drawDaisy, drawFirefly: drawFirefly, drawRock: drawRock, drawFence: drawFence, drawSheep: drawSheep,
    drawDialog: drawDialog, drawTracedBackground: drawTracedBackground, drawTracedLayer: drawTracedLayer,
    FIREFLIES: FIREFLIES, SPARKLES: SPARKLES, smoothPath: smoothPath, drawCanopies: drawCanopies, fillStyleOf: fillStyleOf
  };
  if (prevBG) global.Meadow.BG = prevBG;
})(typeof window !== 'undefined' ? window : globalThis);
