// Service worker de Arch: guarda la página para que abra aunque no haya conexión.
// Nunca guarda las respuestas de Google: solo los archivos de esta web.

const CACHE = 'arch-v3';

const ARCHIVOS = [
  './',
  'index.html',
  'styles.css',
  'config.js',
  'js/app.js',
  'js/datos/almacen.js',
  'js/datos/drive.js',
  'js/datos/sincronizar.js',
  'js/logica/clasificar.js',
  'js/logica/config.js',
  'js/logica/vistas.js',
  'js/ui/componentes.js',
  'js/ui/comandos.js',
  'js/ui/dialogo.js',
  'js/ui/vistas.js',
  'manifest.webmanifest',
  'icons/favicon-64.png',
  'icons/logo.png',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png'
];

self.addEventListener('install', evento => {
  evento.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ARCHIVOS)));
  self.skipWaiting();
});

self.addEventListener('activate', evento => {
  evento.waitUntil(
    caches.keys().then(nombres => Promise.all(nombres.filter(n => n !== CACHE).map(n => caches.delete(n))))
  );
  self.clients.claim();
});

// Primero la red, para tener la última versión; sin conexión, lo guardado
self.addEventListener('fetch', evento => {
  const url = new URL(evento.request.url);
  if (evento.request.method !== 'GET' || url.origin !== self.location.origin) return;
  evento.respondWith(
    fetch(evento.request, { cache: 'no-cache' })
      .then(respuesta => {
        if (!respuesta.ok) {
          return caches.match(evento.request).then(guardada => guardada || respuesta);
        }
        const copia = respuesta.clone();
        caches.open(CACHE).then(cache => cache.put(evento.request, copia));
        return respuesta;
      })
      .catch(() => caches.match(evento.request))
  );
});
