// Preguntas frecuentes que administra la duena: listar, agregar, editar,
// borrar y cambiar el orden. Las reglas viven en features/preguntas; el hook
// solo maneja la carga, el "guardando..." y los mensajes.

import { useCallback, useState } from 'react'
import { useConsulta } from '../../compartido/hooks/useConsulta.ts'
import type { PreguntaFrecuenteDTO } from '../../compartido/tipos/api.ts'
import { erroresDeError } from '../../compartido/utils/errores.ts'
import { contenedorDuena } from '../contenedor.ts'
import type { BorradorDePregunta } from '../features/preguntas/BorradorDePregunta.ts'
import type { GuardarPregunta } from '../features/preguntas/GuardarPregunta.ts'
import { ordenAlMover, type Desplazamiento } from '../features/preguntas/OrdenDePreguntas.ts'
import type { RepositorioPreguntas } from '../features/preguntas/repositorioPreguntas.ts'

interface PreguntasEnPantalla {
  preguntas: readonly PreguntaFrecuenteDTO[]
  cargando: boolean
  error: string | null
  recargar: () => void
  guardando: boolean
  errores: string[]
  // Devuelve true si se guardo, para que la vista cierre el formulario.
  guardar: (borrador: BorradorDePregunta, id?: number) => Promise<boolean>
  eliminar: (pregunta: PreguntaFrecuenteDTO) => Promise<boolean>
  mover: (pregunta: PreguntaFrecuenteDTO, desplazamiento: Desplazamiento) => Promise<boolean>
}

const NINGUNA: readonly PreguntaFrecuenteDTO[] = []

export function usePreguntasFrecuentes(
  repositorio: RepositorioPreguntas = contenedorDuena.repositorioPreguntas,
  caso: GuardarPregunta = contenedorDuena.guardarPregunta,
): PreguntasEnPantalla {
  const consultar = useCallback(() => repositorio.listar(), [repositorio])
  const { datos: preguntas, cargando, error, recargar, reemplazar } = useConsulta(consultar, NINGUNA)
  const [guardando, setGuardando] = useState(false)
  const [errores, setErrores] = useState<string[]>([])

  // Corre una accion y muestra la lista que quedo guardada.
  async function ejecutar(accion: () => Promise<readonly PreguntaFrecuenteDTO[]>): Promise<boolean> {
    setGuardando(true)
    setErrores([])
    try {
      reemplazar(await accion())
      return true
    } catch (causa) {
      setErrores(erroresDeError(causa))
      return false
    } finally {
      setGuardando(false)
    }
  }

  const guardar = (borrador: BorradorDePregunta, id?: number) =>
    ejecutar(async () => conPreguntaGuardada(preguntas, await caso.ejecutar(borrador, id)))

  const eliminar = (pregunta: PreguntaFrecuenteDTO) =>
    ejecutar(async () => {
      await repositorio.eliminar(pregunta.id)
      return preguntas.filter((actual) => actual.id !== pregunta.id)
    })

  const mover = (pregunta: PreguntaFrecuenteDTO, desplazamiento: Desplazamiento) => {
    const nuevoOrden = ordenAlMover(preguntas, pregunta.id, desplazamiento)
    if (!nuevoOrden) return Promise.resolve(false)
    return ejecutar(() => repositorio.ordenar(nuevoOrden.map((actual) => actual.id)))
  }

  return { preguntas, cargando, error, recargar, guardando, errores, guardar, eliminar, mover }
}

// Reemplaza la pregunta si ya estaba en la lista, o la agrega al final si es nueva.
function conPreguntaGuardada(
  preguntas: readonly PreguntaFrecuenteDTO[],
  guardada: PreguntaFrecuenteDTO,
): readonly PreguntaFrecuenteDTO[] {
  const yaEstaba = preguntas.some((pregunta) => pregunta.id === guardada.id)
  return yaEstaba
    ? preguntas.map((pregunta) => (pregunta.id === guardada.id ? guardada : pregunta))
    : [...preguntas, guardada]
}
