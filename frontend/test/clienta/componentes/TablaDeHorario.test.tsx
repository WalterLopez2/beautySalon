// @vitest-environment jsdom
//
// Prueba de componente del horario de atencion: los dias seguidos con las
// mismas horas van juntos y el tramo de hoy queda marcado para el lector de
// pantalla. Sin horario configurado no aparece.

import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { TablaDeHorario } from '../../../src/clienta/componentes/TablaDeHorario.tsx'
import { HorarioDeAtencion } from '../../../src/clienta/features/salon/HorarioDeAtencion.ts'

const horario = HorarioDeAtencion.desdeDTO([
  ...[1, 2, 3, 4, 5].map((diaSemana) => ({ diaSemana, apertura: '09:00', cierre: '18:00' })),
  { diaSemana: 6, apertura: '08:00', cierre: '13:00' },
])
const SABADO = '2026-11-28'

afterEach(cleanup)

// La hora formateada lleva espacios que no se cortan: se comparan como espacios.
function textoDe(fila: HTMLElement): string {
  return (fila.textContent ?? '').replace(/\s+/g, ' ')
}

function filas(): string[] {
  return within(screen.getByRole('list')).getAllByRole('listitem').map(textoDe)
}

describe('TablaDeHorario', () => {
  it('muestra los dias agrupados con sus horas', () => {
    // Act
    render(<TablaDeHorario horario={horario} hoy={SABADO} />)

    // Assert
    expect(screen.getByRole('heading', { name: 'Horario de atencion' })).toBeTruthy()
    expect(filas()).toEqual([
      'Lunes a viernes9:00 a. m. - 6:00 p. m.',
      'Sabado (hoy)8:00 a. m. - 1:00 p. m.',
      'DomingoCerrado',
    ])
  })

  it('marca el tramo de hoy con aria-current', () => {
    // Act
    render(<TablaDeHorario horario={horario} hoy={SABADO} />)

    // Assert
    const marcados = within(screen.getByRole('list'))
      .getAllByRole('listitem')
      .filter((fila) => fila.getAttribute('aria-current') === 'date')
    expect(marcados.map(textoDe)).toEqual(['Sabado (hoy)8:00 a. m. - 1:00 p. m.'])
  })

  it('sin horario configurado no muestra nada', () => {
    // Act
    const { container } = render(<TablaDeHorario horario={HorarioDeAtencion.desdeDTO([])} hoy={SABADO} />)

    // Assert
    expect(container.innerHTML).toBe('')
  })
})
