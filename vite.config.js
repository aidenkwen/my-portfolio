import { resolve } from 'path';
import { defineConfig } from 'vite';

// The entry module blocks rendering, so a page transition captures the page
// as set up by its scripts, not a flash of it before they run.
const renderBlockingEntry = {
  name: 'render-blocking-entry',
  transformIndexHtml: (html) => html.replace(/<script type="module"/g, '<script type="module" blocking="render"'),
};

// Dev server only: a build moves the entry module into the head, but the dev
// server leaves it at the end of the body, where blocking="render" is ignored.
// The page was then shown before the CSS (which arrives through the scripts in
// dev) and the scripts had run: a flash of unstyled page, and page transitions
// aborted with an InvalidStateError. Moving it to the head matches the build.
const devEntryInHead = {
  name: 'dev-entry-in-head',
  apply: 'serve',
  transformIndexHtml: (html) => {
    const entry = html.match(/<script type="module"[^>]*\ssrc="\/src\/[^"]*"[^>]*><\/script>/)?.[0];
    if (!entry) return html;
    return html.replace(entry, '').replace('</head>', () => `  ${entry}\n  </head>`);
  },
};

export default defineConfig({
  plugins: [renderBlockingEntry, devEntryInHead],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        stash: resolve(__dirname, 'case-study/stash.html'),
        event: resolve(__dirname, 'case-study/event.html'),
        tournament: resolve(__dirname, 'case-study/tournament.html'),
        epic: resolve(__dirname, 'case-study/epic.html'),
      },
    },
  },
});
