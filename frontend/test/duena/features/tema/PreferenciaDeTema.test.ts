// @vitest-environment jsdom
//
// Pruebas de la preferencia de tema del panel: Automatico (sigue al equipo),
// Claro u Oscuro. Se recuerda en cada equipo; si el navegador no deja guardar
// (modo privado, almacenamiento bloqueado), el panel funciona igual.
//
// Dobles de prueba: el almacen es un fake en memoria; uno que lanza errores
// simula un navegador que no deja guardar.

import { describe, expect, it } from 'vitest'
import {
  aplicarTema,
  guardarPreferencia,
  leerPreferencia,
  siguientePreferencia,
  type Almacen,
} from '../../../../src/duena/features/tema/PreferenciaDeTema.ts'

function almacenEnMemoria(inicial: Record<string, string> = {}): Almacen & { datos: Record<string, string> } {
  const datos = { ...inicial }
  return {
    datos,
    getItem: (clave) => datos[clave] ?? null,
    setItem: (clave, valor) => {
      datos[clave] = valor
    },
  }
}

const almacenBloqueado: Almacen = {
  getItem: () => {
    throw new Error('SecurityError: el almacenamiento esta bloqueado')
  },
  setItem: () => {
    throw new Error('QuotaExceededError')
  },
}

describe('leerPreferencia', () => {
  it('la primera vez es Automatico: sigue al celular o la compu', () => {
    expect(leerPreferencia(almacenEnMemoria())).toBe('automatico')
  })

  it.each(['claro', 'oscuro', 'automatico'] as const)('recuerda %s', (preferencia) => {
    expect(leerPreferencia(almacenEnMemoria({ 'tema-del-panel': preferencia }))).toBe(preferencia)
  })

  it('un valor raro guardado no rompe nada: vuelve a Automatico', () => {
    expect(leerPreferencia(almacenEnMemoria({ 'tema-del-panel': 'azul' }))).toBe('automatico')
  })

  it('si el navegador no deja leer, es Automatico', () => {
    expect(leerPreferencia(almacenBloqueado)).toBe('automatico')
    expect(leerPreferencia(null)).toBe('automatico')
  })
})

describe('guardarPreferencia', () => {
  it('la guarda en este equipo', () => {
    const almacen = almacenEnMemoria()

    guardarPreferencia(almacen, 'oscuro')

    expect(almacen.datos['tema-del-panel']).toBe('oscuro')
  })

  it('si el navegador no deja guardar, sigue sin errores', () => {
    expect(() => guardarPreferencia(almacenBloqueado, 'claro')).not.toThrow()
    expect(() => guardarPreferencia(null, 'claro')).not.toThrow()
  })
})

describe('aplicarTema', () => {
  // El CSS cambia los colores segun <html data-tema>; sin el atributo, sigue al equipo.
  it.each(['claro', 'oscuro'] as const)('%s marca el documento', (tema) => {
    const raiz = document.createElement('html')

    aplicarTema(raiz, tema)

    expect(raiz.dataset.tema).toBe(tema)
  })

  it('Automatico quita la marca: manda el celular o la compu', () => {
    const raiz = document.createElement('html')
    aplicarTema(raiz, 'oscuro')

    aplicarTema(raiz, 'automatico')

    expect(raiz.hasAttribute('data-tema')).toBe(false)
  })
})

describe('siguientePreferencia', () => {
  it('un solo boton da la vuelta: Automatico, Claro, Oscuro y otra vez Automatico', () => {
    expect(siguientePreferencia('automatico')).toBe('claro')
    expect(siguientePreferencia('claro')).toBe('oscuro')
    expect(siguientePreferencia('oscuro')).toBe('automatico')
  })
})
