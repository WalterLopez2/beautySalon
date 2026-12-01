// Resumen de ingresos de un periodo (dia, semana o mes). Usa la misma regla
// que `totalIngresos` del backend: solo cuentan las citas atendidas.

import type { Cita } from '../../../compartido/dominio/Cita.ts'
import type { PeriodoDeIngresos, Tramo } from './PeriodoDeIngresos.ts'

// `proporcion` va de 0 a 1 frente al mayor total de la lista: es el largo de
// su barra en el grafico. Asi la vista solo dibuja y no hace cuentas.
interface ConProporcion {
  total: number
  proporcion: number
}

export interface IngresoDelTramo extends Tramo, ConProporcion {
  citasAtendidas: number
}

export interface ServicioVendido extends ConProporcion {
  servicioNombre: string
  veces: number
}

export class ResumenDeIngresos {
  readonly periodo: PeriodoDeIngresos
  private readonly atendidasDelPeriodo: readonly Cita[]

  constructor(periodo: PeriodoDeIngresos, citas: readonly Cita[]) {
    this.periodo = periodo
    this.atendidasDelPeriodo = citas.filter((cita) => cita.generaIngreso() && periodo.contiene(cita.fecha))
  }

  total(): number {
    return sumar(this.atendidasDelPeriodo)
  }

  citasAtendidas(): number {
    return this.atendidasDelPeriodo.length
  }

  promedioPorCita(): number {
    return this.atendidasDelPeriodo.length === 0 ? 0 : this.total() / this.atendidasDelPeriodo.length
  }

  // Una fila por tramo, aunque no haya tenido ventas (para graficar).
  desglose(): IngresoDelTramo[] {
    return conProporcion(
      this.periodo.tramos().map((tramo) => {
        const delTramo = this.atendidasDelPeriodo.filter((cita) => tramo.desde <= cita.fecha && cita.fecha <= tramo.hasta)
        return { ...tramo, total: sumar(delTramo), citasAtendidas: delTramo.length }
      }),
    )
  }

  // Las citas atendidas en orden: primero la fecha y despues la hora.
  atendidas(): Cita[] {
    return [...this.atendidasDelPeriodo].sort(
      (a, b) => a.fecha.localeCompare(b.fecha) || a.franja.inicioEnMinutos() - b.franja.inicioEnMinutos(),
    )
  }

  serviciosMasVendidos(): ServicioVendido[] {
    const porServicio = new Map<string, { servicioNombre: string; veces: number; total: number }>()
    for (const cita of this.atendidasDelPeriodo) {
      const actual = porServicio.get(cita.servicioNombre)
      porServicio.set(cita.servicioNombre, {
        servicioNombre: cita.servicioNombre,
        veces: (actual?.veces ?? 0) + 1,
        total: (actual?.total ?? 0) + cita.precio,
      })
    }
    return conProporcion([...porServicio.values()].sort((a, b) => b.total - a.total))
  }
}

// Sin ventas, todas las barras quedan en cero (y no se divide entre cero).
function conProporcion<T extends { total: number }>(filas: T[]): (T & { proporcion: number })[] {
  const mayor = Math.max(0, ...filas.map((fila) => fila.total))
  return filas.map((fila) => ({ ...fila, proporcion: mayor === 0 ? 0 : fila.total / mayor }))
}

function sumar(citas: readonly Cita[]): number {
  return citas.reduce((total, cita) => total + cita.precio, 0)
}
