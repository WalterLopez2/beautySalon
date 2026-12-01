// La agenda del mes: cada dia con cuantas citas tiene y cuantas faltan
// confirmar. Al tocar un dia se abre su agenda. Solo dibuja lo que dice
// MesDeLaAgenda.

import { DIAS_DE_LA_SEMANA } from '../../../compartido/dominio/DiasDeLaSemana.ts'
import { formatearFecha, formatearMes } from '../../../compartido/utils/formato.ts'
import { MesDeLaAgenda, type DiaDeLaAgenda } from '../../features/agenda/MesDeLaAgenda.ts'
import { useMesDeLaAgenda } from '../../hooks/useMesDeLaAgenda.ts'
import { EstadoDeConsulta } from '../EstadoDeConsulta.tsx'

interface Props {
  fechaDelMes: string
  onCambiarMes: (fechaDelMes: string) => void
  onVerDia: (fecha: string) => void
}

export function VistaDelMes({ fechaDelMes, onCambiarMes, onVerDia }: Props) {
  const { mes, cargando, error, recargar } = useMesDeLaAgenda(fechaDelMes)
  const resumen = mes.resumen()

  return (
    <div className="mes-agenda">
      <div className="mes-agenda__encabezado">
        <button
          type="button"
          className="mes-agenda__flecha"
          aria-label="Mes anterior"
          onClick={() => onCambiarMes(MesDeLaAgenda.mesAnterior(fechaDelMes))}
        >
          ‹
        </button>
        <p className="mes-agenda__titulo" aria-live="polite">
          {formatearMes(mes.inicio)}
        </p>
        <button
          type="button"
          className="mes-agenda__flecha"
          aria-label="Mes siguiente"
          onClick={() => onCambiarMes(MesDeLaAgenda.mesSiguiente(fechaDelMes))}
        >
          ›
        </button>
      </div>

      <EstadoDeConsulta cargando={cargando} error={error} onReintentar={recargar}>
        <p className="mes-agenda__resumen">
          {citasEnPalabras(resumen.citas)} en el mes
          {resumen.porConfirmar > 0 && ` · ${resumen.porConfirmar} por confirmar`}
        </p>

        <div className="mes-agenda__cuadricula" role="group" aria-label="Dias del mes">
          {DIAS_DE_LA_SEMANA.map((dia) => (
            <span key={dia.numero} className="mes-agenda__nombre-dia" aria-hidden="true">
              {dia.nombre.slice(0, 3)}
            </span>
          ))}
          {mes.semanas().flat().map((dia) => (
            <DiaDelMes key={dia.fecha} dia={dia} onVerDia={onVerDia} />
          ))}
        </div>

        <p className="mes-agenda__leyenda">
          <span className="mes-agenda__pendientes" aria-hidden="true" />
          El numero son las citas del dia; el punto, que hay alguna por confirmar.
        </p>
      </EstadoDeConsulta>
    </div>
  )
}

function DiaDelMes({ dia, onVerDia }: { dia: DiaDeLaAgenda; onVerDia: (fecha: string) => void }) {
  // Los dias de otros meses solo ocupan su lugar en la cuadricula.
  if (!dia.delMes) return <span aria-hidden="true" />

  const clases = [
    'mes-agenda__dia',
    dia.esHoy && 'mes-agenda__dia--hoy',
    dia.citas > 0 && 'mes-agenda__dia--con-citas',
  ].filter(Boolean)
  const porConfirmar = dia.porConfirmar > 0 ? `, ${dia.porConfirmar} por confirmar` : ''

  return (
    <button
      type="button"
      className={clases.join(' ')}
      aria-label={`${formatearFecha(dia.fecha)}${dia.esHoy ? ', hoy' : ''}: ${citasEnPalabras(dia.citas)}${porConfirmar}`}
      onClick={() => onVerDia(dia.fecha)}
    >
      <span className="mes-agenda__numero">{dia.numero}</span>
      {dia.citas > 0 && <span className="mes-agenda__citas">{dia.citas}</span>}
      {dia.porConfirmar > 0 && <span className="mes-agenda__pendientes" aria-hidden="true" />}
    </button>
  )
}

function citasEnPalabras(cantidad: number): string {
  if (cantidad === 0) return 'sin citas'
  return cantidad === 1 ? '1 cita' : `${cantidad} citas`
}
