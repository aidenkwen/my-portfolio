// Stash: the line that shows how shopping feels draws itself once, when it's
// well on screen. With reduced motion it's simply there, already drawn.
export function initFeeling() {
  const figure = document.querySelector('.cs-feeling');
  if (!figure || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  figure.classList.add('is-armed');
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    figure.classList.add('is-drawn');
  }, { threshold: 0.6 });
  observer.observe(figure);
}
