// Lo primero que ve la duena al entrar al panel: que falta confirmar, que
// tiene hoy y como va el mes. Se arma con lo mismo que ya pide el panel: las
// citas del mes y las solicitudes por confirmar.

import { finDelMes, inicioDelMes } from '../../../compartido/utils/fecha.ts'
import type { CitaDelPanel } from '../agenda/CitaDelPanel.ts'
import { PeriodoDeIngresos, type Tramo } from '../ingresos/PeriodoDeIngresos.ts'
import { ResumenDeIngresos } from '../ingresos/ResumenDeIngresos.ts'

// Lo demas esta en la agenda: el inicio es un vistazo, no la lista completa.
export const MAXIMO_QUE_SIGUE = 5

export class InicioDelPanel {
  readonly hoy: string
  private readonly citasDelMes: readonly CitaDelPanel[]
  private readonly pendientes: readonly CitaDelPanel[]

  constructor(hoy: string, citasDelMes: readonly CitaDelPanel[], pendientes: readonly CitaDelPanel[]) {
    this.hoy = hoy
    this.citasDelMes = citasDelMes
    this.pendientes = pendientes
  }

  static vacio(hoy: string): InicioDelPanel {
    return new InicioDelPanel(hoy, [], [])
  }

  // Lo que hay que pedirle a la API: el mes de hoy completo.
  static mesDe(hoy: string): Tramo {
    return { desde: inicioDelMes(hoy), hasta: finDelMes(hoy) }
  }

  porConfirmar(): number {
    return this.pendientes.length
  }

  citasDeHoy(): number {
    return this.lasDeHoy().length
  }

  // La cita en curso sigue en la lista hasta que termina.
  loQueSigue(ahoraMin: number): CitaDelPanel[] {
    return this.lasDeHoy()
      .filter((item) => !item.cita.fueAtendida() && item.cita.franja.finEnMinutos() > ahoraMin)
      .sort((a, b) => a.cita.franja.inicioEnMinutos() - b.cita.franja.inicioEnMinutos())
      .slice(0, MAXIMO_QUE_SIGUE)
  }

  // La misma regla que la seccion Ingresos: solo lo atendido.
  ingresosDelMes(): number {
    const citas = this.citasDelMes.map((item) => item.cita)
    return new ResumenDeIngresos(PeriodoDeIngresos.de('mes', this.hoy), citas).total()
  }

  private lasDeHoy(): CitaDelPanel[] {
    return this.citasDelMes.filter((item) => item.cita.fecha === this.hoy && item.cita.ocupaLugar())
  }
}
