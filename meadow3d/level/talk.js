// Words as in a comic. A sheep speaks in a bubble that points to it and goes where it goes; the app itself speaks in a box at the edge of
// the picture (caption). A whisper has a dashed outline. The bubble is one drawn line round the text, made to its size.
import { clamp, smooth } from './util.js';

const NS = 'http://www.w3.org/2000/svg',
  PAD = 30, // room round the text for outline and tail
  EDGE = 10; // how near the bubble may come to the edge of the screen

// a soft box w x h with a tail that leaves its lower (or upper) side at `tx` and ends at the point tip
const outline = (w, h, tx, tip, up) => {
  const r = Math.min(h / 2, 30),
    b = 9, // half the width of the tail where it begins
    y = up ? 0 : h,
    a = up ? tx - b : tx + b,
    z = up ? tx + b : tx - b,
    tail = `L${a} ${y} Q${(a + tip[0]) / 2 + (up ? 3 : -3)} ${(y + tip[1]) / 2} ${tip[0]} ${tip[1]} Q${(z + tip[0]) / 2 + (up ? 5 : -5)} ${(y + tip[1]) / 2} ${z} ${y}`,
    c = r * 0.4;
  return `M${r} 0 ${up ? tail : ''} L${w - r} 0 C${w - c} 0 ${w} ${c} ${w} ${r} L${w} ${h - r} C${w} ${h - c} ${w - c} ${h} ${w - r} ${h} ${up ? '' : tail} L${r} ${h} C${c} ${h} 0 ${h - c} 0 ${h - r} L0 ${r} C0 ${c} ${c} 0 ${r} 0Z`;
};

export class Talk {
  constructor(M) {
    this.M = M;
    this.now = null; // { l: who, el, path, w, h, t, time }
    this.box = document.getElementById('caption');
    this.left = 0;
  }
  // a sheep (l = one of M.living, M.jumpers ...) says something for `time` seconds
  say(l, text, { time = 5, whisper = false } = {}) {
    this.hush();
    const el = document.createElement('div'),
      svg = document.createElementNS(NS, 'svg'),
      path = document.createElementNS(NS, 'path'),
      p = document.createElement('p');
    el.className = 'bubble' + (whisper ? ' whisper' : '');
    el.setAttribute('role', 'status');
    svg.setAttribute('aria-hidden', 'true');
    svg.append(path);
    el.append(svg, p);
    document.body.append(el);
    p.textContent = text;
    const w = p.offsetWidth,
      h = p.offsetHeight;
    svg.setAttribute('viewBox', `${-PAD} ${-PAD} ${w + 2 * PAD} ${h + 2 * PAD}`);
    svg.setAttribute('width', w + 2 * PAD);
    svg.setAttribute('height', h + 2 * PAD);
    this.now = { l, el, path, w, h, t: 0, time };
    this.place();
  }
  hush() {
    const b = this.now;
    this.now = null;
    if (!b) return;
    b.el.classList.add('off');
    setTimeout(() => b.el.remove(), 400);
  }
  // the app says something
  caption(text, time = 5) {
    this.box.textContent = text;
    this.box.classList.add('on');
    this.left = time;
  }
  // over the head of whoever speaks, but always on the screen; the tail leans to the speaker
  place() {
    const { l, el, path, w, h } = this.now,
      M = this.M,
      v = M.view,
      k = M.W / v.w,
      s = l.s.size,
      hx = (l.m.position.x + l.q.m.headG.position.x * (s / 410) - v.x0) * k,
      top = (-l.m.position.y - s * (0.47 - 0.12 * l.q.p.lie) - v.y0) * k,
      up = top - h - 26 < EDGE, // no room above: it hangs below
      x = clamp(hx - w * 0.42, EDGE, Math.max(EDGE, M.W - w - EDGE)),
      y = up ? Math.min(top + s * k * 0.95, M.H - h - EDGE) : Math.min(top - h - 20, M.H - h - 40),
      tx = clamp(hx - x, 34, w - 34);
    path.setAttribute('d', outline(w, h, tx, [clamp(hx - x, tx - 16, tx + 16), up ? -17 : h + 17], up));
    el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    el.style.setProperty('--tx', tx + 'px');
  }
  update(dt) {
    if (this.left > 0 && (this.left -= dt) <= 0) this.box.classList.remove('on');
    const b = this.now;
    if (!b) return;
    if ((b.t += dt) > b.time || this.M.room) return this.hush();
    this.place();
    // tired eyes: the words swim, then the lids cover them
    const blur = smooth(0.35, 0.8, this.M.sleep.shut);
    b.el.style.opacity = 1 - blur;
    b.el.style.filter = blur > 0.01 ? `blur(${(blur * 5).toFixed(1)}px)` : '';
  }
}
