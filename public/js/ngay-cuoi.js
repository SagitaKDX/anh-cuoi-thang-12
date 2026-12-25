// ngay-cuoi.js: the countdown to the wedding time, 17:00 on 03/01/2027 in Việt Nam.
// Once a second it writes #cd-days, #cd-hours, #cd-mins and #cd-secs. The figures change with no animation.
// From 17:00 the figures leave and #cd-done says that the wedding is taking place; from 19:30 (the end in le-thanh-hon.ics) it
// says that the wedding has taken place, and the timer stops.
// The block (.dem-nguoc-cot) is hidden in the markup and shows after the first count, so false figures never show.
// Every tick reads the clock through Date.now(), so a test can replace Date.now and wait one second.
const TARGET = Date.parse('2027-01-03T17:00:00+07:00');
const END = Date.parse('2027-01-03T19:30:00+07:00');
const DURING = 'Hôn lễ đang diễn ra. Kính mời quý khách.';
const AFTER = 'Hôn lễ đã diễn ra. Xin cảm ơn quý khách.';
const cells = ['cd-days', 'cd-hours', 'cd-mins', 'cd-secs'].map((id) => document.getElementById(id));
const doneNote = document.getElementById('cd-done');
const block = doneNote?.closest('.dem-nguoc-cot');
const figures = block?.querySelector('.countdown');
let timer = 0;

// The days, hours, minutes and seconds from `now` to `target` (both in milliseconds). Never below zero.
export function countdownParts(now, target = TARGET) {
  const left = Math.max(0, target - now);
  return [Math.floor(left / 86400000), Math.floor(left / 3600000) % 24, Math.floor(left / 60000) % 60, Math.floor(left / 1000) % 60];
}

function stop() {
  window.clearInterval(timer);
  timer = 0;
}

function render() {
  const now = Date.now();
  countdownParts(now).forEach((value, index) => {
    const cell = cells[index];
    const text = String(value).padStart(2, '0');
    if (cell && cell.textContent !== text) cell.textContent = text;
  });
  if (doneNote) {
    const line = now < END ? DURING : AFTER;
    if (doneNote.textContent !== line) doneNote.textContent = line;
    doneNote.hidden = now < TARGET;
  }
  if (figures) figures.hidden = now >= TARGET;
  if (block) block.hidden = false;
  const over = now >= END;
  if (over) stop();
  return over;
}

function start() {
  stop();
  if (!render()) timer = window.setInterval(render, 1000);
}

start();
// A hidden tab needs no ticks. The count is right again as soon as the guest comes back.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stop();
  else start();
});
