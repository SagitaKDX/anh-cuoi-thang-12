// portrait-depth.js: the depth of the hero photograph. On a desktop pointer the photograph drifts by a few pixels against the
// pointer. Nothing runs on touch screens, under 900 px, while the cover is up,
// or with prefers-reduced-motion: reduce. Without this module the photograph has only its slow push-in.
// Markup it needs: .hero > figure > .hero-shot > .hero-depth (css/portrait-depth.css). .hero-push keeps the photograph 6% larger than its window.
const hero = document.querySelector('.hero');
const layer = hero?.querySelector('.hero-depth');
const root = document.documentElement;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const desktopPointer = window.matchMedia('(min-width: 900px) and (min-aspect-ratio: 1/1) and (hover: hover) and (pointer: fine)');

if (hero && layer) {
  const reach = 7; // pixels
  const current = { x: 0, y: 0 };
  const target = { x: 0, y: 0 };
  let frame = 0;
  const allowed = () => desktopPointer.matches && !reducedMotion.matches && !root.matches('.cover-on, .thiep-arrive');

  function rest() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    current.x = 0; current.y = 0; target.x = 0; target.y = 0;
    layer.style.removeProperty('transform');
  }

  function paint() {
    frame = 0;
    current.x += (target.x - current.x) * 0.05;
    current.y += (target.y - current.y) * 0.05;
    layer.style.transform = `translate3d(${current.x.toFixed(2)}px, ${current.y.toFixed(2)}px, 0)`;
    const moving = Math.abs(target.x - current.x) + Math.abs(target.y - current.y) > 0.05;
    if (moving) frame = requestAnimationFrame(paint);
    else if (target.x === 0 && target.y === 0) rest();
  }

  function aim(x, y) {
    target.x = x; target.y = y;
    if (!frame) frame = requestAnimationFrame(paint);
  }

  hero.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch' || !allowed()) return;
    const x = event.clientX / window.innerWidth * 2 - 1;
    const y = event.clientY / window.innerHeight * 2 - 1;
    aim(-x * reach, -y * reach);
  }, { passive: true });
  hero.addEventListener('pointerleave', () => { if (current.x || current.y || frame) aim(0, 0); }, { passive: true });
  reducedMotion.addEventListener('change', rest);
  desktopPointer.addEventListener('change', rest);
}
