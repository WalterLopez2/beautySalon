// Pruebas unitarias de la cuadricula del mes que comparten el calendario de
// la clienta y la agenda de la duena.

import { describe, expect, it } from 'vitest'
import { semanasDelMes } from '../../../src/compartido/utils/fecha.ts'

describe('semanasDelMes', () => {
  it('cubre el mes con semanas completas de lunes a domingo', () => {
    // Noviembre de 2026 empieza en domingo y termina en lunes.
    const semanas = semanasDelMes('2026-11-18')

    expect(semanas).toHaveLength(6)
    expect(semanas.every((semana) => semana.length === 7)).toBe(true)
    expect(semanas[0][0]).toBe('2026-10-26') // lunes de relleno de octubre
    expect(semanas[0][6]).toBe('2026-11-01')
    expect(semanas[5][0]).toBe('2026-11-30')
    expect(semanas[5][6]).toBe('2026-12-06') // domingo de relleno de diciembre
  })

  it('un mes que empieza en lunes no lleva relleno al principio', () => {
    // Febrero de 2027 empieza en lunes y tiene justo 4 semanas.
    const semanas = semanasDelMes('2027-02-10')

    expect(semanas).toHaveLength(4)
    expect(semanas[0][0]).toBe('2027-02-01')
    expect(semanas[3][6]).toBe('2027-02-28')
  })
})
