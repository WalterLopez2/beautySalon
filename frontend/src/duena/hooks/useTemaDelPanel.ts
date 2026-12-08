// El tema del panel en pantalla: el que se eligio y como cambiarlo. Las reglas
// (que se guarda, que pasa si el navegador no deja) viven en PreferenciaDeTema.

import { useState } from 'react'
import {
  aplicarTema,
  guardarPreferencia,
  leerPreferencia,
  siguientePreferencia,
  type Almacen,
  type PreferenciaDeTema,
} from '../features/tema/PreferenciaDeTema.ts'

interface TemaEnPantalla {
  preferencia: PreferenciaDeTema
  siguiente: PreferenciaDeTema
  cambiar: () => void
}

export function useTemaDelPanel(almacen: Almacen | null, raiz: HTMLElement): TemaEnPantalla {
  const [preferencia, setPreferencia] = useState(() => leerPreferencia(almacen))

  const siguiente = siguientePreferencia(preferencia)

  function cambiar(): void {
    setPreferencia(siguiente)
    guardarPreferencia(almacen, siguiente)
    aplicarTema(raiz, siguiente)
  }

  return { preferencia, siguiente, cambiar }
}
