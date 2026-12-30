import type { Scalar } from '../engine/types';
import { createEngine, type Engine } from '../engine/core/engine';
import { LocalStorageSaveStore, type SaveFile, type SaveStore } from '../engine/persistence/saveStore';
// Made by vite.level.config.ts: all content, with the Ink already compiled.
import { content, compiledInk } from 'virtual:shleep-content';

const SLOT = 'auto';

/** Saves on the device. A page that may not store anything still plays; it only forgets. */
function safeStore(): SaveStore | undefined {
  try {
    const real = new LocalStorageSaveStore('shleep');
    real.list();
    return {
      load: (slot) => real.load(slot),
      list: () => real.list(),
      delete: (slot) => real.delete(slot),
      save: (slot, file) => {
        try {
          real.save(slot, file);
        } catch (e) {
          console.warn('The story could not be saved:', (e as Error).message);
        }
      },
    };
  } catch {
    return undefined;
  }
}

/** What the meadow can do with it besides playing. */
export interface LevelEngine extends Engine {
  /** Saves now, also in the middle of a conversation: who falls asleep does not come back to its end. */
  keep(): void;
  /** Somebody else plays: nothing is remembered. */
  forget(): void;
  /** The dev menu tries something out: values as they might be (debug.hold), and nothing of it is saved. */
  pretend(values: Record<string, Scalar>): void;
}

let opened: LevelEngine | null = null;

/** The script this game was built with, sources and all. The dev menu shows it and changes it. */
export const script = { content, compiledInk };

/** The narrative engine for the wide meadow, which draws everything itself (meadow3d/level/story.js, level/deep/deep.js). One for all.
 *  mine = another script than the one it was built with (the dev menu). */
export function openStory(mine: typeof script = script): LevelEngine {
  if (opened) return opened;
  const real = safeStore();
  let off = false;
  const saveStore = real && { ...real, save: (slot: string, file: SaveFile) => void (off || real.save(slot, file)) };
  let save: SaveFile | null = null;
  try {
    save = saveStore?.load(SLOT) ?? null;
  } catch (e) {
    console.warn('Could not load the save, starting fresh:', (e as Error).message);
  }
  const engine = createEngine(mine.content, { save, saveStore, autosaveSlot: SLOT, compiledInk: mine.compiledInk, onWarning: (m) => console.warn(m) });
  engine.dispatch({ type: 'start' });
  opened = Object.assign(engine, {
    keep: () => saveStore?.save(SLOT, engine.debug.save()),
    forget: () => {
      off = true;
      real?.delete(SLOT);
    },
    pretend: (values: Record<string, Scalar>) => {
      off = true;
      engine.debug.hold(values);
    },
  });
  return opened;
}
