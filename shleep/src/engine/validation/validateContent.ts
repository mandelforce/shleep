import type { z } from 'zod';
import type { Condition, Effect, GameContent } from '../types';
import type { ContentSources } from '../content/assemble';
import { CONDITIONS } from '../rules/conditions';
import { EFFECTS } from '../rules/effects';
import { isReadablePath } from '../state/paths';
import { compileInk, type InkFileResult } from '../dialogue/inkCompiler';
import { CharacterSchema, CountingNightSchema, EventSchema, FlagSchema, LocationSchema, ObjectSchema, PhaseGraphSchema } from './schemas';

/** What `# mood:` may say. How each one looks: MOODS in meadow3d/level/speech.js (a test keeps the two in step). */
export const MOODS = new Set(['happy', 'excited', 'calm', 'worried', 'sad', 'cross', 'skeptical', 'afraid']);
/** What `# pose:` may say: POSES in the same file, and `auto`, which leaves it to the mood again. */
export const POSES = new Set(['auto', 'glass', 'down', 'crossed', 'hip', 'hips', 'together', 'up', 'shrug', 'think', 'wave']);

export interface ValidationIssue {
  level: 'error' | 'warning';
  where: string;
  message: string;
}

export interface ValidationReport {
  ok: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  compiledInk: Record<string, InkFileResult>;
}

