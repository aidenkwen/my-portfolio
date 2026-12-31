// Stash: the graphic of how shopping feels plays once, when it's well on screen.
// Regular shopping goes first, in gray: up to checkout, a crash right after,
// a small lift when the package arrives, then steadily down. After a moment to
// read it, Stash draws over the same climb and keeps going up, until the savings
// goal is reached.
// The steps are there from the start, and each line fills their dots as it gets
// to them. With reduced motion the finished drawing is simply there.
const REGULAR = 2300;
const READ = 1300;
const STASH = 2100;

const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t));
const part = (time, length) => ease(Math.min(1, Math.max(0, time / length)));

export function initFeeling() {
  const figure = document.querySelector('.cs-feeling');
  if (!figure || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // One drawing for wide screens and one for phones; both follow the same clock
  const drawings = [...figure.querySelectorAll('svg')].map((svg) => ({
    width: svg.viewBox.baseVal.width,
    steps: [...svg.querySelectorAll('[data-at]')],
    before: svg.querySelector('.cs-feeling__before'),
    lines: ['regular', 'stash'].map((name) => {
      const group = svg.querySelector(`[data-line="${name}"]`);
      return {
        group,
        fill: group.querySelector('.cs-feeling__wash'),
        head: svg.querySelector(`[data-head="${name}"]`),
        edge: svg.querySelector(`[data-wash="${name}"]`), // the fill's soft front edge
      };
    }),
  }));

  const drawTo = (time) => {
    const progress = [part(time, REGULAR), part(time - REGULAR - READ, STASH)];
    drawings.forEach(({ width, steps, before, lines }) => {
      lines.forEach(({ head, edge }, i) => {
        const x = width * progress[i];
        head.setAttribute('width', x ? x + 10 : 0); // the clip starts 10 to the left, for the line's round end
        edge.setAttribute('transform', `translate(${x + Number(edge.dataset.soft) * progress[i]} 0)`); // catches up by the end
        steps.forEach((step) => {
          if (progress[i] && x >= Number(step.dataset.at) - 0.5) step.classList.add(i ? 'is-stash' : 'is-regular');
        });
      });
      before.style.opacity = 1 - progress[1]; // the gray climb gives way to Stash's
    });
    if (time >= REGULAR) figure.classList.add('is-regular-done');
  };

  figure.classList.add('is-armed');
  drawings.forEach(({ lines }) => lines.forEach(({ group, fill, head, edge }) => {
    head.setAttribute('width', 0);
    group.setAttribute('clip-path', `url(#${head.parentNode.id})`);
    fill.setAttribute('mask', `url(#${edge.parentNode.id})`);
  }));

  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    let start;
    const step = (now) => {
      start ??= now;
      drawTo(now - start);
      if (now - start < REGULAR + READ + STASH) requestAnimationFrame(step);
      else {
        drawings.forEach(({ lines }) => lines.forEach(({ group, fill }) => { group.removeAttribute('clip-path'); fill.removeAttribute('mask'); }));
        figure.classList.add('is-stash-done');
      }
    };
    requestAnimationFrame(step);
  }, { threshold: 0.6 });
  observer.observe(figure);
}
