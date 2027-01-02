import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// Load and scroll reveals for the homepage.
//
// Hero: the photo appears large and alone in the middle of the screen, then
// shrinks into its place; then each line of the sentence rises into place from behind a mask
// (as if set in a slot), with a soft fade, one after another, and the nav
// links fade in. Then hero.js draws the blank line and starts writing, at
// HERO_TEXT_IN.
//
// Below the hero: headings, cards, the artwork strip and the About section
// rise a little and fade in once, as they come on screen, staggered when
// several arrive together.

const START = 0.25;       // once the page transition has mostly settled
const LINE_RISE = 1.1;    // seconds for a line to rise into place
const LINE_STAGGER = 0.12;
const EASE = 'expo.out';  // fast start, long gentle settle

// The intro: the drawing appears large, alone in the middle of the screen,
// turns into the real photo, then shrinks as it glides to its place above the
// headline, and turns back into the drawing as it settles there (a hint that
// it can be hovered). The rest of the hero follows.
const PHOTO_IN = 0.6;     // seconds for the photo to appear
// The two sweeps (played by hero.js). Hovering the photo plays the same ones,
// so both use these times.
export const WAVE_IN = 0.65;  // seconds to turn into the photo…
export const WAVE_OUT = 0.55; // …and back into the drawing
const PHOTO_BEAT = 0.2;   // seconds it stays the photo before setting off
const PHOTO_HOLD = WAVE_IN + PHOTO_BEAT; // seconds it waits in the middle
const PHOTO_MOVE = 1.1;   // seconds to glide into place
const SETTLE = 0.2;       // the sweep back starts this long before the glide ends, as it slows to a stop
const PHOTO_BIG = 0.5;    // its size in the middle, as a share of the window's shorter side…
const PHOTO_BIG_MAX = 400; // …and at most this many px
// The headline starts rising as the photo settles.
const LINES_START = START + PHOTO_IN + PHOTO_HOLD + PHOTO_MOVE - 0.25;

// When the hero text has mostly settled; hero.js starts the blank line here.
export const HERO_TEXT_IN = LINES_START + LINE_STAGGER * 2 + LINE_RISE * 0.55;

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// If the visitor starts scrolling while the intro is still playing, the rest
// of it plays this many times faster, so the page below isn't held up.
// hero.js listens for HURRY to start the blank line straight away too.
const HURRY_SPEED = 5;
export const HURRY = 'hero:hurry';
let hurried = false;
export const wasHurried = () => hurried;
// Arrived from another page of the site, so there's no intro (see below).
let returning = false;
export const isReturning = () => returning;

// Whatever below the hero is already on screen when the intro plays (on a
// phone, the toolbar decides whether the next heading peeks in) waits for
// the intro, rather than fading in at once, underneath it, and seeming to
// have been there all along. Scrolling (hurry) lets it go straight away.
let held = [];
let holding = false;
function releaseHeld() {
  if (!holding) return;
  holding = false;
  held.forEach((run) => run());
  held = [];
}

// On a reload the browser puts the page back where it was scrolled to, which
// also sends a scroll event. That isn't the visitor scrolling, and used to
// cut the intro short. If the hero is still mostly in view, the page goes
// to the top instead and the intro plays in full; further down, the page
// stays where it was. Over at the first input, or soon after loading.
const RESTORE_TO_TOP = 0.5; // share of the window's height
let restoring = false;
function watchForRestore() {
  restoring = true;
  const inputs = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
  const stop = () => {
    restoring = false;
    inputs.forEach((t) => window.removeEventListener(t, stop, true));
  };
  inputs.forEach((t) => window.addEventListener(t, stop, { capture: true, passive: true }));
  const loaded = () => setTimeout(stop, 100);
  if (document.readyState === 'complete') loaded();
  else window.addEventListener('load', loaded, { once: true });
}
// True if the scroll was the browser's own, and has been undone.
function undoRestore() {
  if (!restoring || location.hash || window.scrollY > window.innerHeight * RESTORE_TO_TOP) return false;
  if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'instant' });
  return true;
}

