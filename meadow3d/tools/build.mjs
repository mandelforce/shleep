// Puts the level into dist/, smaller and in fewer files, for publishing. While working, level.html needs no build at all.
//   npm install && npm run build        then:  ROOT=dist node tools/check.mjs
import { build } from 'esbuild';
import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url)),
  out = join(root, 'dist');
const page = await readFile(join(root, 'level.html'), 'utf8'),
  code = /<script type="module">([\s\S]*?)<\/script>/.exec(page),
  map = /<script type="importmap">[\s\S]*?<\/script>\s*/.exec(page);
if (!code || !map) throw new Error('level.html has changed: no module script or import map found');
await rm(out, { recursive: true, force: true });
await mkdir(out);
await build({
  stdin: { contents: code[1], resolveDir: root, sourcefile: 'level.html.js' },
  bundle: true,
  minify: true,
  splitting: true,
  format: 'esm',
  target: 'es2022',
  outdir: out,
  entryNames: 'level',
  chunkNames: '[name]-[hash]', // beside level.js, so that import.meta.url still finds sheep/ and deep.css
  alias: { three: join(root, 'vendor/three.module.js'), 'three/addons': join(root, 'vendor/addons') },
  logLevel: 'warning',
});
const js = (await readdir(out)).find((f) => /^(level|stdin)\.js$/.test(f));
// a function as the replacement: the code is full of $
await writeFile(
  join(out, 'level.html'),
  page.replace(map[0], () => '').replace(code[0], () => `<script type="module" src="./${js}"></script>`),
);
await cp(join(root, 'level/deep/deep.css'), join(out, 'deep.css'));
for (const f of ['sheep', 'fonts', 'level/tiles', 'level/deep/wood.json', 'level/deep/house.json', 'treekit/baked/moon.webp'])
  await cp(join(root, f), join(out, f), { recursive: true });
for (const f of await readdir(join(root, 'logo'))) if (/^(icon|app|title)/.test(f)) await cp(join(root, 'logo', f), join(out, 'logo', f));
// what the page fetches before it begins: level.js and whatever that imports without waiting
const atOnce = new Set([js]);
for (const f of atOnce) for (const [, g] of (await readFile(join(out, f), 'utf8')).matchAll(/(?:from|import)\s*"\.\/([^"]+\.js)"/g)) atOnce.add(g);
let n = 0,
  mb = 0,
  first = 0,
  later = 0; // script that is only fetched when somebody goes near the deep wood, dreams, or opens the dev menu
for (const f of await readdir(out, { recursive: true })) {
  const s = await stat(join(out, f));
  if (s.isFile()) {
    n++;
    mb += s.size / 1e6;
    if (/\.js$/.test(f)) {
      if (atOnce.has(f)) first += s.size / 1e3;
      else later += s.size / 1e3;
    }
  }
}
console.log(`dist: ${n} files, ${mb.toFixed(1)} MB, code ${first.toFixed(0)} KB at the start and ${later.toFixed(0)} KB later`);
