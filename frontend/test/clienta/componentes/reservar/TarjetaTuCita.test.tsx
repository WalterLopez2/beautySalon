// @vitest-environment jsdom
//
// Prueba de componente de la tarjeta "Tu cita": va sumando lo elegido y tiene
// el boton para seguir (o para confirmar, en el ultimo paso).

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TarjetaTuCita } from '../../../../src/clienta/componentes/reservar/TarjetaTuCita.tsx'
import { SolicitudDeCita } from '../../../../src/clienta/features/agendamiento/SolicitudDeCita.ts'
import { Servicio } from '../../../../src/compartido/dominio/Servicio.ts'

const CORTE = new Servicio(1, 'Corte', '', 250, 45, 'Cabello')
const MANICURA = new Servicio(3, 'Manicura', '', 300, 60, 'Unas')
const conDos = SolicitudDeCita.vacia().alternarServicio(CORTE, 3).alternarServicio(MANICURA, 3)

interface Opciones {
  solicitud?: SolicitudDeCita
  continuar?: string | null
  puedeContinuar?: boolean
  enviando?: boolean
}

function dibujar({ solicitud = conDos, continuar = 'Continuar: elige el dia', puedeContinuar = true, enviando = false }: Opciones = {}) {
  const alContinuar = vi.fn()
  render(
    <form onSubmit={(evento) => evento.preventDefault()}>
      <TarjetaTuCita
        solicitud={solicitud}
        textoParaContinuar={continuar}
        puedeContinuar={puedeContinuar}
        enviando={enviando}
        alContinuar={alContinuar}
      />
    </form>,
  )
  return alContinuar
}

const tarjeta = () => screen.getByRole('region', { name: 'Tu cita' })

afterEach(cleanup)

describe('TarjetaTuCita', () => {
  it('sin servicios invita a elegirlos', () => {
    dibujar({ solicitud: SolicitudDeCita.vacia() })

    expect(within(tarjeta()).getByText('Elige tus servicios')).toBeTruthy()
  })

  it('muestra los servicios juntos, cuanto dura todo y el total', () => {
    dibujar()

    expect(within(tarjeta()).getByText('Corte + Manicura')).toBeTruthy()
    expect(within(tarjeta()).getByText('1 h 45 min')).toBeTruthy()
    expect(within(tarjeta()).getByText(/^L\s550\.00$/)).toBeTruthy()
  })

  it('el dia y la hora dicen "Por elegir" hasta que la clienta los elige', () => {
    dibujar()

    expect(within(tarjeta()).getAllByText('Por elegir')).toHaveLength(2)
  })

  it('con dia y hora muestra la fecha y el horario completo', () => {
    dibujar({ solicitud: conDos.conFecha('2026-12-15').conHora('10:00') })

    // La mayuscula inicial la pone el estilo (fecha-en-palabras), como en el resto de la pagina.
    expect(within(tarjeta()).getByText(/^martes, 15 de diciembre$/i)).toBeTruthy()
    expect(within(tarjeta()).getByText(/^10:00\sa\.\sm\.\s-\s11:45\sa\.\sm\.$/)).toBeTruthy()
  })

  it('"Continuar" avisa para pasar al siguiente paso', () => {
    const alContinuar = dibujar()

    fireEvent.click(within(tarjeta()).getByRole('button', { name: 'Continuar: elige el dia' }))

    expect(alContinuar).toHaveBeenCalled()
  })

  it('si al paso le falta algo, "Continuar" esta apagado', () => {
    dibujar({ solicitud: SolicitudDeCita.vacia(), puedeContinuar: false })

    expect((within(tarjeta()).getByRole('button', { name: 'Continuar: elige el dia' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('en el ultimo paso el boton confirma la cita (envia el formulario)', () => {
    dibujar({ continuar: null })

    const confirmar = within(tarjeta()).getByRole('button', { name: 'Confirmar mi cita' }) as HTMLButtonElement
    expect(confirmar.type).toBe('submit')
  })

  it('mientras se envia, el boton lo dice y no se puede tocar', () => {
    dibujar({ continuar: null, enviando: true })

    const confirmar = within(tarjeta()).getByRole('button', { name: 'Agendando...' }) as HTMLButtonElement
    expect(confirmar.disabled).toBe(true)
  })
})
