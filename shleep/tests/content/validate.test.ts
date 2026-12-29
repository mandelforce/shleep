import { describe, expect, it } from 'vitest';
import { bundled } from '../../src/engine/content/bundled';
import { assembleContent, formatReport, validateContent } from '../../src/engine';
import { MOODS, POSES } from '../../src/engine/validation/validateContent';

describe('content validation', () => {
  it('accepts the shipped content without errors', () => {
    const r = validateContent(bundled.content, bundled.sources);
    if (!r.ok) console.log(formatReport(r));
    expect(r.errors).toEqual([]);
  });

  it('knows the same moods and poses as the sheep in the meadow', async () => {
    const speech = new URL('../../../meadow3d/level/speech.js', import.meta.url).href; // plain JavaScript, not part of this project's types
    const there = await import(/* @vite-ignore */ speech);
    expect([...MOODS].sort()).toEqual(Object.keys(there.MOODS).sort());
    expect([...POSES].sort()).toEqual(['auto', ...Object.keys(there.POSES)].sort());
    for (const m of Object.values(there.MOODS) as { pose?: string }[]) if (m.pose) expect(POSES).toContain(m.pose);
  });

  it('reports each kind of broken content with a clear message', () => {
    const { content, sources } = assembleContent(
      {
        '/content/world/phases.json': {
          initial: 'COUNT', initialDay: 0, freeMovement: [],
          transitions: [{ from: 'EXPLORE', to: 'DREAM', on: 'goToSleep', conditions: [] }],
        },
        '/content/world/flags.json': [{ key: 'strike', description: 'x' }],
        '/content/world/counters.json': [],
        '/content/world/counting.json': [{ id: 'n', dayMin: 0, target: 3, line: ['flock'] }],
        '/content/world/locations.json': [{ id: 'village_well', name: 'Well', asset: 'a', unlockedByDefault: true, adjacent: [] }],
        '/content/characters/a.json': { id: 'sage', name: 'Sage', asset: 'a', personality: '', traits: [], initialGoals: [], initialConcerns: [], inkFile: 'missing', conversations: [], dreamAssociations: [], defaultLocation: null },
        '/content/events/x.json': [
          { id: 'dup', type: 'ambient', description: 'a', triggers: ['countBeat'], conditions: [{ type: 'flagg', key: 'x' }], priority: 1, content: { kind: 'ink', knot: 'talk#nowhere' }, effects: [{ type: 'setFlagg' }] },
          { id: 'dup', type: 'ambient', description: 'b', triggers: ['countBeat'], location: 'village_wel', conditions: [{ type: 'flag', key: 'strik', operator: 'equals', value: true }], priority: 1, content: { kind: 'none' }, effects: [] },
        ],
      },
      { '/content/dialogue/talk.ink': '=== hello ===\n// # mood: anything\nSage: hi # mood: woried # pose: crosed # hold: 2\n~ set_flag("nope", true)\n~ bogus()\n-> END\n' },
    );
    const r = validateContent(content, sources);
    const text = r.errors.map((e) => `${e.where}: ${e.message}`).join('\n');
    expect(text).toMatch(/event dup: defined 2 times/);
    expect(text).toMatch(/unsupported condition type "flagg"/);
    expect(text).toMatch(/unsupported effect type "setFlagg"/);
    expect(text).toMatch(/location "village_wel" does not exist \(did you mean "village_well"\?\)/);
    expect(text).toMatch(/flag "strik" does not exist \(did you mean "strike"\?\)/);
    expect(text).toMatch(/dialogue file "missing.ink" is missing/);
    expect(text).toMatch(/dialogue\/talk.ink: .*bogus/);
    expect(text.match(/mood "/g)).toHaveLength(1);
    expect(text).toMatch(/talk.ink:3: mood "woried" does not exist \(did you mean "worried"\?\)/);
    expect(text).toMatch(/pose "crosed" does not exist \(did you mean "crossed"\?\)/);
    expect(text).toMatch(/EXPLORE -> DREAM skips sleep/);
  });
});
