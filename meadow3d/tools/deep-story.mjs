// drives the level by hand: load timings, the whole story by real button clicks, end, re-enter, leave, free, reload
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const [w = 390, h = 735, mode = 'story'] = process.argv.slice(2),
  b = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  }),
  p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
p.on('pageerror', (e) => console.log('ERR', String(e.stack).slice(0, 900)));
p.on(
  'console',
  (m) =>
    ['error', 'warning'].includes(m.type()) &&
    !/ReadPixels|KHR_par/.test(m.text()) &&
    console.log(m.text().slice(0, 900), m.location().url),
);
await p.goto('http://localhost:8190/lvl/m/level.html?ui=0&view=wood&still=1');
await p.waitForFunction('window.ready', null, { timeout: 55000 });
await p.evaluate(async () => {
  window.D = (await import('./level/deep/deep.js')).test;
  window.tt = 1;
  M.vh = 440;
  M.cy = 36;
  M.setView();
  window.loadIt = async () => {
    const L = [];
    M.deep.load();
    let f = 0;
    const F0 = M.feeder,
      J = F0.jobs,
      push = J.push.bind(J);
    window.js = [];
    J.push = (g) =>
      push({
        next() {
          const a = performance.now(),
            r = g.next();
          js.push([js.length, +(performance.now() - a).toFixed(1)]);
          return r;
        },
      });
    while (M.deep.state !== 2 && f < 3000) {
      const F = M.feeder,
        o = F.feed.bind(F);
      const a = performance.now();
      F.feed(3.2e6);
      const d = performance.now() - a;
      L.push(d);
      f++;
      await new Promise((r) => setTimeout(r, 2));
    }
    L.sort((a, b) => b - a);
    return { frames: f, jobs: js.filter((v) => v[1] > 4).join(' '), worst: L.slice(0, 8).map((v) => +v.toFixed(1)) };
  };
  window.run = async (s) => {
    const w = D.world;
    for (let t = 0; t < s; t += 1 / 20) {
      if (D.world) D.world.dry = 1;
      tt += 0.05;
      D.step(1 / 20);
      M.feeder.feed(3e7);
      if (!(Math.round(t * 20) % 40)) await new Promise((r) => setTimeout(r, 1));
    }
    if (D.world) D.world.dry = 0;
    D.step(0.001);
    M.frame((tt += 0.001), 0.001);
  };
});
let n = 0;
const s = async (x) => {
    await p.evaluate(() => M.frame((tt += 0.001), 0.001));
    await p.screenshot({ path: `s_${mode}${w}_${n++}.jpg`, type: 'jpeg', quality: 80 });
    console.log(
      n - 1,
      x,
      await p.evaluate(
        () => [D.at, M.deep.on, M.renderer.info.memory.textures, M.renderer.info.memory.geometries, M.renderer.info.programs.length] + '',
      ),
    );
  },
  run = (t) => p.evaluate((t) => run(t), t);
console.log(JSON.stringify(await p.evaluate(() => loadIt())));
const enter = () =>
  p.evaluate(() => {
    M.deep.enter();
    M.onRoom('in', 'deep');
  });
await enter();
if (mode === 'story') {
  await run(4);
  await s('start');
  const tap = () => p.mouse.click(w / 2, h * 0.8);
  for (let i = 0; i < 6; i++) {
    await p.evaluate(() => D.press(301, 600));
    await run(7);
  }
  await s('lights out');
  await p.evaluate(() => D.press(301, 600));
  await run(11);
  await s('lake');
  await run(13);
  await s('kraken');
  await run(20);
  await s('line/house');
  await run(14);
  await s('house');
}
if (mode === 'end') {
  await run(1);
  await p.evaluate(() => D.go('counter'));
  await run(2);
  let last = '',
    shot = 0;
  for (let i = 0; i < 60; i++) {
    await run(3);
    const q = await p.evaluate(() => [
      D.panel.on && D.panel.done && D.panel.got < 0 ? document.querySelectorAll('#picks button').length : 0,
      document.getElementById('say').textContent,
      D.at,
    ]);
    if (q[0] && q[1] !== last) {
      last = q[1];
      if (shot++ % 4 == 0 || /rated/.test(last)) await s(last.slice(0, 40));
      if (/rated/.test(last)) break;
      await p.click('#picks button', { timeout: 4000 });
    }
  }
}
if (mode === 'end') {
  await run(1);
  await p.evaluate(() => D.go('counter'));
  await run(2);
  let last = '',
    shot = 0;
  for (let i = 0; i < 60; i++) {
    await run(3);
    const q = await p.evaluate(() => [
      D.panel.on && D.panel.done && D.panel.got < 0 ? document.querySelectorAll('#picks button').length : 0,
      document.getElementById('say').textContent,
      D.at,
    ]);
    if (q[0] && q[1] !== last) {
      last = q[1];
      if (shot++ % 4 == 0 || /rated/.test(last)) await s(last.slice(0, 40));
      if (/rated/.test(last)) break;
      await p.click('#picks button', { timeout: 4000 });
    }
  }
  await p.click('#picks button');
  await p.evaluate(() => {
    for (let i = 0; i < 20; i++) M.frame((tt += 0.05), 0.05);
  });
  await s('after');
  await p.evaluate(() => {
    for (let i = 0; i < 60; i++) M.frame((tt += 0.05), 0.05);
  });
  await s('home');
  console.log(
    'free',
    await p.evaluate(() => {
      M.vh = 941;
      M.cx = 0;
      for (let i = 0; i < 5; i++) M.frame((tt += 0.05), 0.05);
      return [M.deep.state, M.renderer.info.memory.textures, M.renderer.info.memory.geometries] + '';
    }),
  );
  await p.evaluate(() => {
    M.cx = 4190;
    M.frame((tt += 0.05), 0.05);
  });
  console.log('again', JSON.stringify(await p.evaluate(() => loadIt())));
  await enter();
  await run(4);
  await s('second visit');
}
if (mode === 'parts') {
  for (const g of ['trunks', 'lake', 'house', 'counter', 'hq']) {
    await run(4);
    await p.evaluate((g) => D.go(g), g);
    await run({ trunks: 2, lake: 13, house: 12, counter: 4, hq: 18 }[g]);
    await s(g);
  }
}
await b.close();
