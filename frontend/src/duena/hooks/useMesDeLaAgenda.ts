// La agenda de un mes en el panel: pide a la API las citas de las semanas que
// se ven y las entrega contadas por dia. Las reglas viven en MesDeLaAgenda.

import { useCallback } from 'react'
import { useConsulta } from '../../compartido/hooks/useConsulta.ts'
import { hoy } from '../../compartido/utils/fecha.ts'
import { contenedorDuena } from '../contenedor.ts'
import { MesDeLaAgenda } from '../features/agenda/MesDeLaAgenda.ts'
import type { RepositorioAgenda } from '../features/agenda/repositorioAgenda.ts'

interface MesEnPantalla {
  mes: MesDeLaAgenda
  cargando: boolean
  error: string | null
  recargar: () => void
}

export function useMesDeLaAgenda(
  fechaDelMes: string,
  repositorio: RepositorioAgenda = contenedorDuena.repositorioAgenda,
): MesEnPantalla {
  const consultar = useCallback(async () => {
    const { desde, hasta } = MesDeLaAgenda.rangoDe(fechaDelMes)
    return new MesDeLaAgenda(fechaDelMes, await repositorio.citasEntre(desde, hasta), hoy())
  }, [fechaDelMes, repositorio])
  const { datos: mes, cargando, error, recargar } = useConsulta(consultar, new MesDeLaAgenda(fechaDelMes, [], hoy()))
  return { mes, cargando, error, recargar }
}
