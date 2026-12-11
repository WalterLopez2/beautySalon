// @vitest-environment jsdom
//
// El error que se arregla: con "Reservar" abierto, las horas de hoy que iban
// pasando se seguian ofreciendo hasta recargar la pagina.
//
// Dobles de prueba: un repositorio falso (stub) y temporizadores falsos
// (vi.useFakeTimers), que adelantan el reloj sin esperar de verdad.

import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AgendaDelDia } from '../../../src/clienta/features/agendamiento/AgendaDelDia.ts'
import type { RepositorioCitas } from '../../../src/clienta/features/agendamiento/repositorioCitas.ts'
import { useAgendaDelDia } from '../../../src/clienta/hooks/useAgendaDelDia.ts'
import { Servicio } from '../../../src/compartido/dominio/Servicio.ts'

const MINUTO = 60_000
const HOY = '2026-12-07'

const manicura = new Servicio(1, 'Manicura', '', 250, 60, 'Unas')

// Como el repositorio real: anota cuando llego la agenda.
const repositorio = {
  agendaDe: async (fecha: string) =>
    AgendaDelDia.desdeDTO(
      {
        fecha,
        abierto: true,
        apertura: '09:00',
        cierre: '12:00',
        intervaloMin: 30,
        ocupadas: [],
        noAntesDe: '10:00',
      },
      performance.now(),
    ),
} as unknown as RepositorioCitas

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'performance'] })
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('useAgendaDelDia', () => {
  it('con la pagina abierta, deja de ofrecer las horas de hoy que ya pasaron', async () => {
    const { result } = renderHook(() => useAgendaDelDia(HOY, manicura.duracionMin, repositorio))
    await act(async () => {}) // llega la respuesta del repositorio
    expect(result.current.horasDisponibles).toEqual(['10:00', '10:30', '11:00'])

    act(() => vi.advanceTimersByTime(31 * MINUTO))

    expect(result.current.horasDisponibles).toEqual(['11:00'])
  })

  it('sin servicios elegidos no ofrece horas', async () => {
    const { result } = renderHook(() => useAgendaDelDia(HOY, 0, repositorio))
    await act(async () => {})

    expect(result.current.horasDisponibles).toEqual([])
  })
})
