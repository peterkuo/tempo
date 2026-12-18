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
