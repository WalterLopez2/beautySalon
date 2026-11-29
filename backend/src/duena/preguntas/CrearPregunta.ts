// Caso de uso: la duena agrega una pregunta frecuente. Queda al final.

import {
  MAXIMO_DE_PREGUNTAS,
  type DatosDePregunta,
  type PreguntaFrecuente,
} from '../../compartido/dominio/preguntasFrecuentes';
import { Conflicto } from '../../compartido/errores';

export interface RepositorioParaCrearPregunta {
  contar(): Promise<number>;
  crear(datos: DatosDePregunta): Promise<PreguntaFrecuente>;
}

export class CrearPregunta {
  private readonly preguntas: RepositorioParaCrearPregunta;

  constructor(preguntas: RepositorioParaCrearPregunta) {
    this.preguntas = preguntas;
  }

  async ejecutar(datos: DatosDePregunta): Promise<PreguntaFrecuente> {
    if ((await this.preguntas.contar()) >= MAXIMO_DE_PREGUNTAS) {
      throw new Conflicto(`Ya tienes ${MAXIMO_DE_PREGUNTAS} preguntas. Borra alguna para agregar otra.`);
    }
    return this.preguntas.crear(datos);
  }
}
