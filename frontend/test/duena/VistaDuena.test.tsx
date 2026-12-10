// @vitest-environment jsdom
//
// Prueba de componente (el medio de la piramide): monta la vista real de la
// duena en un navegador simulado (jsdom) y comprueba que pantalla ve segun
// lo que responda el servidor sobre la sesion.
//
// Doble de prueba: `fetch` es un stub. Se reemplaza solo la red; todo lo
// demas es codigo real (hook useSesion, casos de uso, repositorio HTTP), asi
// que la prueba cubre el camino completo de la pantalla al pedido.

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { formatearLempiras } from '../../src/compartido/utils/formato.ts'
import VistaDuena from '../../src/duena/VistaDuena.tsx'
import { citaDePrueba } from '../compartido/datosDePrueba.ts'

const SESION_VALIDA = { nombre: 'Delmy', expiraEn: '2030-01-01T00:00:00Z' }

function respuestaJson(cuerpo: unknown, estado = 200): Response {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { 'Content-Type': 'application/json' },
  })
}

// El servidor contesta la sesion como le digamos; el resto del panel (agenda,
// solicitudes) recibe listas vacias para que la prueba no dependa de el.
function servidorQueResponde(sesion: () => Promise<Response>): void {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => (url.endsWith('/panel/sesion') ? sesion() : respuestaJson([]))),
  )
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('VistaDuena: pantalla segun la sesion', () => {
  it('mientras el servidor no contesta, muestra que esta verificando y nada del panel', () => {
    // Arrange: una respuesta que nunca llega.
    servidorQueResponde(() => new Promise<Response>(() => {}))

    // Act
    render(<VistaDuena />)

    // Assert
    expect(screen.getByRole('status').textContent).toBe('Verificando tu sesion...')
    expect(screen.queryByText('Mi panel')).toBeNull()
  })

  it('si el servidor rechaza la sesion, muestra el login y nunca el panel', async () => {
    // Arrange: 401 = no hay sesion valida.
    servidorQueResponde(async () => respuestaJson({ error: 'Sin sesion' }, 401))

    // Act
    render(<VistaDuena />)

    // Assert
    expect(await screen.findByRole('heading', { name: 'Panel del salon' })).toBeTruthy()
    expect(screen.getByLabelText('Usuario')).toBeTruthy()
    expect(screen.queryByText('Mi panel')).toBeNull()
    // El tema tambien se elige desde el login.
    expect(screen.getByRole('button', { name: /^Tema del panel/ })).toBeTruthy()
  })

  it('si el servidor acepta la sesion, muestra el panel con el nombre de la duena', async () => {
    // Arrange
    servidorQueResponde(async () => respuestaJson(SESION_VALIDA))

    // Act
    render(<VistaDuena />)

    // Assert
    expect(await screen.findByText('Hola, Delmy')).toBeTruthy()
    expect(screen.getByText('Mi panel')).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Panel del salon' })).toBeNull()
    // Junto a "Cerrar sesion", para cambiar el tema sin salir del panel.
    expect(screen.getByRole('button', { name: /^Tema del panel/ })).toBeTruthy()
  })

  it('sin conexion no entra al panel: muestra el login con un aviso', async () => {
    // Arrange: fetch falla como cuando no hay internet.
    servidorQueResponde(async () => {
      throw new TypeError('Failed to fetch')
    })

    // Act
    render(<VistaDuena />)

    // Assert
    expect(await screen.findByRole('heading', { name: 'Panel del salon' })).toBeTruthy()
    expect(screen.getByRole('status').textContent).not.toBe('')
    expect(screen.queryByText('Mi panel')).toBeNull()
  })
})

describe('VistaDuena: inicio del panel', () => {
  // Hoy es jueves 26 de noviembre de 2026, a las 9 de la manana.
  function servidorConCitas(): void {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 10, 26, 9, 0))
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.endsWith('/panel/sesion')) return respuestaJson(SESION_VALIDA)
        if (url.endsWith('/panel/citas/pendientes')) {
          return respuestaJson([citaDePrueba({ id: 9, estado: 'pendiente', fecha: '2026-12-03' })])
        }
        if (url.includes('/panel/citas?')) {
          return respuestaJson([
            citaDePrueba({ id: 1, inicio: '10:00', estado: 'confirmada', servicioNombre: 'Manicure' }),
            citaDePrueba({ id: 2, inicio: '15:00', estado: 'pendiente', nombreEscrito: 'Ana' }),
            citaDePrueba({ id: 3, fecha: '2026-11-20', estado: 'atendida', precio: 500 }),
          ])
        }
        return respuestaJson([])
      }),
    )
  }

  it('al entrar abre en Inicio, con lo pendiente, lo de hoy y lo del mes', async () => {
    servidorConCitas()

    render(<VistaDuena />)

    expect(await screen.findByRole('heading', { name: 'Inicio' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Inicio' }).getAttribute('aria-current')).toBe('page')
    expect(await screen.findByRole('button', { name: '1 por confirmar' })).toBeTruthy()
    expect(screen.getByRole('button', { name: '2 citas hoy' })).toBeTruthy()
    expect(screen.getByRole('button', { name: `${formatearLempiras(500)} este mes` })).toBeTruthy()

    const queSigue = within(screen.getByRole('list', { name: 'Lo que sigue hoy' })).getAllByRole('listitem')
    expect(queSigue).toHaveLength(2)
    expect(queSigue[0]?.textContent).toContain('Manicure')
    expect(queSigue[1]?.textContent).toContain('Ana')
  })

  it('tocar "por confirmar" lleva a la agenda', async () => {
    servidorConCitas()
    render(<VistaDuena />)

    fireEvent.click(await screen.findByRole('button', { name: '1 por confirmar' }))

    expect(await screen.findByRole('heading', { name: 'Agenda' })).toBeTruthy()
  })

  it('tocar "este mes" lleva a ingresos', async () => {
    servidorConCitas()
    render(<VistaDuena />)

    fireEvent.click(await screen.findByRole('button', { name: `${formatearLempiras(500)} este mes` }))

    expect(await screen.findByRole('heading', { name: 'Ingresos' })).toBeTruthy()
  })

  it('sin citas por delante, lo dice en vez de una lista vacia', async () => {
    servidorConCitas()
    vi.setSystemTime(new Date(2026, 10, 26, 20, 0))
    render(<VistaDuena />)

    expect(await screen.findByText('No quedan citas por hoy.')).toBeTruthy()
  })
})
