// @vitest-environment jsdom
//
// Prueba de componente del selector de tema del panel: Automatico, Claro u
// Oscuro. Al elegir, cambia el tema de toda la pagina (<html data-tema>) y lo
// recuerda en este equipo.
//
// Doble de prueba: el almacen es un fake en memoria y la raiz es un <html>
// propio, asi la prueba no toca el documento ni el localStorage reales.

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { SelectorDeTema } from '../../../src/duena/componentes/SelectorDeTema.tsx'
import type { Almacen } from '../../../src/duena/features/tema/PreferenciaDeTema.ts'

function almacenEnMemoria(inicial: Record<string, string> = {}): Almacen & { datos: Record<string, string> } {
  const datos = { ...inicial }
  return { datos, getItem: (clave) => datos[clave] ?? null, setItem: (clave, valor) => void (datos[clave] = valor) }
}

function dibujar(guardado: Record<string, string> = {}) {
  const almacen = almacenEnMemoria(guardado)
  const raiz = document.createElement('html')
  render(<SelectorDeTema almacen={almacen} raiz={raiz} />)
  return { almacen, raiz }
}

const opcion = (nombre: string) => screen.getByRole('button', { name: nombre })
const elegida = () => screen.getAllByRole('button').find((boton) => boton.getAttribute('aria-pressed') === 'true')?.textContent

afterEach(cleanup)

describe('SelectorDeTema', () => {
  it('ofrece Automatico, Claro y Oscuro, en un grupo con nombre', () => {
    dibujar()

    expect(screen.getByRole('group', { name: 'Tema del panel' })).toBeTruthy()
    expect(screen.getAllByRole('button').map((boton) => boton.textContent)).toEqual(['Automatico', 'Claro', 'Oscuro'])
  })

  it('la primera vez marca Automatico', () => {
    dibujar()

    expect(elegida()).toBe('Automatico')
  })

  it('marca lo que se eligio la vez anterior en este equipo', () => {
    dibujar({ 'tema-del-panel': 'oscuro' })

    expect(elegida()).toBe('Oscuro')
  })

  it('al elegir Oscuro cambia el tema y lo recuerda', () => {
    // Arrange
    const { almacen, raiz } = dibujar()

    // Act
    fireEvent.click(opcion('Oscuro'))

    // Assert
    expect(raiz.dataset.tema).toBe('oscuro')
    expect(almacen.datos['tema-del-panel']).toBe('oscuro')
    expect(elegida()).toBe('Oscuro')
  })

  it('al volver a Automatico manda otra vez el celular o la compu', () => {
    const { raiz } = dibujar({ 'tema-del-panel': 'claro' })

    fireEvent.click(opcion('Automatico'))

    expect(raiz.hasAttribute('data-tema')).toBe(false)
    expect(elegida()).toBe('Automatico')
  })
})
