import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Vara from 'vara';
import { HERO_TEXT_IN, HURRY, WAVE_IN, WAVE_OUT, introStarted, isReturning, wasHurried } from './reveal.js';

gsap.registerPlugin(ScrollTrigger);

// The blank line draws once the sentence has risen in (reveal.js); with
// reduced motion there's no reveal, so it starts almost at once.
const reducedMotionNow = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const ENTRY_DELAY = reducedMotionNow ? 0.1 : HERO_TEXT_IN;

// Handwriting. Vara.js turns each word into single-line strokes from this
// font (Satisfy, Apache 2.0); GSAP draws and erases them, which runs
// smoother than Vara's own 30fps animation.
const FONT_URL = '/fonts/satisfy-vara.json';
const FONT_SIZE = 112;        // px the strokes are built at (then sized in em)
const STROKE_WIDTH = 1.6;     // Vara units, scaled with the font
const LETTER_SPACING = -8;    // Vara px at FONT_SIZE; negative pulls letters together
const WORD_SCALE = 1.0;       // handwriting size relative to the sentence's font size
const LINE_GAP = 0.1;         // em between the letters and the line
const WRITE_PER_CHAR = 0.085; // seconds of writing per character…
const WRITE_MIN = 0.8;        // …but never quicker than this
// Pen speed along a stroke: slower round tight curves, at the start of a
// stroke (the pen getting going) and towards its end; a pause when the pen
// lifts between strokes. Distances are Vara units at FONT_SIZE.
const CURVE_DRAG = 9;         // how much a bend slows the pen (higher = slower)
const MIN_SPEED = 0.28;       // slowest the pen goes, as a share of full speed
const START_SPEED = 0.3;      // speed a stroke starts at…
const START_RAMP = 14;        // …reaching full speed over this distance
const END_SPEED = 0.55;       // speed a stroke ends at…
const END_RAMP = 10;          // …slowing over this distance
const STROKE_JITTER = 0.18;   // ± random change in speed from stroke to stroke
const LIFT_MIN = 0.05;        // seconds the pen is lifted between strokes…
const LIFT_PER_UNIT = 0.0006; // …plus this per unit it travels
const LIFT_JOINED = 2;        // strokes closer than this are treated as joined
const SPACE_PAUSE = 0.12;     // seconds for a space between words
const RETURN_WRITE = 0.6;     // seconds after arriving from another page that writing starts
const HOLD = 0.75;            // seconds a written word stays up
const ARTICLE = 0.45;         // seconds for "a" to become "an" and back (--duration-slower in hero.css)
const ERASE = 0.8;            // seconds to erase a word (both passes)
const ERASE_STROKE = 0.2;     // eraser stroke width, as a share of the word's height
const BLANK_EXTRA = 0.25;     // em of line beyond the word

export function initHeroAnimation() {
  initHandwriting();
  initPhotoDock();
  initPhotoPixels();
  initNav();
}

// ── Hero photo: glides into the nav as the page scrolls ──
//
// The photo above the headline heads in a straight line for the nav's photo,
// shrinking as it goes, and lands just as the headline reaches the nav. That's
// the most scroll it can have without the headline running into it; with less,
// it shot sideways. On the way the drawing fades, leaving the plain teal circle
// the nav has. Then it's hidden and the nav's circle shown in its place;
// scrolling back up reverses it. With reduced motion, both simply stay put.
const DRAWING_FADE = [0.2, 0.85]; // the share of the way over which it fades
// Landing at either end, it carries on past its place, then springs back: a
// little on a soft scroll, more the harder the scroll.
// Speeds are px of scroll per ms: the soft bounce by the first (less if barely
// moving), all of it by the second.
const OVERSHOOT_SPEED = [0.4, 5];
const OVERSHOOT_SOFT = 0.35; // the soft bounce, as a share of the hardest
// px past its place, at most: in the nav (12px of room above), and back in the
// hero, where it's bigger (the headline is close below).
const OVERSHOOT_NAV = { x: 26, y: 8 };
const OVERSHOOT_HERO = { x: 40, y: 12 };
const OVERSHOOT_TIME = 750;  // ms until it's still again
const OVERSHOOT_SWING = 480; // ms for one full swing, there and back
const OVERSHOOT_DAMP = 0.45; // how quickly the swing dies down (1 = no swing back)
let dockDistance = 0; // px of scroll until it's in the nav; 0 if it doesn't move

