// During a page transition (transition.css) the profile photo moves between
// its two places instead of fading out in one and in at the other: the small
// photo in the nav grows into the big one at the top of the homepage, and
// shrinks back into the nav on the way to a case study.
//
// Whichever photo is on screen gets the shared view-transition-name, on the
// page being left (pageswap) and on the page arriving (pagereveal); the
// browser then animates the one into the other.
const NAME = 'profile-photo';
const SHRINK = 0.25; // the share of the move spent shrinking or growing

function photoOnScreen() {
  const hero = document.querySelector('.hero__photo');
  // At the top of the homepage it's the big photo; scrolled down, it has
  // docked into the nav (motion/hero.js).
  const el = hero && window.scrollY < 4 ? hero : document.querySelector('.nav-bar__photo');
  if (!el) return null;
  const shown = el.checkVisibility
    ? el.checkVisibility({ opacityProperty: true, visibilityProperty: true })
    : true;
  // Hidden, as at the start of the homepage intro: no photo to move.
  return shown ? el : null;
}

function namePhoto(e) {
  if (!e.viewTransition) return;
  const el = photoOnScreen();
  if (!el) return;
  el.style.viewTransitionName = NAME;
  e.viewTransition.finished.finally(() => { el.style.viewTransitionName = ''; });
}

// The browser would slide it diagonally. Give it the moves it makes when the homepage
// scrolls (hero.js) instead: shrink down, go left, go up; and the reverse coming back.
// They're written as CSS before the new page's first frame: changing the browser's own
// animation once it has started is too late, and showed as a diagonal start and a jump.
const KEY = 'photo-place';

function placeOf(el) {
  const r = el.getBoundingClientRect();
  return { left: r.left, x: r.left + r.width / 2, y: r.top + r.height / 2, size: r.width };
}

function leave() {
  const el = photoOnScreen();
  try {
    if (el) sessionStorage.setItem(KEY, JSON.stringify(placeOf(el)));
    else sessionStorage.removeItem(KEY);
  } catch { /* no storage: the browser's own slide */ }
}

function squareOff(e) {
  const style = document.getElementById('photo-path');
  style?.remove();
  if (!e.viewTransition) return;
  const el = photoOnScreen();
  let a = null;
  try { a = JSON.parse(sessionStorage.getItem(KEY)); } catch { /* as above */ }
  if (!el || !a) return;
  const b = placeOf(el);
  // The same place, or straight up and down already (phones)
  if (Math.abs(a.size - b.size) < 1 || Math.abs(a.left - b.left) < 1) return;
  const [nav, hero] = a.size < b.size ? [a, b] : [b, a];
  const small = { ...hero, y: hero.y + (hero.size - nav.size) / 2, size: nav.size };
  const corner = { ...small, x: nav.x };
  const across = Math.abs(hero.x - nav.x);
  const turn = SHRINK + (1 - SHRINK) * (across / (across + Math.abs(small.y - nav.y)));
  const frame = (p, at) => `${(at * 100).toFixed(2)}% { transform: translate(${p.x - p.size / 2}px, ${p.y - p.size / 2}px); width: ${p.size}px; height: ${p.size}px; }`;
  const frames = hero === a
    ? [frame(hero, 0), frame(small, SHRINK), frame(corner, turn), frame(nav, 1)]
    : [frame(nav, 0), frame(corner, 1 - turn), frame(small, 1 - SHRINK), frame(hero, 1)];
  const path = document.createElement('style');
  path.id = 'photo-path';
  path.textContent = `@keyframes photo-path { ${frames.join(' ')} }
    ::view-transition-group(${NAME}) { animation-name: photo-path; animation-timing-function: cubic-bezier(0.65, 0, 0.35, 1); animation-fill-mode: both; }`;
  document.head.append(path);
  e.viewTransition.finished.finally(() => path.remove());
}

export function initPhotoTransition() {
  window.addEventListener('pageswap', leave);
  window.addEventListener('pageswap', namePhoto);
  window.addEventListener('pagereveal', namePhoto);
  window.addEventListener('pagereveal', squareOff);
}
