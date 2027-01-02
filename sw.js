// Saved copy of the site (docs/PORTFOLIO_CONTENT.md, UC-DK-06).
// scripts/check_assets.py --write fills the lists between the marks.
// <files>
const VERSION = '24160d2f3a0e';
const CORE = [
  './',
  './ru/',
  './it/',
  './de/',
  './assets/css/site.css?v=02f98d5d',
  './assets/css/explore.css?v=70214d70',
  './assets/css/effects.css?v=87d5ee86',
  './assets/css/touch.css?v=0a7f7a0a',
  './assets/css/access.css?v=f49567e1',
  './assets/js/site.js?v=4732c77e',
  './assets/js/projects.js?v=6ca68b46',
  './assets/js/tech-map.js?v=5af1fe3f',
  './assets/js/terminal.js?v=7081aede',
  './assets/js/hero-light.js?v=7efdd0bd',
  './assets/js/effects.js?v=d91cb759',
  './version-badge.js',
];
const REST = [
  './assets/fonts/jetbrains-mono-cyrillic-wght-normal.woff2',
  './assets/fonts/jetbrains-mono-latin-wght-normal.woff2',
  './assets/icons/icon-180.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './assets/icons/orcid.png',
  './assets/projects/airline-manager.webp',
  './assets/projects/battleship.webp',
  './assets/projects/best-sound-2.webp',
  './assets/projects/best-sound-3.webp',
  './assets/projects/best-sound.webp',
  './assets/projects/binario.webp',
  './assets/projects/denis-aviation-2.webp',
  './assets/projects/denis-aviation-3.webp',
  './assets/projects/denis-aviation.webp',
  './assets/projects/fantad.webp',
  './assets/projects/lesyabot.webp',
  './assets/projects/medhelper.webp',
  './assets/projects/squad-command.webp',
  './assets/projects/taxilux-2.webp',
  './assets/projects/taxilux-3.webp',
  './assets/projects/taxilux.webp',
  './assets/projects/vibeshop.webp',
  './assets/strong/strong.css',
  './assets/strong/strong.js',
  './assets/vendor/d3/d3-dispatch.min.js',
  './assets/vendor/d3/d3-force.min.js',
  './assets/vendor/d3/d3-quadtree.min.js',
  './assets/vendor/d3/d3-timer.min.js',
  './assets/vendor/gsap-3.15.1/gsap-scrolltrigger.js',
  './assets/vendor/lenis-1.3.32/lenis.js',
];
// </files>
// other sites of Denis share this address, so only copies with this prefix are ours
const PREFIX = 'denis-komarov-';
const CACHE = PREFIX + VERSION;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(CORE.map((url) => new Request(url, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith(PREFIX) && name !== CACHE).map((name) => caches.delete(name)));
    // the page is asked for while this file is still starting
    await self.registration.navigationPreload?.enable();
    await self.clients.claim();
  })());
});

// the installed site asks for everything that is not saved yet
self.addEventListener('message', (event) => {
  if (event.data !== 'save-all') return;
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    for (const url of REST) {
      if (await cache.match(url)) continue;
      await cache.add(url).catch(() => { /* no network: the next start tries again */ });
    }
  })());
});

async function save(request, response) {
  if (!response.ok) return;
  const cache = await caches.open(CACHE);
  await cache.put(request, response).catch(() => { /* no space: the page still works */ });
}

async function fromNetwork(event, key) {
  try {
    const response = await event.preloadResponse || await fetch(event.request);
    event.waitUntil(save(key, response.clone()));
    return response;
  } catch (error) {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(key);
    if (saved) return saved;
    throw error;
  }
}

async function fromCopy(event) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match(event.request);
  if (saved) return saved;
  try {
    const response = await fetch(event.request);
    event.waitUntil(save(event.request, response.clone()));
    return response;
  } catch (error) {
    // only the large pictures are saved for reading without a network
    const large = await cache.match(event.request.url.replace('-720.webp', '.webp'));
    if (large) return large;
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  // a page is saved without ?… so that one address has one copy
  if (request.mode === 'navigate') event.respondWith(fromNetwork(event, url.origin + url.pathname));
  else if (url.pathname.includes('/assets/')) event.respondWith(fromCopy(event));
  else event.respondWith(fromNetwork(event, request));
});
