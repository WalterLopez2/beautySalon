// Pruebas unitarias del ciclo de vida de una cita. Esta tabla es la unica
// fuente de verdad de los cambios de estado, asi que se prueba completa:
// cada estado contra cada estado. Logica pura: no necesita dobles.

import { describe, expect, it } from 'vitest'
import { Cita } from '../../../src/compartido/dominio/Cita.ts'
import type { EstadoCita } from '../../../src/compartido/tipos/api.ts'
import { citaDePrueba } from '../datosDePrueba.ts'

const ESTADOS: readonly EstadoCita[] = ['pendiente', 'confirmada', 'atendida', 'cancelada', 'vencida']

// Los unicos cambios permitidos; cualquier otro debe rechazarse.
const PERMITIDOS: Record<EstadoCita, readonly EstadoCita[]> = {
  pendiente: ['confirmada', 'cancelada'],
  confirmada: ['atendida', 'cancelada'],
  atendida: [],
  cancelada: [],
  vencida: [],
}

describe('Cita', () => {
  describe('puedePasarA', () => {
    for (const desde of ESTADOS) {
      it(`una cita ${desde} solo puede pasar a: ${PERMITIDOS[desde].join(', ') || 'ninguno (es final)'}`, () => {
        // Arrange
        const cita = Cita.desdeDTO(citaDePrueba({ estado: desde }))

        // Act
        const permitidos = ESTADOS.filter((hacia) => cita.puedePasarA(hacia))

        // Assert
        expect(permitidos).toEqual(PERMITIDOS[desde])
      })
    }
  })

  describe('ocupaLugar', () => {
    // Las canceladas y vencidas liberaron su hora: ya no cuentan en el dia.
    it.each<[EstadoCita, boolean]>([
      ['pendiente', true],
      ['confirmada', true],
      ['atendida', true],
      ['cancelada', false],
      ['vencida', false],
    ])('una cita %s ocupa lugar: %s', (estado, ocupa) => {
      expect(Cita.desdeDTO(citaDePrueba({ estado })).ocupaLugar()).toBe(ocupa)
    })
  })
})
