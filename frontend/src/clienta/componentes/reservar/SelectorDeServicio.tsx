// Lista de servicios para elegir uno o varios: una fila por servicio, con el
// nombre a un lado y la duracion y el precio al otro. Usa casillas nativas
// (escondidas a la vista, no a los lectores de pantalla): se recorren con el
// teclado y se anuncian sin trabajo extra. Las elegidas llevan borde dorado;
// al llegar al maximo de la duena se apagan las que faltan.

import type { Servicio } from '../../../compartido/dominio/Servicio.ts'

interface Props {
  servicios: readonly Servicio[]
  elegidos: readonly Servicio[]
  maximo: number // lo pone la duena en el panel
  alAlternar: (servicio: Servicio) => void
}

export function SelectorDeServicio({ servicios, elegidos, maximo, alAlternar }: Props) {
  const estaElegido = (servicio: Servicio) => elegidos.some((elegido) => elegido.id === servicio.id)
  const lleno = elegidos.length >= maximo

  return (
    <>
      <p className="paso__ayuda">{maximo === 1 ? 'Elige un servicio.' : `Puedes elegir hasta ${maximo} servicios.`}</p>
      <div className="opciones-servicio">
        {servicios.map((servicio) => (
          <label key={servicio.id} className="opcion-servicio">
            <input
              type="checkbox"
              checked={estaElegido(servicio)}
              disabled={lleno && !estaElegido(servicio)}
              onChange={() => alAlternar(servicio)}
            />
            <span className="opcion-servicio__nombre">{servicio.nombre}</span>
            <span className="opcion-servicio__detalle">
              {servicio.duracionFormateada()} · {servicio.precioFormateado()}
            </span>
          </label>
        ))}
      </div>
    </>
  )
}
