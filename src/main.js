import './styles/tokens.css';
import './styles/base.css';
import './components/nav.css';
import './components/hero.css';
import './components/work.css';
import './components/marquee.css';
import './components/transition.css';
import './components/cursor.css';
import { initHeroAnimation } from './motion/hero.js';
import { initMarquee } from './motion/marquee.js';
import { initRive } from './motion/rive.js';
import { initReveal, introStarted } from './motion/reveal.js';
import { initCursor } from './motion/cursor.js';
import { initPhotoTransition } from './motion/photo-transition.js';
import { initNavScroll } from './motion/nav-scroll.js';
import { initPeriodDot } from './motion/period-dot.js';
import { initClips } from './motion/clips.js';
import { initPrefetch } from './motion/prefetch.js';

// Modules run once the page is parsed, so this needn't wait for
// DOMContentLoaded; running now means the page's first frame (the one a
// page transition slides in) already has the reveal states set.
(() => {
  initPhotoTransition();
  initReveal();
  initHeroAnimation();
  initMarquee();
  initRive();
  initCursor();
  initNavScroll();
  initPeriodDot();
  initPrefetch(introStarted);
  initClips();
})();
