// Caso de uso: la duena cambia el orden en que salen las preguntas.
// Recibe la lista completa de ids en el orden nuevo.

import { validarOrden, type PreguntaFrecuente } from '../../compartido/dominio/preguntasFrecuentes';

export interface RepositorioParaOrdenarPreguntas {
  listar(): Promise<PreguntaFrecuente[]>;
  ordenar(ids: readonly number[]): Promise<void>;
}

export class OrdenarPreguntas {
  private readonly preguntas: RepositorioParaOrdenarPreguntas;

  constructor(preguntas: RepositorioParaOrdenarPreguntas) {
    this.preguntas = preguntas;
  }

  // Devuelve la lista ya ordenada, para que el panel muestre lo guardado.
  async ejecutar(ids: readonly number[]): Promise<PreguntaFrecuente[]> {
    const actuales = await this.preguntas.listar();
    validarOrden(
      actuales.map((pregunta) => pregunta.id),
      ids,
    );
    await this.preguntas.ordenar(ids);
    return this.preguntas.listar();
  }
}
