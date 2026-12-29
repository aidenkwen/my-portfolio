import { prefersReducedMotion } from './tokens.js';

// A clip of something happening in the old version, the same moment in the new
// one, and a Before / After switch under them. Once it's all in view the clip
// plays, then a line sweeps across to the new version. After can't be clicked
// until then. The clip plays only that once and rests on its last frame, so the
// switch just sweeps between the two.
const LOOK = 1800; // ms on Before when the clip can't play

export function initBeforeAfter() {
  document.querySelectorAll('[data-before-after]').forEach((figure) => {
    const video = figure.querySelector('video');
    const buttons = [...figure.querySelectorAll('button')];
    const show = (at) => {
      figure.dataset.beforeAfter = at ? 'after' : 'before';
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === at)));
    };
    buttons.forEach((button, i) => button.addEventListener('click', () => show(i)));

    if (prefersReducedMotion()) return; // the poster is how the clip ends
    const after = buttons[1];
    const end = video.poster;
    after.disabled = true;
    const finish = () => {
      if (!after.disabled) return;
      after.disabled = false;
      show(1);
    };
    const giveUp = () => {
      video.poster = end;
      setTimeout(finish, LOOK);
    };
    video.addEventListener('ended', finish);
    video.addEventListener('error', giveUp);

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
      video.play().catch(giveUp);
    }, { threshold: 0.95 });
    seen.observe(figure);
  });
}
