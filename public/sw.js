// Offline support: network first, and the saved copy when there is no network. API calls are never cached.
const CACHE = 'krikbuzz'

// Save the page and its scripts and styles on the first visit.
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)
      const html = await (await fetch('/')).text()
      const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1])
      await cache.addAll(['/', ...assets, '/manifest.webmanifest', '/icon-192.png'])
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE)
      try {
        const response = await fetch(request)
        if (response.ok) await cache.put(request, response.clone())
        return response
      } catch {
        return (await cache.match(request)) ?? (await cache.match('/')) ?? Response.error()
      }
    })(),
  )
})
