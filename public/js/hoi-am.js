// hoi-am.js: the reply form (#rsvp-form), its saved state on this device, and the guest book (#wish-list).
// The page sends nothing anywhere. After a save, #rsvp-send hands the answer to the share sheet of the device (or copies it), and the
// guest sends it to the couple. Storage: localStorage 'tien-anh-thanh-thu-invitation-v2' = { rsvp, wishes }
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
const STATE_CHANGED = 'Quý khách có thay đổi chưa lưu. Xin bấm “Cập nhật câu trả lời”.';
const COPIED = 'Đã sao chép. Xin dán vào tin nhắn gửi cô dâu chú rể.';
const COPY_BY_HAND = 'Xin sao chép lời nhắn này và gửi cho cô dâu chú rể.';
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
const notice = $('#rsvp-notice');
const sendButton = $('#rsvp-send');
const sendNote = $('#rsvp-send-note');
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
let stored = false;   // the answer in the form is kept on this device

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

// What the guest chose, in the words of the form: "sẽ tham dự, 2 người".
function answerWords(rsvp) {
  const words = (field, value) => field.querySelector(`option[value="${value}"]`).textContent;
  const choice = words(attendanceField, rsvp.attendance);
  const text = rsvp.attendance === 'no' ? choice : `${choice}, ${words(countField, rsvp.count)}`;
  return text[0].toLowerCase() + text.slice(1);
}
function showDone(saved) {
  doneText.textContent = `${state.rsvp.name}: ${answerWords(state.rsvp)}.\n${saved ? DONE_SAVED : DONE_NOT_SAVED}`;
  doneSeal.toggleAttribute('hidden', !saved);
  done.hidden = false;
  sendButton.hidden = false;
  stateLine.textContent = saved ? STATE_SAVED : DONE_NOT_SAVED;
  notice.hidden = !saved;   // it says "saved on this device": not true when the browser refuses
}
function hideDone() {
  done.hidden = true;
  sendButton.hidden = true;
  sendNote.textContent = '';
  form.querySelector('.don-chep')?.remove();
}
const hasChanges = () => nameField.value.trim() !== state.rsvp.name || attendanceField.value !== state.rsvp.attendance
  || (attendanceField.value === 'yes' && countField.value !== state.rsvp.count) || wishField.value.trim() !== state.rsvp.wish.trim();

function messageText() {
  const { name, wish } = state.rsvp;
  const lines = ['Xác nhận dự Lễ Thành Hôn Thanh Thư & Tiến Anh, 17 giờ 00, Chủ nhật 03.01.2027.', `${name}: ${answerWords(state.rsvp)}.`];
  if (wish) lines.push(`Lời chúc: ${wish}`);
  return lines.join('\n');
}
// An in-app browser can refuse the clipboard: then the message stands in a box, selected, ready to copy by hand.
async function copyMessage(text) {
  try { await navigator.clipboard.writeText(text); sendNote.textContent = COPIED; return; } catch { /* the older way */ }
  form.querySelector('.don-chep')?.remove();
  const box = document.createElement('textarea');
  box.className = 'don-chep';
  box.readOnly = true;
  box.rows = 5;
  box.value = text;
  box.setAttribute('aria-label', COPY_BY_HAND);
  sendNote.after(box);
  box.focus({ preventScroll: true });
  box.setSelectionRange(0, text.length);
  let copied = false;
  try { copied = document.execCommand('copy'); } catch { /* The guest copies it. */ }
  sendNote.textContent = copied ? COPIED : COPY_BY_HAND;
  if (copied) { box.remove(); sendButton.focus({ preventScroll: true }); }
}
async function sendAnswer() {
  if (!state.rsvp) return;
  const text = messageText();
  sendNote.textContent = '';
  if (navigator.share) {
    try { await navigator.share({ text }); return; } catch (error) { if (error?.name === 'AbortError') return; }
  }
  await copyMessage(text);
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
  stored = true;
  showDone(true);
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
  if (!state.rsvp) return;
  // The message and the button belong to the saved answer: they leave as soon as the fields differ from it.
  if (hasChanges()) {
    hideDone();
    if (stored) stateLine.textContent = STATE_CHANGED;
  } else showDone(stored);
});
sendButton.addEventListener('click', sendAnswer);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = nameField.value.trim();
  if (!name) {
    showNameError(true);
    hideDone();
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
  stored = saved;
  submitButton.textContent = saved ? LABEL_UPDATE : LABEL_FIRST;
  hideDone();
  showDone(saved);
  done.focus({ preventScroll: true });
  done.scrollIntoView({ block: 'center', behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  if (saved) stampSeal();
});
