import './styles/tokens.css';
import './styles/base.css';
import './components/nav.css';
import './components/case-study.css';
import './components/zoom.css';
import './components/work.css';
import './components/transition.css';
import './components/cursor.css';
import { initBracketScroll, initLandscapeScroll } from './motion/case-study-scroll.js';
import { initTabletTilt } from './motion/tablet-tilt.js';
import { initFeeling } from './motion/feeling.js';
import { initGoals } from './motion/goals.js';
import { initSwaps } from './motion/swap.js';
import { initBeforeAfter } from './motion/before-after.js';
import { initCursor } from './motion/cursor.js';
import { initPhotoTransition } from './motion/photo-transition.js';
import { initNavScroll } from './motion/nav-scroll.js';
import { initPrefetch } from './motion/prefetch.js';
import { initClips } from './motion/clips.js';
import { initZoom } from './motion/zoom.js';
import { initReadProgress } from './motion/read-progress.js';
import { initTablePrototypes } from './prototypes/table-prototypes.js';

function initTimelineLine() {
  const timeline = document.querySelector('.timeline');
  if (!timeline) return;

  const dots = timeline.querySelectorAll('.timeline__dot');
  const line = timeline.querySelector('.timeline__line');
  if (dots.length < 2 || !line) return;

  function position() {
    const timelineRect = timeline.getBoundingClientRect();
    const firstDot = dots[0].getBoundingClientRect();
    const lastDot = dots[dots.length - 1].getBoundingClientRect();

    const top = firstDot.top + firstDot.height / 2 - timelineRect.top;
    const bottom = lastDot.top + lastDot.height / 2 - timelineRect.top;

    line.style.top = top + 'px';
    line.style.height = (bottom - top) + 'px';
  }

  requestAnimationFrame(position);
  window.addEventListener('resize', position);
}

// EPIC: the "I am a prospective..." dropdown opens and closes; the options
// are for show and do nothing when clicked.
function initCtaDemo() {
  const demo = document.querySelector('[data-cta-demo]');
  if (!demo) return;
  const trigger = demo.querySelector('[data-cta-trigger]');
  const list = demo.querySelector('[data-cta-list]');
  const setOpen = (open) => {
    list.classList.toggle('is-open', open);
    trigger.setAttribute('aria-expanded', String(open));
  };
  trigger.addEventListener('click', () => setOpen(!list.classList.contains('is-open')));
  document.addEventListener('click', (e) => { if (!demo.contains(e.target)) setOpen(false); });
  demo.addEventListener('keydown', (e) => { if (e.key === 'Escape') { setOpen(false); trigger.focus(); } });
}

// Glides to a section instead of jumping. Longer trips take a little longer
// (capped), on an ease-in-out so it starts and lands softly.
let glide = 0;
const glideEase = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function glideTo(section) {
  const margin = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
  const from = window.scrollY;
  const to = Math.max(0, Math.min(
    from + section.getBoundingClientRect().top - margin,
    document.documentElement.scrollHeight - window.innerHeight,
  ));
  history.replaceState(null, '', `#${section.id}`);
  cancelAnimationFrame(glide);

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || Math.abs(to - from) < 2) {
    window.scrollTo(0, to);
    return;
  }

  const duration = Math.min(1100, 450 + Math.abs(to - from) * 0.12);
  const start = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - start) / duration);
    window.scrollTo(0, from + (to - from) * glideEase(t));
    if (t < 1) glide = requestAnimationFrame(step);
  };
  glide = requestAnimationFrame(step);
}

// A wheel or touch during the glide hands control back straight away.
const stopGlide = () => cancelAnimationFrame(glide);
window.addEventListener('wheel', stopGlide, { passive: true });
window.addEventListener('touchstart', stopGlide, { passive: true });