// The intro is about the photo turning from the drawing into the real one, so
// it waits for both pictures as well as the fonts. On a first visit they could
// otherwise arrive after their moment, and the sweep was silently skipped. Not
// forever, though: a very slow connection gets the page without them, and
// scrolling ends the wait.
const PHOTO_WAIT = 4000; // ms, at most
function photosReady() {
  const drawing = document.querySelector('.hero__photo img');
  const canvas = document.querySelector('.hero__photo canvas');
  if (!drawing || !canvas) return Promise.resolve();
  const photo = new Image();
  photo.src = canvas.dataset.src;
  return Promise.race([
    Promise.allSettled([drawing.decode(), photo.decode()]),
    new Promise((resolve) => { setTimeout(resolve, PHOTO_WAIT); }),
    new Promise((resolve) => { document.addEventListener(HURRY, resolve, { once: true }); }),
  ]);
}

// Resolves when the intro starts; hero.js times the blank line from it.
let startIntro;
export const introStarted = new Promise((resolve) => { startIntro = resolve; });

// A hand resting on a trackpad sends scrolls of a pixel or two, and one of those
// used to cancel the whole intro, most easily on a first visit, while the page
// was still loading. So the page holds still until a scroll adds up to a real one.
const NUDGE = 60;       // px of scrolling, in one go, that counts as meaning it
const NUDGE_GAP = 250;  // ms without any that ends one go
function listenForHurry(onHurry) {
  let scrolled = 0;
  let lastWheel = 0;
  const keys = new Set(['ArrowDown', 'PageDown', 'End', ' ', 'Space']);
  const events = ['wheel', 'touchmove', 'keydown', 'scroll'];
  function hurry(e) {
    if (e.type === 'keydown' && !keys.has(e.key)) return;
    if (e.type === 'scroll' && (window.scrollY < 4 || undoRestore())) return;
    if (e.type === 'wheel') {
      if (e.deltaY <= 0 || e.ctrlKey) return; // up, or a pinch to zoom
      if (e.timeStamp - lastWheel > NUDGE_GAP) scrolled = 0;
      lastWheel = e.timeStamp;
      scrolled += e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1);
      if (scrolled < NUDGE) { if (e.cancelable) e.preventDefault(); return; }
    }
    events.forEach((t) => window.removeEventListener(t, hurry));
    hurried = true;
    onHurry();
    document.dispatchEvent(new Event(HURRY));
  }
  events.forEach((t) => window.addEventListener(t, hurry, { passive: t !== 'wheel' }));
  return () => events.forEach((t) => window.removeEventListener(t, hurry));
}

// Coming to the homepage from another page of the site (a case study, say),
// even if the visit started there: no
// intro, and what's on screen on arrival is already in place, so the page
// the transition slides in is the whole page, not an empty one that then
// builds itself again. Everything further down still reveals on scroll.
// A reload or a fresh visit plays the intro again: only arriving from
// another page of the site (a link, or Back) counts.
function isReturnVisit() {
  const type = performance.getEntriesByType('navigation')[0]?.type;
  if (type === 'back_forward') return true;
  if (type !== 'navigate') return false; // reload
  try {
    const from = new URL(document.referrer);
    return from.host === location.host && from.pathname !== location.pathname;
  } catch {
    return false; // no referrer: typed in, bookmark
  }
}

export function initReveal() {
  if (reducedMotion()) { startIntro(); return; }
  if (isReturnVisit()) {
    startIntro();
    // hero.js has the line already in place, and starts the writing soon after
    hurried = true;
    returning = true;
    requestAnimationFrame(() => document.dispatchEvent(new Event('hero:photo-in')));
    revealOnScroll({ skipOnScreen: true });
    return;
  }
  holding = true;
  watchForRestore();
  undoRestore();
  revealHero();
  revealOnScroll();
}

