// mung-cuoi.js: the gift dialog, a sheet of paper with the seal (#gift-modal). Opens with #open-gift; closes with #gift-close, Escape or
// a press beside the sheet. The focus returns to #open-gift. Scroll lock: html.modal-open while any dialog is open.
const root = document.documentElement;
const opener = document.querySelector('#open-gift');
const dialog = document.querySelector('#gift-modal');
// The dialog is wider than the sheet, so that the shadow of the sheet is not cut.
const sheet = dialog.querySelector('.mung-to');

function syncScrollLock() {
  root.classList.toggle('modal-open', Boolean(document.querySelector('dialog[open]')));
}

if (typeof dialog.showModal === 'function') {
  opener.addEventListener('click', () => {
    if (dialog.open) return;
    // A classic scrollbar leaves when the page is locked: css/opening-album.css gives its width back.
    root.style.setProperty('--scrollbar-w', `${Math.max(0, window.innerWidth - root.clientWidth)}px`);
    dialog.showModal();
    syncScrollLock();
  });
  document.querySelector('#gift-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const box = sheet.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    syncScrollLock();
    // Safari does not focus a button on a tap, so the dialog cannot return the focus by itself.
    opener.focus({ preventScroll: true });
  });
} else {
  opener.hidden = true;   // an old browser without <dialog>: the note under the button says everything
}
