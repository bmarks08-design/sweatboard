/* Sweatboard service worker.
   1. Receives contest files sent from the phone's Share menu (Web Share Target, Android once installed).
   2. Keeps the last copy of the app so it opens without a connection. Always tries the network first,
      so a new version is never hidden behind an old cached one. Live stats are never cached here. */
const APP = 'sb-app-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method === 'POST' && u.origin === location.origin && u.pathname.endsWith('/share')) {
    e.respondWith((async () => {
      try {
        const fd = await e.request.formData();
        const f = fd.getAll('file').find(x => x && typeof x === 'object');
        if (f) {
          const c = await caches.open('sb-share');
          await c.put('shared-file', new Response(f, { headers: { 'x-name': encodeURIComponent(f.name || 'contest.zip'), 'content-type': f.type || 'application/octet-stream' } }));
        }
      } catch (err) { /* fall through to the app, which shows the normal import sheet */ }
      return Response.redirect(u.pathname.replace(/share$/, '') + '?shared=1', 303);
    })());
    return;
  }
  if (e.request.mode === 'navigate' && u.origin === location.origin) {
    e.respondWith(fetch(e.request).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(APP).then(c => c.put('app', copy)); }
      return r;
    }).catch(() => caches.match('app').then(r => r || Response.error())));
  }
});
