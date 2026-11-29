// Pruebas unitarias del logo en el panel: las reglas del archivo y el caso de
// uso, con dobles del redibujador y del repositorio (no hace falta navegador).

import { describe, expect, it, vi } from 'vitest'
import {
  erroresDelArchivo,
  medidasAjustadas,
  PESO_MAXIMO_DEL_ARCHIVO,
  PESO_MAXIMO_DEL_LOGO,
} from '../../../../src/duena/features/salon/logo/ArchivoDelLogo.ts'
import { CambiarLogo, LogoInvalido } from '../../../../src/duena/features/salon/logo/CambiarLogo.ts'

const archivo = (type: string, size = 1000) => ({ type, size }) as Blob

describe('erroresDelArchivo', () => {
  it.each(['image/png', 'image/jpeg', 'image/webp'])('acepta %s', (tipo) => {
    expect(erroresDelArchivo(archivo(tipo))).toEqual([])
  })

  it.each(['image/svg+xml', 'image/gif', 'application/pdf', ''])('rechaza "%s"', (tipo) => {
    expect(erroresDelArchivo(archivo(tipo))).toEqual(['Elegi una imagen PNG, JPG o WebP.'])
  })

  it('rechaza una foto demasiado pesada antes de intentar leerla', () => {
    expect(erroresDelArchivo(archivo('image/jpeg', PESO_MAXIMO_DEL_ARCHIVO + 1))).toHaveLength(1)
  })
})

describe('medidasAjustadas', () => {
  it('achica sin deformar hasta 512 en el lado mas largo', () => {
    expect(medidasAjustadas({ ancho: 4000, alto: 3000 })).toEqual({ ancho: 512, alto: 384 })
    expect(medidasAjustadas({ ancho: 1000, alto: 2000 })).toEqual({ ancho: 256, alto: 512 })
  })

  it('nunca agranda un logo chico', () => {
    expect(medidasAjustadas({ ancho: 200, alto: 80 })).toEqual({ ancho: 200, alto: 80 })
  })

  it('una imagen muy angosta no queda en 0 pixeles', () => {
    expect(medidasAjustadas({ ancho: 5000, alto: 2 })).toEqual({ ancho: 512, alto: 1 })
  })
})

describe('CambiarLogo', () => {
  const redibujado = { type: 'image/webp', size: 20_000 } as Blob

  // Dobles: el redibujador es un stub (devuelve una imagen fija) y el
  // repositorio un stub + spy (registra que se subio).
  function crearCaso(resultado: Blob = redibujado) {
    const redibujar = vi.fn(async (_archivo: Blob) => resultado)
    const repositorio = { version: vi.fn(), quitar: vi.fn(), subir: vi.fn(async (_imagen: Blob) => 'v2') }
    return { caso: new CambiarLogo(repositorio, redibujar), redibujar, repositorio }
  }

  it('sube la imagen redibujada, nunca el archivo original', async () => {
    // Arrange
    const { caso, repositorio } = crearCaso()
    const original = archivo('image/jpeg', 4_000_000)

    // Act
    const version = await caso.ejecutar(original)

    // Assert
    expect(repositorio.subir).toHaveBeenCalledWith(redibujado)
    expect(version).toBe('v2')
  })

  it('un SVG no se redibuja ni se sube', async () => {
    const { caso, redibujar, repositorio } = crearCaso()

    await expect(caso.ejecutar(archivo('image/svg+xml'))).rejects.toThrow(LogoInvalido)
    expect(redibujar).not.toHaveBeenCalled()
    expect(repositorio.subir).not.toHaveBeenCalled()
  })

  it('si ya redibujada pesa mas de lo que acepta el servidor, avisa y no la sube', async () => {
    const { caso, repositorio } = crearCaso({ type: 'image/webp', size: PESO_MAXIMO_DEL_LOGO + 1 } as Blob)

    await expect(caso.ejecutar(archivo('image/png'))).rejects.toThrow(LogoInvalido)
    expect(repositorio.subir).not.toHaveBeenCalled()
  })
})
