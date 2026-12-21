// Service worker: il gioco funziona anche senza rete dopo la prima apertura.
// Strategia: prima la cache, poi la rete; ogni file scaricato viene salvato.
const CACHE = 'kotc-v5';
const CORE = ['./', './index.html', './manifest.webmanifest', './assets/ui/cover.webp', './assets/icons/icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // pagina e codice: prima la rete (così gli aggiornamenti arrivano subito), poi la cache
  const fresh = req.mode === 'navigate' || /\.(js|html|css|webmanifest)$/.test(new URL(req.url).pathname);
  if (fresh) {
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => { const c = r.clone(); caches.open(CACHE).then(k => k.put(req, c)); return r; }).catch(() => caches.match(req)));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(req, c)); }
    return r;
  })));
});
