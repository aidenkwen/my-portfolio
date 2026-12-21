// Seat picker prototype for the event case study (04 / Explorations).
// A small version of bigevents' SeatPicker.tsx: suggested tables for the whole
// party (tightest fit first), tap a table to send the remaining seats there
// (standard seats before overflow), − and + to adjust, then Reserve or Claim.
// The confirm dialog for overflow seats is left out; the row is marked instead.

const MAX_SEATS = 12;
const OVERFLOW_SEATS = 15;
const PARTY = { name: 'JAMIE R', seats: 8 };
const ROOM = {
  1: { claimed: 4, reserved: 5 },
  2: { claimed: 3, reserved: 4 },
};
const SVG_NS = 'http://www.w3.org/2000/svg';

const icon = (paths, size = 14) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const ICONS = {
  minus: icon('<path d="M5 12h14"/>'),
  plus: icon('<path d="M5 12h14"/><path d="M12 5v14"/>'),
  x: icon('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', 16),
  chevron: icon('<path d="m9 18 6-6-6-6"/>', 16),
};

const seatsWord = (n) => `${n} ${n === 1 ? 'seat' : 'seats'}`;

function el(tag, attrs = {}, ns) {
  const node = ns ? document.createElementNS(ns, tag) : document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  return node;
}

// One table: inner fill (claimed, then seats being placed, then reserved) and the
// overflow ring for seats 13 to 15, as in SeatingChart.tsx and OverflowRing.tsx
function buildTable(parent, n, onPick) {
  const button = el('button', { type: 'button', class: 'tp-table be-pick-table' });
  const svg = el('svg', { viewBox: '0 0 80 80', class: 'tp-ring', 'aria-hidden': 'true' }, SVG_NS);
  svg.append(
    el('circle', { cx: 40, cy: 40, r: 39, fill: 'none', stroke: 'var(--tp-ring)', 'stroke-width': 2 }, SVG_NS),
    el('circle', { cx: 40, cy: 40, r: 38, fill: 'var(--tp-empty)' }, SVG_NS),
  );
  const capacity = OVERFLOW_SEATS - MAX_SEATS;
  const R = 35;
  const W = 6;
  const ring = el('g', { transform: 'rotate(-90 40 40)' }, SVG_NS);
  const arcs = ['claimed', 'preview', 'reserved'].map((kind) => {
    const arc = el('circle', {
      class: 'tp-arc', cx: 40, cy: 40, r: R, fill: 'none',
      stroke: `var(--tp-${kind})`, 'stroke-width': W, pathLength: capacity,
    }, SVG_NS);
    ring.append(arc);
    return arc;
  });
  for (let i = 0; i < capacity; i++) {
    ring.append(el('line', {
      x1: 40 + R - W / 2, x2: 40 + R + W / 2, y1: 40, y2: 40,
      transform: `rotate(${(i * 360) / capacity} 40 40)`,
      stroke: 'var(--tp-ring)', 'stroke-width': 1.5,
    }, SVG_NS));
  }
  svg.append(ring);

  const inner = el('div', { class: 'tp-inner', 'aria-hidden': 'true' });
  const fills = ['claimed', 'preview', 'reserved'].map((kind) => {
    const fill = el('div', { class: `tp-fill tp-fill--${kind}` });
    inner.append(fill);
    return fill;
  });

  const label = el('div', { class: 'tp-label', 'aria-hidden': 'true' });
  const num = el('div', { class: 'tp-number' });
  num.textContent = n;
  const cap = el('div', { class: 'tp-capacity' });
  label.append(num, cap);
  button.append(svg, inner, label);
  button.addEventListener('click', () => onPick(n));
  parent.append(button);

  return ({ claimed, reserved, preview, locked }) => {
    const ic = Math.min(claimed, MAX_SEATS);
    const ip = Math.min(preview, MAX_SEATS - ic);
    const ir = Math.min(reserved, MAX_SEATS - ic - ip);
    const heights = [ic, ip, ir].map((c) => (c / MAX_SEATS) * 100);
    let bottom = 0;
    fills.forEach((fill, i) => {
      fill.style.bottom = `${bottom}%`;
      fill.style.height = `${heights[i]}%`;
      bottom += heights[i];
    });
    let from = 0;
    [claimed - ic, preview - ip, reserved - ir].forEach((count, i) => {
      arcs[i].style.strokeDasharray = `${count} ${capacity}`;
      arcs[i].style.strokeDashoffset = -from;
      from += count;
    });
    const total = claimed + reserved + preview;
    cap.textContent = `${total}/${MAX_SEATS}`;
    button.setAttribute('aria-pressed', preview > 0);
    button.setAttribute('aria-label', `Table ${n}, ${total} of ${MAX_SEATS} seats${preview ? `, ${seatsWord(preview)} placed here` : ''}`);
    // Full tables fade while picking; once seats are saved the chart just shows the result
    button.dataset.unavailable = !locked && !preview && claimed + reserved >= OVERFLOW_SEATS ? 'true' : '';
  };
}

