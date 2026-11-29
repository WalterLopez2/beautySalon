// "Nuestra esencia": quienes son, contado por la duena en Mi salon. Si no
// escribio nada, la seccion no aparece (ni su espacio).

import type { Salon } from '../features/salon/Salon.ts'
import { SECCIONES } from './secciones.ts'

interface Props {
  salon: Salon | null
}

export function SeccionEsencia({ salon }: Props) {
  const parrafos = salon?.parrafosDeLaEsencia() ?? []
  if (parrafos.length === 0) return null

  return (
    <section id={SECCIONES.esencia} className="seccion esencia" aria-labelledby="titulo-esencia">
      <div className="contenedor esencia__contenido">
        <h2 id="titulo-esencia" className="seccion__titulo">
          Nuestra esencia
        </h2>
        <div className="esencia__texto">
          {parrafos.map((parrafo, posicion) => (
            <p key={posicion}>{parrafo}</p>
          ))}
        </div>
        {salon?.nombre && <p className="esencia__firma">{salon.nombre}</p>}
      </div>
    </section>
  )
}
