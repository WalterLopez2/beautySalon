// @vitest-environment jsdom
//
// Prueba de componente de la seccion "Servicios": cada categoria con cuantos
// servicios tiene, cada servicio en su tarjeta y "Reservar" en cada una, que
// lleva a Reservar con ese servicio ya elegido.

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SeccionServicios } from '../../../../src/clienta/componentes/servicios/SeccionServicios.tsx'
import { CatalogoServicios } from '../../../../src/compartido/dominio/CatalogoServicios.ts'
import { Servicio } from '../../../../src/compartido/dominio/Servicio.ts'

const CORTE = new Servicio(1, 'Corte', 'Incluye lavado y secado.', 250, 45, 'Cabello')
const ONDAS = new Servicio(2, 'Ondas', '', 350, 60, 'Cabello')
const MANICURA = new Servicio(3, 'Manicura', 'Limpieza y forma.', 200, 45, 'Unas')

function dibujar(alReservar = vi.fn()) {
  render(
    <SeccionServicios
      catalogoEnPantalla={{
        catalogo: new CatalogoServicios([CORTE, ONDAS, MANICURA]),
        cargando: false,
        error: null,
        recargar: () => {},
      }}
      alReservar={alReservar}
    />,
  )
  return alReservar
}

const grupo = (categoria: string) => screen.getByRole('region', { name: categoria })
const tarjeta = (nombre: string) => screen.getByRole('article', { name: nombre })

afterEach(cleanup)

describe('SeccionServicios', () => {
  it('cada categoria dice cuantos servicios tiene, en singular si es uno', () => {
    dibujar()

    expect(within(grupo('Cabello')).getByText('2 servicios')).toBeTruthy()
    expect(within(grupo('Unas')).getByText('1 servicio')).toBeTruthy()
  })

  it('cada servicio va en su tarjeta con nombre, precio, duracion y descripcion', () => {
    dibujar()

    const corte = within(tarjeta('Corte'))
    expect(corte.getByRole('heading', { name: 'Corte' })).toBeTruthy()
    expect(corte.getByText(/^L\s250\.00$/)).toBeTruthy()
    expect(corte.getByText('45 min')).toBeTruthy()
    expect(corte.getByText('Incluye lavado y secado.')).toBeTruthy()
  })

  it('un servicio sin descripcion no deja un parrafo vacio', () => {
    dibujar()

    expect(tarjeta('Ondas').querySelector('p')).toBeNull()
  })

  it('"Reservar" lleva a la seccion Reservar y avisa que servicio eligio', () => {
    const alReservar = dibujar()

    const enlace = within(tarjeta('Manicura')).getByRole('link', { name: 'Reservar Manicura' })
    expect(enlace.getAttribute('href')).toBe('#reservar')

    fireEvent.click(enlace)
    expect(alReservar).toHaveBeenCalledWith(MANICURA)
  })

  it('al filtrar por una categoria solo quedan sus tarjetas', () => {
    dibujar()

    fireEvent.click(screen.getByRole('button', { name: 'Unas' }))

    expect(screen.queryByRole('article', { name: 'Corte' })).toBeNull()
    expect(tarjeta('Manicura')).toBeTruthy()
  })
})
