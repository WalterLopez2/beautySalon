// Cuantos milisegundos pasaron desde que se mostro el componente. Se pone al
// dia cada cierto tiempo y tambien al volver a la pestana, porque el navegador
// frena los temporizadores de una pestana escondida.
//
// Usa performance.now y no la hora del equipo: no salta si alguien cambia el
// reloj del celular.

import { useEffect, useState } from 'react'

const CADA_MEDIO_MINUTO = 30_000

export function useTiempoTranscurrido(cadaMs: number = CADA_MEDIO_MINUTO): number {
  const [desde] = useState(() => performance.now())
  return useInstanteActual(cadaMs) - desde
}

// El instante actual (performance.now), puesto al dia de la misma forma.
export function useInstanteActual(cadaMs: number = CADA_MEDIO_MINUTO): number {
  const [instante, setInstante] = useState(() => performance.now())

  useEffect(() => {
    const ponerAlDia = () => setInstante(performance.now())
    const reloj = setInterval(ponerAlDia, cadaMs)
    document.addEventListener('visibilitychange', ponerAlDia)
    return () => {
      clearInterval(reloj)
      document.removeEventListener('visibilitychange', ponerAlDia)
    }
  }, [cadaMs])

  return instante
}
