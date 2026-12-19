'use strict';

// Keep website-only services out of the portable file.
// The automatic entry and each explicit language link have distinct URLs.
function updateCanonical() {
  const lang = matchLanguage(new URLSearchParams(location.search).get('lang')) || 'x-default';
  const alternate = document.querySelector('link[hreflang="' + lang + '"]');
  document.querySelector('link[rel="canonical"]').href = alternate.href;
}
updateCanonical();
language.addEventListener('change', updateCanonical);

const installedMode = navigator.standalone === true ||
  (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone), (display-mode: minimal-ui)').matches);
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const button = document.getElementById('update');
  const status = document.getElementById('updateStatus');
  const workers = navigator.serviceWorker;
  workers.register('./sw.js', {updateViaCache:'none'})
    .catch(error => console.warn('Offline cache unavailable', error));

  function report(key) {
    status.dataset.text = key;
    status.textContent = messages[document.documentElement.lang][key];
  }

  // On a first, uncontrolled visit the network has already supplied this page.
  if (!workers.controller) {
    workers.ready.then(reg => reg.active.postMessage(installedMode ? 'prime-installed' : 'prime-browser'))
      .catch(()=>{});
  }
  const hint = document.querySelector('[data-text="updates"]');
  if (!installedMode && hint) {
    hint.dataset.text = 'browserUpdates';
    hint.textContent = messages[document.documentElement.lang].browserUpdates;
  }
  button.hidden = !installedMode;
  button.onclick = async () => {
    if (button.disabled) return;
    button.disabled = true;
    report('checking');
    const channel = new MessageChannel();
    let timer;
    try {
      const version = await new Promise((resolve, reject) => {
        timer = setTimeout(reject, 30000);
        channel.port1.onmessage = event => resolve(event.data);
        workers.ready.then(reg => {
          reg.active.postMessage('check-and-update', [channel.port2]);
        }).catch(reject);
      });
      if (!Number.isInteger(version)) throw Error('Update unavailable');
      if (version <= Number(RELEASE.slice(1))) report('latest');
      else {
        report('updated');
      }
    } catch {
      report('updateFailed');
    } finally {
      clearTimeout(timer);
      channel.port1.close();
      button.disabled = false;
    }
  };
}

// The hosted client sends location.search even when a fixed path is set.
// Only the public entry points can contain a known-safe query string.
const publicQuery = !location.search ||
  Object.keys(messages).some(code => location.search === '?lang=' + code);
if (location.origin === 'https://peterkuo.github.io' &&
    ['/webTempo/', '/webTempo/index.html'].includes(location.pathname) &&
    publicQuery && navigator.onLine !== false) {
  const script = document.createElement('script');
  script.async = true;
  script.dataset.goatcounter = 'https://taione.goatcounter.com/count';
  script.dataset.goatcounterSettings = JSON.stringify({
    path: '/webTempo/', title: 'webTempo', no_events: true,
    referrer: (document.referrer || '').split(/[?#]/)[0]
  });
  script.src = 'https://gc.zgo.at/count.js';
  document.head.appendChild(script);
}
