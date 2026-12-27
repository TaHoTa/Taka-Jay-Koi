// Offline + fast start.
// • App files open from the phone's cache at once (no waiting for the internet).
// • In the background each file is checked online; a new version is used the next time the app opens.
// • The sync library (jsdelivr) and Google fonts are kept too, so the app also works with no internet.
// Change V on every update so phones pick up the new files.
const V = 'tk-v2.3.1';
const SHELL = ['./', './index.html', './styles.css', './app.js', './store.js', './i18n.js', './charts.js', './icons.js',
  './config.js', './payments.js', './manifest.webmanifest', './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png',
  './fonts/fonts.css', './fonts/hind-siliguri-bengali-400-normal.woff2', './fonts/hind-siliguri-bengali-500-normal.woff2',
  './fonts/hind-siliguri-bengali-600-normal.woff2', './fonts/hind-siliguri-bengali-700-normal.woff2'];
const LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
const RUNTIME = 'tk-runtime';            // kept across versions: sync library + fonts
const OTHER_OK = /^https:\/\/(cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(V);
    await c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })));          // always the fresh files
    try { const r = await caches.open(RUNTIME); if (!(await r.match(LIB))) await r.add(LIB); } catch { }   // fine if offline now
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== V && k !== RUNTIME).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// cache first, refresh in the background ("stale while revalidate")
async function swr(req, cacheName, fallback) {
  const c = await caches.open(cacheName);
  const hit = await c.match(req, { ignoreSearch: req.mode === 'navigate' });
  const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => null);
  if (hit) return hit;
  const r = await net;
  if (r) return r;
  if (fallback) { const f = await c.match(fallback); if (f) return f; }
  return Response.error();
}

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin === location.origin) {
    if (u.pathname.endsWith('/sw.js')) return;
    if (/admin\.(html|js)$/.test(u.pathname)) return;                              // admin page always online
    if (req.mode === 'navigate') return e.respondWith(swr(new Request('./index.html'), V, './index.html'));
    return e.respondWith(swr(req, V));
  }
  if (OTHER_OK.test(req.url)) e.respondWith(swr(req, RUNTIME));
  // everything else (Supabase API calls) goes straight to the internet
});
