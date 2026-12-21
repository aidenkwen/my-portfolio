// On the narrowest phones the nav links scroll sideways (nav.css). Mark which
// edges have more to scroll to, so the fade only shows where it means something.
export function initNavScroll() {
  const row = document.querySelector('.nav-bar__links');
  if (!row) return;
  const update = () => {
    const max = row.scrollWidth - row.clientWidth;
    row.toggleAttribute('data-more-left', max > 1 && row.scrollLeft > 1);
    row.toggleAttribute('data-more-right', max > 1 && row.scrollLeft < max - 1);
  };
  row.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  document.fonts?.ready.then(update);
  update();
}
