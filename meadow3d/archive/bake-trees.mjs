// Bakes every static sprite the signature scene lists in M.bakeable (trees lit left and right, plants, sheep, moon,
// village, daisies) to treekit/baked/<name>.webp at 2.5x design scale, plus index.json. Run with the meadow3d folder served on :8173:  node archive/bake-trees.mjs
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { writeFileSync } from 'fs';
const b = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
await p.goto('http://localhost:8173/archive/' + (process.argv[2] || 'wide.html') + '?ui=0&livetrees=1'); // wide.html also builds the whole painting
await p.waitForFunction('window.perf && window.perf.build > 0', null, { timeout: 120000 });
const out = await p.evaluate(async () => {
  const K = 2.5,
    r = {};
  while (window.M._late && window.M._late.length) window.M._late.shift()(); // sprites made after the start count too
  for (const [name, b] of Object.entries(window.M.bakeable)) {
    const k = b.k || K,
      [x, y, w, h] = b.rect,
      c = document.createElement('canvas');
    c.width = Math.ceil(w * k);
    c.height = Math.ceil(h * k);
    const cx = c.getContext('2d');
    cx.setTransform(k, 0, 0, k, -x * k, -y * k);
    b.paint(cx);
    r[name] = c.toDataURL('image/webp', 0.92);
  }
  return r;
});
for (const k in out)
  writeFileSync(new URL('../treekit/baked/' + k + '.webp', import.meta.url), Buffer.from(out[k].split(',')[1], 'base64'));
writeFileSync(new URL('../treekit/baked/index.json', import.meta.url), JSON.stringify(Object.keys(out)));
console.log(Object.keys(out));
await b.close();
