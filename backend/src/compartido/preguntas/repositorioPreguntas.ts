// Preguntas frecuentes. Las lee la pagina publica y las administra la duena.

import type { Consultor } from '../baseDeDatos/baseDeDatos';
import type { DatosDePregunta, PreguntaFrecuente } from '../dominio/preguntasFrecuentes';

const COLUMNAS = 'id, pregunta, respuesta';

export class RepositorioPreguntas {
  private readonly baseDeDatos: Consultor;

  constructor(baseDeDatos: Consultor) {
    this.baseDeDatos = baseDeDatos;
  }

  // En el orden que eligio la duena; si dos empatan, la mas antigua primero.
  async listar(): Promise<PreguntaFrecuente[]> {
    const resultado = await this.baseDeDatos.query<PreguntaFrecuente>(
      `SELECT ${COLUMNAS} FROM preguntas_frecuentes ORDER BY posicion, id`,
    );
    return resultado.rows;
  }

  async contar(): Promise<number> {
    const resultado = await this.baseDeDatos.query<{ total: number }>(
      'SELECT COUNT(*)::int AS total FROM preguntas_frecuentes',
    );
    return resultado.rows[0].total;
  }

  // La nueva queda al final de la lista.
  async crear({ pregunta, respuesta }: DatosDePregunta): Promise<PreguntaFrecuente> {
    const resultado = await this.baseDeDatos.query<PreguntaFrecuente>(
      `INSERT INTO preguntas_frecuentes (pregunta, respuesta, posicion)
       VALUES ($1, $2, (SELECT COALESCE(MAX(posicion) + 1, 0) FROM preguntas_frecuentes))
       RETURNING ${COLUMNAS}`,
      [pregunta, respuesta],
    );
    return resultado.rows[0];
  }

  // null = no existe.
  async actualizar(id: number, { pregunta, respuesta }: DatosDePregunta): Promise<PreguntaFrecuente | null> {
    const resultado = await this.baseDeDatos.query<PreguntaFrecuente>(
      `UPDATE preguntas_frecuentes SET pregunta = $2, respuesta = $3 WHERE id = $1 RETURNING ${COLUMNAS}`,
      [id, pregunta, respuesta],
    );
    return resultado.rows[0] ?? null;
  }

  async eliminar(id: number): Promise<boolean> {
    const resultado = await this.baseDeDatos.query('DELETE FROM preguntas_frecuentes WHERE id = $1', [id]);
    return resultado.rowCount === 1;
  }

  // Cada pregunta toma como posicion su lugar en la lista. Una sola sentencia:
  // PostgreSQL la aplica completa o no la aplica, nunca a medias.
  async ordenar(ids: readonly number[]): Promise<void> {
    await this.baseDeDatos.query(
      `UPDATE preguntas_frecuentes
       SET posicion = array_position($1::int[], id) - 1
       WHERE id = ANY($1::int[])`,
      [ids],
    );
  }
}
