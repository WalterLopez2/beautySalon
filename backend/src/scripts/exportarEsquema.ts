// Exporta el esquema REAL de la base a docs/db-export.json: tablas, columnas,
// llaves, indices, relaciones, politicas RLS y cuantas filas tiene cada tabla.
// Ningun dato de las clientas sale de la base: solo la estructura y conteos.
//
// Solo lee: corre en una transaccion READ ONLY. Usa los mismos DB_* que la API
// (backend/.env o variables de la terminal):
//
//   pnpm exportar-esquema                  escribe docs/db-export.json
//   pnpm exportar-esquema otro-archivo.json
//
// Los avisos salen por stderr, asi el JSON puede ir a /dev/stdout (el CI).

import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { BaseDeDatosPostgres } from '../compartido/baseDeDatos/baseDeDatos';
import { armarExportDelEsquema, avisoSobreElRol } from '../compartido/baseDeDatos/esquema/exportDelEsquema';
import { LectorDelEsquema } from '../compartido/baseDeDatos/esquema/LectorDelEsquema';
import { cargarArchivoEnv } from '../compartido/entorno';
import { leerConfiguracionDeBaseDeDatos } from '../configuracion';

const ARCHIVO_POR_DEFECTO = fileURLToPath(new URL('../../../docs/db-export.json', import.meta.url));

async function exportarEsquema(): Promise<void> {
  cargarArchivoEnv();
  const archivo = process.argv[2] ?? ARCHIVO_POR_DEFECTO;
  const baseDeDatos = new BaseDeDatosPostgres(new pg.Pool(leerConfiguracionDeBaseDeDatos()));

  try {
    const { catalogo, rol } = await baseDeDatos.transaccion(async (consultor) => {
      await consultor.query('SET TRANSACTION READ ONLY');
      const lector = new LectorDelEsquema(consultor);
      return { catalogo: await lector.leer(), rol: await lector.rolActual() };
    });

    const esquema = armarExportDelEsquema(catalogo, new Date());
    await writeFile(archivo, `${JSON.stringify(esquema, null, 2)}\n`);

    const conPoliticas = esquema.tablas.filter((tabla) => tabla.politicas_rls.length > 0).length;
    console.error(`Esquema exportado a ${archivo}: ${esquema.tablas.length} tablas, ${conPoliticas} con politicas RLS.`);
    console.error(avisoSobreElRol(rol) ?? `RLS se le aplica a ${rol.usuario}: las politicas lo frenan.`);
  } finally {
    await baseDeDatos.cerrar();
  }
}

exportarEsquema().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