function initPhotoDock() {
  const photo = document.querySelector('.hero__photo');
  const navHome = document.querySelector('.nav-bar__home');
  if (!photo || !navHome) return;
  const drawing = photo.querySelector('img');
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let from = null; // the photo's own place on the page, untransformed
  let to = null;   // the nav photo's place in the window
  let distance = 1;
  let spring = null; // the overshoot, while it plays
  // Mostly in step with the scroll, just softened at both ends: the hand on
  // the scroll already eases it, and a stronger ease makes it lurch midway.
  const soften = gsap.parseEase('sine.inOut');
  const ease = (p) => (p + soften(p)) / 2;

  function measure() {
    spring?.cancel(); // or its place would be measured mid-swing
    photo.style.transform = '';
    const p = photo.getBoundingClientRect();
    // Leave out any move the intro (reveal.js) has on the wrapper right now.
    const shift = new DOMMatrixReadOnly(getComputedStyle(photo.parentElement).transform);
    // The wrapper scales about its centre, so work out from there.
    const size = p.width / shift.a;
    from = {
      top: p.top + p.height / 2 - size / 2 + window.scrollY - shift.m42,
      left: p.left + p.width / 2 - size / 2 - shift.m41,
      size,
    };
    const n = navHome.getBoundingClientRect();
    to = { top: n.top, left: n.left, size: n.width };
    // Until the headline, just under the photo, reaches the nav's lower edge.
    const gap = parseFloat(getComputedStyle(photo.parentElement).marginBottom) || 0;
    const navBottom = navHome.closest('.nav-bar').getBoundingClientRect().bottom;
    distance = Math.max(1, from.top + from.size + gap - navBottom);
    dockDistance = distance;
  }

  // Where the photo is drawn at a given scroll position: it starts in its own
  // place and ends exactly on the nav photo. Its position in the window (not on
  // the page, which is moving too) is what's eased, so the path is straight.
  function transformAt(scroll) {
    const t = ease(Math.min(1, Math.max(0, scroll / distance)));
    const x = (to.left - from.left) * t;
    const y = (to.top - from.top) * t + scroll; // + scroll: undoes the page's own move
    const scale = 1 + (to.size / from.size - 1) * t;
    return `translate(${x}px, ${y}px) scale(${scale})`;
  }

  // The overshoot: on along the photo's line, further the faster the scroll.
  // In the nav, the nav's own circle has taken over by now, so that's what
  // moves. It uses translate, which adds to the photo's scroll-driven transform.
  const circle = navHome.querySelector('.nav-bar__photo');
  function overshoot(el, speed, limit, direction) {
    const [soft, hard] = OVERSHOOT_SPEED;
    const force = speed < soft
      ? OVERSHOOT_SOFT * (speed / soft)
      : Math.min(1, OVERSHOOT_SOFT + (1 - OVERSHOOT_SOFT) * ((speed - soft) / (hard - soft)));
    if (!el || force <= 0) return;
    const dx = (to.left - from.left) * direction;
    const dy = (to.top - from.top) * direction;
    const reach = force * Math.min(limit.x / Math.abs(dx || 1e-6), limit.y / Math.abs(dy || 1e-6));
    // A damped spring, scaled so its first swing peaks at exactly 1.
    const w = (2 * Math.PI) / OVERSHOOT_SWING;
    const decay = (w * OVERSHOOT_DAMP) / Math.sqrt(1 - OVERSHOOT_DAMP ** 2);
    const swing = (ms) => Math.exp(-decay * ms) * Math.sin(w * ms);
    const peak = swing(Math.atan(w / decay) / w);
    const steps = 45;
    const frames = [];
    for (let k = 0; k <= steps; k++) {
      const s = k === steps ? 0 : (swing((k / steps) * OVERSHOOT_TIME) / peak) * reach;
      frames.push({ translate: `${dx * s}px ${dy * s}px` });
    }
    spring?.cancel();
    spring = el.animate(frames, { duration: OVERSHOOT_TIME });
  }

  // Speed is taken over the last few scroll events. A jump straight past (a
  // link, a reload) has no run-up, so it has no speed and doesn't overshoot.
  let lastScroll = window.scrollY;
  let runUp = [];
  window.addEventListener('scroll', () => {
    const now = performance.now();
    const y = window.scrollY;
    runUp = runUp.filter((s) => now - s.time < 80);
    const first = runUp[0];
    if (from && first) {
      const speed = (y - first.y) / Math.max(8, now - first.time);
      if (lastScroll < distance && y >= distance) {
        overshoot(circle, speed, OVERSHOOT_NAV, 1);
      } else if (lastScroll > 0 && y <= 0) {
        // The top of the page cuts the last step short, so the speed just
        // before it counts too.
        const last = runUp[runUp.length - 1];
        const before = (last.y - first.y) / Math.max(8, last.time - first.time);
        overshoot(photo, -Math.min(speed, before), OVERSHOOT_HERO, -1);
      }
    }
    runUp.push({ time: now, y });
    lastScroll = y;
  }, { passive: true });

  // Preferred: a scroll-driven animation. The browser moves the photo in
  // step with the scroll itself, so it can't trail the page by a frame the
  // way a scroll listener can on a fast scroll.
  if ('ScrollTimeline' in window) {
    const timeline = new ScrollTimeline({ source: document.scrollingElement, axis: 'block' });
    let animations = [];

    function build() {
      animations.forEach((a) => a.cancel());
      animations = [];
      measure();
      // The timeline runs over the whole page's scroll, so the dock is placed
      // as a share of it, and rebuilt whenever the page's height changes.
      const max = document.scrollingElement.scrollHeight - window.innerHeight;
      if (max <= distance) return;
      const end = distance / max;
      const steps = 24;
      const frames = [];
      for (let k = 0; k <= steps; k++) {
        const p = k / steps;
        frames.push({ offset: p * end, transform: transformAt(p * distance), opacity: 1 });
      }
      const last = frames[frames.length - 1].transform;
      // Once it lands, the photo hands over to the nav's own photo.
      frames.push({ offset: Math.min(1, end + 1e-4), transform: last, opacity: 0 });
      frames.push({ offset: 1, transform: last, opacity: 0 });
      const handover = [
        { offset: 0, opacity: 0 },
        { offset: end, opacity: 0 },
        { offset: Math.min(1, end + 1e-4), opacity: 1 },
        { offset: 1, opacity: 1 },
      ];
      animations = [
        photo.animate(frames, { timeline, fill: 'both' }),
        navHome.animate(handover, { timeline, fill: 'both' }),
        drawing.animate([
          { offset: 0, opacity: 1 },
          { offset: DRAWING_FADE[0] * end, opacity: 1 },
          { offset: DRAWING_FADE[1] * end, opacity: 0 },
          { offset: 1, opacity: 0 },
        ], { timeline, fill: 'both' }),
      ];
    }

    let queued = false;
    const rebuild = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; build(); });
    };
    // Phones fire resize whenever the address bar shows or hides mid-scroll;
    // rebuilding then made the photo jump, so only a change of width counts.
    let lastWidth = window.innerWidth;
    window.addEventListener('resize', () => {
      if (window.innerWidth === lastWidth) return;
      lastWidth = window.innerWidth;
      rebuild();
    });
    new ResizeObserver(rebuild).observe(document.body);
    // The intro (reveal.js) moves the photo in from the middle of the
    // screen; its place is only final once it lands.
    document.addEventListener('hero:photo-in', rebuild);
    build();
    return;
  }

  // Fallback (browsers without scroll-driven animations): follow the scroll.
  function update() {
    if (!from) measure();
    photo.style.transform = transformAt(window.scrollY);
    const [start, end] = DRAWING_FADE;
    drawing.style.opacity = 1 - Math.min(1, Math.max(0, (window.scrollY / distance - start) / (end - start)));
    const docked = window.scrollY >= distance;
    photo.style.visibility = docked ? 'hidden' : '';
    navHome.style.opacity = docked ? '' : '0';
  }
  window.addEventListener('scroll', update, { passive: true });
  let lastWidth = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth === lastWidth) return; // address bar, not a real resize
    lastWidth = window.innerWidth;
    measure(); update();
  });
  window.addEventListener('load', () => { measure(); update(); });
  document.addEventListener('hero:photo-in', () => { measure(); update(); });
  update();
}

