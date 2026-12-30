// Opens the dev menu (menu.js): a finger that stays where it is for two seconds, or the ` key. A ring grows round the finger, so that nobody
// gets there by accident. On words that somebody says, or on an answer, it opens just this line. The menu itself is only fetched then.
const RING = 800, // ms until the ring shows
  OPEN = 2000,
  SAID = [300, 1100], // sooner on words: they are not there for long
  R = 46;
let menu = null;

export function holding(M, letGo) {
  const show = async (line) => {
    letGo();
    try {
      menu ??= await import('./menu.js');
      menu.open(M, line);
    } catch (e) {
      console.warn('no dev menu:', e);
    }
  };
  let H = null;
  const end = () => {
    if (!H) return;
    cancelAnimationFrame(H.raf);
    H.el?.remove();
    if (H.stopped) M.halt = false;
    H = null;
  };
  // the words under the finger. A bubble does not take fingers itself, so its place counts
  const words = ({ clientX: x, clientY: y }) => {
    const e = [...document.querySelectorAll('[data-ln]')].findLast((e) => {
      const b = (e.classList.contains('bubble') ? e.querySelector('p') : e).getBoundingClientRect();
      return (
        x > b.left &&
        x < b.right &&
        y > b.top &&
        y < b.bottom &&
        !e.closest('.off, .said, [hidden]') &&
        (e.id !== 'cap' || e.classList.contains('on'))
      );
    });
    const [file, n] = e?.dataset.ln.split(':') ?? [];
    return n && [file, +n];
  };
  const grow = () => {
    if (!H) return;
    const t = performance.now() - H.t,
      [ring, open] = H.line ? SAID : [RING, OPEN];
    if (t > ring) {
      if (H.line && !M.halt) H.stopped = M.halt = true; // the game waits, or the words are gone
      if (!H.el) {
        H.el = document.createElement('div');
        H.el.style.cssText = `position:fixed;z-index:60;left:${H.x - R}px;top:${H.y - R}px;width:${2 * R}px;height:${2 * R}px;border-radius:50%;pointer-events:none;-webkit-mask:radial-gradient(closest-side,transparent 84%,#000 86%);mask:radial-gradient(closest-side,transparent 84%,#000 86%)`;
        document.body.append(H.el);
      }
      const k = (t - ring) / (open - ring);
      H.el.style.background = `conic-gradient(#fde14a ${k * 360}deg,rgba(230,236,255,.22) 0)`;
    }
    if (t < open) return void (H.raf = requestAnimationFrame(grow));
    const { line } = H;
    end();
    swallow();
    show(line);
  };
  // the button under the finger is not meant
  const swallow = () => {
    const no = (e) => (e.preventDefault(), e.stopImmediatePropagation()),
      up = () => setTimeout(() => removeEventListener('click', no, true), 350);
    addEventListener('click', no, true);
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, up, { capture: true, once: true });
  };
  addEventListener(
    'pointerdown',
    (e) => {
      const again = !!H;
      end();
      // two fingers zoom; in the flight with the balloons a finger that stays steers
      if (again || !e.isPrimary || e.button || e.target.closest?.('#dev, input, textarea') || (M.story?.flight && !M.story.flight.over))
        return;
      H = { x: e.clientX, y: e.clientY, t: performance.now(), touch: e.pointerType !== 'mouse', line: words(e) };
      H.raf = requestAnimationFrame(grow);
    },
    true,
  );
  addEventListener('pointermove', (e) => H && Math.hypot(e.clientX - H.x, e.clientY - H.y) > 12 && end(), true);
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, end, true);
  addEventListener('blur', (e) => e.target === window && end()); // not when a button loses the focus
  addEventListener('contextmenu', (e) => H?.touch && e.preventDefault(), true); // Android thinks that a long press is for it
  document.body.style.webkitTouchCallout = 'none';
  addEventListener(
    'keydown',
    (e) => {
      const dev = document.getElementById('dev');
      if (dev && !dev.hidden) {
        e.stopImmediatePropagation(); // whoever types there does not play
        if (e.key === 'Escape') menu?.back();
      } else if (e.key === '`' && !e.target.closest?.('input, textarea')) {
        e.stopImmediatePropagation();
        e.preventDefault();
        show();
      }
    },
    true,
  );
}
