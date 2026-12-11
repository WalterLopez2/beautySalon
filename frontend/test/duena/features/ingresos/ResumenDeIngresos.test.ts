// Pruebas unitarias del resumen de ingresos de un periodo (dia, semana o mes).
// Es dinero: solo cuenta lo atendido y solo lo de ese periodo. Logica pura.

import { describe, expect, it } from 'vitest'
import { Cita } from '../../../../src/compartido/dominio/Cita.ts'
import type { CitaDelPanelDTO } from '../../../../src/compartido/tipos/api.ts'
import { PeriodoDeIngresos, type TipoDePeriodo } from '../../../../src/duena/features/ingresos/PeriodoDeIngresos.ts'
import { ResumenDeIngresos } from '../../../../src/duena/features/ingresos/ResumenDeIngresos.ts'
import { citaDePrueba } from '../../../compartido/datosDePrueba.ts'

// La semana del jueves 26 de noviembre de 2026 va del lunes 23 al domingo 29.
const JUEVES = '2026-11-26'

function resumenDe(tipo: TipoDePeriodo, ...citas: Partial<CitaDelPanelDTO>[]): ResumenDeIngresos {
  return new ResumenDeIngresos(
    PeriodoDeIngresos.de(tipo, JUEVES),
    citas.map((cita) => Cita.desdeDTO(citaDePrueba(cita))),
  )
}

const resumenCon = (...citas: Partial<CitaDelPanelDTO>[]) => resumenDe('semana', ...citas)