// ── Hero photo: the drawing turns into the real photo, pixel by pixel ──
//
// With the mouse over the circle itself, a wave of pixels crosses the circle
// from the top left: each one pops in as a flat square, glints, then
// sharpens into its piece of the photo. Moving away runs the wave backwards,
// from wherever it had got to. On a touch screen, a tap turns it into the
// photo and another tap turns it back. Only near the top of the page: once it
// scrolls, it turns back into the drawing, to match the nav's photo it's
// about to become. The intro plays it once by itself, at the same speed, to
// show the photo can be hovered (reveal.js, where the speed is set).
const PIXELS = 36;         // pixels across the circle
const WAVE_WIDTH = 0.35;   // how much of the wave each pixel's change takes
const WAVE_RIPPLE = 0.07;  // how far the wavefront bends
const WAVE_SCATTER = 0.16; // how ragged it is: random delay per pixel
const PIXEL_GLINT = 0.65;  // how white a pixel flashes as it changes
const WAVE_SCROLL = 24;    // px scrolled before it turns back…
const WAVE_GONE = 0.75;    // …and the share of the way to the nav by which it must have

function initPhotoPixels() {
  const circle = document.querySelector('.hero__photo');
  const canvas = circle?.querySelector('canvas');
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const size = canvas.width;
  const cell = size / PIXELS;
  const wave = { p: 0 }; // 0 is the drawing, 1 the photo
  const photo = new Image();
  let cells = null;

  // Each pixel's place, flat colour, and when the wave reaches it (0 to 1).
  function build() {
    const small = document.createElement('canvas');
    small.width = small.height = PIXELS;
    const sctx = small.getContext('2d', { willReadFrequently: true });
    sctx.imageSmoothingQuality = 'high';
    sctx.drawImage(photo, 0, 0, PIXELS, PIXELS);
    const { data } = sctx.getImageData(0, 0, PIXELS, PIXELS);
    cells = [];
    for (let row = 0; row < PIXELS; row++) {
      for (let col = 0; col < PIXELS; col++) {
        const u = (col + 0.5) / PIXELS;
        const v = (row + 0.5) / PIXELS;
        if (Math.hypot(u - 0.5, v - 0.5) > 0.5 + 1 / PIXELS) continue; // outside the circle
        const i = (row * PIXELS + col) * 4;
        cells.push({
          x: col * cell,
          y: row * cell,
          rgb: [data[i], data[i + 1], data[i + 2]],
          at: u * 0.65 + v * 0.35
            + Math.sin((v - u) * Math.PI * 3) * WAVE_RIPPLE
            + Math.random() * WAVE_SCATTER,
        });
      }
    }
    const times = cells.map((c) => c.at);
    const min = Math.min(...times);
    const range = Math.max(...times) - min;
    cells.forEach((c) => { c.at = (c.at - min) / range; });
  }

  // How much of the photo the scroll allows. On a quick scroll the circle
  // reaches the nav before the wave has run back, and the photo would snap to
  // the nav's drawing; so the scroll itself pushes the wave back too.
  function scrollLimit() {
    if (!dockDistance) return 1;
    const gone = Math.max(WAVE_SCROLL + 1, dockDistance * WAVE_GONE);
    return 1 - Math.min(1, Math.max(0, (window.scrollY - WAVE_SCROLL) / (gone - WAVE_SCROLL)));
  }

  function draw() {
    ctx.clearRect(0, 0, size, size);
    const p = Math.min(wave.p, scrollLimit());
    if (!cells || p <= 0) return;
    if (p >= 1) { ctx.drawImage(photo, 0, 0, size, size); return; }
    const source = photo.naturalWidth / size;
    for (const { x, y, rgb, at } of cells) {
      const t = Math.min(1, (p * (1 + WAVE_WIDTH) - at) / WAVE_WIDTH);
      if (t <= 0) continue;
      // First half: the flat square grows to fill its place.
      const grow = Math.min(1, t * 2);
      const side = cell * grow;
      const inset = (cell - side) / 2;
      // Second half: the photo shows through as the square fades.
      const sharpen = Math.max(0, t * 2 - 1);
      if (sharpen > 0) {
        ctx.drawImage(photo, x * source, y * source, cell * source, cell * source, x, y, cell, cell);
      }
      if (sharpen < 1) {
        const glint = Math.sin(t * Math.PI) * PIXEL_GLINT;
        const [r, g, b] = rgb.map((c) => Math.round(c + (255 - c) * glint));
        ctx.globalAlpha = 1 - sharpen;
        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
        ctx.fillRect(x + inset, y + inset, side, side);
        ctx.globalAlpha = 1;
      }
    }
  }

  let hovering = false;
  let shown = false;
  let flashing = false; // the intro's own turn, with no mouse involved
  // Waits for the intro to have faded the photo in (reveal.js).
  let ready = reducedMotion;
  function update() {
    const show = Boolean(cells) && ready && (hovering || flashing) && window.scrollY < WAVE_SCROLL;
    if (show === shown) return;
    shown = show;
    const p = show ? 1 : 0;
    gsap.killTweensOf(wave);
    if (reducedMotion) { wave.p = p; draw(); return; }
    gsap.to(wave, {
      p,
      duration: (show ? WAVE_IN : WAVE_OUT) * Math.abs(p - wave.p),
      ease: 'sine.inOut',
      onUpdate: draw,
    });
  }
  const setHovering = (value) => (e) => {
    if (e.pointerType === 'touch') return;
    hovering = value;
    update();
  };
  circle.addEventListener('pointerenter', setHovering(true));
  circle.addEventListener('pointerleave', setHovering(false));
  // Touch has no hover, so a tap switches it. On click, not pointerdown, so
  // that starting a scroll on the circle doesn't set it off.
  let touched = false;
  circle.addEventListener('pointerdown', (e) => { touched = e.pointerType === 'touch'; });
  circle.addEventListener('click', () => {
    if (!touched) return;
    hovering = !hovering;
    update();
  });
  window.addEventListener('scroll', () => {
    // A tap is forgotten once the page scrolls: back at the top, it's the drawing.
    if (touched && window.scrollY >= WAVE_SCROLL) hovering = false;
    update();
    if (wave.p > 0) draw();
  }, { passive: true });
  document.addEventListener('hero:photo-shown', () => { ready = true; flashing = true; update(); });
  // With the mouse already on it, it stays the photo.
  document.addEventListener('hero:flash-over', () => { flashing = false; update(); });
  // In place; or there was no intro, or it was cut short, perhaps mid-flash.
  document.addEventListener('hero:photo-in', () => { ready = true; flashing = false; update(); });
  photo.onload = () => { build(); update(); };
  photo.src = canvas.dataset.src;
}

