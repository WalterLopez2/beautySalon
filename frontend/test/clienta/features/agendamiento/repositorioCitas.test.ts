// El repositorio anota cuando llego la agenda, para que la agenda sepa
// cuanto tiempo paso desde lo que dijo el servidor.
//
// Dobles de prueba: `http` es un stub; `medir` es un reloj falso.

import { describe, expect, it } from 'vitest'
import { RepositorioCitasHttp } from '../../../../src/clienta/features/agendamiento/repositorioCitas.ts'
import type { Http } from '../../../../src/compartido/http/clienteHttp.ts'

const MINUTO = 60_000

describe('RepositorioCitasHttp.agendaDe', () => {
  it('la agenda cuenta el tiempo desde que llego, con el reloj que se le da', async () => {
    const http = {
      obtener: async () => ({
        fecha: '2026-12-07',
        abierto: true,
        apertura: '09:00',
        cierre: '12:00',
        intervaloMin: 30,
        ocupadas: [],
        noAntesDe: '10:00',
      }),
    } as unknown as Http
    const repositorio = new RepositorioCitasHttp(http, () => 8 * MINUTO)

    const agenda = await repositorio.agendaDe('2026-12-07')

    expect(agenda.horasDisponiblesPara(60, 8 * MINUTO)[0]).toBe('10:00')
    expect(agenda.horasDisponiblesPara(60, 38 * MINUTO)[0]).toBe('10:30')
  })
})
