// Botones para guardar la cita en el calendario de la clienta: Google Calendar
// (se abre en otra pestana, con su propia cuenta) o un archivo .ics para
// iPhone, Outlook y los demas. Solo sale para citas pendientes o confirmadas.

import type { Cita } from '../../compartido/dominio/Cita.ts'
import { descargarArchivo } from '../../compartido/utils/descargar.ts'
import { CitaEnElCalendario } from '../features/agendamiento/CitaEnElCalendario.ts'
import type { Salon } from '../features/salon/Salon.ts'

interface Props {
  cita: Cita
  salon: Salon | null
}

export function AgregarAlCalendario({ cita, salon }: Props) {
  const evento = CitaEnElCalendario.para(cita, salon)
  if (!evento) return null

  return (
    <div className="agregar-al-calendario" role="group" aria-label="Guardar la cita en tu calendario">
      <a className="boton boton--chico" href={evento.enlaceDeGoogle()} target="_blank" rel="noreferrer">
        Agregar a Google Calendar
      </a>
      <button type="button" className="boton boton--chico boton--secundario" onClick={() => descargarIcs(evento)}>
        Otro calendario (.ics)
      </button>
    </div>
  )
}

// Se arma al hacer clic: la fecha de creacion del archivo es la de ese momento.
function descargarIcs(evento: CitaEnElCalendario): void {
  descargarArchivo(evento.contenidoIcs(new Date()), evento.nombreDelArchivo(), 'text/calendar;charset=utf-8')
}
