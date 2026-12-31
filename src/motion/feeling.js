// Stash: the line that shows how shopping feels draws itself once, when it's
// well on screen. It climbs to checkout, waits a beat, then splits in two.
// The steps are there from the start; the line fills each dot exactly as it gets
// there, and the two endings come in once it's done. With reduced motion the
// finished drawing is simply there.
const CLIMB = 1700;
const BEAT = 450;
const SPLIT = 1500;

const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t));
const part = (time, length) => ease(Math.min(1, Math.max(0, time / length)));

export function initFeeling() {
  const figure = document.querySelector('.cs-feeling');
  if (!figure || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // One drawing for wide screens and one for phones; both follow the same clock
  const drawings = [...figure.querySelectorAll('svg')].map((svg) => ({
    head: svg.querySelector('[data-head]'),
    drawn: svg.querySelector('.cs-feeling__drawn'),
    edge: svg.querySelector('[data-wash]'), // the fill's soft front edge
    fill: svg.querySelector('.cs-feeling__wash'),
    width: svg.viewBox.baseVal.width,
    checkout: Number(svg.dataset.checkout),
    points: [...svg.querySelectorAll('[data-at]')],
  }));

  const drawTo = (time) => {
    drawings.forEach(({ head, edge, width, checkout, points }) => {
      const split = part(time - CLIMB - BEAT, SPLIT);
      const x = checkout * part(time, CLIMB) + (width - checkout) * split;
      head.setAttribute('width', x + 10); // the clip starts 10 to the left, for the line's round end
      edge.setAttribute('transform', `translate(${x + Number(edge.dataset.wash) * split} 0)`); // and catches up by the end
      points.forEach((point) => {
        if (x >= Number(point.dataset.at) - 0.5) point.classList.add('is-in');
      });
    });
  };

  figure.classList.add('is-armed');
  drawings.forEach(({ head, drawn, edge, fill }) => {
    head.setAttribute('width', 0);
    drawn.setAttribute('clip-path', `url(#${head.parentNode.id})`);
    fill.setAttribute('mask', `url(#${edge.parentNode.id})`);
  });

  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    let start;
    const step = (now) => {
      start ??= now;
      drawTo(now - start);
      if (now - start < CLIMB + BEAT + SPLIT) requestAnimationFrame(step);
      else {
        drawings.forEach(({ drawn, fill }) => { drawn.removeAttribute('clip-path'); fill.removeAttribute('mask'); });
        figure.classList.add('is-done');
      }
    };
    requestAnimationFrame(step);
  }, { threshold: 0.6 });
  observer.observe(figure);
}
