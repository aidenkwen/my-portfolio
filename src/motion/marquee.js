import gsap from 'gsap';

export function initMarquee() {
  const track = document.querySelector('.marquee__track');
  if (!track) return;

  // Duplicate children so the loop is seamless
  const items = [...track.children];
  items.forEach((item) => {
    const clone = item.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    track.appendChild(clone);
  });

  // Measure half-width (original items) for seamless loop
  const halfWidth = track.scrollWidth / 2;

  // GSAP-driven infinite scroll
  const speed = { value: 1 };
  let x = 0;

  gsap.ticker.add(() => {
    x -= 1 * speed.value;
    if (x <= -halfWidth) x += halfWidth;
    gsap.set(track, { x });
  });

  // Smooth slow-down on hover (its caption comes from the cursor, cursor.js)
  track.addEventListener('mouseenter', () => {
    gsap.to(speed, { value: 0, duration: 0.4, ease: 'power2.out' });
  });

  track.addEventListener('mouseleave', () => {
    gsap.to(speed, { value: 1, duration: 0.4, ease: 'power2.out' });
  });
}
