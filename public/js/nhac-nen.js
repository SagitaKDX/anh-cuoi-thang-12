// nhac-nen.js: the music button (#music-btn), the player panel (#music-panel) and the YouTube player (design spec 2.11).
//   1. Nothing loads from another host before the guest presses an opening (#open-btn, #open-seal) or a music control
//      (#music-btn, #music-info). The script tag of the player is written in loadPlayer() and nowhere else.
//   2. Music starts only after thiep:open with detail.music true, or after a press on #music-btn. Never after a skip.
//   3. The panel opens only on a press of the guest. When the player cannot start, #music-status says so in one line
//      beside the button.
//   4. A guest who turned the music off keeps it off on this device: localStorage 'thiep-tat-nhac' = '1', until the next "Bật nhạc".
//   5. The music pauses while the tab is hidden and goes on when the guest comes back.
// The button names what its next press does: "Bật nhạc", "Tắt nhạc", or "Mở trình phát nhạc" when the browser wants the
// guest to press play inside the player itself (iPhone).
const $ = (selector) => document.querySelector(selector);

const VIDEO_ID = '7o5XAg_EeLw';
const API_URL = 'https://www.youtube.com/iframe_api';
const PLAYER_HOST = 'https://www.youtube-nocookie.com';   // this host makes no request to the advertising hosts of Google
const VOLUME = 42;
const LOAD_LIMIT = 15000;   // the player must be ready within this time
const START_LIMIT = 2500;   // the sound must start within this time after the player is ready
const STATUS_TIME = 9000;   // a line that asks for something leaves after this time
const TELL_TIME = 5000;     // a line that only tells leaves sooner
const STATUS_WAIT = 1500;   // the line waits this long after the film, so that the photograph has its moment
const STORAGE_OFF = 'thiep-tat-nhac';

const button = $('#music-btn');
const panel = $('#music-panel');
const status = $('#music-status');
const info = $('#music-info');
const closeButton = $('#music-close');
const pressPlay = $('#music-goi');

let mode = 'off';           // 'off', 'loading', 'playing', 'blocked'
let player;
let loading;                // the promise of the player
let attempt = 0;
let pausedAt = 0;
let statusTimer = 0;
let shownAt = 0;
let panelOpener = info;
let toldHowToStop = false;
let resumeOnReturn = false;

const wanted = () => mode === 'loading' || mode === 'playing';

function setMode(next) {
  mode = next;
  const label = wanted() ? 'Tắt nhạc' : next === 'blocked' ? 'Mở trình phát nhạc' : 'Bật nhạc';
  button.classList.toggle('is-on', wanted());   // the notes without the stroke; the gold ring waits for the sound (is-playing)
  button.classList.toggle('is-playing', next === 'playing');
  button.toggleAttribute('aria-busy', false);
  if (next === 'loading') button.setAttribute('aria-busy', 'true');
  button.setAttribute('aria-label', label);
  button.title = label;
  pressPlay.hidden = next !== 'blocked';
}

function rememberOff(off) {
  try { if (off) localStorage.setItem(STORAGE_OFF, '1'); else localStorage.removeItem(STORAGE_OFF); } catch { /* A private browser asks again next time. */ }
}
function staysOff() {
  try { return localStorage.getItem(STORAGE_OFF) === '1'; } catch { return false; }
}

// A line for a screen reader. With visible true or 'tell' everybody sees it for a while, on a slip under the button: after the film,
// and until the guest scrolls on, so that it covers no words. A line break stands between its two sentences.
function say(message, visible = false) {
  window.clearTimeout(statusTimer);
  status.textContent = message;
  status.classList.remove('is-shown');
  if (visible) reveal(visible === 'tell' ? TELL_TIME : STATUS_TIME, inFilm());
}
const inFilm = () => document.documentElement.matches('.cover-on, .thiep-arrive');
function reveal(time, waited) {
  if (inFilm()) { statusTimer = window.setTimeout(reveal, 250, time, true); return; }
  if (waited) { statusTimer = window.setTimeout(reveal, STATUS_WAIT, time, false); return; }
  shownAt = window.scrollY;
  status.classList.add('is-shown');
  statusTimer = window.setTimeout(hideStatus, time);
}
function hideStatus() {
  window.clearTimeout(statusTimer);
  status.classList.remove('is-shown');
}

function openPanel(from) {
  panelOpener = from;
  panel.inert = false;
  panel.classList.add('is-expanded');
  info.setAttribute('aria-expanded', 'true');
  hideStatus();
  if (mode === 'blocked') say(pressPlay.textContent);
  closeButton.focus({ preventScroll: true });
}
function closePanel() {
  if (!panel.classList.contains('is-expanded')) return;
  const hadFocus = panel.contains(document.activeElement);
  panel.classList.remove('is-expanded');
  panel.inert = true;
  info.setAttribute('aria-expanded', 'false');
  if (hadFocus) panelOpener.focus({ preventScroll: true });
}

