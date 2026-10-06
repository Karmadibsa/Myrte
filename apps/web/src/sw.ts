/// <reference lib="webworker" />

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: ReadonlyArray<{ url: string; revision?: string | null }>;
};

const SHELL_CACHE = 'myrte-web-shell-v1';
const precacheUrls = self.__WB_MANIFEST.map((entry) => new URL(entry.url, self.location.origin).toString());

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(precacheUrls)),
  );
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') void self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('myrte-web-shell-') && key !== SHELL_CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== 'GET') return;

  // Never runtime-cache Supabase Auth/Data API/RPC/Functions or any authenticated cross-origin API.
  if (url.hostname.includes('supabase')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(SHELL_CACHE);
        return (await cache.match(new URL('/index.html', self.location.origin).toString())) ?? Response.error();
      }),
    );
    return;
  }

  if (url.origin === self.location.origin && precacheUrls.includes(url.toString())) {
    event.respondWith(caches.open(SHELL_CACHE).then((cache) => cache.match(request)).then((cached) => cached ?? fetch(request)));
  }
});


type PushPayload = { category?: string; url?: string };

const PUSH_COPY: Record<string, { title: string; body: string; url: string }> = {
  session_reminder: { title: 'Myrte', body: 'Vous avez une séance prévue prochainement.', url: '/semaine' },
  weekly_review_reminder: { title: 'Myrte', body: 'Votre bilan hebdomadaire est disponible.', url: '/suivi/bilans' },
  encouragement_received: { title: 'Myrte', body: 'Vous avez reçu un encouragement.', url: '/cercle' },
  support_request_received: { title: 'Myrte', body: 'Un Ami proche vous demande un encouragement.', url: '/cercle' },
  friendship_action: { title: 'Myrte', body: 'Une action vous attend dans votre Cercle.', url: '/cercle' },
};

self.addEventListener('push', (event) => {
  let payload: PushPayload = {};
  try { payload = event.data?.json() as PushPayload ?? {}; } catch { payload = {}; }
  const copy = PUSH_COPY[payload.category ?? ''] ?? { title: 'Myrte', body: 'Vous avez une notification.', url: '/' };
  const targetUrl = typeof payload.url === 'string' && payload.url.startsWith('/') ? payload.url : copy.url;
  event.waitUntil(self.registration.showNotification(copy.title, {
    body: copy.body,
    data: { url: targetUrl },
    tag: payload.category ? `myrte:${payload.category}` : 'myrte:generic',
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL(String(event.notification.data?.url ?? '/'), self.location.origin).toString();
  event.waitUntil((async () => {
    const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const existing = clients.find((client) => client.url.startsWith(self.location.origin));
    if (existing && 'focus' in existing) {
      await existing.focus();
      if ('navigate' in existing) await existing.navigate(target);
      return;
    }
    await self.clients.openWindow(target);
  })());
});
