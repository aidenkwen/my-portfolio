import { gsap } from 'gsap';

// A teal dot in place of the pointer, on every page, for mice and
// trackpads only. It's 20px, and shrinks to 14px over anything you can click (projects, links,
// interactive cards) or that reacts to the pointer (the artwork strip). Over text, it narrows into a thin upright bar, the
// same height as the dot and the same size over any text, like a text
// cursor, so it doesn't sit on top of the words. Over anything with data-cursor-text (the projects'
// "View project"), that text is wiped in beside it from the left, in teal
// with no background (a mask, not a fade); moving off wipes it back the way
// it came, right to left, into the dot. Over anything with data-cursor-icon
// (a screenshot you can enlarge), it splits into two right angles that slide to
// opposite corners, like an expand icon. They turn inward to close, and merge
// back into the dot on the way out.
const OFFSET = 18;   // px from the pointer to the label's left edge
const SHRUNK = 0.7;  // the dot's scale over something hoverable (20px → 14px)
const DOT = 20;      // px
const LINE = 3;      // px, how thick the corners are
const LINGER = 140;  // ms the corners stay after leaving, so a gap between two pictures doesn't merge them
const ARM = 9;       // px, the length of each side of a corner
const BAR = 2;       // px, the bar's width over text (its height is DOT)
// Anything clickable or hoverable: links, buttons, the hero photo, the animation cards,
// the artwork strip (all of it, so the dot doesn't pulse at the gaps between pieces)
// and the tooltips.
const HOVERABLE = '[data-cursor-text], a, button, [role="button"], label, select, .hero__photo, .card--rive, .marquee__track, .tooltip';
// Text fields keep the normal I-beam (cursor.css), so the dot hides over them.
const TEXT_FIELD = 'input:not([type="button"]):not([type="submit"]):not([type="checkbox"]):not([type="radio"]), textarea, [contenteditable="true"]';
// The teal circle in the nav, and the hero photo as it turns into it.
const TEAL = '.nav-bar__home, .hero__photo';
const TEAL_SCROLL = 24; // px scrolled before the hero photo counts (WAVE_SCROLL in motion/hero.js)
const TEXT = '[data-cursor-text]';
const CARRY = 'cursor-at'; // sessionStorage: the dot's place, for the next page
// The label is clipped from its right edge: wiping in moves that edge out to
// the right (left to right), wiping out pulls it back to the left.
const HIDDEN = 'inset(0% 100% 0% 0%)';
const SHOWN = 'inset(0% 0% 0% 0%)';

