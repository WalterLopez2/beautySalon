// Que seccion de la pagina esta mirando la clienta, para marcarla en el menu.
// El navegador avisa (IntersectionObserver) cuando una seccion entra o sale
// de una franja angosta en el medio de la pantalla: asi se marca una sola a
// la vez y cambia justo cuando la clienta llega a la siguiente.
//
// En la portada no hay ninguna. Un navegador sin IntersectionObserver
// simplemente no marca nada.

import { useEffect, useState } from 'react'

// Recorta la pantalla a una franja del 5 % de alto, un poco arriba del medio.
const FRANJA_DEL_MEDIO = '-45% 0px -50% 0px'

export function useSeccionActual(ids: readonly string[]): string | null {
  const [enPantalla, setEnPantalla] = useState<ReadonlySet<string>>(() => new Set())

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return

    const observador = new IntersectionObserver(
      (entradas) => {
        setEnPantalla((antes) => {
          const ahora = new Set(antes)
          for (const entrada of entradas) {
            if (entrada.isIntersecting) {
              ahora.add(entrada.target.id)
            } else {
              ahora.delete(entrada.target.id)
            }
          }
          return ahora
        })
      },
      { rootMargin: FRANJA_DEL_MEDIO },
    )
    for (const id of ids) {
      const seccion = document.getElementById(id)
      if (seccion) observador.observe(seccion)
    }
    return () => observador.disconnect()
  }, [ids])

  // Si se ven dos (una termina y la otra empieza), gana la que va primero.
  return ids.find((id) => enPantalla.has(id)) ?? null
}
