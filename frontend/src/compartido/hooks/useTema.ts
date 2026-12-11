// El tema en pantalla (de la pagina o del panel): el que se eligio y como
// cambiarlo. Las reglas (que se guarda, que pasa si el navegador no deja)
// viven en PreferenciaDeTema.

import { useState } from 'react'
import {
  aplicarTema,
  guardarPreferencia,
  leerPreferencia,
  siguientePreferencia,
  type Almacen,
  type LugarDelTema,
  type PreferenciaDeTema,
} from '../dominio/PreferenciaDeTema.ts'

interface TemaEnPantalla {
  preferencia: PreferenciaDeTema
  siguiente: PreferenciaDeTema
  cambiar: () => void
}

export function useTema(lugar: LugarDelTema, almacen: Almacen | null, raiz: HTMLElement): TemaEnPantalla {
  const [preferencia, setPreferencia] = useState(() => leerPreferencia(almacen, lugar))

  const siguiente = siguientePreferencia(preferencia)

  function cambiar(): void {
    setPreferencia(siguiente)
    guardarPreferencia(almacen, lugar, siguiente)
    aplicarTema(raiz, siguiente)
  }

  return { preferencia, siguiente, cambiar }
}
