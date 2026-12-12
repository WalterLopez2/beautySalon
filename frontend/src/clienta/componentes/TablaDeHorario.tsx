// Los dias y horas de atencion del salon, con los dias seguidos de iguales
// horas juntos ("Lunes a viernes") y el tramo de hoy resaltado. Todo sale del
// horario que la duena configura en el panel.

import { formatearHora } from '../../compartido/utils/formato.ts'
import type { HorarioDeAtencion } from '../features/salon/HorarioDeAtencion.ts'

interface Props {
  horario: HorarioDeAtencion
  hoy: string // YYYY-MM-DD, con la fecha del salon
}

export function TablaDeHorario({ horario, hoy }: Props) {
  if (horario.estaVacio()) return null

  return (
    <div className="horario-atencion">
      <h3 className="horario-atencion__titulo">Horario de atencion</h3>
      <ul className="horario-atencion__dias">
        {horario.tramos(hoy).map(({ dias, horas, incluyeHoy }) => (
          <li
            key={dias}
            className={incluyeHoy ? 'horario-atencion__dia horario-atencion__dia--hoy' : 'horario-atencion__dia'}
            aria-current={incluyeHoy ? 'date' : undefined}
          >
            <span>
              {dias}
              {incluyeHoy && <span className="horario-atencion__hoy"> (hoy)</span>}
            </span>
            <span>{horas ? `${formatearHora(horas.apertura)} - ${formatearHora(horas.cierre)}` : 'Cerrado'}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
