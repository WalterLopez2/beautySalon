// Pruebas unitarias del resumen de ingresos de la semana. Es dinero: solo
// cuenta lo atendido y solo lo de esa semana. Logica pura: no necesita dobles.

import { describe, expect, it } from 'vitest'
import { Cita } from '../../../../src/compartido/dominio/Cita.ts'
import type { CitaDelPanelDTO } from '../../../../src/compartido/tipos/api.ts'
import { ResumenDeIngresos } from '../../../../src/duena/features/ingresos/ResumenDeIngresos.ts'
import { citaDePrueba } from '../../../compartido/datosDePrueba.ts'

// La semana del jueves 26 de noviembre de 2026 va del lunes 23 al domingo 29.
const JUEVES = '2026-11-26'

function resumenCon(...citas: Partial<CitaDelPanelDTO>[]): ResumenDeIngresos {
  return new ResumenDeIngresos(JUEVES, citas.map((cita) => Cita.desdeDTO(citaDePrueba(cita))))
}

describe('ResumenDeIngresos', () => {
  it('cubre la semana de lunes a domingo de cualquier fecha', () => {
    // Act
    const resumen = resumenCon()

    // Assert
    expect(resumen.desde()).toBe('2026-11-23')
    expect(resumen.hasta()).toBe('2026-11-29')
  })

  it('solo suma las citas atendidas de esa semana', () => {
    // Arrange: precios distintos para saber cual se sumo.
    const resumen = resumenCon(
      { id: 1, fecha: '2026-11-23', estado: 'atendida', precio: 300 },
      { id: 2, fecha: '2026-11-24', estado: 'atendida', precio: 200 },
      { id: 3, fecha: '2026-11-24', estado: 'confirmada', precio: 4000 },
      { id: 4, fecha: '2026-11-25', estado: 'cancelada', precio: 50000 },
      { id: 5, fecha: '2026-11-30', estado: 'atendida', precio: 600000 }, // lunes siguiente
    )

    // Act y Assert
    expect(resumen.totalDeLaSemana()).toBe(500)
    expect(resumen.citasAtendidas()).toBe(2)
    expect(resumen.promedioPorCita()).toBe(250)
  })

  it('siempre trae los siete dias, aunque alguno no tenga ventas', () => {
    // Arrange
    const resumen = resumenCon(
      { id: 1, fecha: '2026-11-24', estado: 'atendida', precio: 300 },
      { id: 2, fecha: '2026-11-24', estado: 'atendida', precio: 200 },
    )

    // Act
    const porDia = resumen.porDia()

    // Assert
    expect(porDia).toHaveLength(7)
    expect(porDia[0]).toEqual({ fecha: '2026-11-23', total: 0, citasAtendidas: 0, proporcion: 0 })
    expect(porDia[1]).toEqual({ fecha: '2026-11-24', total: 500, citasAtendidas: 2, proporcion: 1 })
  })

  it('cada dia trae el largo de su barra frente al mejor dia de la semana', () => {
    // Arrange: el martes es el mejor dia (L 400); el lunes vendio la mitad.
    const resumen = resumenCon(
      { id: 1, fecha: '2026-11-23', estado: 'atendida', precio: 200 },
      { id: 2, fecha: '2026-11-24', estado: 'atendida', precio: 400 },
      { id: 3, fecha: '2026-11-25', estado: 'atendida', precio: 100 },
    )

    // Act
    const proporciones = resumen.porDia().map((dia) => dia.proporcion)

    // Assert
    expect(proporciones).toEqual([0.5, 1, 0.25, 0, 0, 0, 0])
  })

  it('una semana sin ventas deja todas las barras en cero', () => {
    expect(resumenCon().porDia().every((dia) => dia.proporcion === 0)).toBe(true)
  })

  it('una semana sin ventas tiene promedio cero, sin dividir entre cero', () => {
    expect(resumenCon().promedioPorCita()).toBe(0)
  })

  it('ordena los servicios del que mas vendio al que menos', () => {
    // Arrange: Manicure se hizo menos veces, pero dejo mas dinero.
    const resumen = resumenCon(
      { id: 1, estado: 'atendida', servicioNombre: 'Corte', precio: 250 },
      { id: 2, estado: 'atendida', servicioNombre: 'Corte', precio: 250 },
      { id: 3, estado: 'atendida', servicioNombre: 'Manicure', precio: 600 },
    )

    // Act y Assert
    expect(resumen.serviciosMasVendidos()).toEqual([
      { servicioNombre: 'Manicure', veces: 1, total: 600, proporcion: 1 },
      { servicioNombre: 'Corte', veces: 2, total: 500, proporcion: 500 / 600 },
    ])
  })
})
