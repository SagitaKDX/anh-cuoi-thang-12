// portrait-depth.js: the hero photograph. On a desktop pointer the picture shifts by a few pixels inside its lacquer
// frame, opposite to the pointer, so the frame reads as a window. Nothing runs on touch screens, under 900 px,
// or with prefers-reduced-motion: reduce. Without this module the photograph is simply still.
// Markup it needs: .hero-screen > figure.hero-portrait > .portrait-mat > img (css/portrait-depth.css reads --portrait-x and --portrait-y).
const screen = document.querySelector('.hero-screen');
const portrait = screen?.querySelector('.hero-portrait');
const mat = portrait?.querySelector('.portrait-mat');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const desktopPointer = window.matchMedia('(min-width: 56.25rem) and (hover: hover) and (pointer: fine)');

if (screen && portrait && mat) {
  const reach = 6; // pixels; the picture is 8 px larger than its frame on every side
  const current = { x: 0, y: 0 };
  const target = { x: 0, y: 0 };
  let frame = 0;
  const allowed = () => desktopPointer.matches && !reducedMotion.matches;

  function rest() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    current.x = 0; current.y = 0; target.x = 0; target.y = 0;
    mat.style.removeProperty('--portrait-x');
    mat.style.removeProperty('--portrait-y');
    portrait.classList.remove('is-live');
  }

  function paint() {
    frame = 0;
    current.x += (target.x - current.x) * 0.12;
    current.y += (target.y - current.y) * 0.12;
    mat.style.setProperty('--portrait-x', `${current.x.toFixed(2)}px`);
    mat.style.setProperty('--portrait-y', `${current.y.toFixed(2)}px`);
    const moving = Math.abs(target.x - current.x) + Math.abs(target.y - current.y) > 0.05;
    if (moving) frame = requestAnimationFrame(paint);
    else if (target.x === 0 && target.y === 0) rest();
  }

  function aim(x, y) {
    target.x = x; target.y = y;
    portrait.classList.add('is-live');
    if (!frame) frame = requestAnimationFrame(paint);
  }

  screen.addEventListener('pointermove', (event) => {
    if (!allowed() || event.pointerType === 'touch') return;
    const box = screen.getBoundingClientRect();
    const x = Math.min(1, Math.max(-1, (event.clientX - box.left) / box.width * 2 - 1));
    const y = Math.min(1, Math.max(-1, (event.clientY - box.top) / box.height * 2 - 1));
    aim(-x * reach, -y * reach);
  }, { passive: true });
  screen.addEventListener('pointerleave', () => { if (frame || portrait.classList.contains('is-live')) aim(0, 0); }, { passive: true });
  reducedMotion.addEventListener('change', rest);
  desktopPointer.addEventListener('change', rest);
}
