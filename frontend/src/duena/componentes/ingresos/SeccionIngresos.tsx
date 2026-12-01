// Ingresos por dia, semana o mes: las cifras de un vistazo, el desglose del
// periodo (la semana por dia, el mes por semana, el dia con sus citas) y los
// servicios que mas vendieron. Las cuentas las hace ResumenDeIngresos.

import { useState } from 'react'
import {
  formatearDiaCorto,
  formatearFecha,
  formatearHora,
  formatearLempiras,
  formatearMes,
} from '../../../compartido/utils/formato.ts'
import { PeriodoDeIngresos, type TipoDePeriodo, type Tramo } from '../../features/ingresos/PeriodoDeIngresos.ts'
import type { Comparacion, ResumenDeIngresos } from '../../features/ingresos/ResumenDeIngresos.ts'
import { useResumenDeIngresos } from '../../hooks/useResumenDeIngresos.ts'
import { EstadoDeConsulta } from '../EstadoDeConsulta.tsx'
import { SelectorDeFecha } from '../SelectorDeFecha.tsx'
import { FilaConBarra } from './FilaConBarra.tsx'

interface TextosDelPeriodo {
  boton: string
  total: string
  desglose: string
  sinVentas: string
  anterior: string // para comparar: "que la semana anterior"
}

// Lo que cambia en la pantalla segun el periodo elegido.
const TEXTOS: Record<TipoDePeriodo, TextosDelPeriodo> = {
  dia: {
    boton: 'Dia',
    total: 'Total del dia',
    desglose: 'Citas atendidas',
    sinVentas: 'Sin ventas este dia.',
    anterior: 'el dia anterior',
  },
  semana: {
    boton: 'Semana',
    total: 'Total de la semana',
    desglose: 'Por dia',
    sinVentas: 'Sin ventas esta semana.',
    anterior: 'la semana anterior',
  },
  mes: {
    boton: 'Mes',
    total: 'Total del mes',
    desglose: 'Por semana',
    sinVentas: 'Sin ventas este mes.',
    anterior: 'el mes anterior',
  },
}

const TIPOS: readonly TipoDePeriodo[] = ['dia', 'semana', 'mes']

interface Props {
  fecha: string
  onCambiarFecha: (fecha: string) => void
}

