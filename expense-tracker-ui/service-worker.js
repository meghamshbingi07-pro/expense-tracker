const CACHE_NAME = 'expense-tracker-cache-v22';
const IS_LOCAL_DEV = ['localhost', '127.0.0.1'].includes(globalThis.location.hostname);
const OFFLINE_ASSETS = [
  './index.html',
  './style.css',
  './auth.js',
  './script.js',
  './theme.js',
  './expenses.html',
  './expenses.js',
  './analytics.html',
  './analytics.js',
  './budgets.html',
  './budget.js',
  './goals.html',
  './goals.js',
  './reports.html',
  './reports.js',
  './settings.html',
  './settings.js',
  './manifest.json',
  './login.html',
  './signup.html'
];

self.addEventListener('install', (event) => {
  if (IS_LOCAL_DEV) {
    event.waitUntil(caches.keys().then((keys) => Promise.all(keys.map((key) => caches.delete(key)))));
    globalThis.skipWaiting();
    return;
  }

  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(OFFLINE_ASSETS)));
  globalThis.skipWaiting();
});

self.addEventListener('activate', (event) => {
  if (IS_LOCAL_DEV) {
    event.waitUntil(
      caches.keys().then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
    );
    globalThis.clients.claim();
    return;
  }

  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  globalThis.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (IS_LOCAL_DEV) {
    return;
  }

  if (event.request.method !== 'GET') {
    return;
  }

  const requestUrl = new URL(event.request.url);
  const cacheKey = requestUrl.pathname + requestUrl.search;

  if (requestUrl.origin !== globalThis.location.origin || requestUrl.pathname.startsWith('/api/')) {
    return;
  }

  const isHtmlRequest = event.request.mode === 'navigate' || event.request.headers.get('accept')?.includes('text/html');

  event.respondWith(
    fetch(event.request, { cache: 'no-cache' })
      .then((response) => {
        if (response?.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(cacheKey, clone));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(cacheKey);
        if (cached) {
          return cached;
        }

        if (isHtmlRequest) {
          return caches.match('./index.html');
        }

        throw new Error('Network and cache unavailable');
      })
  );
});
