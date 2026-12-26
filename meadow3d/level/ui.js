// The page's side of sound, counting, sleep and gifts: the loudspeaker button, the star that rises from a counted sheep, what is said when the
// player falls asleep and wakes up, and the bag with everything taken from the Naptime shop. The elements stand in level.html.
import { wake, mute, muted, onMute } from './sound.js';
import { giftCanvas } from './gifts.js';
import { keep, save } from './keep.js';
import { Talk } from './talk.js';
import { SEAT } from './plan.js';

const $ = (id) => document.getElementById(id);
const COLOUR = { ember: 'orange', night: 'blue', plum: 'purple', moss: 'green', rose: 'pink', snow: 'white' },
  LOOK = { stars: 'with stars', stripes: 'with stripes', dots: 'with dots', moons: 'with moons', checks: 'with checks' };
const words = (id) => {
  const [k, c, p] = id.split(':');
  return `${COLOUR[c]} ${k}${p ? ' ' + LOOK[p] : ''}`;
};
const picture = (id) => {
  const c = giftCanvas(id, 3);
  c.setAttribute('aria-hidden', 'true');
  return c;
};

export function sounds() {
  const b = $('snd'),
    show = (m) => {
      b.setAttribute('aria-pressed', !m);
      b.setAttribute('aria-label', m ? 'Turn the sound on' : 'Mute the sound');
    };
  onMute(show);
  show(muted());
  b.onclick = () => mute(!muted());
  // a page may only make sound once it has been touched. Phones count the end of a touch, not its beginning
  for (const n of ['pointerup', 'touchend', 'keydown']) addEventListener(n, () => wake(), { capture: true, passive: true });
}

// the sheep on the ground that says good night: the nearest one in the picture
const nearest = (M) => {
  const v = M.view,
    side = (l) => Math.max(0, Math.abs(l.s.x - v.x0 - v.w / 2) - v.w * 0.42);
  return M.living.filter((l) => !l.s.up).sort((a, b) => side(a) - side(b) || b.s.y - a.s.y)[0];
};
const named = (s) => (keep.name ? `${s}, ${keep.name}` : s);

export function counting(M) {
  const talk = (M.talk = new Talk(M)),
    story = M.story;
  let who = null;
  let seen = 0;
  // a little star rises from every sheep that was counted. No number, anywhere: the player counts in the mind
  M.onCounted = (u, v) => {
    const e = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    e.setAttribute('class', 'star');
    e.setAttribute('viewBox', '0 0 24 24');
    e.setAttribute('aria-hidden', 'true');
    e.innerHTML = '<path d="M12 1c1 7.4 3.6 10 11 11-7.4 1-10 3.6-11 11-1-7.4-3.6-10-11-11 7.4-1 10-3.6 11-11z"/>';
    e.style.left = Math.max(0.06, Math.min(0.94, u)) * 100 + '%';
    e.style.top = Math.max(0.12, Math.min(0.9, v)) * 100 + '%';
    document.body.append(e);
    setTimeout(() => e.remove(), 2400);
    seen = -1;
  };
  M.sleep.onSleep = () => {
    document.body.classList.add('asleep');
    keep.slept = true; // the next time it is morning (title.js)
    save();
    story.slept();
    who = story.round ? story.front : nearest(M);
    who.q.murmur = true;
    talk.say(who, named('Good night') + '.', { time: story.round === 3 ? 5 : 9, whisper: true });
  };
  const up = () => {
    document.body.classList.remove('asleep');
    who.q.murmur = false;
  };
  M.sleep.onWake = () => {
    up();
    talk.hush();
    if (story.round) M.onMorning();
    else keep.slept = false;
    save();
  };
  story.onStartle = () => {
    up();
    keep.slept = false;
    save();
  };
  addEventListener('keydown', (e) => {
    if ((e.key !== ' ' && e.key !== 'Enter') || e.target.closest('button, input') || e.repeat) return;
    if (M.sleep.asleep) M.sleep.wake();
    else if (!M.room && !M.busyIn && !M.lift) M.tellNext();
    else return;
    e.preventDefault();
  });
  // whoever watches the sheep for a while without counting is told how, by a sheep
  return (dt) => {
    talk.update(dt);
    document.body.style.setProperty('--awake', (1 - 0.8 * M.sleep.s).toFixed(2));
    if (seen < 0 || M.room || M.lift > 0 || M.giving || story.run || story.over) return;
    const at = Math.abs(M.cx - SEAT.x) < M.view.w * 0.5 && M.vh < 1600,
      was = seen;
    seen = at ? seen + dt : 0;
    if (was < 7 && seen >= 7) talk.say(story.round ? story.front : nearest(M), 'Psst. Tap the one that jumps.', { time: 5, whisper: true });
    if (seen > 22) seen = 0;
  };
}

export function gifts(M) {
  const box = $('bag'),
    open = $('bagb'),
    row = $('bagrow'),
    take = $('take'),
    say = $('bagsay');
  let shown = false,
    timer = 0;
  const speak = (s, ms = 0) => {
    clearTimeout(timer);
    say.textContent = s;
    say.classList.toggle('on', !!s);
    if (ms) timer = setTimeout(() => speak(''), ms);
  };
  const choose = (id) => {
    M.giving = id;
    for (const b of row.children) b.classList.toggle('on', b.dataset.id === id);
    speak(id ? 'Tap the sheep that shall have it.' : '');
  };
  const draw = () => {
    const n = keep.bag.length;
    box.hidden = !n;
    open.querySelector('i').textContent = n;
    open.setAttribute('aria-label', `Your bag, ${n} ${n === 1 ? 'thing' : 'things'}`);
    open.setAttribute('aria-expanded', shown);
    box.classList.toggle('open', shown);
    if (!n) shown = false;
    row.replaceChildren(
      ...(shown
        ? keep.bag.map((id) => {
            const b = document.createElement('button');
            b.dataset.id = id;
            b.setAttribute('aria-label', words(id));
            b.append(picture(id));
            b.onclick = () => choose(M.giving === id ? null : id);
            return b;
          })
        : []),
    );
  };
  const show = (on) => {
    shown = on;
    if (!on) choose(null);
    draw();
  };
  open.onclick = () => show(!shown);
  M.onBag = () => {
    M.giving = null;
    if (!keep.bag.length) shown = false;
    draw();
    speak('');
  };
  // in the shop: what the shopkeeper has on can be taken along
  M.shop.onOffer = (id) => {
    take.classList.toggle('on', !!id);
    if (!id) return;
    take.textContent = `Take the ${words(id).split(' with')[0]}`;
    take.onclick = () => {
      if (M.shop.take()) {
        draw();
        speak('It is in your bag. Give it to a sheep outside.', 4200);
      } else if (keep.bag.length >= 24) speak('Your bag is full.', 2500);
    };
  };
  // outside: a sheep that wears something was tapped
  let wearer = 0;
  M.onTouch = (l) => {
    clearTimeout(wearer);
    take.classList.toggle('on', !!l);
    if (!l) return;
    const k = l.wears.hat ? 'hat' : 'scarf';
    take.textContent = `Take the ${k} back`;
    take.onclick = () => {
      take.classList.remove('on');
      M.takeBack(l);
    };
    wearer = setTimeout(() => take.classList.remove('on'), 4000);
  };
  addEventListener('keydown', (e) => e.key === 'Escape' && shown && show(false));
  draw();
  return { close: () => show(false) };
}
