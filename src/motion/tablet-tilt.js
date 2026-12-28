import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// The tablet at the top of a case study: it comes in leaning back, then stands
// up over a short stretch of scrolling once most of it is in view. Scrolling
// back leans it down again. With reduced motion it stays upright.
const LEAN = 20; // degrees
const TRAVEL = 0.25; // how much scrolling it takes, as a share of the window

export function initTabletTilt() {
  const tablets = document.querySelectorAll('[data-tablet-tilt]');
  if (!tablets.length) return;

  // How far down the window the tablet's top is when it's upright: centered,
  // or, when it's too tall for that, just under the nav.
  const restingTop = (stage) =>
    Math.max(window.innerHeight * 0.15, (window.innerHeight - stage.offsetHeight) / 2);

  gsap.matchMedia().add(
    {
      motion: '(prefers-reduced-motion: no-preference)',
      small: '(max-width: 768px)',
    },
    ({ conditions }) => {
      if (!conditions.motion) return;
      tablets.forEach((stage) => {
        const tablet = stage.querySelector('.cs-tablet__device');
        if (!tablet) return;
        gsap.fromTo(
          tablet,
          // Slightly oversized at first; on phones that would run off the screen.
          { rotateX: LEAN, scale: conditions.small ? 0.94 : 1.05 },
          {
            rotateX: 0,
            scale: 1,
            ease: 'none',
            scrollTrigger: {
              // The stage, not the tablet: its box doesn't move with the tilt.
              trigger: stage,
              start: () => `top ${restingTop(stage) + window.innerHeight * TRAVEL}px`,
              end: () => `top ${restingTop(stage)}px`,
              scrub: true,
              invalidateOnRefresh: true,
            },
          },
        );
      });
    },
  );
}