// Splits an element's text into one masked block per line, exactly as the
// browser has already laid it out, so the animated lines match the settled
// ones: it keeps text-wrap: balance and non-breaking spaces, which GSAP's
// SplitText measures its own way. Returns the lines and a revert().
function splitLines(el) {
  const original = [...el.childNodes];
  const period = el.querySelector('.hero__period');
  const words = el.textContent.trim().split(/ +/); // \u00a0 isn't split on
  el.innerHTML = '';
  const spans = words.map((word, i) => {
    const span = document.createElement('span');
    span.textContent = word;
    el.append(span, i < words.length - 1 ? ' ' : '');
    return span;
  });
  const rows = [];
  spans.forEach((span) => {
    const top = span.offsetTop;
    const row = rows.find((r) => Math.abs(r.top - top) < 2);
    if (row) row.words.push(span.textContent);
    else rows.push({ top, words: [span.textContent] });
  });
  el.innerHTML = '';
  const lines = rows.map((row) => {
    const mask = document.createElement('div');
    mask.style.overflow = 'hidden';
    const line = document.createElement('div');
    line.style.whiteSpace = 'nowrap';
    line.textContent = row.words.join(' ');
    // The period is a circle of its own (period-dot.js): a copy stands in for it
    if (period && row === rows[rows.length - 1]) {
      line.textContent = line.textContent.slice(0, -1);
      line.append(period.cloneNode(true));
    }
    mask.appendChild(line);
    el.appendChild(mask);
    return line;
  });
  return { lines, revert: () => { el.replaceChildren(...original); } };
}

function revealHero() {
  const first = document.querySelector('.hero__sentence');
  const rest = document.querySelector('.hero__rest');
  if (!first || !rest) { releaseHeld(); startIntro(); return; }
  const photo = document.querySelector('.hero__photo-wrap');
  const navLinks = document.querySelector('.nav-bar__links');
  const heroLinks = document.querySelector('.hero__links');

  // Hidden right away (same frame the page is shown), revealed once the
  // fonts are in, so the layout is final: the second line is split where it
  // really wraps, and the photo knows where its place is.
  gsap.set([first, rest, photo, navLinks, heroLinks].filter(Boolean), { autoAlpha: 0 });

  // Scrolling during the intro speeds up whatever is left of it (including
  // the wait for fonts and the start delay, if it hasn't begun yet).
  let intro = null;
  let photoTweens = [];
  let photoLanded = false;
  const photoIn = () => {
    if (photoLanded) return;
    photoLanded = true;
    document.dispatchEvent(new Event('hero:photo-in'));
  };
  // Scrolling while the photo is still gliding in from the middle of the
  // screen would have two animations fighting over it (this glide and the
  // scroll into the nav, hero.js), which looked janky on phones. So the
  // photo goes straight to its place, with a quick fade if it wasn't in yet.
  function settlePhoto() {
    if (!photo || photoLanded) return;
    photoTweens.forEach((t) => t.kill());
    gsap.set(photo, { x: 0, y: 0, scale: 1, clearProps: 'transform' });
    gsap.to(photo, { autoAlpha: 1, duration: 0.2, ease: 'power1.out' });
    photoIn();
  }
  const stopListening = listenForHurry(() => {
    settlePhoto();
    releaseHeld();
    if (!intro) return;
    if (intro.time() === 0) intro.delay(0).restart(); // still in its start delay
    intro.timeScale(HURRY_SPEED);
  });

  Promise.all([document.fonts.ready, photosReady()]).then(() => {
    startIntro();
    undoRestore(); // the photo is measured below, against the top of the page
    intro = gsap.timeline({ delay: hurried ? 0 : START, onComplete: stopListening });
    if (hurried) intro.timeScale(HURRY_SPEED);

    // 1. The photo, alone, in the middle of the screen; then into its place.
    if (photo && hurried) {
      settlePhoto();
    } else if (photo) {
      const r = photo.getBoundingClientRect();
      const toCentre = {
        x: window.innerWidth / 2 - (r.left + r.width / 2),
        y: window.innerHeight / 2 - (r.top + r.height / 2),
      };
      const big = Math.max(1, Math.min(PHOTO_BIG_MAX,
        Math.min(window.innerWidth, window.innerHeight) * PHOTO_BIG) / r.width);
      photoTweens = [
        gsap.fromTo(photo, { autoAlpha: 0, scale: big * 0.92, ...toCentre }, {
          autoAlpha: 1, scale: big, duration: PHOTO_IN, ease: 'power2.out',
        }),
        gsap.to(photo, {
          x: 0, y: 0, scale: 1, duration: PHOTO_MOVE, ease: 'power3.inOut',
          clearProps: 'transform',
          // hero.js measures the photo's place for the scroll into the nav.
          onComplete: photoIn,
        }),
      ];
      intro.add(photoTweens[0], 0).add(photoTweens[1], PHOTO_IN + PHOTO_HOLD);
      // It turns into the photo, and can be hovered, as soon as it has appeared (hero.js).
      // Neither matters if the intro was cut short and it's already in place.
      const tell = (name) => () => { if (!photoLanded) document.dispatchEvent(new Event(name)); };
      intro.call(tell('hero:photo-shown'), null, PHOTO_IN);
      intro.call(tell('hero:flash-over'), null, PHOTO_IN + PHOTO_HOLD + PHOTO_MOVE - SETTLE);
    }

    // 2. The headline rises in, line by line, as the photo settles. Each line
    // gets a mask wrapper of its own; they're removed afterwards, since they
    // would crop the handwriting's descenders.
    const mask = document.createElement('div');
    mask.style.overflow = 'hidden';
    first.before(mask);
    mask.appendChild(first);
    const split = splitLines(rest);
    gsap.set([first, rest], { autoAlpha: 1 });
    const lines = [first, ...split.lines];
    const at = LINES_START - START;
    intro
      .fromTo(lines, { yPercent: 105 },
        { yPercent: 0, duration: LINE_RISE, ease: EASE, stagger: LINE_STAGGER }, at)
      // The fade is over early, so the end of the move is all settle.
      .fromTo(lines, { opacity: 0 },
        { opacity: 1, duration: LINE_RISE * 0.45, ease: 'power1.out', stagger: LINE_STAGGER }, at)
      .call(() => {
        mask.replaceWith(first);
        split.revert();
        gsap.set(first, { clearProps: 'transform,opacity' });
        document.dispatchEvent(new Event('hero:text-in'));
      }, null, at + LINE_RISE + LINE_STAGGER * 2);

    // Below the hero, what's on screen comes in as the headline settles.
    intro.call(releaseHeld, null, at + LINE_RISE * 0.6);

    // 3. The nav links fade in with the headline.
    if (navLinks) {
      intro.fromTo(navLinks, { autoAlpha: 0 }, {
        autoAlpha: 1, duration: 0.6, ease: 'power1.out', clearProps: 'opacity,visibility',
      }, at);
    }

    // 4. The resume and LinkedIn links come last, once the headline has landed.
    if (heroLinks) {
      intro.fromTo(heroLinks, { autoAlpha: 0 }, {
        autoAlpha: 1, duration: 0.6, ease: 'power1.out', clearProps: 'opacity,visibility',
      }, at + LINE_RISE * 0.6);
    }
  });
}

