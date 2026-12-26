// Cuts the 3D sheep (sheep3d.js) into the flat one the game draws: sheep/parts.webp, sheep/turn.webp, sheep/sheep.json,
// and close.webp / close.json: large parts for a sheep right in front of the screen.
// Run after every change to sheep3d.js, with the meadow3d folder served on :8173:  node tools/bake-sheep.mjs
// Look at the result in tools/sheep.html. Needs Playwright; PORT and CHROME (path of a browser) can be set.
import { createRequire } from 'module';
import { mkdirSync, writeFileSync } from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({
  executablePath: process.env.CHROME || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const p = await b.newPage();
  p.on('pageerror', (e) => console.error(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error' && !/404/.test(m.text())) console.error(m.text());
  });
  await p.goto(`http://localhost:${process.env.PORT || 8173}/tools/sheep.html?still`);
  await p.waitForFunction('window.ready', null, { timeout: 20000 });
  const r = await p.evaluate(() => window.bake()),
    dir = new URL('../sheep/', import.meta.url),
    bytes = (u) => Buffer.from(u.split(',')[1], 'base64');
  mkdirSync(dir, { recursive: true });
  for (const n of ['parts', 'turn']) {
    const d = bytes(r[n]);
    writeFileSync(new URL(n + '.webp', dir), d);
    console.log(n + '.webp', r.size[n === 'parts' ? 0 : 1].join(' x '), Math.round(d.length / 1024) + ' KB');
  }
  writeFileSync(new URL('sheep.json', dir), JSON.stringify(r.json) + '\n');
  const c = await p.evaluate(() => window.bake(true)),
    d = bytes(c.parts);
  writeFileSync(new URL('close.webp', dir), d);
  writeFileSync(new URL('close.json', dir), JSON.stringify(c.json.parts) + '\n');
  console.log('close.webp', c.size[0].join(' x '), Math.round(d.length / 1024) + ' KB');
} finally {
  await b.close();
}
