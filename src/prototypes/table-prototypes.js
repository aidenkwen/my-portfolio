// Table prototypes for the event case study (04 / Explorations): four ways to
// show how full a table is, each playing the same evening on one table.
// The shipped idea is ported from the bigevents seating chart: the inner disk fills
// claimed-then-reserved up to the table's normal seats, and seats past that
// fill a segmented overflow ring (OverflowRing.tsx, tableUtils.generateSeatDistribution).

const MAX_SEATS = 12;
const OVERFLOW_SEATS = 15; // most a table can take with extra chairs
const SVG_NS = 'http://www.w3.org/2000/svg';

function distribute({ claimed, reserved }) {
  const innerClaimed = Math.min(claimed, MAX_SEATS);
  const innerReserved = Math.min(reserved, MAX_SEATS - innerClaimed);
  return {
    total: claimed + reserved,
    inner: {
      claimed: (innerClaimed / MAX_SEATS) * 100,
      reserved: (innerReserved / MAX_SEATS) * 100,
    },
    overflow: {
      capacity: OVERFLOW_SEATS - MAX_SEATS,
      claimed: claimed - innerClaimed,
      reserved: reserved - innerReserved,
    },
  };
}

function el(tag, attrs = {}, ns) {
  const node = ns ? document.createElementNS(ns, tag) : document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  return node;
}

function label(number) {
  const wrap = el('div', { class: 'tp-label' });
  const num = el('div', { class: 'tp-number' });
  num.textContent = number;
  const cap = el('div', { class: 'tp-capacity' });
  wrap.append(num, cap);
  return { wrap, cap };
}

// Idea: one color for the whole table, picked by how full it is
function buildColorTable(stage, number) {
  const table = el('div', { class: 'tp-table tp-table--color', 'aria-hidden': 'true' });
  const { wrap, cap } = label(number);
  table.append(wrap);
  stage.append(table);
  return (state) => {
    const { total } = distribute(state);
    // Shades from yellow to green as it fills to 12, then green to red past it
    let color = 'var(--tp-empty)';
    if (total > MAX_SEATS) {
      const p = ((total - MAX_SEATS) / (OVERFLOW_SEATS - MAX_SEATS)) * 100;
      color = `color-mix(in oklch, var(--tp-over-strong) ${p}%, var(--tp-claimed))`;
    } else if (total > 0) {
      const p = (total / MAX_SEATS) * 100;
      color = `color-mix(in oklch, var(--tp-claimed) ${p}%, var(--tp-reserved))`;
    }
    table.style.backgroundColor = color;
    cap.textContent = `${total}/${MAX_SEATS}`;
  };
}

// Idea: every seat drawn as a dot, extra chairs as dots outside the table
function buildDotsTable(stage, number) {
  const table = el('div', { class: 'tp-table', 'aria-hidden': 'true' });
  const svg = el('svg', { viewBox: '0 0 80 80', class: 'tp-ring' }, SVG_NS);
  svg.append(el('circle', { cx: 40, cy: 40, r: 27, fill: 'var(--tp-empty)', stroke: 'var(--tp-ring)', 'stroke-width': 2 }, SVG_NS));
  const at = (deg, r) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return { cx: 40 + r * Math.cos(a), cy: 40 + r * Math.sin(a) };
  };
  const seats = [];
  for (let i = 0; i < MAX_SEATS; i++) seats.push(at((i * 360) / MAX_SEATS, 34));
  // Extra chairs squeeze in between seats
  [15, 135, 255].forEach((deg) => seats.push(at(deg, 42)));
  const dots = seats.map((p, i) => {
    const dot = el('circle', { ...p, r: 4, class: 'tp-dot' + (i >= MAX_SEATS ? ' tp-dot--extra' : '') }, SVG_NS);
    svg.append(dot);
    return dot;
  });
  const { wrap, cap } = label(number);
  table.append(svg, wrap);
  stage.append(table);
  return ({ claimed, reserved }) => {
    dots.forEach((dot, i) => {
      dot.dataset.state = i < claimed ? 'claimed' : i < claimed + reserved ? 'reserved' : 'empty';
    });
    cap.textContent = `${claimed + reserved}/${MAX_SEATS}`;
  };
}

// Idea: a pie chart of claimed and reserved seats
function buildPieTable(stage, number) {
  const table = el('div', { class: 'tp-table tp-table--pie', 'aria-hidden': 'true' });
  const { wrap, cap } = label(number);
  table.append(wrap);
  stage.append(table);
  return ({ claimed, reserved }) => {
    const c = Math.min(claimed, MAX_SEATS);
    const r = Math.min(reserved, MAX_SEATS - c);
    table.style.setProperty('--c', (c / MAX_SEATS) * 100);
    table.style.setProperty('--r', ((c + r) / MAX_SEATS) * 100);
    cap.textContent = `${claimed + reserved}/${MAX_SEATS}`;
  };
}

