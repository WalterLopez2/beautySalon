// Una fila del grafico de ingresos: que es, su barra y cuanto dejo. El largo
// de la barra (`proporcion`, de 0 a 1) ya viene calculado por el dominio.

import type { CSSProperties } from 'react'

interface Props {
  etiqueta: string
  proporcion: number
  valor: string
  detalle: string
}

export function FilaConBarra({ etiqueta, proporcion, valor, detalle }: Props) {
  // La variable CSS la pone React desde JavaScript, asi que la CSP la permite.
  const largo = { '--proporcion': proporcion } as CSSProperties

  return (
    <li className="barras__fila">
      <span className="barras__etiqueta">{etiqueta}</span>
      <span className="barras__pista" aria-hidden="true">
        <span className="barras__relleno" style={largo} />
      </span>
      <span className="barras__valor">
        {valor} <span className="barras__detalle">{detalle}</span>
      </span>
    </li>
  )
}
