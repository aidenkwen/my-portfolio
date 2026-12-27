// Case studies, on phones: a thin teal bar along the top of the screen that
// fills from left to right as you read down the page. It's styled in
// case-study.css, which hides it above 768px.
export function initReadProgress() {
  const bar = document.createElement('div');
  bar.className = 'read-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);

  let frame = 0;
  function update() {
    frame = 0;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const done = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    bar.style.transform = `scaleX(${done})`;
  }
  const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  // Images and prototypes below can change the page's length as they load.
  new ResizeObserver(schedule).observe(document.body);
  update();
}