// On screen at arrival: from the top of the window, or from the section a
// link points at (/#design), in case the browser hasn't scrolled to it yet.
function onScreenAtArrival(el) {
  const target = location.hash && document.getElementById(location.hash.slice(1));
  const top = target ? target.getBoundingClientRect().top + window.scrollY : window.scrollY;
  const r = el.getBoundingClientRect();
  const elTop = r.top + window.scrollY;
  return elTop < top + window.innerHeight && elTop + r.height > top;
}

function revealOnScroll({ skipOnScreen = false } = {}) {
  const groups = [
    '.section-heading',
    '.work',
    '.card',
    '.marquee',
    '.about__bio, .resume__row, .now__row',
  ];
  let items = gsap.utils.toArray(groups.join(','));
  if (skipOnScreen) items = items.filter((el) => !onScreenAtArrival(el));
  if (!items.length) return;

  gsap.set(items, { autoAlpha: 0, y: 24 });

  // On a fast scroll (px per second) items come in quicker and almost
  // together, so the page never sits empty while it catches up. Touch
  // screens get a much higher bar: an ordinary flick on a phone is past
  // 1500, so nearly everything there took the fast path and just appeared.
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const FAST_SCROLL = touch ? 6000 : 1500;

  ScrollTrigger.batch(items, {
    start: touch ? 'top 88%' : 'top 95%',
    once: true,
    onEnter: (batch, triggers) => {
      const fast = Math.abs(triggers[0]?.getVelocity() ?? 0) > FAST_SCROLL;
      const run = () => gsap.to(batch, {
        autoAlpha: 1,
        y: 0,
        duration: fast ? 0.35 : 0.7,
        ease: 'power3.out',
        stagger: fast ? 0.02 : 0.06,
        overwrite: true,
        clearProps: 'transform,opacity,visibility',
      });
      if (holding) held.push(run);
      else run();
    },
  });
}
