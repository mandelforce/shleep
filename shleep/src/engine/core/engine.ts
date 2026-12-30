import type {
  ActionType, CauseKind, DirectorTrigger, DomainEvent, Effect, EventDef, GameContent, Phase, PhaseTransitionDef,
  PlayerAction, PresentationCommand, Scalar, SelectionExplanation, WorldState,
} from '../types';
import { WorldStore } from '../state/store';
import { createInitialState } from '../state/initialState';
import { readPath } from '../state/paths';
import { evaluateAll } from '../rules/conditions';
import { checkEvent, pendingEssentials, selectEvent, type CandidateReport } from '../director/director';
import { InkRuntime, parseTag } from '../dialogue/inkRuntime';
import { compileInk, type InkFileResult } from '../dialogue/inkCompiler';
import { makeSaveFile, type SaveFile, type SaveStore } from '../persistence/saveStore';
import { hashString } from './rng';

export type CommandListener = (cmd: PresentationCommand) => void;

export interface EngineOptions {
  seed?: number;
  save?: SaveFile | null;
  saveStore?: SaveStore;
  autosaveSlot?: string;
  compiledInk?: Record<string, InkFileResult>;
  /** Called for non-fatal problems (bad Ink call, blocked effect). */
  onWarning?: (msg: string) => void;
}

const DAY_PHASES: Phase[] = ['EXPLORE', 'INTERACT', 'ACTIVITIES'];

/** Which player actions each phase accepts. Dialogue actions are allowed whenever a conversation runs. */
const PHASE_ACTIONS: Record<Phase, ActionType[]> = {
  WAKE: [],
  EXPLORE: ['goTo', 'talkTo', 'goToSleep'],
  INTERACT: ['goTo', 'talkTo', 'goToSleep'],
  ACTIVITIES: ['goTo', 'talkTo', 'goToSleep'],
  COUNT: ['countSheep'],
  SLEEP: [],
  DREAM: ['dreamComplete'],
};
const DIALOGUE_ACTIONS: ActionType[] = ['continueDialogue', 'chooseDialogueOption', 'choiceTimedOut', 'leaveConversation'];

interface PlayingEvent {
  def: EventDef;
  explanation: SelectionExplanation;
  correlationId: string;
}

export interface Engine {
  dispatch(action: PlayerAction): void;
  subscribe(fn: CommandListener): () => void;
  onState(fn: (s: WorldState) => void): () => void;
  readonly state: WorldState;
  readonly content: GameContent;
  readonly contentHash: string;
  readonly debug: DebugApi;
}

export interface DebugApi {
  events(): (CandidateReport & { description: string; type: string; triggers: string[]; timesFired: number })[];
  triggerEvent(id: string): void;
  setFlag(key: string, value: Scalar): void;
  setCounter(key: string, value: number): void;
  setPhase(phase: Phase): void;
  lastSelections(): { trigger: DirectorTrigger; candidates: CandidateReport[]; picked: string | null; at: number }[];
  /** As if something had happened: flags.x, counters.x, characters.id.relationship and VARs of the script keep these values until null comes. */
  hold(values: Record<string, Scalar> | null): void;
  warnings(): string[];
  commandLog(): PresentationCommand[];
  save(): SaveFile;
}

export function contentHashOf(content: GameContent): string {
  return hashString(JSON.stringify(content)).toString(16);
}

