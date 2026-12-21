import { resolve } from 'path';
import { defineConfig } from 'vite';

// The entry module blocks rendering, so a page transition captures the page
// as set up by its scripts, not a flash of it before they run.
const renderBlockingEntry = {
  name: 'render-blocking-entry',
  transformIndexHtml: (html) => html.replace(/<script type="module"/g, '<script type="module" blocking="render"'),
};

export default defineConfig({
  plugins: [renderBlockingEntry],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        event: resolve(__dirname, 'case-study/event.html'),
        tournament: resolve(__dirname, 'case-study/tournament.html'),
        epic: resolve(__dirname, 'case-study/epic.html'),
      },
    },
  },
});
