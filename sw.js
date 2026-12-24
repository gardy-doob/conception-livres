/* moodbook — hors ligne : l'application s'ouvre sans réseau, avec les photos déjà vues.
   Fichiers du site : le réseau d'abord (toujours la dernière version), la copie gardée sinon.
   Photos en ligne : la copie gardée d'abord (leur adresse ne change jamais). */
const SHELL = 'mb-shell-v1', IMG = 'mb-img-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(SHELL).then(c => c.put(u.pathname, cp)); } return res; })
      .catch(() => caches.open(SHELL).then(c => c.match(u.pathname)).then(m => m || Response.error())));
    return;
  }
  const font = u.hostname === 'fonts.gstatic.com' || u.hostname === 'fonts.googleapis.com';
  if (font || /\/storage\/v1\/object\/public\/photos\//.test(u.pathname)) {
    e.respondWith(caches.open(IMG).then(c => c.match(r.url).then(m => m || fetch(r.url, { mode: 'cors', credentials: 'omit' })
      .then(res => { if (res.ok) c.put(r.url, res.clone()); return res; }).catch(() => fetch(r)))));
  }
});
