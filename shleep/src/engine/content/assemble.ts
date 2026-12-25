import type { GameContent } from '../types';

export interface ContentSources {
  /** Where each content id was defined, for error messages: "event:tentacle_grab" -> "content/events/prologue.json". */
  origin: Record<string, string[]>;
  problems: string[];
}

const base = (p: string) => p.split('/').pop()!.replace(/\.(json|ink)$/, '');

/**
 * Builds GameContent from raw files keyed by path. Works with Vite's import.meta.glob
 * in the browser and with plain file reads in tools.
 */
export function assembleContent(json: Record<string, unknown>, ink: Record<string, string>): { content: GameContent; sources: ContentSources } {
  const origin: Record<string, string[]> = {};
  const problems: string[] = [];
  const note = (kind: string, id: unknown, file: string) => {
    const key = `${kind}:${String(id)}`;
    (origin[key] ??= []).push(file);
  };
  const content: GameContent = {
    characters: [], events: [], locations: [], objects: [], countingNights: [], flags: [], counters: [], ink: {},
    phases: { initial: 'COUNT', initialDay: 0, transitions: [], freeMovement: [] },
  };
  let sawPhases = false;

  for (const [path, data] of Object.entries(json).sort(([a], [b]) => a.localeCompare(b))) {
    const file = path.replace(/^\/?/, '');
    const arr = Array.isArray(data) ? data : null;
    if (path.includes('/characters/')) {
      const list = arr ?? [data];
      for (const c of list) { content.characters.push(c as GameContent['characters'][number]); note('character', (c as { id: unknown }).id, file); }
    } else if (path.includes('/events/')) {
      if (!arr) { problems.push(`${file}: an events file must hold a JSON array`); continue; }
      for (const e of arr) { content.events.push(e); note('event', (e as { id: unknown }).id, file); }
    } else if (path.endsWith('/world/phases.json')) {
      content.phases = data as GameContent['phases']; sawPhases = true;
    } else if (path.endsWith('/world/flags.json')) {
      for (const f of arr ?? []) { content.flags.push(f); note('flag', (f as { key: unknown }).key, file); }
    } else if (path.endsWith('/world/counters.json')) {
      for (const f of arr ?? []) { content.counters.push(f); note('counter', (f as { key: unknown }).key, file); }
    } else if (path.endsWith('/world/counting.json')) {
      for (const n of arr ?? []) { content.countingNights.push(n); note('countingNight', (n as { id: unknown }).id, file); }
    } else if (path.endsWith('/world/locations.json')) {
      for (const l of arr ?? []) { content.locations.push(l); note('location', (l as { id: unknown }).id, file); }
    } else if (path.endsWith('/world/objects.json')) {
      for (const o of arr ?? []) { content.objects.push(o); note('object', (o as { id: unknown }).id, file); }
    } else {
      problems.push(`${file}: not a recognised content file (ignored)`);
    }
  }
  if (!sawPhases) problems.push('content/world/phases.json is missing');
  for (const [path, src] of Object.entries(ink)) {
    const name = base(path);
    content.ink[name] = src;
    note('ink', name, path.replace(/^\/?/, ''));
  }
  return { content, sources: { origin, problems } };
}
