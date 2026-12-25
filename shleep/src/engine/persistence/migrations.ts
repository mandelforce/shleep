import type { WorldState } from '../types';

export interface Migration {
  from: number;
  to: number;
  migrate(old: Record<string, unknown>): Record<string, unknown>;
}

/**
 * Add one entry per WorldState change, and bump SCHEMA_VERSION in initialState.ts.
 * Example for a future v2: { from: 1, to: 2, migrate: (s) => ({ ...s, newField: [] }) }
 */
export const MIGRATIONS: Migration[] = [];

export function migrate(state: unknown, fromVersion: number): WorldState {
  let s = state as Record<string, unknown>;
  let v = fromVersion;
  for (;;) {
    const m = MIGRATIONS.find((x) => x.from === v);
    if (!m) break;
    s = m.migrate(s);
    v = m.to;
  }
  return { ...(s as unknown as WorldState), schemaVersion: v };
}
