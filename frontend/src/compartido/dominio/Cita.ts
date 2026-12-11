// Cita ya guardada, tal como la ve la clienta en su comprobante o historial.

import type { CitaDTO, EstadoCita, ServicioDeLaCitaDTO } from '../tipos/api.ts'
import { formatearFecha, formatearLempiras } from '../utils/formato.ts'
import { Franja } from './Franja.ts'

const ETIQUETAS_DE_ESTADO: Record<EstadoCita, string> = {
  pendiente: 'Pendiente de confirmacion',
  confirmada: 'Confirmada',
  atendida: 'Atendida',
  cancelada: 'Cancelada',
  vencida: 'Vencida: no se confirmo a tiempo',
}

// Ciclo de vida de una cita. Es la unica fuente de verdad sobre que cambios de
// estado se permiten; "atendida", "cancelada" y "vencida" son finales.
const TRANSICIONES_PERMITIDAS: Record<EstadoCita, readonly EstadoCita[]> = {
  pendiente: ['confirmada', 'cancelada'],
  confirmada: ['atendida', 'cancelada'],
  atendida: [],
  cancelada: [],
  vencida: [],
}

export class Cita {
  readonly id: number
  readonly servicioNombre: string
  readonly fecha: string
  readonly franja: Franja
  readonly estado: EstadoCita
  readonly precio: number
  // Varios servicios seguidos; el precio y la duracion de la cita son la suma.
  readonly servicios: readonly ServicioDeLaCitaDTO[]

  constructor(
    id: number,
    servicioNombre: string,
    fecha: string,
    franja: Franja,
    estado: EstadoCita,
    precio: number,
    servicios: readonly ServicioDeLaCitaDTO[],
  ) {
    this.id = id
    this.servicioNombre = servicioNombre
    this.fecha = fecha
    this.franja = franja
    this.estado = estado
    this.precio = precio
    this.servicios = servicios
  }

  static desdeDTO(dto: CitaDTO): Cita {
    return new Cita(
      dto.id,
      dto.servicioNombre,
      dto.fecha,
      new Franja(dto.inicio, dto.duracionMin),
      dto.estado,
      dto.precio,
      dto.servicios,
    )
  }

  estaPendiente(): boolean {
    return this.estado === 'pendiente'
  }

  estaConfirmada(): boolean {
    return this.estado === 'confirmada'
  }

  estaCancelada(): boolean {
    return this.estado === 'cancelada'
  }

  fueAtendida(): boolean {
    return this.estado === 'atendida'
  }

  // Si todavia cuenta en el dia: las canceladas y vencidas ya liberaron su hora.
  ocupaLugar(): boolean {
    return !this.estaCancelada() && this.estado !== 'vencida'
  }

  puedePasarA(estado: EstadoCita): boolean {
    return TRANSICIONES_PERMITIDAS[this.estado].includes(estado)
  }

  // Misma regla que `totalIngresos` del backend: solo lo atendido es ingreso.
  generaIngreso(): boolean {
    return this.fueAtendida()
  }

  // Lo que se espera cobrar si todo sale como esta agendado.
  esIngresoEsperado(): boolean {
    return this.estaConfirmada() || this.fueAtendida()
  }

  etiquetaDeEstado(): string {
    return ETIQUETAS_DE_ESTADO[this.estado]
  }

  precioFormateado(): string {
    return formatearLempiras(this.precio)
  }

  resumen(): string {
    return `${this.servicioNombre} - ${formatearFecha(this.fecha)}, ${this.franja.etiqueta()}`
  }
}
