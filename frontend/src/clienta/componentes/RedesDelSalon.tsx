// Los iconos de las redes del salon. Solo salen las que la duena lleno.

import type { ReactNode } from 'react'
import type { RedSocial } from '../../compartido/utils/redesSociales.ts'
import type { RedDelSalon } from '../features/salon/Salon.ts'

interface Props {
  redes: readonly RedDelSalon[]
  nombreDelSalon: string
}

export function RedesDelSalon({ redes, nombreDelSalon }: Props) {
  if (redes.length === 0) return null

  return (
    <ul className="redes" aria-label="Redes sociales">
      {redes.map(({ red, nombre, usuario, enlace }) => (
        <li key={red}>
          <a
            className="redes__enlace"
            href={enlace}
            target="_blank"
            rel="noreferrer"
            aria-label={`${nombre} de ${nombreDelSalon || 'el salon'} (@${usuario})`}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              {ICONOS[red]}
            </svg>
          </a>
        </li>
      ))}
    </ul>
  )
}

// Dibujados aqui (trazo simple, color del texto): la CSP no deja cargar
// iconos de afuera.
const TRAZO = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const

const ICONOS: Record<RedSocial, ReactNode> = {
  instagram: (
    <g {...TRAZO}>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
    </g>
  ),
  facebook: <path {...TRAZO} d="M14.5 21v-8h2.8l.4-3.2h-3.2V7.9c0-.9.3-1.6 1.6-1.6h1.7V3.4a22 22 0 0 0-2.5-.1c-2.5 0-4.1 1.5-4.1 4.2v2.3H8.4V13h2.8v8" />,
  tiktok: <path {...TRAZO} d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.4 2.6 2.2 4.3 5 4.5" />,
}
