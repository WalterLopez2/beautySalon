// "Preguntas frecuentes": las que escribio la duena en el panel, en su orden.
// Cada una se abre y se cierra con <details>: funciona con teclado y lector de
// pantalla sin JavaScript propio. Sin preguntas, la seccion no aparece.

import type { Salon } from '../features/salon/Salon.ts'
import { SECCIONES } from './secciones.ts'

interface Props {
  salon: Salon | null
}

export function SeccionPreguntasFrecuentes({ salon }: Props) {
  const preguntas = salon?.preguntas ?? []
  if (preguntas.length === 0) return null

  return (
    <section id={SECCIONES.preguntas} className="seccion preguntas" aria-labelledby="titulo-preguntas">
      <div className="contenedor preguntas__contenido">
        <h2 id="titulo-preguntas" className="seccion__titulo">
          Preguntas frecuentes
        </h2>
        <div className="preguntas__lista">
          {preguntas.map(({ id, pregunta, respuesta }) => (
            <details key={id} className="pregunta">
              <summary className="pregunta__titulo">{pregunta}</summary>
              <p className="pregunta__respuesta">{respuesta}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
