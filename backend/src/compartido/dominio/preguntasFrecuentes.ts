// Preguntas frecuentes de la pagina publica. Las escribe la duena en el panel.

import { DatosInvalidos } from '../errores';

export interface DatosDePregunta {
  pregunta: string;
  respuesta: string;
}

export interface PreguntaFrecuente extends DatosDePregunta {
  id: number;
}

// Proteccion tecnica, no regla del negocio: que nadie pueda llenar la pagina
// (ni la base) con miles de preguntas.
export const MAXIMO_DE_PREGUNTAS = 30;

// El nuevo orden debe traer exactamente las mismas preguntas, cada una una
// vez. Si no, alguna quedaria sin lugar o en dos lugares a la vez.
// Mismo largo + estan todas las actuales = no sobra ni se repite ninguna.
export function validarOrden(actuales: readonly number[], nuevoOrden: readonly number[]): void {
  const enElNuevoOrden = new Set(nuevoOrden);
  const mismasPreguntas =
    nuevoOrden.length === actuales.length && actuales.every((id) => enElNuevoOrden.has(id));

  if (!mismasPreguntas) {
    throw new DatosInvalidos(['La lista de preguntas cambio mientras ordenabas. Recarga la pagina e intenta de nuevo.']);
  }
}
