import { describe, expect, it } from 'vitest';
import { harness } from '../helpers';
import { createEngine, MemorySaveStore } from '../../src/engine';
import { content } from '../helpers';

type H = ReturnType<typeof harness>;
const walkIn = (h: H = harness()) => {
  h.engine.dispatch({ type: 'start' });
  h.engine.dispatch({ type: 'goTo', location: 'deep_wood' });
  expect(h.inConversation()).toBe(true);
  return h;
};
/** Plays to the end; at the last question it goes home. `order` = what to ask Helpy, then the pipe. */
const visit = (h: H, order: string[], other = 0) => {
  const ask = [...order, 'pipe'];
  return h.talk((c) => {
    if (c.includes('Walk again')) return c.indexOf('Back to the bluebells');
    if (c.some((x) => /Kraken in|like to sleep|a human|that pipe/.test(x))) {
      const want = ask.shift()!;
      return c.findIndex((x) => x.includes(want));
    }
    return Math.min(other, c.length - 1);
  });
};
const effects = (h: H) => h.cmds.filter((c) => c.type === 'playEffect').map((c) => (c as { effect: string }).effect);

describe('the walk into the deep wood', () => {
  it('starts even while counting, and leaves the count alone', () => {
    const h = walkIn();
    visit(h, ['human']);
    expect(h.inConversation()).toBe(false);
    expect(h.engine.state.progression.phase).toBe('COUNT');
    expect(h.engine.state.counting.counted).toBe(0);
    h.count(2);
    expect(h.engine.state.counting.counted).toBe(2);
    expect(h.engine.debug.warnings()).toEqual([]);
  });

  it('puts out six lights before the Kraken comes', () => {
    const h = walkIn();
    visit(h, ['human']);
    const fx = effects(h);
    expect(fx.slice(0, 11)).toEqual(['wood', 'light', 'light', 'light', 'light', 'light', 'light', 'trunks', 'lake', 'hold_music', 'house']);
    expect(fx.filter((f) => f === 'count')).toHaveLength(7);
    // the App's sentences lie on the player's own desk, before the eye closes
    expect(fx.slice(-7)).toEqual(['window', 'draft', 'draft', 'draft', 'draft', 'window_back', 'eye_closes']);
    expect(h.engine.state.progression.flags.wrote_the_app).toBe(true);
  });

  const K = 'Kraken in', S = 'like to sleep', M = 'a human';
  for (const order of [[K, S, M], [K, M, S], [S, K, M], [S, M, K], [M, K, S], [M, S, K]])
    for (const other of [0, 1])
      it(`every question gets its own letter once: ${order.join(', ')} (${other ? 'second' : 'first'} answers)`, () => {
        const h = walkIn();
        const seen = visit(h, order, other);
        const letters: Record<string, string> = { [K]: 'letter_kraken', [S]: 'letter_sleep', [M]: 'letter_human' };
        expect(effects(h).filter((f) => f.startsWith('letter_'))).toEqual(order.map((o) => letters[o]));
        const menus = seen.filter((l) => /Kraken in|like to sleep|a human|that pipe/.test(l));
        expect(menus[0]).not.toContain('pipe');
        expect(menus[1].split(' | ')).toHaveLength(3);
        expect(menus.at(-1)).toBe('? Where does that pipe go?');
        expect(h.lines()).toContain('I knew it! Everything is solved now. I will miss you automatically.');
        expect(h.engine.state.progression.counters.asked_helpy).toBe(3);
        expect(h.engine.state.progression.flags.seen_hq).toBe(true);
        expect(h.engine.state.characters.helpy.memories).toHaveLength(3);
      });

  it('all questions are back on the next walk, at once or on another day', () => {
    const saves = new MemorySaveStore();
    const h = harness({ saveStore: saves });
    walkIn(h);
    let again = true;
    const first: string[][] = [];
    h.talk((c) => {
      if (c.includes('Walk again')) return again ? ((again = false), 1) : 0;
      if (c.some((x) => /Kraken in|like to sleep|a human/.test(x)) && !c.some((x) => /pipe/.test(x))) first.push(c);
      return c.length - 1;
    });
    expect(first.map((c) => c.length)).toEqual([3, 3]);
    const h2 = harness({ save: saves.load('auto') });
    h2.engine.dispatch({ type: 'start' });
    h2.engine.dispatch({ type: 'goTo', location: 'deep_wood' });
    const seen = visit(h2, ['Kraken in']);
    expect(seen[0].split(' | ')).toHaveLength(3);
    expect(h2.engine.state.progression.counters.asked_helpy).toBe(3);
  });

  it('can be left in the middle, and starts from the beginning next time', () => {
    const h = walkIn();
    for (let i = 0; i < 12; i++) h.engine.dispatch({ type: 'continueDialogue' });
    h.engine.dispatch({ type: 'leaveConversation' });
    expect(h.inConversation()).toBe(false);
    const n = h.lines().length;
    h.engine.dispatch({ type: 'goTo', location: 'deep_wood' });
    expect(h.lines()[n]).toBe('Go deeper');
    expect(h.engine.debug.warnings()).toEqual([]);
  });

  it('other conversations can not be left, and other places do not lead here', () => {
    const h = harness();
    h.engine.dispatch({ type: 'start' });
    h.count(7);
    h.engine.dispatch({ type: 'leaveConversation' });
    expect(h.rejected().at(-1)).toMatch(/can't be left/);
    const e = createEngine(content, { seed: 1 });
    const seen: string[] = [];
    e.subscribe((c) => c.type === 'startConversation' && seen.push(c.knot));
    e.dispatch({ type: 'start' });
    e.debug.setPhase('EXPLORE');
    e.dispatch({ type: 'goTo', location: 'village' });
    expect(seen).toEqual([]);
  });
});
