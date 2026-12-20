// The build inserts the cache version and a list of local files.
const prefix = 'mutts-crawl-' + self.registration.scope + '-'
const cacheName = prefix + VERSION
const files = FILES
const root = self.registration.scope
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName)
      // Vite fingerprints these files. Reuse unchanged music and artwork
      // offline, but always fetch unversioned entry points for this build.
      const prior = (await caches.keys()).find((key) => key.startsWith(prefix) && key !== cacheName)
      const previous = prior && (await caches.open(prior))
      // Limit peak memory and concurrent audio requests on phones. A partial install
      // must never replace an already working game.
      try {
        for (let i = 0; i < files.length; i += 8) {
          const requests = await Promise.all(
            files.slice(i, i + 8).map(async (file) => {
              const url = new URL(file, root)
              if (previous && /^assets\/.+-[\w-]{8}\.[a-z0-9]+$/i.test(file)) {
                const hit = await previous.match(url)
                if (hit) {
                  await cache.put(url, hit)
                  return
                }
              }
              return new Request(url, { cache: 'reload' })
            })
          )
          await cache.addAll(requests.filter(Boolean))
        }
        // A CDN may still serve the preceding HTML during deployment.
        const index = await cache.match(new URL('index.html', root))
        if (!index || (await index.text()) !== INDEX_HTML) throw Error('Incomplete game update')
      } catch (e) {
        await caches.delete(cacheName)
        throw e
      }
    })()
  )
})
self.addEventListener('message', (event) => {
  // Older playtests can still request activation from Settings.
  if (event.data === 'activate') return event.waitUntil(self.skipWaiting())
  if (event.data !== 'title-ready' || !event.source?.id) return
  event.waitUntil(
    (async () => {
      // Do not replace the active cache under a Journey in another tab.
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const game = windows.filter((client) => client.url.startsWith(root))
      if (game.length === 1 && game[0].id === event.source.id) await self.skipWaiting()
    })()
  )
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
