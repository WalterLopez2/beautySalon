// Despues de agendar a mano: el codigo de consulta de la clienta, que se ve
// UNA sola vez (el servidor solo guarda su hash). La duena lo copia y se lo
// manda por WhatsApp. El codigo no va en el enlace de WhatsApp: se pega a mano.

import { useState } from 'react'
import { enlaceDeWhatsApp } from '../../../compartido/utils/whatsapp.ts'
import type { CitaManualAgendada } from '../../features/agenda/repositorioAgenda.ts'

interface Props {
  agendada: CitaManualAgendada
  onCerrar: () => void
}

type EstadoDeCopia = 'sin-copiar' | 'copiado' | 'no-se-pudo'

export function CodigoDeLaCitaManual({ agendada, onCerrar }: Props) {
  const { cita, codigoDeConsulta } = agendada
  const [copia, setCopia] = useState<EstadoDeCopia>('sin-copiar')

  async function copiar(): Promise<void> {
    try {
      await navigator.clipboard.writeText(codigoDeConsulta)
      setCopia('copiado')
    } catch {
      // Sin permiso para el portapapeles: el codigo sigue a la vista.
      setCopia('no-se-pudo')
    }
  }

  return (
    <div className="aviso-panel codigo-cita-manual" role="status">
      <p>
        <strong>Cita agendada para {cita.nombreEscrito}.</strong> Este es su codigo de consulta: con el y su telefono
        puede ver su cita en la pagina. <strong>Solo se muestra ahora.</strong>
      </p>
      <p className="codigo-cita-manual__codigo" translate="no">
        {codigoDeConsulta}
      </p>
      <div className="acciones-panel">
        <button type="button" className="boton-principal" onClick={() => void copiar()}>
          {copia === 'copiado' ? 'Copiado' : 'Copiar codigo'}
        </button>
        <a className="boton-enlace" href={enlaceDeWhatsApp(cita.clienta.telefono)} target="_blank" rel="noreferrer">
          Abrir WhatsApp de la clienta
        </a>
        <button type="button" onClick={onCerrar}>
          Listo
        </button>
      </div>
      {copia === 'no-se-pudo' && <p className="campo-panel__ayuda">No se pudo copiar: escribilo a mano.</p>}
    </div>
  )
}
