// Cambiar el dia que se mira: anterior, hoy, siguiente o uno elegido.

import { hoy, sumarDias } from '../../compartido/utils/fecha.ts'
import { formatearFecha } from '../../compartido/utils/formato.ts'

interface Props {
  fecha: string
  onCambiar: (fecha: string) => void
  // A que fecha llevan "Anterior" y "Siguiente". Por defecto, un dia; en
  // Ingresos, una semana o un mes de calendario.
  desplazar?: (fecha: string, direccion: -1 | 1) => string
  // Lo que se lee debajo; por defecto, la fecha elegida en palabras.
  titulo?: string
}

export function SelectorDeFecha({ fecha, onCambiar, desplazar = sumarDias, titulo = formatearFecha(fecha) }: Props) {
  return (
    <div className="selector-fecha" role="group" aria-label="Elegir fecha">
      <button type="button" onClick={() => onCambiar(desplazar(fecha, -1))}>
        Anterior
      </button>
      <button type="button" onClick={() => onCambiar(hoy())}>
        Hoy
      </button>
      <button type="button" onClick={() => onCambiar(desplazar(fecha, 1))}>
        Siguiente
      </button>
      <input
        className="selector-fecha__calendario"
        type="date"
        aria-label="Fecha"
        value={fecha}
        onChange={(evento) => evento.target.value && onCambiar(evento.target.value)}
      />
      <p className="selector-fecha__texto">{titulo}</p>
    </div>
  )
}
