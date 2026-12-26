// The wide meadow: the signature painting is the middle of a world seven screens wide. Left to right:
//   -3 the bay: the meadow ends at a chalk cliff, the sea below, white cliffs across the bay
//   -2 the hedge: one rounded hill with a trimmed hedge on its crest; sheep jump it and are counted (start screen)
//   -1 the pond with its shy koi
//    0 the signature painting
//    1 the village hill (a second hamlet) and the start of the forest
//    2, 3 the forest
// The side screens are painted here in the painting's own colours (sampled from it), from feature lines that run
// across the whole world (so neighbouring side screens join exactly), and dressed with the approved drawing-kit
// elements; the screens next to the painting melt into its edge. The view scrolls; the moon stays put on screen.
import * as THREE from 'three';
import { Signature3D, DW, DH, LOOKS, mk, texOf, premult, depthAt } from './signature.js';
import { renderElement } from '../treekit/engine.js';
import { village as kitVillage, daisy as kitDaisy } from '../treekit/elements.js';
import { elementSprite } from './lib/engine.js';
import { cloudKit } from './lib/kits.js';
import { LivingSheep } from '../sheeplife.js';
import { Pond } from './pond.js';
import { plainVert, glowFrag } from './scene3d.js';
import { paintCoast, paintWood, trunk, canopy, seaMask, streamMask, seaFrag, streamFrag, beamFrag, lampFrag, COAST_CREST, WOOD_FLOOR, WOOD0, LIGHT, SEA, CX } from './wilds.js';

const NL = 3, NR = 3;                              // side screens to the left and right of the painting
const L0 = -NL * DW, R1 = (NR + 1) * DW;
const rnd = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
export const HEDGE = { x: -2508, y: 612, w: 470, h: 205 };   // hedge: centre x, foot y, size
const POND = { x: -800, y: 824, rx: 292, ry: 36 };

// feature lines (top edges, world design units), one set left of the painting and one right of it
const LZ = {
  bankA: [[-5016, 452], [-4500, 436], [-4100, 400], [-3700, 428], [-3100, 462], [-2500, 428], [-1900, 452], [-1300, 432], [-800, 420], [-420, 404], [-200, 320], [-90, 248], [0, 210]],
  bankB: [[-5016, 482], [-4400, 474], [-4000, 470], [-3600, 520], [-2400, 548], [-1400, 530], [-700, 512], [-280, 470], [-90, 390], [0, 345]],
  bankC: [[-5016, 640], [-3900, 600], [-3000, 588], [-1800, 594], [-900, 580], [-300, 584], [0, 570]],
  far: [[-3700, 700], [-3560, 640], [-3400, 634], [-2900, 632], [-2300, 640], [-1700, 628], [-1120, 650], [-820, 622], [-520, 652], [-220, 640], [0, 646]],
  main: [...COAST_CREST, [-3270, 640], [-3150, 628], [-2800, 604], [-2508, 598], [-2200, 606], [-1880, 640], [-1640, 664], [-1460, 638], [-1300, 614],
    [-1130, 640], [-950, 694], [-700, 728], [-450, 738], [-200, 724], [0, 710]],
  front: [[-3760, 990], [-3640, 930], [-3500, 880], [-3300, 854], [-2900, 864], [-2508, 870], [-2100, 862], [-1700, 842], [-1300, 818], [-1020, 842], [-760, 856], [-500, 838], [-200, 812], [0, 798]],
};
const RZ = {
  bankA: [[1672, 265], [1780, 340], [1950, 420], [2300, 440], [2800, 452], [3400, 462], [6688, 470]],
  bushes: [[1672, 513], [1900, 536], [2200, 552], [2500, 556], [2800, 550], [3344, 540], [6688, 540]],
  far: [[1672, 576], [1850, 584], [2050, 596], [2300, 616], [2600, 640], [3000, 650], [3400, 642], [4200, 652], [5200, 646], [6688, 650]],
  main: [[1672, 770], [1900, 746], [2150, 702], [2400, 652], [2620, 624], ...WOOD_FLOOR.filter(([x]) => x > 2800)],
  front: [[1672, 845], [2000, 836], [2400, 816], [2800, 830], [3000, 860], [3200, 920], [3344, 990], [6688, 990]],
};
const zoneOf = (x) => (x < 0 ? LZ : RZ);
const at = (pts, x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, b] = pts[i - 1], [c, d] = pts[i], t = (x - a) / (c - a), s = t * t * (3 - 2 * t); return b + (d - b) * s; } return pts[pts.length - 1][1]; };
const line = (pts, step = 12) => { const out = []; for (let x = pts[0][0]; x <= pts[pts.length - 1][0]; x += step) out.push([x, at(pts, x)]); out.push(pts[pts.length - 1]); return out; };
const vgrad = (c, stops) => { const y0 = stops[0][0], y1 = stops[stops.length - 1][0], g = c.createLinearGradient(0, y0, 0, y1); for (const [y, col] of stops) g.addColorStop((y - y0) / (y1 - y0), col); return g; };

