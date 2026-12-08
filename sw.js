// Service worker d'Harmonie Lab : rend l'application utilisable hors ligne.
// La page est demandée au réseau d'abord (pour recevoir les mises à jour),
// le reste est servi depuis le cache puis rafraîchi en arrière-plan.
const CACHE = 'harmonie-lab-v3'

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.add('./')).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return
  // Lecture audio par morceaux (Safari) : on laisse le réseau répondre, un cache complet la casserait
  if (req.headers.has('range')) return
  const store = (res) => {
    if (res && res.status === 200) {
      const copy = res.clone()
      caches.open(CACHE).then((c) => c.put(req, copy))
    }
    return res
  }
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).then(store).catch(() => caches.match(req).then((r) => r || caches.match('./'))))
    return
  }
  event.respondWith(
    caches.match(req).then((hit) => {
      const net = fetch(req).then(store).catch(() => hit)
      return hit || net
    }),
  )
})