// Shipped: fill plus overflow ring
function buildFillTable(stage, number) {
  const table = el('div', { class: 'tp-table', 'aria-hidden': 'true' });
  const svg = el('svg', { viewBox: '0 0 80 80', class: 'tp-ring' }, SVG_NS);
  svg.append(
    el('circle', { cx: 40, cy: 40, r: 39, fill: 'none', stroke: 'var(--tp-ring)', 'stroke-width': 2 }, SVG_NS),
    el('circle', { cx: 40, cy: 40, r: 38, fill: 'var(--tp-empty)' }, SVG_NS),
  );
  const ring = el('g', { transform: 'rotate(-90 40 40)' }, SVG_NS);
  const R = 35;
  const W = 6;
  const capacity = OVERFLOW_SEATS - MAX_SEATS;
  const arcClaimed = el('circle', { class: 'tp-arc', cx: 40, cy: 40, r: R, fill: 'none', stroke: 'var(--tp-claimed)', 'stroke-width': W, pathLength: capacity }, SVG_NS);
  const arcReserved = el('circle', { class: 'tp-arc', cx: 40, cy: 40, r: R, fill: 'none', stroke: 'var(--tp-reserved)', 'stroke-width': W, pathLength: capacity }, SVG_NS);
  ring.append(arcClaimed, arcReserved);
  for (let i = 0; i < capacity; i++) {
    ring.append(el('line', {
      x1: 40 + R - W / 2, x2: 40 + R + W / 2, y1: 40, y2: 40,
      transform: `rotate(${(i * 360) / capacity} 40 40)`,
      stroke: 'var(--tp-ring)', 'stroke-width': 1.5,
    }, SVG_NS));
  }
  svg.append(ring);

  const inner = el('div', { class: 'tp-inner' });
  const fillClaimed = el('div', { class: 'tp-fill tp-fill--claimed' });
  const fillReserved = el('div', { class: 'tp-fill tp-fill--reserved' });
  inner.append(fillClaimed, fillReserved);

  const { wrap, cap } = label(number);
  table.append(svg, inner, el('div', { class: 'tp-inner-line' }), wrap);
  stage.append(table);

  return (state) => {
    const d = distribute(state);
    fillClaimed.style.height = `${d.inner.claimed}%`;
    fillReserved.style.bottom = `${d.inner.claimed}%`;
    fillReserved.style.height = `${d.inner.reserved}%`;
    const { claimed, reserved } = d.overflow;
    arcClaimed.style.strokeDasharray = `${claimed} ${capacity}`;
    arcClaimed.style.strokeDashoffset = 0;
    arcReserved.style.strokeDasharray = `${reserved} ${capacity}`;
    arcReserved.style.strokeDashoffset = -claimed;
    cap.textContent = `${d.total}/${MAX_SEATS}`;
  };
}

// One table filling a seat at a time, from empty to all 15 chairs, with
// about 60% of guests checked in at each point. Every idea plays the same steps.
const seatsAt = (n) => {
  const claimed = Math.round(n * 0.6);
  return [claimed, n - claimed];
};
const EVENING = [
  ...Array.from({ length: OVERFLOW_SEATS + 1 }, (_, n) => seatsAt(n)),
  seatsAt(OVERFLOW_SEATS), // hold at 15 before starting over
];
const STEP_MS = 900;
const TABLE_NUMBER = 7;

const BUILDERS = {
  color: buildColorTable,
  dots: buildDotsTable,
  pie: buildPieTable,
  fill: buildFillTable,
};

export function initTablePrototypes() {
  const root = document.querySelector('[data-table-proto]');
  if (!root) return;

  const renders = [...root.querySelectorAll('[data-proto]')].map((stage) =>
    BUILDERS[stage.dataset.proto](stage, TABLE_NUMBER));
  let step = 0;
  const show = () => {
    const [claimed, reserved] = EVENING[step];
    renders.forEach((r) => r({ claimed, reserved }));
  };
  show();

  // Still for anyone who asks for less motion
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let timer = 0;
  const tick = () => {
    step = (step + 1) % EVENING.length;
    show();
  };
  // Play only while the box is on screen
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !timer) timer = setInterval(tick, STEP_MS);
    if (!entry.isIntersecting && timer) { clearInterval(timer); timer = 0; }
  }).observe(root);
}
