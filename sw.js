// Service worker minimal pour rendre l'app installable en PWA + cache offline.
// Changer la version du cache vide l'ancien cache à l'activation.

const CACHE = 'simplekatorza-v3';
const CORE = [
  '/',
  '/index.html',
  '/programme.json',
  '/manifest.webmanifest',
  '/icon-192.png',
  '/icon-512.png',
  '/favicon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(CORE)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(names.filter((n) => n !== CACHE).map((n) => caches.delete(n)))
    )
  );
  self.clients.claim();
});

// Stratégie "network-first" pour les pages, scripts et programme.json : un
// déploiement est visible dès le rechargement suivant, le cache ne sert qu'hors
// connexion. "cache-first" seulement pour les images (affiches, icônes), qui ne
// changent pas une fois publiées.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  const isImage = req.destination === 'image';

  if (!isImage) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && url.origin === self.location.origin) {
            const clone = res.clone();
            caches.open(CACHE).then((c) => c.put(req, clone)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      return (
        cached ||
        fetch(req)
          .then((res) => {
            if (res.ok && (url.origin === self.location.origin)) {
              const clone = res.clone();
              caches.open(CACHE).then((c) => c.put(req, clone)).catch(() => {});
            }
            return res;
          })
          .catch(() => cached)
      );
    })
  );
});
