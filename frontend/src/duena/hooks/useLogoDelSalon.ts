// El logo en "Mi salon": cual hay, subir uno nuevo y quitarlo. Se guarda al
// instante (no espera al boton "Guardar mi salon"). Las reglas viven en
// features/salon/logo; el hook solo maneja la carga y los mensajes.

import { useCallback, useState } from 'react'
import { useConsulta } from '../../compartido/hooks/useConsulta.ts'
import { erroresDeError } from '../../compartido/utils/errores.ts'
import { contenedorDuena } from '../contenedor.ts'
import type { CambiarLogo } from '../features/salon/logo/CambiarLogo.ts'
import type { RepositorioLogo } from '../features/salon/logo/repositorioLogo.ts'

export interface LogoEnPantalla {
  version: string | null // null = no hay logo
  cargando: boolean
  error: string | null
  recargar: () => void
  guardando: boolean
  errores: string[]
  subir: (archivo: Blob) => Promise<boolean>
  quitar: () => Promise<boolean>
}

export function useLogoDelSalon(
  repositorio: RepositorioLogo = contenedorDuena.repositorioLogo,
  caso: CambiarLogo = contenedorDuena.cambiarLogo,
): LogoEnPantalla {
  const consultar = useCallback(() => repositorio.version(), [repositorio])
  const { datos: version, cargando, error, recargar, reemplazar } = useConsulta<string | null>(consultar, null)
  const [guardando, setGuardando] = useState(false)
  const [errores, setErrores] = useState<string[]>([])

  async function ejecutar(accion: () => Promise<string | null>): Promise<boolean> {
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

  return {
    version,
    cargando,
    error,
    recargar,
    guardando,
    errores,
    subir: (archivo) => ejecutar(() => caso.ejecutar(archivo)),
    quitar: () =>
      ejecutar(async () => {
        await repositorio.quitar()
        return null
      }),
  }
}
