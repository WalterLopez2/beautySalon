// Agenda: lo que falta confirmar de cualquier dia y, del dia elegido, su
// resumen y la lista de citas con sus acciones. Con "Mes" se ve el mes entero
// y al tocar un dia se vuelve a su agenda. En el dia, "Nueva cita" agenda a
// mano la de una clienta que llamo por telefono.

import { useState } from 'react'
import type { EstadoCita } from '../../../compartido/tipos/api.ts'
import { formatearLempiras } from '../../../compartido/utils/formato.ts'
import { useAgendaDelPanel } from '../../hooks/useAgendaDelPanel.ts'
import { useCatalogoDelPanel } from '../../hooks/useCatalogoDelPanel.ts'
import { useCitaManual } from '../../hooks/useCitaManual.ts'
import { useSolicitudesPorConfirmar } from '../../hooks/useSolicitudesPorConfirmar.ts'
import type { CitaDelPanel } from '../../features/agenda/CitaDelPanel.ts'
import { EstadoDeConsulta } from '../EstadoDeConsulta.tsx'
import { SelectorDeFecha } from '../SelectorDeFecha.tsx'
import { CodigoDeLaCitaManual } from './CodigoDeLaCitaManual.tsx'
import { FormularioDeCitaManual } from './FormularioDeCitaManual.tsx'
import { SolicitudesPorConfirmar } from './SolicitudesPorConfirmar.tsx'
import { TarjetaDeCita } from './TarjetaDeCita.tsx'
import { VistaDelMes } from './VistaDelMes.tsx'

type Vista = 'dia' | 'mes'

interface Props {
  fecha: string
  onCambiarFecha: (fecha: string) => void
}

export function SeccionAgenda({ fecha, onCambiarFecha }: Props) {
  const porConfirmar = useSolicitudesPorConfirmar()
  const [vista, setVista] = useState<Vista>('dia')
  // El mes que se mira; al entrar, el del dia elegido.
  const [mesVisible, setMesVisible] = useState(fecha)

  function verDia(dia: string): void {
    onCambiarFecha(dia)
    setVista('dia')
  }

  function verMes(): void {
    setMesVisible(fecha)
    setVista('mes')
  }

  return (
    <section aria-labelledby="titulo-agenda">
      <div className="encabezado-seccion">
        <h2 id="titulo-agenda">Agenda</h2>
        <div className="selector-de-vista" role="group" aria-label="Ver la agenda por">
          <button type="button" aria-pressed={vista === 'dia'} onClick={() => setVista('dia')}>
            Dia
          </button>
          <button type="button" aria-pressed={vista === 'mes'} onClick={verMes}>
            Mes
          </button>
        </div>
      </div>
      <SolicitudesPorConfirmar
        solicitudes={porConfirmar.solicitudes}
        cargando={porConfirmar.cargando}
        error={porConfirmar.error}
        onReintentar={porConfirmar.recargar}
        onVerDia={verDia}
      />

      {vista === 'mes' ? (
        <VistaDelMes fechaDelMes={mesVisible} onCambiarMes={setMesVisible} onVerDia={verDia} />
      ) : (
        <AgendaDelDia
          fecha={fecha}
          onCambiarFecha={onCambiarFecha}
          onCambioDeEstado={porConfirmar.recargar}
        />
      )}
    </section>
  )
}

interface PropsDelDia {
  fecha: string
  onCambiarFecha: (fecha: string) => void
  onCambioDeEstado: () => void
}

// La agenda de un dia: su resumen y sus citas con las acciones.
function AgendaDelDia({ fecha, onCambiarFecha, onCambioDeEstado }: PropsDelDia) {
  const { agenda, cargando, error, recargar, citaEnProceso, errorDeAccion, cambiarEstado } =
    useAgendaDelPanel(fecha)
  const citaManual = useCitaManual()
  const { servicios } = useCatalogoDelPanel()
  const serviciosActivos = servicios.filter((servicio) => servicio.activo)

  async function cambiarYActualizar(item: CitaDelPanel, estado: EstadoCita): Promise<void> {
    await cambiarEstado(item, estado)
    onCambioDeEstado()
  }

  // Al agendar se muestra el dia de la cita nueva, con la cita ya en la lista.
  async function agendarYMostrar(): Promise<void> {
    const agendada = await citaManual.guardar()
    if (!agendada) return
    if (agendada.cita.cita.fecha === fecha) recargar()
    else onCambiarFecha(agendada.cita.cita.fecha)
  }

  return (
    <>
      <SelectorDeFecha fecha={fecha} onCambiar={onCambiarFecha} />

      {citaManual.agendada && <CodigoDeLaCitaManual agendada={citaManual.agendada} onCerrar={citaManual.cerrarCodigo} />}

      {citaManual.borrador ? (
        <FormularioDeCitaManual
          borrador={citaManual.borrador}
          servicios={serviciosActivos}
          guardando={citaManual.guardando}
          errores={citaManual.errores}
          onCambiar={citaManual.cambiar}
          onEnviar={() => void agendarYMostrar()}
          onCancelar={citaManual.cancelar}
        />
      ) : (
        <div className="acciones-panel">
          <button type="button" className="boton-principal" onClick={() => citaManual.abrir(fecha)}>
            + Nueva cita
          </button>
        </div>
      )}

      <EstadoDeConsulta cargando={cargando} error={error} onReintentar={recargar}>
        <dl className="cifras">
          <div className="cifras__dato">
            <dt>Por confirmar</dt>
            <dd>{agenda.porConfirmar().length}</dd>
          </div>
          <div className="cifras__dato">
            <dt>Cobrado</dt>
            <dd>{formatearLempiras(agenda.ingresoCobrado())}</dd>
          </div>
          <div className="cifras__dato">
            <dt>Esperado</dt>
            <dd>{formatearLempiras(agenda.ingresoEsperado())}</dd>
          </div>
        </dl>

        {errorDeAccion && (
          <p className="agenda__error" role="alert">
            {errorDeAccion}
          </p>
        )}

        {agenda.estaVacia() ? (
          <p className="agenda__vacia">No hay citas este dia.</p>
        ) : (
          <ol className="agenda__citas">
            {agenda.todas().map((item) => (
              <li key={item.id}>
                <TarjetaDeCita
                  item={item}
                  enProceso={citaEnProceso === item.id}
                  onCambiarEstado={(estado) => void cambiarYActualizar(item, estado)}
                />
              </li>
            ))}
          </ol>
        )}
      </EstadoDeConsulta>
    </>
  )
}
