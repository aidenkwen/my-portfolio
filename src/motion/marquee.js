import gsap from 'gsap';

const SPEED = 60; // px per second, the same on 60Hz and 120Hz screens
const GLIDE = 0.35; // seconds: how long a throw takes to die down
const MAX = 4000;   // px per second, the fastest throw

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
  let drift = 0;    // px per second left over from a throw or a swipe
  let held = null;  // while the mouse has hold of the strip
  let over = false;
  let onScreen = true;
  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; }).observe(track);

  const setX = gsap.quickSetter(track, 'x', 'px');
  gsap.ticker.add((time, deltaMs) => {
    if (!onScreen || loop <= 0) return;
    // Time-based, and capped so a stalled frame doesn't lurch the strip
    const dt = Math.min(deltaMs, 50) / 1000;
    if (!held) {
      x += (drift - SPEED * speed.value) * dt;
      drift *= Math.exp(-dt / GLIDE);
    }
    x = gsap.utils.wrap(-loop, 0, x); // endless both ways
    setX(x);
  });

  const pace = (value) => gsap.to(speed, { value, duration: 0.4, ease: 'power2.out', overwrite: true });

  // Smooth slow-down on hover (its caption comes from the cursor, cursor.js).
  // Mouse only: a tap also sends "enter", but nothing sends "leave" until the
  // next tap elsewhere, so the strip stopped and stayed stopped.
  track.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse') return;
    over = true;
    pace(0);
  });

  track.addEventListener('pointerleave', () => {
    over = false;
    if (!held) pace(1);
  });

  // Grab it with the mouse and drag it either way; let go mid-move and it
  // glides on. The moves are followed on the window, so the drag carries on
  // past the strip's edges.
  track.addEventListener('dragstart', (e) => e.preventDefault()); // no ghost of the image
  track.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    e.preventDefault(); // no text selection
    held = { at: e.clientX, time: e.timeStamp };
    drift = 0;
    track.classList.add('is-held');
  });
  window.addEventListener('pointermove', (e) => {
    if (!held || e.pointerType !== 'mouse') return;
    if (!e.buttons) { release(e); return; } // let go somewhere we couldn't see
    const moved = e.clientX - held.at;
    const secs = Math.max(e.timeStamp - held.time, 1) / 1000;
    x += moved;
    drift += (moved / secs - drift) * Math.min(1, secs / 0.05); // smoothed over about 50ms
    held = { at: e.clientX, time: e.timeStamp };
  });
  function release(e) {
    if (!held) return;
    if (e.timeStamp - held.time > 80) drift = 0; // it had stopped before letting go
    drift = gsap.utils.clamp(-MAX, MAX, drift);
    held = null;
    track.classList.remove('is-held');
    if (!over) pace(1);
  }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);

  // A sideways swipe on a trackpad moves it too. Up and down still scrolls the page.
  track.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault(); // or the browser goes back a page
    drift = 0;
    x -= e.deltaX;
  }, { passive: false });
}
