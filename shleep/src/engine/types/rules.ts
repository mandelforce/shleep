import type { ActivityId, CharacterId, EventId, IngredientId, IntrusionLevel, LocationId, ObjectId, Phase, Scalar, StatePath } from './ids';

export type Comparison = 'equals' | 'notEquals' | 'greaterThan' | 'greaterThanOrEqual' | 'lessThan' | 'lessThanOrEqual';

/** Closed set of condition types. JSON can only name one of these; there is no eval. */
export type Condition =
  | { type: 'flag'; key: string; operator: 'equals' | 'notEquals'; value: Scalar }
  | { type: 'number'; key: StatePath; operator: Comparison; value: number }
  | { type: 'eventHappened'; event: EventId; times?: number }
  | { type: 'eventNotHappened'; event: EventId }
  | { type: 'relationship'; character: CharacterId; operator: Comparison; value: number }
  | { type: 'hasObject'; object: ObjectId }
  | { type: 'activityCompleted'; activity: ActivityId }
  | { type: 'intrusionLevel'; operator: Comparison; value: IntrusionLevel }
  | { type: 'dayRange'; min?: number; max?: number }
  | { type: 'phase'; in: Phase[] }
  | { type: 'characterKnows'; character: CharacterId; fact: string; value?: Scalar }
  | { type: 'refusingToJump'; character: CharacterId | 'anyone' }
  | { type: 'all'; of: Condition[] }
  | { type: 'any'; of: Condition[] }
  | { type: 'not'; condition: Condition };

export type ConditionType = Condition['type'];

export interface ConditionResult {
  passed: boolean;
  condition: Condition;
  actual: unknown;
  reason: string;
  children?: ConditionResult[];
}

export interface MemoryInput {
  about: string;
  sentiment: -1 | 0 | 1;
  salience: number;
}

/** The only way to change WorldState. Every producer (Ink, events, counting, debug) emits these. */
export type Effect =
  | { type: 'setFlag'; key: string; value: Scalar }
  | { type: 'incrementCounter'; key: string; by: number }
  | { type: 'changeRelationship'; character: CharacterId; by: number; reason?: string }
  | { type: 'addCharacterMemory'; character: CharacterId; memory: MemoryInput }
  | { type: 'setCharacterKnowledge'; character: CharacterId; fact: string; value: Scalar }
  | { type: 'setCharacterAvailability'; character: CharacterId; location: LocationId | null }
  | { type: 'giveObject'; object: ObjectId }
  | { type: 'unlockLocation'; location: LocationId }
  | { type: 'unlockActivity'; activity: ActivityId }
  | { type: 'completeActivity'; activity: ActivityId }
  | { type: 'addDreamIngredient'; ingredient: IngredientId; source: string; strength?: number }
  | { type: 'openThread'; thread: string; note?: string }
  | { type: 'resolveThread'; thread: string }
  | { type: 'recordDiscovery'; discovery: string }
  | { type: 'queueEvent'; event: EventId; when?: 'now' | 'nextMorning' }
  | { type: 'setEnvironment'; key: string; value: Scalar }
  | { type: 'raiseIntrusion'; to: IntrusionLevel; reason: string }
  | { type: 'setRefusing'; character: CharacterId; refusing: boolean }
  | { type: 'removeFromLine'; character: CharacterId }
  | { type: 'setCountingTarget'; target: number }
  | { type: 'recordChoice'; context: string; option: string; silent?: boolean };

export type EffectType = Effect['type'];

export type CauseKind = 'event' | 'ink' | 'counting' | 'phase' | 'dream' | 'datenkrake' | 'debug' | 'system';

export interface EffectLogEntry {
  id: number;
  at: { day: number; phase: Phase; seq: number };
  effect: Effect;
  cause: { kind: CauseKind; ref: string };
  diff: { path: string; before: unknown; after: unknown }[];
}
