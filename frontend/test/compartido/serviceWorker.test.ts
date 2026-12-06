// Pruebas del service worker (public/sw.js). Lo mas importante: NUNCA guarda
// nada de /api, donde viajan los datos de las clientas y la sesion de la duena.
//
// Dobles de prueba: `self`, `caches` y `fetch` son fakes con spies (vi.fn). El
// archivo se ejecuta tal cual, como lo haria el navegador.

import { describe, expect, it, vi } from 'vitest'
// ?raw: el texto del archivo, sin ejecutarlo (lo ejecuta cada prueba).
import CODIGO from '../../public/sw.js?raw'
const SITIO = 'https://salon.test'
// Como lo genera Vite: el JS y el CSS con huella en el nombre.
const INDEX_HTML = `<!doctype html><html><head>
  <script type="module" crossorigin src="/assets/index-AbC123.js"></script>
  <link rel="stylesheet" crossorigin href="/assets/index-XyZ789.css">
  <link rel="manifest" href="/manifest.webmanifest">
</head><body><div id="root"></div></body></html>`

type Oyente = (evento: unknown) => void

function cargarServiceWorker({ sinInternet = false, estadoDeLaRed = 200 } = {}) {
  const oyentes: Record<string, Oyente> = {}
  const cache = { addAll: vi.fn(async () => {}), put: vi.fn(async () => {}) }
  const paginaGuardada = new Response('pagina guardada')
  const caches = {
    open: vi.fn(async () => cache),
    match: vi.fn(async (pedido: unknown) => (pedido === '/' ? paginaGuardada : undefined)),
    keys: vi.fn(async () => ['salon-v0', 'salon-v1']),
    delete: vi.fn(async () => true),
  }
  const fetch = vi.fn(async (pedido: unknown) => {
    if (sinInternet) throw new TypeError('Failed to fetch')
    if (pedido === '/') return new Response(INDEX_HTML)
    return new Response('de la red', { status: estadoDeLaRed })
  })
  const self = {
    location: { origin: SITIO },
    addEventListener: (tipo: string, oyente: Oyente) => (oyentes[tipo] = oyente),
    skipWaiting: vi.fn(),
    clients: { claim: vi.fn(async () => {}) },
  }
  new Function('self', 'caches', 'fetch', CODIGO)(self, caches, fetch)

  // Simula un pedido de la pagina y devuelve lo que respondio el service worker.
  function pedir(ruta: string, { method = 'GET', mode = 'cors', origen = SITIO } = {}) {
    const respondWith = vi.fn()
    const request = { method, mode, url: `${origen}${ruta}` }
    oyentes.fetch({ request, respondWith })
    return { respondWith, request, respuesta: respondWith.mock.calls[0]?.[0] as Promise<Response> | undefined }
  }

  function esperarA(evento: string) {
    let promesa: Promise<unknown> = Promise.resolve()
    oyentes[evento]({ waitUntil: (p: Promise<unknown>) => (promesa = p) })
    return promesa
  }

  // Simula el mensaje que manda la pagina con lo que ya cargo.
  function recibirMensaje(data: unknown) {
    let promesa: Promise<unknown> = Promise.resolve()
    oyentes.message({ data, waitUntil: (p: Promise<unknown>) => (promesa = p) })
    return promesa
  }

  return { pedir, esperarA, recibirMensaje, cache, caches, fetch }
}

describe('Service worker: datos privados', () => {
  it.each(['/api/panel/clientas', '/api/panel/citas?desde=2026-12-01&hasta=2026-12-07', '/api/salon', '/api/salud'])(
    'GET %s va directo a la red y no se guarda',
    (ruta) => {
      const { pedir, cache } = cargarServiceWorker()

      const { respondWith } = pedir(ruta)

      expect(respondWith).not.toHaveBeenCalled()
      expect(cache.put).not.toHaveBeenCalled()
    },
  )

  it('ni navegando a /api pasa por el service worker', () => {
    const { pedir } = cargarServiceWorker()

    expect(pedir('/api/panel/sesion', { mode: 'navigate' }).respondWith).not.toHaveBeenCalled()
  })

  it('un POST (agendar, iniciar sesion) nunca pasa por el service worker', () => {
    const { pedir } = cargarServiceWorker()

    expect(pedir('/assets/index-AbC123.js', { method: 'POST' }).respondWith).not.toHaveBeenCalled()
  })

  it('lo de otros sitios tampoco', () => {
    const { pedir } = cargarServiceWorker()

    expect(pedir('/assets/x.js', { origen: 'https://otro.test' }).respondWith).not.toHaveBeenCalled()
  })
})

