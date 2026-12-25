import type { DirectorTrigger, EventDef, EventType, GameContent, Phase, SelectionExplanation, WorldState } from '../types';
import { evaluate, evaluateAll } from '../rules/conditions';
import { deriveSeed, mulberry32, weightedPick } from '../core/rng';

export interface DirectorContext {
  trigger: DirectorTrigger;
  location?: string;
  character?: string;
}

export interface DirectorResult {
  pick: EventDef | null;
  explanation: SelectionExplanation | null;
  /** Every candidate considered, eligible or not, for the dev tools. */
  candidates: CandidateReport[];
}

export interface CandidateReport {
  event: string;
  eligible: boolean;
  essential: boolean;
  priority: number;
  blockedBy: string[];
  conditions: ReturnType<typeof evaluate>[];
}

const DEFAULT_PHASES: Partial<Record<EventType, Phase[]>> = { morning: ['WAKE'] };

export const isEssential = (e: EventDef) => e.essential === true || e.type === 'mandatory_story';

function timesFired(s: WorldState, id: string) {
  return s.history.events.filter((h) => h.event === id);
}

/** Checks everything except the trigger. Used by the director and by the event browser. */
export function checkEvent(e: EventDef, s: WorldState, ctx: Partial<DirectorContext> = {}): CandidateReport {
  const blockedBy: string[] = [];
  const fired = timesFired(s, e.id);
  const max = e.once ? 1 : e.repeat?.max;
  if (max !== undefined && fired.length >= max) blockedBy.push(`already happened ${fired.length}× (max ${max})`);
  const cooldown = e.repeat?.cooldownSeqs;
  const last = fired.at(-1);
  if (cooldown && last && s.seq - last.at.seq < cooldown) blockedBy.push(`cooling down (${s.seq - last.at.seq}/${cooldown})`);
  const phases = e.phases ?? DEFAULT_PHASES[e.type];
  if (phases && !phases.includes(s.progression.phase)) blockedBy.push(`phase ${s.progression.phase} not in ${phases.join(', ')}`);
  const d = s.progression.day;
  if (e.dayMin !== undefined && d < e.dayMin) blockedBy.push(`day ${d} < dayMin ${e.dayMin}`);
  if (e.dayMax !== undefined && d > e.dayMax) blockedBy.push(`day ${d} > dayMax ${e.dayMax}`);
  if (e.location && ctx.location && e.location !== ctx.location) blockedBy.push(`location ${ctx.location} ≠ ${e.location}`);
  const { passed, results } = evaluateAll(e.conditions, s);
  if (!passed) blockedBy.push(...results.filter((r) => !r.passed).map((r) => r.reason));
  return { event: e.id, eligible: blockedBy.length === 0, essential: isEssential(e), priority: e.priority, blockedBy, conditions: results };
}

/**
 * Picks the next event. Essential beats are chosen by priority alone, never by chance.
 * Optional events at the top priority are picked by weight with a seeded draw, so the
 * same save always replays the same choice.
 */
export function selectEvent(s: WorldState, content: GameContent, ctx: DirectorContext): DirectorResult {
  const queued = new Set(s.progression.eventQueue.filter((q) => q.when === 'now').map((q) => q.event));
  const pool = content.events.filter((e) => e.triggers.includes(ctx.trigger) || queued.has(e.id));
  const candidates = pool.map((e) => checkEvent(e, s, ctx));
  const eligible = pool.filter((_, i) => candidates[i].eligible);
  const competing = eligible.map((e) => ({ event: e.id, priority: e.priority, weight: e.weight, essential: isEssential(e) }));
  const base = { trigger: ctx.trigger, competing, selected: true };
  const condsFor = (id: string) => candidates.find((c) => c.event === id)?.conditions ?? [];

  if (eligible.length === 0) return { pick: null, explanation: null, candidates };

  const byPriority = (a: EventDef, b: EventDef) => b.priority - a.priority || content.events.indexOf(a) - content.events.indexOf(b);

  const essential = eligible.filter(isEssential).sort(byPriority);
  if (essential.length > 0) {
    const pick = essential[0];
    return { pick, candidates, explanation: { ...base, event: pick.id, why: queued.has(pick.id) ? 'queued' : 'essential', conditions: condsFor(pick.id) } };
  }

  const queuedEligible = eligible.filter((e) => queued.has(e.id)).sort(byPriority);
  if (queuedEligible.length > 0) {
    const pick = queuedEligible[0];
    return { pick, candidates, explanation: { ...base, event: pick.id, why: 'queued', conditions: condsFor(pick.id) } };
  }

  const top = Math.max(...eligible.map((e) => e.priority));
  const band = eligible.filter((e) => e.priority === top);
  if (band.length === 1) {
    const pick = band[0];
    return { pick, candidates, explanation: { ...base, event: pick.id, why: 'highestPriority', conditions: condsFor(pick.id) } };
  }
  const rand = mulberry32(deriveSeed(s.seed, 'director', s.progression.day, s.seq, ctx.trigger));
  const res = weightedPick(band, (e) => e.weight ?? 1, rand)!;
  return {
    pick: res.item,
    candidates,
    explanation: { ...base, event: res.item.id, why: 'weightedPick', conditions: condsFor(res.item.id), rngDraw: res.draw },
  };
}

/** Essential events that are eligible right now but have not been played. Blocks leaving a phase. */
export function pendingEssentials(s: WorldState, content: GameContent, triggers: DirectorTrigger[]): EventDef[] {
  return content.events.filter((e) => isEssential(e) && e.triggers.some((t) => triggers.includes(t)) && checkEvent(e, s).eligible);
}
