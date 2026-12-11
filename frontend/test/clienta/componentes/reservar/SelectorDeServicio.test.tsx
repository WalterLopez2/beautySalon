// @vitest-environment jsdom
//
// Prueba de componente del paso "Elige tu servicio": una casilla por
// servicio, agrupados por categoria y con filtro, hasta el maximo que puso la
// duena.

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SelectorDeServicio } from '../../../../src/clienta/componentes/reservar/SelectorDeServicio.tsx'
import { CatalogoServicios } from '../../../../src/compartido/dominio/CatalogoServicios.ts'
import { Servicio } from '../../../../src/compartido/dominio/Servicio.ts'

const CORTE = new Servicio(1, 'Corte', '', 250, 45, 'Cabello')
const MANICURA = new Servicio(3, 'Manicura', '', 200, 45, 'Unas')
const PEDICURE = new Servicio(4, 'Pedicure', '', 300, 60, 'Unas')
const CATALOGO = new CatalogoServicios([CORTE, MANICURA, PEDICURE])

function dibujar(elegidos: Servicio[], maximo: number, alAlternar = vi.fn()) {
  render(<SelectorDeServicio catalogo={CATALOGO} elegidos={elegidos} maximo={maximo} alAlternar={alAlternar} />)
  return alAlternar
}

const casilla = (nombre: string) => screen.getByRole('checkbox', { name: new RegExp(`^${nombre}`) }) as HTMLInputElement

afterEach(cleanup)

describe('SelectorDeServicio', () => {
  it('una casilla por servicio, marcadas las elegidas', () => {
    dibujar([MANICURA], 3)

    expect(screen.getAllByRole('checkbox')).toHaveLength(3)
    expect(casilla('Manicura').checked).toBe(true)
    expect(casilla('Corte').checked).toBe(false)
  })

  it('marcar una casilla avisa que servicio se toco', () => {
    const alAlternar = dibujar([], 3)

    fireEvent.click(casilla('Pedicure'))

    expect(alAlternar).toHaveBeenCalledWith(PEDICURE)
  })

  it('dice cuantos servicios se pueden juntar', () => {
    dibujar([], 3)

    expect(screen.getByText('Puedes elegir hasta 3 servicios.')).toBeTruthy()
  })

  it('con un maximo de uno lo dice en singular', () => {
    dibujar([], 1)

    expect(screen.getByText('Elige un servicio.')).toBeTruthy()
  })

  it('agrupa por categoria y dice cuantos servicios tiene cada una', () => {
    dibujar([], 3)

    const unas = screen.getByRole('group', { name: 'Unas' })
    expect(within(unas).getByText('2 servicios')).toBeTruthy()
    expect(within(unas).getAllByRole('checkbox')).toHaveLength(2)
  })

  it('al filtrar por una categoria solo quedan sus servicios', () => {
    dibujar([], 3)

    fireEvent.click(screen.getByRole('button', { name: 'Cabello' }))

    expect(screen.getAllByRole('checkbox')).toHaveLength(1)
    expect(casilla('Corte')).toBeTruthy()
  })

  it('al llegar al maximo apaga las que faltan, pero deja quitar las elegidas', () => {
    dibujar([CORTE, MANICURA], 2)

    expect(casilla('Pedicure').disabled).toBe(true)
    expect(casilla('Corte').disabled).toBe(false)
  })
})
