// The room behind the one lit window near HQ: The Client's own desk, and on it the drafts of what the App says, in the player's
// handwriting. What was true is crossed out. (The words of the App itself: shleep/content/dialogue/deepwood.ink)
import { THREE, W, H, Sheet, sprite, clamp, smooth, GLOW } from './kit.js';
import { SAID, HAND, canvas, mine, write, sign, mugged } from '../desk.js';
import { keep } from '../keep.js';
const DRAFTS = [
  ['Nobody will answer.', 'Thank you for holding.'],
  ['We sell your nightmares.', SAID.sorry],
  ['We broke it.', SAID.okay],
  ['I am so sorry.', 'Good night, valued sleeper.', '@name'],
];
const INK = '#2a2358',
  WIDE = 1700, // the room goes on to both sides, for wide screens
  PAPER = [450, 340];
const flat = (c) => {
  const t = new THREE.CanvasTexture(c);
  t.premultiplyAlpha = true;
  t.anisotropy = 4;
  return t;
};
const shape = (x, fill, draw, line = 5) => {
  x.beginPath();
  draw();
  x.fillStyle = fill;
  x.fill();
  if (!line) return;
  x.lineWidth = line;
  x.strokeStyle = INK;
  x.stroke();
};
function draft([no, yes, name], i) {
  const [c, x] = canvas(PAPER[0] * 2, PAPER[1] * 2);
  x.scale(2, 2);
  x.fillStyle = '#fbf3df';
  x.fillRect(0, 0, ...PAPER);
  x.strokeStyle = 'rgba(110,130,200,.22)';
  x.lineWidth = 1.5;
  for (let y = 62; y < PAPER[1]; y += 46) {
    x.beginPath();
    x.moveTo(0, y);
    x.lineTo(PAPER[0], y);
    x.stroke();
  }
  // what was true, crossed out twice
  x.fillStyle = '#8b83a8';
  write(x, no, 34, 72, 46, 380, HAND);
  const w = x.measureText(no).width;
  x.strokeStyle = '#c2414b';
  x.lineWidth = 3.5;
  x.lineCap = 'round';
  for (const k of [0, 1]) {
    x.beginPath();
    x.moveTo(26, 62 + 5 * k);
    x.quadraticCurveTo(34 + w / 2, 50 + 14 * k + i, 44 + w, 58 - 6 * k);
    x.stroke();
  }
  // and what it became
  x.fillStyle = '#3a2f8a';
  x.font = `600 62px ${HAND}`;
  let line = '',
    y = 148;
  for (const word of yes.split(' ')) {
    if (line && x.measureText(line + ' ' + word).width > 385) {
      x.fillText(line, 34, y);
      y += 60;
      line = word;
    } else line += (line && ' ') + word;
  }
  x.fillText(line, 34, y);
  if (name) {
    x.textAlign = 'right';
    write(x, mine(name), 414, 304, 54, 300, HAND);
  }
  x.strokeStyle = 'rgba(42,35,88,.75)';
  x.lineWidth = 4;
  x.strokeRect(1, 1, PAPER[0] - 2, PAPER[1] - 2);
  return flat(c);
}
function room() {
  const [c, x] = canvas(WIDE, H);
  x.translate((WIDE - W) / 2, 0); // from here on in units of the sheet
  const L = -(WIDE - W) / 2,
    grad = (y0, y1, ...cols) => {
      const g = x.createLinearGradient(0, y0, 0, y1);
      cols.forEach((q, i) => g.addColorStop(i / (cols.length - 1), q));
      return g;
    };
  x.fillStyle = grad(0, 620, '#1a1546', '#372a70');
  x.fillRect(L, 0, WIDE, 640);
  // the window, and who sits outside
  shape(x, '#6b4a86', () => x.roundRect(86, 96, 430, 456, 16), 6);
  x.save();
  x.beginPath();
  x.rect(110, 120, 382, 408);
  x.clip();
  x.fillStyle = grad(120, 528, '#0a1646', '#3e7fc0');
  x.fillRect(110, 120, 382, 408);
  shape(x, '#4a53b8', () => x.ellipse(301, 470, 236, 250, 0, 0, 7), 6);
  for (let a = 0; a < 34; a++) {
    const u = (a / 34) * Math.PI * 2;
    shape(x, '#fbeed3', () => x.arc(301 + 236 * Math.cos(u), 470 + 250 * Math.sin(u), 25, 0, 7), 4);
  }
  for (const s of [-1, 1]) {
    // it is asleep, or nearly
    x.beginPath();
    x.arc(301 + s * 84, 372, 52, 0.25, Math.PI - 0.25);
    x.strokeStyle = INK;
    x.lineWidth = 8;
    x.lineCap = 'round';
    x.stroke();
  }
  x.restore();
  x.strokeStyle = '#6b4a86';
  x.lineWidth = 13;
  x.beginPath();
  x.moveTo(301, 120);
  x.lineTo(301, 528);
  x.moveTo(110, 270);
  x.lineTo(492, 270);
  x.stroke();
  shape(x, '#7d5a98', () => x.roundRect(66, 526, 470, 28, 8), 5);
  // shelves with everything that was never read
  for (const [a, b] of [[L, 10], [592, WIDE + L]])
    for (const y of [250, 440]) {
      shape(x, '#5a3f7c', () => x.rect(a, y, b - a, 14), 4);
      for (let p = a + 14, i = 0; p < b - 46; i++) {
        const w = 20 + ((i * 37) % 19),
          h = 84 + ((i * 53) % 44);
        shape(x, ['#6f5c9e', '#8a6fa8', '#54509a', '#9a7a9c'][(i * 7) % 4], () => x.rect(p, y - h, w, h), 3.5);
        p += w + (i % 6 === 5 ? 34 : 2);
      }
    }
  // the desk
  shape(x, grad(600, H, '#a8623c', '#7a4032', '#4d2740'), () => x.rect(L - 9, 600, WIDE + 18, 700), 6);
  x.strokeStyle = 'rgba(60,25,50,.22)';
  x.lineWidth = 4;
  for (let i = 0; i < 9; i++) {
    x.beginPath();
    x.moveTo(L, 650 + i * i * 6 + i * 14);
    x.bezierCurveTo(L + 500, 640 + i * i * 6 + i * 16, L + 1000, 664 + i * i * 6 + i * 12, L + WIDE, 650 + i * i * 6 + i * 14);
    x.stroke();
  }
  // round, wet marks come in from the side
  for (let i = 0; i < 13; i++) {
    const r = 34 - i * 1.7;
    x.lineWidth = r * 0.3;
    x.strokeStyle = 'rgba(70,26,70,.42)';
    x.beginPath();
    x.ellipse(1080 - i * 44, 900 - i * 13 + 26 * Math.sin(i * 0.8) + (i % 2 ? 20 : -20) * (1 - i / 20), r, r * 0.6, 0, 0, 7);
    x.stroke();
  }
  // the name
  shape(x, '#6b3a28', () => x.roundRect(150, 588, 262, 78, 8), 5);
  x.drawImage(sign().image, 157, 595, 248, 62);
  // the mug, with as many marks as claims were denied in the dream
  const [m, mx] = canvas(1024, 330);
  mugged(mx, Math.min(9, keep.denied || 5));
  x.lineWidth = 15;
  x.strokeStyle = INK;
  x.beginPath();
  x.arc(520, 630, 19, -1.5, 1.5);
  x.stroke();
  x.lineWidth = 7;
  x.strokeStyle = '#cfd4ee';
  x.stroke();
  shape(x, '#dfe3f6', () => x.roundRect(430, 582, 90, 96, [4, 4, 16, 16]), 0);
  x.save();
  x.clip();
  x.drawImage(m, 300, 0, 304, 330, 430, 582, 90, 96);
  x.restore();
  x.strokeStyle = INK;
  x.lineWidth = 5;
  x.stroke();
  shape(x, '#5a3426', () => x.ellipse(475, 583, 45, 10, 0, 0, 7), 5);
  // the picture frame, on its face
  shape(x, '#9c6a36', () => {
    x.moveTo(56, 634);
    x.lineTo(130, 634);
    x.lineTo(138, 676);
    x.lineTo(38, 676);
    x.closePath();
  });
  shape(x, '#c08a4a', () => x.rect(38, 676, 100, 10), 4);
  // the lamp
  x.lineCap = 'round';
  for (const [w, col] of [[17, INK], [8, '#d9a94c']]) {
    x.lineWidth = w;
    x.strokeStyle = col;
    x.beginPath();
    x.moveTo(-130, 668);
    x.lineTo(-170, 520);
    x.lineTo(-64, 440);
    x.stroke();
  }
  shape(x, '#d9a94c', () => x.ellipse(-130, 672, 58, 14, 0, 0, 7));
  shape(x, '#3f8f7c', () => {
    x.moveTo(-86, 410);
    x.lineTo(-40, 436);
    x.lineTo(-22, 522);
    x.lineTo(-130, 462);
    x.closePath();
  });
  return flat(c);
}
export class Study extends Sheet {
  constructor() {
    super();
    const s = this.scene;
    this.t = 0;
    this.maps = [room(), ...DRAFTS.map(draft)];
    sprite(s, this.maps[0], WIDE, H, 0).at(W / 2, H / 2);
    sprite(s, GLOW, 1500, 900, 1, { add: true }).tint(1, 0.72, 0.36).at(W / 2, 800).alpha(0.34);
    // one on top of the other, the last one lowest
    this.pages = DRAFTS.map((_, i) => ({
      shade: sprite(s, GLOW, 640, 480, 10 - 2 * i).tint(0.05, 0.02, 0.1),
      m: sprite(s, this.maps[i + 1], ...PAPER, 11 - 2 * i),
      turn: [-0.035, 0.05, -0.06, 0.02][i],
      gone: 0, // 0..1 on its way off the desk
      go: false,
    }));
    this.restart();
  }
  restart() {
    this.at = -1; // which one is being read
    this.idle = 0;
    for (const p of this.pages) {
      p.gone = 0;
      p.go = false;
    }
  }
  next() {
    if (this.at >= 0) this.pages[this.at].go = true;
    this.at++;
    this.idle = 0;
  }
  update(dt) {
    this.t += dt;
    this.idle += dt;
    this.pages.forEach((p, i) => {
      if (p.go) p.gone = Math.min(1, p.gone + dt / 0.7);
      const g = p.gone * p.gone,
        // one that has been read lifts a corner: it wants to be turned
        nudge = i === this.at && i < DRAFTS.length - 1 ? smooth(2.2, 2.8, this.idle) * Math.sin(this.idle * 5) * 0.012 : 0,
        x = W / 2 + (i % 2 ? 7 : -5) - g * 1150,
        y = 880 + i * 3 + g * 60;
      p.m.at(x, y, p.turn + nudge - g * 0.7).alpha(p.gone < 1 ? 1 : 0);
      p.shade.at(x + 6, y + 14).alpha(p.gone < 1 ? 0.5 * clamp(1 - g * 2) : 0);
    });
  }
  free() {
    for (const t of this.maps) t.dispose();
  }
}
