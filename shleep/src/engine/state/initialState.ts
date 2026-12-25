import type { CharacterState, GameContent, WorldState } from '../types';

export const SCHEMA_VERSION = 1;

export function createInitialState(content: GameContent, seed: number): WorldState {
  const characters: Record<string, CharacterState> = {};
  for (const c of content.characters) {
    characters[c.id] = {
      relationship: 0,
      knowledge: { ...(c.initialKnowledge ?? {}) },
      goals: c.initialGoals.map((id) => ({ id, status: 'active' as const })),
      concerns: [...c.initialConcerns],
      memories: [],
      location: c.defaultLocation,
    };
  }
  const flags: Record<string, string | number | boolean> = {};
  for (const f of content.flags) flags[f.key] = f.initial ?? false;
  const counters: Record<string, number> = {};
  for (const c of content.counters) counters[c.key] = typeof c.initial === 'number' ? c.initial : 0;

  return {
    schemaVersion: SCHEMA_VERSION,
    seed,
    seq: 0,
    progression: {
      day: content.phases.initialDay,
      phase: content.phases.initial,
      unlockedAreas: [],
      completedActivities: [],
      flags,
      counters,
      eventQueue: [],
    },
    characters,
    village: {
      objects: {},
      environment: {},
      availableActivities: [],
      unlockedLocations: content.locations.filter((l) => l.unlockedByDefault).map((l) => l.id),
    },
    counting: { active: false, correlationId: null, nightId: null, target: 0, counted: 0, line: [], jumped: [], refusing: [], removed: [] },
    player: { choices: [], responses: [] },
    octopus: {
      intrusionLevel: 0,
      collected: [],
      inferences: [],
      adsShown: [],
      manipulationAttempts: [],
      dreamInterventions: [],
      resistance: { refusals: 0, fictions: 0, nonsense: 0, misleads: 0 },
      profileConfidence: 0,
    },
    dreams: { pendingIngredients: [], history: [], recurringCharacters: {}, recurringMotifs: {}, unresolvedThreads: [] },
    history: { events: [], conversations: [], threads: {}, discoveries: [], effectLog: [] },
    ink: {},
  };
}
