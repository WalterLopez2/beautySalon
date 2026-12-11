// Pruebas unitarias del avance de la reserva, un paso a la vez: que paso esta
// completo, a cual se puede ir y cual se muestra. Logica pura: no necesita dobles.

import { describe, expect, it } from 'vitest'
import {
  AvanceDeLaReserva,
  PASOS_DE_LA_RESERVA,
} from '../../../../src/clienta/features/agendamiento/AvanceDeLaReserva.ts'
import { DatosDeContacto } from '../../../../src/clienta/features/agendamiento/DatosDeContacto.ts'
import { PlazoDeReserva } from '../../../../src/clienta/features/agendamiento/PlazoDeReserva.ts'
import { SolicitudDeCita } from '../../../../src/clienta/features/agendamiento/SolicitudDeCita.ts'
import { Servicio } from '../../../../src/compartido/dominio/Servicio.ts'

const PLAZO = new PlazoDeReserva('2026-11-26', '2026-12-31', 24, ['2026-12-24'], 3)
const CORTE = new Servicio(1, 'Corte', '', 250, 45, 'Cabello')
const CONTACTO = DatosDeContacto.vacios().con({ nombre: 'Ana Lopez', telefono: '9988-7766' })

const vacia = SolicitudDeCita.vacia()
const conServicio = vacia.alternarServicio(CORTE, 3)
const conDia = conServicio.conFecha('2026-12-15')
const conHora = conDia.conHora('10:00')
const completa = conHora.conContacto(CONTACTO)

const avance = (solicitud: SolicitudDeCita) => new AvanceDeLaReserva(solicitud, PLAZO)

describe('AvanceDeLaReserva', () => {
  it('los pasos van en orden, cada uno con su titulo y su boton para seguir', () => {
    expect(PASOS_DE_LA_RESERVA.map(({ id, titulo, continuar }) => [id, titulo, continuar])).toEqual([
      ['servicio', 'Servicio', 'Continuar: elige el dia'],
      ['dia', 'Dia', 'Continuar: elige la hora'],
      ['hora', 'Hora', 'Continuar: tus datos'],
      ['datos', 'Tus datos', null],
    ])
  })

  it('cada paso esta completo con su parte de la solicitud', () => {
    expect(avance(vacia).estaCompleto('servicio')).toBe(false)
    expect(avance(conServicio).estaCompleto('servicio')).toBe(true)
    expect(avance(conServicio).estaCompleto('dia')).toBe(false)
    expect(avance(conDia).estaCompleto('dia')).toBe(true)
    expect(avance(conDia).estaCompleto('hora')).toBe(false)
    expect(avance(conHora).estaCompleto('hora')).toBe(true)
    expect(avance(conHora).estaCompleto('datos')).toBe(false)
    expect(avance(completa).estaCompleto('datos')).toBe(true)
  })

  it('un dia fuera del plazo no completa el paso del dia', () => {
    expect(avance(conServicio.conFecha('2026-12-24')).estaCompleto('dia')).toBe(false)
    expect(avance(conServicio.conFecha('2027-01-05')).estaCompleto('dia')).toBe(false)
  })

  it('solo se puede ir a un paso si los anteriores estan completos', () => {
    expect(avance(vacia).puedeIrA('servicio')).toBe(true)
    expect(avance(vacia).puedeIrA('dia')).toBe(false)
    expect(avance(conServicio).puedeIrA('dia')).toBe(true)
    expect(avance(conServicio).puedeIrA('hora')).toBe(false)
    expect(avance(conDia).puedeIrA('hora')).toBe(true)
    expect(avance(conDia).puedeIrA('datos')).toBe(false)
    expect(avance(conHora).puedeIrA('datos')).toBe(true)
  })

  it('muestra el paso elegido si se puede ir a el', () => {
    expect(avance(conHora).pasoEnPantalla('datos')).toBe('datos')
    expect(avance(conHora).pasoEnPantalla('servicio')).toBe('servicio')
  })

  it('si el paso elegido ya no se puede, vuelve al primero que falta', () => {
    // Por ejemplo: la hora se perdio porque otra clienta la tomo.
    expect(avance(conDia).pasoEnPantalla('datos')).toBe('hora')
    expect(avance(vacia).pasoEnPantalla('hora')).toBe('servicio')
  })

  it('sabe cual paso sigue', () => {
    expect(AvanceDeLaReserva.siguiente('servicio')).toBe('dia')
    expect(AvanceDeLaReserva.siguiente('hora')).toBe('datos')
    expect(AvanceDeLaReserva.siguiente('datos')).toBeNull()
  })
})
