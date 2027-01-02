import { SHRINK, carried, holdLength, progress, scrollFrames } from './square-path.js';

// The period at the end of the hero sentence is the nav's circle. Like the photo, it
// first shrinks down to its size in the nav, while the hero waits. Then it goes up
// with the sentence like any period. As it reaches the nav a copy in the nav takes over,
// carries on up into the clear strip under the links, slides across, and goes up
// into its place beside the first link, where the nav's own circle (nav-scroll.js)
// takes over in turn. Scrolling back to the top reverses it. With reduced motion,
// and on the smallest phones, where the nav has no circle, it's just a period.
const SIZE = 7;      // the nav circle's (moving-dot.css)
const GAP = 14;      // from its left edge to the link (nav-scroll.js)
const STRIP = 8;     // px above the nav's lower edge, clear of the links
const SETTLE = 6;    // px over which it stops going up
const ACROSS = 200;  // px of scroll it takes to slide across and into place…
const LAST = 0.84;   // …and the share of that at which it turns up
const SPARE = 12;    // px before where a click on the first link scrolls to, by which it's in place

let landsAt = 0;
// Whether it's still on its way to the first link
export const periodFlying = () => landsAt > 0 && window.scrollY < landsAt - 0.5;

export function initPeriodDot() {
  const dot = document.querySelector('.hero__dot');
  const link = document.querySelector('.nav-bar__link');
  const nav = document.querySelector('.nav-bar');
  const navDot = nav?.querySelector('.moving-dot');
  const section = link && document.querySelector(link.getAttribute('href'));
  if (!dot || !navDot || !section) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const flyer = document.createElement('span');
  flyer.className = 'period-flyer';
  flyer.setAttribute('aria-hidden', 'true');
  nav.append(flyer);

  const timeline = 'ScrollTimeline' in window
    ? new ScrollTimeline({ source: document.scrollingElement, axis: 'block' }) : null;
  let animations = [];
  let handover = 0;
  let frameAt = null;
  let shrunk = 1; // its size in the nav, as a share of its size in the sentence
  const shrinkAt = (scroll) => `scale(${1 + (shrunk - 1) * progress(scroll, 0, SHRINK)})`;

  const update = () => {
    if (!frameAt) return;
    Object.assign(flyer.style, frameAt(window.scrollY));
    const there = window.scrollY >= handover;
    flyer.style.opacity = there ? 1 : 0;
    dot.style.opacity = there ? 0 : 1;
    dot.style.transform = shrinkAt(window.scrollY);
  };

  function build() {
    animations.forEach((a) => a.cancel());
    animations = [];
    frameAt = null;
    landsAt = 0;
    dot.style.opacity = '';
    dot.style.transform = '';
    flyer.style.opacity = '';
    // While the intro has the sentence split into lines, it isn't on the page
    if (!dot.isConnected || getComputedStyle(navDot).display === 'none') return;
    const hold = holdLength();
    const moved = (scroll) => Math.max(0, scroll - hold);
    const r = dot.getBoundingClientRect();
    shrunk = SIZE / r.width;
    const from = { x: r.left + r.width / 2, y: r.bottom - SIZE / 2 + moved(window.scrollY) };
    const l = link.getBoundingClientRect();
    const to = { x: l.left - GAP + SIZE / 2, y: l.top + l.height / 2 };
    const edge = nav.getBoundingClientRect().bottom;
    const strip = edge - STRIP;
    const rise = carried(from.y, strip, SETTLE);

    handover = hold + from.y - edge - SIZE / 2 - 2; // just before the nav would cover it
    const turns = hold + from.y - strip + SETTLE;
    let top = 0;
    for (let el = section; el; el = el.offsetParent) top += el.offsetTop;
    const clicked = top - (parseFloat(getComputedStyle(section).scrollMarginTop) || 0);
    const lands = Math.max(turns + 40, Math.min(turns + ACROSS, clicked - SPARE));
    const last = turns + (lands - turns) * LAST;

    frameAt = (scroll) => {
      const x = from.x + (to.x - from.x) * progress(scroll, turns, last);
      const y = scroll < turns ? rise(moved(scroll)) : strip + (to.y - strip) * progress(scroll, last, lands);
      return { transform: `translate(${x - SIZE / 2}px, ${y - SIZE / 2}px)` };
    };

    const max = document.scrollingElement.scrollHeight - window.innerHeight;
    if (max <= lands) { frameAt = null; return; }
    landsAt = lands;
    if (timeline) {
      const options = { timeline, fill: 'both' };
      const at = handover / max;
      const swap = (a, b) => [{ offset: 0, opacity: a }, { offset: at, opacity: a }, { offset: at, opacity: b }, { offset: 1, opacity: b }];
      animations = [
        flyer.animate(scrollFrames(lands, max, frameAt), options),
        flyer.animate(swap(0, 1), options),
        dot.animate(swap(1, 0), options),
        dot.animate(scrollFrames(SHRINK, max, (at) => ({ transform: shrinkAt(at) })), options),
      ];
    } else update();
    document.dispatchEvent(new Event('period:ready'));
  }

  let queued = false;
  const rebuild = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; build(); });
  };
  let lastWidth = window.innerWidth;
  window.addEventListener('resize', () => {
    // A phone's toolbar also resizes the window; that's not a real resize
    if (window.innerWidth === lastWidth && window.matchMedia('(pointer: coarse)').matches) return;
    lastWidth = window.innerWidth;
    rebuild();
  });
  if (!timeline) window.addEventListener('scroll', update, { passive: true });
  new ResizeObserver(rebuild).observe(document.body);
  document.addEventListener('hero:text-in', build);
  document.fonts?.ready.then(rebuild);
  build();
}
