'use strict';

const el = id => document.getElementById(id);
const storageKey = 'webTempo.language';
const settingsKey = 'webTempo.settings';
const SETTINGS_SCHEMA = 1;
const language = el('language');
const dialog = document.querySelector('dialog');
const crashBar = el('crashBar');
function showCrash() {
  if (crashBar) crashBar.hidden = false;
}
function isBenignError(err) {
  return err?.name === 'AbortError' || err?.name === 'NotAllowedError';
}
window.addEventListener('error', event => {
  if (event?.message === 'Script error.' && !event?.error) return;
  showCrash();
});
window.addEventListener('unhandledrejection', event => {
  if (isBenignError(event?.reason)) return;
  showCrash();
});
if (el('resetSettings')) {
  el('resetSettings').onclick = () => {
    try { localStorage.removeItem(settingsKey); } catch {}
    try { localStorage.removeItem(storageKey); } catch {}
    location.reload();
  };
}
if (el('reloadPage')) {
  el('reloadPage').onclick = () => location.reload();
}
let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(storageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name,code));

function renderRich(container, text) {
  container.replaceChildren();
  for (const para of String(text || '').split(/\n{2,}/)) {
    const p = document.createElement('p');
    const parts = para.split(/\*\*([^*]+)\*\*/g);
    parts.forEach((part, index) => {
      if (!part) return;
      if (index % 2 === 1) {
        const strong = document.createElement('strong');
        strong.textContent = part;
        p.append(strong);
      } else {
        p.append(part);
      }
    });
    container.append(p);
  }
}

function translate() {
  const code = choice || detectLanguage(navigator.languages, navigator.language);
  t = messages[code];
  document.documentElement.lang = code;
  updateInstallName(code);
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language','help','close']) el(id).setAttribute('aria-label',t[id]);
  if (el('moreApps')) el('moreApps').setAttribute('aria-label', t.moreAppsLabel);
  for (const node of document.querySelectorAll('[data-text]')) node.textContent = t[node.dataset.text];
  for (const node of document.querySelectorAll('[data-rich]')) renderRich(node, t[node.dataset.rich]);
  if (el('shareStatus')) {
    clearTimeout(shareTimer);
    clearTimeout(shareFadeTimer);
    el('shareStatus').textContent = '';
    el('shareStatus').classList.remove('show', 'fallback');
  }
  render();
}
language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(storageKey, choice);
    else localStorage.removeItem(storageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null,'',url);
  }
  translate();
};
window.addEventListener('languagechange',()=>{ if (!choice) translate(); });
el('help').onclick = () => {
  if (el('shareStatus')) {
    clearTimeout(shareTimer);
    clearTimeout(shareFadeTimer);
    el('shareStatus').textContent = '';
    el('shareStatus').classList.remove('show', 'fallback');
  }
  dialog.showModal();
};
dialog.addEventListener('click', event => {
  const rect = dialog.getBoundingClientRect?.();
  if (!rect) return;
  if (event.target === dialog &&
      (event.clientX < rect.left || event.clientX > rect.right ||
       event.clientY < rect.top || event.clientY > rect.bottom)) {
    dialog.close();
  }
});
const publicURL = 'https://peterkuo.github.io/tempo/';
let shareTimer, shareFadeTimer;
if (el('share')) {
  el('share').onclick = async () => {
    const status = el('shareStatus');
    const url = choice ? publicURL + '?lang=' + choice : publicURL;
    clearTimeout(shareTimer);
    clearTimeout(shareFadeTimer);
    status.classList.remove('show', 'fallback');
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: document.title, url });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      status.textContent = t.shareCopied;
      status.classList.toggle('show', true);
      shareTimer = setTimeout(() => {
        status.classList.remove('show');
        shareFadeTimer = setTimeout(() => { status.textContent = ''; }, 200);
      }, 1800);
    } catch {
      status.textContent = url;
      status.classList.toggle('fallback', true);
    }
  };
}

