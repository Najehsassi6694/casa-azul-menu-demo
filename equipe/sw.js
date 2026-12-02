// Service worker de l'app ÉQUIPE (PWA installable sur la tablette du restaurant).
// L'écran s'ouvre même si le Wi-Fi coupe un instant ; les commandes, elles, demandent le réseau.
const PREFIX = 'casa-azul-equipe-';
const VERSION = PREFIX + 'v1';
const ASSETS = ['./', 'index.html', 'equipe.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png',
  '../styles.css', '../config.js', '../data.js', '../vendor/supabase.js', '../vendor/qrcode.js',
  '../fonts/permanent-marker.woff2', '../fonts/dm-sans.woff2', '../assets/logo-blanc.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Réseau d'abord, cache en secours ; les appels au serveur de commandes ne sont jamais mis en cache
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
      return res;
    }).catch(async () => (await caches.match(req, { ignoreSearch: true }))
      || (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))
  );
});