// a band from a top edge down to the bottom; puff = round bumps along the edge (cloud banks, tree lines);
// lo/hi limit it to part of the line
function band(c, pts, fill, o = {}) {
  const P = line(pts).filter(([x]) => (o.lo == null || x >= o.lo) && (o.hi == null || x <= o.hi)); if (P.length < 2) return;
  const x0 = P[0][0], x1 = P[P.length - 1][0];
  // next to the painting the edge flattens out to meet the painting's own band exactly (no bumps at the join)
  const flat = (x) => Math.min(1, Math.min(Math.abs(x), Math.abs(x - DW)) / 110);
  c.save(); c.fillStyle = fill; c.beginPath(); c.moveTo(x0, DH + 2); for (const [x, y] of P) c.lineTo(x, y + (o.puff ? o.puff * 0.55 * flat(x) : 0)); c.lineTo(x1, DH + 2); c.closePath(); c.fill();
  if (o.puff) { const R = rnd(o.seed || 7); for (let x = pts[0][0] - 20; x < pts[pts.length - 1][0] + 40;) { const r = o.puff * (0.6 + R() * 0.7); if (x > x0 - r && x < x1 + r && flat(x) > 0.75) { c.beginPath(); c.arc(x, at(pts, x) + r * 0.9, r, 0, 7); c.fill(); } x += r * (1.1 + R() * 0.5); } }
  c.restore();
}
// a cloud bank / tree line with a paler rim along its top (the bank drawn again a little lower over a pale copy)
function bank(c, pts, rim, body, o, mask) { if (!mask) band(c, pts, rim, o); band(c, pts.map(([x, y]) => [x, y + (mask ? 0 : o.rim || 7)]), mask ? '#fff' : body, o); }
const clipBelow = (c, pts, lo, hi) => { const P = line(pts).filter(([x]) => x >= lo && x <= hi); c.beginPath(); c.moveTo(P[0][0], DH + 2); for (const [x, y] of P) c.lineTo(x, y); c.lineTo(P[P.length - 1][0], DH + 2); c.closePath(); c.clip(); };

// paints one side screen (x0 .. x0 + DW) in world coordinates. mask: white wherever it isn't open sky.
function paintScreen(c, x0, bgC, mask) {
  const Z = zoneOf(x0), X1 = x0 + DW, bay = x0 === L0, wood = x0 >= 2 * DW, R = rnd(Math.abs(x0) + 21), lo0 = x0 - 200, hi0 = X1 + 200;
  if (!mask) { c.fillStyle = vgrad(c, [[0, '#00143d'], [120, '#011e4d'], [240, '#04295f'], [360, '#01306b'], [440, '#013473'], [620, '#033e80']]); c.fillRect(x0 - 2, 0, DW + 4, DH); }
  if (Z.bankA) bank(c, Z.bankA, '#4a86d2', vgrad(c, [[220, '#3170c4'], [320, '#2562b6'], [460, '#1f5cac']]), { puff: 64, seed: 3, lo: lo0, hi: hi0 }, mask);
  if (Z.bankB) bank(c, Z.bankB, '#2a68b8', vgrad(c, [[340, '#11468f'], [560, '#155299']]), { puff: 50, seed: 5, lo: lo0, hi: hi0 }, mask);
  if (Z.bankC) bank(c, Z.bankC, '#3b7fca', vgrad(c, [[560, '#2468b8'], [650, '#1f6bb8']]), { puff: 36, seed: 9, rim: 5, lo: lo0, hi: hi0 }, mask);
  if (Z.bushes) bank(c, Z.bushes, '#17698f', vgrad(c, [[320, '#0b4d72'], [600, '#083a5c']]), { puff: 62, seed: 11, rim: 6, lo: lo0, hi: hi0 }, mask);
  if (wood) { paintWood(c, mask, [x0, X1]); return; }
  const lo = bay ? -3700 : x0 - 20;
  c.save();
  bank(c, Z.far, '#2a9a86', vgrad(c, [[590, '#1c847c'], [650, '#0d6a7c'], [720, '#147164']]), { rim: 4, lo, hi: X1 + 20 }, mask);
  // the main hill: lime at the crest, deeper green lower down; a bright crest line and soft light patches
  band(c, Z.main, mask ? '#fff' : vgrad(c, [[596, '#b9e21a'], [640, '#95d41a'], [700, '#66c022'], [760, '#3eab30'], [840, '#37a436']]), { lo, hi: X1 + 20 });
  if (!mask) {
    c.save(); clipBelow(c, Z.main, lo, X1 + 20); const P = line(Z.main).filter(([x]) => x >= lo - 180 && x <= X1 + 180);
    c.filter = 'blur(6px)'; c.strokeStyle = 'rgba(214,240,44,.8)'; c.lineWidth = 18; c.beginPath(); P.forEach(([x, y], i) => (i ? c.lineTo(x, y + 7) : c.moveTo(x, y + 7))); c.stroke();
    // slopes facing the upper left catch the light, the others fall into shade, as on the painting's hill
    c.filter = 'blur(26px)';
    for (let i = 1; i < P.length - 1; i += 3) { const s = P[i + 1][1] - P[i - 1][1]; if (s < -1.2) { c.fillStyle = 'rgba(190,232,40,.16)'; c.beginPath(); c.ellipse(P[i][0], P[i][1] + 40, 70, 34, 0, 0, 7); c.fill(); } else if (s > 1.2) { c.fillStyle = 'rgba(10,90,60,.14)'; c.beginPath(); c.ellipse(P[i][0], P[i][1] + 46, 70, 34, 0, 0, 7); c.fill(); } }
    c.filter = 'blur(18px)';
    for (let i = 0; i < 6; i++) { const x = x0 + 330 + R() * (DW - 660), y = at(Z.main, x) + 50 + R() * 60; c.fillStyle = R() < 0.5 ? 'rgba(170,225,40,.24)' : 'rgba(20,120,60,.2)'; c.beginPath(); c.ellipse(x, y, 120 + R() * 140, 16 + R() * 14, 0, 0, 7); c.fill(); }
    if (Z === RZ) { c.filter = 'none'; const g = c.createLinearGradient(2800, 0, 6688, 0); g.addColorStop(0, 'rgba(4,40,44,0)'); g.addColorStop(0.29, 'rgba(4,40,44,.38)'); g.addColorStop(0.5, 'rgba(4,40,44,.3)'); g.addColorStop(0.65, 'rgba(4,36,48,.48)'); g.addColorStop(1, 'rgba(4,30,50,.6)'); c.fillStyle = g; c.fillRect(Math.max(x0, 2800), 560, X1 - Math.max(x0, 2800) + 20, DH); }
    // the pond's bank: a dip of darker grass with a pale lip on the far side
    if (x0 === -DW) { c.filter = 'blur(3px)'; c.fillStyle = 'rgba(12,96,58,.55)'; c.beginPath(); c.ellipse(POND.x, POND.y + 4, POND.rx + 36, POND.ry + 18, 0, 0, 7); c.fill();
      c.strokeStyle = 'rgba(190,232,60,.5)'; c.lineWidth = 5; c.beginPath(); c.ellipse(POND.x, POND.y - 2, POND.rx + 22, POND.ry + 10, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); }
    c.restore();
  }
  // the coast is painted over the hill's left end and melts into it before the hedge screen begins
  if (bay) { if (mask) paintCoast(c, true); else { const L = mk(c.canvas.width, c.canvas.height), k = L.getContext('2d'); k.setTransform(c.getTransform()); paintCoast(k, false);
    k.globalCompositeOperation = 'destination-in'; const g = k.createLinearGradient(-3600, 0, -3380, 0); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = g; k.fillRect(x0 - 10, 0, DW + 40, DH + 4); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(L, 0, 0); c.restore(); } }
  band(c, Z.front, mask ? '#fff' : vgrad(c, [[795, '#127a50'], [860, '#0b6d53'], [941, '#055c57']]), { lo, hi: X1 + 20 });
  if (!mask && Z === RZ) { const g = c.createLinearGradient(2800, 0, 3900, 0); g.addColorStop(0, 'rgba(4,40,44,0)'); g.addColorStop(1, 'rgba(4,40,44,.35)'); c.save(); clipBelow(c, Z.front, x0 - 20, X1 + 20); c.fillStyle = g; c.fillRect(Math.max(x0, 2800), 780, X1 - Math.max(x0, 2800) + 20, DH); c.restore(); }
  c.restore();
  if (x0 === DW) paintWood(c, mask, [x0, X1]);   // the wood's first stems rise at the end of the village hill
  if (!mask && (x0 === -DW || x0 === DW)) {
    // the edge next to the painting melts into the painting's own edge: its last strip, mirrored, fading out
    const W = 240, s = mk(W * 4, DH * 2), sx = s.getContext('2d'), right = x0 === DW;
    const kw = bgC.width / DW * W; sx.save(); sx.translate(s.width, 0); sx.scale(-1, 1); sx.drawImage(bgC, right ? bgC.width - kw : 0, 0, kw, bgC.height, 0, 0, s.width, s.height); sx.restore();   // mirrored, so its shapes carry on
    // how much of it shows: the hills fade out over the whole strip, the sky banks over its first 90 units only
    const m = mk(s.width, s.height), mx = m.getContext('2d'), fade = (u) => { const g = mx.createLinearGradient(right ? 0 : s.width, 0, right ? s.width * u : s.width * (1 - u), 0); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); return g; };
    mx.fillStyle = fade(1); mx.fillRect(0, 0, m.width, m.height);
    mx.globalCompositeOperation = 'destination-in'; const gv = mx.createLinearGradient(0, 0, 0, m.height); gv.addColorStop(0, 'rgba(0,0,0,0)'); gv.addColorStop(520 / DH, 'rgba(0,0,0,0)'); gv.addColorStop(600 / DH, '#000'); gv.addColorStop(1, '#000'); mx.fillStyle = gv; mx.fillRect(0, 0, m.width, m.height);
    const sk = mk(m.width, m.height), kx = sk.getContext('2d'); kx.fillStyle = fade.call(null, 90 / W); kx.fillStyle = (() => { const g = kx.createLinearGradient(right ? 0 : sk.width, 0, right ? sk.width * 90 / W : sk.width * (1 - 90 / W), 0); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); return g; })(); kx.fillRect(0, 0, sk.width, sk.height);
    if (right) { kx.globalCompositeOperation = 'destination-in'; const gk = kx.createLinearGradient(0, 0, 0, sk.height); gk.addColorStop(0, '#000'); gk.addColorStop(420 / DH, '#000'); gk.addColorStop(470 / DH, 'rgba(0,0,0,0)'); gk.addColorStop(1, 'rgba(0,0,0,0)'); kx.fillStyle = gk; kx.fillRect(0, 0, sk.width, sk.height); }   // not the painting's village behind the hill
    mx.globalCompositeOperation = 'source-over'; mx.drawImage(sk, 0, 0);
    sx.globalCompositeOperation = 'destination-in'; sx.drawImage(m, 0, 0);
    c.drawImage(s, right ? DW : -W, 0, W, DH);
  }
}

