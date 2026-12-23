/* 2027 Glow-Up & Life OS — service worker
   Cache shell aplikasi agar bisa dibuka offline / terpasang sebagai PWA.
   Catatan jujur: service worker ini TIDAK menjanjikan notifikasi push
   terjadwal saat aplikasi tertutup total — itu membutuhkan server push.
   Pengingat bekerja saat web terbuka / terpasang sebagai PWA. */
"use strict";

var CACHE = "lifeos2027-shell-v8";
var SHELL = ["./", "index.html", "style.css?v=8", "app.js?v=8", "manifest.webmanifest", "icon.svg"];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) { return cache.addAll(SHELL); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === CACHE ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  /* Jangan campuri panggilan API eksternal (mis. Gemini). */
  if (url.origin !== self.location.origin) return;
  /* API akun/database tidak pernah di-cache: selalu jaringan. */
  if (url.pathname.indexOf("/api/") === 0) return;

  /* Network-first untuk navigasi DAN aset shell (HTML/JS/CSS):
     versi baru selalu diambil dari jaringan bila online, cache hanya
     fallback offline. Ini mencegah index baru bertemu app.js lama
     (penyebab splash stuck). */
  event.respondWith(
    fetch(req).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (cached) {
        return cached || caches.match("index.html");
      });
    })
  );
});

/* Klik notifikasi: fokus ke jendela aplikasi yang sudah terbuka,
   atau buka aplikasi bila belum ada. */
self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (clients) {
      for (var i = 0; i < clients.length; i++) {
        if ("focus" in clients[i]) return clients[i].focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow("./");
      return null;
    })
  );
});
