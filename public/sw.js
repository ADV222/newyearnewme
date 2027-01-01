/* Rad bez interneta: uvijek prvo pokušava mrežu, pa nova verzija stiže čim je objaviš. */
const CACHE = 'moj-dan-v12';
const FILES = [
  "/",
  "/css/stil.css",
  "/manifest.webmanifest",
  "/fonts/geist-latin.woff2",
  "/fonts/geist-latin-ext.woff2",
  "/icons/ikona.svg",
  "/icons/ikona-192.png",
  "/js/postavke.js",
  "/js/spremanje.js",
  "/js/raspored.js",
  "/js/podaci.js",
  "/js/osnova.js",
  "/js/obrasci.js",
  "/js/savjeti.js",
  "/js/uzivo.js",
  "/js/upoznavanje.js",
  "/js/tijelo-obrisi.js",
  "/js/tijelo-3d.js",
  "/js/tijelo.js",
  "/tijelo/m-p-d.png",
  "/tijelo/m-z-d.png",
  "/tijelo/f-p-d.png",
  "/tijelo/f-z-d.png",
  "/tijelo/m-p.webp",
  "/tijelo/m-z.webp",
  "/tijelo/f-p.webp",
  "/tijelo/f-z.webp",
  "/js/trening.js",
  "/js/vjezbe-hrana.js",
  "/js/profil.js",
  "/js/edukacija.js",
  "/js/obaveze.js",
  "/js/kalendar.js",
  "/js/posao.js",
  "/js/racun.js",
  "/js/pokretanje.js"
];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' ? caches.match('/') : Response.error())));
});
