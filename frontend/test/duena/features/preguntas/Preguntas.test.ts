// Pruebas unitarias de las preguntas frecuentes del panel: el borrador, el
// orden y el caso de uso de guardar (con un doble del repositorio).

import { describe, expect, it, vi } from 'vitest'
import type { DatosDePreguntaDTO, PreguntaFrecuenteDTO } from '../../../../src/compartido/tipos/api.ts'
import { BorradorDePregunta } from '../../../../src/duena/features/preguntas/BorradorDePregunta.ts'
import { GuardarPregunta, PreguntaInvalida } from '../../../../src/duena/features/preguntas/GuardarPregunta.ts'
import {
  MAXIMO_DE_PREGUNTAS,
  ordenAlMover,
  puedeAgregarOtra,
} from '../../../../src/duena/features/preguntas/OrdenDePreguntas.ts'
import type { RepositorioPreguntas } from '../../../../src/duena/features/preguntas/repositorioPreguntas.ts'

function pregunta(id: number): PreguntaFrecuenteDTO {
  return { id, pregunta: `Pregunta ${id}`, respuesta: 'Respuesta' }
}

const lista = [pregunta(4), pregunta(7), pregunta(9)]
const idsDe = (preguntas: PreguntaFrecuenteDTO[] | null) => preguntas?.map((actual) => actual.id)

describe('BorradorDePregunta', () => {
  it('pide la pregunta y la respuesta', () => {
    expect(BorradorDePregunta.vacio().errores()).toEqual(['Escribi la pregunta.', 'Escribi la respuesta.'])
    expect(BorradorDePregunta.vacio().con({ pregunta: '   ', respuesta: 'Si' }).estaCompleto()).toBe(false)
  })

  it('envia el texto sin espacios de mas', () => {
    const borrador = BorradorDePregunta.vacio().con({ pregunta: '  Aceptan tarjeta? ', respuesta: ' Si, todas.  ' })

    expect(borrador.aDTO()).toEqual({ pregunta: 'Aceptan tarjeta?', respuesta: 'Si, todas.' })
  })
})

describe('ordenAlMover', () => {
  it('subir cambia de lugar con la de arriba', () => {
    expect(idsDe(ordenAlMover(lista, 7, -1))).toEqual([7, 4, 9])
  })

  it('bajar cambia de lugar con la de abajo', () => {
    expect(idsDe(ordenAlMover(lista, 7, 1))).toEqual([4, 9, 7])
  })

  it('la primera no sube, la ultima no baja y una que no esta no se mueve', () => {
    expect(ordenAlMover(lista, 4, -1)).toBeNull()
    expect(ordenAlMover(lista, 9, 1)).toBeNull()
    expect(ordenAlMover(lista, 99, 1)).toBeNull()
  })

  it('no cambia la lista original', () => {
    ordenAlMover(lista, 7, 1)
    expect(idsDe(lista)).toEqual([4, 7, 9])
  })
})

describe('puedeAgregarOtra', () => {
  it(`deja agregar hasta ${MAXIMO_DE_PREGUNTAS}, igual que el backend`, () => {
    const llena = Array.from({ length: MAXIMO_DE_PREGUNTAS }, (_, posicion) => pregunta(posicion + 1))

    expect(puedeAgregarOtra(llena.slice(1))).toBe(true)
    expect(puedeAgregarOtra(llena)).toBe(false)
  })
})

describe('GuardarPregunta', () => {
  // Doble del repositorio: stub (devuelve la pregunta guardada) y spy.
  function crearCaso() {
    const repositorio = {
      crear: vi.fn(async (datos: DatosDePreguntaDTO) => ({ id: 1, ...datos })),
      actualizar: vi.fn(async (id: number, datos: DatosDePreguntaDTO) => ({ id, ...datos })),
    }
    return { caso: new GuardarPregunta(repositorio as unknown as RepositorioPreguntas), repositorio }
  }

  const completa = BorradorDePregunta.vacio().con({ pregunta: 'Aceptan tarjeta?', respuesta: 'Si.' })

  it('sin id agrega una pregunta nueva', async () => {
    const { caso, repositorio } = crearCaso()

    await caso.ejecutar(completa)

    expect(repositorio.crear).toHaveBeenCalledWith({ pregunta: 'Aceptan tarjeta?', respuesta: 'Si.' })
    expect(repositorio.actualizar).not.toHaveBeenCalled()
  })

  it('con id guarda los cambios de esa pregunta', async () => {
    const { caso, repositorio } = crearCaso()

    await caso.ejecutar(completa, 7)

    expect(repositorio.actualizar).toHaveBeenCalledWith(7, { pregunta: 'Aceptan tarjeta?', respuesta: 'Si.' })
  })

  it('una pregunta incompleta no llega a la API', async () => {
    const { caso, repositorio } = crearCaso()

    await expect(caso.ejecutar(BorradorDePregunta.vacio())).rejects.toThrow(PreguntaInvalida)
    expect(repositorio.crear).not.toHaveBeenCalled()
  })
})
