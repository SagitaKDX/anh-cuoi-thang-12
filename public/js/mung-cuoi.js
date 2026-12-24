// mung-cuoi.js: the gift dialog, a red wedding envelope (#gift-modal). Opens with #open-gift; closes with #gift-close, Escape or
// a press on the backdrop. The focus returns to #open-gift. Scroll lock: html.modal-open while any dialog is open.
const root = document.documentElement;
const opener = document.querySelector('#open-gift');
const envelope = document.querySelector('#gift-modal');

function syncScrollLock() {
  root.classList.toggle('modal-open', Boolean(document.querySelector('dialog[open]')));
}

if (typeof envelope.showModal === 'function') {
  opener.addEventListener('click', () => {
    if (envelope.open) return;
    // A classic scrollbar leaves when the page is locked: css/phan-hoi-am.css gives its width back.
    root.style.setProperty('--scrollbar-w', `${Math.max(0, window.innerWidth - root.clientWidth)}px`);
    envelope.showModal();
    syncScrollLock();
  });
  document.querySelector('#gift-close').addEventListener('click', () => envelope.close());
  envelope.addEventListener('click', (event) => {
    if (event.target !== envelope) return;
    const box = envelope.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) envelope.close();
  });
  envelope.addEventListener('close', () => {
    syncScrollLock();
    // Safari does not focus a button on a tap, so the dialog cannot return the focus by itself.
    opener.focus({ preventScroll: true });
  });
}
