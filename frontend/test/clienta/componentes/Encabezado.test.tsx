// @vitest-environment jsdom
//
// Prueba de componente del encabezado de la pagina publica: la clienta puede
// elegir el tema (Automatico, Claro u Oscuro) desde ahi, como la duena en su panel.

import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { Encabezado } from '../../../src/clienta/componentes/Encabezado.tsx'

afterEach(cleanup)

describe('Encabezado', () => {
  it('tiene el boton de tema de la pagina', () => {
    render(<Encabezado marca="Delmy Beauty Studio" logo={null} />)

    expect(screen.getByRole('button', { name: /^Tema de la pagina: / })).toBeTruthy()
  })
})
