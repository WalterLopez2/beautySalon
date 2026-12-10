// Crea (o renueva la contrasena de) el usuario propio de la API. Se corre UNA
// vez, entrando con el usuario dueno de las tablas (en Neon, neondb_owner):
//
//   pnpm crear-usuario-api api_del_salon
//
// La contrasena nueva se inventa aqui y sale SOLA por stdout, para pegarla en
// Render (DB_PASSWORD). Los demas mensajes van por stderr.

import pg from 'pg';
import { BaseDeDatosPostgres } from '../compartido/baseDeDatos/baseDeDatos';
import { generarContrasenaDeLaBase, PrepararUsuarioDeLaApi } from '../compartido/baseDeDatos/usuarioDeLaApi';
import { cargarArchivoEnv } from '../compartido/entorno';
import { leerConfiguracionDeBaseDeDatos } from '../configuracion';

async function crearUsuarioDeLaApi(): Promise<void> {
  cargarArchivoEnv();
  const [nombre] = process.argv.slice(2);
  if (!nombre) throw new Error('Uso: crear-usuario-api <nombre>   (por ejemplo: api_del_salon)');

  const contrasena = generarContrasenaDeLaBase();
  const baseDeDatos = new BaseDeDatosPostgres(new pg.Pool(leerConfiguracionDeBaseDeDatos()));

  try {
    await baseDeDatos.transaccion((consultor) => new PrepararUsuarioDeLaApi(consultor).ejecutar(nombre, contrasena));
    console.error(`Usuario ${nombre} listo: sin BYPASSRLS, con los permisos de salon_api. Su contrasena:`);
    console.log(contrasena);
  } finally {
    await baseDeDatos.cerrar();
  }
}

crearUsuarioDeLaApi().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
