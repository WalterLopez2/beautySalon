// @vitest-environment jsdom
//
// Prueba de componente de la portada: "Abierto ahora" o "Cerrado ahora" debe
// cambiar solo, sin recargar, si la clienta deja la pagina abierta.
//
// Doble de prueba: temporizadores falsos (vi.useFakeTimers). Adelantan el
// reloj de la prueba sin esperar de verdad.

import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Portada } from '../../../src/clienta/componentes/Portada.tsx'
import { Salon } from '../../../src/clienta/features/salon/Salon.ts'

const MINUTO = 60_000

// La pagina se cargo el martes 1 de diciembre de 2026 a las 17:58 en
// Tegucigalpa. El martes y el miercoles abre de 9:00 a 18:00.
const salon = Salon.desdeDTO({
  informacion: null,
  reservas: {
    hoy: '2026-12-01',
    ahora: '17:58',
    ultimaFecha: '2026-12-31',
    horasParaConfirmar: 2,
    diasLibres: [],
    zonaHoraria: 'America/Tegucigalpa',
    maxServiciosPorCita: 3,
  },
  diasDeAtencion: [
    { diaSemana: 2, apertura: '09:00', cierre: '18:00' },
    { diaSemana: 3, apertura: '09:00', cierre: '18:00' },
  ],
  preguntas: [],
  versionDelLogo: null,
})

function dibujarPortada() {
  render(<Portada salonEnPantalla={{ salon, cargando: false, error: null, recargar: () => {} }} />)
}

function pasan(milisegundos: number) {
  act(() => vi.advanceTimersByTime(milisegundos))
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'performance', 'Date'] })
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('Portada: abierto o cerrado ahora', () => {
  it('al cargar muestra lo que dice la hora del salon', () => {
    dibujarPortada()

    expect(screen.getByText(/^Abierto ahora/)).toBeTruthy()
  })

  it('con la pagina abierta, pasa a cerrado cuando llega la hora de cerrar', () => {
    // Arrange
    dibujarPortada()

    // Act: de las 17:58 a las 18:00.
    pasan(2 * MINUTO)

    // Assert
    expect(screen.queryByText(/^Abierto ahora/)).toBeNull()
    expect(screen.getByText(/^Cerrado ahora · abrimos el miercoles/)).toBeTruthy()
  })

  it('cuenta el tiempo desde que se abrio la pagina, no desde que se abrio el navegador', () => {
    // Arrange: el navegador llevaba una hora abierto antes de entrar a la pagina.
    pasan(60 * MINUTO)
    dibujarPortada()

    // Act: de las 17:58 a las 17:59.
    pasan(1 * MINUTO)

    // Assert
    expect(screen.getByText(/^Abierto ahora/)).toBeTruthy()
  })

  it('pasada la medianoche, el miercoles ya es hoy', () => {
    // Arrange
    dibujarPortada()

    // Act: de las 17:58 a las 00:00 pasan 6 horas y 2 minutos.
    pasan(362 * MINUTO)

    // Assert
    expect(screen.getByText(/^Cerrado ahora · abrimos hoy/)).toBeTruthy()
  })

  it('al volver a la pestana se pone al dia enseguida, sin esperar al reloj', () => {
    // Arrange: el navegador frena los temporizadores de una pestana escondida;
    // aqui pasan dos minutos sin que ninguno avise.
    dibujarPortada()
    vi.spyOn(performance, 'now').mockReturnValue(performance.now() + 2 * MINUTO)

    // Act
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'))
    })

    // Assert
    expect(screen.getByText(/^Cerrado ahora/)).toBeTruthy()
  })
})
