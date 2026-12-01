// La cita de la clienta como evento de calendario: un enlace que abre Google
// Calendar con todo llenado y un archivo .ics para cualquier otro calendario
// (iPhone, Outlook). No necesita cuenta del salon ni claves de Google: la
// clienta usa la suya y la app nunca la ve.
//
// A proposito NO lleva el codigo de consulta: un calendario se comparte o se
// sincroniza con otros equipos, y ese codigo es la llave para ver la cita.

import type { Cita } from '../../../compartido/dominio/Cita.ts'
import { instanteEnZona } from '../../../compartido/utils/zonaHoraria.ts'
import type { Salon } from '../salon/Salon.ts'

const MINUTO_MS = 60_000
const GOOGLE_CALENDAR = 'https://calendar.google.com/calendar/render'
// Un recordatorio dos horas antes, en el calendario que la reciba.
const AVISO_ANTES = '-PT2H'
const SALTO = '\r\n' // los .ics separan las lineas con CRLF
const OCTETOS_POR_LINEA = 75 // las lineas mas largas se doblan (RFC 5545)

export class CitaEnElCalendario {
  private readonly id: number
  private readonly titulo: string
  private readonly lugar: string
  private readonly detalle: string
  private readonly inicio: Date
  private readonly fin: Date

  private constructor(cita: Cita, salon: Salon, zonaHoraria: string) {
    this.id = cita.id
    this.titulo = salon.nombre ? `${cita.servicioNombre} en ${salon.nombre}` : cita.servicioNombre
    this.lugar = salon.direccion || salon.nombre
    this.detalle = cita.estaPendiente()
      ? 'Pendiente: el salon todavia debe confirmarla. Revisa su estado en Mis citas.'
      : 'Cita confirmada. Puedes ver su estado en Mis citas.'
    this.inicio = instanteEnZona(cita.fecha, cita.franja.inicio, zonaHoraria)
    this.fin = new Date(this.inicio.getTime() + cita.franja.duracionMin * MINUTO_MS)
  }

  // Solo una cita que todavia va a pasar (pendiente o confirmada), y solo si
  // se sabe la zona del salon. null = no se ofrece agregarla.
  static para(cita: Cita, salon: Salon | null): CitaEnElCalendario | null {
    const vaAPasar = cita.estaPendiente() || cita.estaConfirmada()
    if (!vaAPasar || !salon?.zonaHoraria) return null
    return new CitaEnElCalendario(cita, salon, salon.zonaHoraria)
  }

  enlaceDeGoogle(): string {
    const parametros = new URLSearchParams({
      action: 'TEMPLATE',
      text: this.titulo,
      dates: `${enFormatoDeCalendario(this.inicio)}/${enFormatoDeCalendario(this.fin)}`,
      details: this.detalle,
      location: this.lugar,
    })
    return `${GOOGLE_CALENDAR}?${parametros}`
  }

  // `ahora` es la fecha de creacion del archivo (DTSTAMP); se recibe para
  // poder probarlo con un reloj fijo.
  contenidoIcs(ahora: Date): string {
    const lineas = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//beautySalon//Citas//ES',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:cita-${this.id}@beautysalon`,
      `DTSTAMP:${enFormatoDeCalendario(ahora)}`,
      `DTSTART:${enFormatoDeCalendario(this.inicio)}`,
      `DTEND:${enFormatoDeCalendario(this.fin)}`,
      `SUMMARY:${escapar(this.titulo)}`,
      `DESCRIPTION:${escapar(this.detalle)}`,
      ...(this.lugar ? [`LOCATION:${escapar(this.lugar)}`] : []),
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapar(this.titulo)}`,
      `TRIGGER:${AVISO_ANTES}`,
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
    ]
    return lineas.map(doblar).join(SALTO) + SALTO
  }

  nombreDelArchivo(): string {
    return `cita-${this.id}.ics`
  }
}

// "20261210T160000Z": el instante en UTC, sin ambiguedad de zona.
function enFormatoDeCalendario(instante: Date): string {
  return instante.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
}

// Lo que escribe la duena (nombre, direccion) no puede romper el archivo ni
// agregar campos propios: se escapan la barra, el punto y coma, la coma y los
// saltos de linea, como pide el formato.
function escapar(texto: string): string {
  return texto
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n')
}

// Una linea de mas de 75 bytes sigue en la siguiente, que empieza con un espacio.
function doblar(linea: string): string {
  const codificador = new TextEncoder()
  const partes: string[] = []
  let actual = ''
  let octetos = 0
  for (const caracter of linea) {
    const largo = codificador.encode(caracter).length
    const limite = partes.length === 0 ? OCTETOS_POR_LINEA : OCTETOS_POR_LINEA - 1 // el espacio cuenta
    if (octetos + largo > limite) {
      partes.push(actual)
      actual = ''
      octetos = 0
    }
    actual += caracter
    octetos += largo
  }
  partes.push(actual)
  return partes.join(`${SALTO} `)
}
