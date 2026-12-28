// הדברה 360 — Service Worker v2
// תכונות: cache-first, auto-update

const VERSION = 'hadbara360-v333';
const ASSETS = [
  '/hadbara360/',
  '/hadbara360/index.html',
  '/hadbara360/manifest.json',
];
const CDN_ASSETS = [
  'https://unpkg.com/react@18.2.0/umd/react.production.min.js',
  'https://unpkg.com/react-dom@18.2.0/umd/react-dom.production.min.js',
  'https://unpkg.com/@babel/standalone@7.23.5/babel.min.js',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.39.3/dist/umd/supabase.js',
];

// ─── Install ───────────────────────────────────────────────────────────────
self.addEventListener('install', e => {
  console.log('[SW] Installing', VERSION);
  e.waitUntil(
    caches.open(VERSION).then(async cache => {
      // Cache local assets
      try { await cache.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' }))); } catch(err) { console.warn('[SW] ASSETS cache fail:', err); }
      // Cache CDN assets (best effort)
      await Promise.allSettled(CDN_ASSETS.map(async url => {
        try {
          const r = await fetch(url);
          if (r.ok) await cache.put(url, r);
        } catch(e) {}
      }));
    })
  );
  // Take over immediately — do NOT skipWaiting here (we want controlled update)
});

// ─── Activate ─────────────────────────────────────────────────────────────
self.addEventListener('activate', e => {
  console.log('[SW] Activating', VERSION);
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== VERSION).map(k => {
        console.log('[SW] Deleting old cache:', k);
        return caches.delete(k);
      }))
    ).then(() => self.clients.claim())
  );
});

// ─── Message from app ─────────────────────────────────────────────────────
self.addEventListener('message', e => {
  if (e.data && e.data.type === 'SKIP_WAITING') {
    console.log('[SW] SKIP_WAITING received — updating now');
    self.skipWaiting();
  }
});

// ─── Fetch ────────────────────────────────────────────────────────────────
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);

  // ── Supabase API calls ──────────────────────────────────────────────────
  if (url.hostname.includes('supabase.co')) {
    // כניסה / חידוש סשן — לא "מזייפים" תשובה כשאין רשת (זה מה שניתק את המשתמש במצב טיסה)
    if (url.pathname.startsWith('/auth/') || url.pathname.startsWith('/functions/')) return;
    // שמירות עוברות ישר לשרת. אם אין קליטה — המערכת מקבלת שגיאה אמיתית ושומרת בתור הבטוח שלה (h360_pending_*).
    // לא "מזייפים" הצלחה: זה גרם לשמירות ללכת לאיבוד ויכול היה לשרוף מספר חשבונית.
    if (e.request.method === 'GET') {
      // GET — network only, no cache
      e.respondWith(
        fetch(e.request).catch(() =>
          new Response('{"error":"offline"}', {
            status: 503,
            headers: { 'Content-Type': 'application/json' }
          })
        )
      );
    }
    return;
  }

  // ── The app page itself: network-first (always the newest version when online) ──
  if (e.request.method === 'GET' && url.origin === self.location.origin && (e.request.mode === 'navigate' || /\/hadbara360\/(index\.html)?$/.test(url.pathname))) {
    e.respondWith(
      fetch(e.request, { cache: 'no-store' }).then(response => {
        if (response && response.ok) { const clone = response.clone(); caches.open(VERSION).then(c => c.put('/hadbara360/index.html', clone)); }
        return response;
      }).catch(() => caches.match('/hadbara360/index.html').then(r => r || caches.match('/hadbara360/')))
    );
    return;
  }

  // ── Everything else: cache-first ────────────────────────────────────────
  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) {
        // Also try to refresh in background (stale-while-revalidate)
        const fetchPromise = fetch(e.request).then(response => {
          if (response && response.ok) {
            caches.open(VERSION).then(cache => cache.put(e.request, response.clone()));
          }
          return response;
        }).catch(() => {});
        return cached;
      }

      return fetch(e.request).then(response => {
        if (response && response.ok) {
          const clone = response.clone();
          caches.open(VERSION).then(cache => cache.put(e.request, clone));
        }
        return response;
      }).catch(() => {
        // Offline fallback for page navigation
        if (e.request.mode === 'navigate') {
          return caches.match('/hadbara360/index.html');
        }
        return new Response('', { status: 503 });
      });
    })
  );
});

// ─── Push notifications (לידים חדשים, תורים חדשים למדביר) ─────────────────
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'הדברה 360', {
    body: d.body || '',
    icon: '/hadbara360/icon-192.png',
    badge: '/hadbara360/badge-96.png',
    tag: d.tag || 'h360',
    renotify: true,
    dir: 'rtl',
    lang: 'he',
    data: { url: d.url || '/hadbara360/' },
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/hadbara360/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if (c.url.includes('/hadbara360/') && 'focus' in c) return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
