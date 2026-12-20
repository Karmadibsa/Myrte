/// <reference lib="webworker" />
export {};

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: ReadonlyArray<{ url: string; revision?: string | null }>;
};

const BASE = import.meta.env.BASE_URL; // « / » ou « /app/ »

const SHELL_CACHE = 'myrte-web-shell-v1';
const precacheUrls = self.__WB_MANIFEST.map((entry) =>
  new URL(entry.url, new URL(BASE, self.location.origin)).toString(),
);

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL_CACHE).then((cache) => cache.addAll(precacheUrls)));
});

self.addEventListener('message', (event) => {
  if ((event.data as { type?: unknown } | null)?.type === 'SKIP_WAITING') void self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('myrte-web-shell-') && key !== SHELL_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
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
        return (
          (await cache.match(new URL(`${BASE}index.html`, self.location.origin).toString(), {
            ignoreVary: true,
          })) ?? Response.error()
        );
      }),
    );
    return;
  }

  if (url.origin === self.location.origin && precacheUrls.includes(url.toString())) {
    event.respondWith(
      caches
        .open(SHELL_CACHE)
        .then((cache) => cache.match(request, { ignoreVary: true }))
        .then((cached) => cached ?? fetch(request)),
    );
  }
});

type PushPayload = { category?: string; url?: string };

/** Les URL des notifications sont des routes de l'app : on y remet le préfixe du site. */
function withBase(pathname: string): string {
  const prefix = BASE.replace(/\/+$/, '');
  if (!prefix || pathname === prefix || pathname.startsWith(`${prefix}/`)) return pathname;
  return prefix + pathname;
}

function safeInternalUrl(value: unknown, fallback: string) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) {
    return withBase(fallback);
  }

  try {
    const candidate = new URL(value, self.location.origin);
    return candidate.origin === self.location.origin
      ? withBase(candidate.pathname) + candidate.search + candidate.hash
      : withBase(fallback);
  } catch {
    return withBase(fallback);
  }
}

const PUSH_COPY: Record<string, { title: string; body: string; url: string }> = {
  session_reminder: {
    title: 'Myrte',
    body: 'Vous avez une séance prévue prochainement.',
    url: '/semaine',
  },
  weekly_review_reminder: {
    title: 'Myrte',
    body: 'Votre bilan hebdomadaire est disponible.',
    url: '/suivi/bilans',
  },
  encouragement_received: {
    title: 'Myrte',
    body: 'Vous avez reçu un encouragement.',
    url: '/cercle',
  },
  support_request_received: {
    title: 'Myrte',
    body: 'Un Ami proche vous demande un encouragement.',
    url: '/cercle',
  },
  friendship_action: {
    title: 'Myrte',
    body: 'Une action vous attend dans votre Cercle.',
    url: '/cercle',
  },
};

self.addEventListener('push', (event) => {
  let payload: PushPayload;
  try {
    payload = (event.data?.json() as PushPayload | undefined) ?? {};
  } catch {
    payload = {};
  }
  const copy = PUSH_COPY[payload.category ?? ''] ?? {
    title: 'Myrte',
    body: 'Vous avez une notification.',
    url: '/',
  };
  const targetUrl = safeInternalUrl(payload.url, copy.url);
  event.waitUntil(
    self.registration.showNotification(copy.title, {
      body: copy.body,
      data: { url: targetUrl },
      tag: payload.category ? `myrte:${payload.category}` : 'myrte:generic',
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL(
    safeInternalUrl((event.notification.data as { url?: unknown } | null)?.url, '/'),
    self.location.origin,
  ).toString();
  event.waitUntil(
    (async () => {
      const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const existing = clients.find((client) => client.url.startsWith(self.location.origin));
      if (existing && 'focus' in existing) {
        await existing.focus();
        if ('navigate' in existing) await existing.navigate(target);
        return;
      }
      await self.clients.openWindow(target);
    })(),
  );
});
