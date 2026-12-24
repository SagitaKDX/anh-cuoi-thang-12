// thiep-moi.js: the page bootstrap and the cover state machine. Nothing else lives here.
// Other modules never import this file. They listen to its events and read its classes.
//
// Events (dispatched on document):
//   thiep:open   detail { music, via, replay }
//                The guest's decision, dispatched in the same task as the tap (so music may start inside the gesture).
//                via: 'open' (#open-btn or #open-seal), 'skip' (#skip-envelope or Escape), 'start' (the page started open).
//                music is true only for via 'open' on the first opening; false on skip, on a replay and on a start without cover.
//   thiep:shown  detail { via, replay }
//                The page is visible now: the glare starts to clear, the cover starts to fade, or there is no cover.
//                The reveal engine waits for it.
// Classes on <html>: js (inline script), cover-pending (inline script, until the cover is up or the page starts open),
//                    cover-on (the cover dialog is open), thiep-open (the page was shown at least once), modal-open (scroll lock),
//                    thiep-arrive (a real opening runs its follow-through in the hero; with thiep-arrive-flat for the simple opening).
// Classes on dialog#envelope: is-opening (from the tap to the end), is-3d (the full opening, set on the tap),
//                    is-leaving (the cover cross-fades).
// Storage: sessionStorage 'thiep-da-mo' = '1' after the guest opened or skipped the cover in this tab.

const root = document.documentElement;
const $ = (selector) => document.querySelector(selector);
const cover = $('#envelope');
const page = $('#invitation');
const hint = $('#cover-hint');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const shortScreen = window.matchMedia('(max-height: 479px)');

// ---- Opening timing, in milliseconds after the tap. css/opening-album.css holds the same numbers: change both together. ----
const TIMING = Object.freeze({
  press: 120,            // the medallion presses (scale 1 to .97)
  lift: 520,             // the medallion rises to the lintel
  shown: 1150,           // full opening: the glare starts to clear and the page is visible under it
  done: 2600,            // full opening: the view is through the door and the leaves have faded (CSS, 2300 to 2560); the dialog closes, the page scrolls
  flatShown: 1000,       // simple opening: the glare starts to clear
  flatLeave: 1700,       // simple opening: the cover starts its cross-fade (ends 200 ms later)
  settle: 4400,          // the last follow-through in the hero has ended
  fade: 200,             // cross-fade of the cover: end of the simple opening, skip, reduced motion
  secondTap: 600,        // a second tap on the door this long after the first ends the opening at once
  readableBy: 3200,      // limit: the page is readable and scrolls this long after the tap
  followThroughBy: 4400, // limit: the last follow-through ends
  skipBy: 300,           // limit: skip shows the page within this time
});
const HINT_IDLE = 'Chạm vào chữ Song Hỷ để mở cửa. Thiệp có nhạc nền.';
const HINT_OPENING = 'Kính mời quý khách.';
const STORAGE_OPENED = 'thiep-da-mo';

// 'closed' (cover up, waiting), 'opening', 'leaving', 'open' (no cover).
let state = 'open';
let isReplay = false;
let via = 'start';
let timers = [];
let arriveTimer = 0;
let tappedAt = 0;
let slowFrames = false;
let pageShown = false;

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

// The full opening needs 3D transforms and a device that can move four large layers. A phone in landscape
// has its own layout (the door on the left), which the simple opening serves.
function canSwing() {
  if (!window.CSS || !CSS.supports('transform-style', 'preserve-3d')) return false;
  if (shortScreen.matches || slowFrames) return false;
  if (navigator.deviceMemory && navigator.deviceMemory <= 2) return false;
  return true;
}
// A device with four cores or fewer is measured on the idle cover: 12 frames, average gap above 24 ms means slow.
function probeFrames() {
  if (!(navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4)) return;
  let count = 0;
  let first = 0;
  const step = (now) => {
    if (state !== 'closed') return;
    if (!first) first = now;
    count += 1;
    if (count <= 12) { requestAnimationFrame(step); return; }
    slowFrames = (now - first) / 12 > 24;
  };
  requestAnimationFrame(step);
}

function stopArrival() {
  window.clearTimeout(arriveTimer);
  root.classList.remove('thiep-arrive', 'thiep-arrive-flat');
}
// The follow-through in the hero: the picture clears, the name board swings in (phones) or the two leaves unfold
// (desktop), the gold arrives. Only after a real opening. The times are in css/thiep-moi.css and css/portrait-depth.css.
function startArrival(full) {
  stopArrival();
  root.classList.toggle('thiep-arrive-flat', !full);
  root.classList.add('thiep-arrive');
  arriveTimer = window.setTimeout(stopArrival, TIMING.settle - (full ? TIMING.shown : TIMING.flatShown));
}

