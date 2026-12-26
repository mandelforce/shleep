// The title screen. The game opens in the night sky: here the name of the game floats in front of the moon, and only when the player is
// ready does the view sink to the fence. The first time it asks for a name and says what the night is for. After every sleep the player
// comes back here, and the app has something else to say (AGAIN).
import { keep, save } from './keep.js';

const LOGO = new URL(import.meta.url.includes('/level/title.js') ? '../logo/' : './logo/', import.meta.url).href;
const pic = (n) => `${LOGO}title-${n}.webp`;

// one of these greets whoever comes back; the later ones only after some nights
const WELCOME = [
  'The sheep are already lining up.',
  'Put the day down. The meadow has kept your place.',
  'Nothing left to do today, only sheep to count.',
  'No hurry. The night is long and the grass is soft.',
  'Somebody has been waiting for you by the fence.',
  'Everyone is here tonight. We counted twice.',
];
const BY_DAY = ['Time for a nap? The sheep are ready.', 'A little rest counts, too.'];
const welcome = (h) => (h >= 5 && h < 18 ? BY_DAY[keep.visits % 2] : WELCOME[(keep.visits - 1) % (keep.nights > 2 ? 6 : 4)]);
const greeting = (h) =>
  h >= 5 && h < 12 ? 'Good morning' : h >= 12 && h < 18 ? 'Good afternoon' : h >= 18 ? 'Good evening' : 'Still awake';

// what the app says before each evening of the story (story.js); the facts are true
const AGAIN = {
  2: { text: 'You slept. That was all we wanted.', fact: 'Sheep get by on about four hours of sleep a night.', go: 'Once more' },
  3: {
    text: 'You may have noticed small glitches last night. Everything is okay and working as intended.',
    fact: 'Octopuses change colour in their sleep.',
    go: 'Continue',
  },
};

// the pages: which sheep, headline, words, small print, button. Keep them short
const pages = {
  title: (slept) => {
    const h = new Date().getHours(),
      a = AGAIN[keep.round];
    return {
      sheep: 'leap',
      word: true,
      head: !keep.name ? '' : slept ? `Good morning, ${keep.name}.` : `${greeting(h)}, ${keep.name}${h < 5 ? '?' : '.'}`,
      text: [!keep.name ? 'If you can’t sleep, just count the sheep.' : a ? a.text : welcome(h)],
      fact: keep.name && a?.fact,
      go: !keep.name ? 'Begin' : a ? a.go : 'Count the sheep',
      next: keep.name ? null : 'name',
      other: keep.name ? `Not ${keep.name}?` : '',
    };
  },
  name: () => ({
    sheep: 'lie',
    head: 'Oh. Hello there.',
    text: ['Who can’t sleep tonight?'],
    ask: true,
    small: 'It stays on this device.',
    go: 'That’s me',
    next: 'sleep',
  }),
  sleep: () => ({
    sheep: 'nap',
    head: `Good to have you, ${keep.name}.`,
    text: ['Sleep mends the body and tidies the mind. Most adults need at least seven hours a night.'],
    small: 'Awake for weeks? Please talk to a doctor.',
    go: 'Go on',
    next: 'sheep',
  }),
  sheep: () => ({
    sheep: 'leap',
    head: 'We do it the old way.',
    text: ['For centuries, people have counted sheep to fall asleep. Tap each one as it jumps.'],
    tip: 'Count along in your mind. It works better that way.',
    go: 'Count the sheep',
    next: null,
  }),
};

