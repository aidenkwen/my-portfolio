import { prefersReducedMotion } from './tokens.js';

// A clip of something happening in the old version, the same moment in the new
// one, and a Before / After switch under them. Once it's all in view the clip
// plays, then a line sweeps across to the new version. The clip plays only that
// once and rests on its last frame, so the switch just sweeps between the two.
// After clicked before that fades straight to how the clip ends, then sweeps.
const LOOK = 1800; // ms on Before when the clip can't play

export function initBeforeAfter() {
  document.querySelectorAll('[data-before-after]').forEach((figure) => {
    const video = figure.querySelector('video');
    const buttons = [...figure.querySelectorAll('button')];
    const still = prefersReducedMotion(); // the poster is how the clip ends
    const end = video.poster;
    let touched = false;
    const show = (at) => {
      figure.dataset.beforeAfter = at ? 'after' : 'before';
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === at)));
    };
    let started = still;
    let skipped = false;
    const start = () => {
      if (started) return;
      started = true;
      video.play().catch(() => {
        video.poster = end;
        setTimeout(finish, LOOK);
      });
    };
    const finish = () => { if (!touched) show(1); };
    buttons.forEach((button, i) => button.addEventListener('click', () => {
      const early = i === 1 && !still && !skipped && !video.ended;
      touched = true;
      figure.toggleAttribute('data-skipping', early); // holds the sweep for the fade
      if (early) {
        started = skipped = true;
        figure.querySelector('.cs-before-after__frame').style.backgroundImage = `url("${end}")`;
        figure.toggleAttribute('data-skipped', true);
        video.pause();
      }
      show(i);
      start(); // if it's not all in view yet
    }));

    if (still) return;
    video.addEventListener('ended', finish);

    // Fetched a little early, so it's ready by the time it's in view
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      video.poster = video.dataset.start;
      video.preload = 'auto';
      new Image().src = end;
    }, { rootMargin: '600px' });
    near.observe(figure);

    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      start();
    }, { threshold: 1 });
    seen.observe(figure);
  });
}
