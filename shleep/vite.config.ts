import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// base: './' keeps every path relative, so the build runs from any folder
// (itch.io, GitHub Pages, a local file server).
export default defineConfig({
  base: './',
  plugins: [react()],
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
});
