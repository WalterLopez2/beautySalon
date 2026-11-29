import { describe, expect, it, vi } from 'vitest';
import type { Consultor } from '../../src/compartido/baseDeDatos/baseDeDatos';
import { RepositorioLogo } from '../../src/compartido/salon/repositorioLogo';

const ACTUALIZADO = new Date('2026-11-29T21:00:00Z');
const datos = Buffer.from([0x89, 0x50, 0x4e, 0x47]);

// Doble de prueba: la base de datos es un stub que devuelve las filas que le
// damos y un spy (vi.fn) que registra el SQL y los parametros que recibio.
function crearBaseDeDatos(filas: unknown[]) {
  const query = vi.fn(async (_sql: string, _parametros?: unknown[]) => ({ rows: filas, rowCount: filas.length }));
  return { baseDeDatos: { query } as Consultor, query };
}

describe('RepositorioLogo', () => {
  it('la version solo lee la fecha, nunca la imagen: GET /salon queda liviano', async () => {
    // Arrange
    const { baseDeDatos, query } = crearBaseDeDatos([{ actualizado_en: ACTUALIZADO }]);

    // Act
    const version = await new RepositorioLogo(baseDeDatos).version();

    // Assert
    expect(version).toBe(ACTUALIZADO.toISOString());
    expect(query.mock.calls[0][0]).not.toContain('datos');
  });

  it('sin logo no hay version', async () => {
    expect(await new RepositorioLogo(crearBaseDeDatos([]).baseDeDatos).version()).toBeNull();
  });

  it('obtiene la imagen con su tipo', async () => {
    const { baseDeDatos } = crearBaseDeDatos([{ tipo: 'image/png', datos, actualizado_en: ACTUALIZADO }]);

    expect(await new RepositorioLogo(baseDeDatos).obtener()).toEqual({
      tipo: 'image/png',
      datos,
      actualizadoEn: ACTUALIZADO.toISOString(),
    });
  });

  it('guardar reemplaza el logo anterior, con la imagen como parametro', async () => {
    // Arrange
    const { baseDeDatos, query } = crearBaseDeDatos([{ actualizado_en: ACTUALIZADO }]);

    // Act
    const version = await new RepositorioLogo(baseDeDatos).guardar({ tipo: 'image/png', datos });

    // Assert
    const [sql, parametros] = query.mock.calls[0];
    expect(sql).toContain('ON CONFLICT (id) DO UPDATE');
    expect(sql).toContain('actualizado_en = NOW()');
    expect(parametros).toEqual(['image/png', datos]);
    expect(version).toBe(ACTUALIZADO.toISOString());
  });

  it('eliminar borra la unica fila', async () => {
    const { baseDeDatos, query } = crearBaseDeDatos([]);

    await new RepositorioLogo(baseDeDatos).eliminar();

    expect(query.mock.calls[0][0]).toContain('DELETE FROM logo_salon');
  });
});
