// Straight to a line of the script: ?at=fence:142. The evening is played from its beginning, unseen and as fast as the device can, with the answers
// that lead to the line; so everything is where it would be if the player had come that way. Used by the dev menu (menu.js).
import { now } from '../story.js';
import { parseInk, findRoute } from './ink.js';
export { now };

// all beginnings of a script: { knot, start }; start = what Story.open takes
export const starts = (content, file) =>
  content.events.flatMap(({ content: c, location = '' }) =>
    c.kind === 'ink' && c.knot.startsWith(file + '#')
      ? [{ knot: c.knot.slice(file.length + 1), start: location.replace(/^fence_/, '') }]
      : [],
  );

// { start, picks, asks, ln } or null if nobody can get there
export function way({ content, compiledInk }, file, ln) {
  const lines = parseInk(content.ink[file] ?? ''),
    S = starts(content, file),
    knots = S.map((s) => s.knot);
  // words are what can be reached: the first ones from here on
  const goal = lines.find((l) => l.n >= ln && ['choice', 'line', 'stage'].includes(l.kind))?.n;
  if (!goal || !compiledInk[file]?.json) return null;
  let knot = '';
  const home = lines.map((l) => (l.kind === 'knot' ? (knot = l.text) : knot)),
    // another evening has a beginning of its own; and who begins anew leaves this page
    closed = (n, from) => (home[n - 1] !== from && knots.includes(home[n - 1])) || lines[n - 1].raw.includes('begin_anew');
  const r = findRoute(compiledInk[file].json, knots, goal, closed);
  return r && { ...r, ln: goal, start: S.find((s) => s.knot === r.knot).start };
}
export const parse = (at) => {
  const [, file, ln] = /^(\w+):(\d+)$/.exec(at || '') || [];
  return file && { file, ln: +ln };
};

// play until the story is there. frame(dt) = one step of the whole level
export async function hurry(M, frame) {
  const S = M.story,
    R = M.renderer,
    { render } = R,
    began = performance.now();
  let beat = 0;
  R.render = () => {}; // nobody looks
  const wait = () => new Promise((f) => setTimeout(f, 0));
  try {
    while (S.skip) {
      const slice = performance.now();
      while (S.skip && performance.now() - slice < 24) {
        // what the player would do
        if (S.roam && now.scene === 'explore') M.cx = 560;
        if (S.roam && now.scene === 'to_pond') M.cx = -560;
        if ((beat += 0.1) > 0.45) {
          beat = 0;
          if (S.picking) S.picking();
          else if (!M.sleep.asleep) M.tellNext();
        }
        frame(0.1);
      }
      if (performance.now() - began > 60000) {
        console.warn('It took too long to get to line', S.skip.ln, '- the game goes on from', now.ln);
        S.skip = null;
      }
      await wait();
    }
  } finally {
    R.render = render;
  }
  // the pictures of the place
  for (let i = 0; i < 80 && (i < 3 || M.queue.length || M.run?.length); i++) {
    M.feeder.feed(4e7);
    M.tiles();
    await wait();
  }
}
