import { gsap } from 'gsap';
import { duration, ease, prefersReducedMotion } from './tokens.js';

// An old tool's name over the screen that replaced it (event case study).
// Played for each pair once its label scrolls into view:
//
//   0.35  a line crosses out the old name, left to right
//   0.90  the new name settles in beside it, as the result does in goals.js
const STORY = { strike: 0.35, name: 0.9 };

export function initSwaps() {
  if (prefersReducedMotion()) return;
  document.querySelectorAll('[data-swap]').forEach((label) => {
    const before = label.querySelector('.cs-swap__old');
    const after = label.querySelector('.cs-swap__new');
    if (!before || !after) return;

    // Opacity only, so a screen reader gets both names from the start
    gsap.set(before, { '--strike': 0 });
    gsap.set(after, { opacity: 0 });

    const tl = gsap.timeline({ paused: true })
      .to(before, { '--strike': 1, duration: duration.move, ease: 'power2.inOut' }, STORY.strike)
      .fromTo(after, { opacity: 0, y: 8, scale: 0.98, filter: 'blur(6px)' }, {
        opacity: 1, y: 0, scale: 1, filter: 'blur(0px)',
        duration: 0.6, ease: ease.out,
        clearProps: 'transform,filter',
      }, STORY.name);

    // An observer rather than a ScrollTrigger, for the reason in goals.js
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      tl.play();
    }, { rootMargin: '0px 0px -25% 0px' });
    io.observe(label);
  });
}