function fail() {
  attempt += 1;
  loading = undefined;
  try { player?.destroy?.(); } catch { /* The frame never came up. */ }
  player = undefined;
  if (!$('#yt-player-host')) {
    const host = document.createElement('div');
    host.id = 'yt-player-host';
    panel.querySelector('.music-khung').replaceChildren(host);
  }
  document.querySelector(`script[src="${API_URL}"]:not([data-ready])`)?.remove();
  panel.classList.add('is-failed');
  setMode('off');
  say('Chưa mở được nhạc.\nXin thử lại sau.', true);
}

function blocked() {
  setMode('blocked');
  if (panel.classList.contains('is-expanded')) say(pressPlay.textContent);
  else say('Nhạc chưa phát.\nXin chạm nút nhạc để mở trình phát.', true);
}

function loadApi() {
  if (window.YT?.Player) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    const script = document.createElement('script');
    window.onYouTubeIframeAPIReady = () => { previous?.(); script.setAttribute('data-ready', ''); resolve(); };
    script.src = API_URL;
    script.onerror = () => reject(new Error('Music unavailable'));
    document.head.append(script);
  });
}

function onPlayerState(event) {
  const states = window.YT.PlayerState;
  if (event.data === states.PLAYING) {
    if (document.hidden) { resumeOnReturn = resumeOnReturn || wanted(); player.pauseVideo(); return; }
    // The guest can also press play inside the open player. A late start after "Tắt nhạc" is stopped again; a late start after
    // the "not started" line is what the guest asked for.
    const inPlayer = panel.classList.contains('is-expanded') && performance.now() - pausedAt > 1500;
    if (mode === 'off' && !inPlayer) { player.pauseVideo(); return; }
    if (mode === 'off') rememberOff(false);
    setMode('playing');
    const tell = !toldHowToStop && !panel.classList.contains('is-expanded');
    toldHowToStop = true;
    say(tell ? 'Đang phát nhạc.\nChạm nút nốt nhạc để tắt.' : 'Đang phát I Do, 911 và Đức Phúc.', tell && 'tell');
  } else if (event.data === states.PAUSED && mode === 'playing') {
    setMode('off');
    say('Nhạc nền đã tắt.');
  }
}

function loadPlayer() {
  if (loading) return loading;
  panel.classList.remove('is-failed');
  const load = loadApi().then(() => new Promise((resolve, reject) => {
    player = new window.YT.Player('yt-player-host', {
      width: 288,
      height: 200,
      host: PLAYER_HOST,
      videoId: VIDEO_ID,
      playerVars: { playsinline: 1, controls: 1, rel: 0, loop: 1, playlist: VIDEO_ID, origin: window.location.origin },
      events: {
        onReady: () => { player.setVolume(VOLUME); resolve(player); },
        onStateChange: onPlayerState,
        onAutoplayBlocked: () => { if (mode === 'loading') blocked(); },
        onError: () => { reject(new Error('Music unavailable')); if (loading === current) fail(); },
      },
    });
  }));
  const limit = new Promise((resolve, reject) => { window.setTimeout(() => reject(new Error('Music timeout')), LOAD_LIMIT); });
  const current = Promise.race([load, limit]);
  loading = current;
  current.catch(() => { if (loading === current) fail(); });
  return current;
}

// After the start limit: a player that neither plays nor buffers waits for a press inside its own frame.
function watchStart(turn, checksLeft = 2) {
  window.setTimeout(() => {
    if (turn !== attempt || mode !== 'loading') return;
    if (player?.getPlayerState?.() === window.YT.PlayerState.BUFFERING && checksLeft > 0) { watchStart(turn, checksLeft - 1); return; }
    blocked();
  }, START_LIMIT);
}

async function playMusic() {
  const turn = ++attempt;
  setMode('loading');
  say('Đang mở nhạc I Do.');
  // With a ready player this call runs inside the tap of the guest.
  if (player?.playVideo) player.playVideo();
  try {
    const ready = await loadPlayer();
    if (turn !== attempt || mode !== 'loading') return;
    ready.playVideo();
    watchStart(turn);
  } catch { /* fail() has already told the guest. */ }
}

function stopMusic() {
  attempt += 1;
  pausedAt = performance.now();
  setMode('off');
  resumeOnReturn = false;
  rememberOff(true);
  player?.pauseVideo?.();
  say('Nhạc nền đã tắt.');
}

info.disabled = false;   // without this module the credit is only a line of text
window.addEventListener('scroll', () => {
  if (status.classList.contains('is-shown') && Math.abs(window.scrollY - shownAt) > 80) hideStatus();
}, { passive: true });

button.addEventListener('click', () => {
  if (wanted()) stopMusic();
  else if (mode === 'blocked') openPanel(button);
  else { rememberOff(false); playMusic(); }
});
info.addEventListener('click', () => {
  if (panel.classList.contains('is-expanded')) { closePanel(); return; }
  openPanel(info);
  loadPlayer().catch(() => {});
});
closeButton.addEventListener('click', closePanel);
document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !document.querySelector('dialog[open]')) closePanel(); });
document.addEventListener('thiep:open', (event) => { if (event.detail?.music && mode === 'off' && !staysOff()) playMusic(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (mode !== 'playing') return;
    resumeOnReturn = true;
    player.pauseVideo();
  } else if (resumeOnReturn) {
    resumeOnReturn = false;
    playMusic();
  }
});
