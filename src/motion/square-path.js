// Paths for the circles that travel into the nav as the homepage scrolls. Like
// the circle in the case studies' contents, they only ever go straight up, down
// or sideways. A path is a list of stops, { at, x, y, size }: the scroll position
// it's reached at, then the circle's centre (in the window, not on the page,
// which is moving too) and its diameter.

// Mostly in step with the scroll, just softened at both ends of each leg: the
// hand on the scroll already eases it, and more makes it lurch midway.
const ease = (p) => (p + (1 - Math.cos(Math.PI * p)) / 2) / 2;
const STEPS = 12; // samples along each leg

export const STEP = 24;  // px of scroll before the period, and on phones the photo, heads up the page
const PHONE_PACE = 0.6;  // how much sooner the period lands on phones, to land with the photo

// How far along, 0 to 1, something is that changes between two scroll positions
export const progress = (scroll, start, end) => ease(Math.min(1, Math.max(0, (scroll - start) / (end - start))));

export function pointAt(stops, scroll) {
  if (scroll <= stops[0].at) return stops[0];
  const i = stops.findIndex((s) => s.at >= scroll);
  if (i < 0) return stops[stops.length - 1];
  const a = stops[i - 1];
  const b = stops[i];
  const k = ease((scroll - a.at) / (b.at - a.at || 1));
  const mix = (key) => a[key] + (b[key] - a[key]) * k;
  return { x: mix('x'), y: mix('y'), size: mix('size') };
}

// Every scroll position a scroll-driven animation needs a keyframe at. The
// corners are always among them, or the browser would cut across them.
export function samples(stops) {
  const list = [stops[0].at];
  for (let i = 1; i < stops.length; i++) {
    const from = stops[i - 1].at;
    for (let k = 1; k <= STEPS; k++) list.push(from + ((stops[i].at - from) * k) / STEPS);
  }
  return list;
}

const topOf = (el) => { let top = 0; for (; el; el = el.offsetParent) top += el.offsetTop; return top; };
export const isPhone = () => window.matchMedia('(max-width: 640px)').matches;

// The hero waits for the first `hold` px of scroll (.hero-hold in hero.css), so the
// headline isn't rising into the photo while it slides across. `moved` is how far
// the hero has gone up at a scroll position.
const HOLD_MAX = 180;
let hold = 0;
export const moved = (scroll) => Math.max(0, scroll - hold);

// These are worked out from the layout alone, so neither a reveal still moving
// things nor a phone's toolbar changes them.

// How far the hero goes up before the headline, just under the photo, reaches the
// nav: the photo has to be in its place by then
function headlineAtNav() {
  const hero = document.querySelector('.hero');
  const photo = document.querySelector('.hero__photo-wrap');
  let top = 0;
  for (let el = photo; el && el !== hero; el = el.offsetParent) top += el.offsetTop;
  const gap = parseFloat(getComputedStyle(photo).marginBottom) || 0;
  return top + photo.offsetHeight + gap - document.querySelector('.nav-bar').offsetHeight;
}

// How far the hero alone would go up before the first section is at the middle of
// the window
function firstSectionAtMiddle() {
  const hero = document.querySelector('.hero');
  const link = document.querySelector('.nav-bar__link');
  const section = link && document.querySelector(link.getAttribute('href'));
  return hero && section ? topOf(section) - hold - hero.offsetHeight / 2 : 0;
}

// Makes the hero wait just long enough for the photo to land with the period
export function setHold() {
  const next = isPhone() ? 0
    : Math.round(Math.min(HOLD_MAX, Math.max(0, firstSectionAtMiddle() - headlineAtNav())));
  if (next === hold) return;
  const before = hold;
  hold = next;
  document.querySelector('.hero-hold').style.setProperty('--hero-hold', `${next}px`);
  // Further down the page, stay at the same place in it
  if (window.scrollY > before && window.scrollY > next) window.scrollBy({ top: next - before, behavior: 'instant' });
}

// The scroll position at which the photo and the period are in their places in the
// nav, and the first link lights up (initNav in hero.js)
export function landing() {
  const middle = firstSectionAtMiddle();
  return Math.max(STEP * 4, Math.min(headlineAtNav() + hold, isPhone() ? middle * PHONE_PACE : middle));
}
