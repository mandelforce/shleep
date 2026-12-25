import type { ActivityId, AssetId, CharacterId, EventId, IngredientId, InkKnotRef, LocationId, ObjectId, Phase, Scalar } from './ids';
import type { Condition, Effect } from './rules';

export interface ContentMeta {
  status?: 'draft' | 'review' | 'final';
  notes?: string;
  tags?: string[];
}

export interface CharacterDef {
  id: CharacterId;
  name: string;
  asset: AssetId;
  look?: Record<string, Scalar>;
  personality: string;
  traits: string[];
  initialGoals: string[];
  initialConcerns: string[];
  initialKnowledge?: Record<string, Scalar>;
  /** Ink file name (without .ink) holding this character's knots. */
  inkFile: string;
  /** Ink VAR name -> state path. Read-only snapshot written before each conversation. */
  inkBindings?: Record<string, string>;
  conversations: { knot: InkKnotRef; conditions?: Condition[]; priority?: number }[];
  dreamAssociations: IngredientId[];
  defaultLocation: LocationId | null;
  meta?: ContentMeta;
}

export type EventType =
  | 'mandatory_story'
  | 'conditional_story'
  | 'conversation'
  | 'village_event'
  | 'ambient'
  | 'activity'
  | 'dream'
  | 'morning'
  | 'octopus_intervention';

/** What woke the director up. Events list the triggers they listen to. */
export type DirectorTrigger =
  | 'phaseEnter'
  | 'countBeat'
  | 'refusal'
  | 'conversationEnd'
  | 'arrive'
  | 'talk'
  | 'idle';

export type EventContent =
  | { kind: 'ink'; knot: InkKnotRef }
  | { kind: 'command'; command: { type: string; [k: string]: unknown } }
  | { kind: 'none' };

export interface EventDef {
  id: EventId;
  type: EventType;
  description: string;
  triggers: DirectorTrigger[];
  dayMin?: number;
  dayMax?: number;
  phases?: Phase[];
  conditions: Condition[];
  priority: number;
  weight?: number;
  essential?: boolean;
  location?: LocationId;
  characters?: CharacterId[];
  content: EventContent;
  /** Applied when the event starts (before its content plays). */
  effectsOnStart?: Effect[];
  /** Applied after the content completes. */
  effects: Effect[];
  once?: boolean;
  /** The player may walk away in the middle (leaveConversation). `effects` are then not applied. */
  leavable?: boolean;
  repeat?: { max?: number; cooldownSeqs?: number };
  meta?: ContentMeta;
}

export interface LocationDef {
  id: LocationId;
  name: string;
  asset: AssetId;
  unlockedByDefault: boolean;
  adjacent: LocationId[];
  /** Can be visited in every phase, even while counting: a side trip that leaves the day and night cycle alone. */
  anytime?: boolean;
}

export interface ObjectDef {
  id: ObjectId;
  name: string;
  asset: AssetId;
  kind: 'item' | 'building' | 'material';
  dreamIngredient?: IngredientId;
}

export interface PhaseTransitionDef {
  from: Phase;
  to: Phase;
  /** 'auto' transitions are tried after every action; 'action' ones need that player action. */
  on: 'auto' | 'goToSleep' | 'countingComplete' | 'dreamComplete' | 'morningDone';
  conditions: Condition[];
  /** Shown to the player when the transition is blocked. */
  blockedMessage?: string;
  effects?: Effect[];
  /** Start a new day when taking this transition (DREAM -> WAKE). */
  advancesDay?: boolean;
}

export interface PhaseGraphDef {
  initial: Phase;
  initialDay: number;
  /** Presentation skin to start with, e.g. the disguised "sleep app". */
  initialSkin?: string;
  transitions: PhaseTransitionDef[];
  /** Day sub-phases the player can switch between freely. */
  freeMovement: Phase[];
}

export interface CountingNightDef {
  id: string;
  dayMin: number;
  dayMax?: number;
  target: number;
  /** Line-up, front first. Character ids, or "flock" for an anonymous sheep. */
  line: string[];
  conditions?: Condition[];
  priority?: number;
}

export interface FlagDef {
  key: string;
  description: string;
  initial?: Scalar;
}

export interface GameContent {
  characters: CharacterDef[];
  events: EventDef[];
  locations: LocationDef[];
  objects: ObjectDef[];
  phases: PhaseGraphDef;
  countingNights: CountingNightDef[];
  flags: FlagDef[];
  counters: FlagDef[];
  /** Ink sources by file name (without extension). */
  ink: Record<string, string>;
}
