// La barra de pasos de la reserva: el actual en dorado y los que ya se pueden
// abrir son botones para volver. Solo presentacion: a cual se puede ir lo
// dice AvanceDeLaReserva.

import { PASOS_DE_LA_RESERVA, type PasoDeLaReserva } from '../../features/agendamiento/AvanceDeLaReserva.ts'

interface Props {
  actual: PasoDeLaReserva
  puedeIrA: (paso: PasoDeLaReserva) => boolean
  onIr: (paso: PasoDeLaReserva) => void
}

export function BarraDePasos({ actual, puedeIrA, onIr }: Props) {
  const indiceActual = PASOS_DE_LA_RESERVA.findIndex((paso) => paso.id === actual)

  return (
    <ol className="barra-de-pasos" aria-label="Pasos de la reserva">
      {PASOS_DE_LA_RESERVA.map(({ id, titulo }, indice) => {
        const numero = indice + 1
        const estado = indice < indiceActual ? 'hecho' : indice === indiceActual ? 'actual' : 'pendiente'
        const contenido = (
          <>
            <span className="barra-de-pasos__numero">{numero}</span>
            {titulo}
          </>
        )
        return (
          <li
            key={id}
            className={`barra-de-pasos__paso barra-de-pasos__paso--${estado}`}
            aria-current={id === actual ? 'step' : undefined}
          >
            {id !== actual && puedeIrA(id) ? (
              <button type="button" className="barra-de-pasos__etiqueta" aria-label={`Paso ${numero}: ${titulo}`} onClick={() => onIr(id)}>
                {contenido}
              </button>
            ) : (
              <span className="barra-de-pasos__etiqueta">{contenido}</span>
            )}
          </li>
        )
      })}
    </ol>
  )
}
