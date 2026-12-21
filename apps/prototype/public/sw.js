/* Myrte · service worker minimal : coquille hors ligne (réseau d'abord, cache en secours)
   et affichage des notifications. Aucune donnée personnelle n'est mise en cache ici. */
const CACHE = 'myrte-maquette-v2';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(['/', '/manifest.webmanifest', '/favicon.svg', '/icon-192.png'])),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('myrte-maquette-') && k !== CACHE)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  /* La vraie app (/app) a son propre service worker : on ne touche pas à ses pages. */
  if (url.pathname === '/app' || url.pathname.startsWith('/app/')) return;
  /* L'application de démonstration (/demo-app) a sa propre page d'entrée, à part de la vitrine. */
  const page = url.pathname.startsWith('/demo-app/') ? '/demo-app/index.html' : '/';
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && (req.mode === 'navigate' || /\/assets\/|\/fonts\//.test(req.url))) {
          const copy = res.clone();
          void caches.open(CACHE).then((c) => c.put(req.mode === 'navigate' ? page : req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req.mode === 'navigate' ? page : req).then((r) => r || Response.error()),
      ),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients
      .matchAll({ type: 'window' })
      .then((list) => (list[0] ? list[0].focus() : self.clients.openWindow('/'))),
  );
});
