// Formulario para agendar a mano la cita de una clienta que llamo por
// telefono. Sin logica propia: los campos y su validacion viven en
// BorradorDeCitaManual; el horario y las horas ocupadas los revisa el backend.

import type { FormEvent } from 'react'
import { ListaDeErrores } from '../../../compartido/componentes/ListaDeErrores.tsx'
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
  const { servicioId, fecha, inicio, nombre, telefono } = borrador.campos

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

      <div className="campo-panel">
        <label htmlFor="cita-manual-servicio">Servicio</label>
        <select
          id="cita-manual-servicio"
          value={servicioId ?? ''}
          onChange={(evento) => onCambiar(borrador.con({ servicioId: Number(evento.target.value) || null }))}
          required
        >
          <option value="">Elegi un servicio</option>
          {servicios.map(({ servicio }) => (
            <option key={servicio.id} value={servicio.id}>
              {`${servicio.nombre} · ${servicio.duracionFormateada()} · ${servicio.precioFormateado()}`}
            </option>
          ))}
        </select>
      </div>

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
