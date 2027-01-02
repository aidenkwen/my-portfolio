import { STEP, isPhone, landing, moved, pointAt, samples, setHold } from './square-path.js';

// The period at the end of the hero sentence is the nav's circle. As the page
// scrolls it steps right into the margin, clear of the line under the
// handwriting, goes straight up, across the clear strip under the nav links, and
// up into its place beside the first link, just as that link lights up.
// The nav's own circle (nav-scroll.js) then takes over from it in the same
// place; scrolling back to the top reverses it. With reduced motion, and on the
// smallest phones, where the nav has no circle, it's just a period.
const SIZE = 7;    // the nav circle's (moving-dot.css)
const UP = 0.45;       // the share of the trip by which it's up in the strip…
const UP_PHONE = 0.65; // …on phones, where the trip is shorter and there's less to cross…
const ACROSS = 0.97;   // …and by which it's under its place
const GAP = 14;    // from its left edge to the link (nav-scroll.js)
const STRIP = 8;   // px above the nav's lower edge, clear of the links
const CLEAR = 8;   // px between it and the end of the line it passes

export function initPeriodDot() {
  const dot = document.querySelector('.hero__dot');
  const link = document.querySelector('.nav-bar__link');
  const navDot = document.querySelector('.nav-bar .moving-dot');
  if (!dot || !link || !navDot) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const timeline = 'ScrollTimeline' in window
    ? new ScrollTimeline({ source: document.scrollingElement, axis: 'block' }) : null;
  let animation = null;
  let from = null;
  let stops = null;

  const transformAt = (scroll) => {
    const p = pointAt(stops, scroll);
    // Stays level with the sentence while it steps right, or it would seem to dip
    const y = scroll < STEP ? from.y - moved(scroll) : p.y;
    return `translate(${p.x - from.x}px, ${y - from.y + moved(scroll)}px) scale(${p.size / from.size})`;
  };
  const update = () => { if (stops) dot.style.transform = transformAt(window.scrollY); };

  function build() {
    animation?.cancel();
    animation = null;
    stops = null;
    dot.style.transform = '';
    setHold();
    // While the intro has the sentence split into lines, it isn't on the page
    if (!dot.isConnected || getComputedStyle(navDot).display === 'none') return;
    const r = dot.getBoundingClientRect();
    from = { x: r.left + r.width / 2, y: r.top + r.height / 2 + moved(window.scrollY), size: r.width };
    const l = link.getBoundingClientRect();
    const end = { x: l.left - GAP + SIZE / 2, y: l.top + l.height / 2, size: SIZE };
    const strip = link.closest('.nav-bar').getBoundingClientRect().bottom - STRIP;
    const distance = landing();
    const column = document.querySelector('.hero__intro').getBoundingClientRect().right;
    const margin = Math.max(from.x, Math.min(
      column + CLEAR + from.size / 2,
      document.documentElement.clientWidth - from.size / 2 - 2,
    ));
    stops = [
      { ...from, at: 0 },
      { ...from, x: margin, y: from.y - moved(STEP), at: STEP }, // quick, so the links below don't catch up
      { x: margin, y: strip, size: SIZE, at: distance * (isPhone() ? UP_PHONE : UP) },
      { x: end.x, y: strip, size: SIZE, at: distance * ACROSS },
      { ...end, at: distance },
    ];

    if (!timeline) { update(); return; }
    const max = document.scrollingElement.scrollHeight - window.innerHeight;
    if (max <= distance) { stops = null; return; }
    const frames = samples(stops).map((s) => ({ offset: s / max, transform: transformAt(s) }));
    // Waits there, still in the window, until the nav's circle takes over
    frames.push({ offset: 1, transform: transformAt(max) });
    animation = dot.animate(frames, { timeline, fill: 'both' });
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