describe('ResumenDeIngresos', () => {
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
    expect(resumen.total()).toBe(500)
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
    const porDia = resumen.desglose()

    // Assert
    expect(porDia).toHaveLength(7)
    expect(porDia[0]).toEqual({ desde: '2026-11-23', hasta: '2026-11-23', total: 0, citasAtendidas: 0, proporcion: 0 })
    expect(porDia[1]).toEqual({ desde: '2026-11-24', hasta: '2026-11-24', total: 500, citasAtendidas: 2, proporcion: 1 })
  })

  it('cada dia trae el largo de su barra frente al mejor dia de la semana', () => {
    // Arrange: el martes es el mejor dia (L 400); el lunes vendio la mitad.
    const resumen = resumenCon(
      { id: 1, fecha: '2026-11-23', estado: 'atendida', precio: 200 },
      { id: 2, fecha: '2026-11-24', estado: 'atendida', precio: 400 },
      { id: 3, fecha: '2026-11-25', estado: 'atendida', precio: 100 },
    )

    // Act
    const proporciones = resumen.desglose().map((dia) => dia.proporcion)

    // Assert
    expect(proporciones).toEqual([0.5, 1, 0.25, 0, 0, 0, 0])
  })

  it('una semana sin ventas deja todas las barras en cero', () => {
    expect(resumenCon().desglose().every((dia) => dia.proporcion === 0)).toBe(true)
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

  it('una cita con varios servicios suma cada uno por separado, con su precio', () => {
    // Arrange: Ana se hizo corte y manicure en la misma cita; Luisa, solo corte.
    const resumen = resumenCon(
      {
        id: 1,
        estado: 'atendida',
        servicioNombre: 'Corte + Manicure',
        precio: 550,
        servicios: [
          { id: 1, nombre: 'Corte', duracionMin: 45, precio: 250 },
          { id: 2, nombre: 'Manicure', duracionMin: 60, precio: 300 },
        ],
      },
      { id: 2, estado: 'atendida', servicioNombre: 'Corte', precio: 250 },
    )

    // Act y Assert
    expect(resumen.total()).toBe(800)
    expect(resumen.serviciosMasVendidos()).toEqual([
      { servicioNombre: 'Corte', veces: 2, total: 500, proporcion: 1 },
      { servicioNombre: 'Manicure', veces: 1, total: 300, proporcion: 300 / 500 },
    ])
  })

  it('el mes suma todo el mes y se desglosa por semana', () => {
    // Arrange: dos en la semana del 23 al 29, una el 30 y una de octubre.
    const resumen = resumenDe(
      'mes',
      { id: 1, fecha: '2026-11-24', estado: 'atendida', precio: 300 },
      { id: 2, fecha: '2026-11-26', estado: 'atendida', precio: 100 },
      { id: 3, fecha: '2026-11-30', estado: 'atendida', precio: 200 },
      { id: 4, fecha: '2026-10-31', estado: 'atendida', precio: 90000 },
    )

    // Act
    const semanas = resumen.desglose()

    // Assert
    expect(resumen.total()).toBe(600)
    expect(semanas).toHaveLength(6)
    expect(semanas[4]).toMatchObject({ desde: '2026-11-23', hasta: '2026-11-29', total: 400, citasAtendidas: 2, proporcion: 1 })
    expect(semanas[5]).toMatchObject({ desde: '2026-11-30', total: 200, proporcion: 0.5 })
  })

  it('el dia lista sus citas atendidas por hora, sin las de otros dias', () => {
    // Arrange: llegan desordenadas; la del viernes no es de ese dia.
    const resumen = resumenDe(
      'dia',
      { id: 1, fecha: JUEVES, inicio: '15:00', estado: 'atendida' },
      { id: 2, fecha: JUEVES, inicio: '09:00', estado: 'atendida' },
      { id: 3, fecha: JUEVES, inicio: '11:00', estado: 'confirmada' },
      { id: 4, fecha: '2026-11-27', inicio: '08:00', estado: 'atendida' },
    )

    // Act y Assert
    expect(resumen.atendidas().map((cita) => cita.id)).toEqual([2, 1])
  })

  describe('frenteAlAnterior', () => {
    // Las citas de la semana pasada (16 al 22) y de esta (23 al 29) llegan
    // juntas, como las pide la pantalla: un solo pedido a la API.
    function comparar(pasada: number[], estaSemana: number[]) {
      const citas = [
        ...pasada.map((precio, n) => ({ id: 100 + n, fecha: '2026-11-18', estado: 'atendida' as const, precio })),
        ...estaSemana.map((precio, n) => ({ id: 200 + n, fecha: '2026-11-24', estado: 'atendida' as const, precio })),
      ].map((cita) => Cita.desdeDTO(citaDePrueba(cita)))
      const periodo = PeriodoDeIngresos.de('semana', JUEVES)
      return new ResumenDeIngresos(periodo, citas).frenteA(new ResumenDeIngresos(periodo.anterior(), citas))
    }

    it('dice cuanto subio, en lempiras y en porcentaje', () => {
      expect(comparar([400], [300, 200])).toEqual({ diferencia: 100, porcentaje: 25, tendencia: 'sube' })
    })

    it('dice cuanto bajo', () => {
      expect(comparar([500], [400])).toEqual({ diferencia: -100, porcentaje: -20, tendencia: 'baja' })
    })

    it('igual que el anterior', () => {
      expect(comparar([300], [300])).toEqual({ diferencia: 0, porcentaje: 0, tendencia: 'igual' })
    })

    it('si antes no hubo ventas no hay porcentaje: no se divide entre cero', () => {
      expect(comparar([], [300])).toEqual({ diferencia: 300, porcentaje: null, tendencia: 'sube' })
      expect(comparar([], [])).toEqual({ diferencia: 0, porcentaje: null, tendencia: 'igual' })
    })
  })

  it('el rango a pedir junta el periodo anterior y el actual, dentro del tope de 62 dias', () => {
    // El peor caso son dos meses de 31 dias seguidos: diciembre y enero.
    const enero = PeriodoDeIngresos.de('mes', '2027-01-15')

    expect(ResumenDeIngresos.rangoConElAnterior(enero)).toEqual({ desde: '2026-12-01', hasta: '2027-01-31' })
  })
})
