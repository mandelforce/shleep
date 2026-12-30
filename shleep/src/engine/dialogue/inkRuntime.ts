import { Story } from 'inkjs';
import type { CharacterDef, Effect, Scalar, Speaker } from '../types';
import { holdVars } from './whatIf';
import { INK_EXTERNALS, type ExternalContext } from './externals';

export type DialogueStep =
  | { kind: 'line'; speaker: Speaker; text: string; tags: string[]; addressPlayer: boolean }
  | { kind: 'choices'; choices: { index: number; text: string; tags: string[] }[]; timeoutSeconds?: number; defaultIndex?: number }
  | { kind: 'end' };

export interface DialogueHost {
  /** Apply effects right away so later Ink reads see them. */
  applyEffects(effects: Effect[], knot: string): void;
  read(path: string): Scalar | undefined;
  externalContext(knot: string): Omit<ExternalContext, 'knot' | 'read'>;
  warn(message: string): void;
}

export interface ParsedTag {
  key: string;
  value: string;
}

export function parseTag(tag: string): ParsedTag {
  const i = tag.indexOf(':');
  return i < 0 ? { key: tag.trim(), value: '' } : { key: tag.slice(0, i).trim(), value: tag.slice(i + 1).trim() };
}

/**
 * Runs Ink conversations. One inkjs Story per ink file is kept so visit counts persist,
 * and its state is saved with the game. State variables are written in before each
 * conversation (read-only bindings); Ink's own writes to them are discarded.
 */
export class InkRuntime {
  private stories = new Map<string, Story>();
  private active: { file: string; knot: string; story: Story; pendingTimeout?: number } | null = null;
  private speakerNames: Map<string, string>;
  private held: Record<string, Scalar> | null = null;
  private holds: (() => void)[] = [];

  constructor(
    private compiled: Record<string, string>,
    private characters: CharacterDef[],
    private host: DialogueHost,
  ) {
    this.speakerNames = new Map(characters.map((c) => [c.name.toLowerCase(), c.id]));
  }

  /** The knot Ink is executing right now (after diverts), e.g. "prologue#listen". */
  private currentKnot(file: string, story: Story): string {
    const path = story.state.currentPathString ?? story.state.previousPointer?.path?.toString() ?? '';
    const knot = path.split('.')[0];
    return knot && !/^\d/.test(knot) ? `${file}#${knot}` : (this.activeKnot ?? file);
  }

  get activeKnot(): string | null {
    return this.active ? `${this.active.file}#${this.active.knot}` : null;
  }

  private story(file: string, saved?: string): Story {
    let s = this.stories.get(file);
    if (s) return s;
    const json = this.compiled[file];
    if (!json) throw new Error(`ink file "${file}" is missing or failed to compile`);
    s = new Story(json);
    if (saved) {
      try {
        s.state.LoadJson(saved);
      } catch {
        this.host.warn(`saved ink state for ${file} no longer fits the script; starting it fresh`);
      }
    }
    for (const [name, def] of Object.entries(INK_EXTERNALS)) {
      s.BindExternalFunction(
        name,
        (...args: unknown[]) => {
          const knot = this.currentKnot(file, s!);
          const ctx: ExternalContext = { knot, read: (p) => this.host.read(p), ...this.host.externalContext(knot) };
          const out = def.run(args, ctx);
          if (out.effects?.length) this.host.applyEffects(out.effects, knot);
          return out.value ?? null;
        },
        false,
      );
    }
    s.onError = (msg) => this.host.warn(`ink: ${msg}`);
    const hold = holdVars(s, () => this.held);
    hold();
    this.holds.push(hold);
    this.stories.set(file, s);
    return s;
  }

  /** VARs that keep their value until null comes (dev menu: what if?). */
  hold(vars: Record<string, Scalar> | null) {
    this.held = vars;
    if (vars) for (const h of this.holds) h();
  }

  /** Saved state per file, for persistence. */
  snapshot(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const [file, s] of this.stories) out[file] = s.state.ToJson();
    return out;
  }

  restore(saved: Record<string, string>) {
    this.stories.clear();
    this.holds = [];
    for (const [file, json] of Object.entries(saved)) this.story(file, json);
  }

  start(knotRef: string, bindings: Record<string, string>) {
    const [file, knot] = knotRef.split('#');
    const s = this.story(file);
    for (const [v, path] of Object.entries(bindings)) {
      if (s.variablesState.GlobalVariableExistsWithName(v)) s.variablesState[v] = this.host.read(path) ?? 0;
    }
    s.ChoosePathString(knot);
    this.active = { file, knot, story: s };
  }

  /** Advance to the next visible line, the next choice, or the end. */
  next(): DialogueStep {
    const a = this.active;
    if (!a) return { kind: 'end' };
    const s = a.story;
    while (s.canContinue) {
      const raw = (s.Continue() ?? '').trim();
      const tags = s.currentTags ?? [];
      const parsed = tags.map(parseTag);
      const timeout = parsed.find((t) => t.key === 'timeout');
      if (timeout) a.pendingTimeout = Number(timeout.value) || undefined;
      if (!raw) continue;
      return { kind: 'line', ...this.speaker(raw, parsed), tags };
    }
    if (s.currentChoices.length > 0) {
      const choices = s.currentChoices.map((c) => ({ index: c.index, text: c.text, tags: c.tags ?? [] }));
      const def = choices.find((c) => c.tags.some((t) => parseTag(t).key === 'default'));
      const step: DialogueStep = { kind: 'choices', choices, timeoutSeconds: a.pendingTimeout, defaultIndex: def?.index };
      if (a.pendingTimeout && def === undefined) step.defaultIndex = choices.length - 1;
      a.pendingTimeout = undefined;
      return step;
    }
    this.active = null;
    return { kind: 'end' };
  }

  choose(index: number): { text: string; tags: string[] } {
    const a = this.active;
    if (!a) throw new Error('no active conversation');
    const c = a.story.currentChoices[index];
    if (!c) throw new Error(`no choice ${index}`);
    a.story.ChooseChoiceIndex(index);
    return { text: c.text, tags: c.tags ?? [] };
  }

  /** Drop the running conversation. What it already changed stays. */
  stop() {
    this.active = null;
  }

  get waitingForChoice(): boolean {
    return !!this.active && !this.active.story.canContinue && this.active.story.currentChoices.length > 0;
  }

  private speaker(raw: string, tags: ParsedTag[]): { speaker: Speaker; text: string; addressPlayer: boolean } {
    const addressPlayer = tags.some((t) => t.key === 'address' && t.value === 'player');
    const tagged = tags.find((t) => t.key === 'speaker')?.value;
    const m = raw.match(/^([^:]{1,30}):\s+(.*)$/);
    if (m) {
      const id = this.speakerNames.get(m[1].trim().toLowerCase());
      const named = ['narrator', 'datenkrake', 'app'].find((n) => n === m[1].trim().toLowerCase());
      if (id || named) return { speaker: (id ?? named) as Speaker, text: m[2], addressPlayer };
    }
    return { speaker: (tagged as Speaker) ?? 'narrator', text: raw, addressPlayer };
  }
}
