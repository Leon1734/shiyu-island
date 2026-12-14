// Generated from tools/sw-template.js and the static asset contents.
'use strict';
const BUILD = {"version":"0.25.0","fingerprint":"547727ba7ca91d12","assets":["./","./index.html","./styles.css","./journey.css","./world.css","./offline.css","./poems.js","./world-data.js","./art.js","./logic.js","./progress-store.js","./router.js","./world.js","./trails.js","./trails.css","./nursery.js","./nursery.css","./offline.js","./app.js","./favicon.svg","./app-icon.svg","./manifest.webmanifest","./icons/icon-192.png","./icons/icon-512.png","./mobile-preview.html","./mobile-preview.css","./mobile-preview.js","./paper.js","./paper.css","./speech.js","./speech.css","./companions.js","./companions.css","./lexicon.js","./lexicon.css","./word-pictures.js","./studio.js","./studio.css","./rhythm.js","./rhythm.css","./pronunciation.js","./pronunciation.css","./anthology-data.js","./classics-data.js","./appreciation.js","./appreciation.css","./anthology.js","./anthology.css","./book.js","./book.css"]};
const BASE = new URL(self.registration.scope);
const PREFIX = 'shiyu-static-' + encodeURIComponent(BASE.pathname) + ':';
const CACHE = PREFIX + BUILD.version + ':' + BUILD.fingerprint;
const URLS = BUILD.assets.map(asset => new URL(asset, BASE).href);
const PATHS = new Set(URLS.map(url => new URL(url).pathname));

async function prepare() {
  const cache = await caches.open(CACHE);
  await cache.addAll(URLS.map(url => new Request(url, { cache:'reload' })));
}

async function status() {
  const cache = await caches.open(CACHE);
  const matches = await Promise.all(URLS.map(url => cache.match(url)));
  const count = matches.filter(Boolean).length;
  return { ok:true, complete:count === URLS.length, count, total:URLS.length, version:BUILD.version, fingerprint:BUILD.fingerprint };
}

self.addEventListener('install', event => {
  event.waitUntil(prepare().catch(async error => {
    await caches.delete(CACHE);
    throw error;
  }));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // Only retire this app's previous complete packages, never other scopes.
    if ((await status()).complete) {
      for (const name of await caches.keys()) if (name.startsWith(PREFIX) && name !== CACHE) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== BASE.origin || !PATHS.has(url.pathname)) return;
  const key = url.origin + url.pathname;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(key);
    if (cached) return cached;
    try {
      const response = await fetch(event.request);
      if (response.ok) await cache.put(key, response.clone());
      return response;
    } catch { return Response.error(); }
  })());
});

self.addEventListener('message', event => {
  const type = event.data?.type;
  if (type === 'SKIP_WAITING') { event.waitUntil(self.skipWaiting()); return; }
  if (!['STATUS','PREPARE'].includes(type)) return;
  const reply = value => event.ports?.[0]?.postMessage(value);
  event.waitUntil((async () => {
    try {
      if (type === 'PREPARE') await prepare();
      reply(await status());
    } catch { reply({ ok:false, complete:false, error:'cache-unavailable' }); }
  })());
});
