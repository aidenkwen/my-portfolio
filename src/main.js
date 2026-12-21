import './styles/tokens.css';
import './styles/base.css';
import './components/nav.css';
import './components/hero.css';
import './components/marquee.css';
import './components/transition.css';
import './components/cursor.css';
import { initHeroAnimation } from './motion/hero.js';
import { initMarquee } from './motion/marquee.js';
import { initRive } from './motion/rive.js';
import { initTransition } from './motion/transition.js';
import { initReveal } from './motion/reveal.js';
import { initCursor } from './motion/cursor.js';
import { initNavScroll } from './motion/nav-scroll.js';

document.addEventListener('DOMContentLoaded', () => {
  initTransition();
  initReveal();
  initHeroAnimation();
  initMarquee();
  initRive();
  initCursor();
  initNavScroll();
});
