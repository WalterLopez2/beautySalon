// El paso de la reserva que se ve. Guarda el que eligio la clienta; las
// reglas (a cual se puede ir, cual se muestra) son de AvanceDeLaReserva.

import { useState } from 'react'
import { AvanceDeLaReserva, type PasoDeLaReserva } from '../features/agendamiento/AvanceDeLaReserva.ts'

interface PasoEnPantalla {
  paso: PasoDeLaReserva
  ir: (paso: PasoDeLaReserva) => void
  continuar: () => void
  reiniciar: () => void
}

const PRIMER_PASO: PasoDeLaReserva = 'servicio'

export function usePasoDeLaReserva(avance: AvanceDeLaReserva): PasoEnPantalla {
  const [elegido, setElegido] = useState<PasoDeLaReserva>(PRIMER_PASO)
  const paso = avance.pasoEnPantalla(elegido)

  return {
    paso,
    ir: (destino) => {
      if (avance.puedeIrA(destino)) setElegido(destino)
    },
    continuar: () => {
      const siguiente = AvanceDeLaReserva.siguiente(paso)
      if (siguiente && avance.estaCompleto(paso)) setElegido(siguiente)
    },
    reiniciar: () => setElegido(PRIMER_PASO),
  }
}
