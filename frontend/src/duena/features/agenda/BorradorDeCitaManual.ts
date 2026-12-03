// Lo que la duena escribe al agendar a mano la cita de una clienta que llamo
// por telefono. Inmutable, como los otros borradores: cada cambio devuelve
// uno nuevo.
//
// Solo avisa antes de enviar. Lo que depende del salon (horario, horas
// ocupadas, el pasado) lo decide el backend.

import type { SolicitudDeCitaDTO } from '../../../compartido/tipos/api.ts'
import { esHoraValida } from '../../../compartido/utils/hora.ts'
import { TELEFONO_INVALIDO, esTelefonoValido } from '../../../compartido/utils/telefono.ts'

export interface CamposDeCitaManual {
  servicioId: number | null // null = todavia no lo eligio
  fecha: string // YYYY-MM-DD
  inicio: string // HH:MM, a cualquier minuto (no solo en los turnos)
  nombre: string
  telefono: string
}

export class BorradorDeCitaManual {
  readonly campos: CamposDeCitaManual

  constructor(campos: CamposDeCitaManual) {
    this.campos = campos
  }

  // Empieza en el dia que la duena esta mirando en la agenda.
  static vacio(fecha: string): BorradorDeCitaManual {
    return new BorradorDeCitaManual({ servicioId: null, fecha, inicio: '', nombre: '', telefono: '' })
  }

  con(cambios: Partial<CamposDeCitaManual>): BorradorDeCitaManual {
    return new BorradorDeCitaManual({ ...this.campos, ...cambios })
  }

  // Un mensaje por campo, en el orden del formulario.
  errores(): string[] {
    const { servicioId, fecha, inicio, nombre, telefono } = this.campos
    const errores: string[] = []
    if (servicioId === null) {
      errores.push('Elegi el servicio.')
    }
    if (!fecha) {
      errores.push('Elegi la fecha.')
    }
    if (!esHoraValida(inicio)) {
      errores.push('Escribi la hora.')
    }
    if (!nombre.trim()) {
      errores.push('Escribi el nombre de la clienta.')
    }
    if (!esTelefonoValido(telefono)) {
      errores.push(TELEFONO_INVALIDO)
    }
    return errores
  }

  estaCompleto(): boolean {
    return this.errores().length === 0
  }

  // Solo se llama con el borrador completo (lo revisa AgendarCitaManual).
  aDTO(): SolicitudDeCitaDTO {
    const { servicioId, fecha, inicio, nombre, telefono } = this.campos
    return {
      servicioId: servicioId ?? 0,
      fecha,
      inicio,
      contacto: { nombre: nombre.trim(), telefono: telefono.trim(), correo: null },
    }
  }
}
