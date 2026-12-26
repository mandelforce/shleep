// Cuts the level's drawing (level/painters/paint.js) into tiles: level/tiles/<layer>-<i>-<lod>.webp + index.json.
// node tools/bake-level.mjs [layer ...]   (needs Playwright; CHROME=/path/to/chrome for a browser of your own)
// Only some tiles of a layer: main:15-18 ; one extra picture: x:stream
import { createRequire } from 'module';
import { createServer } from 'http';
import { extname } from 'path';
import { writeFileSync, readFileSync, existsSync } from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const TYPES = {
  '.js': 'text/javascript',
  '.html': 'text/html',
  '.json': 'application/json',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};
const server = createServer((q, a) => {
  try {
    const p = new URL(q.url, 'http://x').pathname, // URL has already taken out any ..
      d = readFileSync(new URL('..' + p, import.meta.url));
    a.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream' }).end(d);
  } catch {
    a.writeHead(404).end();
  }
}).listen(0, '127.0.0.1');
await new Promise((ok) => server.once('listening', ok));
const dir = new URL('../level/tiles/', import.meta.url),
  only = process.argv.slice(2),
  b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
const open = async () => {
  const p = await b.newPage();
  await p.goto(`http://127.0.0.1:${server.address().port}/level/painters/bake.html`);
  await p.waitForFunction('window.ready', null, { timeout: 20000 });
  return p;
};
const first = await open(),
  L = await first.evaluate(() =>
    Object.fromEntries(Object.entries(LAYERS).map(([n, l]) => [n, { p: l.p, n: l.n * (l.rows || 1), k: l.k, w: l.w }])),
  );
const save = (n, u) => writeFileSync(new URL(n + '.webp', dir), Buffer.from(u.split(',')[1], 'base64'));
const idx = existsSync(new URL('index.json', dir)) ? JSON.parse(readFileSync(new URL('index.json', dir))) : {},
  jobs = [];
for (const [n, l] of Object.entries(L)) {
  const part = only.find((o) => o.startsWith(n + ':')),
    [a, z] = part ? part.split(':')[1].split('-').map(Number) : [0, l.n - 1];
  if (only.length && !only.includes(n) && !part) continue;
  idx[n] = { p: l.p, k: l.k, w: l.w, tiles: part ? idx[n].tiles.filter((t) => t.i < a || t.i > (z ?? a)) : [] };
  for (let i = a; i <= (z ?? a); i++) jobs.push([n, i]);
}
jobs.reverse();
await Promise.all(
  [first, open(), open(), open()].map(async (q) => {
    const p = await q;
    while (jobs.length) {
      const [n, i] = jobs.pop(),
        t = await p.evaluate(([n, i]) => tile(n, i), [n, i]);
      if (!t) continue;
      t.img.forEach((u, s) => save(`${n}-${i}-${s}`, u));
      idx[n].tiles.push({ i, x: t.x, y: t.y, h: t.h });
    }
  }),
);
for (const l of Object.values(idx)) l.tiles.sort((a, b) => a.i - b.i);
if (!only.length || only.includes('trees'))
  await Promise.all(
    ['big', 'left', 'right'].map(async (n, i) => {
      const p = await [first, open(), open()][i];
      for (const f of [n, n + '-r']) save('tree-' + f, await p.evaluate((n) => extra(n), 'tree-' + f));
    }),
  );
for (const n of [
  'tuft',
  'sea',
  'stream',
  'bridges',
  'hut',
  'hutsign',
  'air0',
  'air1',
  'air2',
  'air3',
  'air4',
  'air5',
  'cave0',
  'cave1',
  'mill0',
  'mill1',
  'mill2',
  'mill3',
  'mill4',
  'mill5',
  'shop0',
  'shop1',
  'shop2',
  'shop3',
  'light0',
  'light1',
  'light2',
  'light3',
  'light5',
  'light6',
  'light7',
  'fencea',
  'fenceb',
  'cloud0',
  'cloud1',
  'cloud2',
  'cloud3',
  'sails',
  'wreck',
  'stack0',
  'stack1',
  'stack2',
])
  if (!only.length || only.includes('extras') || only.includes('x:' + n)) save(n, await first.evaluate((n) => extra(n), n));
writeFileSync(new URL('index.json', dir), JSON.stringify(idx));
await b.close();
server.close();
console.log(
  'baked',
  Object.entries(idx)
    .map(([n, l]) => n + ' ' + l.tiles.length)
    .join(', '),
);
