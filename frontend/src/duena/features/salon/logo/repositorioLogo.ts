// Puerto y adaptador del logo en el panel. La imagen en si la sirve la ruta
// publica: aqui solo se sube, se quita y se pregunta la version.

import type { Http } from '../../../../compartido/http/clienteHttp.ts'
import type { EstadoDelLogoDTO } from '../../../../compartido/tipos/api.ts'

const RUTA = '/panel/salon/logo'

export interface RepositorioLogo {
  // null = no hay logo.
  version(): Promise<string | null>
  // Devuelve la version nueva.
  subir(imagen: Blob): Promise<string | null>
  quitar(): Promise<void>
}

export class RepositorioLogoHttp implements RepositorioLogo {
  private readonly http: Http

  constructor(http: Http) {
    this.http = http
  }

  async version(): Promise<string | null> {
    return (await this.http.obtener<EstadoDelLogoDTO>(RUTA)).actualizadoEn
  }

  async subir(imagen: Blob): Promise<string | null> {
    return (await this.http.enviarArchivo<EstadoDelLogoDTO>(RUTA, imagen)).actualizadoEn
  }

  quitar(): Promise<void> {
    return this.http.eliminar(RUTA)
  }
}
