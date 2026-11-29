// Pruebas unitarias de una cita en el panel: que botones ve la duena segun el
// estado y que alertas se muestran. Logica pura: no necesita dobles.

import { describe, expect, it } from 'vitest'
import type { EstadoCita } from '../../../../src/compartido/tipos/api.ts'
import { CitaDelPanel } from '../../../../src/duena/features/agenda/CitaDelPanel.ts'
import { citaDePrueba } from '../../../compartido/datosDePrueba.ts'

function citaEn(estado: EstadoCita): CitaDelPanel {
  return CitaDelPanel.desdeDTO(citaDePrueba({ estado }))
}

describe('CitaDelPanel', () => {
  describe('accionesDisponibles', () => {
    it.each<[EstadoCita, EstadoCita[]]>([
      ['pendiente', ['confirmada', 'cancelada']],
      ['confirmada', ['atendida', 'cancelada']],
      ['atendida', []],
      ['cancelada', []],
      ['vencida', []],
    ])('una cita %s permite %j', (estado, esperadas) => {
      // Act
      const acciones = citaEn(estado).accionesDisponibles()

      // Assert
      expect(acciones).toEqual(esperadas)
    })
  })

  describe('telefonoSinVerificar', () => {
    it('solo avisa mientras la cita sigue pendiente', () => {
      expect(citaEn('pendiente').telefonoSinVerificar()).toBe(true)
      expect(citaEn('confirmada').telefonoSinVerificar()).toBe(false)
    })
  })

  describe('nombreDistintoAlDeLaFicha', () => {
    it('no avisa si el nombre solo cambia en acentos, mayusculas o espacios', () => {
      // Arrange: la ficha dice "Maria Lopez".
      const cita = CitaDelPanel.desdeDTO(citaDePrueba({ nombreEscrito: '  maría LÓPEZ ' }))

      // Act y Assert
      expect(cita.nombreDistintoAlDeLaFicha()).toBe(false)
    })

    it('avisa si la cita se pidio con otro nombre', () => {
      // Arrange
      const cita = CitaDelPanel.desdeDTO(citaDePrueba({ nombreEscrito: 'Ana Ruiz' }))

      // Act y Assert
      expect(cita.nombreDistintoAlDeLaFicha()).toBe(true)
    })
  })
})
