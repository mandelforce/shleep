import { describe, expect, it } from 'vitest';
import { harness } from '../helpers';
import { createEngine, MemorySaveStore } from '../../src/engine';
import { content } from '../helpers';

function toThePlea() {
  const h = harness();
  h.engine.dispatch({ type: 'start' });
  h.count(6); // sixth jump: the tentacle takes number seven
  expect(h.cmds.some((c) => c.type === 'playEffect' && c.effect === 'tentacle_grab')).toBe(true);
  expect(h.engine.state.octopus.intrusionLevel).toBe(1);
  h.count(1); // the Philosopher is next and refuses: the plea starts
  expect(h.inConversation()).toBe(true);
  return h;
}

function finishNight(h: ReturnType<typeof harness>) {
  for (let i = 0; i < 30 && h.engine.state.progression.phase === 'COUNT'; i++) {
    h.count(1);
    if (h.inConversation()) h.talk('listening');
  }
}

function wakeUp(h: ReturnType<typeof harness>) {
  expect(h.engine.state.progression.phase).toBe('DREAM');
  const dream = h.cmds.find((c) => c.type === 'enterDream') as { correlationId: string };
  h.engine.dispatch({ type: 'dreamComplete', correlationId: dream.correlationId });
  h.talk();
}

describe('the opening night', () => {
  it('starts disguised as a sleep app, in COUNT', () => {
    const h = harness();
    h.engine.dispatch({ type: 'start' });
    expect(h.cmds[0]).toEqual({ type: 'setSkin', skin: 'sleep_app' });
    expect(h.engine.state.progression.phase).toBe('COUNT');
    expect(h.cmds.some((c) => c.type === 'toast')).toBe(true);
  });

  it('listen at once: the count goes on, and the morning remembers it', () => {
    const h = toThePlea();
    h.talk('Listen');
    expect(h.engine.state.progression.flags.player_listening).toBe(true);
    expect(h.engine.state.characters.philosopher.relationship).toBe(2);
    finishNight(h);
    expect(h.engine.state.counting.counted).toBeGreaterThanOrEqual(12);
    wakeUp(h);
    expect(h.engine.state.progression.day).toBe(1);
    expect(h.lines()).toContain('You listened straight away last night. I keep thinking about that.');
    expect(h.engine.state.progression.phase).toBe('EXPLORE');
    expect(h.cmds.some((c) => c.type === 'setSkin' && c.skin === 'game')).toBe(true);
  });

  it('ignore by silence, keep ignoring: the flock strikes until the player listens', () => {
    const h = toThePlea();
    h.talk(() => 'timeout'); // say nothing for 20 s
    expect(h.engine.state.player.choices.at(-1)?.silent).toBe(true);
    expect(h.engine.state.progression.counters.ignored).toBe(1);
    h.count(1); h.talk('Keep tapping'); // plea again
    h.count(1); h.talk('Keep tapping'); // dreamer joins
    expect(h.engine.state.counting.refusing).toContain('dreamer');
    h.count(1); h.talk('Keep tapping'); // strike
    expect(h.engine.state.progression.flags.strike).toBe(true);
    const before = h.engine.state.counting.counted;
    h.count(3);
    expect(h.engine.state.counting.counted).toBe(before); // nothing moves during a strike
    expect(h.engine.debug.lastSelections().at(-1)?.picked).toMatch(/^strike_/);
    // the way out is always offered
    expect(h.talk('listening').join()).toMatch(/I'm listening/);
    expect(h.engine.state.progression.flags.strike).toBe(false);
    finishNight(h);
    wakeUp(h);
    expect(h.lines()).toContain('You pretended not to hear me for a while. I noticed.');
  });

  it('scolding is remembered the next morning', () => {
    const h = toThePlea();
    h.talk('Go back in line');
    expect(h.engine.state.characters.philosopher.relationship).toBe(-1);
    h.count(1); h.talk('Sheep don');
    h.count(1); h.talk('listening');
    finishNight(h);
    wakeUp(h);
    expect(h.lines()).toContain('You told me to get back in line. More than once. I haven\'t forgotten.');
  });

  it('enforces the cycle: no skipping COUNT or DREAM, no counting mid-conversation', () => {
    const h = toThePlea();
    h.engine.dispatch({ type: 'countSheep' });
    h.engine.dispatch({ type: 'dreamComplete', correlationId: 'x' });
    expect(h.rejected()).toEqual(['a conversation is running', 'a conversation is running']);
    h.talk('Listen');
    h.engine.dispatch({ type: 'goToSleep' });
    h.engine.dispatch({ type: 'dreamComplete', correlationId: 'x' });
    expect(h.rejected().slice(2)).toEqual(['not possible during COUNT', 'not possible during COUNT']);
  });

  it('a full cycle leads into the next night with an ordinary line-up', () => {
    const h = toThePlea();
    h.talk('Listen');
    finishNight(h);
    wakeUp(h);
    h.engine.dispatch({ type: 'talkTo', character: 'engineer' });
    expect(h.talk('Why build').length).toBe(1);
    expect(h.lines()).toContain('One day, you\'ll see it shining.');
    h.engine.dispatch({ type: 'goToSleep' });
    expect(h.engine.state.progression.phase).toBe('COUNT');
    expect(h.engine.state.counting.nightId).toBe('ordinary_night');
    h.count(10);
    expect(h.engine.state.progression.phase).toBe('DREAM');
  });

  it('saves and restores a strike, including ink state', () => {
    const saves = new MemorySaveStore();
    const h = harness({ saveStore: saves });
    h.engine.dispatch({ type: 'start' });
    h.count(7); h.talk('Ignore');
    h.count(1); h.talk('Keep tapping');
    h.count(1); h.talk('Keep tapping');
    h.count(1); h.talk('Keep tapping');
    expect(h.engine.state.progression.flags.strike).toBe(true);
    const file = saves.load('auto')!;
    expect(file.state.progression.flags.strike).toBe(true);

    const again = createEngine(content, { save: file });
    const cmds: string[] = [];
    again.subscribe((c) => cmds.push(c.type));
    again.dispatch({ type: 'start' });
    expect(cmds).toContain('startCountingSequence');
    again.dispatch({ type: 'countSheep' });
    expect(cmds).toContain('sheepRefused');
    expect(again.state.counting.counted).toBe(h.engine.state.counting.counted);
  });

  it('records every choice and keeps the effect log traceable', () => {
    const h = toThePlea();
    h.talk('Listen');
    const s = h.engine.state;
    expect(s.player.choices.map((c) => c.option)).toEqual(['Listen']);
    const causes = new Set(s.history.effectLog.map((e) => `${e.cause.kind}:${e.cause.ref}`));
    expect(causes).toContain('event:tentacle_grab');
    expect(causes).toContain('ink:prologue#listen');
    expect(h.engine.debug.warnings()).toEqual([]);
  });
});
