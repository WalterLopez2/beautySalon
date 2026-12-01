// Resumen de ingresos de un periodo y su comparacion con el anterior. Se
// piden los dos periodos juntos, en un solo pedido; cambiar de dia dentro de
// la misma semana (o del mismo mes) no vuelve a pedir nada.

import { useCallback } from 'react'
import { useConsulta } from '../../compartido/hooks/useConsulta.ts'
import { contenedorDuena } from '../contenedor.ts'
import type { RepositorioAgenda } from '../features/agenda/repositorioAgenda.ts'
import { PeriodoDeIngresos, type TipoDePeriodo } from '../features/ingresos/PeriodoDeIngresos.ts'
import { ResumenDeIngresos, type Comparacion } from '../features/ingresos/ResumenDeIngresos.ts'

interface ResumenEnPantalla {
  resumen: ResumenDeIngresos
  comparacion: Comparacion
  cargando: boolean
  error: string | null
  recargar: () => void
}

interface Resumenes {
  actual: ResumenDeIngresos
  anterior: ResumenDeIngresos
}

function sinVentas(periodo: PeriodoDeIngresos): Resumenes {
  return { actual: new ResumenDeIngresos(periodo, []), anterior: new ResumenDeIngresos(periodo.anterior(), []) }
}

export function useResumenDeIngresos(
  tipo: TipoDePeriodo,
  fecha: string,
  repositorio: RepositorioAgenda = contenedorDuena.repositorioAgenda,
): ResumenEnPantalla {
  const { desde, hasta } = PeriodoDeIngresos.de(tipo, fecha)

  const consultar = useCallback(async (): Promise<Resumenes> => {
    const periodo = PeriodoDeIngresos.de(tipo, desde)
    const rango = ResumenDeIngresos.rangoConElAnterior(periodo)
    const citas = (await repositorio.citasEntre(rango.desde, rango.hasta)).map((item) => item.cita)
    return {
      actual: new ResumenDeIngresos(periodo, citas),
      anterior: new ResumenDeIngresos(periodo.anterior(), citas),
    }
  }, [tipo, desde, repositorio])

  const vacio = sinVentas(PeriodoDeIngresos.de(tipo, desde))
  const { datos, cargando, error, recargar } = useConsulta(consultar, vacio)
  // Mientras llega el periodo nuevo, no se muestran las cifras del anterior.
  const { periodo } = datos.actual
  const esElMismo = periodo.tipo === tipo && periodo.desde === desde && periodo.hasta === hasta
  const { actual, anterior } = esElMismo ? datos : vacio

  return { resumen: actual, comparacion: actual.frenteA(anterior), cargando, error, recargar }
}
