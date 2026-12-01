// Ingresos de la semana: las cifras de un vistazo, cuanto dejo cada dia y
// que servicios vendieron mas. Las cuentas las hace ResumenDeIngresos.

import { formatearDiaCorto, formatearFecha, formatearLempiras } from '../../../compartido/utils/formato.ts'
import { useResumenDeIngresos } from '../../hooks/useResumenDeIngresos.ts'
import { EstadoDeConsulta } from '../EstadoDeConsulta.tsx'
import { SelectorDeFecha } from '../SelectorDeFecha.tsx'
import { FilaConBarra } from './FilaConBarra.tsx'

interface Props {
  fecha: string
  onCambiarFecha: (fecha: string) => void
}

export function SeccionIngresos({ fecha, onCambiarFecha }: Props) {
  const { resumen, cargando, error, recargar } = useResumenDeIngresos('semana', fecha)
  const servicios = resumen.serviciosMasVendidos()

  return (
    <section aria-labelledby="titulo-ingresos">
      <h2 id="titulo-ingresos">Ingresos</h2>
      <SelectorDeFecha
        fecha={fecha}
        onCambiar={onCambiarFecha}
        paso={7}
        titulo={`Semana del ${formatearFecha(resumen.periodo.desde)} al ${formatearFecha(resumen.periodo.hasta)}`}
      />

      <EstadoDeConsulta cargando={cargando} error={error} onReintentar={recargar}>
        <dl className="cifras">
          <div className="cifras__dato">
            <dt>Total de la semana</dt>
            <dd>{formatearLempiras(resumen.total())}</dd>
          </div>
          <div className="cifras__dato">
            <dt>Citas atendidas</dt>
            <dd>{resumen.citasAtendidas()}</dd>
          </div>
          <div className="cifras__dato">
            <dt>Promedio por cita</dt>
            <dd>{formatearLempiras(resumen.promedioPorCita())}</dd>
          </div>
        </dl>

        <div className="ingresos">
          <section className="grafico-panel" aria-labelledby="titulo-por-dia">
            <h3 id="titulo-por-dia">Por dia</h3>
            <ol className="barras">
              {resumen.desglose().map((dia) => (
                <FilaConBarra
                  key={dia.desde}
                  etiqueta={formatearDiaCorto(dia.desde)}
                  proporcion={dia.proporcion}
                  valor={formatearLempiras(dia.total)}
                  detalle={cantidadDeCitas(dia.citasAtendidas)}
                />
              ))}
            </ol>
          </section>

          <section className="grafico-panel" aria-labelledby="titulo-servicios-vendidos">
            <h3 id="titulo-servicios-vendidos">Servicios mas vendidos</h3>
            {servicios.length === 0 ? (
              <p className="seccion-vacia">Sin ventas esta semana.</p>
            ) : (
              <ol className="barras barras--servicios">
                {servicios.map((servicio) => (
                  <FilaConBarra
                    key={servicio.servicioNombre}
                    etiqueta={servicio.servicioNombre}
                    proporcion={servicio.proporcion}
                    valor={formatearLempiras(servicio.total)}
                    detalle={cantidadDeCitas(servicio.veces)}
                  />
                ))}
              </ol>
            )}
          </section>
        </div>
      </EstadoDeConsulta>
    </section>
  )
}

function cantidadDeCitas(cantidad: number): string {
  return cantidad === 1 ? '1 cita' : `${cantidad} citas`
}
