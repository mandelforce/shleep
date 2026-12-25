// the whole way in, by real taps, against the real clock
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const [w = 390, h = 735] = process.argv.slice(2).map(Number),
  b = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  }),
  p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
p.on('pageerror', (e) => console.log('ERR', String(e.stack).slice(0, 900)));
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/ReadPixels/.test(m.text()) && console.log(m.text().slice(0, 900)));
p.on('response', (r) => r.status() > 399 && console.log(r.status(), r.url()));
await p.goto('http://localhost:8190/lvl/m/level.html?ui=0&view=wood');
await p.waitForFunction('window.M&&M.ex&&document.getElementById("load").style.opacity==="0"', null, { timeout: 55000 });
let n = 0;
const s = async (x) => {
    await p.screenshot({ path: `l${w}_${n++}.jpg`, type: 'jpeg', quality: 80 });
    console.log(n - 1, x, await p.evaluate(() => [M.deep.state, M.deep.on, M.vh | 0, M.cx | 0, M.going && M.going.t] + ''));
  },
  z = (t) => p.waitForTimeout(t);
await z(1500);
await s('wood');
const at = await p.evaluate(() => {
  const v = M.view,
    x = M.ring.position.x,
    y = 704;
  return [((x - v.x0) / v.w) * M.W, ((y - v.y0) / v.h) * M.H];
});
await p.mouse.click(...at);
await z(1800);
await s('closer');
await p.click('#deeper');
for (const t of [700, 900, 900, 900, 900]) (await z(t), await s('in'));
await p.waitForFunction('M.deep.on', null, { timeout: 60000 }).catch(() => console.log('never in'));
for (const t of [300, 1500, 2500]) (await z(t), await s('deep'));
await p.click('#caveout');
for (const t of [500, 700, 1200, 1500, 2500]) (await z(t), await s('out'));
await b.close();
