// Repaso de lo elegido antes de confirmar. Solo aparece cuando ya hay
// servicios, dia y hora; el contacto no se repite.

import { esFechaValida } from '../../../compartido/utils/fecha.ts'
import { formatearLempiras } from '../../../compartido/utils/formato.ts'
import type { SolicitudDeCita } from '../../features/agendamiento/SolicitudDeCita.ts'
import { DetalleDeCita } from '../DetalleDeCita.tsx'

interface Props {
  solicitud: SolicitudDeCita
}

export function ResumenDeLaSolicitud({ solicitud }: Props) {
  const { fecha } = solicitud
  const franja = solicitud.franja()
  if (!franja || !esFechaValida(fecha)) return null

  return (
    <DetalleDeCita
      servicio={solicitud.nombres()}
      fecha={fecha}
      horario={franja.etiqueta()}
      precio={formatearLempiras(solicitud.precio())}
    />
  )
}
