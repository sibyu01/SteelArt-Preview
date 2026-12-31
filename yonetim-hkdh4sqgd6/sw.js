/* SteelArt Yönetim: önce ağ, çevrimdışıysa son kopya */
var C = 'sa-admin-v1';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== C; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
    var r = e.request, u = new URL(r.url);
    if (r.method !== 'GET' || u.origin !== location.origin || /\/data\/store\.json/.test(u.pathname)) { return; }
    e.respondWith(fetch(r).then(function (res) { if (res.ok) { var cp = res.clone(); caches.open(C).then(function (c) { c.put(r, cp); }); } return res; }).catch(function () { return caches.match(r).then(function (m) { return m || caches.match('/SteelArt-Preview/yonetim-hkdh4sqgd6/'); }); }));
});
