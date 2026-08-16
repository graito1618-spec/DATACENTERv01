// Service worker DATACENTER — cache "app shell" supaya bisa dibuka tanpa internet.
// Data (Supabase) TIDAK di-cache di sini — itu tetap butuh internet saat sync,
// tapi data yang sudah tersimpan di IndexedDB tetap bisa dibaca offline oleh halaman.

const CACHE_NAME = 'datacenter-shell-v2';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './xlsx.full.min.js',
  './supabase.js',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(
        names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Jangan sentuh request ke Supabase (API cloud) — biarkan lewat langsung ke network.
  if (url.hostname.endsWith('supabase.co')) {
    return;
  }

  // Hanya tangani request GET untuk file di origin yang sama (app shell).
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          return response;
        })
        .catch(() => cached);
    })
  );
});