// the hedge: a trimmed, rounded hedge seen end-on, lit from the upper left like the trees
function paintHedge(c) {
  const { x, y, w, h } = HEDGE, x0 = x - w / 2, top = y - h;
  c.fillStyle = 'rgba(8,60,40,.35)'; c.beginPath(); c.ellipse(x, y - 2, w * 0.56, 12, 0, 0, 7); c.fill();
  const body = () => { c.beginPath(); c.moveTo(x0 + 14, y); c.lineTo(x0 + 4, top + 50); c.quadraticCurveTo(x0, top + 8, x0 + 46, top + 4); c.lineTo(x0 + w - 46, top + 2); c.quadraticCurveTo(x0 + w + 2, top + 6, x0 + w - 4, top + 52); c.lineTo(x0 + w - 12, y); c.closePath(); };
  const lumps = () => { const R = rnd(31); c.beginPath(); for (let u = x0 + 26; u < x0 + w - 20; u += 30 + R() * 14) { c.moveTo(u + 24, top + 12); c.arc(u, top + 10 + R() * 5, 20 + R() * 8, 0, 7); } for (let v = top + 40; v < y - 20; v += 32) { c.moveTo(x0 + 30, v); c.arc(x0 + 12, v, 17 + R() * 5, 0, 7); c.moveTo(x0 + w + 6, v); c.arc(x0 + w - 12, v, 17 + R() * 5, 0, 7); } };
  c.save(); const g = c.createLinearGradient(x0, top, x0 + w * 0.7, y); g.addColorStop(0, '#9fdc22'); g.addColorStop(0.35, '#4cb12e'); g.addColorStop(0.75, '#1d8a44'); g.addColorStop(1, '#0d6a4a');
  c.fillStyle = g; body(); c.fill(); lumps(); c.fill();
  // leafy dabs: lit ones toward the upper left, shaded ones lower right; the foot in shade
  c.save(); body(); c.clip(); const R = rnd(77);
  for (let i = 0; i < 90; i++) { const u = x0 + R() * w, v = top + R() * h, lit = (u - x0) / w + (v - top) / h < 0.9;
    c.fillStyle = lit ? `rgba(200,240,70,${0.18 + R() * 0.2})` : `rgba(6,70,60,${0.18 + R() * 0.22})`; c.beginPath(); c.ellipse(u, v, 9 + R() * 9, 6 + R() * 5, R() * 3, 0, 7); c.fill(); }
  const sh = c.createLinearGradient(0, y - 46, 0, y); sh.addColorStop(0, 'rgba(4,50,50,0)'); sh.addColorStop(1, 'rgba(4,50,50,.55)'); c.fillStyle = sh; c.fillRect(x0 - 10, y - 46, w + 20, 50);
  c.restore();
  c.strokeStyle = 'rgba(220,250,90,.55)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x0 + 8, top + 70); c.quadraticCurveTo(x0 + 2, top + 10, x0 + 60, top + 4); c.lineTo(x0 + w * 0.6, top + 2); c.stroke();
  c.restore();
}

