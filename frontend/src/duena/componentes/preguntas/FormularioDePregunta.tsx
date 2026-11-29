// Formulario para agregar o editar una pregunta. Sin logica propia: los
// campos y su validacion viven en BorradorDePregunta.

import type { FormEvent } from 'react'
import { ListaDeErrores } from '../../../compartido/componentes/ListaDeErrores.tsx'
import {
  LARGO_DE_PREGUNTA,
  LARGO_DE_RESPUESTA,
  type BorradorDePregunta,
} from '../../features/preguntas/BorradorDePregunta.ts'

interface Props {
  borrador: BorradorDePregunta
  esNueva: boolean
  guardando: boolean
  errores: string[]
  onCambiar: (borrador: BorradorDePregunta) => void
  onEnviar: () => void
  onCancelar: () => void
}

export function FormularioDePregunta({ borrador, esNueva, guardando, errores, onCambiar, onEnviar, onCancelar }: Props) {
  const { pregunta, respuesta } = borrador.campos

  function enviar(evento: FormEvent<HTMLFormElement>): void {
    evento.preventDefault()
    onEnviar()
  }

  return (
    <form className="formulario-panel" onSubmit={enviar} aria-labelledby="titulo-form-pregunta" noValidate>
      <h3 id="titulo-form-pregunta">{esNueva ? 'Nueva pregunta' : 'Editar pregunta'}</h3>

      <div className="campo-panel">
        <label htmlFor="pregunta-texto">Pregunta</label>
        <input
          id="pregunta-texto"
          value={pregunta}
          maxLength={LARGO_DE_PREGUNTA}
          placeholder="Por ejemplo: Aceptan pago con tarjeta?"
          onChange={(evento) => onCambiar(borrador.con({ pregunta: evento.target.value }))}
          required
        />
      </div>

      <div className="campo-panel">
        <label htmlFor="pregunta-respuesta">Respuesta</label>
        <textarea
          id="pregunta-respuesta"
          value={respuesta}
          maxLength={LARGO_DE_RESPUESTA}
          aria-describedby="pregunta-respuesta-contador"
          onChange={(evento) => onCambiar(borrador.con({ respuesta: evento.target.value }))}
          required
        />
        <p id="pregunta-respuesta-contador" className="campo-panel__ayuda campo-panel__contador">
          {respuesta.length}/{LARGO_DE_RESPUESTA}
        </p>
      </div>

      <ListaDeErrores errores={errores} />

      <div className="acciones-panel">
        <button type="submit" className="boton-principal" disabled={guardando || !borrador.estaCompleto()}>
          {guardando ? 'Guardando...' : 'Guardar'}
        </button>
        <button type="button" onClick={onCancelar} disabled={guardando}>
          Cancelar
        </button>
      </div>
    </form>
  )
}
