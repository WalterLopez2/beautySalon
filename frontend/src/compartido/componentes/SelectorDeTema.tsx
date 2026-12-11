// Un solo boton con el tema actual (Automatico, Claro u Oscuro): al tocarlo
// pasa al siguiente. Esta en el encabezado de la pagina publica, y en el login
// y el panel de la duena. Sin logica propia: todo lo maneja useTema.
//
// Al pasar el mouse dice a que cambia; los lectores de pantalla oyen el tema
// actual y el siguiente.

import type { ReactNode } from 'react'
import {
  almacenDelNavegador,
  type Almacen,
  type LugarDelTema,
  type PreferenciaDeTema,
} from '../dominio/PreferenciaDeTema.ts'
import { useTema } from '../hooks/useTema.ts'

const TEXTOS: Record<PreferenciaDeTema, string> = {
  automatico: 'Automatico',
  claro: 'Claro',
  oscuro: 'Oscuro',
}

// Medio circulo (sigue al equipo), sol y luna. Toman el color del texto.
const ICONOS: Record<PreferenciaDeTema, ReactNode> = {
  automatico: (
    <>
      <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" />
    </>
  ),
  claro: (
    <>
      <circle cx="12" cy="12" r="4" fill="currentColor" />
      <path
        d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </>
  ),
  oscuro: <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" fill="currentColor" />,
}

const NOMBRE_DEL_LUGAR: Record<LugarDelTema, string> = {
  pagina: 'Tema de la pagina',
  panel: 'Tema del panel',
}

interface Props {
  lugar: LugarDelTema
  // Se pueden cambiar en las pruebas; en la pagina son los del navegador.
  almacen?: Almacen | null
  raiz?: HTMLElement
}

export function SelectorDeTema({ lugar, almacen = almacenDelNavegador(), raiz = document.documentElement }: Props) {
  const { preferencia, siguiente, cambiar } = useTema(lugar, almacen, raiz)

  return (
    <button
      type="button"
      className="boton-de-tema"
      aria-label={`${NOMBRE_DEL_LUGAR[lugar]}: ${TEXTOS[preferencia]}. Cambiar a ${TEXTOS[siguiente]}`}
      title={`Cambiar a ${TEXTOS[siguiente]}`}
      onClick={cambiar}
    >
      <svg className="boton-de-tema__icono" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
        {ICONOS[preferencia]}
      </svg>
      <span className="boton-de-tema__texto">{TEXTOS[preferencia]}</span>
    </button>
  )
}
