// El tema del panel en pantalla: el que se eligio y como cambiarlo. Las reglas
// (que se guarda, que pasa si el navegador no deja) viven en PreferenciaDeTema.

import { useState } from 'react'
import {
  aplicarTema,
  guardarPreferencia,
  leerPreferencia,
  type Almacen,
  type PreferenciaDeTema,
} from '../features/tema/PreferenciaDeTema.ts'

interface TemaEnPantalla {
  preferencia: PreferenciaDeTema
  elegir: (preferencia: PreferenciaDeTema) => void
}

export function useTemaDelPanel(almacen: Almacen | null, raiz: HTMLElement): TemaEnPantalla {
  const [preferencia, setPreferencia] = useState(() => leerPreferencia(almacen))

  function elegir(nueva: PreferenciaDeTema): void {
    setPreferencia(nueva)
    guardarPreferencia(almacen, nueva)
    aplicarTema(raiz, nueva)
  }

  return { preferencia, elegir }
}