// ── Hero: write the blank, hold, erase, write the next word ──

// Tells the rest of the page the blank line is in, for anything that should
// wait for it (nothing does at the moment). Sent once, even if the
// handwriting fails to load.
const LINE_DRAWN = 'hero:line-drawn';
let lineDrawn = false;
function announceLineDrawn() {
  if (lineDrawn) return;
  lineDrawn = true;
  document.dispatchEvent(new Event(LINE_DRAWN));
}

function initHandwriting() {
  const blank = document.querySelector('.hero__blank');
  const line = document.querySelector('.hero__blank-line');
  if (!blank || !line) return;
  const words = blank.dataset.words.split('|');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // The line runs past the blank to the right edge of the sentence.
  const intro = blank.closest('.hero__intro');
  function fitLine() {
    if (!intro) return;
    const gap = intro.getBoundingClientRect().right - blank.getBoundingClientRect().right;
    line.style.right = `${-Math.max(0, gap)}px`;
  }
  window.addEventListener('resize', fitLine);

  // Arriving from another page, the line is part of the page that the
  // transition brings in: full length from the first frame, not drawn again.
  // Otherwise it's hidden until it's time to draw it.
  if (isReturning()) {
    fitLine();
    document.fonts.ready.then(fitLine);
  } else if (!reducedMotion) {
    gsap.set(line, { scaleX: 0 });
  }

  Promise.all([buildWords(blank, words), introStarted]).then(([built]) => {
    // The blank fits the longest word and never changes length.
    const widest = Math.max(...built.map((w) => w.widthEm));
    blank.style.width = `${widest + BLANK_EXTRA}em`;

    fitLine();

    let index = 0;
    // "a product designer" but "an illustrator": the n comes and goes with the word.
    const n = document.querySelector('.hero__n');
    const takesAn = (word) => /^[aeiou]/i.test(word.text);
    const setArticle = (word) => n?.classList.toggle('is-shown', takesAn(word));
    const showWord = (word) => built.forEach((w) => w.svg.classList.toggle('is-current', w === word));
    setArticle(built[0]);

    // Reduced motion: no writing, the words simply take turns.
    if (reducedMotion) {
      built.forEach((w) => gsap.set(w.paths, { opacity: 1, strokeDashoffset: 0 }));
      const step = () => {
        setArticle(built[index]);
        showWord(built[index]);
        index = (index + 1) % built.length;
      };
      step();
      setInterval(step, (HOLD + 1.5) * 1000);
      return;
    }

    let current = null;
    function cycle() {
      const word = built[index];
      index = (index + 1) % built.length;
      current = gsap.timeline({ onComplete: cycle });
      current
        .call(() => { resetStrokes(word); showWord(word); }, null, 0)
        .add(writeWord(word))
        .to({}, { duration: HOLD })
        .add(eraseWord(word))
        // While the blank is empty: on desktop the n moves the start of the line.
        .call(() => { showWord(null); setArticle(built[index]); })
        .to({}, { duration: takesAn(built[index]) === takesAn(word) ? 0.2 : ARTICLE });
    }

    // Don't keep writing while the hero is off screen.
    ScrollTrigger.create({
      trigger: '.hero',
      start: 'top bottom',
      end: 'bottom top',
      onToggle: ({ isActive }) => current?.paused(!isActive),
    });

    // The line is already there: just write, once the transition has settled.
    if (isReturning()) {
      announceLineDrawn();
      gsap.delayedCall(RETURN_WRITE, cycle);
      return;
    }

    // The line draws in first, then the first word is written on it.
    const lineIn = gsap.fromTo(line, { scaleX: 0 }, {
      scaleX: 1, duration: 0.6, ease: 'power3.inOut', delay: ENTRY_DELAY,
      onComplete: () => { announceLineDrawn(); cycle(); },
    });
    // Visitor scrolled during the intro: draw the line now, not after the wait.
    const hurryLine = () => { if (lineIn.progress() === 0) lineIn.delay(0).restart(); };
    if (wasHurried()) hurryLine();
    else document.addEventListener(HURRY, hurryLine, { once: true });
  }).catch(() => {
    // Font data didn't load: put the first word in the blank as plain text.
    blank.textContent = words[0];
    blank.style.width = 'auto';
    blank.style.height = 'auto';
    fitLine();
    announceLineDrawn();
  });
}

