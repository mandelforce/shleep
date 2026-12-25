import type { ActivityId, CharacterId, EventId, IngredientId, IntrusionLevel, InkKnotRef, LocationId, ObjectId, Phase, QuestionId, Scalar, Stamp } from './ids';
import type { ConditionResult, EffectLogEntry } from './rules';

export interface WorldState {
  schemaVersion: number;
  seed: number;
  seq: number;
  progression: ProgressionState;
  characters: Record<CharacterId, CharacterState>;
  village: VillageState;
  counting: CountingState;
  player: PlayerInteractionState;
  octopus: OctopusState;
  dreams: DreamState;
  history: NarrativeHistory;
  /** Saved inkjs story state per ink file (visit counts, turn indices). Engine-owned. */
  ink: Record<string, string>;
}

export interface ProgressionState {
  day: number;
  phase: Phase;
  unlockedAreas: LocationId[];
  completedActivities: ActivityId[];
  flags: Record<string, Scalar>;
  counters: Record<string, number>;
  eventQueue: { event: EventId; when: 'now' | 'nextMorning' }[];
}

export interface CharacterMemory {
  id: string;
  at: Stamp;
  about: string;
  sentiment: -1 | 0 | 1;
  salience: number;
}

export interface CharacterState {
  relationship: number;
  knowledge: Record<string, Scalar>;
  goals: { id: string; status: 'active' | 'achieved' | 'abandoned' }[];
  concerns: string[];
  memories: CharacterMemory[];
  location: LocationId | null;
}

export interface VillageState {
  objects: Record<ObjectId, { location: LocationId | 'inventory'; visible: boolean }>;
  environment: Record<string, Scalar>;
  availableActivities: ActivityId[];
  unlockedLocations: LocationId[];
}

/** The counting sequence is a scene: who stands in line, who refuses, how far the count is. */
export interface CountingState {
  active: boolean;
  correlationId: string | null;
  nightId: string | null;
  target: number;
  counted: number;
  /** Sheep still waiting to jump, front of the line first. Character ids or "flock_N". */
  line: string[];
  jumped: string[];
  refusing: CharacterId[];
  removed: string[];
}

export type ResponseKind = 'shared' | 'refused' | 'fictional' | 'nonsense' | 'misleading';

export interface PlayerChoice {
  id: string;
  at: Stamp;
  context: string;
  option: string;
  /** true when the player said nothing and the timeout picked the default. */
  silent?: boolean;
}

export interface PlayerResponse {
  id: string;
  at: Stamp;
  question: QuestionId;
  askedBy: CharacterId | 'datenkrake';
  kind: ResponseKind;
  optionId?: string;
  freeText?: string;
}

export interface PlayerInteractionState {
  choices: PlayerChoice[];
  responses: PlayerResponse[];
}

export interface OctopusState {
  intrusionLevel: IntrusionLevel;
  collected: unknown[];
  inferences: unknown[];
  adsShown: unknown[];
  manipulationAttempts: unknown[];
  dreamInterventions: unknown[];
  resistance: { refusals: number; fictions: number; nonsense: number; misleads: number };
  profileConfidence: number;
}

export interface DreamState {
  pendingIngredients: { ingredient: IngredientId; source: string; strength: number; at: Stamp }[];
  history: { id: string; at: Stamp; ingredients: IngredientId[]; outcomeTags: string[] }[];
  recurringCharacters: Record<CharacterId, number>;
  recurringMotifs: Record<string, number>;
  unresolvedThreads: string[];
}

export interface SelectionExplanation {
  event: EventId;
  selected: boolean;
  trigger: string;
  why: 'essential' | 'highestPriority' | 'weightedPick' | 'manual' | 'queued' | 'notSelected';
  conditions: ConditionResult[];
  competing: { event: EventId; priority: number; weight?: number; essential: boolean }[];
  rngDraw?: number;
}

export interface NarrativeHistory {
  events: { event: EventId; at: Stamp; explanation: SelectionExplanation }[];
  conversations: { knot: InkKnotRef; at: Stamp; endedAt?: Stamp }[];
  threads: Record<string, { openedAt: Stamp; resolvedAt?: Stamp; note?: string }>;
  discoveries: { key: string; at: Stamp }[];
  effectLog: EffectLogEntry[];
}
