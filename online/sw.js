// TIKITALA Online's service worker: keeps a copy of the game so it opens with no connection.
//
// The game's own files are fetched from the network first, so a new version is live as soon as it is
// published, and the copy is only used when the network is not there (or too slow to answer). The Google
// fonts change rarely, so they come from the copy first and are refreshed in the background. Everything
// else, such as analytics, is left alone: offline, it simply does not load.
//
// FILES is what the game needs to start offline in every language. Keep it in step with the files the
// game uses, and change VERSION whenever the list changes.

const VERSION = 1;
const GAME = 'tikitala-online-v' + VERSION;
const FONTS = 'tikitala-fonts-v1';
const SLOW = 4000;    // ms to wait for the network before falling back to the copy

const FILES = [
  './',
  'manifest.webmanifest',
  'css/tikitala.css',
  'js/app.js',
  'js/rules.js',
  'js/computer.js',
  'js/board.js',
  'js/chip.js',
  'js/lessons.js',
  'js/i18n.js',
  'js/strings/en.js',
  'js/strings/pt-BR.js',
  'tikitala-dot-com.svg',
  'images/chips-on-table.jpg',
  'icons/favicon.svg',
  'icons/favicon-32.png',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-192.png',
  'icons/maskable-512.png'
];

const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(GAME).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== GAME && k !== FONTS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin === self.location.origin && url.pathname.startsWith(new URL(self.registration.scope).pathname)) {
    event.respondWith(networkFirst(event, request));
  } else if (FONT_HOSTS.includes(url.hostname)) {
    event.respondWith(copyFirst(event, request));
  }
});

// the network, saving what it sends; the copy if the network fails or is slow
async function networkFirst(event, request) {
  const cache = await caches.open(GAME);
  const fromNetwork = fetch(request);
  event.waitUntil(fromNetwork.then((response) => (response.ok ? cache.put(request, response.clone()) : null)).catch(() => {}));
  const copy = () => cache.match(request, { ignoreSearch: true })
    .then((hit) => hit || (request.mode === 'navigate' ? cache.match('./') : undefined));
  const slow = new Promise((resolve) => setTimeout(resolve, SLOW)).then(copy);
  try {
    return (await Promise.race([fromNetwork, slow])) || (await fromNetwork);   // slow, and no copy to fall back on
  } catch (e) {
    const hit = await copy();
    if (hit) return hit;
    throw e;
  }
}

// the copy if there is one, refreshed from the network in the background
async function copyFirst(event, request) {
  const cache = await caches.open(FONTS);
  const hit = await cache.match(request);
  const fromNetwork = fetch(request);
  // the stylesheet is loaded without CORS, so it comes back opaque (status 0): keep those too
  event.waitUntil(fromNetwork.then((response) => (response.ok || response.type === 'opaque' ? cache.put(request, response.clone()) : null)).catch(() => {}));
  return hit || fromNetwork;
}
