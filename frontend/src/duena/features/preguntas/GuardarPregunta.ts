// Caso de uso: agregar una pregunta nueva o guardar los cambios de una.
// Valida el borrador antes de llamar a la API para dar un mensaje inmediato.

import { ErrorDeValidacion } from '../../../compartido/dominio/ErrorDeValidacion.ts'
import type { PreguntaFrecuenteDTO } from '../../../compartido/tipos/api.ts'
import type { BorradorDePregunta } from './BorradorDePregunta.ts'
import type { RepositorioPreguntas } from './repositorioPreguntas.ts'

export class PreguntaInvalida extends ErrorDeValidacion {
  constructor(errores: string[]) {
    super(errores)
    this.name = 'PreguntaInvalida'
  }
}

export class GuardarPregunta {
  private readonly repositorio: RepositorioPreguntas

  constructor(repositorio: RepositorioPreguntas) {
    this.repositorio = repositorio
  }

  // Sin `id` la agrega al final; con `id` actualiza esa pregunta.
  async ejecutar(borrador: BorradorDePregunta, id?: number): Promise<PreguntaFrecuenteDTO> {
    const errores = borrador.errores()
    if (errores.length > 0) {
      throw new PreguntaInvalida(errores)
    }

    const datos = borrador.aDTO()
    return id === undefined ? this.repositorio.crear(datos) : this.repositorio.actualizar(id, datos)
  }
}
