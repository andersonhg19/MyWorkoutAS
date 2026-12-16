/* Guarda la interfaz para abrir sin red. Nunca guarda respuestas del servidor ni nada de la cinta.
   Una versión nueva entra al volver a abrir la web: jamás durante un entreno. */
const CAJA = 'mwas-v2'
self.addEventListener('install', (e) => e.waitUntil(caches.open(CAJA).then((c) => c.addAll(['/', '/manifest.webmanifest', '/icono.svg', '/icono-192.png']))))
self.addEventListener('activate', (e) =>
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CAJA).map((k) => caches.delete(k))))),
)
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin) return
  const guardar = (r) => {
    if (r.ok) {
      const copia = r.clone()
      e.waitUntil(caches.open(CAJA).then((c) => c.put(e.request.mode === 'navigate' ? '/' : e.request, copia)))
    }
    return r
  }
  if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).then(guardar).catch(() => caches.match('/')))
  else if (/^\/(_expo|assets)\//.test(url.pathname)) {
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then(guardar)))
  }
})
