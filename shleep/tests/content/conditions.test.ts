import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { compileInk } from '../../src/engine/dialogue/inkCompiler';
import { parseInk, tagLines, writeLine } from '../../src/engine/dialogue/outline';
import { findRoute } from '../../src/engine/dialogue/route';
import { negate, readTerms, readThen, satisfy, writeTerms, writeThen } from '../../src/engine/dialogue/terms';
import { rewrite } from '../../src/level/dev';
import { content, harness } from '../helpers';
// @ts-expect-error plain JavaScript of the level
import { bases } from '../../../meadow3d/level/dev/edits.js';

const one = (s: string) => parseInk(s)[0];
const base = { content, compiledInk: compileInk(content.ink) };
const flags = JSON.stringify([...content.flags, { key: 'promised', description: 'x' }]);
// evening four with an answer that is remembered, and evening five with lines that ask for it
const ink = content.ink.fence
  .replace('+ [I’ll ask them.]\n', '+ [I’ll ask them.]\n    ~ set_flag("promised", true)\n')
  .replace('=== evening_5 ===\n', '=== evening_5 ===\n{get("flags.promised"): News: You promised. # mood: happy}\n{not get("flags.promised"): News: You never promised.}\n');
const mine = rewrite(base, { fence: ink, 'world/flags': flags });
const lineOf = (s: string) => ink.split('\n').findIndex((l) => l.includes(s)) + 1;

describe('conditions', () => {
  it('belong to one line or answer', () => {
    expect(one('{get("flags.promised"): News: Hi {~a|b}. # mood: happy}')).toMatchObject({ kind: 'line', cond: 'get("flags.promised")', who: 'News', text: 'Hi {~a|b}.', tags: ['mood: happy'], post: '}' });
    expect(one('+ {a} {not b} [Yes] -> c')).toMatchObject({ kind: 'choice', cond: '(a) and (not b)', text: 'Yes', to: 'c' });
    expect(one('- {a || b: It rains. # fx: rain}')).toMatchObject({ kind: 'stage', gather: true, cond: 'a || b' });
    for (const s of ['{a: -> again}', '{a: News: Hi|News: No}', '{~one|two}', '{a:', '{&x|y}: z', '{a: b} {c: d}']) expect(one(s).cond).toBe('');
  });

  it('can be added and taken away', () => {
    const l = one('  - News: Hi # shout');
    expect(writeLine({ ...l, cond: 'a' })).toBe('  - {a: News: Hi # shout}');
    expect(writeLine({ ...one('{a: News: Hi # shout}'), cond: '' })).toBe('News: Hi # shout');
    expect(writeLine({ ...one('+ (x) [Yes] -> c'), cond: 'a' })).toBe('+ (x) {a} [Yes] -> c');
    expect(tagLines('{a: News: Hi}')).toBe('{a: News: Hi # ln: 1}');
  });

  it('are read in parts', () => {
    for (const s of ['get("flags.a") and not b', 'get("counters.n") >= 3 or c', 'x == 2', 'characters']) expect(writeTerms(readTerms(s)!)).toBe(s);
    expect(readTerms('a and b or c')).toBeNull();
    expect(readTerms('not (a and b)')).toBeNull();
    expect(negate('get("counters.n") >= 3')).toBe('get("counters.n") < 3');
    expect(negate('a and b')).toBe('not (a and b)');
    expect(satisfy('get("flags.a") and not b and get("counters.n") >= 3')).toEqual({ 'flags.a': true, b: false, 'counters.n': 3 });
    for (const s of ['~ set_flag("a", true)', '~ inc("n", 1)', '~ change_relationship("wooly", -1)', '~ x = false']) expect(writeThen(readThen(s)!)).toBe(s);
    expect(readThen('~ temp a = 1')).toBeNull();
  });

  it('are checked', () => {
    expect(mine.problems).toEqual([]);
    expect(rewrite(base, { fence: ink }).problems.join()).toContain('flag "promised" does not exist');
    expect(rewrite(base, { 'world/flags': '[' }).problems.join()).toContain('world/flags.json');
  });

  it('remember an answer until another evening', () => {
    const play = (values?: Record<string, boolean>) => {
      const h = harness({ compiledInk: mine.compiledInk });
      h.engine.dispatch({ type: 'start' });
      if (values) h.engine.debug.hold(values);
      h.engine.dispatch({ type: 'goTo', location: 'fence_5' });
      return h.lines().join();
    };
    expect(play()).toContain('You never promised.');
    expect(play({ 'flags.promised': true })).toContain('You promised.');
  });

  it('are part of the way to a line', () => {
    const json = mine.compiledInk.fence.json!;
    const way = (s: string, held = {}) => findRoute(json, ['evening_5'], lineOf(s), (n) => ink.split('\n')[n - 1].includes('begin_anew'), { held });
    expect(way('You promised.')).toBeNull();
    expect(way('You promised.', { 'flags.promised': true })).toMatchObject({ picks: [] });
    expect(way('You never promised.')).toMatchObject({ picks: [] });
    // set and read on the same way
    const both = rewrite(base, { 'world/flags': flags, fence: ink.replace('=== wooly ===\n', '=== wooly ===\n{get("flags.promised"): Wooly: So you help.}\n') });
    expect(both.problems).toEqual([]);
    const n = parseInk(both.content.ink.fence).find((l) => l.text === 'So you help.')!.n;
    expect(findRoute(both.compiledInk.fence.json!, ['evening_4'], n)!.picks).toHaveLength(4);
  });

  it('hold what the script itself would change', () => {
    // the evening begins with ~ wooly_met = false
    const h = harness({ compiledInk: mine.compiledInk });
    h.engine.dispatch({ type: 'start' });
    const met = () => JSON.parse(h.engine.debug.save().state.ink.fence).variablesState.wooly_met;
    h.engine.debug.hold({ wooly_met: true });
    h.engine.dispatch({ type: 'goTo', location: 'fence_4' });
    expect(met()).toBe(true);
    h.engine.debug.hold(null);
    expect(met()).toBe(true);
  });

  it('keep the files of the world as they are written', () => {
    for (const k of ['flags', 'counters']) expect(bases(content)[`world/${k}`]).toBe(readFileSync(`content/world/${k}.json`, 'utf8'));
  });
});
