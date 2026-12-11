// @vitest-environment jsdom
//
// Pruebas de la preferencia de tema: Automatico (sigue al equipo), Claro u
// Oscuro. La pagina publica y el panel la recuerdan por separado, en cada
// equipo; si el navegador no deja guardar (modo privado, almacenamiento
// bloqueado), todo funciona igual.
//
// Dobles de prueba: el almacen es un fake en memoria; uno que lanza errores
// simula un navegador que no deja guardar.

import { describe, expect, it } from 'vitest'
import {
  aplicarTema,
  guardarPreferencia,
  leerPreferencia,
  lugarDelTema,
  siguientePreferencia,
  type Almacen,
} from '../../../src/compartido/dominio/PreferenciaDeTema.ts'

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
    expect(leerPreferencia(almacenEnMemoria(), 'panel')).toBe('automatico')
  })

  it.each(['claro', 'oscuro', 'automatico'] as const)('recuerda %s', (preferencia) => {
    expect(leerPreferencia(almacenEnMemoria({ 'tema-del-panel': preferencia }), 'panel')).toBe(preferencia)
  })

  it('un valor raro guardado no rompe nada: vuelve a Automatico', () => {
    expect(leerPreferencia(almacenEnMemoria({ 'tema-del-panel': 'azul' }), 'panel')).toBe('automatico')
  })

  it('si el navegador no deja leer, es Automatico', () => {
    expect(leerPreferencia(almacenBloqueado, 'panel')).toBe('automatico')
    expect(leerPreferencia(null, 'panel')).toBe('automatico')
  })
})

describe('guardarPreferencia', () => {
  it('la guarda en este equipo', () => {
    const almacen = almacenEnMemoria()

    guardarPreferencia(almacen, 'panel', 'oscuro')

    expect(almacen.datos['tema-del-panel']).toBe('oscuro')
  })

  it('si el navegador no deja guardar, sigue sin errores', () => {
    expect(() => guardarPreferencia(almacenBloqueado, 'panel', 'claro')).not.toThrow()
    expect(() => guardarPreferencia(null, 'panel', 'claro')).not.toThrow()
  })
})

describe('la pagina y el panel', () => {
  it('cada uno recuerda su propio tema', () => {
    const almacen = almacenEnMemoria()

    guardarPreferencia(almacen, 'pagina', 'oscuro')

    expect(almacen.datos['tema-de-la-pagina']).toBe('oscuro')
    expect(leerPreferencia(almacen, 'pagina')).toBe('oscuro')
    expect(leerPreferencia(almacen, 'panel')).toBe('automatico')
  })

  it('el panel usa su tema; la pagina publica y la de "no encontrada", el de la pagina', () => {
    expect(lugarDelTema('duena')).toBe('panel')
    expect(lugarDelTema('clienta')).toBe('pagina')
    expect(lugarDelTema('no-encontrada')).toBe('pagina')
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
