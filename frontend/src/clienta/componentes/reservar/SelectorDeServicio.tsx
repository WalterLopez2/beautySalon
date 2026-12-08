// Lista de servicios para elegir uno: una fila por servicio, con el nombre a
// un lado y la duracion y el precio al otro. Usa radios nativos (escondidos a
// la vista, no a los lectores de pantalla): se recorren con el teclado y se
// anuncian sin trabajo extra. El elegido se marca con el borde dorado.

import type { Servicio } from '../../../compartido/dominio/Servicio.ts'

interface Props {
  servicios: readonly Servicio[]
  seleccionado: Servicio | null
  alElegir: (servicio: Servicio) => void
}

export function SelectorDeServicio({ servicios, seleccionado, alElegir }: Props) {
  return (
    <div className="opciones-servicio">
      {servicios.map((servicio) => (
        <label key={servicio.id} className="opcion-servicio">
          <input
            type="radio"
            name="servicio"
            checked={servicio.id === seleccionado?.id}
            onChange={() => alElegir(servicio)}
          />
          <span className="opcion-servicio__nombre">{servicio.nombre}</span>
          <span className="opcion-servicio__detalle">
            {servicio.duracionFormateada()} · {servicio.precioFormateado()}
          </span>
        </label>
      ))}
    </div>
  )
}
