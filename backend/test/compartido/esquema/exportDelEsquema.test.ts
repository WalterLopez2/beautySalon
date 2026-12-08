// Export del esquema real a docs/db-export.json, con el formato que pide el
// curso. Aqui se prueba la parte pura: armar el JSON a partir de lo que se
// leyo del catalogo de PostgreSQL. La lectura contra una base de verdad la
// prueba el CI (job docker).

import { describe, expect, it } from 'vitest';
import {
  armarExportDelEsquema,
  avisoSobreElRol,
  type CatalogoDelEsquema,
} from '../../../src/compartido/baseDeDatos/esquema/exportDelEsquema';

const GENERADO_EN = new Date('2026-12-07T23:30:00.000Z');

// Lo que devuelve el catalogo; `filas` llega como texto (count es bigint).
const catalogo: CatalogoDelEsquema = {
  tablas: [
    { tabla: 'citas', filas: '12' },
    { tabla: 'clientes', filas: '7' },
  ],
  columnas: [
    { tabla: 'citas', columna: 'id', tipo: 'integer', pk: true, noNulo: true },
    { tabla: 'citas', columna: 'cliente_id', tipo: 'integer', pk: false, noNulo: true },
    { tabla: 'clientes', columna: 'id', tipo: 'integer', pk: true, noNulo: true },
    { tabla: 'clientes', columna: 'correo', tipo: 'character varying(254)', pk: false, noNulo: false },
  ],
  indices: [{ tabla: 'citas', indice: 'citas_fecha_idx' }],
  relaciones: [{ tabla: 'citas', columna: 'cliente_id', tablaReferida: 'clientes', columnaReferida: 'id' }],
  politicas: [
    { tabla: 'citas', politica: 'citas_leer' },
    { tabla: 'citas', politica: 'citas_crear' },
  ],
};

describe('armarExportDelEsquema', () => {
  it('arma el formato del curso, tabla por tabla', () => {
    expect(armarExportDelEsquema(catalogo, GENERADO_EN)).toEqual({
      generado_at: '2026-12-07T23:30:00.000Z',
      motor: 'postgres',
      tablas: [
        {
          nombre: 'citas',
          filas: 12,
          columnas: [
            { nombre: 'id', tipo: 'integer', pk: true, nulo: false },
            { nombre: 'cliente_id', tipo: 'integer', pk: false, nulo: false },
          ],
          indices: ['citas_fecha_idx'],
          relaciones: [{ columna: 'cliente_id', referencia: 'clientes.id' }],
          politicas_rls: ['citas_leer', 'citas_crear'],
        },
        {
          nombre: 'clientes',
          filas: 7,
          columnas: [
            { nombre: 'id', tipo: 'integer', pk: true, nulo: false },
            { nombre: 'correo', tipo: 'character varying(254)', pk: false, nulo: true },
          ],
          indices: [],
          relaciones: [],
          politicas_rls: [],
        },
      ],
    });
  });

  it('una tabla vacia declara 0 filas', () => {
    const vacia = { ...catalogo, tablas: [{ tabla: 'clientes', filas: '0' }] };

    expect(armarExportDelEsquema(vacia, GENERADO_EN).tablas[0]?.filas).toBe(0);
  });
});

describe('avisoSobreElRol', () => {
  it('sin aviso si la API entra con un usuario al que se le aplica RLS', () => {
    expect(avisoSobreElRol({ usuario: 'neondb_owner', saltaRls: false, superusuario: false })).toBeNull();
  });

  it('avisa si el usuario se salta RLS: las politicas no lo frenarian', () => {
    expect(avisoSobreElRol({ usuario: 'neondb_owner', saltaRls: true, superusuario: false })).toBe(
      'Atencion: neondb_owner tiene BYPASSRLS. Las politicas existen pero no se le aplican.',
    );
  });

  it('avisa si es superusuario, que tambien se salta RLS', () => {
    expect(avisoSobreElRol({ usuario: 'postgres', saltaRls: false, superusuario: true })).toBe(
      'Atencion: postgres es superusuario. Las politicas existen pero no se le aplican.',
    );
  });
});
