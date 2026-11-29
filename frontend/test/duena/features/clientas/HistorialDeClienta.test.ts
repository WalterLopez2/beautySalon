// Pruebas unitarias del historial de una clienta: las cifras que la duena ve
// en su ficha. Logica pura: no necesita dobles.

import { describe, expect, it } from 'vitest'
import type { CitaDelPanelDTO } from '../../../../src/compartido/tipos/api.ts'
import { HistorialDeClienta } from '../../../../src/duena/features/clientas/HistorialDeClienta.ts'
import { citaDePrueba, clientaDePrueba } from '../../../compartido/datosDePrueba.ts'

function historialCon(...citas: Partial<CitaDelPanelDTO>[]): HistorialDeClienta {
  return HistorialDeClienta.desdeDTO({ clienta: clientaDePrueba, citas: citas.map(citaDePrueba) })
}

describe('HistorialDeClienta', () => {
  // Tres visitas (dos de unas), una cancelada y una pendiente.
  const historial = historialCon(
    { id: 1, fecha: '2026-09-10', estado: 'atendida', servicioNombre: 'Manicure', precio: 300 },
    { id: 2, fecha: '2026-10-05', estado: 'atendida', servicioNombre: 'Corte', precio: 250 },
    { id: 3, fecha: '2026-11-02', estado: 'atendida', servicioNombre: 'Manicure', precio: 300 },
    { id: 4, fecha: '2026-11-10', estado: 'cancelada', servicioNombre: 'Corte', precio: 250 },
    { id: 5, fecha: '2026-12-01', estado: 'pendiente', servicioNombre: 'Corte', precio: 250 },
  )

  it('muestra primero la cita mas reciente', () => {
    expect(historial.citasRecientes().map((cita) => cita.id)).toEqual([5, 4, 3, 2, 1])
  })

  it('en el mismo dia ordena por hora', () => {
    // Arrange
    const mismoDia = historialCon(
      { id: 1, fecha: '2026-11-02', inicio: '09:00' },
      { id: 2, fecha: '2026-11-02', inicio: '15:00' },
    )

    // Act y Assert
    expect(mismoDia.citasRecientes().map((cita) => cita.id)).toEqual([2, 1])
  })

  it('solo cuenta como visita y como gasto lo que fue atendido', () => {
    expect(historial.cantidadDeVisitas()).toBe(3)
    expect(historial.totalGastado()).toBe(850)
    expect(historial.ultimaVisita()?.id).toBe(3)
  })

  it('cuenta las cancelaciones', () => {
    expect(historial.cantidadDeCancelaciones()).toBe(1)
  })

  it('el servicio favorito es el que mas se ha hecho, sin contar canceladas ni pendientes', () => {
    // "Corte" aparece 3 veces en total, pero solo 1 fue atendida.
    expect(historial.servicioFavorito()).toBe('Manicure')
  })

  it('una clienta que nunca vino no tiene visitas ni favorito', () => {
    // Arrange
    const nueva = historialCon({ estado: 'pendiente' })

    // Act y Assert
    expect(nueva.cantidadDeVisitas()).toBe(0)
    expect(nueva.totalGastado()).toBe(0)
    expect(nueva.ultimaVisita()).toBeNull()
    expect(nueva.servicioFavorito()).toBeNull()
  })

  describe('otroNombreEn', () => {
    it('dice con que nombre se pidio una cita si no es el de la ficha', () => {
      // Arrange
      const conOtroNombre = historialCon(
        { id: 1, fecha: '2026-11-02', nombreEscrito: 'Ana Ruiz' },
        { id: 2, fecha: '2026-11-01', nombreEscrito: 'MARÍA lopez' },
      )
      const [deAna, deMaria] = conOtroNombre.citasRecientes()

      // Act y Assert
      expect(conOtroNombre.otroNombreEn(deAna)).toBe('Ana Ruiz')
      expect(conOtroNombre.otroNombreEn(deMaria)).toBeNull()
    })
  })
})
