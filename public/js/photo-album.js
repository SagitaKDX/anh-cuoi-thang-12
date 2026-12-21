// Photo album motion: prints develop once when they reach the guest, the photograph
// inside each frame moves slower than the frame, and the river light warms with scroll.
const section = document.querySelector('.album-section');
const prints = section ? [...section.querySelectorAll('.album-print')] : [];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

if (section && prints.length && 'IntersectionObserver' in window) {
  const root = document.documentElement;
  const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
  let frame = 0;
  let inView = false;

  const developObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-developed');
      developObserver.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -18% 0px', threshold: 0.2 });

  function render() {
    frame = 0;
    if (!inView || reducedMotion.matches || document.hidden) return;
    const viewport = window.innerHeight;
    prints.forEach((print) => {
      const rect = print.getBoundingClientRect();
      // -1 when the print enters at the bottom, +1 when it leaves at the top.
      const travel = clamp((viewport - rect.top) / (viewport + rect.height), 0, 1) * 2 - 1;
      const image = print.querySelector('img');
      image.style.setProperty('--album-shift', `${(-travel * rect.height * 0.06).toFixed(1)}px`);
    });
    const bounds = section.getBoundingClientRect();
    const through = clamp((viewport - bounds.top) / (viewport + bounds.height));
    section.style.setProperty('--album-warmth', (0.2 + through * 0.75).toFixed(3));
  }

  function requestRender() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  const viewObserver = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (inView) requestRender();
  }, { rootMargin: '20% 0px' });

  function arm() {
    if (reducedMotion.matches) {
      root.classList.remove('album-motion');
      prints.forEach((print) => print.classList.add('is-developed'));
      developObserver.disconnect();
      section.style.removeProperty('--album-warmth');
      prints.forEach((print) => print.querySelector('img').style.removeProperty('--album-shift'));
      return;
    }
    // Prints already on screen stay developed, so nothing visible jumps back.
    prints.forEach((print) => {
      if (print.getBoundingClientRect().top < window.innerHeight) print.classList.add('is-developed');
      else developObserver.observe(print);
    });
    root.classList.add('album-motion');
    requestRender();
  }

  // Fine pointers only: touch keeps the scroll-driven motion.
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  prints.forEach((print) => {
    print.addEventListener('pointermove', (event) => {
      if (!finePointer.matches || reducedMotion.matches || !print.classList.contains('is-developed')) return;
      const rect = print.getBoundingClientRect();
      const x = clamp((event.clientX - rect.left) / rect.width) * 2 - 1;
      const y = clamp((event.clientY - rect.top) / rect.height) * 2 - 1;
      print.classList.add('is-held');
      print.style.setProperty('--lean-x', `${(-y * 6).toFixed(2)}deg`);
      print.style.setProperty('--lean-y', `${(x * 7).toFixed(2)}deg`);
    });
    print.addEventListener('pointerleave', () => {
      print.style.removeProperty('--lean-x');
      print.style.removeProperty('--lean-y');
      window.setTimeout(() => print.classList.remove('is-held'), 240);
    });
  });

  window.addEventListener('scroll', requestRender, { passive: true });
  window.addEventListener('resize', requestRender, { passive: true });
  viewObserver.observe(section);
  reducedMotion.addEventListener('change', arm);
  arm();
}
