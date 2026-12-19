// The build inserts the cache version and a list of local files.
const prefix = 'mutts-crawl-' + self.registration.scope + '-'
const cacheName = prefix + VERSION
const files = FILES
const root = self.registration.scope
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName)
      // Limit peak memory and concurrent audio requests on phones. A partial install
      // must never replace an already working game.
      try {
        for (let i = 0; i < files.length; i += 8) {
          await cache.addAll(
            files.slice(i, i + 8).map((file) => new Request(new URL(file, root), { cache: 'reload' }))
          )
        }
      } catch (e) {
        await caches.delete(cacheName)
        throw e
      }
    })()
  )
})
self.addEventListener('message', (event) => {
  if (event.data === 'activate') event.waitUntil(self.skipWaiting())
})
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      await self.clients.claim()
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key)
    })()
  )
)
self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET' || !req.url.startsWith(root)) return
  const path = new URL(req.url).pathname.slice(new URL(root).pathname.length) || 'index.html'
  if (!files.includes(path)) return
  event.respondWith(
    (async () => {
      const cached = await (await caches.open(cacheName)).match(new URL(path, root))
      return cached ?? fetch(req)
    })()
  )
})
