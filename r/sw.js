// Offline shell of the page: caches ONLY the files listed in SHELL (same origin, inside this folder).
// Never the encrypted packages (other origin, never intercepted) nor anything decrypted (that lives only in memory).
// Network first (a new page or icon on the site shows up at once), the cached copy only when offline.
'use strict';
var CACHE = 'shell-3';
var SHELL = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
var BASE = self.registration.scope;
var URLS = SHELL.map(function (p) { return new URL(p, BASE).href; });

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url), href = u.href.split(/[?#]/)[0];
  if (r.method !== 'GET' || u.origin !== self.location.origin || /\.bin$/.test(u.pathname)) return;
  if (href === BASE + 'index.html') href = BASE;
  if (URLS.indexOf(href) < 0) return;
  // network first for every shell file (a new page or icon on the site shows up at once), cache when offline;
  // revalidated with the site (no-cache), so a page that reloads itself to read a newer package gets the new page
  e.respondWith(fetch(r.url, { cache: 'no-cache' }).then(function (res) {
    if (res.ok && res.type === 'basic') { var cp = res.clone(); caches.open(CACHE).then(function (c) { c.put(href, cp); }); }
    return res;
  }).catch(function () { return caches.match(href); }));
});
