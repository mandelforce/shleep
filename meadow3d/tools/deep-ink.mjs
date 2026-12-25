// the encounter through the ink engine: node ink.mjs W H <order of questions, e.g. ksh> <0|1 which answer>; then "walk again", leaving in the middle, a reload
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const [W = 390, H = 735, order = 'ksh', other = 0] = process.argv.slice(2),
  b = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  }),
  p = await b.newPage({ viewport: { width: +W, height: +H } });
p.on('pageerror', (e) => console.log('ERR', String(e.stack).slice(0, 600)));
p.on(
  'console',
  (m) => ['error', 'warning'].includes(m.type()) && !/ReadPixels|KHR_par|404/.test(m.text()) && console.log('CON', m.text().slice(0, 400)),
);
const open = async () => {
  await p.goto('http://localhost:8190/lvl/m/level.html?ui=0&view=wood&still=1');
  await p.waitForFunction('window.ready', null, { timeout: 55000 });
  await p.evaluate(async () => {
    window.D = (await import('./level/deep/deep.js')).test;
    window.tt = 1;
    M.vh = 440;
    M.cy = 36;
    M.setView();
    M.deep.load();
    for (let f = 0; M.deep.state !== 2 && f < 3000; f++) {
      M.feeder.feed(3e7);
      await new Promise((r) => setTimeout(r, 2));
    }
    M.deep.enter();
    M.onRoom('in', 'deep');
    window.log = [];
    new MutationObserver(() => {
      const c = document.getElementById('cap');
      if (c.classList.contains('on') && log.at(-1) !== c.textContent) log.push(c.textContent);
    }).observe(document.getElementById('cap'), { childList: true, attributes: true });
    window.until = async (f, max = 400) => {
      for (let t = 0; t < max; t += 0.05) {
        if (f()) return +t.toFixed(1);
        if (D.world) D.world.dry = 1;
        D.step(0.05);
        if (!(Math.round(t * 20) % 20)) {
          M.feeder.feed(3e7);
          await new Promise((r) => setTimeout(r, 0));
        }
      }
      return -1;
    };
  });
};
await open();
const K = { k: 'Kraken in', s: 'like to sleep', h: 'a human' };
const r = await p.evaluate(
  async ({ order, other, K }) => {
    const out = [],
      ask = () => D.panel.on && D.panel.done && D.panel.got < 0 && D.panel.picks.length,
      B = () => [...document.querySelectorAll('#picks button')],
      hit = (s) => {
        const e = B().find((x) => x.textContent.includes(s));
        if (!e) throw new Error('no ' + s);
        e.click();
      };
    const poke = setInterval(() => 0, 1e6);
    let n = 0;
    const tapUntil = async (f) => {
      for (;;) {
        const t = await until(() => f() || (++n % 40 === 0 && D.at !== 'counter' && (D.press(301, 600), false)));
        return t;
      }
    };
    out.push(['first question after', await tapUntil(ask)]);
    for (const o of order) {
      out.push(B().length);
      hit(K[o]);
      await until(ask);
      B()[other].click();
      await until(ask);
      out.push(document.getElementById('say').textContent.slice(0, 24));
      B()[other].click();
      await until(ask);
    }
    out.push(B().map((x) => x.textContent) + '', document.getElementById('say').textContent);
    hit('pipe');
    await until(ask);
    hit('Follow');
    await until(() => D.at === 'end' && ask());
    out.push(log.length + ' captions', log.slice(-3) + '');
    const s = D.story.state;
    out.push(JSON.stringify([s.progression.counters.asked_helpy, s.progression.flags.seen_hq]));
    hit('Walk again');
    log.length = 0;
    await until(() => log.length);
    out.push('again: ' + log);
    await until(() => D.at === 'trunks', 1);
    n = 0;
    await until(() => ++n % 40 === 0 && (D.press(301, 600), false), 20);
    M.deep.leave();
    for (let i = 0; i < 30; i++) M.frame((tt += 0.05), 0.05);
    out.push('left: ' + M.deep.on + ' ' + D.story.debug.warnings());
    M.deep.enter();
    log.length = 0;
    await until(() => log.length);
    out.push('re-entered: ' + log);
    return out;
  },
  { order, other: +other, K },
);
console.log(order, other, JSON.stringify(r));
await open();
console.log('after reload', await p.evaluate(() => JSON.stringify(D.story.state.progression.counters)));
await b.close();
