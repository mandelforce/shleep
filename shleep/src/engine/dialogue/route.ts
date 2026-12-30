import { Story } from 'inkjs';
import { INK_EXTERNALS } from './externals';
import { LINE_TAG } from './outline';
import { holdVars } from './whatIf';
import type { Scalar } from '../types';

export interface Route {
  knot: string;
  /** Which answer to give at each question on the way */
  picks: number[];
  /** The target is an answer: it is reached when the question is asked */
  asks: boolean;
}

/** What the script finds when it asks the game. `held` stays as it is, whatever the script does (whatIf.ts). */
export interface World {
  held?: Record<string, Scalar>;
  read?: (path: string) => Scalar | undefined;
}

const lineOf = (tags: string[] | null) => Number(tags?.find((t) => t.startsWith(`${LINE_TAG}:`))?.slice(LINE_TAG.length + 1) ?? 0);

/**
 * The shortest way from one of the knots to a line of the script (compiled with tagLines).
 * `closed` lines end a way: the start of another evening, or somebody who begins anew.
 */
export function findRoute(json: string, knots: string[], target: number, closed: (line: number, knot: string) => boolean = () => false, { held = {}, read: seed = () => undefined }: World = {}, limit = 3000): Route | null {
  const story = new Story(json);
  // what the script has written on this way, and may read again
  let mem: Record<string, Scalar> = {};
  const look = (p: string): Scalar => held[p] ?? mem[p] ?? seed(p) ?? 0;
  const calls: Record<string, (...args: never[]) => unknown> = {
    get: look,
    set_flag: (k: string, v: Scalar) => void (mem = { ...mem, [`flags.${k}`]: v }),
    inc: (k: string, by: number) => void (mem = { ...mem, [`counters.${k}`]: Number(look(`counters.${k}`)) + by }),
    change_relationship: (c: string, by: number) => void (mem = { ...mem, [`characters.${c}.relationship`]: Number(look(`characters.${c}.relationship`)) + by }),
    know: (c: string, f: string, v: Scalar) => void (mem = { ...mem, [`characters.${c}.knowledge.${f}`]: v }),
  };
  for (const name of Object.keys(INK_EXTERNALS)) story.BindExternalFunction(name, (...args: unknown[]) => calls[name]?.(...(args as never[])) ?? null);
  const hold = holdVars(story, () => held);
  story.onError = () => {};
  let queue: { knot: string; picks: number[]; state: string; mem: typeof mem; pick: number }[] = [];
  const seen = new Set<string>();
  const fresh = story.state.ToJson();
  let steps = 0;

  /** Reads on to the next question. true = the target was on the way */
  const read = (knot: string, picks: number[]): Route | null => {
    for (let i = 0; story.canContinue; i++) {
      const text = story.Continue();
      const n = lineOf(story.currentTags);
      if (n === target) return { knot, picks, asks: false };
      if ((n && closed(n, knot)) || i > 500 || text === null) return null;
    }
    const asked = story.currentChoices.map((c) => lineOf(c.tags));
    if (asked.includes(target)) return { knot, picks, asks: true };
    const state = story.state.ToJson();
    // the same question with the same memory leads to the same places
    const { flows, variablesState } = JSON.parse(state);
    const temps = JSON.stringify(flows).match(/"temp":\{[^}]*\}/g);
    const key = JSON.stringify([asked, variablesState, temps, mem]);
    if (seen.has(key)) return null;
    seen.add(key);
    for (let pick = 0; pick < asked.length; pick++) queue.push({ knot, picks: [...picks, pick], state, mem, pick });
    return null;
  };

  try {
    for (const knot of knots) {
      story.state.LoadJson(fresh);
      hold();
      mem = {};
      story.ChoosePathString(knot);
      const r = read(knot, []);
      if (r) return r;
    }
    while (queue.length && steps++ < limit) {
      const level = queue;
      queue = [];
      for (const q of level) {
        story.state.LoadJson(q.state);
        mem = q.mem;
        story.ChooseChoiceIndex(q.pick);
        const r = read(q.knot, q.picks);
        if (r) return r;
      }
    }
  } catch {
    return null; // a script with a mistake in it
  }
  return null;
}