describe('Service worker: abrir sin internet', () => {
  it('al instalarse guarda la pagina y los archivos que nombra', async () => {
    // En la primera visita esos archivos se bajaron antes de que el service
    // worker existiera: sin guardarlos aqui, sin internet quedaria "Cargando...".
    const { esperarA, cache } = cargarServiceWorker()

    await esperarA('install')

    expect(cache.put).toHaveBeenCalledWith('/', expect.any(Response))
    expect(cache.addAll).toHaveBeenCalledWith(['/assets/index-AbC123.js', '/assets/index-XyZ789.css'])
  })

  it('con internet, navegar trae siempre la version nueva de la red', async () => {
    const { pedir } = cargarServiceWorker()

    const { respuesta } = pedir('/panel', { mode: 'navigate' })

    expect(await (await respuesta)!.text()).toBe('de la red')
  })

  it('sin internet, navegar abre la pagina guardada', async () => {
    const { pedir } = cargarServiceWorker({ sinInternet: true })

    const { respuesta } = pedir('/panel', { mode: 'navigate' })

    expect(await (await respuesta)!.text()).toBe('pagina guardada')
  })

  it('los archivos con huella se guardan la primera vez', async () => {
    const { pedir, cache } = cargarServiceWorker()

    const { respuesta, request } = pedir('/assets/index-AbC123.js')
    await respuesta
    await vi.waitFor(() => expect(cache.put).toHaveBeenCalledWith(request, expect.any(Response)))
  })

  it('una respuesta con error no se guarda: se volvera a pedir', async () => {
    const { pedir, cache } = cargarServiceWorker({ estadoDeLaRed: 404 })

    await pedir('/assets/no-existe.js').respuesta

    expect(cache.put).not.toHaveBeenCalled()
  })

  it('una version nueva borra lo guardado por las anteriores', async () => {
    const { esperarA, caches } = cargarServiceWorker()

    await esperarA('activate')

    expect(caches.delete).toHaveBeenCalledWith('salon-v0')
    expect(caches.delete).not.toHaveBeenCalledWith('salon-v1')
  })
})

describe('Service worker: lo que la pagina pide guardar', () => {
  it('guarda las vistas que se descargaron antes de que existiera', async () => {
    const { recibirMensaje, cache } = cargarServiceWorker()

    await recibirMensaje({ tipo: 'guardar-archivos', archivos: ['/assets/VistaClienta-AbC.js', '/assets/VistaClienta-XyZ.css'] })

    expect(cache.addAll).toHaveBeenCalledWith(['/assets/VistaClienta-AbC.js', '/assets/VistaClienta-XyZ.css'])
  })

  it('descarta todo lo que no sea /assets del propio sitio, aunque se lo pidan', async () => {
    const { recibirMensaje, cache } = cargarServiceWorker()

    await recibirMensaje({
      tipo: 'guardar-archivos',
      archivos: ['/api/panel/clientas', 'https://otro.test/assets/x.js', '/panel', 42, '/assets/ok.js'],
    })

    expect(cache.addAll).toHaveBeenCalledWith(['/assets/ok.js'])
  })

  it('ignora mensajes que no son para el', async () => {
    const { recibirMensaje, cache } = cargarServiceWorker()

    await recibirMensaje({ tipo: 'otra-cosa', archivos: ['/assets/x.js'] })
    await recibirMensaje(null)

    expect(cache.addAll).not.toHaveBeenCalled()
  })
})
