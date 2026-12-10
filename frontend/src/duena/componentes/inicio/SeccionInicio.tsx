// Inicio del panel: tres numeros que llevan a su seccion y lo que sigue hoy.
// Solo dibuja; las cuentas estan en InicioDelPanel.

import { formatearFecha, formatearHora, formatearLempiras } from '../../../compartido/utils/formato.ts'
import { useInicioDelPanel } from '../../hooks/useInicioDelPanel.ts'
import { EstadoDeConsulta } from '../EstadoDeConsulta.tsx'
import type { IdDeSeccion } from '../secciones.ts'

interface Props {
  onIr: (seccion: IdDeSeccion) => void
}

export function SeccionInicio({ onIr }: Props) {
  const { inicio, ahoraMin, cargando, error, recargar } = useInicioDelPanel()
  const citasDeHoy = inicio.citasDeHoy()
  const queSigue = inicio.loQueSigue(ahoraMin)

  return (
    <section aria-labelledby="titulo-inicio" className="inicio-panel">
      <div className="encabezado-seccion">
        <h2 id="titulo-inicio">Inicio</h2>
        <p className="inicio-panel__fecha">{formatearFecha(inicio.hoy)}</p>
      </div>

      <EstadoDeConsulta cargando={cargando} error={error} onReintentar={recargar}>
        <div className="inicio-panel__datos">
          <button
            type="button"
            className="inicio-panel__dato"
            data-destacado={inicio.porConfirmar() > 0 || undefined}
            onClick={() => onIr('agenda')}
          >
            <strong>{inicio.porConfirmar()}</strong> <span>por confirmar</span>
          </button>
          <button type="button" className="inicio-panel__dato" onClick={() => onIr('agenda')}>
            <strong>{citasDeHoy}</strong> <span>{citasDeHoy === 1 ? 'cita hoy' : 'citas hoy'}</span>
          </button>
          <button type="button" className="inicio-panel__dato" onClick={() => onIr('ingresos')}>
            <strong>{formatearLempiras(inicio.ingresosDelMes())}</strong> <span>este mes</span>
          </button>
        </div>

        <div className="inicio-panel__sigue">
          <h3 id="titulo-que-sigue">Lo que sigue hoy</h3>
          {queSigue.length === 0 ? (
            <p className="inicio-panel__vacio">No quedan citas por hoy.</p>
          ) : (
            <ul aria-labelledby="titulo-que-sigue" className="inicio-panel__lista">
              {queSigue.map((item) => (
                <li key={item.id} className="inicio-panel__cita">
                  <span className="inicio-panel__hora">{formatearHora(item.cita.franja.inicio)}</span>
                  <span className="inicio-panel__quien">
                    {item.nombreEscrito}
                    <span className="inicio-panel__servicio">{item.cita.servicioNombre}</span>
                  </span>
                  {item.cita.estaPendiente() && <span className="inicio-panel__etiqueta">Por confirmar</span>}
                </li>
              ))}
            </ul>
          )}
        </div>
      </EstadoDeConsulta>
    </section>
  )
}
