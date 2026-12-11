// Leer el pedido de una cita: la lista de servicios que eligio la clienta (o
// la duena). Se rechaza antes de tocar la base y con todos los errores juntos.

import { describe, expect, it } from 'vitest';
import { leerSolicitudDeCita } from '../../src/compartido/citas/entradaDeCita';
import { DatosInvalidos } from '../../src/compartido/errores';

const base = {
  fecha: '2026-11-10',
  inicio: '10:00',
  contacto: { nombre: 'Ana', telefono: '9999-0000', correo: null },
};

function erroresDe(cuerpo: unknown): string[] {
  try {
    leerSolicitudDeCita(cuerpo);
  } catch (error) {
    if (error instanceof DatosInvalidos) return error.errores;
    throw error;
  }
  return [];
}

describe('leerSolicitudDeCita: servicios', () => {
  it('lee la lista de servicios en el orden en que se eligieron', () => {
    expect(leerSolicitudDeCita({ ...base, servicioIds: [3, 1] }).servicioIds).toEqual([3, 1]);
  });

  it('acepta todavia un solo servicioId (como lo pedia la pagina antes) y lo vuelve lista', () => {
    expect(leerSolicitudDeCita({ ...base, servicioId: 2 }).servicioIds).toEqual([2]);
  });

  it('si llegan los dos, manda la lista', () => {
    expect(leerSolicitudDeCita({ ...base, servicioIds: [3, 1], servicioId: 2 }).servicioIds).toEqual([3, 1]);
  });

  it.each([
    ['sin servicios', {}],
    ['una lista vacia', { servicioIds: [] }],
    ['algo que no es lista', { servicioIds: '1,2' }],
    ['un servicio que no es un numero entero', { servicioIds: [1, 'x'] }],
    ['un id mas grande que un INTEGER', { servicioIds: [3_000_000_000] }],
  ])('rechaza %s', (_caso, servicios) => {
    expect(erroresDe({ ...base, ...servicios }).join(' ')).toMatch(/servicio/i);
  });

  it('rechaza el mismo servicio dos veces en una cita', () => {
    expect(erroresDe({ ...base, servicioIds: [1, 2, 1] })).toContain('No se puede elegir el mismo servicio dos veces en una cita.');
  });

  it('rechaza mas de 10 servicios: nadie junta tantos en una cita', () => {
    const once = Array.from({ length: 11 }, (_, i) => i + 1);

    expect(erroresDe({ ...base, servicioIds: once })).toContain('Una cita puede tener como maximo 10 servicios.');
    expect(erroresDe({ ...base, servicioIds: once.slice(0, 10) })).toEqual([]);
  });

  it('junta el error de los servicios con los demas', () => {
    const errores = erroresDe({ ...base, servicioIds: [], fecha: 'manana' });

    expect(errores.length).toBeGreaterThanOrEqual(2);
  });
});
