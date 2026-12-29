import { prefersReducedMotion } from './tokens.js';

// A clip of something happening in the old version, the same moment in the new
// one, and a Before / After switch under them. Once it's all in view the clip
// plays, then a line sweeps across to the new version. Before sweeps back and
// plays the clip again; After sweeps across. The first click ends the show.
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
    const play = () => {
      video.currentTime = 0;
      return video.play();
    };
    buttons.forEach((button, i) => button.addEventListener('click', () => {
      touched = true;
      show(i);
      if (i === 0 && !still) play().catch(() => {});
    }));

    if (still) return;
    const finish = () => { if (!touched) show(1); };
    video.addEventListener('ended', finish);

    // Fetched a little early, so it's ready by the time it's in view
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      video.poster = video.dataset.start;
      video.preload = 'auto';
    }, { rootMargin: '600px' });
    near.observe(figure);

    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      if (touched) return;
      play().catch(() => {
        video.poster = end;
        setTimeout(finish, LOOK);
      });
    }, { threshold: 1 });
    seen.observe(figure);
  });
}
