import { resolve } from 'path';
import { defineConfig } from 'vite';

// The entry module blocks rendering, so a page transition captures the page
// as set up by its scripts, not a flash of it before they run.
const renderBlockingEntry = {
  name: 'render-blocking-entry',
  transformIndexHtml: (html) => html.replace(/<script type="module"/g, '<script type="module" blocking="render"'),
};

// Dev server only: there the CSS arrives through the scripts, after the
// page's first frame, which drew it unstyled (a full-size photo, plain text)
// for a moment on every load. The page stays hidden until the entry module,
// and with it the CSS, has run. A production build links the CSS in the
// head, so it never needed this.
const devHideUntilStyled = {
  name: 'dev-hide-until-styled',
  apply: 'serve',
  transformIndexHtml: (html) => html
    .replace('</head>', '  <style id="dev-unstyled">html { visibility: hidden; }</style>\n  </head>')
    // Modules run in order, so this one runs once the entry has.
    .replace('</body>', '  <script type="module">document.getElementById("dev-unstyled")?.remove();</script>\n  </body>'),
};

export default defineConfig({
  plugins: [renderBlockingEntry, devHideUntilStyled],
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
