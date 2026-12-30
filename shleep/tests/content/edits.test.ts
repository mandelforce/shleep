import { beforeEach, describe, expect, it } from 'vitest';
import { content } from '../helpers';

// lines changed in the dev menu of the meadow stay in the browser until they are published
const kept: Record<string, string> = {};
Object.assign(globalThis, {
  localStorage: { getItem: (k: string) => kept[k] ?? null, setItem: (k: string, v: string) => void (kept[k] = v), removeItem: (k: string) => void delete kept[k] },
});
// @ts-expect-error plain JavaScript of the level
const E = await import('../../../meadow3d/level/dev/edits.js');

const base = content.ink.fence;
const mine = base.replace('News: Baa.', 'News: Moo.').replace('Dolly: That’s me!\n', 'Dolly: That’s me!\nDolly: Look at the legs.\n').replace('Merchant: Then we’re early! # mood: excited\n', '');

describe('lines changed in the game', () => {
  beforeEach(() => {
    E.undo();
    E.put('fence', base, mine);
  });

  it('become a patch', () => {
    expect(E.list()).toHaveLength(3);
    const p: string = E.patch();
    expect(p).toContain('--- a/shleep/content/dialogue/fence.ink');
    expect(p).toContain('\n-News: Baa.\n+News: Moo.\n');
    expect(p).toContain('\n+Dolly: Look at the legs.\n');
  });

  it('can be taken back one by one', () => {
    while (E.list().length) E.undo(E.list().at(-1));
    expect(E.text('fence', base)).toBe(base);
    expect(kept['shleep-dev']).toBeUndefined();
  });

  it('are gone once the game has them', () => {
    E.catchUp({ fence: mine });
    expect(E.list()).toEqual([]);
    expect(E.lost()).toEqual([]);
  });

  it('move along with a newer script', () => {
    E.catchUp({ fence: `// new\n${base}` });
    expect(E.text('fence')).toBe(`// new\n${mine}`);
  });

  it('are not forgotten when their line is gone', () => {
    E.catchUp({ fence: base.replace('News: Baa.', 'News: Meow.') });
    expect(E.lost()).toMatchObject([{ now: ['News: Moo.'] }]);
    expect(E.list()).toHaveLength(2);
  });

  it('are found again in a script with more or fewer lines', () => {
    const at = (s: string, l: string) => s.split('\n').indexOf(l) + 1;
    const last = 'News: Good night, @n… # whisper # hold: 2.4';
    expect(E.follow(base, mine, at(base, last))).toBe(at(mine, last));
  });
});

describe('notes on lines', () => {
  const n = (s: string, l: string) => s.split('\n').indexOf(l) + 1;
  beforeEach(() => {
    E.undo();
    for (const q of [...E.notes()]) E.remark(q.file, q.n, q.raw, '');
    E.remark('fence', n(base, 'News: Baa.'), 'News: Baa.', 'funnier');
  });

  it('go with their line', () => {
    E.put('fence', base, `// one\n// two\n${mine}`);
    expect(E.notes()).toMatchObject([{ n: n(base, 'News: Baa.') + 2, raw: 'News: Moo.', text: 'funnier' }]);
    E.undo();
    expect(E.notes()).toMatchObject([{ n: n(base, 'News: Baa.'), raw: 'News: Baa.' }]);
  });

  it('are gone with their line', () => {
    E.put('fence', base, base.replace('News: Baa.\n', ''));
    expect(E.notes()).toEqual([]);
  });

  it('are done once the game has another line there', () => {
    E.catchUp({ fence: `// one\n${base}` });
    expect(E.notes()).toMatchObject([{ n: n(base, 'News: Baa.') + 1 }]);
    E.catchUp({ fence: base.replace('News: Baa.', 'News: Meow.') });
    expect(E.notes()).toEqual([]);
  });

  it('stand beside a new flag in the patch', () => {
    const flags = E.bases(content)['world/flags'];
    E.put('world/flags', flags, E.declare(flags, { key: 'promised', description: 'The player said “yes”' }));
    expect(E.list()).toMatchObject([{ old: [], now: ['  { "key": "promised", "description": "The player said “yes”" },'] }]);
    expect(E.patch()).toContain('+++ b/shleep/content/world/flags.json');
  });
});
