// Agenda de un dia: sabe que franjas estan ocupadas y calcula en que horas
// cabe un servicio. El horario NO esta en el codigo: llega del servidor, tal
// como lo configuro la duena en el panel. El backend valida de nuevo al
// guardar; esto es para que la clienta solo vea horas posibles.
//
// Que horas de hoy ya pasaron lo dice el servidor (`noAntesDe`), con el reloj
// del salon, una sola vez: al cargar el dia. Si la pagina queda abierta, esa
// marca avanza con el tiempo transcurrido desde que llego la agenda. Los
// instantes son de performance.now: no saltan si cambian la hora del celular.

import { Franja } from '../../../compartido/dominio/Franja.ts'
import type { AgendaDelDiaDTO } from '../../../compartido/tipos/api.ts'
import { esFechaValida } from '../../../compartido/utils/fecha.ts'
import { horaAMinutos, minutosAHora } from '../../../compartido/utils/hora.ts'

const MS_POR_MINUTO = 60_000

export interface HorarioDeAtencion {
  apertura: string // HH:MM
  cierre: string // HH:MM
  intervaloMin: number // cada cuanto se ofrece una hora de inicio
}

export class AgendaDelDia {
  readonly fecha: string
  private readonly ocupadas: readonly Franja[]
  // null = ese dia el salon no atiende (o aun no configuro su horario).
  private readonly horario: HorarioDeAtencion | null
  // Solo hoy: antes de esta hora ya paso, segun el reloj del salon.
  private readonly noAntesDe: string | null
  // Instante en que llego la agenda: desde ahi avanza `noAntesDe`.
  private readonly recibidaEnMs: number

  constructor(
    fecha: string,
    ocupadas: readonly Franja[],
    horario: HorarioDeAtencion | null,
    noAntesDe: string | null,
    recibidaEnMs = 0,
  ) {
    if (!esFechaValida(fecha)) {
      throw new Error(`La fecha "${fecha}" debe tener el formato YYYY-MM-DD.`)
    }
    if (horario && horaAMinutos(horario.apertura) >= horaAMinutos(horario.cierre)) {
      throw new Error('La hora de apertura debe ser anterior a la de cierre.')
    }

    this.fecha = fecha
    this.ocupadas = ocupadas
    this.horario = horario
    this.noAntesDe = noAntesDe
    this.recibidaEnMs = recibidaEnMs
  }

  static desdeDTO(dto: AgendaDelDiaDTO, recibidaEnMs = 0): AgendaDelDia {
    const ocupadas = dto.ocupadas.map((franja) => new Franja(franja.inicio, franja.duracionMin))
    return new AgendaDelDia(dto.fecha, ocupadas, horarioDelDTO(dto), dto.noAntesDe, recibidaEnMs)
  }

  estaAbierto(): boolean {
    return this.horario !== null
  }

  estaDisponible(franja: Franja): boolean {
    if (!this.horario) return false
    return (
      this.cabeEnElHorario(franja, this.horario) &&
      this.coincideConUnTurno(franja, this.horario) &&
      !this.ocupadas.some((ocupada) => ocupada.seCruzaCon(franja))
    )
  }

  // Todas las franjas donde cabe un servicio de esa duracion.
  // Si la fecha es hoy, no ofrece horas que ya pasaron a las `ahoraMs`.
  franjasDisponiblesPara(duracionMin: number, ahoraMs = this.recibidaEnMs): Franja[] {
    if (!this.horario) return []

    const desdeMin = this.primerMinutoLibre(ahoraMs)
    const disponibles: Franja[] = []
    const ultimoInicio = horaAMinutos(this.horario.cierre) - duracionMin

    for (
      let minuto = horaAMinutos(this.horario.apertura);
      minuto <= ultimoInicio;
      minuto += this.horario.intervaloMin
    ) {
      const franja = new Franja(minutosAHora(minuto), duracionMin)
      const yaPaso = franja.inicioEnMinutos() < desdeMin
      if (!yaPaso && this.estaDisponible(franja)) {
        disponibles.push(franja)
      }
    }
    return disponibles
  }

  horasDisponiblesPara(duracionMin: number, ahoraMs = this.recibidaEnMs): string[] {
    return this.franjasDisponiblesPara(duracionMin, ahoraMs).map((franja) => franja.inicio)
  }

  // Si no es hoy, ninguna hora paso: se puede desde el minuto 0. Cada minuto
  // empezado cuenta, asi no se ofrece una hora que en el salon ya llego. Si el
  // reloj se leyo antes de que llegara la agenda, no se retrocede.
  private primerMinutoLibre(ahoraMs: number): number {
    if (this.noAntesDe === null) return 0
    const transcurridoMs = Math.max(0, ahoraMs - this.recibidaEnMs)
    return horaAMinutos(this.noAntesDe) + Math.ceil(transcurridoMs / MS_POR_MINUTO)
  }

  private cabeEnElHorario(franja: Franja, horario: HorarioDeAtencion): boolean {
    return (
      franja.inicioEnMinutos() >= horaAMinutos(horario.apertura) &&
      franja.finEnMinutos() <= horaAMinutos(horario.cierre)
    )
  }

  // Misma regla que el backend: las citas empiezan en los turnos del salon.
  private coincideConUnTurno(franja: Franja, horario: HorarioDeAtencion): boolean {
    return (franja.inicioEnMinutos() - horaAMinutos(horario.apertura)) % horario.intervaloMin === 0
  }
}

function horarioDelDTO(dto: AgendaDelDiaDTO): HorarioDeAtencion | null {
  if (!dto.abierto || !dto.apertura || !dto.cierre || !dto.intervaloMin) return null
  return { apertura: dto.apertura, cierre: dto.cierre, intervaloMin: dto.intervaloMin }
}
