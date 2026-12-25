// Content ids are plain strings in JSON. These aliases document intent;
// the validator checks that every id points at something that exists.
export type CharacterId = string;
export type EventId = string;
export type LocationId = string;
export type ObjectId = string;
export type ActivityId = string;
export type IngredientId = string;
export type QuestionId = string;
/** "file#knot", e.g. "philosopher#plea". File = ink file name without extension. */
export type InkKnotRef = string;
export type AssetId = string;

export type Phase = 'WAKE' | 'EXPLORE' | 'INTERACT' | 'ACTIVITIES' | 'COUNT' | 'SLEEP' | 'DREAM';
export const PHASES: readonly Phase[] = ['WAKE', 'EXPLORE', 'INTERACT', 'ACTIVITIES', 'COUNT', 'SLEEP', 'DREAM'];

export type IntrusionLevel = 0 | 1 | 2 | 3 | 4;
export type Scalar = string | number | boolean;

/** Dotted path into the readable view of WorldState, e.g. "counting.counted". See state/paths.ts. */
export type StatePath = string;

export interface Stamp {
  day: number;
  phase: Phase;
  seq: number;
}