// Builds every word once as its own <svg class="hero__word">, cropped to its
// strokes, sized in em to match the sentence and placed so its letters sit on
// the line. Resolves when all are ready.
function buildWords(blank, words) {
  return Promise.all(words.map((text, i) => new Promise((resolve, reject) => {
    // Vara lays text out to its container's width, so build it off screen
    // in a wide box to keep each word on one line.
    const holder = document.createElement('div');
    holder.id = `hero-word-${i}`;
    holder.style.cssText = 'position:fixed;left:-10000px;top:0;width:4000px;visibility:hidden;';
    document.body.appendChild(holder);

    const timeout = setTimeout(() => reject(new Error('Handwriting font timed out')), 5000);
    const vara = new Vara(`#${holder.id}`, FONT_URL, [{ text, id: i, letterSpacing: LETTER_SPACING }], {
      fontSize: FONT_SIZE,
      strokeWidth: STROKE_WIDTH,
      color: 'currentColor',
      textAlign: 'left',
      autoAnimation: false,
    });

    vara.ready(() => {
      clearTimeout(timeout);
      const svg = holder.querySelector('svg');
      const paths = [...svg.querySelectorAll('path')];

      // Crop to the strokes.
      const pad = 4;
      const b = svg.getBBox();
      const w = b.width + pad * 2;
      const h = b.height + pad * 2;
      svg.setAttribute('viewBox', `${b.x - pad} ${b.y - pad} ${w} ${h}`);
      svg.setAttribute('width', w);
      svg.setAttribute('height', h);

      // The baseline is the median bottom of the letters: most sit on it,
      // while descenders (p, g, y) hang below and would throw off any one
      // letter. As a share of the cropped height. Spaces are skipped.
      const svgRect = svg.getBoundingClientRect();
      const letters = [...new Set(paths.map((p) => p.parentNode))]
        .filter((g) => g.querySelector('path').getAttribute('stroke') !== 'transparent');
      const bottoms = letters.map((g) => g.getBoundingClientRect().bottom).sort((m, n) => m - n);
      const baseline = (bottoms[Math.floor(bottoms.length / 2)] - svgRect.top) / svgRect.height;

      // Size in em so the word scales with the sentence, and sit it on the line.
      const k = WORD_SCALE / FONT_SIZE;
      const widthEm = w * k;
      const heightEm = h * k;
      svg.style.width = `${widthEm}em`;
      svg.style.height = `${heightEm}em`;
      svg.style.bottom = `${LINE_GAP - (1 - baseline) * heightEm}em`;
      svg.removeAttribute('width');
      svg.removeAttribute('height');
      svg.classList.add('hero__word');

      // All the strokes go in one group, so the eraser mask can cover them.
      const ink = document.createElementNS(svg.namespaceURI, 'g');
      ink.append(...svg.childNodes);
      svg.appendChild(ink);
      blank.appendChild(svg);
      holder.remove();

      const lengths = paths.map((p) => p.getTotalLength());
      const pace = paths.map((p, j) => strokePace(p, lengths[j]));
      resolve({ id: i, text, svg, ink, paths, lengths, pace, widthEm, view: { x: b.x - pad, y: b.y - pad, w, h } });
    });
  })));
}

