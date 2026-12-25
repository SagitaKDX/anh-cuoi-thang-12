// photo-album.js: the photograph moves a little slower than the page, so that its window has depth (.album-window).
// A browser with scroll timelines does this in CSS alone (css/base.css, photo-pan). This module does the same for the others,
// for example older iOS web views: it writes --album-shift, and css/photo-album.css reads it.
// Without this module, or with prefers-reduced-motion: reduce, the photographs stand still.
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const windows = [...document.querySelectorAll('.album-window')];
const inCss = Boolean(window.CSS && CSS.supports && CSS.supports('animation-timeline: view()'));

if (windows.length && !inCss && 'IntersectionObserver' in window) {
  const reach = 3.4; // percent of the height; the photograph is 5% taller than its window at each end
  const near = new Set();
  let frame = 0;

  function render() {
    frame = 0;
    if (reducedMotion.matches) return;
    const height = window.innerHeight;
    const shifts = [...near].map((pane) => {
      const box = pane.getBoundingClientRect();
      // -1 when the photograph enters at the foot of the screen, 1 when it leaves at the top.
      const travel = Math.min(1, Math.max(0, (height - box.top) / (height + box.height))) * 2 - 1;
      return [pane, `${(travel * reach).toFixed(2)}%`];
    });
    shifts.forEach(([pane, shift]) => pane.style.setProperty('--album-shift', shift));
  }
  function request() {
    if (near.size && !frame) frame = requestAnimationFrame(render);
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => near[entry.isIntersecting ? 'add' : 'delete'](entry.target));
    request();
  }, { rootMargin: '10% 0px' });
  windows.forEach((pane) => observer.observe(pane));
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request, { passive: true });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) windows.forEach((pane) => pane.style.removeProperty('--album-shift'));
    else request();
  });
}
