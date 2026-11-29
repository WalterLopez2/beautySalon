import { describe, expect, it, vi } from 'vitest';
import {
  MAXIMO_DE_PREGUNTAS,
  type DatosDePregunta,
  type PreguntaFrecuente,
} from '../../src/compartido/dominio/preguntasFrecuentes';
import { Conflicto, DatosInvalidos } from '../../src/compartido/errores';
import { CrearPregunta } from '../../src/duena/preguntas/CrearPregunta';
import { OrdenarPreguntas } from '../../src/duena/preguntas/OrdenarPreguntas';

const nueva: DatosDePregunta = { pregunta: 'Aceptan tarjeta?', respuesta: 'Si, todas.' };

function pregunta(id: number): PreguntaFrecuente {
  return { id, pregunta: `Pregunta ${id}`, respuesta: 'Respuesta' };
}

describe('CrearPregunta', () => {
  // Doble: stub de cuantas hay y spy de lo que se crea.
  function crearCaso(cuantasHay: number) {
    const preguntas = {
      contar: async () => cuantasHay,
      crear: vi.fn(async (datos: DatosDePregunta) => ({ id: 1, ...datos })),
    };
    return { caso: new CrearPregunta(preguntas), preguntas };
  }

  it('agrega la pregunta', async () => {
    // Arrange
    const { caso, preguntas } = crearCaso(3);

    // Act
    const creada = await caso.ejecutar(nueva);

    // Assert
    expect(creada).toEqual({ id: 1, ...nueva });
    expect(preguntas.crear).toHaveBeenCalledWith(nueva);
  });

  it(`no deja pasar de ${MAXIMO_DE_PREGUNTAS} preguntas, y no guarda nada`, async () => {
    // Arrange
    const { caso, preguntas } = crearCaso(MAXIMO_DE_PREGUNTAS);

    // Act y Assert
    await expect(caso.ejecutar(nueva)).rejects.toThrow(Conflicto);
    expect(preguntas.crear).not.toHaveBeenCalled();
  });
});

describe('OrdenarPreguntas', () => {
  function crearCaso() {
    const preguntas = {
      listar: async () => [pregunta(4), pregunta(7), pregunta(9)],
      ordenar: vi.fn(async (_ids: number[]) => {}),
    };
    return { caso: new OrdenarPreguntas(preguntas), preguntas };
  }

  it('guarda el nuevo orden', async () => {
    // Arrange
    const { caso, preguntas } = crearCaso();

    // Act
    await caso.ejecutar([9, 4, 7]);

    // Assert
    expect(preguntas.ordenar).toHaveBeenCalledWith([9, 4, 7]);
  });

  it('un orden que no trae todas las preguntas no se guarda', async () => {
    // Arrange
    const { caso, preguntas } = crearCaso();

    // Act y Assert
    await expect(caso.ejecutar([9, 4])).rejects.toThrow(DatosInvalidos);
    expect(preguntas.ordenar).not.toHaveBeenCalled();
  });
});
