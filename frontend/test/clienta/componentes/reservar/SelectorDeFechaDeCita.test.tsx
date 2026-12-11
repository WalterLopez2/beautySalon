// @vitest-environment jsdom
//
// Prueba de componente del calendario de reservas: lo que la clienta puede
// tocar y lo que el componente le avisa al formulario.
//
// Doble de prueba: `alElegir` es un spy (vi.fn). El calendario no guarda la
// fecha elegida, solo avisa; el spy registra si avisó y con que fecha.

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SelectorDeFechaDeCita } from '../../../../src/clienta/componentes/reservar/SelectorDeFechaDeCita.tsx'
import { PlazoDeReserva } from '../../../../src/clienta/features/agendamiento/PlazoDeReserva.ts'
import { HorarioDeAtencion } from '../../../../src/clienta/features/salon/HorarioDeAtencion.ts'

// Hoy es jueves 26 de noviembre de 2026; se puede agendar hasta el 31 de
// diciembre. Abre de lunes a sabado y la duena tomo libre el 24 de diciembre.
const plazo = new PlazoDeReserva('2026-11-26', '2026-12-31', 24, ['2026-12-24'], 3)
const horario = HorarioDeAtencion.desdeDTO(
  [1, 2, 3, 4, 5, 6].map((diaSemana) => ({ diaSemana, apertura: '09:00', cierre: '18:00' })),
)

function dibujarCalendario(fecha = '') {
  const alElegir = vi.fn()
  render(<SelectorDeFechaDeCita fecha={fecha} plazo={plazo} horario={horario} alElegir={alElegir} />)
  return alElegir
}

// Los dias se buscan por su nombre accesible, como los lee un lector de pantalla.
function dia(nombre: RegExp): HTMLButtonElement {
  return screen.getByRole('button', { name: nombre }) as HTMLButtonElement
}

afterEach(cleanup)

describe('SelectorDeFechaDeCita', () => {
  it('al tocar un dia disponible avisa la fecha elegida', () => {
    // Arrange
    const alElegir = dibujarCalendario()

    // Act
    fireEvent.click(dia(/^viernes, 27 de noviembre$/))

    // Assert: el spy registra una sola llamada, con la fecha en formato de la API.
    expect(alElegir).toHaveBeenCalledOnce()
    expect(alElegir).toHaveBeenCalledWith('2026-11-27')
  })

  it('un dia cerrado no se puede tocar y explica por que', () => {
    // Arrange
    const alElegir = dibujarCalendario()
    const domingo = dia(/^domingo, 29 de noviembre/)

    // Act
    fireEvent.click(domingo)

    // Assert
    expect(domingo.disabled).toBe(true)
    expect(domingo.getAttribute('aria-label')).toBe('domingo, 29 de noviembre, el salon esta cerrado')
    expect(alElegir).not.toHaveBeenCalled()
  })

  it('no deja volver a un mes pasado, pero si avanzar y ver los dias libres', () => {
    // Arrange
    const alElegir = dibujarCalendario()
    expect(dia(/^Mes anterior$/).disabled).toBe(true)

    // Act
    fireEvent.click(dia(/^Mes siguiente$/))

    // Assert
    expect(screen.getByText('diciembre de 2026')).toBeTruthy()
    const diaLibre = dia(/^jueves, 24 de diciembre/)
    expect(diaLibre.disabled).toBe(true)
    expect(diaLibre.getAttribute('aria-label')).toBe('jueves, 24 de diciembre, el salon no atiende ese dia')
    expect(alElegir).not.toHaveBeenCalled()
  })

  it('marca el dia elegido y lo repite en palabras', () => {
    // Act
    dibujarCalendario('2026-11-27')

    // Assert
    expect(dia(/^viernes, 27 de noviembre$/).getAttribute('aria-pressed')).toBe('true')
    expect(dia(/^sábado, 28 de noviembre$/).getAttribute('aria-pressed')).toBe('false')
    expect(screen.getByText('viernes, 27 de noviembre')).toBeTruthy()
  })
})
