import { describe, expect, it } from 'vitest';
import { harness } from '../helpers';

type H = ReturnType<typeof harness>;
const play = (where: string, pick: (c: string[]) => number = () => 0) => {
  const h = harness();
  h.engine.dispatch({ type: 'start' });
  h.engine.dispatch({ type: 'goTo', location: where });
  expect(h.inConversation()).toBe(true);
  h.talk(pick);
  return h;
};
const effects = (h: H) => h.cmds.filter((c) => c.type === 'playEffect').map((c) => (c as { effect: string }).effect);

describe('the evenings at the fence', () => {
  it('leads a new player through all three evenings', () => {
    const h = play('fence_first');
    expect(effects(h)).toEqual([
      'evening 1 10', 'count 10', 'dream', 'sleep',
      'evening 2 10', 'count 5', 'gate_open', 'colleague', 'all_look', 'back_to_work', 'count 5', 'dream mist', 'sleep',
      'evening 3 14', 'gloom', 'count 14', 'arm', 'pull', 'nightcap_falls', 'five_come',
      'look_at_cap', 'look_left', 'look_at_player', 'huddle', 'step_forward', 'come_close', 'knock', 'knock',
      'tell_all', 'look_at_cap', 'look_at_player', 'wait', 'lie_down', 'nod_off', 'dream ball', 'sleep',
    ]);
    expect(h.lines()).toContain('Benjamin is missing!');
    expect(h.lines()).toContain('I mean… hello?');
    expect(h.inConversation()).toBe(false);
    expect(h.engine.debug.warnings()).toEqual([]);
  });

  it('counts exactly as many sheep as an evening needs', () => {
    let need = 0, had = 0;
    for (const f of effects(play('fence_first'))) {
      const [name, a, b] = f.split(' ');
      if (name === 'evening') [need, had] = [Number(b), 0];
      if (name === 'count') had += Number(a);
      if ((name === 'sleep' && need !== 14) || name === 'arm') expect(had).toBe(need);
    }
  });

  it('ends the third evening the same way, whatever the player says', () => {
    const offered = new Set<string>(), said = new Set<string>();
    for (const way of [0x00, 0xff, 0x55, 0xaa, 0x0f, 0xf0, 0x33, 0xcc]) {
      let n = 0;
      const h = play('fence_3', (c) => {
        if (c.includes('Not @name?')) return 0;
        const i = c.length > 1 ? (way >> n++) & 1 : 0;
        c.forEach((q) => offered.add(q));
        said.add(c[i]);
        return i;
      });
      expect(h.lines()).toContain('That’s what Benjamin said.');
      expect(effects(h).slice(-3)).toEqual(['nod_off', 'dream ball', 'sleep']);
      expect(h.engine.debug.warnings()).toEqual([]);
    }
    expect(said).toEqual(offered); // every answer was given at least once
    expect(said.size).toBeGreaterThan(14);
  });

  it('begins again for somebody else', () => {
    let once = true;
    const h = play('fence_3', (c) => (once && c.length > 1 ? ((once = false), 1) : 0));
    expect(h.lines()).toContain('Who can’t sleep tonight?');
    expect(effects(h)[0]).toBe('evening 1 10');
  });

  it('leaves the count of the village alone', () => {
    expect(play('fence_1').engine.state.counting.counted).toBe(0);
  });
});
