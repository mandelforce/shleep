// The start screen. The game opens in the night sky: here the name of the game floats in front of the moon, and only when the player is
// ready does the view sink to the fence. It returns after every sleep. What it says stands in the ink script (shleep/content/dialogue/
// fence.ink): all lines of the App up to a question make one page, the answers are its buttons.
import { keep, save } from './keep.js';
import { mark } from './story.js';
import { TitleSheep } from './titlesheep.js';
import { onward, moonAt } from './heaven.js';

const LOGO = new URL(import.meta.url.includes('/level/title.js') ? '../logo/' : './logo/', import.meta.url).href;
const pic = (n) => `${LOGO}title-${n}.webp`;
const ARC = 48; // seconds the moon takes for its way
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
  // the moon goes over in a wide arc that passes behind the sheep, wherever the page puts it, and comes up again on the other side.
  // Without a sheep it waits above; who wants less motion has it stand behind the sheep
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let live = null, // the 3D sheep of the pages; made once, kept for the next evening
    at = null, // the top of the arc, 0..1 of the screen
    way = 0.36, // how far the moon has come
    last = 0;
  const moon = (now) => {
    if (leaving) return;
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)),
      a = box.querySelector('.sheep')?.parentElement,
      b = a?.getBoundingClientRect(),
      h = a?.firstChild.offsetHeight || 0,
      to = h ? { x: (b.left + b.width / 2) / innerWidth, y: (b.top + h * 0.4) / innerHeight } : { x: 0.5, y: -0.6 },
      k = 1 - Math.exp(-dt * 5.6);
    last = now;
    at = at ? { x: at.x + (to.x - at.x) * k, y: at.y + (to.y - at.y) * k } : to;
    if (still.matches) way = 0.5;
    else way = onward(way, dt, ARC);
    const { at: here, up, dark } = moonAt(way, ARC),
      u = here * 2 - 1, // -1 left, 0 behind the sheep, 1 right
      out = 0.53 + (M.mw.r / M.view.w) * 1.15; // just past the edge of the screen
    M.moonS = { x: at.x + u * out, y: at.y + u * u * 0.42, up, dark };
    if (live?.box.isConnected) live.frame(still.matches ? dt * 0.4 : dt, M.moonS.x * innerWidth, M.moonS.y * innerHeight);
    requestAnimationFrame(moon);
  };
  // the sheep that looks about; a browser that cannot draw it gets the picture
  const alive = (how) => {
    try {
      live ??= new TitleSheep(el);
      live.start(how);
      return live.box;
    } catch (e) {
      console.warn('the title sheep stays a picture:', e);
      return null;
    }
  };
  // the keys belong to this screen, not to the meadow under it
  const hold = (e) => {
    if (e.key === 'Tab' || el.contains(e.target) || e.target.closest?.('#dev')) return; // #dev: the dev menu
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
      el.classList.toggle('tiny', h < 430); // the field and the button need all of it
      el.classList.toggle('long', box.offsetHeight > h + 1);
    };
  // the page stays where it is under a finger; only one that is longer than the screen can be scrolled
  new ResizeObserver(() => el.classList.toggle('long', box.offsetHeight > el.clientHeight + 1)).observe(box);
  el.addEventListener('touchmove', (e) => !el.classList.contains('long') && e.cancelable && e.preventDefault(), { passive: false });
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
    at = null;
    last = performance.now();
    moon(last);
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
    if (moonAt(way, ARC).dark) {
      M.arc.p = 0; // it is just about to rise
      M.ms = null;
    }
    M.moonS = null;
    M.settled = false; // it glides to its place over the meadow
    setTimeout(() => {
      if (!leaving || !el.classList.contains('off')) return;
      el.hidden = true;
      live?.stop();
    }, 900);
    close();
  };
  // lines = [{ text, tags }], choices = [{ text }]; picked(i) says which button it was
  const show = (lines, choices, picked) => {
    const tag = (k) => lines.find((l) => k in l.tags)?.tags[k],
      logo = tag('logo') != null,
      name = tag('sheep') || 'leap',
      art = make('div', 'art'),
      go = mark(make('button', 'go', choices[0].text), choices[0].ln);
    live?.stop();
    const own = alive(name),
      sheep = own || make('img', 'sheep ' + name);
    if (leaving) enter();
    el.dataset.page = tag('ask') ? 'name' : logo ? 'title' : 'text';
    if (!own) {
      sheep.src = pic(name);
      sheep.alt = '';
    }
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
      if (as === 'small') small.push(mark(make('small', '', text), tags.ln));
      else if (as === 'head') {
        box.append((head = mark(make('h2', '', text), tags.ln)));
        head.tabIndex = -1;
      } else if (LABEL[as]) {
        const e = make('p', 'tip');
        e.append(make('b', '', LABEL[as]), text);
        box.append(mark(e, tags.ln));
      } else box.append(mark(make('p', '', text), tags.ln));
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
      const o = mark(make('button', 'other', c.text), c.ln);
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
  // wait() = the view goes up to the sky and stays there; moon(way) = the moon goes on from there
  return { show, leave, wait: open, moon: (w) => (way = w) };
}
