// Resumen de ingresos de una semana (lunes a domingo). Usa la misma regla que
// `totalIngresos` del backend: solo cuentan las citas atendidas.

import type { Cita } from '../../../compartido/dominio/Cita.ts'
import { diasDeLaSemana } from '../../../compartido/utils/fecha.ts'

// `proporcion` va de 0 a 1 frente al mayor total de la lista: es el largo de
// su barra en el grafico. Asi la vista solo dibuja y no hace cuentas.
interface ConProporcion {
  total: number
  proporcion: number
}

export interface IngresoDelDia extends ConProporcion {
  fecha: string
  citasAtendidas: number
}

export interface ServicioVendido extends ConProporcion {
  servicioNombre: string
  veces: number
}

export class ResumenDeIngresos {
  readonly dias: readonly string[]
  private readonly atendidas: readonly Cita[]

  // `fechaDeReferencia` puede ser cualquier dia: el resumen cubre su semana.
  constructor(fechaDeReferencia: string, citas: readonly Cita[]) {
    const dias = diasDeLaSemana(fechaDeReferencia)
    this.dias = dias
    this.atendidas = citas.filter((cita) => cita.generaIngreso() && dias.includes(cita.fecha))
  }

  desde(): string {
    return this.dias[0]
  }

  hasta(): string {
    return this.dias[this.dias.length - 1]
  }

  totalDeLaSemana(): number {
    return sumar(this.atendidas)
  }

  citasAtendidas(): number {
    return this.atendidas.length
  }

  // Siempre siete filas, aunque un dia no haya tenido ventas (para graficar).
  porDia(): IngresoDelDia[] {
    return conProporcion(
      this.dias.map((fecha) => {
        const delDia = this.atendidasEl(fecha)
        return { fecha, total: sumar(delDia), citasAtendidas: delDia.length }
      }),
    )
  }

  promedioPorCita(): number {
    return this.atendidas.length === 0 ? 0 : this.totalDeLaSemana() / this.atendidas.length
  }

  serviciosMasVendidos(): ServicioVendido[] {
    const porServicio = new Map<string, { servicioNombre: string; veces: number; total: number }>()
    for (const cita of this.atendidas) {
      const actual = porServicio.get(cita.servicioNombre)
      porServicio.set(cita.servicioNombre, {
        servicioNombre: cita.servicioNombre,
        veces: (actual?.veces ?? 0) + 1,
        total: (actual?.total ?? 0) + cita.precio,
      })
    }
    return conProporcion([...porServicio.values()].sort((a, b) => b.total - a.total))
  }

  private atendidasEl(fecha: string): Cita[] {
    return this.atendidas.filter((cita) => cita.fecha === fecha)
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
