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

// The browser would slide it diagonally. Make the moves it makes when the homepage
// scrolls (hero.js) instead: shrink down, go left, go up; and the reverse coming back.
function squareOff(e) {
  if (!e.viewTransition) return;
  e.viewTransition.ready.then(() => {
    const pseudo = `::view-transition-group(${NAME})`;
    const move = document.getAnimations().find((a) => a.effect?.pseudoElement === pseudo);
    if (!move) return;
    const style = getComputedStyle(document.documentElement, pseudo);
    const box = (k) => {
      const m = new DOMMatrixReadOnly(k.transform);
      const size = parseFloat(k.width);
      return { x: m.m41 + size / 2, y: m.m42 + size / 2, left: m.m41, size };
    };
    const a = box(move.effect.getKeyframes()[0]);
    move.pause(); // so the style below is read where it ends
    const time = move.currentTime;
    move.currentTime = move.effect.getComputedTiming().endTime;
    const b = box(style);
    move.currentTime = time;
    move.play();
    if (![a.x, a.y, a.size, b.x, b.y, b.size].every(Number.isFinite)) return;
    if (Math.abs(a.left - b.left) < 1 || Math.abs(a.y - b.y) < 1) return; // already straight
    const [nav, hero] = a.size < b.size ? [a, b] : [b, a];
    const small = { ...hero, y: hero.y + (hero.size - nav.size) / 2, size: nav.size };
    const corner = { ...small, x: nav.x };
    const across = Math.abs(hero.x - nav.x);
    const turn = SHRINK + (1 - SHRINK) * (across / (across + Math.abs(small.y - nav.y)));
    const frame = (p, offset) => ({
      offset,
      transform: `translate(${p.x - p.size / 2}px, ${p.y - p.size / 2}px)`,
      width: `${p.size}px`,
      height: `${p.size}px`,
      easing: 'cubic-bezier(0.65, 0, 0.35, 1)',
    });
    move.effect.setKeyframes(hero === a
      ? [frame(hero, 0), frame(small, SHRINK), frame(corner, turn), frame(nav, 1)]
      : [frame(nav, 0), frame(corner, 1 - turn), frame(small, 1 - SHRINK), frame(hero, 1)]);
    move.effect.updateTiming({ easing: 'linear' });
  }).catch(() => {}); // skipped: nothing to straighten
}

export function initPhotoTransition() {
  window.addEventListener('pageswap', namePhoto);
  window.addEventListener('pagereveal', namePhoto);
  window.addEventListener('pagereveal', squareOff);
}
