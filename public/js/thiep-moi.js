// thiep-moi.js: the page bootstrap, the cover state machine and the ground of the header. Nothing else lives here.
// Other modules never import this file. They listen to its events and read its classes.
//
// Events (dispatched on document):
//   thiep:open   detail { music, via, replay }
//                The guest's decision, dispatched in the same task as the tap (so music may start inside the gesture).
//                via: 'open' (#open-btn or #open-seal), 'skip' (#skip-envelope or Escape), 'start' (the page started open).
//                music is true only for via 'open' on the first opening; false on skip, on a replay and on a start without cover.
//   thiep:shown  detail { via, replay }
//                The guest has the page now: the film has ended, the cover starts to fade, or there is no cover.
//                The reveal engine waits for it.
// Classes on <html>: js (inline script), cover-pending (inline script, until the cover is up or the page starts open),
//                    cover-on (the cover dialog is open), thiep-open (the page was shown at least once), modal-open (scroll lock),
//                    thiep-arrive (the hero plays its half of the film: css/portrait-depth.css, css/thiep-moi.css).
// Classes on dialog#envelope: is-opening (the film runs), is-leaving (the cover fades), is-back (a replay: the cover fades in),
//                    has-keys (the guest uses a keyboard: the full focus ring).
// Classes on .site-header: is-scrolled (the guest has left the top of the page), is-dusk (the header stands on the closing),
//                    is-night (it stands on the dark part of the closing).
// Storage: sessionStorage 'thiep-da-mo' = '1' after the guest opened or skipped the cover in this tab.

const root = document.documentElement;
const $ = (selector) => document.querySelector(selector);
const cover = $('#envelope');
const page = $('#invitation');
const hint = $('#cover-hint');
const header = $('.site-header');
const themeColor = $('meta[name="theme-color"]');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// ---- Timing, in milliseconds. The film itself lives in css/opening-album.css: its length is the custom property --film there. ----
const TIMING = Object.freeze({
  film: 4100,       // used only when --film cannot be read
  failsafe: 1500,   // the page opens this long after the film should have ended, if the film stalls
  hint: 750,        // the hint has faded: its text becomes the greeting for a screen reader
  secondTap: 600,   // a second tap this long after the first ends the cover at once
  skip: 300,        // fade of the cover: "Xem thiệp ngay", Escape, a second tap
  plain: 600,       // fade of the cover: reduced motion
  calm: 900,        // fade of the cover: a phone that cannot play the film
  back: 600,        // a replay: the cover fades in, then the page under it goes to the top
});
const HINT_IDLE = 'Chạm nhẹ vào dấu son. Thiệp có nhạc nền.';
const HINT_OPENING = 'Kính mời quý khách.';
const STORAGE_OPENED = 'thiep-da-mo';
const COLOR_DUSK = '#5f3a25';   // --dusk
const COLOR_PAGE = '#f8f0e1';   // --ivory

// 'closed' (cover up, waiting), 'opening' (the film runs), 'leaving' (the cover fades), 'open' (no cover).
let state = 'open';
let isReplay = false;
let via = 'start';
let timers = [];
let arriveTimer = 0;
let tappedAt = 0;
let slowFrames = false;
let pageShown = false;
let readingAt = 0;        // where the guest was reading when a replay began

const later = (run, delay) => { timers.push(window.setTimeout(run, delay)); };
const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
const announce = (name, detail) => document.dispatchEvent(new CustomEvent(name, { detail }));

function wasOpened() {
  try { return sessionStorage.getItem(STORAGE_OPENED) === '1'; } catch { return false; }
}
function rememberOpened() {
  try { sessionStorage.setItem(STORAGE_OPENED, '1'); } catch { /* A private tab shows the cover again. */ }
}
function syncScrollLock() {
  root.classList.toggle('modal-open', Boolean(document.querySelector('dialog[open]')));
}

