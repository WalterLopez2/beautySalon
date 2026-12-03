// Puerto y adaptador de las citas del panel (rutas protegidas con la sesion).

import type { Http } from '../../../compartido/http/clienteHttp.ts'
import type {
  CambioDeEstadoDTO,
  CitaDelPanelDTO,
  CitaManualAgendadaDTO,
  EstadoCita,
  SolicitudDeCitaDTO,
} from '../../../compartido/tipos/api.ts'
import { CitaDelPanel } from './CitaDelPanel.ts'

export interface RepositorioAgenda {
  // Rango cerrado [desde, hasta], fechas YYYY-MM-DD.
  citasEntre(desde: string, hasta: string): Promise<CitaDelPanel[]>
  // Lo que falta confirmar, de cualquier fecha.
  pendientes(): Promise<CitaDelPanel[]>
  cambiarEstado(citaId: number, estado: EstadoCita): Promise<CitaDelPanel>
  // La cita de una clienta que llamo por telefono; nace confirmada.
  agendar(solicitud: SolicitudDeCitaDTO): Promise<CitaManualAgendada>
}

// El codigo se recibe una sola vez: despues el servidor solo guarda su hash.
export interface CitaManualAgendada {
  cita: CitaDelPanel
  codigoDeConsulta: string
}

export class RepositorioAgendaHttp implements RepositorioAgenda {
  private readonly http: Http

  constructor(http: Http) {
    this.http = http
  }

  async citasEntre(desde: string, hasta: string): Promise<CitaDelPanel[]> {
    const consulta = new URLSearchParams({ desde, hasta })
    const dtos = await this.http.obtener<CitaDelPanelDTO[]>(`/panel/citas?${consulta}`)
    return dtos.map(CitaDelPanel.desdeDTO)
  }

  async pendientes(): Promise<CitaDelPanel[]> {
    const dtos = await this.http.obtener<CitaDelPanelDTO[]>('/panel/citas/pendientes')
    return dtos.map(CitaDelPanel.desdeDTO)
  }

  async cambiarEstado(citaId: number, estado: EstadoCita): Promise<CitaDelPanel> {
    const cuerpo: CambioDeEstadoDTO = { estado }
    const dto = await this.http.actualizar<CitaDelPanelDTO>(`/panel/citas/${citaId}/estado`, cuerpo)
    return CitaDelPanel.desdeDTO(dto)
  }

  async agendar(solicitud: SolicitudDeCitaDTO): Promise<CitaManualAgendada> {
    const { codigoDeConsulta, ...cita } = await this.http.publicar<CitaManualAgendadaDTO>('/panel/citas', solicitud)
    return { cita: CitaDelPanel.desdeDTO(cita), codigoDeConsulta }
  }
}
