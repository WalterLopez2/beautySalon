// Rutas de las preguntas frecuentes. Se montan bajo /panel, ya protegidas por
// la sesion. La pagina publica las recibe dentro de GET /salon.

import { Router } from 'express';
import { LARGO_MAXIMO } from '../../compartido/dominio/limitesDeDatos';
import {
  MAXIMO_DE_PREGUNTAS,
  type DatosDePregunta,
  type PreguntaFrecuente,
} from '../../compartido/dominio/preguntasFrecuentes';
import { DatosInvalidos, NoEncontrado } from '../../compartido/errores';
import { leerCampos, leerIdentificador, leerLista, leerObjeto, leerTexto } from '../../compartido/http/entrada';

export interface DependenciasDePreguntas {
  preguntas: {
    listar(): Promise<PreguntaFrecuente[]>;
    actualizar(id: number, datos: DatosDePregunta): Promise<PreguntaFrecuente | null>;
    eliminar(id: number): Promise<boolean>;
  };
  crearPregunta: { ejecutar(datos: DatosDePregunta): Promise<PreguntaFrecuente> };
  ordenarPreguntas: { ejecutar(ids: readonly number[]): Promise<PreguntaFrecuente[]> };
}

const PREGUNTA_INEXISTENTE = 'La pregunta no existe.';

export function crearRutasDePreguntas({ preguntas, crearPregunta, ordenarPreguntas }: DependenciasDePreguntas): Router {
  const rutas = Router();

  rutas.get('/preguntas', async (_peticion, respuesta) => {
    respuesta.json(await preguntas.listar());
  });

  rutas.post('/preguntas', async (peticion, respuesta) => {
    respuesta.status(201).json(await crearPregunta.ejecutar(leerDatosDePregunta(peticion.body)));
  });

  // Antes que '/preguntas/:id', para que "orden" no se lea como un id.
  rutas.put('/preguntas/orden', async (peticion, respuesta) => {
    respuesta.json(await ordenarPreguntas.ejecutar(leerOrden(peticion.body)));
  });

  rutas.put('/preguntas/:id', async (peticion, respuesta) => {
    const id = leerIdentificador(peticion.params.id, 'id');
    const editada = await preguntas.actualizar(id, leerDatosDePregunta(peticion.body));
    if (!editada) {
      throw new NoEncontrado(PREGUNTA_INEXISTENTE);
    }
    respuesta.json(editada);
  });

  rutas.delete('/preguntas/:id', async (peticion, respuesta) => {
    const id = leerIdentificador(peticion.params.id, 'id');
    if (!(await preguntas.eliminar(id))) {
      throw new NoEncontrado(PREGUNTA_INEXISTENTE);
    }
    respuesta.status(204).end();
  });

  return rutas;
}

function leerDatosDePregunta(cuerpo: unknown): DatosDePregunta {
  const datos = leerObjeto(cuerpo, 'la pregunta');
  return leerCampos<DatosDePregunta>({
    pregunta: () => leerTexto(datos.pregunta, 'pregunta', LARGO_MAXIMO.pregunta),
    respuesta: () => leerTexto(datos.respuesta, 'respuesta', LARGO_MAXIMO.respuesta),
  });
}

// { ids: [3, 1, 2] }: todas las preguntas, en el orden nuevo.
function leerOrden(cuerpo: unknown): number[] {
  const ids = leerLista(leerObjeto(cuerpo, 'el orden').ids, 'ids');
  if (ids.length > MAXIMO_DE_PREGUNTAS) {
    throw new DatosInvalidos([`Se pueden ordenar como maximo ${MAXIMO_DE_PREGUNTAS} preguntas.`]);
  }
  return ids.map((id) => leerIdentificador(id, 'ids'));
}
