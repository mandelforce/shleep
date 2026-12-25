import type { Comparison, Condition, ConditionResult, ConditionType, WorldState } from '../types';
import { readPath } from '../state/paths';

export function compare(a: unknown, op: Comparison, b: unknown): boolean {
  switch (op) {
    case 'equals': return a === b;
    case 'notEquals': return a !== b;
    case 'greaterThan': return typeof a === 'number' && typeof b === 'number' && a > b;
    case 'greaterThanOrEqual': return typeof a === 'number' && typeof b === 'number' && a >= b;
    case 'lessThan': return typeof a === 'number' && typeof b === 'number' && a < b;
    case 'lessThanOrEqual': return typeof a === 'number' && typeof b === 'number' && a <= b;
  }
}

const OP_WORDS: Record<Comparison, string> = {
  equals: '=', notEquals: '≠', greaterThan: '>', greaterThanOrEqual: '≥', lessThan: '<', lessThanOrEqual: '≤',
};

type Evaluator<T extends Condition> = (c: T, s: WorldState) => ConditionResult;
type Registry = { [K in ConditionType]: Evaluator<Extract<Condition, { type: K }>> };

const result = (condition: Condition, passed: boolean, actual: unknown, reason: string, children?: ConditionResult[]): ConditionResult =>
  ({ passed, condition, actual, reason, children });

const timesHappened = (s: WorldState, id: string) => s.history.events.filter((e) => e.event === id).length;

/** One evaluator per condition type. Adding a type = adding an entry here (and to the schema). */
export const CONDITIONS: Registry = {
  flag: (c, s) => {
    const v = s.progression.flags[c.key] ?? false;
    return result(c, compare(v, c.operator, c.value), v, `flag ${c.key} = ${String(v)}, needs ${OP_WORDS[c.operator]} ${String(c.value)}`);
  },
  number: (c, s) => {
    const v = readPath(s, c.key) ?? 0;
    return result(c, compare(v, c.operator, c.value), v, `${c.key} = ${String(v)}, needs ${OP_WORDS[c.operator]} ${c.value}`);
  },
  eventHappened: (c, s) => {
    const n = timesHappened(s, c.event);
    const need = c.times ?? 1;
    return result(c, n >= need, n, `event ${c.event} happened ${n}×, needs ≥ ${need}`);
  },
  eventNotHappened: (c, s) => {
    const n = timesHappened(s, c.event);
    return result(c, n === 0, n, `event ${c.event} happened ${n}×, needs 0`);
  },
  relationship: (c, s) => {
    const v = s.characters[c.character]?.relationship ?? 0;
    return result(c, compare(v, c.operator, c.value), v, `relationship(${c.character}) = ${v}, needs ${OP_WORDS[c.operator]} ${c.value}`);
  },
  hasObject: (c, s) => {
    const o = s.village.objects[c.object];
    const has = o?.location === 'inventory';
    return result(c, has, o?.location ?? 'nowhere', `object ${c.object} is ${has ? '' : 'not '}in the inventory`);
  },
  activityCompleted: (c, s) => {
    const done = s.progression.completedActivities.includes(c.activity);
    return result(c, done, done, `activity ${c.activity} ${done ? 'completed' : 'not completed'}`);
  },
  intrusionLevel: (c, s) => {
    const v = s.octopus.intrusionLevel;
    return result(c, compare(v, c.operator, c.value), v, `intrusion level = ${v}, needs ${OP_WORDS[c.operator]} ${c.value}`);
  },
  dayRange: (c, s) => {
    const d = s.progression.day;
    const ok = (c.min === undefined || d >= c.min) && (c.max === undefined || d <= c.max);
    return result(c, ok, d, `day = ${d}, needs ${c.min ?? '-∞'}..${c.max ?? '∞'}`);
  },
  phase: (c, s) => {
    const p = s.progression.phase;
    return result(c, c.in.includes(p), p, `phase = ${p}, needs one of ${c.in.join(', ')}`);
  },
  characterKnows: (c, s) => {
    const v = s.characters[c.character]?.knowledge[c.fact];
    const ok = c.value === undefined ? v !== undefined : v === c.value;
    return result(c, ok, v, `${c.character} knows ${c.fact} = ${String(v)}${c.value === undefined ? '' : `, needs ${String(c.value)}`}`);
  },
  refusingToJump: (c, s) => {
    const r = s.counting.refusing;
    const strike = s.progression.flags.strike === true;
    const ok = c.character === 'anyone' ? strike || r.length > 0 : strike || r.includes(c.character);
    return result(c, ok, strike ? 'strike' : r, `${c.character} ${ok ? 'refuses' : 'does not refuse'} to jump`);
  },
  all: (c, s) => {
    const kids = c.of.map((k) => evaluate(k, s));
    const ok = kids.every((k) => k.passed);
    return result(c, ok, null, ok ? 'all passed' : `${kids.filter((k) => !k.passed).length} of ${kids.length} failed`, kids);
  },
  any: (c, s) => {
    const kids = c.of.map((k) => evaluate(k, s));
    const ok = kids.some((k) => k.passed);
    return result(c, ok, null, ok ? 'at least one passed' : 'none passed', kids);
  },
  not: (c, s) => {
    const kid = evaluate(c.condition, s);
    return result(c, !kid.passed, null, `not (${kid.reason})`, [kid]);
  },
};

export const CONDITION_TYPES = Object.keys(CONDITIONS) as ConditionType[];

export function evaluate(c: Condition, s: WorldState): ConditionResult {
  const fn = CONDITIONS[c.type] as Evaluator<Condition> | undefined;
  if (!fn) return result(c, false, null, `unsupported condition type "${(c as { type: string }).type}"`);
  try {
    return fn(c, s);
  } catch (e) {
    return result(c, false, null, `error: ${(e as Error).message}`);
  }
}

export function evaluateAll(cs: Condition[] | undefined, s: WorldState): { passed: boolean; results: ConditionResult[] } {
  const results = (cs ?? []).map((c) => evaluate(c, s));
  return { passed: results.every((r) => r.passed), results };
}
