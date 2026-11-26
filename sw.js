// Makes the app open without internet. The network is tried first so updates arrive.
const CACHE = 'fit90-v3';
const SHELL = [
  './', 'index.html', 'app.js', 'config.js', 'styles.css', 'manifest.webmanifest', 'icons/icon-192.png',
  'lib/data.js', 'lib/google.js', 'lib/plan.js', 'lib/profile.js', 'lib/nutrition.js', 'lib/diet.js',
  'lib/routine.js', 'lib/workout.js', 'lib/foods.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL.map((file) => new Request(file, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('fit90-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  const own = url.origin === self.location.origin;
  const photo = url.hostname === 'raw.githubusercontent.com';
  // Google requests carry private data and are never cached.
  if (request.method !== 'GET' || (!own && !photo)) return;

  // no-cache asks the server whether a file changed, so an old copy is not reused.
  const fresh = () => fetch(request, own ? { cache: 'no-cache' } : undefined).then((response) => {
    if (response.ok || response.type === 'opaque') {
      const copy = response.clone();
      caches.open(CACHE).then((cache) => cache.put(request, copy));
    }
    return response;
  });

  event.respondWith(photo
    ? caches.match(request).then((hit) => hit ?? fresh())
    : fresh().catch(() => caches.match(request, { ignoreSearch: true })));
});
