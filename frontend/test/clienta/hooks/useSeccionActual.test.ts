// @vitest-environment jsdom
//
// Que seccion de la pagina esta mirando la clienta, para marcarla en el menu.
// El navegador avisa con un IntersectionObserver cuando una seccion entra o
// sale de la franja del medio de la pantalla.
//
// Doble de prueba: un IntersectionObserver falso que la prueba dispara a mano.

import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useSeccionActual } from '../../../src/clienta/hooks/useSeccionActual.ts'

class ObservadorFalso {
  static ultimo: ObservadorFalso | null = null
  readonly observados: Element[] = []
  desconectado = false
  readonly avisar: IntersectionObserverCallback
  constructor(avisar: IntersectionObserverCallback) {
    this.avisar = avisar
    ObservadorFalso.ultimo = this
  }
  observe(elemento: Element) {
    this.observados.push(elemento)
  }
  disconnect() {
    this.desconectado = true
  }
}

const IDS = ['servicios', 'reservar', 'mis-citas'] as const

function avisar(cambios: Record<string, boolean>) {
  const observador = ObservadorFalso.ultimo!
  const entradas = Object.entries(cambios).map(
    ([id, visible]) => ({ target: document.getElementById(id), isIntersecting: visible }) as unknown as IntersectionObserverEntry,
  )
  act(() => observador.avisar(entradas, observador as unknown as IntersectionObserver))
}

beforeEach(() => {
  for (const id of IDS) {
    const seccion = document.createElement('section')
    seccion.id = id
    document.body.append(seccion)
  }
  vi.stubGlobal('IntersectionObserver', ObservadorFalso)
})

afterEach(() => {
  cleanup()
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
})

describe('useSeccionActual', () => {
  it('al principio no hay ninguna: la clienta esta en la portada', () => {
    const { result } = renderHook(() => useSeccionActual(IDS))

    expect(result.current).toBeNull()
  })

  it('observa todas las secciones del menu', () => {
    renderHook(() => useSeccionActual(IDS))

    expect(ObservadorFalso.ultimo!.observados.map((seccion) => seccion.id)).toEqual([...IDS])
  })

  it('marca la seccion que entra a la pantalla y suelta la que sale', () => {
    const { result } = renderHook(() => useSeccionActual(IDS))

    avisar({ servicios: true })
    expect(result.current).toBe('servicios')

    avisar({ servicios: false, reservar: true })
    expect(result.current).toBe('reservar')

    avisar({ reservar: false })
    expect(result.current).toBeNull()
  })

  it('si se ven dos a la vez, gana la que va primero en la pagina', () => {
    const { result } = renderHook(() => useSeccionActual(IDS))

    // El aviso trae primero la de mas abajo: el orden de la pagina manda igual.
    avisar({ reservar: true, 'mis-citas': true })

    expect(result.current).toBe('reservar')
  })

  it('una seccion sigue marcada aunque llegue el aviso de otra', () => {
    const { result } = renderHook(() => useSeccionActual(IDS))

    avisar({ reservar: true })
    avisar({ 'mis-citas': true })

    expect(result.current).toBe('reservar')
  })

  it('una seccion que no esta en la pagina no rompe nada', () => {
    document.getElementById('mis-citas')!.remove()

    renderHook(() => useSeccionActual(IDS))

    expect(ObservadorFalso.ultimo!.observados.map((seccion) => seccion.id)).toEqual(['servicios', 'reservar'])
  })

  it('al salir de la pagina deja de observar', () => {
    const { unmount } = renderHook(() => useSeccionActual(IDS))

    unmount()

    expect(ObservadorFalso.ultimo!.desconectado).toBe(true)
  })

  it('en un navegador sin IntersectionObserver no marca ninguna, sin errores', () => {
    vi.stubGlobal('IntersectionObserver', undefined)

    const { result } = renderHook(() => useSeccionActual(IDS))

    expect(result.current).toBeNull()
  })
})