/** Checks every content file before the engine starts. Errors block startup; warnings don't. */
export function validateContent(content: GameContent, sources?: ContentSources, compiledInk?: Record<string, InkFileResult>): ValidationReport {
  const issues: ValidationIssue[] = [];
  const err = (where: string, message: string) => issues.push({ level: 'error', where, message });
  const warnOf = (where: string, message: string) => issues.push({ level: 'warning', where, message });

  for (const p of sources?.problems ?? []) warnOf('content', p);

  // ---- shapes
  const shape = <T>(schema: z.ZodType<T>, items: unknown[], label: (x: unknown, i: number) => string) => {
    items.forEach((item, i) => {
      const r = schema.safeParse(item);
      if (!r.success) for (const iss of r.error.issues) err(label(item, i), `${iss.path.join('.') || '(root)'}: ${iss.message}`);
    });
  };
  const idOf = (x: unknown, i: number, kind: string) => `${kind} ${(x as { id?: string; key?: string })?.id ?? (x as { key?: string })?.key ?? `#${i + 1}`}`;
  shape(CharacterSchema, content.characters, (x, i) => idOf(x, i, 'character'));
  shape(EventSchema, content.events, (x, i) => idOf(x, i, 'event'));
  shape(FlagSchema, content.flags, (x, i) => idOf(x, i, 'flag'));
  shape(FlagSchema, content.counters, (x, i) => idOf(x, i, 'counter'));
  shape(LocationSchema, content.locations, (x, i) => idOf(x, i, 'location'));
  shape(ObjectSchema, content.objects, (x, i) => idOf(x, i, 'object'));
  shape(CountingNightSchema, content.countingNights, (x, i) => idOf(x, i, 'counting night'));
  shape(PhaseGraphSchema, [content.phases], () => 'world/phases.json');

  // ---- duplicates
  const dup = (kind: string, ids: string[]) => {
    const seen = new Map<string, number>();
    for (const i of ids) seen.set(i, (seen.get(i) ?? 0) + 1);
    for (const [i, n] of seen) if (n > 1) err(`${kind} ${i}`, `defined ${n} times${sources?.origin[`${kind}:${i}`] ? ` (in ${sources.origin[`${kind}:${i}`].join(', ')})` : ''}`);
  };
  dup('character', content.characters.map((c) => c.id));
  dup('event', content.events.map((e) => e.id));
  dup('flag', content.flags.map((f) => f.key));
  dup('counter', content.counters.map((f) => f.key));
  dup('location', content.locations.map((l) => l.id));
  dup('countingNight', content.countingNights.map((n) => n.id));

  // ---- lookups
  const chars = new Set(content.characters.map((c) => c.id));
  const events = new Set(content.events.map((e) => e.id));
  const flags = new Set(content.flags.map((f) => f.key));
  const counters = new Set(content.counters.map((f) => f.key));
  const locations = new Set(content.locations.map((l) => l.id));
  const lineIds = new Set(content.countingNights.flatMap((n) => n.line));
  const suggest = (v: string, pool: Set<string>) => {
    let best = '';
    let bestD = 3;
    for (const p of pool) {
      const d = distance(v, p);
      if (d < bestD) [best, bestD] = [p, d];
    }
    return best ? ` (did you mean "${best}"?)` : '';
  };
  const ref = (where: string, kind: string, v: string | undefined, pool: Set<string>) => {
    if (v !== undefined && !pool.has(v)) err(where, `${kind} "${v}" does not exist${suggest(v, pool)}`);
  };
  const flagsSet = new Set<string>();

  // ---- ink
  const compiled = compiledInk ?? compileInk(content.ink);
  for (const r of Object.values(compiled)) {
    for (const e of r.errors) err(`dialogue/${r.file}.ink`, e.replace(/^ERROR: /, ''));
    for (const w of r.warnings) warnOf(`dialogue/${r.file}.ink`, w.replace(/^WARNING: /, ''));
    for (const n of r.unknownExternals) err(`dialogue/${r.file}.ink`, `EXTERNAL ${n} is not a function the engine offers`);
  }
  const bound = new Set(content.characters.flatMap((c) => Object.keys(c.inkBindings ?? {})));
  for (const r of Object.values(compiled)) for (const v of r.vars) if (!bound.has(v)) warnOf(`dialogue/${r.file}.ink`, `VAR ${v} has no binding in any character's inkBindings, so it keeps its default`);
  for (const [file, src] of Object.entries(content.ink)) {
    const code = src.replace(/^\s*\/\/.*$/gm, ''); // examples in comments are not meant
    for (const m of code.matchAll(/set_flag\(\s*"([^"]+)"/g)) { flagsSet.add(m[1]); ref(`dialogue/${file}.ink`, 'flag', m[1], flags); }
    for (const m of code.matchAll(/inc\(\s*"([^"]+)"/g)) ref(`dialogue/${file}.ink`, 'counter', m[1], counters);
    for (const m of code.matchAll(/(?:change_relationship|remember|know|set_refusing)\(\s*"([^"]+)"/g)) ref(`dialogue/${file}.ink`, 'character', m[1], chars);
    for (const m of code.matchAll(/trigger_event\(\s*"([^"]+)"/g)) ref(`dialogue/${file}.ink`, 'event', m[1], events);
    for (const m of code.matchAll(/\bget\(\s*"([^"]*)"/g)) {
      const [root, key] = m[1].split('.');
      if (!isReadablePath(m[1])) err(`dialogue/${file}.ink`, `"${m[1]}" is not a readable state path`);
      else if (root === 'flags') ref(`dialogue/${file}.ink`, 'flag', key, flags);
      else if (root === 'counters') ref(`dialogue/${file}.ink`, 'counter', key, counters);
      else if (root === 'characters') ref(`dialogue/${file}.ink`, 'character', key, chars);
    }
    // a timeout needs a #default choice somewhere after it
    const lines = src.split('\n');
    lines.forEach((l, i) => {
      for (const m of l.replace(/\/\/.*/, '').matchAll(/#\s*(mood|pose)\b\s*:?([^#\]}]*)/g)) ref(`dialogue/${file}.ink:${i + 1}`, m[1], m[2].trim(), m[1] === 'mood' ? MOODS : POSES);
    });
    lines.forEach((l, i) => {
      if (l.trim().startsWith('//') || !/#\s*timeout:/.test(l)) return;
      const rest = lines.slice(i + 1, i + 12).join('\n');
      if (!/#default\b/.test(rest)) warnOf(`dialogue/${file}.ink:${i + 1}`, 'timeout without a #default choice: the last choice will be used on silence');
    });
  }
  const knotExists = (knotRef: string) => {
    const [file, knot] = knotRef.split('#');
    const r = compiled[file];
    return !!r && r.knots.includes(knot.split('.')[0]);
  };
  const checkKnot = (where: string, knotRef: string) => {
    const file = knotRef.split('#')[0];
    if (!(file in content.ink)) err(where, `dialogue file "${file}.ink" is missing`);
    else if (compiled[file]?.json && !knotExists(knotRef)) err(where, `knot "${knotRef}" not found in ${file}.ink${suggest(knotRef.split('#')[1], new Set(compiled[file].knots))}`);
  };

  // ---- conditions and effects
  const checkCondition = (where: string, c: Condition) => {
    if (!c || typeof c !== 'object' || !(c.type in CONDITIONS)) return err(where, `unsupported condition type "${(c as { type?: string })?.type}"`);
    switch (c.type) {
      case 'flag': return ref(where, 'flag', c.key, flags);
      case 'number':
        if (!isReadablePath(c.key)) return err(where, `"${c.key}" is not a readable state path`);
        if (c.key.startsWith('counters.')) ref(where, 'counter', c.key.slice(9), counters);
        if (c.key.startsWith('flags.')) ref(where, 'flag', c.key.slice(6), flags);
        return;
      case 'eventHappened': case 'eventNotHappened': return ref(where, 'event', c.event, events);
      case 'relationship': case 'characterKnows': return ref(where, 'character', c.character, chars);
      case 'refusingToJump': return c.character === 'anyone' ? undefined : ref(where, 'character', c.character, chars);
      case 'all': case 'any': return c.of.forEach((k) => checkCondition(where, k));
      case 'not': return checkCondition(where, c.condition);
    }
  };
  const checkEffect = (where: string, e: Effect) => {
    if (!e || typeof e !== 'object' || !(e.type in EFFECTS)) return err(where, `unsupported effect type "${(e as { type?: string })?.type}"`);
    switch (e.type) {
      case 'setFlag': flagsSet.add(e.key); return ref(where, 'flag', e.key, flags);
      case 'incrementCounter': return ref(where, 'counter', e.key, counters);
      case 'changeRelationship': case 'addCharacterMemory': case 'setCharacterKnowledge': case 'setCharacterAvailability': case 'setRefusing':
        return ref(where, 'character', e.character, chars);
      case 'queueEvent': return ref(where, 'event', e.event, events);
      case 'unlockLocation': return ref(where, 'location', e.location, locations);
      case 'removeFromLine': return ref(where, 'counting-line sheep', e.character, lineIds);
    }
  };

  for (const e of content.events) {
    const w = `event ${e.id}`;
    (e.conditions ?? []).forEach((c) => checkCondition(w, c));
    (e.effects ?? []).forEach((x) => checkEffect(w, x));
    (e.effectsOnStart ?? []).forEach((x) => checkEffect(w, x));
    e.characters?.forEach((c) => ref(w, 'character', c, chars));
    if (e.location) ref(w, 'location', e.location, locations);
    if (e.content?.kind === 'ink') checkKnot(w, e.content.knot);
    if (e.dayMin !== undefined && e.dayMax !== undefined && e.dayMin > e.dayMax) err(w, `dayMin ${e.dayMin} is after dayMax ${e.dayMax}`);
    if ((e.essential || e.type === 'mandatory_story') && e.weight !== undefined) warnOf(w, 'weight is ignored on essential events: they are chosen by priority only');
  }
  for (const c of content.characters) {
    const w = `character ${c.id}`;
    if (!(c.inkFile in content.ink)) err(w, `dialogue file "${c.inkFile}.ink" is missing`);
    c.conversations?.forEach((cv) => { checkKnot(w, cv.knot); (cv.conditions ?? []).forEach((x) => checkCondition(w, x as Condition)); });
    for (const [v, p] of Object.entries(c.inkBindings ?? {})) if (!isReadablePath(p)) err(w, `binding ${v} -> "${p}" is not a readable state path`);
    if (c.defaultLocation) ref(w, 'location', c.defaultLocation, locations);
  }
  for (const n of content.countingNights) for (const x of n.line) if (x !== 'flock' && !chars.has(x) && !/^[a-z_]+$/.test(x)) err(`counting night ${n.id}`, `"${x}" is not a sheep id`);
  for (const t of content.phases.transitions ?? []) {
    (t.conditions ?? []).forEach((c) => checkCondition(`phase ${t.from}->${t.to}`, c));
    (t.effects ?? []).forEach((x) => checkEffect(`phase ${t.from}->${t.to}`, x));
  }

  // ---- progression safety: counting stays the only way into sleep and dreams
  for (const t of content.phases.transitions ?? []) {
    if (t.to === 'SLEEP' && t.from !== 'COUNT') err('world/phases.json', `${t.from} -> SLEEP skips counting; only COUNT may lead to SLEEP`);
    if (t.to === 'DREAM' && t.from !== 'SLEEP') err('world/phases.json', `${t.from} -> DREAM skips sleep; only SLEEP may lead to DREAM`);
    if (t.from === 'COUNT' && t.on !== 'countingComplete') err('world/phases.json', `COUNT may only end with countingComplete, not ${t.on}`);
  }
  const dayStart = content.countingNights.length === 0;
  if (dayStart) err('world/counting.json', 'no counting nights defined; COUNT could never start');

  // ---- flags read but never set
  const read = new Set<string>();
  const walk = (c: Condition) => {
    if (c?.type === 'flag') read.add(c.key);
    if (c?.type === 'all' || c?.type === 'any') c.of.forEach(walk);
    if (c?.type === 'not') walk(c.condition);
  };
  content.events.forEach((e) => (e.conditions ?? []).forEach(walk));
  content.phases.transitions?.forEach((t) => (t.conditions ?? []).forEach(walk));
  for (const f of read) if (!flagsSet.has(f) && flags.has(f) && content.flags.find((x) => x.key === f)?.initial === undefined) warnOf(`flag ${f}`, 'is read by conditions but never set by any effect or ink call');

  const errors = issues.filter((i) => i.level === 'error');
  return { ok: errors.length === 0, errors, warnings: issues.filter((i) => i.level === 'warning'), compiledInk: compiled };
}

function distance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 3) return 99;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

export function formatReport(r: ValidationReport): string {
  const line = (i: ValidationIssue) => `  ${i.level === 'error' ? '✖' : '⚠'} ${i.where}: ${i.message}`;
  return [`${r.errors.length} error(s), ${r.warnings.length} warning(s)`, ...r.errors.map(line), ...r.warnings.map(line)].join('\n');
}
