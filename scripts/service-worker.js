/* build-pwa injects the content revision and integrity-checked asset manifest. */
const scope = self.registration.scope
const cachePrefix = 'koumo-shell|' + scope + '|'
const cacheName = cachePrefix + revision
const indexUrl = new URL('index.html', scope).href
const assetUrls = new Set(manifest.map(asset => new URL(asset.path, scope).href))

self.addEventListener('install', event => {
  // addAll commits atomically. An interrupted deployment leaves the active version available.
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(manifest.map(asset =>
    new Request(new URL(asset.path, scope), { cache: 'reload', integrity: asset.integrity })
  ))))
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(cachePrefix) && key !== cacheName) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  const page = url.origin + url.pathname
  const home = request.mode === 'navigate' && (page === scope || page === indexUrl)
  if (!home && !assetUrls.has(url.href)) return
  event.respondWith(caches.open(cacheName).then(async cache =>
    await cache.match(home ? indexUrl : request) || fetch(request)
  ))
})
