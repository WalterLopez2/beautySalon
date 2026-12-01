// Pruebas unitarias de la agenda del mes: que dias tienen citas, cuantas
// faltan confirmar y que rango hay que pedirle a la API. Logica pura.

import { describe, expect, it } from 'vitest'
import type { CitaDelPanelDTO } from '../../../../src/compartido/tipos/api.ts'
import { CitaDelPanel } from '../../../../src/duena/features/agenda/CitaDelPanel.ts'
import { MesDeLaAgenda, type DiaDeLaAgenda } from '../../../../src/duena/features/agenda/MesDeLaAgenda.ts'
import { citaDePrueba } from '../../../compartido/datosDePrueba.ts'

const HOY = '2026-11-18'

function mesCon(...citas: Partial<CitaDelPanelDTO>[]): MesDeLaAgenda {
  const delPanel = citas.map((cita, posicion) => CitaDelPanel.desdeDTO(citaDePrueba({ id: posicion + 1, ...cita })))
  return new MesDeLaAgenda(HOY, delPanel, HOY)
}

function dia(mes: MesDeLaAgenda, fecha: string): DiaDeLaAgenda {
  const encontrado = mes.semanas().flat().find((candidato) => candidato.fecha === fecha)
  if (!encontrado) throw new Error(`${fecha} no esta en el calendario`)
  return encontrado
}

describe('MesDeLaAgenda', () => {
  it('pide a la API las semanas completas que se ven, dentro del tope de 62 dias', () => {
    // Noviembre de 2026 se ve del lunes 26 de octubre al domingo 6 de diciembre.
    const { desde, hasta } = MesDeLaAgenda.rangoDe(HOY)

    expect({ desde, hasta }).toEqual({ desde: '2026-10-26', hasta: '2026-12-06' })
  })

  it('cuenta las citas de cada dia y cuantas faltan confirmar', () => {
    // Arrange: el 10 de noviembre, una de cada estado.
    const mes = mesCon(
      { fecha: '2026-11-10', estado: 'pendiente' },
      { fecha: '2026-11-10', estado: 'confirmada' },
      { fecha: '2026-11-10', estado: 'atendida' },
      { fecha: '2026-11-10', estado: 'cancelada' },
      { fecha: '2026-11-10', estado: 'vencida' },
    )

    // Act
    const diez = dia(mes, '2026-11-10')

    // Assert: las canceladas y vencidas ya no ocupan lugar en el dia.
    expect(diez.citas).toBe(3)
    expect(diez.porConfirmar).toBe(1)
  })

  it('un dia sin citas queda en cero', () => {
    expect(dia(mesCon({ fecha: '2026-11-10' }), '2026-11-11')).toMatchObject({ citas: 0, porConfirmar: 0 })
  })

  it('marca hoy y separa los dias de relleno de otros meses', () => {
    const mes = mesCon()

    expect(dia(mes, HOY).esHoy).toBe(true)
    expect(dia(mes, '2026-11-01')).toMatchObject({ delMes: true, numero: 1 })
    expect(dia(mes, '2026-10-26').delMes).toBe(false)
  })

  it('el resumen del mes no cuenta los dias de relleno', () => {
    // Arrange: una en noviembre y otra el 1 de diciembre (relleno al final).
    const mes = mesCon({ fecha: '2026-11-20', estado: 'pendiente' }, { fecha: '2026-12-01', estado: 'pendiente' })

    // Act y Assert
    expect(mes.resumen()).toEqual({ citas: 1, porConfirmar: 1 })
    expect(dia(mes, '2026-12-01').citas).toBe(1) // pero ese dia si muestra la suya
  })

  it('pasa al mes anterior y al siguiente', () => {
    expect(MesDeLaAgenda.mesAnterior(HOY)).toBe('2026-10-01')
    expect(MesDeLaAgenda.mesSiguiente(HOY)).toBe('2026-12-01')
  })
})
