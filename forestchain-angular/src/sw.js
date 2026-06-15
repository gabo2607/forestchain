// Service Worker — ForestChain
// Cachea tiles de Esri (satélite) y OSM de las zonas de las parcelas PC1/PC2/PC3
// para que el mapa funcione sin conexión en el bosque.

const CACHE_TILES = 'forestchain-tiles-v1';
const CACHE_APP = 'forestchain-app-v1';

const TILE_HOSTS = [
  'server.arcgisonline.com',
  'tile.openstreetmap.org',
  'a.tile.openstreetmap.org',
  'b.tile.openstreetmap.org',
  'c.tile.openstreetmap.org',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(k => k !== CACHE_TILES && k !== CACHE_APP)
          .map(k => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Tiles de mapa: cache-first, con guardado automático
  if (TILE_HOSTS.includes(url.hostname)) {
    event.respondWith(
      caches.open(CACHE_TILES).then(async (cache) => {
        const cached = await cache.match(event.request);
        if (cached) {
          return cached;
        }
        try {
          const response = await fetch(event.request);
          if (response.ok) {
            cache.put(event.request, response.clone());
          }
          return response;
        } catch (err) {
          // Sin conexión y sin cache: devolver tile transparente
          return new Response(
            new Blob([], { type: 'image/png' }),
            { status: 200, statusText: 'offline-fallback' }
          );
        }
      })
    );
    return;
  }

  // Resto de requests: network-first, fallback a cache
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok && event.request.method === 'GET') {
          const clone = response.clone();
          caches.open(CACHE_APP).then(cache => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});

// Mensaje desde la app para reportar cuántos tiles están cacheados
self.addEventListener('message', (event) => {
  if (event.data?.type === 'COUNT_TILES') {
    caches.open(CACHE_TILES).then(async (cache) => {
      const keys = await cache.keys();
      event.source.postMessage({ type: 'TILES_COUNT', count: keys.length });
    });
  }
});
