const prefix = 'mutts-crawl-' + self.registration.scope + '-'
const current = prefix + VERSION
const root = self.registration.scope
const assets = FILES.map((name) => new URL(name, root).href)
self.addEventListener('install', (e) =>
  e.waitUntil(
    caches
      .open(current)
      .then((cache) => cache.addAll(assets.map((url) => new Request(url, { cache: 'reload' }))))
  )
)
self.addEventListener('message', (e) => {
  if (e.data === 'activate') e.waitUntil(self.skipWaiting())
})
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      await self.clients.claim()
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== current) await caches.delete(key)
    })()
  )
)
self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET' || !req.url.startsWith(root)) return
  const url = req.mode === 'navigate' ? root + 'index.html' : req.url
  if (!assets.includes(url)) return
  e.respondWith(caches.open(current).then(async (cache) => (await cache.match(url)) ?? fetch(req)))
})
