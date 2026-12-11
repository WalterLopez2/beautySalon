// @vitest-environment jsdom
//
// Prueba de componente del encabezado de la pagina publica: la clienta puede
// elegir el tema (Automatico, Claro u Oscuro) desde ahi, como la duena en su
// panel, y el menu marca la seccion donde esta.

import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { Encabezado } from '../../../src/clienta/componentes/Encabezado.tsx'

afterEach(cleanup)

describe('Encabezado', () => {
  it('tiene el boton de tema de la pagina', () => {
    render(<Encabezado marca="Delmy Beauty Studio" logo={null} seccionActual={null} />)

    expect(screen.getByRole('button', { name: /^Tema de la pagina: / })).toBeTruthy()
  })

  it('marca en el menu la seccion donde esta la clienta', () => {
    render(<Encabezado marca="Delmy Beauty Studio" logo={null} seccionActual="reservar" />)

    const enlace = (nombre: string) => screen.getByRole('link', { name: nombre })
    expect(enlace('Reservar').getAttribute('aria-current')).toBe('location')
    expect(enlace('Servicios').hasAttribute('aria-current')).toBe(false)
    expect(enlace('Mis citas').hasAttribute('aria-current')).toBe(false)
  })

  it('arriba de todo, en la portada, no marca ninguna', () => {
    render(<Encabezado marca="Delmy Beauty Studio" logo={null} seccionActual={null} />)

    expect(screen.queryByRole('link', { current: 'location' })).toBeNull()
  })
})
