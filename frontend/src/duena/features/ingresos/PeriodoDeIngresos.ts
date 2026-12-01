// El periodo que mira la duena en Ingresos: un dia, una semana (lunes a
// domingo) o un mes. Sabe que dias cubre, cual es el anterior y el siguiente,
// y en que tramos se desglosa para el grafico.

import {
  diasDeLaSemana,
  finDeSemana,
  finDelMes,
  inicioDelMes,
  inicioDeSemana,
  semanasDelMes,
  sumarDias,
  sumarMeses,
} from '../../../compartido/utils/fecha.ts'

export type TipoDePeriodo = 'dia' | 'semana' | 'mes'

export interface Tramo {
  desde: string // YYYY-MM-DD
  hasta: string
}

const DIAS_POR_SEMANA = 7

export class PeriodoDeIngresos implements Tramo {
  readonly tipo: TipoDePeriodo
  readonly desde: string
  readonly hasta: string

  private constructor(tipo: TipoDePeriodo, desde: string, hasta: string) {
    this.tipo = tipo
    this.desde = desde
    this.hasta = hasta
  }

  // El periodo de ese tipo que contiene a `fecha`.
  static de(tipo: TipoDePeriodo, fecha: string): PeriodoDeIngresos {
    switch (tipo) {
      case 'dia':
        return new PeriodoDeIngresos(tipo, fecha, fecha)
      case 'semana':
        return new PeriodoDeIngresos(tipo, inicioDeSemana(fecha), finDeSemana(fecha))
      case 'mes':
        return new PeriodoDeIngresos(tipo, inicioDelMes(fecha), finDelMes(fecha))
    }
  }

  contiene(fecha: string): boolean {
    return this.desde <= fecha && fecha <= this.hasta
  }

  anterior(): PeriodoDeIngresos {
    return this.desplazado(-1)
  }

  siguiente(): PeriodoDeIngresos {
    return this.desplazado(1)
  }

  // Las filas del grafico: la semana por dia y el mes por semana (treinta
  // barras no se leerian). El dia no se desglosa: se ven sus citas.
  tramos(): Tramo[] {
    switch (this.tipo) {
      case 'dia':
        return []
      case 'semana':
        return diasDeLaSemana(this.desde).map((dia) => ({ desde: dia, hasta: dia }))
      case 'mes':
        return semanasDelMes(this.desde).map((semana) => ({
          desde: semana[0] < this.desde ? this.desde : semana[0],
          hasta: semana[DIAS_POR_SEMANA - 1] > this.hasta ? this.hasta : semana[DIAS_POR_SEMANA - 1],
        }))
    }
  }

  private desplazado(paso: -1 | 1): PeriodoDeIngresos {
    switch (this.tipo) {
      case 'dia':
        return PeriodoDeIngresos.de('dia', sumarDias(this.desde, paso))
      case 'semana':
        return PeriodoDeIngresos.de('semana', sumarDias(this.desde, paso * DIAS_POR_SEMANA))
      case 'mes':
        return PeriodoDeIngresos.de('mes', sumarMeses(this.desde, paso))
    }
  }
}
