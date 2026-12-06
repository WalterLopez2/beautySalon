// Automatico, Claro u Oscuro. Esta en el login y en el panel, junto a
// "Cerrar sesion". Sin logica propia: todo lo maneja useTemaDelPanel.
//
// Cada opcion lleva un icono y su texto. En el lateral del panel se ven solo
// los iconos (no hay lugar), con su nombre al pasar el mouse; el texto sigue
// ahi para los lectores de pantalla.

import type { ReactNode } from 'react'
import {
  almacenDelNavegador,
  PREFERENCIAS_DE_TEMA,
  type Almacen,
  type PreferenciaDeTema,
} from '../features/tema/PreferenciaDeTema.ts'
import { useTemaDelPanel } from '../hooks/useTemaDelPanel.ts'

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

interface Props {
  // Se pueden cambiar en las pruebas; en la pagina son los del navegador.
  almacen?: Almacen | null
  raiz?: HTMLElement
}

export function SelectorDeTema({ almacen = almacenDelNavegador(), raiz = document.documentElement }: Props) {
  const { preferencia, elegir } = useTemaDelPanel(almacen, raiz)

  return (
    <div className="selector-de-vista selector-de-tema" role="group" aria-label="Tema del panel">
      {PREFERENCIAS_DE_TEMA.map((opcion) => (
        <button
          key={opcion}
          type="button"
          title={TEXTOS[opcion]}
          aria-pressed={preferencia === opcion}
          onClick={() => elegir(opcion)}
        >
          <svg className="selector-de-tema__icono" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            {ICONOS[opcion]}
          </svg>
          <span className="selector-de-tema__texto">{TEXTOS[opcion]}</span>
        </button>
      ))}
    </div>
  )
}