const taps = new TapTempo();
const play = el('play');
const sound = el('sound');
const pulse = el('pulse');
const display = new BeatDisplay();
const indicator = el('indicator');
const adjustment = el('offset');
function readSettings() {
  try {
    const raw = localStorage.getItem(settingsKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}
const saved = readSettings();
let bpm = inRange(saved?.bpm, 20, 300, 120);
let beats = inRange(saved?.beats, 1, 9, 4);
let muted = saved?.muted === true;
let t, context, clock, interval, frame, pending, message, timeout;
let playing = false;
let visualOnly = false;
let lastFrame = 0;
let beatTimer;
let offset = inRange(saved?.offset, -50, 350, 0);
let litUntil = 0;
let attempt = 0;
let wakeLock;
async function keepScreenOn() {
  if (!navigator.wakeLock) return;
  try {
    const lock = await navigator.wakeLock.request('screen');
    if (!playing || (wakeLock && !wakeLock.released)) await lock.release();
    else wakeLock = lock;
  } catch { /* The device can decline a wake lock. */ }
}

function save() {
  try { localStorage.setItem(settingsKey, JSON.stringify({ schemaVersion: SETTINGS_SCHEMA, bpm, beats, muted, offset })); } catch {}
}

function notify(key, duration = 0) {
  clearTimeout(timeout);
  message = key;
  el('notice').textContent = (t[key] || '').replaceAll('**', '');
  if (duration) timeout = setTimeout(() => notify(), duration);
}

function showOffset() {
  adjustment.value = offset;
  const text = (offset > 0 ? '+' : '') + offset + ' ms';
  el('milliseconds').textContent = text;
  adjustment.setAttribute('aria-valuetext', text);
}
adjustment.oninput = () => {
  offset = inRange(Math.round(adjustment.valueAsNumber), -50, 350, 0);
  showOffset();
  save();
};
el('resetOffset').onclick = () => {
  offset = 0;
  showOffset();
  save();
};
showOffset();

// Seven segments in a 54 × 94 cell. Unlit segments remain faintly visible.
const segments = [
  'M6 4 10 0H44L48 4 42 10H12Z',
  'M50 6 54 10V40L49 45 44 40V12Z',
  'M49 49 54 54V84L50 88 44 82V54Z',
  'M6 90 12 84H42L48 90 44 94H10Z',
  'M5 49 10 54V82L4 88 0 84V54Z',
  'M4 6 10 12V40L5 45 0 40V10Z',
  'M7 47 12 42H42L47 47 42 52H12Z'
];
const masks = [63,6,91,79,102,109,125,7,127,111];
function digits(id, value, width) {
  const node = el(id);
  const text = String(value).padStart(width);
  if (node.dataset.value === text) return;
  node.dataset.value = text;
  node.replaceChildren();
  [...text].forEach((char, pos) => {
    segments.forEach((d, index) => {
      const path = document.createElementNS(node.namespaceURI, 'path');
      path.setAttribute('d', d);
      path.setAttribute('transform', 'translate(' + pos * 62 + ')');
      if (!(masks[char] & (1 << index))) path.setAttribute('opacity', '.055');
      node.append(path);
    });
  });
}

function displayBeat(index, flash) {
  for (const [i, block] of [...pulse.children].entries()) {
    block.classList.toggle('active', i === index);
  }
  pulse.classList.toggle('flash', flash);
  indicator.classList.toggle('flash', flash);
}

function render() {
  digits('digits', bpm, 3);
  digits('beats', beats, 1);
  const value = bpm + ' BPM · ' + t.beat + ' ' + beats;
  if (el('value').textContent !== value) el('value').textContent = value;
  if (beats !== pulse.childElementCount) {
    pulse.replaceChildren(...Array.from({length:beats}, () => document.createElement('i')));
    displayBeat(playing ? -1 : 0, false);
  }
  el('beat').setAttribute('aria-label', t.beat + ' ' + beats);
  el('down').setAttribute('aria-disabled', bpm === 20);
  el('up').setAttribute('aria-disabled', bpm === 300);
  play.classList.toggle('playing', playing);
  play.querySelector('span').textContent = playing ? t.stop : t.start;
  sound.classList.toggle('muted', muted || visualOnly);
  sound.setAttribute('aria-label', muted || visualOnly ? t.unmute : t.mute);
  el('notice').textContent = (t[message] || '').replaceAll('**', '');
}

function now() { return visualOnly ? performance.now() / 1000 : context.currentTime; }

function schedule() {
  const time = now();
  if (pending && pending.time > time) return;
  pending = clock.take(time);
  if (!pending) return;
  if (!visualOnly) {
    pending.time = Math.max(time, pending.time);
    pending.tone = clickSound(context, pending.time, pending.index === 0 && beats > 1);
  }
  display.queue.push(pending);
  updateDisplay(performance.now(), 0);
}

// Keep audio deadlines independent of the animation frame rate and speaker lag.
function draw() {
  const wall = performance.now();
  const halfFrame = Math.min(10, (wall - lastFrame) / 2);
  lastFrame = wall;
  updateDisplay(wall, halfFrame);
  if (litUntil && wall >= litUntil) clearFlash();
  frame = requestAnimationFrame(draw);
}

// Aim for the closest frame. If a frame is late, the timer can still update
// the DOM for the next paint. Both paths consume the same beat exactly once.
function updateDisplay(wall, leadMs) {
  if (!display.queue.length) return;
  const position = visualOnly ? wall / 1000 : outputPosition(context, wall) - offset / 1000;
  const beat = display.take(position + leadMs / 1000);
  if (beat) {
    cancelBeatTimer();
    displayBeat(beat.index, true);
    litUntil = wall + 100;
  }
  const next = display.queue[0];
  if (next && beatTimer === undefined) {
    const delay = (next.time - position) * 1000;
    beatTimer = setTimeout(() => {
      beatTimer = undefined;
      updateDisplay(performance.now(), 0);
    }, Math.max(4, delay));
  }
}

function cancelBeatTimer() {
  clearTimeout(beatTimer);
  beatTimer = undefined;
}

function clearFlash() {
  pulse.classList.remove('flash');
  indicator.classList.remove('flash');
  litUntil = 0;
}

function cancelQueue() {
  clearInterval(interval);
  cancelAnimationFrame(frame);
  cancelBeatTimer();
  pending?.tone?.stop();
  pending = null;
  display.queue.length = 0;
  clearFlash();
  clock = null;
}

function begin(silent) {
  // Only a future, unrendered beat can be moved to the other clock.
  const time = clock ? now() : 0;
  const future = pending && pending.time > time ? pending : null;
  const remaining = clock ? (future?.time ?? clock.next) - time : Math.max(0.04, -offset / 1000 + 0.01);
  const nextIndex = future?.index ?? clock?.index ?? 0;
  cancelQueue();
  visualOnly = silent;
  if (silent && !muted) notify('error');
  clock = new BeatClock(bpm, beats, now() + remaining);
  clock.index = nextIndex;
  schedule();
  interval = setInterval(schedule, 24);
  lastFrame = performance.now();
  frame = requestAnimationFrame(draw);
  render();
}

// Let the playing state paint before starting the first bar. The audio clock
// is read only after the frame arrives, even when the first paint is slow.
// Switching an active clock between sound and silence must preserve phase.
function startBar(silent) {
  if (silent || clock) return begin(silent);
  frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(() => begin(context.state !== 'running'));
  });
}

