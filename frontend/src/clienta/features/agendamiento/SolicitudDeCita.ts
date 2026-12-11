// Lo que la clienta va armando paso a paso: servicios, fecha, hora y contacto.
// Los servicios se hacen seguidos, en el orden en que los marco: la cita dura
// y cuesta lo que suman. Cada `con...` devuelve una solicitud nueva, asi que
// el estado de React solo reemplaza el objeto y la vista se redibuja sin
// efectos escondidos.

import type { SolicitudDeCitaDTO } from '../../../compartido/tipos/api.ts'
import type { Servicio } from '../../../compartido/dominio/Servicio.ts'
import { esFechaValida } from '../../../compartido/utils/fecha.ts'
import { esHoraValida } from '../../../compartido/utils/hora.ts'
import { DatosDeContacto } from './DatosDeContacto.ts'
import { Franja } from '../../../compartido/dominio/Franja.ts'

export class SolicitudDeCita {
  readonly servicios: readonly Servicio[]
  readonly fecha: string
  readonly hora: string
  readonly contacto: DatosDeContacto

  constructor(servicios: readonly Servicio[], fecha: string, hora: string, contacto: DatosDeContacto) {
    this.servicios = servicios
    this.fecha = fecha
    this.hora = hora
    this.contacto = contacto
  }

  static vacia(): SolicitudDeCita {
    return new SolicitudDeCita([], '', '', DatosDeContacto.vacios())
  }

  estaElegido(servicio: Servicio): boolean {
    return this.servicios.some((elegido) => elegido.id === servicio.id)
  }

  // `maximo` lo pone la duena (PlazoDeReserva).
  puedeAgregarMas(maximo: number): boolean {
    return this.servicios.length < maximo
  }

  // Marcar agrega al final; volver a marcar quita. Sin lugar no cambia nada.
  alternarServicio(servicio: Servicio, maximo: number): SolicitudDeCita {
    if (this.estaElegido(servicio)) {
      return this.conServicios(this.servicios.filter((elegido) => elegido.id !== servicio.id))
    }
    return this.conServicioPedido(servicio, maximo)
  }

  // El que pide desde una tarjeta de "Servicios": se suma si no estaba y hay lugar.
  conServicioPedido(servicio: Servicio, maximo: number): SolicitudDeCita {
    if (this.estaElegido(servicio) || !this.puedeAgregarMas(maximo)) return this
    return this.conServicios([...this.servicios, servicio])
  }

  // Otra fecha tiene otra disponibilidad: tambien limpia la hora.
  conFecha(fecha: string): SolicitudDeCita {
    return new SolicitudDeCita(this.servicios, fecha, '', this.contacto)
  }

  conHora(hora: string): SolicitudDeCita {
    return new SolicitudDeCita(this.servicios, this.fecha, hora, this.contacto)
  }

  conContacto(contacto: DatosDeContacto): SolicitudDeCita {
    return new SolicitudDeCita(this.servicios, this.fecha, this.hora, contacto)
  }

  duracionMin(): number {
    return this.servicios.reduce((total, servicio) => total + servicio.duracionMin, 0)
  }

  // En centavos para no arrastrar errores de decimales (250.1 + 200.2).
  precio(): number {
    return this.servicios.reduce((total, servicio) => total + Math.round(servicio.precio * 100), 0) / 100
  }

  nombres(): string {
    return this.servicios.map((servicio) => servicio.nombre).join(' + ')
  }

  franja(): Franja | null {
    if (this.servicios.length === 0 || !esHoraValida(this.hora)) return null
    return new Franja(this.hora, this.duracionMin())
  }

  // Un solo lugar con las reglas de "esta lista para enviar". Que el dia este
  // en plazo lo dice `PlazoDeReserva`, porque depende de lo que puso la duena.
  errores(): string[] {
    const errores: string[] = []

    if (this.servicios.length === 0) {
      errores.push('Elige al menos un servicio.')
    }
    if (!esFechaValida(this.fecha)) {
      errores.push('Elegi la fecha de tu cita.')
    }
    if (!esHoraValida(this.hora)) {
      errores.push('Elegi la hora de tu cita.')
    }
    return [...errores, ...this.contacto.errores()]
  }

  estaCompleta(): boolean {
    return this.errores().length === 0
  }

  aDTO(): SolicitudDeCitaDTO {
    if (!this.estaCompleta()) {
      throw new Error('La solicitud de cita todavia tiene datos pendientes.')
    }

    return {
      servicioIds: this.servicios.map((servicio) => servicio.id),
      fecha: this.fecha,
      inicio: this.hora,
      contacto: this.contacto.aDTO(),
    }
  }

  // Cambiar los servicios cambia la duracion: la hora elegida puede no caber.
  private conServicios(servicios: readonly Servicio[]): SolicitudDeCita {
    return new SolicitudDeCita(servicios, this.fecha, '', this.contacto)
  }
}
