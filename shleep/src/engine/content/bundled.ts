import { assembleContent } from './assemble';

// Vite inlines every content file at build time. Adding a file to /content needs no code change.
const json = import.meta.glob('/content/**/*.json', { eager: true, import: 'default' });
const ink = import.meta.glob('/content/**/*.ink', { eager: true, query: '?raw', import: 'default' }) as Record<string, string>;

export const bundled = assembleContent(json, ink);
