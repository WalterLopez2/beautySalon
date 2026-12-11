// Un servicio en su tarjeta: nombre y precio arriba, la duracion en una
// etiqueta, la descripcion y "Reservar", que lleva a Reservar con este
// servicio ya elegido. Solo presentacion: el formato lo da el dominio.

import type { Servicio } from '../../../compartido/dominio/Servicio.ts'
import { SECCIONES } from '../secciones.ts'

interface Props {
  servicio: Servicio
  alReservar: (servicio: Servicio) => void
}

export function ServicioDeLaCarta({ servicio, alReservar }: Props) {
  const idDelNombre = `servicio-${servicio.id}`

  return (
    <li>
      <article className="tarjeta-servicio" aria-labelledby={idDelNombre}>
        <div className="tarjeta-servicio__linea">
          <h4 id={idDelNombre} className="tarjeta-servicio__nombre">
            {servicio.nombre}
          </h4>
          <strong className="tarjeta-servicio__precio">{servicio.precioFormateado()}</strong>
        </div>
        <span className="tarjeta-servicio__duracion">
          <IconoDeReloj />
          {servicio.duracionFormateada()}
        </span>
        {servicio.descripcion && <p className="tarjeta-servicio__descripcion">{servicio.descripcion}</p>}
        {/* Un enlace de verdad: lleva a Reservar aunque falle el JavaScript. */}
        <a
          className="tarjeta-servicio__reservar"
          href={`#${SECCIONES.reservar}`}
          aria-label={`Reservar ${servicio.nombre}`}
          onClick={() => alReservar(servicio)}
        >
          Reservar
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </a>
      </article>
    </li>
  )
}

function IconoDeReloj() {
  return (
    <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  )
}
