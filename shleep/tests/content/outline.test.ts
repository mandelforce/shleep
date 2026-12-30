import { describe, expect, it } from 'vitest';
import { compileInk } from '../../src/engine/dialogue/inkCompiler';
import { parseInk, tagLines, writeLine } from '../../src/engine/dialogue/outline';
import { findRoute } from '../../src/engine/dialogue/route';
import { rewrite } from '../../src/level/dev';
import { content, harness } from '../helpers';

const tight = (s: string) => s.replace(/#\s*/g, '#').replace(/\s+/g, ' ').trim();
const tagged = compileInk(Object.fromEntries(Object.entries(content.ink).map(([f, s]) => [f, tagLines(s)])));

describe('the script as the dev menu sees it', () => {
  it('takes every line apart and puts it back together', () => {
    for (const src of Object.values(content.ink))
      for (const l of parseInk(src)) if (['choice', 'line', 'stage', 'flow'].includes(l.kind)) expect(tight(writeLine(l))).toBe(tight(l.raw));
  });

  it('knows who speaks and what hangs under what', () => {
    const at = (s: string) => parseInk(content.ink.fence).find((l) => l.raw.trim() === s)!;
    expect(at('News: Well… you never did.')).toMatchObject({ kind: 'line', who: 'News', depth: 1 });
    const names = new Set([...content.characters.map((c) => c.name), 'App', 'Datenkrake']);
    for (const file of ['fence', 'deepwood']) for (const l of parseInk(content.ink[file])) if (l.who) expect(names).toContain(l.who);
    expect(at('++ [I didn’t know I could talk here.]')).toMatchObject({ kind: 'choice', depth: 1 });
    expect(at('- News: That’s what Benjamin said. # whisper # mood: sad # pose: auto')).toMatchObject({ depth: 0, gather: true, tags: ['whisper', 'mood: sad', 'pose: auto'] });
    expect(at('+ [(Wooly)] -> wooly')).toMatchObject({ kind: 'choice', to: 'wooly' });
  });

  it('plays the same with and without the line numbers', () => {
    const run = (compiledInk?: typeof tagged) => {
      const h = harness({ compiledInk });
      h.engine.dispatch({ type: 'start' });
      h.engine.dispatch({ type: 'goTo', location: 'fence_5' });
      h.talk(() => 0);
      expect(h.engine.debug.warnings()).toEqual([]);
      return h.lines();
    };
    expect(run(tagged)).toEqual(run());
  });

  it.each(['fence', 'deepwood'])('finds a way to every line of %s', (file) => {
    const starts = content.events.flatMap((e) => (e.content.kind === 'ink' && e.content.knot.startsWith(`${file}#`) ? [e.content.knot.split('#')[1]] : []));
    const lines = parseInk(content.ink[file]);
    let knot = '';
    const home = lines.map((l) => (l.kind === 'knot' ? (knot = l.text) : knot));
    const closed = (n: number, from: string) => (home[n - 1] !== from && starts.includes(home[n - 1])) || /begin_anew/.test(lines[n - 1].raw);
    const lost = lines.filter((l) => ['choice', 'line', 'stage'].includes(l.kind) && !findRoute(tagged[file].json!, starts, l.n, closed)).map((l) => l.raw);
    expect(lost).toEqual([]);
  });

  it('says what is wrong with an edited script', () => {
    const base = { content, compiledInk: tagged };
    const edit = (a: string, b: string) => rewrite(base, { fence: content.ink.fence.replace(a, b) }).problems.join();
    expect(edit('News: Baa.', 'News: Moo.')).toBe('');
    expect(edit('-> hello', '-> helo')).toContain('helo');
    expect(edit('# mood: sad', '# mood: sadd')).toContain('did you mean "sad"');
  });
});