// A very weak phone gets a calm fade in place of the film.
function canFilm() {
  if (slowFrames) return false;
  return !(navigator.deviceMemory && navigator.deviceMemory <= 1);
}
// A device with four cores or fewer is measured on the idle cover: 24 frames, average gap above 34 ms means slow.
function probeFrames() {
  if (!(navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4)) return;
  let count = 0;
  let first = 0;
  const step = (now) => {
    if (state !== 'closed' || document.hidden) return;
    if (!first) first = now;
    count += 1;
    if (count <= 24) { requestAnimationFrame(step); return; }
    slowFrames = (now - first) / 24 > 34;
  };
  // The first second belongs to the photographs and the fonts.
  later(() => requestAnimationFrame(step), 1000);
}
function filmLength() {
  const value = getComputedStyle(cover).getPropertyValue('--film').trim();
  const number = parseFloat(value);
  if (!(number > 0)) return TIMING.film;
  return value.endsWith('ms') ? number : number * 1000;
}
// The pictures of the film are ready before the guest taps.
function decodePictures() {
  document.querySelectorAll('#envelope img, .hero-img').forEach((picture) => { picture.decode?.().catch(() => {}); });
}

function stopArrival() {
  window.clearTimeout(arriveTimer);
  root.classList.remove('thiep-arrive');
}
// The half of the film that plays in the hero. It has its own end: when the guest ends the cover early, the names still arrive in peace.
function startArrival(length) {
  stopArrival();
  root.classList.add('thiep-arrive');
  arriveTimer = window.setTimeout(stopArrival, length + 100);
}

function showPage() {
  if (pageShown) return;
  pageShown = true;
  root.classList.remove('cover-pending');
  root.classList.add('thiep-open');
  themeColor?.setAttribute('content', COLOR_PAGE);
  announce('thiep:shown', { via, replay: isReplay });
}

// The cover is opaque now: the page under it goes to its top and the hero waits for its entrance.
function setStage() {
  if (root.classList.contains('cover-on')) return;
  window.scrollTo(0, 0);
  root.classList.add('cover-on');
}

function showCover() {
  clearTimers();
  stopArrival();
  state = 'closed';
  pageShown = false;
  cover.classList.remove('is-opening', 'is-leaving');
  cover.classList.toggle('is-back', isReplay);
  hint.textContent = HINT_IDLE;
  // A classic scrollbar leaves when the page is locked. The page keeps its width (css/opening-album.css reads
  // --scrollbar-w), so nothing shifts when the scrollbar returns at the end of the film.
  if (!root.classList.contains('modal-open')) root.style.setProperty('--scrollbar-w', `${Math.max(0, window.innerWidth - root.clientWidth)}px`);
  if (!cover.open) cover.showModal();
  syncScrollLock();
  themeColor?.setAttribute('content', COLOR_DUSK);
  if (isReplay) later(setStage, TIMING.back); else setStage();
  root.classList.remove('cover-pending');
  decodePictures();
  probeFrames();
}

// The cover fades and the page shows under it.
function leave(fade) {
  if (state === 'leaving' || state === 'open') return;
  clearTimers();
  state = 'leaving';
  cover.style.setProperty('--fade', `${fade}ms`);
  cover.classList.remove('is-back');
  cover.classList.add('is-leaving');
  // Without a film the hero stands complete under the cover before the cover clears.
  root.classList.remove('cover-on');
  // A guest who leaves a replay without the film goes back to the line where the reading stopped.
  if (isReplay && via === 'skip') window.scrollTo(0, readingAt);
  showPage();
  later(finish, fade);
}

function finish() {
  clearTimers();
  const wasUp = state !== 'open';
  state = 'open';
  if (cover.open) cover.close();
  cover.classList.remove('is-opening', 'is-leaving', 'is-back');
  root.classList.remove('cover-on', 'cover-pending');
  syncScrollLock();
  showPage();
  // After the first opening the guest starts at the top of the card. After a replay the focus returns to #replay-btn
  // (set here: Safari does not focus a button on a mouse click, so the dialog cannot return the focus by itself).
  if (wasUp) ((isReplay && $('#replay-btn')) || page).focus({ preventScroll: true });
}

