// Lee y valida las variables de entorno UNA vez al arrancar. Si falta algo
// importante, el servidor no arranca y dice exactamente que falta, en vez de
// fallar mas tarde con un error confuso.

import { existsSync } from 'node:fs';
import { isIP } from 'node:net';
import { join } from 'node:path';
import type { PoolConfig } from 'pg';

export interface Configuracion {
  puerto: number;
  direccion: string; // 127.0.0.1 = solo esta computadora
  baseDeDatos: PoolConfig;
  secretoDeTokens: string;
  duracionDeSesionMs: number;
  proxiesDeConfianza: number; // 0 en tu computadora; 1 o mas detras de un hosting
  soloHttps: boolean;
  // Carpeta con el build del frontend; sin ella la API no sirve la pagina.
  carpetaDeLaPagina?: string;
}

type Entorno = Record<string, string | undefined>;

const LONGITUD_MINIMA_DEL_SECRETO = 32;
const SOLO_ESTA_COMPUTADORA = '127.0.0.1';
// Si la base acepta la conexion y no contesta (red caida, firewall), el pedido
// falla en vez de quedar colgado. Los mide la API, asi que sirven aunque el
// servidor de la base ya no responda.
const MAXIMO_PARA_CONECTAR_MS = 5_000;
const MAXIMO_POR_CONSULTA_MS = 10_000;
const MILISEGUNDOS_POR_HORA = 60 * 60 * 1000;

export interface OpcionesDeArranque {
  // `pnpm start` lo activa: asi no depende de que alguien recuerde NODE_ENV.
  iniciadaParaProduccion?: boolean;
}

export function leerConfiguracion(
  entorno: Entorno = process.env,
  { iniciadaParaProduccion = false }: OpcionesDeArranque = {},
): Configuracion {
  const esProduccion = iniciadaParaProduccion || entorno.NODE_ENV?.trim().toLowerCase() === 'production';
  const proxiesDeConfianza = leerEnteroNoNegativo(entorno, 'PROXIES_DE_CONFIANZA', 0);

  return {
    puerto: leerNumero(entorno, 'PORT', 3000),
    direccion: leerDireccion(entorno),
    baseDeDatos: leerConfiguracionDeBaseDeDatos(entorno),
    secretoDeTokens: leerSecretoDeTokens(entorno),
    duracionDeSesionMs: leerNumero(entorno, 'DURACION_SESION_HORAS', 12) * MILISEGUNDOS_POR_HORA,
    proxiesDeConfianza,
    soloHttps: leerSoloHttps(entorno, proxiesDeConfianza, esProduccion),
    carpetaDeLaPagina: leerCarpetaDeLaPagina(entorno),
  };
}

// Opcional: en el hosting la API tambien sirve la pagina. Si la carpeta no
// tiene index.html (build olvidado, ruta mal escrita), mejor no arrancar que
// publicar un sitio en blanco.
function leerCarpetaDeLaPagina(entorno: Entorno): string | undefined {
  const carpeta = entorno.CARPETA_DE_LA_PAGINA?.trim();
  if (!carpeta) return undefined;
  if (!existsSync(join(carpeta, 'index.html'))) {
    throw new Error(`CARPETA_DE_LA_PAGINA (${carpeta}) no tiene index.html: compila el frontend o corrige la ruta.`);
  }
  return carpeta;
}

// Node escucha en HTTP y el HTTPS lo pone el proxy del hosting. Sin un proxy
// de confianza ninguna peticion contaria como HTTPS y se rechazarian todas:
// mejor no arrancar y decir por que.
function leerSoloHttps(entorno: Entorno, proxiesDeConfianza: number, esProduccion: boolean): boolean {
  const soloHttps = leerBooleano(entorno, 'SOLO_HTTPS', false);
  if (esProduccion && !soloHttps) {
    throw new Error('En produccion SOLO_HTTPS debe ser true. En tu computadora usa pnpm dev:backend.');
  }
  if (soloHttps && proxiesDeConfianza === 0) {
    throw new Error('SOLO_HTTPS=true necesita PROXIES_DE_CONFIANZA de 1 o mas: el HTTPS lo pone el proxy del hosting.');
  }
  return soloHttps;
}

// Cerrada por defecto: si alguien llega al puerto sin pasar por el proxy puede
// inventar su IP y fingir HTTPS con X-Forwarded-*. Abrirla es una decision.
function leerDireccion(entorno: Entorno): string {
  const direccion = entorno.DIRECCION_DE_ESCUCHA?.trim() || SOLO_ESTA_COMPUTADORA;
  if (isIP(direccion) === 0) {
    throw new Error('La variable de entorno DIRECCION_DE_ESCUCHA debe ser una direccion IP, sin puerto.');
  }
  return direccion;
}

