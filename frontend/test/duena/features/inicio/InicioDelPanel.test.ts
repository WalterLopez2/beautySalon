// Pruebas unitarias del inicio del panel: lo primero que ve la duena al
// entrar. Logica pura: no necesita dobles.

import { describe, expect, it } from 'vitest'
import type { CitaDelPanelDTO } from '../../../../src/compartido/tipos/api.ts'
import { CitaDelPanel } from '../../../../src/duena/features/agenda/CitaDelPanel.ts'
import { InicioDelPanel, MAXIMO_QUE_SIGUE } from '../../../../src/duena/features/inicio/InicioDelPanel.ts'
import { citaDePrueba } from '../../../compartido/datosDePrueba.ts'

const HOY = '2026-11-26'
const LAS_9 = 9 * 60

function citas(...datos: Partial<CitaDelPanelDTO>[]): CitaDelPanel[] {
  return datos.map((cita, indice) => CitaDelPanel.desdeDTO(citaDePrueba({ id: indice + 1, fecha: HOY, ...cita })))
}

describe('InicioDelPanel', () => {
  it('cuenta las solicitudes por confirmar de cualquier dia', () => {
    const inicio = new InicioDelPanel(HOY, [], citas({ estado: 'pendiente', fecha: '2026-12-03' }, { estado: 'pendiente' }))

    expect(inicio.porConfirmar()).toBe(2)
  })

  it('las citas de hoy no cuentan otros dias, ni canceladas, ni vencidas', () => {
    const inicio = new InicioDelPanel(
      HOY,
      citas(
        { estado: 'confirmada' },
        { estado: 'pendiente' },
        { estado: 'atendida' },
        { estado: 'cancelada' },
        { estado: 'vencida' },
        { estado: 'confirmada', fecha: '2026-11-27' },
      ),
      [],
    )

    expect(inicio.citasDeHoy()).toBe(3)
  })

  describe('lo que sigue hoy', () => {
    it('va en orden de hora, solo de hoy y sin las ya atendidas, canceladas o vencidas', () => {
      const inicio = new InicioDelPanel(
        HOY,
        citas(
          { inicio: '15:00' },
          { inicio: '11:00', estado: 'pendiente' },
          { inicio: '12:00', estado: 'atendida' },
          { inicio: '13:00', estado: 'cancelada' },
          { inicio: '14:00', estado: 'vencida' },
          { inicio: '10:00', fecha: '2026-11-27' },
        ),
        [],
      )

      expect(inicio.loQueSigue(LAS_9).map((item) => item.cita.franja.inicio)).toEqual(['11:00', '15:00'])
    })

    it('la cita en curso sigue en la lista hasta que termina', () => {
      const inicio = new InicioDelPanel(HOY, citas({ inicio: '10:00', duracionMin: 60 }), [])

      expect(inicio.loQueSigue(10 * 60 + 59)).toHaveLength(1)
      expect(inicio.loQueSigue(11 * 60)).toHaveLength(0)
    })

    it(`muestra como mucho ${MAXIMO_QUE_SIGUE}: el resto esta en la agenda`, () => {
      const muchas = Array.from({ length: MAXIMO_QUE_SIGUE + 2 }, (_, i) => ({ inicio: `${10 + i}:00` }))
      const inicio = new InicioDelPanel(HOY, citas(...muchas), [])

      expect(inicio.loQueSigue(LAS_9)).toHaveLength(MAXIMO_QUE_SIGUE)
      expect(inicio.loQueSigue(LAS_9)[0]?.cita.franja.inicio).toBe('10:00')
    })
  })

  it('los ingresos del mes suman solo lo atendido de este mes', () => {
    const inicio = new InicioDelPanel(
      HOY,
      citas(
        { estado: 'atendida', precio: 300 },
        { estado: 'atendida', precio: 200, fecha: '2026-11-02' },
        { estado: 'confirmada', precio: 1000 },
        { estado: 'atendida', precio: 5000, fecha: '2026-10-31' },
      ),
      [],
    )

    expect(inicio.ingresosDelMes()).toBe(500)
  })

  it('pide a la API el mes de hoy completo', () => {
    expect(InicioDelPanel.mesDe(HOY)).toEqual({ desde: '2026-11-01', hasta: '2026-11-30' })
  })

  it('vacio: todo en cero mientras carga', () => {
    const inicio = InicioDelPanel.vacio(HOY)

    expect([inicio.porConfirmar(), inicio.citasDeHoy(), inicio.ingresosDelMes()]).toEqual([0, 0, 0])
    expect(inicio.loQueSigue(LAS_9)).toEqual([])
  })
})
