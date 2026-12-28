// Keeps the journal on the computer so it opens offline, and brings new versions.
// release.ps1 fills in version, notes and the hash of index.html.
const V = '1.10.0', N = 'Ny Uge-side: vælg ét fokus, se om du bliver bedre, og få USD-nyheder og rutine med. Rapporter hedder nu Statistik.', H = '9f58a665abc2027b4130933b192bdd16268570d7e3185ec20c316c7cb333f09e', C = 'tj-' + V + '-' + H.slice(0, 8);
const FILES = ['montserrat.woff2', 'manifest.webmanifest', 'icon-512.png', 'icon-square-512.png', 'icon-180.png'];

self.addEventListener('install', ev => ev.waitUntil((async () => {
  const r = await fetch('./', { cache: 'no-store' }), buf = await r.clone().arrayBuffer();
  const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].map(b => b.toString(16).padStart(2, '0')).join('');
  // the web host can serve an old page for a few minutes after a release: then wait and try again later
  if (!r.ok || h !== H) throw new Error('page and version do not match yet');
  const c = await caches.open(C);
  await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
  await c.put('./', r);
})()));

self.addEventListener('activate', ev => ev.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('tj-') && k !== C) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('message', ev => {
  if (ev.data === 'info') ev.source.postMessage({ v: V, n: N });
  else if (ev.data === 'go') self.skipWaiting();
});

self.addEventListener('fetch', ev => {
  const u = new URL(ev.request.url), root = new URL('./', self.location).pathname;
  if (ev.request.method !== 'GET' || u.origin !== self.location.origin) return;
  const page = ev.request.mode === 'navigate' && (u.pathname === root || u.pathname === root + 'index.html');
  ev.respondWith((async () => await (await caches.open(C)).match(page ? './' : ev.request) || fetch(ev.request))());
});
