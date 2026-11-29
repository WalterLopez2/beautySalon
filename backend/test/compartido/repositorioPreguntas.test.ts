import { describe, expect, it, vi } from 'vitest';
import type { Consultor } from '../../src/compartido/baseDeDatos/baseDeDatos';
import { RepositorioPreguntas } from '../../src/compartido/preguntas/repositorioPreguntas';

const horario = { id: 1, pregunta: 'Atienden sin cita?', respuesta: 'Si, si hay espacio.' };

// Doble de prueba: la base de datos es un stub que devuelve las filas que le
// damos y un spy (vi.fn) que registra el SQL y los parametros que recibio.
function crearBaseDeDatos(filas: unknown[] = [horario]) {
  const query = vi.fn(async (_sql: string, _parametros?: unknown[]) => ({ rows: filas, rowCount: filas.length }));
  return { baseDeDatos: { query } as Consultor, query };
}

describe('RepositorioPreguntas', () => {
  it('lista las preguntas en el orden que eligio la duena (y si empatan, por id)', async () => {
    // Arrange
    const { baseDeDatos, query } = crearBaseDeDatos();

    // Act
    const preguntas = await new RepositorioPreguntas(baseDeDatos).listar();

    // Assert
    expect(preguntas).toEqual([horario]);
    expect(query.mock.calls[0][0]).toMatch(/ORDER BY posicion, id/);
  });

  it('una pregunta nueva queda al final, guardada como parametros', async () => {
    // Arrange
    const { baseDeDatos, query } = crearBaseDeDatos();

    // Act
    await new RepositorioPreguntas(baseDeDatos).crear({ pregunta: horario.pregunta, respuesta: horario.respuesta });

    // Assert
    const [sql, parametros] = query.mock.calls[0];
    expect(sql).toContain('COALESCE(MAX(posicion) + 1, 0)');
    expect(sql).not.toContain(horario.pregunta);
    expect(parametros).toEqual([horario.pregunta, horario.respuesta]);
  });

  it('editar una pregunta que no existe devuelve null', async () => {
    const { baseDeDatos } = crearBaseDeDatos([]);

    expect(await new RepositorioPreguntas(baseDeDatos).actualizar(99, horario)).toBeNull();
  });

  it('eliminar dice si de verdad borro algo', async () => {
    expect(await new RepositorioPreguntas(crearBaseDeDatos([horario]).baseDeDatos).eliminar(1)).toBe(true);
    expect(await new RepositorioPreguntas(crearBaseDeDatos([]).baseDeDatos).eliminar(99)).toBe(false);
  });

  it('reordena todas en una sola sentencia: nunca queda un orden a medias', async () => {
    // Arrange
    const { baseDeDatos, query } = crearBaseDeDatos();

    // Act
    await new RepositorioPreguntas(baseDeDatos).ordenar([9, 4, 7]);

    // Assert
    const [sql, parametros] = query.mock.calls[0];
    expect(query).toHaveBeenCalledTimes(1);
    expect(sql).toContain('array_position');
    expect(parametros).toEqual([[9, 4, 7]]);
  });
});
