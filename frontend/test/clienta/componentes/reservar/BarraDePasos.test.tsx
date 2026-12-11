// @vitest-environment jsdom
//
// Prueba de componente de la barra de pasos de la reserva: marca el actual y
// deja volver a los que ya se pueden abrir.

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BarraDePasos } from '../../../../src/clienta/componentes/reservar/BarraDePasos.tsx'
import type { PasoDeLaReserva } from '../../../../src/clienta/features/agendamiento/AvanceDeLaReserva.ts'

const ABIERTOS: readonly PasoDeLaReserva[] = ['servicio', 'dia', 'hora']

function dibujar(actual: PasoDeLaReserva = 'dia', onIr = vi.fn()) {
  render(<BarraDePasos actual={actual} puedeIrA={(paso) => ABIERTOS.includes(paso)} onIr={onIr} />)
  return onIr
}

const barra = () => screen.getByRole('list', { name: 'Pasos de la reserva' })

afterEach(cleanup)

describe('BarraDePasos', () => {
  it('muestra los cuatro pasos en orden', () => {
    dibujar()

    expect(within(barra()).getAllByRole('listitem').map((paso) => paso.textContent)).toEqual([
      '1Servicio',
      '2Dia',
      '3Hora',
      '4Tus datos',
    ])
  })

  it('marca el paso actual', () => {
    dibujar('dia')

    const actual = within(barra()).getAllByRole('listitem').find((paso) => paso.getAttribute('aria-current') === 'step')
    expect(actual?.textContent).toBe('2Dia')
  })

  it('tocar un paso que ya se puede abrir avisa a cual ir', () => {
    const onIr = dibujar('dia')

    fireEvent.click(screen.getByRole('button', { name: 'Paso 3: Hora' }))

    expect(onIr).toHaveBeenCalledWith('hora')
  })

  it('el paso actual y los que faltan no son botones', () => {
    dibujar('dia')

    expect(screen.queryByRole('button', { name: 'Paso 2: Dia' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Paso 4: Tus datos' })).toBeNull()
  })
})