// shows the title until the player goes to the sheep; done() then lets the view sink
export function title(M, done) {
  const el = document.getElementById('title'),
    box = el.querySelector('form'),
    make = (tag, cls, txt) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (txt) e.textContent = txt;
      return e;
    };
  // whoever has slept is wished a good morning, whatever the clock says
  const slept = keep.slept;
  keep.slept = false;
  let first = true,
    leaving = false;
  keep.visits++;
  save();
  document.body.classList.add('titled');
  el.hidden = false;
  el.classList.remove('off');
  // the moon stands behind the sheep, wherever the page puts it; without a sheep it waits above
  const moon = () => {
    if (leaving) return;
    const a = box.querySelector('.sheep')?.parentElement,
      b = a?.getBoundingClientRect(),
      h = a?.firstChild.offsetHeight || 0,
      to = h ? { x: (b.left + b.width / 2) / innerWidth, y: (b.top + h * 0.44) / innerHeight } : { x: 0.5, y: -0.3 },
      m = M.moonS;
    M.moonS = m ? { x: m.x + (to.x - m.x) * 0.09, y: m.y + (to.y - m.y) * 0.09 } : to;
    requestAnimationFrame(moon);
  };
  // the keys belong to this screen, not to the meadow under it
  const hold = (e) => {
    if (e.key === 'Tab' || el.contains(e.target)) return;
    e.stopImmediatePropagation();
    if (e.key === 'Enter' || e.key === ' ') box.querySelector('.go')?.focus();
    e.preventDefault();
  };
  addEventListener('keydown', hold, true);
  const inside = (e) => e.stopPropagation();
  el.addEventListener('keydown', inside);
  // a phone's keyboard takes half of the screen: the page keeps to the other half
  const vv = window.visualViewport,
    fit = () => {
      const h = vv ? vv.height : innerHeight;
      el.style.height = h + 'px';
      el.style.top = (vv ? vv.offsetTop : 0) + 'px';
      el.classList.toggle('low', h < 600);
    };
  fit();
  vv?.addEventListener('resize', fit);
  vv?.addEventListener('scroll', fit);
  addEventListener('resize', fit);

  const leave = () => {
    if (leaving) return;
    leaving = true;
    el.classList.add('off');
    document.activeElement?.blur?.();
    removeEventListener('keydown', hold, true);
    removeEventListener('resize', fit);
    vv?.removeEventListener('resize', fit);
    vv?.removeEventListener('scroll', fit);
    document.body.classList.remove('titled');
    M.moonS = null;
    el.removeEventListener('keydown', inside);
    setTimeout(() => leaving && el.classList.contains('off') && (el.hidden = true), 900);
    done();
  };
  const show = (name) => {
    const p = pages[name](slept),
      art = make('div', 'art'),
      sheep = make('img', 'sheep ' + p.sheep),
      head = make('h2', '', p.head),
      go = make('button', 'go', p.go);
    el.dataset.page = name;
    sheep.src = pic(p.sheep);
    sheep.alt = '';
    art.append(sheep);
    if (p.word) {
      const h1 = make('h1'),
        w = make('img');
      w.src = pic('word');
      w.alt = 'shleep';
      h1.append(w);
      art.append(h1);
    }
    box.replaceChildren(art);
    if (p.head) {
      head.tabIndex = -1;
      box.append(head);
    }
    for (const s of p.text) box.append(make('p', '', s));
    if (p.tip || p.fact) {
      const e = make('p', 'tip');
      e.append(make('b', '', p.tip ? 'Tip: ' : 'Fun fact: '), p.tip || p.fact);
      box.append(e);
    }
    let ask = null;
    if (p.ask) {
      ask = make('input');
      Object.assign(ask, {
        type: 'text',
        maxLength: 24,
        value: keep.name,
        placeholder: 'Your name',
        autocomplete: 'given-name',
        enterKeyHint: 'done',
        spellcheck: false,
      });
      ask.setAttribute('aria-label', 'Your name');
      const check = () => (go.disabled = !ask.value.trim());
      ask.oninput = check;
      check();
      box.append(ask);
    }
    go.type = 'submit';
    box.append(go);
    if (p.small) box.append(make('small', '', p.small));
    if (p.other) {
      const o = make('button', 'other', p.other);
      o.type = 'button';
      o.onclick = () => show('name');
      box.append(o);
    }
    box.onsubmit = (e) => {
      e.preventDefault();
      if (ask) {
        const n = ask.value.trim().replace(/\s+/g, ' ');
        if (!n) return;
        const known = keep.name;
        keep.name = n;
        save();
        // somebody new hears it all; a corrected name does not
        if (known && known.toLowerCase() === n.toLowerCase()) return show('title');
        keep.round = 1;
        save();
      }
      if (p.next) show(p.next);
      else leave();
    };
    // the next page is read out, and the keyboard goes on from there
    if (!first) (ask || head).focus({ preventScroll: true });
    first = false;
    box.style.animation = 'none';
    void box.offsetWidth;
    box.style.animation = '';
  };
  // the pictures of the pages to come are fetched meanwhile
  if (!keep.name) for (const n of ['lie', 'nap']) new Image().src = pic(n);
  show('title');
  moon();
}
