// @vitest-environment jsdom
//
// La clienta marca uno o varios servicios (hasta el maximo de la duena). El
// que pide desde una tarjeta de "Servicios" se suma a lo elegido, aunque el
// formulario ya estuviera abierto.

import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { AgendarCita } from '../../../src/clienta/features/agendamiento/AgendarCita.ts'
import type { PlazoDeReserva } from '../../../src/clienta/features/agendamiento/PlazoDeReserva.ts'
import type { PedidoDeServicio } from '../../../src/clienta/features/agendamiento/PedidoDeServicio.ts'
import { useAgendamiento } from '../../../src/clienta/hooks/useAgendamiento.ts'
import { Servicio } from '../../../src/compartido/dominio/Servicio.ts'

const CORTE = new Servicio(1, 'Corte', '', 250, 45, 'Cabello')
const MANICURA = new Servicio(3, 'Manicura', '', 200, 45, 'Unas')
const PEDICURE = new Servicio(4, 'Pedicure', '', 300, 60, 'Pedicure')
const PLAZO = { maxServiciosPorCita: 2 } as PlazoDeReserva
const CASO = {} as AgendarCita

function abrir(pedido: PedidoDeServicio | null) {
  return renderHook(({ pedido }) => useAgendamiento(PLAZO, CASO, pedido), { initialProps: { pedido } })
}

afterEach(cleanup)

const elegidos = (result: { current: ReturnType<typeof useAgendamiento> }) => result.current.solicitud.servicios

describe('useAgendamiento: varios servicios', () => {
  it('marcar agrega el servicio y volver a marcarlo lo quita', () => {
    const { result } = abrir(null)

    act(() => result.current.alternarServicio(CORTE))
    act(() => result.current.alternarServicio(MANICURA))
    expect(elegidos(result)).toEqual([CORTE, MANICURA])

    act(() => result.current.alternarServicio(CORTE))
    expect(elegidos(result)).toEqual([MANICURA])
  })

  it('respeta el maximo de servicios que puso la duena', () => {
    const { result } = abrir(null)

    act(() => result.current.alternarServicio(CORTE))
    act(() => result.current.alternarServicio(MANICURA))
    act(() => result.current.alternarServicio(PEDICURE))

    expect(elegidos(result)).toEqual([CORTE, MANICURA])
  })
})

describe('useAgendamiento con un servicio pedido', () => {
  it('sin pedido empieza sin servicios', () => {
    const { result } = abrir(null)

    expect(elegidos(result)).toEqual([])
  })

  it('si el pedido llega antes de abrir el formulario, empieza con ese servicio', () => {
    const { result } = abrir({ servicio: MANICURA })

    expect(elegidos(result)).toEqual([MANICURA])
  })

  it('un pedido nuevo se suma a lo elegido y conserva el dia', () => {
    const { result, rerender } = abrir(null)
    act(() => result.current.alternarServicio(MANICURA))
    act(() => result.current.elegirFecha('2026-12-15'))

    rerender({ pedido: { servicio: CORTE } })

    expect(elegidos(result)).toEqual([MANICURA, CORTE])
    expect(result.current.solicitud.fecha).toBe('2026-12-15')
  })

  it('pedir un servicio que ya estaba elegido no lo quita', () => {
    const { result, rerender } = abrir(null)
    act(() => result.current.alternarServicio(CORTE))

    rerender({ pedido: { servicio: CORTE } })

    expect(elegidos(result)).toEqual([CORTE])
  })

  it('pedir otra vez un servicio que la clienta quito lo vuelve a agregar', () => {
    const { result, rerender } = abrir({ servicio: CORTE })
    act(() => result.current.alternarServicio(CORTE))

    rerender({ pedido: { servicio: CORTE } })

    expect(elegidos(result)).toEqual([CORTE])
  })

  it('el mismo pedido no pisa lo que la clienta cambio despues', () => {
    const pedido = { servicio: CORTE }
    const { result, rerender } = abrir(pedido)
    act(() => result.current.alternarServicio(CORTE))

    rerender({ pedido })

    expect(elegidos(result)).toEqual([])
  })
})