function resetStrokes(word) {
  word.ink.removeAttribute('mask');
  word.svg.querySelector('mask')?.remove();
  word.paths.forEach((p, i) => {
    p.style.opacity = 0;
    p.style.strokeDasharray = `${word.lengths[i]} ${word.lengths[i] + 2}`;
    p.style.strokeDashoffset = word.lengths[i] + 1;
  });
}

// How the pen moves along one stroke. Samples the path, gives each sample a
// speed (slower where it bends, and near the ends), and returns the stroke's
// time at full speed plus an ease mapping time to distance along it.
function strokePace(path, length) {
  const start = path.getPointAtLength(0);
  const end = path.getPointAtLength(length);
  const space = path.getAttribute('stroke') === 'transparent';
  if (space || length < 0.5) return { time: 0, ease: 'none', start, end, space };

  const n = Math.max(8, Math.ceil(length / 2));
  const step = length / n;
  const pts = [];
  for (let k = 0; k <= n; k++) pts.push(path.getPointAtLength(k * step));

  // Bend at each sample: the turn between the path just before and just
  // after it, per unit of distance, over a short window.
  const win = Math.max(1, Math.round(3 / step));
  const speed = pts.map((_, k) => {
    const a = pts[Math.max(0, k - win)];
    const b = pts[k];
    const c = pts[Math.min(n, k + win)];
    const a1 = Math.atan2(b.y - a.y, b.x - a.x);
    const a2 = Math.atan2(c.y - b.y, c.x - b.x);
    let turn = Math.abs(a2 - a1);
    if (turn > Math.PI) turn = 2 * Math.PI - turn;
    const span = (Math.min(n, k + win) - Math.max(0, k - win)) * step || 1;
    let v = Math.max(MIN_SPEED, 1 / (1 + CURVE_DRAG * (turn / span)));
    const d = k * step;
    v *= Math.min(1, START_SPEED + (1 - START_SPEED) * (d / START_RAMP));
    v *= Math.min(1, END_SPEED + (1 - END_SPEED) * ((length - d) / END_RAMP));
    return v;
  });

  // Time spent on each piece, added up: cumulative time against distance.
  const times = [0];
  for (let k = 1; k <= n; k++) {
    times.push(times[k - 1] + step / ((speed[k - 1] + speed[k]) / 2));
  }
  const time = times[n];
  const ease = (u) => {
    if (u <= 0) return 0;
    if (u >= 1) return 1;
    const t = u * time;
    let lo = 0;
    let hi = n;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (times[mid] <= t) lo = mid; else hi = mid;
    }
    const f = (t - times[lo]) / (times[hi] - times[lo] || 1);
    return (lo + f) / n;
  };
  return { time, ease, start, end, space };
}

