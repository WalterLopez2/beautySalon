// Service worker del salon: la pagina abre aunque se corte el internet y los
// archivos de la pagina se sirven al instante desde el telefono.
//
// Regla de seguridad: NUNCA guarda nada de /api. Ahi viajan los datos de las
// clientas, las citas y la sesion de la duena; en un telefono compartido no
// deben quedar copias. Sin internet, la pagina abre y avisa que no puede
// cargar los datos.

const VERSION = 'salon-v1'
const PAGINA = '/'

// Los archivos que nombra index.html (/assets/index-AbC123.js, el CSS...). En
// la primera visita se descargan ANTES de que este service worker este activo,
// asi que hay que guardarlos aparte o la pagina no abriria sin internet.
const ARCHIVOS_DE_LA_PAGINA = /(?:src|href)="(\/assets\/[^"]+)"/g

async function guardarLaPagina() {
  const cache = await caches.open(VERSION)
  const respuesta = await fetch(PAGINA)
  const archivos = [...(await respuesta.clone().text()).matchAll(ARCHIVOS_DE_LA_PAGINA)].map(([, ruta]) => ruta)
  await cache.put(PAGINA, respuesta)
  await cache.addAll(archivos)
}

// Al instalar: guarda la pagina y sus archivos para poder abrirla sin internet.
self.addEventListener('install', (evento) => {
  evento.waitUntil(guardarLaPagina())
  self.skipWaiting()
})

// Al activar una version nueva: borra lo guardado por las anteriores.
self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((nombres) => Promise.all(nombres.filter((nombre) => nombre !== VERSION).map((nombre) => caches.delete(nombre))))
      .then(() => self.clients.claim()),
  )
})

// Las vistas se descargan aparte (lazy) y en la primera visita llegan antes
// que este service worker. La pagina, cuando el esta listo, le pasa la lista
// de lo que ya cargo. Solo se aceptan rutas /assets/ del propio sitio: nunca
// /api ni otro dominio, aunque alguien mande otra cosa.
function esArchivoDeLaPagina(direccion) {
  try {
    const url = new URL(direccion, self.location.origin)
    return url.origin === self.location.origin && url.pathname.startsWith('/assets/')
  } catch {
    return false
  }
}

self.addEventListener('message', (evento) => {
  const { tipo, archivos } = evento.data ?? {}
  if (tipo !== 'guardar-archivos' || !Array.isArray(archivos)) return
  const validos = archivos.filter((archivo) => typeof archivo === 'string' && esArchivoDeLaPagina(archivo))
  evento.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(validos)))
})

self.addEventListener('fetch', (evento) => {
  const { request } = evento
  const url = new URL(request.url)

  // Solo lo del propio sitio y solo GET. /api va directo a la red, siempre.
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return

  // Navegar (/, /panel): primero la red, para tener siempre la ultima version;
  // sin internet, la pagina guardada.
  if (request.mode === 'navigate') {
    evento.respondWith(fetch(request).catch(() => caches.match(PAGINA)))
    return
  }

  // Archivos con huella en el nombre (/assets/index-AbC123.js): no cambian
  // nunca, asi que se guardan la primera vez y despues salen del telefono.
  if (url.pathname.startsWith('/assets/')) {
    evento.respondWith(
      // ignoreVary: el navegador pide los scripts con Origin y la copia se
      // guardo sin el; con "Vary: Origin" no coincidirian. El contenido de un
      // archivo con huella es siempre el mismo, venga de donde venga el pedido.
      caches.match(request, { ignoreVary: true }).then(
        (guardada) =>
          guardada ??
          fetch(request).then((respuesta) => {
            if (respuesta.ok) {
              const copia = respuesta.clone()
              caches.open(VERSION).then((cache) => cache.put(request, copia))
            }
            return respuesta
          }),
      ),
    )
  }
})
