import { gsap } from 'gsap';
import { duration, ease, prefersReducedMotion } from './tokens.js';

// The user and business goals (event case study), joined by a bracket to
// the result. Played as a storyboard once the diagram scrolls into view:
//
//   0.00  user goal rises in, out of a soft blur
//   0.12  business goal follows
//   0.50  the bracket's two arms draw down and in, meeting in the middle
//   1.00  the stem drops from where they meet
//   1.15  the result settles in beneath it
const STORY = {
  goals: 0,
  goalStagger: 0.12,
  arms: 0.5,
  stem: 1.0,
  result: 1.15,
};

const ARM_HEIGHT = 32; // px from the goals down to the bracket's foot
const STEM = 16;       // px the stem drops below it
const RADIUS = 12;     // px, the bracket's corners (--radius-lg)

export function initGoals() {
  const goals = document.querySelector('.cs-goals');
  if (!goals) return;
  const items = [...goals.querySelectorAll('.cs-goals__pair > *')];
  const svg = goals.querySelector('.cs-goals__join');
  const result = goals.querySelector('.cs-goals__result');
  if (!svg || !result) return;
  const [left, right, stem] = svg.querySelectorAll('path');

  // The bracket runs from the middle of each column to the middle of the
  // diagram, sized to the real width so the corners stay round.
  function draw() {
    const w = svg.clientWidth;
    if (!w) return;
    const h = ARM_HEIGHT + STEM;
    const y = ARM_HEIGHT - 1; // keep the 2px stroke inside the box
    const x1 = w * 0.25;
    const x2 = w * 0.75;
    const cx = w / 2;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    left.setAttribute('d', `M${x1} 0 V${y - RADIUS} Q${x1} ${y} ${x1 + RADIUS} ${y} H${cx}`);
    right.setAttribute('d', `M${x2} 0 V${y - RADIUS} Q${x2} ${y} ${x2 - RADIUS} ${y} H${cx}`);
    stem.setAttribute('d', `M${cx} ${y} V${h}`);
  }
  draw();
  new ResizeObserver(draw).observe(svg);

  if (prefersReducedMotion()) return;

  // pathLength="1" on each path, so a dash of 1 is the whole line at any width.
  const lines = [left, right, stem];
  // Animated as attributes: as CSS the browser reports them in px, and
  // GSAP then jumps instead of drawing.
  gsap.set(lines, { attr: { 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 } });
  gsap.set([...items, result], { autoAlpha: 0 });

  const tl = gsap.timeline({ paused: true })
    .fromTo(items, { autoAlpha: 0, y: 10, filter: 'blur(4px)' }, {
      autoAlpha: 1, y: 0, filter: 'blur(0px)',
      duration: 0.6, ease: ease.out, stagger: STORY.goalStagger,
      clearProps: 'transform,filter',
    }, STORY.goals)
    .to([left, right], {
      attr: { 'stroke-dashoffset': 0 }, duration: duration.move, ease: 'power2.inOut',
    }, STORY.arms)
    .to(stem, {
      attr: { 'stroke-dashoffset': 0 }, duration: duration.base, ease: ease.soft,
    }, STORY.stem)
    .fromTo(result, { autoAlpha: 0, y: 8, scale: 0.98, filter: 'blur(6px)' }, {
      autoAlpha: 1, y: 0, scale: 1, filter: 'blur(0px)',
      duration: 0.6, ease: ease.out,
      clearProps: 'transform,filter',
    }, STORY.result);

  // Plays once the diagram is really on screen (its top past the lower
  // quarter of the window). An IntersectionObserver rather than a
  // ScrollTrigger: images above load in after this runs and push the diagram
  // down, and a trigger measured before then fires while it's still offscreen.
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    tl.play();
  }, { rootMargin: '0px 0px -25% 0px' });
  io.observe(goals);
}
