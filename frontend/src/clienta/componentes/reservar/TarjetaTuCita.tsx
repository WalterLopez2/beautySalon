// La tarjeta "Tu cita": va sumando lo que la clienta elige (servicios, dia,
// hora y total) y tiene el boton para seguir; en el ultimo paso confirma la
// cita. Solo presentacion: las cuentas las hace SolicitudDeCita.

import { esFechaValida } from '../../../compartido/utils/fecha.ts'
import { formatearDuracion, formatearFecha, formatearLempiras } from '../../../compartido/utils/formato.ts'
import type { SolicitudDeCita } from '../../features/agendamiento/SolicitudDeCita.ts'

interface Props {
  solicitud: SolicitudDeCita
  textoParaContinuar: string | null // null = ultimo paso: el boton confirma
  puedeContinuar: boolean
  enviando: boolean
  alContinuar: () => void
}

const POR_ELEGIR = 'Por elegir'

export function TarjetaTuCita({ solicitud, textoParaContinuar, puedeContinuar, enviando, alContinuar }: Props) {
  const hayServicios = solicitud.servicios.length > 0
  const franja = solicitud.franja()

  return (
    <section className="tu-cita" aria-labelledby="titulo-tu-cita">
      <h3 id="titulo-tu-cita" className="tu-cita__titulo">
        Tu cita
      </h3>
      <div>
        <p className="tu-cita__servicios">{hayServicios ? solicitud.nombres() : 'Elige tus servicios'}</p>
        {hayServicios && <p className="tu-cita__duracion">{formatearDuracion(solicitud.duracionMin())}</p>}
      </div>
      <dl className="tu-cita__detalle">
        <div>
          <dt>Dia</dt>
          <dd className={esFechaValida(solicitud.fecha) ? 'fecha-en-palabras' : undefined}>
            {esFechaValida(solicitud.fecha) ? formatearFecha(solicitud.fecha) : POR_ELEGIR}
          </dd>
        </div>
        <div>
          <dt>Hora</dt>
          <dd>{franja ? franja.etiqueta() : POR_ELEGIR}</dd>
        </div>
      </dl>
      <p className="tu-cita__total">
        <span>Total</span>
        <strong>{formatearLempiras(solicitud.precio())}</strong>
      </p>
      {textoParaContinuar ? (
        <button type="button" className="boton tu-cita__boton" disabled={!puedeContinuar} onClick={alContinuar}>
          {textoParaContinuar}
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </button>
      ) : (
        <button type="submit" className="boton tu-cita__boton" disabled={enviando}>
          {enviando ? 'Agendando...' : 'Confirmar mi cita'}
        </button>
      )}
    </section>
  )
}