// Every stroke in order, each at its own changing pace (strokePace), with a
// pause wherever the pen lifts. Strokes are scaled so the ink takes about
// the same time as before, whatever the pauses add.
function writeWord(word) {
  const duration = Math.max(WRITE_MIN, word.text.length * WRITE_PER_CHAR);
  const jitter = word.pace.map(() => 1 + (Math.random() * 2 - 1) * STROKE_JITTER);
  const gaps = word.pace.map((pace, i) => {
    if (pace.space) return SPACE_PAUSE;
    const prev = word.pace.slice(0, i).reverse().find((q) => !q.space);
    if (!prev) return 0;
    const dist = Math.hypot(pace.start.x - prev.end.x, pace.start.y - prev.end.y);
    return dist < LIFT_JOINED ? 0 : LIFT_MIN + dist * LIFT_PER_UNIT;
  });
  const gapTotal = Math.min(gaps.reduce((a, b) => a + b, 0), duration * 0.35);
  const gapScale = gapTotal / (gaps.reduce((a, b) => a + b, 0) || 1);
  const raw = word.pace.map((pace, i) => pace.time / jitter[i]);
  const rawTotal = raw.reduce((a, b) => a + b, 0) || 1;
  const inkScale = (duration - gapTotal) / rawTotal;

  const tl = gsap.timeline();
  let at = 0;
  word.paths.forEach((p, i) => {
    at += gaps[i] * gapScale;
    const d = raw[i] * inkScale;
    tl.set(p, { opacity: 1 }, at);
    if (d > 0) tl.to(p, { strokeDashoffset: 0, duration: d, ease: word.pace[i].ease }, at);
    else tl.set(p, { strokeDashoffset: 0 }, at);
    at += d;
  });
  return tl;
}

