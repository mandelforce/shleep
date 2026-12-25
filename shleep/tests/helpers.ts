import { bundled } from '../src/engine/content/bundled';
import { createEngine, type Engine, type EngineOptions, type PresentationCommand } from '../src/engine';

export const content = bundled.content;

export interface Harness {
  engine: Engine;
  cmds: PresentationCommand[];
  inConversation(): boolean;
  /** Plays the running conversation; `pick` chooses by choice text (substring). */
  talk(pick?: string | ((choices: string[]) => number | 'timeout')): string[];
  count(times: number): void;
  lines(): string[];
  rejected(): string[];
}

export function harness(opts: EngineOptions = {}): Harness {
  const engine = createEngine(content, { seed: 42, ...opts });
  const cmds: PresentationCommand[] = [];
  let open = 0;
  engine.subscribe((c) => {
    cmds.push(c);
    if (c.type === 'startConversation') open++;
    if (c.type === 'endConversation') open--;
  });
  const lastChoices = () => {
    for (let i = cmds.length - 1; i >= 0; i--) {
      const c = cmds[i];
      if (c.type === 'showChoices') return c;
      if (c.type === 'showDialogueLine' || c.type === 'startConversation') return null;
    }
    return null;
  };
  const h: Harness = {
    engine,
    cmds,
    inConversation: () => open > 0,
    talk(pick) {
      const seen: string[] = [];
      let guard = 0;
      while (open > 0 && guard++ < 200) {
        const ch = lastChoices();
        if (ch) {
          const texts = ch.choices.map((c) => c.text);
          seen.push(`? ${texts.join(' | ')}`);
          let idx: number | 'timeout' = 0;
          if (typeof pick === 'function') idx = pick(texts);
          else if (typeof pick === 'string') idx = texts.findIndex((t) => t.includes(pick));
          if (idx === -1) throw new Error(`no choice matching "${String(pick)}" in ${texts.join(' | ')}`);
          engine.dispatch(idx === 'timeout' ? { type: 'choiceTimedOut' } : { type: 'chooseDialogueOption', index: ch.choices[idx].index });
        } else {
          engine.dispatch({ type: 'continueDialogue' });
        }
      }
      return seen;
    },
    count(times) {
      for (let i = 0; i < times; i++) engine.dispatch({ type: 'countSheep' });
    },
    lines: () => cmds.filter((c) => c.type === 'showDialogueLine').map((c) => (c as { text: string }).text),
    rejected: () => cmds.filter((c) => c.type === 'actionRejected').map((c) => (c as { reason: string }).reason),
  };
  return h;
}
