import type { WorldState } from '../types';
import { SCHEMA_VERSION } from '../state/initialState';
import { migrate } from './migrations';

export interface SaveFile {
  format: 'shleep-save';
  schemaVersion: number;
  savedAt: string;
  contentHash: string;
  state: WorldState;
}

export interface SaveStore {
  load(slot: string): SaveFile | null;
  save(slot: string, file: SaveFile): void;
  list(): string[];
  delete(slot: string): void;
}

export function makeSaveFile(state: WorldState, contentHash: string): SaveFile {
  return { format: 'shleep-save', schemaVersion: SCHEMA_VERSION, savedAt: new Date().toISOString(), contentHash, state };
}

/** Parses and migrates a save. Throws with a readable message when it can't be used. */
export function readSaveFile(raw: unknown): SaveFile {
  const f = raw as Partial<SaveFile> | null;
  if (!f || f.format !== 'shleep-save' || typeof f.schemaVersion !== 'number' || !f.state) throw new Error('This is not a shleep save file.');
  if (f.schemaVersion > SCHEMA_VERSION) throw new Error(`This save comes from a newer version of the game (save v${f.schemaVersion}, game v${SCHEMA_VERSION}).`);
  const state = migrate(f.state, f.schemaVersion);
  return { ...(f as SaveFile), schemaVersion: SCHEMA_VERSION, state };
}

export class MemorySaveStore implements SaveStore {
  private slots = new Map<string, string>();
  load(slot: string) {
    const raw = this.slots.get(slot);
    return raw ? readSaveFile(JSON.parse(raw)) : null;
  }
  save(slot: string, file: SaveFile) {
    this.slots.set(slot, JSON.stringify(file));
  }
  list() {
    return [...this.slots.keys()];
  }
  delete(slot: string) {
    this.slots.delete(slot);
  }
}

/** Keeps everything on the player's device. Keyed per game id so exports never share saves. */
export class LocalStorageSaveStore implements SaveStore {
  constructor(private gameId: string, private storage: Storage = globalThis.localStorage) {}
  private key(slot: string) {
    return `shleep:${this.gameId}:save:${slot}`;
  }
  load(slot: string) {
    const raw = this.storage.getItem(this.key(slot));
    return raw ? readSaveFile(JSON.parse(raw)) : null;
  }
  save(slot: string, file: SaveFile) {
    this.storage.setItem(this.key(slot), JSON.stringify(file));
  }
  list() {
    const prefix = `shleep:${this.gameId}:save:`;
    const out: string[] = [];
    for (let i = 0; i < this.storage.length; i++) {
      const k = this.storage.key(i);
      if (k?.startsWith(prefix)) out.push(k.slice(prefix.length));
    }
    return out;
  }
  delete(slot: string) {
    this.storage.removeItem(this.key(slot));
  }
}
