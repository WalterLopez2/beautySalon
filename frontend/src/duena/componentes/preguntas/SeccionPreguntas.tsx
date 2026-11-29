// Preguntas frecuentes: la duena las agrega, edita, ordena y borra. Salen en
// la pagina en este mismo orden; si no hay ninguna, la seccion no aparece.

import { useState } from 'react'
import { ListaDeErrores } from '../../../compartido/componentes/ListaDeErrores.tsx'
import type { PreguntaFrecuenteDTO } from '../../../compartido/tipos/api.ts'
import { BorradorDePregunta } from '../../features/preguntas/BorradorDePregunta.ts'
import { MAXIMO_DE_PREGUNTAS, puedeAgregarOtra } from '../../features/preguntas/OrdenDePreguntas.ts'
import { usePreguntasFrecuentes } from '../../hooks/usePreguntasFrecuentes.ts'
import { EstadoDeConsulta } from '../EstadoDeConsulta.tsx'
import { FormularioDePregunta } from './FormularioDePregunta.tsx'

// null = formulario cerrado; id undefined = pregunta nueva.
type Edicion = { borrador: BorradorDePregunta; id?: number } | null

export function SeccionPreguntas() {
  const p = usePreguntasFrecuentes()
  const [edicion, setEdicion] = useState<Edicion>(null)
  const sePuedeAgregar = puedeAgregarOtra(p.preguntas)

  function editar(pregunta: PreguntaFrecuenteDTO): void {
    setEdicion({ borrador: BorradorDePregunta.desdePregunta(pregunta), id: pregunta.id })
  }

  async function enviar(): Promise<void> {
    if (edicion && (await p.guardar(edicion.borrador, edicion.id))) setEdicion(null)
  }

  return (
    <section aria-labelledby="titulo-preguntas">
      <div className="encabezado-seccion">
        <h2 id="titulo-preguntas">Preguntas frecuentes</h2>
        <button
          type="button"
          onClick={() => setEdicion({ borrador: BorradorDePregunta.vacio() })}
          disabled={!sePuedeAgregar || p.cargando}
        >
          Nueva pregunta
        </button>
      </div>
      <p className="seccion-panel__introduccion">
        Lo que las clientas siempre preguntan por WhatsApp. Salen en tu pagina en este orden.
        {!sePuedeAgregar && ` Llegaste al maximo de ${MAXIMO_DE_PREGUNTAS}.`}
      </p>

      {edicion && (
        <FormularioDePregunta
          borrador={edicion.borrador}
          esNueva={edicion.id === undefined}
          guardando={p.guardando}
          errores={p.errores}
          onCambiar={(borrador) => setEdicion({ ...edicion, borrador })}
          onEnviar={() => void enviar()}
          onCancelar={() => setEdicion(null)}
        />
      )}

      {/* Los errores de borrar u ordenar; los del formulario salen dentro de el. */}
      {!edicion && <ListaDeErrores errores={p.errores} />}

      <EstadoDeConsulta cargando={p.cargando} error={p.error} onReintentar={p.recargar}>
        {p.preguntas.length === 0 ? (
          <p className="seccion-vacia">Todavia no hay preguntas. Mientras no agregues ninguna, la seccion no sale en tu pagina.</p>
        ) : (
          <ol className="preguntas-del-panel">
            {p.preguntas.map((pregunta, posicion) => (
              <li key={pregunta.id} className="pregunta-del-panel">
                <div className="pregunta-del-panel__texto">
                  <p className="pregunta-del-panel__pregunta">{pregunta.pregunta}</p>
                  <p className="pregunta-del-panel__respuesta">{pregunta.respuesta}</p>
                </div>
                <div className="pregunta-del-panel__acciones">
                  <button
                    type="button"
                    className="boton-icono"
                    onClick={() => void p.mover(pregunta, -1)}
                    disabled={p.guardando || posicion === 0}
                    aria-label={`Subir: ${pregunta.pregunta}`}
                  >
                    <Flecha direccion="arriba" />
                  </button>
                  <button
                    type="button"
                    className="boton-icono"
                    onClick={() => void p.mover(pregunta, 1)}
                    disabled={p.guardando || posicion === p.preguntas.length - 1}
                    aria-label={`Bajar: ${pregunta.pregunta}`}
                  >
                    <Flecha direccion="abajo" />
                  </button>
                  <button type="button" onClick={() => editar(pregunta)} disabled={p.guardando}>
                    Editar
                  </button>
                  <button type="button" onClick={() => void p.eliminar(pregunta)} disabled={p.guardando}>
                    Borrar
                  </button>
                </div>
              </li>
            ))}
          </ol>
        )}
      </EstadoDeConsulta>
    </section>
  )
}

// Dibujada aqui: no todas las letras traen flechas y la CSP no deja cargar iconos.
function Flecha({ direccion }: { direccion: 'arriba' | 'abajo' }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        d={direccion === 'arriba' ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