async function start() {
  const id = ++attempt;
  if (!clock) cancelAnimationFrame(frame);
  if (!playing) {
    keepScreenOn();
    displayBeat(-1, false);
  }
  playing = true;
  render();
  notify('warning', 5200);
  if (muted) return startBar(true);
  try {
    context ||= new (window.AudioContext || window.webkitAudioContext)();
    context.onstatechange = () => {
      if (playing && clock && !visualOnly && context.state !== 'running') begin(true);
    };
    await Promise.race([context.resume(), new Promise(resolve => setTimeout(resolve, 900))]);
    if (id === attempt) startBar(context.state !== 'running');
  } catch {
    if (id === attempt) startBar(true);
  }
}

function stop() {
  attempt++;
  playing = visualOnly = false;
  wakeLock?.release().catch(() => {});
  wakeLock = null;
  // Let the final short envelope finish before suspending audio.
  setTimeout(() => {
    if (!playing && context?.state === 'running') context.suspend().catch(() => {});
  }, 80);
  cancelQueue();
  displayBeat(0, false);
  notify();
  render();
}

play.onclick = () => playing ? stop() : start();
sound.onclick = () => {
  muted = !(muted || visualOnly);
  save();
  if (playing) start();
  else render();
};
el('beat').onclick = () => {
  beats = beats % 9 + 1;
  if (clock) {
    display.queue.length = 0;
    cancelBeatTimer();
    clearFlash();
    clock.beats = beats;
    clock.index = 0;
    if (pending && pending.time > now()) {
      pending.tone?.stop();
      clock.next = pending.time;
      pending = null;
      schedule();
    }
  }
  save();
  render();
};

function setTempo(value) {
  const next = Math.max(20, Math.min(300, value));
  if (next === bpm) return;
  bpm = next;
  if (clock) {
    const time = now();
    if (pending && pending.time > time && display.queue.includes(pending)) {
      display.cancel(pending);
      cancelBeatTimer();
      pending.tone?.stop();
      clock.next = pending.time;
      clock.index = pending.index;
      pending = null;
    }
    clock.setTempo(bpm, time);
    schedule();
  }
  save();
  render();
}

function step(delta) {
  taps.reset();
  setTempo(bpm + delta);
}

function tap() {
  const result = taps.tap(performance.now());
  if (result) setTempo(result);
}

// Start on contact. Keyboard and assistive clicks have no pointer count.
function contact(button, action, repeat = false) {
  let timer;
  function release() {
    clearTimeout(timer);
    button.classList.remove('pressed');
  }
  button.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    button.setPointerCapture(event.pointerId);
    button.classList.add('pressed');
    action();
    if (repeat) {
      const hold = () => { action(); timer = setTimeout(hold, 68); };
      timer = setTimeout(hold, 390);
    }
  };
  button.onlostpointercapture = button.onpointerup = button.onpointercancel = release;
  window.addEventListener('blur', release);
  button.onclick = event => { if (!event.detail) action(); };
}

contact(el('tap'), tap);
contact(el('up'), () => step(1), true);
contact(el('down'), () => step(-1), true);
document.addEventListener('keydown', event => {
  if (event.key === '?' && !event.altKey && !event.ctrlKey && !event.metaKey &&
      !dialog.open && !event.target.matches?.('input,select,textarea')) {
    event.preventDefault();
    el('help').click();
    return;
  }
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || dialog.open || event.target === language) return;
  if (event.key === 'ArrowUp' || event.key === 'ArrowRight') step(1);
  else if (event.key === 'ArrowDown' || event.key === 'ArrowLeft') step(-1);
  else if (event.key === ' ' && !event.target.matches('button:focus-visible')) {
    if (!event.repeat) play.click();
  } else if (event.key.toLowerCase() === 't') {
    if (!event.repeat) tap();
  } else return;
  event.preventDefault();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
window.addEventListener('pagehide', stop);
for (let i = 0; i < 11; i++) document.querySelector('.vents').append(document.createElement('i'));
translate();
