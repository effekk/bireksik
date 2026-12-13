// BirEksik PWA service worker — kurulabilirlik + hızlı açılış + temel çevrimdışı kabuk.
// Navigasyon: ağ önce (hep güncel), çevrimdışıysa son kabuğu göster.
// Statik varlıklar (hash'li): cache-first (hızlı). Yeni derleme = yeni dosya adı, sorun olmaz.
const CACHE = 'bireksik-v1'

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return // sadece kendi origin

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((r) => { const c = r.clone(); caches.open(CACHE).then((x) => x.put('/__shell', c)); return r })
        .catch(() => caches.match('/__shell').then((r) => r || caches.match('/')))
    )
    return
  }

  if (url.pathname.startsWith('/assets/') || /\.(png|webp|jpg|jpeg|svg|ico|css|js|woff2?)$/.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then((c) => c || fetch(req).then((r) => {
        const cc = r.clone(); caches.open(CACHE).then((x) => x.put(req, cc)); return r
      }))
    )
  }
})
