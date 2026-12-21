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

export function initPhotoTransition() {
  window.addEventListener('pageswap', namePhoto);
  window.addEventListener('pagereveal', namePhoto);
}
