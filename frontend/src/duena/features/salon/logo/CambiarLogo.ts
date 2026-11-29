// Caso de uso: la duena elige una imagen y queda como logo del salon.
// Revisa el archivo, lo redibuja (sin datos ocultos y chico) y recien ahi lo
// sube. El backend vuelve a revisar todo: esto es para avisar rapido.

import { ErrorDeValidacion } from '../../../../compartido/dominio/ErrorDeValidacion.ts'
import { erroresDelArchivo, PESO_MAXIMO_DEL_LOGO } from './ArchivoDelLogo.ts'
import type { Redibujador } from './redibujarLogo.ts'
import type { RepositorioLogo } from './repositorioLogo.ts'

export class LogoInvalido extends ErrorDeValidacion {
  constructor(errores: string[]) {
    super(errores)
    this.name = 'LogoInvalido'
  }
}

export class CambiarLogo {
  private readonly repositorio: RepositorioLogo
  private readonly redibujar: Redibujador

  constructor(repositorio: RepositorioLogo, redibujar: Redibujador) {
    this.repositorio = repositorio
    this.redibujar = redibujar
  }

  // Devuelve la version nueva del logo.
  async ejecutar(archivo: Blob): Promise<string | null> {
    const errores = erroresDelArchivo(archivo)
    if (errores.length > 0) {
      throw new LogoInvalido(errores)
    }

    const limpio = await this.redibujar(archivo)
    if (limpio.size > PESO_MAXIMO_DEL_LOGO) {
      throw new LogoInvalido(['La imagen tiene demasiado detalle para un logo. Proba con una mas simple.'])
    }
    return this.repositorio.subir(limpio)
  }
}
