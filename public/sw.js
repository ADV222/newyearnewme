/* Rad bez interneta: uvijek prvo pokušava mrežu, pa nova verzija stiže čim je objaviš. */
const CACHE = 'moj-dan-v29';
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
  "/js/tijelo-model.js",
  "/tijelo/muskarac.tj",
  "/tijelo/zena.tj",
  "/tijelo/m-model.webp",
  "/tijelo/f-model.webp",
  "/js/trening.js",
  "/js/vjezbe-hrana.js",
  "/js/profil.js",
  "/js/foto.js",
  "/js/edukacija.js",
  "/js/dnevnik.js",
  "/js/obaveze.js",
  "/js/razlog.js",
  "/js/kalendar.js",
  "/js/posao.js",
  "/js/zajedno.js",
  "/js/vodic.js",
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
/* podsjetnici: kroz samu obavijest ne prolazi sadržaj, nego ga uređaj dohvati sa svog računa */
self.addEventListener('push', e => e.waitUntil((async () => {
  let x = {}; try { const r = await fetch('/api/push/sto', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: '{}' }); if (r.ok) x = await r.json(); } catch (err) { /* bez interneta ostaje opća poruka */ }
  const rad = x.k === 'rad';
  await self.registration.showNotification(rad ? 'Radiš li još na zadatku?' : 'Jesi li zaboravio ugasiti trening?', { body: rad ? (x.title ? '„' + x.title + '“ je još otvoren. ' : '') + 'Dok ne završiš, drugi ga ne mogu mijenjati.' : 'Trening još traje. Dodirni da ga završiš ili nastaviš.', tag: rad ? 'rad' : 'trening', renotify: true, icon: '/icons/ikona-192.png', badge: '/icons/ikona-192.png', lang: 'hr' });
})()));
self.addEventListener('notificationclick', e => { const tag = e.notification.tag; e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => { const c = l[0]; if (c) { c.postMessage(tag); return c.focus(); } return self.clients.openWindow('/'); })); });
