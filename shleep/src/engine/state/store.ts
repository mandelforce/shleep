import type { CauseKind, Effect, EffectLogEntry, Stamp, WorldState } from '../types';
import { applyEffect } from '../rules/effects';

export const EFFECT_LOG_LIMIT = 2000;

export type StoreListener = (state: WorldState, entries: EffectLogEntry[]) => void;

/**
 * Holds the one WorldState. All changes go through apply(), which copies the state,
 * applies the effects in order, logs each one with its cause and diff, and swaps the
 * new state in. Readers always get an immutable snapshot.
 */
export class WorldStore {
  private _state: WorldState;
  private listeners = new Set<StoreListener>();
  private nextLogId = 1;

  constructor(initial: WorldState) {
    this._state = initial;
    const last = initial.history.effectLog.at(-1);
    this.nextLogId = last ? last.id + 1 : 1;
  }

  get state(): WorldState {
    return this._state;
  }

  stamp(): Stamp {
    return { day: this._state.progression.day, phase: this._state.progression.phase, seq: this._state.seq };
  }

  /** Apply effects atomically: if one fails, none are applied. */
  apply(effects: Effect[], cause: { kind: CauseKind; ref: string }): EffectLogEntry[] {
    if (effects.length === 0) return [];
    const draft = structuredClone(this._state);
    draft.seq += 1;
    const at = { day: draft.progression.day, phase: draft.progression.phase, seq: draft.seq };
    const entries: EffectLogEntry[] = [];
    for (const effect of effects) {
      const diff = applyEffect(draft, effect, at);
      entries.push({ id: this.nextLogId++, at, effect, cause, diff });
    }
    draft.history.effectLog.push(...entries);
    if (draft.history.effectLog.length > EFFECT_LOG_LIMIT) {
      draft.history.effectLog.splice(0, draft.history.effectLog.length - EFFECT_LOG_LIMIT);
    }
    this.commit(draft, entries);
    return entries;
  }

  /**
   * Engine-internal structural updates (phase changes, history records, counting
   * progress) that are not content effects. Still produce a fresh snapshot.
   */
  update(fn: (draft: WorldState) => void): void {
    const draft = structuredClone(this._state);
    draft.seq += 1;
    fn(draft);
    this.commit(draft, []);
  }

  replace(state: WorldState): void {
    this.commit(structuredClone(state), []);
  }

  subscribe(fn: StoreListener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private commit(next: WorldState, entries: EffectLogEntry[]) {
    this._state = next;
    for (const l of this.listeners) l(next, entries);
  }
}