function showPage() {
  if (pageShown) return;
  pageShown = true;
  root.classList.remove('cover-pending');
  root.classList.add('thiep-open');
  announce('thiep:shown', { via, replay: isReplay });
}

function showCover() {
  clearTimers();
  stopArrival();
  state = 'closed';
  pageShown = false;
  cover.classList.remove('is-opening', 'is-3d', 'is-leaving');
  hint.textContent = HINT_IDLE;
  // The doors open onto the top of the page.
  window.scrollTo(0, 0);
  // A classic scrollbar leaves when the page is locked. The page keeps its width (css/opening-album.css reads
  // --scrollbar-w), so nothing shifts when the scrollbar returns at the hand-over.
  if (!root.classList.contains('modal-open')) root.style.setProperty('--scrollbar-w', `${Math.max(0, window.innerWidth - root.clientWidth)}px`);
  if (!cover.open) cover.showModal();
  root.classList.add('cover-on');
  root.classList.remove('cover-pending');
  syncScrollLock();
  probeFrames();
}

// The cover cross-fades and the page shows under it.
function leave() {
  if (state === 'leaving' || state === 'open') return;
  clearTimers();
  state = 'leaving';
  cover.classList.add('is-leaving');
  showPage();
  later(finish, TIMING.fade);
}

function finish() {
  clearTimers();
  const wasUp = state !== 'open';
  state = 'open';
  if (cover.open) cover.close();
  cover.classList.remove('is-opening', 'is-3d', 'is-leaving');
  root.classList.remove('cover-on', 'cover-pending');
  syncScrollLock();
  // After the first opening the guest starts at the top of the card. After a replay the focus returns to #replay-btn
  // (set here: Safari does not focus a button on a mouse click, so the dialog cannot return the focus by itself).
  if (wasUp) ((isReplay && $('#replay-btn')) || page).focus({ preventScroll: true });
}

// #open-btn and #open-seal: the explicit opening. Only this path may start the music.
function openCover() {
  if (state === 'opening' && performance.now() - tappedAt >= TIMING.secondTap) { leave(); return; }
  if (state !== 'closed') return;
  state = 'opening';
  via = 'open';
  tappedAt = performance.now();
  rememberOpened();
  announce('thiep:open', { music: !isReplay, via, replay: isReplay });
  hint.textContent = HINT_OPENING;
  if (reducedMotion.matches) { leave(); return; }
  // The glare hides a late decode of the photograph.
  const photograph = $('.hero-portrait img');
  if (photograph && photograph.decode) photograph.decode().catch(() => {});
  const full = canSwing();
  cover.classList.toggle('is-3d', full);
  cover.classList.add('is-opening');
  later(() => { startArrival(full); showPage(); }, full ? TIMING.shown : TIMING.flatShown);
  later(full ? finish : leave, full ? TIMING.done : TIMING.flatLeave);
}

// #skip-envelope and Escape: the page shows within TIMING.skipBy and no music starts.
function skipCover() {
  if (state === 'closed') {
    via = 'skip';
    rememberOpened();
    announce('thiep:open', { music: false, via, replay: isReplay });
  }
  leave();
}

function replayCover() {
  isReplay = true;
  showCover();
}

// Desktop: the light on the dome of the medallion follows the pointer by a few pixels, as gilded metal does
// (css/opening-album.css reads --gloss-shift and --gloss-lift on .door-seal-gloss::after).
function followPointer() {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  let frame = 0;
  let shift = 0;
  let lift = 0;
  cover.addEventListener('pointermove', (event) => {
    if (state !== 'closed' || reducedMotion.matches) return;
    shift = (event.clientX / window.innerWidth - 0.5) * 28;
    lift = (event.clientY / window.innerHeight - 0.5) * 16;
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      cover.style.setProperty('--gloss-shift', `${shift.toFixed(1)}px`);
      cover.style.setProperty('--gloss-lift', `${lift.toFixed(1)}px`);
    });
  }, { passive: true });
}

const canCover = Boolean(cover && page && hint && typeof cover.showModal === 'function');
if (canCover) {
  $('#open-btn')?.addEventListener('click', openCover);
  $('#open-seal')?.addEventListener('click', openCover);
  $('#skip-envelope')?.addEventListener('click', skipCover);
  $('#replay-btn')?.addEventListener('click', replayCover);
  cover.addEventListener('cancel', (event) => { event.preventDefault(); skipCover(); });
  // The dialog can close by another path (Escape pressed twice): bring the state in line.
  cover.addEventListener('close', () => {
    if (state === 'open') { syncScrollLock(); return; }
    showPage();
    finish();
  });
  reducedMotion.addEventListener('change', () => {
    if (!reducedMotion.matches) return;
    stopArrival();
    if (state === 'opening') leave();
  });
  followPointer();
}

// Start. The page starts open (no cover, no music, focus not moved) when the URL has a hash,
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
