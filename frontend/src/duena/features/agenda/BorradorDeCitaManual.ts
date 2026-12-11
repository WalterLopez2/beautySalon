// Lo que la duena escribe al agendar a mano la cita de una clienta que llamo
// por telefono. Inmutable, como los otros borradores: cada cambio devuelve
// uno nuevo.
//
// Solo avisa antes de enviar. Lo que depende del salon (horario, horas
// ocupadas, el pasado) lo decide el backend.

import type { Servicio } from '../../../compartido/dominio/Servicio.ts'
import type { SolicitudDeCitaDTO } from '../../../compartido/tipos/api.ts'
import { esHoraValida } from '../../../compartido/utils/hora.ts'
import { TELEFONO_INVALIDO, esTelefonoValido } from '../../../compartido/utils/telefono.ts'

export interface CamposDeCitaManual {
  servicioIds: number[] // en el orden en que se hacen; vacio = todavia no eligio
  fecha: string // YYYY-MM-DD
  inicio: string // HH:MM, a cualquier minuto (no solo en los turnos)
  nombre: string
  telefono: string
}

// Lo que dura y cuesta todo lo elegido, para mostrarlo antes de guardar.
export interface TotalDeLaCita {
  nombres: string // "Manicure + Corte"
  duracionMin: number
  precio: number
}

export class BorradorDeCitaManual {
  readonly campos: CamposDeCitaManual

  constructor(campos: CamposDeCitaManual) {
    this.campos = campos
  }

  // Empieza en el dia que la duena esta mirando en la agenda.
  static vacio(fecha: string): BorradorDeCitaManual {
    return new BorradorDeCitaManual({ servicioIds: [], fecha, inicio: '', nombre: '', telefono: '' })
  }

  con(cambios: Partial<CamposDeCitaManual>): BorradorDeCitaManual {
    return new BorradorDeCitaManual({ ...this.campos, ...cambios })
  }

  // Marcar un servicio lo agrega al final (se hace despues de los otros);
  // volver a marcarlo lo quita.
  alternarServicio(id: number): BorradorDeCitaManual {
    const { servicioIds } = this.campos
    return this.con({
      servicioIds: this.estaElegido(id) ? servicioIds.filter((elegido) => elegido !== id) : [...servicioIds, id],
    })
  }

  estaElegido(id: number): boolean {
    return this.campos.servicioIds.includes(id)
  }

  // null si todavia no eligio ninguno. Los que ya no estan en el catalogo no cuentan.
  totalCon(catalogo: readonly Servicio[]): TotalDeLaCita | null {
    const elegidos = this.campos.servicioIds
      .map((id) => catalogo.find((servicio) => servicio.id === id))
      .filter((servicio): servicio is Servicio => servicio !== undefined)
    if (elegidos.length === 0) return null
    return {
      nombres: elegidos.map((servicio) => servicio.nombre).join(' + '),
      duracionMin: elegidos.reduce((total, servicio) => total + servicio.duracionMin, 0),
      precio: Math.round(elegidos.reduce((total, servicio) => total + servicio.precio * 100, 0)) / 100,
    }
  }

  // Un mensaje por campo, en el orden del formulario.
  errores(): string[] {
    const { servicioIds, fecha, inicio, nombre, telefono } = this.campos
    const errores: string[] = []
    if (servicioIds.length === 0) {
      errores.push('Elegi al menos un servicio.')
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
    const { servicioIds, fecha, inicio, nombre, telefono } = this.campos
    return {
      servicioIds,
      fecha,
      inicio,
      contacto: { nombre: nombre.trim(), telefono: telefono.trim(), correo: null },
    }
  }
}