export function initCursor() {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const dot = document.createElement('div');
  dot.className = 'cursor';
  dot.innerHTML = '<svg class="cursor-corners" viewBox="-24 -24 48 48">'
    + '<path class="cursor-corners__edge" /><path /></svg>';
  const [edge, corners] = dot.querySelectorAll('path');
  const label = document.createElement('div');
  label.className = 'cursor-label';
  [dot, label].forEach((el) => {
    el.setAttribute('aria-hidden', 'true');
    document.body.appendChild(el);
  });
  document.documentElement.classList.add('has-cursor');

  const follow = reduced ? 0 : 0.18;
  const wipe = reduced ? 0 : 0.35;
  gsap.set(dot, { xPercent: -50, yPercent: -50 });
  gsap.set(label, { yPercent: -50, clipPath: HIDDEN });
  const moveTo = (el) => ({
    x: gsap.quickTo(el, 'x', { duration: follow, ease: 'power3.out' }),
    y: gsap.quickTo(el, 'y', { duration: follow, ease: 'power3.out' }),
  });
  const dotTo = moveTo(dot);
  const labelTo = moveTo(label);

  let shown = null; // the label's current text, or null when it's hidden
  let visible = false;
  let last = { x: 0, y: 0 };

  function show(html) {
    if (shown === html) return;
    const swapping = shown !== null;
    shown = html;
    const enter = () => {
      label.innerHTML = html;
      gsap.fromTo(label, { clipPath: HIDDEN }, {
        clipPath: SHOWN, duration: wipe, ease: 'power3.out', overwrite: 'auto',
      });
    };
    // Moving straight from one label to another: wipe the old one out (right
    // to left) first.
    if (swapping) {
      gsap.to(label, {
        clipPath: HIDDEN, duration: wipe * 0.5, ease: 'power2.in',
        overwrite: 'auto', onComplete: enter,
      });
    } else {
      enter();
    }
  }

  function hide() {
    if (shown === null) return;
    shown = null;
    gsap.to(label, {
      clipPath: HIDDEN, duration: wipe * 0.6, ease: 'power2.in', overwrite: 'auto',
    });
  }

  // The dot's shape: 'dot', 'small' (over something clickable), 'bar' (over
  // text), or 'expand' / 'close' (two corners).
  // The corners start as two zero-length lines at the center, as thick as the
  // dot is wide, which looks exactly like the dot. `split` takes them from there
  // (0) to the finished corners (1); `turn` spins each around to face in.
  const mark = { split: 0, turn: 0, size: DOT };
  function drawCorners() {
    const { split, turn, size } = mark;
    const mid = (5.5 + 2.5 * turn) * split; // from the center to the middle of each corner
    const half = (ARM / 2) * split;
    const angle = Math.PI * turn;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const at = (x, y, side) => `${(side * (mid + x * cos - y * sin)).toFixed(2)} ${(side * (-mid + x * sin + y * cos)).toFixed(2)}`;
    const d = [1, -1].map((side) => `M${at(-half, -half, side)}L${at(half, -half, side)}L${at(half, half, side)}`).join('');
    const line = LINE + (size - LINE) * (1 - split) ** 1.6;
    corners.setAttribute('d', d);
    corners.setAttribute('stroke-width', line);
    edge.setAttribute('d', d);
    edge.setAttribute('stroke-width', line + 2.5 * split);
  }

  let shape = 'dot';
  function setShape(next) {
    if (next === shape) return;
    shape = next;
    const bar = next === 'bar';
    const icon = next === 'expand' || next === 'close';
    if (icon) {
      if (!dot.classList.contains('is-corners')) {
        mark.size = dot.offsetWidth;
        mark.turn = next === 'close' ? 1 : 0;
        dot.classList.add('is-corners');
        drawCorners();
      }
      gsap.to(mark, {
        split: 1, size: DOT, turn: next === 'close' ? 1 : 0,
        duration: reduced ? 0 : 0.42, ease: 'power2.inOut', overwrite: true, onUpdate: drawCorners,
      });
    } else if (dot.classList.contains('is-corners')) {
      gsap.to(mark, {
        split: 0, duration: reduced ? 0 : 0.3, ease: 'power3.out', overwrite: true,
        onUpdate: drawCorners,
        onComplete: () => dot.classList.remove('is-corners'),
      });
    }
    gsap.to(dot, {
      width: bar ? BAR : DOT,
      scale: next === 'small' ? SHRUNK : 1,
      duration: reduced ? 0 : 0.25, ease: 'power3.out', overwrite: 'auto',
    });
  }

  // Is the pointer over actual words (not just the empty end of a line)?
  function overTextAt(x, y) {
    let node; let offset;
    if (document.caretPositionFromPoint) {
      const pos = document.caretPositionFromPoint(x, y);
      node = pos?.offsetNode; offset = pos?.offset;
    } else if (document.caretRangeFromPoint) {
      const range = document.caretRangeFromPoint(x, y);
      node = range?.startContainer; offset = range?.startOffset;
    }
    if (!node || node.nodeType !== Node.TEXT_NODE || !node.textContent.trim()) return false;
    const parent = node.parentElement;
    if (!parent || parent.closest('.cursor, .cursor-label')) return false;
    const range = document.createRange();
    range.setStart(node, Math.max(0, offset - 1));
    range.setEnd(node, Math.min(node.length, offset + 1));
    const box = range.getBoundingClientRect();
    return x >= box.left - 2 && x <= box.right + 2 && y >= box.top && y <= box.bottom;
  }

  let leaving = 0;
  let after = null; // the shape to take once the corners have lingered
  function shapeFor(next) {
    const cornered = shape === 'expand' || shape === 'close';
    if (!cornered || next === 'expand' || next === 'close') {
      clearTimeout(leaving);
      leaving = 0;
      setShape(next);
      return;
    }
    after = next;
    if (!leaving) leaving = setTimeout(() => { leaving = 0; setShape(after); }, LINGER);
  }

  let overField = false;
  function react(target, x = last.x, y = last.y) {
    const field = !!target?.closest?.(TEXT_FIELD);
    if (field !== overField) {
      overField = field;
      gsap.set(dot, { visibility: field ? 'hidden' : 'visible' });
    }
    const icon = target?.closest?.('[data-cursor-icon]');
    if (icon) {
      shapeFor(icon.dataset.cursorIcon);
    } else if (target?.closest?.(HOVERABLE)) {
      shapeFor('small');
    } else {
      shapeFor(overTextAt(x, y) ? 'bar' : 'dot');
    }
    const teal = target?.closest?.(TEAL);
    dot.classList.toggle('is-dark', !!teal && (!teal.matches('.hero__photo') || window.scrollY >= TEAL_SCROLL));
    const text = target?.closest?.(TEXT);
    if (text) show(text.dataset.cursorText);
    else hide();
  }

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    last = { x: e.clientX, y: e.clientY };
    if (!visible) {
      // First move: jump straight to the pointer rather than gliding in.
      gsap.set(dot, { x: e.clientX, y: e.clientY, visibility: 'visible' });
      gsap.set(label, { x: e.clientX + OFFSET, y: e.clientY, visibility: 'visible' });
      visible = true;
    }
    dotTo.x(e.clientX);
    dotTo.y(e.clientY);
    labelTo.x(e.clientX + OFFSET);
    labelTo.y(e.clientY);
    react(e.target, e.clientX, e.clientY);
  }, { passive: true });

  // The page can scroll under a still pointer, so check what's beneath it.
  const recheck = () => { if (visible) react(document.elementFromPoint(last.x, last.y)); };
  window.addEventListener('scroll', recheck, { passive: true });
  // A click can change the label (Enlarge becomes Close) or what's underneath.
  window.addEventListener('click', () => requestAnimationFrame(recheck));

  // Across a page change the dot stays where it is instead of vanishing
  // until the mouse next moves: its place is handed to the next page, which
  // shows it there straight away (transition.css keeps it out of the
  // crossfade).
  window.addEventListener('pageswap', () => {
    if (!visible) return;
    try { sessionStorage.setItem(CARRY, JSON.stringify(last)); } catch { /* private mode */ }
  });
  let carried = null;
  try {
    carried = JSON.parse(sessionStorage.getItem(CARRY));
    sessionStorage.removeItem(CARRY);
  } catch { /* nothing carried */ }
  if (Number.isFinite(carried?.x) && Number.isFinite(carried?.y)) {
    last = carried;
    gsap.set(dot, { x: last.x, y: last.y, visibility: 'visible' });
    gsap.set(label, { x: last.x + OFFSET, y: last.y, visibility: 'visible' });
    dotTo.x(last.x, last.x); dotTo.y(last.y, last.y);
    labelTo.x(last.x + OFFSET, last.x + OFFSET); labelTo.y(last.y, last.y);
    visible = true;
    // What's under it on this page, once it's laid out.
    requestAnimationFrame(() => react(document.elementFromPoint(last.x, last.y)));
  }

  document.documentElement.addEventListener('mouseleave', () => {
    visible = false;
    shown = null;
    gsap.set(label, { clipPath: HIDDEN });
    gsap.set([dot, label], { visibility: 'hidden' });
    dot.classList.remove('is-dark');
    overField = false;
  });
}
