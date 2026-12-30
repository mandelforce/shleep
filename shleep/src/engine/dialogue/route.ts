import { Story } from 'inkjs';
import { INK_EXTERNALS } from './externals';
import { LINE_TAG } from './outline';

export interface Route {
  knot: string;
  /** Which answer to give at each question on the way */
  picks: number[];
  /** The target is an answer: it is reached when the question is asked */
  asks: boolean;
}

const lineOf = (tags: string[] | null) => Number(tags?.find((t) => t.startsWith(`${LINE_TAG}:`))?.slice(LINE_TAG.length + 1) ?? 0);

/**
 * The shortest way from one of the knots to a line of the script (compiled with tagLines).
 * `closed` lines end a way: the start of another evening, or somebody who begins anew.
 */
export function findRoute(json: string, knots: string[], target: number, closed: (line: number, knot: string) => boolean = () => false, limit = 3000): Route | null {
  const story = new Story(json);
  for (const [name, def] of Object.entries(INK_EXTERNALS)) story.BindExternalFunction(name, () => (name === 'get' ? 0 : null), def.params.length === 0);
  story.onError = () => {};
  let queue: { knot: string; picks: number[]; state: string; pick: number }[] = [];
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
    const key = JSON.stringify([asked, variablesState, temps]);
    if (seen.has(key)) return null;
    seen.add(key);
    for (let pick = 0; pick < asked.length; pick++) queue.push({ knot, picks: [...picks, pick], state, pick });
    return null;
  };

  try {
    for (const knot of knots) {
      story.state.LoadJson(fresh);
      story.ChoosePathString(knot);
      const r = read(knot, []);
      if (r) return r;
    }
    while (queue.length && steps++ < limit) {
      const level = queue;
      queue = [];
      for (const q of level) {
        story.state.LoadJson(q.state);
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
