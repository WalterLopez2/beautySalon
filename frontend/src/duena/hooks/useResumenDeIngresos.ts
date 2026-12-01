// Resumen de ingresos de un periodo. Se consulta por periodo: cambiar de dia
// dentro de la misma semana (o del mismo mes) no vuelve a pedir nada.

import { useCallback } from 'react'
import { useConsulta } from '../../compartido/hooks/useConsulta.ts'
import { contenedorDuena } from '../contenedor.ts'
import type { RepositorioAgenda } from '../features/agenda/repositorioAgenda.ts'
import { PeriodoDeIngresos, type TipoDePeriodo } from '../features/ingresos/PeriodoDeIngresos.ts'
import { ResumenDeIngresos } from '../features/ingresos/ResumenDeIngresos.ts'

interface ResumenEnPantalla {
  resumen: ResumenDeIngresos
  cargando: boolean
  error: string | null
  recargar: () => void
}

export function useResumenDeIngresos(
  tipo: TipoDePeriodo,
  fecha: string,
  repositorio: RepositorioAgenda = contenedorDuena.repositorioAgenda,
): ResumenEnPantalla {
  const { desde, hasta } = PeriodoDeIngresos.de(tipo, fecha)

  const consultar = useCallback(async () => {
    const periodo = PeriodoDeIngresos.de(tipo, desde)
    const citas = await repositorio.citasEntre(periodo.desde, periodo.hasta)
    return new ResumenDeIngresos(periodo, citas.map((item) => item.cita))
  }, [tipo, desde, repositorio])

  const vacio = new ResumenDeIngresos(PeriodoDeIngresos.de(tipo, desde), [])
  const { datos, cargando, error, recargar } = useConsulta(consultar, vacio)
  // Mientras llega el periodo nuevo, no se muestran las cifras del anterior.
  const esElMismo = datos.periodo.tipo === tipo && datos.periodo.desde === desde && datos.periodo.hasta === hasta
  return { resumen: esElMismo ? datos : vacio, cargando, error, recargar }
}
