// Lee la estructura real de la base desde el catalogo de PostgreSQL (solo el
// esquema `public`, solo tablas). Lo prueba el CI contra una base de verdad.

import type { Consultor } from '../baseDeDatos';
import type { CatalogoDelEsquema, RolDeLaBase } from './exportDelEsquema';

const TABLAS_DE_PUBLIC = `
  FROM pg_class t
  JOIN pg_namespace n ON n.oid = t.relnamespace
  WHERE n.nspname = 'public' AND t.relkind IN ('r', 'p')`;

// count(*) de cada tabla en una sola consulta: query_to_xml corre el conteo
// y %I cita el nombre como identificador, sin armar SQL a mano.
const SQL_TABLAS = `
  SELECT t.relname AS tabla,
    (xpath('/row/c/text()', query_to_xml(format('SELECT count(*) AS c FROM public.%I', t.relname), false, true, '')))[1]::text AS filas
  ${TABLAS_DE_PUBLIC}
  ORDER BY t.relname`;

const SQL_COLUMNAS = `
  SELECT t.relname AS tabla, a.attname AS columna, format_type(a.atttypid, a.atttypmod) AS tipo,
    a.attnotnull AS "noNulo",
    EXISTS (SELECT 1 FROM pg_index i WHERE i.indrelid = t.oid AND i.indisprimary AND a.attnum = ANY (i.indkey)) AS pk
  FROM pg_attribute a
  JOIN pg_class t ON t.oid = a.attrelid
  JOIN pg_namespace n ON n.oid = t.relnamespace
  WHERE n.nspname = 'public' AND t.relkind IN ('r', 'p') AND a.attnum > 0 AND NOT a.attisdropped
  ORDER BY t.relname, a.attnum`;

// Sin el indice de la llave primaria: la pk ya se marca en cada columna.
const SQL_INDICES = `
  SELECT t.relname AS tabla, i.relname AS indice
  FROM pg_index x
  JOIN pg_class i ON i.oid = x.indexrelid
  JOIN pg_class t ON t.oid = x.indrelid
  JOIN pg_namespace n ON n.oid = t.relnamespace
  WHERE n.nspname = 'public' AND NOT x.indisprimary
  ORDER BY t.relname, i.relname`;

const SQL_RELACIONES = `
  SELECT t.relname AS tabla, a.attname AS columna, r.relname AS "tablaReferida", ra.attname AS "columnaReferida"
  FROM pg_constraint k
  JOIN pg_class t ON t.oid = k.conrelid
  JOIN pg_namespace n ON n.oid = t.relnamespace
  JOIN pg_class r ON r.oid = k.confrelid
  CROSS JOIN LATERAL unnest(k.conkey, k.confkey) AS par (columna, referida)
  JOIN pg_attribute a ON a.attrelid = k.conrelid AND a.attnum = par.columna
  JOIN pg_attribute ra ON ra.attrelid = k.confrelid AND ra.attnum = par.referida
  WHERE k.contype = 'f' AND n.nspname = 'public'
  ORDER BY t.relname, a.attname`;

const SQL_POLITICAS = `
  SELECT tablename AS tabla, policyname AS politica
  FROM pg_policies
  WHERE schemaname = 'public'
  ORDER BY tablename, policyname`;

const SQL_ROL = `
  SELECT rolname AS usuario, rolbypassrls AS "saltaRls", rolsuper AS superusuario
  FROM pg_roles
  WHERE rolname = current_user`;

export class LectorDelEsquema {
  private readonly baseDeDatos: Consultor;

  constructor(baseDeDatos: Consultor) {
    this.baseDeDatos = baseDeDatos;
  }

  async leer(): Promise<CatalogoDelEsquema> {
    const consultar = async <Fila>(sql: string) => (await this.baseDeDatos.query<Fila>(sql)).rows;
    return {
      tablas: await consultar(SQL_TABLAS),
      columnas: await consultar(SQL_COLUMNAS),
      indices: await consultar(SQL_INDICES),
      relaciones: await consultar(SQL_RELACIONES),
      politicas: await consultar(SQL_POLITICAS),
    };
  }

  async rolActual(): Promise<RolDeLaBase> {
    const [rol] = (await this.baseDeDatos.query<RolDeLaBase>(SQL_ROL)).rows;
    if (!rol) throw new Error('No se pudo leer el usuario actual de la base.');
    return rol;
  }
}
