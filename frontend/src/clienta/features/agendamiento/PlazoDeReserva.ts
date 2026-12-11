// Entre que dias se puede agendar, cuanto tarda en vencer una solicitud y
// cuantos servicios se pueden juntar en una cita. Lo decide la duena en el panel y llega del servidor, con la fecha del salon y
// los dias libres que ella cerro completos.

import type { PlazoDeReservaDTO } from '../../../compartido/tipos/api.ts'
import { esFechaValida } from '../../../compartido/utils/fecha.ts'
import { formatearFecha } from '../../../compartido/utils/formato.ts'

// Por que el plazo no permite una fecha. El calendario usa el motivo para
// apagar el dia y el formulario lo convierte en un mensaje.
export type MotivoFueraDelPlazo = 'pasado' | 'fuera-de-plazo' | 'dia-libre'

export class PlazoDeReserva {
  readonly primeraFecha: string
  readonly ultimaFecha: string
  readonly horasParaConfirmar: number
  readonly maxServiciosPorCita: number
  private readonly diasLibres: ReadonlySet<string>

  constructor(
    primeraFecha: string,
    ultimaFecha: string,
    horasParaConfirmar: number,
    diasLibres: readonly string[],
    maxServiciosPorCita: number,
  ) {
    this.primeraFecha = primeraFecha
    this.ultimaFecha = ultimaFecha
    this.horasParaConfirmar = horasParaConfirmar
    this.diasLibres = new Set(diasLibres)
    this.maxServiciosPorCita = maxServiciosPorCita
  }

  static desdeDTO(dto: PlazoDeReservaDTO): PlazoDeReserva {
    return new PlazoDeReserva(dto.hoy, dto.ultimaFecha, dto.horasParaConfirmar, dto.diasLibres, dto.maxServiciosPorCita)
  }

  esDiaLibre(fecha: string): boolean {
    return this.diasLibres.has(fecha)
  }

  permite(fecha: string): boolean {
    return this.errorDe(fecha) === null
  }

  // La unica fuente de las reglas del plazo; null = la fecha esta dentro.
  motivoNoPermitido(fecha: string): MotivoFueraDelPlazo | null {
    if (fecha < this.primeraFecha) return 'pasado'
    if (fecha > this.ultimaFecha) return 'fuera-de-plazo'
    if (this.esDiaLibre(fecha)) return 'dia-libre'
    return null
  }

  // Una fecha vacia no es un error de plazo: todavia no la eligio.
  errorDe(fecha: string): string | null {
    if (!esFechaValida(fecha)) return null
    switch (this.motivoNoPermitido(fecha)) {
      case 'pasado':
        return 'La fecha de la cita no puede ser anterior a hoy.'
      case 'fuera-de-plazo':
        return `Se puede agendar hasta el ${formatearFecha(this.ultimaFecha)}.`
      case 'dia-libre':
        return 'El salon no atiende ese dia. Elige otra fecha.'
      case null:
        return null
    }
  }
}
