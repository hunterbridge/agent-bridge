/// <reference lib="webworker" />

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: Array<{ url: string; revision?: string | null }>;
};

const CACHE = 'agent-bridge-v0.1.0';
const SHARE_CACHE = 'agent-bridge-share';
const precacheUrls = self.__WB_MANIFEST.map((entry) => new URL(entry.url, self.registration.scope).toString());

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll([...new Set([self.registration.scope, ...precacheUrls])]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE && key !== SHARE_CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  if (event.request.method === 'POST' && url.pathname.endsWith('/share')) {
    event.respondWith((async () => {
      const form = await event.request.formData();
      const payload = {
        title: String(form.get('title') ?? ''),
        text: String(form.get('text') ?? ''),
        url: String(form.get('url') ?? ''),
      };
      const cache = await caches.open(SHARE_CACHE);
      await cache.put('/shared-payload', new Response(JSON.stringify(payload), {
        headers: { 'Content-Type': 'application/json' },
      }));
      return Response.redirect(new URL('./?shared=1', self.registration.scope).toString(), 303);
    })());
    return;
  }

  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(event.request, { ignoreSearch: true });
    if (cached) return cached;
    try {
      const response = await fetch(event.request);
      if (response.ok) await cache.put(event.request, response.clone());
      return response;
    } catch {
      const fallback = await cache.match(self.registration.scope);
      return fallback ?? Response.error();
    }
  })());
});

export {};
