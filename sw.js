/* 2027 Glow-Up & Life OS — service worker
   Cache shell aplikasi agar bisa dibuka offline / terpasang sebagai PWA.
   Catatan jujur: service worker ini TIDAK menjanjikan notifikasi push
   terjadwal saat aplikasi tertutup total — itu membutuhkan server push.
   Pengingat bekerja saat web terbuka / terpasang sebagai PWA. */
"use strict";

var CACHE = "lifeos2027-shell-v2";
var SHELL = ["./", "index.html", "style.css", "app.js", "manifest.webmanifest", "icon.svg"];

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

  if (req.mode === "navigate") {
    /* Network-first untuk navigasi, fallback ke cache shell. */
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put("index.html", copy); });
        return res;
      }).catch(function () {
        return caches.match("index.html").then(function (cached) {
          return cached || caches.match("./");
        });
      })
    );
    return;
  }

  /* Aset shell lain: cache-first, lalu jaringan. */
  event.respondWith(
    caches.match(req).then(function (cached) {
      return cached || fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        return res;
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
