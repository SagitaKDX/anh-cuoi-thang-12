// photo-album.js: two speeds on the album wall. The frame scrolls with the page; the photograph inside it follows up to
// 14 px behind, so the frame reads as a window. The photograph is 14 px taller than its window at the top and at the foot
// (css/photo-album.css), so no edge ever shows.
// The reveal of each print (the veil and the gloss band) belongs to js/scroll-moments.js: data-verb="polish".
// Without this module, or with prefers-reduced-motion: reduce, the photographs stand still in their frames.
const album = document.querySelector('#album');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const windows = album ? [...album.querySelectorAll('.album-window')] : [];

if (windows.length && 'IntersectionObserver' in window) {
  const reach = 14;
  let frame = 0;
  let near = false;

  function render() {
    frame = 0;
    if (!near || reducedMotion.matches) return;
    const height = window.innerHeight;
    const shifts = windows.map((pane) => {
      const box = pane.getBoundingClientRect();
      // -1 when the print enters at the foot of the screen, 1 when it leaves at the top.
      const travel = Math.min(1, Math.max(0, (height - box.top) / (height + box.height))) * 2 - 1;
      return (travel * reach).toFixed(1);
    });
    windows.forEach((pane, i) => pane.style.setProperty('--album-shift', `${shifts[i]}px`));
  }
  function request() {
    if (near && !frame) frame = requestAnimationFrame(render);
  }

  new IntersectionObserver(([entry]) => {
    near = entry.isIntersecting;
    request();
  }, { rootMargin: '10% 0px' }).observe(album);
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request, { passive: true });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) windows.forEach((pane) => pane.style.removeProperty('--album-shift'));
    else request();
  });
}
