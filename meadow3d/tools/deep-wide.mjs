// node land.mjs W H prefix part:seconds ...   one browser, one page per part
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const [w, h, o, ...L] = process.argv.slice(2),
  b = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
p.on('pageerror', (e) => console.log('ERR', String(e.stack).slice(0, 900)));
p.on(
  'console',
  (m) => ['error', 'warning'].includes(m.type()) && !/ReadPixels|KHR_par|404/.test(m.text()) && console.log(m.text().slice(0, 900)),
);
await p.goto('http://localhost:8190/lvl/m/level.html?ui=0&view=wood&still=0');
await p.waitForFunction('window.ready', null, { timeout: 55000 });
await p.evaluate(async () => {
  window.D = (await import('./level/deep/deep.js')).test;
  window.tt = 1;
  const wait = async (f) => {
    while (!f()) {
      M.feeder.feed(6e7);
      await new Promise((r) => setTimeout(r, 3));
    }
  };
  M.deep.load();
  await wait(() => M.deep.state === 2);
  M.deep.enter();
  M.onRoom('in', 'deep');
  await wait(() => D.hq);
  window.run = (s) => {
    D.world.dry = 1;
    for (let t = 0; t < s; t += 0.05) {
      D.step(0.05);
    }
    D.world.dry = 0;
    D.step(0.001);
    M.frame((tt += 0.001), 0.001);
  };
});
let i = 0;
for (const a of L) {
  if (a[0] == '@') {
    const [w, h] = a.slice(1).split('x').map(Number);
    await p.setViewportSize({ width: w, height: h });
    await p.waitForTimeout(400);
    await p.evaluate(() => run(0.05));
    await p.waitForTimeout(500);
    await p.screenshot({ path: `${o}${i++}.jpg`, type: 'jpeg', quality: 85 });
    continue;
  }
  if (a[0] == '!') {
    await p.evaluate((s) => {
      D.press(301, 600);
      run(s);
    }, +a.slice(1));
    await p.screenshot({ path: `${o}${i++}.jpg`, type: 'jpeg', quality: 85 });
    continue;
  }
  const [g, s, pick] = a.split(':');
  if (g) await p.evaluate((g) => D.go(g), g);
  await p.evaluate((s) => run(s), +s);
  if (pick)
    await p.evaluate(() => {
      document.querySelector('#picks button').click();
      run(0.1);
    });
  await p.waitForTimeout(900);
  await p.screenshot({ path: `${o}${i++}.jpg`, type: 'jpeg', quality: 85 });
}
await b.close();
