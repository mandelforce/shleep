// the live level on a 4x slowed processor: longest pieces of our own work while the deep wood loads, and a real walk in
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const b = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  }),
  p = await b.newPage({ viewport: { width: 390, height: 735 }, deviceScaleFactor: 0.5 });
p.on('pageerror', (e) => console.log('ERR', String(e.stack).slice(0, 900)));
await p.goto('http://localhost:8190/lvl/m/level.html?ui=0&view=wood&vh=440&cy=36');
await p.waitForFunction('M.ex&&document.getElementById("load").style.opacity==="0"', null, { timeout: 55000 });
await p.waitForTimeout(500);
const r = await p.evaluate(async () => {
  const J = M.feeder.jobs,
    push = J.push.bind(J),
    js = [],
    fr = [];
  J.push = (g) =>
    push({
      next() {
        const a = performance.now(),
          r = g.next();
        js.push(+(performance.now() - a).toFixed(1));
        return r;
      },
    });
  const f0 = M.feeder.feed.bind(M.feeder);
  M.feeder.feed = (b) => {
    const a = performance.now();
    f0(b);
    fr.push(+(performance.now() - a).toFixed(1));
  };
  const T = performance.now();
  M.deep.load();
  while (M.deep.state !== 2 && performance.now() - T < 45000) await new Promise((r) => setTimeout(r, 50));
  return {
    sec: ((performance.now() - T) / 1000).toFixed(1),
    frames: fr.length,
    js: js
      .map((v, i) => i + ':' + v)
      .filter((v) => +v.split(':')[1] > 5)
      .join(' '),
    fr: fr.sort((a, b) => b - a).slice(0, 6),
  };
});
console.log(JSON.stringify(r));
await b.close();
