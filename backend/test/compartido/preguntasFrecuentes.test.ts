import { describe, expect, it } from 'vitest';
import { validarOrden } from '../../src/compartido/dominio/preguntasFrecuentes';
import { DatosInvalidos } from '../../src/compartido/errores';

// Las preguntas que hay hoy, en su orden actual.
const actuales = [4, 7, 9];

describe('validarOrden', () => {
  it('acepta el nuevo orden si trae exactamente las mismas preguntas', () => {
    expect(() => validarOrden(actuales, [9, 4, 7])).not.toThrow();
  });

  it.each([
    ['falta una pregunta', [9, 4]],
    ['trae una pregunta que no existe', [9, 4, 7, 12]],
    ['cambia una pregunta por otra', [9, 4, 12]],
    ['repite una pregunta', [9, 4, 4]],
  ])('rechaza el orden si %s', (_caso, nuevoOrden) => {
    // Si se aceptara, una pregunta podria quedar sin posicion o con dos.
    expect(() => validarOrden(actuales, nuevoOrden)).toThrow(DatosInvalidos);
  });
});
