// @vitest-environment jsdom
//
// El servicio que la clienta pide desde una tarjeta de "Servicios" queda
// elegido en Reservar, aunque el formulario ya estuviera abierto.

import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { AgendarCita } from '../../../src/clienta/features/agendamiento/AgendarCita.ts'
import type { PlazoDeReserva } from '../../../src/clienta/features/agendamiento/PlazoDeReserva.ts'
import type { PedidoDeServicio } from '../../../src/clienta/features/agendamiento/PedidoDeServicio.ts'
import { useAgendamiento } from '../../../src/clienta/hooks/useAgendamiento.ts'
import { Servicio } from '../../../src/compartido/dominio/Servicio.ts'

const CORTE = new Servicio(1, 'Corte', '', 250, 45, 'Cabello')
const MANICURA = new Servicio(3, 'Manicura', '', 200, 45, 'Unas')
const PLAZO = {} as PlazoDeReserva
const CASO = {} as AgendarCita

function abrir(pedido: PedidoDeServicio | null) {
  return renderHook(({ pedido }) => useAgendamiento(PLAZO, CASO, pedido), { initialProps: { pedido } })
}

afterEach(cleanup)

describe('useAgendamiento con un servicio pedido', () => {
  it('sin pedido empieza sin servicio', () => {
    const { result } = abrir(null)

    expect(result.current.solicitud.servicio).toBeNull()
  })

  it('si el pedido llega antes de abrir el formulario, empieza con ese servicio', () => {
    const { result } = abrir({ servicio: MANICURA })

    expect(result.current.solicitud.servicio).toBe(MANICURA)
  })

  it('un pedido nuevo cambia el servicio y conserva el dia elegido', () => {
    const { result, rerender } = abrir(null)
    act(() => result.current.elegirFecha('2026-12-15'))

    rerender({ pedido: { servicio: CORTE } })

    expect(result.current.solicitud.servicio).toBe(CORTE)
    expect(result.current.solicitud.fecha).toBe('2026-12-15')
  })

  it('pedir otra vez el mismo servicio lo vuelve a elegir aunque la clienta lo haya cambiado', () => {
    const { result, rerender } = abrir({ servicio: CORTE })
    act(() => result.current.elegirServicio(MANICURA))

    rerender({ pedido: { servicio: CORTE } })

    expect(result.current.solicitud.servicio).toBe(CORTE)
  })

  it('el mismo pedido no pisa lo que la clienta cambio despues', () => {
    const pedido = { servicio: CORTE }
    const { result, rerender } = abrir(pedido)
    act(() => result.current.elegirServicio(MANICURA))

    rerender({ pedido })

    expect(result.current.solicitud.servicio).toBe(MANICURA)
  })
})
