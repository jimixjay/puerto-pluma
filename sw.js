// Service worker: guarda el juego en la tablet para poder jugar sin internet.
// Primero intenta la red (así se ven los cambios nuevos) y, si no hay, usa lo guardado.
// Al instalarse guarda además todas las voces y la música: si no, sin wifi solo sonarían las ya
// oídas (y la música nunca: el navegador la pide a trozos, y los trozos no se guardan).

const CACHE = 'puerto-pluma-v5';
const MUSICA = ['theme_lost_village', 'theme_plain', 'theme_swamp', 'theme_dream'].map((tema) => `./musica/${tema}.ogg`);

self.addEventListener('install', (evento) => {
  self.skipWaiting();
  evento.waitUntil(Promise.all([
    guardarVoces().catch(() => undefined),
    caches.open(CACHE).then((cache) => cache.addAll(MUSICA)).catch(() => undefined),
  ]));
});

async function guardarVoces() {
  const cache = await caches.open(CACHE);
  const respuesta = await fetch('./voces/indice.json');
  const claves = await respuesta.json();
  await cache.addAll(['./voces/indice.json', ...claves.map((clave) => `./voces/${clave}.mp3`)]);
}

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((claves) => Promise.all(claves.filter((clave) => clave !== CACHE).map((clave) => caches.delete(clave))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (evento) => {
  if (evento.request.method !== 'GET') {
    return;
  }
  evento.respondWith(
    fetch(evento.request)
      .then((respuesta) => {
        // Solo las respuestas enteras (200): las de un trozo (206) no se pueden guardar.
        if (respuesta.status === 200) {
          const copia = respuesta.clone();
          caches.open(CACHE).then((cache) => cache.put(evento.request, copia));
        }
        return respuesta;
      })
      .catch(() => caches.match(evento.request).then((guardada) => guardada ?? Response.error())),
  );
});
