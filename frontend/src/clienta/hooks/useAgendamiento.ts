// Estado del formulario de cita. El hook no valida nada por su cuenta: solo
// guarda la SolicitudDeCita y delega las reglas al dominio y al caso de uso.

import { useState } from 'react'
import { HoraOcupada, type AgendarCita } from '../features/agendamiento/AgendarCita.ts'
import type { PedidoDeServicio } from '../features/agendamiento/PedidoDeServicio.ts'
import type { PlazoDeReserva } from '../features/agendamiento/PlazoDeReserva.ts'
import type { CitaAgendada } from '../features/agendamiento/repositorioCitas.ts'
import { SolicitudDeCita } from '../features/agendamiento/SolicitudDeCita.ts'
import type { ContactoDTO } from '../../compartido/tipos/api.ts'
import type { Servicio } from '../../compartido/dominio/Servicio.ts'
import { ErrorDeApi } from '../../compartido/http/clienteHttp.ts'
import { contenedor } from '../contenedor.ts'
import { erroresDeError } from '../../compartido/utils/errores.ts'

interface Agendamiento {
  solicitud: SolicitudDeCita
  // Incluye el codigo de consulta: la vista debe mostrarlo y pedir que lo guarde.
  citaConfirmada: CitaAgendada | null
  enviando: boolean
  errores: string[]
  // Marca o desmarca un servicio, hasta el maximo que puso la duena.
  alternarServicio: (servicio: Servicio) => void
  elegirFecha: (fecha: string) => void
  elegirHora: (hora: string) => void
  cambiarContacto: (cambios: Partial<ContactoDTO>) => void
  // true = fallo y las horas en pantalla pueden estar viejas: hay que pedirlas de nuevo.
  enviar: () => Promise<boolean>
  reiniciar: () => void
}

const CONFLICTO = 409

function conElPedido(solicitud: SolicitudDeCita, pedido: PedidoDeServicio | null, maximo: number): SolicitudDeCita {
  return pedido ? solicitud.conServicioPedido(pedido.servicio, maximo) : solicitud
}

// `pedido`: el servicio que la clienta eligio desde "Servicios" (null si no pidio).
export function useAgendamiento(
  plazo: PlazoDeReserva,
  caso: AgendarCita = contenedor.agendarCita,
  pedido: PedidoDeServicio | null = null,
): Agendamiento {
  const maximo = plazo.maxServiciosPorCita
  const [solicitud, setSolicitud] = useState(() => conElPedido(SolicitudDeCita.vacia(), pedido, maximo))
  const [pedidoAplicado, setPedidoAplicado] = useState(pedido)
  const [citaConfirmada, setCitaConfirmada] = useState<CitaAgendada | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [errores, setErrores] = useState<string[]>([])

  // Un pedido nuevo se aplica mientras se dibuja (sin efecto): suma el
  // servicio y deja el dia que la clienta ya habia elegido.
  if (pedido !== pedidoAplicado) {
    setPedidoAplicado(pedido)
    setSolicitud(conElPedido(solicitud, pedido, maximo))
  }

  // Al tocar el formulario se borran los errores: no se regana a la clienta
  // mientras esta corrigiendo.
  function actualizar(siguiente: SolicitudDeCita): void {
    setSolicitud(siguiente)
    setErrores([])
  }

  async function enviar(): Promise<boolean> {
    setEnviando(true)
    setErrores([])
    try {
      setCitaConfirmada(await caso.ejecutar(solicitud, plazo))
      return false
    } catch (causa) {
      setErrores(erroresDeError(causa))
      const perdioLaHora = causa instanceof HoraOcupada || (causa instanceof ErrorDeApi && causa.estado === CONFLICTO)
      if (perdioLaHora) setSolicitud(solicitud.conHora(''))
      return perdioLaHora || causa instanceof ErrorDeApi
    } finally {
      setEnviando(false)
    }
  }

  function reiniciar(): void {
    setSolicitud(SolicitudDeCita.vacia())
    setCitaConfirmada(null)
    setErrores([])
  }

  return {
    solicitud,
    citaConfirmada,
    enviando,
    errores,
    alternarServicio: (servicio) => actualizar(solicitud.alternarServicio(servicio, maximo)),
    elegirFecha: (fecha) => actualizar(solicitud.conFecha(fecha)),
    elegirHora: (hora) => actualizar(solicitud.conHora(hora)),
    cambiarContacto: (cambios) => actualizar(solicitud.conContacto(solicitud.contacto.con(cambios))),
    enviar,
    reiniciar,
  }
}
