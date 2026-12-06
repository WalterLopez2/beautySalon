// Registra el service worker (public/sw.js) solo en la pagina compilada: en
// desarrollo guardaria archivos viejos y confundiria al editar.

export function registrarServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  window.addEventListener('load', () => {
    // Si falla (navegador en modo privado, por ejemplo), la pagina funciona igual.
    navigator.serviceWorker
      .register('/sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then(({ active }) => active?.postMessage({ tipo: 'guardar-archivos', archivos: archivosYaCargados() }))
      .catch(() => {})
  })
}

// Lo que la pagina ya descargo de /assets (la vista, sus estilos, las
// fuentes): en la primera visita llego antes que el service worker. El
// service worker vuelve a filtrar la lista por su cuenta.
function archivosYaCargados(): string[] {
  return performance
    .getEntriesByType('resource')
    .map(({ name }) => new URL(name))
    .filter((url) => url.origin === window.location.origin && url.pathname.startsWith('/assets/'))
    .map((url) => url.pathname)
}
