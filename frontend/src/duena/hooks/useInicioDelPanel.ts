// Datos del inicio del panel: las citas del mes y las solicitudes por
// confirmar, en dos pedidos a la vez. Tambien la hora actual, que avanza sola
// para que "lo que sigue hoy" no muestre citas que ya terminaron.

import { useCallback, useEffect, useState } from 'react'
import { useConsulta } from '../../compartido/hooks/useConsulta.ts'
import { hoy } from '../../compartido/utils/fecha.ts'
import { contenedorDuena } from '../contenedor.ts'
import type { RepositorioAgenda } from '../features/agenda/repositorioAgenda.ts'
import { InicioDelPanel } from '../features/inicio/InicioDelPanel.ts'

const CADA_MEDIO_MINUTO = 30_000
const MINUTOS_POR_HORA = 60

interface InicioEnPantalla {
  inicio: InicioDelPanel
  ahoraMin: number
  cargando: boolean
  error: string | null
  recargar: () => void
}

function minutoDelDia(): number {
  const ahora = new Date()
  return ahora.getHours() * MINUTOS_POR_HORA + ahora.getMinutes()
}

function useMinutoDelDia(): number {
  const [minuto, setMinuto] = useState(minutoDelDia)
  useEffect(() => {
    const intervalo = setInterval(() => setMinuto(minutoDelDia()), CADA_MEDIO_MINUTO)
    return () => clearInterval(intervalo)
  }, [])
  return minuto
}

export function useInicioDelPanel(
  repositorio: RepositorioAgenda = contenedorDuena.repositorioAgenda,
): InicioEnPantalla {
  const fecha = hoy()
  const consultar = useCallback(async (): Promise<InicioDelPanel> => {
    const { desde, hasta } = InicioDelPanel.mesDe(fecha)
    const [citasDelMes, pendientes] = await Promise.all([repositorio.citasEntre(desde, hasta), repositorio.pendientes()])
    return new InicioDelPanel(fecha, citasDelMes, pendientes)
  }, [fecha, repositorio])
  const { datos, cargando, error, recargar } = useConsulta(consultar, InicioDelPanel.vacio(fecha))

  return { inicio: datos, ahoraMin: useMinutoDelDia(), cargando, error, recargar }
}
