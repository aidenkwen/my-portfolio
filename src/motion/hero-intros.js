import { gsap } from 'gsap';
import { ease } from './tokens.js';

// Hero entry animation ("sketch"): the photo fades up, each title rises from
// behind a line just under it, then the brackets draw and the labels appear.
// It ends in the resting state (everything visible, no transforms), so the
// hero → nav move doesn't depend on it.

function parts() {
  const hero = document.querySelector('.hero');
  return {
    profile: hero.querySelector('.hero__profile-slot .hero__profile'),
    items: [...hero.querySelectorAll('.hero__item')],
    titles: [...hero.querySelectorAll('.hero__title')],
    braces: [...hero.querySelectorAll('.hero__brace')],
    labels: [...hero.querySelectorAll('.hero__slot .hero__label')],
  };
}

export function playIntro({ delay = 0 } = {}) {
  const p = parts();
  const all = [p.profile, ...p.items, ...p.titles, ...p.braces, ...p.labels];
  gsap.killTweensOf(all);
  gsap.set(all, { clearProps: 'transform,opacity,clipPath' });
  gsap.set(p.items, { opacity: 1 });

  const tl = gsap.timeline({ delay, defaults: { ease: ease.out } });
  // The photo fades up into place, on the same ease as the titles
  tl.fromTo(p.profile, { opacity: 0, y: 16 },
    { opacity: 1, y: 0, duration: 0.9, ease: 'power4.out' })
    .fromTo(p.titles,
      { yPercent: 70, opacity: 0, clipPath: 'inset(-20% -5% 100% -5%)' },
      { yPercent: 0, opacity: 1, clipPath: 'inset(-20% -5% -20% -5%)', duration: 0.8, ease: 'power4.out', stagger: 0.1 },
      '-=0.45')
    // Brackets draw out from their middle tick, then the label appears.
    .fromTo(p.braces, { scaleX: 0 }, { scaleX: 1, duration: 0.5, ease: ease.inOut, stagger: 0.08 }, '-=0.35')
    .fromTo(p.labels, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.4, ease: ease.out, stagger: 0.08 }, '<0.25');

  // Leave nothing behind but the resting state.
  tl.eventCallback('onComplete', () => gsap.set(all, { clearProps: 'transform,clipPath' }));
  return tl;
}
