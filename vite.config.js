import { defineConfig } from 'vite';
import ai from './server/ai.js';
// Relative base, so the built site works from any folder of a web server (GitHub Pages, the college site).
export default defineConfig({ base: './', plugins: [ai()], build: { target: 'es2022', chunkSizeWarningLimit: 1600 }, server: { port: 5188, strictPort: true, hmr: false }, preview: { port: 5189 } });