export function initSplitPrototype() {
  const root = document.querySelector('[data-split-proto]');
  if (!root) return;
  const roomEl = root.querySelector('.be-step__room');
  const panel = root.querySelector('.be-step__panel');

  let room = structuredClone(ROOM);
  let placements = {};
  let message = '';
  let done = null;

  const occupied = (n) => room[n].claimed + room[n].reserved;
  const at = (n) => placements[n] ?? 0;
  const placed = () => Object.values(placements).reduce((a, b) => a + b, 0);
  const remaining = () => PARTY.seats - placed();
  const setCount = (n, count) => {
    if (count <= 0) delete placements[n];
    else placements[n] = count;
  };
  const describe = () => {
    const list = Object.entries(placements);
    return list.map(([n, c]) => (list.length > 1 ? `Table ${n} (${c})` : `Table ${n}`)).join(', ');
  };

  const pick = (n) => {
    message = '';
    if (done) return;
    if (at(n) > 0) {
      setCount(n, 0);
    } else if (remaining() <= 0) {
      message = 'All seats are placed. Lower another table’s count to move seats here.';
    } else {
      const standardRoom = MAX_SEATS - occupied(n);
      const overflowRoom = OVERFLOW_SEATS - occupied(n);
      if (overflowRoom <= 0) message = `Table ${n} is at its ${OVERFLOW_SEATS}-seat maximum.`;
      else setCount(n, Math.min(remaining(), standardRoom > 0 ? standardRoom : overflowRoom));
    }
    render();
  };

  const tables = Object.keys(ROOM).map(Number).map((n) => [n, buildTable(roomEl, n, pick)]);

  // Same markup and wording as the Seats panel in SeatPicker.tsx
  function panelHTML() {
    const head = `
      <div class="be-seats__head">
        <h5 class="be-seats__title">Seats</h5>
        <span class="be-muted be-num" aria-live="polite">${done ? PARTY.seats : placed()} of ${PARTY.seats} placed</span>
      </div>`;

    if (done) {
      return `${head}
        <div class="be-done">
          <p class="be-done__title">${done.status === 'claimed' ? 'Claimed' : 'Reserved'} seats for ${PARTY.name}</p>
          <p class="be-muted">${done.where}</p>
        </div>
        <button type="button" class="be-btn be-btn--secondary" data-do="restart">Start over</button>`;
    }

    const list = Object.entries(placements).map(([n, c]) => [Number(n), c]).sort((a, b) => a[0] - b[0]);
    let body;
    if (!list.length) {
      const fits = Object.keys(room).map(Number)
        .map((n) => ({ n, open: MAX_SEATS - occupied(n) }))
        .filter((t) => t.open >= PARTY.seats)
        .sort((a, b) => a.open - b.open || a.n - b.n)
        .slice(0, 3);
      body = fits.length
        ? `<p class="be-muted be-pb">Tables with room for all ${PARTY.seats}</p>
           <ul>${fits.map((t) => `
             <li><button type="button" class="be-fit" data-do="fit" data-n="${t.n}">
               <span class="be-fit__name">Table ${t.n}</span><span class="be-muted be-num">${t.open} open</span>${ICONS.chevron}
             </button></li>`).join('')}</ul>
           <p class="be-muted be-pt">Or tap any table on the chart to split the seats.</p>`
        : '<p class="be-muted">Tap a table on the chart to place seats.</p>';
    } else {
      body = `<ul>${list.map(([n, c]) => {
        const canAdd = remaining() > 0 && occupied(n) + c < OVERFLOW_SEATS;
        return `
          <li class="be-row">
            <span class="be-row__name">Table ${n}</span>
            <span class="be-stepper">
              <button type="button" data-do="minus" data-n="${n}" aria-label="One fewer seat at Table ${n}">${ICONS.minus}</button>
              <span class="be-stepper__num be-num">${c}</span>
              <button type="button" data-do="plus" data-n="${n}" aria-label="One more seat at Table ${n}" ${canAdd ? '' : 'disabled'}>${ICONS.plus}</button>
            </span>
            <button type="button" class="be-row__remove" data-do="remove" data-n="${n}" aria-label="Remove Table ${n}" title="Remove">${ICONS.x}</button>
          </li>`;
      }).join('')}</ul>
      ${remaining() > 0 ? `<p class="be-muted be-pt">Tap another table for the other ${remaining() === 1 ? 'seat' : `${remaining()} seats`}.</p>` : ''}`;
    }

    const notReady = remaining() > 0 ? `title="Place all ${seatsWord(PARTY.seats)} first"` : '';
    return `${head}<div>${body}</div>
      ${message ? `<p class="be-message" role="status">${message}</p>` : ''}
      <div class="be-actions">
        <button type="button" class="be-btn be-btn--secondary" data-do="reserve" ${notReady ? 'disabled' : ''} ${notReady}>Reserve</button>
        <button type="button" class="be-btn be-btn--primary" data-do="claim" ${notReady ? 'disabled' : ''} ${notReady}>Claim seats</button>
      </div>`;
  }

  function render() {
    tables.forEach(([n, draw]) => draw({ ...room[n], preview: at(n), locked: !!done }));
    panel.innerHTML = panelHTML();
  }

  root.addEventListener('click', (e) => {
    const button = e.target.closest('[data-do]');
    if (!button || button.disabled) return;
    const n = Number(button.dataset.n);
    message = '';
    switch (button.dataset.do) {
      case 'fit': placements = { [n]: PARTY.seats }; break;
      case 'minus': setCount(n, at(n) - 1); break;
      case 'plus': setCount(n, at(n) + 1); break;
      case 'remove': setCount(n, 0); break;
      case 'reserve':
      case 'claim': {
        const status = button.dataset.do === 'claim' ? 'claimed' : 'reserved';
        done = { status, where: describe() };
        Object.entries(placements).forEach(([t, c]) => { room[t][status] += c; });
        placements = {};
        break;
      }
      case 'restart':
        room = structuredClone(ROOM);
        placements = {};
        done = null;
        break;
      default:
    }
    render();
  });

  // Hold the panel at the height of its fullest state (both tables listed, the
  // hint, and the longest message), so the page below never jumps
  function lockHeight() {
    const saved = { placements, message, done };
    panel.style.setProperty('--be-panel-height', '0px');
    placements = { 1: 1, 2: 1 };
    message = 'All seats are placed. Lower another table’s count to move seats here.';
    done = null;
    panel.innerHTML = panelHTML();
    panel.querySelectorAll('.be-row').forEach((row) => { row.style.animation = 'none'; });
    const tallest = panel.getBoundingClientRect().height;
    ({ placements, message, done } = saved);
    panel.style.setProperty('--be-panel-height', `${Math.ceil(tallest)}px`);
    render();
  }

  render();
  lockHeight();
  let width = panel.clientWidth;
  new ResizeObserver(() => {
    if (panel.clientWidth === width) return;
    width = panel.clientWidth;
    lockHeight();
  }).observe(panel);
  document.fonts?.ready.then(lockHeight);
}
