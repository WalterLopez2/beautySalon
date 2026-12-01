// La agenda de un mes: cuantas citas tiene cada dia y cuantas faltan
// confirmar, para ver de un vistazo que dias estan llenos. La vista solo
// dibuja lo que esta clase le dice.

import { finDeSemana, finDelMes, inicioDelMes, inicioDeSemana, semanasDelMes, sumarMeses } from '../../../compartido/utils/fecha.ts'
import type { CitaDelPanel } from './CitaDelPanel.ts'

export interface ConteoDeCitas {
  citas: number // las que ocupan lugar: pendientes, confirmadas y atendidas
  porConfirmar: number
}

export interface DiaDeLaAgenda extends ConteoDeCitas {
  fecha: string // YYYY-MM-DD
  numero: number // 1..31
  delMes: boolean // false = relleno del mes anterior o siguiente
  esHoy: boolean
}

export interface RangoDeFechas {
  desde: string
  hasta: string
}

const SIN_CITAS: ConteoDeCitas = { citas: 0, porConfirmar: 0 }

export class MesDeLaAgenda {
  readonly inicio: string // primer dia del mes, YYYY-MM-01
  private readonly hoy: string
  private readonly porDia: ReadonlyMap<string, ConteoDeCitas>

  constructor(fechaDelMes: string, citas: readonly CitaDelPanel[], hoy: string) {
    this.inicio = inicioDelMes(fechaDelMes)
    this.hoy = hoy
    this.porDia = contarPorDia(citas)
  }

  // Lo que hay que pedirle a la API: las semanas completas que se ven,
  // incluidos los dias de relleno (como mucho 6 semanas = 42 dias).
  static rangoDe(fechaDelMes: string): RangoDeFechas {
    return {
      desde: inicioDeSemana(inicioDelMes(fechaDelMes)),
      hasta: finDeSemana(finDelMes(fechaDelMes)),
    }
  }

  static mesAnterior(fechaDelMes: string): string {
    return sumarMeses(fechaDelMes, -1)
  }

  static mesSiguiente(fechaDelMes: string): string {
    return sumarMeses(fechaDelMes, 1)
  }

  semanas(): DiaDeLaAgenda[][] {
    return semanasDelMes(this.inicio).map((semana) => semana.map((fecha) => this.dia(fecha)))
  }

  // Solo los dias del mes; el relleno es de otros meses.
  resumen(): ConteoDeCitas {
    return this.semanas()
      .flat()
      .filter((dia) => dia.delMes)
      .reduce(
        (total, dia) => ({ citas: total.citas + dia.citas, porConfirmar: total.porConfirmar + dia.porConfirmar }),
        SIN_CITAS,
      )
  }

  private dia(fecha: string): DiaDeLaAgenda {
    return {
      fecha,
      numero: Number(fecha.slice(8)),
      delMes: inicioDelMes(fecha) === this.inicio,
      esHoy: fecha === this.hoy,
      ...(this.porDia.get(fecha) ?? SIN_CITAS),
    }
  }
}

function contarPorDia(citas: readonly CitaDelPanel[]): Map<string, ConteoDeCitas> {
  const porDia = new Map<string, ConteoDeCitas>()
  for (const { cita } of citas) {
    if (!cita.ocupaLugar()) continue
    const actual = porDia.get(cita.fecha) ?? SIN_CITAS
    porDia.set(cita.fecha, {
      citas: actual.citas + 1,
      porConfirmar: actual.porConfirmar + (cita.estaPendiente() ? 1 : 0),
    })
  }
  return porDia
}
