// Pruebas unitarias de la agenda del dia: orden, solicitudes por confirmar y
// lo cobrado contra lo esperado. Logica pura: no necesita dobles.

import { describe, expect, it } from 'vitest'
import type { CitaDelPanelDTO } from '../../../../src/compartido/tipos/api.ts'
import { AgendaDelPanel } from '../../../../src/duena/features/agenda/AgendaDelPanel.ts'
import { CitaDelPanel } from '../../../../src/duena/features/agenda/CitaDelPanel.ts'
import { citaDePrueba } from '../../../compartido/datosDePrueba.ts'

const FECHA = '2026-11-26'

function agendaCon(...citas: Partial<CitaDelPanelDTO>[]): AgendaDelPanel {
  return new AgendaDelPanel(FECHA, citas.map((cita) => CitaDelPanel.desdeDTO(citaDePrueba(cita))))
}

describe('AgendaDelPanel', () => {
  it('ordena las citas por hora aunque lleguen desordenadas', () => {
    // Arrange
    const agenda = agendaCon({ id: 1, inicio: '15:00' }, { id: 2, inicio: '09:30' }, { id: 3, inicio: '11:00' })

    // Act
    const ids = agenda.todas().map((item) => item.id)

    // Assert
    expect(ids).toEqual([2, 3, 1])
  })

  it('una agenda sin citas esta vacia', () => {
    expect(AgendaDelPanel.vacia(FECHA).estaVacia()).toBe(true)
    expect(agendaCon({}).estaVacia()).toBe(false)
  })

  it('por confirmar solo trae las solicitudes pendientes', () => {
    // Arrange
    const agenda = agendaCon({ id: 1, estado: 'pendiente' }, { id: 2, estado: 'confirmada' })

    // Act
    const pendientes = agenda.porConfirmar().map((item) => item.id)

    // Assert
    expect(pendientes).toEqual([1])
  })

  describe('ingresos', () => {
    // Una cita de cada estado, con precios distintos para saber cual se sumo.
    const agenda = agendaCon(
      { id: 1, estado: 'pendiente', precio: 1 },
      { id: 2, estado: 'confirmada', precio: 20 },
      { id: 3, estado: 'atendida', precio: 300 },
      { id: 4, estado: 'cancelada', precio: 4000 },
      { id: 5, estado: 'vencida', precio: 50000 },
    )

    it('lo cobrado son solo las citas atendidas', () => {
      expect(agenda.ingresoCobrado()).toBe(300)
    })

    it('lo esperado suma las confirmadas y las atendidas', () => {
      expect(agenda.ingresoEsperado()).toBe(320)
    })
  })

  it('al actualizar una cita devuelve una agenda nueva y no cambia la anterior', () => {
    // Arrange
    const original = agendaCon({ id: 1, estado: 'pendiente' })
    const confirmada = CitaDelPanel.desdeDTO(citaDePrueba({ id: 1, estado: 'confirmada' }))

    // Act
    const actualizada = original.conCitaActualizada(confirmada)

    // Assert
    expect(actualizada.todas()[0].estado).toBe('confirmada')
    expect(original.todas()[0].estado).toBe('pendiente')
  })
})