// Los scripts de base de datos solo necesitan esta parte.
export function leerConfiguracionDeBaseDeDatos(entorno: Entorno = process.env): PoolConfig {
  return {
    host: entorno.DB_HOST ?? 'localhost',
    port: leerNumero(entorno, 'DB_PORT', 5432),
    database: leerObligatoria(entorno, 'DB_NAME'),
    user: leerObligatoria(entorno, 'DB_USER'),
    password: entorno.DB_PASSWORD ?? '',
    ssl: leerSslDeBaseDeDatos(entorno),
    connectionTimeoutMillis: MAXIMO_PARA_CONECTAR_MS,
    query_timeout: MAXIMO_POR_CONSULTA_MS,
  };
}

// Las migraciones crean y cambian tablas, asi que entran con el usuario dueno
// (MIGRACIONES_DB_USER). La API entra con su propio usuario (DB_USER), que no
// puede hacerlo ni saltarse RLS. Sin las variables (tu computadora) se usa el
// mismo usuario para las dos cosas.
export function leerConfiguracionDeMigraciones(entorno: Entorno = process.env): PoolConfig {
  const usuario = entorno.MIGRACIONES_DB_USER?.trim();
  const contrasena = entorno.MIGRACIONES_DB_PASSWORD;
  const configuracion = leerConfiguracionDeBaseDeDatos(entorno);

  if (!usuario && !contrasena) return configuracion;
  if (!usuario || !contrasena) {
    throw new Error('MIGRACIONES_DB_USER y MIGRACIONES_DB_PASSWORD van juntas: falta una de las dos.');
  }
  return { ...configuracion, user: usuario, password: contrasena };
}

// Con DB_SSL=true la conexion con PostgreSQL va cifrada (telefonos, nombres y
// citas no viajan en texto plano) y se verifica el certificado del servidor:
// sin esa verificacion, cualquiera en el camino podria hacerse pasar por la
// base de datos. Por defecto va apagado porque en tu computadora la base es
// local y no tiene certificado.
function leerSslDeBaseDeDatos(entorno: Entorno): PoolConfig['ssl'] {
  return leerBooleano(entorno, 'DB_SSL', false) ? { rejectUnauthorized: true } : false;
}

function leerSecretoDeTokens(entorno: Entorno): string {
  const secreto = leerObligatoria(entorno, 'TOKEN_SECRETO');
  if (secreto.length < LONGITUD_MINIMA_DEL_SECRETO) {
    throw new Error(`TOKEN_SECRETO debe tener al menos ${LONGITUD_MINIMA_DEL_SECRETO} caracteres.`);
  }
  return secreto;
}

function leerObligatoria(entorno: Entorno, nombre: string): string {
  const valor = entorno[nombre]?.trim();
  if (!valor) {
    throw new Error(`Falta la variable de entorno ${nombre}. Revisa tu archivo backend/.env.`);
  }
  return valor;
}

function leerNumero(entorno: Entorno, nombre: string, porDefecto: number): number {
  const crudo = entorno[nombre]?.trim();
  if (!crudo) return porDefecto;

  const valor = Number(crudo);
  if (!Number.isFinite(valor) || valor <= 0) {
    throw new Error(`La variable de entorno ${nombre} debe ser un numero positivo.`);
  }
  return valor;
}

// Solo acepta "true" o "false". Un error de tipeo ("ture", "si") detiene el
// arranque en vez de apagar una proteccion sin que nadie se entere.
function leerBooleano(entorno: Entorno, nombre: string, porDefecto: boolean): boolean {
  const crudo = entorno[nombre]?.trim().toLowerCase();
  if (!crudo) return porDefecto;
  if (crudo === 'true') return true;
  if (crudo === 'false') return false;
  throw new Error(`La variable de entorno ${nombre} debe ser true o false.`);
}

function leerEnteroNoNegativo(entorno: Entorno, nombre: string, porDefecto: number): number {
  const crudo = entorno[nombre]?.trim();
  if (!crudo) return porDefecto;

  const valor = Number(crudo);
  if (!Number.isInteger(valor) || valor < 0) {
    throw new Error(`La variable de entorno ${nombre} debe ser un entero igual o mayor a cero.`);
  }
  return valor;
}
