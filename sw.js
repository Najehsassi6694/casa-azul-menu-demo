// Service worker de l'app CLIENT (PWA) : l'app s'installe et la carte reste consultable sans réseau.
// Changer VERSION à chaque mise à jour de la carte ou du code.
const PREFIX = 'casa-azul-menu-';
const VERSION = PREFIX + 'v4';
const ASSETS = ['./', 'index.html', 'styles.css', 'app.js', 'data.js', 'config.js', 'vendor/supabase.js', 'manifest.webmanifest',
  'fonts/permanent-marker.woff2', 'fonts/dm-sans.woff2',
  'assets/logo.png', 'assets/logo-blanc.png', 'assets/hero.webp', 'assets/icon-192.png', 'assets/icon-512.png', 'assets/maskable-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  // Ne supprime que les anciennes versions de CETTE app (l'app équipe a son propre cache)
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Réseau d'abord (carte et prix toujours à jour), cache en secours hors ligne.
// Seuls les fichiers de l'app sont concernés : les appels au serveur de commandes passent tels quels.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/equipe/')) return;
  e.respondWith(
    fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
      return res;
    }).catch(async () => {
      const hit = await caches.match(req, { ignoreSearch: true });
      if (hit) return hit;
      // Page demandée hors ligne (ex. QR « ?t=7&k=… ») → l'app elle-même
      if (req.mode === 'navigate') return caches.match('index.html');
      return Response.error();
    })
  );
});
