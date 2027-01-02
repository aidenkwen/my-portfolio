// During a page transition (transition.css) the profile photo moves between
// its two places instead of fading out in one and in at the other: the small
// photo in the nav grows into the big one at the top of the homepage, and
// shrinks back into the nav on the way to a case study.
//
// Whichever photo is on screen gets the shared view-transition-name, on the
// page being left (pageswap) and on the page arriving (pagereveal); the
// browser then animates the one into the other.
const NAME = 'profile-photo';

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
// scrolls (hero.js) instead: shrink down, go left, and go up into
// place; and the reverse coming back.
// It's one circle all the way: a plain teal one the size of the big photo, moved and scaled
// into place, with the drawing fading in or out on it. Left to itself the browser stretches
// and blends two pictures of it, a small and a big one, by changing their width and height,
// and iPhones flickered between circles of different sizes.
// Its places are worked out from where the browser puts the new one, which is always right,
// even where it counts from behind a phone's address bar.
// It's written as CSS before the new page's first frame: changing the browser's own
// animation once it has started is too late, and showed as a diagonal start and a jump.
const KEY = 'photo-place';
const SHRINK = 0.25; // the share of the time spent shrinking or growing
const TIME = 700; // ms
const FRAMES = 48;
const mix = (a, b, t) => a + (b - a) * t;
const inOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

function placeOf(el) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, size: r.width };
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
  if (Math.abs(a.size - b.size) < 1) return; // the same place
  const [nav, hero] = a.size < b.size ? [a, b] : [b, a];
  const small = { x: hero.x, y: hero.y + (hero.size - nav.size) / 2, size: nav.size };
  const corner = { ...small, x: nav.x };
  const across = Math.abs(hero.x - nav.x);
  const turn = SHRINK + (1 - SHRINK) * Math.max(0.2, across / (across + small.y - nav.y));
  const steps = [0, SHRINK, turn, 1]; // the share of the time at which each move ends
  const stops = [hero, small, corner, nav];
  // Where it is on the way from hero to nav, at a share of the time
  const along = (t) => {
    const leg = t < SHRINK ? 0 : t < turn ? 1 : 2;
    const k = inOut((t - steps[leg]) / (steps[leg + 1] - steps[leg]));
    const [p, q] = [stops[leg], stops[leg + 1]];
    return { x: mix(p.x, q.x, k), y: mix(p.y, q.y, k), size: mix(p.size, q.size, k) };
  };
  const frames = Array.from({ length: FRAMES + 1 }, (_, i) => {
    const t = i / FRAMES;
    const p = along(hero === a ? t : 1 - t);
    const left = p.x - p.size / 2 - (b.x - b.size / 2);
    const top = p.y - p.size / 2 - (b.y - b.size / 2);
    return `${(t * 100).toFixed(3)}% { transform: translate(${left.toFixed(2)}px, ${top.toFixed(2)}px) scale(${(p.size / hero.size).toFixed(5)}); }`;
  });
  const arriving = hero === b;
  const [drawn, plain] = arriving ? ['new', 'old'] : ['old', 'new'];
  const path = document.createElement('style');
  path.id = 'photo-path';
  path.textContent = `@keyframes photo-path { ${frames.join(' ')} }
    @keyframes photo-drawing { from { opacity: 0; } to { opacity: 1; } }
    ::view-transition-group(${NAME}) { animation: none; }
    ::view-transition-image-pair(${NAME}) {
      inset: 0 auto auto 0; width: ${hero.size}px; height: ${hero.size}px;
      border-radius: 50%; background: ${getComputedStyle(el).backgroundColor};
      transform-origin: 0 0; animation: photo-path ${TIME}ms linear both;
    }
    ::view-transition-${plain}(${NAME}) { display: none; }
    ::view-transition-${drawn}(${NAME}) {
      mix-blend-mode: normal;
      animation: photo-drawing ${TIME * SHRINK}ms linear ${arriving ? TIME * (1 - SHRINK) : 0}ms both ${arriving ? 'normal' : 'reverse'};
    }`;
  document.head.append(path);
  e.viewTransition.finished.finally(() => path.remove());
}

export function initPhotoTransition() {
  window.addEventListener('pageswap', leave);
  window.addEventListener('pageswap', namePhoto);
  window.addEventListener('pagereveal', namePhoto);
  window.addEventListener('pagereveal', squareOff);
}
