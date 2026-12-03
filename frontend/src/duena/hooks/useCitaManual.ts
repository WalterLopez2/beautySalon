// La cita que la duena agenda a mano desde la agenda del dia: abrir el
// formulario, guardarla y mostrar una vez el codigo para la clienta. Las
// reglas viven en BorradorDeCitaManual y AgendarCitaManual.

import { useState } from 'react'
import { erroresDeError } from '../../compartido/utils/errores.ts'
import { contenedorDuena } from '../contenedor.ts'
import type { AgendarCitaManual } from '../features/agenda/AgendarCitaManual.ts'
import { BorradorDeCitaManual } from '../features/agenda/BorradorDeCitaManual.ts'
import type { CitaManualAgendada } from '../features/agenda/repositorioAgenda.ts'

interface CitaManualEnPantalla {
  borrador: BorradorDeCitaManual | null // null = el formulario esta cerrado
  guardando: boolean
  errores: string[]
  // La recien agendada, para mostrar su codigo; null cuando ya se cerro.
  agendada: CitaManualAgendada | null
  abrir: (fecha: string) => void
  cambiar: (borrador: BorradorDeCitaManual) => void
  cancelar: () => void
  guardar: () => Promise<CitaManualAgendada | null>
  cerrarCodigo: () => void
}

export function useCitaManual(caso: AgendarCitaManual = contenedorDuena.agendarCitaManual): CitaManualEnPantalla {
  const [borrador, setBorrador] = useState<BorradorDeCitaManual | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [errores, setErrores] = useState<string[]>([])
  const [agendada, setAgendada] = useState<CitaManualAgendada | null>(null)

  function abrir(fecha: string): void {
    setBorrador(BorradorDeCitaManual.vacio(fecha))
    setErrores([])
    setAgendada(null)
  }

  function cancelar(): void {
    setBorrador(null)
    setErrores([])
  }

  async function guardar(): Promise<CitaManualAgendada | null> {
    if (!borrador) return null
    setGuardando(true)
    setErrores([])
    try {
      const nueva = await caso.ejecutar(borrador)
      setBorrador(null)
      setAgendada(nueva)
      return nueva
    } catch (causa) {
      setErrores(erroresDeError(causa))
      return null
    } finally {
      setGuardando(false)
    }
  }

  return {
    borrador,
    guardando,
    errores,
    agendada,
    abrir,
    cambiar: setBorrador,
    cancelar,
    guardar,
    cerrarCodigo: () => setAgendada(null),
  }
}
