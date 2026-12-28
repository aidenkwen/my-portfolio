// Screen recordings in the case studies and on the homepage cards: each plays, muted and looping, while
// it's on screen, and nothing downloads until it's close. With reduced motion
// they don't start on their own; they get the browser's play button instead.
// On a card, which is itself a link, they just stay on the preview image.
export function initClips() {
  const clips = [...document.querySelectorAll('video[data-clip]')];
  if (!clips.length) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Even the preview images wait (data-poster): the browser would otherwise
  // load all of them up front.
  const near = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      target.poster = target.dataset.poster;
      if (!reduced) target.preload = 'auto';
      near.unobserve(target);
    });
  }, { rootMargin: '600px 0px' });
  clips.forEach((clip) => near.observe(clip));

  const offerPlay = (clip) => { if (!clip.closest('a')) clip.controls = true; };

  if (reduced) {
    clips.forEach(offerPlay);
    return;
  }

  const onScreen = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      // Refused autoplay (low power mode on iPhones): offer the play button.
      if (isIntersecting) {
        target.play().catch((e) => { if (e.name === 'NotAllowedError') offerPlay(target); });
      } else {
        target.pause();
      }
    });
  }, { threshold: 0.35 });

  clips.forEach((clip) => onScreen.observe(clip));
}
