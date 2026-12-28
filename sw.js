// Service worker mínimo: guarda a página para abrir mesmo que o Wi-Fi esteja a reiniciar.
// Vai sempre à rede primeiro, por isso as atualizações aparecem logo.
var CACHE = 'painel-v3';
var SHELL = ['./', './index.html', './config.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './figtree.woff2'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (ks) {
      return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  var mine = url.origin === self.location.origin;
  var lib = url.hostname === 'cdnjs.cloudflare.com';
  if (!mine && !lib) return; // meteo, Worker e notícias nunca passam pela cache
  e.respondWith(
    // confirma sempre com o servidor: sem isto, o browser pode servir a página antiga durante 10 minutos
    fetch(mine ? new Request(req, { cache: 'no-cache' }) : req).then(function (r) {
      if (r && r.ok) { var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
      return r;
    }).catch(function () { return caches.match(req); })
  );
});
