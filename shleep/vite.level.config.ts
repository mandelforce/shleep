import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { assembleContent } from './src/engine/content/assemble';
import { compileInk } from './src/engine/dialogue/inkCompiler';
import { tagLines } from './src/engine/dialogue/outline';
import { formatReport, validateContent } from './src/engine/validation/validateContent';

/** Checks the content, compiles the Ink now, and leaves the compiler (about 500 KB) out of the bundle. */
function shleepContent(): Plugin {
  const ID = 'virtual:shleep-content';
  return {
    name: 'shleep-content',
    enforce: 'pre',
    resolveId(id) {
      if (id === ID) return `\0${ID}`;
      if (id.endsWith('/inkCompiler')) return '\0no-ink-compiler';
      return null;
    },
    load(id) {
      if (id === '\0no-ink-compiler') return "export const compileInk = () => { throw new Error('this build only plays compiled Ink'); };";
      if (id !== `\0${ID}`) return null;
      const json: Record<string, unknown> = {};
      const ink: Record<string, string> = {};
      const root = join(import.meta.dirname, 'content');
      for (const f of readdirSync(root, { recursive: true, encoding: 'utf8' }).sort()) {
        const file = join(root, f);
        const key = `/content/${f}`;
        if (f.endsWith('.json')) json[key] = JSON.parse(readFileSync(file, 'utf8'));
        else if (f.endsWith('.ink')) ink[key] = readFileSync(file, 'utf8');
        else continue;
        this.addWatchFile(file);
      }
      const { content, sources } = assembleContent(json, ink);
      const report = validateContent(content, sources);
      if (!report.ok) throw new Error(`shleep content has mistakes:\n${formatReport(report)}`);
      // every line carries its number, so that the dev menu knows where the game is (outline.ts)
      const compiledInk = compileInk(Object.fromEntries(Object.entries(content.ink).map(([f, src]) => [f, tagLines(src)])));
      return `export const content = ${JSON.stringify(content)};\nexport const compiledInk = ${JSON.stringify(compiledInk)};`;
    },
  };
}

// One file for the wide meadow: copy dist-level/story.js to meadow3d/level/deep/story.js.
export default defineConfig({
  plugins: [shleepContent()],
  build: {
    outDir: 'dist-level',
    lib: { entry: 'src/level/story.ts', formats: ['es'], fileName: () => 'story.js' },
    target: 'es2022',
    minify: true,
  },
});
