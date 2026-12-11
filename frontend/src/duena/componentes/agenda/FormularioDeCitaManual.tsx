// Formulario para agendar a mano la cita de una clienta que llamo por
// telefono. Sin logica propia: los campos y su validacion viven en
// BorradorDeCitaManual; el horario y las horas ocupadas los revisa el backend.

import type { FormEvent } from 'react'
import { ListaDeErrores } from '../../../compartido/componentes/ListaDeErrores.tsx'
import { formatearDuracion, formatearLempiras } from '../../../compartido/utils/formato.ts'
import type { BorradorDeCitaManual } from '../../features/agenda/BorradorDeCitaManual.ts'
import type { ServicioDelPanel } from '../../features/catalogo/ServicioDelPanel.ts'

interface Props {
  borrador: BorradorDeCitaManual
  servicios: readonly ServicioDelPanel[] // solo los activos
  guardando: boolean
  errores: string[]
  onCambiar: (borrador: BorradorDeCitaManual) => void
  onEnviar: () => void
  onCancelar: () => void
}

export function FormularioDeCitaManual({ borrador, servicios, guardando, errores, onCambiar, onEnviar, onCancelar }: Props) {
  const { fecha, inicio, nombre, telefono } = borrador.campos
  const total = borrador.totalCon(servicios.map(({ servicio }) => servicio))

  function enviar(evento: FormEvent<HTMLFormElement>): void {
    evento.preventDefault()
    onEnviar()
  }

  return (
    <form className="formulario-panel" onSubmit={enviar} aria-labelledby="titulo-cita-manual" noValidate>
      <h3 id="titulo-cita-manual">Nueva cita</h3>
      <p className="campo-panel__ayuda">
        Para una clienta que llamo o escribio. Queda confirmada y podes elegir cualquier hora dentro del horario.
      </p>

      <fieldset className="campo-panel servicios-de-la-cita">
        <legend>Servicios</legend>
        <p className="campo-panel__ayuda">Se hacen seguidos, en el orden en que los marques.</p>
        <ul className="servicios-de-la-cita__lista">
          {servicios.map(({ servicio }) => (
            <li key={servicio.id}>
              <label className="servicios-de-la-cita__opcion">
                <input
                  type="checkbox"
                  checked={borrador.estaElegido(servicio.id)}
                  onChange={() => onCambiar(borrador.alternarServicio(servicio.id))}
                />
                <span className="servicios-de-la-cita__nombre">{servicio.nombre}</span>
                <span className="servicios-de-la-cita__detalle">
                  {`${servicio.duracionFormateada()} · ${servicio.precioFormateado()}`}
                </span>
              </label>
            </li>
          ))}
        </ul>
        {total && (
          <p className="servicios-de-la-cita__total" role="status">
            {`${total.nombres} · ${formatearDuracion(total.duracionMin)} · ${formatearLempiras(total.precio)}`}
          </p>
        )}
      </fieldset>

      <div className="formulario-panel__fila">
        <div className="campo-panel">
          <label htmlFor="cita-manual-fecha">Fecha</label>
          <input
            id="cita-manual-fecha"
            type="date"
            value={fecha}
            onChange={(evento) => onCambiar(borrador.con({ fecha: evento.target.value }))}
            required
          />
        </div>
        <div className="campo-panel">
          <label htmlFor="cita-manual-hora">Hora</label>
          <input
            id="cita-manual-hora"
            type="time"
            value={inicio}
            onChange={(evento) => onCambiar(borrador.con({ inicio: evento.target.value }))}
            required
          />
        </div>
      </div>

      <div className="formulario-panel__fila">
        <div className="campo-panel">
          <label htmlFor="cita-manual-nombre">Nombre de la clienta</label>
          <input
            id="cita-manual-nombre"
            value={nombre}
            autoComplete="off"
            onChange={(evento) => onCambiar(borrador.con({ nombre: evento.target.value }))}
            required
          />
        </div>
        <div className="campo-panel">
          <label htmlFor="cita-manual-telefono">Telefono</label>
          <input
            id="cita-manual-telefono"
            type="tel"
            inputMode="tel"
            value={telefono}
            autoComplete="off"
            placeholder="9999-0000"
            onChange={(evento) => onCambiar(borrador.con({ telefono: evento.target.value }))}
            required
          />
        </div>
      </div>

      <ListaDeErrores errores={errores} />

      <div className="acciones-panel">
        <button type="submit" className="boton-principal" disabled={guardando || !borrador.estaCompleto()}>
          {guardando ? 'Agendando...' : 'Agendar cita'}
        </button>
        <button type="button" onClick={onCancelar} disabled={guardando}>
          Cancelar
        </button>
      </div>
    </form>
  )
}
