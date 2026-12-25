import type { Scalar, WorldState } from '../types';

// The only state Ink, conditions and bindings may read. Anything else is refused,
// so content can't reach into arbitrary engine internals.
type Reader = (s: WorldState, rest: string[]) => unknown;

const READERS: Record<string, Reader> = {
  progression: (s, [k]) => (k === 'day' ? s.progression.day : k === 'phase' ? s.progression.phase : undefined),
  flags: (s, [k]) => s.progression.flags[k],
  counters: (s, [k]) => s.progression.counters[k] ?? 0,
  characters: (s, [id, field, sub]) => {
    const c = s.characters[id];
    if (!c) return undefined;
    if (field === 'relationship') return c.relationship;
    if (field === 'knowledge') return c.knowledge[sub];
    if (field === 'available') return c.location !== null;
    return undefined;
  },
  counting: (s, [k]) => {
    if (k === 'counted') return s.counting.counted;
    if (k === 'target') return s.counting.target;
    if (k === 'active') return s.counting.active;
    if (k === 'refusingCount') return s.counting.refusing.length;
    return undefined;
  },
  octopus: (s, [k]) => (k === 'intrusionLevel' ? s.octopus.intrusionLevel : k === 'profileConfidence' ? s.octopus.profileConfidence : undefined),
  environment: (s, [k]) => s.village.environment[k],
};

const SHAPES: Record<string, (rest: string[]) => boolean> = {
  progression: ([k, ...x]) => (k === 'day' || k === 'phase') && x.length === 0,
  flags: (r) => r.length === 1,
  counters: (r) => r.length === 1,
  characters: ([id, f, sub, ...x]) => !!id && x.length === 0 && (((f === 'relationship' || f === 'available') && sub === undefined) || (f === 'knowledge' && !!sub)),
  counting: ([k, ...x]) => ['counted', 'target', 'active', 'refusingCount'].includes(k) && x.length === 0,
  octopus: ([k, ...x]) => ['intrusionLevel', 'profileConfidence'].includes(k) && x.length === 0,
  environment: (r) => r.length === 1,
};

export function isReadablePath(path: string): boolean {
  const [root, ...rest] = path.split('.');
  const shape = SHAPES[root];
  return !!shape && shape(rest);
}

export function readPath(state: WorldState, path: string): Scalar | undefined {
  if (!isReadablePath(path)) throw new Error(`State path "${path}" is not readable by content`);
  const [root, ...rest] = path.split('.');
  const v = READERS[root](state, rest);
  return v as Scalar | undefined;
}
