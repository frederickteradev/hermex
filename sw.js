/* ============================================================
   HERMEX — Service Worker
   ============================================================ */
   const CACHE = 'hermex-v3';

   const SHELL = [
     './',
     './index.html',
     './mobile.html',
     './manifest.json',
     './css/base.css',
     './css/layout.css',
     './css/components.css',
     './css/onboarding.css',
     './css/mobile.css',
     './js/config.js',
     './js/storage.js',
     './js/theme.js',
     './js/auth.js',
     './js/ui.js',
     './js/sheets.js',
     './js/inventory.js',
     './js/dashboard.js',
     './js/settings.js',
     './js/onboarding.js',
     './js/app.js',
     './js/mobile/mobile-app.js',
     './js/mobile/mobile-nav.js',
     './js/mobile/mobile-screens.js',
     './js/mobile/mobile-scanner.js',
     './js/mobile/mobile-onboarding.js',
     './js/mobile/mobile-login.js',
     './js/mobile/mobile-modal.js'
   ];
   
   self.addEventListener('install', (e) => {
     e.waitUntil(
       caches.open(CACHE)
         .then((c) => c.addAll(SHELL).catch(() => {}))
         .then(() => self.skipWaiting())
     );
   });
   
   self.addEventListener('activate', (e) => {
     e.waitUntil(
       caches.keys().then((keys) =>
         Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
       ).then(() => self.clients.claim())
     );
   });
   
   self.addEventListener('fetch', (e) => {
     const req = e.request;
     if (req.method !== 'GET') return;
     const url = new URL(req.url);
     if (url.origin !== self.location.origin) return;
   
     e.respondWith(
       caches.match(req).then((cached) => {
         if (cached) return cached;
         return fetch(req).then((res) => {
           const copy = res.clone();
           caches.open(CACHE).then((c) => c.put(req, copy));
           return res;
         }).catch(() => caches.match('./index.html'));
       })
     );
   });