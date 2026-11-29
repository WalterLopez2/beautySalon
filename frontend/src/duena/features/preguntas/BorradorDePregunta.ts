// Lo que la duena escribe al agregar o editar una pregunta frecuente.
// Inmutable, como los otros borradores: cada cambio devuelve uno nuevo.

import type { DatosDePreguntaDTO, PreguntaFrecuenteDTO } from '../../../compartido/tipos/api.ts'

// Los mismos topes que el backend.
export const LARGO_DE_PREGUNTA = 200
export const LARGO_DE_RESPUESTA = 1000

export interface CamposDePregunta {
  pregunta: string
  respuesta: string
}

export class BorradorDePregunta {
  readonly campos: CamposDePregunta

  constructor(campos: CamposDePregunta) {
    this.campos = campos
  }

  static vacio(): BorradorDePregunta {
    return new BorradorDePregunta({ pregunta: '', respuesta: '' })
  }

  static desdePregunta({ pregunta, respuesta }: PreguntaFrecuenteDTO): BorradorDePregunta {
    return new BorradorDePregunta({ pregunta, respuesta })
  }

  con(cambios: Partial<CamposDePregunta>): BorradorDePregunta {
    return new BorradorDePregunta({ ...this.campos, ...cambios })
  }

  errores(): string[] {
    const errores: string[] = []
    if (!this.campos.pregunta.trim()) {
      errores.push('Escribi la pregunta.')
    }
    if (!this.campos.respuesta.trim()) {
      errores.push('Escribi la respuesta.')
    }
    return errores
  }

  estaCompleto(): boolean {
    return this.errores().length === 0
  }

  aDTO(): DatosDePreguntaDTO {
    return { pregunta: this.campos.pregunta.trim(), respuesta: this.campos.respuesta.trim() }
  }
}
