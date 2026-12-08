// @vitest-environment jsdom
//
// Prueba de componente (el medio de la piramide): monta la vista real de la
// duena en un navegador simulado (jsdom) y comprueba que pantalla ve segun
// lo que responda el servidor sobre la sesion.
//
// Doble de prueba: `fetch` es un stub. Se reemplaza solo la red; todo lo
// demas es codigo real (hook useSesion, casos de uso, repositorio HTTP), asi
// que la prueba cubre el camino completo de la pantalla al pedido.

import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import VistaDuena from '../../src/duena/VistaDuena.tsx'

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
