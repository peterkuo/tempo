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

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js', {updateViaCache:'none'})
    .catch(error => console.warn('Offline cache unavailable', error));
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
