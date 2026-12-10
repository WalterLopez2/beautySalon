// Usuario propio para la API: entra a la base sin poder saltarse RLS, sin ser
// dueno de las tablas y solo con los permisos del grupo salon_api (los da la
// migracion 013). Las migraciones siguen corriendo con el usuario dueno.
//
// Doble de prueba: una base falsa que responde segun la consulta y anota lo
// que se le pidio. Contra un PostgreSQL de verdad lo prueba el CI (job docker).

import { describe, expect, it } from 'vitest';
import type { ValorSQL } from '../../../src/compartido/baseDeDatos/baseDeDatos';
import {
  generarContrasenaDeLaBase,
  PERMISOS_DE_LA_API,
  PrepararUsuarioDeLaApi,
} from '../../../src/compartido/baseDeDatos/usuarioDeLaApi';

const CONTRASENA = 'a1'.repeat(24);

interface EstadoDeLaBase {
  usuarioActual?: string;
  existe?: boolean;
  saltaRls?: boolean;
  superusuario?: boolean;
}

function baseFalsa(estado: EstadoDeLaBase = {}) {
  const consultas: string[] = [];
  const consultor = {
    async query<Fila>(sql: string, _valores?: ValorSQL[]) {
      consultas.push(sql);
      let filas: unknown[] = [];
      if (sql.includes('current_user')) filas = [{ usuario: estado.usuarioActual ?? 'neondb_owner' }];
      else if (sql.includes('rolbypassrls')) {
        filas = [{ saltaRls: estado.saltaRls ?? false, superusuario: estado.superusuario ?? false }];
      } else if (sql.includes('FROM pg_roles')) filas = estado.existe ? [{ existe: 1 }] : [];
      return { rows: filas as Fila[], rowCount: filas.length };
    },
  };
  return { consultor, consultas };
}

describe('PrepararUsuarioDeLaApi', () => {
  it('crea el usuario sin BYPASSRLS ni superusuario y le da los permisos del grupo', async () => {
    const { consultor, consultas } = baseFalsa();

    await new PrepararUsuarioDeLaApi(consultor).ejecutar('api_del_salon', CONTRASENA);

    const crear = consultas.find((sql) => sql.startsWith('CREATE ROLE'));
    expect(crear).toContain('"api_del_salon" LOGIN');
    expect(crear).toContain('NOSUPERUSER');
    expect(crear).toContain('NOBYPASSRLS');
    expect(crear).toContain('NOCREATEROLE');
    expect(crear).toContain(`PASSWORD '${CONTRASENA}'`);
    expect(consultas).toContain(`GRANT ${PERMISOS_DE_LA_API} TO "api_del_salon"`);
  });

  it('si ya existe, solo cambia la contrasena y le vuelve a dar los permisos', async () => {
    const { consultor, consultas } = baseFalsa({ existe: true });

    await new PrepararUsuarioDeLaApi(consultor).ejecutar('api_del_salon', CONTRASENA);

    expect(consultas.some((sql) => sql.startsWith('CREATE ROLE'))).toBe(false);
    expect(consultas).toContain(`ALTER ROLE "api_del_salon" WITH LOGIN PASSWORD '${CONTRASENA}'`);
    expect(consultas).toContain(`GRANT ${PERMISOS_DE_LA_API} TO "api_del_salon"`);
  });

  it('no toca al usuario con el que se entro (el dueno de las tablas)', async () => {
    const { consultor, consultas } = baseFalsa({ usuarioActual: 'neondb_owner' });

    await expect(new PrepararUsuarioDeLaApi(consultor).ejecutar('neondb_owner', CONTRASENA)).rejects.toThrow(
      'El usuario de la API no puede ser neondb_owner',
    );
    expect(consultas.some((sql) => /^(CREATE|ALTER|GRANT)/.test(sql))).toBe(false);
  });

  it.each(['Api', 'api-salon', 'a"; DROP TABLE citas; --', 'ab', 'x'.repeat(64)])(
    'rechaza el nombre %j sin tocar la base',
    async (nombre) => {
      const { consultor, consultas } = baseFalsa();

      await expect(new PrepararUsuarioDeLaApi(consultor).ejecutar(nombre, CONTRASENA)).rejects.toThrow(
        'El nombre del usuario de la API',
      );
      expect(consultas).toEqual([]);
    },
  );

  it.each(["abc'; ALTER ROLE neondb_owner PASSWORD 'x", `${'a'.repeat(40)}'`, 'corta'])(
    'rechaza la contrasena %j sin tocar la base',
    async (contrasena) => {
      const { consultor, consultas } = baseFalsa();

      await expect(new PrepararUsuarioDeLaApi(consultor).ejecutar('api_del_salon', contrasena)).rejects.toThrow(
        'La contrasena del usuario de la API',
      );
      expect(consultas).toEqual([]);
    },
  );

  it('falla si al final el usuario igual se salta RLS', async () => {
    const { consultor } = baseFalsa({ saltaRls: true });

    await expect(new PrepararUsuarioDeLaApi(consultor).ejecutar('api_del_salon', CONTRASENA)).rejects.toThrow(
      'api_del_salon se salta RLS',
    );
  });

  it('falla si al final el usuario es superusuario', async () => {
    const { consultor } = baseFalsa({ superusuario: true });

    await expect(new PrepararUsuarioDeLaApi(consultor).ejecutar('api_del_salon', CONTRASENA)).rejects.toThrow(
      'api_del_salon se salta RLS',
    );
  });
});

describe('generarContrasenaDeLaBase', () => {
  it('son 48 caracteres hexadecimales (192 bits al azar)', () => {
    expect(generarContrasenaDeLaBase()).toMatch(/^[0-9a-f]{48}$/);
  });

  it('es distinta cada vez', () => {
    expect(generarContrasenaDeLaBase()).not.toBe(generarContrasenaDeLaBase());
  });
});
