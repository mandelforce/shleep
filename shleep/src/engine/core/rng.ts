// Seeded, deterministic randomness. Same seed + same parts = same numbers.
export function hashString(s: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function deriveSeed(seed: number, ...parts: (string | number)[]): number {
  return hashString(`${seed}|${parts.join('|')}`);
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Weighted pick. Returns the chosen item and the raw draw, for explanations. */
export function weightedPick<T>(items: T[], weight: (t: T) => number, rand: () => number): { item: T; draw: number } | null {
  const total = items.reduce((s, t) => s + Math.max(0, weight(t)), 0);
  if (items.length === 0 || total <= 0) return null;
  const draw = rand();
  let r = draw * total;
  for (const t of items) {
    r -= Math.max(0, weight(t));
    if (r < 0) return { item: t, draw };
  }
  return { item: items[items.length - 1], draw };
}
