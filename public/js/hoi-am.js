// hoi-am.js: the reply form (#rsvp-form), its saved state on this device, and the guest book (#wish-list).
// Nothing is sent anywhere. Storage: localStorage 'tien-anh-thanh-thu-invitation-v2' = { rsvp, wishes }
//   rsvp    { name, attendance: 'yes' | 'no', count: '1'..'5', wish }
//   wishes  [{ name, text }], newest first. The first save adds the guest's wish; an update replaces it.
// Guest text goes into the page with textContent only.
const $ = (selector) => document.querySelector(selector);

const STORAGE_KEY = 'tien-anh-thanh-thu-invitation-v2';
const MAX_NAME = 100;
const MAX_WISH = 1000;
const MAX_WISHES = 20;
const LABEL_FIRST = 'Lưu trên thiết bị này';
const LABEL_UPDATE = 'Cập nhật câu trả lời';
const DONE_SAVED = 'Đã lưu trên thiết bị này, chưa gửi đến cô dâu chú rể. Cảm ơn quý khách.';
const STATE_SAVED = 'Câu trả lời của quý khách đang được lưu trên thiết bị này, chưa gửi đến cô dâu chú rể.';
const DONE_NOT_SAVED = 'Trình duyệt chưa cho phép lưu. Thông tin chỉ được giữ trong lần xem này.';

const form = $('#rsvp-form');
const nameField = $('#guest-name');
const nameError = $('#guest-name-error');
const attendanceField = $('#guest-attendance');
const countField = $('#guest-count');
const countBox = $('#guest-count-box');
const wishField = $('#guest-wish');
const wishLimit = $('#guest-wish-limit');
const stateLine = $('#rsvp-state');
const submitButton = $('#rsvp-submit');
const done = $('#rsvp-done');
const doneText = $('#rsvp-done-text');
const doneSeal = done.querySelector('.seal');
const wishList = $('#wish-list');
const wishEmpty = $('#wish-empty');
const wishLocal = $('#wish-local');
const wishTemplate = $('#wish-template');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const isWish = (wish) => typeof wish?.name === 'string' && typeof wish?.text === 'string' && wish.text.trim() !== '';
const sameWish = (a, b) => a.name === b.name && a.text === b.text;

function readState() {
  const state = { rsvp: null, wishes: [] };
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (!stored || typeof stored !== 'object') return state;
    if (Array.isArray(stored.wishes)) state.wishes = stored.wishes.filter(isWish).slice(0, MAX_WISHES).map((wish) => ({ name: wish.name.slice(0, MAX_NAME), text: wish.text.slice(0, MAX_WISH) }));
    if (stored.rsvp && typeof stored.rsvp.name === 'string' && stored.rsvp.name.trim()) {
      const name = stored.rsvp.name.slice(0, MAX_NAME);
      // An answer saved by the earlier version of the page has no wish field: its wish is the newest one with the same name.
      const wish = typeof stored.rsvp.wish === 'string' ? stored.rsvp.wish : state.wishes.find((item) => item.name === name)?.text || '';
      state.rsvp = {
        name,
        attendance: stored.rsvp.attendance === 'no' ? 'no' : 'yes',
        count: ['1', '2', '3', '4', '5'].includes(String(stored.rsvp.count)) ? String(stored.rsvp.count) : '1',
        wish: wish.slice(0, MAX_WISH),
      };
    }
  } catch { /* A private browser can still use the form during this visit. */ }
  return state;
}
function writeState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); return true; } catch { return false; }
}

const state = readState();

function renderWishes() {
  wishList.querySelectorAll('.local-wish').forEach((item) => item.remove());
  const fragment = document.createDocumentFragment();
  state.wishes.forEach((wish) => {
    const entry = wishTemplate.content.cloneNode(true);
    entry.querySelector('.local-wish-text').textContent = wish.text;
    entry.querySelector('cite').textContent = wish.name;
    fragment.append(entry);
  });
  wishLocal.before(fragment);
  wishEmpty.hidden = state.wishes.length > 0;
  wishLocal.hidden = state.wishes.length === 0;
  // The seal of a new entry joins the reveal engine (js/scroll-moments.js).
  document.dispatchEvent(new CustomEvent('thiep:scan'));
}

function syncAttendance() {
  const away = attendanceField.value === 'no';
  countField.disabled = away;
  countBox.hidden = away;
}

// The field stops at its maxlength without a word, so a long wish pasted from a chat would lose its end unseen.
function syncWishLimit() {
  wishLimit.hidden = wishField.value.length < MAX_WISH;
}

function showNameError(show) {
  nameError.hidden = !show;
  if (show) {
    nameField.setAttribute('aria-invalid', 'true');
    nameField.setAttribute('aria-describedby', nameError.id);
  } else {
    nameField.removeAttribute('aria-invalid');
    nameField.removeAttribute('aria-describedby');
  }
}

function showDone(message, sealed) {
  doneText.textContent = message;
  doneSeal.toggleAttribute('hidden', !sealed);
  done.hidden = false;
}
function stampSeal() {
  if (reducedMotion.matches || !doneSeal.animate) return;
  doneSeal.animate([{ opacity: 0, transform: 'scale(1.1)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 900, delay: 450, easing: 'cubic-bezier(.19, .78, .26, 1)', fill: 'backwards' });
}

if (state.rsvp) {
  nameField.value = state.rsvp.name;
  attendanceField.value = state.rsvp.attendance;
  countField.value = state.rsvp.count;
  wishField.value = state.rsvp.wish;
  submitButton.textContent = LABEL_UPDATE;
  stateLine.textContent = STATE_SAVED;
  showDone(DONE_SAVED, true);
}
syncAttendance();
renderWishes();

// The page shows its own message under the field, in place of the bubble of the browser.
form.noValidate = true;
submitButton.disabled = false;

attendanceField.addEventListener('change', syncAttendance);
form.addEventListener('input', () => {
  if (nameField.value.trim()) showNameError(false);
  syncWishLimit();
  // The fields no longer match what was saved, so the message must not claim it.
  done.hidden = true;
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = nameField.value.trim();
  if (!name) {
    showNameError(true);
    done.hidden = true;
    nameField.focus();
    return;
  }
  showNameError(false);
  const wish = wishField.value.trim();
  const previous = state.rsvp?.wish ? { name: state.rsvp.name, text: state.rsvp.wish } : null;
  const current = wish ? { name, text: wish } : null;
  if (!(previous && current && sameWish(previous, current) && state.wishes.some((item) => sameWish(item, current)))) {
    state.wishes = state.wishes.filter((item) => !(previous && sameWish(item, previous)) && !(current && sameWish(item, current)));
    if (current) state.wishes = [current, ...state.wishes].slice(0, MAX_WISHES);
    renderWishes();
  }
  state.rsvp = { name, attendance: attendanceField.value, count: countField.value, wish };
  const saved = writeState();
  submitButton.textContent = saved ? LABEL_UPDATE : LABEL_FIRST;
  if (saved) stateLine.textContent = STATE_SAVED;
  showDone(saved ? DONE_SAVED : DONE_NOT_SAVED, saved);
  done.focus({ preventScroll: true });
  done.scrollIntoView({ block: 'center', behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  if (saved) stampSeal();
});
