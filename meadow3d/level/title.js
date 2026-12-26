// The start screen. The game opens in the night sky: here the name of the game floats in front of the moon, and only when the player is
// ready does the view sink to the fence. It returns after every sleep. What it says stands in the ink script (shleep/content/dialogue/
// fence.ink): all lines of the App up to a question make one page, the answers are its buttons.
import { keep, save } from './keep.js';

const LOGO = new URL(import.meta.url.includes('/level/title.js') ? '../logo/' : './logo/', import.meta.url).href;
const pic = (n) => `${LOGO}title-${n}.webp`;
const LABEL = { tip: 'Tip: ', fact: 'Fun fact: ' };

// open() = the page takes the screen, close() = the view may sink
export function title(M, { open, close }) {
  const el = document.getElementById('title'),
    box = el.querySelector('form'),
    make = (tag, cls, txt) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (txt) e.textContent = txt;
      return e;
    };
  let first = true,
    leaving = true;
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
  el.addEventListener('keydown', (e) => e.stopPropagation());
  // a phone's keyboard takes half of the screen: the page keeps to the other half
  const vv = window.visualViewport,
    fit = () => {
      const h = vv ? vv.height : innerHeight;
      el.style.height = h + 'px';
      el.style.top = (vv ? vv.offsetTop : 0) + 'px';
      el.classList.toggle('low', h < 600);
    };
  const enter = () => {
    leaving = false;
    el.hidden = false;
    el.classList.remove('off');
    document.body.classList.add('titled');
    fit();
    vv?.addEventListener('resize', fit);
    vv?.addEventListener('scroll', fit);
    addEventListener('resize', fit);
    addEventListener('keydown', hold, true);
    open();
    moon();
  };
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
    setTimeout(() => leaving && el.classList.contains('off') && (el.hidden = true), 900);
    close();
  };
  // lines = [{ text, tags }], choices = [{ text }]; picked(i) says which button it was
  const show = (lines, choices, picked) => {
    const tag = (k) => lines.find((l) => k in l.tags)?.tags[k],
      logo = tag('logo') != null,
      name = tag('sheep') || 'leap',
      art = make('div', 'art'),
      sheep = make('img', 'sheep ' + name),
      go = make('button', 'go', choices[0].text);
    if (leaving) enter();
    el.dataset.page = tag('ask') ? 'name' : logo ? 'title' : 'text';
    sheep.src = pic(name);
    sheep.alt = '';
    art.append(sheep);
    if (logo) {
      const h1 = make('h1'),
        w = make('img');
      w.src = pic('word');
      w.alt = 'shleep';
      h1.append(w);
      art.append(h1);
    }
    box.replaceChildren(art);
    let head = null,
      ask = null;
    const small = [];
    for (const { text, tags } of lines) {
      const as = tags.as;
      if (as === 'small') small.push(make('small', '', text));
      else if (as === 'head') {
        box.append((head = make('h2', '', text)));
        head.tabIndex = -1;
      } else if (LABEL[as]) {
        const e = make('p', 'tip');
        e.append(make('b', '', LABEL[as]), text);
        box.append(e);
      } else box.append(make('p', '', text));
    }
    if (tag('ask')) {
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
    box.append(go, ...small);
    choices.slice(1).forEach((c, i) => {
      const o = make('button', 'other', c.text);
      o.type = 'button';
      o.onclick = () => picked(i + 1);
      box.append(o);
    });
    box.onsubmit = (e) => {
      e.preventDefault();
      if (ask) {
        const n = ask.value.trim().replace(/\s+/g, ' ');
        if (!n) return;
        keep.name = n;
        save();
      }
      picked(0);
    };
    // the next page is read out, and the keyboard goes on from there
    if (!first) (ask || head || go).focus({ preventScroll: true });
    first = false;
    box.style.animation = 'none';
    void box.offsetWidth;
    box.style.animation = '';
  };
  // the pictures of the pages to come are fetched meanwhile
  if (!keep.name) for (const n of ['lie', 'nap']) new Image().src = pic(n);
  return { show, leave };
}