export function SeccionIngresos({ fecha, onCambiarFecha }: Props) {
  const [tipo, setTipo] = useState<TipoDePeriodo>('semana')
  const { resumen, comparacion, cargando, error, recargar } = useResumenDeIngresos(tipo, fecha)
  const textos = TEXTOS[tipo]
  const servicios = resumen.serviciosMasVendidos()

  return (
    <section aria-labelledby="titulo-ingresos">
      <div className="encabezado-seccion">
        <h2 id="titulo-ingresos">Ingresos</h2>
        <div className="selector-de-vista" role="group" aria-label="Ver los ingresos por">
          {TIPOS.map((opcion) => (
            <button key={opcion} type="button" aria-pressed={tipo === opcion} onClick={() => setTipo(opcion)}>
              {TEXTOS[opcion].boton}
            </button>
          ))}
        </div>
      </div>

      <SelectorDeFecha
        fecha={fecha}
        onCambiar={onCambiarFecha}
        desplazar={(desde, direccion) => desplazarPeriodo(tipo, desde, direccion)}
        titulo={tituloDelPeriodo(resumen.periodo)}
      />

      <EstadoDeConsulta cargando={cargando} error={error} onReintentar={recargar}>
        <dl className="cifras">
          <div className="cifras__dato">
            <dt>{textos.total}</dt>
            <dd>{formatearLempiras(resumen.total())}</dd>
            <FrenteAlAnterior comparacion={comparacion} anterior={textos.anterior} />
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
          <section className="grafico-panel" aria-labelledby="titulo-desglose">
            <h3 id="titulo-desglose">{textos.desglose}</h3>
            {tipo === 'dia' ? (
              <CitasDelDia resumen={resumen} sinVentas={textos.sinVentas} />
            ) : (
              <Desglose resumen={resumen} />
            )}
          </section>

          <section className="grafico-panel" aria-labelledby="titulo-servicios-vendidos">
            <h3 id="titulo-servicios-vendidos">Servicios mas vendidos</h3>
            {servicios.length === 0 ? (
              <p className="seccion-vacia">{textos.sinVentas}</p>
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

// Debajo del total: si subio o bajo frente al periodo anterior. La flecha es
// solo visual; el texto ya dice "mas" o "menos".
function FrenteAlAnterior({ comparacion, anterior }: { comparacion: Comparacion; anterior: string }) {
  const { diferencia, porcentaje, tendencia } = comparacion
  if (porcentaje === null) {
    // Sin ventas en ninguno de los dos no hay nada que comparar.
    if (tendencia === 'igual') return null
    return <dd className="cifras__comparacion">{`Sin ventas ${anterior}`}</dd>
  }
  if (tendencia === 'igual') {
    return <dd className="cifras__comparacion">{`Igual que ${anterior}`}</dd>
  }

  const masOMenos = tendencia === 'sube' ? 'mas' : 'menos'
  return (
    <dd className={`cifras__comparacion cifras__comparacion--${tendencia}`}>
      <span aria-hidden="true">{tendencia === 'sube' ? '▲' : '▼'} </span>
      {`${Math.round(Math.abs(porcentaje))}% ${masOMenos} que ${anterior} (${formatearLempiras(Math.abs(diferencia))})`}
    </dd>
  )
}

// La semana por dia y el mes por semana, con una barra cada uno.
function Desglose({ resumen }: { resumen: ResumenDeIngresos }) {
  return (
    <ol className="barras">
      {resumen.desglose().map((tramo) => (
        <FilaConBarra
          key={tramo.desde}
          etiqueta={resumen.periodo.tipo === 'mes' ? diasDelTramo(tramo) : formatearDiaCorto(tramo.desde)}
          proporcion={tramo.proporcion}
          valor={formatearLempiras(tramo.total)}
          detalle={cantidadDeCitas(tramo.citasAtendidas)}
        />
      ))}
    </ol>
  )
}

// En el dia no hay barras que comparar: se ve cada cita atendida.
function CitasDelDia({ resumen, sinVentas }: { resumen: ResumenDeIngresos; sinVentas: string }) {
  const citas = resumen.atendidas()
  if (citas.length === 0) return <p className="seccion-vacia">{sinVentas}</p>

  return (
    <ol className="citas-del-dia">
      {citas.map((cita) => (
        <li key={cita.id} className="citas-del-dia__fila">
          <span className="citas-del-dia__hora">{formatearHora(cita.franja.inicio)}</span>
          <span className="citas-del-dia__servicio">{cita.servicioNombre}</span>
          <span className="citas-del-dia__precio">{cita.precioFormateado()}</span>
        </li>
      ))}
    </ol>
  )
}

function desplazarPeriodo(tipo: TipoDePeriodo, fecha: string, direccion: -1 | 1): string {
  const periodo = PeriodoDeIngresos.de(tipo, fecha)
  return (direccion === -1 ? periodo.anterior() : periodo.siguiente()).desde
}

function tituloDelPeriodo(periodo: PeriodoDeIngresos): string {
  switch (periodo.tipo) {
    case 'dia':
      return formatearFecha(periodo.desde)
    case 'semana':
      return `Semana del ${formatearFecha(periodo.desde)} al ${formatearFecha(periodo.hasta)}`
    case 'mes':
      return formatearMes(periodo.desde)
  }
}

// "2-8" (o "1" si esa semana del mes tiene un solo dia).
function diasDelTramo({ desde, hasta }: Tramo): string {
  const dia = (fecha: string) => String(Number(fecha.slice(8)))
  return desde === hasta ? dia(desde) : `${dia(desde)}-${dia(hasta)}`
}

function cantidadDeCitas(cantidad: number): string {
  return cantidad === 1 ? '1 cita' : `${cantidad} citas`
}