// Erased like a rubber going back and forth: thick diagonal strokes sweep
// left to right, alternating down and up, and each one takes away the ink
// under it (hard-edged, no fade). The strokes are drawn into an SVG mask over
// the word; they overlap a little so nothing is left behind.
function eraseWord(word) {
  const NS = 'http://www.w3.org/2000/svg';
  const { x, y, w, h } = word.view;
  const band = h * ERASE_STROKE;
  const spacing = band * 0.9;
  const slant = h * (0.45 + Math.random() * 0.15); // how far each stroke leans
  const top = y - band;
  const bottom = y + h + band;

  const mask = document.createElementNS(NS, 'mask');
  mask.id = `hero-erase-${word.id}`;
  mask.setAttribute('maskUnits', 'userSpaceOnUse');
  mask.setAttribute('x', x - w);
  mask.setAttribute('y', y - h);
  mask.setAttribute('width', w * 3);
  mask.setAttribute('height', h * 3);
  const keep = document.createElementNS(NS, 'rect');
  keep.setAttribute('x', x - w);
  keep.setAttribute('y', y - h);
  keep.setAttribute('width', w * 3);
  keep.setAttribute('height', h * 3);
  keep.setAttribute('fill', '#fff');
  mask.appendChild(keep);

  const strokes = [];
  let down = true;
  for (let cx = x - slant / 2; cx <= x + w + slant / 2 + spacing; cx += spacing) {
    // "/" strokes: the top end leans right of the bottom end.
    const a = [cx + slant / 2, top];
    const b = [cx - slant / 2, bottom];
    const [from, to] = down ? [a, b] : [b, a];
    const line = document.createElementNS(NS, 'path');
    line.setAttribute('d', `M${from[0]} ${from[1]} L${to[0]} ${to[1]}`);
    line.setAttribute('stroke', '#000');
    line.setAttribute('stroke-width', band);
    line.setAttribute('stroke-linecap', 'round');
    mask.appendChild(line);
    strokes.push(line);
    down = !down;
  }

  // Two passes, left to right: every other stroke first, which slices the
  // word into diagonal strips you can see, then the strokes in between,
  // which clear what's left.
  const passes = [strokes.filter((_, i) => i % 2 === 0), strokes.filter((_, i) => i % 2 === 1)];
  const passTime = ERASE / 2;
  const tl = gsap.timeline();
  tl.call(() => {
    word.svg.appendChild(mask);
    strokes.forEach((line) => {
      const len = line.getTotalLength();
      gsap.set(line, { strokeDasharray: `${len} ${len + band * 2}`, strokeDashoffset: len + band });
    });
    word.ink.setAttribute('mask', `url(#${mask.id})`);
  });
  passes.forEach((pass, p) => {
    const per = passTime / (pass.length * 0.35 + 0.65);
    pass.forEach((line, i) => {
      tl.to(line, { strokeDashoffset: 0, duration: per, ease: 'power1.inOut' },
        0.001 + p * passTime + i * per * 0.35);
    });
  });
  return tl;
}

// ── Nav: always shown; its background appears once the page scrolls ──

function initNav() {
  const navBar = document.querySelector('.nav-bar');
  const links = gsap.utils.toArray('.nav-bar__link');
  if (!navBar || !links.length) return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const updateTop = () => navBar.classList.toggle('is-at-top', window.scrollY < 4);
  window.addEventListener('scroll', updateTop, { passive: true });
  updateTop();

  // Highlight the link for the section on screen: the last one whose
  // heading has passed the middle of the window. The last section can't
  // scroll that far up, so reaching the bottom of the page counts as it.
  const sections = links.map((link) => document.querySelector(link.getAttribute('href')));
  function updateActive() {
    const middle = window.innerHeight / 2;
    let index = -1;
    sections.forEach((section, i) => {
      if (section && section.getBoundingClientRect().top <= middle) index = i;
    });
    const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    if (atBottom) index = sections.length - 1;
    links.forEach((link, i) => link.classList.toggle('is-active', i === index));
    // On phones the links row can scroll sideways; keep the active one in view.
    const row = links[0]?.parentElement;
    if (index !== lastIndex && index >= 0 && row && row.scrollWidth > row.clientWidth) {
      const link = links[index];
      const left = link.offsetLeft - row.offsetLeft;
      const right = left + link.offsetWidth;
      if (left < row.scrollLeft || right > row.scrollLeft + row.clientWidth - 16) {
        row.scrollTo({ left: Math.max(0, right - row.clientWidth + 16), behavior: 'smooth' });
      }
    }
    lastIndex = index;
  }
  let lastIndex = -1;
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: updateActive, onRefresh: updateActive });

  document.addEventListener('click', (e) => {
    const link = e.target.closest('.nav-bar__link, .nav-bar__home');
    if (!link) return;
    const target = document.querySelector(link.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
  });
}
