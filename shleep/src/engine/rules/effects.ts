import type { Effect, EffectType, Stamp, WorldState } from '../types';

export type Diff = { path: string; before: unknown; after: unknown };
type Applier<T extends Effect> = (s: WorldState, e: T, at: Stamp) => Diff[];
type Registry = { [K in EffectType]: Applier<Extract<Effect, { type: K }>> };

export const RELATIONSHIP_MIN = -5;
export const RELATIONSHIP_MAX = 10;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function character(s: WorldState, id: string) {
  const c = s.characters[id];
  if (!c) throw new Error(`unknown character "${id}"`);
  return c;
}

function pushUnique<T>(arr: T[], v: T, path: string): Diff[] {
  if (arr.includes(v)) return [];
  const before = [...arr];
  arr.push(v);
  return [{ path, before, after: [...arr] }];
}

/**
 * One applier per effect type. Appliers mutate a draft copy of the state that the
 * store made for this batch, and return what they changed for the effect log.
 */
export const EFFECTS: Registry = {
  setFlag: (s, e) => {
    const before = s.progression.flags[e.key];
    s.progression.flags[e.key] = e.value;
    return [{ path: `flags.${e.key}`, before, after: e.value }];
  },
  incrementCounter: (s, e) => {
    const before = s.progression.counters[e.key] ?? 0;
    s.progression.counters[e.key] = before + e.by;
    return [{ path: `counters.${e.key}`, before, after: before + e.by }];
  },
  changeRelationship: (s, e) => {
    const c = character(s, e.character);
    const before = c.relationship;
    c.relationship = clamp(before + e.by, RELATIONSHIP_MIN, RELATIONSHIP_MAX);
    return [{ path: `characters.${e.character}.relationship`, before, after: c.relationship }];
  },
  addCharacterMemory: (s, e, at) => {
    const c = character(s, e.character);
    const mem = { id: `m${at.seq}_${c.memories.length}`, at, ...e.memory };
    c.memories.push(mem);
    return [{ path: `characters.${e.character}.memories`, before: c.memories.length - 1, after: mem }];
  },
  setCharacterKnowledge: (s, e) => {
    const c = character(s, e.character);
    const before = c.knowledge[e.fact];
    c.knowledge[e.fact] = e.value;
    return [{ path: `characters.${e.character}.knowledge.${e.fact}`, before, after: e.value }];
  },
  setCharacterAvailability: (s, e) => {
    const c = character(s, e.character);
    const before = c.location;
    c.location = e.location;
    return [{ path: `characters.${e.character}.location`, before, after: e.location }];
  },
  giveObject: (s, e) => {
    const before = s.village.objects[e.object];
    s.village.objects[e.object] = { location: 'inventory', visible: false };
    return [{ path: `village.objects.${e.object}`, before, after: s.village.objects[e.object] }];
  },
  unlockLocation: (s, e) => pushUnique(s.village.unlockedLocations, e.location, 'village.unlockedLocations'),
  unlockActivity: (s, e) => pushUnique(s.village.availableActivities, e.activity, 'village.availableActivities'),
  completeActivity: (s, e) => pushUnique(s.progression.completedActivities, e.activity, 'progression.completedActivities'),
  addDreamIngredient: (s, e, at) => {
    const item = { ingredient: e.ingredient, source: e.source, strength: e.strength ?? 1, at };
    s.dreams.pendingIngredients.push(item);
    return [{ path: 'dreams.pendingIngredients', before: null, after: item }];
  },
  openThread: (s, e, at) => {
    const before = s.history.threads[e.thread];
    s.history.threads[e.thread] = { openedAt: at, note: e.note };
    return [{ path: `history.threads.${e.thread}`, before, after: s.history.threads[e.thread] }];
  },
  resolveThread: (s, e, at) => {
    const t = s.history.threads[e.thread];
    if (!t) return [];
    const before = { ...t };
    t.resolvedAt = at;
    return [{ path: `history.threads.${e.thread}`, before, after: { ...t } }];
  },
  recordDiscovery: (s, e, at) => {
    if (s.history.discoveries.some((d) => d.key === e.discovery)) return [];
    s.history.discoveries.push({ key: e.discovery, at });
    return [{ path: 'history.discoveries', before: null, after: e.discovery }];
  },
  queueEvent: (s, e) => {
    const item = { event: e.event, when: e.when ?? 'now' };
    s.progression.eventQueue.push(item);
    return [{ path: 'progression.eventQueue', before: null, after: item }];
  },
  setEnvironment: (s, e) => {
    const before = s.village.environment[e.key];
    s.village.environment[e.key] = e.value;
    return [{ path: `environment.${e.key}`, before, after: e.value }];
  },
  raiseIntrusion: (s, e) => {
    const before = s.octopus.intrusionLevel;
    if (e.to <= before) return []; // intrusion never goes down by accident
    s.octopus.intrusionLevel = e.to;
    return [{ path: 'octopus.intrusionLevel', before, after: e.to }];
  },
  setRefusing: (s, e) => {
    const r = s.counting.refusing;
    const before = [...r];
    const has = r.includes(e.character);
    if (e.refusing && !has) r.push(e.character);
    if (!e.refusing && has) r.splice(r.indexOf(e.character), 1);
    return before.length === r.length ? [] : [{ path: 'counting.refusing', before, after: [...r] }];
  },
  removeFromLine: (s, e) => {
    const before = [...s.counting.line];
    s.counting.line = s.counting.line.filter((x) => x !== e.character);
    if (!s.counting.removed.includes(e.character)) s.counting.removed.push(e.character);
    return [{ path: 'counting.line', before, after: [...s.counting.line] }];
  },
  setCountingTarget: (s, e) => {
    const before = s.counting.target;
    s.counting.target = e.target;
    return [{ path: 'counting.target', before, after: e.target }];
  },
  recordChoice: (s, e, at) => {
    const choice = { id: `c${s.player.choices.length + 1}`, at, context: e.context, option: e.option, silent: e.silent };
    s.player.choices.push(choice);
    return [{ path: 'player.choices', before: null, after: choice }];
  },
};

export const EFFECT_TYPES = Object.keys(EFFECTS) as EffectType[];

export function applyEffect(s: WorldState, e: Effect, at: Stamp): Diff[] {
  const fn = EFFECTS[e.type] as Applier<Effect> | undefined;
  if (!fn) throw new Error(`unsupported effect type "${(e as { type: string }).type}"`);
  return fn(s, e, at);
}
