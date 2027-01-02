// Shared by the two circles that go into the nav as the homepage scrolls: the hero
// photo (hero.js) and the sentence's period (period-dot.js). Like the circle in the
// case studies' contents, they only go straight up, down or sideways, and they go
// up at the speed of the text beside them.

// 0 to 1 between two scroll positions. Mostly in step with the scroll, just softened
// at both ends: the hand on the scroll already eases it.
const ease = (p) => (p + (1 - Math.cos(Math.PI * p)) / 2) / 2;
export const progress = (scroll, start, end) => ease(Math.min(1, Math.max(0, (scroll - start) / (end - start))));

// px of scroll over which both shrink to their size in the nav, before they move
export const SHRINK = 60;

// The hero waits for the first px of scroll (--hero-hold in hero.css), while its
// photo shrinks and slides across
export const holdLength = () => parseFloat(getComputedStyle(document.querySelector('.hero-hold')).getPropertyValue('--hero-hold')) || 0;

// Carried up with the text from `start` to `end`, slowing to a stop over the last
// bit. `gone` is how far the text has gone up; it arrives once that's
// start - end + settle.
export const carried = (start, end, settle) => (gone) => {
  const slows = start - end - settle;
  if (gone <= slows) return start - Math.max(0, gone);
  return end + settle * (1 - Math.min(1, (gone - slows) / (2 * settle))) ** 2;
};

// A scroll-driven animation's keyframes, one every few px of scroll up to `end`
export function scrollFrames(end, max, frameAt) {
  const count = Math.ceil(end / 4);
  const frames = Array.from({ length: count + 1 }, (_, i) => {
    const at = (end * i) / count;
    return { offset: at / max, ...frameAt(at) };
  });
  return [...frames, { offset: 1, ...frameAt(max) }];
}
