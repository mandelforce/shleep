// Opens the dev menu (menu.js): a finger that stays where it is for two seconds, or the ` key. A ring grows round the finger, so that nobody
// gets there by accident. The menu itself is only fetched then.
const RING = 800, // ms until the ring shows
  OPEN = 2000,
  R = 46;
let menu = null;

export function holding(M, letGo) {
  const show = async () => {
    letGo();
    try {
      menu ??= await import('./menu.js');
      menu.open(M);
    } catch (e) {
      console.warn('no dev menu:', e);
    }
  };
  let H = null;
  const end = () => {
    if (!H) return;
    cancelAnimationFrame(H.raf);
    H.el?.remove();
    H = null;
  };
  const grow = () => {
    if (!H) return;
    const t = performance.now() - H.t;
    if (t > RING) {
      if (!H.el) {
        H.el = document.createElement('div');
        H.el.style.cssText = `position:fixed;z-index:60;left:${H.x - R}px;top:${H.y - R}px;width:${2 * R}px;height:${2 * R}px;border-radius:50%;pointer-events:none;-webkit-mask:radial-gradient(closest-side,transparent 84%,#000 86%);mask:radial-gradient(closest-side,transparent 84%,#000 86%)`;
        document.body.append(H.el);
      }
      const k = (t - RING) / (OPEN - RING);
      H.el.style.background = `conic-gradient(#fde14a ${k * 360}deg,rgba(230,236,255,.22) 0)`;
    }
    if (t < OPEN) return void (H.raf = requestAnimationFrame(grow));
    end();
    swallow();
    show();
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
      H = { x: e.clientX, y: e.clientY, t: performance.now(), touch: e.pointerType !== 'mouse' };
      H.raf = requestAnimationFrame(grow);
    },
    true,
  );
  addEventListener('pointermove', (e) => H && Math.hypot(e.clientX - H.x, e.clientY - H.y) > 12 && end(), true);
  for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, end, true);
  addEventListener('contextmenu', (e) => H?.touch && e.preventDefault(), true); // Android thinks that a long press is for it
  document.body.style.webkitTouchCallout = 'none';
  addEventListener(
    'keydown',
    (e) => {
      if (e.target.closest?.('#dev')) {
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