// #open-btn and #open-seal: the explicit opening. Only this path may start the music.
function openCover() {
  if (state !== 'closed') return;
  state = 'opening';
  via = 'open';
  tappedAt = performance.now();
  rememberOpened();
  announce('thiep:open', { music: !isReplay, via, replay: isReplay });
  clearTimers();
  setStage();
  if (reducedMotion.matches || !canFilm()) {
    hint.textContent = HINT_OPENING;
    leave(reducedMotion.matches ? TIMING.plain : TIMING.calm);
    return;
  }
  const length = filmLength();
  cover.classList.remove('is-back');
  cover.classList.add('is-opening');
  startArrival(length);
  later(() => { hint.textContent = HINT_OPENING; }, TIMING.hint);
  // The end of the film is the end of the animation cover-clock. This is the failsafe.
  later(finish, length + TIMING.failsafe);
}

// #skip-envelope and Escape: the page shows within TIMING.skip and no music starts.
function skipCover() {
  if (state === 'closed') {
    via = 'skip';
    rememberOpened();
    announce('thiep:open', { music: false, via, replay: isReplay });
    clearTimers();
    setStage();
  }
  leave(TIMING.skip);
}

function replayCover() {
  isReplay = true;
  readingAt = window.scrollY;
  showCover();
}

const canCover = Boolean(cover && page && hint && typeof cover.showModal === 'function');
if (canCover) {
  $('#open-btn')?.addEventListener('click', openCover);
  $('#open-seal')?.addEventListener('click', openCover);
  $('#skip-envelope')?.addEventListener('click', skipCover);
  $('#replay-btn')?.addEventListener('click', replayCover);
  // A guest who taps again during the film wants the page now.
  cover.addEventListener('click', () => {
    if (state === 'opening' && performance.now() - tappedAt >= TIMING.secondTap) leave(TIMING.skip);
  });
  cover.addEventListener('animationend', (event) => {
    if (event.animationName === 'cover-clock' && state === 'opening') finish();
  });
  // The full focus ring belongs to a guest with a keyboard (css/opening-album.css).
  cover.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') { event.preventDefault(); skipCover(); } else cover.classList.add('has-keys');
  });
  cover.addEventListener('pointerdown', () => cover.classList.remove('has-keys'));
  // The back gesture of Android also closes a dialog.
  cover.addEventListener('cancel', (event) => { event.preventDefault(); skipCover(); });
  // The dialog can close by another path (a second back gesture): bring the state in line.
  cover.addEventListener('close', () => {
    if (state === 'open') { syncScrollLock(); return; }
    finish();
  });
  reducedMotion.addEventListener('change', () => {
    if (!reducedMotion.matches) return;
    stopArrival();
    if (state === 'opening') leave(TIMING.plain);
  });
}

// Without <dialog> there is no scene to replay.
if (!canCover) $('#replay-btn')?.setAttribute('hidden', '');

// ---- Header ---- Transparent over the hero photograph; ivory once the guest has scrolled; without a ground over the closing (css/thiep-moi.css).
if (header) {
  let ticking = false;
  const closing = $('.ket');
  const words = $('.ket-cot > :first-child');
  const ground = () => {
    ticking = false;
    header.classList.toggle('is-scrolled', window.scrollY > 24);
    if (!closing || !words) return;
    const foot = header.offsetHeight;
    header.classList.toggle('is-dusk', closing.getBoundingClientRect().top < foot);
    // The ridge begins about 120 px above the seal.
    header.classList.toggle('is-night', words.getBoundingClientRect().top - 120 < foot);
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(ground); } }, { passive: true });
  ground();
}

// ---- Start ---- The page starts open (no cover, no music, focus not moved) when the URL has a hash,
// when the guest already opened or skipped the cover in this tab, or when the cover cannot run. It also stays open when
// html.cover-pending is gone: this file arrived after the 3 s limit of the inline script, and the guest is already reading.
const startsOpen = !canCover || !root.classList.contains('cover-pending') || window.location.hash.length > 1 || wasOpened();
if (startsOpen) {
  root.classList.remove('cover-pending');
  root.classList.add('thiep-open');
  // Wait until every module has run, so each listener is in place.
  const tell = () => {
    announce('thiep:open', { music: false, via: 'start', replay: false });
    announce('thiep:shown', { via: 'start', replay: false });
  };
  if (document.readyState === 'complete') window.setTimeout(tell, 0);
  else document.addEventListener('DOMContentLoaded', tell, { once: true });
} else {
  showCover();
}
