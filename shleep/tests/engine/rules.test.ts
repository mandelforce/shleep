import { describe, expect, it } from 'vitest';
import { content } from '../helpers';
import { createInitialState, evaluate } from '../../src/engine';
import { WorldStore } from '../../src/engine/state/store';
import { selectEvent } from '../../src/engine/director/director';

describe('conditions', () => {
  const s = createInitialState(content, 1);
  it('explain why they pass or fail', () => {
    const r = evaluate({ type: 'number', key: 'counting.counted', operator: 'greaterThanOrEqual', value: 6 }, s);
    expect(r.passed).toBe(false);
    expect(r.reason).toBe('counting.counted = 0, needs ≥ 6');
  });
  it('refuse paths that content may not read', () => {
    const r = evaluate({ type: 'number', key: 'player.responses', operator: 'equals', value: 1 }, s);
    expect(r.passed).toBe(false);
    expect(r.reason).toMatch(/not readable/);
  });
  it('combine with all / any / not', () => {
    const r = evaluate({ type: 'not', condition: { type: 'any', of: [{ type: 'flag', key: 'strike', operator: 'equals', value: true }] } }, s);
    expect(r.passed).toBe(true);
    expect(r.children?.[0].children).toHaveLength(1);
  });
});

describe('effects and the store', () => {
  it('apply atomically and log cause and diff', () => {
    const store = new WorldStore(createInitialState(content, 1));
    store.apply([{ type: 'changeRelationship', character: 'philosopher', by: 2 }, { type: 'setFlag', key: 'strike', value: true }], { kind: 'debug', ref: 'test' });
    const log = store.state.history.effectLog;
    expect(log).toHaveLength(2);
    expect(log[0].diff[0]).toEqual({ path: 'characters.philosopher.relationship', before: 0, after: 2 });
    expect(log[1].cause).toEqual({ kind: 'debug', ref: 'test' });
    expect(() => store.apply([{ type: 'setFlag', key: 'x', value: 1 }, { type: 'changeRelationship', character: 'nobody', by: 1 }], { kind: 'debug', ref: 't' })).toThrow();
    expect(store.state.progression.flags.x).toBeUndefined();
  });
  it('clamp relationships and never lower intrusion', () => {
    const store = new WorldStore(createInitialState(content, 1));
    store.apply([{ type: 'changeRelationship', character: 'engineer', by: 99 }, { type: 'raiseIntrusion', to: 2, reason: 't' }, { type: 'raiseIntrusion', to: 1, reason: 't' }], { kind: 'debug', ref: 't' });
    expect(store.state.characters.engineer.relationship).toBe(10);
    expect(store.state.octopus.intrusionLevel).toBe(2);
  });
});

describe('director', () => {
  it('prefers essential beats over optional ones and explains the pick', () => {
    const store = new WorldStore(createInitialState(content, 1));
    store.apply([{ type: 'setFlag', key: 'sheep_taken', value: true }], { kind: 'debug', ref: 't' });
    const r = selectEvent(store.state, content, { trigger: 'refusal' });
    expect(r.pick?.id).toBe('philosopher_plea');
    expect(r.explanation?.why).toBe('essential');
    const strike = r.candidates.find((c) => c.event === 'strike_signs')!;
    expect(strike.eligible).toBe(false);
    expect(strike.blockedBy.join()).toMatch(/flag strike = false/);
  });
  it('picks optional events by seeded weight, reproducibly', () => {
    const store = new WorldStore(createInitialState(content, 7));
    store.update((d) => {
      d.progression.flags.strike = true;
      d.history.events.push({ event: 'strike_begins', at: { day: 0, phase: 'COUNT', seq: 0 }, explanation: {} as never });
      for (const id of ['philosopher_plea', 'plea_again', 'dreamer_joins']) d.history.events.push({ event: id, at: { day: 0, phase: 'COUNT', seq: 0 }, explanation: {} as never });
      d.progression.flags.player_listening = false;
    });
    const a = selectEvent(store.state, content, { trigger: 'refusal' });
    const b = selectEvent(store.state, content, { trigger: 'refusal' });
    expect(a.explanation?.why).toBe('weightedPick');
    expect(a.pick?.id).toBe(b.pick?.id);
    expect(a.explanation?.rngDraw).toBe(b.explanation?.rngDraw);
  });
});
