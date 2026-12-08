// Las horas de hoy que ya pasaron no se ofrecen, aunque la clienta deje la
// pagina abierta. El servidor dice desde que hora se puede reservar
// (`noAntesDe`) una sola vez, al cargar el dia; desde ahi esa marca avanza con
// el tiempo transcurrido, medido con el reloj del equipo (performance.now), que
// no salta si alguien le cambia la hora al celular.

import { describe, expect, it } from 'vitest'
import { AgendaDelDia } from '../../../../src/clienta/features/agendamiento/AgendaDelDia.ts'
import type { AgendaDelDiaDTO } from '../../../../src/compartido/tipos/api.ts'

const MINUTO = 60_000
const RECIBIDA_EN = 5_000 // instante (performance.now) en que llego la agenda
const UNA_HORA_DE_SERVICIO = 60

// Hoy abre de 9:00 a 12:00 con turnos cada 15 minutos; al cargar eran las 9:59.
const agendaDeHoy: AgendaDelDiaDTO = {
  fecha: '2026-12-07',
  abierto: true,
  apertura: '09:00',
  cierre: '12:00',
  intervaloMin: 15,
  ocupadas: [],
  noAntesDe: '10:00',
}

const horasDe = (dto: AgendaDelDiaDTO, ahora: number) =>
  AgendaDelDia.desdeDTO(dto, RECIBIDA_EN).horasDisponiblesPara(UNA_HORA_DE_SERVICIO, ahora)

describe('AgendaDelDia: horas de hoy que ya pasaron', () => {
  it('al cargar ofrece desde la hora que dijo el servidor', () => {
    expect(horasDe(agendaDeHoy, RECIBIDA_EN)).toEqual(['10:00', '10:15', '10:30', '10:45', '11:00'])
  })

  it('sin decir la hora actual, cuenta desde que llego la agenda', () => {
    const agenda = AgendaDelDia.desdeDTO(agendaDeHoy, RECIBIDA_EN)

    expect(agenda.horasDisponiblesPara(UNA_HORA_DE_SERVICIO)[0]).toBe('10:00')
  })

  it('con la pagina abierta, deja de ofrecer las horas que van pasando', () => {
    expect(horasDe(agendaDeHoy, RECIBIDA_EN + 30 * MINUTO)).toEqual(['10:30', '10:45', '11:00'])
  })

  it('justo al llegar una hora, todavia se ofrece', () => {
    expect(horasDe(agendaDeHoy, RECIBIDA_EN + 15 * MINUTO)[0]).toBe('10:15')
  })

  it('un instante despues, ya no: cada minuto empezado cuenta', () => {
    expect(horasDe(agendaDeHoy, RECIBIDA_EN + 15 * MINUTO + 1)[0]).toBe('10:30')
  })

  it('si el reloj se lee antes de que llegara la agenda, no ofrece horas pasadas', () => {
    expect(horasDe(agendaDeHoy, RECIBIDA_EN - 20 * MINUTO)[0]).toBe('10:00')
  })

  it('pasada la medianoche no queda ninguna hora de ese dia', () => {
    expect(horasDe(agendaDeHoy, RECIBIDA_EN + 24 * 60 * MINUTO)).toEqual([])
  })

  it('otro dia (sin noAntesDe) ofrece todo, pase el tiempo que pase', () => {
    const manana = { ...agendaDeHoy, fecha: '2026-12-08', noAntesDe: null }

    expect(horasDe(manana, RECIBIDA_EN + 5 * 60 * MINUTO)).toHaveLength(9)
  })
})
