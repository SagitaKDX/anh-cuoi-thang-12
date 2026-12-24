// scroll-moments.js: the shared reveal engine.
//
// Markup opts in with data-verb="hinge" | "polish" | "gild" | "stamp" | "leaf" (base states: css/scroll-moments.css).
// The engine adds .is-shown once (and .is-done when the animation has ended), when 35% of the element is in view (or when it fills half of the viewport),
// and only after the page is visible (html.thiep-open, event thiep:shown). Siblings that share a verb get --i = 0, 1, 2 ...
// The engine sets html.moments when it starts; the start states hide nothing before that.
// With prefers-reduced-motion: reduce it does nothing: the CSS then shows every final state. To add elements later, dispatch 'thiep:scan' on document.
const root = document.documentElement;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const seen = new WeakSet();
let observer;

function show(element) {
  if (element.classList.contains('is-shown')) return;
  element.style.willChange = 'transform, opacity';
  const settle = (event) => {
    if (event && event.target !== element) return;
    element.style.removeProperty('will-change');
    element.classList.add('is-done');
    element.removeEventListener('animationend', settle);
    element.removeEventListener('animationcancel', settle);
  };
  element.addEventListener('animationend', settle);
  element.addEventListener('animationcancel', settle);
  window.setTimeout(settle, 2600);
  element.classList.add('is-shown');
}

function scan() {
  const elements = [...document.querySelectorAll('[data-verb]')].filter((element) => !seen.has(element));
  if (!elements.length) return;
  elements.forEach((element) => {
    seen.add(element);
    const verb = element.dataset.verb;
    const peers = [...element.parentElement.children].filter((peer) => peer.dataset.verb === verb);
    if (peers.length > 1) element.style.setProperty('--i', String(peers.indexOf(element)));
  });
  if (!('IntersectionObserver' in window)) { elements.forEach(show); return; }
  if (!observer) {
    observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const viewport = entry.rootBounds ? entry.rootBounds.height : window.innerHeight;
        if (entry.intersectionRatio < 0.35 && entry.intersectionRect.height < viewport * 0.5) return;
        show(entry.target);
        observer.unobserve(entry.target);
      });
    }, { threshold: [0, 0.2, 0.35, 0.6, 1] });
  }
  elements.forEach((element) => observer.observe(element));
}

// The hidden start states exist only under html.moments (css/scroll-moments.css), and only this function sets that class. So a
// script that did not load leaves every piece in place. A piece that is in view at this moment has been seen: it stays as it is.
let armed = false;
function arm() {
  if (reducedMotion.matches) return;
  if (!armed) {
    document.querySelectorAll('[data-verb]').forEach((element) => {
      const box = element.getBoundingClientRect();
      if (box.height > 0 && box.bottom > 0 && box.top < window.innerHeight) {
        element.classList.add('is-shown', 'is-done', 'is-seen');
        seen.add(element);
      }
    });
    root.classList.add('moments');
    armed = true;
  }
  scan();
}

document.addEventListener('thiep:shown', arm);
document.addEventListener('thiep:scan', () => { if (armed) scan(); });
if (root.classList.contains('thiep-open')) arm();
// A guest who turns reduced motion off mid-visit must not be left with hidden start states.
reducedMotion.addEventListener('change', () => { if (!reducedMotion.matches && root.classList.contains('thiep-open')) arm(); });

// ---- data-progress ----
// An element with the attribute data-progress receives --progress (0 to 1): 0 while its top edge is under the reading line
// (80% of the viewport height), 1 when its bottom edge has passed the line. data-progress="keep" holds the highest value, so
// what the scroll has drawn stays drawn. Elements that follow each other in the page fill one after another without a gap.
// Nothing runs with prefers-reduced-motion: reduce, so write the CSS with the fallback 1: var(--progress, 1).
const tracked = [...document.querySelectorAll('[data-progress]')].map((element) => ({ element, value: -1 }));
let trackFrame = 0;

function track() {
  trackFrame = 0;
  if (reducedMotion.matches) return;
  const line = window.innerHeight * 0.8;
  const boxes = tracked.map(({ element }) => element.getBoundingClientRect());
  tracked.forEach((item, i) => {
    let value = boxes[i].height > 0 ? Math.min(1, Math.max(0, (line - boxes[i].top) / boxes[i].height)) : 0;
    if (item.element.dataset.progress === 'keep') value = Math.max(value, item.value);
    if (value === item.value) return;
    item.value = value;
    item.element.style.setProperty('--progress', value.toFixed(4));
  });
}
function requestTrack() {
  if (!trackFrame && !reducedMotion.matches && root.classList.contains('thiep-open')) trackFrame = requestAnimationFrame(track);
}

if (tracked.length) {
  window.addEventListener('scroll', requestTrack, { passive: true });
  window.addEventListener('resize', requestTrack, { passive: true });
  document.addEventListener('thiep:shown', requestTrack);
  if ('ResizeObserver' in window) {
    const sizes = new ResizeObserver(requestTrack);
    tracked.forEach(({ element }) => sizes.observe(element));
  }
  reducedMotion.addEventListener('change', () => {
    tracked.forEach((item) => { item.value = -1; item.element.style.removeProperty('--progress'); });
    requestTrack();
  });
  requestTrack();
}
