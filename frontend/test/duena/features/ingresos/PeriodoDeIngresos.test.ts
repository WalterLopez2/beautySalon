// Pruebas unitarias del periodo de ingresos: que dias cubre un dia, una
// semana o un mes, como se pasa al anterior y al siguiente, y en que tramos
// se desglosa para el grafico. Logica pura.

import { describe, expect, it } from 'vitest'
import { PeriodoDeIngresos } from '../../../../src/duena/features/ingresos/PeriodoDeIngresos.ts'

// Jueves 26 de noviembre de 2026. Noviembre empieza en domingo y termina en lunes.
const JUEVES = '2026-11-26'

const rango = (periodo: PeriodoDeIngresos) => ({ desde: periodo.desde, hasta: periodo.hasta })

describe('PeriodoDeIngresos', () => {
  describe('que dias cubre', () => {
    it.each([
      ['dia', { desde: '2026-11-26', hasta: '2026-11-26' }],
      ['semana', { desde: '2026-11-23', hasta: '2026-11-29' }],
      ['mes', { desde: '2026-11-01', hasta: '2026-11-30' }],
    ] as const)('un %s', (tipo, esperado) => {
      expect(rango(PeriodoDeIngresos.de(tipo, JUEVES))).toEqual(esperado)
    })

    it('sabe si una fecha esta adentro', () => {
      const semana = PeriodoDeIngresos.de('semana', JUEVES)

      expect(semana.contiene('2026-11-23')).toBe(true)
      expect(semana.contiene('2026-11-29')).toBe(true)
      expect(semana.contiene('2026-11-30')).toBe(false)
    })
  })

  describe('anterior y siguiente', () => {
    it.each([
      ['dia', '2026-11-25', '2026-11-27'],
      ['semana', '2026-11-16', '2026-11-30'],
      ['mes', '2026-10-01', '2026-12-01'],
    ] as const)('un %s pasa al anterior y al siguiente completo', (tipo, desdeAnterior, desdeSiguiente) => {
      const periodo = PeriodoDeIngresos.de(tipo, JUEVES)

      expect(periodo.anterior().desde).toBe(desdeAnterior)
      expect(periodo.siguiente().desde).toBe(desdeSiguiente)
    })

    it('el mes anterior a noviembre es octubre completo, con sus 31 dias', () => {
      expect(rango(PeriodoDeIngresos.de('mes', JUEVES).anterior())).toEqual({ desde: '2026-10-01', hasta: '2026-10-31' })
    })

    it('un mes es un mes de calendario, no 30 dias: antes de marzo va febrero', () => {
      // Treinta dias antes del 1 de marzo cae en enero y se saltaria febrero.
      expect(rango(PeriodoDeIngresos.de('mes', '2027-03-15').anterior())).toEqual({
        desde: '2027-02-01',
        hasta: '2027-02-28',
      })
    })
  })

  describe('tramos del grafico', () => {
    it('una semana se desglosa en sus siete dias', () => {
      const tramos = PeriodoDeIngresos.de('semana', JUEVES).tramos()

      expect(tramos).toHaveLength(7)
      expect(tramos[0]).toEqual({ desde: '2026-11-23', hasta: '2026-11-23' })
      expect(tramos[6]).toEqual({ desde: '2026-11-29', hasta: '2026-11-29' })
    })

    it('un mes se desglosa en sus semanas, recortadas al mes', () => {
      // Treinta barras diarias no se leerian: va una por semana.
      expect(PeriodoDeIngresos.de('mes', JUEVES).tramos()).toEqual([
        { desde: '2026-11-01', hasta: '2026-11-01' },
        { desde: '2026-11-02', hasta: '2026-11-08' },
        { desde: '2026-11-09', hasta: '2026-11-15' },
        { desde: '2026-11-16', hasta: '2026-11-22' },
        { desde: '2026-11-23', hasta: '2026-11-29' },
        { desde: '2026-11-30', hasta: '2026-11-30' },
      ])
    })

    it('un dia no se desglosa: se ven sus citas', () => {
      expect(PeriodoDeIngresos.de('dia', JUEVES).tramos()).toEqual([])
    })
  })
})
