// @vitest-environment jsdom
//
// El paso de la reserva que se ve en pantalla: "Continuar" pasa al siguiente
// solo si el actual esta completo, y en la barra se puede volver a uno hecho.

import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { AvanceDeLaReserva } from '../../../src/clienta/features/agendamiento/AvanceDeLaReserva.ts'
import { PlazoDeReserva } from '../../../src/clienta/features/agendamiento/PlazoDeReserva.ts'
import { SolicitudDeCita } from '../../../src/clienta/features/agendamiento/SolicitudDeCita.ts'
import { usePasoDeLaReserva } from '../../../src/clienta/hooks/usePasoDeLaReserva.ts'
import { Servicio } from '../../../src/compartido/dominio/Servicio.ts'

const PLAZO = new PlazoDeReserva('2026-11-26', '2026-12-31', 24, [], 3)
const CORTE = new Servicio(1, 'Corte', '', 250, 45, 'Cabello')
const conDia = SolicitudDeCita.vacia().alternarServicio(CORTE, 3).conFecha('2026-12-15')

function abrir(solicitud: SolicitudDeCita) {
  return renderHook(({ solicitud }) => usePasoDeLaReserva(new AvanceDeLaReserva(solicitud, PLAZO)), {
    initialProps: { solicitud },
  })
}

afterEach(cleanup)

describe('usePasoDeLaReserva', () => {
  it('empieza en el paso del servicio', () => {
    expect(abrir(conDia).result.current.paso).toBe('servicio')
  })

  it('"Continuar" pasa al siguiente paso si el actual esta completo', () => {
    const { result } = abrir(conDia)

    act(() => result.current.continuar())
    expect(result.current.paso).toBe('dia')

    act(() => result.current.continuar())
    expect(result.current.paso).toBe('hora')
  })

  it('"Continuar" no avanza si al paso le falta algo', () => {
    const { result } = abrir(SolicitudDeCita.vacia())

    act(() => result.current.continuar())

    expect(result.current.paso).toBe('servicio')
  })

  it('si "Continuar" no pudo avanzar, no salta solo cuando el paso se completa', () => {
    const { result, rerender } = abrir(SolicitudDeCita.vacia())
    act(() => result.current.continuar())

    rerender({ solicitud: conDia })

    expect(result.current.paso).toBe('servicio')
  })

  it('tocar un paso que falta no lo deja pendiente para despues', () => {
    const { result, rerender } = abrir(conDia)
    act(() => result.current.ir('hora'))
    act(() => result.current.ir('datos'))

    rerender({ solicitud: conDia.conHora('10:00') })

    expect(result.current.paso).toBe('hora')
  })

  it('se puede ir a un paso hecho, no a uno que falta', () => {
    const { result } = abrir(conDia)

    act(() => result.current.ir('hora'))
    expect(result.current.paso).toBe('hora')

    act(() => result.current.ir('datos'))
    expect(result.current.paso).toBe('hora')

    act(() => result.current.ir('servicio'))
    expect(result.current.paso).toBe('servicio')
  })

  it('si la solicitud pierde algo, vuelve al paso que falta', () => {
    const { result, rerender } = abrir(conDia)
    act(() => result.current.ir('hora'))

    rerender({ solicitud: conDia.conFecha('') })

    expect(result.current.paso).toBe('dia')
  })

  it('volver a empezar lleva al primer paso', () => {
    const { result } = abrir(conDia)
    act(() => result.current.ir('hora'))

    act(() => result.current.reiniciar())

    expect(result.current.paso).toBe('servicio')
  })
})
