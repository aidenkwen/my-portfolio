// How the hero photo goes into the nav as the homepage scrolls (hero.js). It only ever
// goes straight up, down or sideways.

// The hero waits for the first px of scroll (--hero-hold in hero.css), while the
// photo shrinks and moves left. 0 if it stays put.
let hold = 0;
export const holdLength = () => hold;
export function setHold(px) {
  hold = Math.round(px);
  document.querySelector('.hero-hold').style.setProperty('--hero-hold', `${hold}px`);
}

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
