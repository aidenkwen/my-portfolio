import { Rive, Layout, Fit, Alignment } from '@rive-app/canvas';

export function initRive() {
  const canvases = document.querySelectorAll('.rive-canvas');

  canvases.forEach((canvas) => {
    const src = canvas.dataset.rive;
    if (!src) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            observer.unobserve(canvas);
            loadRive(canvas, src);
          }
        });
      },
      // The box waits until it can be seen, so it starts from empty
      src === 'boxes.riv' ? { threshold: 0.6 } : { rootMargin: '200px' }
    );

    observer.observe(canvas);
  });
}

const coverFiles = new Set(['typing.riv', 'legos.riv', 'wallet.riv', 'iceberg.riv', 'airplane.riv']);

function resizeCanvas(canvas) {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
}

function loadRive(canvas, src) {
  const fit = coverFiles.has(src) ? Fit.Cover : Fit.Contain;

  resizeCanvas(canvas);

  const rive = new Rive({
    src: '/' + src,
    canvas,
    autoplay: true,
    stateMachines: 'State Machine 1',
    // Interactive files otherwise swallow touches, so a swipe that starts on
    // a card wouldn't scroll the page (hard to scroll past on phones, where
    // the cards fill the screen). Taps still reach the animation.
    isTouchScrollEnabled: true,
    layout: new Layout({ fit, alignment: src === 'boxes.riv' ? Alignment.BottomCenter : Alignment.Center }),
    onLoad: () => {
      rive.resizeDrawingSurfaceToCanvas();
      // Files with a "hover" input (Stash) react to the pointer over their card
      const hover = rive.stateMachineInputs('State Machine 1')?.find((i) => i.name === 'hover');
      const card = canvas.closest('.card');
      if (hover && card) {
        card.addEventListener('mouseenter', () => { hover.value = true; });
        card.addEventListener('mouseleave', () => { hover.value = false; });
      }
    },
  });

  // Only a change of width counts: phones fire resize whenever the address
  // bar shows or hides mid-scroll, and redrawing then made scrolling stutter.
  let lastWidth = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    resizeCanvas(canvas);
    rive.resizeDrawingSurfaceToCanvas();
  });
}
