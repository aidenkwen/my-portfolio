// Motion tokens for GSAP. Mirrors the motion section of src/styles/tokens.css,
// so CSS transitions and GSAP animations share one set of timings.

export const duration = {
  fast: 0.15,
  base: 0.2,
  slow: 0.3,
  slower: 0.45,
  move: 0.55, // something travelling across the screen
};

export const ease = {
  out: 'power3.out',      // --ease-out
  inOut: 'power3.inOut',  // --ease-in-out
  in: 'power2.in',
  soft: 'power2.out',
};

export const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Reads a px token such as --nav-height from tokens.css.
export const cssPx = (name) =>
  parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;
