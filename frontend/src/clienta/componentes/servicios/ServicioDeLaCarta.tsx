// Un servicio en la carta: el nombre y el precio en una linea, y debajo la
// duracion y la descripcion. Solo presentacion: el formato de precio y
// duracion lo da el dominio.

import type { Servicio } from '../../../compartido/dominio/Servicio.ts'

interface Props {
  servicio: Servicio
}

export function ServicioDeLaCarta({ servicio }: Props) {
  return (
    <li className="carta__servicio">
      <div className="carta__linea">
        <h4 className="carta__nombre">{servicio.nombre}</h4>
        <strong className="carta__precio">{servicio.precioFormateado()}</strong>
      </div>
      <p className="carta__descripcion">
        <span className="carta__duracion">{servicio.duracionFormateada()}</span>
        {servicio.descripcion && ` · ${servicio.descripcion}`}
      </p>
    </li>
  )
}
