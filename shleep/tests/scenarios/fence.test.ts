import { describe, expect, it } from 'vitest';
import { harness } from '../helpers';

type H = ReturnType<typeof harness>;
// whoever has not been asked yet is tapped next
const taps = () => {
  let n = 0;
  return (c: string[]) => (c.includes('(Wooly)') ? n++ : -1);
};
const play = (where: string, pick: (c: string[]) => number = () => 0) => {
  const h = harness();
  h.engine.dispatch({ type: 'start' });
  h.engine.dispatch({ type: 'goTo', location: where });
  expect(h.inConversation()).toBe(true);
  const tap = taps();
  h.talk((c) => { const i = pick(c); return pick.length === 0 && c.includes('(Wooly)') ? tap(c) : i; });
  return h;
};
const effects = (h: H) => h.cmds.filter((c) => c.type === 'playEffect').map((c) => (c as { effect: string }).effect);

describe('the evenings at the fence', () => {
  it('leads a new player through all six evenings', () => {
    const h = play('fence_first');
    expect(effects(h)).toEqual([
      'evening 1 10', 'count 10', 'dream', 'sleep',
      'evening 2 10', 'count 5', 'gate_open', 'colleague', 'all_look', 'back_to_work', 'count 5', 'dream mist', 'sleep',
      'evening 3 14', 'gloom', 'count 14', 'arm', 'pull', 'nightcap_falls', 'five_come',
      'look_at_cap', 'look_left', 'look_at_player', 'huddle', 'step_forward', 'come_close', 'knock', 'knock',
      'tell_all', 'look_at_cap', 'look_at_player', 'wait', 'lie_down', 'nod_off', 'dream ball', 'sleep',
      'evening 4 0', 'explore', 'news_comes', 'news_goes', 'report', 'to_pond', 'find_bell', 'gather_pond', 'wear_bell', 'wait', 'lie_down',
      'koi_peeks', 'dream train', 'sleep',
      'evening 5 10', 'hear_pond', 'koi_dives', 'bell_off', 'go_quiet', 'bubble rod', 'koi_nods', 'bubble line', 'koi_shakes', 'bubble line 1',
      'koi_nods', 'silence', 'bubble light', 'bubble light 1', 'koi_nods', 'bubble dark', 'look_hill', 'wooly_sleeps',
      'to_fence', 'count_laps 5', 'push_wooly', 'count_laps 3', 'last_lap', 'dream bubble', 'sleep',
      'evening 6 10', 'hear_hill', 'look_up', 'look_round', 'cart_comes', 'show_balloons', 'look_round', 'hats', 'give_balloon', 'wind_takes',
      'tower', 'give_balloon', 'show_cap', 'guard_cap', 'last_balloon', 'who_goes', 'float_up', 'from_below', 'balcony', 'lamp_on',
      'over_sea', 'home_again', 'count_laps 9', 'all_lie', 'light_passes', 'last_float', 'sleep',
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
      if (name === 'count' || name === 'count_laps') had += Number(a);
      if (name === 'push_wooly') had += 2;
      if (name === 'last_float') had++;
      if ((name === 'sleep' && need !== 14 && need > 0) || name === 'arm') expect(had).toBe(need);
    }
  });

  it('ends every evening the same way, whatever the player says', () => {
    let looks = 0; // they only look at the player for so long after one of the answers
    const offered = new Set<string>(), said = new Set<string>();
    const asked = new Map<string, number>(); // each time a question comes, it gets the next answer
    for (let k = 0; k < 10; k++) {
      const h = play('fence_3', (c) => {
        if (c.includes('Not @name?')) return 0;
        const q = c.join(), i = (asked.get(q) ?? 0) % c.length;
        asked.set(q, i + 1);
        c.forEach((q) => offered.add(q));
        said.add(c[i]);
        return i;
      });
      expect(h.lines()).toContain('That’s what Benjamin said.');
      const all = effects(h).join();
      expect(all).toContain('nod_off,dream ball,sleep,evening 4 0');
      expect(all).toContain('koi_peeks,dream train,sleep,evening 5 10');
      if (all.includes('show_cap,long_look,guard_cap')) looks++;
      expect(all).toContain('to_fence,count_laps 5,push_wooly,count_laps 3,last_lap,dream bubble,sleep,evening 6 10');
      expect(all.endsWith('float_up,from_below,balcony,lamp_on,over_sea,home_again,count_laps 9,all_lie,light_passes,last_float,sleep')).toBe(true);
      expect(h.engine.debug.warnings()).toEqual([]);
    }
    expect(looks).toBeGreaterThan(0);
    expect(looks).toBeLessThan(10);
    expect(said).toEqual(offered); // every answer was given at least once
    expect(said.size).toBeGreaterThan(30);
  });

  it('lets the player ask the sheep in any order, and again', () => {
    for (const order of [['(Twins)', '(Twins)', '(News)', '(Wooly)', '(Wooly)', '(Colleague)'], ['(Colleague)', '(Wooly)', '(Colleague)', '(Twins)']]) {
      const tap = [...order];
      const h = play('fence_4', (c) => (c.includes('(Wooly)') ? c.indexOf(tap.shift()!) : 0));
      expect(tap).toEqual([]);
      expect(h.lines()).toContain('But lately he was a bit damp.');
      expect(h.lines()).toContain('With a long stick.');
      expect(h.lines()).toContain('He said I’d scare them away.');
      expect(effects(h).at(-1)).toBe('sleep');
      expect(h.engine.debug.warnings()).toEqual([]);
    }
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
