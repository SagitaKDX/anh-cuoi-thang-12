// scroll-moments.js: the shared reveal engine, the drawn progress lines, the dust and the rest of ambient motion.
//
// ---- Reveal ---- Markup opts in with data-verb="rise" | "photo" | "fade" | "draw" | "stamp" (css/scroll-moments.css).
// The engine adds .is-shown once, when the element enters the screen, and .is-done when it has settled. It starts only after the page
// is visible (html.thiep-open, event thiep:shown). Pieces that enter together get --i = 0, 1, 2 ... (4 at most), so they
// follow one another. A piece that the guest has already passed is in place at once.
// The engine sets html.moments when it starts; the start states hide nothing before that. With prefers-reduced-motion: reduce
// it does nothing: the CSS then shows every final state. To add elements later, dispatch 'thiep:scan' on document.
const root = document.documentElement;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const waiting = new Set();
const seen = new WeakSet();
const LONGEST = 3000; // ms: the longest verb with its delay; after it every piece is at rest
let observer;

function show(element, order = 0) {
  waiting.delete(element);
  if (observer) observer.unobserve(element);
  if (element.classList.contains('is-shown')) return;
  if (order > 0) element.style.setProperty('--i', String(Math.min(order, 4)));
  element.classList.add('is-shown');
  window.setTimeout(() => element.classList.add('is-done'), LONGEST);
}
function showAtOnce(element) {
  waiting.delete(element);
  if (observer) observer.unobserve(element);
  element.classList.add('is-shown', 'is-done');
}

function scan() {
  const elements = [...document.querySelectorAll('[data-verb]')].filter((element) => !seen.has(element));
  if (!elements.length) return;
  elements.forEach((element) => { seen.add(element); });
  if (!('IntersectionObserver' in window)) { elements.forEach(showAtOnce); return; }
  if (!observer) {
    // The top margin reaches far above the screen: a piece that a jump or a fast scroll has passed also counts.
    observer = new IntersectionObserver((entries) => {
      let order = 0;
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        if (entry.boundingClientRect.bottom <= 0) { showAtOnce(entry.target); return; }
        show(entry.target, order);
        order += 1;
      });
    }, { rootMargin: '40000px 0px -8% 0px' });
  }
  elements.forEach((element) => { waiting.add(element); observer.observe(element); });
}

// The last pieces of the page can stand in the lowest 8% of the screen: at the end of the page everything has arrived.
function checkEnd() {
  if (!waiting.size || window.innerHeight + window.scrollY < root.scrollHeight - 4) return;
  let order = 0;
  [...waiting].forEach((element) => { if (element.getClientRects().length) { show(element, order); order += 1; } });
}

// Only this function sets html.moments. A piece that is in view at this moment has been seen: it stays as it is.
let armed = false;
function arm() {
  if (reducedMotion.matches) return;
  if (!armed) {
    document.querySelectorAll('[data-verb]').forEach((element) => {
      const box = element.getBoundingClientRect();
      if (box.height > 0 && box.bottom > 0 && box.top < window.innerHeight) {
        element.classList.add('is-shown', 'is-done');
        seen.add(element);
      }
    });
    root.classList.add('moments');
    armed = true;
    window.addEventListener('scroll', checkEnd, { passive: true });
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

// ---- Dust in the light ---- <div class="dust" data-dust="11">: a fixed spread of small lit points (css/base.css), 24 at most on the page.
if (!reducedMotion.matches) {
  let seed = 11;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  let left = 24;
  document.querySelectorAll('[data-dust]').forEach((box) => {
    const count = Math.min(Number(box.dataset.dust) || 0, left);
    left -= count;
    for (let i = 0; i < count; i += 1) {
      const point = document.createElement('i');
      const wide = i % 4 === 0;
      const size = `${(wide ? 12 + random() * 20 : 2.5 + random() * 4).toFixed(1)}px`;
      Object.assign(point.style, {
        left: `${(random() * 100).toFixed(1)}%`, top: `${(18 + random() * 72).toFixed(1)}%`, width: size, height: size,
        animationDuration: `${(13 + random() * 13).toFixed(1)}s`, animationDelay: `-${(random() * 24).toFixed(1)}s`,
      });
      point.style.setProperty('--o', (wide ? 0.1 + random() * 0.14 : 0.35 + random() * 0.4).toFixed(2));
      point.style.setProperty('--x', `${((random() - 0.3) * 70).toFixed(0)}px`);
      point.style.setProperty('--y', `${(-40 - random() * 90).toFixed(0)}px`);
      box.append(point);
    }
  });
}

// ---- Rest ---- Ambient motion inside [data-ambient] runs only while the element is on the screen; in a hidden tab nothing moves.
if ('IntersectionObserver' in window) {
  const ambient = new IntersectionObserver((entries) => {
    entries.forEach((entry) => entry.target.classList.toggle('is-resting', !entry.isIntersecting));
  });
  document.querySelectorAll('[data-ambient]').forEach((element) => ambient.observe(element));
}
document.addEventListener('visibilitychange', () => root.classList.toggle('is-asleep', document.hidden));
