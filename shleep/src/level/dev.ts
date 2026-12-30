// What the dev menu of the meadow (meadow3d/level/dev/menu.js) needs to change the script while the game is there: the ink compiler, the checks
// and the way to a line. About as large as the rest of the game's code, so it is a file of its own that only the dev menu fetches.
import type { FlagDef, GameContent } from '../engine/types';
import { compileInkFile, type InkFileResult } from '../engine/dialogue/inkCompiler';
import { tagLines } from '../engine/dialogue/outline';
import { validateContent } from '../engine/validation/validateContent';

export { parseInk, writeLine } from '../engine/dialogue/outline';
export { findRoute } from '../engine/dialogue/route';
export { readTerms, writeTerms, negate, satisfy, readThen, writeThen } from '../engine/dialogue/terms';
export { readPath } from '../engine/state/paths';
export { MOODS, POSES } from '../engine/validation/validateContent';

export interface Script {
  content: GameContent;
  compiledInk: Record<string, InkFileResult>;
}

/** The game's script with some files changed: ink files by name, and `world/flags`, `world/counters` as JSON. `problems` is empty when it can be played. */
export function rewrite(base: Script, changed: Record<string, string>): Script & { problems: string[] } {
  const ink = Object.fromEntries(Object.entries(changed).filter(([f]) => !f.includes('/')));
  const content = { ...base.content, ink: { ...base.content.ink, ...ink } };
  for (const key of ['flags', 'counters'] as const)
    try {
      if (changed[`world/${key}`]) content[key] = JSON.parse(changed[`world/${key}`]) as FlagDef[];
    } catch (e) {
      return { ...base, problems: [`world/${key}.json: ${(e as Error).message}`] };
    }
  const plain = { ...base.compiledInk };
  const compiledInk = { ...base.compiledInk };
  for (const [file, source] of Object.entries(ink)) {
    plain[file] = compileInkFile(file, source); // this one for the messages: its lines are those of the writer
    if (plain[file].json) compiledInk[file] = compileInkFile(file, tagLines(source));
  }
  const { errors } = validateContent(content, undefined, plain);
  return { content, compiledInk, problems: errors.map((e) => `${e.where}: ${e.message}`) };
}
