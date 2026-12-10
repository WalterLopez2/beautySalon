// Formato del correo de la clienta (opcional al agendar). Se valida sin una
// expresion regular con retroceso: un texto largo malicioso no debe poder
// trabar la API (ReDoS). SonarCloud lo marco como typescript:S8786.

import { describe, expect, it } from 'vitest';
import { esCorreoValido } from '../../src/compartido/dominio/correo';

describe('esCorreoValido', () => {
  it.each(['ana@correo.com', 'a.b+c@sub.dominio.hn', 'a@b.c', 'a@b..c'])('acepta %j', (correo) => {
    expect(esCorreoValido(correo)).toBe(true);
  });

  it.each(['', 'ana', 'ana@', '@correo.com', 'ana@correo', 'ana@.com', 'ana@correo.', 'ana@@correo.com', 'ana@co@rreo.com', 'ana@correo.com@otro', 'ana @correo.com', 'ana@cor reo.com', 'ana@correo.com\n'])(
    'rechaza %j',
    (correo) => {
      expect(esCorreoValido(correo)).toBe(false);
    },
  );

  it('responde al instante aunque le manden puntos y mas puntos', () => {
    const inicio = performance.now();

    expect(esCorreoValido(`a@${'.'.repeat(50_000)} `)).toBe(false);

    expect(performance.now() - inicio).toBeLessThan(100);
  });
});
