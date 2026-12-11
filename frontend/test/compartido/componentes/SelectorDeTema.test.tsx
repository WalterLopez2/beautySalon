// @vitest-environment jsdom
//
// Prueba de componente del boton de tema (panel y pagina publica): un solo boton que muestra
// el tema actual (Automatico, Claro u Oscuro) y, al tocarlo, pasa al
// siguiente. Cambia el tema de toda la pagina (<html data-tema>) y lo recuerda
// en este equipo.
//
// Doble de prueba: el almacen es un fake en memoria y la raiz es un <html>
// propio, asi la prueba no toca el documento ni el localStorage reales.

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { SelectorDeTema } from '../../../src/compartido/componentes/SelectorDeTema.tsx'
import type { Almacen, LugarDelTema } from '../../../src/compartido/dominio/PreferenciaDeTema.ts'

function almacenEnMemoria(inicial: Record<string, string> = {}): Almacen & { datos: Record<string, string> } {
  const datos = { ...inicial }
  return { datos, getItem: (clave) => datos[clave] ?? null, setItem: (clave, valor) => void (datos[clave] = valor) }
}

function dibujar(guardado: Record<string, string> = {}, lugar: LugarDelTema = 'panel') {
  const almacen = almacenEnMemoria(guardado)
  const raiz = document.createElement('html')
  render(<SelectorDeTema lugar={lugar} almacen={almacen} raiz={raiz} />)
  return { almacen, raiz }
}

const boton = () => screen.getByRole('button', { name: /^Tema del panel/ })

afterEach(cleanup)

describe('SelectorDeTema', () => {
  it('es un solo boton', () => {
    dibujar()

    expect(screen.getAllByRole('button')).toHaveLength(1)
  })

  it('la primera vez muestra Automatico y dice a que cambia', () => {
    dibujar()

    expect(boton().textContent).toBe('Automatico')
    expect(boton().getAttribute('aria-label')).toBe('Tema del panel: Automatico. Cambiar a Claro')
    expect(boton().getAttribute('title')).toBe('Cambiar a Claro')
  })

  it('muestra lo que se eligio la vez anterior en este equipo', () => {
    dibujar({ 'tema-del-panel': 'oscuro' })

    expect(boton().textContent).toBe('Oscuro')
  })

  it('al tocarlo pasa al siguiente, lo aplica y lo recuerda', () => {
    // Arrange
    const { almacen, raiz } = dibujar()

    // Act
    fireEvent.click(boton())

    // Assert
    expect(boton().textContent).toBe('Claro')
    expect(raiz.dataset.tema).toBe('claro')
    expect(almacen.datos['tema-del-panel']).toBe('claro')
  })

  it('de Oscuro vuelve a Automatico: manda otra vez el celular o la compu', () => {
    const { raiz, almacen } = dibujar({ 'tema-del-panel': 'oscuro' })

    fireEvent.click(boton())

    expect(boton().textContent).toBe('Automatico')
    expect(raiz.hasAttribute('data-tema')).toBe(false)
    expect(almacen.datos['tema-del-panel']).toBe('automatico')
  })
})

describe('SelectorDeTema en la pagina publica', () => {
  const botonDeLaPagina = () => screen.getByRole('button', { name: /^Tema de la pagina/ })

  it('dice que es el tema de la pagina', () => {
    dibujar({}, 'pagina')

    expect(botonDeLaPagina().getAttribute('aria-label')).toBe('Tema de la pagina: Automatico. Cambiar a Claro')
  })

  it('lo recuerda aparte del panel', () => {
    const { almacen, raiz } = dibujar({ 'tema-del-panel': 'claro' }, 'pagina')

    fireEvent.click(botonDeLaPagina())

    expect(raiz.dataset.tema).toBe('claro')
    expect(almacen.datos['tema-de-la-pagina']).toBe('claro')
    expect(almacen.datos['tema-del-panel']).toBe('claro')
  })
})
