import gsap from 'gsap';

const SPEED = 60; // px per second, the same on 60Hz and 120Hz screens

export function initMarquee() {
  const track = document.querySelector('.marquee__track');
  if (!track) return;

  // Duplicate children so the loop is seamless
  const items = [...track.children];
  const clones = items.map((item) => {
    const clone = item.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    track.appendChild(clone);
    return clone;
  });

  // One loop is the distance from the first piece to its copy (gap
  // included). Measured again whenever the pieces change size (images
  // arriving, a resize); measuring once at load, before the images were in,
  // put the wrap point in the wrong place and the strip jumped.
  let loop = 0;
  const measure = () => { loop = clones[0].offsetLeft - items[0].offsetLeft; };
  measure();
  new ResizeObserver(measure).observe(track);

  const speed = { value: 1 };
  let x = 0;
  let onScreen = true;
  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; }).observe(track);

  const setX = gsap.quickSetter(track, 'x', 'px');
  gsap.ticker.add((time, deltaMs) => {
    if (!onScreen || loop <= 0) return;
    // Time-based, and capped so a stalled frame doesn't lurch the strip
    x -= SPEED * Math.min(deltaMs, 50) / 1000 * speed.value;
    if (x <= -loop) x += loop;
    setX(x);
  });

  // Smooth slow-down on hover (its caption comes from the cursor, cursor.js).
  // Mouse only: a tap also sends "enter", but nothing sends "leave" until the
  // next tap elsewhere, so the strip stopped and stayed stopped.
  track.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse') return;
    gsap.to(speed, { value: 0, duration: 0.4, ease: 'power2.out' });
  });

  track.addEventListener('pointerleave', () => {
    gsap.to(speed, { value: 1, duration: 0.4, ease: 'power2.out' });
  });
}
