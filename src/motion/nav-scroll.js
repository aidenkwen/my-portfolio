import { movingDot } from './moving-dot.js';
import { periodFlying } from './period-dot.js';

// The circle beside the current link. Each page marks that link its own way
// (hero.js as you scroll, the HTML on case studies), so this follows the class.
function initNavDot(row) {
  const dot = movingDot(row.parentElement, 14);
  // The links slide apart to let it in (moving-dot.css): stay with them.
  // On the homepage the hero's period becomes this circle (period-dot.js): they
  // swap at the first link, in one frame, so it looks like a single circle. Until
  // the period gets there, the link has no circle.
  const period = document.querySelector('.hero__dot');
  const el = row.parentElement.querySelector('.moving-dot');
  const first = row.firstElementChild;
  let last = null;
  const go = (link) => {
    if (period && link !== last) {
      const flies = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.classList.toggle('is-instant', flies && ((!last && link === first) || (!link && last === first)));
      row.closest('.nav-bar').classList.toggle('has-circle', flies && !!link);
    }
    last = link;
    dot.to(link);
  };
  const current = () => {
    const link = row.querySelector('.is-active');
    return period && link === first && periodFlying() ? null : link;
  };
  const follow = () => { go(current()); dot.ride(500); };
  let arrived = true;
  const check = () => { if (arrived && current() !== last) follow(); };
  if (period) {
    window.addEventListener('scroll', check, { passive: true });
    document.addEventListener('period:ready', check);
  }
  new MutationObserver(follow).observe(row, { subtree: true, attributeFilter: ['class'] });
  row.addEventListener('scroll', dot.place, { passive: true });
  follow();
  // Arriving at a homepage section from a case study: start at its link, so the
  // circle travels there with the page change, before the scroll has settled.
  const arriving = window.location.hash && row.querySelector(`[href="${window.location.hash}"]`);
  if (arriving && !row.querySelector('.is-active')) {
    go(arriving);
    arrived = false;
    setTimeout(() => { arrived = true; follow(); }, 1200);
  }
}

// On the narrowest phones the nav links scroll sideways (nav.css). Mark which
// edges have more to scroll to, so the fade only shows where it means something.
export function initNavScroll() {
  const row = document.querySelector('.nav-bar__links');
  if (!row) return;
  initNavDot(row);
  const update = () => {
    const max = row.scrollWidth - row.clientWidth;
    row.toggleAttribute('data-more-left', max > 1 && row.scrollLeft > 1);
    row.toggleAttribute('data-more-right', max > 1 && row.scrollLeft < max - 1);
  };
  row.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  document.fonts?.ready.then(update);
  update();
}
