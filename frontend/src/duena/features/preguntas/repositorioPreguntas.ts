// Puerto y adaptador de las preguntas frecuentes del panel.

import type { Http } from '../../../compartido/http/clienteHttp.ts'
import type { DatosDePreguntaDTO, PreguntaFrecuenteDTO } from '../../../compartido/tipos/api.ts'

export interface RepositorioPreguntas {
  listar(): Promise<PreguntaFrecuenteDTO[]>
  crear(datos: DatosDePreguntaDTO): Promise<PreguntaFrecuenteDTO>
  actualizar(id: number, datos: DatosDePreguntaDTO): Promise<PreguntaFrecuenteDTO>
  eliminar(id: number): Promise<void>
  // Todas las preguntas, en el orden nuevo. Devuelve la lista ya guardada.
  ordenar(ids: readonly number[]): Promise<PreguntaFrecuenteDTO[]>
}

export class RepositorioPreguntasHttp implements RepositorioPreguntas {
  private readonly http: Http

  constructor(http: Http) {
    this.http = http
  }

  listar(): Promise<PreguntaFrecuenteDTO[]> {
    return this.http.obtener('/panel/preguntas')
  }

  crear(datos: DatosDePreguntaDTO): Promise<PreguntaFrecuenteDTO> {
    return this.http.publicar('/panel/preguntas', datos)
  }

  actualizar(id: number, datos: DatosDePreguntaDTO): Promise<PreguntaFrecuenteDTO> {
    return this.http.reemplazar(`/panel/preguntas/${id}`, datos)
  }

  eliminar(id: number): Promise<void> {
    return this.http.eliminar(`/panel/preguntas/${id}`)
  }

  ordenar(ids: readonly number[]): Promise<PreguntaFrecuenteDTO[]> {
    return this.http.reemplazar('/panel/preguntas/orden', { ids })
  }
}
