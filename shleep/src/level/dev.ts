// What the dev menu of the meadow (meadow3d/level/dev/menu.js) needs to change the script while the game is there: the ink compiler, the checks
// and the way to a line. About as large as the rest of the game's code, so it is a file of its own that only the dev menu fetches.
import type { GameContent } from '../engine/types';
import { compileInkFile, type InkFileResult } from '../engine/dialogue/inkCompiler';
import { tagLines } from '../engine/dialogue/outline';
import { validateContent } from '../engine/validation/validateContent';

export { parseInk, writeLine } from '../engine/dialogue/outline';
export { findRoute } from '../engine/dialogue/route';
export { MOODS, POSES } from '../engine/validation/validateContent';

export interface Script {
  content: GameContent;
  compiledInk: Record<string, InkFileResult>;
}

/** The game's script with some files changed. `problems` is empty when it can be played. */
export function rewrite(base: Script, changed: Record<string, string>): Script & { problems: string[] } {
  const content = { ...base.content, ink: { ...base.content.ink, ...changed } };
  const plain = { ...base.compiledInk };
  const compiledInk = { ...base.compiledInk };
  for (const [file, source] of Object.entries(changed)) {
    plain[file] = compileInkFile(file, source); // this one for the messages: its lines are those of the writer
    if (plain[file].json) compiledInk[file] = compileInkFile(file, tagLines(source));
  }
  const { errors } = validateContent(content, undefined, plain);
  return { content, compiledInk, problems: errors.map((e) => `${e.where}: ${e.message}`) };
}
