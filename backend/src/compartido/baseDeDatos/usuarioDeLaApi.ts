// Usuario propio para la API. Entra a la base con lo justo: los permisos del
// grupo salon_api (migracion 013), sin ser dueno de las tablas y sin poder
// saltarse RLS. Las migraciones siguen corriendo con el usuario dueno.
//
// CREATE ROLE no acepta parametros ($1), asi que el nombre y la contrasena se
// validan antes con una lista blanca de caracteres: nada raro llega al SQL.

import { randomBytes } from 'node:crypto';
import type { Consultor } from './baseDeDatos';

export const PERMISOS_DE_LA_API = 'salon_api';

const NOMBRE_VALIDO = /^[a-z_][a-z0-9_]{2,62}$/;
const CONTRASENA_VALIDA = /^[A-Za-z0-9]{32,}$/;

// 24 bytes al azar = 192 bits, en hexadecimal: 48 caracteres.
export function generarContrasenaDeLaBase(): string {
  return randomBytes(24).toString('hex');
}

export class PrepararUsuarioDeLaApi {
  private readonly baseDeDatos: Consultor;

  constructor(baseDeDatos: Consultor) {
    this.baseDeDatos = baseDeDatos;
  }

  async ejecutar(nombre: string, contrasena: string): Promise<void> {
    validar(nombre, contrasena);
    await this.noEsElUsuarioActual(nombre);

    const usuario = `"${nombre}"`;
    if (await this.existe(nombre)) {
      await this.baseDeDatos.query(`ALTER ROLE ${usuario} WITH LOGIN PASSWORD '${contrasena}'`);
    } else {
      await this.baseDeDatos.query(
        `CREATE ROLE ${usuario} LOGIN NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE INHERIT PASSWORD '${contrasena}'`,
      );
    }
    await this.baseDeDatos.query(`GRANT ${PERMISOS_DE_LA_API} TO ${usuario}`);
    await this.noSeSaltaRls(nombre);
  }

  private async noEsElUsuarioActual(nombre: string): Promise<void> {
    const [actual] = (await this.baseDeDatos.query<{ usuario: string }>('SELECT current_user AS usuario')).rows;
    if (actual?.usuario === nombre) {
      throw new Error(`El usuario de la API no puede ser ${nombre}: es con el que entraste (el dueno de las tablas).`);
    }
  }

  private async existe(nombre: string): Promise<boolean> {
    const resultado = await this.baseDeDatos.query('SELECT 1 AS existe FROM pg_roles WHERE rolname = $1', [nombre]);
    return resultado.rows.length > 0;
  }

  private async noSeSaltaRls(nombre: string): Promise<void> {
    const [rol] = (
      await this.baseDeDatos.query<{ saltaRls: boolean; superusuario: boolean }>(
        'SELECT rolbypassrls AS "saltaRls", rolsuper AS superusuario FROM pg_roles WHERE rolname = $1',
        [nombre],
      )
    ).rows;
    if (!rol || rol.saltaRls || rol.superusuario) {
      throw new Error(`${nombre} se salta RLS: no sirve como usuario de la API.`);
    }
  }
}

function validar(nombre: string, contrasena: string): void {
  if (!NOMBRE_VALIDO.test(nombre)) {
    throw new Error('El nombre del usuario de la API solo puede tener minusculas, numeros y _ (de 3 a 63).');
  }
  if (!CONTRASENA_VALIDA.test(contrasena)) {
    throw new Error('La contrasena del usuario de la API debe tener al menos 32 letras o numeros.');
  }
}