function initToc() {
  const links = [...document.querySelectorAll('.cs-toc a')];
  if (!links.length) return;
  const sections = links.map((a) => document.getElementById(a.getAttribute('href').slice(1)));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let current = -1;
  let frame = 0;

  // The active chapter is the last one whose top has passed 30% down the
  // screen. It's worked out from the scroll position on every frame, so when
  // the page glides past several chapters the highlight sweeps through each.
  function show(at) {
    current = at;
    links.forEach((a, i) => {
      a.classList.toggle('is-active', i === at);
      // Each link steps back by its distance from the active chapter.
      a.style.setProperty('--depth', Math.abs(i - at));
      if (i === at) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }

  // The highlight walks one chapter at a time toward the target, so a long
  // jump still sweeps through every chapter in between rather than skipping.
  let target = -1;
  let stepTimer = 0;
  const STEP_MS = 70;

  function setActive(at) {
    target = at;
    if (current === -1 || reduced.matches) {
      show(at);
      return;
    }
    if (stepTimer || at === current) return;
    const step = () => {
      if (current === target) {
        stepTimer = 0;
        return;
      }
      show(current + Math.sign(target - current));
      stepTimer = setTimeout(step, STEP_MS);
    };
    step();
  }

  function update() {
    frame = 0;
    const line = window.innerHeight * 0.3;
    let at = 0;
    sections.forEach((section, i) => {
      if (section && section.getBoundingClientRect().top <= line) at = i;
    });
    setActive(at);
  }

  const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  update();

  links.forEach((a, i) => {
    a.addEventListener('click', (event) => {
      if (!sections[i]) return;
      event.preventDefault();
      glideTo(sections[i]);
    });
  });
}

// Phones have no side menu, so a small button in the corner skips to the
// final design. It shows once you start scrolling and leaves when you get there.
function initSkip() {
  const section = document.getElementById('final-design');
  if (!section) return;
  const skip = document.createElement('a');
  skip.className = 'cs-skip';
  skip.href = '#final-design';
  skip.textContent = 'Skip to final designs';
  document.body.append(skip);
  skip.addEventListener('click', (event) => {
    event.preventDefault();
    glideTo(section);
  });

  let frame = 0;
  const update = () => {
    frame = 0;
    const started = window.scrollY > window.innerHeight * 0.15;
    const ahead = section.getBoundingClientRect().top > window.innerHeight * 0.6;
    skip.classList.toggle('is-shown', started && ahead);
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  update();
}

function initStepsFocus() {
  const list = document.querySelector('.cs-steps');
  if (!list) return;
  const items = [...list.children];
  let frame = 0;

  function update() {
    frame = 0;
    const mid = window.innerHeight / 2;
    const listRect = list.getBoundingClientRect();
    // Only emphasize while the list is around the middle of the screen
    if (listRect.bottom < mid - 150 || listRect.top > mid + 150) {
      list.classList.remove('is-tracking');
      items.forEach((li) => li.classList.remove('is-current'));
      return;
    }
    let best = null;
    let bestDist = Infinity;
    items.forEach((li) => {
      const r = li.getBoundingClientRect();
      // 0 inside a step, so a tall one (with pictures) stays current throughout
      const d = Math.max(r.top - mid, mid - r.bottom, 0);
      if (d < bestDist) { bestDist = d; best = li; }
    });
    list.classList.add('is-tracking');
    items.forEach((li) => li.classList.toggle('is-current', li === best));
  }

  const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  update();
}

// Keeps a word's tooltip 16px inside the screen: it's centred on the word, then
// slid sideways if that would run it off an edge (--tip-shift, case-study.css).
function initTooltips() {
  const words = document.querySelectorAll('.tooltip');
  if (!words.length) return;
  const place = () => words.forEach((word) => {
    const tip = word.querySelector('.tooltip__tip');
    if (!tip) return;
    const box = word.getBoundingClientRect();
    const left = box.left + box.width / 2 - tip.offsetWidth / 2;
    const over = left + tip.offsetWidth - (document.documentElement.clientWidth - 16);
    const shift = left < 16 ? 16 - left : -Math.max(over, 0);
    tip.style.setProperty('--tip-shift', `${Math.round(shift)}px`);
    word.classList.add('is-placed');
  });
  place();
  window.addEventListener('resize', place);
  document.fonts?.ready.then(place);
}

// Modules run once the page is parsed, so this needn't wait for
// DOMContentLoaded; running now means the page's first frame (the one a
// page transition slides in) already has the reveal states set.
(() => {
  initPhotoTransition();
  initTablePrototypes();
  initStepsFocus();
  initTooltips();
  initToc();
  initSkip();
  initBracketScroll();
  initLandscapeScroll();
  initTabletTilt();
  initTimelineLine();
  initGoals();
  initFeeling();
  initSwaps();
  initBeforeAfter();
  initCtaDemo();
  initZoom();
  initCursor();
  initNavScroll();
  initPrefetch();
  initReadProgress();
  initClips();
})();
