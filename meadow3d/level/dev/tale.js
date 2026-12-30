// Opens the story: as it was built or, if lines were changed in the dev menu, with those.
import { now } from '../story.js';
import { any, bases, catchUp, changed } from './edits.js';

let once = null;
export const tale = () => (once ??= open());
async function open() {
  const { openStory, script } = await import('../deep/story.js');
  let mine = script;
  if (any())
    try {
      catchUp(bases(script.content));
      const files = changed();
      if (Object.keys(files).length) {
        const { rewrite } = await import('./ink.js'),
          r = rewrite(script, files);
        if (r.problems.length) console.warn('The changed lines have a mistake, so the game goes on without them:', r.problems);
        else mine = r;
      }
    } catch (e) {
      console.warn('The changed lines could not be used:', e);
    }
  now.script = mine; // what is being played
  return (now.engine = openStory(mine));
}
