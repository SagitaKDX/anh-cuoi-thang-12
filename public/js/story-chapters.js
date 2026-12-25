// story-chapters.js: when a chapter of the story opens or closes, what stands below glides to its new place (transform only).
// The chapters are native <details>: a click, Enter or Space opens them, and each one opens on its own. Without this module,
// or with prefers-reduced-motion: reduce, the browser opens them at once.
const list = document.querySelector('.story-chapters');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

if (list && 'animate' in Element.prototype) {
  const after = list.closest('section').nextElementSibling;

  list.addEventListener('click', (event) => {
    const summary = event.target.closest('summary');
    if (!summary || event.defaultPrevented || reducedMotion.matches) return;
    event.preventDefault(); // the browser would open it after this handler, too late to measure
    const chapter = summary.parentElement;
    const below = [];
    for (let next = chapter.nextElementSibling; next; next = next.nextElementSibling) below.push(next);
    if (after && after.getBoundingClientRect().top < window.innerHeight * 1.3) below.push(after);
    const before = below.map((element) => element.getBoundingClientRect().top);
    below.forEach((element) => element.getAnimations().forEach((animation) => { if (animation.id === 'glide') animation.cancel(); }));
    chapter.open = !chapter.open;
    below.forEach((element, i) => {
      const distance = before[i] - element.getBoundingClientRect().top;
      if (Math.abs(distance) < 1) return;
      element.animate([{ transform: `translateY(${distance}px)` }, { transform: 'none' }], { id: 'glide', duration: 900, easing: 'cubic-bezier(.22, .7, .2, 1)' });
    });
  });
}
