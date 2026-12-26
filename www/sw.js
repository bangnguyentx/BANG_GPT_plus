const CACHE_NAME = 'apiai-v65-shell-v1';
const ASSETS = [
  './',
  './index.html',
  './app.css',
  './app.js',
  './office-studio.js',
  './skills-pack.js',
  './v36-pro.js',
  './v37-engine.js',
  './v38-engine.js',
  './v50-centrix.js',
  './brand-icons.js',
  './v60-upgrade.js',
  './v62-engine.js',
  './v63-engine.js',
  './v64-engine.js',
  './v65-engine.js',
  './logo.png',
  './logo-mark.png',
  './manifest.json'
];

function hasMatchingMime(pathname, res) {
  if (!res || !res.ok || res.status !== 200) return false;
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  const p = String(pathname || '').toLowerCase();
  if (p.endsWith('.css')) return ct.includes('text/css');
  if (p.endsWith('.js') || p.endsWith('.mjs')) return ct.includes('javascript') || ct.includes('ecmascript');
  if (p.endsWith('.json')) return ct.includes('application/json') || ct.includes('manifest+json');
  if (p.endsWith('.svg')) return ct.includes('image/svg');
  if (/\.(png|jpg|jpeg|webp|gif|ico)$/i.test(p)) return ct.startsWith('image/');
  if (p === '/' || p.endsWith('/') || p.endsWith('.html')) return ct.includes('text/html');
  return !ct.includes('text/html');
}

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE_NAME).then(async cache => {
      for (const asset of ASSETS) {
        try {
          const req = new Request(asset, { cache: 'no-cache' });
          const res = await fetch(req);
          const u = new URL(res.url || req.url, self.location.origin);
          if (hasMatchingMime(u.pathname, res)) {
            await cache.put(req, res.clone());
          }
        } catch {}
      }
    }).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin !== self.location.origin) return;
  // Never intercept API endpoints or OAuth/GitHub callback navigations
  if (/^\/(ai|auth|admin|billing|sync|mcp|connectors|public|usage|webhook|github)\//.test(u.pathname)) return;
  if (u.search && /[?&](auth_code|auth_token|auth_error|reset_token|github_linked|github_error)=/.test(u.search)) return;

  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then(res => {
      if (hasMatchingMime(u.pathname, res)) {
        const clone = res.clone();
        caches.open(CACHE_NAME).then(c => c.put(e.request, clone)).catch(() => {});
        return res;
      }
      // If server returned wrong MIME (e.g. HTML fallback for .css/.js), try clean cache first
      return caches.match(e.request).then(cached => (cached && hasMatchingMime(u.pathname, cached)) ? cached : res);
    }).catch(() =>
      caches.match(e.request).then(cached => (cached && hasMatchingMime(u.pathname, cached)) ? cached : undefined)
    )
  );
});
