// Words as in a comic: a sheep speaks in a bubble that points to it and goes where it goes. A whisper has a dashed outline, a shout a
// jagged one. The bubble is one drawn line round the text, made to its size.
import { clamp, smooth } from './util.js';
import { speech } from './speech.js';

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

// a shout: spikes all round, the longest one points to the speaker
const burst = (w, h, tx, tip, up = false) => {
  const n = 2 * Math.round((w + h) / 26),
    at = [];
  let far = 0,
    best = 1e9;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI,
      c = Math.cos(a),
      s = Math.sin(a),
      out = i & 1 ? 9 + 7 * Math.abs(Math.sin(i * 2.7)) : -1, // no two spikes alike
      p = [
        w / 2 + Math.sign(c) * Math.pow(Math.abs(c), 0.55) * (w / 2 + out),
        h / 2 + Math.sign(s) * Math.pow(Math.abs(s), 0.55) * (h / 2 + out),
      ],
      d = Math.abs(p[0] - tx) + (s > 0 === up ? 1e6 : 0);
    if (i & 1 && d < best) {
      best = d;
      far = i;
    }
    at.push(p);
  }
  at[far] = [tip[0], tip[1] + (up ? -6 : 6)];
  return 'M' + at.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L') + 'Z';
};

const MUMBLE =
  '<svg class="mumble" width="62" height="16" viewBox="0 0 62 16" aria-hidden="true"><path d="M3 9q5-9 9 0t9 0 9 0 9 0 9 0 9 0"/></svg>';

export class Talk {
  constructor(M) {
    this.M = M;
    this.now = null; // { l: who, el, path, w, h, t, time }
  }
  // the player's turn: what they may say, as bubbles at the lower edge. done(i) says which one it was
  ask(choices, done) {
    if (this.now) this.now.time = Infinity; // the question stays as long as the answer takes
    const box = document.createElement('div');
    box.className = 'reply';
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', 'Your answer');
    choices.forEach(({ text, ln }, i) => {
      const b = document.createElement('button');
      b.textContent = text;
      if (ln) b.dataset.ln = `fence:${ln}`; // see mark() in story.js
      b.onclick = () => {
        if (box.classList.contains('said')) return;
        box.classList.add('said');
        b.classList.add('on');
        this.hush();
        setTimeout(() => {
          box.remove();
          document.body.classList.remove('asking');
          done(i);
        }, 1100);
      };
      box.append(b);
    });
    document.body.append(box);
    document.body.classList.add('asking');
  }
  // a sheep (l = one of M.living, M.jumpers ...) says something for `time` seconds. Its mouth is done after `within` seconds;
  // mood: see speech.js
  say(l, text, { time = 5, within = time, whisper = false, shout = false, mood, ln } = {}) {
    this.hush();
    l.q.speak(speech(text, { whisper, shout, mood, within: Math.max(0.4, within - 0.2), fill: !text, base: l.q.sad ? -0.5 : 0 }));
    const el = document.createElement('div'),
      svg = document.createElementNS(NS, 'svg'),
      path = document.createElementNS(NS, 'path'),
      p = document.createElement('p');
    el.className = 'bubble' + (whisper ? ' whisper' : shout ? ' shout' : '');
    el.setAttribute('role', 'status');
    if (ln) el.dataset.ln = `fence:${ln}`;
    svg.setAttribute('aria-hidden', 'true');
    svg.append(path);
    el.append(svg, p);
    document.body.append(el);
    if (text) p.textContent = text;
    else p.innerHTML = MUMBLE; // too quiet for us
    const w = p.offsetWidth,
      h = p.offsetHeight;
    svg.setAttribute('viewBox', `${-PAD} ${-PAD} ${w + 2 * PAD} ${h + 2 * PAD}`);
    svg.classList.add('line');
    svg.setAttribute('width', w + 2 * PAD);
    svg.setAttribute('height', h + 2 * PAD);
    this.now = { l, el, path, w, h, t: 0, time, shape: shout ? burst : outline };
    this.place();
  }
  // is a mouth moving?
  get speaking() {
    return !!this.now?.l.q.speaking;
  }
  // what was said to stay may go now, unless a question follows
  release() {
    if (this.now?.time === Infinity) this.now.time = this.now.t + 1;
  }
  hush() {
    const b = this.now;
    this.now = null;
    if (!b) return;
    b.l.q.speak(null);
    b.el.classList.add('off');
    setTimeout(() => b.el.remove(), 400);
  }
  // over the head of whoever speaks, but always on the screen; the tail leans to the speaker
  place() {
    const { l, el, path, w, h, shape } = this.now,
      M = this.M,
      v = M.view,
      z = l.act?.sc ?? 1,
      k = M.W / v.w,
      s = l.s.size * z,
      hx = (l.m.position.x + l.q.m.headG.position.x * (s / 410) - v.x0) * k,
      top = (-l.m.position.y - s * (0.47 - 0.12 * l.q.p.lie) - v.y0) * k,
      up = top - h - 26 < EDGE, // no room above: it hangs below
      side = EDGE + (shape === burst ? 16 : 0), // room for the spikes
      x = clamp(hx - w * 0.42, side, Math.max(side, M.W - w - side)),
      y = up
        ? Math.min(top + s * k * 0.95, M.H - h - EDGE)
        : top > M.H // from below the picture: high enough to leave room for the answers
          ? M.H * 0.72 - h
          : Math.min(top - h - 20, M.H - h - 40),
      tx = clamp(hx - x, 34, w - 34);
    if (z > 2) {
      // right in front of the screen: beside the face, on the free side
      const fx = (l.act.face.x - v.x0) * k,
        fy = (l.act.face.y - v.y0) * k,
        r = l.act.face.r * k,
        X = Math.max(EDGE, Math.min(fx - r * 0.5 - w, M.W * 0.5 - w * 0.5)),
        Y = Math.max(EDGE + 6, fy - r * 1.5 - h);
      path.setAttribute('d', shape(w, h, w - 40, [Math.min(w + 4, fx - X - r * 0.35), h + 30]));
      el.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`;
      el.style.setProperty('--tx', w - 20 + 'px');
      return;
    }
    path.setAttribute('d', shape(w, h, tx, [clamp(hx - x, tx - 16, tx + 16), up ? -17 : h + 17], up));
    el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    el.style.setProperty('--tx', tx + 'px');
  }
  update(dt) {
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
