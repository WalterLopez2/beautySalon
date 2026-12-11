// La reserva va un paso a la vez: servicio, dia, hora y datos. Aqui viven las
// reglas de cuando un paso esta completo, a cual se puede ir y cual se
// muestra; la vista solo dibuja el que toca.

import { esFechaValida } from '../../../compartido/utils/fecha.ts'
import { esHoraValida } from '../../../compartido/utils/hora.ts'
import type { PlazoDeReserva } from './PlazoDeReserva.ts'
import type { SolicitudDeCita } from './SolicitudDeCita.ts'

export type PasoDeLaReserva = 'servicio' | 'dia' | 'hora' | 'datos'

export interface DatosDelPaso {
  id: PasoDeLaReserva
  titulo: string // en la barra de pasos
  encabezado: string // arriba del contenido del paso
  continuar: string | null // el boton para seguir; null en el ultimo paso
}

export const PASOS_DE_LA_RESERVA: readonly DatosDelPaso[] = [
  { id: 'servicio', titulo: 'Servicio', encabezado: 'Elige tu servicio', continuar: 'Continuar: elige el dia' },
  { id: 'dia', titulo: 'Dia', encabezado: 'Elige el dia', continuar: 'Continuar: elige la hora' },
  { id: 'hora', titulo: 'Hora', encabezado: 'Elige la hora', continuar: 'Continuar: tus datos' },
  { id: 'datos', titulo: 'Tus datos', encabezado: 'Tus datos', continuar: null },
]

const ORDEN: readonly PasoDeLaReserva[] = PASOS_DE_LA_RESERVA.map((paso) => paso.id)

export class AvanceDeLaReserva {
  private readonly solicitud: SolicitudDeCita
  private readonly plazo: PlazoDeReserva

  constructor(solicitud: SolicitudDeCita, plazo: PlazoDeReserva) {
    this.solicitud = solicitud
    this.plazo = plazo
  }

  static siguiente(paso: PasoDeLaReserva): PasoDeLaReserva | null {
    return ORDEN[ORDEN.indexOf(paso) + 1] ?? null
  }

  estaCompleto(paso: PasoDeLaReserva): boolean {
    const { servicios, fecha, hora, contacto } = this.solicitud
    switch (paso) {
      case 'servicio':
        return servicios.length > 0
      case 'dia':
        return esFechaValida(fecha) && this.plazo.permite(fecha)
      case 'hora':
        return esHoraValida(hora)
      case 'datos':
        return contacto.errores().length === 0
    }
  }

  // Solo con todos los anteriores completos: no se salta un paso.
  puedeIrA(paso: PasoDeLaReserva): boolean {
    return ORDEN.slice(0, ORDEN.indexOf(paso)).every((anterior) => this.estaCompleto(anterior))
  }

  // El elegido, o el primero que falta si ya no se puede (la hora se perdio,
  // cambio el dia...).
  pasoEnPantalla(elegido: PasoDeLaReserva): PasoDeLaReserva {
    if (this.puedeIrA(elegido)) return elegido
    return ORDEN.find((paso) => !this.estaCompleto(paso)) ?? elegido
  }
}
