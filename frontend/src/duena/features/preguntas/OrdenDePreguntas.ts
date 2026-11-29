// El orden de las preguntas: la duena sube o baja una de a un lugar.

import type { PreguntaFrecuenteDTO } from '../../../compartido/tipos/api.ts'

// El mismo maximo que el backend (proteccion tecnica).
export const MAXIMO_DE_PREGUNTAS = 30

export type Desplazamiento = -1 | 1 // -1 = subir, 1 = bajar

export function puedeAgregarOtra(preguntas: readonly PreguntaFrecuenteDTO[]): boolean {
  return preguntas.length < MAXIMO_DE_PREGUNTAS
}

// Las preguntas con `id` movida un lugar. null si ya esta en la punta (o no esta).
export function ordenAlMover(
  preguntas: readonly PreguntaFrecuenteDTO[],
  id: number,
  desplazamiento: Desplazamiento,
): PreguntaFrecuenteDTO[] | null {
  const desde = preguntas.findIndex((pregunta) => pregunta.id === id)
  const hasta = desde + desplazamiento
  if (desde === -1 || hasta < 0 || hasta >= preguntas.length) return null

  const ordenadas = [...preguntas]
  ;[ordenadas[desde], ordenadas[hasta]] = [ordenadas[hasta], ordenadas[desde]]
  return ordenadas
}
