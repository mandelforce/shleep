import { defineConfig } from 'vite';

// The compiler for the dev menu of the wide meadow: copy dist-dev/ink.js to meadow3d/level/dev/ink.js (npm run level does it).
export default defineConfig({
  build: {
    outDir: 'dist-dev',
    lib: { entry: 'src/level/dev.ts', formats: ['es'], fileName: () => 'ink.js' },
    target: 'es2022',
    minify: true,
  },
});