export class WideMeadow extends Signature3D {
  constructor(canvas) { super(canvas); this.WX0 = L0; this.WW = (NL + NR + 1) * DW; this.count = 0; }

  get screens() { const s = []; for (let i = -NL; i <= NR; i++) if (i) s.push(i * DW); return s; }
  sideCrests() {
    const pts = (k) => [...line(LZ[k], 24).filter(([x]) => x < 0), ...line(RZ[k], 24).filter(([x]) => x > DW)];
    return { main: [[L0, 760], ...pts('main'), [R1, 700]], front: [[L0, 850], ...pts('front'), [R1, 850]] };
  }
  // the world at half size for the sky and ground-layer maps (side screens as their masks, the painting itself)
  worldStrip(bgC, x, w, h) {
    if (!this._strip) {
      const st = this._strip = mk(this.WW * 0.35, DH * 0.35), sx = st.getContext('2d');   // fine enough for the moon's edge behind the leaves
      for (const x0 of this.screens) sx.drawImage(this.sideMask[x0], (x0 - L0) * 0.35, 0, DW * 0.35, DH * 0.35);
      sx.drawImage(bgC, -L0 * 0.35, 0, DW * 0.35, DH * 0.35);
    }
    x.drawImage(this._strip, 0, 0, w, h);
  }
  // like baked(), at a fixed scale k (the side skies and hills are soft: full resolution would only cost memory)
  bakedAt(name, k, x, y, w, h, paint) {
    (this.bakeable = this.bakeable || {})[name] = { rect: [x, y, w, h], paint, k };
    const c = mk(w * k, h * k), cx = c.getContext('2d'); cx.setTransform(k, 0, 0, k, -x * k, -y * k);
    const im = this.bakedImgs && this.bakedImgs[name]; if (im) cx.drawImage(im, x, y, w, h); else paint(cx); return c;
  }
  // order slots between the painting's own layers (fractions keep each side item in its place)
  slot(base) { let k = 0; return () => base + (++k) * 0.0015; }
  lay(next, canvas, x, y, w, h, o) { const save = this.order, m = this.layer(canvas, x, y, w, h, o); this.order = save; m.renderOrder = next(); return m; }
  flipped(src) { this._flip = this._flip || new WeakMap(); let c = this._flip.get(src); if (!c) { c = mk(src.width, src.height); const x = c.getContext('2d'); x.translate(src.width, 0); x.scale(-1, 1); x.drawImage(src, 0, 0); this._flip.set(src, c); } return c; }

