import type { Effect, Scalar } from '../types';

export interface ExternalContext {
  knot: string;
  read(path: string): Scalar | undefined;
  isCharacter(id: string): boolean;
  isFlag(key: string): boolean;
  isCounter(key: string): boolean;
  isEvent(id: string): boolean;
}

export interface ExternalDef {
  params: string[];
  description: string;
  /** Returns effects to apply, or a value for Ink (get). Throws on bad arguments. */
  run(args: unknown[], ctx: ExternalContext): { effects?: Effect[]; value?: Scalar };
}

const str = (v: unknown, name: string): string => {
  if (typeof v !== 'string' || v.length === 0) throw new Error(`${name} must be a non-empty string`);
  return v;
};
const num = (v: unknown, name: string): number => {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`${name} must be a number`);
  return v;
};
const scalar = (v: unknown, name: string): Scalar => {
  if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') return v;
  throw new Error(`${name} must be a string, number or boolean`);
};
const character = (v: unknown, ctx: ExternalContext) => {
  const id = str(v, 'character');
  if (!ctx.isCharacter(id)) throw new Error(`unknown character "${id}"`);
  return id;
};

/**
 * Everything Ink may call. Nothing else in the engine is reachable from dialogue.
 * Each call becomes a logged Effect; Ink never writes state directly.
 */
export const INK_EXTERNALS: Record<string, ExternalDef> = {
  get: {
    params: ['path'],
    description: 'Read a whitelisted state value, e.g. get("counters.ignored")',
    run: ([path], ctx) => ({ value: ctx.read(str(path, 'path')) ?? 0 }),
  },
  set_flag: {
    params: ['key', 'value'],
    description: 'Set a declared flag',
    run: ([key, value], ctx) => {
      const k = str(key, 'key');
      if (!ctx.isFlag(k)) throw new Error(`flag "${k}" is not declared in content/world/flags.json`);
      return { effects: [{ type: 'setFlag', key: k, value: scalar(value, 'value') }] };
    },
  },
  inc: {
    params: ['counter', 'by'],
    description: 'Add to a declared counter',
    run: ([key, by], ctx) => {
      const k = str(key, 'counter');
      if (!ctx.isCounter(k)) throw new Error(`counter "${k}" is not declared in content/world/counters.json`);
      return { effects: [{ type: 'incrementCounter', key: k, by: num(by, 'by') }] };
    },
  },
  change_relationship: {
    params: ['character', 'delta'],
    description: 'Change a sheep\'s relationship with the player (max ±3 per call)',
    run: ([c, d], ctx) => {
      const delta = Math.max(-3, Math.min(3, num(d, 'delta')));
      return { effects: [{ type: 'changeRelationship', character: character(c, ctx), by: delta, reason: ctx.knot }] };
    },
  },
  remember: {
    params: ['character', 'about', 'sentiment'],
    description: 'Give a sheep a memory (sentiment -1, 0 or 1)',
    run: ([c, about, sentiment], ctx) => {
      const s = Math.sign(num(sentiment, 'sentiment')) as -1 | 0 | 1;
      return { effects: [{ type: 'addCharacterMemory', character: character(c, ctx), memory: { about: str(about, 'about'), sentiment: s, salience: 3 } }] };
    },
  },
  know: {
    params: ['character', 'fact', 'value'],
    description: 'Record what a sheep now knows or believes',
    run: ([c, fact, value], ctx) => ({
      effects: [{ type: 'setCharacterKnowledge', character: character(c, ctx), fact: str(fact, 'fact'), value: scalar(value, 'value') }],
    }),
  },
  trigger_event: {
    params: ['event'],
    description: 'Ask the director to consider an event next (its conditions still apply)',
    run: ([e], ctx) => {
      const id = str(e, 'event');
      if (!ctx.isEvent(id)) throw new Error(`unknown event "${id}"`);
      return { effects: [{ type: 'queueEvent', event: id, when: 'now' }] };
    },
  },
  add_dream_ingredient: {
    params: ['ingredient'],
    description: 'Feed something from today into tonight\'s dream',
    run: ([i], ctx) => ({ effects: [{ type: 'addDreamIngredient', ingredient: str(i, 'ingredient'), source: ctx.knot }] }),
  },
  set_refusing: {
    params: ['character', 'refusing'],
    description: 'Make a sheep refuse (true) or agree (false) to jump the fence',
    run: ([c, r], ctx) => ({ effects: [{ type: 'setRefusing', character: character(c, ctx), refusing: Boolean(r) }] }),
  },
  set_count_target: {
    params: ['target'],
    description: 'Change how many sheep must be counted tonight',
    run: ([t]) => ({ effects: [{ type: 'setCountingTarget', target: Math.max(1, Math.round(num(t, 'target'))) }] }),
  },
};
