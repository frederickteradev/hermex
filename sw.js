/* ============================================================
   HERMEX — Service Worker (PWA)
   Estrategia:
   - HTML: network-first (para tener siempre versión fresca)
   - CSS/JS/íconos: cache-first (rápido + offline)
   - Fallback: offline.html
   ============================================================ */

   const VERSION = 'hermex-v2.6.0';
   const STATIC_CACHE = `${VERSION}-static`;
   const RUNTIME_CACHE = `${VERSION}-runtime`;
   
   const APP_SHELL = [
     './',
     './index.html',
     './mobile.html',
     './offline.html',
     './manifest.json',
   
     // CSS
     './css/base.css',
     './css/layout.css',
     './css/components.css',
     './css/onboarding.css',
     './css/mobile.css',
   
     // JS compartido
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
   
     // JS móvil
     './js/mobile/mobile-app.js',
     './js/mobile/mobile-nav.js',
     './js/mobile/mobile-screens.js',
     './js/mobile/mobile-scanner.js',
     './js/mobile/mobile-onboarding.js',
     './js/mobile/mobile-login.js',
     './js/mobile/mobile-modal.js',
   
     // Íconos
     './icons/icon-192.png',
     './icons/icon-512.png',
     './icons/icon-maskable.png',
     './icons/apple-touch-icon.png'
   ];
   
   /* ---------- INSTALL ---------- */
   self.addEventListener('install', (event) => {
     event.waitUntil(
       caches.open(STATIC_CACHE)
         .then((cache) => {
           return Promise.all(
             APP_SHELL.map((url) =>
               cache.add(url).catch((err) => {
                 console.warn('[SW] No se pudo cachear:', url, err);
               })
             )
           );
         })
         .then(() => self.skipWaiting())
     );
   });
   
   /* ---------- ACTIVATE ---------- */
   self.addEventListener('activate', (event) => {
     event.waitUntil(
       caches.keys().then((keys) =>
         Promise.all(
           keys
             .filter((k) => k !== STATIC_CACHE && k !== RUNTIME_CACHE)
             .map((k) => caches.delete(k))
         )
       ).then(() => self.clients.claim())
     );
   });
   
   /* ---------- FETCH ---------- */
   self.addEventListener('fetch', (event) => {
     const req = event.request;
     const url = new URL(req.url);
   
     // No interceptar otros orígenes (ej. Google Apps Script)
     if (url.origin !== self.location.origin) return;
   
     // No interceptar métodos que no sean GET
     if (req.method !== 'GET') return;
   
     const accept = req.headers.get('accept') || '';
     const isHTML = accept.includes('text/html') || url.pathname.endsWith('.html') || url.pathname === '/';
   
     // HTML → network-first con fallback a cache y luego offline.html
     if (isHTML) {
       event.respondWith(
         fetch(req)
           .then((res) => {
             const copy = res.clone();
             caches.open(RUNTIME_CACHE).then((cache) => cache.put(req, copy));
             return res;
           })
           .catch(() =>
             caches.match(req).then((cached) => cached || caches.match('./offline.html'))
           )
       );
       return;
     }
   
     // Resto (CSS, JS, íconos) → cache-first
     event.respondWith(
       caches.match(req).then((cached) => {
         if (cached) return cached;
         return fetch(req)
           .then((res) => {
             if (res && res.status === 200 && res.type === 'basic') {
               const copy = res.clone();
               caches.open(RUNTIME_CACHE).then((cache) => cache.put(req, copy));
             }
             return res;
           })
           .catch(() => caches.match('./offline.html'));
       })
     );
   });
   
   /* ---------- MENSAJES (skipWaiting manual) ---------- */
   self.addEventListener('message', (event) => {
     if (event.data === 'SKIP_WAITING') self.skipWaiting();
   });