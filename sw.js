/* moodbook — hors ligne : l'application s'ouvre sans réseau, avec les photos déjà vues.
   Fichiers du site : le réseau d'abord (toujours la dernière version), la copie gardée sinon.
   Photos en ligne : la copie gardée d'abord (leur adresse ne change jamais). */
const SHELL = 'mb-shell-v6', IMG = 'mb-img-v1';
const FILES = ['./', 'app.js', 'atelier.js', 'atelier.css', 'style.css', 'config.js', 'photos.js', 'journal.js', 'library.js', 'modules.js', 'guide.js', 'idml.js', 'vendor/qrcode-2.0.4.js', 'depot.html', 'vendor/supabase-2.121.0.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(SHELL).then(c => Promise.all(FILES.map(f => fetch(f, { cache: 'reload' }).then(r => r.ok ? c.put(new URL(f, location.href).pathname, r) : null).catch(() => null)))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('mb-shell-') && k !== SHELL).map(k => caches.delete(k)))).then(() => self.clients.claim())));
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