  async addSides(stage, ctx) {
    const S = this.S, scene = this.scene;
    if (stage === 'paint') {
      for (const j of this.jumpers || []) j.q.dispose(); this.jumpers = []; this._late = null;
      this.sideC = {}; this.sideDepth = {}; this.sideMask = {}; this._strip = null;
      for (const x0 of this.screens) {
        this.sideC[x0] = this.bakedAt('side' + x0 / DW, x0 === L0 || x0 >= 2 * DW ? 1.4 : x0 === DW ? 1.2 : 0.9, x0, 0, DW, DH, (c) => paintScreen(c, x0, ctx.bgC, false));
        const m = mk(DW / 2, DH / 2), mx = m.getContext('2d'); mx.setTransform(0.5, 0, 0, 0.5, -x0 * 0.5, 0); paintScreen(mx, x0, null, true);
        const sm = this.sideMask[x0] = mk(DW / 2, DH / 2), smx = sm.getContext('2d'); smx.fillStyle = '#000'; smx.fillRect(0, 0, sm.width, sm.height); smx.drawImage(m, 0, 0);
        // depth: open sky 0, everything else by its height on screen, as in the painting's own depth map
        const d = this.sideDepth[x0] = mk(DW / 2, DH / 2), dx = d.getContext('2d'); dx.fillStyle = '#000'; dx.fillRect(0, 0, d.width, d.height);
        const g = mx.createLinearGradient(0, 430 / 2, 0, DH / 2); g.addColorStop(0, '#060606'); g.addColorStop(1, '#fff');
        mx.setTransform(1, 0, 0, 1, 0, 0); mx.globalCompositeOperation = 'source-in'; mx.fillStyle = g; mx.fillRect(0, 0, m.width, m.height); dx.drawImage(m, 0, 0);
      }
      return;
    }
    if (stage === 'bg') {
      const base = ctx.bg.material.uniforms, pd = base.depthMap.value.image;
      for (const t of [base.map.value, base.depthMap.value]) { t.wrapS = THREE.MirroredRepeatWrapping; t.needsUpdate = true; }   // parallax samples past the painting's edge see it mirrored, like the strip beside it
      for (const x0 of [-DW, DW]) {
        const d = this.sideDepth[x0], dx = d.getContext('2d'), W = 300 / 2, right = x0 === DW, s = mk(W, d.height), sx = s.getContext('2d'), kw = pd.width / DW * 300;
        sx.save(); sx.translate(W, 0); sx.scale(-1, 1); sx.drawImage(pd, right ? pd.width - kw : 0, 0, kw, pd.height, 0, 0, W, d.height); sx.restore();
        sx.globalCompositeOperation = 'destination-in'; const g = sx.createLinearGradient(0, 0, W, 0); g.addColorStop(right ? 0 : 1, '#000'); g.addColorStop(right ? 1 : 0, 'rgba(0,0,0,0)'); sx.fillStyle = g; sx.fillRect(0, 0, W, d.height);
        dx.drawImage(s, right ? 0 : d.width - W, 0);
        // in this sky the painting's far clouds end in a round puff (only what is painted has depth)
        const gx = right ? 0 : d.width - W, gw = W, D = dx.getImageData(gx, 0, gw, d.height), K = this.sideMask[x0].getContext('2d').getImageData(gx, 0, gw, d.height).data;
        for (let i = 0; i < K.length; i += 4) if (K[i] < 20) { const n = i / 4, X = n % gw, Y = Math.floor(n / gw) * 2, u = (right ? X : gw - 1 - X) * 2 / 86, v = (300 - Y) / 95; if (u * u + v * v < 1) continue; D.data[i] = D.data[i + 1] = D.data[i + 2] = 0; } dx.putImageData(D, gx, 0);
      }
      for (const x0 of this.screens) {
        const t = new THREE.CanvasTexture(this.sideC[x0]); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
        const dt = new THREE.CanvasTexture(this.sideDepth[x0]); dt.generateMipmaps = false; dt.minFilter = THREE.LinearFilter;
        const uniforms = { ...base, map: { value: t }, depthMap: { value: dt }, uHillN: { value: ctx.hillMap(this.sideC[x0], this.sideDepth[x0]) }, uX0: { value: x0 } };
        const m = new THREE.Mesh(new THREE.PlaneGeometry(DW + 3, DH), new THREE.ShaderMaterial({ vertexShader: plainVert, fragmentShader: ctx.bgFrag, depthTest: false, depthWrite: false, uniforms }));
        m.position.set(x0 + DW / 2, -DH / 2, 0); m.renderOrder = ctx.order; scene.add(m);
      }
      // moving parts painted by shaders: the sea's glitter and surf, the stream, moonbeams in the wood, the lighthouse
      const tex = (cv) => { const t = new THREE.CanvasTexture(cv); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; };
      const over = (frag, x, y, w, h, uniforms, order) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), premult(new THREE.ShaderMaterial({ vertexShader: plainVert, fragmentShader: frag, uniforms: { uTime: S.uTime, uMoon: S.uMoon, uCam: S.uCam, ...uniforms } }))); m.position.set(x, -y, 0); m.renderOrder = ctx.order + order; scene.add(m); return m; };
      over(seaFrag, L0 + DW / 2, DH / 2, DW, DH, { uMask: { value: tex(seaMask()) } }, 0.01);
      over(streamFrag, 3.5 * DW, DH / 2, DW, DH, { uMask: { value: tex(streamMask(3 * DW)) } }, 0.01);
      for (const x of [4190, 5905]) over(beamFrag, x, DH / 2, 1600, DH, { uAt: { value: new THREE.Vector2(x, 0) }, uK: { value: 0.34 } }, 0.012);
      over(lampFrag, LIGHT.x, LIGHT.y - LIGHT.h * 0.815, 1100, 1100, {}, 0.011);
      return;
    }
    if (stage === 'stars') {
      // stars in the side skies (the painting's twinkle), and a big sparkle on each screen
      const R = rnd(91), pts = [], open = {}; for (const x0 of this.screens) { const k = mk(209, 118), kx = k.getContext('2d', { willReadFrequently: true }); kx.drawImage(this.sideMask[x0], 0, 0, 209, 118); open[x0] = kx.getImageData(0, 0, 209, 118).data; }
      const isOpen = (x0, x, y) => { const i = Math.min(208, Math.max(0, Math.round((x - x0) / 8))), j = Math.min(117, Math.round(y / 8)); return open[x0][(j * 209 + i) * 4] < 20; };
      for (const x0 of this.screens) for (let i = 0; i < 46; i++) { const x = x0 + 20 + R() * (DW - 40), Z = zoneOf(x0), top = Math.min(at(Z.bankA, x), Z.bushes ? at(Z.bushes, x) : 999) - 30, y = 12 + R() * Math.max(10, top - 12); if (!isOpen(x0, x, y) || !isOpen(x0, x, y + 9)) continue; pts.push([x, y, R() < 0.08 ? 3.6 : 0.9 + R() * 1.6]); }
      const n = pts.length, g = new THREE.BufferGeometry(), sp = new Float32Array(n * 3), ss = new Float32Array(n), sph = new Float32Array(n), sc = new Float32Array(n * 3), sx = new Float32Array(n);
      const tints = [[0.93, 0.95, 1], [0.78, 0.86, 1], [1, 0.93, 0.78], [1, 0.84, 0.66], [0.9, 0.9, 1]];
      pts.forEach(([x, y, s], i) => { sp[i * 3] = x; sp[i * 3 + 1] = -y; ss[i] = s; sph[i] = i * 3.7 + 1; sc.set(tints[i % 5], i * 3); });
      for (const [k, a, d] of [['position', sp, 3], ['aSize', ss, 1], ['aPh', sph, 1], ['aCol', sc, 3], ['aX', sx, 1]]) g.setAttribute(k, new THREE.BufferAttribute(a, d));
      const st = new THREE.Points(g, this.stars.material); st.renderOrder = ctx.order; st.userData = { depth: 0, bx: 0 }; st.frustumCulled = false; scene.add(st); this.movers.push(st); st.layers.enable(1);
      const M = window.Meadow, next = this.slot(ctx.order);
      for (const x0 of this.screens) { const wood = x0 >= 2 * DW, x = wood ? x0 + 800 + R() * 90 : x0 + 300 + R() * (DW - 600), y = wood ? 175 + R() * 30 : 70 + R() * 110, s = wood ? 11 : 14 + R() * 5; if (!isOpen(x0, x, y)) continue;
        const m = this.lay(next, this.paintRect(x - s * 1.6, y - s * 1.6, s * 3.2, s * 3.2, (c) => M.drawSparkle(c, x, y, s, 1)), x - s * 1.6, y - s * 1.6, s * 3.2, s * 3.2, { ox: x, oy: y, depth: 0, lit: false });
        m.userData.ph = x * 0.01; this.sparkles.push(m); }
      return;
    }
    if (stage === 'far') {
      // drifting clouds (from the first three.js meadow): they pass in front of the moon and dim its light
      const next0 = this.slot(ctx.order - 0.5); this.clouds = []; const CR = rnd(17), nc = 7, CW = WOOD0 - 350 - L0;
      for (let i = 0; i < nc; i++) {
        const spr = (this._cloudSpr = this._cloudSpr || {})[i % 5] || (this._cloudSpr[i % 5] = elementSprite(cloudKit(40 + (i % 5)), 0, 0.42 * this.k2)), w = spr.canvas.width / this.k2, h = spr.canvas.height / this.k2;
        const x = L0 + (i + 0.3) * (CW / nc) + CR() * 200, y = 90 + CR() * 95;
        const m = this.lay(next0, spr.canvas, x - w / 2, y - h / 2, w, h, { ox: x, oy: y, depth: 0.05, lit: false });
        m.material.uniforms.uA.value = 0.85; m.userData.drift = 6 + CR() * 5; m.userData.far = L0 + CW; m.userData.hw = w / 2; m.userData.hh = h / 2; this.clouds.push(m);
      }
      this.cover = 0;
      // a second hamlet on the village hill to the right, seated in the hill: the hill's crest covers the houses' feet (kit village: houses at x +100..+470, feet at y +560, per unit of size)
      const next = this.slot(ctx.order);
      const c = this.baked('village-r', 1700, 330, 720, 320, (cx) => {
        cx.save(); cx.beginPath(); cx.moveTo(1700, 330); for (const [x, y] of line(RZ.far)) if (x >= 1700 && x <= 2420) cx.lineTo(x, y + 3); cx.lineTo(2420, 330); cx.closePath(); cx.clip();
        cx.beginPath(); cx.rect(1700, 330, 395, 320); cx.clip();   // houses only: the tower stays the painting's own
        renderElement(cx, kitVillage(), { x: 1800, y: 367, size: 0.42, dpr: cx.getTransform().a }); cx.restore(); });
      this.lay(next, c, 1700, 330, 720, 320, { depth: depthAt(600), lit: false });
      return;
    }
    if (stage === 'main') {
      const next = this.slot(ctx.order), T = Object.fromEntries(this.trees3.map((t) => [t.name, t]));
      const HW = { big: 70, left: 34, right: 44 };
      const tree = (name, X, Y, sc, flip, sway, noShadow, nx = next) => {
        const t = T[name], [bx, by, bw, bh] = t.box, w = bw * sc, h = bh * sc, x = flip ? X - (bx + bw - t.cx) * sc : X + (bx - t.cx) * sc, y = Y + (by - t.baseY) * sc;
        const cv = flip ? this.flipped(t.canvasR) : t.canvas, cr = flip ? this.flipped(t.canvas) : t.canvasR;   // mirrored: its lit-right picture, flipped, is lit from the left
        const m = this.lay(nx, cv, x, y, w, h, { canvasR: cr, ox: X, oy: Y, depth: depthAt(Y), sway, segs: 8, ph: X * 0.01, form: 0.6 });
        if (!noShadow) this.shadow(m, X, Y, HW[name] * 3.2 * sc, HW[name] * 0.42 * sc, 0.42); return m;
      };
      const prop = (name, X, Y, sc, flip, o) => {
        const t = T[name], [bx, by, bw, bh] = t.box, w = bw * sc, h = bh * sc, x = flip ? X - (bx + bw - t.cx) * sc : X + (bx - t.cx) * sc, y = Y + (by - t.baseY) * sc;
        return this.lay(next, flip ? this.flipped(t.canvas) : t.canvas, x, y, w, h, { ox: X, oy: Y, depth: depthAt(Y), sway: 1.2, segs: 4, ph: X * 0.013, form: 0.35, ...o });
      };
      const onMain = (x, d = 0) => at(zoneOf(x).main, x) + d;
      const mid = this.slot(ctx.order + 0.5), front = this.slot(ctx.order + 0.6);
      // the wood is painted; a few great trunks stand in front of it and slide past as you scroll
      const near = (name, x, w, lean, moss) => { const bx = [x - w * 1.5 - 40, -60, w * 3 + 80, DH + 90]; const cv = this.baked(name, ...bx, (c) => trunk(c, { x, foot: 985, w, lean, top: -70, moss }));
        this.lay(front, cv, ...bx, { ox: x, oy: DH, depth: 1, sway: 0, form: 0.3 }); };
      // left screens: the knoll's round tree by the pond; a tree near the cliff
      tree('left', -1300, 618, 1.05, true, 2.6);
      prop('tuft', -1230, 630, 0.9, false);
      // the hedge, centre stage on its hill
      const hb = [HEDGE.x - HEDGE.w / 2 - 20, HEDGE.y - HEDGE.h - 20, HEDGE.w + 40, HEDGE.h + 40];
      this.hedge = this.lay(next, this.baked('hedge', ...hb, paintHedge), ...hb, { ox: HEDGE.x, oy: HEDGE.y, depth: depthAt(HEDGE.y), form: 0.5, sway: 0.4, segs: 2 });
      this.shadow(this.hedge, HEDGE.x, HEDGE.y, HEDGE.w * 0.55, 14, 0.38);
      // right screen: the big tree on its hill, then the forest begins
      tree('big', 2620, 628, 0.66, true, 3);
      prop('tuft', 2470, 652, 0.8, true);
      // the pond (pond.js): night sky and moon mirrored, reeds, lily pads, rim stones, the shy koi
      this.pond = new Pond(scene, S, { x: POND.x, y: POND.y, rx: POND.rx, ry: POND.ry, depth: depthAt(POND.y) }, ctx.pxu, 3, this.firstKoi);
      for (const m of this.pond.meshes) m.renderOrder = next();
      // sheep: the approved moving sheep
      const sheep = (s, jumper, nx = next) => {
        const q = new LivingSheep({ size: s.size, px: this.k2, seed: s.seed, face: s.face, leap: 0.3, ...(LOOKS[s.look] || {}), calm: jumper || matchMedia('(prefers-reduced-motion: reduce)').matches, nap: jumper ? false : undefined });
        const cw = s.size * 1.1, ch = s.size * 0.16;
        const contact = this.lay(nx, this.paintRect(s.x - cw / 2, s.y - 2 - ch / 2, cw, ch, (c) => { c.fillStyle = 'rgba(8,60,40,0.28)'; c.beginPath(); c.ellipse(s.x, s.y - 2, s.size * 0.42, s.size * 0.06, 0, 0, 7); c.fill(); }),
          s.x - cw / 2, s.y - 2 - ch / 2, cw, ch, { ox: s.x, oy: s.y, depth: depthAt(s.y), cool: 0 });
        const m = this.lay(nx, mk(2, 2), s.x - q.w / 2, s.y - q.h + q.foot, q.w, q.h, { ox: s.x, oy: s.y, depth: depthAt(s.y), cool: 0 });
        m.material.uniforms.map.value.dispose(); m.material.uniforms.map.value = q.rt.texture;
        if (jumper) return { q, m, contact, s };
        const sh = this.shadow(m, s.x, s.y, s.size * 0.5, s.size * 0.09, 0.3);
        this.living.push({ q, m, s: { ...s, base: s.y }, contact, sh });
      };
      // the jumpers (sheep that trot up, leap the hedge and are counted, one after another) and the forest sheep are
      // made one per frame once the scene is showing, so the meadow appears sooner
      this.jumpers = []; this._late = [0, 1, 2].map((i) => () => this.jumpers.push({ ...sheep({ x: HEDGE.x, y: HEDGE.y, size: 132, seed: 21 + i, face: 1, look: [1, 3, 8][i] }, true), t0: i * 3.4 + 1.5, counted: false }));
      const pondR = this.slot(ctx.order + 0.45);   // order slots for the two later sheep (in front of the pond's reeds and the big tree)
      this._late.push(() => sheep({ x: -430, y: 808, size: 150, seed: 11, face: -1, look: 8 }, false, pondR), () => sheep({ x: 2330, y: 676, size: 140, seed: 13, face: 1, look: 3 }, false, pondR));
      // one sheep on the cliff top, one on the woodland path, one on a mossy stone by the stream
      this._late.push(() => sheep({ x: CX + 1395, y: 716, size: 104, seed: 27, face: -1, look: 3 }, false, mid), () => sheep({ x: 4205, y: 806, size: 118, seed: 17, face: 1, look: 8 }, false, mid), () => sheep({ x: 6240, y: 832, size: 112, seed: 19, face: -1, look: 1 }, false, mid));
      // tall grass by the pond and on the right hill; tufts beside the hedge
      prop('tallgrass', -1120, 822, 0.8, true); prop('tallgrass', 2470, 760, 0.9, false);
      prop('tuft', HEDGE.x - 300, onMain(HEDGE.x - 300, 16), 0.75, false); prop('tuft', HEDGE.x + 285, onMain(HEDGE.x + 285, 20), 0.65, true);
      this._late.push(() => near('near-a', 3452, 128, 26, 0.35), () => near('near-b', 5046, 150, -30, 0.6), () => near('near-c', 6640, 140, 24, 1));
      return;
    }
    if (stage === 'front') {
      const next = this.slot(ctx.order);
      // daisies (kit), scattered on each side screen (few on the hedge screen and in the deep forest)
      const R = rnd(55), dWith = kitDaisy('Daisy with stem'), dStalk = kitDaisy('Daisy on stalk');
      for (const x0 of this.screens) {
        const Z = zoneOf(x0), list = [], n = x0 === -2 * DW ? 7 : x0 >= 2 * DW ? 0 : 15; if (!n) continue;
        for (let i = 0; i < n; i++) { const x = x0 + 60 + R() * (DW - 120); if (Math.abs(x - POND.x) < 330 || Math.abs(x - HEDGE.x) < 300 || x < -3700 || x > 3050) continue; const top = at(Z.main, x), y = top + 30 + R() * (900 - top - 30); list.push([x, y, 6 + (y - 650) / 26 + R() * 3]); }
        const c = this.bakedAt('daisies' + x0 / DW, 1.3, x0, 560, DW, DH - 560, (cx) => { for (const [x, y, r] of list) { const sz = r / 80; renderElement(cx, r >= 11 ? dWith : dStalk, { x, y: y + (650 - 374) * sz, size: sz, dpr: cx.getTransform().a }); } });
        this.lay(next, c, x0, 560, DW, DH - 560, { ox: x0 + DW / 2, oy: DH, depth: 0.75 });
      }
      // glow plants: the painting's lantern plants (stem + warm bulb), with their glow and warm pool
      const FF = [[-3600, 770, 9, 50], [-3060, 700, 10, 56], [-1560, 704, 10, 56], [-1010, 760, 9, 44], [-150, 690, 11, 70], [1900, 722, 9, 46], [2860, 600, 10, 52], [3240, 650, 11, 64],
        [3900, 780, 10, 54], [4500, 740, 9, 48], [5000, 800, 11, 60], [5600, 760, 10, 52], [6300, 790, 11, 58]];
      for (const [x, y, r, h] of FF) {   // one small sprite per plant
        const bx = [x - r * 2, y - r * 2, r * 4, h + r * 2 + 4];
        this.lay(next, this.paintRect(...bx, (c) => {
          c.strokeStyle = 'rgba(90,170,60,0.85)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - 4, y + h * 0.5, x, y + h); c.stroke();
          c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(x, y, r * 1.05, 0, 7); c.fill(); c.fillStyle = '#fff0a0'; c.beginPath(); c.arc(x - r * 0.2, y - r * 0.2, r * 0.5, 0, 7); c.fill(); }), ...bx, { ox: x, oy: y + h, depth: 0.6 });
      }
      for (const [x, y, rr] of FF) {
        const r = rr * 4, gm = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), premult(new THREE.ShaderMaterial({ vertexShader: plainVert, fragmentShader: glowFrag, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 1 }, uC: { value: new THREE.Vector3(1, 0.7, 0.2) } } })));
        gm.position.set(x, -y, 0); gm.renderOrder = next(); gm.userData = { depth: depthAt(y + 40), bx: x, flick: R() * 6, light: { r: 60 + rr * 8, a: 0.45 }, plant: true };
        scene.add(gm); this.glows.push(gm); this.movers.push(gm);
      }
      return;
    }
    if (stage === 'leaves') {
      // big foreground leaves framing the screens
      const next = this.slot(ctx.order), T = Object.fromEntries(this.trees3.map((t) => [t.name, t]));
      const leaf = (name, X, Y, sc, flip) => { const t = T[name], [bx, by, bw, bh] = t.box, w = bw * sc, h = bh * sc;
        const x = flip ? X - (bx + bw - t.cx) * sc : X + (bx - t.cx) * sc, y = Y + (by - t.baseY) * sc;
        this.lay(next, flip ? this.flipped(t.canvas) : t.canvas, x, y, w, h, { ox: X, oy: Y, depth: 0.95, sway: 0.8, segs: 4, ph: X * 0.02, form: 0.35 }); };
      for (const [n, x, y, s, f] of [['leavesR', -3380, 975, 0.8, false], ['leavesL', -3300, 975, 0.8, true], ['leavesR', -1700, 968, 1.1, false],
        ['leavesL', -1640, 962, 1.1, false], ['leavesRock', -1180, 948, 1.1, true], ['leavesR', -60, 975, 0.8, false],
        ['leavesL', 1760, 975, 0.9, true], ['leavesRock', 2700, 950, 1, false], ['leavesR', 3330, 965, 1.15, false],
        ['leavesR', 5010, 978, 1, false], ['leavesR', 6660, 968, 1.1, false]]) leaf(n, x, y, s, f);
      return;
    }
    if (stage === 'done') {
      const v = this.view; this.arc.x0 = v.x0 + 40; this.arc.x1 = v.x0 + v.w - 40;   // the moon's arch spans the screen you look at
    }
  }

  applySettings() { super.applySettings(); if (this.pond) this.pond.setVisible(this.fx.reflect); }

  sidesFrame(t, dt, shift) {
    if (this._late && this._late.length && t > 0.2) {
      const v = this.view, nearForest = v.x0 + v.w > DW - 300;
      if (nearForest) while (this._late.length) this._late.shift()();
      else for (let i = 0; i < 3 && this._late.length; i++) this._late.shift()();
    }
    if (this.pond) this.pond.update(t, dt, shift);
    // clouds drift across the whole world and wrap round; the more of one covers the moon, the dimmer its light
    let cover = 0; const mx = this.mw.x, my = this.mw.y;
    for (const m of this.clouds || []) {
      const d = m.userData; d.bx += d.drift * dt; if (d.bx - d.hw > d.far + 260) d.bx = L0 - 100 - d.hw; m.material.uniforms.uA.value = 0.85 * Math.min(1, Math.max(0, (d.far + 260 - d.bx) / 260));   // they thin out before the wood
      m.position.x = d.bx + shift(d.depth);
      const ax = Math.abs(mx - m.position.x) / (d.hw * 0.8), ay = Math.abs(my + m.position.y) / (d.hh * 0.8);
      cover = Math.max(cover, Math.max(0, 1 - ax) ** 0.7 * Math.max(0, 1 - ay) ** 0.7);
    }
    this.cover += (cover - this.cover) * Math.min(1, dt * 2);
    this.S.uK.value = this.k * (1 - 0.55 * this.cover);
    // the hedge jumpers: trot in from the left, leap the hedge, land, trot off; one every 3.4 s
    const v = this.view, seen = HEDGE.x + 820 > v.x0 && HEDGE.x - 820 < v.x0 + v.w, lap = 10.2, run = 3.6;
    for (const j of this.jumpers || []) {
      const { q, m, contact, s } = j, p = ((t - j.t0) % lap + lap) % lap;
      const on = t >= j.t0 && p < run; m.visible = contact.visible = on;
      if (!on) { j.counted = false; continue; }
      const xa = HEDGE.x - 760, xb = HEDGE.x + 760, x = xa + (xb - xa) * (p / run);
      const jx0 = HEDGE.x - 300, jx1 = HEDGE.x + 300, k = (x - jx0) / (jx1 - jx0), air = k > 0 && k < 1;
      const ground = at(LZ.main, x) + 14, lift = air ? Math.sin(Math.PI * k) * 280 : Math.abs(Math.sin(p * 9)) * 6;
      if (air && !j.hopping) { q.hop(); j.hopping = true; } if (!air) j.hopping = false;
      if (k >= 0.5 && !j.counted) { j.counted = true; this.count++; this.countPop = t; }
      const fade = Math.min(1, p / 0.4, (run - p) / 0.4);
      m.position.set(x, -(ground - lift), 0); m.rotation.z = air ? -0.35 * Math.cos(Math.PI * k) : 0;
      m.material.uniforms.uA.value = fade; contact.position.set(x, -ground, 0); contact.material.uniforms.uA.value = fade * Math.max(0, 1 - lift / 120);
      if (seen) { q.update(t, dt); q.draw(this.renderer, this.fx.moonlight ? [mx - x, ground - lift - s.size * 0.45 - my] : null); }
    }
  }

  get scrollMin() { return L0 - this.view0.x0; }
  get scrollMax() { return R1 - this.view0.x0 - this.view0.w; }
}
