import '../components/moving-dot.css';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const out = (t) => 1 - Math.pow(1 - t, 3);

// A circle inside `box` (which must be positioned) that sits `gap` px to the
// left of whichever link it's sent to. It only ever travels straight up, down
// or sideways. A circle can also be sent to a smaller circle under a link
// (`under`): it goes by way of the link, down the gutter beside it, then across.
// Every stop is measured as it goes, so the circle stays true if the layout moves.
export function movingDot(box, gap) {
  const dot = document.createElement('span');
  dot.className = 'moving-dot';
  dot.setAttribute('aria-hidden', 'true');
  box.append(dot);

  let target = null;
  let at = { x: 0, y: 0 };
  let legs = []; // the stops still ahead, each a function that measures it
  let leg = null; // the one under way
  let until = 0;
  let frame = 0;

  const spot = (el, space) => {
    const from = box.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    return { x: r.left - from.left - space, y: r.top - from.top + r.height / 2 - 3.5 };
  };
  const beside = (link) => spot(link, gap);
  const goal = () => (target.under ? spot(target.el, 0) : beside(target.el));
  const draw = (p) => { at = p; dot.style.translate = `${p.x}px ${p.y}px`; };

  const begin = (now, ease) => {
    const stop = legs.shift();
    if (!stop) { leg = null; return; }
    const end = stop();
    const far = Math.abs(end.x - at.x) + Math.abs(end.y - at.y);
    leg = { from: at, stop, ease, start: now, ms: Math.min(420, 150 + far * 2.6) };
  };

  const step = (now) => {
    frame = 0;
    if (leg) {
      const t = Math.min(1, Math.max(0, (now - leg.start) / leg.ms));
      const end = leg.stop();
      const k = leg.ease(t);
      draw({ x: leg.from.x + (end.x - leg.from.x) * k, y: leg.from.y + (end.y - leg.from.y) * k });
      if (t === 1) begin(now, inOut);
    } else if (target) draw(goal());
    if (leg || now < until) run();
  };
  const run = () => { if (!frame) frame = requestAnimationFrame(step); };

  const route = (sameList) => {
    const end = goal();
    const link = target.under ?? target.el;
    const gutter = beside(link).x;
    const level = Math.abs(end.y - at.y) < 1;
    // Straight there along a row, down the gutter, or down an open list
    const inLine = Math.abs(end.x - at.x) < 1 && (sameList || Math.abs(at.x - gutter) < 1);
    if (level || inLine) return [goal];
    const stops = [];
    const here = at.y;
    if (Math.abs(at.x - gutter) >= 1) stops.push(() => ({ x: beside(link).x, y: here }));
    if (target.under) {
      if (here < beside(link).y - 1) stops.push(() => beside(link));
      stops.push(() => ({ x: beside(link).x, y: goal().y }));
    }
    stops.push(goal);
    return stops;
  };

  const place = () => { if (target && !leg) draw(goal()); };

  // Keeps the circle on something that is itself moving, for `ms`.
  const ride = (ms) => { until = performance.now() + ms; run(); };

  const to = (el, under = null) => {
    if (el === (target?.el ?? null)) return;
    const shown = !!target;
    const sameList = !!under && target?.under === under;
    target = el ? { el, under } : null;
    // Already there when the page loads, so it arrives full size from the last one
    if (!shown && document.readyState !== 'complete') {
      dot.style.transition = 'none';
      window.addEventListener('load', () => { dot.style.transition = ''; }, { once: true });
    }
    dot.classList.toggle('is-on', !!target);
    if (!target || !shown || reduced.matches) {
      legs = [];
      leg = null;
      place();
      return;
    }
    const moving = !!leg;
    legs = route(sameList);
    begin(performance.now(), moving ? out : inOut);
    run();
  };

  window.addEventListener('resize', place);
  document.fonts?.ready.then(place);
  return { to, place, ride };
}
