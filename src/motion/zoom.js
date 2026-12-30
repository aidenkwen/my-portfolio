// Click a screenshot or screen recording in a case study and it grows to fill
// the screen; click again, press Escape or scroll on and it goes back. It's the
// same element scaled up in place, so a recording keeps playing as it grows.
const EDGE = 40;    // px kept clear around it
const WORTH = 1.15; // it has to grow at least this much (on phones it's already full width)
const AWAY = 40;    // px of scrolling that puts it back

export function initZoom() {
  const items = [...document.querySelectorAll('.cs-clip > :is(video, img), .cs-before-after__frame')];
  if (!items.length) return;

  const shade = document.createElement('div');
  shade.className = 'zoom-shade';
  shade.dataset.cursorText = 'Close';
  document.body.append(shade);

  let open = null;
  let from = 0;
  let clicked = false; // opened with the mouse, so no focus ring once it's closed

  // How far to move and grow, from where it sits on the page
  const place = (el) => {
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const rect = el.getBoundingClientRect();
    const now = new DOMMatrix(getComputedStyle(el).transform); // it may still be on its way back
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    return {
      scale: Math.min((vw - EDGE * 2) / w, (vh - EDGE * 2) / h),
      x: vw / 2 - (rect.left + rect.width / 2 - now.e),
      y: vh / 2 - (rect.top + rect.height / 2 - now.f),
    };
  };

  const close = () => {
    if (!open) return;
    const el = open;
    open = null;
    if (clicked) el.blur();
    el.classList.remove('is-open');
    el.dataset.cursorText = 'Enlarge';
    shade.classList.remove('is-open');
    // It stays above the page until it's back in its place
    const done = () => { if (open !== el) el.classList.remove('is-zoomed'); };
    const moving = el.getAnimations().filter((a) => a.transitionProperty === 'transform');
    Promise.allSettled(moving.map((a) => a.finished)).then(done);
  };

  const enlarge = (el) => {
    const { scale, x, y } = place(el);
    if (scale < WORTH) return;
    open = el;
    from = window.scrollY;
    el.style.setProperty('--zoom', scale);
    el.style.setProperty('--zoom-x', `${x}px`);
    el.style.setProperty('--zoom-y', `${y}px`);
    el.classList.add('is-zoomed', 'is-open');
    el.dataset.cursorText = 'Close';
    shade.classList.add('is-open');
  };

  const toggle = (el) => { if (open) close(); else enlarge(el); };

  // Only offered where there's room for it to grow
  const offer = () => items.forEach((el) => {
    if (el === open) return;
    const can = place(el).scale >= WORTH;
    el.classList.toggle('can-zoom', can);
    if (can) {
      el.tabIndex = 0;
      el.dataset.cursorText = 'Enlarge';
    } else {
      el.removeAttribute('tabindex');
      delete el.dataset.cursorText;
    }
  });

  items.forEach((el) => {
    el.addEventListener('click', () => {
      if (el.controls) return; // its own play button needs the click
      clicked = true;
      toggle(el);
    });
    el.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      clicked = false;
      toggle(el);
    });
  });
  shade.addEventListener('click', close);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' || e.key === 'Tab') close(); });
  window.addEventListener('scroll', () => { if (Math.abs(window.scrollY - from) > AWAY) close(); }, { passive: true });
  window.addEventListener('resize', () => { close(); offer(); });
  offer();
  window.addEventListener('load', offer);
}