export function createEngine(content: GameContent, opts: EngineOptions = {}): Engine {
  const compiled = opts.compiledInk ?? compileInk(content.ink);
  const inkJson: Record<string, string> = {};
  for (const [f, r] of Object.entries(compiled)) if (r.json) inkJson[f] = r.json;

  const contentHash = contentHashOf(content);
  const store = new WorldStore(opts.save?.state ?? createInitialState(content, opts.seed ?? Date.now() % 1e9));
  const listeners = new Set<CommandListener>();
  const warnings: string[] = [];
  const commandLog: PresentationCommand[] = [];
  const selections: { trigger: DirectorTrigger; candidates: CandidateReport[]; picked: string | null; at: number }[] = [];
  const domainListeners: ((e: DomainEvent) => void)[] = [];
  let playing: PlayingEvent | null = null;
  let held: Record<string, Scalar> | null = null;
  let corr = 0;
  let started = false;

  const warn = (m: string) => {
    warnings.push(m);
    opts.onWarning?.(m);
  };
  const emit = (cmd: PresentationCommand) => {
    commandLog.push(cmd);
    if (commandLog.length > 500) commandLog.shift();
    for (const l of listeners) l(cmd);
  };
  const domain = (e: DomainEvent) => domainListeners.forEach((l) => l(e));
  const nextId = (p: string) => `${p}-${++corr}`;
  const s = () => store.state;

  const charIds = new Set(content.characters.map((c) => c.id));
  const flagKeys = new Set(content.flags.map((f) => f.key));
  const counterKeys = new Set(content.counters.map((f) => f.key));
  const eventIds = new Set(content.events.map((e) => e.id));

  function apply(effects: Effect[] | undefined, kind: CauseKind, ref: string) {
    if (!effects?.length) return;
    const before = s();
    try {
      store.apply(effects, { kind, ref });
    } catch (e) {
      warn(`effects from ${kind}:${ref} were not applied: ${(e as Error).message}`);
      return;
    }
    // Tell the presentation about visible consequences.
    const after = s();
    for (const e of effects) {
      if (e.type === 'changeRelationship') {
        const v = after.characters[e.character].relationship;
        emit({ type: 'updateRelationship', character: e.character, value: v, delta: v - before.characters[e.character].relationship });
      }
      if (e.type === 'setEnvironment') emit({ type: 'changeVillageEnvironment', changes: { [e.key]: e.value } });
      if (e.type === 'removeFromLine') emit({ type: 'sheepRemoved', sheep: e.character, by: ref });
    }
  }

  const ink = new InkRuntime(inkJson, content.characters, {
    applyEffects: (effects, knot) => apply(effects, 'ink', knot),
    read: (p) => held?.[p] ?? readPath(s(), p),
    externalContext: () => ({
      isCharacter: (id) => charIds.has(id),
      isFlag: (k) => flagKeys.has(k),
      isCounter: (k) => counterKeys.has(k),
      isEvent: (id) => eventIds.has(id),
    }),
    warn,
  });
  if (opts.save?.state.ink) ink.restore(opts.save.state.ink);

  // ---------------------------------------------------------------- director

  function runDirector(trigger: DirectorTrigger, depth = 0, location?: string): boolean {
    if (playing || depth > 4) return false;
    const res = selectEvent(s(), content, { trigger, location });
    selections.push({ trigger, candidates: res.candidates, picked: res.pick?.id ?? null, at: s().seq });
    if (selections.length > 50) selections.shift();
    if (!res.pick || !res.explanation) return false;
    playEvent(res.pick, res.explanation, depth);
    return true;
  }

  function playEvent(def: EventDef, explanation: SelectionExplanation, depth = 0) {
    store.update((d) => {
      d.history.events.push({ event: def.id, at: { day: d.progression.day, phase: d.progression.phase, seq: d.seq }, explanation });
      d.progression.eventQueue = d.progression.eventQueue.filter((q) => !(q.event === def.id && q.when === 'now'));
    });
    domain({ type: 'eventTriggered', event: def.id, explanation });
    emit({ type: 'showNarrativeEvent', event: def.id, description: def.description });
    apply(def.effectsOnStart, 'event', def.id);

    if (def.content.kind === 'ink') {
      playing = { def, explanation, correlationId: nextId('conv') };
      startConversation(def.content.knot);
      return;
    }
    if (def.content.kind === 'command') emit(def.content.command as PresentationCommand);
    apply(def.effects, 'event', def.id);
    afterBeat(explanation.trigger as DirectorTrigger, depth + 1);
  }

  // ---------------------------------------------------------------- dialogue

  /** Every character's bindings, merged: any ink file may read any bound value. */
  const bindings: Record<string, string> = Object.assign({}, ...content.characters.map((c) => c.inkBindings ?? {}));

  function startConversation(knotRef: string) {
    try {
      ink.start(knotRef, bindings);
    } catch (e) {
      warn(`could not start ${knotRef}: ${(e as Error).message}`);
      finishConversation();
      return;
    }
    store.update((d) => d.history.conversations.push({ knot: knotRef, at: { day: d.progression.day, phase: d.progression.phase, seq: d.seq } }));
    emit({ type: 'startConversation', knot: knotRef, correlationId: playing?.correlationId ?? nextId('conv') });
    stepDialogue();
  }

  function stepDialogue() {
    let step;
    try {
      step = ink.next();
    } catch (e) {
      warn(`ink error: ${(e as Error).message}`);
      step = { kind: 'end' as const };
    }
    if (step.kind === 'line') {
      for (const t of step.tags.map(parseTag)) {
        if (t.key === 'anim' && step.speaker && charIds.has(step.speaker)) emit({ type: 'setCharacterAnimation', character: step.speaker, animation: t.value });
        if (t.key === 'fx') emit({ type: 'playEffect', effect: t.value });
        if (t.key === 'glitch') emit({ type: 'glitchUi', intensity: Number(t.value) || 1 });
        if (t.key === 'skin') emit({ type: 'setSkin', skin: t.value });
      }
      emit({ type: 'showDialogueLine', speaker: step.speaker, text: step.text, tags: step.tags, addressPlayer: step.addressPlayer });
      return;
    }
    if (step.kind === 'choices') {
      emit({ type: 'showChoices', choices: step.choices.map((c) => ({ index: c.index, text: c.text, tags: c.tags })), timeoutSeconds: step.timeoutSeconds, defaultIndex: step.defaultIndex });
      pendingDefault = step.defaultIndex;
      return;
    }
    finishConversation();
  }
  let pendingDefault: number | undefined;

  function choose(index: number, silent: boolean) {
    const knot = ink.activeKnot ?? 'unknown';
    let chosen;
    try {
      chosen = ink.choose(index);
    } catch (e) {
      emit({ type: 'actionRejected', action: 'chooseDialogueOption', reason: (e as Error).message });
      return;
    }
    pendingDefault = undefined;
    apply([{ type: 'recordChoice', context: knot, option: chosen.text, silent: silent || undefined }], 'ink', knot);
    stepDialogue();
  }

  function finishConversation(left = false) {
    const p = playing;
    playing = null;
    store.update((d) => {
      const conv = d.history.conversations.at(-1);
      if (conv && !conv.endedAt) conv.endedAt = { day: d.progression.day, phase: d.progression.phase, seq: d.seq };
      d.ink = ink.snapshot();
    });
    if (p) {
      emit({ type: 'endConversation', correlationId: p.correlationId });
      if (!left) apply(p.def.effects, 'event', p.def.id);
      domain({ type: 'conversationEnded', knot: p.def.content.kind === 'ink' ? p.def.content.knot : p.def.id });
    }
    if (!runDirector('conversationEnd')) afterBeat(null, 0);
  }

  /** After an event finished: let the director chain, then try phase moves. */
  function afterBeat(trigger: DirectorTrigger | null, depth: number, location?: string) {
    if (playing) return;
    if (trigger && runDirector(trigger, depth, location)) return;
    if (s().progression.eventQueue.some((q) => q.when === 'now') && runDirector('conversationEnd', depth + 1)) return;
    tryAuto();
    autosave();
  }

  // ---------------------------------------------------------------- phases

  function transitionsFrom(phase: Phase, on: PhaseTransitionDef['on']) {
    return content.phases.transitions.filter((t) => t.from === phase && t.on === on);
  }

  function tryTransition(on: PhaseTransitionDef['on']): { ok: boolean; reason?: string } {
    const options = transitionsFrom(s().progression.phase, on);
    if (options.length === 0) return { ok: false, reason: `no ${on} transition from ${s().progression.phase}` };
    for (const t of options) {
      const { passed, results } = evaluateAll(t.conditions, s());
      if (!passed) {
        if (on !== 'auto') return { ok: false, reason: t.blockedMessage ?? results.filter((r) => !r.passed).map((r) => r.reason).join('; ') };
        continue;
      }
      if (on === 'goToSleep' || on === 'morningDone') {
        const pending = pendingEssentials(s(), content, on === 'goToSleep' ? ['arrive', 'talk', 'phaseEnter'] : ['phaseEnter']);
        if (pending.length > 0) return { ok: false, reason: t.blockedMessage ?? `still to happen: ${pending.map((e) => e.description).join('; ')}` };
      }
      enterPhase(t);
      return { ok: true };
    }
    return { ok: false, reason: 'conditions not met' };
  }

  function enterPhase(t: PhaseTransitionDef) {
    const from = s().progression.phase;
    store.update((d) => {
      d.progression.phase = t.to;
      if (t.advancesDay) {
        d.progression.day += 1;
        for (const q of d.progression.eventQueue) if (q.when === 'nextMorning') q.when = 'now';
      }
    });
    apply(t.effects, 'phase', `${from}->${t.to}`);
    domain({ type: 'phaseChanged', from, to: t.to });
    emit({ type: 'setPhase', phase: t.to, day: s().progression.day });
    onPhaseEnter(t.to);
  }

  function onPhaseEnter(phase: Phase) {
    if (phase === 'COUNT') startCounting();
    if (phase === 'DREAM') {
      // Stage 4 replaces this with the dream composer.
      emit({ type: 'enterDream', correlationId: nextId('dream'), placeholder: true, text: 'You drift off. (Dreams arrive with the dream composer.)' });
    }
    if (phase !== 'DREAM') afterBeat('phaseEnter', 0);
    else autosave();
  }

  /** Moves that need no player action: SLEEP -> DREAM, WAKE -> EXPLORE once the morning is done. */
  function tryAuto() {
    const c = s().counting;
    if (s().progression.phase === 'COUNT' && c.active && c.counted >= c.target) completeCounting();
    for (let i = 0; i < 3 && !playing; i++) {
      const p = s().progression.phase;
      const r = transitionsFrom(p, 'auto').length ? tryTransition('auto') : transitionsFrom(p, 'morningDone').length ? tryTransition('morningDone') : { ok: false };
      if (!r.ok || s().progression.phase === p) break;
    }
  }

  // ---------------------------------------------------------------- counting

  function startCounting() {
    const day = s().progression.day;
    const night = content.countingNights
      .filter((n) => day >= n.dayMin && (n.dayMax === undefined || day <= n.dayMax) && evaluateAll(n.conditions, s()).passed)
      .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0))[0];
    if (!night) {
      warn(`no counting night defined for day ${day}`);
      return;
    }
    let flock = 0;
    const line = night.line.map((x) => (x === 'flock' ? `flock_${++flock}` : x));
    const correlationId = nextId('count');
    store.update((d) => {
      d.counting = { active: true, correlationId, nightId: night.id, target: night.target, counted: 0, line, jumped: [], refusing: [], removed: [] };
    });
    emitCountingStart();
  }

  function emitCountingStart() {
    const c = s().counting;
    emit({
      type: 'startCountingSequence',
      correlationId: c.correlationId ?? '',
      target: c.target,
      counted: c.counted,
      line: c.line.map((id) => ({ id, asset: content.characters.find((ch) => ch.id === id)?.asset ?? 'sheep_flock' })),
    });
  }

  function countSheep() {
    const c = s().counting;
    if (!c.active) return reject('countSheep', 'nobody is counting right now');
    if (c.line.length === 0) store.update((d) => d.counting.line.push(`flock_x${d.seq}`));
    const front = s().counting.line[0];
    const strike = s().progression.flags.strike === true;
    if (strike || s().counting.refusing.includes(front)) {
      emit({ type: 'sheepRefused', sheep: front, strike });
      domain({ type: 'sheepRefused', sheep: front });
      afterBeat('refusal', 0);
      return;
    }
    store.update((d) => {
      d.counting.line.shift();
      d.counting.jumped.push(front);
      d.counting.counted += 1;
    });
    const n = s().counting.counted;
    emit({ type: 'sheepJumped', sheep: front, counted: n, target: s().counting.target });
    domain({ type: 'sheepCounted', sheep: front, counted: n });
    if (runDirector('countBeat')) return;
    if (n >= s().counting.target) completeCounting();
    else autosave();
  }

  function completeCounting() {
    const c = s().counting;
    if (c.counted < c.target) return;
    const r = tryTransition('countingComplete');
    if (r.ok) {
      store.update((d) => (d.counting.active = false));
      emit({ type: 'countingComplete', correlationId: c.correlationId ?? '' });
    }
  }

  // ---------------------------------------------------------------- dispatch

  function reject(action: string, reason: string) {
    emit({ type: 'actionRejected', action, reason });
  }

  function autosave() {
    if (!opts.saveStore || playing) return;
    store.update((d) => (d.ink = ink.snapshot()));
    opts.saveStore.save(opts.autosaveSlot ?? 'auto', makeSaveFile(s(), contentHash));
  }

  function resume() {
    const st = s();
    emit({ type: 'setSkin', skin: (st.village.environment.skin as string) ?? content.phases.initialSkin ?? 'game' });
    emit({ type: 'setPhase', phase: st.progression.phase, day: st.progression.day });
    if (st.progression.phase === 'COUNT' && st.counting.active) emitCountingStart();
    if (st.progression.phase === 'DREAM') onPhaseEnter('DREAM');
    else afterBeat('phaseEnter', 0);
  }

  function dispatch(action: PlayerAction) {
    if (action.type === 'start') {
      if (started) return reject('start', 'already started');
      started = true;
      if (opts.save) return resume();
      emit({ type: 'setSkin', skin: content.phases.initialSkin ?? 'game' });
      emit({ type: 'setPhase', phase: s().progression.phase, day: s().progression.day });
      onPhaseEnter(s().progression.phase);
      return;
    }
    if (!started) return reject(action.type, 'engine not started');

    if (playing || ink.activeKnot) {
      if (!DIALOGUE_ACTIONS.includes(action.type)) return reject(action.type, 'a conversation is running');
      // After the last line before a choice, "continue" reveals the choices (again, if needed).
      if (action.type === 'continueDialogue') return stepDialogue();
      if (action.type === 'chooseDialogueOption') return choose(action.index, false);
      if (action.type === 'choiceTimedOut') {
        if (pendingDefault === undefined) return reject(action.type, 'this choice has no timeout');
        return choose(pendingDefault, true);
      }
      if (action.type === 'leaveConversation') {
        if (!playing?.def.leavable) return reject(action.type, 'this conversation can\'t be left');
        pendingDefault = undefined;
        ink.stop();
        return finishConversation(true);
      }
      return;
    }
    if (DIALOGUE_ACTIONS.includes(action.type)) return reject(action.type, 'no conversation is running');

    const phase = s().progression.phase;
    const sideTrip = action.type === 'goTo' && content.locations.some((l) => l.id === action.location && l.anytime);
    if (!sideTrip && !PHASE_ACTIONS[phase].includes(action.type)) return reject(action.type, `not possible during ${phase}`);

    switch (action.type) {
      case 'countSheep':
        return countSheep();
      case 'goToSleep': {
        const r = tryTransition('goToSleep');
        if (!r.ok) reject('goToSleep', r.reason ?? 'not yet');
        return;
      }
      case 'dreamComplete': {
        const r = tryTransition('dreamComplete');
        if (!r.ok) reject('dreamComplete', r.reason ?? 'not yet');
        return;
      }
      case 'goTo':
        return afterBeat('arrive', 0, action.location);
      case 'talkTo': {
        const c = content.characters.find((x) => x.id === action.character);
        const conv = c?.conversations
          .filter((cv) => evaluateAll(cv.conditions, s()).passed)
          .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0))[0];
        if (!conv) return reject('talkTo', `${action.character} has nothing to say right now`);
        return startConversation(conv.knot);
      }
    }
  }

  // ---------------------------------------------------------------- debug

  const debug: DebugApi = {
    events: () =>
      content.events.map((e) => ({
        ...checkEvent(e, s()),
        description: e.description,
        type: e.type,
        triggers: e.triggers,
        timesFired: s().history.events.filter((h) => h.event === e.id).length,
      })),
    triggerEvent: (id) => {
      const def = content.events.find((e) => e.id === id);
      if (!def || playing) return;
      playEvent(def, { event: id, selected: true, trigger: 'manual', why: 'manual', conditions: checkEvent(def, s()).conditions, competing: [] });
    },
    setFlag: (key, value) => apply([{ type: 'setFlag', key, value }], 'debug', 'panel'),
    setCounter: (key, value) => apply([{ type: 'incrementCounter', key, by: value - (s().progression.counters[key] ?? 0) }], 'debug', 'panel'),
    setPhase: (phase) => {
      store.update((d) => (d.progression.phase = phase));
      emit({ type: 'setPhase', phase, day: s().progression.day });
      onPhaseEnter(phase);
    },
    hold: (values) => {
      // the script may have changed them meanwhile: they are written when it begins, and once more when it ends
      for (const [path, value] of Object.entries(values ?? held ?? {})) {
        const [root, id, field] = path.split('.');
        if (root === 'flags' && id) debug.setFlag(id, value);
        if (root === 'counters' && id) debug.setCounter(id, Number(value));
        if (root === 'characters' && field === 'relationship') apply([{ type: 'changeRelationship', character: id, by: Number(value) - (s().characters[id]?.relationship ?? 0) }], 'debug', 'panel');
      }
      held = values;
      ink.hold(values);
    },
    lastSelections: () => [...selections],
    warnings: () => [...warnings],
    commandLog: () => [...commandLog],
    save: () => {
      store.update((d) => (d.ink = ink.snapshot()));
      return makeSaveFile(s(), contentHash);
    },
  };

  return {
    dispatch,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    onState(fn) {
      return store.subscribe((st) => fn(st));
    },
    get state() {
      return s();
    },
    content,
    contentHash,
    debug,
  };
}

export { DAY_PHASES };
