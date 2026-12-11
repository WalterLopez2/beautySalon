// Pruebas unitarias del plazo de reserva: entre que fechas se puede agendar.
// Es la ultima defensa antes de pedir horas o enviar una cita, aunque el
// calendario ya apague esos dias. Logica pura: no necesita dobles.

import { describe, expect, it } from 'vitest'
import { PlazoDeReserva } from '../../../../src/clienta/features/agendamiento/PlazoDeReserva.ts'

const HOY = '2026-11-26'
const DIA_LIBRE = '2026-12-24'

const plazo = PlazoDeReserva.desdeDTO({
  hoy: HOY,
  ahora: '10:00',
  ultimaFecha: '2026-12-31',
  horasParaConfirmar: 24,
  diasLibres: [DIA_LIBRE],
  zonaHoraria: 'America/Tegucigalpa',
  maxServiciosPorCita: 3,
})

describe('PlazoDeReserva', () => {
  it('sabe cuantos servicios se pueden juntar en una cita', () => {
    expect(plazo.maxServiciosPorCita).toBe(3)
  })

  it('permite cualquier fecha entre hoy y la ultima fecha', () => {
    expect(plazo.permite(HOY)).toBe(true)
    expect(plazo.permite('2026-12-31')).toBe(true)
  })

  it('rechaza las fechas anteriores a hoy', () => {
    expect(plazo.errorDe('2026-11-25')).toBe('La fecha de la cita no puede ser anterior a hoy.')
  })

  it('rechaza las fechas despues del plazo', () => {
    expect(plazo.permite('2027-01-01')).toBe(false)
  })

  it('una fecha vacia no es un error: la clienta todavia no la eligio', () => {
    expect(plazo.errorDe('')).toBeNull()
  })

  describe('dias libres', () => {
    it('reconoce los dias libres que envia el salon', () => {
      expect(plazo.esDiaLibre(DIA_LIBRE)).toBe(true)
      expect(plazo.esDiaLibre('2026-12-23')).toBe(false)
    })

    it('no deja agendar un dia libre y explica por que', () => {
      // Act
      const error = plazo.errorDe(DIA_LIBRE)

      // Assert
      expect(error).toBe('El salon no atiende ese dia. Elige otra fecha.')
      expect(plazo.permite(DIA_LIBRE)).toBe(false)
    })
  })
})
